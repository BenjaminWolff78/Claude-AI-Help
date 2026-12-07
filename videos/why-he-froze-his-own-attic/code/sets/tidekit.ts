// Kit for "Why Beach Drivers Head for the Waves" (p17, 2026-12-01, master prompt v36): the beach ground with a dry/wet
// blend that follows the tide (everything below the height L + band is dark hard wet sand), the swash film and foam lace
// along the waterline, a big breaking wave (rise, curl, crash, spread), sand sprays, dune grass and sand fences, umbrellas,
// coolers, towels, a lifeguard tower with a live clock, a 3D crab and lit 3D gulls.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { phMat } from "../ph";
import { swayMaterial } from "../sway";
import { NOINK } from "../ink";
import { canvasTex, TAU, cl, sm, hsh } from "./harborkit";
import { mist } from "../setkit";
import type { V3 } from "./types";

export { TAU, cl, sm, hsh };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ------------------------------------------------------------------ the beach profile --------------------------------------
/** the dune toe (z where the flat beach meets the dune): 13.5 m up the beach, closing in to 5.5 m at the exit ramp end */
export const duneToe = (x: number) => 13.5 - 8.0 * sm(x, 44, 64);
export const SLOPE = 0.075;
/** ground height of the beach (set-local metres): a gentle slope up from the sea, a dune ridge behind, a road behind that */
const TG0 = (x: number, z: number) => {
  const zt = duneToe(x), base = SLOPE * Math.min(z, zt);
  const dz = z - zt;
  const dune = dz <= 0 ? 0 : 3.0 * sm(dz, 0, 7) + 0.45 * Math.sin(0.21 * x + 0.5) * sm(dz, 2, 6) - 0.9 * sm(dz, 10, 15);
  const ripple = 0.035 * Math.sin(0.83 * x + 0.31 * z) + 0.025 * Math.sin(1.7 * x - 0.9 * z + 1.3) + (dz > 0 ? 0.12 * Math.sin(0.55 * x + 0.8 * z) * sm(dz, 1, 4) : 0);
  return base + dune + ripple;
};
/** p17 build: the dune is cut down to just under the exit ramp's deck (x 66, z 3.8 -> 13.6, 0.3 -> 3.2 m; the road above), so the
 *  boardwalk sits in a notch instead of disappearing inside the dune (same numbers as tidepath's rampY) */
const rampDeck = (z: number) => (z <= 3.8 ? 0.3 : z >= 13.6 ? 3.2 : 0.3 + (2.9 * (z - 3.8)) / 9.8);
export const TG = (x: number, z: number) => {
  const g = TG0(x, z), dx = Math.abs(x - 66);
  if (dx > 6.5 || z < 2.5 || z > 16.5) return g;
  const cut = rampDeck(z) - 0.1, k = sm(dx, 2.4, 6.5) + (1 - sm(z, 2.5, 3.5)) + sm(z, 15.0, 16.5);
  return Math.min(g, lerp(cut, g, cl(k)));
};
/** the z where the beach reaches height h at x (the waterline when h = L), by bisection on the monotonic beach face */
export const zAtH = (x: number, h: number) => {
  let a = -60, b = duneToe(x) + 6;
  for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (TG(x, m) < h) a = m; else b = m; }
  return (a + b) / 2;
};

// ------------------------------------------------------------------ the ground --------------------------------------------------
export type GroundU = { uL: { value: number }; uBand: { value: number }; uSwash: { value: number } };
/** the beach heightfield: dry sand (coast_sand_01) blended into dark wet sand (damp_beach_sand) below the height uL + uBand,
 *  glossy in the swash film below uL + uSwash. A rectangular hole can be left for nothing (all solid). */
export const beachGround = (parent: THREE.Object3D, X0: number, X1: number, Z0: number, Z1: number, step: number) => {
  const nx = Math.round((X1 - X0) / step), nz = Math.round((Z1 - Z0) / step);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const P = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, TG(x, z)); uv.setXY(i, x / 3.0, z / 3.0); }
  g.computeVertexNormals(); g.setAttribute("uv1", uv.clone());
  const dry = phMat("coast_sand_01", 1, 1, { tint: "#ffffff", rough: 1, env: 0.55, key: "tdDry" }).clone(); dry.color.setRGB(1.62, 1.52, 1.36);   // the photo is mid-tan (130,114,91): beach sand reads ~1.6x brighter
  const wetM = phMat("damp_beach_sand", 1, 1, { tint: "#b8a588", rough: 1, env: 0.6, key: "tdWet" });
  const U: GroundU = { uL: { value: 0 }, uBand: { value: 0.45 }, uSwash: { value: 0.15 } };
  const wetMap = wetM.map!;
  dry.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uWetMap: { value: wetMap } });
    sh.vertexShader = "varying float vWY;\n" + sh.vertexShader.replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\n vWY = (modelMatrix * vec4(transformed, 1.0)).y;");
    sh.fragmentShader = "uniform float uL; uniform float uBand; uniform float uSwash; uniform sampler2D uWetMap; varying float vWY;\n" + sh.fragmentShader
      .replace("#include <map_fragment>", `#include <map_fragment>
        float wetK = smoothstep(uL + uBand + 0.05, uL + uBand - 0.12, vWY);
        vec4 wc = texture2D(uWetMap, vMapUv * 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, wc.rgb * vec3(1.0, 0.95, 0.88), wetK);
        float filmK = smoothstep(uL + uSwash + 0.03, uL + uSwash - 0.05, vWY);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.84, 0.9), filmK * 0.7);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.45, smoothstep(uL + uBand + 0.05, uL + uBand - 0.12, vWY));
        roughnessFactor = mix(roughnessFactor, 0.08, smoothstep(uL + uSwash + 0.03, uL + uSwash - 0.05, vWY));`);
  };
  dry.customProgramCacheKey = () => "tideGround";
  const mesh = new THREE.Mesh(g, dry); mesh.receiveShadow = true; mesh.name = "tideGround"; parent.add(mesh);
  return { mesh, U, mat: dry };
};

// ------------------------------------------------------------------ swash film + foam lace -----------------------------------
export const foamLaceTex = () => canvasTex("tdFoamLace", 1024, 128, (g) => {
  g.clearRect(0, 0, 1024, 128);
  for (let i = 0; i < 900; i++) {
    const x = hsh(i) * 1024, y = 20 + 88 * hsh(i + 0.37) ** 1.6, r = 2 + 9 * hsh(i + 0.71);
    g.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * hsh(i + 0.13)})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 22);
});
/** a ribbon following a line of points (rebuilt each frame): rows of [inner, outer] vertices; returns setter */
export const ribbon = (parent: THREE.Object3D, n: number, mat: THREE.Material, order = 2) => {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx: number[] = [];
  for (let i = 0; i < n - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }   // up-facing
  for (let i = 0; i < n; i++) { uv[i * 4] = i / 6; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / 6; uv[i * 4 + 3] = 1; }
  g.setIndex(idx); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; m.receiveShadow = true; parent.add(m);
  return { mesh: m, set: (rows: [V3, V3][]) => { for (let i = 0; i < n; i++) { const r = rows[Math.min(i, rows.length - 1)]; pos.set(r[0], i * 6); pos.set(r[1], i * 6 + 3); } (g.attributes.position as THREE.BufferAttribute).needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere(); } };
};

// ------------------------------------------------------------------ the big breaking wave ------------------------------------
/** a breaker along x (length len) whose cross-section rises, curls, crashes and spreads (phase p 0..1), travelling toward +z.
 *  set(p, x0, zFront, base, H): the crest's lip sits over zFront at height base + H at the curl (p ~0.55). */
export type Breaker = { g: THREE.Group; set: (p: number, x0: number, zF: number, base: number, H: number, t: number) => void; sprays: THREE.Sprite[] };
export const breaker = (parent: THREE.Object3D, len: number, nx = 48): Breaker => {
  const g = new THREE.Group(); parent.add(g);
  const NC = 22; // points along the cross-section
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(nx * NC * 3), col = new Float32Array(nx * NC * 3), idx: number[] = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < NC - 1; j++) { const a = i * NC + j, b = a + 1, c = a + NC, d = c + 1; idx.push(a, c, b, b, c, d); }
  geo.setIndex(idx); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0, envMapIntensity: 0.7, side: THREE.DoubleSide });   // p17 look fix: opaque, satin (the glassy slab read as plastic)
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
  // p17 look fix: foam streaks and lace over the face, a ragged white band along the crest (a texture over the same surface)
  const uvA = new Float32Array(nx * NC * 2);
  for (let i = 0; i < nx; i++) for (let j = 0; j < NC; j++) { uvA[(i * NC + j) * 2] = (i / (nx - 1)) * len / 7; uvA[(i * NC + j) * 2 + 1] = j / (NC - 1); }
  geo.setAttribute("uv", new THREE.BufferAttribute(uvA, 2));
  const streakT = canvasTex("tdWaveStreak", 512, 512, (q) => {
    q.clearRect(0, 0, 512, 512);
    for (let i = 0; i < 170; i++) {   // streaks running from the crest (v 0.6 = canvas row 205; canvas rows run top-down) toward the lip and over the back
      const x0 = hsh(i + 0.11) * 512, y0 = 196 + 24 * hsh(i + 0.5), len2 = 40 + 170 * hsh(i + 0.9) ** 1.5, dirY = hsh(i + 0.3) < 0.72 ? -1 : 1, w = 1 + 3.5 * hsh(i + 0.77);
      q.strokeStyle = `rgba(255,255,255,${0.1 + 0.32 * hsh(i + 0.21)})`; q.lineWidth = w; q.beginPath(); q.moveTo(x0, y0);
      for (let k = 1; k <= 8; k++) { const u = k / 8; q.lineTo(x0 + 22 * Math.sin(u * 3.3 + i) + 10 * u * (hsh(i + 0.6) - 0.5), y0 + dirY * len2 * u); } q.stroke();
    }
    for (let i = 0; i < 900; i++) { const x = hsh(i + 0.42) * 512, y = 205 + 46 * (hsh(i + 0.63) - 0.5) * (0.4 + hsh(i + 0.1)), r = 2 + 8 * hsh(i + 0.29);   // the crest band
      q.fillStyle = `rgba(255,255,255,${0.35 + 0.6 * hsh(i + 0.37)})`; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); }
    for (let i = 0; i < 700; i++) { const x = hsh(i + 0.81) * 512, y = 82 * hsh(i + 0.07), r = 2 + 7 * hsh(i + 0.55);   // the lip's ragged foam
      q.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * hsh(i + 0.47)})`; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); }
  });
  streakT.wrapS = THREE.RepeatWrapping;
  const laceMat = new THREE.MeshStandardMaterial({ map: streakT, color: "#f6faf8", transparent: true, depthWrite: false, roughness: 0.55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const laceMesh = new THREE.Mesh(geo, laceMat); laceMesh.frustumCulled = false; laceMesh.renderOrder = 2; g.add(laceMesh);
  const deep = new THREE.Color("#0d4654"), light = new THREE.Color("#47bdb2"), foam = new THREE.Color("#f2f6f4"), tmp = new THREE.Color();
  const sprays: THREE.Sprite[] = [];
  for (let i = 0; i < 26; i++) { const s = mist(g, [0, 0, 0], 1.4, "#ffffff", 0); s.renderOrder = 7; sprays.push(s); }
  const prof = (p: number, s: number): [number, number, number] => {
    // s 0..1 along the section from the back (sea side, -z) over the crest to the lip; returns [dz, dy, foamK]
    const rise = sm(p, 0, 0.5), curl = sm(p, 0.35, 0.62), crash = sm(p, 0.6, 0.78), spread = sm(p, 0.72, 1);
    const back = -9 * (1 - 0.3 * crash);
    let dz: number, dy: number;
    if (s < 0.6) { const u = s / 0.6; dz = lerp(back, -0.6, u); dy = Math.sin(u * Math.PI * 0.5) ** 1.6; }
    else { const u = (s - 0.6) / 0.4; // the front: steep face then the lip curling forward and down
      const a = u * (Math.PI * 0.5 + 2.2 * curl);
      dz = -0.6 + Math.sin(a) * (0.9 + 1.4 * curl) * (1 - 0.6 * crash); dy = 1 - (1 - Math.cos(a)) * (0.55 + 0.25 * curl); }
    const h = rise * (1 - 0.82 * crash) * (1 - 0.6 * spread);
    // p17 look fix: foam only on the crest and the curling lip until it crashes (the whole face read as a white frosted slab)
    return [dz + 5.5 * spread * (s - 0.2), Math.max(-0.05, dy * h), cl(0.03 + 2.6 * (0.25 + curl) * Math.max(0, s - 0.8) + crash * (0.25 + 0.75 * sm(s, 0.45, 0.9)) + 0.9 * spread)];
  };
  const set = (p: number, x0: number, zF: number, base: number, H: number, t: number) => {
    g.visible = p > 0.001 && p < 0.999; if (!g.visible) return;
    for (let i = 0; i < nx; i++) {
      const u = i / (nx - 1), x = x0 + (u - 0.5) * len, edge = sm(u, 0, 0.18) * sm(1 - u, 0, 0.18);
      const ph = cl(p + 0.05 * Math.sin(u * 7 + 1.3) * (1 - edge * 0.5));
      for (let j = 0; j < NC; j++) {
        const s = j / (NC - 1), [dz, dy, fk] = prof(ph, s), k = (i * NC + j) * 3;
        pos[k] = x; pos[k + 1] = base + dy * H * (0.35 + 0.65 * edge) + 0.04 * Math.sin(x * 0.9 + t * 2 + s * 3); pos[k + 2] = zF + dz;
        // streaks running down the face, a bright translucent band under the lip, ragged foam on the lip and the whitewater
        const n1 = 0.5 + 0.5 * Math.sin(x * 1.9 + s * 6 + 2.2 * Math.sin(x * 0.41 + t * 0.3)), n2 = 0.5 + 0.5 * Math.sin(x * 4.3 - s * 11 + t * 1.7);
        const lit = cl(dy * 1.05 - 0.08 + 0.22 * (n1 - 0.5) + 0.25 * sm(s, 0.62, 0.8) * (1 - sm(s, 0.86, 0.95)));
        const fo = cl(fk * (0.75 + 0.5 * n2) - 0.08 * (1 - n1));
        tmp.copy(deep).lerp(light, lit).lerp(foam, fo);
        col[k] = tmp.r; col[k + 1] = tmp.g; col[k + 2] = tmp.b;
      }
    }
    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true; (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true; geo.computeVertexNormals();
    streakT.offset.x = (t * 0.02) % 1; laceMat.opacity = 0.45 + 0.4 * sm(p, 0.35, 0.65);
    const crash = sm(p, 0.55, 0.7) * (1 - sm(p, 0.74, 0.88));   // p17: a burst, not a fog bank
    sprays.forEach((s, i) => {
      const u = hsh(i + 0.3), a = (t * 0.9 + hsh(i)) % 1;
      s.position.set(x0 + (u - 0.5) * len * 0.8, base + H * (0.5 + 0.9 * a) * crash, zF + 0.6 + 1.8 * a);
      const sz = (1.0 + 2.0 * a) * (0.6 + crash); s.scale.set(sz, sz * 0.8, 1);
      (s.material as THREE.SpriteMaterial).opacity = 0.75 * crash * Math.sin(Math.PI * a);
    });
  };
  return { g, set, sprays };
};

// ------------------------------------------------------------------ sand spray (rooster tails) ------------------------------
export type Spray = { set: (on: number, from: V3, dir: V3, t: number, power?: number) => void };
export const sandSpray = (parent: THREE.Object3D, n: number, seed: number, col = "#f2dcae"): Spray => {
  const ms = Array.from({ length: n }, () => { const s = mist(parent, [0, -50, 0], 0.6, col, 0); s.renderOrder = 5; return s; });   // puffy dust masses
  const chunkG = new THREE.IcosahedronGeometry(0.035, 0), chunkM = new THREE.MeshStandardMaterial({ color: col, roughness: 1 }); chunkM.color.multiplyScalar(1.15);   // p17 look fix: 9 cm chunks read as floating rocks
  const chunks = new THREE.InstancedMesh(chunkG, chunkM, n); chunks.castShadow = true; chunks.frustumCulled = false; parent.add(chunks);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), Pp = new THREE.Vector3();
  return { set: (on, from, dir, t, power = 1) => {
    ms.forEach((s, i) => {
      const a = (t * 1.3 + hsh(i + seed)) % 1, sp = (0.7 + 0.6 * hsh(i + seed + 0.5)) * power;
      const x = from[0] + dir[0] * a * 3.2 * sp + (hsh(i * 1.7 + seed) - 0.5) * 0.6, z = from[2] + dir[2] * a * 3.2 * sp + (hsh(i * 2.3 + seed) - 0.5) * 0.6;
      const y = from[1] + (dir[1] * a * 4.0 - 4.5 * a * a) * sp + 0.2;
      s.position.set(x, Math.max(from[1] - 0.2, y), z); const sz = (0.9 + 2.6 * a) * (0.6 + 0.4 * power); s.scale.set(sz, sz * 0.8, 1);
      (s.material as THREE.SpriteMaterial).opacity = on * 0.95 * Math.sin(Math.PI * Math.min(1, a * 1.1));
      const b = (t * 1.7 + hsh(i + seed + 0.9)) % 1;
      Pp.set(from[0] + dir[0] * b * 4 * sp, from[1] + (dir[1] * b * 5.0 - 6 * b * b) * sp + 0.15, from[2] + dir[2] * b * 4 * sp);
      S.setScalar(on > 0.01 && Pp.y > from[1] - 0.3 ? (0.5 + hsh(i)) * (1 - 0.6 * b) : 0.0001); Q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), t * 5 + i);
      M.compose(Pp, Q, S); chunks.setMatrixAt(i, M);
    });
    chunks.instanceMatrix.needsUpdate = true;
  } };
};

// ------------------------------------------------------------------ dune grass + sand fence ---------------------------------
export const duneGrass = (parent: THREE.Object3D, spots: V3[], seed: number) => {
  const blade = new THREE.PlaneGeometry(0.045, 0.75, 1, 4).translate(0, 0.375, 0);
  const geos: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 9; k++) { const b = blade.clone(); const a = (k / 9) * TAU + hsh(k + seed); b.rotateZ((hsh(k + 0.3) - 0.5) * 0.7); b.rotateY(a); b.scale(1, 0.6 + 0.8 * hsh(k + 0.6), 1); b.translate(Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06); geos.push(b); }
  const merged = new THREE.BufferGeometry();
  { const pos: number[] = [], nor: number[] = [], uv: number[] = []; let off = 0; const id: number[] = [];
    for (const b of geos) { const p = b.attributes.position.array, n = b.attributes.normal.array, u = b.attributes.uv.array, ix = b.index!.array; for (let i = 0; i < p.length; i++) pos.push(p[i]); for (let i = 0; i < n.length; i++) nor.push(n[i]); for (let i = 0; i < u.length; i++) uv.push(u[i]); for (let i = 0; i < ix.length; i++) id.push(ix[i] + off); off += p.length / 3; }
    merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); merged.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); merged.setIndex(id); }
  const tex = canvasTex("tdGrassBlade", 32, 128, (gg) => { const gr = gg.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, "#5e6a34"); gr.addColorStop(0.5, "#9aa65a"); gr.addColorStop(1, "#d8cf8e"); gg.fillStyle = gr; gg.fillRect(0, 0, 32, 128); });
  const m = swayMaterial(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  const inst = new THREE.InstancedMesh(merged, m, spots.length); inst.castShadow = true; inst.receiveShadow = true;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  spots.forEach((p, i) => { Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), hsh(i + seed) * TAU); S.setScalar(0.7 + 0.8 * hsh(i * 3.1 + seed)); P.set(...p); M.compose(P, Q, S); inst.setMatrixAt(i, M); });
  parent.add(inst); return inst;
};
/** a sand fence: posts every 2 m with vertical slats wired between them, following pts (on the ground via hf) */
export const sandFence = (parent: THREE.Object3D, pts: [number, number][], hf: (x: number, z: number) => number, seed: number) => {
  const wood = phMat("weathered_planks", 1 / 1.2, 1 / 1.2, { tint: "#c4b294", rough: 1, env: 0.5, key: "tdFence" });
  const slats: [number, number, number, number][] = [], posts: [number, number, number][] = [];
  for (let s = 0; s < pts.length - 1; s++) {
    const [x0, z0] = pts[s], [x1, z1] = pts[s + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 0.11), yaw = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) { const u = i / n, x = lerp(x0, x1, u), z = lerp(z0, z1, u); if (hsh(i * 0.7 + s + seed) < 0.07) continue; slats.push([x, z, yaw, 0.95 + 0.22 * hsh(i + s * 9 + seed) - 0.25 * (hsh(i * 3 + seed) < 0.06 ? 1 : 0)]); }
    for (let i = 0; i <= Math.floor(L / 2); i++) { const u = (i * 2) / L; posts.push([lerp(x0, x1, u), lerp(z0, z1, u), yaw]); }
  }
  const sG = new THREE.BoxGeometry(0.035, 1, 0.012), pG = new THREE.CylinderGeometry(0.045, 0.05, 1.4, 8);
  const sI = new THREE.InstancedMesh(sG, wood, slats.length), pI = new THREE.InstancedMesh(pG, wood, posts.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
  slats.forEach(([x, z, yaw, h], i) => { const y = hf(x, z); E.set(0.04 * Math.sin(i * 1.3), yaw + Math.PI / 2, 0.05 * Math.sin(i * 0.7)); Q.setFromEuler(E); S.set(1, h, 1); P.set(x, y + h / 2 - 0.08, z); M.compose(P, Q, S); sI.setMatrixAt(i, M); });
  posts.forEach(([x, z], i) => { P.set(x, hf(x, z) + 0.6, z); Q.identity(); S.set(1, 1, 1); M.compose(P, Q, S); pI.setMatrixAt(i, M); });
  sI.castShadow = pI.castShadow = true; sI.receiveShadow = pI.receiveShadow = true; parent.add(sI, pI);
  // two wires
  const wire = new THREE.MeshStandardMaterial({ color: "#6a6660", roughness: 0.6, metalness: 0.6 });
  for (const hy of [0.2, 0.75]) for (let s = 0; s < pts.length - 1; s++) { const [x0, z0] = pts[s], [x1, z1] = pts[s + 1], L = Math.hypot(x1 - x0, z1 - z0); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L, 4), wire); w.position.set((x0 + x1) / 2, (hf(x0, z0) + hf(x1, z1)) / 2 + hy, (z0 + z1) / 2); w.rotation.set(Math.PI / 2, 0, 0); w.rotation.y = Math.atan2(x1 - x0, z1 - z0); w.rotation.order = "YXZ"; parent.add(w); }
};

// ------------------------------------------------------------------ beach props ---------------------------------------------
const stripeTex = (key: string, a: string, b: string, n = 8) => canvasTex(key, 256, 64, (g) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * 256) / n, 0, 256 / n + 1, 64); } });
export type Umbrella = { g: THREE.Group; canopy: THREE.Group; set: (t: number, wind: number) => void };
export const umbrella = (parent: THREE.Object3D, pos: V3, a: string, b: string, tilt = 0.12, yaw = 0, s = 1): Umbrella => {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw; g.scale.setScalar(s); parent.add(g);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.3, 8), new THREE.MeshStandardMaterial({ color: "#e8e4dc", roughness: 0.4, metalness: 0.4 })); pole.position.y = 1.0; pole.castShadow = true;
  const canopy = new THREE.Group(); canopy.position.y = 2.05; canopy.rotation.z = tilt; g.add(pole, canopy); pole.rotation.z = tilt; pole.position.x = -Math.sin(tilt) * 1.0;
  const tex = stripeTex("tdUmb" + a + b, a, b, 16); tex.wrapS = THREE.RepeatWrapping;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.42, 16, 2, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide })); cone.castShadow = true; cone.receiveShadow = true;
  const fr = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.07, 16, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide })); fr.position.y = -0.24;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: "#e8e4dc" })); tip.position.y = 0.23;
  canopy.add(cone, fr, tip);
  return { g, canopy, set: (t, wind) => { const f = wind * (0.04 * Math.sin(t * 7.1 + pos[0]) + 0.025 * Math.sin(t * 11.3 + pos[2])); canopy.rotation.x = f; canopy.scale.set(1 + 0.02 * wind * Math.sin(t * 9 + pos[0]), 1 - 0.04 * wind * Math.abs(Math.sin(t * 9 + pos[0])), 1); } };
};
export const cooler = (parent: THREE.Object3D, pos: V3, color: string, yaw = 0, s = 1) => {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw; g.scale.setScalar(s); parent.add(g);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.36, 0.38, 3, 0.04), new THREE.MeshStandardMaterial({ color, roughness: 0.45 })); body.position.y = 0.18;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.08, 0.4, 3, 0.03), new THREE.MeshStandardMaterial({ color: "#f2f0ea", roughness: 0.4 })); lid.position.y = 0.39;
  const hd = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: "#f2f0ea" })); hd.position.set(0.33, 0.3, 0); hd.rotation.y = Math.PI / 2;
  body.castShadow = lid.castShadow = true; g.add(body, lid, hd); return g;
};
export const towel = (parent: THREE.Object3D, pos: V3, a: string, b: string, yaw = 0, rx = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.7, 4, 6), new THREE.MeshStandardMaterial({ map: stripeTex("tdTwl" + a + b, a, b, 6), roughness: 1 }));
  m.rotation.set(-Math.PI / 2 + rx, 0, yaw); m.position.set(pos[0], pos[1] + 0.015, pos[2]); m.receiveShadow = true; parent.add(m); return m;
};
/** a lifeguard tower on stilts: hut with a red roof, a ramp, rails, a flag, a lifebuoy hook and a big live clock face */
export const lifeguardTower = (parent: THREE.Object3D, pos: V3, yaw: number, clockMat: THREE.Material) => {
  const g = new THREE.Group(); g.position.set(...pos); g.rotation.y = yaw; parent.add(g);
  const wood = phMat("blue_painted_planks", 1 / 1.4, 1 / 1.4, { tint: "#e6eef2", rough: 0.9, env: 0.6, key: "tdTower" });
  const red = new THREE.MeshStandardMaterial({ color: "#c8302a", roughness: 0.6 }), post = phMat("weathered_planks", 1, 1, { tint: "#b8a284", rough: 1, key: "tdPost" });
  for (const [x, z] of [[-1.1, -1.0], [1.1, -1.0], [-1.1, 1.0], [1.1, 1.0]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), post); p.position.set(x, 1.3, z); p.castShadow = true; g.add(p); }
  for (const y of [0.9, 1.8]) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.06), post); b.position.set(0, y, s * 1.0); b.rotation.z = s * 0.35; g.add(b); }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 2.9), post); deck.position.y = 2.65; deck.castShadow = deck.receiveShadow = true; g.add(deck);
  const hut = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 2.2), wood); hut.position.set(0, 3.67, -0.2); hut.castShadow = hut.receiveShadow = true; g.add(hut);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 0.04), new THREE.MeshStandardMaterial({ color: "#2a3e4a", roughness: 0.1, metalness: 0.3 })); win.position.set(0, 3.95, 0.91); g.add(win);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.25, 0.9, 4), red); roof.position.set(0, 5.06, -0.2); roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.9), post); r.position.set(s * 1.55, 3.2, 0); g.add(r); }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.05, 0.05), post); rail.position.set(0, 3.2, 1.42); g.add(rail);
  for (let i = 0; i < 7; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.5, 0.04), post); sp.position.set(-1.5 + i * 0.5, 2.95, 1.42); g.add(sp); }
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 4.0), post); ramp.position.set(0.9, 1.35, 3.1); ramp.rotation.x = 0.72; ramp.castShadow = true; g.add(ramp);
  // the clock face over the window (canvas updated by the set)
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 28), red); ring.rotation.x = Math.PI / 2; ring.position.set(-0.75, 4.95, 0.93); g.add(ring);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.44, 28), clockMat); face.position.set(-0.75, 4.95, 0.98); g.add(face);
  // flag
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), new THREE.MeshStandardMaterial({ color: "#e8e4dc", metalness: 0.5, roughness: 0.4 })); pole.position.set(1.2, 6.0, -0.9); g.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55, 6, 2), new THREE.MeshStandardMaterial({ color: "#e8402a", side: THREE.DoubleSide, roughness: 0.8 })); flag.position.set(1.66, 6.9, -0.9); g.add(flag);
  return { g, flag, deckY: 2.72 };
};
/** a 3D crab (orange shell, legs, two claws) */
export const crab = (parent: THREE.Object3D, s = 1) => {
  const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g);
  const sh = new THREE.MeshStandardMaterial({ color: "#d4502a", roughness: 0.5 }), dk = new THREE.MeshStandardMaterial({ color: "#8a2a16", roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), sh); body.scale.set(1.3, 0.5, 1); body.position.y = 0.07; g.add(body);
  const legs: THREE.Mesh[] = [];
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.13, 5), dk); l.position.set(sd * 0.12, 0.05, -0.05 + i * 0.05); l.rotation.z = sd * 1.0; g.add(l); legs.push(l); }
  for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), sh); c.scale.set(1, 0.7, 1.4); c.position.set(sd * 0.08, 0.08, 0.13); g.add(c); }
  for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshStandardMaterial({ color: "#111" })); e.position.set(sd * 0.03, 0.13, 0.07); g.add(e); }
  g.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
  return { g, set: (t: number, walk: number) => legs.forEach((l, i) => { l.rotation.x = walk * 0.4 * Math.sin(t * 22 + i * 1.7); }) };
};
/** lit 3D gulls circling (white body, grey wings with black tips) */
export const gulls3 = (parent: THREE.Object3D, n: number, c: V3, rad: number) => {
  const wm = new THREE.MeshStandardMaterial({ color: "#f4f4f2", roughness: 0.7, side: THREE.DoubleSide }), gm = new THREE.MeshStandardMaterial({ color: "#a8acb4", roughness: 0.7, side: THREE.DoubleSide }), tm = new THREE.MeshStandardMaterial({ color: "#2a2c32", roughness: 0.7, side: THREE.DoubleSide });
  const gs = Array.from({ length: n }, (_, i) => {
    const g = new THREE.Group(); g.rotation.order = "YXZ";
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), wm); bd.scale.set(0.8, 0.8, 2.2); g.add(bd);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), wm); hd.position.set(0, 0.05, 0.24); g.add(hd);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.08, 6), new THREE.MeshStandardMaterial({ color: "#e8b028" })); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.04, 0.33); g.add(bk);
    const wings: THREE.Group[] = [];
    for (const s of [-1, 1]) { const w = new THREE.Group(); const a = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16).rotateX(-Math.PI / 2).translate(s * 0.25, 0, 0), gm); const b = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1).rotateX(-Math.PI / 2).translate(s * 0.58, 0, -0.02), tm); w.add(a, b); g.add(w); wings.push(w); w.userData.s = s; }
    g.userData = { wings, i }; parent.add(g); return g;
  });
  return (t: number) => gs.forEach((g, i) => {
    const sp = 0.25 + 0.06 * (i % 3), a = t * sp + i * 2.1, rr = rad * (0.6 + 0.4 * ((i * 7) % 5) / 5);
    g.position.set(c[0] + Math.cos(a) * rr, c[1] + (i % 4) * 0.9 + Math.sin(t * 0.7 + i) * 0.4, c[2] + Math.sin(a) * rr * 0.5);
    g.rotation.y = -a; g.rotation.z = Math.sin(t * 0.6 + i) * 0.25;
    const f = Math.sin(t * 7 + i * 2) * 0.55; (g.userData.wings as THREE.Group[]).forEach((w) => { w.rotation.z = (w.userData.s as number) * f; });
  });
};
export { RoundedBoxGeometry, NOINK };

/** a tileable water normal map drawn on a canvas (the shared waternormals.jpg is not in this public store) */
export const waterNormTex = () => {
  const N = 512, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d")!, im = g.createImageData(N, N);
  const W: [number, number, number, number][] = [[3, 1, 0.5, 0.3], [-2, 4, 0.35, 1.1], [5, -3, 0.25, 2.0], [1, 7, 0.18, 0.7], [-7, 2, 0.14, 2.6], [9, 5, 0.09, 1.7], [-4, -11, 0.07, 0.2], [13, -6, 0.05, 3.1]];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0; const u = (x / N) * TAU, v = (y / N) * TAU;
    for (const [kx, ky, a, ph] of W) { const c = Math.cos(kx * u + ky * v + ph) * a; dx += c * kx; dy += c * ky; }
    const nx = -dx * 0.06, ny = -dy * 0.06, l = Math.hypot(nx, ny, 1), k = (y * N + x) * 4;
    im.data[k] = (nx / l * 0.5 + 0.5) * 255; im.data[k + 1] = (ny / l * 0.5 + 0.5) * 255; im.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36); t.colorSpace = THREE.NoColorSpace; return t;
};
