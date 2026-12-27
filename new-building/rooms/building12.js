import { siteHouse } from './building9.js';
import { onSlab } from './slab12.js';
import { heat12 } from './heat12.js';
import { lineInside } from './insideFoam.js';

// ============================================================================
//  3088 DELPS — VERSION 12: version 9's layout and exterior, kept on the existing slab:
//  • no crawl space: the first floor is the slab, with a thin plank floor on it, and the
//    8′ block walls stay with a short framed wall on top (rooms/slab12.js);
//  • no raised ground against the house: the existing ground, 4″ below the slab;
//  • the new drains out through the south wall and collected outside it, to cut as little of the
//    slab as possible (rooms/slab12.js);
//  • ductless mini-splits (rooms/heat12.js);
//  • the first floor's block left bare outside: no stone, foam or furring; it is
//    insulated inside instead, with 2″ of foam behind the drywall (rooms/insideFoam.js). The upstairs
//    siding (vertical board and batten vinyl) comes down over the short framed wall to the top of the block, 8′ up;
//  • one large bedroom upstairs in place of bedrooms 2 and 3 (a two-bedroom house), and pine
//    ceilings on both porches;
//  • a stock wood railing with black metal balusters on the stair, not glass;
//  • a 6-in-12 roof with 3′ overhangs north and south, and the front porch's roof 2′ out past its posts;
//  • 2×12 rafters with R-30 batts between them and nothing under them but the drywall.
//  The number was used once before, for a layout that was removed.
//  Inches, plan directions, as in building.js.
// ============================================================================
const v12 = siteHouse({
  bareBlock: true,
  pitch: 6 / 12, // (version 9's is 8-in-12)
  eaves: 36, // the roof reaches 3′ past the north and south walls (version 9's: 2′)
  porchEave: 24, // the front porch's roof reaches 2′ past its posts
  rafters: { depth: 11.25, roofDepth: 15, ceilingNote: 'Behind the drywall: R-30 batts, 9½″ thick, between 2×12 rafters, with a 1¾″ vent gap over them.' },
  floor: onSlab, heat: heat12, porchTop: -2.5,
  porchNote: 'The covered porch\'s floor, 38′ × 6′-0″, 2½″ below the door sills and just above the ground, falling away from the house. Stone pavers on compacted gravel: they lift out if the sewer, which runs under it at 20′-0″, ever has to be dug up.',
  stoopNote: 'At the north door, 5′-0″ × 3′-0″, 2½″ below the sill and just above the ground.',
});
lineInside(v12);

// where the blueprint's cross sections cut it: along the ridge, and through the stair, a skylight
// and the bedroom's north window (js/sectionDrawing.js)
v12.sections = { ew: 120.25, ns: 280 };
// the skylights' openings at the size of the ones chosen (Velux FCM 2246: 22½″ × 46½″ inside the
// curb, the long way measured up the 6-in-12 slope)
v12.upper.skylights = v12.upper.skylights.map(([a, b, c, d]) => [(a + c) / 2 - 11.25, (b + d) / 2 - 20.8, (a + c) / 2 + 11.25, (b + d) / 2 + 20.8]);

// both porches' ceilings: tongue-and-groove pine (the posts, eaves and north canopy stay cedar)
{
  const PINE = '#dcb880', porch = v12.fixtures.find((f) => f.id === 'Front porch'), patio = v12.upper.roofCeilings.find((c) => c.id === 'Patio ceiling');
  v12.palette.porchCeiling = PINE;
  if (v12.upper.palette) v12.upper.palette.porchCeiling = PINE;
  Object.assign(porch, { boards: true, materials: ['porchRoof12'], notes: porch.notes.replace('cedar ceiling', 'tongue-and-groove pine ceiling').replace('6′-0″ deep, its roof', '6′-0″ deep to the outside of its posts, its roof 7′-10″ deep, reaching 2′-0″ past them, and') });
  Object.assign(patio, { materials: ['porchCeilingPine'], notes: 'Tongue-and-groove pine boards following the roof.' });
  const room = v12.upper.rooms.find((r) => r.name === 'Screened patio');
  room.notes = room.notes.replace('cedar ceiling', 'tongue-and-groove pine ceiling');
}

// a stock wood railing with metal balusters on the stair and round the stairwell, in place of
// the glass guards and the bare steel handrail
{
  const stair = v12.stairs[0], U = v12.upper;
  Object.assign(stair, { railStyle: 'baluster', materials: ['stairRailing12'], notes: stair.notes.replace('black steel stringers and handrail', 'black steel stringers, and a stock wood railing on the open side: handrail 36″ above the nosings, two ¾″ black metal balusters on each tread') });
  const common = { height: 42, style: 'baluster', materials: ['stairRailing12'] };
  U.guards = [
    { ...common, id: 'Stair guard (north)', from: [211.25, 189.25], to: [336, 189.25], posts: [{ at: 0 }, { at: 63 }, { at: 127, size: 4.5, off: 1.75 }], notes: 'Along the stairwell, 42″ high: wood handrail and bottom rail, painted newel posts bolted to the floor framing, and black metal balusters less than 4″ apart. The larger newel at the top of the stair takes both rails.' },
    { ...common, id: 'Stair guard (west)', from: [211.25, 189.25], to: [211.25, 234], posts: [{ at: 0, size: 3.5 }], notes: 'Across the west end of the stairwell, 42″ high, from the corner newel to a rosette on the south wall.' },
  ];
  const hall = U.rooms.find((r) => r.name === 'Hall');
  hall.notes = hall.notes.replace('(glass guard)', '(wood and metal railing)');
}

// upstairs: bedrooms 2 and 3 made one large bedroom, bed at the west end, a sitting area under
// the east windows. The door by the landing stays; the other one goes.
{
  const U = v12.upper, W0 = 220.5, room = U.rooms.find((r) => r.name === 'Bedroom 2'), old = U.rooms.find((r) => r.name === 'Bedroom 3');
  room.x1 = old.x1;
  room.views = { eye: { pos: [464, 66, 118], target: [250, 40, 62] } };
  room.notes = 'One large bedroom, 21′-1″ × 11′-11½″, where versions 6 and 9 have two: vaulted ceiling with two skylights, tall windows U1 and U2 to the north (egress) and U6 and U11 to the east, two built-in wardrobes, a sitting area at the east end, and a pocket door from the landing.';
  U.rooms = U.rooms.filter((r) => r !== old);
  U.walls = U.walls.filter((w) => w.id !== 'Bedroom 2 | bedroom 3 wall');
  for (const w of U.walls) for (const o of w.openings || []) {
    if (o.notes) o.notes = o.notes.replace(/Bedroom 3/, 'Bedroom 2').replace(' (version 9)', '');
  }
  // the patio's screens stop 7′-6″ up, about 4″ under the eave soffit (version 6's run up behind it),
  // which also leaves room for real headers over them
  // The patio's floor drains to the west on a layer that falls away from the house, so its pavers
  // finish 3¾″ over the floor indoors: a 5″ step up to the glass door's sill. The low walls go up
  // with it, 40″ from the floor's level, to stand 36″ over the pavers as a guard must.
  const patio = U.rooms.find((r) => r.name === 'Screened patio'), LIFT = 3.5; // (its tiles start ¼″ up)
  patio.raise = LIFT;
  patio.views.eye.pos[1] += LIFT;
  patio.notes = patio.notes.replace('above 36″ walls', 'above low walls, 36″ over the pavers,') + ' The pavers are 3¾″ higher than the hall floor, up a 5″ step at the glass door.';
  for (const f of U.fixtures) if (f.x < 140) f.raise = LIFT;
  for (const w of U.walls) for (const o of w.openings || []) {
    if (o.type === 'screen' && !o.shape) { o.bottom = 40; o.height = 50; w.notes = 'Screened: a 40″ wall, 36″ over the patio’s pavers (the guard), with insect screen above it, between posts, up to 7′-6″: about 4″ under the soffit.'; }
    if (o.id === 'U7') { o.bottom = 5; o.notes += ' ⚠ Up a 5″ step from the hall: its sill stands over the patio’s pavers, which are 3¾″ higher than the floor indoors.'; }
  }
  // the tall windows under the eaves stop there too (6″ shorter than version 9's, from the top)
  for (const w of U.walls) for (const o of w.openings || []) if (['U1', 'U2', 'U4', 'U9'].includes(o.id)) o.height = 90 - o.bottom;
  // U11 stands 5½″ further north than in version 9: clear of the post under the ridge beam, with
  // its own studs beside it (the 4½″ between it and U6 is two jack studs and a shared king stud)
  const u11 = U.walls.find((w) => w.id === 'East wall (2nd floor)').openings.find((o) => o.id === 'U11');
  u11.at = 60.5;
  u11.notes += ' Set clear of the post under the ridge beam, 4½″ from window U6.';
  const south = U.walls.find((w) => w.id === 'Rooms south wall (2nd floor)');
  south.openings = south.openings.filter((o) => o.id !== 'BR2 door');
  south.openings.find((o) => o.id === 'BR3 door').id = 'BR2 door';
  U.fixtures = U.fixtures.filter((f) => !/BR[23]/.test(f.id));
  U.fixtures.push(
    { id: 'Bed (BR2)', type: 'King bed', kind: 'bed', x: W0, z: 25, width: 76, depth: 80, facing: 'east', label: false },
    { id: 'Nightstand BR2 7', type: 'Nightstand', kind: 'nightstand', x: W0, z: 7.5, width: 16, depth: 18, facing: 'east', label: false },
    { id: 'Nightstand BR2 102', type: 'Nightstand', kind: 'nightstand', x: W0, z: 102.5, width: 16, depth: 18, facing: 'east', label: false },
    { id: 'Wardrobe (BR2, west)', type: 'Built-in wardrobe', kind: 'wardrobe', x: 244, z: 126, width: 100, depth: 24, facing: 'north', height: 96, label: false },
    { id: 'Wardrobe (BR2, east)', type: 'Built-in wardrobe', kind: 'wardrobe', x: 396, z: 126, width: 60, depth: 24, facing: 'north', height: 96, label: false },
    { id: 'Rug (BR2)', type: 'Area rug', kind: 'rug', x: 366, z: 28, width: 84, depth: 74, label: false },
    { id: 'Armchair 1 (BR2)', type: 'Armchair', kind: 'armchair', x: 428, z: 20, width: 30, depth: 32, facing: 'west', label: false },
    { id: 'Armchair 2 (BR2)', type: 'Armchair', kind: 'armchair', x: 428, z: 76, width: 30, depth: 32, facing: 'west', label: false },
    { id: 'Side table (BR2)', type: 'Side table', kind: 'coffeeTable', x: 432, z: 54, width: 18, depth: 18, facing: 'west', label: false },
  );
  U.rooms.find((r) => r.name === 'Hall').notes = U.rooms.find((r) => r.name === 'Hall').notes.replace('the bedrooms', 'the bedroom');
}
v12.insulationView.inside = [140, 285, 385]; // where the block, the foam and the strips stop along the north wall, to show each layer
v12.id = 'building-v12';
v12.name = '3088 Delps · Version 12';
v12.versionLabel = 'Version 12<br><small>Existing slab · bare block · 2 bedrooms</small>';
v12.style = { ...v12.style, exterior: 'Bare block, board and batten vinyl' };
// vertical board and batten vinyl siding in place of version 9's metal, the same grey
v12.palette.sidingStyle = 'boardBatten';
v12.surfaces = { ...v12.surfaces, siding: ['vinylBoardBatten'] };
for (const w of v12.upper.walls) if (w.materials?.includes('porchWall')) w.materials = w.materials.map((m) => (m === 'porchWall' ? 'porchWall12' : m));
Object.assign(v12.roof, { boxEnds: true, batts: { depth: 9.5, name: 'R-30 batts' }, framing: ['roofFraming12'], battsMaterial: ['roofBatts12'] });

export default v12;
