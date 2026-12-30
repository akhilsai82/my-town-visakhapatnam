import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDMARKS } from '../data/landmarks';
import { SITES } from '../data/sites';
import { seeded } from '../ink/InkBuilder';
import type { BuildFn } from '../ink/InkModel';
import { Stamp, blobs } from '../ink/instances';
import { nightUniform, poolMat } from '../ink/materials';
import { lampPost } from '../ink/props';
import { EDGES, heightAt, walk } from '../world/geo';
import { project } from '../world/projection';
import { sky } from '../world/sky';
import { Coverage, INFILL_ZOOM, roadScale, view } from '../world/view';
import { ROAD_HALF } from './Roads';

/** Lamps every few hundred metres along the main roads, on alternate sides. */
const rnd = seeded(31);
// No lamp posts through the middle of a landmark
const built = LANDMARKS.map((l) => { const s = SITES.find((q) => q.id === l.id)!, [x, z] = project(s.lat, s.lon); return { x, z, r: (s.reach ?? 3) * l.size[0] * 0.8 }; });
const taken = new Set<string>();
const LAMPS = EDGES.filter((e) => e.cls < 3).flatMap((e) => walk(e.line, e.oneway ? 2.4 : 1.6).map((p, i) => {
  const s = (i % 2 ? 1 : -1) * (ROAD_HALF[e.cls] + 0.05);
  return { x: p.x, y: heightAt(p.x, p.z), z: p.z, ox: -p.dz * s, oz: p.dx * s, rank: rnd() };
})).filter((l) => {
  if (built.some((s) => Math.hypot(s.x - l.x, s.z - l.z) < s.r)) return false;
  // Many short roads meet at a junction; one lamp per spot is enough
  const i = Math.round(l.x / 1.05), j = Math.round(l.z / 1.05);
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if ((!a || !b) && taken.has(`${i + a},${j + b}`)) return false;
  return !!taken.add(`${i},${j}`);
});
const POST = 0.36, HEAD = 1.18 * POST;
const post: BuildFn = (b) => lampPost(b, 0, 0);

/** The lamps themselves: a bright bulb in a soft halo, always a few pixels wide however far away. */
function bulbs() {
  const g = new THREE.BufferGeometry(), n = LAMPS.length;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => { const l = LAMPS[Math.floor(i / 3)]; return [l.x, l.y, l.z][i % 3]; }), 3));
  g.setAttribute('aLamp', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => { const l = LAMPS[Math.floor(i / 3)]; return [l.ox, l.oz, l.rank][i % 3]; }), 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { uNight: nightUniform, uScale: { value: 1 }, uSize: { value: 16 }, uShare: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `attribute vec3 aLamp; uniform float uScale, uSize, uShare; varying float vOn;
      void main() {
        vec3 p = position; p.xz += aLamp.xy * uScale * .85; p.y += ${HEAD.toFixed(3)} * uScale;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_Position.z -= .002 * gl_Position.w;
        vOn = smoothstep(uShare, uShare - .08, aLamp.z); gl_PointSize = vOn > 0. ? uSize * (.8 + .4 * fract(aLamp.z * 7.)) : 0.;
      }`,
    fragmentShader: /* glsl */ `uniform float uNight; varying float vOn;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
        float halo = pow(1. - r, 2.6) * .55, core = smoothstep(.24, .12, r);
        gl_FragColor = vec4(mix(vec3(1., .62, .22), vec3(1., .93, .72), core), (halo + core) * uNight * vOn);
      }`,
  });
  // The same lamps again, smeared down the wet road below them
  const w = m.clone();
  Object.assign(w.uniforms, m.uniforms, { uWet: sky.uWet, uSize: { value: 40 } });
  // The road below a lamp on screen is nearer the camera than the lamp, so lift the streak clear of it
  w.vertexShader = m.vertexShader.replace('.002 * gl_Position.w', '.006 * gl_Position.w');
  w.fragmentShader = /* glsl */ `uniform float uNight, uWet; varying float vOn;
    void main() {
      vec2 q = gl_PointCoord - vec2(.5); float down = q.y * 2.; if (down < .05) discard;
      float broken = .65 + .35 * sin(gl_PointCoord.y * 46. + vOn * 3.);
      gl_FragColor = vec4(1., .68, .3, (1. - smoothstep(0., .11 - .05 * down, abs(q.x))) * (1. - down) * broken * uNight * uWet * vOn);
    }`;
  const [p, wet] = [m, w].map((x) => { const o = new THREE.Points(g, x); o.frustumCulled = false; o.renderOrder = 8; o.raycast = () => {}; return o; });
  return { p, wet };
}

export function StreetLamps() {
  const dpr = useThree((s) => s.viewport.dpr);
  const kit = useMemo(() => {
    const pools = blobs(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, LAMPS.length);
    pools.renderOrder = 5;
    return { pools, ...bulbs(), posts: new Stamp(post, LAMPS.length, { strokes: false }), cover: new Coverage() };
  }, []);
  useEffect(() => () => { kit.pools.geometry.dispose(); kit.pools.dispose(); kit.p.geometry.dispose(); kit.p.material.dispose(); kit.wet.material.dispose(); kit.posts.dispose(); }, [kit]);

  useFrame(() => {
    const { pools, p, wet, posts, cover } = kit, u = p.material.uniforms;
    // From afar thousands of lamps would merge into one smear, so only some are drawn
    u.uScale.value = roadScale(view.zoom); u.uSize.value = THREE.MathUtils.clamp(11 + view.zoom * 0.5, 13, 34) * dpr;
    u.uShare.value = THREE.MathUtils.clamp(0.62 + (view.zoom - 5) * 0.05, 0.62, 1.1);
    p.visible = nightUniform.value > 0.02;
    wet.visible = p.visible && sky.uWet.value > 0.02; wet.material.uniforms.uSize.value = THREE.MathUtils.clamp(view.zoom * 4, 24, 190) * dpr;
    if (!cover.stale()) return;
    const k = roadScale(view.zoom), near = view.zoom > INFILL_ZOOM, r = 1.9 * k, A = pools.instanceMatrix.array as Float32Array;
    let n = 0;
    posts.begin();
    for (const l of LAMPS) {
      if (!cover.has(l.x, l.z)) continue;
      A.set([r, 0, 0, 0, 0, 1, 0, 0, 0, 0, r, 0, l.x + l.ox * k * 0.5, l.y + 0.12, l.z + l.oz * k * 0.5, 1], n++ * 16);
      if (near) posts.add(l.x + l.ox * k, l.y, l.z + l.oz * k, Math.atan2(l.oz, -l.ox), POST * k);
    }
    pools.count = n; pools.instanceMatrix.needsUpdate = true;
    posts.end();
  });
  return <group dispose={null}><primitive object={kit.pools} /><primitive object={kit.posts.group} /><primitive object={kit.p} /><primitive object={kit.wet} /></group>;
}
