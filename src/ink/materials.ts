import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

/** Every object in town shares these few materials, so a theme change is a handful of uniform writes. */

export const INK = '#3a2f27';

/** 0 = day, 1 = night. Set by scene/Atmosphere.tsx, read by the glow shader. */
export const nightUniform = { value: 0 };

// Hard-stepped light ramp: this is what makes the shading read as cel paint.
// Texels run from "facing away from the light" to "facing the light".
const ramp = new THREE.DataTexture(
  new Uint8Array([118, 118, 122, 136, 172, 208, 232, 255]),
  8,
  1,
  THREE.RedFormat,
);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;

/** Floodlighting after dark: [r, g, b] added to a landmark's own colours. */
const FLOOD = {
  none: [0, 0, 0],
  warm: [0.62, 0.38, 0.17],
  gold: [1.0, 0.54, 0.17],
  white: [0.55, 0.57, 0.66],
  amber: [0.95, 0.5, 0.18],
  ember: [0.62, 0.22, 0.05],
  glass: [0.16, 0.42, 0.72],
  dim: [0.2, 0.17, 0.13],
} as const;
export type Flood = keyof typeof FLOOD;

/** Flat colour comes from vertex colours. Pushed back slightly so ink lines sit on top. */
function floodlit([r, g, b]: readonly [number, number, number]) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const uFlood = { value: new THREE.Vector3(r, g, b) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNight: nightUniform, uFlood });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = normal.y;');
    // Lamps stand on the ground, so walls catch more of their light than roofs do
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uNight; uniform vec3 uFlood;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFlood * uNight * (.84 - .56 * vUp);')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1. - uNight * (.12 + .4 * max(vUp, 0.));');
  };
  return m;
}
export const toonMats = Object.fromEntries(Object.entries(FLOOD).map(([k, c]) => [k, floodlit(c)])) as Record<Flood, THREE.MeshToonMaterial>;

/** Same look for InstancedMesh, which supplies its own per-instance colour. */
export const toonInstancedMat = new THREE.MeshToonMaterial({ gradientMap: ramp });

/** Repeated buildings and vehicles: parts painted pure white (`TINT`) take the instance's own colour. */
export const TINT = '#ffffff';
export const toonTownMat = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
toonTownMat.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
    vColor = vec4(color.rgb, 1.);
    #ifdef USE_INSTANCING_COLOR
      if (min(color.r, min(color.g, color.b)) > 0.995) vColor.rgb = instanceColor.rgb;
    #endif
    vFoot = position.y;`).replace('#include <common>', '#include <common>\nvarying float vFoot;');
  shader.uniforms.uNight = nightUniform;
  // Street light washes up the lowest storey
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFoot; uniform float uNight;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(.62, .34, .13) * uNight * smoothstep(.75, .0, vFoot);');
};

/** Ink strokes. Native GL lines are stuck at 1px, so EdgesGeometry feeds fat lines instead. */
export const inkLineMat = new LineMaterial({ color: INK, linewidth: 1.1 });

/** Inverted-hull silhouette for round shapes, which have no hard edges to stroke. */
export const inkHullMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

/** Windows and lamps: dark glass by day, their own vertex colour by night. */
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
const DAY_GLASS = new THREE.Color('#5a869f');
glowMat.onBeforeCompile = (shader) => {
  shader.uniforms.uNight = nightUniform;
  shader.uniforms.uGlass = { value: DAY_GLASS };
  shader.fragmentShader =
    'uniform float uNight;\nuniform vec3 uGlass;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      'diffuseColor.rgb = mix(uGlass, vColor.rgb, uNight);',
    );
};

/**
 * The same for the thousands of ordinary buildings, where each one differs a little: some rooms
 * are lit cool white, some are dark, and panes in the `NEON` marker colour become a shop sign.
 */
export const NEON = '#ff00ff';
export const townGlowMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
townGlowMat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { uNight: nightUniform, uGlass: { value: DAY_GLASS } });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSeed;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 at = floor(instanceMatrix[3].xz * 50.);
      vSeed = vec2(fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5), fract(sin(dot(at, vec2(39.346, 11.135))) * 24634.6));`);
  s.fragmentShader = 'uniform float uNight; uniform vec3 uGlass; varying vec2 vSeed;\n' + s.fragmentShader.replace('#include <color_fragment>', `
    if (vColor.r > .98 && vColor.g < .02) {
      vec3 sign = vSeed.x < .3 ? vec3(1., .12, .42) : vSeed.x < .55 ? vec3(.08, .78, .95) : vSeed.x < .8 ? vec3(1., .5, .1) : vec3(.55, .25, 1.);
      diffuseColor.rgb = sign * mix(.55, 1.15, uNight);
    } else {
      vec3 room = vColor.r > .5 && vSeed.y > .82 ? vec3(.62, .86, .95) : vColor.rgb * mix(vec3(1.), vec3(1., .8, .5), vSeed.x * .7);
      diffuseColor.rgb = mix(uGlass, room, uNight);
    }`);
};

/** Soft pools of light painted on the ground under lamps and headlights. */
function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
export const poolMat = new THREE.MeshBasicMaterial({
  map: radialTexture(),
  color: '#ffb95e',
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

/** The same pool of light, whiter, for headlights. */
export const headlightMat = poolMat.clone();
headlightMat.color.set('#ffe9b8');
/** Floodlighting around landmarks. */
export const floodMat = poolMat.clone();
floodMat.color.set('#ffb765');

/** The haze that hangs in the air around a floodlit landmark. */
const HAZE: Partial<Record<Flood, string>> = { warm: '#ff9f45', gold: '#ffa238', white: '#c9d4ff', amber: '#ff9a3c', ember: '#ff6a20', glass: '#3f9cff' };
export const hazeMats = Object.fromEntries(Object.entries(HAZE).map(([k, color]) => [k, new THREE.SpriteMaterial({ map: poolMat.map, color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })])) as Partial<Record<Flood, THREE.SpriteMaterial>>;

/** A shaft of light: strongest at the lamp, soft at its edges. */
export const beamMat = new THREE.ShaderMaterial({
  uniforms: { uNight: nightUniform, uTint: { value: new THREE.Color('#ffe2a0') } },
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying float vT; varying vec3 vN; void main() { vT = uv.y; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float uNight; uniform vec3 uTint; varying float vT; varying vec3 vN; void main() { float edge = abs(normalize(vN).z); gl_FragColor = vec4(uTint, uNight * .42 * pow(vT, 1.5) * edge * edge); }',
});
