# v37b code patches (from the pizza-box video)

Apply these to the pipeline's own files (paths as in the cloned template).

## world.ts: stable shadows (0d.4g)
In the light rig, size the shadow box ONCE per shot (from the shot's sun-reference camera cR) and snap its centre to whole texels in
light space, instead of following every frame's look point and distance:

```ts
const dR = Math.hypot(cR.look[0] - cR.pos[0], cR.look[1] - cR.pos[1], cR.look[2] - cR.pos[2]);
const Rr = THREE.MathUtils.clamp(dR * 1.2 + 8, 12, 60), tex = (2 * Rr) / this.sun.shadow.mapSize.x;
const lx = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), sunDir).normalize(), ly = new THREE.Vector3().crossVectors(sunDir, lx);
const px = look.dot(lx), py = look.dot(ly), ctr = look.clone().addScaledVector(lx, Math.round(px / tex) * tex - px).addScaledVector(ly, Math.round(py / tex) * tex - py);
this.sun.position.copy(ctr).addScaledVector(sunDir, 200); this.sun.target.position.copy(ctr);
```

## world.ts: effect cards with an opacity draw soft (0d.4b)
Cut-out cards (alphaTest 0.5) ignored `op`, so wind and speed lines popped on and off at full strength and their gradient tails were
clipped at 50%:

```ts
e.use(!!sp.soft || sp.op !== undefined); e.soft.opacity = sp.op ?? 1;
```

## Sign and tag text is fitted to its tag (0d.4h)
```ts
g.font = "bold 70px 'DejaVu Sans', sans-serif"; const fw = g.measureText(txt).width, fs = Math.min(70, Math.floor((70 * 456) / Math.max(1, fw)));
g.font = `bold ${fs}px 'DejaVu Sans', sans-serif`;
```

## Treadmill props cast no shadow (0d.4e)
Poles, posts and trees that scroll past at road speed: `castShadow = false` (their shadows flash across car interiors in one frame).

## Effects by frame range, faded at both ends (0d.4c)
Scope an effect by frame range (`f >= a && f < b`), not by shot id, and multiply its opacity by `sm(f, a, a + 12) * (1 - sm(f, b - 12, b))`.

## Measurement-only switch
Sets read `getInputProps().post.noSnow` and draw no falling snow when it is set (a diagnostic render for the kit's tracker; never the
delivered video).
