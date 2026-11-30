// Places: every area has a handful of its own, each found in its own way; a trip that goes for one is a
// piece of its own; and what the guild has found and dealt with adds up to the area's completion.
import { describe, expect, it } from 'vitest';
import { hasPlaces, leadHint, placesOf } from '../src/core/data/places';
import { hasHeart } from '../src/core/data/hearts';
import { REGION_BY_ID, REGIONS, setWorld } from '../src/core/data/world';
import { def } from '../src/core/heroes';
import { holdNeed } from '../src/core/hold';
import { adoptOldSites, areaCompletion, completePlace, findPlace, mastered, placeDone, placeFound, tripLeads } from '../src/core/places';
import { noteSite, resolveScouting, searchBlock, startScouting } from '../src/core/scouting';
import { buildReport, createSim, siteCleared, step, type Sim } from '../src/core/sim/expedition';
import { roadAhead } from '../src/core/sim/encounters';
import { addHero, newGame } from '../src/core/state';
import type { Orders, PlayerInput, SiteKind } from '../src/core/types';

const orders: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };

/** Five heroes strong enough for Brackenwood: a Rogue for the digging and a Cleric for the rites among them. */
function strongParty(level = 12, ids = ['brannoc', 'rowan', 'lyra', 'elowen', 'hilda']) {
  const s = newGame(0);
  const heroes = ids.map((id) => {
    const h = addHero(s, id);
    h.level = level;
    return h;
  });
  return { party: heroes.map((hero, i) => ({ hero, row: (i < 2 ? 'front' : 'back') as 'front' | 'back', items: [] })), captain: heroes[0].uid };
}

const LORE = 'Nobody remembers who built it.';

function toPlace(kind: SiteKind, seed = 11, name = `the test ${kind}`) {
  const { party, captain } = strongParty();
  return createSim({ regionId: 'brackenwood', party, orders, seed, captain, site: { kind, name, lore: LORE } });
}

/** Plays a trip to its end. `choose`: the Guildmaster's word at the place's choice card, given once the party stands there. */
function play(sim: Sim, choose?: number) {
  const inputs: PlayerInput[] = [];
  while (sim.phase !== 'done') {
    const f = sim.site?.findId !== undefined ? sim.finds[sim.site.findId] : undefined;
    if (choose !== undefined && f && f.reachedAt !== undefined && f.decided == null && !inputs.length) inputs.push({ tick: sim.tick + 1, kind: 'find', findId: f.id, choice: choose });
    step(sim, inputs);
    sim.events.length = 0;
  }
  return sim;
}

const told = (sim: Sim, re: RegExp) => sim.chronicle.some((l) => re.test(l));

describe('the places of an area', () => {
  it('every area has places of its own, named, with a history, each of a different kind', () => {
    for (const r of REGIONS) {
      const places = placesOf(r);
      if (!hasPlaces(r)) {
        expect(places).toEqual([]);
        continue;
      }
      expect(places.length).toBeGreaterThanOrEqual(4);
      expect(new Set(places.map((p) => p.kind)).size).toBe(places.length);
      expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
      for (const p of places) {
        expect(p.regionId).toBe(r.id);
        expect(p.name.length).toBeGreaterThan(5);
        expect(p.lore.length).toBeGreaterThan(20);
        expect(leadHint(p, r).length).toBeGreaterThan(10);
      }
    }
  });

  it('they are found in different ways: by scouts, by night, with the right orders, behind the heart', () => {
    for (const r of REGIONS.filter(hasPlaces)) {
      const hows = placesOf(r).map((p) => p.lead.how);
      // At least one for any scout, one for a party out at night and one for a party with the right orders.
      expect(placesOf(r).some((p) => p.lead.how === 'scout' && !p.lead.cls)).toBe(true);
      expect(hows).toContain('night');
      expect(hows).toContain('focus');
      expect(hows.includes('heart')).toBe(hasHeart(r));
      // Past the first ring, one needs a scout who knows what to look for.
      if (r.ring > 1) expect(placesOf(r).some((p) => p.lead.how === 'scout' && !!p.lead.cls)).toBe(true);
    }
    // Greenhollow, where a new guild starts: a shrine for its first scout.
    expect(placesOf(REGION_BY_ID.greenhollow)[0]).toMatchObject({ kind: 'shrine', lead: { how: 'scout' } });
  });

  it('they stay the same places for a given world, and differ between worlds', () => {
    const names = (id: string) => placesOf(REGION_BY_ID[id]).map((p) => `${p.kind}:${p.name}`).join('|');
    const before = REGIONS.filter(hasPlaces).map((r) => names(r.id));
    expect(REGIONS.filter(hasPlaces).map((r) => names(r.id))).toEqual(before);
    setWorld(12345);
    const other = REGIONS.filter(hasPlaces).map((r) => names(r.id));
    setWorld(0);
    expect(REGIONS.filter(hasPlaces).map((r) => names(r.id))).toEqual(before);
    expect(other).not.toEqual(before);
  });
});

describe('finding places', () => {
  it('a scout finds what a scout can read, one search after another, and is told who could read the rest', () => {
    const s = newGame(0);
    const r = REGIONS.find((x) => hasPlaces(x) && x.ring === 2 && !x.requires && placesOf(x).some((p) => p.lead.how === 'scout' && p.lead.cls && p.lead.cls !== 'ranger'))!;
    expect(r).toBeTruthy();
    s.explored.push(r.id);
    const lyra = addHero(s, 'lyra');
    lyra.level = 40;
    expect(def(lyra).heroClass).toBe('ranger');
    const hers = placesOf(r).filter((p) => p.lead.how === 'scout' && (!p.lead.cls || p.lead.cls === 'ranger')).map((p) => p.id);
    expect(searchBlock(s, lyra, r)).toBeNull();
    for (let seed = 1; seed < 300 && !searchBlock(s, lyra, r); seed++) {
      lyra.woundedUntil = 0;
      const m = startScouting(s, lyra, r.id, false, 0, seed);
      s.scouting = [];
      const res = resolveScouting(s, m, 0);
      for (const site of res.sites) {
        expect(site.placeId).toBeTruthy();
        expect(site.lore).toBeTruthy();
      }
    }
    expect(placesOf(r).filter((p) => placeFound(s, p.id)).map((p) => p.id).sort()).toEqual([...hers].sort());
    expect(s.sites.filter((x) => x.regionId === r.id)).toHaveLength(hers.length);
    // What is left is not for her: another kind of scout, or a party.
    expect(searchBlock(s, lyra, r)).toMatch(/needs a (Rogue|Beastmaster)/);
    // And what is left for parties is handed to every trip, to check against how it travels.
    const leads = tripLeads(s, REGION_BY_ID[r.id]);
    expect(leads.map((l) => l.how).sort()).toEqual(placesOf(r).filter((p) => p.lead.how !== 'scout').map((p) => p.lead.how).sort());
  });

  it('a party out by night, or sent with the right orders, comes across a place; by day or with other orders it does not', () => {
    const { party, captain } = strongParty();
    const night = { id: 'brackenwood:9', name: 'the tomb of Sister Wenna', how: 'night' as const };
    const hunt = { id: 'brackenwood:8', name: 'the lair of a great dire wolf', how: 'focus' as const, focus: 'hunt' as const };
    const trip = (time: 'day' | 'night', focus: Orders['focus']) => {
      const sim = play(createSim({ regionId: 'brackenwood', party, orders: { ...orders, focus }, seed: 5, captain, time, leads: [night, hunt] }));
      return { sim, report: buildReport(sim) };
    };
    const byDay = trip('day', 'explore');
    expect(byDay.report.placesFound).toBeUndefined();
    const byNight = trip('night', 'explore');
    expect(byNight.report.placesFound).toEqual([night.id]);
    expect(told(byNight.sim, /The dark shows what daylight hides.*the tomb of Sister Wenna.*guild's map/)).toBe(true);
    const hunting = trip('day', 'hunt');
    expect(hunting.report.placesFound).toEqual([hunt.id]);
    expect(told(hunting.sim, /Following sign.*the lair of a great dire wolf/)).toBe(true);
    expect(trip('night', 'hunt').report.placesFound).toEqual([night.id, hunt.id]);
  }, 120_000);

  it('the place behind the heart is found when the heart is taken', () => {
    const { party, captain } = strongParty(14);
    const lead = { id: 'oldmill:9', name: 'the shrine of Saint Odwin', how: 'heart' as const };
    let taken = 0;
    for (let seed = 1; seed <= 8 && !taken; seed++) {
      const sim = createSim({ regionId: 'oldmill', party, orders, seed, captain, leads: [lead] });
      const inputs: PlayerInput[] = [{ tick: 1, kind: 'route', key: 'heart', choice: 'take' }];
      while (sim.phase !== 'done') {
        step(sim, inputs);
        sim.events.length = 0;
      }
      const r = buildReport(sim);
      if (r.heart?.state !== 'taken') {
        expect(r.placesFound).toBeUndefined();
        continue;
      }
      taken += 1;
      expect(r.placesFound).toEqual([lead.id]);
      expect(told(sim, /Behind the keeper's seat a way led on, to the shrine of Saint Odwin/)).toBe(true);
    }
    expect(taken).toBe(1);
  }, 120_000);

  it("a dead adventurer's note, or a hermit's mark, puts one more of the area's places on the Map", () => {
    const s = newGame(0);
    const r = REGION_BY_ID.oldmill;
    const n = placesOf(r).length;
    for (let i = 0; i < n; i++) expect(noteSite(s, r.id, 7 + i, 0)?.placeId).toBeTruthy();
    expect(new Set(s.sites.map((x) => x.placeId)).size).toBe(n);
    // Nothing left to mark.
    expect(noteSite(s, r.id, 99, 0)).toBeNull();
  });
});

describe('a trip that goes for a place', () => {
  it('says what the place is when it comes in sight, and goes home once it is dealt with', () => {
    for (const kind of ['camp', 'lair', 'cache', 'tomb'] as SiteKind[]) {
      const sim = toPlace(kind, 11, kind === 'tomb' ? 'the tomb of Ser Edrin the Bold' : undefined);
      // On the road ahead from the start: what the party came for.
      expect(roadAhead(sim, 30).some((n) => n.key === 'place' && /what the party came for/.test(n.title))).toBe(true);
      play(sim);
      expect(sim.site?.seen, kind).toBe(true);
      expect(told(sim, new RegExp(LORE)), kind).toBe(true);
      expect(siteCleared(sim), kind).toBe(true);
      expect(buildReport(sim).site?.cleared, kind).toBe(true);
      expect(told(sim, /dealt with, the party turned for home/), kind).toBe(true);
      // It came home early: the place was the trip.
      expect(sim.tick, kind).toBeLessThan(sim.maxTicks * 0.95);
    }
  }, 120_000);

  it('the place is told before its guards are met, whatever lies on the trail before it', () => {
    for (const kind of ['lair', 'camp'] as SiteKind[]) {
      for (let seed = 1; seed <= 14; seed++) {
        const { party, captain } = strongParty();
        const sim = createSim({ regionId: seed % 2 ? 'greenhollow' : 'brackenwood', party, orders, seed, captain, site: { kind, name: `the test ${kind}`, lore: LORE } });
        let met = false;
        while (sim.phase !== 'done') {
          step(sim, []);
          sim.events.length = 0;
          // The moment one of the place's own bands wakes, the place has been told.
          if (!met && sim.site!.groups.some((g) => sim.groups[g].active)) {
            met = true;
            expect(sim.site!.seen, `${kind} ${seed}`).toBe(true);
            expect(told(sim, new RegExp(LORE)), `${kind} ${seed}`).toBe(true);
          }
        }
        expect(met, `${kind} ${seed}`).toBe(true);
      }
    }
  }, 180_000);

  it('a camp has its chief, a tomb its shade, and a cache is dug up before its owners come back', () => {
    const camp = toPlace('camp');
    expect(camp.units.some((u) => / War Chief$/.test(u.name) && u.boss)).toBe(true);
    expect(told(play(camp), /The camp burned behind them/)).toBe(true);

    const tomb = toPlace('tomb', 11, 'the tomb of Ser Edrin the Bold');
    expect(tomb.units.some((u) => u.name === 'The Shade of Ser Edrin the Bold')).toBe(true);
    // The guard does not stir until the living are in sight.
    expect(tomb.site!.groups.every((g) => tomb.groups[g].held)).toBe(true);
    expect(told(play(tomb), /The shade lowered its blade/)).toBe(true);

    const cache = toPlace('cache');
    // Nobody is there, and the chest is under the ground.
    expect(cache.site!.groups).toHaveLength(0);
    while (cache.phase !== 'done' && !cache.site!.dug) {
      expect(cache.chests[cache.site!.chest].taken).toBe(false);
      step(cache, []);
      cache.events.length = 0;
    }
    expect(told(cache, /found the fresh earth at once/)).toBe(true);
    expect(told(cache, /its owners came out of the trees/)).toBe(true);
    expect(cache.site!.groups).toHaveLength(1);
    play(cache);
    expect(cache.chests[cache.site!.chest].taken).toBe(true);
    expect(told(cache, /The hoard of the test cache/)).toBe(true);
  }, 120_000);

  it('a shrine: the vigil lights three braziers and fights for each; an offering is quiet; leaving it leaves it', () => {
    const vigil = play(toPlace('shrine'), 0);
    expect(vigil.site).toMatchObject({ choice: 'vigil', lit: 3, done: true });
    expect(vigil.site!.groups).toHaveLength(3);
    for (const n of ['first', 'second', 'third']) expect(told(vigil, new RegExp(`The ${n} brazier caught`))).toBe(true);
    expect(told(vigil, /three braziers burned steady.*the test shrine was awake/)).toBe(true);
    expect(siteCleared(vigil)).toBe(true);
    // The altar's gift is a Grimoire piece, as a shrine's always was (so near to town it is a Novice one more often than not).
    expect(told(vigil, /on the altar lay a (Grimoire|Novice Pack) piece/)).toBe(true);
    // An offering leaves none.
    expect(told(play(toPlace('shrine'), 1), /on the altar lay/)).toBe(false);
    // The vigil is kept at the shrine: nobody wandered on to the next crossroads between braziers.
    const lit = vigil.chronicle.findIndex((l) => /first brazier caught/.test(l));
    const awake = vigil.chronicle.findIndex((l) => /was awake/.test(l));
    expect(vigil.chronicle.slice(lit, awake).some((l) => /crossroads|by the trail/.test(l))).toBe(false);

    const offering = play(toPlace('shrine'), 1);
    expect(offering.site).toMatchObject({ choice: 'offering', done: true });
    expect(offering.site!.groups).toHaveLength(0);
    expect(told(offering, /left their offering at the test shrine/)).toBe(true);
    expect(siteCleared(offering)).toBe(true);

    const left = play(toPlace('shrine'), -1);
    expect(left.site!.choice).toBe('left');
    expect(siteCleared(left)).toBe(false);
    expect(buildReport(left).site?.cleared).toBe(false);
    expect(told(left, /left the test shrine as they found it/)).toBe(true);

    // The choice is made at the altar: a word from the road is not heard.
    const early = toPlace('shrine');
    step(early, [{ tick: early.tick, kind: 'find', findId: early.site!.findId!, choice: 0 }]);
    expect(early.site!.choice).toBeUndefined();
    // Left to the Captain, it is still settled one way or the other.
    expect(play(early).site!.choice).toBeTruthy();
  }, 180_000);

  it('a hermit: an evening of stories marks the map; a trade mends the party; and nobody fights', () => {
    const listen = play(toPlace('hermit'), 0);
    expect(listen.site).toMatchObject({ choice: 'listen', done: true });
    expect(buildReport(listen).hermitMap).toBe(true);
    expect(buildReport(listen).site?.cleared).toBe(true);

    const trade = play(toPlace('hermit'), 1);
    expect(trade.site).toMatchObject({ choice: 'trade', done: true });
    expect(buildReport(trade).hermitMap).toBeUndefined();
    expect(buildReport(trade).materials.herbs ?? 0).toBeGreaterThan(0);
    expect(told(trade, /the hermit dressed every wound/)).toBe(true);
    for (const sim of [listen, trade]) expect(sim.site!.groups).toHaveLength(0);
    // The choices at a place are not journal entries.
    expect(buildReport(listen).discoveries ?? []).not.toContain('site_hermit');
  }, 120_000);
});

describe('area completion', () => {
  it('counts the area secured, its story, its heart, and every place found and dealt with', () => {
    const s = newGame(0);
    const r = REGION_BY_ID.oldmill;
    if (!s.explored.includes(r.id)) s.explored.push(r.id);
    const places = placesOf(r);
    let c = areaCompletion(s, r);
    expect(c.pct).toBe(0);
    expect(c.marks.map((m) => m.text)).toEqual(['Area secured', 'Its story told', expect.stringMatching(/ taken$/)]);
    expect(c.total).toBe(c.marks.length + 2 * places.length);
    // Every place not yet found says how it comes to light.
    for (const p of c.places) expect(p.hint).toBe(leadHint(p.place, r));

    for (const p of places) expect(findPlace(s, p, 1)?.placeId).toBe(p.id);
    // Finding a place twice does nothing.
    expect(findPlace(s, places[0], 2)).toBeNull();
    c = areaCompletion(s, r);
    expect(c.done).toBe(places.length);
    expect(c.places.every((p) => p.found && !p.done)).toBe(true);
    expect(s.sites.filter((x) => x.regionId === r.id).map((x) => x.name)).toEqual(places.map((p) => p.name));

    for (const p of places) completePlace(s, p.id, 3);
    expect(places.every((p) => placeDone(s, p.id))).toBe(true);
    expect(mastered(s, r.id)).toBe(false);
    s.hold = { ...(s.hold ?? {}), [r.id]: holdNeed(r) };
    s.stories = { [r.id]: 3 };
    expect(areaCompletion(s, r).pct).toBeLessThan(100);
    s.heartsTaken = { [r.id]: 1 };
    c = areaCompletion(s, r);
    expect(c).toMatchObject({ pct: 100, done: c.total });
    expect(mastered(s, r.id)).toBe(true);
    // A fortress has no list.
    expect(areaCompletion(s, REGIONS.find((x) => x.siege)!).total).toBe(0);
  });

  it('an area the guild knows every corner of pays a little more', () => {
    const { party, captain } = strongParty();
    const plain = createSim({ regionId: 'brackenwood', party, orders, seed: 3, captain });
    const known = createSim({ regionId: 'brackenwood', party, orders, seed: 3, captain, mastered: true });
    expect(known.goldMult / plain.goldMult).toBeCloseTo(1.1);
    expect(told(known, /knows every corner of Brackenwood/)).toBe(true);
  });

  it('a save from before places: an old site becomes the area\'s place of the same kind, and the rest are forgotten', () => {
    const s = newGame(0);
    const shrine = placesOf(REGION_BY_ID.greenhollow)[0];
    s.sites = [
      { id: 1, kind: 'shrine', regionId: 'greenhollow', name: 'a forgotten shrine', foundAt: 5 },
      { id: 2, kind: 'shrine', regionId: 'greenhollow', name: 'a wayside shrine', foundAt: 6 },
      { id: 3, kind: 'lair', regionId: 'greenhollow', name: 'the lair of a great wolf', foundAt: 7 },
    ];
    adoptOldSites(s);
    expect(s.sites).toHaveLength(1);
    expect(s.sites[0]).toMatchObject({ id: 1, placeId: shrine.id, name: shrine.name, lore: shrine.lore });
    expect(s.places?.[shrine.id]).toEqual({ found: 5 });
  });
});
