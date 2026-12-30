import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkModel } from '../ink/InkModel';
import type { InkBuilder } from '../ink/InkBuilder';
import { beamMat, floodMat, nightUniform } from '../ink/materials';

type V3 = readonly [number, number, number];

/** Things that are only switched on after dark: neon, searchlights, fires. */
export function AfterDark({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => { if (ref.current) ref.current.visible = nightUniform.value > 0.35; });
  return <group ref={ref} visible={false}>{children}</group>;
}

/** A shaft of light from a lamp at `from`, opening out to `width` at `to`. */
export function Beam({ from, to, width, start = 0.08 }: { from: V3; to: V3; width: number; start?: number }) {
  const { geo, turn } = useMemo(() => {
    const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), l = d.length();
    return { geo: new THREE.CylinderGeometry(start, width, l, 28, 1, true).translate(0, -l / 2, 0), turn: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()) };
  }, [from, to, width, start]);
  return <mesh geometry={geo} material={beamMat} position={from as [number, number, number]} quaternion={turn} renderOrder={9} raycast={() => null} />;
}

function buildLogs(b: InkBuilder) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; b.bar([Math.cos(a) * 0.4, 0.03, Math.sin(a) * 0.4], [0, 0.42, 0], 0.09, '#6b452c'); }
}
const flame = new THREE.ConeGeometry(0.26, 1, 7).translate(0, 0.5, 0);
const FLAMES = ['#ff7a1f', '#ffb638', '#fff0a8'].map((color) => new THREE.MeshBasicMaterial({ color }));
const DISC = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** A little fire on the sand. */
export function Bonfire({ position, scale = 1 }: { position: V3; scale?: number }) {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => refs.current.forEach((m, i) => {
    const t = clock.elapsedTime * (5 + i * 1.7) + i * 2;
    m?.scale.set(1 - i * 0.27 + Math.sin(t) * 0.07, (1.15 - i * 0.28) * (1 + Math.sin(t * 1.3) * 0.14), 1 - i * 0.27 + Math.cos(t) * 0.07);
  }));
  return (
    <group position={position as [number, number, number]} scale={scale}>
      <InkModel build={buildLogs} />
      {FLAMES.map((m, i) => <mesh key={i} ref={(o) => void (refs.current[i] = o)} geometry={flame} material={m} renderOrder={i} position={[i * 0.03, 0.08, i * 0.1]} raycast={() => null} />)}
      <mesh geometry={DISC} material={floodMat} position-y={0.05} scale={5} renderOrder={5} raycast={() => null} />
    </group>
  );
}
