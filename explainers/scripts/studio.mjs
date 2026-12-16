// npm run episode:studio [-- --port=3000]
//
// Opens Remotion Studio on the episode engine: every channel's episodes (one folder per channel),
// their thumbnails and channel art, and the dev sheets. New or edited episode JSON shows up live.
// The narration must be built first (npm run episode:audio -- <channel>/<id>) or the episode shows
// an error card that says so.
import { spawn } from "node:child_process";
import path from "node:path";
import { parseArgs, ROOT } from "./lib.mjs";

const { flags } = parseArgs(process.argv.slice(2));
const cli = path.join(ROOT, "node_modules", "@remotion", "cli", "remotion-cli.js");
const args = [cli, "studio", path.join("explainers", "src", "index.ts"), `--config=${path.join("explainers", "remotion.config.js")}`, `--public-dir=public`];
if (flags.port) args.push(`--port=${flags.port}`);
if (flags["no-open"]) args.push("--no-open");
const child = spawn(process.execPath, args, { cwd: ROOT, stdio: "inherit" });
child.on("exit", (code) => process.exit(code ?? 0));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
