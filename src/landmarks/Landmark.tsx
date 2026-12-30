import { useEffect, useRef, type ReactNode } from 'react';
import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { PlaneGeometry, type Group } from 'three';
import { landmarkById, siteAt, type LandmarkId } from '../data/landmarks';
import { SITES } from '../data/sites';
import { FloodContext } from '../ink/InkModel';
import { floodMat, hazeMats, type Flood } from '../ink/materials';
import { useTown } from '../store';
import { setSpot } from '../world/spots';
import { farness, view } from '../world/view';

/**
 * Models were first composed on a drawing, in its pixels. `sketch(cx, cy)` turns those
 * into offsets from the model's own centre, so the composition travels to the real site.
 */
export const sketch = (cx: number, cy: number) => (sx: number, sy: number): readonly [number, number] => [(sx - cx) / 26, (sy - cy) / 18.38];

/** What each place is lit with at night; anything not listed gets ordinary warm lamps. */
const FLOODS: Record<string, Flood> = {
  simhachalam: 'gold', kailasagiri: 'white', 'rk-beach': 'warm', port: 'amber', 'steel-plant': 'ember', rushikonda: 'glass', 'it-sez': 'glass',
  'ross-hill': 'gold', 'dolphins-nose': 'white', bheemili: 'gold', zoo: 'dim', yarada: 'dim', 'sagar-nagar': 'dim', tenneti: 'dim', 'vmrda-park': 'dim', kursura: 'dim', stadium: 'white',
};

const DISC = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/** Children stand at a surveyed site and grow or shrink with the zoom, like symbols on a printed map. */
export function Spot({ site, size, turn = 0, children }: { site: string; size: readonly [number, number]; turn?: number; children: ReactNode }) {
  const ref = useRef<Group>(null), reach = SITES.find((s) => s.id === site)?.reach ?? 3, flood = FLOODS[site] ?? 'warm', haze = hazeMats[flood];
  useEffect(() => { setSpot(site, ref.current, size[0]); return () => setSpot(site, null, 1); }, [site, size]);
  useFrame(() => ref.current?.scale.setScalar(size[0] + (size[1] - size[0]) * farness(view.zoom)));
  return <group ref={ref} position={siteAt(site)} rotation-y={turn} scale={size[1]}>
      <FloodContext value={flood}>{children}</FloodContext>
      {haze && <sprite material={haze} position-y={1.4} scale={reach * 3.2} renderOrder={10} raycast={() => null} />}
      <mesh geometry={DISC} material={floodMat} position-y={0.12} scale={reach * 2.9} renderOrder={4} raycast={() => null} dispose={null} />
    </group>;
}

/** Makes a landmark clickable. Its pin lives in ui/Pins.tsx. */
export function Landmark({ id, turn, children, extra }: { id: LandmarkId; turn?: number; children: ReactNode; /** Parts that stand somewhere else on the map. */ extra?: ReactNode }) {
  const hovered = useTown((s) => s.hovered === id);
  const { selectLandmark, setHovered } = useTown.getState();
  useCursor(hovered);

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta < 6) selectLandmark(id); // ignore the end of a drag
  };

  return (
    <group
      onClick={click}
      onPointerOver={(e) => (e.stopPropagation(), setHovered(id))}
      onPointerOut={() => useTown.getState().hovered === id && setHovered(null)}
    >
      <Spot site={id} size={landmarkById(id).size} turn={turn}>{children}</Spot>
      {extra}
    </group>
  );
}
