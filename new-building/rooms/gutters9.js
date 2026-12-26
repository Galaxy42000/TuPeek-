// Gutters on version 9's main roof (js/gutterBuilder.js): the north and south eaves only,
// none on the porch roof, the north canopy or the sloping gable edges. Both fall to the east
// end, the side where the ground drops to the stream. Inches from the finished first floor.
import { groundAt } from './grading.js';

const FALL_PER_FOOT = 1 / 16;

export function gutters9(v) {
  const R = v.roof, O = R.overhang, { grading: gr } = v;
  const x0 = R.x0 - R.rake, x1 = R.x1 + R.rake, L = x1 - x0;
  const fall = Math.round((L / 12) * FALL_PER_FOOT * 16) / 16;
  const eave = R.plate - R.pitch * O; // top of the roof at its edge
  const wall = R.x1 + 1, stone = R.x1 + (v.palette.exteriorFoam?.out ?? 0); // the east wall's face upstairs and down
  const ws = v.palette.wainscot, ledge = ws ? ws.height + ws.cap : v.upper.floor; // (or where the siding meets the bare block)
  const runs = [['north', -1, R.z0], ['south', 1, R.z1]].map(([side, out, z]) => {
    const zw = z - out * 4.5; // the downspout, just round the corner on the east wall
    const face = z + out * (O + 1), zo = face + out * 3; // the fascia's face; the outlet under the trough
    const up = wall + 2, dn = stone + 3.2, ground = groundAt(v, dn, zw);
    // the pipe's outlet, past the foot of the bank (one each side of the propane tanks, the
    // north one kept off the fire-pit patio)
    const ox = stone + (gr ? gr.toe.e : 125.75) + 8, oz = side === 'south' ? z + 52 : 125;
    return {
      side, out, face, top: eave - 0.75,
      path: [[x1 - 5, 0, zo], [x1 - 5, eave - 13, zo], [up, eave - 32, zw], [up, ledge + 9, zw], [dn, ledge + 1.5, zw], [dn, ground - 4, zw]],
      straps: [[up, eave - 40, zw], [up, ledge + 16, zw], [dn, ledge - 10, zw], [dn, ledge / 2, zw], [dn, 4, zw]],
      outlet: [ox, groundAt(v, ox, oz), oz],
    };
  });
  R.gutters = {
    x0, x1, fall, runs, color: '#1b1d1e',
    notes: {
      gutter: `Seamless aluminum, 6″ wide, 43′ long, black. Falls about 2¾″ (1/16″ a foot) to its east end, where the ground drops to the stream. It carries half of the main roof, about ${Math.round((((R.z1 - R.z0) / 2 + O) * L) / 1440) * 10} sq ft seen from above. Hidden hangers every 16″, screwed into the fascia. ⚠ Snow slides off a steep metal roof in sheets, so it needs snow guards on the roof above it.`,
      guard: '6-ONE-18-GUARD from The Brothers That Just Do Gutters, the full length of the gutter. ⚠ Have them confirm the part number, how it fastens beside a standing-seam roof, and the price.',
      downspout: 'Large 3″ × 4″ aluminum, black. From the low end of the gutter back under the eave to the east wall, down beside the corner, out round the stone ledge, and into a buried 4″ pipe.',
      outlet: gr ? 'Solid 4″ pipe under the bank, kept separate from the footing drain, coming out on a pad of stones at the bottom so the water slows down and spreads before it reaches the stream. ⚠ Ask the township before piping any closer to the stream.'
        : 'Solid 4″ pipe, buried and falling at least ⅛″ per foot, kept separate from any footing drain, coming out about 11′ from the house where the ground drops toward the stream, on a pad of stones that slows the water down. ⚠ Run it further if the ground is flatter than that; ask the township before piping any closer to the stream.',
    },
  };
}
