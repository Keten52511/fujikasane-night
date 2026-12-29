// Builds the static GitHub Pages bundle into ./assets/.
// Run with Bun: `bun install && bun run build`
// All asset URLs are relative (publicPath "./assets/"), so the page works
// from any subpath, e.g. https://<user>.github.io/fujikasane-night/.
import tailwind from "bun-plugin-tailwind";
import { rm } from "node:fs/promises";

await rm("./assets", { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ["./src/main.tsx"],
  outdir: "./assets",
  target: "browser",
  minify: true,
  publicPath: "./assets/",
  naming: {
    entry: "app.[ext]",
    chunk: "[name].[hash].[ext]",
    asset: "[name].[hash].[ext]",
  },
  plugins: [tailwind],
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

for (const output of result.outputs) {
  console.log(output.path, `${(output.size / 1024).toFixed(1)} KiB`);
}
