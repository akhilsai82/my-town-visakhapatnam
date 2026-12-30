import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { floodMat, hazeMats, headlightMat, inkLineMat, nightUniform, poolMat } from '../ink/materials';
import { useTown } from '../store';
import { AIR, sky, sunAt } from '../world/sky';
import { Coverage, view } from '../world/view';

const DAY = { sky: '#f3f0e4', ambient: '#fffaf0', ambientI: 1.95, sun: '#fff1d8', sunI: 1.42 };
const NIGHT = { sky: '#171632', ambient: '#8e98b8', ambientI: 1.12, sun: '#a9b4f0', sunI: 0.7 };
const LOW = { sky: new THREE.Color('#e9a27c'), ambient: new THREE.Color('#f0b49c'), sun: new THREE.Color('#ffa257') }; // sunrise and sunset
const GREY = new THREE.Color('#c9d3d8'), SKY_DAY = new THREE.Color('#d3ecee'), SKY_NIGHT = new THREE.Color('#4a5b96');
const MOON = new THREE.Vector3(-0.5, 0.78, 0.36).normalize();
const LOWEST = Math.sin(THREE.MathUtils.degToRad(24)); // a sun on the horizon would bury the whole town in shadow
const step = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp;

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

  const hour = useTown((s) => s.hour), sweep = useTown((s) => s.sweep), clock = useRef({ h: hour });
  useEffect(() => {
    const c = clock.current, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Always forwards, so Night brings on a sunset and Day a sunrise
    let to = hour;
    if (sweep) while (to < c.h) to += 24; else { while (to - c.h > 12) to -= 24; while (c.h - to > 12) to += 24; }
    const t = gsap.to(c, { h: to, duration: calm ? 0.01 : sweep ? 3.2 : 0.5, ease: 'sine.inOut' });
    return () => void t.kill();
  }, [hour, sweep]);

  const now = useMemo(() => ({ dir: MOON.clone(), shadow: new THREE.Vector3(), bolt: 6, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }), []);
  useFrame(({ camera }, dt) => {
    dt = Math.min(dt, 0.1);
    // Weather drifts in over a few seconds; the ground takes longer to dry than to get wet
    const town = useTown.getState(), air = AIR[town.weather === 'live' ? (town.reading?.kind ?? 'clear') : town.weather], ease = 1 - Math.exp(-dt * 0.9);
    sky.uTime.value += dt;
    sky.uCloud.value += (air.cloud - sky.uCloud.value) * ease; sky.uRain.value += (air.rain - sky.uRain.value) * ease; sky.uMist.value += (air.mist - sky.uMist.value) * ease;
    sky.uWet.value += (Math.min(1, air.rain * 1.6) - sky.uWet.value) * (1 - Math.exp(-dt * (air.rain ? 0.6 : 0.12)));
    // Lightning: one soft flicker every so often, and none for visitors who prefer less motion
    if (air === AIR.storm && !now.calm && (now.bolt -= dt) < 0) { now.bolt = 7 + Math.random() * 9; gsap.fromTo(sky.uFlash, { value: 0 }, { value: 0.8, duration: 0.09, ease: 'power2.out', onComplete: () => void gsap.to(sky.uFlash, { value: 0, duration: 0.7 }) }); }

    const { height } = sunAt(clock.current.h, now.dir), cloud = sky.uCloud.value;
    const t = (nightUniform.value = 1 - step(height, -8, 3)), dusk = step(height, -8, 0) * (1 - step(height, 3, 20)) * 0.6 * (1 - cloud * 0.65), moon = height < -3;
    if (moon) now.dir.copy(MOON);
    else if (now.dir.y < LOWEST) { const flat = Math.hypot(now.dir.x, now.dir.z) || 1, k = Math.sqrt(1 - LOWEST * LOWEST) / flat; now.dir.set(now.dir.x * k, LOWEST, now.dir.z * k); }
    sky.uSun.value.copy(now.dir);
    scene.background = c.background.lerpColors(c.sky[0], c.sky[1], t).lerp(LOW.sky, dusk);
    const a = ambient.current!, s = sun.current!, dull = cloud * (1 - t);
    a.color.lerpColors(c.ambient[0], c.ambient[1], t).lerp(LOW.ambient, dusk * 0.55).lerp(GREY, dull * 0.6);
    a.intensity = mix(DAY.ambientI, NIGHT.ambientI, t) * (1 + dull * 0.06) + sky.uFlash.value * 0.9;
    s.color.lerpColors(c.sun[0], c.sun[1], t).lerp(LOW.sun, dusk).lerp(GREY, dull * 0.5);
    // The handover from sun to moon happens while neither casts any light
    s.intensity = mix(DAY.sunI, NIGHT.sunI, t) * (1 - 0.6 * cloud) * step(Math.abs(height + 3), 0, 3);
    s.shadow.intensity = 1 - cloud * 0.6;
    sky.uSky.value.copy(SKY_DAY).lerp(LOW.sky, dusk * 0.8).lerp(GREY, dull * 0.7).lerp(SKY_NIGHT, t);
    sky.uGlow.value.copy(s.color).multiplyScalar((1 - cloud * 0.92) * mix(0.75, 0.34, t) * step(Math.abs(height + 3), 0, 3));
    // Lamps crowd together from afar, so each one glows less
    poolMat.opacity = t * THREE.MathUtils.clamp(0.36 + (view.zoom - 5) * 0.012, 0.36, 0.6); headlightMat.opacity = t * THREE.MathUtils.clamp(0.25 + (view.zoom - 5) * 0.03, 0.25, 0.7); floodMat.opacity = t * 0.6;
    // Haze belongs to the wide view; up close it would only fog the model
    const haze = t * THREE.MathUtils.clamp(0.36 - (view.zoom - 8) * 0.008, 0.1, 0.36);
    for (const m of Object.values(hazeMats)) { m.opacity = haze; m.visible = t > 0.02; }
    poolMat.visible = headlightMat.visible = floodMat.visible = t > 0.02;
    // Strokes thicken as you zoom in, like leaning closer to a drawing.
    inkLineMat.linewidth = THREE.MathUtils.clamp(0.62 + camera.zoom / 60, 0.7, 1.7);

    if (low) return;
    if (cover.stale(0.05) || now.shadow.angleTo(now.dir) > 0.035) {
      now.shadow.copy(now.dir);
      const w = (cover.x1 - cover.x0) / 2, h = (cover.z1 - cover.z0) / 2, r = Math.hypot(w, h);
      s.target.position.set((cover.x0 + cover.x1) / 2, 0, (cover.z0 + cover.z1) / 2);
      s.target.updateMatrixWorld();
      s.position.copy(s.target.position).addScaledVector(now.dir, 400);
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
