import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { bush, tree } from '../ink/props';
import { heightAt } from '../world/geo';
import { project } from '../world/projection';
import { siteAt } from '../data/landmarks';
import { farness, view } from '../world/view';
import { AfterDark, Beam } from './Glow';
import { Landmark } from './Landmark';

const [SX, SY, SZ] = siteAt('kailasagiri');
const WHITE = '#f6f6f3', SHADE = '#d9dbdb';

// Ropeway: from its mapped lower station up to the terrace below the statue.
const [LX, LZ] = project(17.7462, 83.3455);
const LY = heightAt(LX, LZ);
const LOW = new THREE.Vector3(LX, LY + 0.95, LZ), HIGH = new THREE.Vector3(SX + 1.1, SY + 0.75, SZ + 1.1);

/** One stylised seated figure facing +z. */
function figure(b: InkBuilder, x: number, s: number, parvati: boolean) {
  b.at(x, 0, 0, () => {
    b.ball(0.85, 0, 0.26, 0.18, WHITE, 0.27, 0.55); // folded legs
    b.ball(0.3, -0.62, 0.3, 0.42, WHITE, 0.2, 0.26);
    b.ball(0.3, 0.62, 0.3, 0.42, WHITE, 0.2, 0.26);
    b.cyl(0.36, 0.4, 0.95, 0, 0.35, -0.05, WHITE);
    b.ball(0.5, 0, 1.2, -0.05, WHITE, 0.24, 0.28); // shoulders
    b.cyl(0.24, 0.24, 0.06, 0, 1.36, 0.02, SHADE, { seg: 12 }); // necklace
    b.ball(0.26, 0, 1.68, 0, WHITE, 0.32, 0.27);
    for (const e of [-0.1, 0.1]) b.box(0.09, 0.03, 0.03, e, 1.7, 0.25, '#5b5450', { edges: false });
    b.box(0.1, 0.025, 0.03, 0, 1.54, 0.24, '#8b7f78', { edges: false });
    b.bar([-0.46, 1.18, 0], [-0.68, 0.55, 0.36], 0.18, SHADE);
    if (parvati) {
      b.bar([0.46, 1.18, 0], [0.66, 0.55, 0.36], 0.18, SHADE);
      b.cyl(0.05, 0.26, 0.5, 0, 1.92, 0, SHADE, { seg: 10 }); // crown
    } else {
      b.bar([0.46, 1.18, 0], [0.78, 1.05, 0.36], 0.18, SHADE); // blessing hand
      b.bar([0.78, 1, 0.36], [0.78, 1.55, 0.42], 0.17, SHADE);
      b.ball(0.21, 0, 2.08, -0.04, SHADE, 0.24); // knotted hair
      b.cyl(0.02, 0.13, 0.28, 0, 2.26, -0.04, SHADE, { seg: 8 });
    }
  }, 0, s);
}

function trident(b: InkBuilder, x: number, z: number) {
  b.box(0.09, 2.7, 0.09, x, 0, z, SHADE);
  b.box(0.5, 0.08, 0.08, x, 2.4, z, SHADE);
  for (const p of [-0.22, 0, 0.22]) b.box(0.07, p ? 0.36 : 0.52, 0.07, x + p, 2.46, z, SHADE);
}

function buildTerrace(b: InkBuilder) {
  b.cyl(2.75, 2.95, 0.7, 0, -0.6, 0.1, '#b9764c', { seg: 32 });
  b.cyl(2.6, 2.6, 0.08, 0, 0.1, 0.1, '#a5c06c', { seg: 32 });
  b.cyl(2, 2.1, 0.24, 0, 0.12, 0, '#c88a5c', { seg: 32 });
  b.cyl(1.9, 1.9, 0.05, 0, 0.36, 0, '#a5c06c', { seg: 32, hull: false });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2, c = ((i + 1) / 26) * Math.PI * 2, r = 2.68;
    b.box(0.05, 0.3, 0.05, Math.cos(a) * r, 0.1, 0.1 + Math.sin(a) * r, '#8a4f30', { edges: false });
    b.bar([Math.cos(a) * r, 0.4, 0.1 + Math.sin(a) * r], [Math.cos(c) * r, 0.4, 0.1 + Math.sin(c) * r], 0.05, '#8a4f30', { edges: false });
  }
  b.at(0, 0.36, 0, () => {
    b.ball(1.05, -0.72, 0.15, 0, SHADE, 0.36, 0.8);
    b.ball(0.85, 0.95, 0.12, 0.05, SHADE, 0.3, 0.7);
    b.at(0, 0.32, 0, () => figure(b, -0.95, 1.62, false));
    b.at(0, 0.26, 0.1, () => figure(b, 1.12, 1.32, true));
    b.at(0, 0, 0, () => trident(b, -2.05, -0.2), 0, 1.1);
    for (const s of [-1, 1]) b.lamp(0.14, 0.1, 0.14, s * 1.1, 0.05, 1.2);
  });
  for (const [x, z, s] of [[-2.3, 0.9, 0.6], [2.3, 0.7, 0.6], [-1.5, 1.9, 0.5], [1.6, 1.8, 0.55]]) bush(b, x, 0.15, z, s, 0.4);
  tree(b, 2.2, 0.1, -0.9, 0.9, 0.3);
  tree(b, -2.2, 0.1, -1, 0.9, 0.7);
}

function buildRopeway(b: InkBuilder) {
  b.at(LOW.x, LY - 0.05, LOW.z, () => {
    b.box(1, 0.75, 0.9, 0, 0, 0, '#c4694a');
    b.pane(0.6, 0.4, 0, 0.15, 0.47, 'z', LIT);
    for (const x of [-0.42, 0.42]) b.box(0.08, 0.75, 0.08, x, 0.75, 0, '#6d4a3a');
    b.gable(1.3, 0.35, 1.2, 0, 1.45, 0, '#8f4a36');
  }, 0.6, 0.6);
  b.at(HIGH.x, SY - 0.05, HIGH.z, () => {
    b.box(0.9, 0.5, 0.6, 0, 0, 0, '#d8c39c');
    b.box(0.1, 1.3, 0.1, 0, 0.1, 0, '#6d4a3a');
    b.box(0.7, 0.1, 0.16, 0, 1.3, 0, '#59626a');
  }, 0.6, 0.58);
  for (const s of [-0.12, 0.12]) b.bar([LOW.x + s, LOW.y, LOW.z], [HIGH.x + s, HIGH.y, HIGH.z], 0.03, '#2f2c29', { edges: false });
}

const cabin = (color: string) => (b: InkBuilder) => {
  // Hangs below the cable, which is at y = 0
  b.box(0.05, 0.4, 0.05, 0, -0.4, 0, '#2f2c29', { edges: false });
  b.cyl(0.34, 0.26, 0.55, 0, -0.95, 0, color, { seg: 12 });
  b.cyl(0.12, 0.36, 0.14, 0, -0.42, 0, '#efe8d8', { seg: 12 });
  for (let i = 0; i < 6; i++) b.at(0, 0, 0, () => b.pane(0.2, 0.22, 0, -0.74, 0.335, 'z', LIT), (i / 6) * Math.PI * 2);
};
const CABINS = [cabin('#c8434a'), cabin('#2f8f9c')];

/** Two gondolas in counterbalance. */
function Gondolas() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const wave = THREE.MathUtils.clamp(Math.sin(clock.elapsedTime * 0.22) * 1.1, -1, 1) * 0.38;
    refs.current.forEach((g, i) => {
      if (!g) return;
      g.position.lerpVectors(LOW, HIGH, 0.5 + (i ? -wave : wave));
      g.position.x += i ? 0.12 : -0.12;
      g.scale.setScalar(0.34 + 0.6 * farness(view.zoom));
      g.rotation.z = Math.sin(clock.elapsedTime * 1.6 + i) * 0.05;
    });
  });
  return CABINS.map((build, i) => <group key={i} ref={(g) => void (refs.current[i] = g)}><InkModel build={build} /></group>);
}

const SEARCHLIGHTS = [[[-2.3, 0.3, 0.6], [-3.9, 8, -0.6]], [[2.3, 0.3, 0.6], [3.9, 8, -0.6]]] as const;

export function Kailasagiri() {
  return (
    <Landmark id="kailasagiri" extra={<><InkModel build={buildRopeway} /><Gondolas /></>}>
      <InkModel build={buildTerrace} />
      <AfterDark>{SEARCHLIGHTS.map(([from, to], i) => <Beam key={i} from={from} to={to} width={0.95} />)}</AfterDark>
    </Landmark>
  );
}
