// Crossroads: the trail parts into two or three ways of different kinds, and the Captain picks one by who they are.
import { describe, expect, it } from 'vitest';
import { REGION_BY_ID } from '../src/core/data/world';
import { captainLean, chosenWay, createSim, dist, heroWayOpinion, onRoute, ordersWayScore, pointAt, runUntil, step, wayFit, wayInfo, type Fork, type Sim, type Unit, type WayKind } from '../src/core/sim/expedition';
import { roadAhead } from '../src/core/sim/encounters';
import { addHero, newGame } from '../src/core/state';
import type { Orders, PlayerInput } from '../src/core/types';

const orders: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };
const SAFE: WayKind[] = ['road', 'shrine', 'stranger'];
const HARD: WayKind[] = ['ruins', 'camp', 'lost', 'den', 'vault'];
/** Hard ways with something to fight on them (a vault's danger is its lock and its traps). */
const GUARDED: WayKind[] = ['ruins', 'camp', 'lost', 'den'];

/** A party led by the given hero, with four steady companions so that the Captain's nature is what counts (no Rogue or Mage among the four). */
function partyLedBy(captainId: string, others = ['brannoc', 'grimgar', 'hollis', 'wren'], level = 6) {
  const s = newGame(0);
  const heroes = [captainId, ...others].map((id) => {
    const h = addHero(s, id);
    h.level = level;
    return h;
  });
  return { party: heroes.map((hero, i) => ({ hero, row: (i < 2 ? 'front' : 'back') as 'front' | 'back', items: [] })), captain: heroes[0].uid };
}

const crossroads = (sim: Sim) => sim.forks.filter((f) => f.ways);
const make = (regionId: string, captainId: string, seed: number, o: Orders = orders, others?: string[], level = 6) => {
  const { party, captain } = partyLedBy(captainId, others, level);
  return createSim({ regionId, party, orders: o, seed, captain });
};
/** The Guildmaster's waypoint for a way of a crossroads. */
const mark = (f: Fork, way: number): PlayerInput => ({ tick: 0, kind: 'route', key: `fork:${f.id}`, choice: 'take', way });

/** Runs a trip to its end, noting how close the leader came to each way's place on the way out and on the way home. */
function walk(sim: Sim, inputs: PlayerInput[] = []) {
  const near: Record<string, number> = {};
  const note = (key: string, d: number) => { near[key] = Math.min(near[key] ?? Infinity, d); };
  while (sim.phase !== 'done') {
    step(sim, inputs);
    sim.events.length = 0;
    for (const f of crossroads(sim)) f.ways!.forEach((w, i) => note(`${f.id}:${i}:${sim.phase}`, dist(sim.leader, w.poi)));
  }
  return near;
}

describe('crossroads: two or three ways', () => {
  it('parts the trail into ways that meet again: a safe way and a hard one, two hard ways, or three ways', () => {
    const shapes = { safeOrHard: 0, twoHard: 0, three: 0 };
    const kinds = new Set<WayKind>();
    let seen = 0;
    for (const regionId of ['oldmill', 'brackenwood', 'saltshore', 'watchtower', 'elderwood', 'barrow']) {
      for (let seed = 1; seed <= 20; seed++) {
        const sim = make(regionId, 'pip', seed);
        expect(crossroads(sim).length).toBe(REGION_BY_ID[regionId].durationSec >= 200 ? 2 : 1);
        for (const f of crossroads(sim)) {
          seen++;
          const ways = f.ways!;
          expect([2, 3]).toContain(ways.length);
          // Every way is of a different kind, and the least dangerous comes first.
          expect(new Set(ways.map((w) => w.kind)).size).toBe(ways.length);
          for (let i = 1; i < ways.length; i++) expect(wayInfo(ways[i]).danger).toBeGreaterThanOrEqual(wayInfo(ways[i - 1]).danger);
          expect(f.kind).toBe(ways[ways.length - 1].kind);
          const safe = ways.filter((w) => SAFE.includes(w.kind)).length;
          expect(safe).toBeLessThanOrEqual(1);
          for (const w of ways) {
            expect([...SAFE, ...HARD]).toContain(w.kind);
            kinds.add(w.kind);
          }
          if (ways.length === 3) shapes.three++;
          else if (safe) shapes.safeOrHard++;
          else shapes.twoHard++;
          // Every way leaves from the crossroads and they all meet again at its far end.
          ways.forEach((w, i) => {
            expect(dist(pointAt(sim, w.from).p, f)).toBeLessThan(1);
            expect(dist(pointAt(sim, w.to).p, f.end!)).toBeLessThan(1);
            expect(dist(pointAt(sim, w.poiDist).p, w.poi)).toBeLessThan(1);
            // They run well apart, so the party on one is out of reach of whatever lives on another.
            for (const o of ways.slice(i + 1)) expect(dist(w.poi, o.poi)).toBeGreaterThan(240);
            // A way with something to fight has it standing there, marked with its crossroads and its way.
            const groups = sim.groups.filter((g) => g.forkId === f.id && g.way === i);
            expect(groups.length).toBe(GUARDED.includes(w.kind) ? 1 : 0);
          });
          expect(f.end!.x - f.x).toBeGreaterThan(700);
          // Nothing of the trail's own is set down inside a crossroads.
          const inside = (d: number) => d > f.at && d < f.spurEnd;
          for (const fd of sim.finds) if (fd.at !== undefined) expect(inside(fd.at)).toBe(false);
          for (const lm of sim.landmarks) expect(inside(lm.at)).toBe(false);
          for (const hz of sim.hazards) expect(hz.from < f.spurEnd && hz.to > f.at).toBe(false);
          for (const b of sim.ropeBridges) expect(b.from < f.spurEnd && b.to > f.at).toBe(false);
        }
      }
    }
    expect(seen).toBeGreaterThan(180);
    // About half offer a safe way and a hard one, three in ten two hard ways, two in ten three ways.
    expect(shapes.safeOrHard / seen).toBeGreaterThan(0.38);
    expect(shapes.safeOrHard / seen).toBeLessThan(0.62);
    expect(shapes.twoHard / seen).toBeGreaterThan(0.2);
    expect(shapes.twoHard / seen).toBeLessThan(0.4);
    expect(shapes.three / seen).toBeGreaterThan(0.1);
    expect(shapes.three / seen).toBeLessThan(0.3);
    expect([...kinds].sort()).toEqual([...SAFE, ...HARD].sort());
  });

  it('a tribe on its home ground finds its secret way in place of the last way', () => {
    // Three Ironroot in the mountains: an ore seam only they can see.
    let found = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const sim = make('foothill', 'brannoc', seed);
      const f = crossroads(sim)[0];
      const last = f.ways![f.ways!.length - 1];
      if (HARD.includes(last.kind) || SAFE.includes(last.kind)) continue;
      found++;
      expect(wayInfo(last).risk).toMatch(/^Only /);
      expect(captainLean(sim, f).way).toBe(f.ways!.length - 1);
    }
    expect(found).toBeGreaterThan(0);
  });

  it('walks only the way that was chosen, whichever of two or three it is, and comes home by it', () => {
    let tried = 0, threes = 0;
    for (const regionId of ['oldmill', 'saltshore']) {
      for (let seed = 1; seed <= 30 && (tried < 14 || threes < 3); seed++) {
        const f0 = crossroads(make(regionId, 'rowan', seed, orders, undefined, 9))[0];
        for (let pick = 0; pick < f0.ways!.length; pick++) {
          const sim = make(regionId, 'rowan', seed, orders, undefined, 9);
          const near = walk(sim, [mark(f0, pick)]);
          const f = sim.forks[f0.id];
          if (f.pick === undefined || sim.outcome !== 'returned') continue;
          tried++;
          if (f.ways!.length === 3) threes++;
          expect(f.pick).toBe(pick);
          expect(chosenWay(f)).toBe(f.ways![pick]);
          f.ways!.forEach((w, i) => {
            const mine = i === pick;
            expect(w.arrived).toBe(mine);
            // Out and home, the party passed through its own way's place and stayed clear of the others'.
            for (const phase of ['out', 'home']) {
              if (mine) expect(near[`${f.id}:${i}:${phase}`]).toBeLessThan(40);
              else expect(near[`${f.id}:${i}:${phase}`]).toBeGreaterThan(150);
            }
            // Whatever lives on a way was fought only by a party that went that way, and its chests stayed shut.
            const guards = sim.groups.filter((g) => g.forkId === f.id && g.way === i);
            for (const g of guards) expect(onRoute(sim, g)).toBe(mine);
            if (mine) {
              expect(guards.every((g) => g.cleared)).toBe(true);
            } else {
              expect(guards.every((g) => !g.cleared && !g.active)).toBe(true);
              expect(sim.units.filter((u) => guards.some((g) => g.id === u.group)).every((u) => u.alive && u.hp === u.maxHp)).toBe(true);
              expect(sim.chests.filter((c) => c.forkId === f.id && c.way === i).every((c) => !c.taken)).toBe(true);
            }
          });
        }
      }
    }
    expect(tried).toBeGreaterThanOrEqual(14);
    expect(threes).toBeGreaterThanOrEqual(3);
  }, 180_000);

  it('weighs each way by who is asked, by the orders, and by what the party is fit for', () => {
    const u = (personality: string, grudge?: string, heroClass?: string) => ({ personality, grudge, heroClass }) as unknown as Unit;
    const way = (kind: WayKind, family?: string) => ({ kind, family });
    const likes = (who: Unit, a: WayKind, b: WayKind) => heroWayOpinion(who, way(a), false) > heroWayOpinion(who, way(b), false);
    // Greedy and curious heroes want the track that may hold a treasure; a cowardly one wants the road.
    expect(likes(u('greedy'), 'lost', 'road')).toBe(true);
    expect(likes(u('curious'), 'lost', 'road')).toBe(true);
    expect(likes(u('cowardly'), 'road', 'lost')).toBe(true);
    expect(likes(u('cowardly'), 'road', 'camp')).toBe(true);
    // A reckless hero and a glory hound want the fight; a protective one goes where someone needs help.
    expect(likes(u('reckless'), 'camp', 'road')).toBe(true);
    expect(likes(u('gloryhound'), 'camp', 'shrine')).toBe(true);
    expect(likes(u('protective'), 'stranger', 'ruins')).toBe(true);
    // Between two hard ways the flavour decides: the glory hound wants the great beast, the reckless one the
    // camp, the greedy one the sure treasure, the curious one the track nobody knows.
    expect(likes(u('gloryhound'), 'den', 'camp')).toBe(true);
    expect(likes(u('gloryhound'), 'den', 'vault')).toBe(true);
    expect(likes(u('reckless'), 'camp', 'den')).toBe(true);
    expect(likes(u('greedy'), 'vault', 'camp')).toBe(true);
    expect(likes(u('greedy'), 'ruins', 'lost')).toBe(true);
    expect(likes(u('curious'), 'lost', 'vault')).toBe(true);
    expect(likes(u('cowardly'), 'vault', 'den')).toBe(true);
    // A steady hero has no leaning of their own: the orders decide.
    for (const k of [...SAFE, ...HARD]) expect(heroWayOpinion(u('steady'), way(k), false)).toBe(0);
    // An old grudge pulls toward that family's camp, and a hurt party thinks again.
    expect(heroWayOpinion(u('steady', 'Goblins'), way('camp', 'Goblins'), false)).toBeGreaterThan(0);
    expect(heroWayOpinion(u('reckless'), way('camp'), true)).toBeLessThan(heroWayOpinion(u('reckless'), way('camp'), false));
    expect(heroWayOpinion(u('gloryhound'), way('den'), true)).toBeLessThan(heroWayOpinion(u('gloryhound'), way('den'), false));
    expect(heroWayOpinion(u('steady'), way('shrine'), true)).toBeGreaterThan(heroWayOpinion(u('steady'), way('shrine'), false));
    // Orders: Hunt and a bold stance for the fights, Treasure for the tower, the track and the vault, nothing for the road.
    const o = (focus: Orders['focus'], stance: Orders['stance']): Orders => ({ focus, stance, retreatAtPct: 30 });
    expect(ordersWayScore(o('hunt', 'bold'), 'camp')).toBeGreaterThan(ordersWayScore(o('explore', 'cautious'), 'camp'));
    expect(ordersWayScore(o('hunt', 'balanced'), 'den')).toBeGreaterThan(ordersWayScore(o('treasure', 'balanced'), 'den'));
    expect(ordersWayScore(o('treasure', 'balanced'), 'lost')).toBeGreaterThan(ordersWayScore(o('hunt', 'balanced'), 'lost'));
    expect(ordersWayScore(o('treasure', 'balanced'), 'vault')).toBeGreaterThan(ordersWayScore(o('hunt', 'balanced'), 'vault'));
    expect(ordersWayScore(o('treasure', 'bold'), 'road')).toBe(0);
    // A sealed vault is a job for a Rogue or a Mage, and a poor idea without one.
    expect(wayFit([u('steady', undefined, 'rogue')], 'vault')).toBeGreaterThan(0);
    expect(wayFit([u('steady', undefined, 'mage')], 'vault')).toBeGreaterThan(0);
    expect(wayFit([u('steady', undefined, 'warrior')], 'vault')).toBeLessThan(0);
    expect(wayFit([u('steady', undefined, 'warrior')], 'camp')).toBe(0);
  });

  it('lets the Captain decide: a cowardly one takes the least dangerous way, a greedy or reckless one rarely does', () => {
    const hunting: Orders = { focus: 'hunt', stance: 'balanced', retreatAtPct: 25 };
    const tally = (captainId: string) => {
      let least = 0, seen = 0, fights = 0, fightOffers = 0;
      for (let seed = 1; seed <= 24; seed++) {
        const sim = runUntil(make('brackenwood', captainId, seed, hunting), []);
        for (const f of crossroads(sim)) {
          if (f.pick === undefined) continue;
          seen++;
          // (Of ways that are equally dangerous, the Captain takes the one they mind least.)
          if (wayInfo(f.ways![f.pick]).danger === Math.min(...f.ways!.map((w) => wayInfo(w).danger))) least++;
          // Where a camp or a den was on offer beside something else: did they go for the fight?
          const fight = f.ways!.findIndex((w) => w.kind === 'camp' || w.kind === 'den');
          if (fight >= 0 && f.ways!.some((w) => w.kind !== 'camp' && w.kind !== 'den')) {
            fightOffers++;
            if (f.ways![f.pick].kind === 'camp' || f.ways![f.pick].kind === 'den') fights++;
          }
        }
      }
      expect(seen).toBeGreaterThan(15);
      expect(fightOffers).toBeGreaterThan(5);
      return { least: least / seen, fights: fights / fightOffers };
    };
    const coward = tally('pip');
    const greedy = tally('rowan');
    const reckless = tally('briar');
    expect(coward.least).toBeGreaterThan(0.8);
    expect(greedy.least).toBeLessThan(coward.least - 0.4);
    expect(reckless.least).toBeLessThan(coward.least - 0.4);
    // The reckless Captain looks for the fight; the cowardly one seldom does, even under Hunt orders.
    expect(reckless.fights).toBeGreaterThan(0.75);
    expect(coward.fights).toBeLessThan(reckless.fights - 0.4);
  }, 120_000);

  it('says beforehand which way the Captain leans, and the chronicle says who chose and why', () => {
    let told = 0, agreed = 0, leaned = 0, three = 0;
    for (const captainId of ['rowan', 'pip', 'briar', 'tamsin']) {
      for (let seed = 1; seed <= 8; seed++) {
        const sim = make('brackenwood', captainId, seed);
        const before = new Map<number, number | null>();
        while (sim.phase !== 'done') {
          for (const f of crossroads(sim)) if (f.pick === undefined) before.set(f.id, captainLean(sim, f).way);
          step(sim);
          sim.events.length = 0;
        }
        for (const f of crossroads(sim)) {
          const lean = before.get(f.id);
          if (f.pick === undefined || lean == null) continue;
          leaned++;
          if (lean === f.pick) agreed++;
        }
        told += sim.chronicle.filter((l) => /^A crossroads: (one way|three ways)/.test(l) && l.includes('(Captain')).length;
        three += sim.chronicle.filter((l) => l.startsWith('A crossroads: three ways: ')).length;
      }
    }
    expect(leaned).toBeGreaterThan(20);
    // (The lean is read a tick before the party gets there; it is the same weighing, so it holds.)
    expect(agreed).toBe(leaned);
    expect(told).toBeGreaterThan(20);
    expect(three).toBeGreaterThan(0);
  }, 60_000);

  it('says who really chose: the Captain, the others talking them round, or the orders', () => {
    const run = (ids: string[], o: Orders, regionId: string) => {
      const whys = new Set<string>();
      const lines: string[] = [];
      for (let seed = 1; seed <= 16; seed++) {
        const sim = make(regionId, ids[0], seed, o, ids.slice(1));
        for (const f of crossroads(sim)) {
          const lean = captainLean(sim, f);
          if (lean.way !== null) whys.add(lean.why);
        }
        runUntil(sim, []);
        lines.push(...sim.chronicle.filter((l) => l.startsWith('A crossroads: ')));
      }
      return { whys, text: lines.join('\n') };
    };
    // A steady Captain has no leaning of their own: with steady companions, the orders decide
    // (unless it is a grudge, their own or the others', or a vault the party has nobody for).
    const steady = run(['brannoc', 'grimgar', 'hollis', 'wren', 'aldric'], { focus: 'hunt', stance: 'bold', retreatAtPct: 25 }, 'brackenwood');
    expect(steady.whys.has('orders')).toBe(true);
    expect(steady.text).toContain('followed the Guildmaster\'s orders and');
    // A shy Captain among greedy and curious heroes gets talked round, and the chronicle says so.
    const shy = run(['elowen', 'rowan', 'ssiv', 'tamsin', 'lyra'], { focus: 'hunt', stance: 'balanced', retreatAtPct: 25 }, 'brackenwood');
    expect(shy.whys.has('party')).toBe(true);
    expect(shy.text).toContain('let the others have their way and');
    // A greedy Captain needs no telling.
    const greedy = run(['rowan', 'brannoc', 'grimgar', 'hollis', 'wren'], { focus: 'hunt', stance: 'balanced', retreatAtPct: 25 }, 'brackenwood');
    expect(greedy.whys.has('captain')).toBe(true);
    expect(greedy.text).toContain('Rowan (Captain, greedy)');
    // A Captain with a score to settle heads for that family's camp, steady or not (Brannoc and goblins).
    const grudge = run(['brannoc', 'grimgar', 'hollis', 'wren', 'aldric'], { focus: 'explore', stance: 'balanced', retreatAtPct: 25 }, 'warrens');
    expect(grudge.whys.has('grudge')).toBe(true);
    expect(grudge.text).toContain('had a score to settle and');
  }, 120_000);

  it('the road-ahead panel lists every way of a crossroads, and the Guildmaster\'s waypoint names one', () => {
    for (const seed of [5, 6, 7, 8, 9, 10, 11, 12]) {
      const sim = make('oldmill', 'pip', seed);
      const f = crossroads(sim)[0];
      // Walk up to just before the crossroads, so it is on the list.
      while (sim.leaderDist < f.at - 600 && sim.phase === 'out') step(sim);
      const node = roadAhead(sim, 12).find((n) => n.key === `fork:${f.id}`)!;
      expect(node.title).toBe(f.ways!.length === 3 ? 'A crossroads: three ways' : 'A crossroads');
      expect(node.ways!.map((w) => w.name)).toEqual(f.ways!.map((w) => wayInfo(w).name));
      expect(node.options!.map((o) => o.label)).toEqual(f.ways!.map((w) => wayInfo(w).short));
      expect(node.options!.map((o) => o.way)).toEqual(f.ways!.map((_, i) => i));
      expect(node.marked).toBeNull();
      // A cowardly Captain leans to the least dangerous way, by their own nature.
      expect(node.lean).toBe(0);
      expect(node.why).toBe('captain');
      // The waypoint sends the party down the last way anyway, and the panel shows the mark.
      const last = f.ways!.length - 1;
      const inputs: PlayerInput[] = [{ tick: sim.tick, kind: 'route', key: `fork:${f.id}`, choice: 'take', way: last }];
      step(sim, inputs);
      expect(roadAhead(sim, 12).find((n) => n.key === `fork:${f.id}`)!.marked).toBe(last);
      while (f.pick === undefined && sim.phase === 'out') step(sim, inputs);
      expect(f.pick).toBe(last);
      expect(sim.chronicle.some((l) => l.includes(`The Guildmaster had marked it on the map: ${wayInfo(f.ways![last]).name.toLowerCase()}.`))).toBe(true);
    }
    // An older mark that only said "the safer" or "the bolder" still works.
    const old = make('oldmill', 'briar', 5);
    const f = crossroads(old)[0];
    const inputs: PlayerInput[] = [{ tick: 0, kind: 'route', key: `fork:${f.id}`, choice: 'skip' }];
    while (f.pick === undefined && old.phase === 'out') step(old, inputs);
    expect(f.pick).toBe(0);
  }, 60_000);

  it('the overgrown track may hold a lost treasure, and may not', () => {
    let found = 0, empty = 0;
    for (const regionId of ['oldmill', 'brackenwood', 'saltshore', 'watchtower']) {
      for (let seed = 1; seed <= 60; seed++) {
        const sim = make(regionId, 'brannoc', seed, orders, undefined, 9);
        const marks = crossroads(sim).flatMap((f) => {
          const i = f.ways!.findIndex((w) => w.kind === 'lost');
          return i >= 0 ? [mark(f, i)] : [];
        });
        if (!marks.length) continue;
        runUntil(sim, marks);
        const text = sim.chronicle.join('\n');
        found += (text.match(/a strongbox somebody never came back for/g) ?? []).length;
        empty += (text.match(/a cellar somebody had emptied long ago/g) ?? []).length;
      }
    }
    expect(found + empty).toBeGreaterThan(20);
    expect(found / (found + empty)).toBeGreaterThan(0.25);
    expect(found / (found + empty)).toBeLessThan(0.65);
  }, 120_000);

  it('the great beast\'s den: one huge monster, and its hide for whoever brings it down', () => {
    let dens = 0;
    for (const regionId of ['oldmill', 'brackenwood', 'saltshore']) {
      for (let seed = 1; seed <= 60 && dens < 5; seed++) {
        const sim = make(regionId, 'brannoc', seed, orders, undefined, 10);
        const f = crossroads(sim).find((x) => x.ways!.some((w) => w.kind === 'den'));
        if (!f) continue;
        const i = f.ways!.findIndex((w) => w.kind === 'den');
        const g = sim.groups.find((x) => x.forkId === f.id && x.way === i)!;
        const beasts = sim.units.filter((u) => u.group === g.id);
        expect(beasts).toHaveLength(1);
        const beast = beasts[0];
        expect(beast.name.startsWith('Great ')).toBe(true);
        expect(beast.boss).toBe(true);
        // Twice and more the health of the same monster elsewhere on the trail.
        const kin = sim.units.filter((u) => u.side === 'enemy' && u.key === beast.key && !u.boss);
        if (kin.length) expect(beast.maxHp).toBeGreaterThan(Math.max(...kin.map((u) => u.maxHp)) * 2);
        expect(wayInfo(f.ways![i]).risk).toMatch(/^A great /);
        const hides = sim.materials.hides ?? 0;
        runUntil(sim, [mark(f, i)]);
        if (f.pick !== i || !f.ways![i].arrived) continue;
        dens++;
        expect(beast.alive).toBe(false);
        expect(sim.chronicle.some((l) => l.startsWith('The den was quiet at last.'))).toBe(true);
        expect(sim.materials.hides ?? 0).toBeGreaterThan(hides);
      }
    }
    expect(dens).toBeGreaterThanOrEqual(3);
  }, 120_000);

  it('the sealed vault: a Rogue picks it, a Mage reads it, anyone else forces it and meets the traps', () => {
    const outcome = { rogue: 0, mage: 0, forced: 0 };
    const tryWith = (captainId: string, others: string[], want: keyof typeof outcome) => {
      for (const regionId of ['oldmill', 'brackenwood', 'saltshore']) {
        for (let seed = 1; seed <= 60 && outcome[want] < 3; seed++) {
          const sim = make(regionId, captainId, seed, orders, others, 10);
          const f = crossroads(sim).find((x) => x.ways!.some((w) => w.kind === 'vault'));
          if (!f) continue;
          const i = f.ways!.findIndex((w) => w.kind === 'vault');
          // Nothing stands guard: its danger is the lock and the traps.
          expect(sim.groups.some((g) => g.forkId === f.id && g.way === i)).toBe(false);
          const inputs = [mark(f, i)];
          let before: number[] | null = null;
          let after: number[] | null = null;
          let pausedFor = 0;
          while (sim.phase !== 'done') {
            const arrived = f.ways![i].arrived;
            const hp = sim.units.filter((u) => u.side === 'hero' && !u.pet).map((u) => u.hp);
            step(sim, inputs);
            sim.events.length = 0;
            if (!arrived && f.ways![i].arrived) {
              before = hp;
              after = sim.units.filter((u) => u.side === 'hero' && !u.pet).map((u) => u.hp);
              pausedFor = sim.pauseUntil - sim.tick;
            }
          }
          if (!before || !after) continue;
          outcome[want]++;
          const text = sim.chronicle.join('\n');
          const hurt = before.filter((h, k) => after![k] < h - 1).length;
          if (want === 'rogue') {
            expect(text).toContain('picked the lock of the sealed vault');
            expect(hurt).toBe(0);
          } else if (want === 'mage') {
            expect(text).toContain('read the runes on the sealed vault');
            expect(hurt).toBe(0);
          } else {
            expect(text).toContain('so the party forced the sealed vault');
            expect(hurt).toBe(2);
            expect(pausedFor).toBeGreaterThan(50);
          }
          expect(text).toMatch(/Inside: \d+ gold/);
        }
      }
    };
    tryWith('rowan', ['brannoc', 'grimgar', 'hollis', 'wren'], 'rogue');
    tryWith('elowen', ['brannoc', 'grimgar', 'hollis', 'wren'], 'mage');
    tryWith('brannoc', ['grimgar', 'hollis', 'wren', 'aldric'], 'forced');
    expect(outcome).toEqual({ rogue: 3, mage: 3, forced: 3 });
  }, 180_000);

  it('a siege\'s approach offers the road or a way through a camp', () => {
    const { party, captain } = partyLedBy('brannoc');
    const sim = createSim({ regionId: 'gobfort', party, orders, seed: 3, captain, siege: true });
    const cs = crossroads(sim);
    expect(cs.length).toBeGreaterThan(0);
    for (const f of cs) expect(f.ways!.map((w) => w.kind)).toEqual(['road', 'camp']);
  });
});
