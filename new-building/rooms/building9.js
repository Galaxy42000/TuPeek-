import v6 from './building6.js';
import { siteLandscape } from './landscape.js';

// ============================================================================
//  3088 DELPS — VERSION 9: designed for the site. The existing block cottage sits in
//  hardwood forest below a mountain ridge (Lehigh Valley, Pennsylvania): real snow, a lot
//  of falling leaves, damp shade and summer insects. Version 6's floor plans (the most
//  worked-out layout) under an exterior suited to that:
//  • a steeper 8-in-12 gable roof in black standing-seam metal, which sheds snow and
//    leaves, has no valleys to clog, and matches the simple gable of the garage behind;
//  • taupe-brown board-and-batten on the first floor (furred out over the block), carried
//    up the second-floor walls to the top of the front porch roof, and natural cedar
//    vertical boards above, on the second floor and gables; a black roof, black windows
//    and fascia, cedar soffits and posts;
//  • a tan brick wainscot about 2′-7″ high round the base, under a cast stone cap, to take splash and
//    wet leaves at grade;
//  • 2′ overhangs with warm cedar soffits;
//  • a covered front porch the full length of the south side, 6′ deep on cedar posts set on
//    tan brick piers, over a concrete slab, keeping snow off both entry doors; a sloped canopy over the north door;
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
  siding: '#9c6a42', // upper floor and gables: natural wood (cedar) vertical boards
  sidingPhoto: 'cedar', // (photo material: real cedar boards, toned a little browner)
  sidingTint: '#b9a291',
  cmuClad: '#6b5c4f', // first floor: taupe-brown board-and-batten over the block (and up to the porch roof)
  roofMetal: '#1e1f21', // black standing seam
  fascia: '#1d1f1e',
  soffit: '#b98654', // cedar
  roofUnder: '#b98654',
  wainscot: { kind: 'brick', height: 27, cap: 3, depth: 4, color: '#b39673', mortar: '#d9d0c1', capColor: '#cdc4b3' }, // tan brick, 2′-3″ above the floor (about 2′-7″ from the ground), cast stone cap
});
v9.surfaces = { ...v9.surfaces, siding: ['boardBatten'], masonry: ['boardBattenGrey'] };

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
  piers: { size: 16, height: 30, cap: 2, color: '#b39673', mortar: '#d9d0c1', capColor: '#cdc4b3' },
  notes: 'Covered porch the length of the south side, 6′-0″ deep, its roof sloped 3-in-12 to shed snow and leaves, on 8×8 cedar posts standing on 16″ square tan brick piers 2′-6″ high (cast stone caps, matching the brick wainscot); cedar ceiling with LED downlights; concrete slab floor. Keeps both entry doors (D3 and D4) out of the weather. ⚠ Footings for the piers and the ledger on the block to be engineered.',
});
Object.assign(north, { slope: 3 / 12, bottom: 96, rodTop: 134, slats: '#b98654' });
// the first floor's dark grey siding carries up the second-floor walls to the top of the
// porch roof where it meets the south wall (10′-6″ above the floor), all the way round
U.palette = { ...(U.palette || {}), upperBand: { height: south.bottom + south.thickness + south.slope * south.depth - U.floor } };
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

v9.stoneSteps = [
  ...(v9.stoneSteps || []),
  { id: 'Porch slab', material: 'concrete', type: 'Concrete porch slab', box: [12, D, 468, D + PORCH], top: -0.5, materials: ['porchSlab'], notes: 'Under the front porch, sloped ⅛″ per foot away from the house.' },
];

// landscaping for the site (rooms/landscape.js), with the porch
v9.environment = siteLandscape({ porch: true, porchDepth: PORCH, trees: false }); // (no trees: an open site)

export default v9;
