// Which way the plans face. The config files describe everything in PLAN directions
// (north = top of the drawing). Everything the viewer shows (wall names, notes, the
// compass) is turned into true directions using this.
//
// ⚠ Not known yet: set this once we know which way the top of the floor plan faces
// on the site ('north', 'east', 'south' or 'west').
export default {
  planNorthIs: 'north',
};
