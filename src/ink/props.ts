import * as THREE from 'three';
import type { InkBuilder } from './InkBuilder';

/** Reusable set dressing: trees, palms, lamps, umbrellas. */

const GREENS = ['#6fa143', '#5d9140', '#7fae4a', '#4f8440'];

/** Leafy tree: a few overlapping clumps, darker underneath. */
export function tree(b: InkBuilder, x: number, y: number, z: number, s = 1, tone = 0) {
  const i = Math.floor(tone * GREENS.length) % GREENS.length;
  const c = GREENS[i];
  b.cyl(0.06 * s, 0.1 * s, 0.5 * s, x, y, z, '#7d5638', { seg: 6, edges: false });
  b.ball(0.44 * s, x, y + 0.82 * s, z, c, 0.42 * s);
  b.ball(0.28 * s, x + 0.27 * s, y + 0.64 * s, z + 0.2 * s, GREENS[(i + 1) % 4]);
  if (tone > 0.35) b.ball(0.26 * s, x - 0.28 * s, y + 0.68 * s, z + 0.22 * s, c);
}

/** Slim cypress. */
export function cypress(b: InkBuilder, x: number, y: number, z: number, s = 1) {
  b.cyl(0.05 * s, 0.07 * s, 0.3 * s, x, y, z, '#7d5638', { seg: 6, edges: false });
  b.ball(0.28 * s, x, y + 1.05 * s, z, '#457a3f', 0.85 * s);
}

export function bush(b: InkBuilder, x: number, y: number, z: number, s = 1, tone = 0) {
  b.ball(0.28 * s, x, y + 0.12 * s, z, GREENS[Math.floor(tone * 4) % 4], 0.22 * s);
}

export function palm(b: InkBuilder, x: number, y: number, z: number, s = 1, turn = 0) {
  b.at(x, y, z, () => {
    b.cyl(0.055, 0.075, 0.7, 0, 0, 0, '#a98760', { seg: 7, rz: -0.08, edges: false, hull: true });
    b.cyl(0.045, 0.055, 0.75, 0.05, 0.67, 0, '#a98760', { seg: 7, rz: -0.18, edges: false, hull: true });
    for (let i = 0; i < 7; i++) {
      // Each frond is a flat kite that droops away from the crown.
      const g = new THREE.ConeGeometry(0.15, 0.85, 4).scale(1, 1, 0.22);
      g.translate(0, 0.42, 0).rotateX(Math.PI / 2 + 0.35).rotateY((i / 7) * Math.PI * 2);
      // No edge strokes: seven inked fronds turn solid black at city scale.
      b.raw(g, 0.18, 1.42, 0, i % 2 ? '#4b8440' : '#74a846', { center: true, edges: false });
    }
  }, turn, s);
}

export function lampPost(b: InkBuilder, x: number, z: number, turn = 0) {
  b.at(x, 0, z, () => {
    b.box(0.06, 1.25, 0.06, 0, 0, 0, '#3f4a4d', { edges: false });
    b.box(0.42, 0.05, 0.06, 0.18, 1.22, 0, '#3f4a4d', { edges: false });
    b.lamp(0.2, 0.07, 0.12, 0.32, 1.15, 0, '#ffe1a0');
  }, turn);
}

export function umbrella(b: InkBuilder, x: number, y: number, z: number, color: string, s = 1) {
  b.at(x, y, z, () => {
    b.cyl(0.025, 0.025, 0.75, 0, 0, 0, '#f7f1e3', { seg: 5, edges: false, hull: false });
    // Alternating coloured and white gores
    for (let i = 0; i < 8; i++)
      b.raw(new THREE.ConeGeometry(0.5, 0.28, 2, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), 0, 0.7, 0, i % 2 ? '#fdf8ea' : color, { edges: false });
  }, 0, s);
}
