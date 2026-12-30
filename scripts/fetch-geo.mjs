/**
 * Downloads the raw map data into .geo-cache/ (skips files already there):
 *   OpenStreetMap via the Overpass API (ODbL) and Terrarium elevation tiles (AWS Open Data).
 * Only needed if you want fresher data; the processed result in public/geo is committed.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { BBOX } from '../src/world/projection.ts';

const DIR = '.geo-cache';
mkdirSync(`${DIR}/dem`, { recursive: true });
const HEAD = '[out:json][timeout:180][bbox:17.47,83.02,17.98,83.58];';
const QUERIES = {
  coast: 'way[natural=coastline];out geom;',
  roads: 'way[highway~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"];out body;>;out skel qt;',
  rail: 'way[railway=rail];out body;>;out skel qt;',
  area: '(way[natural~"^(water|wood|scrub|beach|sand|wetland|cliff|bare_rock)$"];relation[natural~"^(water|wood|scrub|wetland)$"];way[landuse];relation[landuse];way[leisure~"^(park|garden|golf_course|nature_reserve)$"];relation[leisure~"^(park|nature_reserve)$"];way[waterway~"^(river|canal|stream|dock)$"];way[tourism=zoo];relation[tourism=zoo];way[aeroway];);out geom;',
  bld: 'way[building];out center tags qt;',
};
const agent = { 'User-Agent': 'map-data-script/1.0', Accept: '*/*' };
for (const [name, q] of Object.entries(QUERIES)) {
  const file = `${DIR}/${name}.json`;
  if (existsSync(file)) continue;
  console.log('overpass', name);
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: agent, body: new URLSearchParams({ data: HEAD + q }) });
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status} – wait a minute and run again`);
  writeFileSync(file, await r.text());
}
const n = 2 ** 12;
const tx = (lon) => Math.floor(((lon + 180) / 360) * n);
const ty = (lat) => { const r = (lat * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n); };
for (let x = tx(BBOX.w); x <= tx(BBOX.e); x++)
  for (let y = ty(BBOX.n); y <= ty(BBOX.s); y++) {
    const file = `${DIR}/dem/${x}-${y}.png`;
    if (existsSync(file)) continue;
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/${x}/${y}.png`, { headers: agent });
    if (!r.ok) throw new Error(`tile ${x}/${y}: HTTP ${r.status}`);
    writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
console.log('raw data ready');
