import path from "node:path"; import { bundle } from "@remotion/bundler";
process.env.TEMP = process.env.TMP = "/home/claude/rtmp";
// PUB_DIR: a folder of symlinks to the real assets; the bundler forwards links instead of copying 641 MB into every bundle
const u = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve(process.env.PUB_DIR || "public") });
console.log("BUNDLE " + u);
