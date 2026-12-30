import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { bush, palm, tree, umbrella } from '../ink/props';
import { smooth, strip } from '../ink/strip';
import { Landmark, sketch } from './Landmark';

/** The small coastal landmarks: Sagar Nagar, Tenneti Park, VMRDA Park, Ross Hill Church, the lighthouse. */

function hut(b: InkBuilder, x: number, z: number, roof: string, turn = 0.3, s = 1) {
  b.at(x, 0, z, () => {
    b.box(0.9, 0.76, 0.55, 0, -0.4, 0, '#f0dfba');
    for (const p of [-0.42, 0.42]) b.box(0.05, 0.75, 0.05, p, 0, 0.32, '#7c6440', { edges: false });
    b.box(1.1, 0.08, 0.95, 0, 0.75, 0.05, roof);
    b.lamp(0.1, 0.08, 0.08, 0, 0.62, 0.3);
  }, turn, s);
}
/** Beach shacks, palms and parasols, shared by the quieter beaches. */
function buildSagar(b: InkBuilder) {
  hut(b, -0.9, 0.1, '#5f9ac0'); hut(b, 0.6, -0.7, '#d3553a', 0.6); hut(b, -1.6, 1.3, '#e8ae38', 0.4, 0.9);
  // Homes behind the beach road
  for (const [x, z, w, h, c] of [[-2.2, -1, 1, 1.3, '#e6c3a4'], [-1, -1.7, 1.1, 0.9, '#f0e4cb'], [-3, 0.2, 0.9, 1, '#cfdcdc']] as const) {
    b.box(w, h + 0.5, 0.9, x, -0.5, z, c); b.box(w + 0.1, 0.1, 1, x, h, z, '#f8f1e0'); b.windows(w, h, 0.9, x, 0.05, z, { size: 0.2, tall: 0.26, gap: 0.2 });
  }
  for (const [x, z, t] of [[0.2, 0.7, 0], [1.4, -0.2, 2], [-0.4, 1.6, 4], [1.6, -1.4, 1], [-2.4, 1.1, 3]]) palm(b, x, 0, z, 0.95, t);
  umbrella(b, 1.1, 0.02, 0.7, '#d3553a', 0.8); umbrella(b, 0.4, 0.02, 1.5, '#2f8f9c', 0.8);
}
function buildYarada(b: InkBuilder) {
  hut(b, -0.6, -0.4, '#c98a4e', 0.5); hut(b, 0.9, -1, '#8fb164', 0.8);
  for (const [x, z, t] of [[-1.6, 0, 0], [0.2, 0.3, 2], [1.7, -0.7, 4], [-0.9, 0.9, 1], [2.2, -1.6, 5], [-2.3, 0.9, 3]]) palm(b, x, 0, z, 1.05, t);
  umbrella(b, 0.7, 0.02, 0.8, '#e8ae38', 0.85);
  // Fishing boat hauled up on the sand
  b.at(1.9, 0, 0.5, () => b.slab([[-0.8, -0.24], [0.45, -0.24], [1, 0], [0.45, 0.24], [-0.8, 0.24]], 0.3, 0, 0, 0, '#3f8791'), 0.9);
}

const tennetiAt = sketch(1680, 495);
/** Terraced cliff-top gardens with a pavilion and a viewing deck over the rocks. */
function buildTenneti(b: InkBuilder) {
  const beds: [number, number][][] = [[[1636, 460], [1700, 462], [1762, 486]], [[1626, 480], [1690, 482], [1740, 500]], [[1610, 500], [1676, 502], [1716, 514]]];
  beds.forEach((pts, i) => {
    const line = smooth(pts.map(([x, y]) => tennetiAt(x, y)), false, 0.5), y = 0.55 - i * 0.18;
    b.raw(strip(line, () => [[-0.42, 0], [0.42, 0]]), 0, y, 0, '#b9764c', { center: true });
    b.raw(strip(line, () => [[-0.3, 0], [0.3, 0]]), 0, y + 0.04, 0, i % 2 ? '#c5d68a' : '#9dbb6c', { center: true, edges: false });
    line.forEach(([x, z], k) => k % 2 && bush(b, x, y + 0.03, z, 0.55, (k % 7) / 7));
  });
  b.at(-1.7, 0.1, 1.5, () => {
    b.cyl(0.72, 0.8, 0.6, 0, -0.5, 0, '#ead2a2', { seg: 12 });
    for (let i = 0; i < 6; i++) { b.box(0.07, 0.72, 0.07, Math.cos(i * 1.047) * 0.55, 0.1, Math.sin(i * 1.047) * 0.55, '#f7ead0', { edges: false }); b.box(0.42, 0.05, 0.12, Math.cos(i * 1.047 + 0.52) * 0.42, 0.28, Math.sin(i * 1.047 + 0.52) * 0.42, '#8a5a3c', { ry: -(i * 1.047 + 0.52) + Math.PI / 2, edges: false }); }
    b.cyl(0.42, 0.82, 0.3, 0, 0.8, 0, '#c96a4c', { seg: 6 }); b.cyl(0.04, 0.44, 0.26, 0, 1.1, 0, '#b5563c', { seg: 6 });
    b.ball(0.06, 0, 1.4, 0, '#e3a83c');
  });
  // Viewing deck on posts, railed towards the sea
  b.at(1.4, 0, 1.2, () => {
    b.box(1.5, 0.1, 0.9, 0, 0.14, 0, '#d8bb8c');
    for (let i = 0; i < 6; i++) b.box(0.02, 0.012, 0.88, -0.62 + i * 0.25, 0.24, 0, '#a98760', { edges: false });
    for (const x of [-0.65, 0, 0.65]) { b.box(0.09, 1.1, 0.09, x, -0.95, 0.38, '#8a6a4a'); b.box(0.045, 0.36, 0.045, x, 0.24, 0.42, '#7c5236', { edges: false }); }
    b.box(1.5, 0.05, 0.06, 0, 0.58, 0.42, '#7c5236'); b.box(1.5, 0.03, 0.04, 0, 0.42, 0.42, '#7c5236', { edges: false });
    b.box(0.06, 0.05, 0.85, 0.72, 0.58, 0, '#7c5236'); b.box(0.5, 0.1, 0.16, -0.3, 0.34, 0, '#f1e5c9');
  }, 0.5);
  for (const [x, z, t] of [[-2.6, 0.2, 0.2], [2.4, -0.9, 0.6], [-0.4, -2.3, 0.4], [1.2, -2.1, 0.8]]) tree(b, x, 0.3, z, 1, t);
}

const px = sketch(1400, 862);
function buildPark(b: InkBuilder) {
  b.cyl(5.1, 5.3, 0.5, 0, -0.46, 0, '#b4cb84', { seg: 40 });
  for (let i = 0; i < 26; i++) { const a = i * 0.2417 + 0.12, near = Math.abs(((a / (Math.PI / 4)) % 1) - 0.5) < 0.28, r = 3.7 + (i % 3) * 0.42; if (near) tree(b, Math.cos(a) * r, 0.04, Math.sin(a) * r, 0.75, (i % 9) / 9); }
  b.at(0, 0.05, 0, () => {
    // Paths: a ring and eight spokes
    const SAND = '#eec9a0', EDGE = '#a9704c';
    const ring = (r: number, w: number) => Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * Math.PI * 2) * r, Math.sin((i / 40) * Math.PI * 2) * r] as const).map((p) => [p[0], p[1], w] as const);
    for (const [grow, y, c] of [[0.05, 0.005, EDGE], [0, 0.015, SAND]] as const) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, len = [3.9, 2.8, 3.1, 4.6, 5, 3.6, 3.3, 3.7][i];
        b.box(len, 0.01, 0.36 + grow * 2, Math.cos(a) * len * 0.5, y, Math.sin(a) * len * 0.5, c, { edges: false, ry: -a });
      }
      const pts = ring(3, 0).map(([x, z]) => [x, z] as const);
      b.raw(strip(pts, () => [[-0.17 - grow, 0], [0.17 + grow, 0]]), 0, y + 0.012, 0, c, { center: true, edges: false });
      b.cyl(1.55 + grow, 1.55 + grow, 0.02, 0, y, 0, c, { seg: 32, hull: false, edges: false });
    }
    // Memorial column in its fountain
    b.cyl(1.05, 1.1, 0.2, 0, 0.02, 0, '#f1ece0', { seg: 28 });
    b.cyl(0.93, 0.93, 0.03, 0, 0.2, 0, '#6fb6d6', { seg: 28, hull: false });
    b.cyl(0.4, 0.46, 0.3, 0, 0.2, 0, '#f1ece0', { seg: 16 });
    b.cyl(0.13, 0.18, 1.9, 0, 0.5, 0, '#e4e4de', { seg: 12 });
    b.cyl(0.24, 0.16, 0.16, 0, 2.4, 0, '#f1ece0', { seg: 12 });
    b.lamp(0.14, 0.14, 0.14, 0, 2.56, 0);
  });
  // Skating rink, small pond, café
  const [rx, rz] = px(1482, 824), [qx, qz] = px(1396, 800), [kx, kz] = px(1345, 922);
  b.cyl(0.95, 1, 0.1, rx, 0.05, rz, '#d5e4ea', { seg: 24 });
  b.cyl(0.6, 0.64, 0.12, qx, 0.05, qz, '#f1ece0', { seg: 20 });
  b.cyl(0.5, 0.5, 0.02, qx, 0.17, qz, '#6fb6d6', { seg: 20, hull: false });
  b.at(kx, 0.05, kz, () => { b.box(1.5, 0.45, 0.8, 0, 0, 0, '#f0dfba'); b.gable(1.7, 0.35, 1, 0, 0.45, 0, '#b0a58a'); b.pane(1, 0.24, 0, 0.1, 0.42, 'z', LIT); }, 0.5);
}

function buildChurch(b: InkBuilder) {
  const WALL = '#f6ead2', ROOF = '#b5563c', TRIM = '#fffaf0', STONE = '#d8c39c';
  b.cyl(2.2, 2.4, 0.34, -0.1, -0.3, 0.1, STONE, { seg: 28 });
  for (let i = 0; i < 5; i++) b.box(0.9, 0.08, 0.2, 1.3, 0 - i * 0.07, 1 + i * 0.19, '#efe2c4', { ry: 0 });
  // Nave with buttresses, pointed windows and a steep tiled roof
  b.box(2.7, 1.05, 1.15, -0.45, 0.04, 0, WALL);
  b.gable(2.86, 0.95, 1.4, -0.45, 1.09, 0, ROOF);
  b.box(2.9, 0.06, 0.06, -0.45, 2.02, 0, TRIM, { edges: false });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      if (i < 4) b.arch(0.24, 0.66, -1.48 + i * 0.56, 0.26, s * 0.585, s > 0 ? 'z' : '-z', { frame: TRIM });
      b.box(0.11, 0.8, 0.2, -1.76 + i * 0.56, 0.04, s * 0.64, TRIM);
    }
    // Aisle lean-to at the chancel end
    b.box(0.7, 0.62, 0.42, -1.2, 0.04, s * 0.8, WALL); b.box(0.8, 0.05, 0.55, -1.2, 0.68, s * 0.8, ROOF, { rx: s * 0.35 });
  }
  b.cyl(0.55, 0.55, 0.95, -1.8, 0.04, 0, WALL, { seg: 10 }); b.cyl(0.02, 0.66, 0.6, -1.8, 0.99, 0, ROOF, { seg: 10 });
  // West tower: door, rose window, belfry, spire
  b.box(0.92, 2.3, 0.92, 1.25, 0.04, 0, WALL);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(0.16, 2.5, 0.16, 1.25 + sx * 0.44, 0.04, sz * 0.44, TRIM); b.cyl(0.01, 0.11, 0.34, 1.25 + sx * 0.44, 2.54, sz * 0.44, ROOF, { seg: 4, ry: Math.PI / 4 }); }
  for (const y of [1, 1.62, 2.32]) b.box(1.04, 0.07, 1.04, 1.25, y, 0, TRIM);
  for (const [f, x, z] of [['x', 1.72, 0], ['z', 1.25, 0.47]] as const) {
    b.arch(0.36, 0.74, x, 0.08, z, f, { frame: TRIM, color: '#d98a4a' });
    b.arch(0.24, 0.52, x, 1.72, z, f, { frame: TRIM });
    b.pane(0.24, 0.24, f === 'x' ? x + 0.012 : x, 1.2, f === 'z' ? z + 0.012 : z, f, '#8fd0e0');
  }
  b.cyl(0.02, 0.66, 1.65, 1.25, 2.39, 0, '#8a97a0', { seg: 4, ry: Math.PI / 4 });
  b.box(0.05, 0.44, 0.05, 1.25, 3.98, 0, '#4a443c', { edges: false });
  b.box(0.26, 0.05, 0.05, 1.25, 4.22, 0, '#4a443c', { edges: false });
  bush(b, -1.9, 0.05, 1.3, 0.9, 0.3); bush(b, 0.2, 0.05, 1.5, 0.8, 0.6); palm(b, 2.05, 0, -1.1, 0.95, 2);
}

/** A square masonry tower in black and white bands, 19 m tall in life, inside a small walled station. */
function buildLighthouse(b: InkBuilder) {
  const WHITE = '#fbf6ea', BLACK = '#33383c', RAIL = '#3f4a4d';
  b.box(3.6, 0.5, 2.9, -0.4, -0.5, 0.1, '#d9c8a4');
  b.box(3.4, 0.04, 2.7, -0.4, 0, 0.1, '#ece0c4', { edges: false });
  for (const [w, d, x, z] of [[3.6, 0.09, -0.4, -1.32], [0.09, 2.9, -2.18, 0.1], [0.09, 2.9, 1.38, 0.1], [1.3, 0.09, -1.55, 1.52], [1.3, 0.09, 0.75, 1.52]] as const) { b.box(w, 0.32, d, x, 0, z, WHITE); b.box(w + 0.05, 0.05, d + 0.05, x, 0.32, z, '#c9b48a', { edges: false }); }
  b.box(1.25, 0.3, 1.25, 0, 0, 0, '#e4d9c3');
  const bands = 6, h = 0.55;
  for (let i = 0; i < bands; i++) {
    const w = 0.96 - i * 0.05, up = 0.96 - (i + 1) * 0.05;
    b.raw(new THREE.CylinderGeometry(up / Math.SQRT2, w / Math.SQRT2, h, 4).rotateY(Math.PI / 4), 0, 0.3 + i * h, 0, i % 2 ? BLACK : WHITE);
    if (i % 2 === 0) for (const [f, x, z] of [['z', 0, w / 2], ['x', w / 2, 0]] as const) b.arch(0.17, 0.32, x, 0.42 + i * h, z, f, { frame: '#d8cdb4', pointed: false });
  }
  b.arch(0.3, 0.46, 0, 0.02, 0.63, 'z', { frame: '#c9b48a', pointed: false, color: '#c07a45' });
  const top = 0.3 + bands * h;
  b.box(0.95, 0.09, 0.95, 0, top, 0, WHITE); b.box(1.12, 0.07, 1.12, 0, top + 0.09, 0, BLACK);
  // Gallery rail
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { b.box(0.025, 0.24, 0.025, i * 0.17, top + 0.16, s * 0.52, RAIL, { edges: false }); b.box(0.025, 0.24, 0.025, s * 0.52, top + 0.16, i * 0.17, RAIL, { edges: false }); }
  for (const s of [-1, 1]) for (const y of [0.27, 0.39]) { b.box(1.07, 0.022, 0.022, 0, top + y, s * 0.52, RAIL, { edges: false }); b.box(0.022, 0.022, 1.07, s * 0.52, top + y, 0, RAIL, { edges: false }); }
  // Lantern room: glazing bars around the light, domed cap and vane
  b.cyl(0.3, 0.3, 0.14, 0, top + 0.16, 0, WHITE, { seg: 10 });
  b.lamp(0.36, 0.34, 0.36, 0, top + 0.3, 0, '#fff0b8');
  for (let i = 0; i < 8; i++) b.box(0.03, 0.36, 0.03, Math.cos(i * 0.785) * 0.28, top + 0.3, Math.sin(i * 0.785) * 0.28, RAIL, { edges: false });
  b.lathe([[0.36, 0], [0.33, 0.1], [0.2, 0.24], [0.04, 0.32], [0, 0.34]], 0, top + 0.65, 0, '#b8483a');
  b.box(0.03, 0.34, 0.03, 0, top + 0.98, 0, RAIL, { edges: false }); b.box(0.24, 0.03, 0.03, 0.04, top + 1.2, 0, RAIL, { edges: false });
  // Keeper's quarters, store and signal mast
  b.box(1.1, 0.5, 0.62, -1.4, 0, -0.75, '#f3e6cc'); b.gable(1.25, 0.32, 0.8, -1.4, 0.5, -0.75, '#b5563c');
  for (const x of [-1.72, -1.08]) b.pane(0.18, 0.2, x, 0.18, -0.43, 'z', LIT); b.box(0.18, 0.34, 0.03, -1.4, 0, -0.43, '#6b4630');
  b.box(0.6, 0.42, 0.5, -1.7, 0, 0.55, '#ead2a2'); b.box(0.7, 0.05, 0.6, -1.7, 0.42, 0.55, '#b5563c');
  b.box(0.045, 2.1, 0.045, 0.95, 0, -0.95, RAIL, { edges: false }); b.box(0.6, 0.035, 0.035, 0.95, 1.6, -0.95, RAIL, { edges: false });
  b.box(0.3, 0.2, 0.02, 1.12, 1.88, -0.95, '#e2824a');
}

export const SagarNagar = () => <Landmark id="sagar-nagar"><InkModel build={buildSagar} /></Landmark>;
export const Yarada = () => <Landmark id="yarada"><InkModel build={buildYarada} /></Landmark>;
export const TennetiPark = () => <Landmark id="tenneti"><InkModel build={buildTenneti} /></Landmark>;
export const VmrdaPark = () => <Landmark id="vmrda-park"><InkModel build={buildPark} /></Landmark>;
export const RossHill = () => <Landmark id="ross-hill" turn={-0.35}><InkModel build={buildChurch} /></Landmark>;
export const DolphinsNose = () => <Landmark id="dolphins-nose" turn={-0.35}><InkModel build={buildLighthouse} /></Landmark>;
