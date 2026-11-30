// The game controller: owns the state, runs every live expedition and the town timers, saves,
// and tells the UI to refresh. One expedition at a time is "watched" on the Watch screen.

import { claimAchievements, type Earned } from './core/achievements';
import { AREA_TEXT, areaState, calmArea, tickWorld } from './core/areas';
import { HERO_BY_ID } from './core/data/heroes';
import { BUILDING_BY_ID } from './core/data/buildings';
import { ABILITY_TRIBE, ENEMY_BY_ID, FORT_REBUILD_MS, REGION_BY_ID, setWorld } from './core/data/world';
import { charterDef } from './core/data/charters';
import { abilityNeed, chooseSpec, hasSpec, specOf, tripMods } from './core/mods';
import { BARRACKS_XP } from './core/data/specs';
import * as jobs from './core/jobs';
import { beaconAt, beaconWay, lightBeacon } from './core/beacons';
import { enterTrial, trialOf, weekOf } from './core/trial';
import { habitOf } from './core/data/habits';
import { addXp, ascend, AWAKEN_COST, awakenBlock } from './core/heroes';
import { PACKS, PACK_TYPES, type PackType } from './core/data/packs';
import { openPack, openTribePack, type PackCard, saveCards } from './core/packs';
import * as embassy from './core/embassy';
import { abandonQuest, progressQuests, scoutedQuest, tickQuests } from './core/quests';
import * as scouting from './core/scouting';
import { adoptOldSites, completePlace, findPlace, mastered, placeOf, tripLeads } from './core/places';
import { BIOME_LABEL, journalComplete, recordJournal } from './core/journal';
import { storyChapter } from './core/storyline';
import * as life from './core/life';
import { cardById, openDeck, recordCards } from './core/deck';
import { lifePerks } from './core/life';
import { storyFor } from './core/data/stories';
import { checkSecrets } from './core/secretHeroes';
import { advanceTutorial, currentStep, skipTutorial, STARTER_GEAR } from './core/tutorial';
import { WORLD_EVENT_MS } from './core/areas';
import { season, timeOfDay } from './core/time';
import { Rng, randomSeed } from './core/rng';
import { buildReport, createSim, runUntil, standingTicks, step, TPS, type Sim, type SimHero } from './core/sim/expedition';
import * as spellbook from './core/spells';
import { activeSlot, addAnnal, annalOf, guildName, heroByUid, load, newGame, outingBlock, PARTY_NAMES, PARTY_UNLOCK, partiesUnlocked, partyHeroes, partyOf, pendingLegacy, save, setActiveSlot, setPendingLegacy, takeLegacy, travellers, wipeSave } from './core/state';
import * as town from './core/town';
import { newUnlocks, unlocked } from './core/unlocks';
import { gainHold } from './core/hold';
import type { ActiveExpedition, GameState, GearSlot, HeroDef, HeroInstance, Material, Orders, PlayerInput, Row, Tribe } from './core/types';
import { ITEM_BY_ID } from './core/data/items';
import { SPELL_BY_ID } from './core/data/spells';
import { MATERIALS } from './core/types';

type Listener = () => void;
type InputNoTick = { [K in PlayerInput['kind']]: Omit<Extract<PlayerInput, { kind: K }>, 'tick'> }[PlayerInput['kind']];

export class Game {
  state: GameState;
  /** Running simulations by expedition id. */
  private sims = new Map<number, Sim>();
  /** The expedition shown on the Watch screen. */
  private watching: number | null = null;
  /** Short messages for the UI ("Tavern finished!"). */
  toasts: string[] = [];
  /** Achievements earned that the UI hasn't shown yet. */
  earned: Earned[] = [];
  /** Secret heroes who joined, for the UI to announce. */
  joined: HeroDef[] = [];
  private listeners = new Set<Listener>();
  private lastFrame = performance.now();
  private saveTimer = 0;
  private slowTimer = 0;

  /** No guild in this slot yet: the founding screen comes first, and nothing is saved until it is done. */
  needsFounding = false;

  constructor() {
    this.state = newGame();
    this.boot();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
    // Keep simulating when the tab is hidden (requestAnimationFrame pauses there).
    setInterval(() => {
      if (document.hidden) {
        this.advance();
        this.tickTown();
      }
    }, 1000);
    window.addEventListener('beforeunload', () => this.persist());
  }

  /** Opens the guild in the slot being played (or asks for one to be founded) and puts its world in place. */
  private boot() {
    const saved = load();
    this.needsFounding = !saved;
    this.state = saved ?? newGame();
    setWorld(this.state.worldSeed ?? 0);
    this.sims.clear();
    this.watching = null;
    this.toasts = [];
    if (saved) {
      adoptOldSites(this.state);
      this.restoreExpeditions();
      this.tickTown();
    }
  }

  /** Founds the guild in the slot being played: a charter, a name, and a world of its own (or the classic map). */
  found(opts: { charter: string; name: string; classicWorld?: boolean }) {
    const s = newGame(this.now(), { charter: opts.charter, name: opts.name.trim() || undefined });
    s.worldSeed = opts.classicWorld ? 0 : randomSeed() || 1;
    setWorld(s.worldSeed);
    this.state = s;
    // Whatever the last retired guild left is waiting in the hall.
    const left = pendingLegacy();
    if (left) {
      takeLegacy(s, left, (id) => town.addItem(s, id));
      setPendingLegacy(null);
      this.toasts.push(left.kind === 'item'
        ? `From ${left.from}: ${ITEM_BY_ID[left.id]?.name ?? 'an heirloom'} is in your stores.`
        : `From ${left.from}: a young ${HERO_BY_ID[left.id]?.name ?? 'hero'} of the old hero's line has joined.`);
    }
    this.needsFounding = false;
    this.sims.clear();
    this.commit();
  }

  /** Plays another slot's guild (an empty slot asks for a new guild to be founded). */
  switchSlot(slot: number) {
    this.persist();
    setActiveSlot(slot);
    this.boot();
    this.emit();
  }

  /**
   * Retires the guild being played: a line in the annals, perhaps one thing left for the next guild founded
   * (an item from its stores, or one hero whose line carries on), and its slot is empty again.
   */
  retire(left?: { kind: 'item' | 'hero'; id: string }) {
    const s = this.state;
    const what = left ? (left.kind === 'item' ? ITEM_BY_ID[left.id]?.name : HERO_BY_ID[left.id]?.name) : undefined;
    addAnnal(annalOf(s, this.now(), what));
    if (left) setPendingLegacy({ ...left, from: guildName(s) });
    wipeSave();
    this.boot();
    this.emit();
  }

  /** Deletes another slot's guild for good (not the one being played: retire that one). */
  deleteSlot(slot: number) {
    if (slot === activeSlot()) return;
    wipeSave(localStorage, slot);
    this.emit();
  }

  onChange(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    for (const fn of this.listeners) fn();
  }

  persist() {
    if (!this.needsFounding) save(this.state);
  }

  private commit() {
    // (The guide's own panel shows the next step: no note needed for the one just done.)
    advanceTutorial(this.state);
    const earned = claimAchievements(this.state);
    for (const e of earned) {
      this.earned.push(e);
      this.toasts.push(`Achievement: ${e.def.name}${e.hero ? ` · ${e.hero.name} joined the guild` : ''}`);
    }
    // Parts of the game that just opened up.
    for (const n of newUnlocks(this.state)) this.toasts.push(n);
    this.persist();
    this.emit();
  }

  /** The game's clock, which test speed moves forward faster. */
  now(): number {
    return Date.now() + this.timeSkew;
  }

  /** The guild's own world clock, for day, night and the seasons: a new guild's first day starts at dawn. */
  clock(): number {
    return this.now() - (this.state.dawn ?? 0);
  }
  private timeSkew = 0;

  // ---- Expeditions ----

  private simParty(uids: string[], rows: Row[]): (SimHero | null)[] {
    return uids.map((u, i) => {
      const hero = heroByUid(this.state, u);
      return hero ? { hero, row: rows[i] ?? 'back', items: town.gearDefs(this.state, hero) } : null;
    });
  }

  private startSim(ex: ActiveExpedition): Sim {
    const sim = createSim({ regionId: ex.regionId, party: this.simParty(ex.party, ex.rows), orders: ex.orders, seed: ex.seed, captain: ex.captain, spells: ex.spells, siege: ex.siege, area: ex.area, safe: ex.safe, time: ex.time, season: ex.season, site: ex.site, leads: ex.leads, mastered: ex.mastered, journal: ex.journal, story: ex.story, life: ex.life, areaLevel: ex.areaLevel, deck: ex.deck, mods: ex.mods });
    this.sims.set(ex.id, sim);
    return sim;
  }

  private restoreExpeditions() {
    for (const ex of [...this.state.expeditions]) {
      const sim = this.startSim(ex);
      // Catch up on whatever happened while the game was closed.
      runUntil(sim, ex.inputs, this.targetTick(ex));
      if (this.homeAgain(ex, sim)) this.completeExpedition(ex.id);
    }
  }

  /** Ticks since the party left (travel included). */
  private elapsedTicks(ex: ActiveExpedition): number {
    return Math.floor(((this.now() - ex.startedAt) / 1000) * TPS);
  }

  /** Ticks on the road each way (far rings only). */
  private travelTicks(ex: ActiveExpedition): number {
    return (ex.travelSec ?? REGION_BY_ID[ex.regionId]?.travelSec ?? 0) * TPS;
  }

  /** How far the adventure itself has got: the road out comes first. */
  private targetTick(ex: ActiveExpedition): number {
    return Math.max(0, this.elapsedTicks(ex) - this.travelTicks(ex));
  }

  /** The adventure is over and the road home walked. */
  private homeAgain(ex: ActiveExpedition, sim: Sim): boolean {
    return sim.phase === 'done' && this.elapsedTicks(ex) >= sim.tick + 2 * this.travelTicks(ex);
  }

  /** Where a trip is: on the road out, in the adventure, or on the road home. */
  roadState(expeditionId?: number): 'out' | 'adventure' | 'back' {
    const ex = expeditionId === undefined ? this.watched : this.state.expeditions.find((e) => e.id === expeditionId);
    const sim = ex ? this.sims.get(ex.id) : null;
    if (!ex || !sim) return 'adventure';
    if (sim.phase === 'done') return 'back';
    const travel = this.travelTicks(ex);
    return travel > 0 && this.elapsedTicks(ex) < travel ? 'out' : 'adventure';
  }

  /** Seconds left on the road out (or home), for the Watch screen. */
  roadLeftSec(expeditionId?: number): number {
    const ex = expeditionId === undefined ? this.watched : this.state.expeditions.find((e) => e.id === expeditionId);
    const sim = ex ? this.sims.get(ex.id) : null;
    if (!ex || !sim) return 0;
    const travel = this.travelTicks(ex);
    const elapsed = this.elapsedTicks(ex);
    return Math.max(0, (sim.phase === 'done' ? sim.tick + 2 * travel - elapsed : travel - elapsed) / TPS);
  }

  /** The expedition shown on the Watch screen. */
  get watched(): ActiveExpedition | null {
    const all = this.state.expeditions;
    return all.find((e) => e.id === this.watching) ?? all[0] ?? null;
  }

  /** The simulation shown on the Watch screen. */
  get sim(): Sim | null {
    const ex = this.watched;
    return ex ? this.sims.get(ex.id) ?? null : null;
  }

  watch(expeditionId: number) {
    this.watching = expeditionId;
  }

  simOf(expeditionId: number): Sim | null {
    return this.sims.get(expeditionId) ?? null;
  }

  /** The trip a party is on, if any. */
  expeditionOf(party: number): ActiveExpedition | null {
    return this.state.expeditions.find((e) => e.parties.includes(party)) ?? null;
  }

  partiesUnlocked(): number {
    return partiesUnlocked(this.state);
  }

  /** Why these parties can't leave for a region right now, or null if they can. */
  dispatchBlock(regionId: string | undefined, parties: number[] = [0]): string | null {
    const s = this.state;
    const region = regionId ? REGION_BY_ID[regionId] : undefined;
    if (parties.length > 1 && region && !region.siege) return 'Parties only march together to large battles.';
    const heroes: HeroInstance[] = [];
    for (const p of parties) {
      const name = PARTY_NAMES[p];
      if (p >= this.partiesUnlocked()) return `${name} is not unlocked yet: raise the Guild Hall to level ${PARTY_UNLOCK[p]}.`;
      if (this.expeditionOf(p)) return `${name} is already out.`;
      if (s.reports.some((r) => r.parties?.includes(p))) return `Read ${name}'s report first.`;
      if (!partyHeroes(s, p).length) return `${name} is empty.`;
      // Anyone away scouting stays behind: the party leaves without them.
      const members = travellers(s, p);
      if (!members.length) return `Everyone in ${name} is out scouting.`;
      heroes.push(...members);
    }
    // Only so many parties on the road at once.
    const full = outingBlock(s, parties.length);
    if (full) return full;
    // New land has to be mapped by a scout first.
    if (region && !s.explored.includes(region.id)) return `Nobody has mapped ${region.name} yet: send a scout first.`;
    const hurt = heroes.filter((h) => town.isWounded(h, this.now()));
    if (hurt.length) {
      const names = hurt.map((h) => `${HERO_BY_ID[h.defId].name} (${fmtWound(h.woundedUntil! - this.now())})`);
      return `Still wounded: ${names.join(', ')}. Wait, heal them at the Temple, or swap them out on the War Table.`;
    }
    if (region?.requires) {
      const need = ABILITY_TRIBE[region.requires];
      const have = heroes.filter((h) => HERO_BY_ID[h.defId].tribe === need.tribe).length;
      const n = abilityNeed(s, need.tribe);
      if (have < n) return n > 1 ? `Only a party with ${n} or more ${need.name} can ${need.verb} (you have ${have}).` : `Only a party with one of the ${need.name} can ${need.verb}.`;
    }
    return null;
  }

  /** A fortress region whose fortress stands (not razed): sending a party starts a siege. */
  siegeReady(regionId: string): boolean {
    return !!REGION_BY_ID[regionId]?.siege && (this.state.razedUntil[regionId] ?? 0) <= this.now();
  }

  /** Can any party leave right now? */
  canDispatch(): boolean {
    return Array.from({ length: this.partiesUnlocked() }, (_, p) => p).some((p) => this.dispatchBlock(undefined, [p]) === null);
  }

  /** Sends one party, or two together (sieges only). Returns the new expedition's id. */
  dispatch(regionId: string, orders: Orders, parties: number[] = [0], siteId?: number): number | null {
    if (this.dispatchBlock(regionId, parties) || !REGION_BY_ID[regionId]) return null;
    const s = this.state;
    const site = siteId !== undefined ? s.sites.find((x) => x.id === siteId && x.regionId === regionId) : undefined;
    const party: string[] = [];
    const rows: Row[] = [];
    const away = new Set(s.scouting.map((m) => m.uid));
    for (const p of parties) {
      // A member who is out scouting leaves an empty place in the line.
      party.push(...s.parties[p].slots.map((u) => (u && !away.has(u) ? u : '')));
      rows.push(...s.parties[p].rows);
    }
    // If the Captain is the one scouting, the next in line leads.
    const cap = s.parties[parties[0]].captain;
    const leader = cap && !away.has(cap) ? cap : party.find(Boolean) ?? null;
    const ex: ActiveExpedition = {
      id: s.nextUid++, parties: [...parties], regionId, seed: randomSeed(), startedAt: this.now(), party, rows,
      captain: leader, orders, inputs: [], spells: spellbook.loadout(s), siege: this.siegeReady(regionId),
      area: areaState(s, regionId),
      areaLevel: s.areas[regionId]?.level,
      deck: openDeck(s, regionId),
      life: lifePerks(s, regionId) || undefined,
      // The tutorial's first trip can't be lost.
      safe: !s.tutorial.done && !s.tutorial.flags.gearGiven,
      // What the charter, the buildings' specialisations and the heroes posted in town give this party.
      mods: tripMods(s, this.now()),
      // The world clock when they leave: night and the season shape the trip. (The Night Court always marches by moonlight.)
      time: charterDef(s.charter).mods.alwaysNight ? 'night' : timeOfDay(this.clock()),
      season: season(this.clock()),
      // The road, shortened by the Stables.
      travelSec: town.travelSec(s, REGION_BY_ID[regionId]),
      site: site && !this.siegeReady(regionId) ? { id: site.id, kind: site.kind, name: site.name, lore: site.lore, placeId: site.placeId } : undefined,
      // Places of the area still to be found that a party might come across, and whether the guild knows it all.
      leads: this.siegeReady(regionId) ? undefined : tripLeads(s, REGION_BY_ID[regionId]),
      mastered: mastered(s, regionId) || undefined,
      journal: journalComplete(s, REGION_BY_ID[regionId].biome) || undefined,
      story: storyChapter(s, regionId) ?? undefined,
    };
    s.expeditions.push(ex);
    this.startSim(ex);
    this.watching = ex.id;
    this.commit();
    return ex.id;
  }

  /** A click on the watched expedition (a spell, a find, the Recall Horn). */
  input(i: InputNoTick) {
    const ex = this.watched;
    const sim = this.sim;
    if (!ex || !sim || sim.phase === 'done' || this.roadState(ex.id) !== 'adventure') return;
    ex.inputs.push({ ...i, tick: sim.tick } as PlayerInput);
    if (!this.state.tutorial.done && (i.kind === 'cast' || i.kind === 'find')) this.tutorialFlag(i.kind === 'cast' ? 'cast' : 'glint');
  }

  /** Brings the watched party home now: the trip ends early and keeps what it found. */
  recall() {
    if (this.sim?.phase === 'out') this.input({ kind: 'recall' });
  }

  /**
   * How far a party is between Greyford (0) and its area (1), for the banner on the Map: the road out (far
   * rings), then its progress along the trail (out as it explores, back as it heads home), then the road home.
   */
  mapProgress(expeditionId: number): number {
    const ex = this.state.expeditions.find((e) => e.id === expeditionId);
    const sim = ex ? this.sims.get(ex.id) : null;
    if (!ex || !sim) return 0;
    const travel = this.travelTicks(ex);
    const el = this.elapsedTicks(ex);
    const road = travel > 0 ? 0.4 : 0;
    if (travel > 0 && el < travel) return road * (el / travel);
    if (sim.phase !== 'done') {
      const total = sim.pathLen[sim.pathLen.length - 1] || 1;
      return road + (1 - road) * Math.min(1, sim.leaderDist / (total * 0.6));
    }
    if (travel > 0) return Math.max(0, road * (1 - (el - (sim.tick + travel)) / travel));
    return 0;
  }

  /** Time until the party is home: the rest of the adventure (at most) plus the road. */
  timeLeftSec(expeditionId?: number): number {
    const ex = expeditionId === undefined ? this.watched : this.state.expeditions.find((e) => e.id === expeditionId);
    const sim = ex ? this.sims.get(ex.id) : null;
    if (!ex || !sim) return 0;
    const travel = this.travelTicks(ex);
    const end = (sim.phase === 'done' ? sim.tick : sim.maxTicks + standingTicks(sim)) + 2 * travel;
    return Math.max(0, (end - this.elapsedTicks(ex)) / TPS);
  }

  private advance() {
    for (const ex of [...this.state.expeditions]) {
      const sim = this.sims.get(ex.id) ?? this.startSim(ex);
      const target = this.targetTick(ex);
      let steps = 0;
      while (sim.phase !== 'done' && sim.tick < target && steps < 4000) {
        step(sim, ex.inputs);
        steps++;
      }
      // The guide's "Lend a hand" step is over once the campfire is settled, whoever decided.
      if (ex.safe && !this.state.tutorial.done && !this.state.tutorial.flags.glint && sim.finds.some((f) => f.disc && f.decided != null)) this.tutorialFlag('glint');
      // Effects are only drawn while someone watches; don't let them pile up otherwise.
      if (sim.events.length > 300) sim.events.splice(0, sim.events.length - 300);
      if (this.homeAgain(ex, sim)) this.completeExpedition(ex.id);
    }
  }

  private completeExpedition(id: number) {
    const ex = this.state.expeditions.find((e) => e.id === id);
    const sim = this.sims.get(id);
    if (!ex || !sim) return;
    const built = buildReport(sim);
    const report = { ...built, id, parties: ex.parties, captain: ex.captain ?? undefined, site: built.site && ex.site ? { ...built.site, id: ex.site.id } : undefined };
    // The tutorial's first trip brings home starter gear and what the Tavern will cost.
    if (!this.state.tutorial.done && !this.state.tutorial.flags.gearGiven) {
      this.state.tutorial.flags.gearGiven = true;
      report.items = [...report.items, ...STARTER_GEAR];
      report.materials = { ...report.materials, wood: (report.materials.wood ?? 0) + 20, hides: (report.materials.hides ?? 0) + 6 };
      report.chronicle = [...report.chronicle, 'In an abandoned cart by the road: an Iron Sword, still sharp.'];
    }
    // The far rings pay for the long road: extra pack pieces.
    const ring = REGION_BY_ID[ex.regionId].ring;
    const bonus: [PackType, number][] = ring >= 10 ? [['champion', 4], ['grimoire', 2]] : ring === 9 ? [['champion', 3], ['veteran', 1]] : ring === 8 ? [['champion', 2], ['veteran', 2]] : ring >= 7 ? [['champion', 2], ['veteran', 1]] : ring === 6 ? [['veteran', 2], ['champion', 1]] : ring === 5 ? [['veteran', 1]] : [];
    if (bonus.length && report.outcome === 'returned') {
      report.pieces = { ...report.pieces };
      for (const [t, n] of bonus) report.pieces[t] = (report.pieces[t] ?? 0) + n;
      report.chronicle = [...report.chronicle, `For the long road, the people of Greyford pressed ${bonus.map(([t, n]) => `${n} ${PACKS[t].name} piece${n > 1 ? 's' : ''}`).join(' and ')} on the party.`];
    }
    this.state.reports.push(report);
    this.state.expeditions = this.state.expeditions.filter((e) => e.id !== id);
    this.toasts.push(`${ex.parties.map((p) => PARTY_NAMES[p]).join(' and ')} ${ex.parties.length > 1 ? 'are' : 'is'} back from ${REGION_BY_ID[ex.regionId].name}.`);
    this.commit();
  }

  /** Applies the oldest report's rewards (or the given one's). Returns level-ups per hero uid. */
  claimReport(id?: number): Record<string, number> {
    const s = this.state;
    const r = id === undefined ? s.reports[0] : s.reports.find((x) => x.id === id);
    const levels: Record<string, number> = {};
    if (!r) return levels;
    s.gold += r.gold;
    s.packs.recruit += r.chestCards;
    s.shards += r.shards ?? 0;
    for (const t of PACK_TYPES) s.pieces[t] += r.pieces?.[t] ?? 0;
    for (const m of MATERIALS) s.materials[m] += r.materials[m] ?? 0;
    for (const itemId of r.items) town.addItem(s, itemId);
    // The guild's hold on the area grows; once it is secured, scouts can map the land beyond.
    if (gainHold(s, r)) this.toasts.push(`${REGION_BY_ID[r.regionId].name} is secured: scouts can now map the land beyond it.`);
    // A beacon of the far Marches, lit: that whole side of the map opens to the scouts.
    const lit = lightBeacon(s, r);
    if (lit) this.toasts.push(`${lit.name} burns again! From here on, scouts can map any land to ${beaconWay(lit)} that touches land already on the map. The people of Greyford sent a Champion Pack.`);
    // Tribe Embassies: reputation, tribe quests, Legend trials.
    this.toasts.push(...embassy.tribeTrip(s, r));
    // Living areas: every trip home helps the settlement by the trail grow.
    if (r.outcome === 'returned' && !r.siege) {
      const before = life.lifeLevel(s, r.regionId);
      life.countTrip(s, r.regionId);
      const after = life.lifeLevel(s, r.regionId);
      if (after > before) this.toasts.push(`${life.LIFE_NAME[after]} has grown up by the trail in ${REGION_BY_ID[r.regionId].name}. ${life.LIFE_PERK[after]}`);
    }
    // The area's heart: the guild keeps count of the times it has taken it.
    if (r.heart?.state === 'taken') s.heartsTaken = { ...(s.heartsTaken ?? {}), [r.regionId]: (s.heartsTaken?.[r.regionId] ?? 0) + 1 };
    // The area's story moves on.
    if (r.story?.done) {
      s.stories = { ...(s.stories ?? {}), [r.regionId]: r.story.chapter };
      const def = storyFor(ENEMY_BY_ID[REGION_BY_ID[r.regionId].enemyPool[0].id]?.family ?? '');
      this.toasts.push(r.story.chapter < 3 ? `${REGION_BY_ID[r.regionId].name}: "${def.titles[r.story.chapter - 1]}" is done. Next time: ${def.titles[r.story.chapter]}.` : `${REGION_BY_ID[r.regionId].name}: the story is told. ${def.titles[2]} is beaten.`);
    }
    // The expedition deck: cards seen in this area.
    if (r.cards) {
      const fresh = recordCards(s, r.regionId, r.cards).filter((c) => c.startsWith('rare:'));
      for (const c of fresh) this.toasts.push(`A rare card for ${REGION_BY_ID[r.regionId].name}'s deck: ${cardById(c)?.name}.`);
    }
    // The field journal.
    const filled = recordJournal(s, REGION_BY_ID[r.regionId].biome, r.discoveries ?? []);
    if (filled) this.toasts.push(`The field journal's page on ${BIOME_LABEL[filled].toLowerCase()} is complete: +10% gold on trips there.`);
    // A dead adventurer's note: a site marked on the map.
    if (r.note) {
      const site = scouting.noteSite(s, r.regionId, s.nextUid * 7919 + 1, this.now());
      if (site) this.toasts.push(`The adventurer's map marked ${site.name} in ${REGION_BY_ID[r.regionId].name}. It's on the Map now.`);
    }
    const xpMult = 1 + 0.1 * (town.level(s, 'guildhall') - 1);
    const tier = REGION_BY_ID[r.regionId].tier;
    for (const [uid, hpPct] of Object.entries(r.heroHpPct)) {
      const h = heroByUid(s, uid);
      if (!h) continue;
      levels[uid] = addXp(h, Math.round((hpPct > 0 ? r.xp : r.xp / 2) * xpMult));
      if (hpPct <= 0) h.woundedUntil = this.now() + town.woundDurationMs(s, tier);
    }
    // Barracks: everyone who stayed at home hears the tales.
    if (hasSpec(s, 'barracks')) {
      for (const h of s.roster) if (!(h.uid in r.heroHpPct) && !this.isAway(h.uid)) addXp(h, Math.round(r.xp * xpMult * BARRACKS_XP));
    }
    s.tripsCompleted += 1;
    // Skull regions: burnt Phoenix Feathers are gone, and the fallen are gone for good.
    for (const uid of r.feathersUsed ?? []) {
      const h = heroByUid(s, uid);
      const featherUid = h?.gear.jewelry;
      if (h && featherUid && s.items.find((i) => i.uid === featherUid)?.defId === 'phoenix_feather') {
        delete h.gear.jewelry;
        s.items = s.items.filter((i) => i.uid !== featherUid);
      }
    }
    for (const uid of r.fallen ?? []) this.bury(uid, r.regionId);
    // Records for achievements.
    for (const [kid, n] of Object.entries(r.kills ?? {})) s.records.kills[kid] = (s.records.kills[kid] ?? 0) + n;
    const hps = Object.values(r.heroHpPct);
    if (r.outcome === 'returned' && hps.length && hps.every((p) => p > 0)) s.records.cleanTrips += 1;
    if (r.siege?.won) {
      s.records.siegesWon += 1;
      s.razedUntil[r.regionId] = this.now() + FORT_REBUILD_MS;
    }
    if (r.outcome === 'returned' && r.groupsTotal > 0 && r.groupsCleared >= r.groupsTotal && !s.records.clearedRegions.includes(r.regionId)) {
      s.records.clearedRegions.push(r.regionId);
    }
    if (!s.explored.includes(r.regionId)) s.explored.push(r.regionId);
    const knewItAll = mastered(s, r.regionId);
    // Places the party came across on the way: they go on the Map.
    for (const pid of r.placesFound ?? []) {
      const p = placeOf(pid);
      const found = p ? findPlace(s, p, this.now()) : null;
      if (found) this.toasts.push(`A new place in ${REGION_BY_ID[r.regionId].name}: ${found.name}. It's on the Map now.`);
    }
    // A hermit's mark on the guild's map: one more of the area's places.
    if (r.hermitMap) {
      const marked = scouting.noteSite(s, r.regionId, s.nextUid * 7919 + 3, this.now());
      if (marked) this.toasts.push(`The hermit's mark on the map: ${marked.name} in ${REGION_BY_ID[r.regionId].name}. It's on the Map now.`);
    }
    // A place dealt with is done for good; one that wasn't is still there for next time.
    if (r.site?.cleared) {
      const was = s.sites.find((x) => x.id === r.site!.id);
      if (was?.placeId) completePlace(s, was.placeId, this.now());
      s.sites = s.sites.filter((x) => x.id !== r.site!.id);
      this.toasts.push(`${r.site.name[0].toUpperCase() + r.site.name.slice(1)} in ${REGION_BY_ID[r.regionId].name}: dealt with.`);
    }
    if (!knewItAll && mastered(s, r.regionId)) this.toasts.push(`${REGION_BY_ID[r.regionId].name}: 100% complete. The guild knows every corner of it now (+10% gold on trips there).`);
    this.announceSecrets(checkSecrets(s, { kind: 'report', report: r }));
    // Trouble cleared: the area calms down (if it is still the same trouble) and shields its neighbours.
    if (r.area?.cleared && areaState(s, r.regionId) === r.area.kind) {
      calmArea(s, r.regionId, this.now());
      if (life.heal(s, r.regionId)) this.toasts.push(`With the trouble gone, people are coming back to ${REGION_BY_ID[r.regionId].name} to rebuild.`);
      this.toasts.push(`${REGION_BY_ID[r.regionId].name} is calm again (${AREA_TEXT[r.area.kind].name.toLowerCase()} no more).`);
    }
    if (!s.tutorial.done) s.tutorial.flags[currentStep(s)?.id === 'alone' ? 'claimed2' : 'claimed'] = true;
    // Contracts on the quest board.
    this.toasts.push(...progressQuests(s, r, this.now()));
    s.reports = s.reports.filter((x) => x !== r);
    if (r.id !== undefined) this.sims.delete(r.id);
    this.commit();
    return levels;
  }

  private loop(now: number) {
    const dt = Math.min(0.25, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.advance();
    this.slowTimer += dt;
    if (this.slowTimer > 0.5) {
      this.slowTimer = 0;
      this.tickTown();
    }
    this.saveTimer += dt;
    if (this.saveTimer > 5) {
      this.saveTimer = 0;
      this.persist();
    }
    requestAnimationFrame(this.loop);
  }

  // ---- Town ----

  private tickTown() {
    this.tickScouts();
    const done = town.tickTown(this.state, this.now());
    if (done) this.toasts.push(`Construction finished: ${BUILDING_BY_ID[done]?.name ?? done}.`);
    const forged = town.tickForge(this.state, this.now());
    for (const d of forged) this.toasts.push(`Forged at the ${BUILDING_BY_ID[d.shop]?.name ?? 'smithy'}: ${d.name}. It's in the backpack.`);
    if (forged.length) this.commit();
    // A new Mage Tower level: fill the new slots with spells already found.
    if (done === 'magetower') {
      if (this.state.firstSpell) {
        this.toasts.push(`The Mage Tower's first scholar brought a spell: ${SPELL_BY_ID[this.state.firstSpell]?.name ?? 'a spell'}. More turn up now and then in packs.`);
        this.state.firstSpell = undefined;
      }
      for (const id of Object.keys(this.state.spells)) spellbook.equipSpell(this.state, id);
      this.commit();
    }
    // The world moves on: trouble appears and spreads.
    // The world waits for a new guild: contracts once the guide is done, trouble a few trips later.
    const trouble = unlocked(this.state, 'troubles');
    if (!trouble) this.state.world.nextEventAt = Math.max(this.state.world.nextEventAt, this.now() + WORLD_EVENT_MS);
    const posted = this.state.quests.active.length;
    const news = [...(trouble ? tickWorld(this.state, this.now()) : []), ...(this.state.tutorial.done ? tickQuests(this.state, this.now()) : [])];
    // The first contracts arrive quietly, but the screen still has to show them.
    if (this.state.quests.active.length !== posted && !news.length) {
      this.commit();
      return;
    }
    this.toasts.push(...news);
    if (done || news.length) this.commit();
  }

  /** Enters this week's trial of the Guild Games with these heroes: fought at once, scored, and paid. */
  enterTrial(uids: string[]) {
    const out = enterTrial(this.state, trialOf(weekOf(this.now())), uids);
    if (out) this.commit();
    return out;
  }

  /** Posts a hero to a building (or clears the post with null). */
  assignJob(building: string, uid: string | null): boolean {
    const ok = jobs.assignJob(this.state, building, uid);
    if (ok) this.commit();
    return ok;
  }

  /** The Guildmaster watched a hero about town: their habit is known from now on. */
  noticeHero(defId: string) {
    if (!jobs.notice(this.state, defId)) return;
    const d = HERO_BY_ID[defId];
    const where = jobs.haunts(defId).map((b) => BUILDING_BY_ID[b]?.name).filter(Boolean);
    this.toasts.push(`You noticed ${d.name}: ${habitOf(defId, d.personality).text}${where.length ? ` (At home at the ${where.join(' and the ')}: posted there, ${d.name} would do twice as much.)` : ''}`);
    this.commit();
  }

  /** A building takes its path (level 3, one of two, for good). */
  chooseSpec(building: string, id: string): boolean {
    const ok = chooseSpec(this.state, building, id);
    if (ok) {
      this.toasts.push(`The ${BUILDING_BY_ID[building]?.name ?? building} is now a ${specOf(this.state, building)?.name}.`);
      this.commit();
    }
    return ok;
  }

  upgrade(id: string): boolean {
    const ok = town.startUpgrade(this.state, id, this.now());
    if (ok) this.commit();
    return ok;
  }

  /** Finishes the current construction at once (testing aid). */
  rushConstruction() {
    if (this.state.construction) {
      this.state.construction.endsAt = this.now();
      this.tickTown();
    }
  }

  claimTavernPack(): boolean {
    const ok = town.claimTavernPack(this.state, this.now());
    if (ok) this.commit();
    return ok;
  }

  /** Orders a piece from the Weaponsmith or the Armorer. */
  forgeItem(defId: string): boolean {
    const ok = town.startForge(this.state, defId, this.now());
    if (ok) this.commit();
    return ok;
  }

  /** Finishes a smithy's piece at once (testing aid). */
  rushForge(shop: town.Forge) {
    const job = this.state.forge?.[shop];
    if (job) {
      job.endsAt = this.now();
      this.tickTown();
    }
  }

  buyItem(defId: string): boolean {
    const ok = !!town.buyItem(this.state, defId);
    if (ok) this.commit();
    return ok;
  }

  equip(heroUid: string, itemUid: string) {
    if (this.isAway(heroUid) || this.isAway(town.itemOwner(this.state, itemUid)?.uid ?? '')) return;
    if (town.equip(this.state, heroUid, itemUid)) this.commit();
  }

  unequip(heroUid: string, slot: GearSlot) {
    if (this.isAway(heroUid)) return;
    town.unequip(this.state, heroUid, slot);
    this.commit();
  }

  sellItem(itemUid: string): number {
    const g = town.sellItem(this.state, itemUid);
    if (g) this.commit();
    return g;
  }

  sellMaterial(m: Material, n: number): number {
    const g = town.sellMaterial(this.state, m, n);
    if (g) this.commit();
    return g;
  }

  buyMaterial(m: Material, n: number): boolean {
    const ok = town.buyMaterial(this.state, m, n);
    if (ok) this.commit();
    return ok;
  }

  healNow(uid: string): boolean {
    const ok = town.healNow(this.state, uid, this.now());
    if (ok) this.commit();
    return ok;
  }

  // ---- Heroes and packs ----

  openPack(type: PackType = 'recruit'): PackCard[] | null {
    // (The tutorial's "Open a pack" step is done once every card is turned over: see the Packs screen.)
    // What's inside is decided and saved now; the reveal is kept too, so leaving halfway loses nothing.
    const cards = openPack(this.state, new Rng(randomSeed()), type);
    if (cards) this.state.pendingReveal = { type, cards: saveCards(cards), flipped: [] };
    this.commit();
    return cards;
  }

  /** Opens a Tribe Pack from that tribe's embassy; the Packs screen shows the reveal. */
  openTribePack(t: Tribe): PackCard[] | null {
    const s = this.state;
    if (!embassy.embassyOpen(s, t) || embassy.tribePacks(s, t) <= 0 || s.pendingReveal) return null;
    s.tribePacks = { ...(s.tribePacks ?? {}), [t]: embassy.tribePacks(s, t) - 1 };
    const cards = openTribePack(s, new Rng(randomSeed()), t, embassy.packFromTribe(s, t));
    s.pendingReveal = { type: 'recruit', tribe: t, cards: saveCards(cards), flipped: [] };
    this.commit();
    return cards;
  }

  openEmbassy(t: Tribe): boolean {
    const ok = embassy.openEmbassy(this.state, t);
    if (ok) this.toasts.push(`The ${embassy.tribeName(t)} sent an envoy to Greyford.`);
    this.commit();
    return ok;
  }

  craftTribeGear(t: Tribe): boolean {
    const ok = embassy.craftGear(this.state, t);
    if (ok) this.toasts.push(`The ${embassy.tribeName(t)} smiths made the guild a ${ITEM_BY_ID[embassy.TRIBE_GEAR[t]].name}.`);
    this.commit();
    return ok;
  }

  /** A card of the pack being revealed was turned over. */
  revealCard(i: number) {
    const p = this.state.pendingReveal;
    if (!p || p.flipped.includes(i)) return;
    p.flipped.push(i);
    this.persist();
  }

  /** The reveal is over (every card seen, and the player moved on). */
  finishReveal() {
    if (!this.state.pendingReveal) return;
    this.state.pendingReveal = null;
    this.commit();
  }

  /** A hero died in a skull region: a plaque in the Hall of the Fallen, some Essence back, and gone. */
  private bury(uid: string, regionId: string) {
    const s = this.state;
    const h = heroByUid(s, uid);
    if (!h) return;
    const d = HERO_BY_ID[h.defId];
    const rank = ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(d.rarity);
    const essence = (rank + 1) * h.stars * 3;
    s.essence += essence;
    s.memorial.push({ name: d.name, title: d.title, defId: d.id, rarity: d.rarity, stars: h.stars, level: h.level, regionId, at: this.now() });
    // Their gear goes back to the storehouse; their place in the party (and their post in town) is empty.
    h.gear = {};
    jobs.leavePost(s, uid);
    for (const p of s.parties) {
      p.slots = p.slots.map((x) => (x === uid ? null : x));
      if (p.captain === uid) p.captain = p.slots.find(Boolean) ?? null;
    }
    s.roster = s.roster.filter((x) => x.uid !== uid);
    this.toasts.push(`${d.name} ${d.title} has fallen in ${REGION_BY_ID[regionId].name}. Their name is carved in the Hall of the Fallen (+${essence} Essence).`);
  }

  // ---- Tutorial ----

  /** Something the tutorial waits for happened (a hero card opened, a spell cast…). */
  tutorialFlag(name: string) {
    if (this.state.tutorial.done || this.state.tutorial.flags[name]) return;
    this.state.tutorial.flags[name] = true;
    this.commit();
  }

  skipTutorial() {
    skipTutorial(this.state, (id) => town.addItem(this.state, id));
    this.toasts.push('Tutorial skipped. The starter gear is in your stores, and a gift pack is waiting.');
    this.commit();
  }

  abandonQuest(id: number) {
    abandonQuest(this.state, id, this.now());
    this.commit();
  }

  // ---- Spellbook ----

  equipSpell(id: string, slot?: number) {
    if (spellbook.equipSpell(this.state, id, slot)) this.commit();
  }

  unequipSpell(id: string) {
    spellbook.unequipSpell(this.state, id);
    this.commit();
  }

  moveSpell(id: string, by: -1 | 1) {
    spellbook.moveSpell(this.state, id, by);
    this.commit();
  }

  ascend(uid: string): boolean {
    const h = heroByUid(this.state, uid);
    const ok = !!h && ascend(this.state, h);
    if (ok) this.commit();
    return ok;
  }

  /** Spends Starshards and gold to awaken a hero past their star cap. */
  awaken(uid: string): boolean {
    const h = heroByUid(this.state, uid);
    if (!h || awakenBlock(h)) return false;
    const cost = AWAKEN_COST[h.awakened ?? 0];
    if (this.state.shards < cost.shards || this.state.gold < cost.gold) return false;
    this.state.shards -= cost.shards;
    this.state.gold -= cost.gold;
    h.awakened = (h.awakened ?? 0) + 1;
    this.state.records.awakenings = (this.state.records.awakenings ?? 0) + 1;
    this.commit();
    return true;
  }

  isAway(uid: string): boolean {
    return !!uid && (this.state.expeditions.some((e) => e.party.includes(uid)) || this.state.scouting.some((m) => m.uid === uid));
  }

  // ---- Scouting ----

  /** Sends one scout to map new land (open) or search known land for sites. */
  sendScout(uid: string, regionId: string, open: boolean): boolean {
    const h = heroByUid(this.state, uid);
    const region = REGION_BY_ID[regionId];
    if (!h || !region || scouting.scoutBlock(this.state, h, region, open, this.now())) return false;
    scouting.startScouting(this.state, h, regionId, open, this.now(), randomSeed());
    this.toasts.push(`${HERO_BY_ID[h.defId].name} set off to ${open ? 'scout' : 'search'} ${region.name}.`);
    this.commit();
    return true;
  }

  /** Scouts who are back: settle what happened. */
  private tickScouts() {
    const s = this.state;
    const now = this.now();
    const back = s.scouting.filter((m) => m.endsAt <= now);
    if (!back.length) return;
    for (const m of back) {
      s.scouting = s.scouting.filter((x) => x !== m);
      const res = scouting.resolveScouting(s, m, now);
      if (res.died) this.bury(m.uid, m.regionId);
      s.scoutLog.push({ at: now, regionId: m.regionId, ok: res.ok, text: res.text });
      while (s.scoutLog.length > 12) s.scoutLog.shift();
      this.toasts.push(res.text);
      if (res.opened) this.toasts.push(...scoutedQuest(s, m.regionId, now));
      const beacon = res.opened ? beaconAt(m.regionId) : null;
      if (beacon) this.toasts.push(`The scout found ${beacon.name} standing in ${REGION_BY_ID[m.regionId].name}, unlit. Beat every monster group there in one trip to light it.`);
      this.announceSecrets(checkSecrets(s, { kind: 'scout', uid: m.uid, regionId: m.regionId, ok: res.ok }));
    }
    this.commit();
  }

  private announceSecrets(joined: HeroDef[]) {
    for (const d of joined) {
      this.joined.push(d);
      this.toasts.push(`A stranger has joined the guild: ${d.name} ${d.title}.`);
    }
  }

  /** Puts a hero in a party slot (or empties it). A hero in another party at home moves over. */
  setPartySlot(party: number, slot: number, uid: string | null) {
    const s = this.state;
    if (party >= this.partiesUnlocked() || this.expeditionOf(party) || (uid && this.isAway(uid))) return;
    const p = s.parties[party];
    if (uid) {
      const from = partyOf(s, uid);
      if (from === party) {
        p.slots[p.slots.indexOf(uid)] = p.slots[slot];
      } else if (from >= 0) {
        const other = s.parties[from];
        other.slots[other.slots.indexOf(uid)] = null;
        if (other.captain === uid) other.captain = other.slots.find(Boolean) ?? null;
      }
    }
    p.slots[slot] = uid;
    // A hero who joins a party gives up their post in town.
    if (uid) jobs.leavePost(s, uid);
    if (!p.captain || !p.slots.includes(p.captain)) p.captain = p.slots.find(Boolean) ?? null;
    this.state.tutorial.flags.partyEdited = true;
    this.commit();
  }

  setRow(party: number, slot: number, row: Row) {
    if (this.expeditionOf(party)) return;
    this.state.parties[party].rows[slot] = row;
    this.state.tutorial.flags.partyEdited = true;
    this.commit();
  }

  setCaptain(party: number, uid: string) {
    const p = this.state.parties[party];
    if (p.slots.includes(uid) && !this.expeditionOf(party)) {
      p.captain = uid;
      this.state.tutorial.flags.partyEdited = true;
      this.commit();
    }
  }
}

/** "2:05" for a wound that has 2 minutes 5 seconds left. */
function fmtWound(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} left`;
}
