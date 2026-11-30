// The world map's hexagon grid: any spot of a tile's hexagon belongs to that tile.
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { REGIONS } from '../src/core/data/world';
import { hexAt, hexCentre, HX, HY } from '../src/ui/hexgrid';

/** The corners of a tile as the Map draws it (art/worldTiles, #hx), from its centre. */
const CORNERS = [[0, -66], [57.2, -33], [57.2, 33], [0, 66], [-57.2, 33], [-57.2, -33]];

describe('which tile a point of the map falls in', () => {
  it('the centre, every corner and every edge of an area\'s hexagon select that area', () => {
    for (const reg of REGIONS) {
      const c = hexCentre(reg.q, reg.r);
      expect(hexAt(c.x, c.y)).toEqual({ q: reg.q, r: reg.r });
      CORNERS.forEach(([x, y], i) => {
        // Just inside each corner of the drawn hexagon, and the middle of each of its edges.
        expect(hexAt(c.x + x * 0.98, c.y + y * 0.98), `${reg.id} corner ${i}`).toEqual({ q: reg.q, r: reg.r });
        const [nx, ny] = CORNERS[(i + 1) % 6];
        expect(hexAt(c.x + (x + nx) / 2, c.y + (y + ny) / 2), `${reg.id} edge ${i}`).toEqual({ q: reg.q, r: reg.r });
      });
    }
  });

  it('every point belongs to the tile whose centre is nearest', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 4000; i++) {
      const x = rng.range(-6 * HX, 6 * HX);
      const y = rng.range(-6 * HY, 6 * HY);
      const got = hexAt(x, y);
      let best = { q: 0, r: 0 };
      let bestD = Infinity;
      for (let q = got.q - 2; q <= got.q + 2; q++) {
        for (let r = got.r - 2; r <= got.r + 2; r++) {
          const c = hexCentre(q, r);
          const d = Math.hypot(c.x - x, c.y - y);
          if (d < bestD) { bestD = d; best = { q, r }; }
        }
      }
      expect(got, `${x.toFixed(1)}, ${y.toFixed(1)}`).toEqual(best);
    }
  });
});
