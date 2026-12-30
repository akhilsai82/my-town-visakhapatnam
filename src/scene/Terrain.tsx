import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seeded } from '../ink/InkBuilder';
import { nightUniform } from '../ink/materials';
import { BOUNDS, COVER, cover, heights, lake, sea } from '../world/geo';
import { useTown } from '../store';
import { sky } from '../world/sky';
import { view } from '../world/view';

/**
 * Land and sea are one continuous surface. The shape comes from real elevation;
 * the shoreline, beaches, foam and depth colours all come from one texture that
 * stores the distance to the real coastline, so they always agree.
 */

/** Watercolour wash for each kind of land. */
const WASH: Record<number, string> = {
  [COVER.open]: '#ece7d2', [COVER.urban]: '#f0e8d3', [COVER.commercial]: '#f0dfc4', [COVER.industrial]: '#dedbd0', [COVER.forest]: '#8fa86c',
  [COVER.scrub]: '#aebd84', [COVER.park]: '#b4ca85', [COVER.farm]: '#d9ddae', [COVER.sand]: '#efd9a2', [COVER.military]: '#dde0c2', [COVER.wetland]: '#b9d0b4', [COVER.quarry]: '#dcc3a0',
};

function paintGround() {
  const { w, h } = BOUNDS, n = w * h;
  const lut = Object.fromEntries(Object.entries(WASH).map(([k, c]) => { const v = parseInt(c.slice(1), 16); return [k, [v >> 16, (v >> 8) & 255, v & 255]]; }));
  let a = new Float32Array(n * 3), b = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) { const c = lut[cover[k] & 127]; a[k * 3] = c[0]; a[k * 3 + 1] = c[1]; a[k * 3 + 2] = c[2]; }
  // Let neighbouring washes bleed into each other
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * w + i, l = i ? k - 1 : k, r = i < w - 1 ? k + 1 : k, u = j ? k - w : k, d = j < h - 1 ? k + w : k;
        for (let c = 0; c < 3; c++) b[k * 3 + c] = (a[k * 3 + c] * 2 + a[l * 3 + c] + a[r * 3 + c] + a[u * 3 + c] + a[d * 3 + c]) / 6;
      }
    [a, b] = [b, a];
  }
  const out = new Uint8Array(n * 4);
  for (let k = 0; k < n; k++) { out[k * 4] = a[k * 3]; out[k * 4 + 1] = a[k * 3 + 1]; out[k * 4 + 2] = a[k * 3 + 2]; out[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
function fieldTexture() {
  const { w, h } = BOUNDS, d = new Uint16Array(w * h * 2);
  for (let k = 0; k < w * h; k++) { d[k * 2] = THREE.DataUtils.toHalfFloat(sea[k]); d[k * 2 + 1] = THREE.DataUtils.toHalfFloat(lake[k]); }
  const t = new THREE.DataTexture(d, w, h, THREE.RGFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

function noiseTexture() {
  const rnd = seeded(77), t = new THREE.DataTexture(Uint8Array.from({ length: 65536 }, () => rnd() * 256), 256, 256, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const uniforms = { ...sky, uEye: { value: new THREE.Vector3(0, 1, 0) }, uFine: { value: 1 }, uPx: { value: 0.1 }, uZoom: { value: 6 } };

const HEAD = /* glsl */ `
uniform sampler2D uGround, uField, uNoise;
uniform vec4 uRect; uniform vec2 uSize;
uniform float uTime, uPx, uZoom, uNight, uCloud, uRain, uWet, uFine;
uniform vec3 uSun, uGlow, uSky, uEye;
vec3 spark = vec3(0.);
varying vec3 vWorld;
vec3 glint = vec3(0.);
float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
/* Value noise read from a texture: far quicker to compile and to run than computing it */
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); return texture2D(uNoise, (i + f * f * (3. - 2. * f) + .5) / 256.).r; }
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.13 + 7.1) * .3 + noise(p * 4.41 + 3.7) * .15; }
/* The moving surface of the bay: a long swell, with chop on top once you are close enough to see it */
float swell(vec2 p, float near){ float h = noise(p * vec2(.34, .62) + uTime * vec2(.10, .16)) * .62 + noise(p * vec2(1.1, 1.9) + uTime * vec2(-.22, .34)) * (.24 + .14 * near); if (near > 0.) h += noise(p * vec2(3.1, 5.2) + uTime * vec2(.4, .55)) * .16 * near; return h; }
vec3 wash(vec3 under, vec3 tone, float e, float wide, float blot, vec2 P){
  float w = wide + (fbm(P * (.9 / sqrt(e)) + e) - .5) * e * .5 + (blot - .5) * e * .4, soft = e * .16 + uPx;
  return mix(under, tone, smoothstep(e - soft, e + soft, w) * .94) * (1. - .055 * smoothstep(soft * 1.6, 0., abs(w - e - soft)));
}
/* Smoother than the GPU's own bilinear filter, so the shoreline shows no facets */
vec2 field(vec2 uv){ vec2 p = uv * uSize - .5, i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 g = (i + f + .5) / uSize;
  return texture2D(uField, mix(uv, g, .5)).rg; }
`;
const PAINT = /* glsl */ `
vec2 P = vWorld.xz, uv = (P - uRect.xy) / uRect.zw;
vec2 F = field(uv);
float shore = F.x + (noise(P * 1.7) - .5) * .12, pond = F.y;
float blot = fbm(P * .09), grain = fbm(P * .9);
float near = smoothstep(9., 22., uZoom);                                 // pen detail that only reads up close
vec3 rgb;
if (shore > 0.) {
  rgb = texture2D(uGround, uv + (vec2(noise(P * .8), noise(P * .8 + 9.)) - .5) * .0012).rgb;
  float green = smoothstep(.0, .07, rgb.g - rgb.r);
  rgb *= .955 + blot * .08 + (grain - .5) * .05;                       // pigment pooling in the paper
  vec3 N = normalize(vSurface);
  float steep = 1. - N.y;
  vec2 fall = normalize(N.xz + 1e-4);                                    // downhill
  float along = dot(P, vec2(-fall.y, fall.x)), down = dot(P, fall);
  // Sea cliffs: warm rock in stepped tones, scored with pen strokes that run downhill
  float cliff = smoothstep(.07, .2, steep + (noise(P * 1.3) - .5) * .07) * smoothstep(3.4, 1.2, shore);
  float ledge = noise(vec2(along * .7, vWorld.y * 5.));
  vec3 rock = mix(vec3(.60, .42, .27), vec3(.78, .60, .42), step(.42, ledge) * .55 + step(.63, ledge) * .45);
  rgb = mix(rgb, rock, cliff);
  if (near > 0.) {
  float score = smoothstep(.66, .74, noise(vec2(along * 7., down * 1.1))) * smoothstep(.3, .6, noise(vec2(along * 1.4, down * .8) + 5.));
  rgb = mix(rgb, vec3(.27, .19, .14), score * cliff * .62 * near);
  // Pen hatching on slopes that face away from the sun
  float shade = smoothstep(.05, .34, dot(N, normalize(-vec3(uSun.x, 0., uSun.z) + 1e-4)));
  float hatch = abs(fract((P.x + P.y * .62 + noise(P * .8) * .22) * 1.7) - .5) / max(fwidth((P.x + P.y * .62) * 1.7), 1e-4);
  rgb = mix(rgb, rgb * vec3(.68, .71, .62), (1. - smoothstep(.45, 1.25, hatch)) * shade * .55 * near * (1. - cliff));
  }
  float level = vWorld.y / .62, line = abs(fract(level - .5) - .5) / max(fwidth(level), 1e-4);
  rgb *= 1. - .13 * (1. - smoothstep(.6, 1.6, line)) * smoothstep(.7, 1.4, vWorld.y) * (1. - cliff);        // contour lines
  // Tufts of grass on green ground, stipple on sand
  if (near > 0.) {
  vec2 g = P * 1.55, id = floor(g), q = fract(g) - .5 - (vec2(hash(id), hash(id + 3.7)) - .5) * .55;
  float lift = .11 - q.y, blade = min(abs(q.x - lift * .42), min(abs(q.x), abs(q.x + lift * .42)));
  float tuft = step(.62, hash(id + 1.3)) * step(abs(q.y), .11) * (1. - smoothstep(.012, .012 + uPx * 1.2, blade)) * step(abs(q.x), .1);
  rgb = mix(rgb, vec3(.33, .45, .24), tuft * green * .7 * near * (1. - cliff));
  float beach = smoothstep(1.7, 1.1, shore) * (1. - cliff) * (1. - green);
  vec2 sg = P * 5.2, si = floor(sg), sq = fract(sg) - vec2(.2 + .6 * hash(si), .2 + .6 * hash(si + 8.1));
  rgb = mix(rgb, vec3(.72, .56, .36), step(.55, hash(si + 2.2)) * (1. - smoothstep(.05, .05 + uPx * 4., length(sq))) * beach * .6 * near);
  }
  // The tide's reach: a band of wet sand with a crisp, wandering edge
  float reach = .3 + .09 * sin(uTime * .6 + P.x * .4) + (noise(P * 1.9) - .5) * .16;
  rgb = mix(rgb, rgb * vec3(.83, .79, .73), (1. - smoothstep(reach - uPx * .7, reach + uPx * .7, shore)) * (1. - cliff));
  if (pond < .1) {
    vec3 w = mix(vec3(.28, .52, .60), vec3(.38, .62, .68), smoothstep(-1.6, 0., pond) * .8 + blot * .2);
    rgb = mix(rgb, w, smoothstep(uPx * .6, -uPx * .6, pond));
    rgb = mix(rgb, vec3(.18, .27, .28), .55 * smoothstep(uPx * 1.1, uPx * .3, abs(pond)));
  }
} else {
  // Depth laid down as overlapping washes: each layer has the darker rim that watercolour dries with
  float d = -shore, wide = d * (.94 + .12 * noise(P * .013));
  rgb = vec3(.50, .755, .715);
  rgb = wash(rgb, vec3(.355, .655, .665), 1.5, wide, blot, P);
  rgb = wash(rgb, vec3(.235, .545, .60), 5.2, wide, blot, P);
  rgb = wash(rgb, vec3(.15, .425, .515), 14., wide, blot, P);
  rgb = wash(rgb, vec3(.092, .315, .425), 38., wide, blot, P);
  rgb = mix(rgb, vec3(.062, .25, .375), smoothstep(50., 130., wide));
  rgb *= .97 + .07 * fbm(P * vec2(.035, .06) + 4.);
  // Light on moving water: troughs darken, crests catch the sky, and the sun breaks into sparks
  if (uFine > 0.) {                                                        // left out in light graphics mode
  float e = mix(.55, .16, near), s0 = swell(P, near), sx = swell(P + vec2(e, 0.), near) - s0, sz = swell(P + vec2(0., e), near) - s0;
  vec3 W = normalize(vec3(-sx * .5 / e, 1., -sz * .5 / e)), H = normalize(uSun + uEye);
  float open = smoothstep(.5, 5., d), rough = 1. + .8 * uRain;
  rgb *= 1. + (s0 - .5) * mix(.2, .34, near) * open * rough;
  rgb = mix(rgb, uSky, clamp((W.z * mix(.3, .55, near) + .03 + uCloud * .1) * open, 0., .4));
  float glit = dot(W, normalize(vec3(H.x * .45, 1., H.z * .45)));
  // Sparks gather in drifting lanes; thin dashes rather than dots, so they read as light and not as foam
  float lane = smoothstep(.5, .78, noise(P * vec2(.045, .08) + uTime * vec2(.02, .03)));
  float dash = smoothstep(.66, .84, noise(P * mix(vec2(.9, 3.4), vec2(3.2, 11.), near) + uTime * vec2(.5, -.9)));
  spark = uGlow * smoothstep(.95, 1., glit) * dash * (lane * .72 + .02) * open;
  if (uRain > .02 && near > 0.) {                                          // rings where drops land
    vec2 rp = P * 2.6, ri = floor(rp); float life = fract(uTime * 1.3 + hash(ri)), at = length(fract(rp) - .3 - .4 * vec2(hash(ri + 2.), hash(ri + 6.)));
    rgb += vec3(.16) * (1. - smoothstep(.02, .02 + uPx * 3., abs(at - life * .26))) * (1. - life) * uRain * near;
  }
  }
  // Foam: a scalloped hem on the sand, a lace line behind it, then broken breakers rolling in
  float k = uPx * .8, far = 1. - near, scallop = abs(sin(P.x * 1.3 + P.y * 1.1 + noise(P * .6) * 5.)) * .09;
  float swash = .17 + .1 * sin(uTime * .6 + P.x * .4) + scallop + (noise(P * 2.2 + uTime * .05) - .5) * .14 + far * .16;
  float hem = 1. - smoothstep(swash - k, swash + k, d);
  float lace = (1. - smoothstep(.022 + far * .05, .022 + far * .05 + k, abs(d - swash - .17 - noise(P * 1.4 + 3.) * .2))) * smoothstep(.36, .5, noise(P * 1.9 + 11.));
  float wob = noise(P * .7 + uTime * .06) * .5 + noise(P * 2.4) * .12;
  float phase = d * .5 + uTime * .045 + wob * .5, roll = abs(fract(phase) - .5) / .5;
  float run = smoothstep(4.4, 1., d) * smoothstep(.44, .52, noise(P * .5 + floor(phase) * 5.3)) * smoothstep(.5, .8, d);
  float width = .055 * run;
  float crest = (1. - smoothstep(width, width + k, roll)) * step(.02, run);
  float under = (1. - smoothstep(width, width + k, abs(fract(phase + .07) - .5) / .5)) * step(.02, run);
  rgb = mix(rgb, rgb * vec3(.78, .87, .88), under * .75);                   // each crest carries its own shadow
  rgb = mix(rgb, vec3(.965, .975, .94), clamp(hem * .96 + lace * .85 + crest * .92, 0., .96));
  // Pencilled wavelets offshore
  vec2 q = P * vec2(.32, 2.1) + vec2(uTime * .05, 0.);
  float stroke = smoothstep(.86, .9, noise(q)) * smoothstep(.55, .75, noise(P * .21 + uTime * .02)) * smoothstep(3., 7., d);
  rgb += stroke * vec3(.13, .16, .15);
  // Close up: small hand-drawn wave marks, one arc to a cell
  vec2 wg = P * vec2(.42, .8) + vec2(uTime * .03, 0.), wi = floor(wg), wq = fract(wg) - .5 - (vec2(hash(wi), hash(wi + 5.)) - .5) * vec2(.3, .5);
  float arc = abs(wq.y + .09 * cos(wq.x * 21.)) / .8;
  rgb = mix(rgb, vec3(.86, .95, .93), step(.68, hash(wi + 9.)) * (1. - smoothstep(.012, .012 + uPx, arc)) * step(abs(wq.x), .225) * near * .6 * smoothstep(1.6, 3., d));
  // Town lights trembling on the water after dark
  float streak = noise(vec2(P.x * 2.6, P.y * .35 - uTime * .25)) * noise(vec2(P.x * .5 + 11., P.y * .1));
  float ripple = mix(1., smoothstep(.55, .72, noise(vec2(P.x * 1.3 + P.y * .3, P.y * 8. - uTime * .5))), near);   // broken into short bars up close
  glint = vec3(1., .55, .2) * smoothstep(.3, .66, streak) * smoothstep(7., .3, d) * ripple * mix(.45, .3, near);
}
rgb = mix(rgb, vec3(.10, .09, .075), .55 * smoothstep(uPx * 1.1, uPx * .35, abs(shore)));                      // the inked shoreline
// After dark the paper goes to slate, woods to deep green and the bay to ink blue
if (uNight > 0.) {
  float leaf = shore > 0. ? smoothstep(.0, .09, rgb.g - rgb.r) : 0., grey = dot(rgb, vec3(.3, .59, .11));
  vec3 dark = shore > 0. ? mix(mix(rgb, vec3(grey), .45) * vec3(.36, .35, .40), rgb * vec3(.42, .56, .46), leaf) : rgb * vec3(.42, .60, .82);
  if (shore > 0.) dark = mix(dark, rgb * vec3(.72, .56, .40), smoothstep(1.5, .9, shore) * (1. - leaf));       // sand under the promenade lamps
  rgb = mix(rgb, dark, uNight);
}
// Wet ground is darker, with puddles that hold the sky; cloud shadows slide over everything
if (shore > 0.) { rgb *= 1. - .24 * uWet; rgb = mix(rgb, uSky, uWet * .5 * near * smoothstep(.62, .7, noise(P * 1.1 + 40.)) * step(vWorld.y, 1.2)); }
rgb *= 1. - .3 * (1. - uNight * .7) * smoothstep(.0, .3, uCloud) * smoothstep(.62 - uCloud * .22, .8 - uCloud * .2, noise(P * .022 + uTime * vec2(-.012, .002)) * .7 + noise(P * .06 + uTime * vec2(-.03, .004)) * .3);
diffuseColor.rgb = rgb;
`;

function makeMaterial() {
  const m = new THREE.MeshLambertMaterial();
  const { x0, x1, z0, z1, w, h } = BOUNDS;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, { uNight: nightUniform, uNoise: { value: noiseTexture() }, uGround: { value: paintGround() }, uField: { value: fieldTexture() }, uRect: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) }, uSize: { value: new THREE.Vector2(w, h) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld; varying vec3 vSurface;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position, 1.)).xyz; vSurface = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSurface;\n${HEAD}`).replace('#include <color_fragment>', PAINT).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glint * uNight + spark;');
  };
  return m;
}

const CHUNK = 40;
function buildChunks() {
  const { x0, z0, hw, hh, w } = BOUNDS;
  const out: { geo: THREE.BufferGeometry; flat: boolean }[] = [];
  const H = (i: number, j: number) => heights[Math.min(hh - 1, Math.max(0, j)) * hw + Math.min(hw - 1, Math.max(0, i))];
  for (let cj = 0; cj < hh - 1; cj += CHUNK)
    for (let ci = 0; ci < hw - 1; ci += CHUNK) {
      const ni = Math.min(CHUNK, hw - 1 - ci), nj = Math.min(CHUNK, hh - 1 - cj);
      let flat = true;
      for (let j = 0; j <= nj && flat; j += 2) for (let i = 0; i <= ni && flat; i += 2) if (sea[(cj + j) * 2 * w + (ci + i) * 2] > -3) flat = false;
      const step = flat ? CHUNK : 1, a = Math.ceil(ni / step) + 1, b = Math.ceil(nj / step) + 1;
      const pos = new Float32Array(a * b * 3), nor = new Float32Array(a * b * 3), idx = new Uint16Array((a - 1) * (b - 1) * 6);
      let p = 0, q = 0;
      for (let j = 0; j < b; j++)
        for (let i = 0; i < a; i++) {
          const gi = ci + Math.min(ni, i * step), gj = cj + Math.min(nj, j * step), o = p * 3;
          pos[o] = x0 + gi + 0.5; pos[o + 1] = H(gi, gj); pos[o + 2] = z0 + gj + 0.5;
          const nx = (H(gi - 1, gj) - H(gi + 1, gj)) / 2, nz = (H(gi, gj - 1) - H(gi, gj + 1)) / 2, l = Math.hypot(nx, 1, nz);
          nor[o] = nx / l; nor[o + 1] = 1 / l; nor[o + 2] = nz / l;
          if (i < a - 1 && j < b - 1) { idx[q++] = p; idx[q++] = p + a; idx[q++] = p + 1; idx[q++] = p + 1; idx[q++] = p + a; idx[q++] = p + a + 1; }
          p++;
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.computeBoundingSphere();
      out.push({ geo: g, flat });
    }
  return out;
}

export function Terrain() {
  const material = useMemo(makeMaterial, []);
  const chunks = useMemo(buildChunks, []);
  useEffect(() => () => { chunks.forEach((c) => c.geo.dispose()); material.dispose(); }, [chunks, material]);
  const low = useTown((s) => s.quality === 'low');
  useFrame(({ camera }) => {
    uniforms.uFine.value = low ? 0 : 1;
    camera.getWorldDirection(uniforms.uEye.value).negate();
    uniforms.uZoom.value = view.zoom;
    uniforms.uPx.value = 1.3 / view.zoom;
  });
  return (
    <group dispose={null}>
      {chunks.map((c, i) => <mesh key={i} geometry={c.geo} material={material} castShadow={!c.flat} receiveShadow renderOrder={-20} />)}
      {/* Carries the shore and sea on past the mapped area, so no edge can ever show. Drawn after the chunks: what they hide is then skipped, not painted twice */}
      <mesh material={material} rotation-x={-Math.PI / 2} position-y={-0.4} renderOrder={-19}><planeGeometry args={[2400, 2400]} /></mesh>
    </group>
  );
}
