import v1 from './building.js';
import v2 from './building2.js';

// Both versions side by side: version 1 where it is, version 2 built `gap` inches to its
// east (see `twin` in js/houseBuilder.js). Each gets a label on the ground in front.
export default {
  ...v1,
  id: 'both-versions',
  versionLabel: 'Version 1',
  twin: { config: v2, gap: 240 }, // 20′-0″ between the two
  // looking at both from the south-west
  views: { overview: { pos: [120, 560, 1180], target: [600, 60, 120] } },
};
