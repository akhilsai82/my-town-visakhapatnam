import type { Group, Vector3 } from 'three';
import type { Part } from '../data/stories';

/** Where each landmark's model stands, so labels and the camera can find a point on it. */
const spots = new Map<string, { group: Group; size: number }>();
export const setSpot = (site: string, group: Group | null, size: number) => { if (group) spots.set(site, { group, size }); else spots.delete(site); };
/** World position of a part. `settled` uses the model's close-up size, whatever the zoom is now. */
export function partPoint(id: string, p: Part, out: Vector3, settled = false) {
  const s = spots.get(p.site ?? id);
  if (!s) return false;
  const k = settled ? s.size : s.group.scale.x, c = Math.cos(s.group.rotation.y), q = Math.sin(s.group.rotation.y), [x, y, z] = p.at;
  out.set(s.group.position.x + (x * c + z * q) * k, s.group.position.y + y * k, s.group.position.z + (z * c - x * q) * k);
  return true;
}
