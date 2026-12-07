import * as THREE from "three";
import { hsh } from "./mailkit";
import type { V3 } from "./types";
// v37b falling snow for three.js (from the pizza-box video): near-lens fade in the vertex shader, treadmill slide (dz),
// streaks (180-degree shutter), and zMin/zMax so a flow starts and stops by travelling in or out. Imports needed: THREE, V3, hsh.
// ---------------------------------------------------------------- falling snow ----------------------------------------------
export type Snow = { mesh: THREE.InstancedMesh; set: (t: number, k: number, dz?: number, streak?: number, zMin?: number, zMax?: number) => void };
/** sizeK scales the flakes (1 = 6-14 mm). set(t, k, dz, streak): dz slides the field toward -z by dz metres (wrapped in the box: snow
 *  rushing past a treadmill car), streak stretches each flake along z by that many metres (a 180-degree shutter's motion blur). */
export const snowfall = (n: number, box: [V3, V3], seed = 1, sizeK = 1, fade0 = 1.6, fade1 = 3.6): Snow => {
  const mat = new THREE.MeshStandardMaterial({ color: "#f4f8ff", roughness: 0.7, emissive: "#9fb4d8", emissiveIntensity: 0.25 });
  // v37 CLEAN: a flake never blows up in front of the lens. Each flake shrinks to nothing inside fade0 of the camera (full size from fade1;
  // fast streaks use a wider fade, as a near streak crosses the frame in one frame and reads as a flash):
  // a flake (or a streak) passing the lens read as a white blob over a face, and the kit counted it as a hard cut.
  mat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
    vec4 snowC = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    transformed *= smoothstep(${fade0.toFixed(2)}, ${fade1.toFixed(2)}, distance(snowC.xyz, cameraPosition));`); };
  mat.customProgramCacheKey = () => `snowNearFade_${fade0}_${fade1}`;
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, n);   // detail 1: big near flakes read round, not as faceted rocks
  mesh.frustumCulled = false; mesh.castShadow = false;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const [a, b] = box, H = b[1] - a[1];
  const D = b[2] - a[2];
  const set: Snow["set"] = (t, k, dz = 0, streak = 0, zMin = -1e9, zMax = 1e9) => {
    mesh.visible = k > 0.01; if (!mesh.visible) return;
    for (let i = 0; i < n; i++) {
      const x0 = a[0] + hsh(i * 1.3 + seed) * (b[0] - a[0]), z0 = a[2] + hsh(i * 2.9 + seed) * (b[2] - a[2]), sp = 0.55 + 0.5 * hsh(i * 4.1 + seed);
      const y = b[1] - ((t * sp + hsh(i * 6.7 + seed) * H) % H);
      const zz = dz ? a[2] + ((((z0 - dz - a[2]) % D) + D) % D) : z0;
      P.set(x0 + 0.25 * Math.sin(t * 0.9 + i) + 0.4 * Math.sin(t * 0.31 + i * 0.7), y, zz + 0.2 * Math.cos(t * 0.7 + i * 1.3));
      const s = (0.006 + 0.008 * hsh(i * 8.3 + seed)) * k * sizeK * (zz > zMin && zz < zMax ? 1 : 0);   // zMin/zMax: a flow that starts or stops travels in with the flakes (nothing pops on the spot)
      if (streak > 0) { S.set(s * 0.8, s * 0.8, s + (streak / 2) * k); Q.identity(); }   // the streak fades in with k (no thin line popping in)
      else { S.set(s, s * 0.7, s); Q.setFromAxisAngle(P.clone().normalize(), t + i); }
      M.compose(P, Q, S); mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return { mesh, set };
};

