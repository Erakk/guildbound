// What the guild's standing choices add up to: its charter, its buildings' specialisations and the heroes
// posted to jobs in town. Two answers come out of here:
//
//   tripMods(state)   what a party takes along. It is worked out when the party leaves and kept with the
//                     trip (ActiveExpedition.mods), so a trip replays the same whatever changes in town.
//   the town numbers  how long building takes, what it costs, how fast wounds heal... asked when needed.
//
// Everything is a multiplier unless it says otherwise; sources multiply together.

import { charterDef } from './data/charters';
import { SPEC_BY_ID, SPEC_LEVEL, specsFor, type SpecDef } from './data/specs';
import { activePosts } from './jobs';
import type { GameState, Material } from './types';
import { MATERIALS } from './types';

/** What a party takes along on a trip (see sim/expedition createSim). */
export interface TripMods {
  gold?: number;
  xp?: number;
  atk?: number;
  heal?: number;
  hp?: number;
  /** The Guildmaster's mana regeneration. */
  mana?: number;
  /** How long the trip's day is. */
  duration?: number;
  /** Materials brought home, by kind. */
  mat?: Partial<Record<Material, number>>;
  /** The share of the haul each knocked-out hero costs. */
  knockoutLoss?: number;
  /** Points of party health added to the retreat line. */
  retreat?: number;
  /** A shield every hero sets out with, as a share of their health. */
  shield?: number;
}

const times = (a: number | undefined, b: number | undefined) => (a ?? 1) * (b ?? 1);

/** Folds one source's trip numbers into a running total. */
export function addTripMods(into: TripMods, m: TripMods | undefined): TripMods {
  if (!m) return into;
  for (const k of ['gold', 'xp', 'atk', 'heal', 'hp', 'mana', 'duration'] as const) if (m[k] !== undefined) into[k] = times(into[k], m[k]);
  if (m.mat) {
    into.mat = { ...(into.mat ?? {}) };
    for (const mat of MATERIALS) if (m.mat[mat] !== undefined) into.mat[mat] = times(into.mat[mat], m.mat[mat]);
  }
  if (m.knockoutLoss !== undefined) into.knockoutLoss = Math.min(into.knockoutLoss ?? 1, m.knockoutLoss);
  if (m.retreat) into.retreat = (into.retreat ?? 0) + m.retreat;
  if (m.shield) into.shield = (into.shield ?? 0) + m.shield;
  return into;
}

/** Other parts of the game (specialisations, jobs) add their trip numbers here. */
const TRIP_SOURCES: ((s: GameState, now: number) => TripMods | undefined)[] = [];
export function addTripSource(f: (s: GameState, now: number) => TripMods | undefined) {
  TRIP_SOURCES.push(f);
}

/** What a party leaving now takes along, or nothing if the guild has no such bonuses. */
export function tripMods(s: GameState, now = 0): TripMods | undefined {
  const c = charterDef(s.charter).mods;
  const out: TripMods = {};
  addTripMods(out, { gold: c.gold, xp: c.xp, atk: c.atk, heal: c.heal, duration: c.duration, mat: c.mat, knockoutLoss: c.knockoutLoss, retreat: c.retreat });
  for (const sp of chosenSpecs(s)) addTripMods(out, sp.trip);
  for (const p of activePosts(s, now)) if (p.job.trip) addTripMods(out, p.job.trip[p.fit ? 1 : 0]);
  for (const f of TRIP_SOURCES) addTripMods(out, f(s, now));
  return Object.keys(out).length ? out : undefined;
}

// ---- The town's numbers ----

export type TownNumber = 'buildCost' | 'buildTime' | 'tavern' | 'wound' | 'scoutTime' | 'forgeTime' | 'sell' | 'buy' | 'repGain' | 'recipeCost' | 'healCost' | 'matCost';

/** Other parts of the game add their town numbers here: a multiplier for one number, or nothing. */
const TOWN_SOURCES: ((s: GameState, what: TownNumber, now: number) => number | undefined)[] = [];
export function addTownSource(f: (s: GameState, what: TownNumber, now: number) => number | undefined) {
  TOWN_SOURCES.push(f);
}

/** A town number's multiplier: 1 when nothing touches it. `now` matters for jobs (a hero away isn't at their post). */
export function townMult(s: GameState, what: TownNumber, now = 0): number {
  const c = charterDef(s.charter).mods;
  let m = what === 'buildCost' ? c.buildCost ?? 1 : what === 'buildTime' ? c.buildTime ?? 1 : what === 'tavern' ? c.tavern ?? 1
    : what === 'wound' ? c.wound ?? 1 : what === 'scoutTime' ? c.scoutTime ?? 1 : 1;
  for (const sp of chosenSpecs(s)) m *= sp.town?.[what] ?? 1;
  for (const p of activePosts(s, now)) if (p.job.town?.[0] === what) m *= p.job.town[p.fit ? 2 : 1];
  for (const f of TOWN_SOURCES) m *= f(s, what, now) ?? 1;
  return m;
}

// ---- Building specialisations (data/specs) ----

/** The specialisations the guild's buildings have taken. */
export function chosenSpecs(s: GameState): SpecDef[] {
  return Object.values(s.specs ?? {}).map((id) => SPEC_BY_ID[id]).filter((x): x is SpecDef => !!x);
}

/** The path a building took, if it has taken one. */
export function specOf(s: GameState, building: string): SpecDef | null {
  return SPEC_BY_ID[s.specs?.[building] ?? ''] ?? null;
}

export function hasSpec(s: GameState, id: string): boolean {
  return Object.values(s.specs ?? {}).includes(id);
}

/** Can this building choose its path now: it has reached the level, and hasn't chosen yet. */
export function canSpecialise(s: GameState, building: string): boolean {
  return (s.buildings[building] ?? 0) >= SPEC_LEVEL && !specOf(s, building) && specsFor(building).length > 0;
}

/** Takes a path for a building. There is no way back. */
export function chooseSpec(s: GameState, building: string, id: string): boolean {
  if (!canSpecialise(s, building) || SPEC_BY_ID[id]?.building !== building) return false;
  s.specs = { ...(s.specs ?? {}), [building]: id };
  return true;
}

/** What the charter adds to a scout's chance of going unseen. */
export function scoutChanceBonus(s: GameState): number {
  return charterDef(s.charter).mods.scoutChance ?? 0;
}

/** How many of a tribe a party needs for the tribe's map ability: three, or what the guild's charter says for its own tribe. */
export function abilityNeed(s: GameState, tribe: string): number {
  const c = charterDef(s.charter);
  return c.tribe === tribe && c.mods.abilityNeed ? c.mods.abilityNeed : 3;
}
