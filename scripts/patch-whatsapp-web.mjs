import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targets = [
  path.join(root, "vendor", "whatsapp-web.js", "src", "Client.js"),
  path.join(root, "node_modules", "whatsapp-web.js", "src", "Client.js"),
];

const original = `                        const getQR = (ref) =>
                            ref +
                            ',' +
                            staticKeyB64 +
                            ',' +
                            identityKeyB64 +
                            ',' +
                            advSecretKey +
                            ',' +
                            platform;

                        const onRefChange = (_, ref) => {
                            if (ref == null) return;
                            window.onQRChangedEvent(getQR(ref));
                        };

                        window.onQRChangedEvent(
                            getQR(window.require('WAWebConnModel').Conn.ref),
                        ); // initial qr
                        window
                            .require('WAWebConnModel')
                            .Conn.on('change:ref', onRefChange); // future QR changes

                        // Remove QR listener once authentication succeeds
                        window
                            .require('WAWebBackendEventBus')
                            .BackendEventBus.on('open_socket_stream', () => {
                                window
                                    .require('WAWebConnModel')
                                    .Conn.off('change:ref', onRefChange);
                            });`;

const patched = `                        const getQR = (ref) =>
                            ref +
                            ',' +
                            staticKeyB64 +
                            ',' +
                            identityKeyB64 +
                            ',' +
                            advSecretKey +
                            ',' +
                            platform;
                        // schoolnotifyPaintedQr: current WhatsApp Web paints a data-ref
                        // that phones accept. Prefer that value and fall back only if
                        // the page never paints a QR.
                        const paintedQr = () => {
                            const node = document.querySelector('[data-ref]');
                            const value = node && node.getAttribute('data-ref');
                            return value && String(value).trim() ? String(value).trim() : '';
                        };
                        const currentQr = () =>
                            paintedQr() ||
                            getQR(window.require('WAWebConnModel').Conn.ref);
                        let lastQr = '';
                        const emitQr = () => {
                            const next = currentQr();
                            if (!next || next === lastQr) return;
                            lastQr = next;
                            window.onQRChangedEvent(next);
                        };
                        emitQr();
                        const qrTimer = setInterval(emitQr, 500);
                        const onRefChange = () => emitQr();
                        window
                            .require('WAWebConnModel')
                            .Conn.on('change:ref', onRefChange);

                        // Remove QR listener once authentication succeeds
                        window
                            .require('WAWebBackendEventBus')
                            .BackendEventBus.on('open_socket_stream', () => {
                                clearInterval(qrTimer);
                                window
                                    .require('WAWebConnModel')
                                    .Conn.off('change:ref', onRefChange);
                            });`;

let patchedCount = 0;
for (const file of targets) {
  if (!existsSync(file)) continue;
  const source = readFileSync(file, "utf8");
  if (source.includes("schoolnotifyPaintedQr")) {
    patchedCount += 1;
    continue;
  }
  if (!source.includes(original)) {
    throw new Error(`WhatsApp QR patch did not match ${file}`);
  }
  if (!source.includes("WAWebBackendEventBus")) {
    throw new Error(`WhatsApp library at ${file} is missing the login-page socket fix.`);
  }
  writeFileSync(file, source.replace(original, patched));
  patchedCount += 1;
}

if (!patchedCount) throw new Error("whatsapp-web.js Client.js was not found to patch.");
console.log(`WhatsApp Web QR patch ready (${patchedCount} file(s)).`);
