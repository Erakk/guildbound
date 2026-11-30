// Scouting. Only scouts (Rangers, Rogues, Beastmasters and a few curious souls) can map new land:
// an area has to be scouted before a party can go there. Scouts can also search land already on
// the map for its places (an enemy camp, a dungeon, a hidden cache, a shrine: see data/places), which
// parties can then go and deal with. A scout only finds the places whose signs a scout can read; some
// need a scout of a particular kind, and the rest show themselves to parties, not to scouts.
//
// A scouting trip is a timed job for one hero, settled by one seeded roll when it ends: no live map.
// It can go wrong. A scout who is chased off comes back wounded, and in a skull area may not come
// back at all.

import { HERO_BY_ID } from './data/heroes';
import { ABILITY_TRIBE, recommendedPower, REGION_BY_ID } from './data/world';
import { def } from './heroes';
import { reachBlock } from './hold';
import { findPlace, scoutable, scoutableByOthers, unfound } from './places';
import { scoutSlotBlock } from './state';
import { Rng } from './rng';
import { heroStrength, isWounded, travelSec, woundDurationMs } from './town';
import { scoutChanceBonus, townMult } from './mods';
import type { GameState, HeroClass, HeroInstance, RegionDef, ScoutMission, Site } from './types';

export { lairBeast, lairBossName } from './data/world';

export const SCOUT_CLASSES: HeroClass[] = ['ranger', 'rogue', 'beastmaster'];
/** Heroes of other classes who scout anyway. */
export const SCOUT_HEROES = ['tamsin', 'faelan', 'ixa', 'pip', 'lumen'];
const CLASS_WORD: Partial<Record<HeroClass, string>> = { rogue: 'Rogue', ranger: 'Ranger', beastmaster: 'Beastmaster' };

export function isScout(h: HeroInstance): boolean {
  return SCOUT_CLASSES.includes(def(h).heroClass) || SCOUT_HEROES.includes(h.defId);
}

/** Seconds of scouting by ring (on top of half the road each way: scouts travel light). */
const SCOUT_SEC = [0, 90, 150, 240, 360, 480, 600, 720, 900, 1080, 1260];

export function scoutSeconds(state: GameState, h: HeroInstance, region: RegionDef): number {
  const base = SCOUT_SEC[Math.min(SCOUT_SEC.length - 1, region.ring)] + travelSec(state, region);
  // Rangers read the land fastest.
  return Math.round(base * (def(h).heroClass === 'ranger' ? 0.85 : 1) * townMult(state, 'scoutTime'));
}

/** Chance the scout gets in and out unseen: their power against a fifth of a party's recommendation. */
export function scoutChance(state: GameState, h: HeroInstance, region: RegionDef): number {
  const need = recommendedPower(region.tier) / 5;
  const ratio = Math.min(1.2, heroStrength(state, h) / need);
  // About 95% at full strength, 70% at three quarters, 40% at half, 20% at a quarter.
  let p = 0.05 + 0.9 * Math.pow(ratio, 1.3);
  const tribe = HERO_BY_ID[h.defId].tribe;
  if (tribe === 'thornkin' && (region.biome === 'forest' || region.biome === 'haunted')) p += 0.1;
  if (tribe === 'moonveil') p += 0.05;
  if (def(h).heroClass === 'rogue') p += 0.05;
  p += scoutChanceBonus(state);
  return Math.max(0.1, Math.min(0.97, p));
}

/** Why a search of this area by this scout would turn up nothing, or null if there is something for them to find. */
export function searchBlock(state: GameState, h: HeroInstance, region: RegionDef): string | null {
  if (scoutable(state, region, h).length) return null;
  const others = scoutableByOthers(state, region, h);
  if (others.length) {
    const who = [...new Set(others.map((p) => (p.lead.how === 'scout' && p.lead.cls ? CLASS_WORD[p.lead.cls] ?? p.lead.cls : '')))].filter(Boolean);
    return `Nothing left here that ${def(h).name} would find: what remains needs a ${who.join(' or a ')} scout.`;
  }
  return unfound(state, region).length
    ? `Scouts have found all they can in ${region.name}. The rest shows itself to parties, not to scouts: see the area's list.`
    : `Every place in ${region.name} is already on the Map.`;
}

/** Why this hero can't scout that area now, or null if they can. */
export function scoutBlock(state: GameState, h: HeroInstance, region: RegionDef, open: boolean, now: number): string | null {
  const d = def(h);
  if (!isScout(h)) return `${d.name} is no scout. Rangers, Rogues and Beastmasters scout (and a few others who can't help it).`;
  if (isWounded(h, now)) return `${d.name} is wounded.`;
  if (state.scouting.some((m) => m.uid === h.uid)) return `${d.name} is already out scouting.`;
  if (state.expeditions.some((e) => e.party.includes(h.uid))) return `${d.name} is on an expedition.`;
  // The guild keeps only so many scouts in the field at once.
  const full = scoutSlotBlock(state);
  if (full) return full;
  if (open && state.explored.includes(region.id)) return 'Already on the map.';
  if (open) {
    const far = reachBlock(state, region);
    if (far) return far;
  }
  if (!open && !state.explored.includes(region.id)) return 'Map it first.';
  if (state.scouting.some((m) => m.regionId === region.id)) return 'A scout is already on the way there.';
  if (!open) {
    const nothing = searchBlock(state, h, region);
    if (nothing) return nothing;
  }
  if (region.requires) {
    const need = ABILITY_TRIBE[region.requires];
    if (d.tribe !== need.tribe) return `Only a ${need.name} scout can ${need.verb}.`;
  }
  return null;
}

export function startScouting(state: GameState, h: HeroInstance, regionId: string, open: boolean, now: number, seed: number): ScoutMission {
  const region = REGION_BY_ID[regionId];
  const m: ScoutMission = { id: state.nextUid++, uid: h.uid, regionId, startedAt: now, endsAt: now + scoutSeconds(state, h, region) * 1000, seed, open };
  state.scouting.push(m);
  return m;
}

export interface ScoutResult {
  mission: ScoutMission;
  ok: boolean;
  opened: boolean;
  sites: Site[];
  /** Lost in a skull area. */
  died: boolean;
  text: string;
}

/** Settles a scouting trip that has ended. The caller removes the mission and buries the dead. */
export function resolveScouting(state: GameState, m: ScoutMission, now: number): ScoutResult {
  const region = REGION_BY_ID[m.regionId];
  const h = state.roster.find((x) => x.uid === m.uid);
  const name = h ? def(h).name : 'The scout';
  const rng = new Rng(m.seed);
  const res: ScoutResult = { mission: m, ok: false, opened: false, sites: [], died: false, text: '' };
  if (!h || !region) return { ...res, text: 'A scout went missing.' };
  res.ok = rng.chance(scoutChance(state, h, region));
  if (!res.ok) {
    if (region.skull && rng.chance(0.35)) {
      res.died = true;
      res.text = `${name} did not come back from ${region.name}. In the skull lands, nobody gets a second look.`;
    } else {
      h.woundedUntil = now + woundDurationMs(state, region.tier);
      res.text = `${name} was spotted in ${region.name} and chased off. ${m.open ? 'The land is still unmapped, and' : 'Nothing found, and'} ${name} needs rest.`;
    }
    return res;
  }
  if (m.open) {
    state.explored.push(region.id);
    res.opened = true;
  }
  // A search finds one of the area's places for sure (two, sometimes), as long as there is one this scout
  // can find; mapping new land finds one now and then.
  const can = scoutable(state, region, h);
  const count = Math.min(can.length, m.open ? (rng.chance(0.3) ? 1 : 0) : 1 + (rng.chance(0.35) ? 1 : 0));
  for (let i = 0; i < count; i++) {
    const site = findPlace(state, can[i], now);
    if (site) res.sites.push(site);
  }
  const found = res.sites.length ? ` Found: ${res.sites.map((x) => x.name).join(' and ')}.` : m.open ? '' : ' Nothing new this time.';
  // Signs this scout could not read: say who could.
  const others = scoutableByOthers(state, region, h);
  const tip = !m.open && others.length && others[0].lead.how === 'scout' && others[0].lead.cls
    ? ` ${name} saw signs of something more, but could not read them: a ${CLASS_WORD[others[0].lead.cls] ?? others[0].lead.cls} might.` : '';
  res.text = m.open ? `${name} mapped ${region.name}.${found}` : `${name} searched ${region.name}.${found}${tip}`;
  return res;
}

/** A place marked on a dead adventurer's map: one of the area's places not yet found, however it is usually found. */
export function noteSite(state: GameState, regionId: string, seed: number, now: number): Site | null {
  const region = REGION_BY_ID[regionId];
  if (!region) return null;
  const left = unfound(state, region);
  return left.length ? findPlace(state, new Rng(seed).pick(left), now) : null;
}
