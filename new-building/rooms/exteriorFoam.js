// Rigid insulation on the outside of the first floor's block walls (versions 9, 10 and 11):
// 3″ of foam against the block, ¾″ furring strips over it (a drainage gap), then the facing:
// thin stone veneer on cement board, or vertical siding on a second, level layer of strips. Drawn by js/houseBuilder.js from
// palette.exteriorFoam. Inches.
import { D } from './crawlShared.js';
export const FOAM = { depth: 3, furring: 0.75, facing: 0.75 /* siding */, base: 7.75 /* the inspection strip over the ground: the facing starts 2″ over the porch floors */ };
const S = FOAM.depth + FOAM.furring;
export const OUT_SIDING = S + FOAM.furring + FOAM.facing; // 5¼″: how far siding now stands out from the block
export const OUT_STONE = S + 2; // 5¾″: ½″ cement board and 1½″ of mortar and thin stone (palette.wainscot.depth: 2)

export const FOAM_NOTE = 'Insulated outside: 3″ of rigid foam in two layers with staggered, taped seams (about R-17: polyiso; XPS near and below the ground), over a waterproof, airtight coating on the block; vertical 1×4 furring at 16″ screwed through it into the block; level 1×4 strips at 24″ over those behind vertical siding; the facing on that. The foam carries on down past the slab and up past both floors\' edges. ⚠ Screws through the foam to be engineered for the facing\'s weight.';

// the Insulation views (js/insulationBuilder.js): where each layer of the north wall starts as it
// is peeled back from the west; and the piece of that wall shown pulled apart (from x to x,
// inches), with the same steps for it
const VIEW = { pos: [-175, 265, -430], target: [215, 52, 80] };
const close = ([a, b]) => ({ pos: [(a + b) / 2 - 180, 112, -385], target: [(a + b) / 2 - 4, 26, -20] });
export const insulationView = (peel, sample, steps) => ({ peel, sample, steps, view: VIEW, close: close(sample) });

// put the insulation on version `v` and move what hangs on the walls out to the new face.
// high: the face at the doors and windows; low: the face near the ground. The canopies keep
// their outside edges.
export function wrapOutside(v, { high, low = high }) {
  v.palette.exteriorFoam = { ...FOAM, out: high };
  for (const w of v.walls) if (w.exterior) w.notes = `${w.notes ? w.notes + ' ' : ''}${FOAM_NOTE}`;
  for (const f of v.fixtures) {
    if (f.kind === 'awning') { f.depth -= high; f.rodBack = high; if (f.facing === 'south') f.z = D + high; }
    else if (f.id === 'METER') f.x -= high;
    else if (f.id.startsWith('⌽')) { if (f.x < 0) f.x -= low; else f.z += low; }
  }
}
