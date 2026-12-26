// Version 12: rigid insulation on the inside of the first floor's block walls, so the block
// can stay bare outside: 2″ of foam against the block, 1×3 strips screwed through it, ½″
// drywall. The walls' inside faces come in by INSIDE. Drawn by js/houseBuilder.js and
// js/insulationBuilder.js from `insideFoam`. Inches, plan directions.
export const LINING = { depth: 2, strap: 0.75, board: 0.5 };
export const INSIDE = LINING.depth + LINING.strap + LINING.board; // 3¼″

export const LINING_NOTE = `Insulated inside: 2″ of foil-faced rigid foam (polyiso, about R-13), its seams and edges taped and sealed so room air cannot reach the cold block, and its bottom edge sealed down to the slab; 1×3 strips at 16″ fastened through it into the block with ¼″ × 4″ masonry screws every 16″, and ½″ drywall, which also keeps fire off the foam. ${INSIDE === 3.25 ? '3¼″' : INSIDE + '″'} thick in all. Wires run in shallow boxes in the strips' depth.`;

// put the lining on version `v` and move what stands against the outside walls in to its face
export function lineInside(v) {
  v.insideFoam = LINING;
  const fix = (id) => v.fixtures.find((f) => f.id === id), I = INSIDE;
  for (const w of v.walls) if (w.exterior) w.notes = `${w.notes ? w.notes + ' ' : ''}${LINING_NOTE}`;
  for (const r of v.rooms) {
    if (r.x0 === 7.625) r.x0 += I;
    if (r.z0 === 7.625) r.z0 += I;
    if (r.x1 === 472.375) r.x1 -= I;
    if (r.z1 === 232.875) r.z1 -= I;
    for (const e of r.except || []) if (e.z0 === 7.625) e.z0 += I;
  }
  const bed1 = v.rooms.find((r) => r.name === 'Bedroom 1');
  bed1.notes = bed1.notes.replace('Narrowed to 12′-0″ east–west in this version.', '11′-8¾″ east–west inside the insulated walls.');
  for (const id of ['Refrigerator', 'Kitchen counter (north)', 'Bed (BR1)', 'Nightstand BR1 72', 'Nightstand BR1 152']) fix(id).z += I;
  fix('Bed (BR1)').z += 1; // (its headboard stands 1″ behind it)
  for (const id of ['Bed (BR1)', 'Nightstand BR1 72', 'Nightstand BR1 152']) fix(id).x -= 7; // (clear of the closet's corner)
  // the cabinets: each run stays in its corner, its end cabinets that much narrower (the sink
  // and dishwasher stay where they were, over their drains)
  const trim = (f, i) => { f.parts[i].width -= I; f.width -= I; };
  trim(fix('Kitchen counter (north)'), 2);
  const east = fix('Kitchen counter (east)'), south = fix('Kitchen counter (south)');
  Object.assign(east, { x: east.x - I, z: east.z + I });
  trim(east, 0); trim(east, 5);
  south.z -= I;
  trim(south, 1);
  const shower = fix('Shower (bath 1)');
  Object.assign(shower, { x: shower.x + I, z: shower.z - I });
  fix('Toilet (bath 1)').z -= I;
  for (const st of v.stairs) if (st.z1 === 232.875) st.z1 -= I;
  for (const id of ['Plumbing chase (living)', 'Plumbing chase (kitchen)']) fix(id).notes += ' Only the foam runs behind it, without strips or drywall, so the pipe stays on the warm side.';
  return v;
}
