// Building specialisations. At level 3 every building takes one of two paths, for good.
//
// Until now every guild ended up with the same town: everything gets built, so the order only mattered
// for a while. A specialisation is a choice that stays: a Weaponsmith is a Master Forge or it hands out
// whetstones, never both. Another guild can choose the other way.
//
// `trip` numbers travel with a party (core/mods tripMods); `town` numbers change how the town works
// (core/mods townMult). A few are asked for by id: Barracks (bench XP), Library (spell levels).

import type { TownNumber, TripMods } from '../mods';

export interface SpecDef {
  id: string;
  building: string;
  name: string;
  text: string;
  trip?: TripMods;
  town?: Partial<Record<TownNumber, number>>;
}

/** The building level at which the choice opens. */
export const SPEC_LEVEL = 3;
/** Barracks: the share of a trip's XP that heroes who stayed at home get. */
export const BARRACKS_XP = 0.25;

const ALL_MATS = { wood: 1.15, stone: 1.15, iron: 1.15, herbs: 1.15, hides: 1.15 };

export const SPECS: SpecDef[] = [
  { id: 'masons', building: 'townhall', name: "Masons' Lodge", text: 'Building work takes a quarter less time.', town: { buildTime: 0.75 } },
  { id: 'treasury', building: 'townhall', name: 'Treasury', text: 'Buildings cost a fifth less gold.', town: { buildCost: 0.8 } },

  { id: 'drillyard', building: 'guildhall', name: 'Drill Yard', text: 'Parties learn more on the road: +10% XP from every trip.', trip: { xp: 1.1 } },
  { id: 'barracks', building: 'guildhall', name: 'Barracks', text: 'Heroes who stayed at home hear the tales: they get a quarter of every trip\'s XP.' },

  { id: 'inn', building: 'tavern', name: 'Coaching Inn', text: 'More travellers, more packs: free packs come a fifth sooner.', town: { tavern: 0.8 } },
  { id: 'pit', building: 'tavern', name: 'Fighting Pit', text: 'Parties set out limbered up: +8% health.', trip: { hp: 1.08 } },

  { id: 'masterforge', building: 'weaponsmith', name: 'Master Forge', text: 'Both smithies forge in half the time.', town: { forgeTime: 0.5 } },
  { id: 'whetstones', building: 'weaponsmith', name: 'Whetstones', text: 'Parties set out with keen edges: +6% damage.', trip: { atk: 1.06 } },

  { id: 'fitting', building: 'armorer', name: 'Fitting Room', text: 'Every hero sets out with padding worth 8% of their health, which soaks the first blows.', trip: { shield: 0.08 } },
  { id: 'quartermaster', building: 'armorer', name: 'Quartermaster', text: 'Better packs and straps: parties bring home 15% more materials.', trip: { mat: ALL_MATS } },

  { id: 'infirmary', building: 'temple', name: 'Infirmary', text: 'Wounds heal 40% faster, and healing at once costs half.', town: { wound: 0.6, healCost: 0.5 } },
  { id: 'chapel', building: 'temple', name: 'Chapel of Blessings', text: 'Parties set out blessed: +10% healing on trips.', trip: { heal: 1.1 } },

  { id: 'tradehouse', building: 'market', name: 'Trade House', text: 'Selling pays a quarter more.', town: { sell: 1.25 } },
  { id: 'caravans', building: 'market', name: 'Caravanserai', text: 'Buying materials costs a quarter less.', town: { buy: 0.75 } },

  { id: 'observatory', building: 'magetower', name: 'Observatory', text: 'The Guildmaster\'s mana returns a fifth faster on trips.', trip: { mana: 1.2 } },
  { id: 'library', building: 'magetower', name: 'Library', text: 'Every spell is cast one level higher than its card.' },

  { id: 'couriers', building: 'stables', name: 'Courier Post', text: 'Scouts are back 30% sooner.', town: { scoutTime: 0.7 } },
  { id: 'wagons', building: 'stables', name: 'Wagon Train', text: 'Nothing is left by the road: +10% gold from every trip.', trip: { gold: 1.1 } },

  { id: 'chancery', building: 'embassy', name: 'Chancery', text: 'Standing with every tribe grows half again as fast.', town: { repGain: 1.5 } },
  { id: 'tradingpost', building: 'embassy', name: 'Trading Post', text: 'The tribes\' gear recipes cost half.', town: { recipeCost: 0.5 } },
];

export const SPEC_BY_ID: Record<string, SpecDef> = Object.fromEntries(SPECS.map((s) => [s.id, s]));

/** The two paths a building can take. */
export function specsFor(building: string): SpecDef[] {
  return SPECS.filter((s) => s.building === building);
}
