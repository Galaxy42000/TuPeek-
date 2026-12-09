import v6 from './building6.js';
import { siteLandscape } from './landscape.js';

// ============================================================================
//  3088 DELPS — VERSION 9: designed for the site. The existing block cottage sits in
//  hardwood forest below a mountain ridge (Lehigh Valley, Pennsylvania): real snow, a lot
//  of falling leaves, damp shade and summer insects. Version 6's floor plans (the most
//  worked-out layout) under an exterior suited to that:
//  • a steeper 8-in-12 gable roof in black standing-seam metal, which sheds snow and
//    leaves, has no valleys to clog, and matches the simple gable of the garage behind;
//  • grey stacked stone veneer on the block from the ground up to the top of the front porch
//    roof (10′-6″), all the way round, under a slim stone cap, and light grey vertical metal
//    siding above, on the second floor and gables; a black roof, black windows and fascia,
//    cedar soffits and posts;
//  • 2′ overhangs with warm cedar soffits;
//  • a covered front porch the full length of the south side, 6′ deep on cedar posts over a
//    concrete slab, keeping snow off both entry doors; a sloped canopy over the north door;
//  • the screened patio upstairs (worth having in the woods) kept from version 6.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v9 = structuredClone(v6);
v9.id = 'building-v9';
v9.name = '3088 Delps · Version 9';
v9.versionLabel = 'Version 9<br><small>Mountain modern · site design</small>';
v9.style = { ...v9.style, exterior: 'Mountain modern' };

const D = 240.5, EXTU = 6.5, PITCH = 8 / 12, ROOF_DEPTH = 13.5;
const PORCH = 72; // front porch (roof and slab) depth, 6′-0″
Object.assign(v9.palette, {
  siding: '#9ea3a7', // above the stone, the second floor and gables: light grey vertical metal siding
  cmuClad: '#6b6e70', // (the block behind the stone)
  roofMetal: '#1e1f21', // black standing seam
  fascia: '#1d1f1e',
  soffit: '#b98654', // cedar
  roofUnder: '#b98654',
  // grey stacked stone from the ground up to the top of the front porch roof (set below), under
  // a slim stone cap
  wainscot: { height: 124, cap: 2, depth: 3, tint: '#c9ced3', capColor: '#9fa3a6' },
});
v9.surfaces = { ...v9.surfaces, siding: ['metalSidingLight'], masonry: ['stoneVeneerV9'] };

// steeper roof: the vaulted ceilings still meet the walls at 9′-0″ upstairs
const U = v9.upper;
U.roofDepth = ROOF_DEPTH; // 2×10 rafters measured straight down on the steeper slope
Object.assign(v9.roof, {
  pitch: PITCH,
  plate: U.floor + U.height + ROOF_DEPTH - PITCH * EXTU,
  overhang: 24, rake: 18, fascia: 8,
  notes: 'Gable roof, 8-in-12, black standing-seam metal: sheds snow and leaves, no valleys. 2′ eaves and 1′-6″ rakes with cedar soffits. ⚠ Snow load for the site to be confirmed; gutters with leaf guards.',
});
U.ceilingNotes = 'Vaulted: 9′-0″ at the north and south walls, rising with the 8-in-12 roof to about 15′-0″ under the ridge.';

// covered front porch along the south side, and a canopy over the north door
const awnings = v9.fixtures.filter((f) => f.kind === 'awning');
const south = awnings.find((f) => f.facing === 'south'), north = awnings.find((f) => f.facing === 'north');
Object.assign(south, {
  id: 'Front porch', type: 'Covered front porch', x: 12, width: 456, depth: PORCH, bottom: 100, thickness: 8, slope: 3 / 12,
  posts: true, postBase: -0.5, postSpacing: 108, postSize: 7.5, postColor: '#9a6f45', slats: '#b98654', materials: ['porchRoof'],
  notes: 'Covered porch the length of the south side, 6′-0″ deep, its roof sloped 3-in-12 to shed snow and leaves, on 8×8 cedar posts down to the slab; cedar ceiling with LED downlights; concrete slab floor. Keeps both entry doors (D3 and D4) out of the weather. ⚠ Footings for the posts and the ledger on the block to be engineered.',
});
Object.assign(north, { slope: 3 / 12, bottom: 96, rodTop: 134, slats: '#b98654' });
// the stone runs up to the top of the porch roof where it meets the south wall (10′-6″ above
// the floor), all the way round; its cap finishes there
v9.palette.wainscot.height = south.bottom + south.thickness + south.slope * south.depth - v9.palette.wainscot.cap;
// two triangular screened windows in the west gable, over the patio's screens: one under
// each slope of the roof, either side of a post under the ridge, from 4″ over the top of the
// wall (9′-0″) to 6″ under the roof
{
  const west = U.walls.find((w) => w.id === 'Patio west side');
  const L = west.z1 - west.z0, c = L / 2, post = 5.5, y0 = U.height + 4, inset = 6;
  const top = (u) => U.height + PITCH * Math.min(u, L - u); // the wall's top under the roof
  const u0 = (y0 + inset - U.height) / PITCH, u1 = c - post / 2, h = top(u1) - inset - y0;
  const notes = 'Triangular screened window in the gable over the screened patio, under the roof slope; insect screen in a black aluminium frame.';
  west.openings.push(
    { id: 'Patio west gable screen 1', type: 'screen', at: u0, width: u1 - u0, bottom: y0, height: h, shape: [[0, 0], [u1 - u0, 0], [u1 - u0, h]], materials: ['screen'], notes },
    { id: 'Patio west gable screen 2', type: 'screen', at: c + post / 2, width: u1 - u0, bottom: y0, height: h, shape: [[0, 0], [u1 - u0, 0], [0, h]], materials: ['screen'], notes },
  );
}

// bedroom 3 (second floor, east end): a second east window the same size as U6, south of
// it, clear of the wardrobe (U6 moves 42″ north to make room)
{
  const east = U.walls.find((w) => w.id === 'East wall (2nd floor)');
  east.openings = [
    { ...east.openings.find((o) => o.id === 'U6'), at: 8 },
    { id: 'U11', type: 'window', at: 66, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3: second east window (version 9).' },
  ];
  const br3 = U.rooms.find((r) => r.name === 'Bedroom 3');
  if (br3.notes) br3.notes = br3.notes.replace('U6 to the east', 'U6 and U11 to the east');
}

v9.stoneSteps = [
  ...(v9.stoneSteps || []),
  { id: 'Porch slab', material: 'concrete', type: 'Concrete porch slab', box: [12, D, 468, D + PORCH], top: -0.5, materials: ['porchSlab'], notes: 'Under the front porch, sloped ⅛″ per foot away from the house.' },
];

// landscaping for the site (rooms/landscape.js), with the porch
v9.environment = siteLandscape({ porch: true, porchDepth: PORCH, trees: false }); // (no trees: an open site)

export default v9;
