// Living area of a version in square feet, measured the usual way: to the outside of the
// outside walls, the stair counted on both floors. Porches, patios and the space open to the
// room below are not living area.
const NOT_LIVING = /patio|porch|open above/i;

function living(level) {
  const rooms = level.rooms.filter((r) => !NOT_LIVING.test(r.name));
  const box = { x0: Math.min(...rooms.map((r) => r.x0)), z0: Math.min(...rooms.map((r) => r.z0)), x1: Math.max(...rooms.map((r) => r.x1)), z1: Math.max(...rooms.map((r) => r.z1)) };
  // out through the wall that stands against each side (up to 4″ off: version 12's lining)
  const wall = (side, far, a, b, from, to) => {
    const w = level.walls.filter((q) => Math.abs(q[side] - box[far]) < 4 && q[b] > box[from] + 12 && q[a] < box[to] - 12);
    return w.length ? w : null;
  };
  const W = wall('x1', 'x0', 'z0', 'z1', 'z0', 'z1'), E = wall('x0', 'x1', 'z0', 'z1', 'z0', 'z1');
  const N = wall('z1', 'z0', 'x0', 'x1', 'x0', 'x1'), S = wall('z0', 'z1', 'x0', 'x1', 'x0', 'x1');
  const x0 = W ? Math.min(...W.map((w) => w.x0)) : box.x0, x1 = E ? Math.max(...E.map((w) => w.x1)) : box.x1;
  const z0 = N ? Math.min(...N.map((w) => w.z0)) : box.z0, z1 = S ? Math.max(...S.map((w) => w.z1)) : box.z1;
  return { x0, z0, x1, z1, area: Math.round(((x1 - x0) * (z1 - z0)) / 144) };
}

export function livingArea(cfg) {
  const first = living(cfg), second = cfg.upper ? living(cfg.upper) : null;
  return { first, second, total: first.area + (second?.area ?? 0) };
}
