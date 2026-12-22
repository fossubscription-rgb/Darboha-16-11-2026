import { existsSync, readFileSync } from "node:fs";
import { requireViewer, json } from "@/lib/auth";
import { helperLogPath, dataRoot, sessionRoot } from "@/lib/local-paths";
import { readSettings } from "@/lib/school";
import { getBridge, savedLinkedSession } from "@/lib/wa-bridge";

export const dynamic = "force-dynamic";

function logTail(): string[] {
  const file = helperLogPath();
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).slice(-60);
}

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const settings = await readSettings();
  const bridge = getBridge();
  return json({
    transport: settings.transport,
    helperStatus: bridge.state.status,
    helperDetail: bridge.state.detail || "",
    helperRunning: bridge.running(),
    savedSession: savedLinkedSession(),
    sessionPath: sessionRoot(true),
    chrome: process.env.PUPPETEER_EXECUTABLE_PATH || "auto-detect Chrome or Edge",
    dataDir: process.env.SCHOOLNOTIFY_DATA_DIR || dataRoot(),
    localMode: process.env.SCHOOLNOTIFY_LOCAL === "1",
    sendsHeld: process.env.SCHOOLNOTIFY_HOLD_SENDS === "1",
    apiReady: Boolean(settings.whatsappConfigured),
    log: logTail(),
  });
}
