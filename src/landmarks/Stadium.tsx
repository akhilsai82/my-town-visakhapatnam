import * as THREE from 'three';
import { FloodContext, InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { tree } from '../ink/props';
import { AfterDark, Beam } from './Glow';
import { Landmark } from './Landmark';

/** The ACA–VDCA cricket ground. Its round plan and place are mapped; how the stands are roofed is drawn from imagination. */
const FIELD = 2.75, SEG = 40, WHITE = '#f6f4ec', STEEL = '#8f9ba2';
const TOWERS = [0.8, 2.34, 3.94, 5.48].map((a) => [Math.cos(a) * 4.45, Math.sin(a) * 4.45] as const);
const MAST = 4.3;

function buildGround(b: InkBuilder) {
  b.cyl(4.75, 4.85, 0.5, 0, -0.46, 0, '#d9d2c0', { seg: 48 });
  b.cyl(FIELD, FIELD, 0.05, 0, 0.04, 0, '#7fae55', { seg: 48, hull: false });
  // Mown stripes, cut to the circle
  for (let i = -4; i <= 4; i += 2) {
    const x = i * 0.6, half = Math.sqrt(Math.max(0, FIELD ** 2 - (Math.abs(x) + 0.3) ** 2));
    if (half > 0.2) b.box(0.6, 0.012, half * 2, x, 0.09, 0, '#93bf66', { edges: false });
  }
  b.raw(new THREE.RingGeometry(FIELD - 0.2, FIELD - 0.13, 56).rotateX(-Math.PI / 2), 0, 0.112, 0, '#ffffff', { center: true, edges: false }); // boundary
  b.raw(new THREE.RingGeometry(1.2, 1.235, 40).rotateX(-Math.PI / 2), 0, 0.112, 0, '#eef4df', { center: true, edges: false });
  b.box(0.3, 0.02, 1.25, 0, 0.1, 0, '#dcc08a', { edges: false }); // the 22 yards
  for (const s of [-1, 1]) { b.box(0.26, 0.012, 0.025, 0, 0.12, s * 0.48, '#ffffff', { edges: false }); for (const x of [-0.04, 0, 0.04]) b.box(0.016, 0.14, 0.016, x, 0.12, s * 0.54, '#8a5a34', { edges: false }); }
  // Fielding side in blue, two batters and an umpire
  for (const [x, z, c] of [[0.09, 0.44, '#f2c230'], [-0.09, -0.44, '#f2c230'], [0.2, -0.75, '#2a2a2e'], [0, 0.95, '#2d66b5'], [0.05, -1.25, '#2d66b5'], [1.1, 0.5, '#2d66b5'], [-1.2, 0.3, '#2d66b5'], [1.7, -1, '#2d66b5'], [-1.6, -1.2, '#2d66b5'], [0.8, 1.7, '#2d66b5'], [-1.1, 1.8, '#2d66b5'], [2.2, 0.6, '#2d66b5'], [-0.5, -2.1, '#2d66b5'], [0.45, 1.05, '#2d66b5']] as const) {
    b.box(0.075, 0.16, 0.06, x, 0.1, z, c, { edges: false }); b.box(0.055, 0.055, 0.055, x, 0.26, z, '#8d5a3b', { edges: false });
  }
  for (const s of [-1, 1]) b.box(0.7, 0.36, 0.05, 0, 0.1, s * (FIELD - 0.05), '#ffffff'); // sight screens
}

function buildStands(b: InkBuilder) {
  const SEATS = ['#2f6fae', '#3f86c4', '#e7b53c', '#d9573d'], step = (Math.PI * 2) / SEG;
  for (let i = 0; i < SEG; i++) {
    if (i % 10 === 5) continue; // gangways through to the gates
    const high = i >= 26 && i <= 34, tall = high || (i >= 6 && i <= 14), rows = tall ? 6 : 4;
    b.at(0, 0, 0, () => {
      for (let r = 0; r < rows; r++) {
        const d = FIELD + 0.2 + r * 0.2, w = 2 * Math.tan(step / 2) * (d + 0.1);
        b.box(w, 0.16 + r * 0.17, 0.2, 0, 0.04, d + 0.1, SEATS[(Math.floor(i / 2) + (r > 3 ? 1 : 0)) % 4], { edges: false });
        b.box(w, 0.02, 0.05, 0, 0.2 + r * 0.17, d + 0.02, '#fdfaf0', { edges: false });
      }
      const back = FIELD + 0.2 + rows * 0.2, w = 2 * Math.tan(step / 2) * (back + 0.08), h = 0.34 + rows * 0.17;
      b.box(w, h, 0.08, 0, 0, back + 0.04, WHITE);
      b.pane(w * 0.6, 0.26, 0, 0.12, back + 0.09, 'z', LIT);
      b.box(w, 0.08, 0.1, 0, h * 0.62, back + 0.05, '#2f6fae', { edges: false });
      if (tall) { // cantilevered roof
        b.box(0.05, high ? 1 : 0.75, 0.05, 0, h, back, STEEL, { edges: false });
        b.box(w * 1.02, 0.05, 1.45, 0, h + (high ? 0.95 : 0.7), back - 0.55, high ? '#fbfaf4' : '#cfe0ea', { rx: 0.1 });
      }
      if (high && i % 2 === 0) b.lamp(0.1, 0.04, 0.05, 0, h + 0.86, back - 1.15, '#fff3cf');
    }, i * step + Math.PI / 2);
  }
  // Pavilion block and scoreboard
  b.box(1.7, 0.95, 0.5, 0, 0, -4.35, WHITE); b.box(1.8, 0.08, 0.6, 0, 0.95, -4.35, '#2f6fae');
  for (let i = 0; i < 5; i++) for (const y of [0.15, 0.55]) b.pane(0.22, 0.26, -0.68 + i * 0.34, y, -4.61, '-z', LIT);
  b.at(0, 0, 0, () => { for (const s of [-1, 1]) b.box(0.06, 1.35, 0.06, s * 0.45, 0, 4.05, STEEL, { edges: false }); b.box(1.2, 0.62, 0.1, 0, 1.25, 4.05, '#23303c'); for (let i = 0; i < 4; i++) b.lamp(0.85 - (i % 2) * 0.25, 0.055, 0.02, 0, 1.33 + i * 0.13, 3.985, i ? '#ffd76a' : '#7fe0a0'); }, 0.62);
  for (const [x, z] of TOWERS) {
    b.cyl(0.05, 0.1, MAST, x, 0, z, STEEL, { seg: 8, edges: false });
    b.at(x, MAST, z, () => {
      b.box(0.95, 0.68, 0.08, 0, -0.1, 0, '#5f6b72');
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) b.lamp(0.13, 0.13, 0.04, -0.36 + i * 0.18, -0.04 + j * 0.2, 0.06, '#fffbe8');
    }, Math.atan2(-x, -z));
  }
  for (const [x, z, s] of [[5, 1.6, 0.8], [-5, 1.2, 0.9], [-4.6, -2.4, 0.7], [4.7, -2.3, 0.8]]) tree(b, x, 0, z, s, 0.4);
}

const LIGHTS = TOWERS.map(([x, z]) => [[x, MAST + 0.1, z], [x * 0.16, 0.1, z * 0.16]] as const);
export const Stadium = () => (
  <Landmark id="stadium" turn={0.2}>
    <InkModel build={buildGround} castShadow={false} />
    <FloodContext value="warm"><InkModel build={buildStands} /></FloodContext>
    <AfterDark>{LIGHTS.map(([from, to], i) => <Beam key={i} from={from} to={to} width={1.5} start={0.4} />)}</AfterDark>
  </Landmark>
);
