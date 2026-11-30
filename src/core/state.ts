import { BUILDINGS } from './data/buildings';
import { HERO_BY_ID, STARTER_HEROES } from './data/heroes';
import { canWear, ITEM_BY_ID } from './data/items';
import { WORLD_EVENT_MS } from './areas';
import { DAY_CYCLE_MS } from './time';
import { STARTER_SPELLS } from './data/spells';
import { REGION_BY_ID, START_EXPLORED } from './data/world';
import { holdNeed } from './hold';
import { emptyMaterials } from './town';
import { BUILDING_BY_ID } from './data/buildings';
import { charterDef } from './data/charters';
import type { GameState, HeroInstance, Legacy, Party, Row } from './types';

const SAVE_KEY = 'guildbound-save-v1';
export const DEFAULT_ROWS: Row[] = ['front', 'front', 'back', 'back', 'back'];
/** Parties the game supports now (a third one is planned for later). */
export const MAX_PARTIES = 2;
/** The save format revision (see migrate). */
export const SAVE_REV = 2;
/** Guild Hall level that unlocks each party (index = party). */
export const PARTY_UNLOCK = [0, 3];
export const PARTY_NAMES = ['Party I', 'Party II', 'Party III'];

export function emptyParty(): Party {
  return { slots: [null, null, null, null, null], rows: [...DEFAULT_ROWS], captain: null };
}

/** How many parties the Guild Hall lets the guild run. */
export function partiesUnlocked(state: GameState): number {
  const gh = state.buildings.guildhall ?? BUILDING_BY_ID.guildhall.start;
  return PARTY_UNLOCK.filter((lvl) => gh >= lvl).length;
}

// Outings: the parties the guild has on the road at once. A party on a trip takes one, two parties
// marching to a siege take two. The Guild Hall sets how many: one at first, two from level 3.
// Scouts are counted on their own (as many in the field as the guild has outings). A scout doesn't keep
// their party at home: the party may leave without them, one hero short, or wait for them.

/** How many outings the guild can run at once. */
export function outingSlots(state: GameState): number {
  return partiesUnlocked(state);
}

/** How many outings (parties) are on the road now. */
export function outingsOut(state: GameState): number {
  return state.expeditions.reduce((n, e) => n + e.parties.length, 0);
}

/** How many scouts the guild can keep in the field at once. */
export function scoutSlots(state: GameState): number {
  return partiesUnlocked(state);
}

const scoutLine = (state: GameState, m: GameState['scouting'][number]) => {
  const h = state.roster.find((x) => x.uid === m.uid);
  return `${h ? HERO_BY_ID[h.defId].name : 'A scout'} is ${m.open ? 'scouting' : 'searching'} ${REGION_BY_ID[m.regionId]?.name ?? 'the wilds'}`;
};

/** Why the guild can't send another scout now (every scout it can keep in the field is out), or null if it can. */
export function scoutSlotBlock(state: GameState): string | null {
  const slots = scoutSlots(state);
  if (state.scouting.length < slots) return null;
  const grow = slots < PARTY_UNLOCK.length ? ` (the Guild Hall at level ${PARTY_UNLOCK[slots]} adds another)` : '';
  return `The guild can only keep ${slots === 1 ? 'one scout' : `${slots} scouts`} in the field at a time${grow}. ${listOf(state.scouting.map((m) => scoutLine(state, m)))}.`;
}

/** The members of a party who would leave on a trip now: everyone in it who isn't away scouting. */
export function travellers(state: GameState, party = 0): HeroInstance[] {
  return partyHeroes(state, party).filter((h) => !state.scouting.some((m) => m.uid === h.uid));
}

/** The members of a party who are away scouting (the party would leave without them). */
export function scoutsAway(state: GameState, party = 0): HeroInstance[] {
  return partyHeroes(state, party).filter((h) => state.scouting.some((m) => m.uid === h.uid));
}

/** Why the guild can't start `more` outings now (every slot is taken), or null if it can. */
export function outingBlock(state: GameState, more = 1): string | null {
  const slots = outingSlots(state);
  if (outingsOut(state) + more <= slots) return null;
  const who = state.expeditions.map((e) => `${e.parties.map((p) => PARTY_NAMES[p]).join(' and ')} ${e.parties.length > 1 ? 'are' : 'is'} at ${REGION_BY_ID[e.regionId]?.name ?? 'the front'}`);
  const room = slots === 1 ? 'one party on the road at a time' : `${slots} parties on the road at a time`;
  const grow = slots < PARTY_UNLOCK.length ? ` (the Guild Hall at level ${PARTY_UNLOCK[slots]} adds another)` : '';
  return `The guild can only have ${room}${grow}. ${who.length ? `${listOf(who)}.` : 'Every place is taken.'}`;
}

function listOf(xs: string[]): string {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** A new guild. With a charter (data/charters) it starts with the charter's purse and its founding recruit. */
export function newGame(now = Date.now(), opts: { charter?: string; name?: string } = {}): GameState {
  const charter = charterDef(opts.charter);
  const state: GameState = {
    version: 1,
    charter: opts.charter,
    guildName: opts.name,
    founded: now,
    gold: charter.mods.startGold ?? 200,
    essence: 0,
    materials: emptyMaterials(),
    roster: [],
    parties: Array.from({ length: MAX_PARTIES }, emptyParty),
    items: [],
    buildings: Object.fromEntries(BUILDINGS.map((b) => [b.id, b.start])),
    explored: [...START_EXPLORED],
    construction: null,
    forge: {},
    tavernNextPackAt: 0,
    pity: { sinceRare: 0, sinceEpic: 0 },
    packsOpened: 0,
    // A new guild starts with no packs: the first is the Tavern's welcome gift.
    packs: { novice: 0, recruit: 0, grimoire: 0, veteran: 0, champion: 0 },
    pieces: { novice: 0, recruit: 0, grimoire: 0, veteran: 0, champion: 0 },
    tutorial: { step: 0, done: false, flags: {} },
    memorial: [],
    shards: 0,
    rev: SAVE_REV,
    scouting: [],
    sites: [],
    places: {},
    scoutLog: [],
    secrets: { found: [], progress: {} },
    quests: { active: [], nextAt: 0, done: 0, seed: ((now * 7) % 2147483647) >>> 0 || 7, nextId: 1 },
    expeditions: [],
    reports: [],
    nextUid: 1,
    lastSeen: now,
    dawn: now % DAY_CYCLE_MS,
    tripsCompleted: 0,
    spells: Object.fromEntries(STARTER_SPELLS.map((id) => [id, { level: 1, copies: 0 }])),
    spellbook: [...STARTER_SPELLS],
    records: { kills: {}, cleanTrips: 0, clearedRegions: [], siegesWon: 0 },
    achievements: [],
    razedUntil: {},
    areas: {},
    calmUntil: {},
    world: { nextEventAt: now + WORLD_EVENT_MS, seed: (now % 2147483647) >>> 0 || 1 },
    hold: {},
  };
  // Starter party: Brannoc and Ssiv in front, Lyra, Elowen and Mirela behind.
  STARTER_HEROES.forEach((defId, i) => {
    const h = addHero(state, defId);
    state.parties[0].slots[i] = h.uid;
  });
  state.parties[0].captain = state.parties[0].slots[0];
  // The charter's own: one of the founding tribe joins the first five (on the bench to begin with).
  if (charter.recruit) addHero(state, charter.recruit);
  return state;
}

/** Fills in fields added after a save was written, so old saves keep working. */
export function migrate(s: GameState): GameState {
  const fresh = newGame(s.lastSeen);
  const out = { ...fresh, ...s } as GameState;
  // Gear is class-specific now: anything a hero can't wear goes back in the backpack.
  for (const h of out.roster ?? []) {
    const cls = HERO_BY_ID[h.defId]?.heroClass;
    for (const [slot, uid] of Object.entries(h.gear ?? {})) {
      const it = (out.items ?? []).find((i) => i.uid === uid);
      if (cls && it && ITEM_BY_ID[it.defId] && !canWear(cls, ITEM_BY_ID[it.defId])) delete (h.gear as Record<string, string>)[slot];
    }
  }
  // Older guilds keep the clock they had, and were founded before charters.
  out.dawn = s.dawn ?? 0;
  out.charter = s.charter;
  out.guildName = s.guildName;
  out.founded = s.founded;
  out.materials = { ...fresh.materials, ...(s.materials ?? {}) };
  out.buildings = { ...fresh.buildings, ...(s.buildings ?? {}) };
  // Saves from before several parties: the one party becomes Party I.
  const old = s as unknown as { party?: (string | null)[]; rows?: Row[]; captain?: string | null; expedition?: GameState['expeditions'][number] | null; pendingReport?: GameState['reports'][number] | null };
  if (!s.parties) {
    out.parties = Array.from({ length: MAX_PARTIES }, emptyParty);
    if (old.party) out.parties[0] = { slots: old.party, rows: old.rows?.length === 5 ? old.rows : [...DEFAULT_ROWS], captain: old.captain ?? old.party.find(Boolean) ?? null };
  }
  while (out.parties.length < MAX_PARTIES) out.parties.push(emptyParty());
  if (!s.expeditions) out.expeditions = old.expedition ? [{ ...old.expedition, id: old.expedition.id ?? 0, parties: [0] }] : [];
  if (!s.reports) out.reports = old.pendingReport ? [{ ...old.pendingReport, parties: [0] }] : [];
  for (const k of ['party', 'rows', 'captain', 'expedition', 'pendingReport']) delete (out as unknown as Record<string, unknown>)[k];
  out.items = s.items ?? [];
  // Older saves: everything they could already visit counts as explored.
  out.explored = s.explored ?? ['greenhollow', 'oldmill', 'brackenwood', 'reedwater', 'warrens', 'barrow'];
  for (const h of out.roster) h.gear ??= {};
  out.spells = s.spells ?? fresh.spells;
  out.spellbook = s.spellbook ?? [...fresh.spellbook];
  out.records = { ...fresh.records, ...(s.records ?? {}) };
  out.achievements = s.achievements ?? [];
  out.razedUntil = s.razedUntil ?? {};
  out.areas = s.areas ?? {};
  // Saves from when gold bought packs: free packs become Recruit Packs.
  const legacy = s as unknown as { freePacks?: number };
  // Novice Packs came later: an older guild has none (it is past the novice stage anyway).
  out.packs = { ...fresh.packs, ...(s.packs ?? { recruit: legacy.freePacks ?? 0 }) };
  out.pieces = { ...fresh.pieces, ...(s.pieces ?? {}) };
  if (s.packs?.novice === undefined) out.packs.novice = 0;
  if (s.pieces?.novice === undefined) out.pieces.novice = 0;
  out.quests = s.quests ?? fresh.quests;
  // Saves from before the guild's hold: everything already on the map counts as secured.
  if (!s.hold) out.hold = Object.fromEntries((out.explored ?? []).filter((id) => REGION_BY_ID[id]).map((id) => [id, holdNeed(REGION_BY_ID[id])]));
  out.memorial = s.memorial ?? [];
  out.shards = s.shards ?? 0;
  out.scouting = s.scouting ?? [];
  out.sites = s.sites ?? [];
  out.places = s.places ?? {};
  out.scoutLog = s.scoutLog ?? [];
  out.secrets = s.secrets ?? { found: [], progress: {} };
  // Rev 2: spells moved behind the Mage Tower (level 1 now gives the 2 slots everyone used to have).
  // Older guilds keep the slots they had: their Mage Tower goes up one level.
  if ((s.rev ?? 0) < 2) out.buildings.magetower = Math.min(4, (out.buildings.magetower ?? 0) + 1);
  out.rev = SAVE_REV;
  // Players from before the tutorial existed don't need it.
  out.tutorial = s.tutorial ?? { step: 0, done: true, skipped: true, flags: { giftGiven: true, gearGiven: true } };
  delete (out as unknown as Record<string, unknown>).freePacks;
  out.calmUntil = s.calmUntil ?? {};
  out.world = s.world ?? { nextEventAt: s.lastSeen + WORLD_EVENT_MS, seed: (s.lastSeen % 2147483647) >>> 0 || 1 };
  for (const ex of out.expeditions) ex.rows ??= [...DEFAULT_ROWS];
  for (const r of out.reports) {
    r.parties ??= [0];
    r.materials ??= {};
    r.items ??= [];
    r.kills ??= {};
    r.groupsCleared ??= 0;
    r.groupsTotal ??= 0;
    r.pieces ??= {};
  }
  return out;
}

export function addHero(state: GameState, defId: string): HeroInstance {
  const h: HeroInstance = { uid: `h${state.nextUid++}`, defId, level: 1, xp: 0, stars: 1, copies: 0, gear: {} };
  state.roster.push(h);
  return h;
}

export function heroByUid(state: GameState, uid: string | null | undefined): HeroInstance | undefined {
  return uid ? state.roster.find((h) => h.uid === uid) : undefined;
}

export function partyHeroes(state: GameState, party = 0): HeroInstance[] {
  return state.parties[party].slots.map((u) => heroByUid(state, u)).filter((h): h is HeroInstance => !!h);
}

/** The party a hero belongs to, or -1. */
export function partyOf(state: GameState, uid: string): number {
  return state.parties.findIndex((p) => p.slots.includes(uid));
}

// ---- Save slots ----
//
// Three guilds can be kept side by side. The first slot uses the key the game always used, so a save from
// before slots is simply the guild in slot one. Which slot is being played is remembered on its own.

export const SLOTS = 3;
const SLOT_KEY = 'guildbound-slot';
const ANNALS_KEY = 'guildbound-annals';
const LEGACY_KEY = 'guildbound-legacy';
const slotKey = (slot: number) => (slot === 0 ? SAVE_KEY : `${SAVE_KEY}-s${slot}`);

export function activeSlot(storage: Storage = localStorage): number {
  const n = Number(storage.getItem(SLOT_KEY) ?? 0);
  return Number.isInteger(n) && n >= 0 && n < SLOTS ? n : 0;
}

export function setActiveSlot(slot: number, storage: Storage = localStorage): void {
  storage.setItem(SLOT_KEY, String(Math.max(0, Math.min(SLOTS - 1, slot))));
}

export function save(state: GameState, storage: Storage = localStorage, slot = activeSlot(storage)): void {
  state.lastSeen = Date.now();
  storage.setItem(slotKey(slot), JSON.stringify(state));
}

export function load(storage: Storage = localStorage, slot = activeSlot(storage)): GameState | null {
  const raw = storage.getItem(slotKey(slot));
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as GameState;
    if (s.version === 1) return migrate(s);
  } catch {
    // Fall through: the save can't be read.
  }
  // A save that can't be read is treated as an empty page, but never thrown away: a copy is kept beside it,
  // so founding a new guild on this page doesn't destroy the only copy of the old one.
  try {
    storage.setItem(`${slotKey(slot)}-unreadable`, raw);
  } catch {
    // (Storage full: nothing more to be done here.)
  }
  return null;
}

export function wipeSave(storage: Storage = localStorage, slot = activeSlot(storage)): void {
  storage.removeItem(slotKey(slot));
}

/** What the guild's books say about a slot, without loading the whole guild. */
export interface SlotInfo { slot: number; empty: boolean; name: string; charter: string; trips: number; explored: number; heroes: number; lastSeen: number }

export function slotInfo(slot: number, storage: Storage = localStorage): SlotInfo {
  const blank: SlotInfo = { slot, empty: true, name: '', charter: '', trips: 0, explored: 0, heroes: 0, lastSeen: 0 };
  try {
    const s = JSON.parse(storage.getItem(slotKey(slot)) ?? 'null') as GameState | null;
    if (!s || s.version !== 1) return blank;
    return { slot, empty: false, name: guildName(s), charter: charterDef(s.charter).name, trips: s.tripsCompleted ?? 0, explored: s.explored?.length ?? 0, heroes: s.roster?.length ?? 0, lastSeen: s.lastSeen ?? 0 };
  } catch {
    return blank;
  }
}

export function guildName(s: GameState): string {
  return s.guildName?.trim() || 'The Greyford Guild';
}

// ---- Retired guilds, and what they leave behind ----

/** A line in the annals: a guild that was retired. */
export interface Annal { name: string; charter: string; trips: number; explored: number; heroes: number; founded: number; retired: number; left?: string }

export function annals(storage: Storage = localStorage): Annal[] {
  try {
    const a = JSON.parse(storage.getItem(ANNALS_KEY) ?? '[]');
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}

/** The annal a guild would leave if it were retired now. */
export function annalOf(s: GameState, now: number, left?: string): Annal {
  return { name: guildName(s), charter: charterDef(s.charter).name, trips: s.tripsCompleted, explored: s.explored.length, heroes: s.roster.length, founded: s.founded ?? s.lastSeen, retired: now, left };
}

export function addAnnal(a: Annal, storage: Storage = localStorage): void {
  storage.setItem(ANNALS_KEY, JSON.stringify([...annals(storage), a].slice(-30)));
}

/** What the last retired guild left for the next one founded (in any slot), until it is taken up. */
export function pendingLegacy(storage: Storage = localStorage): Legacy | null {
  try {
    const l = JSON.parse(storage.getItem(LEGACY_KEY) ?? 'null') as Legacy | null;
    return l && (l.kind === 'item' || l.kind === 'hero') && typeof l.id === 'string' ? l : null;
  } catch {
    return null;
  }
}

export function setPendingLegacy(l: Legacy | null, storage: Storage = localStorage): void {
  if (l) storage.setItem(LEGACY_KEY, JSON.stringify(l));
  else storage.removeItem(LEGACY_KEY);
}

/**
 * A new guild takes up what a retired one left: the item goes into its stores; the hero's line sends a
 * young namesake (the same card, new and untrained), unless that hero is already among the founders.
 */
export function takeLegacy(state: GameState, l: Legacy, addItem: (id: string) => void): void {
  state.heir = l;
  if (l.kind === 'item') addItem(l.id);
  else if (HERO_BY_ID[l.id] && !state.roster.some((h) => h.defId === l.id)) addHero(state, l.id);
}
