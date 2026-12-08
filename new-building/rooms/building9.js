import v6 from './building6.js';
import { siteLandscape } from './landscape.js';

// ============================================================================
//  3088 DELPS — VERSION 9: designed for the site. The existing block cottage sits in
//  hardwood forest below a mountain ridge (Lehigh Valley, Pennsylvania): real snow, a lot
//  of falling leaves, damp shade and summer insects. Version 6's floor plans (the most
//  worked-out layout) under an exterior suited to that:
//  • a steeper 8-in-12 gable roof in dark bronze standing-seam metal, which sheds snow and
//    leaves, has no valleys to clog, and matches the simple gable of the garage behind;
//  • two-tone board-and-batten: deep moss green on the first floor (furred out over the
//    block), so the base settles into the trees and the stone, and a warm oat colour on the
//    second floor and gables, which lifts the house out of the shade and sets off the
//    bronze roof and cedar soffits and posts; black windows and fascia;
//  • a 2′ fieldstone wainscot round the base to take splash and wet leaves at grade;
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
Object.assign(v9.palette, {
  siding: '#c4b79c', // upper floor and gables: warm oat board-and-batten
  cmuClad: '#3e4a3d', // first floor: deep moss green board-and-batten over the block
  roofMetal: '#463e37', // dark bronze standing seam
  fascia: '#1d1f1e',
  soffit: '#b98654', // cedar
  roofUnder: '#b98654',
  wainscot: { height: 21, cap: 3, depth: 3, color: '#837a6e', capColor: '#8e877d' }, // fieldstone, 2′ from the ground
});
v9.surfaces = { ...v9.surfaces, siding: ['boardBatten'], masonry: ['boardBattenMoss'] };

// steeper roof: the vaulted ceilings still meet the walls at 9′-0″ upstairs
const U = v9.upper;
U.roofDepth = ROOF_DEPTH; // 2×10 rafters measured straight down on the steeper slope
Object.assign(v9.roof, {
  pitch: PITCH,
  plate: U.floor + U.height + ROOF_DEPTH - PITCH * EXTU,
  overhang: 24, rake: 18, fascia: 8,
  notes: 'Gable roof, 8-in-12, dark bronze standing-seam metal: sheds snow and leaves, no valleys. 2′ eaves and 1′-6″ rakes with cedar soffits. ⚠ Snow load for the site to be confirmed; gutters with leaf guards.',
});
U.ceilingNotes = 'Vaulted: 9′-0″ at the north and south walls, rising with the 8-in-12 roof to about 15′-0″ under the ridge.';

// covered front porch along the south side, and a canopy over the north door
const awnings = v9.fixtures.filter((f) => f.kind === 'awning');
const south = awnings.find((f) => f.facing === 'south'), north = awnings.find((f) => f.facing === 'north');
Object.assign(south, {
  id: 'Front porch', type: 'Covered front porch', x: 12, width: 456, depth: 72, bottom: 100, thickness: 8, slope: 3 / 12,
  posts: true, postBase: -0.5, postSpacing: 108, postSize: 7.5, postColor: '#9a6f45', slats: '#b98654', materials: ['porchRoof'],
  notes: 'Covered porch the length of the south side, 6′-0″ deep, its roof sloped 3-in-12 to shed snow and leaves, on 8×8 cedar posts; cedar ceiling with LED downlights; concrete slab floor. Keeps both entry doors (D3 and D4) out of the weather. ⚠ Footings for the posts and the ledger on the block to be engineered.',
});
Object.assign(north, { slope: 3 / 12, bottom: 96, rodTop: 134, slats: '#b98654' });
v9.stoneSteps = [
  ...(v9.stoneSteps || []),
  { id: 'Porch slab', material: 'concrete', type: 'Concrete porch slab', box: [12, D, 468, D + 72], top: -0.5, materials: ['porchSlab'], notes: 'Under the front porch, sloped ⅛″ per foot away from the house.' },
];

// landscaping for the site (rooms/landscape.js), with the porch
v9.environment = siteLandscape({ porch: true });

export default v9;
