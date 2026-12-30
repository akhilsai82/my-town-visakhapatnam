import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { bush, palm, umbrella } from '../ink/props';
import { Sign } from '../ink/Sign';
import { farness, view } from '../world/view';
import { AfterDark, Beam, Bonfire } from './Glow';
import { Landmark, Spot } from './Landmark';

/**
 * Ramakrishna Beach and what really stands along it, each at its mapped position: Kali Temple and the
 * Matsyadarshini aquarium in the south, then the submarine, the TU-142, the Sea Harrier museum and the war memorial.
 */
const ALONG = 0.515; // the angle Beach Road runs at here; x follows the road, +z points out to sea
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

/** The Navy's Tupolev Tu-142, a four-engined patrol aircraft with swept wings, nose towards +x. */
function buildTupolev(b: InkBuilder) {
  const SKIN = '#d3d9dc', DARK = '#8d989e', Y = 0.95;
  b.box(6.6, 0.12, 5.6, -0.2, -0.08, 0, '#a9c178'); b.box(6.8, 0.06, 5.8, -0.2, -0.1, 0, '#e4d9c3', { edges: false });
  b.raw(new THREE.CapsuleGeometry(0.27, 4.9, 6, 14).rotateZ(Math.PI / 2), 0, Y, 0, SKIN, { center: true, hull: true, edges: false });
  b.raw(new THREE.ConeGeometry(0.24, 0.8, 12).rotateZ(Math.PI / 2), -2.95, Y + 0.05, 0, SKIN, { center: true, edges: false });
  b.box(0.34, 0.12, 0.34, 2.2, Y + 0.18, 0, '#40566a', { edges: false }); // flight deck glass
  const roundel = (x: number, y: number, z: number) => { for (const [r, c, k] of [[0.17, '#e98a35', 0], [0.115, '#ffffff', 0.006], [0.06, '#3f8f4f', 0.012]] as const) b.cyl(r, r, 0.012, x, y + k, z, c, { seg: 14, hull: false, edges: false }); };
  for (const s of [-1, 1]) {
    b.slab([[1, 0], [0.05, 0], [-1.75, s * 2.65], [-1.35, s * 2.65]], 0.07, 0, Y + 0.05, 0, SKIN);
    for (const [x, z] of [[0.35, 0.85], [-0.25, 1.6]]) {
      b.raw(new THREE.CapsuleGeometry(0.1, 0.95, 4, 10).rotateZ(Math.PI / 2), x, Y - 0.02, s * z, DARK, { center: true, edges: false, hull: true });
      for (const px of [0.62, 0.7]) for (const a of [0, 1, 2, 3]) b.box(0.02, 0.62, 0.05, x + px, Y - 0.02, s * z, '#3a4146', { center: true, rx: (a / 4) * Math.PI + px * 5, edges: false });
    }
    b.slab([[-2.35, 0], [-2.85, 0], [-3.3, s * 0.95], [-3.05, s * 0.95]], 0.05, 0, Y + 0.12, 0, SKIN);
    roundel(-0.95, Y + 0.125, s * 2);
    b.box(0.07, 0.72, 0.07, -0.3, 0.05, s * 0.8, DARK, { edges: false }); b.cyl(0.13, 0.13, 0.14, -0.3, 0.17, s * 0.8, '#2b2b2e', { rx: Math.PI / 2, center: true, seg: 10, edges: false });
  }
  b.raw(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(-2.95, 1.15), new THREE.Vector2(-3.3, 1.15), new THREE.Vector2(-3.05, 0)]), { depth: 0.06, bevelEnabled: false }), 0, Y + 0.15, -0.03, SKIN, { center: true });
  b.box(0.07, 0.68, 0.07, 1.9, 0.05, 0, DARK, { edges: false }); b.cyl(0.1, 0.1, 0.12, 1.9, 0.14, 0, '#2b2b2e', { rx: Math.PI / 2, center: true, seg: 10, edges: false });
  b.box(0.9, 0.4, 0.6, 2.4, 0.04, -2.1, '#f4ecd8'); b.box(1, 0.06, 0.7, 2.4, 0.44, -2.1, '#3f6fa3'); b.pane(0.3, 0.24, 2.4, 0.1, -1.79, 'z', LIT); // ticket office
}

/** Kali Temple in the Bengali navaratna manner: curved eaves and nine pinnacles in two tiers. */
function buildKali(b: InkBuilder) {
  const WALL = '#f7ead0', RED = '#b8432f', GOLD = '#e3a83c';
  b.box(2.3, 0.2, 2, 0, -0.08, 0, '#e4d3ae'); b.box(2.05, 0.14, 1.78, 0, 0.12, 0, '#f3e6c8');
  for (let i = 0; i < 3; i++) b.box(0.7 - i * 0.05, 0.08, 0.12, 0, 0.02 + i * 0.07, 1.1 - i * 0.09, '#fbf4e2', { edges: false });
  const pinnacle = (x: number, y: number, z: number, s: number) => b.at(x, y, z, () => {
    b.box(0.34, 0.3, 0.34, 0, 0, 0, WALL); for (const f of ['x', 'z'] as const) b.arch(0.15, 0.22, f === 'x' ? 0.175 : 0, 0.02, f === 'z' ? 0.175 : 0, f, { frame: RED });
    b.box(0.42, 0.05, 0.42, 0, 0.3, 0, RED);
    b.lathe([[0.2, 0], [0.21, 0.1], [0.17, 0.32], [0.09, 0.5], [0.03, 0.58]], 0, 0.35, 0, RED);
    b.cyl(0.01, 0.035, 0.18, 0, 0.92, 0, GOLD, { seg: 6, edges: false });
  }, 0, s);
  /** A storey with an arcade on the seen sides and eaves that dip at the corners. */
  const storey = (w: number, h: number, y: number) => {
    b.box(w, h, w, 0, y, 0, WALL);
    for (const f of ['x', 'z'] as const) for (const o of [-1, 0, 1]) b.arch(w * 0.2, h * 0.72, f === 'x' ? w / 2 + 0.01 : o * w * 0.29, y + 0.03, f === 'z' ? w / 2 + 0.01 : o * w * 0.29, f, { frame: RED });
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      b.bar([s * (w / 2 + 0.07), y + h - 0.03, t * (w / 2 + 0.07)], [0, y + h + 0.08, t * (w / 2 + 0.07)], 0.09, RED, { edges: false });
      b.bar([t * (w / 2 + 0.07), y + h - 0.03, s * (w / 2 + 0.07)], [t * (w / 2 + 0.07), y + h + 0.08, 0], 0.09, RED, { edges: false });
    }
    b.box(w + 0.1, 0.05, w + 0.1, 0, y + h, 0, '#fbf4e2');
  };
  storey(1.5, 0.8, 0.26);
  for (const x of [-0.56, 0.56]) for (const z of [-0.56, 0.56]) pinnacle(x, 1.11, z, 0.8);
  storey(0.86, 0.52, 1.11);
  for (const x of [-0.31, 0.31]) for (const z of [-0.31, 0.31]) pinnacle(x, 1.68, z, 0.55);
  pinnacle(0, 1.68, 0, 1.25);
}

/** Matsyadarshini, the aquarium: a low blue-and-white hall with a big fish over the door. */
function buildAquarium(b: InkBuilder) {
  b.box(2.1, 0.75, 1.2, 0, 0, 0, '#eef3f1'); b.box(1, 0.75, 0.6, -0.55, 0, 0.75, '#eef3f1');
  b.box(2.2, 0.08, 1.3, 0, 0.75, 0, '#2f8f9c'); b.box(1.1, 0.08, 0.7, -0.55, 0.75, 0.75, '#2f8f9c');
  for (let i = 0; i < 4; i++) b.pane(0.24, 0.36, 0.18 + i * 0.27, 0.16, 0.61, 'z', '#8fe0ee');
  b.arch(0.36, 0.52, -0.55, 0.02, 1.06, 'z', { frame: '#2f8f9c', pointed: false, color: '#8fe0ee' });
  b.box(0.7, 0.4, 0.05, 0.55, 0.85, 0.55, '#f6fbfa');
  b.ball(0.2, 0.5, 1.05, 0.6, '#e98a35', 0.12, 0.04, { hull: false }); b.raw(new THREE.ConeGeometry(0.12, 0.17, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.3), 0.75, 1.05, 0.6, '#e98a35', { center: true, edges: false });
  for (const [x, z] of [[1.25, 0.9], [-1.35, 0.3]]) palm(b, x, 0, z, 0.55, x);
}

/** The strand itself: promenade wall, snack carts, boats, a volleyball net and parasols. */
function buildStrand(b: InkBuilder) {
  b.box(8.4, 0.16, 0.34, 0, -0.06, -0.3, '#efe3c6');
  for (let i = 0; i <= 28; i++) if (Math.abs(i - 14) > 1) b.box(0.05, 0.17, 0.05, -4.2 + i * 0.3, 0.1, -0.16, '#f9f3e2', { edges: false });
  for (const s of [-1, 1]) b.box(3.8, 0.04, 0.06, s * 2.3, 0.27, -0.16, '#f9f3e2');
  for (let i = 0; i < 3; i++) b.box(0.8, 0.1 - i * 0.03, 0.1, 0, -0.04, -0.06 + i * 0.1, '#e4d3ae', { edges: false });
  for (const [x, z, c, t] of [[-3.3, 0.35, '#d3553a', 0.1], [-2.3, 0.5, '#2f8f9c', -0.15], [2.2, 0.4, '#e8ae38', 0.12], [3.2, 0.5, '#7da06c', -0.1]] as const) b.at(x, 0, z, () => { // snack carts
    b.box(0.5, 0.2, 0.28, 0, 0.14, 0, c); b.box(0.56, 0.03, 0.34, 0, 0.34, 0, '#fbf4e2', { edges: false });
    for (const s of [-1, 1]) { b.box(0.025, 0.32, 0.025, s * 0.24, 0.36, -0.12, '#6b4a35', { edges: false }); b.cyl(0.09, 0.09, 0.03, s * 0.17, 0.09, 0.15, '#3a3a3c', { rx: Math.PI / 2, center: true, seg: 10, edges: false }); }
    b.box(0.62, 0.03, 0.42, 0, 0.67, 0, c, { rx: 0.18 }); b.lamp(0.07, 0.06, 0.07, 0, 0.57, 0);
  }, t);
  for (const [x, z, c, t] of [[-3, 1.55, '#2f6fae', 0.5], [-2.3, 1.75, '#c1403c', 0.35]] as const) b.at(x, 0.02, z, () => { // fishing boats drawn up the sand
    b.slab([[-0.62, -0.13], [0.3, -0.15], [0.72, 0], [0.3, 0.15], [-0.62, 0.13]], 0.17, 0, 0, 0, c); b.slab([[-0.55, -0.09], [0.28, -0.1], [0.55, 0], [0.28, 0.1], [-0.55, 0.09]], 0.02, 0, 0.17, 0, '#e8d5ae', { edges: false });
    b.bar([-0.5, 0.21, 0.1], [0.55, 0.21, -0.08], 0.025, '#6b4a35', { edges: false });
  }, t);
  for (const s of [-1, 1]) b.box(0.035, 0.5, 0.035, 1.7 + s * 0.5, 0, 1.5, '#6b4a35', { edges: false });
  for (const y of [0.32, 0.39, 0.46]) b.box(1, 0.012, 0.012, 1.7, y, 1.5, '#fbf8f0', { edges: false });
  b.ball(0.05, 1.95, 0.62, 1.35, '#f7f1e3', 0.05, 0.05, { hull: false });
  for (const [x, z, c] of [[-0.9, 1.1, '#d3553a'], [-0.2, 1.45, '#2f8f9c'], [0.6, 1.15, '#e8ae38'], [3.1, 1.25, '#d3553a']] as const) { umbrella(b, x, 0, z, c, 0.62); b.box(0.34, 0.03, 0.14, x + 0.2, 0.02, z + 0.22, '#f4ead0', { edges: false }); }
}
/** Lies on the mapped sand, so it is only drawn once the beach is wide enough on screen to hold it. */
function UpClose({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { if (ref.current) ref.current.visible = farness(view.zoom) < 0.42; });
  return <group ref={ref}>{children}</group>;
}

/** Victory at Sea, the 1971 war memorial, simplified: a stepped plinth and a tall white pylon. */
function buildVictory(b: InkBuilder) {
  b.cyl(1.7, 1.8, 0.14, 0, -0.06, 0, '#a9c178', { seg: 28 });
  for (let i = 0; i < 3; i++) b.cyl(1.05 - i * 0.22, 1.1 - i * 0.22, 0.13, 0, 0.08 + i * 0.13, 0, i % 2 ? '#d9c39a' : '#efe3c6', { seg: 24 });
  b.cyl(0.1, 0.3, 2.1, 0, 0.46, 0, '#fbf8f0', { seg: 4, ry: Math.PI / 4 }); b.box(0.5, 0.26, 0.5, 0, 0.46, 0, '#7a3f35');
  b.cyl(0.02, 0.1, 0.22, 0, 2.56, 0, '#e3a83c', { seg: 4, ry: Math.PI / 4 });
  for (const [a, c] of [[0.5, '#e98a35'], [1.2, '#ffffff'], [1.9, '#3f8f4f']] as const) { const x = Math.cos(a) * 1.35, z = Math.sin(a) * 1.35; b.box(0.03, 1.2, 0.03, x, 0.08, z, '#8d989e', { edges: false }); b.box(0.36, 0.2, 0.015, x + 0.19, 1.06, z, c); }
  for (const a of [2.6, 3.7, 4.7, 5.8]) bush(b, Math.cos(a) * 1.4, 0.08, Math.sin(a) * 1.4, 0.6, a / 6);
}

/** The Sea Harrier museum: a three-storey hall with a jump jet mounted outside. */
function buildHarrier(b: InkBuilder) {
  b.box(1.9, 1.35, 1.1, 0, 0, -0.5, '#f1ede0'); b.box(2, 0.08, 1.2, 0, 1.35, -0.5, '#3f6fa3');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) b.pane(0.24, 0.26, -0.72 + i * 0.36, 0.12 + r * 0.42, 0.06, 'z', (i + r) % 3 ? LIT : '#8fd0e0');
  b.at(0.1, 0.62, 0.75, () => {
    b.raw(new THREE.CapsuleGeometry(0.12, 0.95, 4, 10).rotateZ(Math.PI / 2), 0, 0, 0, '#5f6d78', { center: true, edges: false, hull: true });
    for (const s of [-1, 1]) { b.slab([[0.2, 0], [-0.25, 0], [-0.38, s * 0.52], [-0.2, s * 0.52]], 0.035, 0, 0.06, 0, '#74828c'); b.slab([[-0.45, 0], [-0.62, 0], [-0.72, s * 0.24], [-0.6, s * 0.24]], 0.03, 0, 0, 0, '#74828c', { edges: false }); }
    b.box(0.2, 0.3, 0.03, -0.55, 0.05, 0, '#74828c'); b.ball(0.12, 0.3, 0.1, 0, '#40566a', 0.08, 0.07, { hull: false });
  }, 0.25);
  b.box(0.09, 0.55, 0.09, 0.1, 0, 0.75, '#8d989e', { edges: false });
}

/** Spotlights on masts along the submarine's landward side. */
const SPOTS = [[[-2.6, 4, -2.2], [0.2, 0.3, -1.6]], [[-2.6, 4, 2.4], [0.2, 0.3, 1.8]]] as const;
const LYING = 0.62 - Math.PI / 2 - 0.1;

const Museums = () => (
  <>
    <Spot site="kursura" size={[0.27, 0.75]}>
      <group rotation-y={LYING} position={[1, 0, 1.4]}>
        <InkModel build={buildSubmarine} />
        <AfterDark>{SPOTS.map(([from, to], i) => <Beam key={i} from={from} to={to} width={0.75} />)}</AfterDark>
      </group>
      <InkModel build={buildTupolev} position={[-0.3, 0, -5]} rotation-y={0.6} scale={0.95} />
    </Spot>
    <Spot site="victory" size={[0.3, 0.75]}><InkModel build={buildVictory} /></Spot>
    <Spot site="harrier" size={[0.3, 0.7]} turn={0.5}><InkModel build={buildHarrier} /></Spot>
  </>
);

export function RKBeach() {
  return (
    <Landmark id="rk-beach" turn={ALONG} extra={<Museums />}>
      <InkModel build={buildKali} position={[-2.4, 0, -2.95]} />
      <InkModel build={buildAquarium} position={[1.7, 0, -3.05]} />
      <UpClose>
        <InkModel build={buildStrand} />
        <Sign text="RK BEACH" size={[1.5, 0.34]} position={[0, 0.5, -0.1]} bg="#fbf8ee" fg="#c1403c" />
        <AfterDark><Bonfire position={[0.2, 0, 2.1]} scale={0.42} /></AfterDark>
      </UpClose>
    </Landmark>
  );
}
