import v6 from './building6.js';
import { siteLandscape } from './landscape.js';

// ============================================================================
//  3088 DELPS — VERSION 7. Version 6's layout (rooms/building6.js), inside and out,
//  with a different exterior style to try out: PACIFIC NORTHWEST.
//  • natural cedar vertical siding on the second floor and the screened patio;
//  • the block walls of the first floor clad in charcoal-stained vertical wood siding;
//  • a dark standing-seam metal roof with deep overhangs (2′-6″ at the eaves, 2′ at the
//    gables), open eaves showing the cedar underside of the roof and exposed rafter tails;
//  • heavy timber outlookers and knee braces under the gable overhangs;
//  • black fascia, window and door frames.
//  Inside it is the same as version 6. Inches, plan directions, as in building.js.
// ============================================================================

const v7 = structuredClone(v6);
v7.id = 'building-v7';
v7.name = '3088 Delps · Version 7';
v7.versionLabel = 'Version 7<br><small>Pacific Northwest</small>';
v7.style = { ...v7.style, exterior: 'Pacific Northwest' };

Object.assign(v7.palette, {
  siding: '#9c6438', // natural cedar, clear stain
  sidingPhoto: 'cedar', // (photo material: real cedar boards, toned to the stain)
  sidingTint: '#d2b4a0',
  cmuClad: '#34383c', // charcoal-stained vertical siding over the block (first floor)
  roofMetal: '#3b3e42', // dark charcoal standing-seam metal
  fascia: '#1f2123',
  roofUnder: '#b27c4c', // cedar boards under the open eaves
  timber: '#7d5131', // heavy timber brackets and rafter tails
});
Object.assign(v7.roof, {
  overhang: 30, rake: 24, fascia: 8,
  timbers: true,
  braceFrom: v6.upper.height + 2, // knee braces start above the second floor's windows and screens (just over the wall top)
  notes: 'Pacific Northwest style: dark standing-seam metal, 5-in-12, deep overhangs (2′-6″ eaves, 2′ rakes), open eaves with cedar boards and exposed rafter tails, timber outlookers and knee braces at the gables. ⚠ Timber sizes to be engineered.',
});
v7.surfaces = { ...v7.surfaces, siding: ['cedarSiding'], masonry: ['cmuClad'] };
for (const w of v7.walls) if (w.exterior) w.notes = `${w.notes ? w.notes + ' ' : ''}Clad in charcoal-stained vertical wood siding (version 7).`;

// awnings with a top sloped 3-in-12 down away from the wall so leaves and twigs slide off,
// and a level underside at 8′-0″ (a wedge, about 18½″ deep at the wall and 8″ at the front);
// tie rods up to the second floor wall
for (const f of v7.fixtures) if (f.kind === 'awning') {
  Object.assign(f, { slope: 3 / 12, bottom: 96, rodTop: 134 });
  f.notes = 'Top sloped 3-in-12 down away from the wall so leaves and twigs slide off, underside level at 8′-0″ above the floor (version 7): a wedge about 18½″ deep at the wall and 8″ at the front edge, 3′-6″ out. Black steel, cedar slat soffit with LED downlights, tie rods to the wall. ⚠ Fixing to be engineered.';
}

// a 3′ stone wainscot round the base of the first floor (from the ground, 4″ below the floor,
// to 2′-9″ above it) under a 3″ stone cap, so the cap's top is level with the storefront sill
v7.palette.wainscot = { height: 33, cap: 3, depth: 2.5, color: '#7d7b76', capColor: '#9b9893' };

// bedroom 3 (second floor, east end): a second, larger window in the east wall, 5′-0″ ×
// 6′-0″, south of the existing one (which moves a little north to make room)
const east = v7.upper.walls.find((w) => w.id === 'East wall (2nd floor)');
east.openings = [
  { id: 'U6', type: 'window', at: 16, width: 48, bottom: 24, height: 72, notes: 'Bedroom 3.' },
  { id: 'U11', type: 'window', at: 76, width: 60, bottom: 24, height: 72, notes: 'Bedroom 3: the larger east window, 5′-0″ × 6′-0″ (version 7).' },
];
const br3 = v7.upper.rooms.find((r) => r.name === 'Bedroom 3');
br3.notes = br3.notes.replace('U6 to the east', 'U6 and the larger U11 to the east');

// landscaping for the site, as version 9 (no front porch: beds and a walk along the south wall)
v7.environment = siteLandscape({ porch: false });

export default v7;
