import { spawn, type ChildProcess } from "node:child_process";
import { appendFileSync, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { connectionMetaPath, helperLogPath, legacySessionRoot, sessionRoot } from "./local-paths";

export type WaState = {
  status: string;
  detail?: string;
  qr?: string;
  code?: string;
  phone?: string;
  progress?: number;
};

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
};

function note(line: string) {
  const file = helperLogPath();
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, `${new Date().toISOString()} ${line}\n`);
}

class Bridge {
  private proc: ChildProcess | null = null;
  state: WaState = { status: "Disconnected" };
  private pending = new Map<string, Pending>();
  private buffer = "";
  private starting: Promise<void> | null = null;
  private stopping = false;
  private restarts = 0;
  private restartTimer: NodeJS.Timeout | null = null;

  running(): boolean {
    return Boolean(this.proc && this.proc.exitCode === null && !this.proc.killed);
  }

  private failAll(detail: string) {
    this.state = { status: "Error", detail };
    for (const item of this.pending.values()) {
      clearTimeout(item.timer);
      item.reject(new Error(detail));
    }
    this.pending.clear();
  }

  private readLine(line: string) {
    if (!line.startsWith("SN:")) return;
    try {
      const payload = JSON.parse(line.slice(3)) as WaState & { event?: string; id?: string; result?: unknown; error?: string };
      if (payload.event === "status") {
        const { event: _event, id: _id, result: _result, error: _error, ...state } = payload;
        this.state = state;
        return;
      }
      if (!payload.id) return;
      const waiter = this.pending.get(payload.id);
      if (!waiter) return;
      clearTimeout(waiter.timer);
      this.pending.delete(payload.id);
      if (payload.error) waiter.reject(new Error(payload.error));
      else waiter.resolve(payload.result);
    } catch {
      // Ignore helper lines that are not status or command replies.
    }
  }

  private scheduleRestart(reason: string) {
    if (this.stopping) return;
    if (this.restartTimer) return;
    if (this.restarts >= 8) {
      this.failAll("WhatsApp helper stopped and automatic recovery paused. Open WhatsApp Setup, check diagnostics, then link again.");
      note(`helper recovery paused after ${this.restarts} restarts: ${reason}`);
      return;
    }
    this.restarts += 1;
    const delay = Math.min(15000, 1000 * this.restarts);
    this.state = { status: "Reconnecting", detail: "WhatsApp helper stopped. Restarting automatically." };
    note(`helper stopped (${reason}); restart ${this.restarts} in ${delay}ms`);
    this.restartTimer = setTimeout(() => {
      this.restartTimer = null;
      this.start()
        .then(() => {
          note("helper restarted");
          if (savedLinkedSession()) {
            return this.call("connect", { method: "qr", remember: true, reconnect: true }).then(() => undefined);
          }
        })
        .catch((error: unknown) => {
          note(`helper restart failed: ${error instanceof Error ? error.message : String(error)}`);
        });
    }, delay);
  }

  async start(): Promise<void> {
    if (this.running()) return;
    if (this.starting) return this.starting;
    this.stopping = false;
    this.starting = new Promise<void>((resolve, reject) => {
      const script = path.join(process.cwd(), "bridge.cjs");
      if (!existsSync(script)) {
        const detail = "WhatsApp helper is not installed.";
        this.state = { status: "Error", detail };
        reject(new Error(detail));
        return;
      }
      const logFile = helperLogPath();
      mkdirSync(path.dirname(logFile), { recursive: true });
      const log = createWriteStream(logFile, { flags: "a" });
      note(`starting helper with ${process.execPath}`);
      const proc = spawn(process.execPath, [script], {
        cwd: process.cwd(),
        stdio: ["pipe", "pipe", "pipe"],
        env: process.env,
        windowsHide: true,
      });
      this.proc = proc;
      this.state = { status: "Starting WhatsApp" };
      proc.stdout?.setEncoding("utf8");
      proc.stdout?.on("data", (chunk: string) => {
        this.buffer += chunk;
        const lines = this.buffer.split("\n");
        this.buffer = lines.pop() || "";
        for (const line of lines) this.readLine(line);
      });
      proc.stderr?.pipe(log);
      proc.on("error", (error) => {
        note(`helper process error: ${error.message}`);
        this.failAll(error.message);
        reject(error);
      });
      proc.on("exit", (code, signal) => {
        if (this.proc === proc) {
          this.proc = null;
          this.failAll("WhatsApp helper stopped. Restarting automatically.");
          this.scheduleRestart(`exit ${code ?? ""} ${signal ?? ""}`.trim());
        }
      });
      proc.stdin?.on("error", (error) => note(`helper stdin error: ${error.message}`));
      resolve();
    }).finally(() => {
      this.starting = null;
    });
    return this.starting;
  }

  async call(action: string, extra: Record<string, unknown> = {}, timeoutMs = 90000): Promise<unknown> {
    await this.start();
    if (!this.proc?.stdin) throw new Error(this.state.detail || "WhatsApp helper is not running.");
    const id = crypto.randomUUID();
    const result = new Promise<unknown>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("WhatsApp operation timed out; verify status before retrying"));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
    });
    this.proc.stdin.write(JSON.stringify({ id, action, ...extra }) + "\n");
    const value = await result;
    if (action === "connect" && this.state.status === "Connected") this.restarts = 0;
    return value;
  }

  async restartHelper(): Promise<void> {
    this.stopping = true;
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    const proc = this.proc;
    this.proc = null;
    if (proc && proc.exitCode === null) {
      proc.kill();
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    this.failAll("WhatsApp helper is restarting.");
    this.stopping = false;
    this.restarts = 0;
    this.state = { status: "Starting WhatsApp", detail: "Restarting the WhatsApp helper." };
    note("helper restart requested");
    await this.start();
  }
}

export function readConnectionMeta(): { lastError?: string; lastErrorAt?: string; lastConnectedAt?: string; sessionResetAt?: string } {
  const file = connectionMetaPath();
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(readFileSync(file, "utf8")) as { lastError?: string; lastErrorAt?: string; lastConnectedAt?: string; sessionResetAt?: string };
  } catch {
    return {};
  }
}

const cache = globalThis as unknown as { schoolNotifyBridge?: Bridge };

export function getBridge(): Bridge {
  if (!cache.schoolNotifyBridge || typeof cache.schoolNotifyBridge.running !== "function") {
    cache.schoolNotifyBridge = new Bridge();
  }
  return cache.schoolNotifyBridge;
}

function folderHasFiles(root: string): boolean {
  if (!existsSync(root)) return false;
  try {
    return readdirSync(root).length > 0;
  } catch {
    return false;
  }
}

export function savedLinkedSession(): boolean {
  if (folderHasFiles(sessionRoot(true))) return true;
  if (process.env.SCHOOLNOTIFY_DATA_DIR?.trim() || process.env.SCHOOLNOTIFY_LOCAL === "1") return false;
  return folderHasFiles(legacySessionRoot(true));
}

export async function restoreLinkedSession(settings: Record<string, unknown>): Promise<void> {
  if (settings.transport !== "linked") return;
  if (settings.waRemember === false || settings.waReconnect === false) return;
  if (!savedLinkedSession()) return;
  const bridge = getBridge();
  if (!["Disconnected", "Error", "Reconnecting", "Starting WhatsApp", "Starting"].includes(bridge.state.status) && bridge.running()) return;
  try {
    await bridge.call("connect", { method: "qr", remember: true, reconnect: true });
  } catch (error) {
    note(`session restore failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}
