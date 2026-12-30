import * as THREE from 'three';

/**
 * What the camera sees, refreshed once per frame by <CameraRig>, plus the map's
 * "generalisation": like a printed atlas, symbols are drawn larger than life
 * when you look from far away and settle to their natural size as you zoom in.
 */
export const view = { zoom: 6, x0: -100, x1: 100, z0: -100, z1: 100, cx: 0, cz: 0, version: 0 };

const grow = (zoom: number, max: number, power: number, min = 1) => THREE.MathUtils.clamp((20 / zoom) ** power, min, max);
/** Roads and vehicles. */
export const roadScale = (zoom: number) => grow(zoom, 2.6, 0.72, 0.6);
/** Trees. */
export const treeScale = (zoom: number) => grow(zoom, 2.7, 0.8);
/** Ordinary buildings. */
export const townScale = (zoom: number) => grow(zoom, 1.8, 0.5);
/** 1 seen from the overview, 0 up close; landmarks blend between two sizes with it. */
export const farness = (zoom: number) => THREE.MathUtils.clamp(Math.log(26 / zoom) / Math.log(26 / 6), 0, 1);
export const INFILL_ZOOM = 12;

const ray = new THREE.Vector3(), dir = new THREE.Vector3();
export function readView(camera: THREE.Camera, zoom: number) {
  camera.updateMatrixWorld();
  camera.getWorldDirection(dir);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    ray.set(a, b, -1).unproject(camera);
    const t = -ray.y / dir.y, x = ray.x + dir.x * t, z = ray.z + dir.z * t;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  Object.assign(view, { zoom, x0, x1, z0, z1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 });
}

/** Tells a culled layer when it must rebuild: the view left the area it last covered, or the scale shifted. */
export class Coverage {
  x0 = 0; x1 = 0; z0 = 0; z1 = 0; zoom = 0;
  stale(tolerance = 0.015) {
    const inside = view.x0 >= this.x0 && view.x1 <= this.x1 && view.z0 >= this.z0 && view.z1 <= this.z1;
    if (inside && Math.abs(Math.log(view.zoom / this.zoom)) < tolerance) return false;
    // Tall things just below the frame still poke into it, so reach a little further south.
    const mx = (view.x1 - view.x0) * 0.12 + 4, mz = (view.z1 - view.z0) * 0.12 + 4;
    this.x0 = view.x0 - mx; this.x1 = view.x1 + mx; this.z0 = view.z0 - mz; this.z1 = view.z1 + mz + 8; this.zoom = view.zoom;
    return true;
  }
  has(x: number, z: number) { return x > this.x0 && x < this.x1 && z > this.z0 && z < this.z1; }
}
