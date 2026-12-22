import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist", { recursive: true });

await build({
  entryPoints: ["src/code.ts"],
  bundle: true,
  outfile: "dist/gamepad-code.js",
  target: "es2020",
  format: "iife",
});

copyFileSync("src/ui.html", "dist/gamepad-ui.html");

const code = readFileSync("dist/gamepad-code.js", "utf8");
if (code.includes("import(")) {
  console.error("Build failed check: dist/gamepad-code.js contains the text import( which Figma rejects on upload.");
  process.exit(1);
}
console.log("Built dist/gamepad-code.js (" + code.length + " bytes) and dist/gamepad-ui.html. No import( text found.");
