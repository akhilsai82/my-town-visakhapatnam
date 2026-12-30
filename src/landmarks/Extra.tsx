import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { palm, tree } from '../ink/props';
import { Landmark } from './Landmark';

/** The additional landmarks: Andhra University, the airport, GITAM and Bheemunipatnam. */
const CREAM = '#f3e4c2', TRIM = '#fffaf0', TILE = '#b9573f';

/** Long colonnaded block with a taller centre, tower and lawns. */
function buildUniversity(b: InkBuilder) {
  b.box(7, 0.5, 3.6, 0, -0.46, 0.4, '#bfd08e');
  b.box(5.8, 1.1, 1.1, 0, 0, -0.3, CREAM);
  b.gable(6, 0.42, 1.35, 0, 1.1, -0.3, TILE);
  for (const s of [-1, 1]) { b.box(1, 1.25, 1.9, s * 2.9, 0, 0, CREAM); b.gable(2.1, 0.42, 1.2, s * 2.9, 1.25, 0, TILE, { ry: Math.PI / 2 }); }
  b.box(1.5, 1.9, 1.4, 0, 0, -0.2, '#efd9ac');
  b.box(1.65, 0.12, 1.55, 0, 1.9, -0.2, TRIM);
  b.box(0.8, 0.9, 0.8, 0, 2.02, -0.2, CREAM);
  b.cyl(0.46, 0.5, 0.12, 0, 2.92, -0.2, TRIM, { seg: 16 });
  b.ball(0.42, 0, 3.05, -0.2, TILE, 0.4);
  b.pane(0.3, 0.3, 0, 2.3, 0.21, 'z', '#fff0b8');
  for (let i = 0; i < 9; i++) if (i !== 4) { const x = -2.2 + i * 0.55; b.box(0.09, 1.05, 0.1, x + 0.27, 0, 0.32, TRIM, { edges: false }); for (const y of [0.12, 0.62]) b.pane(0.26, 0.32, x, y, 0.262, 'z', LIT); }
  b.pane(0.45, 0.9, 0, 0.05, 0.51, 'z', LIT);
  for (const [x, z, s] of [[-2, 1.5, 0.9], [-0.9, 1.8, 0.7], [1.1, 1.7, 0.8], [2.2, 1.4, 1], [3.6, -1.2, 1], [-3.6, -1.1, 0.9]]) tree(b, x, 0.03, z, s, (x + 4) / 9);
}

/** GITAM: white wings around a domed centre. */
function buildGitam(b: InkBuilder) {
  b.box(6, 0.5, 3.4, 0, -0.46, 0.4, '#bfd08e');
  for (const s of [-1, 1]) {
    b.box(1.9, 1.5, 1.1, s * 1.7, 0, -0.3, '#f1ede2'); b.box(2, 0.1, 1.2, s * 1.7, 1.5, -0.3, '#c96a4c');
    for (let i = 0; i < 4; i++) for (const y of [0.15, 0.6, 1.05]) b.pane(0.26, 0.26, s * 1.7 - 0.66 + i * 0.44, y, 0.262, 'z', (i + y * 10) % 3 < 1 ? '#2b3752' : LIT);
  }
  b.cyl(0.95, 1, 1.5, 0, 0, 0, '#f7f2e6', { seg: 20 });
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; b.box(0.09, 1.4, 0.09, Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05, TRIM, { edges: false }); }
  b.cyl(1.1, 1.1, 0.12, 0, 1.5, 0, '#c96a4c', { seg: 20 });
  b.ball(0.85, 0, 1.6, 0, '#7fb0bd', 0.7);
  b.cyl(0.02, 0.06, 0.4, 0, 2.28, 0, '#e3a83c', { seg: 8 });
  for (const [x, z, t] of [[-2.4, 1.5, 0], [2.4, 1.5, 2], [-1.1, 1.8, 4], [1.2, 1.8, 1]]) palm(b, x, 0.02, z, 0.8, t);
}

function plane(b: InkBuilder, x: number, z: number, turn: number, tail: string, s = 1) {
  b.at(x, 0.28, z, () => {
    b.cyl(0.2, 0.2, 2, 0, 0, 0, '#fbfaf5', { rz: Math.PI / 2, center: true, seg: 12 });
    b.ball(0.2, 1, 0, 0, '#fbfaf5', 0.2, 0.2);
    b.cyl(0.05, 0.2, 0.55, -1.25, 0.04, 0, '#fbfaf5', { rz: Math.PI / 2, center: true, seg: 10 });
    b.slab([[0.35, 0], [-0.1, -1.25], [-0.35, -1.25], [-0.25, 0], [-0.35, 1.25], [-0.1, 1.25]], 0.05, 0, -0.08, 0, '#dfe3e2');
    b.slab([[-1.1, 0], [-1.35, -0.45], [-1.5, -0.45], [-1.4, 0], [-1.5, 0.45], [-1.35, 0.45]], 0.04, 0, 0.1, 0, '#dfe3e2');
    b.box(0.4, 0.5, 0.05, -1.3, 0.1, 0, tail);
    for (let i = 0; i < 6; i++) b.pane(0.08, 0.07, -0.6 + i * 0.25, 0.03, 0.2, 'z', LIT);
  }, turn, s);
}
function buildAirport(b: InkBuilder) {
  b.box(8.2, 0.5, 4.4, 0, -0.46, 0.7, '#d5d5cc');
  b.box(6, 0.85, 1.4, 0, 0.04, -0.7, '#eef0ec');
  // Wave roof over the terminal
  for (let i = 0; i < 5; i++) b.cyl(0.72, 0.72, 1.7, -2.4 + i * 1.2, 0.62, -0.7, '#7fa9ba', { rx: Math.PI / 2, center: true, seg: 14, hull: false });
  for (let i = 0; i < 10; i++) b.pane(0.44, 0.45, -2.7 + i * 0.6, 0.15, 0.012, 'z', LIT);
  // Control tower
  b.cyl(0.2, 0.26, 2.2, 3.6, 0.04, -0.9, '#f1ede2', { seg: 12 });
  b.cyl(0.5, 0.34, 0.4, 3.6, 2.24, -0.9, '#5a869f', { seg: 10 });
  b.cyl(0.54, 0.54, 0.08, 3.6, 2.64, -0.9, '#c96a4c', { seg: 10 });
  b.lamp(0.1, 0.12, 0.1, 3.6, 2.72, -0.9, '#ff6b4a');
  plane(b, -1.7, 1.5, 0.5, '#c8434a'); plane(b, 1.4, 1.6, 0.35, '#3f6fa3', 0.9);
}

/** Bheemili: clock tower in a small square, lighthouse, and a Dutch-era bungalow. */
function buildBheemili(b: InkBuilder) {
  b.cyl(1, 1.1, 0.5, 0, -0.42, 0, '#e2d5b8', { seg: 20 });
  b.box(0.75, 1.9, 0.75, 0, 0.05, 0, CREAM);
  for (const y of [0.7, 1.35, 1.92]) b.box(0.86, 0.08, 0.86, 0, y, 0, TRIM);
  b.box(0.62, 0.6, 0.62, 0, 2, 0, '#efd9ac');
  b.pane(0.36, 0.36, 0, 2.1, 0.32, 'z', '#fff0b8'); b.pane(0.36, 0.36, 0.32, 2.1, 0, 'x', '#fff0b8');
  b.cyl(0.02, 0.55, 0.6, 0, 2.6, 0, TILE, { seg: 4, ry: Math.PI / 4 });
  b.pane(0.26, 0.5, 0, 0.1, 0.385, 'z', LIT);
  b.at(2, 0, -0.5, () => { for (let i = 0; i < 4; i++) b.cyl(0.26 - (i + 1) * 0.025, 0.26 - i * 0.025, 0.5, 0, i * 0.5 - 0.1, 0, i % 2 ? '#cf4a35' : '#fbf6ea', { seg: 12 }); b.lamp(0.2, 0.2, 0.2, 0, 1.92, 0, '#fff0b8'); b.cyl(0.02, 0.2, 0.2, 0, 2.12, 0, '#cf4a35', { seg: 10 }); });
  b.at(-2, 0, 0.1, () => { b.box(1.7, 1.1, 1, 0, -0.4, 0, '#f0dcc0'); b.gable(1.9, 0.55, 1.25, 0, 0.7, 0, TILE); for (const x of [-0.5, 0, 0.5]) b.pane(0.24, 0.4, x, 0.14, 0.51, 'z', LIT); }, 0.3);
  for (const [x, z, t] of [[1.3, 0.9, 0], [2.7, 0.2, 2], [-0.9, 1.2, 4]]) palm(b, x, 0, z, 0.95, t);
}

export const AndhraUniversity = () => <Landmark id="andhra-univ"><InkModel build={buildUniversity} /></Landmark>;
export const Gitam = () => <Landmark id="gitam"><InkModel build={buildGitam} /></Landmark>;
export const Airport = () => <Landmark id="airport"><InkModel build={buildAirport} /></Landmark>;
export const Bheemili = () => <Landmark id="bheemili"><InkModel build={buildBheemili} /></Landmark>;
