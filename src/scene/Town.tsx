import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Stamp, setStrokeFade } from '../ink/instances';
import { townGlowMat } from '../ink/materials';
import { useTown } from '../store';
import { TOWN, heightAt } from '../world/geo';
import { Coverage, INFILL_ZOOM, townScale, view } from '../world/view';
import { TOWN_MODELS, WALLS } from './townModels';

/** Every ordinary building. Only those in view are sent to the GPU; infill joins when you zoom in. */
export function Town() {
  const low = useTown((s) => s.quality === 'low');
  const { stamps, y, tints, cover } = useMemo(() => {
    const per = new Array<number>(TOWN_MODELS.length).fill(0);
    for (let i = 0; i < TOWN.n; i++) per[TOWN.kind[i]]++;
    return {
      stamps: TOWN_MODELS.map((m, k) => new Stamp(m, Math.max(1, per[k]), { shadow: !low, strokes: !low, glow: townGlowMat })),
      y: Float32Array.from({ length: TOWN.n }, (_, i) => heightAt(TOWN.x[i], TOWN.z[i])),
      tints: WALLS.map((l) => l.map((c) => new THREE.Color(c))), cover: new Coverage(),
    };
  }, [low]);
  useEffect(() => () => stamps.forEach((s) => s.dispose()), [stamps]);

  useFrame(() => {
    if (!cover.stale()) return;
    setStrokeFade(view.zoom);
    const s = townScale(view.zoom), infill = view.zoom > INFILL_ZOOM;
    stamps.forEach((t) => t.begin());
    for (let i = 0; i < TOWN.n; i++) {
      if (TOWN.infill[i] && !infill) break; // overview buildings come first in the file
      const x = TOWN.x[i], z = TOWN.z[i];
      if (!cover.has(x, z)) continue;
      const k = TOWN.kind[i], w = TOWN.size[i] * s, list = tints[k];
      stamps[k].add(x, y[i], z, TOWN.turn[i], w, TOWN.tall[i] * s, w, list[TOWN.tone[i] % list.length]);
    }
    stamps.forEach((t) => t.end());
  });
  return <group dispose={null}>{stamps.map((s, i) => <primitive key={i} object={s.group} />)}</group>;
}
