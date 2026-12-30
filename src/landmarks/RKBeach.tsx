import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { palm } from '../ink/props';
import { Landmark, Spot } from './Landmark';

const SHORE = 0.62; // the angle the beach runs at

const HULL = '#343d47', DECK = '#4c5762';

/** INS Kursura on her cradles, bow pointing north (-z). */
function buildSubmarine(b: InkBuilder) {
  for (const z of [-2.5, -0.9, 0.9, 2.5]) b.box(1.2, 0.5, 0.34, 0, 0, z, '#cbbfa6');
  const body = new THREE.CapsuleGeometry(0.62, 6.4, 8, 18).rotateX(Math.PI / 2);
  b.raw(body, 0, 0.95, 0, HULL, { center: true, hull: true, edges: false });
  b.box(0.52, 0.12, 5.8, 0, 1.5, 0, DECK);
  // Sail, periscopes and masts
  b.slab([[-0.24, -0.9], [0, -1.15], [0.24, -0.9], [0.24, 0.7], [0, 0.95], [-0.24, 0.7]], 0.95, 0, 1.6, -0.3, HULL);
  b.box(0.06, 0.75, 0.06, 0, 2.55, -0.6, '#2b3135', { edges: false });
  b.box(0.06, 0.5, 0.06, 0, 2.55, -0.1, '#2b3135', { edges: false });
  b.box(0.02, 0.22, 0.4, 0, 3.05, 0.12, '#e2824a'); // ensign
  // Stern planes, rudder, propeller; bow planes
  b.box(1.9, 0.07, 0.5, 0, 0.95, 3.4, DECK);
  b.box(0.07, 1.5, 0.5, 0, 0.35, 3.5, DECK);
  b.cyl(0.36, 0.36, 0.07, 0, 0.95, 3.9, '#c89a4e', { rx: Math.PI / 2, center: true, seg: 6 });
  b.box(1.7, 0.06, 0.4, 0, 1.1, -2.6, DECK);
  // Red boot stripe and portholes
  for (const sx of [-1, 1]) {
    b.box(0.03, 0.12, 6.2, sx * 0.605, 0.72, 0, '#b8503c', { edges: false });
    for (let z = -2.4; z <= 2.4; z += 0.8) b.lamp(0.03, 0.1, 0.1, sx * 0.61, 1.05, z, LIT);
  }
  // Visitor gangway
  b.box(0.75, 0.07, 0.5, -0.75, 1.42, 1.6, '#e3b34c');
  for (let i = 0; i < 6; i++) b.box(0.18, 0.2 + i * 0.22, 0.5, -2 + i * 0.18, 0, 1.6, '#f1e5c9');
}

/** Hawa Mahal: a symmetrical two-storey palace in cut khondalite, with pointed arcades on both floors. */
function buildPalace(b: InkBuilder) {
  const STONE = '#dcae78', DARK = '#c79563', PALE = '#f4e0b6', ROOF = '#b9694a';
  b.box(6.6, 0.42, 3, 0, -0.4, 0, '#d9c39a');
  b.box(6.3, 0.12, 2.7, 0, 0.02, 0, '#ead9b4');
  for (let i = 0; i < 4; i++) b.box(1.9 - i * 0.14, 0.07, 0.24, 0, -0.02 + i * 0.045, 1.66 - i * 0.12, '#f1e5c9'); // steps to the beach road
  // Main range: body set back behind an open arcade on each floor
  b.box(4.6, 1.94, 1.2, 0, 0.14, -0.2, DARK);
  for (const [y, h] of [[0.14, 0.8], [1.1, 0.78]] as const) {
    b.box(4.7, 0.1, 1.85, 0, y + h, 0, PALE);
    for (let i = 0; i <= 10; i++) b.box(0.11, h, 0.12, -2.3 + i * 0.46, y, 0.8, STONE, { edges: false });
    for (let i = 0; i < 10; i++) {
      const x = -2.07 + i * 0.46;
      b.arch(0.29, 0.62, x, y + 0.03, 0.4, 'z', { frame: STONE });
      b.box(0.38, 0.12, 0.08, x, y + h - 0.12, 0.8, STONE, { edges: false }); // spandrel over each arch
      b.bar([x - 0.19, y + h - 0.3, 0.8], [x, y + h - 0.08, 0.8], 0.055, STONE, { edges: false });
      b.bar([x + 0.19, y + h - 0.3, 0.8], [x, y + h - 0.08, 0.8], 0.055, STONE, { edges: false });
      if (y > 1) for (const g of [-0.12, 0, 0.12]) b.box(0.03, 0.22, 0.03, x + g, y + 0.02, 0.84, PALE, { edges: false });
    }
    if (y > 1) b.box(4.6, 0.045, 0.05, 0, y + 0.24, 0.84, PALE, { edges: false });
  }
  // Parapet: a pierced balustrade with finials
  b.box(4.74, 0.07, 1.9, 0, 1.98, 0, PALE);
  for (let i = 0; i <= 18; i++) b.box(0.07, 0.17, 0.07, -2.3 + i * 0.2556, 2.05, 0.86, PALE, { edges: false });
  b.box(4.7, 0.05, 0.1, 0, 2.22, 0.86, PALE);
  b.box(4.4, 0.03, 1.5, 0, 2.05, 0, '#e6d2a6', { edges: false });
  // End pavilions and the taller centre, each with a bay, arches and a tiled cap
  for (const x of [-2.6, 0, 2.6]) {
    const mid = !x, w = mid ? 1.5 : 1.15, d = 2.15, h = mid ? 2.35 : 2.1;
    b.box(w, h, d, x, 0.14, 0, STONE);
    for (const y of [0.94, 1.94]) b.box(w + 0.12, 0.09, d + 0.12, x, y, 0, PALE);
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.box(0.14, h + 0.12, 0.14, x + s * (w / 2 - 0.02), 0.14, z * (d / 2 - 0.02), PALE);
    if (mid) {
      b.arch(0.62, 0.8, x, 0.16, d / 2 + 0.01, 'z', { frame: PALE });
      for (const s of [-0.4, 0, 0.4]) b.arch(0.24, 0.62, x + s, 1.12, d / 2 + 0.01, 'z', { frame: PALE });
      b.box(1.2, 0.06, 0.34, x, 1.03, d / 2 + 0.17, PALE); // balcony
      for (let i = 0; i < 7; i++) b.box(0.035, 0.2, 0.035, x - 0.54 + i * 0.18, 1.09, d / 2 + 0.32, PALE, { edges: false });
      b.box(1.16, 0.04, 0.05, x, 1.28, d / 2 + 0.32, PALE, { edges: false });
    } else for (const y of [0.2, 1.12]) for (const s of [-0.24, 0.24]) b.arch(0.27, 0.62, x + s, y, d / 2 + 0.01, 'z', { frame: PALE });
    for (const y of [0.2, 1.12]) for (const z of [-0.6, 0, 0.6]) if (x) b.arch(0.27, 0.62, x + Math.sign(x) * (w / 2 + 0.01), y, z, x > 0 ? 'x' : '-x', { frame: PALE });
    const top = h + 0.14;
    b.box(w + 0.18, 0.1, d + 0.18, x, top, 0, PALE);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { b.box(0.16, 0.3, 0.16, x + s * w * 0.46, top + 0.1, z * d * 0.46, STONE); b.cyl(0.01, 0.1, 0.2, x + s * w * 0.46, top + 0.4, z * d * 0.46, ROOF, { seg: 4, ry: Math.PI / 4 }); }
    if (mid) {
      b.box(0.95, 0.42, 0.95, x, top + 0.1, 0, STONE);
      for (const s of [-0.24, 0.24]) b.arch(0.2, 0.32, x + s, top + 0.13, 0.49, 'z', { frame: PALE });
      b.box(1.1, 0.07, 1.1, x, top + 0.52, 0, PALE);
      b.cyl(0.03, 0.72, 0.6, x, top + 0.59, 0, ROOF, { seg: 4, ry: Math.PI / 4 });
      b.cyl(0.01, 0.04, 0.24, x, top + 1.17, 0, '#e3a83c', { seg: 6, edges: false });
    } else b.raw(new THREE.CylinderGeometry(0.16, 0.76, 0.42, 4).rotateY(Math.PI / 4).scale(1, 1, 1.75), x, top + 0.1, 0, ROOF);
  }
  // Compound wall and gate piers along the road
  for (const s of [-1, 1]) { b.box(2.1, 0.3, 0.08, s * 2.2, 0, 1.95, PALE); b.box(0.2, 0.55, 0.2, s * 1.1, 0, 1.95, STONE); b.lamp(0.12, 0.1, 0.12, s * 1.1, 0.55, 1.95); }
}

function buildGarden(b: InkBuilder) {
  for (const [x, z, t] of [[-3.9, 0.9, 0], [3.9, 1, 2], [-3.8, -0.9, 4], [3.9, -1, 1], [-1.5, 1.6, 3], [1.5, 1.6, 5]]) palm(b, x, 0, z, 1, t);
}

export function RKBeach() {
  return (
    <Landmark
      id="rk-beach"
      turn={SHORE}
      extra={<Spot site="kursura" size={[0.27, 0.95]} turn={SHORE - Math.PI / 2 - 0.1}><InkModel build={buildSubmarine} /></Spot>}
    >
      <InkModel build={buildPalace} />
      <InkModel build={buildGarden} />
    </Landmark>
  );
}
