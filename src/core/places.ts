// What the guild has found and dealt with among an area's places (data/places.ts), and how complete its
// knowledge of an area is.
//
// A place that has been found is on the Map as a site a party can go for (state.sites); once a party has
// dealt with it, it is done for good. Completion counts every place twice (found, and dealt with), plus the
// area's larger marks: secured, its story told, its heart taken.

import { hasHeart, heartOf, heartTitle } from './data/hearts';
import { hasPlaces, leadHint, placeById, placesOf, type PlaceDef } from './data/places';
import { REGION_BY_ID } from './data/world';
import { def } from './heroes';
import { secured } from './hold';
import { areaStory } from './storyline';
import type { Focus, GameState, HeroInstance, RegionDef, Site } from './types';

export function placeFound(s: GameState, id: string): boolean {
  return !!s.places?.[id];
}

export function placeDone(s: GameState, id: string): boolean {
  return !!s.places?.[id]?.done;
}

/** Puts a place on the Map: from now on a party can go for it. Returns its site (null if it was known already). */
export function findPlace(s: GameState, p: PlaceDef, now: number): Site | null {
  if (placeFound(s, p.id)) return null;
  s.places = { ...(s.places ?? {}), [p.id]: { found: now } };
  const site: Site = { id: s.nextUid++, kind: p.kind, regionId: p.regionId, name: p.name, foundAt: now, placeId: p.id, lore: p.lore };
  s.sites.push(site);
  return site;
}

/** A party has dealt with a place: it is done for good. */
export function completePlace(s: GameState, placeId: string, now: number) {
  const was = s.places?.[placeId];
  s.places = { ...(s.places ?? {}), [placeId]: { found: was?.found ?? now, done: now } };
}

/** Places of an area the guild has not found yet. */
export function unfound(s: GameState, r: RegionDef): PlaceDef[] {
  return placesOf(r).filter((p) => !placeFound(s, p.id));
}

/** What a scout searching an area could still find: places whose signs any scout reads, or this scout's kind. */
export function scoutable(s: GameState, r: RegionDef, h: HeroInstance): PlaceDef[] {
  const cls = def(h).heroClass;
  return unfound(s, r).filter((p) => p.lead.how === 'scout' && (!p.lead.cls || p.lead.cls === cls));
}

/** Places only another kind of scout would find (for telling the player whom to send). */
export function scoutableByOthers(s: GameState, r: RegionDef, h: HeroInstance): PlaceDef[] {
  const cls = def(h).heroClass;
  return unfound(s, r).filter((p) => p.lead.how === 'scout' && !!p.lead.cls && p.lead.cls !== cls);
}

/** A place a trip may come across, given how the party travels. */
export interface TripLead { id: string; name: string; how: 'night' | 'focus' | 'heart'; focus?: Focus }

/** The places of an area that a party (not a scout) could still find, for the trip to check against its own conditions. */
export function tripLeads(s: GameState, r: RegionDef): TripLead[] {
  return unfound(s, r).flatMap((p): TripLead[] => (p.lead.how === 'scout' ? [] : [{ id: p.id, name: p.name, how: p.lead.how, focus: p.lead.how === 'focus' ? p.lead.focus : undefined }]));
}

/** One of an area's larger marks: secured, its story told, its heart taken. */
export interface CompletionItem {
  text: string;
  done: boolean;
  /** For something not done yet: how to go about it. */
  hint: string;
}

/** Where the guild stands with one of an area's places. */
export interface PlaceStatus {
  place: PlaceDef;
  found: boolean;
  done: boolean;
  /** For a place not yet found: how it comes to light, said as a rumour. */
  hint: string;
}

export interface Completion {
  /** Whole per cent: every mark counts once, every place twice (found, and dealt with). */
  pct: number;
  done: number;
  total: number;
  marks: CompletionItem[];
  places: PlaceStatus[];
}

/**
 * How complete the guild's knowledge of an area is: the area secured, its story told, its heart taken, and
 * every one of its places found and dealt with. (A siege has none of these: its total is 0.)
 */
export function areaCompletion(s: GameState, r: RegionDef): Completion {
  const marks: CompletionItem[] = [];
  const places: PlaceStatus[] = [];
  if (!r.siege) {
    marks.push({ text: 'Area secured', done: secured(s, r.id), hint: 'Every trip that comes home builds the guild\'s hold here.' });
    if (areaStory(r.id)) {
      const left = 3 - Math.min(3, s.stories?.[r.id] ?? 0);
      marks.push({ text: 'Its story told', done: left === 0, hint: `${left} chapter${left === 1 ? '' : 's'} to go: each trip here plays the next.` });
    }
    if (hasHeart(r)) {
      const h = heartOf(r)!;
      marks.push({ text: `${heartTitle(h)} taken`, done: (s.heartsTaken?.[r.id] ?? 0) > 0, hint: `Follow the trail to its end and go in: ${h.keeper} must fall.` });
    }
    if (hasPlaces(r)) for (const p of placesOf(r)) places.push({ place: p, found: placeFound(s, p.id), done: placeDone(s, p.id), hint: leadHint(p, r) });
  }
  const total = marks.length + 2 * places.length;
  const done = marks.filter((x) => x.done).length + places.filter((x) => x.found).length + places.filter((x) => x.done).length;
  return { pct: total ? Math.floor((100 * done) / total) : 0, done, total, marks, places };
}

/**
 * Saves from before areas had places of their own: a site found back then becomes the area's place of the
 * same kind (its name and its history with it). One the area has no place for is forgotten, unless a party
 * is on its way there.
 */
export function adoptOldSites(s: GameState) {
  if (!s.sites.some((x) => !x.placeId)) return;
  const bound = new Set(s.expeditions.map((e) => e.site?.id));
  s.sites = s.sites.filter((x) => {
    if (x.placeId) return true;
    const r = REGION_BY_ID[x.regionId];
    const p = r ? placesOf(r).find((q) => q.kind === x.kind && !placeFound(s, q.id)) : undefined;
    if (!p) return bound.has(x.id);
    s.places = { ...(s.places ?? {}), [p.id]: { found: x.foundAt } };
    x.placeId = p.id;
    x.name = p.name;
    x.lore = p.lore;
    return true;
  });
}

/** The guild knows every corner of an area: all of the above is done. (Worth a little gold on every trip there.) */
export function mastered(s: GameState, regionId: string): boolean {
  const r = REGION_BY_ID[regionId];
  if (!r || !s.explored.includes(regionId)) return false;
  const c = areaCompletion(s, r);
  return c.total > 0 && c.done === c.total;
}

/** A place by its id, wherever it is. */
export function placeOf(id: string): PlaceDef | undefined {
  const r = REGION_BY_ID[id.split(':')[0]];
  return r ? placeById(id, r) : undefined;
}
