import { InkModel } from '../ink/InkModel';
import { LIT, UNLIT, seeded, type InkBuilder } from '../ink/InkBuilder';
import { palm, umbrella } from '../ink/props';
import { house } from '../ink/house';
import { Landmark, Spot, sketch } from './Landmark';

const px = sketch(1915, 262);

const GLASS = '#a9cfe0', BAND = '#6f9fb8', WHITE = '#f1f2ee';

/** Glass tower: ribbon windows, white corner piers, parapet and plant room. */
function tower(b: InkBuilder, x: number, z: number, w: number, d: number, floors: number, rnd: () => number) {
  const fh = 0.6, base = 0.75, h = floors * fh;
  b.box(w + 0.1, base, d + 0.1, x, 0.08, z, WHITE);
  b.pane(w * 0.8, 0.5, x, 0.14, z + d / 2 + 0.07, 'z', LIT);
  b.pane(d * 0.8, 0.5, x + w / 2 + 0.07, 0.14, z, 'x', LIT);
  const y0 = 0.08 + base;
  b.box(w, h, d, x, y0, z, GLASS);
  const lit = () => (rnd() < 0.65 ? (rnd() < 0.3 ? '#bfeaf5' : LIT) : UNLIT);
  const n = 4;
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * fh;
    b.box(w + 0.04, 0.08, d + 0.04, x, y, z, BAND, { edges: false });
    for (let i = 0; i < n; i++) {
      const px = x - w / 2 + (w / n) * (i + 0.5), pz = z - d / 2 + (d / n) * (i + 0.5);
      b.pane(w / n - 0.05, 0.36, px, y + 0.15, z + d / 2 + 0.03, 'z', lit());
      b.pane(w / n - 0.05, 0.36, px, y + 0.15, z - d / 2 - 0.03, '-z', lit());
      b.pane(d / n - 0.05, 0.36, x + w / 2 + 0.03, y + 0.15, pz, 'x', lit());
      b.pane(d / n - 0.05, 0.36, x - w / 2 - 0.03, y + 0.15, pz, '-x', lit());
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.3, h + 0.05, 0.3, x + sx * (w / 2 - 0.1), y0, z + sz * (d / 2 - 0.1), WHITE);
  b.box(0.3, h, 0.12, x + w * 0.12, y0, z + d / 2 + 0.03, WHITE);
  const top = y0 + h;
  b.box(w + 0.16, 0.24, d + 0.16, x, top, z, WHITE);
  b.box(w - 0.24, 0.02, d - 0.24, x, top + 0.24, z, '#cfd3d2');
  b.box(w * 0.36, 0.4, d * 0.36, x, top + 0.26, z, WHITE);
}

/** IT towers on the hill north of the beach. */
function buildCampus(b: InkBuilder) {
  const rnd = seeded(99);
  const spot = (sx: number, sy: number, turn: number, scale: number, fn: () => void) => { const [x, z] = px(sx, sy); b.at(x, 0.02, z, fn, turn, scale); };
  spot(1848, 296, 0.6, 0.42, () => tower(b, 0, 0, 3.2, 3, 7, rnd));
  spot(1884, 256, 0.6, 0.4, () => tower(b, 0, 0, 3, 2.8, 6, rnd));
  spot(1950, 224, 0.6, 0.42, () => tower(b, 0, 0, 3.4, 3, 4, rnd));
  spot(1992, 250, 0.6, 0.42, () => tower(b, 0, 0, 3.6, 3, 8, rnd));
  spot(1916, 290, 0.6, 0.4, () => tower(b, 0, 0, 3, 3, 2, rnd));
  spot(1890, 322, 0.6, 0.85, () => house(b, 1.9, 1.5, 1.3, rnd));
  spot(1950, 316, 0.6, 0.7, () => house(b, 1.2, 0.9, 1.4, rnd));
  ([[1902, 214], [1912, 226], [2032, 222], [2035, 270], [1972, 296], [1944, 280], [1980, 292], [1810, 296], [1818, 274]] as const).forEach(([x, y], i) => palm(b, px(x, y)[0], 0.05, px(x, y)[1], 0.95, i * 1.7));
}
/** Resort cottages, palms and parasols on the bay. */
function buildResort(b: InkBuilder) {
  for (const [x, z, w, c] of [[-1.9, -0.2, 1.7, '#e8e4da'], [-0.7, -1.1, 1.2, '#a5c06c'], [-1.3, 0.9, 1.1, '#e9c9a2'], [0.4, -1.7, 1, '#d9825a']] as const)
    b.at(x, 0, z, () => { b.box(w, 0.9, 0.8, 0, -0.4, 0, '#f3ead8'); b.gable(w + 0.12, 0.3, 0.95, 0, 0.5, 0, c); b.pane(w * 0.7, 0.24, 0, 0.12, 0.42, 'z', LIT); }, 0.5);
  for (const [x, z, t] of [[0.2, 0, 0], [1, -0.9, 2], [-0.3, 1, 4], [1.7, -1.7, 1], [-1.2, 1.9, 5]]) palm(b, x, 0, z, 1.05, t);
  for (const [x, z, c] of [[0.9, 0.2, '#d3553a'], [0.4, 0.9, '#2f8f9c'], [1.7, -0.6, '#e8ae38']] as const) umbrella(b, x, 0.02, z, c, 0.85);
}

export function Rushikonda() {
  return (
    <Landmark id="rushikonda" extra={<Spot site="it-sez" size={[0.85, 1.75]}><InkModel build={buildCampus} /></Spot>}>
      <InkModel build={buildResort} />
    </Landmark>
  );
}
