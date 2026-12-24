// Roof insulation (versions 9, 10 and 11): the R-30 batts between the 2×10 rafters, with their
// 1″ vent gap, plus 3½″ of rigid foam (about R-20) under the rafters, then 1×3 strapping and
// the drywall: about R-50. The foam and strapping are 4¼″ thick, square to the slope, so the
// walls and the roof go up by that much, measured plumb, and the ceilings stay where they were.
export const ROOF_FOAM = { layers: [1.5, 2], depth: 3.5, strap: 0.75 };

// how far the roof goes up, plumb, for a roof of this pitch
export const roofRaise = (pitch) => Math.ceil((ROOF_FOAM.depth + ROOF_FOAM.strap) * Math.hypot(1, pitch) * 8) / 8;

export function insulateRoof(v) {
  const raise = roofRaise(v.roof.pitch);
  v.roof.plate += raise;
  v.upper.roofDepth += raise;
  // a split gable: the upper slope goes up as much again, so its deeper ceiling doesn't come
  // down over the clerestory windows
  if (v.roof.split) v.roof.split.step += raise;
  v.roof.foam = { ...ROOF_FOAM, raise };
  v.upper.ceilingNotes = `${v.upper.ceilingNotes || ''} Behind the drywall: 1×3 strapping and 3½″ of rigid foam under the rafters (about R-20), under R-30 batts between them: about R-50. Lights are thin surface discs on shallow boxes, so nothing cuts the foam.`.trim();
}
