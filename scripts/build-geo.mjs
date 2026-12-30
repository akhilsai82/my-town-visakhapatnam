/**
 * Turns .geo-cache/ (raw OSM + elevation) into the compact files in public/geo:
 *   grid.dat   gzip of four rasters: height, coast distance, inland-water distance, land cover
 *   map.json   roads, traffic graph, railways, rivers, runways, coast, contours of named areas
 *   town.dat   gzip of the building list
 * Run `npm run geo` after editing. See GEODATA.md for what is measured and what is approximated.
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync, inflateSync } from 'node:zlib';
import { WORLD, project, unproject } from '../src/world/projection.ts';
import { SITES } from '../src/data/sites.ts';

const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = WORLD;
const raw = (f) => JSON.parse(readFileSync(`.geo-cache/${f}.json`, 'utf8')).elements;
const geom = (g) => g.map((p) => project(p.lat, p.lon));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smoothstep = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const inWorld = ([x, z], m = 0) => x > X0 - m && x < X1 + m && z > Z0 - m && z < Z1 + m;
let seed = 7;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- raster helpers
const CELL = 0.5, W = Math.round((X1 - X0) / CELL), H = Math.round((Z1 - Z0) / CELL), N = W * H;
const col = (x) => (x - X0) / CELL - 0.5, row = (z) => (z - Z0) / CELL - 0.5;
const at = (x, z) => clamp(Math.round(row(z)), 0, H - 1) * W + clamp(Math.round(col(x)), 0, W - 1);
/** Even-odd scanline fill over a set of rings. */
function fill(rings, put) {
  let lo = Infinity, hi = -Infinity;
  for (const r of rings) for (const p of r) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let j = Math.max(0, Math.floor(row(lo))); j <= Math.min(H - 1, Math.ceil(row(hi))); j++) {
    const z = Z0 + (j + 0.5) * CELL, xs = [];
    for (const r of rings)
      for (let i = 0, k = r.length - 1; i < r.length; k = i++) {
        const a = r[k], b = r[i];
        if (a[1] > z !== b[1] > z) xs.push(a[0] + ((z - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    xs.sort((a, b) => a - b);
    for (let s = 0; s + 1 < xs.length; s += 2)
      for (let i = Math.max(0, Math.ceil(col(xs[s]))); i <= Math.min(W - 1, Math.floor(col(xs[s + 1]))); i++) put(j * W + i);
  }
}
/** Distance to a set of lines: exact near them, chamfered further away. */
function distance(lines, reach = 3) {
  const d = new Float32Array(N).fill(1e6);
  for (const l of lines)
    for (let i = 0; i + 1 < l.length; i++) {
      const [ax, az] = l[i], [bx, bz] = l[i + 1], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.floor(col(Math.min(ax, bx) - reach))), i1 = Math.min(W - 1, Math.ceil(col(Math.max(ax, bx) + reach)));
      const j0 = Math.max(0, Math.floor(row(Math.min(az, bz) - reach))), j1 = Math.min(H - 1, Math.ceil(row(Math.max(az, bz) + reach)));
      for (let j = j0; j <= j1; j++)
        for (let k = i0; k <= i1; k++) {
          const x = X0 + (k + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL, t = clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1);
          const v = Math.hypot(x - ax - dx * t, z - az - dz * t);
          if (v < d[j * W + k]) d[j * W + k] = v;
        }
    }
  const A = CELL, B = CELL * Math.SQRT2;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i; let v = d[k];
    if (i) v = Math.min(v, d[k - 1] + A);
    if (j) { v = Math.min(v, d[k - W] + A); if (i) v = Math.min(v, d[k - W - 1] + B); if (i < W - 1) v = Math.min(v, d[k - W + 1] + B); }
    d[k] = v;
  }
  for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
    const k = j * W + i; let v = d[k];
    if (i < W - 1) v = Math.min(v, d[k + 1] + A);
    if (j < H - 1) { v = Math.min(v, d[k + W] + A); if (i < W - 1) v = Math.min(v, d[k + W + 1] + B); if (i) v = Math.min(v, d[k + W - 1] + B); }
    d[k] = v;
  }
  return d;
}
function blur(src, r, w = W, h = H) {
  let a = Float32Array.from(src), b = new Float32Array(a.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const c = i + k; if (c >= 0 && c < w) { s += a[j * w + c]; n++; } } b[j * w + i] = s / n; }
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const c = j + k; if (c >= 0 && c < h) { s += b[c * w + i]; n++; } } a[j * w + i] = s / n; }
  }
  return a;
}
/** Join line pieces that share end points into the longest possible runs. */
function chain(lines, bend = 0.2) {
  const key = (p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
  const pool = new Set(lines.map((l) => l.slice())), ends = new Map();
  const add = (l) => { for (const p of [l[0], l.at(-1)]) { const k = key(p); ends.set(k, (ends.get(k) ?? new Set()).add(l)); } };
  const del = (l) => { for (const p of [l[0], l.at(-1)]) ends.get(key(p))?.delete(l); };
  pool.forEach(add);
  const out = [];
  while (pool.size) {
    let l = pool.values().next().value; pool.delete(l); del(l);
    for (let side = 0; side < 2; side++) {
      for (;;) {
        const next = [...(ends.get(key(l.at(-1))) ?? [])];
        if (!next.length || key(l[0]) === key(l.at(-1))) break;
        // Carry straight on where several pieces meet
        const u = l.at(-1), v = l.at(-2), hx = u[0] - v[0], hz = u[1] - v[1];
        let best = null, score = -2;
        for (const n of next) {
          const f = key(n[0]) === key(u) ? n : n.slice().reverse(), dx = f[1][0] - u[0], dz = f[1][1] - u[1];
          const s = (hx * dx + hz * dz) / (Math.hypot(hx, hz) * Math.hypot(dx, dz) || 1);
          if (s > score) { score = s; best = [n, f]; }
        }
        if (score < bend) break;
        pool.delete(best[0]); del(best[0]);
        l = l.concat(best[1].slice(1));
      }
      l.reverse();
    }
    out.push(l);
  }
  return out;
}
function simplify(l, tol) {
  if (l.length < 3) return l;
  const keep = new Uint8Array(l.length); keep[0] = keep[l.length - 1] = 1;
  const todo = [[0, l.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(); let m = 0, at2 = -1;
    const [ax, az] = l[a], dx = l[b][0] - ax, dz = l[b][1] - az, q = dx * dx + dz * dz || 1e-9;
    for (let i = a + 1; i < b; i++) { const t = clamp(((l[i][0] - ax) * dx + (l[i][1] - az) * dz) / q, 0, 1), d = Math.hypot(l[i][0] - ax - dx * t, l[i][1] - az - dz * t); if (d > m) { m = d; at2 = i; } }
    if (m > tol) { keep[at2] = 1; todo.push([a, at2], [at2, b]); }
  }
  return l.filter((_, i) => keep[i]);
}
const areaOf = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const lengthOf = (l) => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
/** Points → flat, delta-coded whole centimetres×100 (1 unit = 100). */
const pack = (l) => { let px = 0, pz = 0; return l.flatMap(([x, z]) => { const a = Math.round(x * 100), b = Math.round(z * 100), o = [a - px, b - pz]; px = a; pz = b; return o; }); };

// ---------------------------------------------------------------- coast and sea
console.log('coast');
const coastWays = raw('coast').map((w) => geom(w.geometry));
const pieces = chain(coastWays, -2).sort((a, b) => lengthOf(b) - lengthOf(a));
const main = pieces[0][0][0] < pieces[0].at(-1)[0] ? pieces[0] : pieces[0].reverse(); // south-west to north-east
const land = new Uint8Array(N);
fill([[...main, [main.at(-1)[0], -900], [-900, -900], [-900, main[0][1]]]], (k) => (land[k] = 1));
const coastD = distance(pieces.filter((p) => lengthOf(p) > 1));
const sea = coastD.map((d, k) => (land[k] ? d : -d)); // + on land, − at sea
const SEA = (x, z) => sea[at(x, z)];

// ---------------------------------------------------------------- land cover
console.log('cover');
const C = { open: 0, urban: 1, commercial: 2, industrial: 3, forest: 4, scrub: 5, park: 6, farm: 7, sand: 8, military: 9, wetland: 10, quarry: 11 };
const cover = new Uint8Array(N), water = new Uint8Array(N), waterRings = [];
const areas = raw('area');
const rings = (e) => e.type === 'way' ? (e.geometry && e.geometry.length > 3 ? [geom(e.geometry)] : []) : chain((e.members ?? []).filter((m) => m.geometry && m.role !== 'label').map((m) => geom(m.geometry)), -2).filter((r) => r.length > 3);
const KIND = (t) => {
  const u = t.landuse, n = t.natural, l = t.leisure;
  if (n === 'wood' || u === 'forest') return C.forest;
  if (n === 'scrub' || l === 'nature_reserve') return C.scrub;
  if (n === 'beach' || n === 'sand') return C.sand;
  if (n === 'wetland') return C.wetland;
  if (n === 'bare_rock' || u === 'quarry' || u === 'landfill') return C.quarry;
  if (l || t.tourism === 'zoo' || u === 'grass' || u === 'meadow' || u === 'recreation_ground' || u === 'cemetery') return C.park;
  if (u === 'residential' || u === 'education' || u === 'religious') return C.urban;
  if (u === 'commercial' || u === 'retail') return C.commercial;
  if (u === 'industrial' || u === 'railway' || u === 'construction' || u === 'brownfield') return C.industrial;
  if (u === 'farmland' || u === 'orchard' || u === 'plant_nursery' || u === 'farmyard') return C.farm;
  if (u === 'military' || t.aeroway === 'aerodrome') return C.military;
  return -1;
};
const ORDER = [C.military, C.industrial, C.farm, C.urban, C.scrub, C.commercial, C.wetland, C.quarry, C.forest, C.park, C.sand];
const typed = areas.map((e) => ({ e, k: KIND(e.tags ?? {}) })).filter((a) => a.k >= 0);
typed.sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k));
for (const { e, k } of typed) fill(rings(e), (i) => (cover[i] = k));
for (const e of areas) {
  const t = e.tags ?? {};
  if (t.natural === 'water' || t.waterway === 'dock' || t.landuse === 'basin') { const r = rings(e).filter((q) => areaOf(q) > 0.9); waterRings.push(...r); fill(r, (i) => (water[i] = 1)); }
}
const zoo = rings(areas.find((e) => e.tags?.tourism === 'zoo' && /Indira Gandhi/.test(e.tags.name ?? '')))[0];
const waterD = distance(waterRings).map((d, k) => (water[k] ? -d : d)); // − inside lakes
const rivers = chain(areas.filter((e) => /^(river|canal)$/.test(e.tags?.waterway ?? '') && e.geometry).map((e) => geom(e.geometry))).filter((l) => lengthOf(l) > 6).map((l) => simplify(l, 0.12));
const aero = (kind) => areas.filter((e) => e.tags?.aeroway === kind && e.geometry).map((e) => geom(e.geometry));
const runways = aero('runway'), taxiways = aero('taxiway');

// ---------------------------------------------------------------- elevation
console.log('elevation');
function png(buf) {
  let p = 8, w = 0, h = 0, ch = 3; const id = [];
  while (p < buf.length) { const n = buf.readUInt32BE(p), t = buf.toString('latin1', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + n); if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || (d[9] !== 2 && d[9] !== 6)) throw new Error('unexpected png'); ch = d[9] === 6 ? 4 : 3; } if (t === 'IDAT') id.push(d); p += n + 12; }
  const s = inflateSync(Buffer.concat(id)), bpp = ch, st = w * bpp, o = Buffer.alloc(st * h);
  for (let y = 0; y < h; y++) { const f = s[y * (st + 1)]; for (let i = 0; i < st; i++) { const v = s[y * (st + 1) + 1 + i], a = i >= bpp ? o[y * st + i - bpp] : 0, b = y ? o[(y - 1) * st + i] : 0, c = i >= bpp && y ? o[(y - 1) * st + i - bpp] : 0; let q = 0; if (f === 1) q = a; else if (f === 2) q = b; else if (f === 3) q = (a + b) >> 1; else if (f === 4) { const e = a + b - c, pa = Math.abs(e - a), pb = Math.abs(e - b), pc = Math.abs(e - c); q = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } o[y * st + i] = v + q; } }
  return { w, h, ch, o };
}
const tiles = new Map(readdirSync('.geo-cache/dem').map((f) => [f.replace('.png', ''), png(readFileSync(`.geo-cache/dem/${f}`))]));
const n12 = 2 ** 12 * 256;
const elev = (gx, gy) => { const t = tiles.get(`${gx >> 8}-${gy >> 8}`); if (!t) return 0; const k = ((gy & 255) * t.w + (gx & 255)) * t.ch; return t.o[k] * 256 + t.o[k + 1] + t.o[k + 2] / 256 - 32768; };
function metres(x, z) {
  const [lat, lon] = unproject(x, z), r = (lat * Math.PI) / 180;
  const fx = ((lon + 180) / 360) * n12 - 0.5, fy = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n12 - 0.5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
  return (elev(i, j) * (1 - u) + elev(i + 1, j) * u) * (1 - v) + (elev(i, j + 1) * (1 - u) + elev(i + 1, j + 1) * u) * v;
}
const HW = W / 2, HH = H / 2; // heights are kept on a 1-unit (100 m) grid
let hm = new Float32Array(HW * HH);
for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) hm[j * HW + i] = Math.max(0, metres(X0 + i + 0.5, Z0 + j + 0.5));
const hSmooth = blur(hm, 1, HW, HH);
/** Heights are drawn 2.2× life size so the Eastern Ghats read at city scale. */
const EXAGGERATE = 2.2;
const height = new Float32Array(HW * HH);
for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) {
  const k = j * HW + i, x = X0 + i + 0.5, z = Z0 + j + 0.5, m = hSmooth[k];
  height[k] = (0.12 + (Math.max(0, m - 5) / 100) * EXAGGERATE) * smoothstep(SEA(x, z), 0, 0.9) * (0.35 + 0.65 * smoothstep(waterD[at(x, z)], -0.6, 0.6) );
}
const HGT = (x, z) => { const fx = clamp(x - X0 - 0.5, 0, HW - 1.001), fz = clamp(z - Z0 - 0.5, 0, HH - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * HW + i; return (height[k] * (1 - u) + height[k + 1] * u) * (1 - v) + (height[k + HW] * (1 - u) + height[k + HW + 1] * u) * v; };
const SLOPE = (x, z) => Math.hypot(HGT(x + 1, z) - HGT(x - 1, z), HGT(x, z + 1) - HGT(x, z - 1)) / 2;

// ---------------------------------------------------------------- roads
console.log('roads');
const roadEls = raw('roads'), nodes = new Map();
for (const e of roadEls) if (e.type === 'node') nodes.set(e.id, project(e.lat, e.lon));
const CLASS = { motorway: 0, trunk: 0, primary: 1, secondary: 2, tertiary: 3 };
const ways = roadEls.filter((e) => e.type === 'way');
const cls = (w) => CLASS[w.tags.highway] ?? (w.tags.highway.endsWith('_link') ? 3 : 4);
const names = ['']; const nameId = (s) => { let i = names.indexOf(s); if (i < 0) i = names.push(s) - 1; return i; };
const label = (t) => { const nm = (t.name ?? '').split(',')[0].trim(); if (/Old NH16/.test(nm)) return 'Old NH 16 (city highway)'; if (/NH16/.test(t.ref ?? '')) return 'NH 16 bypass'; if (/^(Underpass|BRTS)/.test(nm)) return ''; return nm || (t.ref ?? '').split(';')[0]; };

const use = new Map(), majors = ways.filter((w) => cls(w) < 4);
for (const w of majors) w.nodes.forEach((n, i) => use.set(n, (use.get(n) ?? 0) + (i === 0 || i === w.nodes.length - 1 ? 1 : 2)));
let edges = [];
for (const w of majors) {
  const one = w.tags.oneway === 'yes' || w.tags.junction === 'roundabout' || w.tags.oneway === '-1';
  const ids = w.tags.oneway === '-1' ? w.nodes.slice().reverse() : w.nodes;
  let start = 0;
  for (let i = 1; i < ids.length; i++) if (i === ids.length - 1 || use.get(ids[i]) > 2 || (use.get(ids[i]) === 2 && false)) {
    const ps = ids.slice(start, i + 1).map((n) => nodes.get(n)).filter(Boolean);
    if (ps.length > 1) edges.push({ a: ids[start], b: ids[i], one, c: cls(w), n: label(w.tags), p: ps });
    start = i;
  }
}
// Drop what lies off the map, then dissolve every node that is only a bend in one road.
edges = edges.filter((e) => e.p.every((p) => inWorld(p, 2)) && lengthOf(e.p) > 0.01);
for (let again = true; again;) {
  again = false;
  const inc = new Map();
  for (const e of edges) for (const n of [e.a, e.b]) (inc.get(n) ?? inc.set(n, []).get(n)).push(e);
  const gone = new Set();
  for (const [n, es] of inc) {
    if (es.length !== 2 || es[0] === es[1] || gone.has(es[0]) || gone.has(es[1])) continue;
    let [p, q] = es;
    if (p.one !== q.one || p.c !== q.c) continue;
    if (p.one) { if (p.b !== n) [p, q] = [q, p]; if (p.b !== n || q.a !== n) continue; }
    const pp = p.b === n ? p.p : p.p.slice().reverse(), pa = p.b === n ? p.a : p.b;
    const qq = q.a === n ? q.p : q.p.slice().reverse(), qb = q.a === n ? q.b : q.a;
    gone.add(p).add(q); again = true;
    edges.push({ a: pa, b: qb, one: p.one, c: p.c, n: p.n || q.n, p: pp.concat(qq.slice(1)) });
  }
  edges = edges.filter((e) => !gone.has(e));
}
// Traffic may only use the largest part of the network where every road leads back to every other.
const fwd = new Map(), bwd = new Map();
const link = (m, a, b) => (m.get(a) ?? m.set(a, []).get(a)).push(b);
for (const e of edges) { link(fwd, e.a, e.b); link(bwd, e.b, e.a); if (!e.one) { link(fwd, e.b, e.a); link(bwd, e.a, e.b); } }
const reach = (m, s) => { const seen = new Set([s]), todo = [s]; while (todo.length) for (const n of m.get(todo.pop()) ?? []) if (!seen.has(n)) { seen.add(n); todo.push(n); } return seen; };
const hub = [...fwd.keys()].map((n) => [n, Math.hypot(...nodes.get(n))]).sort((a, b) => a[1] - b[1]).slice(0, 40).map(([n]) => { const f = reach(fwd, n), b = reach(bwd, n); return new Set([...f].filter((x) => b.has(x))); }).sort((a, b) => b.size - a.size)[0];
const nodeIds = [...new Set(edges.flatMap((e) => [e.a, e.b]))], nodeIndex = new Map(nodeIds.map((n, i) => [n, i]));
const graph = edges.map((e) => [nodeIndex.get(e.a), nodeIndex.get(e.b), e.one ? 1 : 0, e.c, nameId(e.n), hub.has(e.a) && hub.has(e.b) ? 1 : 0, pack(simplify(e.p, 0.03))]);
console.log(' ', edges.length, 'major road pieces,', graph.filter((g) => g[5]).length, 'open to traffic');

const minorLines = chain(ways.filter((w) => cls(w) === 4).map((w) => w.nodes.map((n) => nodes.get(n)).filter((p) => p && inWorld(p))).filter((l) => l.length > 1));
const minors = minorLines.filter((l) => lengthOf(l) > 0.9).map((l) => simplify(l, 0.05));
console.log(' ', minors.length, 'street runs');

// ---------------------------------------------------------------- railways
const railEls = raw('rail'), rn = new Map();
for (const e of railEls) if (e.type === 'node') rn.set(e.id, project(e.lat, e.lon));
const railWays = railEls.filter((e) => e.type === 'way'), lineOf = (w) => w.nodes.map((n) => rn.get(n)).filter(Boolean);
const isMain = (w) => /main|branch/.test(w.tags.usage ?? '') && !w.tags.service;
const crop = (ls) => ls.map((l) => l.filter((p) => inWorld(p, 1))).filter((l) => l.length > 1);
const railMain = crop(chain(railWays.filter(isMain).map(lineOf))).filter((l) => lengthOf(l) > 2).map((l) => simplify(l, 0.04));
const railSide = crop(chain(railWays.filter((w) => !isMain(w)).map(lineOf))).filter((l) => lengthOf(l) > 3).map((l) => simplify(l, 0.05));
const radj = new Map();
for (const w of railWays) for (let i = 1; i < w.nodes.length; i++) { const a = w.nodes[i - 1], b = w.nodes[i], p = rn.get(a), q = rn.get(b); if (!p || !q) continue; const d = Math.hypot(p[0] - q[0], p[1] - q[1]) * (isMain(w) ? 1 : 1.6); link(radj, a, [b, d]); link(radj, b, [a, d]); }
const nearRail = (lat, lon) => { const [x, z] = project(lat, lon); let best = null, m = 1e9; for (const [id, p] of rn) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < m && radj.has(id)) { m = d; best = id; } } return best; };
/** Shortest path that cannot reverse on itself, so trains never take a corner a real one couldn't. */
function railPath(...stops) {
  const ids = stops.map((s) => nearRail(...s));
  const start = ids[0]; let path = [start];
  for (let s = 1; s < ids.length; s++) {
    const goal = ids[s], from = path.at(-1), before = path.at(-2) ?? 0, dist = new Map(), prev = new Map(), heap = [[0, from, before]];
    const key = (a, b) => `${a}|${b}`; dist.set(key(from, before), 0); let end = null;
    while (heap.length) {
      let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i;
      const [d, u, pu] = heap.splice(m, 1)[0]; if (u === goal) { end = key(u, pu); break; } if (d > dist.get(key(u, pu))) continue;
      const pU = rn.get(u), pP = rn.get(pu);
      for (const [v, w] of radj.get(u) ?? []) { if (v === pu) continue; const pV = rn.get(v); if (pP && (pU[0] - pP[0]) * (pV[0] - pU[0]) + (pU[1] - pP[1]) * (pV[1] - pU[1]) < 0) continue; const nd = d + w, k = key(v, u); if (nd < (dist.get(k) ?? 1e9)) { dist.set(k, nd); prev.set(k, key(u, pu)); heap.push([nd, v, u]); } }
    }
    if (!end) { console.warn('  no rail path to stop', s, stops[s]); return null; }
    const seg = []; for (let k = end; k; k = prev.get(k)) seg.unshift(Number(k.split('|')[0])); path = path.concat(seg.slice(1));
  }
  return simplify(path.map((n) => rn.get(n)).filter((p) => inWorld(p, 1)), 0.03);
}
const trains = [
  { name: 'Express train', route: 'Duvvada – Visakhapatnam Junction', kind: 'passenger', p: railPath([17.6865, 83.0668], [17.7036, 83.1514], [17.7214, 83.2906]) },
  { name: 'Passenger train', route: 'Visakhapatnam – Pendurthi – Kottavalasa', kind: 'passenger', p: railPath([17.7214, 83.2906], [17.7518, 83.2097], [17.8142, 83.1957], [17.891, 83.1864]) },
  { name: 'Freight train', route: 'Kottavalasa – Duvvada main line', kind: 'cargo', p: railPath([17.891, 83.1864], [17.8142, 83.1957], [17.7411, 83.2318]) },
].filter((t) => t.p && lengthOf(t.p) > 30);
console.log('  trains', trains.map((t) => `${t.name} ${(lengthOf(t.p) / 10).toFixed(1)} km`).join(', '));

// ---------------------------------------------------------------- land cover, finished
console.log('forest and density');
const bld = raw('bld').map((e) => ({ p: project(e.center.lat, e.center.lon), t: e.tags })).filter((b) => inWorld(b.p));
const count = new Float32Array(N), streets = new Float32Array(N);
for (const b of bld) count[at(...b.p)] += 1;
for (const l of [...minorLines, ...edges.filter((e) => e.c > 0).map((e) => e.p)]) for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]), n = Math.ceil(d / 0.25); for (let k = 0; k < n; k++) streets[at(l[i - 1][0] + ((l[i][0] - l[i - 1][0]) * k) / n, l[i - 1][1] + ((l[i][1] - l[i - 1][1]) * k) / n)] += d / n; }
const cD = blur(count, 3), sD = blur(streets, 3);
const density = cD.map((c, k) => clamp(Math.max(c * 1.6, sD[k] * 2.1), 0, 1));
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const k = j * W + i, x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL;
  if (sea[k] < 0) { cover[k] = 0; continue; }
  const h = HGT(x, z), s = SLOPE(x, z), c = cover[k];
  // Hills are green whether or not anyone has mapped the woodland: steep, high, unbuilt ground.
  if (density[k] < 0.3 && h > 0.75 && s > 0.17 && c !== C.quarry && c !== C.sand && c !== C.forest) cover[k] = h > 1.3 && s > 0.2 ? C.forest : C.scrub;
  else if (c === C.scrub && h > 1.4) cover[k] = C.forest;
  else if (density[k] > 0.42 && (c === C.open || c === C.farm || c === C.scrub)) cover[k] = C.urban;
  else if (c === C.open && density[k] < 0.12) cover[k] = C.farm;
  // Sandy shore wherever the land meets the sea gently
  if (sea[k] < 0.75 && cover[k] !== C.industrial && s < 0.3 && x > -30 && Math.hypot(x + 11, z - 29) > 10) cover[k] = C.sand;
}
fill([zoo], (k) => (cover[k] = C.park));
const majorD = distance(edges.map((e) => e.p), 2.5), trunkD = distance(edges.filter((e) => e.c < 3).map((e) => e.p), 2.5), railD = distance([...railMain, ...railSide], 2.5), minorD = distance(minors, 1.5), runD = distance([...runways, ...taxiways], 3);
for (let k = 0; k < N; k++) if (majorD[k] < 0.85 || railD[k] < 0.7 || runD[k] < 1.2) cover[k] |= 128; // keep planting clear

// ---------------------------------------------------------------- buildings
console.log('buildings', bld.length, 'mapped footprints');
const T = { cottage: 0, house: 1, flats: 2, shop: 3, office: 4, shed: 5, campus: 6, glass: 7 };
const roadIndex = new Map(), rk = (x, z) => `${Math.floor(x / 3)},${Math.floor(z / 3)}`;
for (const l of [...edges.map((e) => e.p), ...minors]) for (let i = 1; i < l.length; i++) {
  const [a, b] = [l[i - 1], l[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 1.5)), ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, q = rk(x, z); (roadIndex.get(q) ?? roadIndex.set(q, []).get(q)).push([x, z, ang]); }
}
const facing = (x, z) => { let m = 1e9, r = 0; const i = Math.floor(x / 3), j = Math.floor(z / 3); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of roadIndex.get(`${i + a},${j + b}`) ?? []) { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < m) { m = d; r = p[2]; } } return r; };
const sites = SITES.map((s) => ({ p: project(s.lat, s.lon), r: s.clear }));
const placed = [], bins = new Map();
const free = (x, z, gap) => { const i = Math.floor(x / 2.5), j = Math.floor(z / 2.5); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of bins.get(`${i + a},${j + b}`) ?? []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < gap * gap) return false; return true; };
const ok = (x, z, clear, wide = 0) => {
  const k = at(x, z);
  return sea[k] > 1.05 && waterD[k] > 0.5 && majorD[k] > clear && trunkD[k] > wide && railD[k] > 0.75 && runD[k] > 1.6 && SLOPE(x, z) < 0.42 && !sites.some((s) => Math.hypot(s.p[0] - x, s.p[1] - z) < s.r);
};
const [cx, cz] = project(17.715, 83.302), [ix, iz] = project(17.811, 83.388), [gx, gz] = project(17.7816, 83.3773), [ax, az] = project(17.731, 83.322);
function kind(x, z, tag = {}) {
  const c = cover[at(x, z)] & 127, d = density[at(x, z)], b = tag.building, r = rnd();
  if (Math.hypot(x - ix, z - iz) < 7 && r < 0.45) return T.glass;
  if (/university|college|school|hospital|government|public/.test(b ?? '') || Math.hypot(x - gx, z - gz) < 6 || Math.hypot(x - ax, z - az) < 7) return r < 0.7 ? T.campus : T.flats;
  if (c === C.industrial || /industrial|warehouse|hangar/.test(b ?? '')) return r < 0.8 ? T.shed : T.house;
  const core = Math.exp(-Math.hypot(x - cx, z - cz) / 22);
  if (c === C.commercial || /commercial|retail|office|hotel/.test(b ?? '') || r < core * 0.5) return rnd() < 0.3 + core * 0.35 ? T.office : T.shop;
  if (/apartments/.test(b ?? '')) return T.flats;
  if (d < 0.3) return rnd() < 0.75 ? T.cottage : T.house;
  const q = rnd();
  return q < 0.3 ? T.flats : q < 0.72 ? T.house : q < 0.86 ? T.cottage : T.shop;
}
function put(x, z, rank, tag) {
  const t = kind(x, z, tag), core = Math.exp(-Math.hypot(x - cx, z - cz) / 30);
  const rec = [x, z, facing(x, z) + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.08, t, 0.85 + rnd() * 0.35, 0.8 + rnd() * 0.45 + core * 0.35, Math.floor(rnd() * 256), rank];
  placed.push(rec); const q = `${Math.floor(x / 2.5)},${Math.floor(z / 2.5)}`; (bins.get(q) ?? bins.set(q, []).get(q)).push(rec);
}
// First the overview: a well-spaced set. Then infill that only appears when you zoom in. Real footprints go first in both.
const shuffled = bld.map((b) => [rnd(), b]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
const kerb = [];
for (const l of [...minors, ...edges.map((e) => e.p)]) { let carry = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; for (; carry < d; carry += 1.05) { const t = carry / d, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d; for (const s of [-1, 1]) kerb.push([a[0] + (b[0] - a[0]) * t + nx * s * 0.62, a[1] + (b[1] - a[1]) * t + nz * s * 0.62]); } carry -= d; } }
kerb.forEach((k) => k.push(rnd())); kerb.sort((a, b) => a[2] - b[2]);
for (const [rank, gap, clear, need, wide] of [[0, 2.25, 1.15, 0.26, 1.65], [1, 1, 0.8, 0.12, 0.85]]) {
  for (const b of shuffled) if (ok(...b.p, clear, wide) && free(...b.p, gap) && (rank || density[at(...b.p)] > 0.1)) put(...b.p, rank, b.t);
  for (const [x, z] of kerb) if (inWorld([x, z]) && density[at(x, z)] > need && ok(x, z, clear, wide) && free(x, z, gap)) put(x, z, rank);
}
console.log(' ', placed.filter((p) => !p[7]).length, 'overview +', placed.filter((p) => p[7]).length, 'infill');

// ---------------------------------------------------------------- write
mkdirSync('public/geo', { recursive: true });
const delta16 = (src, w, scale, lim) => { const o = new Int16Array(src.length); for (let k = 0; k < src.length; k++) o[k] = Math.round(clamp(src[k], -lim, lim) * scale); for (let k = src.length - 1; k > 0; k--) if (k % w) o[k] -= o[k - 1]; return Buffer.from(o.buffer); };
const lake8 = Buffer.from(Int8Array.from(waterD, (d) => Math.round(clamp(d, -4, 4) * 31)).buffer);
const grid = gzipSync(Buffer.concat([delta16(height, HW, 400, 80), delta16(sea, W, 100, 120), lake8, Buffer.from(cover.buffer)]), { level: 9 });
writeFileSync('public/geo/grid.dat', grid);
const tb = Buffer.alloc(placed.length * 10);
placed.sort((a, b) => a[7] - b[7]);
placed.forEach((p, i) => { const o = i * 10; tb.writeInt16LE(Math.round(p[0] * 100), o); tb.writeInt16LE(Math.round(p[1] * 100), o + 2); tb.writeUInt8(Math.round((((p[2] % 6.2832) + 6.2832) % 6.2832) * 40), o + 4); tb.writeUInt8(p[3] | (p[7] << 7), o + 5); tb.writeUInt8(Math.round(p[4] * 100), o + 6); tb.writeUInt8(Math.round(p[5] * 100), o + 7); tb.writeUInt8(p[6], o + 8); });
writeFileSync('public/geo/town.dat', gzipSync(tb, { level: 9 }));
const json = JSON.stringify({
  world: { ...WORLD, w: W, h: H, hw: HW, hh: HH, cell: CELL }, names, nodes: nodeIds.length, graph,
  streets: minors.map(pack), railMain: railMain.map(pack), railSide: railSide.map(pack), rivers: rivers.map(pack),
  runways: runways.map(pack), taxiways: taxiways.map(pack), coast: pack(simplify(main, 0.06).filter((p) => inWorld(p, 5))), zoo: pack(simplify(zoo, 0.08)),
  trains: trains.map((t) => ({ ...t, p: pack(t.p) })), footprints: bld.length,
});
writeFileSync('public/geo/map.json', json);
console.log('grid', (grid.length / 1e6).toFixed(2), 'MB, map', (json.length / 1e6).toFixed(2), 'MB (gzip', (gzipSync(json).length / 1e6).toFixed(2), ')');

// ---------------------------------------------------------------- report on the landmark sites
for (const s of SITES) { const [x, z] = project(s.lat, s.lon); console.log(`  ${s.id.padEnd(16)} ${x.toFixed(1).padStart(7)} ${z.toFixed(1).padStart(7)}  h ${HGT(x, z).toFixed(1)}  coast ${SEA(x, z).toFixed(1)}  slope ${SLOPE(x, z).toFixed(2)}`); if (SEA(x, z) < 0.25) { console.error(`${s.id} is in the sea`); process.exitCode = 1; } }
