// The heart and the three acts: every trail goes somewhere, the way there builds, and at the heart's
// door the Captain decides whether to go in.
import { describe, expect, it } from 'vitest';
import { hasHeart, heartOf, heartTitle, rulingFamily } from '../src/core/data/hearts';
import { REGION_BY_ID, REGIONS } from '../src/core/data/world';
import { holdGain } from '../src/core/hold';
import { buildReport, createSim, dist, heartForecast, heartLean, HEART_TRAIL, pointAt, runUntil, step, type Sim } from '../src/core/sim/expedition';
import { roadAhead } from '../src/core/sim/encounters';
import { addHero, newGame } from '../src/core/state';
import type { Orders, PlayerInput } from '../src/core/types';

const orders: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };

/** A party led by the given hero, with four steady companions, at a level that makes the area comfortable. */
function partyLedBy(captainId: string, level = 8, others = ['brannoc', 'grimgar', 'hollis', 'wren']) {
  const s = newGame(0);
  const heroes = [captainId, ...others].map((id) => {
    const h = addHero(s, id);
    h.level = level;
    return h;
  });
  return { party: heroes.map((hero, i) => ({ hero, row: (i < 2 ? 'front' : 'back') as 'front' | 'back', items: [] })), captain: heroes[0].uid };
}

const make = (regionId: string, captainId: string, seed: number, o: Orders = orders, level = 8) => {
  const { party, captain } = partyLedBy(captainId, level);
  return createSim({ regionId, party, orders: o, seed, captain });
};

/** Steps until the Captain has decided at the heart's door (or the trip ends first). */
function toDoor(sim: Sim, inputs: PlayerInput[] = []) {
  while (sim.phase !== 'done' && !sim.heart?.decided) {
    step(sim, inputs);
    sim.events.length = 0;
  }
  return sim;
}

describe('the heart of an area', () => {
  it('every area but the meadows, the fortresses and the lords\' lairs has one, named for who holds the land', () => {
    let hearts = 0;
    for (const r of REGIONS) {
      const h = heartOf(r);
      expect(!!h).toBe(hasHeart(r));
      if (r.id === 'greenhollow' || r.siege || r.boss) expect(h).toBeNull();
      if (!h) continue;
      hearts++;
      expect(h.family).toBe(rulingFamily(r));
      expect(h.place.startsWith('the ')).toBe(true);
      expect(h.keeper.startsWith('the ')).toBe(true);
      expect(h.door.length).toBeGreaterThan(10);
      expect(heartTitle(h)[0]).toBe('T');
    }
    expect(hearts).toBeGreaterThan(REGIONS.length * 0.8);
    // Every family that holds a hand-made area has a heart of its own (not the plain lair).
    for (const r of REGIONS.filter((x) => x.ring <= 4)) if (heartOf(r)) expect(heartOf(r)!.place).not.toBe('the Lair');
    expect(heartOf(REGION_BY_ID.oldmill)!.place).toBe('the Robbers\' Roost');
    expect(heartOf(REGION_BY_ID.brackenwood)!.place).toBe('the Great Den');
  });

  it('stands at the very end of a shorter trail, behind its door, with its keeper, guards and hoard', () => {
    for (const regionId of ['oldmill', 'brackenwood', 'elderwood', 'barrow', 'kingsroad']) {
      for (let seed = 1; seed <= 6; seed++) {
        const sim = make(regionId, 'brannoc', seed);
        const h = sim.heart!;
        const total = sim.pathLen[sim.pathLen.length - 1];
        const end = sim.path[sim.path.length - 1];
        expect(h.place).toBe(heartOf(sim.region)!.place);
        expect(dist(h, end)).toBeLessThan(1);
        // The door is a good stretch before the heart: nobody there wakes while the Captain is still deciding.
        expect(total - h.at).toBeGreaterThan(480);
        expect(total - h.at).toBeLessThan(700);
        expect(dist(pointAt(sim, h.at).p, h.door)).toBeLessThan(1);
        // The keeper: one great monster with a name, and guards beside it, all waiting.
        const keeper = sim.units.find((u) => u.id === h.unit)!;
        expect(keeper.name).toBe(heartTitle({ place: h.keeper }));
        expect(keeper.boss).toBe(true);
        expect(dist(keeper, end)).toBeLessThan(140);
        expect(h.groups).toHaveLength(2);
        for (const id of h.groups) expect(sim.groups[id]).toMatchObject({ held: true, heart: true });
        expect(sim.units.filter((u) => u.group === h.groups[1]).length).toBeGreaterThanOrEqual(1);
        const big = Math.max(...sim.units.filter((u) => u.side === 'enemy' && !u.boss && u.key === keeper.key).map((u) => u.maxHp), 0);
        if (big) expect(keeper.maxHp).toBeGreaterThan(big * 2.5);
        expect(sim.chests[h.chest]).toMatchObject({ heart: true, taken: false });
        // The deep begins partway; everything of the trail's own lies before the door.
        expect(sim.deep!.at).toBeGreaterThan(0);
        expect(sim.deep!.at).toBeLessThan(h.at);
        for (const f of sim.forks) expect(f.spurEnd).toBeLessThanOrEqual(h.at);
        for (const fd of sim.finds) if (fd.at !== undefined) expect(fd.at).toBeLessThan(h.at + 100);
        for (const lm of sim.landmarks) expect(lm.at).toBeLessThan(h.at);
        for (const hz of sim.hazards) expect(hz.to).toBeLessThan(h.at + 100);
        for (const g of sim.groups) if (!g.heart && g.forkId === undefined) expect(g.x).toBeLessThan(end.x - 150);
      }
    }
    // The trail is that much shorter than a trip's used to be (a site trip still walks the old length).
    const withHeart = make('oldmill', 'brannoc', 3);
    const { party, captain } = partyLedBy('brannoc');
    const toSite = createSim({ regionId: 'oldmill', party, orders, seed: 3, captain, site: { kind: 'cache', name: 'a smugglers\' cache' } });
    expect(toSite.heart).toBeUndefined();
    expect(toSite.deep).toBeUndefined();
    const walked = (s: Sim) => s.pathLen[s.pathLen.length - 1] - s.forks.reduce((a, f) => a + (f.spurEnd - f.at), 0);
    expect(walked(withHeart)).toBeLessThan(walked(toSite) * (HEART_TRAIL + 0.1));
  });

  it('is not there on the first meadows, a siege, a lord\'s land or the tutorial\'s walk', () => {
    const { party, captain } = partyLedBy('brannoc');
    expect(createSim({ regionId: 'greenhollow', party, orders, seed: 1, captain }).heart).toBeUndefined();
    expect(createSim({ regionId: 'gobfort', party, orders, seed: 1, captain, siege: true }).heart).toBeUndefined();
    expect(createSim({ regionId: 'gobfort', party, orders, seed: 1, captain }).heart).toBeUndefined();
    expect(createSim({ regionId: 'dragonmaw', party, orders, seed: 1, captain }).heart).toBeUndefined();
    expect(createSim({ regionId: 'oldmill', party, orders, seed: 1, captain, safe: true }).heart).toBeUndefined();
  });

  it('three acts: smaller bands with thinner purses on the approach, full ones in the deep', () => {
    let nearN = 0, nearSize = 0, nearGold = 0, deepN = 0, deepSize = 0, deepGold = 0;
    for (const regionId of ['brackenwood', 'elderwood', 'barrow']) {
      for (let seed = 1; seed <= 30; seed++) {
        const sim = make(regionId, 'brannoc', seed);
        const d = sim.deep!;
        for (const g of sim.groups) {
          if (g.heart || g.forkId !== undefined || g.enc !== undefined || g.held) continue;
          const us = sim.units.filter((u) => u.group === g.id);
          if (!us.length || Math.abs(g.x - d.x) < 150) continue;
          const purse = us.reduce((a, u) => a + u.gold, 0) / us.length;
          if (g.x < d.x) { nearN++; nearSize += us.length; nearGold += purse; }
          else { deepN++; deepSize += us.length; deepGold += purse; }
        }
      }
    }
    expect(nearN).toBeGreaterThan(40);
    expect(deepN).toBeGreaterThan(40);
    expect(nearSize / nearN).toBeLessThan(deepSize / deepN - 0.5);
    expect(nearGold / nearN).toBeLessThan((deepGold / deepN) * 0.9);
  });

  it('a party that is up to the area reaches the door, goes in and takes the heart', () => {
    let reached = 0, taken = 0, hoards = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const sim = make(seed % 2 ? 'oldmill' : 'brackenwood', 'brannoc', seed);
      const h = sim.heart!;
      toDoor(sim);
      if (!h.decided) continue;
      reached++;
      expect(sim.deep!.entered).toBe(true);
      expect(sim.chronicle.some((l) => l.startsWith('Past the last boundary stone'))).toBe(true);
      expect(sim.chronicle.some((l) => l.startsWith(`The door of ${h.place}: `))).toBe(true);
      if (h.decided !== 'take') continue;
      // Going in wakes nobody by itself, but the guards no longer hold back.
      for (const id of h.groups) expect(sim.groups[id].held).toBe(false);
      expect(sim.chests[h.chest].taken).toBe(false);
      runUntil(sim, []);
      const r = buildReport(sim);
      if (r.heart!.state !== 'taken') continue;
      taken++;
      expect(sim.units.find((u) => u.id === h.unit)!.alive).toBe(false);
      expect(sim.chronicle.some((l) => l.includes(' fell. '))).toBe(true);
      expect(sim.chronicle.some((l) => l === `With ${h.place} taken, the party turned for home.`)).toBe(true);
      if (sim.chests[h.chest].taken) {
        hoards++;
        expect(sim.chronicle.some((l) => l.startsWith(`The hoard of ${h.place}: `))).toBe(true);
      }
      // With the heart taken the whole trail is cleared, which is worth a point of hold.
      if (r.groupsCleared >= r.groupsTotal) expect(holdGain(r).parts).toContain('cleared every group +1');
    }
    expect(reached).toBeGreaterThanOrEqual(11);
    expect(taken).toBeGreaterThanOrEqual(10);
    expect(hoards).toBe(taken);
  }, 120_000);

  it('the Captain decides at the door: a reckless one goes in, a cowardly one goes home', () => {
    let bold = 0, coward = 0, seen = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const a = toDoor(make('oldmill', 'briar', seed));
      const b = toDoor(make('oldmill', 'pip', seed));
      if (!a.heart!.decided || !b.heart!.decided) continue;
      seen++;
      if (a.heart!.decided === 'take') bold++;
      if (b.heart!.decided === 'skip') coward++;
      if (b.heart!.decided === 'skip') {
        // Turned back: straight for home, nobody at the heart touched, and the report says so.
        expect(b.phase).toBe('home');
        expect(b.chronicle[b.chronicle.length - 1]).toMatch(/Pip \(Captain, cowardly\) would not risk it, and turned the party for home\.$/);
        runUntil(b, []);
        const r = buildReport(b);
        expect(r.outcome).toBe('returned');
        expect(r.heart).toMatchObject({ place: 'the Robbers\' Roost', state: 'turned' });
        expect(b.units.find((u) => u.id === b.heart!.unit)).toMatchObject({ alive: true });
        expect(b.chests[b.heart!.chest].taken).toBe(false);
        expect(r.groupsCleared).toBeLessThan(r.groupsTotal);
        expect(holdGain(r).parts).not.toContain('cleared every group +1');
        // The sealed chest is part of the heart's hoard: no heart, no chest.
        expect(r.chestCards).toBe(0);
        expect(b.chronicle.some((l) => l.includes('sealed chest'))).toBe(false);
      }
    }
    expect(seen).toBeGreaterThanOrEqual(7);
    expect(bold).toBe(seen);
    expect(coward).toBe(seen);
  }, 120_000);

  it('orders, a waypoint and the state of the party all weigh in', () => {
    // Bold orders send even a cowardly Captain in.
    const ordered = toDoor(make('oldmill', 'pip', 2, { focus: 'hunt', stance: 'bold', retreatAtPct: 25 }));
    expect(ordered.heart!.decided).toBe('take');
    expect(ordered.chronicle[ordered.chronicle.length - 1]).toContain('had the Guildmaster\'s orders, and in they went');
    // The Guildmaster's waypoint overrules the Captain, either way.
    const stop = toDoor(make('oldmill', 'briar', 2), [{ tick: 0, kind: 'route', key: 'heart', choice: 'skip' }]);
    expect(stop.heart!.decided).toBe('skip');
    expect(stop.chronicle[stop.chronicle.length - 1]).toContain('The Guildmaster had marked it on the map: no further');
    const go = toDoor(make('oldmill', 'pip', 2), [{ tick: 0, kind: 'route', key: 'heart', choice: 'take' }]);
    expect(go.heart!.decided).toBe('take');
    // A steady Captain with a fresh party goes in; with a battered one, turns back.
    const fresh = toDoor(make('oldmill', 'brannoc', 4));
    expect(fresh.heart!.decided).toBe('take');
    expect(fresh.chronicle[fresh.chronicle.length - 1]).toContain('The party was in good shape, and Brannoc (Captain) led them in.');
    const hurt = make('oldmill', 'brannoc', 4);
    while (hurt.phase === 'out' && hurt.leaderDist < hurt.heart!.at - 30) step(hurt);
    for (const u of hurt.units) if (u.side === 'hero' && u.alive) u.hp = u.maxHp * 0.4;
    expect(heartLean(hurt)).toEqual({ way: 'skip', why: 'hurt' });
    expect(heartForecast(hurt)).toBe('The party is too hurt: Brannoc will turn back.');
    toDoor(hurt);
    expect(hurt.heart!.decided).toBe('skip');
    expect(hurt.chronicle[hurt.chronicle.length - 1]).toContain('Brannoc (Captain) looked at the state of the party and turned them for home.');
  }, 60_000);

  it('a chest the Captain leaves alone keeps its guards at home (they used to come out anyway)', () => {
    const cautious: Orders = { focus: 'explore', stance: 'cautious', retreatAtPct: 25 };
    let left = 0, gone = 0;
    for (const regionId of ['oldmill', 'brackenwood', 'watchtower']) {
      for (let seed = 1; seed <= 12; seed++) {
        const sim = runUntil(make(regionId, 'pip', seed, cautious), []);
        for (const f of sim.forks) {
          if (f.kind !== 'hoard' || !f.decided) continue;
          const g = sim.groups.find((x) => x.forkId === f.id);
          if (!g) continue;
          const guards = sim.units.filter((u) => u.group === g.id);
          if (f.decided === 'skip') {
            left++;
            expect(g.cleared).toBe(false);
            expect(guards.every((u) => u.alive && u.hp === u.maxHp)).toBe(true);
            // (A rival company on the road may still have emptied it.)
            if (sim.event.kind !== 'rivals') expect(sim.chests[f.chestId!].taken).toBe(false);
          } else {
            gone++;
          }
        }
        // Only groups on the party's route count as beaten in the report.
        const r = buildReport(sim);
        expect(r.groupsCleared).toBeLessThanOrEqual(r.groupsTotal);
      }
    }
    expect(left).toBeGreaterThan(20);
    void gone;
  }, 120_000);

  it('the road ahead lists the deep and the heart\'s door, with what the Captain means to do', () => {
    const sim = make('oldmill', 'briar', 3);
    const first = roadAhead(sim, 30);
    expect(first.find((n) => n.key === 'deep')!.title).toContain('The deep begins');
    const node = first.find((n) => n.key === 'heart')!;
    expect(node.title).toBe('The heart: the Robbers\' Roost');
    expect(node.options).toEqual([{ label: 'Turn back', choice: 'skip' }, { label: 'Go in', choice: 'take' }]);
    expect(node.marked).toBeNull();
    expect(node.ways!.map((w) => w.danger)).toEqual([0, 3]);
    expect(node.ways![1].risk).toBe('The Robber Chief and the guards');
    expect(node.lean).toBe(1);
    expect(node.who).toBe('Briar is reckless and will go in.');
    expect(heartForecast(make('oldmill', 'pip', 3))).toBe('Pip is cowardly and will turn back.');
    // Once in the deep its marker drops off the list; once inside, the list shows what is left to do there.
    while (!sim.deep!.entered && sim.phase === 'out') step(sim);
    expect(roadAhead(sim, 30).some((n) => n.key === 'deep')).toBe(false);
    toDoor(sim);
    const inside = roadAhead(sim, 30).find((n) => n.key === 'heart');
    if (sim.heart!.decided === 'take' && !sim.heart!.taken) expect(inside!.title).toBe('The Robbers\' Roost: the Robber Chief and the hoard');
  }, 60_000);
});
