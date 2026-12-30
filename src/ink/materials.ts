import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

/** Every object in town shares these few materials, so a theme change is a handful of uniform writes. */

export const INK = '#3a2f27';

/** 0 = day, 1 = night. Eased by scene/Atmosphere.tsx, read by the glow shader. */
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

/** Flat colour comes from vertex colours. Pushed back slightly so ink lines sit on top. */
export const toonMat = new THREE.MeshToonMaterial({
  vertexColors: true,
  gradientMap: ramp,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});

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
    #endif`);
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
