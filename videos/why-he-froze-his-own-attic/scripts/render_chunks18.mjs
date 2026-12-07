// final render in chunks (resumable): out/chunks/c_<from>.mp4, then concat. angle-egl (Mesa llvmpipe) is ~4x faster than swangle here.
import fs from "node:fs"; process.env.TEMP = process.env.TMP = "/home/claude/rtmp";
import { bundle } from "@remotion/bundler"; import { renderMedia, selectComposition } from "@remotion/renderer"; import path from "node:path";
const TOTAL = 1880, N = Number(process.env.CHUNK || 80), dir = "out/chunks18"; fs.mkdirSync(dir, { recursive: true });
const inputProps = { post: { dpr: 1.0, cardK: 1.0, lens: false, shadow: 2048 } };   // 2026-11-25 (v28 6.16): full-resolution buffer, NO lens pass (it cost 0.17 sharpness on the shoes video)
const browserExecutable = "/usr/bin/google-chrome", chromiumOptions = { gl: "angle-egl" };
const serveUrl = process.env.SERVE_URL || await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });   // SERVE_URL: reuse one bundle across runs
const composition = await selectComposition({ serveUrl, id: "BridgeShort", browserExecutable, chromiumOptions, inputProps });
const A0 = Number(process.argv[2] ?? 0), B0 = Number(process.argv[3] ?? TOTAL - 1);
// p17 (from p16): the bundle is deleted on exit; the render-progress mod file is written at the start and after every chunk
const cleanup = () => { if (process.env.SERVE_URL) return; try { fs.rmSync(serveUrl, { recursive: true, force: true }); } catch {} };
process.on("exit", cleanup); process.on("SIGTERM", () => { cleanup(); process.exit(1); }); process.on("SIGINT", () => { cleanup(); process.exit(1); });
const times = [];
const progress = (stage) => { const done = fs.readdirSync(dir).filter((x) => /^c_\d+\.mp4$/.test(x)).length, fd = Math.min(TOTAL, done * N);
  const fpm = times.length ? N / (times.reduce((p, q) => p + q, 0) / times.length) * 60 : 4;
  fs.writeFileSync("/home/claude/.render-progress.json", JSON.stringify({ title: "Why He Froze His Own Attic", stage, step: "8 of 10: final render", framesDone: fd, totalFrames: TOTAL,
    framesPerMin: Math.round(fpm * 10) / 10, capFrames: B0, tailMin: 0, etaMin: Math.round((TOTAL - fd) / fpm), updatedAt: new Date().toISOString() })); };
progress("rendering");
for (let a = A0; a <= B0; a += N) {
  const b = Math.min(TOTAL - 1, B0, a + N - 1), out = `${dir}/c_${String(a).padStart(4, "0")}.mp4`;
  if (fs.existsSync(out)) { console.log("skip", out); continue; }
  const t0 = Date.now(); let last = 0;
  await renderMedia({ composition, serveUrl, codec: "h264", outputLocation: out + ".part.mp4", inputProps, frameRange: [a, b], concurrency: 1, crf: 14, pixelFormat: "yuv420p", muted: true,
    browserExecutable, chromiumOptions, timeoutInMilliseconds: 900000,
    onProgress: ({ renderedFrames }) => { if (renderedFrames - last >= 30) { last = renderedFrames; console.log(out, renderedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); } } });
  fs.renameSync(out + ".part.mp4", out); times.push((Date.now() - t0) / 1000); console.log("done", out, ((Date.now() - t0) / 1000).toFixed(0) + "s"); progress("rendering");
}
progress(B0 >= TOTAL - 1 ? "finishing" : "paused"); console.log("ALL DONE");
