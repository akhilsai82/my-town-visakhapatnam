import * as THREE from 'three';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import type { BuildFn } from '../ink/InkModel';
import { TINT } from '../ink/materials';

/** All vehicles face +x with their wheels at y = 0. */

function wheels(b: InkBuilder, xs: number[], halfWidth: number, r = 0.13) {
  for (const x of xs)
    for (const s of [-1, 1]) b.cyl(r, r, 0.08, x, r, s * halfWidth, '#26262a', { rx: Math.PI / 2, center: true, seg: 10, edges: false });
}
const TAIL = '#ff5a43';
const HEAD = '#fff3c4';

export const buildAuto: BuildFn = (b) => {
  wheels(b, [-0.28], 0.25);
  b.cyl(0.12, 0.12, 0.08, 0.38, 0.12, 0, '#26262a', { rx: Math.PI / 2, center: true, seg: 10, edges: false });
  b.box(0.86, 0.26, 0.54, -0.03, 0.12, 0, '#f5b820');
  b.box(0.2, 0.3, 0.36, 0.42, 0.14, 0, '#f5b820');
  for (const [x, z] of [[0.28, 0.23], [0.28, -0.23], [-0.42, 0.23], [-0.42, -0.23]]) b.box(0.05, 0.36, 0.05, x, 0.38, z, '#26262a', { edges: false });
  b.box(0.05, 0.34, 0.5, -0.42, 0.38, 0, '#26262a');
  b.box(0.88, 0.1, 0.58, -0.06, 0.72, 0, '#2c2c30'); // black canopy
  b.box(0.7, 0.05, 0.44, -0.06, 0.82, 0, '#f5b820');
  b.box(0.12, 0.2, 0.18, 0.2, 0.38, 0, '#8c6a4a', { edges: false }); // driver
  b.lamp(0.04, 0.08, 0.12, 0.54, 0.28, 0, HEAD);
  for (const s of [-1, 1]) b.lamp(0.03, 0.06, 0.08, -0.47, 0.24, s * 0.2, TAIL);
};

/** Painted per instance. */
export const buildCar: BuildFn = (b) => {
  const color = TINT;
  wheels(b, [-0.38, 0.38], 0.3);
  b.box(1.3, 0.26, 0.62, 0, 0.12, 0, color);
  b.box(0.72, 0.26, 0.54, -0.08, 0.38, 0, color);
  for (const s of [-1, 1] as const) b.pane(0.6, 0.16, -0.08, 0.42, s * 0.28, s > 0 ? 'z' : '-z', '#8a97b5');
  b.pane(0.44, 0.17, 0.29, 0.41, 0, 'x', '#8a97b5');
  b.pane(0.44, 0.17, -0.45, 0.41, 0, '-x', '#8a97b5');
  for (const s of [-1, 1]) {
    b.lamp(0.04, 0.08, 0.13, 0.65, 0.22, s * 0.2, HEAD);
    b.lamp(0.04, 0.08, 0.13, -0.65, 0.22, s * 0.2, TAIL);
  }
};

export const buildBike: BuildFn = (b) => {
  for (const x of [-0.24, 0.26]) b.cyl(0.13, 0.13, 0.06, x, 0.13, 0, '#26262a', { rx: Math.PI / 2, center: true, seg: 10, edges: false });
  b.box(0.5, 0.14, 0.12, 0, 0.18, 0, TINT);
  b.box(0.05, 0.26, 0.34, 0.2, 0.26, 0, '#35353a', { edges: false });
  b.box(0.18, 0.34, 0.2, -0.06, 0.32, 0, '#5f7f9a', { edges: false }); // rider
  b.ball(0.1, -0.03, 0.75, 0, '#c8434a', 0.1, 0.1, { hull: false });
  b.lamp(0.04, 0.07, 0.08, 0.32, 0.3, 0, HEAD);
};

export const buildBus: BuildFn = (b) => {
  wheels(b, [-0.75, 0.75], 0.38, 0.16);
  b.box(2.45, 0.42, 0.78, 0, 0.14, 0, '#cf4636'); // red skirt
  b.box(2.45, 0.5, 0.78, 0, 0.56, 0, '#fbf6ea');
  b.box(2.35, 0.08, 0.7, 0, 1.06, 0, '#cf4636');
  for (const s of [-1, 1] as const)
    for (let i = 0; i < 6; i++) b.pane(0.28, 0.28, -0.95 + i * 0.36, 0.66, s * 0.4, s > 0 ? 'z' : '-z', LIT);
  b.pane(0.62, 0.34, 1.235, 0.58, 0, 'x', '#a9b7d6');
  b.box(0.04, 0.1, 0.5, 1.23, 0.95, 0, '#f5b820', { edges: false }); // route board
  for (const s of [-1, 1]) {
    b.lamp(0.04, 0.1, 0.14, 1.23, 0.26, s * 0.27, HEAD);
    b.lamp(0.04, 0.1, 0.14, -1.23, 0.26, s * 0.27, TAIL);
  }
};

export const buildLoco: BuildFn = (b) => {
  b.box(2.8, 0.3, 0.95, 0, 0.14, 0, '#35353a');
  b.box(2.75, 0.85, 1, 0, 0.44, 0, '#2f6fae');
  b.box(2.8, 0.2, 1.03, 0, 0.6, 0, '#f0b22e');
  b.box(2.8, 0.1, 1.03, 0, 0.44, 0, '#c8434a', { edges: false });
  b.box(2.3, 0.12, 0.8, 0, 1.29, 0, '#9aa3a6');
  b.box(0.7, 0.1, 0.5, -0.6, 1.41, 0, '#35353a', { edges: false }); // folded pantograph
  b.pane(0.7, 0.28, 1.385, 0.93, 0, 'x', '#a9b7d6');
  for (const s of [-1, 1]) b.lamp(0.05, 0.12, 0.14, 1.41, 0.46, s * 0.32, HEAD);
};

const coach = (color: string): BuildFn => (b) => {
  b.box(2.75, 0.24, 0.85, 0, 0.14, 0, '#35353a');
  b.box(2.8, 0.88, 1, 0, 0.38, 0, color);
  b.box(2.82, 0.12, 1.03, 0, 0.98, 0, '#e8d9a8');
  b.box(2.7, 0.12, 0.84, 0, 1.26, 0, '#c9cfcd');
  for (const s of [-1, 1] as const)
    for (let i = 0; i < 7; i++) b.pane(0.24, 0.26, -1.08 + i * 0.36, 0.67, s * 0.51, s > 0 ? 'z' : '-z', LIT);
};

export const buildCoach = coach('#2f6fae');
export const buildRedCoach = coach('#c1403c');

export const buildShip: BuildFn = (b) => {
  const hull = (k: number): [number, number][] => [[-3, -0.8 * k], [1.9, -0.8 * k], [2.7, -0.45 * k], [3.2 * (0.9 + k * 0.1), 0], [2.7, 0.45 * k], [1.9, 0.8 * k], [-3, 0.8 * k]];
  b.slab(hull(0.94), 0.35, 0, -0.62, 0, '#b8503c');
  b.slab(hull(1), 0.7, 0, -0.27, 0, '#2f3f55');
  b.slab(hull(0.92), 0.05, 0, 0.43, 0, '#c9b48e');
  // Containers amidships
  const colors = ['#d0593f', '#5f9ea0', '#e3b34c', '#7da06c', '#e2824a', '#6c7fb5'];
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 2 + ((i + j) % 2); k++) b.box(0.9, 0.36, 0.6, -0.95 + i * 0.94, 0.48 + k * 0.36, j * 0.64 - 0.32, colors[(i * 2 + j * 3 + k) % 6]);
  // Bridge and funnel at the stern
  b.box(0.8, 1.35, 1.2, -2.2, 0.48, 0, '#fbf6ea');
  b.box(0.95, 0.3, 1.5, -2.15, 1.83, 0, '#fbf6ea');
  for (let i = 0; i < 4; i++) b.pane(0.24, 0.16, -1.67, 1.9, -0.52 + i * 0.35, 'x', LIT);
  for (const y of [0.75, 1.2]) for (let i = 0; i < 3; i++) b.pane(0.18, 0.18, -2.5 + i * 0.28, y, 0.62, 'z', LIT);
  b.cyl(0.18, 0.22, 0.6, -2.7, 1.3, 0, '#e2622f', { seg: 10 });
  b.box(0.06, 1, 0.06, 2.4, 0.48, 0, '#35353a', { edges: false });
  b.lamp(0.1, 0.1, 0.1, 2.4, 1.48, 0, HEAD);
};

/** Open ore wagon with a load of coal or iron ore. */
export const buildWagon: BuildFn = (b) => {
  b.box(2.75, 0.24, 0.85, 0, 0.14, 0, '#35353a');
  b.box(2.7, 0.7, 0.96, 0, 0.38, 0, '#9a4a38');
  b.box(2.5, 0.12, 0.78, 0, 1.06, 0, '#4a403b', { edges: false });
  for (const x of [-0.9, 0, 0.9]) b.box(0.08, 0.7, 1, x, 0.38, 0, '#7e3b2d', { edges: false });
};

/** Fishing boat. */
export const buildBoat: BuildFn = (b) => {
  b.slab([[-0.8, -0.24], [0.45, -0.24], [1, 0], [0.45, 0.24], [-0.8, 0.24]], 0.36, 0, -0.1, 0, '#f3ead8');
  b.slab([[-0.82, -0.26], [0.45, -0.26], [1.03, 0], [0.45, 0.26], [-0.82, 0.26]], 0.07, 0, 0.18, 0, '#3f8791', { edges: false });
  b.box(1.1, 0.06, 0.34, -0.1, 0.26, 0, '#8a5a3a');
  b.box(0.05, 1.1, 0.05, 0.1, 0.26, 0, '#6b4a35', { edges: false });
  b.bar([0.1, 1.3, 0], [-0.8, 0.3, 0], 0.03, '#6b4a35', { edges: false });
  b.box(0.36, 0.3, 0.34, -0.42, 0.3, 0, '#d9703a');
};
/** Little yacht with two white sails. */
export const buildYacht: BuildFn = (b) => {
  b.slab([[-0.7, -0.2], [0.4, -0.2], [0.9, 0], [0.4, 0.2], [-0.7, 0.2]], 0.2, 0, 0, 0, '#c98a5a');
  b.box(0.05, 1.9, 0.05, 0.05, 0.2, 0, '#6b4a35', { edges: false });
  for (const [w, h, s] of [[0.7, 1.55, -1], [0.55, 1.3, 1]]) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(s * w, 0), new THREE.Vector2(0, h)]), { depth: 0.03, bevelEnabled: false });
    b.raw(g, 0.05 + s * 0.05, 0.4, 0, '#fffdf6');
  }
};
