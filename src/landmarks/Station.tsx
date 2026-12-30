import { InkModel } from '../ink/InkModel';
import { LIT, type InkBuilder } from '../ink/InkBuilder';
import { buildCoach, buildLoco } from '../scene/vehicleModels';
import { Landmark } from './Landmark';

const STEEL = '#6f8fa8', ROOF = '#5f9ac0', PALE = '#d5e4ea';

/** Laid out along x, then turned to follow the main line. */
function buildStation(b: InkBuilder) {
  b.box(12.4, 0.5, 4.6, 0.5, -0.5, 2, '#d9d0bd', { edges: false });
  // Station building
  b.box(5.6, 1.1, 1.1, -0.6, 0, -0.2, '#f0dcb4');
  b.gable(5.8, 0.4, 1.3, -0.6, 1.1, -0.2, '#b9573f');
  b.box(1.5, 1.5, 1.3, -0.6, 0, -0.2, '#f6e8c8');
  b.cyl(0.02, 0.9, 0.6, -0.6, 1.5, -0.2, '#b9573f', { seg: 4, ry: Math.PI / 4 });
  for (let i = 0; i < 9; i++) if (i !== 4) b.pane(0.3, 0.5, -3 + i * 0.6, 0.3, 0.37, 'z', LIT);
  // Yard tracks and platforms, south of the main line
  for (const z of [1.55, 2.35, 3.15]) {
    b.box(12, 0.03, 0.5, 0.6, 0, z, '#d8cdb8', { edges: false });
    for (const o of [-0.17, 0.17]) b.box(12, 0.05, 0.04, 0.6, 0.02, z + o, '#3c3a3a', { edges: false });
  }
  b.box(8.6, 0.2, 0.42, 0.4, 0, 0.95, '#e4d9c3');
  b.box(8.6, 0.2, 0.3, 0.4, 0, 2.75, '#e4d9c3');
  for (const [z, x0, x1] of [[0.95, -3.6, 3.4]]) {
    for (let x = x0; x <= x1; x += 1.4) { b.box(0.07, 0.95, 0.07, x, 0.2, z, STEEL, { edges: false }); b.lamp(0.2, 0.04, 0.08, x, 1.08, z); }
    b.box(x1 - x0 + 0.6, 0.09, 0.62, (x0 + x1) / 2, 1.15, z, ROOF);
  }
  // Trains waiting at the platforms
  const rake = (x0: number, z: number, n: number, lead: boolean) => {
    for (let i = 0; i < n; i++) b.at(x0 + i * 1.62, 0.02, z, lead && i === n - 1 ? buildLoco : buildCoach, 0, 0.55);
  };
  rake(-3.9, 1.55, 3, false);
  rake(1.9, 1.55, 3, true);
  rake(1, 2.35, 3, true);

  // Covered footbridge
  for (const z of [0.5, 3.6]) {
    b.box(0.7, 2, 0.6, 0.9, 0, z, '#c4d6de');
    b.pane(0.4, 0.4, 0.9, 1.3, z + 0.32, 'z', LIT);
  }
  b.box(0.7, 0.62, 3.7, 0.9, 1.45, 2.05, PALE);
  b.gable(3.9, 0.26, 0.86, 0.9, 2.07, 2.05, ROOF, { ry: Math.PI / 2 });
  for (let i = 0; i < 6; i++) b.pane(0.36, 0.3, 1.26, 1.62, 0.7 + i * 0.54, 'x', LIT);
  for (let i = 0; i < 6; i++) b.pane(0.36, 0.3, 0.54, 1.62, 0.7 + i * 0.54, '-x', LIT);
}

export function Station() {
  return (
    <Landmark id="station" turn={-0.95}>
      <InkModel build={buildStation} position={[0, 0.05, -2]} />
    </Landmark>
  );
}
