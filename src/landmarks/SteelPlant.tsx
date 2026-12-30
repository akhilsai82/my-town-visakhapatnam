import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { bush, tree } from '../ink/props';
import { toonInstancedMat } from '../ink/materials';
import { Landmark } from './Landmark';

const BRICK = '#b9573f', CONCRETE = '#d8c9b0', STEEL = '#a9b4ba', DARK = '#6d767c', RED = '#cf4a35', WHITE = '#f7f1e4', PIPE = '#d08a5c';

// Origin is the centre of the walled compound, which is 23 × 12.6.
const TOWERS: [number, number][] = [[-8.8, 2.4], [-4.9, -1.6]];
const TOWER_H = 6.9;
const STACKS: [number, number][] = [[-1.7, -4], [-0.3, -4.4]];
const STACK_H = 6.6;

// Where smoke leaves the model: [x, y, z, puff size]
const VENTS: [number, number, number, number][] = [
  ...TOWERS.map(([x, z]) => [x, TOWER_H, z, 0.8] as [number, number, number, number]),
];

function silo(b: InkBuilder, x: number, z: number, r: number, h: number) {
  b.cyl(r, r, h, x, 0.08, z, STEEL);
  b.ball(r, x, 0.08 + h, z, STEEL, r * 0.45);
  for (const k of [0.33, 0.66]) b.cyl(r + 0.03, r + 0.03, 0.06, x, h * k, z, DARK, { edges: false, hull: false });
}

function shed(b: InkBuilder, x: number, z: number, w: number, h: number, d: number, roof: string) {
  b.box(w, h, d, x, 0.08, z, '#ece4d3');
  b.gable(w + 0.24, d * 0.3, d + 0.24, x, h + 0.08, z, roof);
  const n = Math.round(w / 0.9);
  for (let i = 0; i < n; i++) b.pane(0.44, 0.34, x - w / 2 + (w / n) * (i + 0.5), h * 0.62, z + d / 2 + 0.02, 'z', LIT);
  b.box(0.05, h * 0.72, d * 0.42, x + w / 2 + 0.02, 0.08, z, '#8d9aa3');
}

function buildPlant(b: InkBuilder) {
  const w = 23, d = 12.6;
  b.box(w, 0.4, d, 0, -0.32, 0, '#d8d3ca');
  // Cooling towers on a dark lattice skirt
  for (const [x, z] of TOWERS) {
    b.cyl(2.12, 2.25, 0.5, x, 0.08, z, '#5a4a40', { seg: 24 });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, c = ((i + 0.5) / 24) * Math.PI * 2;
      b.bar([x + Math.cos(a) * 2.3, 0.08, z + Math.sin(a) * 2.3], [x + Math.cos(c) * 2.16, 0.6, z + Math.sin(c) * 2.16], 0.08, CONCRETE, { edges: false });
    }
    b.lathe([[2.15, 0.5], [1.86, 1.6], [1.58, 3], [1.42, 4.3], [1.42, 5.4], [1.55, 6.5], [1.62, TOWER_H], [1.42, TOWER_H], [1.3, 5.6]], x, 0.58, z, CONCRETE);
    b.cyl(1.36, 1.3, 0.05, x, TOWER_H - 0.7, z, '#5a4a40', { hull: false, edges: false, seg: 20 });
  }
  b.box(1.2, 0.8, 1.2, -9.2, 0.08, -3.4, '#8d989f');

  // Banded smokestacks
  for (const [x, z] of STACKS) {
    const bands = 8;
    b.box(0.95, 0.4, 0.95, x, 0.08, z, DARK);
    for (let i = 0; i < bands; i++) {
      const r = 0.36 - i * 0.014;
      b.cyl(r - 0.014, r, STACK_H / bands, x, 0.48 + (STACK_H / bands) * i, z, i % 2 ? RED : WHITE, { edges: false });
    }
    b.lamp(0.12, 0.12, 0.12, x, STACK_H + 0.5, z, '#ff6b4a');
  }

  // Silos and refinery pipework
  silo(b, -3.6, 3.1, 0.72, 2.2);
  silo(b, -2.9, 0.9, 0.6, 2.4);
  silo(b, 1.3, -4.2, 0.42, 3.8);
  silo(b, 2.5, -3.9, 0.42, 3.8);
  for (const [a, c] of [
    [[-4.6, 0.2, 3.1], [-4.6, 1.6, 3.1]], [[-4.6, 1.6, 3.1], [-3.6, 2.7, 3.1]], [[-3.6, 2.7, 3.1], [-2.6, 2.9, 0.9]],
    [[-2.6, 2.9, 0.9], [-1.5, 2.2, 0.9]], [[-1.5, 2.2, 0.9], [-1.5, 0.2, 0.9]], [[-3.1, 0.3, 4.4], [-3.1, 1.3, 4.2]],
  ] as [[number, number, number], [number, number, number]][]) b.bar(a, c, 0.24, PIPE);
  for (const y of [1.4, 1.9, 2.4]) b.bar([5.2, y, -1.6], [7.6, y - 0.8, -1.6], 0.16, STEEL);
  for (const z of [-2, -1.6, -1.2]) b.bar([7.6, 0.1, z], [7.6, 1.6, z], 0.16, STEEL);
  b.box(3.2, 0.14, 0.14, 0.4, 3, -2.6, DARK);
  b.box(3.2, 0.14, 0.14, 0.4, 3.4, -2.6, DARK);
  for (const x of [-1, 0.3, 1.8]) b.box(0.14, 3.6, 0.14, x, 0.08, -2.6, DARK);

  // Brick melt shop: stepped blocks and roof vents
  b.box(4.2, 2.3, 2.6, 2.4, 0.08, -1.2, BRICK);
  b.gable(4.4, 0.8, 1.7, 2.4, 2.38, -1.6, '#8f4231');
  b.box(1.7, 3.4, 1.8, 4.4, 0.08, -2.7, '#c7664a');
  b.box(1.8, 0.12, 1.9, 4.4, 3.48, -2.7, '#8f4231');
  for (const x of [0.9, 1.9, 2.9, 3.9]) b.pane(0.5, 0.6, x, 0.9, 0.12, 'z', '#ff9a4d');
  b.pane(0.9, 0.6, 5.27, 1.4, -2.7, 'x', '#ff9a4d');
  b.cyl(0.18, 0.2, 1.3, 4, 3.6, -2.5, DARK, { seg: 10 });
  b.cyl(0.18, 0.2, 1.3, 4.8, 3.6, -2.9, DARK, { seg: 10 });

  // Blast furnace: the tall dark heart of the plant
  const IRON = '#7a5648';
  b.cyl(1.05, 1.35, 1.6, -0.2, 0.08, 0.5, IRON);
  b.cyl(0.7, 1.05, 2, -0.2, 1.68, 0.5, '#8d6351');
  b.cyl(0.42, 0.7, 1, -0.2, 3.68, 0.5, IRON);
  b.cyl(0.46, 0.46, 0.8, -0.2, 4.68, 0.5, '#5b4a45');
  b.cyl(0.05, 0.4, 0.7, -0.2, 5.48, 0.5, IRON);
  for (const x of [-1.3, 0.9]) for (const z of [-0.6, 1.6]) b.bar([x, 0.1, z], [-0.2 + (x + 0.2) * 0.45, 5, 0.5 + (z - 0.5) * 0.45], 0.13, '#5b4a45', { edges: false });
  for (const y of [1.6, 3, 4.4]) b.cyl(1.35 - y * 0.17, 1.35 - y * 0.17, 0.1, -0.2, y, 0.5, '#4a3f3b');
  b.bar([-0.2, 5.3, 0.5], [2.6, 0.4, 1.4], 0.26, '#6d767c');
  b.lamp(0.6, 0.3, 0.1, -0.2, 0.3, 1.82, '#ff7a3c');

  // Rolling mill, store, substation
  shed(b, 1.4, 2.9, 5.6, 1.7, 2.7, '#3f86c4');
  shed(b, 6.9, 4.4, 3.4, 1.1, 1.8, RED);
  b.box(2.2, 1.3, 1.3, 9.2, 0.08, -1.2, '#c9d6db');
  b.windows(2.2, 1.3, 1.3, 9.2, 0.08, -1.2);
  b.box(2.3, 0.1, 1.4, 9.2, 1.38, -1.2, WHITE);
  for (let i = 0; i < 4; i++) b.cyl(0.13, 0.13, 0.7, -0.9 + i * 1.25, 0.08, 4.75, '#7fa9c4', { seg: 8 });
  tree(b, 10.6, 0.08, -4.4, 1.5, 0.3);
  bush(b, 9.6, 0.1, -4.9, 1.3, 0.6);
  bush(b, -10.6, 0.1, -4.6, 1.3, 0.2);
}

const PUFFS = 8;
const smokeGeo = new THREE.SphereGeometry(1, 12, 10);
const smokeMat = toonInstancedMat.clone();
smokeMat.transparent = true;
smokeMat.opacity = 0.72;
smokeMat.depthWrite = false;

/** Puffs that rise, swell, drift and vanish. */
function Smoke() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    let n = 0;
    for (const [x, y, z, size] of VENTS)
      for (let i = 0; i < PUFFS; i++) {
        const life = (((clock.elapsedTime * 0.1 + i / PUFFS + x) % 1) + 1) % 1;
        o.position.set(x + life * life * 2.4 + Math.sin(life * 7 + i) * 0.15, y + life * 2.6, z - life * life * 2.6);
        o.scale.setScalar(Math.max(0.001, size * Math.sin(Math.PI * Math.min(1, life * 0.95 + 0.1)) * (0.7 + life * 0.6)));
        o.updateMatrix();
        ref.current.setMatrixAt(n++, o.matrix);
      }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[smokeGeo, smokeMat, VENTS.length * PUFFS]} frustumCulled={false} raycast={() => null} dispose={null} />;
}

/** Ore wagons on the plant siding. */
function buildWagons(b: InkBuilder) {
  b.box(7, 0.04, 0.7, 0, 0, 0, '#b9ab95', { edges: false });
  ['#9c3f33', '#9c3f33', '#6d6a72', '#6d6a72', '#5a5660'].forEach((c, i) => {
    b.box(1.15, 0.5, 0.62, -2.6 + i * 1.28, 0.18, 0, c);
    b.box(1, 0.1, 0.48, -2.6 + i * 1.28, 0.66, 0, '#3f3a3a');
  });
}

export function SteelPlant() {
  return (
    <Landmark id="steel-plant" turn={0.1}>
      <InkModel build={buildPlant} />
      <Smoke />
      <InkModel build={buildWagons} position={[-3, 0.05, 7.4]} />
    </Landmark>
  );
}
