import { LIT, type InkBuilder } from './InkBuilder';

const WALLS = ['#f3dfb0', '#e9c48c', '#dd9a7c', '#c5d3d6', '#d98f70', '#f1e2c4', '#ece7db', '#cf8468', '#f0d3a8', '#9fb9c6'];
const TRIM = ['#c9572f', '#2f7f8c', '#e0a02c', '#3f6fa3', '#b5423c'];
const ROOF = '#e9dcc3', PARAPET = '#fbf4e4';

/** One everyday Vizag building: shopfront, floors of windows, flat roof with a parapet and clutter. */
export function house(b: InkBuilder, w: number, h: number, d: number, rnd: () => number) {
  const x = 0, z = 0;
  const wall = WALLS[Math.floor(rnd() * WALLS.length)];
  const trim = TRIM[Math.floor(rnd() * TRIM.length)];
  const y = 0, shop = 0.72;

  b.box(w, h, d, x, y, z, wall);
  // Ground floor: glazed shops under a signboard
  b.pane(w * 0.82, 0.42, x, y + 0.04, z + d / 2 + 0.015, 'z', LIT);
  b.pane(d * 0.82, 0.42, x + w / 2 + 0.015, y + 0.04, z, 'x', LIT);
  b.box(w + 0.1, 0.16, d + 0.1, x, y + 0.52, z, trim);
  if (rnd() < 0.6) b.box(w * 0.86, 0.05, 0.34, x, y + 0.5, z + d / 2 + 0.17, trim, { rx: 0.3 });
  if (rnd() < 0.6) b.box(0.34, 0.05, d * 0.86, x + w / 2 + 0.17, y + 0.5, z, trim, { rz: -0.3 });
  // Upper floors, with slim slab lines between them
  const upper = h - shop - 0.08;
  b.windows(w, upper, d, x, y + shop, z, { rnd, size: 0.24, tall: 0.34, gap: 0.2 });
  const floors = Math.max(1, Math.floor((upper - 0.15) / 0.54));
  if (rnd() < 0.5) for (let f = 1; f < floors; f++) b.box(w + 0.07, 0.05, d + 0.07, x, y + shop + (upper / floors) * f - 0.02, z, PARAPET, { edges: false });

  // Roof: recessed floor inside a parapet
  const top = y + h, t = 0.09;
  b.box(w, 0.03, d, x, top, z, ROOF, { edges: false });
  for (const s of [-1, 1]) {
    b.box(w + 0.06, 0.18, t, x, top, z + (s * (d - t + 0.06)) / 2, PARAPET);
    b.box(t, 0.18, d - t, x + (s * (w - t + 0.06)) / 2, top, z, PARAPET);
  }
  if (rnd() < 0.55) b.box(w * 0.36, 0.4, d * 0.36, x + w * 0.16, top + 0.03, z - d * 0.16, wall);
  if (rnd() < 0.5) b.cyl(0.17, 0.17, 0.3, x - w * 0.24, top + 0.03, z + d * 0.18, rnd() < 0.25 ? '#4a5358' : '#dfe6e8', { seg: 10 });
}
