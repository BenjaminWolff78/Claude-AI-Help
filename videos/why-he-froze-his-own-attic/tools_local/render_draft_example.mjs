// node scripts/render_draft_box.mjs <from> <to> [bundle: 1 = fresh] [x] [ns = measurement-only, falling snow off, to /home/claude/box/draft_ns/] -> /home/claude/box/draft/d_<from>.mp4 (270x480 draft previz, no lens/bloom)
import fs from "node:fs";
process.env.TEMP = process.env.TMP = process.env.TMPDIR = "/home/claude/box/rtmp";
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import path from "node:path";
const [a, b, fresh] = process.argv.slice(2, 5).map(Number), NS = process.argv.includes("ns"), HALF = process.argv.includes("half"), out = `/home/claude/box/${process.argv.includes("hq") ? "draft_hq" : HALF ? "draft_half" : NS ? "draft_ns" : "draft"}/d_${String(a).padStart(4, "0")}.mp4`;
const inputProps = { post: { dpr: HALF ? 0.5 : 0.25, cardK: 0.5, lens: false, bloom: false, msaa: 0, ...(NS ? { noSnow: true } : {}) } }, browserExecutable = "/usr/bin/google-chrome", chromiumOptions = { gl: "angle-egl", enableMultiProcessOnLinux: true };
const dir = "/home/claude/box/rtmp/bundle_draft";
const serveUrl = fresh || !fs.existsSync(dir + "/index.html") ? await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public"), outDir: dir }) : dir;
const composition = await selectComposition({ serveUrl, id: "BridgeShort", browserExecutable, chromiumOptions, inputProps });
const t0 = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out + ".part.mp4", inputProps, frameRange: [a, b], concurrency: 2, crf: process.argv.includes("hq") ? 8 : 23, scale: HALF ? 0.5 : 0.25, pixelFormat: "yuv420p", muted: true, browserExecutable, chromiumOptions, timeoutInMilliseconds: 900000 });
fs.renameSync(out + ".part.mp4", out); console.log("done", out, ((Date.now() - t0) / 1000).toFixed(0) + "s");
