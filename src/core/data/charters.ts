// Guild charters: who founded the guild, and the one rule that makes it different.
//
// A new Guildmaster picks a charter before anything else. Each tribe offers one: a boon, a price for it,
// and one of its own to join the first five. The Free Company swears to nobody and plays as the guild
// always has. A charter is for the life of the guild; another guild (another save slot) can try another.
//
// The numbers are read by core/mods.ts (trips and town) and a few places that ask the charter directly.

import type { Material, Tribe } from '../types';

export interface CharterMods {
  // On trips (multipliers).
  gold?: number;
  xp?: number;
  atk?: number;
  heal?: number;
  /** How long the trip's day is. */
  duration?: number;
  /** Materials brought home, by kind. */
  mat?: Partial<Record<Material, number>>;
  /** The share of the haul each knocked-out hero costs (a third without a charter). */
  knockoutLoss?: number;
  /** The party turns for home this many points of health sooner. */
  retreat?: number;
  /** Every trip leaves by night. */
  alwaysNight?: boolean;
  // In town (multipliers).
  /** Gold that buildings cost. */
  buildCost?: number;
  buildTime?: number;
  /** Time between the Tavern's free packs. */
  tavern?: number;
  /** Time a wound takes to heal. */
  wound?: number;
  scoutTime?: number;
  /** Added to a scout's chance of getting in and out unseen. */
  scoutChance?: number;
  /** How many of the charter's tribe a party needs for the tribe's map ability (three without a charter). */
  abilityNeed?: number;
  /** Gold in the chest on the first day (200 without a charter). */
  startGold?: number;
}

export interface CharterDef {
  id: string;
  name: string;
  tribe?: Tribe;
  motto: string;
  /** What it gives and what it costs, in the founding screen's words. */
  boon: string[];
  bane: string[];
  /** The hero of the tribe who joins the first five. */
  recruit?: string;
  mods: CharterMods;
}

export const CHARTERS: CharterDef[] = [
  {
    id: 'free', name: 'The Free Company', motto: 'No oaths, no masters.',
    boon: ['A fuller purse to start with: 350 gold instead of 200'], bane: ['Nobody else joins the first five, and no tribe owes the guild anything'],
    mods: { startGold: 350 },
  },
  {
    id: 'freeholders', name: 'The Crown Charter', tribe: 'freeholders', motto: "By the King's leave.", recruit: 'rowan',
    boon: ['15% more gold from every trip'], bane: ['Buildings cost 25% more gold: the Crown takes its tithe'],
    mods: { gold: 1.15, buildCost: 1.25 },
  },
  {
    id: 'ironroot', name: 'The Deep-hall Compact', tribe: 'ironroot', motto: 'Built to outlast us.', recruit: 'dorrik',
    boon: ['Building work takes half the time', '25% more stone and iron'], bane: ["The Tavern's free packs come 30% slower: dwarves don't sing for strangers"],
    mods: { buildTime: 0.5, mat: { stone: 1.25, iron: 1.25 }, tavern: 1.3 },
  },
  {
    id: 'thornkin', name: 'The Greenwood Pact', tribe: 'thornkin', motto: 'The forest sees first.', recruit: 'briar',
    boon: ['Scouts are back in half the time, and harder to spot'], bane: ['10% less gold from every trip: the forest has no use for coin'],
    mods: { scoutTime: 0.5, scoutChance: 0.1, gold: 0.9 },
  },
  {
    id: 'ashborn', name: 'The Warband', tribe: 'ashborn', motto: 'Strike first. Strike last.', recruit: 'urzog',
    boon: ['Heroes deal 10% more damage'], bane: ['Wounds take twice as long to heal'],
    mods: { atk: 1.1, wound: 2 },
  },
  {
    id: 'fenfolk', name: 'The Tide-bound', tribe: 'fenfolk', motto: 'Water carries all things home.', recruit: 'mudtail',
    boon: ['50% more herbs and hides', 'One Fenfolk in the party is enough to swim to the sea areas (not three)'], bane: ['Building work takes half again as long: everything sinks a little'],
    mods: { mat: { herbs: 1.5, hides: 1.5 }, abilityNeed: 1, buildTime: 1.5 },
  },
  {
    id: 'moonveil', name: 'The Night Court', tribe: 'moonveil', motto: 'We keep the other hours.', recruit: 'pip',
    boon: ['15% more XP from every trip'], bane: ['The guild marches by moonlight: every trip leaves at night, when spirits and wolves roam (and the Moonveil are at their best)'],
    mods: { xp: 1.15, alwaysNight: true },
  },
  {
    id: 'dawnwings', name: 'The Oath of Dawn', tribe: 'dawnwings', motto: 'No one is left behind.', recruit: 'caelum',
    boon: ['15% more healing on trips', 'A knocked-out hero costs a fifth of the haul, not a third'], bane: ['Parties turn for home sooner: the retreat line is 10 points higher'],
    mods: { heal: 1.15, knockoutLoss: 0.2, retreat: 10 },
  },
  {
    id: 'hollowed', name: 'The Long Watch', tribe: 'hollowed', motto: 'We swore to stand.', recruit: 'hollis',
    boon: ['Trips last 15% longer: more trail, more to find', 'Wounds heal twice as fast'], bane: ["The Tavern's free packs come half again as slowly: few drink with the dead"],
    mods: { duration: 1.15, wound: 0.5, tavern: 1.5 },
  },
];

export const CHARTER_BY_ID: Record<string, CharterDef> = Object.fromEntries(CHARTERS.map((c) => [c.id, c]));

/** A guild's charter (older guilds, and any without one: the Free Company, with none of its extras). */
/** What the books call the charter of a guild from before charters. */
export const NO_CHARTER = 'No charter';

export function charterDef(id: string | undefined): CharterDef {
  return CHARTER_BY_ID[id ?? ''] ?? { id: 'none', name: NO_CHARTER, motto: '', boon: [], bane: [], mods: {} };
}
