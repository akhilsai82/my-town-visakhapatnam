import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, seeded, type InkBuilder } from '../ink/InkBuilder';
import { Wake } from '../scene/Wake';
import { buildShip } from '../scene/vehicleModels';
import { farness, view } from '../world/view';
import { Landmark, sketch } from './Landmark';

const px = sketch(815, 1120);


const BOXES = ['#b5523f', '#c96a4c', '#5b87a6', '#4d7390', '#b5523f', '#8a9aa6', '#d08a4a'];
const ORANGE = '#cf5236';

function container(b: InkBuilder, x: number, y: number, z: number, color: string) {
  b.box(1.7, 0.62, 0.68, x, y, z, color);
  for (let i = -2; i <= 2; i++) b.box(0.05, 0.5, 0.03, x + i * 0.3, y + 0.06, z + 0.345, '#4a4540', { edges: false });
}

const stack = (b: InkBuilder, sx: number, sy: number, turn: number, cols: number, rows: number, tall: number, rnd: () => number) => {
  const [x, z] = px(sx, sy);
  b.at(x, 0.06, z, () => {
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++)
        for (let k = 0; k < Math.max(1, tall - Math.floor(rnd() * 2)); k++)
          container(b, (c - (cols - 1) / 2) * 1.8, k * 0.62, (r - (rows - 1) / 2) * 0.76, BOXES[Math.floor(rnd() * BOXES.length)]);
  }, turn, 0.6);
};

function buildYard(b: InkBuilder) {
  const pave = (pts: [number, number][], color: string, h: number) => b.slab(pts.map(([x, y]) => px(x, y)), h, 0, 0, 0, color);
  pave([[600, 1040], [885, 1062], [905, 1110], [930, 1176], [862, 1190], [770, 1190], [660, 1172], [590, 1112]], '#e4d9c3', 0.05);
  const rnd = seeded(404);
  stack(b, 700, 1078, -0.35, 4, 4, 3, rnd);
  stack(b, 792, 1146, -0.3, 3, 3, 3, rnd);
  stack(b, 868, 1150, -0.3, 1, 3, 1, rnd);
  // Warehouses behind the stacks
  for (const [sx, sy, c, w] of [[690, 1150, '#c96a4c', 2.4], [760, 1176, '#8fbfa8', 2.2], [628, 1082, '#7f9cab', 2.6]] as const) {
    const [wx, wz] = px(sx, sy);
    b.at(wx, 0.05, wz, () => { b.box(w, 0.7, 1, 0, 0, 0, '#ece4d3'); b.gable(w + 0.1, 0.3, 1.1, 0, 0.7, 0, c); b.pane(1.6, 0.3, 0, 0.2, 0.52, 'z', LIT); }, 0.1, 0.8);
  }
  for (const [sx, sy, c, t] of [[704, 1116, '#e0a02c', -0.75], [742, 1140, '#c96a4c', -0.6], [820, 1106, '#5b87a6', -0.2]] as const) {
    const [tx, tz] = px(sx, sy);
    b.at(tx, 0, tz, () => truck(b, 0, 0, c, 0), t, 0.7);
  }
}

function truck(b: InkBuilder, x: number, z: number, color: string, turn: number) {
  b.at(x, 0.06, z, () => {
    for (const wx of [-0.8, -0.4, 0.85]) for (const s of [-1, 1]) b.cyl(0.15, 0.15, 0.1, wx, 0.15, s * 0.33, '#26262a', { rx: Math.PI / 2, center: true, seg: 10, edges: false });
    b.box(2.2, 0.12, 0.66, 0, 0.18, 0, '#4a4540');
    b.box(1.6, 0.74, 0.74, -0.32, 0.3, 0, color);
    b.box(0.5, 0.62, 0.68, 0.86, 0.22, 0, '#f1ece0');
    b.pane(0.5, 0.24, 1.12, 0.5, 0, 'x', '#a9b7d6');
  }, turn);
}

/** Ship-to-shore gantry crane; the boom reaches over the water (+x). Slim lattice, so it reads as steelwork. */
function buildCrane(b: InkBuilder) {
  const T = 0.13, thin = { edges: false };
  for (const x of [-1, 0.9]) {
    for (const z of [-0.8, 0.8]) {
      b.box(T, 4.3, T, x, 0.25, z, ORANGE);
      b.box(0.5, 0.12, 0.2, x, 0.14, z, '#3a3a3c'); // wheel bogies
      for (const o of [-0.16, 0.16]) b.cyl(0.08, 0.08, 0.1, x + o, 0.09, z, '#26262a', { rx: Math.PI / 2, center: true, seg: 8, edges: false });
    }
    b.box(T, T, 1.7, x, 4.35, 0, ORANGE); b.box(T, T, 1.7, x, 2.5, 0, ORANGE);
  }
  for (const z of [-0.8, 0.8]) {
    b.box(2, T, T, -0.05, 2.5, z, ORANGE); b.box(2, T, T, -0.05, 0.75, z, ORANGE);
    b.bar([-1, 0.85, z], [0.9, 2.5, z], 0.07, ORANGE, thin); b.bar([0.9, 0.85, z], [-1, 2.5, z], 0.07, ORANGE, thin);
  }
  // Boom: two girders tied by a zigzag of bracing
  for (const z of [-0.3, 0.3]) { b.box(7.4, 0.11, 0.09, 1.2, 4.48, z, ORANGE); b.box(7.4, 0.06, 0.06, 1.2, 4.8, z, ORANGE, thin); }
  for (let i = 0; i < 15; i++) for (const z of [-0.3, 0.3]) b.bar([-2.45 + i * 0.49, i % 2 ? 4.52 : 4.82, z], [-1.96 + i * 0.49, i % 2 ? 4.82 : 4.52, z], 0.035, '#b0432c', thin);
  for (let i = 0; i < 8; i++) b.box(0.05, 0.05, 0.6, -2.4 + i * 1.03, 4.5, 0, ORANGE, thin);
  // A-frame mast and stays
  for (const z of [-0.3, 0.3]) { b.bar([0.9, 4.5, z], [0.75, 6.3, z * 0.4], 0.1, ORANGE); b.bar([-0.6, 4.5, z], [0.75, 6.3, z * 0.4], 0.07, ORANGE, thin); b.bar([0.75, 6.3, z * 0.4], [4.7, 4.85, z], 0.035, '#3a3a3c', thin); b.bar([0.75, 6.3, z * 0.4], [2.7, 4.85, z], 0.03, '#3a3a3c', thin); b.bar([0.75, 6.3, z * 0.4], [-2.3, 4.85, z], 0.035, '#3a3a3c', thin); }
  // Machinery house with louvres, stair tower, warning lamp
  b.box(1.25, 0.6, 0.78, -1.75, 4.86, 0, '#fbf6ea'); b.box(1.32, 0.05, 0.85, -1.75, 5.46, 0, '#5b87a6');
  for (const x of [-2.1, -1.75, -1.4]) b.pane(0.2, 0.2, x, 5.08, 0.4, 'z', LIT);
  for (let i = 0; i < 8; i++) b.bar([-1.25, 0.4 + i * 0.5, i % 2 ? 0.5 : 0.95], [-1.25, 0.9 + i * 0.5, i % 2 ? 0.95 : 0.5], 0.04, '#e0a02c', thin);
  b.lamp(0.13, 0.13, 0.13, 0.75, 6.32, 0, '#ff6b4a');
}

function buildTrolley(b: InkBuilder) {
  b.box(0.6, 0.24, 0.8, 0, 4.24, 0, '#3a3a3c');
  b.box(0.42, 0.42, 0.4, 0.5, 3.86, 0, '#fbf6ea');
}
function buildHook(b: InkBuilder) {
  for (const x of [-0.3, 0.3]) b.box(0.03, 1, 0.03, x, 0.62, 0, '#2b2b2b', { edges: false });
  b.box(0.68, 0.62, 1.7, 0, 0, 0, '#5f9ea0');
}

/** The trolley runs out over the water, lowers its box, and comes back. */
function Crane({ at, turn, phase }: { at: readonly [number, number]; turn: number; phase: number }) {
  const trolley = useRef<Group>(null);
  const hook = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.35 + phase;
    if (trolley.current) trolley.current.position.x = 2 + Math.sin(t) * 2;
    if (hook.current) {
      const drop = 0.5 - 0.5 * Math.cos(t * 2);
      hook.current.position.y = 2.65 - (1 - drop) * 0.25;
    }
  });
  return (
    <group position={[at[0], 0.05, at[1]]} rotation-y={turn} scale={0.68}>
      <InkModel build={buildCrane} />
      <group ref={trolley}>
        <InkModel build={buildTrolley} />
        <group ref={hook}><InkModel build={buildHook} /></group>
      </group>
    </group>
  );
}

/** Ships in the mapped water of the outer harbour and the inner basins: x, z, heading, size. */
const BERTHS = [[-12.2, 32.6, 0.15, 0.62], [-9.6, 35.9, 0.4, 0.5], [-32.6, 27.9, -1.2, 0.34], [-39.4, 23, -1, 0.3]] as const;
function Berthed() {
  const refs = useRef<(Group | null)[]>([]);
  useFrame(({ clock }) => refs.current.forEach((g, i) => {
    if (!g) return;
    g.position.y = 0.05 + Math.sin(clock.elapsedTime * 0.8 + i) * 0.015;
    g.scale.setScalar(BERTHS[i][3] * (0.75 + 0.75 * farness(view.zoom)));
  }));
  return BERTHS.map(([x, z, turn], i) => <group key={i} ref={(g) => void (refs.current[i] = g)} position={[x, 0, z]} rotation-y={turn}><InkModel build={buildShip} castShadow={false} /><Wake moving={false} /></group>);
}

export function Port() {
  return (
    <Landmark id="port" turn={-1.05} extra={<Berthed />}>
      <InkModel build={buildYard} />
      <Crane at={px(836, 1100)} turn={-0.35} phase={0} />
      <Crane at={px(862, 1150)} turn={-0.35} phase={2.4} />
    </Landmark>
  );
}
