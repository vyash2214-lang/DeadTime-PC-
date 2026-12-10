// Assembles ./desktop-app (the folder Electron packages): client build + bundled local server + main process.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "desktop-app");
const pub = path.join(root, "dist", "public");
if (!fs.existsSync(path.join(pub, "index.html"))) throw new Error("Run `vite build` first (dist/public missing).");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(pub, path.join(out, "public"), { recursive: true });
fs.copyFileSync(path.join(root, "electron", "main.cjs"), path.join(out, "main.cjs"));
fs.copyFileSync(path.join(root, "build", "icon.png"), path.join(out, "icon.png"));

await build({
  entryPoints: [path.join(root, "server", "desktop.ts")],
  bundle: true, platform: "node", format: "cjs", target: "node20",
  outfile: path.join(out, "server.cjs"), logLevel: "warning",
});

const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
fs.writeFileSync(path.join(out, "package.json"), JSON.stringify({
  name: "deadtime", productName: "DeadTime", version: pkg.version, description: "DeadTime - turn your to-do list into a pixel RPG",
  author: "DeadTime", main: "main.cjs",
}, null, 2));
console.log("desktop-app staged");
