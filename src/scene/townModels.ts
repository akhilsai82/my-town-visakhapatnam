import { LIT, UNLIT, type InkBuilder } from '../ink/InkBuilder';
import type { BuildFn } from '../ink/InkModel';
import { NEON, TINT } from '../ink/materials';

/**
 * Everyday buildings, drawn once and stamped thousands of times. White (`TINT`) parts take
 * each building's own wall colour. Order matches `kind` in the town data:
 * cottage, house, flats, shop, office, shed, campus, glass.
 */
const TILE = '#c08560', TILE2 = '#b3744f', PARAPET = '#f8f1e0', ROOF = '#ddd0b6', STONE = '#e8dcc4';

/** Windows on the two sides you usually see fully, and sparsely on the others. */
function panes(b: InkBuilder, w: number, d: number, y: number, h: number, cols: number, k = 0) {
  for (let i = 0; i < cols; i++) {
    const x = -w / 2 + (w / cols) * (i + 0.5), z = -d / 2 + (d / cols) * (i + 0.5), s = (w / cols) * 0.5, t = (d / cols) * 0.5;
    const c = (n: number) => ((i * 7 + n * 5 + k * 3) % 3 ? LIT : UNLIT);
    b.pane(s, h, x, y, d / 2 + 0.008, 'z', c(0)); b.pane(s, h, x, y, -d / 2 - 0.008, '-z', c(1));
    b.pane(t, h, w / 2 + 0.008, y, z, 'x', c(2)); b.pane(t, h, -w / 2 - 0.008, y, z, '-x', c(3));
  }
}
function flatRoof(b: InkBuilder, w: number, d: number, y: number) {
  b.box(w + 0.05, 0.07, d + 0.05, 0, y, 0, PARAPET);
  b.box(w - 0.08, 0.01, d - 0.08, 0, y + 0.07, 0, ROOF, { edges: false });
}
const FOOT = -0.5; // walls run below ground so slopes never leave a gap
const walls = (b: InkBuilder, w: number, h: number, d: number, x = 0, z = 0) => b.box(w, h - FOOT, d, x, FOOT, z, TINT);

const cottage: BuildFn = (b) => {
  walls(b, 0.78, 0.34, 0.56);
  b.gable(0.9, 0.3, 0.7, 0, 0.34, 0, TILE);
  b.box(0.3, 0.03, 0.2, 0.12, 0.26, 0.35, TILE2, { rx: 0.25, edges: false });
  panes(b, 0.78, 0.56, 0.1, 0.13, 2);
};
const house: BuildFn = (b) => {
  walls(b, 0.8, 0.62, 0.7);
  b.box(0.84, 0.03, 0.74, 0, 0.31, 0, PARAPET, { edges: false });
  flatRoof(b, 0.8, 0.7, 0.62);
  b.box(0.3, 0.18, 0.26, 0.18, 0.69, -0.14, TINT);
  b.cyl(0.06, 0.06, 0.11, -0.22, 0.69, 0.12, '#4a5358', { seg: 8, edges: false });
  panes(b, 0.8, 0.7, 0.08, 0.15, 2); panes(b, 0.8, 0.7, 0.4, 0.14, 2, 1);
};
const flats: BuildFn = (b) => {
  walls(b, 0.78, 1.25, 0.72);
  for (const y of [0.3, 0.61, 0.92]) b.box(0.83, 0.03, 0.77, 0, y, 0, PARAPET, { edges: false });
  flatRoof(b, 0.78, 0.72, 1.25);
  b.box(0.28, 0.2, 0.26, -0.16, 1.32, -0.1, TINT);
  b.cyl(0.07, 0.07, 0.12, 0.2, 1.32, 0.15, '#e4e8e6', { seg: 8, edges: false });
  for (let f = 0; f < 4; f++) panes(b, 0.78, 0.72, 0.08 + f * 0.31, 0.15, 3, f);
};
const shop: BuildFn = (b) => {
  walls(b, 0.95, 0.78, 0.66);
  b.box(0.99, 0.1, 0.7, 0, 0.3, 0, '#b9573f', { edges: false });
  b.box(0.9, 0.025, 0.2, 0, 0.3, 0.42, '#3f8791', { rx: 0.35 });
  flatRoof(b, 0.95, 0.66, 0.78);
  b.box(0.5, 0.2, 0.04, 0, 0.85, 0.28, '#e0a83e');
  b.pane(0.42, 0.13, 0, 0.885, 0.305, 'z', NEON); b.pane(0.9, 0.05, 0, 0.42, 0.355, 'z', NEON); b.pane(0.6, 0.05, 0.5, 0.42, 0, 'x', NEON);
  panes(b, 0.95, 0.66, 0.05, 0.2, 2, 1); panes(b, 0.95, 0.66, 0.5, 0.16, 3);
};
const office: BuildFn = (b) => {
  walls(b, 0.82, 1.75, 0.78);
  b.box(0.95, 0.42, 0.9, 0, 0, 0, STONE);
  flatRoof(b, 0.82, 0.78, 1.75);
  b.box(0.36, 0.22, 0.32, 0, 1.82, 0, '#cfd3cd');
  for (const x of [-0.27, 0, 0.27]) b.box(0.035, 1.3, 0.03, x, 0.44, 0.4, PARAPET, { edges: false });
  panes(b, 0.95, 0.9, 0.08, 0.24, 3);
  for (let f = 0; f < 5; f++) panes(b, 0.82, 0.78, 0.5 + f * 0.25, 0.14, 3, f);
};
const shed: BuildFn = (b) => {
  walls(b, 1.3, 0.42, 0.78);
  b.gable(1.36, 0.2, 0.86, 0, 0.42, 0, '#a7bcc4');
  b.box(0.3, 0.3, 0.02, 0.3, 0, 0.4, '#7d8a90', { edges: false });
  for (const x of [-0.42, -0.14]) b.pane(0.18, 0.1, x, 0.24, 0.4, 'z', LIT);
};
const campus: BuildFn = (b) => {
  walls(b, 1.3, 0.62, 0.5);
  walls(b, 0.34, 0.8, 0.62, 0, 0);
  b.gable(1.38, 0.2, 0.58, 0, 0.62, 0, TILE);
  b.cyl(0.02, 0.27, 0.26, 0, 0.8, 0, TILE2, { seg: 4, ry: Math.PI / 4 });
  for (let i = 0; i < 5; i++) if (i !== 2) for (const y of [0.08, 0.36]) b.pane(0.12, 0.17, -0.52 + i * 0.26, y, 0.258, 'z', i % 2 ? LIT : UNLIT);
  b.pane(0.16, 0.3, 0, 0.02, 0.32, 'z', LIT);
};
const glass: BuildFn = (b) => {
  b.box(0.9, 0.36 - FOOT, 0.86, 0, FOOT, 0, '#f1f2ee');
  b.box(0.78, 1.5, 0.74, 0, 0.36, 0, '#a5cbd8');
  for (const x of [-0.38, 0.38]) for (const z of [-0.36, 0.36]) b.box(0.08, 1.52, 0.08, x, 0.36, z, '#f1f2ee', { edges: false });
  flatRoof(b, 0.82, 0.78, 1.86);
  b.box(0.3, 0.16, 0.3, 0, 1.93, 0, '#e2e5e1');
  for (let f = 0; f < 5; f++) panes(b, 0.78, 0.74, 0.42 + f * 0.29, 0.19, 3, f);
};
export const TOWN_MODELS: BuildFn[] = [cottage, house, flats, shop, office, shed, campus, glass];

/** Wall colours: lime wash, cream, faded pink, sea-blue and sandstone. */
export const WALLS = [
  ['#f0e4cb', '#ead0a8', '#e6c3a4', '#f3ecda', '#d9e0d4'], ['#f1e2bf', '#e8c9a6', '#dcaf95', '#cfdcdc', '#f4eede', '#e9d5b4'],
  ['#f3ead6', '#e3bfa6', '#ecd7ab', '#c9d8da', '#e9dfcc', '#d9a78f'], ['#f2d9a3', '#e4b596', '#efe3ca', '#c6d5ce', '#e9c9b4'],
  ['#ece6d8', '#d6dfe0', '#ecd9b8', '#e0c4ae'], ['#e6e0d2', '#d7dcd8', '#e3d3bb'], ['#e9c9a4', '#dfab8c', '#f0dfbd'], ['#ffffff'],
];
