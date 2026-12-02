// node scripts/render_test17.mjs <from> <to> <out.mp4> [propsJSON]  - final-render settings (render_chunks17) on a short range, for diagnosis
import fs from "node:fs"; process.env.TEMP = process.env.TMP = "/home/claude/rtmp";
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import path from "node:path";
const [a, b] = process.argv.slice(2, 4).map(Number), out = process.argv[4], extra = process.argv[5] ? JSON.parse(process.argv[5]) : {};
const inputProps = { post: { dpr: 1.0, cardK: 1.0, lens: false, shadow: 2048 }, ...extra };
const browserExecutable = "/usr/bin/google-chrome", chromiumOptions = { gl: "angle-egl" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const cleanup = () => { try { fs.rmSync(serveUrl, { recursive: true, force: true }); } catch {} };
process.on("exit", cleanup);
const composition = await selectComposition({ serveUrl, id: "BridgeShort", browserExecutable, chromiumOptions, inputProps });
const t0 = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out + ".part.mp4", inputProps, frameRange: [a, b], concurrency: 1, crf: 14, pixelFormat: "yuv420p", muted: true,
  browserExecutable, chromiumOptions, timeoutInMilliseconds: 900000 });
fs.renameSync(out + ".part.mp4", out); console.log("done", out, ((Date.now() - t0) / 1000).toFixed(0) + "s");
