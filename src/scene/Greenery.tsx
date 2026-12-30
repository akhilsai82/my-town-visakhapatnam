import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDMARKS } from '../data/landmarks';
import { SITES } from '../data/sites';
import { seeded } from '../ink/InkBuilder';
import type { BuildFn } from '../ink/InkModel';
import { Stamp, blobs } from '../ink/instances';
import { inkHullMat, poolMat } from '../ink/materials';
import { palm, umbrella } from '../ink/props';
import { useTown } from '../store';
import { COAST, COVER, EDGES, coverAt, heightAt, lakeAt, seaAt, walk } from '../world/geo';
import { project } from '../world/projection';
import { Coverage, INFILL_ZOOM, farness, roadScale, treeScale, view } from '../world/view';

/** Trees are planted on the fly wherever the land cover calls for them, so the whole district costs nothing to store. */
const GREENS = ['#86a65f', '#769a55', '#93b06c', '#6b8f4d', '#7f9f5b', '#9bb673'].map((c) => new THREE.Color(c));
const COCONUT: BuildFn = (b) => palm(b, 0, 0, 0, 0.62);
const PARASOLS: BuildFn[] = ['#d3553a', '#2f8f9c', '#e8ae38'].map((c) => (b) => umbrella(b, 0, 0, 0, c, 0.5));
const hash = (i: number, j: number, k: number) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647 / 7 | 0); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** How likely a grid spot is to hold a tree, by land cover. */
const ODDS: number[] = [];
ODDS[COVER.forest] = 0.97; ODDS[COVER.scrub] = 0.6; ODDS[COVER.park] = 0.34; ODDS[COVER.farm] = 0.07; ODDS[COVER.urban] = 0.12; ODDS[COVER.commercial] = 0.05; ODDS[COVER.industrial] = 0.04; ODDS[COVER.military] = 0.13; ODDS[COVER.wetland] = 0.12; ODDS[COVER.quarry] = 0.03; ODDS[COVER.open] = 0.1;

const CAP = 26000;
/** A low-poly dome: the underside is never seen, so it is left out. */
const crown = (() => {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, n = g.attributes.normal, pos: number[] = [], nor: number[] = [];
  for (let i = 0; i < p.count; i += 3) if (p.getY(i) + p.getY(i + 1) + p.getY(i + 2) > -1.1) for (let k = i; k < i + 3; k++) { pos.push(p.getX(k), p.getY(k) * 0.86, p.getZ(k)); nor.push(n.getX(k), n.getY(k), n.getZ(k)); }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
})();
const sites = SITES.map((s) => ({ x: project(s.lat, s.lon)[0], z: project(s.lat, s.lon)[1], size: LANDMARKS.find((l) => l.id === s.id)?.size, reach: s.reach ?? 0, clear: s.clear, r: 0 }));

/** Palms and parasols along the real shore, wherever it is sand rather than cliff or dock. */
const BEACH = (() => {
  const rnd = seeded(12), palms: number[][] = [], shades: number[][] = [], rocks: number[][] = [];
  const busy = [[17.7145, 83.322, 16], [17.782, 83.386, 9], [17.7655, 83.362, 6], [17.6545, 83.266, 7], [17.889, 83.455, 7], [17.724, 83.343, 6]].map(([a, b, r]) => [...project(a, b), r]);
  for (const p of walk(COAST, 0.75)) {
    if (Math.hypot(p.x + 11, p.z - 29) < 10) continue; // the docks
    const nx = p.dz, nz = -p.dx; // inland
    const spot = (o: number) => [p.x + nx * o, p.z + nz * o] as const;
    const [bx, bz] = spot(1.7);
    const steep = heightAt(bx, bz) > 0.75;
    if (steep) { for (let i = 0; i < 2; i++) { const [x, z] = spot(-0.25 - rnd() * 0.55); if (seaAt(x, z) < 0) rocks.push([x, z, 0.1 + rnd() * 0.17, rnd() * 6]); } continue; }
    if ((coverAt(...spot(0.4)) & 127) !== COVER.sand) continue;
    const crowd = busy.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r);
    if (rnd() < (crowd ? 0.85 : 0.35)) { const [x, z] = spot(0.75 + rnd() * 0.4); palms.push([x, z, 0.8 + rnd() * 0.5, rnd() * 6.3]); }
    if (crowd && rnd() < 0.75) { const [x, z] = spot(0.28 + rnd() * 0.3); shades.push([x, z, 0.8 + rnd() * 0.3, Math.floor(rnd() * 3)]); }
  }
  return { palms, shades, rocks };
})();

/** Street lamps: every few hundred metres on main roads, closer together in the city. */
const LAMPS = EDGES.filter((e) => e.cls < 3).flatMap((e) => walk(e.line, e.oneway ? 3.2 : 2.1).map((p) => [p.x, heightAt(p.x, p.z) + 0.12, p.z] as const));

export function Greenery() {
  const low = useTown((s) => s.quality === 'low');
  const kit = useMemo(() => {
    const leaves = blobs(crown, undefined, CAP), lines = blobs(crown, inkHullMat, CAP);
    lines.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 16), 16);
    leaves.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3), 3);
    leaves.receiveShadow = true;
    const rocks = blobs(new THREE.DodecahedronGeometry(1), undefined, BEACH.rocks.length);
    rocks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BEACH.rocks.length * 3), 3);
    const lampGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const lamps = blobs(lampGeo, poolMat, LAMPS.length);
    lamps.renderOrder = 5;
    return { leaves, lines, rocks, lamps, palms: new Stamp(COCONUT, BEACH.palms.length, { strokes: false, shadow: true }), shades: PARASOLS.map((p) => new Stamp(p, BEACH.shades.length, { strokes: false })), cover: new Coverage() };
  }, []);
  useEffect(() => { kit.leaves.castShadow = !low; }, [kit, low]);
  useEffect(() => () => { kit.palms.dispose(); kit.shades.forEach((s) => s.dispose()); kit.leaves.dispose(); kit.lines.dispose(); kit.rocks.dispose(); kit.lamps.dispose(); }, [kit]);

  useFrame(() => {
    const { cover, leaves, lines, rocks, lamps, palms, shades } = kit;
    if (!cover.stale()) return;
    const k = treeScale(view.zoom), close = view.zoom > INFILL_ZOOM, A = leaves.instanceMatrix.array as Float32Array, B = lines.instanceMatrix.array as Float32Array, C = leaves.instanceColor!.array as Float32Array;
    const rim = 0.55 / view.zoom + 0.012; // ink thickness, about half a pixel when far away
    for (const s of sites) s.r = s.size ? s.reach * (s.size[0] + (s.size[1] - s.size[0]) * farness(view.zoom)) + 0.3 : s.clear * 0.7;
    let n = 0;
    const put = (arr: Float32Array, i: number, x: number, y: number, z: number, r: number, h: number, a: number) => {
      const o = i * 16, c = Math.cos(a) * r, s = Math.sin(a) * r;
      arr[o] = c; arr[o + 1] = 0; arr[o + 2] = -s; arr[o + 3] = 0; arr[o + 4] = 0; arr[o + 5] = h; arr[o + 6] = 0; arr[o + 7] = 0; arr[o + 8] = s; arr[o + 9] = 0; arr[o + 10] = c; arr[o + 11] = 0; arr[o + 12] = x; arr[o + 13] = y; arr[o + 14] = z; arr[o + 15] = 1;
    };
    const plant = (step: number, layer: number, size: number) => {
      const i0 = Math.floor(cover.x0 / step), i1 = Math.ceil(cover.x1 / step), j0 = Math.floor(cover.z0 / step), j1 = Math.ceil(cover.z1 / step);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          if (n >= CAP) return;
          const x = (i + 0.5 + (hash(i, j, layer) - 0.5) * 0.85) * step, z = (j + 0.5 + (hash(i, j, layer + 1) - 0.5) * 0.85) * step;
          const c = coverAt(x, z);
          if (c > 127 || !(hash(i, j, layer + 2) < (ODDS[c] ?? 0))) continue;
          if (seaAt(x, z) < 0.8 || lakeAt(x, z) < 0.35) continue;
          if (sites.some((s) => Math.abs(s.x - x) < s.r && Math.abs(s.z - z) < s.r * 0.72)) continue;
          const t = hash(i, j, layer + 3), r = size * (0.78 + t * 0.5) * (c === COVER.forest ? 1 : 0.72), y = heightAt(x, z) + r * (c === COVER.forest ? 0.3 : 0.62);
          put(A, n, x, y, z, r, r * 0.92, t * 6.28);
          put(B, n, x, y, z, r + rim, r * 0.92 + rim, t * 6.28);
          GREENS[Math.floor(hash(i, j, layer + 4) * GREENS.length)].toArray(C, n * 3);
          n++;
        }
    };
    plant(2.05, 1, 0.52 * k);
    if (close) plant(1.05, 11, 0.42 * k);
    for (const m of [leaves, lines]) { m.count = n; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; }
    leaves.instanceColor!.needsUpdate = true;
    lines.visible = !low;

    // The shore
    const q = 1 + (k - 1) * 0.6;
    palms.begin(); shades.forEach((s) => s.begin());
    for (const [x, z, s, a] of BEACH.palms) if (cover.has(x, z)) palms.add(x, heightAt(x, z), z, a, s * q);
    for (const [x, z, s, c] of BEACH.shades) if (cover.has(x, z)) shades[c].add(x, heightAt(x, z), z, 0, s * q);
    palms.end(); shades.forEach((s) => s.end());
    let r = 0;
    const RA = rocks.instanceMatrix.array as Float32Array, RC = rocks.instanceColor!.array as Float32Array;
    for (const [x, z, s, a] of BEACH.rocks) if (cover.has(x, z)) { put(RA, r, x, 0, z, s * q, s * q * 0.8, a); rockTone[r % 2].toArray(RC, r * 3); r++; }
    rocks.count = r; rocks.instanceMatrix.needsUpdate = true; rocks.instanceColor!.needsUpdate = true;
    let l = 0;
    const LA = lamps.instanceMatrix.array as Float32Array, glow = 1.35 * roadScale(view.zoom);
    for (const [x, y, z] of LAMPS) if (cover.has(x, z)) put(LA, l++, x, y, z, glow, 1, 0);
    lamps.count = l; lamps.instanceMatrix.needsUpdate = true;
  });
  return (
    <group dispose={null}>
      {[kit.leaves, kit.lines, kit.rocks, kit.lamps, kit.palms.group, ...kit.shades.map((s) => s.group)].map((o, i) => <primitive key={i} object={o} />)}
    </group>
  );
}
const rockTone = [new THREE.Color('#9c8468'), new THREE.Color('#b59c7c')];
