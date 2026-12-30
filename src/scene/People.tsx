import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { inkHullMat, toonInstancedMat } from '../ink/materials';
import { walkers } from '../world/crowd';
import { roadScale, view } from '../world/view';

const body = new THREE.CylinderGeometry(0.075, 0.13, 0.36, 8).translate(0, 0.2, 0);
const head = new THREE.SphereGeometry(0.095, 10, 8).translate(0, 0.47, 0);
const outline = new THREE.CapsuleGeometry(0.135, 0.3, 4, 8).translate(0, 0.29, 0);

/** Cumulative lengths let us place a walker by distance along its path. */
const routes = walkers.map((w) => {
  const seg = w.path.slice(1).map((p, i) => Math.hypot(p[0] - w.path[i][0], p[1] - w.path[i][1]));
  return { seg, total: seg.reduce((a, b) => a + b, 0) };
});

/** Three draw calls for the whole crowd. */
export function People() {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const lines = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const c = new THREE.Color();
    walkers.forEach((w, i) => {
      bodies.current!.setColorAt(i, c.set(w.color));
      heads.current!.setColorAt(i, c.set(w.skin));
    });
    bodies.current!.instanceColor!.needsUpdate = true;
    heads.current!.instanceColor!.needsUpdate = true;
  }, []);

  useFrame(({ clock }) => {
    const show = view.zoom > 9; // too small to draw from the overview
    for (const m of [bodies, heads, lines]) m.current!.visible = show;
    if (!show) return;
    const t = clock.elapsedTime, k = roadScale(view.zoom);
    walkers.forEach((w, i) => {
      const { seg, total } = routes[i];
      // There and back again
      let d = (w.phase + t * w.pace) % (total * 2);
      const back = d > total;
      if (back) d = total * 2 - d;
      let k0 = 0;
      while (k0 < seg.length - 1 && d > seg[k0]) d -= seg[k0++];
      const a = w.path[k0], b = w.path[k0 + 1];
      const dx = (b[0] - a[0]) / seg[k0], dz = (b[1] - a[1]) / seg[k0];
      const bob = Math.abs(Math.sin(t * 7 * (0.7 + w.pace) + w.phase)) * 0.012;
      o.position.set(a[0] + dx * d + dz * w.side, w.y[k0] + ((w.y[k0 + 1] - w.y[k0]) * d) / seg[k0] + bob, a[1] + dz * d - dx * w.side);
      o.rotation.y = Math.atan2(-dz, dx) + (back ? Math.PI : 0);
      o.scale.setScalar(w.scale * k);
      o.updateMatrix();
      for (const m of [bodies, heads, lines]) m.current!.setMatrixAt(i, o.matrix);
    });
    for (const m of [bodies, heads, lines]) m.current!.instanceMatrix.needsUpdate = true;
  });

  const n = walkers.length;
  return (
    <group dispose={null}>
      <instancedMesh ref={bodies} args={[body, toonInstancedMat, n]} frustumCulled={false} />
      <instancedMesh ref={heads} args={[head, toonInstancedMat, n]} frustumCulled={false} />
      <instancedMesh ref={lines} args={[outline, inkHullMat, n]} frustumCulled={false} />
    </group>
  );
}
