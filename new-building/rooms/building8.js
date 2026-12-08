import v7 from './building7.js';

// ============================================================================
//  3088 DELPS — VERSION 8. Version 7 (rooms/building7.js: version 6's layout with the
//  Pacific Northwest exterior), with a split-gable roof:
//  • the north slope as before (5-in-12), overhanging the north wall by 4′-0″;
//  • the south slope, also 5-in-12, raised 2′-4″ at the ridge line so it steps up above
//    the north slope, overhanging the south wall by 4′-0″ and carrying on 3′-0″ north past
//    the ridge line, over the top of the north slope;
//  • in the step, a clerestory: an 18″ band of windows the whole length of the ridge.
//  The upstairs rooms south of the ridge line get taller vaulted ceilings (the south walls
//  rise 2′-4″ higher); the rooms north of it are unchanged.
//  Inches, plan directions, as in building.js.
// ============================================================================

const v8 = structuredClone(v7);
v8.id = 'building-v8';
v8.name = '3088 Delps · Version 8';
v8.versionLabel = 'Version 8<br><small>Pacific Northwest · clerestory</small>';

Object.assign(v8.roof, {
  overhang: 48, // 4′-0″ over the north and south walls
  split: { high: 'south', step: 28, lap: 36, glass: 18 }, // (lowered twice by 12″: the windows 18″ to fit under it)
  notes: 'Split gable with a clerestory (version 8): the north slope 5-in-12 to the ridge line; the south slope 5-in-12, raised so it steps 2′-4″ above the north slope at the ridge line and carries on 3′-0″ north over it; a continuous 18″ band of windows fills the step along the whole ridge. 4′-0″ overhangs north and south, 2′-0″ at the gables; dark standing-seam metal, open eaves with exposed rafter tails, timber outlookers and knee braces. ⚠ The beam under the clerestory wall, its posts and the 4′ cantilevers to be engineered.',
});
// the south slope's 4′ lap over the ridge and its raised eave make the roof taller: the
// knee braces still start above the second floor walls

// the first-floor awnings reach out as far as the 4′ roof overhang above them: 4′-0″ deep
// (the north one hangs off the north wall, so its plan position moves out with it)
for (const f of v8.fixtures) if (f.kind === 'awning' && !f.posts) {
  const depth = (f.facing === 'north' ? v8.roof.overhangNorth : v8.roof.overhangSouth) ?? v8.roof.overhang;
  f.depth = depth;
  if (f.facing === 'north') f.z = -f.depth;
  f.notes = f.notes.replace(/3′-6″ out|3′-6″ deep/, '4′-0″ deep') + ' Version 8: 4′-0″ deep, out to the roof overhang above.';
}
export default v8;
