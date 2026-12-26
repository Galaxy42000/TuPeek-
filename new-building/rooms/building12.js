import { siteHouse } from './building9.js';
import { onSlab } from './slab12.js';
import { heat12 } from './heat12.js';

// ============================================================================
//  3088 DELPS — VERSION 12: version 9's layout and exterior, kept on the existing slab:
//  • no crawl space: the first floor is the slab, with a thin plank floor on it, and the
//    8′ block walls stay with a short framed wall on top (rooms/slab12.js);
//  • no raised ground against the house: the existing ground, 4″ below the slab;
//  • the new drains and water lines in trenches cut through the slab (rooms/slab12.js);
//  • ductless mini-splits (rooms/heat12.js);
//  • the first floor's block left bare outside: no stone, foam or furring. The upstairs metal
//    siding comes down over the short framed wall to the top of the block, 8′ up;
//  • 2×12 rafters with R-30 batts between them and nothing under them but the drywall.
//  The number was used once before, for a layout that was removed.
//  Inches, plan directions, as in building.js.
// ============================================================================
const v12 = siteHouse({
  bareBlock: true,
  rafters: { depth: 11.25, roofDepth: 15.75, ceilingNote: 'Behind the drywall: R-30 batts, 9½″ thick, between 2×12 rafters, with a 1¾″ vent gap over them.' },
  floor: onSlab, heat: heat12, porchTop: -2.5,
  porchNote: 'The covered porch\'s floor, 38′ × 6′-0″, 2½″ below the door sills and just above the ground, falling away from the house. Stone pavers on compacted gravel: they lift out if the sewer, which runs under it at 20′-0″, ever has to be dug up.',
  stoopNote: 'At the north door, 5′-0″ × 3′-0″, 2½″ below the sill and just above the ground.',
});
v12.id = 'building-v12';
v12.name = '3088 Delps · Version 12';
v12.versionLabel = 'Version 12<br><small>Existing slab · bare block</small>';
v12.style = { ...v12.style, exterior: 'Bare block and metal siding' };
Object.assign(v12.roof, { batts: { depth: 9.5, name: 'R-30 batts' }, framing: ['roofFraming12'], battsMaterial: ['roofBatts12'] });

export default v12;
