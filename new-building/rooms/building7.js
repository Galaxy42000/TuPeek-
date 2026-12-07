import v6 from './building6.js';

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
  cmuClad: '#34383c', // charcoal-stained vertical siding over the block (first floor)
  roofMetal: '#3b3e42', // dark charcoal standing-seam metal
  fascia: '#1f2123',
  roofUnder: '#b27c4c', // cedar boards under the open eaves
  timber: '#7d5131', // heavy timber brackets and rafter tails
});
Object.assign(v7.roof, {
  overhang: 30, rake: 24, fascia: 8,
  timbers: true,
  notes: 'Pacific Northwest style: dark standing-seam metal, 5-in-12, deep overhangs (2′-6″ eaves, 2′ rakes), open eaves with cedar boards and exposed rafter tails, timber outlookers and knee braces at the gables. ⚠ Timber sizes to be engineered.',
});
v7.surfaces = { ...v7.surfaces, siding: ['cedarSiding'], masonry: ['cmuClad'] };
for (const w of v7.walls) if (w.exterior) w.notes = `${w.notes ? w.notes + ' ' : ''}Clad in charcoal-stained vertical wood siding (version 7).`;

// awnings sloped 3-in-12 down away from the wall so leaves and twigs slide off: raised so
// the front edge still clears 7′-9″, tie rods up to the second floor wall
for (const f of v7.fixtures) if (f.kind === 'awning') {
  Object.assign(f, { slope: 3 / 12, bottom: 104, rodTop: 134 });
  f.notes = 'Sloped 3-in-12 down away from the wall so leaves and twigs slide off (version 7): 8′-8″ above the floor at the wall, about 7′-9″ at the front edge, 3′-6″ deep. Black steel, cedar slat soffit with LED downlights, tie rods to the wall. ⚠ Fixing to be engineered.';
}

export default v7;
