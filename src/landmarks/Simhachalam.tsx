import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { bush } from '../ink/props';
import { Landmark } from './Landmark';

const CREAM = '#fbf0d6', STONE = '#e6d3ab', TIER = '#dcc596', GOLD = '#e3a83c', SLATE = '#a79d8c', WALL = '#efe0bf', ROOF = '#cf7f5b';
const TURN = -0.3;

/** The great gateway tower: granite base, then tier on tier of carved cream stone. */
function gopuram(b: InkBuilder) {
  b.box(3.3, 0.3, 2.7, 0, 0, 0, '#bdb3a0');
  b.box(3, 1.5, 2.4, 0, 0.3, 0, SLATE);
  b.box(3.2, 0.16, 2.6, 0, 1.1, 0, '#bdb3a0');
  for (const x of [-1.3, -0.75, 0.75, 1.3]) b.box(0.2, 1.5, 0.12, x, 0.3, 1.24, '#bdb3a0');
  for (const z of [-0.9, -0.3, 0.3, 0.9]) b.box(0.12, 1.5, 0.2, 1.54, 0.3, z, '#bdb3a0');
  b.box(0.8, 1.2, 0.1, 0, 0.3, 1.22, '#54301f');
  b.pane(0.5, 0.95, 0, 0.32, 1.29, 'z', LIT);
  b.box(3.3, 0.16, 2.7, 0, 1.8, 0, CREAM);

  let h = 1.96;
  const tiers = 8;
  for (let i = 0; i < tiers; i++) {
    const k = 1 - i * 0.073;
    const w = 2.75 * k, d = 2.15 * k, th = 0.5 - i * 0.012;
    b.box(w, th, d, 0, h, 0, i % 2 ? TIER : STONE);
    b.box(w + 0.16, 0.09, d + 0.16, 0, h + th, 0, CREAM);
    // Little niches: stone pilasters with a dark opening in the middle
    const n = 7 - Math.floor(i / 3);
    for (let j = 0; j < n; j++) {
      const mid = j === (n - 1) / 2;
      b.box(0.15 * k, th * 0.78, 0.08, -w / 2 + (w / n) * (j + 0.5), h, d / 2 + 0.04, mid ? '#6b4630' : CREAM, { edges: false });
      b.box(0.08, th * 0.78, 0.14 * k, w / 2 + 0.04, h, -d / 2 + (d / n) * (j + 0.5), mid ? '#6b4630' : '#d9b988', { edges: false });
    }
    h += th + 0.09;
  }
  // Barrel-vault crown with a row of kalashams
  const w = 2.75 * (1 - tiers * 0.073);
  b.box(w + 0.1, 0.2, 0.95, 0, h, 0, STONE);
  b.cyl(0.42, 0.42, w + 0.05, 0, h + 0.42, 0, TIER, { rz: Math.PI / 2, center: true });
  for (const s of [-1, 1]) b.cyl(0.55, 0.55, 0.12, s * (w / 2), h + 0.45, 0, CREAM, { rz: Math.PI / 2, center: true });
  for (let i = -2; i <= 2; i++) b.cyl(0.01, 0.08, 0.32, i * w * 0.18, h + 0.82, 0, GOLD, { seg: 8 });
}


/** Domed or stepped shrine tower on a pillared base. */
function vimana(b: InkBuilder, x: number, z: number, w: number, h: number, tiers: number) {
  b.box(w, h, w, x, 0, z, STONE);
  b.box(w + 0.2, 0.12, w + 0.2, x, h, z, CREAM);
  b.pane(w * 0.35, h * 0.6, x, 0.05, z + w / 2 + 0.02, 'z', LIT);
  let y = h + 0.12;
  for (let i = 0; i < tiers; i++) {
    const k = w * (0.86 - i * 0.2);
    b.box(k, 0.3, k, x, y, z, i % 2 ? TIER : STONE);
    b.box(k + 0.1, 0.06, k + 0.1, x, y + 0.3, z, CREAM);
    y += 0.36;
  }
  b.ball(w * 0.24, x, y + w * 0.1, z, TIER, w * 0.24);
  b.cyl(0.01, 0.06, 0.28, x, y + w * 0.3, z, GOLD, { seg: 8 });
}
function hall(b: InkBuilder, x: number, z: number, w: number, d: number, h: number, roof: string) {
  b.box(w, h, d, x, 0, z, WALL);
  b.box(w + 0.18, 0.14, d + 0.18, x, h, z, CREAM);
  b.box(w - 0.2, 0.12, d - 0.2, x, h + 0.14, z, roof);
  const n = Math.max(2, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) {
    const p = x - w / 2 + (w / n) * (i + 0.5);
    b.pane(0.22, h * 0.6, p, 0.08, z + d / 2 + 0.02, 'z', LIT);
    b.box(0.08, h, 0.08, p + w / n / 2, 0, z + d / 2 + 0.03, CREAM, { edges: false });
  }
}

function buildTemple(b: InkBuilder) {
  const W = 10.4, D = 4.8;
  b.box(W + 0.3, 2.4, D + 0.3, 0, -2.4, 0, '#d9c49c'); // retaining wall into the slope
  b.box(W, 0.06, D, 0, 0, 0, '#ecdcb8');
  for (const [w, d, x, z] of [[W, 0.2, 0, -D / 2], [0.2, D, -W / 2, 0], [0.2, D, W / 2, 0], [W * 0.62, 0.2, -W * 0.19, D / 2], [W * 0.2, 0.2, W * 0.4, D / 2]]) {
    b.box(w, 0.7, d, x, 0, z, WALL);
    b.box(w + 0.1, 0.1, d + 0.1, x, 0.7, z, ROOF);
  }
  b.at(-3.9, 0.05, -0.7, gopuram, 0, 0.74);
  hall(b, -1.5, -1.5, 1.8, 1.1, 0.9, CREAM);
  vimana(b, -1.6, 0.3, 1.25, 0.8, 3);
  hall(b, 0.6, -1.4, 2, 1.2, 1.2, '#b9b09c');
  hall(b, -2.9, 1.5, 1.7, 0.8, 0.7, ROOF);
  vimana(b, 0.7, 0.9, 1, 0.7, 3);
  hall(b, 2.7, -1.2, 1.7, 1.3, 1, CREAM);
  vimana(b, 3.6, 1.1, 0.9, 0.6, 2);
  hall(b, 2.1, 1.3, 1.2, 0.9, 0.7, ROOF);
  b.cyl(0.04, 0.05, 1.7, -0.6, 0, 1.4, GOLD, { seg: 8 });
  for (const [x, z] of [[-4.6, 1.8], [4.6, -1.8], [1.6, 0.1]]) bush(b, x, 0.05, z, 0.8, 0.4);
}

/** The long pilgrim stair down the wooded slope, ending at a gate. */
function buildStairs(b: InkBuilder) {
  for (let i = 0; i < 15; i++) b.box(1.05, 0.9, 0.24, 2.6 + Math.sin(i * 0.12) * 0.5, -0.86 - i * 0.035, 2.5 + i * 0.2, i % 2 ? '#ecdcb8' : '#c9ae80', { edges: false });
}
/** Gate pavilion at the foot of the hill. */
function buildGate(b: InkBuilder) {
  b.box(2.2, 1.6, 1.8, 0, -1.5, 0, '#ecdcb8');
  for (const x of [-0.7, 0, 0.7]) for (const z of [-0.5, 0.5]) b.box(0.14, 1, 0.14, x, 0.1, z, WALL);
  b.box(1.9, 0.22, 1.5, 0, 1.1, 0, ROOF);
  b.box(1.4, 0.5, 1, 0, 1.32, 0, STONE);
  b.box(1.6, 0.14, 1.2, 0, 1.82, 0, ROOF);
}

export function Simhachalam() {
  return (
    <Landmark id="simhachalam" turn={TURN}>
      <InkModel build={buildTemple} />
      <InkModel build={buildStairs} />
      <InkModel build={buildGate} position={[3.1, -0.9, 6]} scale={0.8} />
    </Landmark>
  );
}
