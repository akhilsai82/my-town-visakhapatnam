import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EDGES, RAIL_MAIN, RAIL_SIDE, RIVERS, RUNWAYS, STREETS, TAXIWAYS, heightAt, seaAt, type P2 } from '../world/geo';
import { nightUniform } from '../ink/materials';
import { sky } from '../world/sky';
import { roadScale, view } from '../world/view';

/** Half-widths at natural size, by class: highway, primary, secondary, tertiary. */
export const ROAD_HALF = [0.36, 0.3, 0.25, 0.18] as const;

/**
 * A line draped over the terrain. Each vertex stores the sideways direction, so the
 * vertex shader can widen the line as you zoom out without rebuilding anything.
 * Long stretches are only cut up where the ground under them actually rises or dips.
 */
function ribbons(lines: { line: readonly P2[]; half: number }[], step = 1.2) {
  const pos: number[] = [], side: number[] = [], data: number[] = [], idx: number[] = [];
  for (const { line, half } of lines) {
    const pts: P2[] = [];
    line.forEach((p, i) => {
      if (i) { const q = line[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / step), cuts: P2[] = [], h0 = heightAt(q[0], q[1]), rise = heightAt(p[0], p[1]) - h0;
        let rough = false;
        for (let k = 1; k < n; k++) { const c: P2 = [q[0] + ((p[0] - q[0]) * k) / n, q[1] + ((p[1] - q[1]) * k) / n]; cuts.push(c); rough ||= Math.abs(heightAt(c[0], c[1]) - h0 - (rise * k) / n) > 0.02; }
        if (rough) pts.push(...cuts); }
      if (!i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1e-3) pts.push(p);
    });
    if (pts.length < 2) continue;
    let along = 0;
    const base = pos.length / 3;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      if (i) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const cap = i === 0 ? -0.75 : i === pts.length - 1 ? 0.75 : 0; // overlap neighbours at junctions
      const y = heightAt(p[0], p[1]);
      for (const s of [-1, 1]) { pos.push(p[0], y, p[1]); side.push(-dz * s + dx * cap, dx * s + dz * cap); data.push(half, along, s); }
      if (i < pts.length - 1) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 2));
  g.setAttribute('aData', new THREE.Float32BufferAttribute(data, 3));
  g.setIndex(idx);
  return g;
}

const uScale = { value: 1 }, uZoom = { value: 6 };
interface Look { color: string; /** Extra half-width in pixels, for ink edges. */ edge?: number; /** Nothing to see below this zoom, so it is not drawn at all. */ from?: number; /** GLSL that may adjust `diffuseColor`. */ paint?: string; /** Multiplies the colour after dark: pale paper roads become asphalt. */ dark?: string; opacity?: number; scale?: boolean; bias?: number }
function ribbonMaterial({ color, edge = 0, paint = '', opacity = 1, scale = true, bias = 1.5, dark = '.3, .3, .36' }: Look) {
  paint += `\ndiffuseColor.rgb *= mix(vec3(1.), vec3(${dark}), uNight);`;
  // Rain darkens the surface and leaves a broken sheen of sky on it
  paint += `\ndiffuseColor.rgb = mix(diffuseColor.rgb * (1. - .42 * uWet), uSky, uWet * .42 * smoothstep(.1, .9, sin(vData.y * 2.3) * sin(vData.y * .71 + 2.) + .35 - abs(vData.z) * .4));`;
  const m = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, depthWrite: false, transparent: opacity < 1, opacity });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uScale: scale ? uScale : { value: 1 }, uZoom, uNight: nightUniform, uWet: sky.uWet, uSky: sky.uSky });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aSide; attribute vec3 aData; uniform float uScale, uZoom; varying vec3 vData;')
      .replace('#include <begin_vertex>', `vec3 transformed = position; transformed.xz += aSide * (aData.x * uScale + ${edge.toFixed(2)} / uZoom); vData = vec3(aData.x * uScale, aData.y, aData.z);`)
      // Lift towards the camera, so a road hugging a slope is never swallowed by it
      .replace('#include <project_vertex>', `#include <project_vertex>\ngl_Position.z -= ${(bias * 0.002).toFixed(5)} * gl_Position.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vData; uniform float uZoom, uNight, uWet; uniform vec3 uSky;').replace('#include <color_fragment>', `#include <color_fragment>\n${paint}`);
  };
  m.customProgramCacheKey = () => `ribbon${edge}${paint}${scale}${bias}`;
  return m;
}
const flatten = (l: P2[][], half: number) => l.map((line) => ({ line, half }));
const DASH = `if (vData.x > 0. && uZoom > 13.) { float on = step(fract(vData.y * .9), .5) * step(abs(vData.z), .055); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .56, .44), on * smoothstep(13., 20., uZoom)); }`;
const SLEEPERS = `{ float near = smoothstep(9., 17., uZoom); float tie = step(fract(vData.y * 4.5), .42) * step(abs(vData.z), .82); float rail = step(abs(abs(vData.z) - .5), .1);
  vec3 c = mix(diffuseColor.rgb, vec3(.12, .085, .06), tie); c = mix(c, vec3(.05, .05, .05), rail);
  float dash = step(fract(vData.y * .55), .5); vec3 far = mix(vec3(.16, .145, .125), vec3(.84, .8, .71), dash * step(abs(vData.z), .6)); diffuseColor.rgb = mix(far, c, near); }`;

export function Roads() {
  const layers = useMemo(() => {
    const byClass = [...EDGES].sort((a, b) => b.cls - a.cls);
    const road = ribbons(byClass.map((e) => ({ line: e.line, half: ROAD_HALF[e.cls] })), 1);
    const street = ribbons(flatten(STREETS, 0.07), 1.6);
    const river = ribbons(flatten(RIVERS.map((r) => r.filter(([x, z]) => seaAt(x, z) > 0.2)).filter((r) => r.length > 1), 0.2), 1.5);
    const main = ribbons(flatten(RAIL_MAIN, 0.13), 1), sidings = ribbons(flatten(RAIL_SIDE, 0.05), 1.5);
    const runway = ribbons(flatten(RUNWAYS, 0.32), 3), taxi = ribbons(flatten(TAXIWAYS, 0.13), 2);
    const INK = '#5c5648';
    return ([
      [river, { color: '#5b93a3', edge: 1 }], [river, { color: '#9fcfd6', dark: '.3, .42, .6' }],
      [street, { color: '#b9ad92', edge: 0.4, paint: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .375, .29), smoothstep(16., 40., uZoom));', dark: '.2, .2, .24' }],
      [street, { color: '#fbf1dc', edge: -0.55, from: 15 }],
      [taxi, { color: '#c9c6bb', scale: false }],
      [runway, { color: INK, edge: 1, scale: false }],
      [runway, { color: '#a9aaa4', scale: false, paint: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), step(fract(vData.y * .8), .5) * step(abs(vData.z), .07));' }],
      [sidings, { color: '#8b8272', edge: 0.3 }],
      [road, { color: INK, edge: 1.15 }], [road, { color: '#fffaf0', paint: DASH, dark: '.2, .19, .225' }],
      [main, { color: INK, edge: 0.9 }], [main, { color: '#dccfb6', paint: SLEEPERS }],
    ] as [THREE.BufferGeometry, Look][]).map(([geo, look]) => ({ geo, mat: ribbonMaterial(look), from: look.from ?? 0 }));
  }, []);
  useFrame(() => { uScale.value = roadScale(view.zoom); uZoom.value = view.zoom; for (const l of layers) l.mat.visible = view.zoom >= l.from; });
  return (
    <group dispose={null}>
      {layers.map(({ geo, mat }, i) => <mesh key={i} geometry={geo} material={mat} renderOrder={-15 + i} receiveShadow frustumCulled={false} raycast={() => null} />)}
    </group>
  );
}
