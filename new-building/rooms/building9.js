import { gutters9 } from './gutters9.js';
import v6 from './building6.js';
import { bankSteps } from './grading.js';
import { siteLandscape } from './landscape.js';
import { raiseFloor } from './crawl9.js';
import { heat9 } from './heat9.js';
import { insulateRoof } from './roofFoam.js';
import { flight } from './crawlShared.js';
import { wrapOutside, insulationView, OUT_STONE } from './exteriorFoam.js';

// ============================================================================
//  3088 DELPS — VERSION 9: designed for the site. The existing block cottage sits in
//  hardwood forest below a mountain ridge (Lehigh Valley, Pennsylvania): real snow, a lot
//  of falling leaves, damp shade and summer insects. Version 6's floor plans (the most
//  worked-out layout) under an exterior suited to that:
//  • a steeper 8-in-12 gable roof in black standing-seam metal, which sheds snow and
//    leaves, has no valleys to clog, and matches the simple gable of the garage behind;
//  • grey stacked stone veneer on the block from the ground up to the top of the front porch
//    roof (10′-6″), all the way round, under a slim stone cap, and mid grey vertical metal
//    siding above, on the second floor and gables; a black roof, black windows and fascia,
//    cedar soffits and posts;
//  • 2′ overhangs with warm cedar soffits;
//  • a covered front porch the full length of the south side, 6′ deep on cedar posts, keeping
//    snow off both entry doors; a sloped canopy over the north door;
//  • the first floor raised 37″ over the existing slab on a post-and-beam floor, for a crawl
//    space 30″ clear with every drain in it (rooms/crawl9.js); the porch is
//    paved, one step above the raised ground;
//  • the screened patio upstairs (worth having in the woods) kept from version 6.
//  Inches, plan directions, as in building.js.
// ============================================================================

// The house, on whatever floor it is given (version 12 is this house on its existing slab):
//  floor(v, { veneer, roofAt }): sets the first floor and the ground up;
//  heat(v, { veneer, coverColor }): the heating, cooling and hot water;
//  porchTop: the porch's paving, from the finished floor; porchNote, stoopNote: about it;
//  bareBlock: the first floor's block left bare outside: no stone, foam or furring;
//  rafters: { depth, roofDepth, ceilingNote }: other rafters, with batts only (no foam under them)
//  pitch: the main roof's rise per inch; eaves: its overhang north and south; porchEave: how far the front porch's roof reaches past
//    the outside of its posts (the posts and the porch floor stay where they are)
export function siteHouse({ floor, heat, porchTop: PF, porchNote, stoopNote, bareBlock = false, rafters = null, pitch = 8 / 12, eaves = 24, porchEave = 2 }) {
const OUT = bareBlock ? 0 : OUT_STONE;
const v9 = structuredClone(v6);
v9.id = 'building-v9';
v9.name = '3088 Delps · Version 9';
v9.versionLabel = 'Version 9<br><small>Mountain modern · site design</small>';
v9.style = { ...v9.style, exterior: 'Mountain modern' };

const D = 240.5, EXTU = 6.5, PITCH = pitch, ROOF_DEPTH = rafters?.roofDepth ?? 13.5;
const PORCH = 72; // front porch depth, 6′-0″: its floor, and its roof unless that reaches further past the posts
const PORCH_ROOF = PORCH - 2 + porchEave;
Object.assign(v9.palette, {
  siding: '#868b8f', // above the stone, the second floor and gables: mid grey vertical metal siding
  cmuClad: '#6b6e70', // (the block behind the stone)
  roofMetal: '#1e1f21', // black standing seam
  fascia: '#1d1f1e',
  soffit: '#b98654', // cedar
  roofUnder: '#b98654',
  // grey stacked stone from the ground up to the top of the front porch roof (set below), under
  // a slim stone cap
  wainscot: { height: 124, cap: 2, depth: 2, tint: '#c9ced3', capColor: '#9fa3a6' },
});
v9.surfaces = { ...v9.surfaces, siding: ['metalSidingLight'], masonry: ['stoneVeneerV9'] };

// steeper roof: the vaulted ceilings still meet the walls at 9′-0″ upstairs
const U = v9.upper;
U.roofDepth = ROOF_DEPTH; // 2×10 rafters measured straight down on the steeper slope
Object.assign(v9.roof, {
  pitch: PITCH,
  plate: U.floor + U.height + ROOF_DEPTH - PITCH * EXTU,
  overhang: eaves, rake: 18, fascia: 8,
  notes: `Gable roof, ${+(PITCH * 12).toFixed(1)}-in-12, black standing-seam metal: sheds snow and leaves, no valleys. ${eaves / 12}′ eaves and 1′-6″ rakes with cedar soffits. ⚠ Snow load for the site to be confirmed; 6″ gutters with guards on both eaves.`,
});
U.ceilingNotes = `Vaulted: 9′-0″ at the north and south walls, rising with the ${+(PITCH * 12).toFixed(1)}-in-12 roof to about ${PITCH === 0.5 ? '13′-9″' : '15′-0″'} under the ridge.`;
if (rafters) {
  v9.roof.rafterDepth = rafters.depth;
  U.ceilingNotes += ` ${rafters.ceilingNote}`;
} else insulateRoof(v9);
v9.roof.ladder = 24; // ladder framing at the gable ends: 2×4s at 24″ out to the outside rafters

// covered front porch along the south side, and a canopy over the north door
const awnings = v9.fixtures.filter((f) => f.kind === 'awning');
const south = awnings.find((f) => f.facing === 'south'), north = awnings.find((f) => f.facing === 'north');
Object.assign(south, {
  id: 'Front porch', type: 'Covered front porch', x: 12, width: 456, depth: PORCH_ROOF, postInset: porchEave, bottom: 100, thickness: 8, slope: 3 / 12,
  posts: true, postBase: PF, postSpacing: 152, // (down to the porch floor; four posts, none over the sewer at 20′-0″ or in front of a door)
   postSize: 7.5, postColor: '#9a6f45', slats: '#b98654', materials: ['porchRoof'],
  notes: 'Covered porch the length of the south side, 6′-0″ deep, its roof sloped 3-in-12 to shed snow and leaves, on four 8×8 cedar posts about 12′-5″ apart; cedar ceiling with LED downlights; stone-paved floor. Keeps both entry doors (D3 and D4) out of the weather. ⚠ Footings for the posts and the ledger on the block to be engineered.',
});
Object.assign(north, { slope: 3 / 12, bottom: 96, rodTop: 134, slats: '#b98654' });
// the stone runs up to the top of the porch roof where it meets the south wall (10′-6″ above
// the floor), all the way round; its cap finishes there
v9.palette.wainscot.height = south.bottom + south.thickness + south.slope * south.depth - v9.palette.wainscot.cap;
if (bareBlock) {
  delete v9.palette.wainscot;
  delete v9.palette.cmuClad;
  v9.surfaces.masonry = ['cmuBare'];
}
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

// the first floor: raised over the crawl space in this version (after everything placed from the old floor)
floor(v9, { veneer: OUT, roofAt: (z) => v9.roof.plate + PITCH * Math.min(z, D - z) });

// rigid insulation outside the block, behind the stone; the front porch moves out with the
// stone's face, so it stays 6′-0″ deep
if (!bareBlock) wrapOutside(v9, { high: OUT });
v9.insulationView = bareBlock ? { view: insulationView({}, [0, 0], {}).view } : insulationView({ coat: 38, foam1: 86, foam2: 146, strips: 190, board: 268, face: 356 }, [104, 308], { coat: 122, foam1: 142, foam2: 164, strips: 186, board: 246, face: 276 });
south.depth = PORCH_ROOF;
const DF = D + OUT;

// the porch floor, a step below the door sills and one above the ground; the same at the
// north door; where the ground is raised, stone steps down the bank to the drive
v9.stoneSteps = [
  ...(v9.stoneSteps || []),
  { id: 'Front porch floor', type: 'Paved porch', materials: ['pavedPorch'], box: [12, DF, 468, DF + PORCH], top: PF,
    notes: porchNote },
  { id: 'North stoop', type: 'Paved stoop', materials: ['pavedPorch'], box: [300.5, -42, 360.5, -OUT], top: PF, notes: stoopNote },
];
v9.handrails = [];
v9.guards = []; // (no railings: nothing here is more than 8″ above the ground)
if (v9.grading) {
  bankSteps(v9, 'West steps', 'w', 280.5, 48);
  bankSteps(v9, 'North steps', 'n', 330.5, 48);
}

// 6″ gutters with guards on the main roof's two eaves, falling east, and their downspouts
gutters9(v9);

// landscaping for the site (rooms/landscape.js), with the porch
v9.environment = siteLandscape({ porch: true, porchDepth: PORCH_ROOF + OUT, trees: false, bank: v9.grading }); // (no trees: an open site)

// heating, cooling and hot water
heat(v9, { veneer: OUT, coverColor: '#77787a' });
return v9;
}

export default siteHouse({
  floor: raiseFloor, heat: heat9, porchTop: -7, // (7″ below the sills; the ground comes up to 12″ below the subfloor)
  porchNote: 'The covered porch\'s floor, 38′ × 6′-0″, 7″ below the door sills and one step (about 7½″) above the ground along the front. Stone pavers on compacted gravel: they lift out if the sewer, which runs under it at 20′-0″, ever has to be dug up.',
  stoopNote: 'At the north door, 5′-0″ × 3′-0″, 7″ below the sill and one step above the ground.',
});
