// Rigid insulation on the outside of the first floor's block walls (versions 9, 10 and 11):
// 3″ of foam against the block, ¾″ furring strips over it (a drainage gap), then the facing:
// thin stone veneer on cement board, or siding. Drawn by js/houseBuilder.js from
// palette.exteriorFoam. Inches.
import { D } from './crawlShared.js';
export const FOAM = { depth: 3, furring: 0.75, facing: 0.75 /* siding */, base: 6 /* the inspection strip over the ground */ };
const S = FOAM.depth + FOAM.furring;
export const OUT_SIDING = S + FOAM.facing; // 4½″: how far siding now stands out from the block
export const OUT_STONE = S + 2; // 5¾″: ½″ cement board and 1½″ of mortar and thin stone (palette.wainscot.depth: 2)

export const FOAM_NOTE = 'Insulated outside: 3″ of rigid foam in two layers with staggered, taped seams (about R-17: polyiso; XPS near and below the ground), over a waterproof, airtight coating on the block; vertical 1×4 furring at 16″ screwed through it into the block; the facing on that. The foam carries on down past the slab and up past both floors\' edges. ⚠ Screws through the foam to be engineered for the facing\'s weight.';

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
