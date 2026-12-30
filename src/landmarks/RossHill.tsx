import * as THREE from 'three';
import { FloodContext, InkModel } from '../ink/InkModel';
import type { InkBuilder } from '../ink/InkBuilder';
import { bush, palm, tree } from '../ink/props';
import { Landmark } from './Landmark';

/**
 * Ross Hill is a narrow ridge, longer east to west, with the harbour channel at its foot.
 * 30 m elevation data flattens it, so the hill is part of the model and the church stands on top.
 */
const LONG = 3.7, WIDE = 2.65, TOP = 4, FLAT = 0.46;
const clamp = THREE.MathUtils.clamp;
function hillY(x: number, z: number) {
  const a = Math.atan2(z / WIDE, x / LONG), r = Math.hypot(x / LONG, z / WIDE) / (1 + 0.06 * Math.sin(3 * a + 1) + 0.045 * Math.sin(5 * a));
  const t = clamp((r - FLAT) / (1 - FLAT), 0, 1), y = TOP * (1 - t * t * (3 - 2 * t));
  return r > 1 ? -(r - 1) * 9 : y + Math.sin(x * 3.1 + z * 2.3) * Math.sin(z * 4.1 - x) * 0.13 * Math.sin(Math.PI * t);
}
const onHill = (a: number, r: number) => [Math.cos(a) * LONG * r, Math.sin(a) * WIDE * r] as const;

/** The slopes, in two greens: scrub towards the foot, dry grass above. */
function slopes(low: boolean) {
  const pos: number[] = [], rings = 13, seg = 44, at = (i: number, j: number) => { const [x, z] = onHill((j / seg) * Math.PI * 2, (i / rings) * 1.16); return [x, hillY(x, z), z]; };
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < seg; j++)
      for (const t of [[at(i, j), at(i + 1, j + 1), at(i + 1, j)], [at(i, j), at(i, j + 1), at(i + 1, j + 1)]]) {
        a.fromArray(t[0]); b.fromArray(t[1]); c.fromArray(t[2]);
        const n = b.clone().sub(a).cross(c.clone().sub(a));
        if (n.lengthSq() < 1e-10) continue;
        if ((i > 7 + Math.sin(j * 0.57) * 1.2) === low) pos.push(...t[0], ...t[1], ...t[2]);
      }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const TURNS = Math.PI * 3.1;
/** How far out the road runs at angle `a`, on its first and second time round. */
const nearRoad = (a: number, r: number) => [0, 1].some((lap) => { const k = (((a - 0.35) % (Math.PI * 2)) + lap * Math.PI * 2) / TURNS; return k <= 1 && Math.abs(0.95 - k * 0.42 - r) < 0.1; });
/** A road cut into the slope, climbing one and a half times around the hill, with a stone wall below it. */
function road(b: InkBuilder) {
  const n = 110, top: number[] = [], wall: number[] = [];
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n, a = 0.35 + k * TURNS, r = 0.95 - k * 0.42, [ix, iz] = onHill(a, r - 0.055), [ox, oz] = onHill(a, r + 0.055), y = hillY(ix, iz) + 0.05;
    return [[ix, y, iz], [ox, y, oz], [ox, y - 0.42, oz]];
  });
  for (let i = 0; i < n; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    top.push(...p[0], ...q[1], ...p[1], ...p[0], ...q[0], ...q[1]);
    wall.push(...p[1], ...q[2], ...p[2], ...p[1], ...q[1], ...q[2]);
  }
  for (const [list, color] of [[top, '#efe4cc'], [wall, '#b99a72']] as const) {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    g.computeVertexNormals();
    b.raw(g, 0, 0, 0, color, { center: true, edges: false });
  }
}

function buildHill(b: InkBuilder) {
  b.raw(slopes(false), 0, 0, 0, '#a3b96c', { center: true, edges: false });
  b.raw(slopes(true), 0, 0, 0, '#84a558', { center: true, edges: false });
  road(b);
  // Laterite breaking through the slope
  for (let i = 0; i < 15; i++) {
    const [x, z] = onHill(i * 2.399 + 0.9, 0.62 + ((i * 0.37) % 1) * 0.3);
    if (z > 0 && Math.abs(x - 0.55) < 0.6) continue;
    b.ball(0.2 + (i % 4) * 0.06, x, hillY(x, z), z, i % 2 ? '#b98a5e' : '#a87a52', 0.16, 0.2);
  }
  // Trees on the slopes, thinning out near the top so the church stays in view
  for (let i = 0; i < 60; i++) {
    const a = i * 2.399, r = 0.6 + ((i * 0.618) % 1) * 0.36, [x, z] = onHill(a, r);
    if (z > 0 && Math.abs(x - 0.55) < 0.5) continue; // the stairs
    if (z > -0.5 && nearRoad(a, r)) continue;
    if (i % 3) tree(b, x, hillY(x, z) - 0.06, z, 0.72 + (i % 5) * 0.08, (i % 7) / 7); else bush(b, x, hillY(x, z), z, 0.8, (i % 4) / 4);
  }
}

/** The pilgrims' stair, straight up the south face, with white parapets and an arch at the bottom. */
function buildSteps(b: InkBuilder) {
  const WHITE = '#fbf8f0', x = 0.55, n = 24;
  for (let i = 0; i < n; i++) {
    const z = 2.75 - i * 0.075, y = Math.max(0, hillY(x, z)) + 0.05;
    b.box(0.46, 0.5, 0.09, x, y - 0.46, z, i % 2 ? '#efe4cc' : '#dccba8', { edges: false });
    for (const s of [-1, 1]) b.box(0.05, 0.62, 0.09, x + s * 0.25, y - 0.46, z, WHITE, { edges: false });
  }
  for (const s of [-1, 1]) b.box(0.13, 0.75, 0.13, x + s * 0.3, 0, 2.86, WHITE);
  b.box(0.86, 0.13, 0.16, x, 0.75, 2.86, WHITE); b.gable(0.5, 0.2, 0.16, x, 0.88, 2.86, WHITE);
  b.box(0.03, 0.2, 0.03, x, 1.06, 2.86, '#4a443c', { edges: false }); b.box(0.12, 0.03, 0.03, x, 1.16, 2.86, '#4a443c', { edges: false });
  for (const s of [-1, 1]) b.lamp(0.09, 0.09, 0.09, x + s * 0.3, 0.88, 2.86);
}

/** White-walled church with pointed windows and a bell tower. */
function buildChurch(b: InkBuilder) {
  const WALL = '#fbf7ec', ROOF = '#b5563c', TRIM = '#ffffff', STONE = '#dccba8';
  b.box(4.4, 0.4, 2.5, -0.15, -0.36, 0.1, STONE);
  // Nave with buttresses, pointed windows and a steep tiled roof
  b.box(2.7, 1.05, 1.15, -0.45, 0.04, 0, WALL);
  b.gable(2.86, 0.95, 1.4, -0.45, 1.09, 0, ROOF);
  b.box(2.9, 0.06, 0.06, -0.45, 2.02, 0, TRIM, { edges: false });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      if (i < 4) b.arch(0.24, 0.66, -1.48 + i * 0.56, 0.26, s * 0.585, s > 0 ? 'z' : '-z', { frame: TRIM });
      b.box(0.11, 0.8, 0.2, -1.76 + i * 0.56, 0.04, s * 0.64, TRIM);
    }
    b.box(0.7, 0.62, 0.42, -1.2, 0.04, s * 0.8, WALL); b.box(0.8, 0.05, 0.55, -1.2, 0.68, s * 0.8, ROOF, { rx: s * 0.35 });
  }
  b.cyl(0.55, 0.55, 0.95, -1.8, 0.04, 0, WALL, { seg: 10 }); b.cyl(0.02, 0.66, 0.6, -1.8, 0.99, 0, ROOF, { seg: 10 });
  // Tower: door, round window, belfry, spire
  b.box(0.92, 2.3, 0.92, 1.25, 0.04, 0, WALL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(0.16, 2.5, 0.16, 1.25 + sx * 0.44, 0.04, sz * 0.44, TRIM); b.cyl(0.01, 0.11, 0.34, 1.25 + sx * 0.44, 2.54, sz * 0.44, ROOF, { seg: 4, ry: Math.PI / 4 }); }
  for (const y of [1, 1.62, 2.32]) b.box(1.04, 0.07, 1.04, 1.25, y, 0, TRIM);
  for (const [f, x, z] of [['x', 1.72, 0], ['z', 1.25, 0.47]] as const) {
    b.arch(0.36, 0.74, x, 0.08, z, f, { frame: TRIM, color: '#d98a4a' });
    b.arch(0.24, 0.52, x, 1.72, z, f, { frame: TRIM });
    b.pane(0.24, 0.24, f === 'x' ? x + 0.012 : x, 1.2, f === 'z' ? z + 0.012 : z, f, '#8fd0e0');
  }
  b.cyl(0.02, 0.66, 1.65, 1.25, 2.39, 0, '#8a97a0', { seg: 4, ry: Math.PI / 4 });
  b.box(0.06, 0.5, 0.06, 1.25, 3.98, 0, '#4a443c', { edges: false }); b.box(0.3, 0.06, 0.06, 1.25, 4.24, 0, '#4a443c', { edges: false });
  palm(b, -2.6, 0, 1, 0.85, 2); bush(b, 0.1, 0.05, 1.15, 0.7, 0.6);
}

export const RossHill = () => (
  <Landmark id="ross-hill">
    <FloodContext value="dim"><InkModel build={buildHill} /></FloodContext>
    <InkModel build={buildSteps} />
    <InkModel build={buildChurch} position={[0, TOP + 0.02, -0.12]} scale={0.74} />
  </Landmark>
);
