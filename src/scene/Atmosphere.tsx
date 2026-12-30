import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { floodMat, headlightMat, inkLineMat, nightUniform, poolMat } from '../ink/materials';
import { useTown } from '../store';
import { Coverage, view } from '../world/view';

const DAY = { sky: '#f3f0e4', ambient: '#fffaf0', ambientI: 1.95, sun: '#fff1d8', sunI: 1.42 };
const NIGHT = { sky: '#141c2e', ambient: '#6f80b8', ambientI: 0.98, sun: '#a9bcf4', sunI: 0.62 };
const DUSK = { sky: new THREE.Color('#e9a27c'), ambient: new THREE.Color('#e6a99c'), sun: new THREE.Color('#ff9a55') };
const SUN = new THREE.Vector3(-0.5, 0.78, 0.36).normalize(); // from the west-south-west, so shadows fall to the right

/** Owns the lights, and cross-fades everything between day and night. */
export function Atmosphere() {
  const scene = useThree((s) => s.scene), gl = useThree((s) => s.gl);
  const low = useTown((s) => s.quality === 'low');
  const ambient = useRef<THREE.AmbientLight>(null), sun = useRef<THREE.DirectionalLight>(null);
  const cover = useMemo(() => new Coverage(), []);
  const settle = useRef(0);
  const c = useMemo(
    () => ({
      sky: [new THREE.Color(DAY.sky), new THREE.Color(NIGHT.sky)], ambient: [new THREE.Color(DAY.ambient), new THREE.Color(NIGHT.ambient)],
      sun: [new THREE.Color(DAY.sun), new THREE.Color(NIGHT.sun)], background: new THREE.Color(DAY.sky),
    }),
    [],
  );
  useEffect(() => {
    // Nothing that casts a shadow moves, so the shadow map is only redrawn when the view changes.
    gl.shadowMap.autoUpdate = false;
    cover.zoom = 0;
    settle.current = 3;
  }, [gl, low, cover]);

  const night = useTown((s) => s.night);
  useEffect(() => {
    const t = gsap.to(nightUniform, { value: night ? 1 : 0, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.01 : 2.6, ease: 'sine.inOut' });
    return () => void t.kill();
  }, [night]);

  useFrame(({ camera }) => {
    const t = nightUniform.value, dusk = Math.sin(Math.PI * t) ** 1.5 * 0.6; // a warm sunset on the way through
    scene.background = c.background.lerpColors(c.sky[0], c.sky[1], t).lerp(DUSK.sky, dusk);
    const a = ambient.current!, s = sun.current!;
    a.color.lerpColors(c.ambient[0], c.ambient[1], t); a.intensity = THREE.MathUtils.lerp(DAY.ambientI, NIGHT.ambientI, t);
    a.color.lerp(DUSK.ambient, dusk);
    s.color.lerpColors(c.sun[0], c.sun[1], t).lerp(DUSK.sun, dusk); s.intensity = THREE.MathUtils.lerp(DAY.sunI, NIGHT.sunI, t);
    // Lamps crowd together from afar, so each one glows less
    poolMat.opacity = t * THREE.MathUtils.clamp(0.1 + (view.zoom - 5) * 0.022, 0.1, 0.5); headlightMat.opacity = t * THREE.MathUtils.clamp(0.25 + (view.zoom - 5) * 0.03, 0.25, 0.7); floodMat.opacity = t * 0.62;
    poolMat.visible = headlightMat.visible = floodMat.visible = t > 0.02;
    // Strokes thicken as you zoom in, like leaning closer to a drawing.
    inkLineMat.linewidth = THREE.MathUtils.clamp(0.62 + camera.zoom / 60, 0.7, 1.7);

    if (low) return;
    if (cover.stale(0.05)) {
      const w = (cover.x1 - cover.x0) / 2, h = (cover.z1 - cover.z0) / 2, r = Math.hypot(w, h);
      s.target.position.set((cover.x0 + cover.x1) / 2, 0, (cover.z0 + cover.z1) / 2);
      s.target.updateMatrixWorld();
      s.position.copy(s.target.position).addScaledVector(SUN, 400);
      const cam = s.shadow.camera;
      cam.left = -r; cam.right = r; cam.top = r * 0.92; cam.bottom = -r * 0.92; cam.near = 400 - r * 1.1; cam.far = 400 + r * 1.1;
      cam.updateProjectionMatrix();
      s.shadow.normalBias = THREE.MathUtils.clamp(0.5 / view.zoom, 0.01, 0.12);
      settle.current = 2;
    }
    if (settle.current > 0) { settle.current--; gl.shadowMap.needsUpdate = true; }
  });

  return (
    <>
      <ambientLight ref={ambient} />
      <directionalLight ref={sun} castShadow={!low} shadow-mapSize={[4096, 4096]} shadow-bias={-0.0006} />
    </>
  );
}
