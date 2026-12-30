import * as THREE from 'three';

type P2 = readonly [number, number];
/** Smooth a sketched line, returning evenly spaced points. */
export function smooth(pts: readonly P2[], closed = false, step = 0.8): P2[] {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
  return c.getSpacedPoints(Math.max(2, Math.round(c.getLength() / step))).map((p) => [p.x, p.z] as const);
}

/** Sideways unit vector at each point: to the left of travel, which is the sea side of the coast. */
const normals = (pts: readonly P2[]) => pts.map((_, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[1] - a[1]) / len, -(b[0] - a[0]) / len] as const;
});

/** Strip through a line, described by rows of (sideways offset, height). */
export function strip(pts: readonly P2[], rows: (i: number) => (readonly [number, number])[]) {
  const nor = normals(pts);
  const pos: number[] = [], idx: number[] = [];
  const cols = rows(0).length;
  pts.forEach((p, i) => {
    for (const [o, y] of rows(i)) pos.push(p[0] + nor[i][0] * o, y, p[1] + nor[i][1] * o);
    if (i < pts.length - 1)
      for (let k = 0; k < cols - 1; k++) {
        const a = i * cols + k;
        idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
      }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Make sure it faces up, whichever way the line was drawn
  let up = 0;
  for (let i = 0; i < g.attributes.normal.count; i++) up += g.attributes.normal.getY(i);
  if (up < 0) {
    g.setIndex(idx.map((_, i) => idx[i - (i % 3) + [0, 2, 1][i % 3]]));
    g.computeVertexNormals();
  }
  return g;
}
