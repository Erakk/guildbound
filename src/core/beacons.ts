// The six beacons: authored goals for the far Marches.
//
// Past ring 4 the map is generated, and pushing it out one secured area at a time is a long road. In each
// of the six directions an old beacon stands at ring 6. Light it (come home from its area with every monster
// group beaten, in one trip) and that whole side of the Marches opens up: from then on scouts map any land in
// that direction that touches land already on the map, without waiting for the guild's hold on it.
// Each lit beacon pays a Champion Pack; all six, and the guild is in the history books.
//
// Where a beacon stands depends on the guild's world (data/world): it is the ring-6 area nearest the middle
// of its direction that any party can walk into.

import { REGIONS } from './data/world';
import type { ExpeditionReport, GameState, RegionDef } from './types';

export interface BeaconDef {
  id: string;
  name: string;
  /** The middle of its direction, in degrees on the map (0 = east, clockwise). */
  angle: number;
  /** Which way that is, in words. */
  side: string;
  lore: string;
}

export const BEACONS: BeaconDef[] = [
  { id: 'ember', name: 'The Ember Beacon', angle: 0, side: 'the east', lore: 'A brazier of black iron, cold since the fire-lands woke.' },
  { id: 'skyfire', name: 'The Skyfire', angle: -60, side: 'the north-east', lore: 'A dwarf-built lantern on a spur of rock, its glass still whole.' },
  { id: 'frostlamp', name: 'The Frost Lantern', angle: -120, side: 'the north-west', lore: 'Ice has grown over the lamp like a second glass.' },
  { id: 'tidelight', name: 'The Tidelight', angle: 180, side: 'the west', lore: 'The last light the old fleets saw before open water.' },
  { id: 'mirelamp', name: 'The Mire Lamp', angle: 120, side: 'the south-west', lore: 'It leans a little further into the bog every year.' },
  { id: 'barrowflame', name: 'The Barrow Flame', angle: 60, side: 'the south-east', lore: 'Lit once for a king\'s funeral, and never since.' },
];

export const BEACON_BY_ID: Record<string, BeaconDef> = Object.fromEntries(BEACONS.map((b) => [b.id, b]));
/** The ring the beacons stand in, and the ring their light reaches in to. */
export const BEACON_RING = 6;
export const BEACON_FROM_RING = 4;

/** Which way an area lies from Greyford, in degrees (0 = east, clockwise, as the map is drawn). */
function angleOf(r: { q: number; r: number }): number {
  return (Math.atan2(r.r * 0.866, r.q + r.r / 2) * 180) / Math.PI;
}

const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** The beacon whose direction an area lies in (every area past the near rings lies in one). */
export function beaconSide(r: RegionDef): BeaconDef {
  const a = angleOf(r);
  return BEACONS.reduce((best, b) => (apart(a, b.angle) < apart(a, best.angle) ? b : best));
}

/** Where each beacon stands in the world now in place: beacon id -> area id. */
export function beaconAreas(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const b of BEACONS) {
    const ring = REGIONS.filter((r) => r.ring === BEACON_RING && !r.requires && !r.siege && beaconSide(r) === b);
    const at = ring.sort((x, y) => apart(angleOf(x), b.angle) - apart(angleOf(y), b.angle) || x.id.localeCompare(y.id))[0];
    if (at) out[b.id] = at.id;
  }
  return out;
}

/** The beacon that stands in this area, if one does. */
export function beaconAt(regionId: string): BeaconDef | null {
  const hit = Object.entries(beaconAreas()).find(([, id]) => id === regionId);
  return hit ? BEACON_BY_ID[hit[0]] : null;
}

export function beaconLit(s: GameState, id: string): boolean {
  return (s.beacons ?? []).includes(id);
}

/** Does a lit beacon's light reach this area: it lies in a lit beacon's direction, from ring 4 out. */
export function inBeaconLight(s: GameState, r: RegionDef): boolean {
  return r.ring >= BEACON_FROM_RING && beaconLit(s, beaconSide(r).id);
}

/**
 * A trip came home. If it was to a beacon's area and beat every monster group there, the beacon is lit.
 * Returns the beacon lit just now, if any.
 */
export function lightBeacon(s: GameState, r: ExpeditionReport): BeaconDef | null {
  const b = beaconAt(r.regionId);
  if (!b || beaconLit(s, b.id) || r.outcome !== 'returned' || r.siege) return null;
  if (!(r.groupsTotal > 0 && r.groupsCleared >= r.groupsTotal)) return null;
  s.beacons = [...(s.beacons ?? []), b.id];
  s.packs.champion += 1;
  return b;
}
