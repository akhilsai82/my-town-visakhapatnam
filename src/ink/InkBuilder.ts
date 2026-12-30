import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

export interface PartOptions {
  rx?: number;
  ry?: number;
  rz?: number;
  /** Position is the part's centre instead of the middle of its base. */
  center?: boolean;
  /** Set false to skip ink edges (tiny details, ground paint). */
  edges?: boolean;
  /** Set true for rounded parts to get a silhouette outline. */
  hull?: boolean;
}

export interface BakedModel {
  solid: THREE.BufferGeometry | null;
  hull: THREE.BufferGeometry | null;
  glow: THREE.BufferGeometry | null;
  edges: LineSegmentsGeometry | null;
}

const HULL = 0.045; // silhouette thickness in world units
const EDGE_ANGLE = 35; // degrees; 16-sided cylinders stay smooth, boxes get inked

export const LIT = '#ffd27a';
export const UNLIT = '#2b3752';

/**
 * A tiny modelling kit. Call box/cyl/ball/… in any order, then bake() merges it
 * all into one toon mesh, one ink-line object, one silhouette and one window mesh.
 *
 * Coordinates: every part takes (size…, x, y, z, colour). `y` is the BASE of the
 * part, so stacking things is just adding heights.
 */
export class InkBuilder {
  private solids: THREE.BufferGeometry[] = [];
  private hulls: THREE.BufferGeometry[] = [];
  private glows: THREE.BufferGeometry[] = [];
  private lines: number[] = [];
  private frame = new THREE.Matrix4();

  /** Run `fn` in a moved / turned / scaled local frame. Nestable. */
  at(x: number, y: number, z: number, fn: (b: this) => void, ry = 0, scale = 1) {
    const saved = this.frame.clone();
    this.frame.multiply(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
        new THREE.Vector3(scale, scale, scale),
      ),
    );
    fn(this);
    this.frame.copy(saved);
    return this;
  }

  /** Add any geometry you built yourself. */
  raw(geo: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: PartOptions = {}) {
    if (!o.center) {
      geo.computeBoundingBox();
      geo.translate(0, -geo.boundingBox!.min.y, 0);
    }
    const local = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0))
      .setPosition(x, y, z)
      .premultiply(this.frame);

    if (o.hull) {
      const h = geo.clone();
      h.computeBoundingBox();
      const c = h.boundingBox!.getCenter(new THREE.Vector3());
      const s = h.boundingBox!.getSize(new THREE.Vector3());
      const grow = (v: number) => (v > 0 ? (v + HULL * 2) / v : 1);
      h.translate(-c.x, -c.y, -c.z).scale(grow(s.x), grow(s.y), grow(s.z)).translate(c.x, c.y, c.z);
      this.hulls.push(plain(h.applyMatrix4(local)));
    }

    geo.applyMatrix4(local);
    if (o.edges !== false) {
      const e = new THREE.EdgesGeometry(geo, EDGE_ANGLE);
      for (const v of e.attributes.position.array) this.lines.push(v);
      e.dispose();
    }
    this.solids.push(plain(geo, color));
    return this;
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, color: string, o?: PartOptions) {
    return this.raw(new THREE.BoxGeometry(w, h, d), x, y, z, color, o);
  }

  cyl(rTop: number, rBase: number, h: number, x: number, y: number, z: number, color: string, o: PartOptions & { seg?: number } = {}) {
    const seg = o.seg ?? 16;
    return this.raw(new THREE.CylinderGeometry(rTop, rBase, h, seg), x, y, z, color, { hull: seg > 8, ...o });
  }

  /** Sphere or ellipsoid, positioned by its centre. */
  ball(rx: number, x: number, y: number, z: number, color: string, ry = rx, rz = rx, o: PartOptions = {}) {
    const g = new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz);
    return this.raw(g, x, y, z, color, { center: true, edges: false, hull: true, ...o });
  }

  /** Pitched roof. The ridge runs along x. */
  gable(w: number, h: number, d: number, x: number, y: number, z: number, color: string, o: PartOptions = {}) {
    const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2);
    return this.raw(g, x, y, z, color, o);
  }

  /** Extrude a flat outline (pairs of x, z) upward by h. */
  slab(outline: readonly (readonly [number, number])[], h: number, x: number, y: number, z: number, color: string, o: PartOptions = {}) {
    const s = new THREE.Shape(outline.map(([px, pz]) => new THREE.Vector2(px, -pz)));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2);
    return this.raw(g, x, y, z, color, o);
  }

  /** Spin a [radius, height] profile around the vertical axis. */
  lathe(profile: readonly (readonly [number, number])[], x: number, y: number, z: number, color: string, o: PartOptions = {}) {
    const g = new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), 20);
    return this.raw(g, x, y, z, color, { hull: true, ...o });
  }

  /** A straight bar between two points: cables, struts, crane booms. */
  bar(a: readonly [number, number, number], b: readonly [number, number, number], t: number, color: string, o: PartOptions = {}) {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const g = new THREE.BoxGeometry(t, t, from.distanceTo(to));
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), to.clone().sub(from).normalize());
    g.applyQuaternion(q);
    const m = from.add(to).multiplyScalar(0.5);
    return this.raw(g, m.x, m.y, m.z, color, { ...o, center: true });
  }

  /** A glowing block: lamps, headlights. */
  lamp(w: number, h: number, d: number, x: number, y: number, z: number, color = LIT) {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z).applyMatrix4(this.frame);
    this.glows.push(plain(g, color));
    return this;
  }

  /** One window pane. `face` says which way it looks. */
  pane(w: number, h: number, x: number, y: number, z: number, face: 'x' | 'z' | '-x' | '-z', color = LIT) {
    const ry = { z: 0, x: Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 }[face];
    const g = new THREE.PlaneGeometry(w, h).rotateY(ry).translate(x, y + h / 2, z).applyMatrix4(this.frame);
    this.glows.push(plain(g, color));
    return this;
  }

  /** A pointed or round arched opening, `h` tall to the top of the arch, with an optional pale surround. */
  arch(w: number, h: number, x: number, y: number, z: number, face: 'x' | 'z' | '-x' | '-z', o: { pointed?: boolean; frame?: string; color?: string } = {}) {
    const { pointed = true, frame, color = LIT } = o, ry = { z: 0, x: Math.PI / 2, '-z': Math.PI, '-x': -Math.PI / 2 }[face];
    const outline = (g: number) => {
      const r = w / 2 + g, top = h + g, spring = top - r * (pointed ? 1.25 : 1), s = new THREE.Shape();
      s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, spring);
      if (pointed) { s.quadraticCurveTo(r, spring + r * 0.7, 0, top); s.quadraticCurveTo(-r, spring + r * 0.7, -r, spring); } else s.absarc(0, spring, r, 0, Math.PI, false);
      return s;
    };
    const turn = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).premultiply(this.frame);
    if (frame) {
      const g = new THREE.ExtrudeGeometry(outline(0.045), { depth: 0.03, bevelEnabled: false, curveSegments: 5 }).applyMatrix4(turn);
      const e = new THREE.EdgesGeometry(g, 50);
      for (const v of e.attributes.position.array) this.lines.push(v);
      e.dispose();
      this.solids.push(plain(g, frame));
    }
    this.glows.push(plain(new THREE.ShapeGeometry(outline(0), 5).translate(0, 0, frame ? 0.036 : 0.012).applyMatrix4(turn), color));
    return this;
  }

  /** Rows of windows on all four sides of a box centred on (x, z) with its base at y. */
  windows(w: number, h: number, d: number, x: number, y: number, z: number, o: { size?: number; tall?: number; gap?: number; lit?: number; rnd?: () => number } = {}) {
    const { size = 0.26, tall = 0.36, gap = 0.24, lit = 0.65, rnd = Math.random } = o;
    const rows = Math.max(1, Math.floor((h - 0.15) / (tall + gap)));
    const rowStep = h / rows;
    const side = (span: number, place: (offset: number, yy: number, color: string) => void) => {
      const cols = Math.max(1, Math.floor((span - 0.12) / (size + gap)));
      const step = span / cols;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          place(-span / 2 + step * (c + 0.5), y + rowStep * (r + 0.5) - tall / 2, rnd() < lit ? LIT : UNLIT);
    };
    const e = 0.015;
    side(w, (p, yy, c) => this.pane(size, tall, x + p, yy, z + d / 2 + e, 'z', c));
    side(w, (p, yy, c) => this.pane(size, tall, x + p, yy, z - d / 2 - e, '-z', c));
    side(d, (p, yy, c) => this.pane(size, tall, x + w / 2 + e, yy, z + p, 'x', c));
    side(d, (p, yy, c) => this.pane(size, tall, x - w / 2 - e, yy, z + p, '-x', c));
    return this;
  }

  bake(): BakedModel {
    const merge = (list: THREE.BufferGeometry[]) => (list.length ? mergeGeometries(list) : null);
    let edges: LineSegmentsGeometry | null = null;
    if (this.lines.length) {
      edges = new LineSegmentsGeometry();
      edges.setPositions(new Float32Array(this.lines));
    }
    return { solid: merge(this.solids), hull: merge(this.hulls), glow: merge(this.glows), edges };
  }
}

/** Normalise attributes so any geometry can be merged with any other. */
function plain(geo: THREE.BufferGeometry, color?: string) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes))
    if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  g.clearGroups();
  if (color) {
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return g;
}

/** Deterministic random numbers, so the town looks the same on every load. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
