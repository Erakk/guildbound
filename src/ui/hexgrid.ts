// The world map's hexagon grid (pointy-top tiles): where each area's tile stands, and which tile a point
// of the map falls in. Pure geometry, so that the Map can tell which area was clicked from where the
// pointer is, not from what happens to be painted under it.

/** The distance between the centres of neighbouring tiles in a row (HX), and between rows (HY). */
export const HX = 121.24;
export const HY = 105;

/** The centre of the tile at axial (q, r), in map units. */
export function hexCentre(q: number, r: number): { x: number; y: number } {
  return { x: HX * (q + r / 2), y: HY * r };
}

/**
 * The tile a point of the map falls in: the one whose centre is nearest. Every spot of a hexagon counts,
 * and the thin gaps between the drawn tiles belong to the nearer tile.
 */
export function hexAt(x: number, y: number): { q: number; r: number } {
  const rf = y / HY;
  const qf = x / HX - rf / 2;
  const sf = -qf - rf;
  let q = Math.round(qf);
  let r = Math.round(rf);
  const s = Math.round(sf);
  const dq = Math.abs(q - qf);
  const dr = Math.abs(r - rf);
  const ds = Math.abs(s - sf);
  // The three rounded coordinates must add up to nothing: the one that was rounded furthest gives way.
  if (dq > dr && dq > ds) q = -r - s;
  else if (dr > ds) r = -q - s;
  return { q: q + 0, r: r + 0 };
}
