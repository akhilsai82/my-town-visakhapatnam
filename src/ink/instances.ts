import * as THREE from 'three';
import { InkBuilder } from './InkBuilder';
import type { BuildFn } from './InkModel';
import { INK, nightUniform, glowMat, toonInstancedMat, toonTownMat } from './materials';

/** 1px ink strokes for instanced models. */
const strokeMat = new THREE.ShaderMaterial({
  uniforms: { uInk: { value: new THREE.Color(INK) }, uFade: { value: 1 }, uNight: nightUniform },
  transparent: true,
  vertexShader: `attribute mat4 aMatrix; void main() { gl_Position = projectionMatrix * modelViewMatrix * aMatrix * vec4(position, 1.); gl_Position.z -= .00006 * gl_Position.w; }`,
  fragmentShader: `uniform vec3 uInk; uniform float uFade, uNight; void main() { gl_FragColor = vec4(uInk * (1. - uNight * .75), uFade); #include <colorspace_fragment> }`.replace('#include', '\n#include').replace('> }', '>\n}'),
});
/** Outlines soften when buildings are only a few pixels wide. */
export const setStrokeFade = (zoom: number) => (strokeMat.uniforms.uFade.value = THREE.MathUtils.clamp(0.24 + (zoom - 5) / 24, 0.24, 0.85));

/**
 * One model drawn many times: a solid mesh, its glowing windows and its ink lines all share
 * a single matrix buffer. Fill it with begin() → add() → end(); only what was added is drawn.
 */
export class Stamp {
  readonly group = new THREE.Group();
  readonly solid: THREE.InstancedMesh;
  private readonly glow?: THREE.InstancedMesh;
  private readonly lines?: THREE.LineSegments<THREE.InstancedBufferGeometry>;
  private readonly m: Float32Array;
  private readonly c: Float32Array;
  count = 0;

  constructor(build: BuildFn, readonly capacity: number, o: { shadow?: boolean; strokes?: boolean; glow?: THREE.Material } = {}) {
    const b = new InkBuilder();
    build(b);
    const baked = b.bake();
    this.solid = new THREE.InstancedMesh(baked.solid!, toonTownMat, capacity);
    this.solid.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3);
    this.solid.castShadow = o.shadow ?? false;
    this.solid.receiveShadow = true;
    this.group.add(this.solid);
    if (baked.glow) {
      this.glow = new THREE.InstancedMesh(baked.glow, o.glow ?? glowMat, capacity);
      this.glow.instanceMatrix = this.solid.instanceMatrix;
      this.glow.raycast = () => {};
      this.group.add(this.glow);
    }
    if (baked.edges && o.strokes !== false) {
      const g = new THREE.InstancedBufferGeometry();
      const flat = baked.edges.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(flat.data.array), 3));
      g.setAttribute('aMatrix', this.solid.instanceMatrix);
      g.instanceCount = 0;
      this.lines = new THREE.LineSegments(g, strokeMat);
      this.lines.raycast = () => {};
      this.group.add(this.lines);
    }
    baked.hull?.dispose();
    for (const o3 of this.group.children) o3.frustumCulled = false;
    this.solid.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.m = this.solid.instanceMatrix.array as Float32Array;
    this.c = this.solid.instanceColor.array as Float32Array;
    this.end();
  }

  begin() { this.count = 0; }
  /** Position, heading, and scale per axis. */
  add(x: number, y: number, z: number, turn: number, sx: number, sy = sx, sz = sx, color?: THREE.Color, pitch = 0) {
    if (this.count >= this.capacity) return -1;
    const o = this.count * 16, c = Math.cos(turn), s = Math.sin(turn), m = this.m, cp = Math.cos(pitch), sp = Math.sin(pitch);
    m[o] = c * cp * sx; m[o + 1] = sp * sx; m[o + 2] = -s * cp * sx; m[o + 3] = 0;
    m[o + 4] = -c * sp * sy; m[o + 5] = cp * sy; m[o + 6] = s * sp * sy; m[o + 7] = 0;
    m[o + 8] = s * sz; m[o + 9] = 0; m[o + 10] = c * sz; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y; m[o + 14] = z; m[o + 15] = 1;
    if (color) color.toArray(this.c, this.count * 3);
    return this.count++;
  }
  end() {
    this.solid.count = this.count;
    if (this.glow) this.glow.count = this.count;
    if (this.lines) this.lines.geometry.instanceCount = this.count;
    this.solid.instanceMatrix.clearUpdateRanges();
    this.solid.instanceMatrix.addUpdateRange(0, this.count * 16);
    this.solid.instanceMatrix.needsUpdate = true;
    this.solid.instanceColor!.needsUpdate = true;
    for (const o of this.group.children) o.visible = this.count > 0;
    this.solid.boundingSphere = null; // so clicks are tested against where things are now
  }
  dispose() {
    this.solid.geometry.dispose(); this.solid.dispose();
    this.glow?.geometry.dispose(); this.glow?.dispose();
    this.lines?.geometry.dispose();
  }
}

/** Plain instanced blobs (foliage, people): one geometry, one colour each. */
export function blobs(geo: THREE.BufferGeometry, mat: THREE.Material = toonInstancedMat, capacity = 1000) {
  const mesh = new THREE.InstancedMesh(geo, mat, capacity);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.raycast = () => {};
  return mesh;
}
