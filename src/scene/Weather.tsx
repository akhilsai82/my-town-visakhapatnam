import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { seeded } from '../ink/InkBuilder';
import { nightUniform } from '../ink/materials';
import { useTown } from '../store';
import { sky } from '../world/sky';
import { view } from '../world/view';

/** Rain, sea mist and lightning, drawn on one sheet of glass in front of the map. */
function Glass() {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { ...sky, uNight: nightUniform, uRes: { value: new THREE.Vector2(1, 1) } },
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      uniform float uRain, uMist, uFlash, uNight, uTime; uniform vec2 uRes; varying vec2 vUv;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
      /* One sheet of falling streaks: columns, each dropping at its own pace */
      float sheet(vec2 px, float wide, float tall, float speed, float seed) {
        px.x += px.y * .16; vec2 c = vec2(px.x / wide, 0.); float col = floor(c.x), r = hash(vec2(col, seed));
        float y = px.y / tall + uTime * speed * (.8 + .4 * r) + r * 17., row = floor(y), q = hash(vec2(col, row + seed));
        float x = abs(fract(c.x) - .3 - .4 * q) * wide, len = .16 + .2 * q, f = fract(y);
        return step(1. - uRain * .5, q) * smoothstep(.95, .3, x) * smoothstep(0., len, f) * smoothstep(len + .02, len, f);
      }
      void main() {
        vec2 px = vUv * uRes; float rain = 0., fog = 0.;
        if (uRain > .01) rain = sheet(px, 13., 260., 4.2, 1.) * .5 + sheet(px, 21., 380., 3.9, 7.) * .75 + sheet(px, 37., 560., 3.7, 13.);
        if (uMist > .01) { vec2 p = vUv * vec2(uRes.x / uRes.y, 1.) * 2.2; fog = uMist * smoothstep(.15, .95, noise(p + uTime * .03) * .6 + noise(p * 2.3 - uTime * .04) * .4 + .18 * vUv.y); }
        vec3 air = mix(vec3(.80, .84, .85), vec3(.17, .19, .29), uNight), drop = mix(vec3(.93, .96, .97), vec3(.62, .68, .82), uNight);
        float a = clamp(rain * .42, 0., .5), f = clamp(fog * .8, 0., .72), l = uFlash * .3;
        vec3 c = mix(air * f, drop, a) ; float o = f + a * (1. - f);
        gl_FragColor = vec4((c + vec3(.8, .85, 1.) * l) / max(o + l, .001), min(o + l, 1.));
      }`,
  }), []);
  const size = useThree((s) => s.size);
  useFrame(() => { mat.uniforms.uRes.value.set(size.width, size.height); mat.visible = sky.uRain.value > 0.01 || sky.uMist.value > 0.01 || sky.uFlash.value > 0.01; });
  return <mesh material={mat} frustumCulled={false} renderOrder={50} raycast={() => null}><planeGeometry args={[2, 2]} /></mesh>;
}

/** A soft heap of cumulus, painted once. */
function puff(seed: number) {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, rnd = seeded(seed);
  c.width = 256; c.height = 160;
  // Heaped from the back forwards: a shaded belly first, then ever whiter billows towards the sunlit top left
  const heaps = Array.from({ length: 5 }, (_, i) => ({ x: 52 + i * 38 + rnd() * 14, r: [20, 33, 40, 31, 19][i] * (0.85 + rnd() * 0.3) }));
  for (const [dy, k, tone, a] of [[8, 1.05, 178, 0.5], [2, 0.98, 214, 0.55], [-5, 0.8, 240, 0.6], [-11, 0.55, 255, 0.6]])
    for (const h of heaps) for (let j = 0; j < 5; j++) {
      const w = (j / 5) * Math.PI * 2 + rnd(), x = h.x - (4 - k * 4) * 2 + Math.cos(w) * h.r * 0.5, y = 100 - h.r * 0.55 + dy + Math.sin(w) * h.r * 0.34, r = h.r * k * (0.55 + rnd() * 0.25);
      const q = g.createRadialGradient(x, y, r * 0.25, x, y, r);
      q.addColorStop(0, `rgba(${tone},${tone + Math.min(4, 255 - tone)},${Math.min(255, tone + 12)},${a})`); q.addColorStop(1, `rgba(${tone},${tone},${Math.min(255, tone + 12)},0)`);
      g.fillStyle = q; g.fillRect(0, 0, 256, 160);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Clouds drifting between you and the map. They thin out as you come down through them. */
function Clouds() {
  const kit = useMemo(() => {
    const rnd = seeded(5), mats = [1, 2, 3].map((s) => new THREE.SpriteMaterial({ map: puff(s), transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    return { mats, group: new THREE.Group().add(...Array.from({ length: 15 }, (_, i) => {
      const s = new THREE.Sprite(mats[i % 3]), k = 26 + rnd() * 26;
      s.scale.set(k, k * 0.6, 1); s.renderOrder = 40; s.raycast = () => {};
      s.userData = { x: (i / 15) * 340 + rnd() * 16, z: ((i * 7) % 15) * 17 + rnd() * 10, speed: 0.55 + rnd() * 0.5, rank: i / 15 };
      return s;
    })) };
  }, []);
  const day = useMemo(() => new THREE.Color('#ffffff'), []), dark = useMemo(() => new THREE.Color('#3b4266'), []), grey = useMemo(() => new THREE.Color('#aeb9bf'), []);
  useFrame(() => {
    const cover = sky.uCloud.value, near = THREE.MathUtils.smoothstep(view.zoom, 8, 15);
    kit.group.visible = near < 1;
    if (near >= 1) return;
    for (const m of kit.mats) { m.opacity = (1 - near) * (0.78 - cover * 0.14) * (1 - nightUniform.value * 0.35); m.color.copy(day).lerp(grey, cover * 0.45).lerp(dark, nightUniform.value * 0.9); }
    for (const s of kit.group.children) {
      const { x, z, speed, rank } = s.userData;
      s.visible = rank < cover * 1.05;
      s.position.set(((x + sky.uTime.value * speed) % 340) - 190, 26, z - 105);
    }
  });
  return <primitive object={kit.group} />;
}

export function Weather() {
  const low = useTown((s) => s.quality === 'low');
  return <>{!low && <Clouds />}<Glass /></>;
}
