// Crossroads: the trail parts into a safer way and a bolder way, and the Captain picks one by who they are.
import { describe, expect, it } from 'vitest';
import { REGION_BY_ID } from '../src/core/data/world';
import { captainLean, chosenWay, createSim, dist, heroWayOpinion, ordersWayScore, pointAt, runUntil, step, wayInfo, type Fork, type Sim, type Unit, type WayKind } from '../src/core/sim/expedition';
import { roadAhead } from '../src/core/sim/encounters';
import { addHero, newGame } from '../src/core/state';
import type { Orders, PlayerInput } from '../src/core/types';

const orders: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };
const SAFE: WayKind[] = ['road', 'shrine', 'stranger'];
const BOLD: WayKind[] = ['ruins', 'camp', 'lost'];

/** A party led by the given hero, with four steady companions so that the Captain's nature is what counts. */
function partyLedBy(captainId: string) {
  const s = newGame(0);
  const ids = [captainId, 'brannoc', 'grimgar', 'hollis', 'wren'];
  const heroes = ids.map((id) => {
    const h = addHero(s, id);
    h.level = 6;
    return h;
  });
  return { party: heroes.map((hero, i) => ({ hero, row: (i < 2 ? 'front' : 'back') as 'front' | 'back', items: [] })), captain: heroes[0].uid };
}

const crossroads = (sim: Sim) => sim.forks.filter((f) => f.ways);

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

describe('crossroads: two ways', () => {
  it('parts the trail into a safer way and a bolder one that meet again', () => {
    let seen = 0;
    for (const regionId of ['oldmill', 'brackenwood', 'foothill', 'elderwood']) {
      for (let seed = 1; seed <= 12; seed++) {
        const { party, captain } = partyLedBy('brannoc');
        const sim = createSim({ regionId, party, orders, seed, captain });
        expect(crossroads(sim).length).toBe(REGION_BY_ID[regionId].durationSec >= 200 ? 2 : 1);
        for (const f of crossroads(sim)) {
          seen++;
          const [safe, bold] = f.ways!;
          expect(SAFE).toContain(safe.kind);
          expect(f.kind).toBe(bold.kind);
          // (Three of a tribe on their home ground: their secret way takes the bolder one's place.)
          if (!BOLD.includes(bold.kind)) {
            expect(wayInfo(bold).risk).toMatch(/^Only /);
            continue;
          }
          expect(wayInfo(safe).danger).toBeLessThan(wayInfo(bold).danger);
          expect(f.kind).toBe(bold.kind);
          // Both ways leave from the crossroads and meet again at its far end.
          for (const w of [safe, bold]) {
            expect(dist(pointAt(sim, w.from).p, f)).toBeLessThan(1);
            expect(dist(pointAt(sim, w.to).p, f.end!)).toBeLessThan(1);
            expect(dist(pointAt(sim, w.poiDist).p, w.poi)).toBeLessThan(1);
          }
          // They run well apart, so the party on one is out of sight of whatever lives on the other.
          expect(dist(safe.poi, bold.poi)).toBeGreaterThan(340);
          expect(f.end!.x - f.x).toBeGreaterThan(700);
          // The bolder way has its guards; nothing of the trail's own is set down inside a crossroads.
          expect(sim.groups.some((g) => g.forkId === f.id)).toBe(true);
          const inside = (d: number) => d > f.at && d < f.spurEnd;
          for (const fd of sim.finds) if (fd.at !== undefined) expect(inside(fd.at)).toBe(false);
          for (const lm of sim.landmarks) expect(inside(lm.at)).toBe(false);
          for (const hz of sim.hazards) expect(hz.from < f.spurEnd && hz.to > f.at).toBe(false);
          for (const b of sim.ropeBridges) expect(b.from < f.spurEnd && b.to > f.at).toBe(false);
        }
      }
    }
    expect(seen).toBeGreaterThan(60);
  });

  it('walks only the way that was chosen, and comes home by it', () => {
    let tried = 0;
    for (let seed = 1; seed <= 30 && tried < 6; seed++) {
      const make = () => {
        const { party, captain } = partyLedBy('brannoc');
        return createSim({ regionId: 'oldmill', party, orders, seed, captain });
      };
      const f0 = crossroads(make())[0];
      for (const choice of ['skip', 'take'] as const) {
        const sim = make();
        const near = walk(sim, [{ tick: 0, kind: 'route', key: `fork:${f0.id}`, choice }]);
        const f = sim.forks[f0.id];
        if (!f.decided || sim.outcome !== 'returned') continue;
        tried++;
        expect(f.decided).toBe(choice);
        const [safe, bold] = f.ways!;
        const mine = choice === 'take' ? 1 : 0;
        const other = 1 - mine;
        expect(chosenWay(f)).toBe(f.ways![mine]);
        expect(f.ways![mine].arrived).toBe(true);
        expect(f.ways![other].arrived).toBe(false);
        // Out and home, the party passed through its own way's place and stayed well clear of the other's.
        for (const phase of ['out', 'home']) {
          expect(near[`${f.id}:${mine}:${phase}`]).toBeLessThan(40);
          expect(near[`${f.id}:${other}:${phase}`]).toBeGreaterThan(200);
        }
        // Whatever lives on the bolder way was fought only by a party that went that way.
        const guards = sim.groups.filter((g) => g.forkId === f.id);
        expect(guards.length).toBeGreaterThan(0);
        if (choice === 'skip') {
          expect(guards.every((g) => !g.cleared && !g.active)).toBe(true);
          expect(sim.units.filter((u) => guards.some((g) => g.id === u.group)).every((u) => u.alive && u.hp === u.maxHp)).toBe(true);
          expect(sim.chests.filter((c) => c.forkId === f.id).every((c) => !c.taken)).toBe(true);
        } else {
          expect(guards.some((g) => g.cleared)).toBe(true);
        }
        void safe;
        void bold;
      }
    }
    expect(tried).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it('weighs each way by who is asked, and by the orders', () => {
    const u = (personality: string, grudge?: string) => ({ personality, grudge }) as unknown as Unit;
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
    // A steady hero has no leaning of their own: the orders decide.
    for (const k of [...SAFE, ...BOLD]) expect(heroWayOpinion(u('steady'), way(k), false)).toBe(0);
    // An old grudge pulls toward that family's camp, and a hurt party thinks again.
    expect(heroWayOpinion(u('steady', 'Goblins'), way('camp', 'Goblins'), false)).toBeGreaterThan(0);
    expect(heroWayOpinion(u('reckless'), way('camp'), true)).toBeLessThan(heroWayOpinion(u('reckless'), way('camp'), false));
    expect(heroWayOpinion(u('steady'), way('shrine'), true)).toBeGreaterThan(heroWayOpinion(u('steady'), way('shrine'), false));
    // Orders: Hunt and a bold stance for the camp, Treasure for the tower and the old track, nothing for the road.
    expect(ordersWayScore({ focus: 'hunt', stance: 'bold', retreatAtPct: 30 }, 'camp')).toBeGreaterThan(ordersWayScore({ focus: 'explore', stance: 'cautious', retreatAtPct: 30 }, 'camp'));
    expect(ordersWayScore({ focus: 'treasure', stance: 'balanced', retreatAtPct: 30 }, 'lost')).toBeGreaterThan(ordersWayScore({ focus: 'hunt', stance: 'balanced', retreatAtPct: 30 }, 'lost'));
    expect(ordersWayScore({ focus: 'treasure', stance: 'bold', retreatAtPct: 30 }, 'road')).toBe(0);
  });

  it('lets the Captain decide: a greedy or reckless one takes the bolder way far more often than a cowardly one', () => {
    const balanced: Orders = { focus: 'hunt', stance: 'balanced', retreatAtPct: 25 };
    const boldRate = (captainId: string) => {
      let bold = 0, seen = 0;
      for (let seed = 1; seed <= 24; seed++) {
        const { party, captain } = partyLedBy(captainId);
        const sim = runUntil(createSim({ regionId: 'brackenwood', party, orders: balanced, seed, captain }), []);
        for (const f of crossroads(sim)) {
          if (!f.decided) continue;
          seen++;
          if (f.decided === 'take') bold++;
        }
      }
      expect(seen).toBeGreaterThan(15);
      return bold / seen;
    };
    const coward = boldRate('pip');
    const greedy = boldRate('rowan');
    const reckless = boldRate('briar');
    expect(coward).toBeLessThan(0.25);
    expect(greedy).toBeGreaterThan(coward + 0.4);
    expect(reckless).toBeGreaterThan(coward + 0.4);
  }, 60_000);

  it('says beforehand which way the Captain leans, and the chronicle says who chose and why', () => {
    let told = 0, agreed = 0, leaned = 0;
    for (const captainId of ['rowan', 'pip', 'briar', 'tamsin']) {
      for (let seed = 1; seed <= 8; seed++) {
        const { party, captain } = partyLedBy(captainId);
        const sim = createSim({ regionId: 'brackenwood', party, orders, seed, captain });
        const before = new Map<number, 'take' | 'skip' | null>();
        while (sim.phase !== 'done') {
          for (const f of crossroads(sim)) if (!f.decided) before.set(f.id, captainLean(sim, f).way);
          step(sim);
          sim.events.length = 0;
        }
        for (const f of crossroads(sim)) {
          const lean = before.get(f.id);
          if (!f.decided || lean == null) continue;
          leaned++;
          if (lean === f.decided) agreed++;
        }
        told += sim.chronicle.filter((l) => l.startsWith('A crossroads: one way, ') && l.includes('(Captain')).length;
      }
    }
    expect(leaned).toBeGreaterThan(20);
    // (The lean is read a tick before the party gets there; it is the same weighing, so it holds.)
    expect(agreed).toBe(leaned);
    expect(told).toBeGreaterThan(20);
  }, 60_000);

  it('says who really chose: the Captain, the others talking them round, or the orders', () => {
    const run = (ids: string[], o: Orders, regionId: string) => {
      const whys = new Set<string>();
      const lines: string[] = [];
      for (let seed = 1; seed <= 14; seed++) {
        const s = newGame(0);
        const heroes = ids.map((id) => {
          const h = addHero(s, id);
          h.level = 6;
          return h;
        });
        const party = heroes.map((hero, i) => ({ hero, row: (i < 2 ? 'front' : 'back') as 'front' | 'back', items: [] }));
        const sim = createSim({ regionId, party, orders: o, seed, captain: heroes[0].uid });
        for (const f of crossroads(sim)) {
          const lean = captainLean(sim, f);
          if (lean.way) whys.add(lean.why);
        }
        runUntil(sim, []);
        lines.push(...sim.chronicle.filter((l) => l.startsWith('A crossroads: one way, ')));
      }
      return { whys, text: lines.join('\n') };
    };
    // A steady Captain has no leaning of their own: with steady companions, the orders decide.
    const steady = run(['brannoc', 'grimgar', 'hollis', 'wren', 'aldric'], { focus: 'treasure', stance: 'bold', retreatAtPct: 25 }, 'brackenwood');
    // (Unless the camp is full of the kind they bear a grudge against: then it is personal.)
    expect([...steady.whys].sort()).toEqual(['grudge', 'orders']);
    expect(steady.text).toContain('followed the Guildmaster\'s orders and');
    expect(steady.text).toContain('had a score to settle and');
    expect(steady.text).not.toContain('(Captain, ');
    // A shy Captain among greedy and curious heroes gets talked round, and the chronicle says so.
    const shy = run(['elowen', 'rowan', 'ssiv', 'tamsin', 'lyra'], { focus: 'hunt', stance: 'balanced', retreatAtPct: 25 }, 'brackenwood');
    expect(shy.whys.has('party')).toBe(true);
    expect(shy.text).toContain('let the others have their way and');
    // A greedy Captain needs no telling.
    const greedy = run(['rowan', 'brannoc', 'grimgar', 'hollis', 'wren'], { focus: 'hunt', stance: 'balanced', retreatAtPct: 25 }, 'brackenwood');
    expect(greedy.whys.has('captain')).toBe(true);
    expect(greedy.text).toContain('Rowan (Captain, greedy)');
  }, 60_000);

  it('the road-ahead panel shows both ways of a crossroads, and the Guildmaster\'s waypoint overrules the Captain', () => {
    const { party, captain } = partyLedBy('pip');
    const sim = createSim({ regionId: 'oldmill', party, orders, seed: 5, captain });
    const f = crossroads(sim)[0];
    // Walk up to just before the crossroads, so it is on the list.
    while (sim.leaderDist < f.at - 600 && sim.phase === 'out') step(sim);
    const node = roadAhead(sim, 12).find((n) => n.key === `fork:${f.id}`)!;
    expect(node.title).toBe('A crossroads');
    expect(node.ways!.map((w) => w.name)).toEqual([wayInfo(f.ways![0]).name, wayInfo(f.ways![1]).name]);
    expect(node.ways![0].risk).toBe(f.ways![0].kind === 'stranger' ? 'Uncertain' : 'Safe');
    expect(node.choice).toEqual({ take: wayInfo(f.ways![1]).short, skip: wayInfo(f.ways![0]).short });
    // A cowardly Captain leans to the safer way, by their own nature; the waypoint sends the party down the bolder one anyway.
    expect(node.lean).toBe('skip');
    expect(node.why).toBe('captain');
    const inputs: PlayerInput[] = [{ tick: sim.tick, kind: 'route', key: `fork:${f.id}`, choice: 'take' }];
    while (!f.decided && sim.phase === 'out') step(sim, inputs);
    expect(f.decided).toBe('take');
    expect(sim.chronicle.some((l) => l.includes('The Guildmaster had marked it on the map'))).toBe(true);
  });

  it('the overgrown track may hold a lost treasure, and may not', () => {
    let found = 0, empty = 0;
    for (const regionId of ['oldmill', 'brackenwood', 'saltshore', 'watchtower']) {
      for (let seed = 1; seed <= 40; seed++) {
        const { party, captain } = partyLedBy('brannoc');
        const sim = createSim({ regionId, party, orders, seed, captain });
        const lost = crossroads(sim).filter((f) => f.kind === 'lost');
        if (!lost.length) continue;
        runUntil(sim, lost.map((f): PlayerInput => ({ tick: 0, kind: 'route', key: `fork:${f.id}`, choice: 'take' })));
        const text = sim.chronicle.join('\n');
        found += (text.match(/a strongbox somebody never came back for/g) ?? []).length;
        empty += (text.match(/a cellar somebody had emptied long ago/g) ?? []).length;
      }
    }
    expect(found + empty).toBeGreaterThan(20);
    expect(found / (found + empty)).toBeGreaterThan(0.25);
    expect(found / (found + empty)).toBeLessThan(0.65);
  }, 60_000);

  it('a siege\'s approach offers the road or a way through a camp', () => {
    const { party, captain } = partyLedBy('brannoc');
    const sim = createSim({ regionId: 'gobfort', party, orders, seed: 3, captain, siege: true });
    const cs = crossroads(sim);
    expect(cs.length).toBeGreaterThan(0);
    for (const f of cs as Fork[]) expect(f.ways!.map((w) => w.kind)).toEqual(['road', 'camp']);
  });
});
