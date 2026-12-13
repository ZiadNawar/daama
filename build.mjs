import { copyFile, cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "esbuild";
import tailwind from "@tailwindcss/postcss";
import postcss from "postcss";

await mkdir("dist/assets/brand", { recursive: true });
const stylesheet = resolve("src/patient-directory.css");
const css = await postcss([tailwind()]).process(await readFile(stylesheet, "utf8"), {
  from: stylesheet,
  to: "dist/patient-directory.css",
  map: false,
});
await writeFile("dist/patient-directory.css", css.css);
await build({
  entryPoints: ["src/patient-directory.tsx"],
  outfile: "dist/patient-directory.js",
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' },
});

for (const asset of ["assets/brand/wordmark-light.svg", "assets/brand/wordmark-dark.svg", "assets/placeholder.svg"]) {
  await copyFile(asset, `dist/${asset}`);
}
await cp("assets/fonts", "dist/assets/fonts", { recursive: true });
await copyFile("src/theme-init.js", "dist/theme-init.js");
await copyFile("src/index.html", "dist/index.html");
