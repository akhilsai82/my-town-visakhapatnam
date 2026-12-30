/** One projection for the whole project: local equirectangular around ORIGIN. 1 world unit = 100 m, x = east, z = south. */
export const ORIGIN = { lat: 17.72, lon: 83.31 };
const M_LAT = 110650; // metres per degree of latitude at 17.7° N
const M_LON = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
export const project = (lat: number, lon: number): [number, number] => [((lon - ORIGIN.lon) * M_LON) / 100, ((ORIGIN.lat - lat) * M_LAT) / 100];
export const unproject = (x: number, z: number): [number, number] => [ORIGIN.lat - (z * 100) / M_LAT, ORIGIN.lon + (x * 100) / M_LON];
export const BBOX = { s: 17.47, w: 83.02, n: 17.98, e: 83.58 };
/** The mapped rectangle, in world units. */
export const WORLD = { x0: -300, x1: 284, z0: -284, z1: 272 };
