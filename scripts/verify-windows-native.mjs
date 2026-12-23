import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyWindowsNative } from "./windows-native.mjs";

const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), ".."));

try {
  const result = verifyWindowsNative(root);
  console.log(`Windows native check passed for Next.js ${result.nextVersion}.`);
  console.log(`SWC binary: ${result.swcBinary}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
