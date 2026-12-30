import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, seeded, type InkBuilder } from '../ink/InkBuilder';
import { bush, tree } from '../ink/props';
import { smooth, strip } from '../ink/strip';
import { Landmark, sketch } from './Landmark';

const px = sketch(1290, 330);

/** Enclosures and shelters: artwork x, y, roof colour, size, turn. */
const HUTS = ([
  [1172, 228, '#c96a4c', 1, 0.2], [1204, 198, '#c98a4e', 0.8, -0.3], [1106, 266, '#8a7a52', 1, 0.3], [1142, 266, '#c98a4e', 0.8, 0.5],
  [1412, 236, '#c96a4c', 0.8, 0.4], [1410, 268, '#d8b98a', 0.9, -0.3], [1464, 264, '#7f9a4e', 1, 0.2], [1488, 292, '#c98a4e', 0.7, -0.2],
  [1590, 338, '#8a7a52', 1, -0.4], [1086, 424, '#d8a86a', 1, 0.1], [1192, 440, '#d8b98a', 0.9, -0.5], [1270, 428, '#a08a68', 1, 0.2],
  [1370, 388, '#7a7a4e', 0.9, 0.2], [1366, 422, '#c98a4e', 1.1, -0.2], [1552, 470, '#7f98a0', 1, 0.3], [1150, 302, '#dfe3df', 0.7, 0.4], [1212, 412, '#c96a4c', 0.7, 0],
] as const).map(([sx, sy, roof, size, turn]) => { const [x, z] = px(sx, sy); return { x, z, roof, size, turn }; });

function buildHuts(b: InkBuilder) {
  for (const h of HUTS)
    b.at(h.x, 0.04, h.z, () => {
      b.box(1.1, 0.05, 0.9, 0, 0, 0, '#ead2a2');
      b.box(0.95, 0.42, 0.62, 0, 0.05, -0.05, '#f0dfba');
      b.gable(1.15, 0.32, 0.86, 0, 0.47, -0.05, h.roof);
      b.pane(0.24, 0.28, 0, 0.08, 0.27, 'z', LIT);
      for (const x of [-0.6, 0.6]) b.box(0.04, 0.2, 0.7, x, 0, 0.2, '#7c6440', { edges: false });
    }, h.turn, h.size * 0.95);
  // Round entrance pavilion
  const [x, z] = px(1558, 318);
  b.cyl(1, 1, 0.55, x, 0.04, z, '#f0dfba', { seg: 18 });
  b.cyl(0.35, 1.3, 0.5, x, 0.59, z, '#b99a6a', { seg: 18 });
  b.cyl(0.1, 0.5, 0.3, x, 1.09, z, '#a08258', { seg: 18 });
}

function elephant(b: InkBuilder, sx: number, sy: number, turn: number, s: number, c = '#9a9a9c') {
  const [x, z] = px(sx, sy);
  b.at(x, 0.04, z, () => {
    for (const lx of [-0.25, 0.25]) for (const lz of [-0.14, 0.14]) b.cyl(0.08, 0.09, 0.34, lx, 0, lz, c, { seg: 7, edges: false });
    b.ball(0.42, 0, 0.5, 0, c, 0.29, 0.27);
    b.ball(0.2, 0.46, 0.6, 0, c, 0.21, 0.19);
    for (const s2 of [-1, 1]) b.ball(0.06, 0.38, 0.6, s2 * 0.2, '#86868a', 0.17, 0.12);
    b.bar([0.62, 0.55, 0], [0.72, 0.1, 0], 0.09, c, { edges: false });
  }, turn, s);
}
function giraffe(b: InkBuilder, sx: number, sy: number, turn: number) {
  const [x, z] = px(sx, sy), c = '#e2ae5c';
  b.at(x, 0.04, z, () => {
    for (const lx of [-0.2, 0.2]) for (const lz of [-0.08, 0.08]) b.box(0.05, 0.5, 0.05, lx, 0, lz, '#c98f45', { edges: false });
    b.ball(0.32, 0, 0.6, 0, c, 0.17, 0.15);
    b.bar([0.24, 0.66, 0], [0.44, 1.25, 0], 0.09, c);
    b.ball(0.13, 0.52, 1.3, 0, c, 0.07, 0.07);
    for (const p of [-0.15, 0.02, 0.17]) b.box(0.08, 0.08, 0.02, p, 0.6, 0.15, '#8a5a30', { edges: false });
  }, turn);
}
function buildAnimals(b: InkBuilder) {
  elephant(b, 1040, 302, -0.4, 1.15);
  elephant(b, 1066, 318, 0.4, 0.75);
  giraffe(b, 1176, 292, 0.2);
  giraffe(b, 1194, 304, 2.8);
  elephant(b, 1410, 440, 2.6, 0.7, '#8a7f78'); // rhino, near enough
}

/** Winding walks. The layout is illustrative; only the park's position and boundary come from the map. */
const WALKS: [[number, number][], boolean][] = [
  [[[1060, 290], [1020, 262], [1008, 300], [1040, 350], [1064, 382], [1060, 420], [1090, 445], [1130, 420], [1146, 388], [1110, 330], [1100, 298]], true],
  [[[1146, 390], [1250, 395], [1330, 405], [1410, 385], [1450, 328], [1400, 270], [1375, 215], [1290, 185], [1200, 187], [1155, 230], [1098, 292], [1110, 335]], true],
  [[[1392, 218], [1445, 206], [1486, 232], [1480, 280], [1445, 306], [1402, 272]], true],
  [[[1020, 262], [1080, 216], [1200, 187]], false],
  [[[1450, 330], [1530, 338], [1622, 352]], false],
  [[[1130, 420], [1240, 466], [1350, 455], [1440, 488], [1530, 486], [1590, 445]], false],
];
const LINES = WALKS.map(([pts, closed]) => smooth(pts.map(([x, y]) => px(x, y)), closed, 0.5));
const POOLS = [[1490, 410, 2.1, 0.75], [1085, 340, 1, 0.7], [1330, 300, 0.8, 0.8]] as const;

function buildGrounds(b: InkBuilder) {
  b.raw(new THREE.CylinderGeometry(13.6, 13.8, 0.5, 48).scale(1, 1, 0.82), 0, -0.49, 0, '#aac47c', { edges: false });
  for (const l of LINES) {
    b.raw(strip(l, () => [[-0.27, 0], [0.27, 0]]), 0, 0.03, 0, '#8d7650', { edges: false, center: true });
    b.raw(strip(l, () => [[-0.21, 0], [0.21, 0]]), 0, 0.045, 0, '#f0dcae', { edges: false, center: true });
  }
  // Woodland between the walks, thickest along the fence
  const rnd = seeded(41), planted: [number, number][] = [];
  for (let i = 0; i < 900 && planted.length < 150; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()), x = Math.cos(a) * r * 13, z = Math.sin(a) * r * 10.6;
    if (LINES.some((l) => l.some(([p, q]) => Math.hypot(p - x, q - z) < 0.75)) || HUTS.some((h) => Math.hypot(h.x - x, h.z - z) < 1.2)) continue;
    if (POOLS.some(([sx, sy, pr]) => { const [p, q] = px(sx, sy); return Math.hypot(p - x, q - z) < pr + 0.7; }) || planted.some(([p, q]) => Math.hypot(p - x, q - z) < 1.05) || (r < 0.75 && rnd() < 0.45)) continue;
    planted.push([x, z]);
    tree(b, x, 0, z, 1 + rnd() * 0.5, rnd());
  }
}

/** Pools for the elephants, and the lake on the east side. */
function buildPools(b: InkBuilder) {
  for (const [sx, sy, r, k] of POOLS) {
    const [x, z] = px(sx, sy);
    b.raw(new THREE.CylinderGeometry(r * 1.1, r * 1.14, 0.1, 26).scale(1, 1, k), x, 0, z, '#d8c08c', { edges: false, hull: true });
    b.raw(new THREE.CylinderGeometry(r, r, 0.06, 26).scale(1, 1, k), x, 0.07, z, '#7fbccb', { edges: false });
    for (let i = 0; i < 6; i++) bush(b, x + Math.cos(i * 1.1) * r * 1.15, 0.05, z + Math.sin(i * 1.1) * r * 1.15 * k, 0.7, (i % 5) / 5);
  }
}

export function Zoo() {
  return <Landmark id="zoo"><InkModel build={buildGrounds} /><InkModel build={buildPools} /><InkModel build={buildHuts} /><InkModel build={buildAnimals} /></Landmark>;
}
