// node scripts/render_full_box.mjs <from> <to> [outDir=/home/claude/box/final/chunks] [fresh]  -> <outDir>/c_<from>.mp4, final quality, resumable
import fs from "node:fs";
process.env.TEMP = process.env.TMP = process.env.TMPDIR = "/home/claude/box/rtmp";
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import path from "node:path";
const a = Number(process.argv[2]), b = Number(process.argv[3]), dir = process.argv[4] || "/home/claude/box/final/chunks", fresh = process.argv.includes("fresh");
fs.mkdirSync(dir, { recursive: true });
const out = `${dir}/c_${String(a).padStart(4, "0")}.mp4`;
if (fs.existsSync(out)) { console.log("skip", out); process.exit(0); }
const inputProps = { post: { dpr: 1.0, cardK: 1.0, lens: true, bloom: true, shadow: 2048, ...(process.argv.includes("ns") ? { noSnow: true } : {}), ...(process.argv.includes("nolens") ? { lens: false } : {}) } }, browserExecutable = "/usr/bin/google-chrome", chromiumOptions = { gl: "angle-egl", enableMultiProcessOnLinux: true };
const bdir = "/home/claude/box/rtmp/bundle_final";
const serveUrl = fresh || !fs.existsSync(bdir + "/index.html") ? await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public"), outDir: bdir }) : bdir;
const composition = await selectComposition({ serveUrl, id: "BridgeShort", browserExecutable, chromiumOptions, inputProps });
const t0 = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out + ".part.mp4", inputProps, frameRange: [a, b], concurrency: 2, crf: 16, pixelFormat: "yuv420p", muted: true, browserExecutable, chromiumOptions, timeoutInMilliseconds: 1800000 });
fs.renameSync(out + ".part.mp4", out); console.log("done", out, ((Date.now() - t0) / 1000).toFixed(0) + "s");
