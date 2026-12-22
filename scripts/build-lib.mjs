import { build } from "esbuild";
import { mkdirSync } from "node:fs";

mkdirSync("dist", { recursive: true });

await build({
  entryPoints: ["src/lib/index.ts"],
  bundle: true,
  outfile: "dist/lib.mjs",
  target: "es2020",
  format: "esm",
});
console.log("Built dist/lib.mjs for tests.");
