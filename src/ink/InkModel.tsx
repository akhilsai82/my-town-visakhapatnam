import { useMemo } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { InkBuilder, type BakedModel } from './InkBuilder';
import { glowMat, inkHullMat, inkLineMat, toonMat } from './materials';

export type BuildFn = (b: InkBuilder) => void;

// Baked once per build function, then shared by every instance (e.g. all autos).
const cache = new Map<BuildFn, BakedModel>();
function bakeCached(build: BuildFn) {
  let model = cache.get(build);
  if (!model) {
    const b = new InkBuilder();
    build(b);
    cache.set(build, (model = b.bake()));
  }
  return model;
}

type Props = Omit<ThreeElements['group'], 'children'> & {
  /** Must be a stable, module-level function: it is the cache key. */
  build: BuildFn;
  castShadow?: boolean;
};

/** Renders whatever a build function draws, in the house ink-and-toon style. */
export function InkModel({ build, castShadow = true, ...group }: Props) {
  const model = bakeCached(build);
  const lines = useMemo(() => {
    if (!model.edges) return null;
    const l = new LineSegments2(model.edges, inkLineMat);
    l.raycast = () => {}; // clicks should hit surfaces, never strokes
    return l;
  }, [model]);

  return (
    <group dispose={null} {...group}>
      {model.solid && <mesh geometry={model.solid} material={toonMat} castShadow={castShadow} receiveShadow />}
      {model.hull && <mesh geometry={model.hull} material={inkHullMat} raycast={() => null} />}
      {model.glow && <mesh geometry={model.glow} material={glowMat} raycast={() => null} />}
      {lines && <primitive object={lines} />}
    </group>
  );
}
