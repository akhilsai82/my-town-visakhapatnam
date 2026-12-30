import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import { Stamp, blobs } from '../ink/instances';
import { headlightMat } from '../ink/materials';
import { useTown } from '../store';
import { heightAt } from '../world/geo';
import { farness, roadScale, view } from '../world/view';
import { along, convoys, drivers, ships, stepSimulation, trainScale, vehicleById, type Vehicle } from '../world/simulation';
import { Wake } from './Wake';
import { buildAuto, buildBike, buildBoat, buildBus, buildCar, buildCoach, buildLoco, buildRedCoach, buildShip, buildWagon } from './vehicleModels';

const ROAD = { auto: 0.44, car: 0.38, bus: 0.36, bike: 0.42 } as const;
const white = new THREE.Color('#ffffff');

/** Vehicles are only a few pixels long, so a click that just misses one still counts. Filled in by <Traffic>. */
export const picker = { near: (_x: number, _y: number): string | undefined => undefined };

/** All road traffic and trains: one instanced draw per model, however many are moving. */
function Traffic() {
  const kit = useMemo(() => {
    const n = drivers.length, road = { auto: new Stamp(buildAuto, n), car: new Stamp(buildCar, n), bus: new Stamp(buildBus, n), bike: new Stamp(buildBike, n) };
    const rail = { loco: new Stamp(buildLoco, 8), coach: new Stamp(buildCoach, 40), red: new Stamp(buildRedCoach, 20), wagon: new Stamp(buildWagon, 40) };
    const beams = blobs(new THREE.PlaneGeometry(1, 0.62).rotateX(-Math.PI / 2), headlightMat, n);
    beams.renderOrder = 6;
    return { road, rail, beams, tint: drivers.map((d) => new THREE.Color(d.color)), who: new Map<THREE.Object3D, Vehicle[]>() };
  }, []);
  useEffect(() => () => { for (const s of [...Object.values(kit.road), ...Object.values(kit.rail)]) s.dispose(); kit.beams.dispose(); }, [kit]);

  useFrame(() => {
    const { road, rail, beams, tint, who } = kit;
    const k = roadScale(view.zoom), size = Math.min(k * 1.18, 2.9), all = [...Object.values(road), ...Object.values(rail)];
    for (const s of all) { s.begin(); who.set(s.solid, who.get(s.solid) ?? []).get(s.solid)!.length = 0; }
    const m = view.x1 - view.x0, seen = (x: number, z: number) => x > view.x0 - m * 0.05 && x < view.x1 + m * 0.05 && z > view.z0 - 6 && z < view.z1 + 6;
    const B = beams.instanceMatrix.array as Float32Array;
    let b = 0;
    drivers.forEach((d, i) => {
      if (!seen(d.pos.x, d.pos.z) || d.kind === 'train' || d.kind === 'ship') return;
      const s = ROAD[d.kind] * size, st = road[d.kind];
      if (st.add(d.pos.x, d.pos.y + 0.03, d.pos.z, d.heading, s, s, s, tint[i], d.pitch) >= 0) who.get(st.solid)!.push(d);
      const c = Math.cos(d.heading), q = Math.sin(d.heading), r = 2.1 * s, o = b++ * 16, f = 1.7 * s;
      B.set([c * r, 0, -q * r, 0, 0, 1, 0, 0, q * r, 0, c * r, 0, d.pos.x + c * f, d.pos.y + 0.08, d.pos.z - q * f, 1], o);
    });
    beams.count = b;
    beams.instanceMatrix.needsUpdate = true;
    const ts = trainScale();
    for (const t of convoys)
      for (let i = 0; i < t.cars; i++) {
        const h = along(t.path, t.s - (i + 0.5) * t.gap * ts);
        if (!seen(h.x, h.z)) continue;
        const st = i === 0 ? rail.loco : t.cargo ? rail.wagon : i % 4 === 2 ? rail.red : rail.coach;
        if (st.add(h.x, heightAt(h.x, h.z) + 0.04, h.z, Math.atan2(-h.dz, h.dx), 0.33 * ts, 0.33 * ts, 0.33 * ts, white) >= 0) who.get(st.solid)!.push(t);
      }
    for (const s of all) s.end();
  });

  const get = useThree((s) => s.get);
  useEffect(() => {
    const v = new THREE.Vector3();
    picker.near = (x, y) => {
      const { camera, size } = get();
      let best = matchMedia('(pointer: coarse)').matches ? 24 : 14, id: string | undefined;
      const test = (o: Vehicle, wx: number, wy: number, wz: number) => {
        v.set(wx, wy, wz).project(camera);
        const d = Math.hypot(((v.x + 1) / 2) * size.width - x, ((1 - v.y) / 2) * size.height - y);
        if (d < best) { best = d; id = o.id; }
      };
      for (const d of drivers) if (d.kind !== 'train' && d.kind !== 'ship') test(d, d.pos.x, d.pos.y, d.pos.z);
      for (const t of convoys) for (let i = 0; i < t.cars; i++) { const h = along(t.path, t.s - (i + 0.5) * t.gap * trainScale()); test(t, h.x, heightAt(h.x, h.z), h.z); }
      for (const s of ships) test(s, s.pos.x, 0, s.pos.z);
      return id;
    };
    return () => { picker.near = () => undefined; };
  }, [get]);

  const find = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId === undefined ? undefined : kit.who.get(e.object)?.[e.instanceId]);
  return (
    <group
      dispose={null}
      onClick={(e) => { const v = find(e); if (v && e.delta < 6) { e.stopPropagation(); useTown.getState().followVehicle(v.id); } }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      {[...Object.values(kit.road), ...Object.values(kit.rail)].map((s, i) => <primitive key={i} object={s.group} />)}
      <primitive object={kit.beams} />
    </group>
  );
}

function Fleet() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, far = farness(view.zoom);
    ships.forEach((s, i) => {
      const g = refs.current[i];
      if (!g) return;
      const boat = s.label.startsWith('Fishing');
      g.position.set(s.pos.x, 0.03 + Math.sin(t * 0.9 + i) * 0.03, s.pos.z);
      g.rotation.set(Math.sin(t * 0.7 + i) * 0.03, s.heading, 0);
      g.scale.setScalar(boat ? 0.55 + far * 1.15 : 0.5 + far * 0.85);
    });
  });
  return ships.map((s, i) => (
    <group
      key={s.id}
      ref={(g) => void (refs.current[i] = g)}
      onClick={(e) => { if (e.delta < 6) { e.stopPropagation(); useTown.getState().followVehicle(s.id); } }}
      onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      <InkModel build={s.label.startsWith('Fishing') ? buildBoat : buildShip} castShadow={false} />
      <Wake k={s.label.startsWith('Fishing') ? 0.32 : 1} />
    </group>
  ));
}

/** Inked ring under whichever road vehicle the camera is following. */
function FollowRing() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const v = vehicleById(useTown.getState().vehicle);
    if (!ref.current) return;
    ref.current.visible = !!v && v.kind !== 'train' && v.kind !== 'ship';
    if (!v) return;
    ref.current.position.set(v.pos.x, v.pos.y + 0.1, v.pos.z);
    ref.current.scale.setScalar((v.length * 0.8 + 0.14) * roadScale(view.zoom) + Math.sin(clock.elapsedTime * 4) * 0.02);
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} visible={false} renderOrder={7}>
      <ringGeometry args={[0.9, 1.02, 40]} />
      <meshBasicMaterial color="#cf4636" depthTest={false} transparent />
    </mesh>
  );
}

export function Vehicles() {
  // One step per frame, before anything reads positions. Clamped so a
  // backgrounded tab doesn't fling traffic forward when it returns.
  useFrame((_, dt) => stepSimulation(Math.min(dt, 0.08)), -2);
  return <><Traffic /><Fleet /><FollowRing /></>;
}
