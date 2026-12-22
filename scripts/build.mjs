import { build } from "esbuild";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";

mkdirSync("dist", { recursive: true });

await build({
  entryPoints: ["src/code.ts"],
  bundle: true,
  outfile: "dist/code.js",
  target: "es2020",
  format: "iife",
});

copyFileSync("src/ui.html", "dist/ui.html");

const code = readFileSync("dist/code.js", "utf8");
if (code.includes("import(")) {
  console.error("Build failed check: dist/code.js contains the text import( which Figma rejects on upload.");
  process.exit(1);
}
console.log("Built dist/code.js (" + code.length + " bytes) and dist/ui.html. No import( text found.");
