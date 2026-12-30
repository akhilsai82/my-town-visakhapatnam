import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { Sign } from '../ink/Sign';
import { AfterDark } from './Glow';
import { Landmark } from './Landmark';

const CREAM = '#fbeec8', WALL = '#f4d98f', ORANGE = '#d9703a', RED = '#b5423c', TEAL = '#2f7f8c';

// The corner block: its south-east corner is cut off to face the junction.
const R = 2.7, CUT = 2.5;
const plan = (k: number): [number, number][] => [[-R - k, -R - k], [R + k, -R - k], [R + k, R - CUT + k * 0.4], [R - CUT + k * 0.4, R + k], [-R - k, R + k]];
const FACE = R - CUT / 2; // the middle of the diagonal front, on both axes

function buildCinema(b: InkBuilder) {
  b.slab(plan(0.5), 0.5, 0, -0.4, 0, '#ddd5c4');
  b.slab(plan(0), 2.9, 0, 0.1, 0, WALL);
  b.slab(plan(0.12), 0.18, 0, 1.05, 0, ORANGE);
  b.slab(plan(0.1), 0.22, 0, 3, 0, CREAM);
  b.slab(plan(-0.25), 0.03, 0, 3.22, 0, '#e9dcc3');
  // Side streets: shops below, windows above
  for (let i = 0; i < 4; i++) {
    const p = -2.3 + i * 0.72;
    b.pane(0.56, 0.7, p, 0.18, R + 0.02, 'z', LIT);
    b.pane(0.56, 0.7, R + 0.02, 0.18, p, 'x', LIT);
    b.pane(0.4, 0.8, p, 1.6, R + 0.02, 'z', LIT);
    b.pane(0.4, 0.8, R + 0.02, 1.6, p, 'x', LIT);
    b.box(0.6, 0.05, 0.42, p, 0.95, R + 0.24, i % 2 ? RED : TEAL, { rx: 0.3 });
    b.box(0.42, 0.05, 0.6, R + 0.24, 0.95, p, i % 2 ? TEAL : RED, { rz: -0.3 });
  }
  // Diagonal facade, drawn facing +z then turned to the junction
  b.at(FACE, 0, FACE, () => {
    b.box(3.4, 3.7, 0.24, 0, 0.1, 0.06, CREAM);
    b.box(2.5, 4.1, 0.26, 0, 0.1, 0.09, WALL);
    for (const s of [-1, 1]) for (const [i, h] of [[0, 3.9], [1, 3.6]]) b.box(0.2, h - 1, 0.26, s * (1.05 + i * 0.36), 1.1, 0.16, ORANGE);
    b.box(3.5, 0.32, 0.9, 0, 0.98, 0.4, RED); // marquee
    for (let i = 0; i < 12; i++) b.lamp(0.1, 0.1, 0.05, -1.55 + i * 0.282, 1.08, 0.87, '#fff0b8');
    for (let i = 0; i < 4; i++) b.pane(0.55, 0.75, -1.05 + i * 0.7, 0.14, 0.24, 'z', LIT);
    b.cyl(0.95, 0.95, 0.22, 0, 4, 0.1, ORANGE, { rx: Math.PI / 2, center: true, seg: 24 }); // rising-sun crest
    b.cyl(0.62, 0.62, 0.24, 0, 4, 0.12, CREAM, { rx: Math.PI / 2, center: true, seg: 24 });
    // Film poster
    b.box(1.35, 1.6, 0.08, 0, 1.75, 0.26, '#8a4a2c');
    b.box(1.15, 1.4, 0.08, 0, 1.85, 0.29, '#e8eef0');
    b.ball(0.2, 0, 2.6, 0.35, '#e0a02c', 0.24, 0.03, { hull: false });
    b.box(0.7, 0.4, 0.03, 0, 1.95, 0.33, '#c8434a', { edges: false });
  }, Math.PI / 4);
  // Roof clutter
  b.box(1.5, 0.6, 1.2, -1.4, 3.25, -1.3, CREAM);
  b.cyl(0.28, 0.28, 0.45, 0.4, 3.25, -1.6, '#3a4348', { seg: 12 });
}

/** Neon tubes, switched on after dark. */
function buildNeon(b: InkBuilder) {
  const PINK = '#ff3d8b', CYAN = '#2fd8ff', GOLD = '#ffc24a';
  b.at(FACE, 0, FACE, () => {
    for (const s of [-1, 1]) for (const [i, c] of [[0, PINK], [1, CYAN], [2, PINK]] as const) b.lamp(0.09, 2.5 - i * 0.25, 0.05, s * (0.95 + i * 0.32), 1.25, 0.32, c);
    b.lamp(3.5, 0.08, 0.05, 0, 0.98, 0.87, PINK); b.lamp(3.5, 0.08, 0.05, 0, 1.24, 0.87, CYAN);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; b.lamp(0.13, 0.13, 0.05, Math.cos(a) * 0.84, 4 + Math.sin(a) * 0.84 - 0.065, 0.25, i % 2 ? GOLD : PINK); }
    for (const [w, h, x, y] of [[1.5, 0.06, 0, 1.66], [1.5, 0.06, 0, 3.32], [0.06, 1.7, -0.74, 1.66], [0.06, 1.7, 0.74, 1.66]]) b.lamp(w, h, 0.05, x, y, 0.34, CYAN);
  }, Math.PI / 4);
  // Along both side streets: a tube over the shops, another under the parapet
  for (const [y, c] of [[1.24, CYAN], [2.86, PINK]] as const) { b.lamp(3, 0.09, 0.05, -1.2, y, R + 0.14, c); b.lamp(0.05, 0.09, 3, R + 0.14, y, -1.2, c); }
}

export function Jagadamba() {
  const signAt = (out: number) => FACE + out / Math.SQRT2;
  return (
    <Landmark id="jagadamba" turn={-0.6}>
      {/* Turned so the marquee looks down the main road */}
        <InkModel build={buildCinema} />
        <AfterDark><InkModel build={buildNeon} castShadow={false} /></AfterDark>
        <Sign text="JAGADAMBA" size={[2.3, 0.42]} position={[signAt(0.25), 3.5, signAt(0.25)]} rotationY={Math.PI / 4} bg="#2f3f55" fg="#ffd27a" />
    </Landmark>
  );
}
