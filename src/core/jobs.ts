// Jobs in town: a hero who isn't in a party can be posted to a building, and the building works better for it.
//
// Every building has one post. A hero at their post helps a little; a hero posted where they like to spend
// their time anyway (their habit, data/habits.ts) helps twice as much. Nothing lists the habits: you find
// out by watching the town, and a hero you have watched is marked in the list when you fill a post.
// A post only counts while its holder is at home and on their feet: not scouting, not wounded.
//
// The numbers go through core/mods.ts (tripMods and townMult), like the charter's and the specialisations'.

import { habitOf, type SpotId } from './data/habits';
import { HERO_BY_ID } from './data/heroes';
import type { TownNumber, TripMods } from './mods';
import type { GameState, HeroInstance } from './types';

/** The building each haunt belongs to. (The well, the square, the old tree and the road belong to nobody.) */
export const SPOT_BUILDING: Partial<Record<SpotId, string>> = {
  forge: 'weaponsmith', armorer: 'armorer', tavern: 'tavern', barrels: 'tavern', market: 'market',
  temple: 'temple', templeSteps: 'temple', tower: 'magetower', towerFoot: 'magetower', townhall: 'townhall',
  stables: 'stables', guild: 'guildhall', steps: 'guildhall', dummy: 'guildhall', board: 'guildhall',
};

export interface JobDef {
  /** What the post is called. */
  post: string;
  /** What a hero there does, for the panel: `{n}` is the size of the help. */
  text: string;
  /** A town number the post changes: [which, multiplier, multiplier in their element]. */
  town?: [TownNumber, number, number];
  /** What parties take along while the post is held: [plain, in their element]. */
  trip?: [TripMods, TripMods];
  /** The help as a percentage, for the text: [plain, in their element]. */
  pct: [number, number];
}

export const JOBS: Record<string, JobDef> = {
  townhall: { post: 'Clerk of works', text: 'building work takes {n}% less time', town: ['buildTime', 0.9, 0.8], pct: [10, 20] },
  guildhall: { post: 'Drill sergeant', text: 'parties bring home {n}% more XP', trip: [{ xp: 1.05 }, { xp: 1.1 }], pct: [5, 10] },
  tavern: { post: 'Host', text: 'free packs come {n}% sooner', town: ['tavern', 0.92, 0.84], pct: [8, 16] },
  weaponsmith: { post: 'Striker at the forge', text: 'both smithies forge {n}% faster', town: ['forgeTime', 0.8, 0.6], pct: [20, 40] },
  armorer: { post: 'Fitter', text: 'both smithies forge {n}% faster', town: ['forgeTime', 0.8, 0.6], pct: [20, 40] },
  temple: { post: 'Warden of the sick', text: 'wounds heal {n}% faster', town: ['wound', 0.9, 0.8], pct: [10, 20] },
  market: { post: 'Factor', text: 'selling pays {n}% more', town: ['sell', 1.08, 1.16], pct: [8, 16] },
  magetower: { post: 'Keeper of the lamps', text: 'the Guildmaster\'s mana returns {n}% faster on trips', trip: [{ mana: 1.08 }, { mana: 1.16 }], pct: [8, 16] },
  stables: { post: 'Stable-hand', text: 'scouts are back {n}% sooner', town: ['scoutTime', 0.9, 0.8], pct: [10, 20] },
  embassy: { post: 'Envoy', text: 'standing with the tribes grows {n}% faster', town: ['repGain', 1.15, 1.3], pct: [15, 30] },
};

/** The buildings a hero's habit takes them to. */
export function haunts(defId: string): string[] {
  const d = HERO_BY_ID[defId];
  if (!d) return [];
  return [...new Set(habitOf(defId, d.personality).spots.map(([spot]) => SPOT_BUILDING[spot]).filter((b): b is string => !!b))];
}

/** Is this hero in their element at this building: it is one of their haunts (at the Embassy: their own tribe has envoys there). */
export function fits(s: GameState, h: HeroInstance, building: string): boolean {
  if (building === 'embassy') return (s.embassies ?? []).includes(HERO_BY_ID[h.defId]?.tribe);
  return haunts(h.defId).includes(building);
}

export function jobHolder(s: GameState, building: string): HeroInstance | null {
  const uid = s.jobs?.[building];
  return (uid && s.roster.find((h) => h.uid === uid)) || null;
}

/** The building a hero is posted to, if any. */
export function jobOf(s: GameState, uid: string): string | null {
  return Object.entries(s.jobs ?? {}).find(([, u]) => u === uid)?.[0] ?? null;
}

/** Is the post's holder at it now? (`now` 0: don't ask about wounds.) */
function atPost(s: GameState, h: HeroInstance, now: number): boolean {
  if (s.scouting.some((m) => m.uid === h.uid) || s.expeditions.some((e) => e.party.includes(h.uid))) return false;
  return !(now > 0 && (h.woundedUntil ?? 0) > now);
}

/** Every post that counts now: the building, its job, and whether its holder is in their element. */
export function activePosts(s: GameState, now = 0): { building: string; job: JobDef; hero: HeroInstance; fit: boolean }[] {
  const out = [];
  for (const building of Object.keys(s.jobs ?? {})) {
    const job = JOBS[building];
    const hero = jobHolder(s, building);
    if (!job || !hero || (s.buildings[building] ?? 0) < 1 || !atPost(s, hero, now)) continue;
    out.push({ building, job, hero, fit: fits(s, hero, building) });
  }
  return out;
}

/** Why this hero can't take this post, or null if they can. */
export function jobBlock(s: GameState, h: HeroInstance, building: string): string | null {
  if (!JOBS[building]) return 'There is no post here.';
  if ((s.buildings[building] ?? 0) < 1) return 'Not built yet.';
  if (s.parties.some((p) => p.slots.includes(h.uid))) return `${HERO_BY_ID[h.defId].name} is in a party: posts are for heroes who stay in town.`;
  return null;
}

/** Posts a hero to a building (or clears the post with null). A hero holds one post at a time. */
export function assignJob(s: GameState, building: string, uid: string | null): boolean {
  const jobs = { ...(s.jobs ?? {}) };
  if (uid === null) {
    delete jobs[building];
    s.jobs = jobs;
    return true;
  }
  const h = s.roster.find((x) => x.uid === uid);
  if (!h || jobBlock(s, h, building)) return false;
  for (const [b, u] of Object.entries(jobs)) if (u === uid) delete jobs[b];
  jobs[building] = uid;
  s.jobs = jobs;
  return true;
}

/** A hero who joins a party (or leaves the guild) gives up their post. */
export function leavePost(s: GameState, uid: string): void {
  const b = jobOf(s, uid);
  if (b) assignJob(s, b, null);
}

/** The Guildmaster has watched this hero about town: their habit is known from now on. Returns true the first time. */
export function notice(s: GameState, defId: string): boolean {
  if (!HERO_BY_ID[defId] || (s.noticed ?? []).includes(defId)) return false;
  s.noticed = [...(s.noticed ?? []), defId];
  return true;
}

export function noticed(s: GameState, defId: string): boolean {
  return (s.noticed ?? []).includes(defId);
}

/** What a post gives, in words. */
export function jobText(job: JobDef, fit: boolean): string {
  return job.text.replace('{n}', String(job.pct[fit ? 1 : 0]));
}
