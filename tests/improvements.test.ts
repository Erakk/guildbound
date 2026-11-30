import { afterEach, describe, expect, it } from 'vitest';
import { neighbours } from '../src/core/areas';
import { beaconAngle, beaconAreas, beaconAt, BEACON_BY_ID, beaconLit, BEACONS, beaconSide, beaconWay, inBeaconLight, lightBeacon } from '../src/core/beacons';
import { canReach } from '../src/core/hold';
import { enterTrial, fightTrial, medalOf, TRIAL_RULES, trialBests, trialBlock, trialDone, trialOf, trialOpen, trialScore, WEEK_MS, weekOf } from '../src/core/trial';
import { BUILDINGS } from '../src/core/data/buildings';
import { CHARTERS } from '../src/core/data/charters';
import { ITEM_BY_ID } from '../src/core/data/items';
import { SPECS, specsFor } from '../src/core/data/specs';
import { gearCost } from '../src/core/embassy';
import { activePosts, assignJob, fits, haunts, jobBlock, jobHolder, jobOf, JOBS, leavePost, notice, noticed } from '../src/core/jobs';
import { loadout } from '../src/core/spells';
import { HERO_BY_ID } from '../src/core/data/heroes';
import { abilityNeed, canSpecialise, chooseSpec, hasSpec, specOf, tripMods, type TripMods } from '../src/core/mods';
import { scoutSeconds } from '../src/core/scouting';
import { areaBriefing, CLASS_EDGE } from '../src/core/briefing';
import { REGION_BY_ID, REGIONS, setWorld, worldFlipped, worldSeed } from '../src/core/data/world';
import { buildReport, createSim, damage, DECIDE_SEC, runUntil, standingTicks, step, TPS, TUTORIAL_DECIDE_SEC, unitAct, type Sim, type Unit } from '../src/core/sim/expedition';
import { activeSlot, addAnnal, addHero, annalOf, annals, guildName, load, migrate, newGame, pendingLegacy, save, setActiveSlot, setPendingLegacy, slotInfo, takeLegacy, wipeSave } from '../src/core/state';
import { timeOfDay } from '../src/core/time';
import * as town from '../src/core/town';
import { unlocked } from '../src/core/unlocks';
import type { Orders } from '../src/core/types';

const orders: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };

function starters() {
  const state = newGame(0);
  return state.parties[0].slots.map((u, i) => ({ hero: state.roster.find((h) => h.uid === u)!, row: state.parties[0].rows[i], items: [] }));
}

/** Steps until the party stands at its first discovery. */
function toDiscovery(sim: Sim) {
  for (let i = 0; i < 3000 && sim.phase !== 'done'; i++) {
    step(sim);
    const f = sim.finds.find((x) => x.disc && x.reachedAt !== undefined);
    if (f) return f;
  }
  return undefined;
}

describe('the first ten minutes', () => {
  it('the tutorial trip waits at its campfire for the Guildmaster, and the day is that much longer', () => {
    const sim = createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 7, safe: true });
    const planned = sim.maxTicks;
    const fire = toDiscovery(sim)!;
    expect(fire.disc).toBe('campfire');
    expect(fire.decideBy! - fire.reachedAt!).toBe(TUTORIAL_DECIDE_SEC * TPS);
    // Nobody chooses: the Captain does, after the long wait, and the trip still runs its course.
    runUntil(sim, []);
    expect(fire.by).toBe('captain');
    expect(sim.maxTicks).toBeGreaterThanOrEqual(planned + (TUTORIAL_DECIDE_SEC - 1) * TPS);
    expect(buildReport(sim).outcome).toBe('returned');
    // An ordinary trip waits only a few seconds.
    const later = createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 7 });
    const f2 = toDiscovery(later)!;
    expect(f2.decideBy! - f2.reachedAt!).toBe(DECIDE_SEC * TPS);
  });

  it('the clock holds still while the tutorial trip waits at its campfire', () => {
    const sim = createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 7, safe: true });
    const fire = toDiscovery(sim)!;
    // What the Watch screen shows as time left: the day, with the wait so far counted in.
    const left = () => sim.maxTicks + standingTicks(sim) - sim.tick;
    const atFire = left();
    for (let i = 0; i < 20 * TPS; i++) step(sim);
    expect(fire.taken).toBe(false);
    expect(left()).toBe(atFire);
    // Once the Captain has decided, the wait is part of the day: the clock runs on from where it stood.
    while (!fire.taken) step(sim);
    expect(standingTicks(sim)).toBe(0);
    expect(atFire - left()).toBeLessThanOrEqual(1);
    expect(atFire - left()).toBeGreaterThanOrEqual(0);
    // An ordinary trip's few seconds come off its day, as they always did.
    const later = createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 7 });
    toDiscovery(later);
    expect(standingTicks(later)).toBe(0);
  });

  it('a sealed chest near town holds a Novice Pack, and the tutorial trip has none', () => {
    let small = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const sim = runUntil(createSim({ regionId: 'greenhollow', party: starters(), orders, seed }), []);
      const r = buildReport(sim);
      expect(r.chestCards).toBe(0);
      if (r.chronicle.some((l) => l.includes('small sealed chest'))) {
        small++;
        expect(r.pieces.novice ?? 0).toBeGreaterThanOrEqual(4);
      }
      const first = buildReport(runUntil(createSim({ regionId: 'greenhollow', party: starters(), orders, seed, safe: true }), []));
      expect(first.chestCards).toBe(0);
      expect(first.chronicle.some((l) => l.includes('sealed chest'))).toBe(false);
    }
    expect(small).toBeGreaterThan(0);
  }, 60_000);

  it("a new Tavern's first free pack comes after 15 minutes, the next ones after the full interval", () => {
    const s = newGame(0);
    s.gold = 1000;
    s.materials.wood = 100;
    s.materials.hides = 100;
    expect(town.startUpgrade(s, 'tavern', 1000)).toBe(true);
    const done = s.construction!.endsAt;
    town.tickTown(s, done);
    expect(s.tavernNextPackAt).toBe(done + town.FIRST_TAVERN_PACK_MS);
    expect(town.claimTavernPack(s, s.tavernNextPackAt)).toBe(true);
    expect(s.tavernNextPackAt - (done + town.FIRST_TAVERN_PACK_MS)).toBe(town.tavernInterval(s));
  });

  it("a new guild's clock starts at dawn; older guilds keep theirs", () => {
    // Founded 50 minutes into the hour, which is night on the shared clock.
    const now = 50 * 60 * 1000;
    expect(timeOfDay(now)).toBe('night');
    const s = newGame(now);
    expect(timeOfDay(now - (s.dawn ?? 0))).toBe('day');
    const old = JSON.parse(JSON.stringify(s));
    delete old.dawn;
    expect(migrate(old).dawn).toBe(0);
  });

  it('the Hall of Deeds does not open with the first report, and Focus opens with the end of the guide', () => {
    const s = newGame(0);
    s.tripsCompleted = 1;
    s.achievements = ['first_trip'];
    expect(unlocked(s, 'deeds')).toBe(false);
    s.tripsCompleted = 3;
    expect(unlocked(s, 'deeds')).toBe(true);
    expect(unlocked(s, 'focus')).toBe(false);
    s.tutorial.done = true;
    expect(unlocked(s, 'focus')).toBe(true);
  });
});

describe('class edges and the area briefing', () => {
  const party = (ids: string[]) => {
    const state = newGame(0);
    state.roster = [];
    return ids.map((id, i) => ({ hero: addHero(state, id), row: (i < 2 ? 'front' : 'back') as 'front' | 'back', items: [] }));
  };
  const avg = (sim: Sim, from: Unit, to: Unit, n = 400) => {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      to.hp = to.maxHp;
      to.alive = true;
      sum += damage(sim, from, to, 20, false);
    }
    return sum / n;
  };

  it('a Warrior takes less from brutes, and a Cleric shelters the party from casters while standing', () => {
    const sim = createSim({ regionId: 'abbey', party: party(['brannoc', 'ssiv', 'lyra', 'elowen', 'mirela']), orders, seed: 3 });
    const brannoc = sim.units.find((u) => u.defId === 'brannoc')!;
    const lyra = sim.units.find((u) => u.defId === 'lyra')!;
    const brute = sim.units.find((u) => u.side === 'enemy' && u.role === 'brute')!;
    const caster = sim.units.find((u) => u.side === 'enemy' && u.role === 'caster')!;
    const plain = { ...brute, role: 'skirmisher' as const };
    // Stubborn would muddy it: keep Brannoc above half health (avg() heals him each time).
    expect(avg(sim, brute, brannoc) / avg(sim, plain, brannoc)).toBeGreaterThan(0.85);
    expect(avg(sim, brute, brannoc) / avg(sim, plain, brannoc)).toBeLessThan(0.95);
    const warded = avg(sim, caster, lyra);
    sim.units.find((u) => u.defId === 'mirela')!.alive = false;
    const bare = avg(sim, caster, lyra);
    expect(warded / bare).toBeGreaterThan(0.88);
    expect(warded / bare).toBeLessThan(0.96);
  });

  it('a Mage hits swarms harder', () => {
    const sim = createSim({ regionId: 'warrens', party: party(['brannoc', 'ssiv', 'lyra', 'elowen', 'mirela']), orders, seed: 3 });
    const elowen = sim.units.find((u) => u.defId === 'elowen')!;
    const foe = sim.units.find((u) => u.side === 'enemy' && u.role === 'swarm')!;
    foe.x = elowen.x + 60;
    foe.y = elowen.y;
    const dealt = (role: 'swarm' | 'brute') => {
      foe.role = role;
      let sum = 0;
      for (let i = 0; i < 400; i++) {
        foe.hp = foe.maxHp = 1e6;
        elowen.cd = 0;
        elowen.targetId = foe.id;
        unitAct(sim, elowen, [foe], []);
        sum += 1e6 - foe.hp;
      }
      return sum;
    };
    const ratio = dealt('swarm') / dealt('brute');
    expect(ratio).toBeGreaterThan(1.09);
    expect(ratio).toBeLessThan(1.21);
  });

  it('the briefing says what an area is made of and who has the edge on it', () => {
    const s = newGame(0);
    const b = areaBriefing(REGION_BY_ID.warrens, s.roster);
    expect(b.threats[0].role).toBe('swarm');
    expect(b.threats[0].answers).toEqual(['Elowen']);
    expect(b.threats.find((t) => t.role === 'archer')!.answers).toEqual(['Ssiv']);
    expect(b.threats.find((t) => t.role === 'healer')!.answers).toEqual(['Ssiv']);
    expect(b.grudges).toEqual(['Brannoc hates goblins']);
    expect(b.covered).toBe(b.threats.length);
    // Nobody in the starter party has the edge on skirmishers (Lyra does: a Ranger). Take her out and it shows.
    const noRanger = areaBriefing(REGION_BY_ID.oldmill, s.roster.filter((h) => h.defId !== 'lyra'));
    expect(noRanger.threats.find((t) => t.role === 'skirmisher')!.answers).toEqual([]);
    expect(Object.keys(CLASS_EDGE)).toHaveLength(9);
  });
});

describe('a world per guild', () => {
  afterEach(() => setWorld(0));
  const key = (r: { q: number; r: number }) => `${r.q},${r.r}`;

  it('seed 0 is the classic map, and any other seed fills the same 330 hexes with a world of its own', () => {
    const classic = REGIONS.map((r) => ({ id: r.id, name: r.name, q: r.q, r: r.r, pool: r.enemyPool.map((e) => e.id).join() }));
    expect(classic).toHaveLength(330);
    expect(REGION_BY_ID.greenhollow).toMatchObject({ q: 1, r: -1 });
    for (const seed of [2, 3, 4242]) {
      setWorld(seed);
      expect(worldSeed()).toBe(seed);
      expect(REGIONS).toHaveLength(330);
      // Every hex of rings 1-10 holds exactly one area, and the town's hex none.
      expect(new Set(REGIONS.map(key)).size).toBe(330);
      expect(REGIONS.every((r) => r.ring >= 1 && r.ring <= 10 && Math.max(Math.abs(r.q), Math.abs(r.r), Math.abs(r.q + r.r)) === r.ring)).toBe(true);
      // The hand-made heart is all there, and the first ring is as it always was.
      for (const c of classic.filter((x) => !x.id.startsWith('far_'))) {
        const now = REGION_BY_ID[c.id];
        expect(now.name).toBe(c.name);
        if (now.ring === 1) expect(now.enemyPool.map((e) => e.id).join()).toBe(c.pool);
      }
      // Further out, guests have moved in, and the far Marches are other lands.
      const guests = classic.filter((c) => !c.id.startsWith('far_') && REGION_BY_ID[c.id].enemyPool.length > c.pool.split(',').length);
      expect(guests.length).toBeGreaterThan(10);
      expect(guests.every((c) => REGION_BY_ID[c.id].ring >= 2 && REGION_BY_ID[c.id].description.includes('have moved in'))).toBe(true);
      const renamed = classic.filter((c) => c.id.startsWith('far_') && REGION_BY_ID[c.id].name !== c.name);
      expect(renamed.length).toBeGreaterThan(200);
      // Odd seeds are flipped north to south; who lives next to whom doesn't change.
      const g = REGION_BY_ID.greenhollow;
      expect([g.q, g.r]).toEqual(worldFlipped(seed) ? [0, 1] : [1, -1]);
      const near = (id: string) => neighbours(REGION_BY_ID[id]).map((n) => n.id).filter((n) => !n.startsWith('far_')).sort().join();
      const before = near('gobfort');
      setWorld(0);
      expect(near('gobfort')).toBe(before);
      setWorld(seed);
    }
    // The same seed draws the same world.
    setWorld(4242);
    const once = REGIONS.map((r) => `${r.id}:${r.name}:${r.q},${r.r}:${r.enemyPool.map((e) => e.id).join()}`).join('|');
    setWorld(7);
    setWorld(4242);
    expect(REGIONS.map((r) => `${r.id}:${r.name}:${r.q},${r.r}:${r.enemyPool.map((e) => e.id).join()}`).join('|')).toBe(once);
    setWorld(0);
    expect(REGIONS.map((r) => ({ id: r.id, name: r.name, q: r.q, r: r.r, pool: r.enemyPool.map((e) => e.id).join() }))).toEqual(classic);
  });

  it('trips work in any world', () => {
    setWorld(77);
    for (const id of ['greenhollow', 'warrens', 'abbey']) {
      const sim = runUntil(createSim({ regionId: id, party: starters(), orders, seed: 5 }), []);
      expect(sim.phase).toBe('done');
    }
  });
});

describe('guild charters', () => {
  it('a guild without a charter is the guild as it always was', () => {
    const s = newGame(0);
    expect(s.roster).toHaveLength(5);
    expect(s.gold).toBe(200);
    expect(tripMods(s)).toBeUndefined();
    expect(town.buildSeconds(s, 'townhall', 2)).toBe(180);
    expect(CHARTERS).toHaveLength(9);
    expect(CHARTERS.every((c) => !c.recruit || HERO_BY_ID[c.recruit]?.tribe === c.tribe)).toBe(true);
  });

  it('a charter brings its recruit, its boon and its price', () => {
    const free = newGame(0, { charter: 'free', name: 'The Odd Lot' });
    expect(free.gold).toBe(350);
    expect(free.roster).toHaveLength(5);
    expect(guildName(free)).toBe('The Odd Lot');

    const dwarves = newGame(0, { charter: 'ironroot' });
    expect(dwarves.roster.map((h) => h.defId)).toContain('dorrik');
    expect(dwarves.parties[0].slots.filter(Boolean)).toHaveLength(5);
    expect(town.buildSeconds(dwarves, 'townhall', 2)).toBe(90);
    const plain = newGame(0);
    dwarves.buildings.tavern = 1;
    plain.buildings.tavern = 1;
    expect(town.tavernInterval(dwarves) / town.tavernInterval(plain)).toBeCloseTo(1.3);
    expect(tripMods(dwarves)).toEqual({ mat: { stone: 1.25, iron: 1.25 } });

    // The Crown takes its tithe; the Warband's wounds heal slowly; the Greenwood's scouts are quick.
    const crown = newGame(0, { charter: 'freeholders' });
    expect(town.buildCost(crown, 'townhall', 2).gold).toBe(Math.round(town.buildCost(plain, 'townhall', 2).gold! * 1.25));
    expect(town.buildCost(crown, 'townhall', 2).stone).toBe(town.buildCost(plain, 'townhall', 2).stone);
    expect(town.woundDurationMs(newGame(0, { charter: 'ashborn' }), 2)).toBe(town.woundDurationMs(plain, 2) * 2);
    const wood = newGame(0, { charter: 'thornkin' });
    const lyra = (g: typeof wood) => g.roster.find((h) => h.defId === 'lyra')!;
    expect(Math.abs(scoutSeconds(wood, lyra(wood), REGION_BY_ID.oldmill) - scoutSeconds(plain, lyra(plain), REGION_BY_ID.oldmill) / 2)).toBeLessThanOrEqual(1);
    // One Fenfolk is enough for the Tide-bound to swim (their own tribe only).
    const tide = newGame(0, { charter: 'fenfolk' });
    expect(abilityNeed(tide, 'fenfolk')).toBe(1);
    expect(abilityNeed(tide, 'dawnwings')).toBe(3);
    expect(abilityNeed(plain, 'fenfolk')).toBe(3);
  });

  it('what the guild gives a party travels with the trip', () => {
    const run = (mods?: TripMods) => {
      const sim = runUntil(createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 21, mods }), []);
      return { sim, r: buildReport(sim) };
    };
    const base = run();
    // Gold and XP (the dice don't change, so the same trip pays more).
    const rich = run({ gold: 1.15, xp: 1.15 });
    expect(rich.r.gold / base.r.gold).toBeGreaterThan(1.12);
    expect(rich.r.gold / base.r.gold).toBeLessThan(1.18);
    expect(rich.r.xp / base.r.xp).toBeGreaterThan(1.12);
    // A longer day, harder blows, more of one material.
    expect(run({ duration: 1.15 }).sim.maxTicks).toBe(Math.round(base.sim.maxTicks * 1.15));
    const strong = createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 21, mods: { atk: 1.1, hp: 1.2, shield: 0.1 } });
    const plain = createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 21 });
    const b = (s: Sim) => s.units.find((u) => u.defId === 'brannoc')!;
    expect(b(strong).atk).toBeCloseTo(b(plain).atk * 1.1);
    expect(b(strong).maxHp).toBeCloseTo(b(plain).maxHp * 1.2);
    expect(b(strong).shield).toBeCloseTo(b(strong).maxHp * 0.1);
    const wood = run({ mat: { wood: 2 } });
    expect(wood.r.materials.wood).toBeGreaterThan((base.r.materials.wood ?? 0) * 1.6);
    // A knockout costs what the charter says.
    const hurt = (mods?: TripMods) => {
      const sim = runUntil(createSim({ regionId: 'greenhollow', party: starters(), orders, seed: 21, mods }), []);
      sim.units.find((u) => u.defId === 'ssiv')!.alive = false;
      return buildReport(sim).knockouts!.lostPct;
    };
    expect(hurt()).toBe(33);
    expect(hurt({ knockoutLoss: 0.2 })).toBe(20);
  });
});

describe('save slots, retiring and what a guild leaves behind', () => {
  const fakeStorage = (): Storage => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } } as Storage;
  };

  it('keeps three guilds side by side, the first under the old key', () => {
    const st = fakeStorage();
    expect(activeSlot(st)).toBe(0);
    const a = newGame(0, { name: 'First' });
    save(a, st);
    expect(st.getItem('guildbound-save-v1')).not.toBeNull();
    setActiveSlot(2, st);
    expect(load(st)).toBeNull();
    const c = newGame(0, { charter: 'hollowed', name: 'Third' });
    c.tripsCompleted = 7;
    save(c, st);
    expect(load(st)!.guildName).toBe('Third');
    expect(load(st, 0)!.guildName).toBe('First');
    expect([0, 1, 2].map((i) => slotInfo(i, st)).map((x) => [x.empty, x.name, x.trips])).toEqual([[false, 'First', 0], [true, '', 0], [false, 'Third', 7]]);
    expect(slotInfo(2, st).charter).toBe('The Long Watch');
    wipeSave(st, 2);
    expect(slotInfo(2, st).empty).toBe(true);
    expect(load(st, 0)).not.toBeNull();
  });

  it('a retired guild gets a line in the annals and can leave one item or one hero to the next', () => {
    const st = fakeStorage();
    const old = newGame(0, { charter: 'ashborn', name: 'The Old Guard' });
    old.tripsCompleted = 40;
    addAnnal(annalOf(old, 5000, 'Iron Sword'), st);
    expect(annals(st)).toHaveLength(1);
    expect(annals(st)[0]).toMatchObject({ name: 'The Old Guard', charter: 'The Warband', trips: 40, left: 'Iron Sword' });
    expect(pendingLegacy(st)).toBeNull();
    setPendingLegacy({ kind: 'item', id: 'sword_1', from: 'The Old Guard' }, st);
    const next = newGame(0, { charter: 'free' });
    takeLegacy(next, pendingLegacy(st)!, (id) => town.addItem(next, id));
    expect(next.items.map((i) => i.defId)).toEqual(['sword_1']);
    expect(next.heir?.from).toBe('The Old Guard');
    // A hero's line: a young namesake joins, unless they are a founder already.
    const heirs = newGame(0);
    takeLegacy(heirs, { kind: 'hero', id: 'varra', from: 'The Old Guard' }, () => undefined);
    expect(heirs.roster.find((h) => h.defId === 'varra')).toMatchObject({ level: 1, stars: 1 });
    takeLegacy(heirs, { kind: 'hero', id: 'brannoc', from: 'The Old Guard' }, () => undefined);
    expect(heirs.roster.filter((h) => h.defId === 'brannoc')).toHaveLength(1);
    setPendingLegacy(null, st);
    expect(pendingLegacy(st)).toBeNull();
  });
});

describe('building specialisations', () => {
  it('every building has two paths; one is taken at level 3, for good', () => {
    for (const b of BUILDINGS) expect(specsFor(b.id), b.id).toHaveLength(2);
    expect(SPECS).toHaveLength(BUILDINGS.length * 2);
    const s = newGame(0);
    s.buildings.weaponsmith = 2;
    expect(canSpecialise(s, 'weaponsmith')).toBe(false);
    expect(chooseSpec(s, 'weaponsmith', 'masterforge')).toBe(false);
    s.buildings.weaponsmith = 3;
    expect(canSpecialise(s, 'weaponsmith')).toBe(true);
    // (Not another building's path.)
    expect(chooseSpec(s, 'weaponsmith', 'inn')).toBe(false);
    expect(chooseSpec(s, 'weaponsmith', 'masterforge')).toBe(true);
    expect(specOf(s, 'weaponsmith')?.name).toBe('Master Forge');
    expect(chooseSpec(s, 'weaponsmith', 'whetstones')).toBe(false);
    expect(hasSpec(s, 'whetstones')).toBe(false);
  });

  it('a path changes how the town works, or what parties take along', () => {
    const s = newGame(0);
    const plain = newGame(0);
    for (const b of BUILDINGS) s.buildings[b.id] = 3;
    for (const b of BUILDINGS) plain.buildings[b.id] = 3;
    const sword = ITEM_BY_ID.sword_1;
    chooseSpec(s, 'weaponsmith', 'masterforge');
    expect(town.forgeMs(s, sword)).toBe(town.forgeMs(plain, sword) / 2);
    chooseSpec(s, 'townhall', 'treasury');
    expect(town.buildCost(s, 'tavern', 4).gold).toBe(Math.round(town.buildCost(plain, 'tavern', 4).gold! * 0.8));
    chooseSpec(s, 'market', 'tradehouse');
    s.materials.wood = 100;
    plain.materials.wood = 100;
    expect(town.sellMaterial(s, 'wood', 100)).toBe(Math.round(town.sellMaterial(plain, 'wood', 100) * 1.25));
    chooseSpec(s, 'temple', 'infirmary');
    expect(town.woundDurationMs(s, 2)).toBeCloseTo(town.woundDurationMs(plain, 2) * 0.6);
    const hurt = s.roster[0];
    hurt.woundedUntil = 600_000;
    expect(town.healCost(hurt, 0, s)).toBe(Math.ceil(town.healCost(hurt, 0) / 2));
    chooseSpec(s, 'embassy', 'tradingpost');
    expect(gearCost('ironroot', s).gold).toBe(225);
    expect(gearCost('ironroot', plain).gold).toBe(450);
    // Trip paths travel with the party.
    chooseSpec(s, 'guildhall', 'drillyard');
    chooseSpec(s, 'armorer', 'fitting');
    chooseSpec(s, 'stables', 'wagons');
    expect(tripMods(s)).toEqual({ xp: 1.1, shield: 0.08, gold: 1.1 });
    // A Library casts every spell one level above its card.
    s.spells = { heal_rain: { level: 2, copies: 0 } };
    s.spellbook = ['heal_rain'];
    s.buildings.magetower = 1;
    expect(loadout(s)[0].level).toBe(2);
    s.buildings.magetower = 3;
    chooseSpec(s, 'magetower', 'library');
    expect(loadout(s)[0].level).toBe(3);
  });
});

describe('jobs in town', () => {
  it('a hero outside the parties can hold a post; in their element they do twice as much', () => {
    const s = newGame(0);
    const plain = newGame(0);
    for (const g of [s, plain]) { g.buildings.weaponsmith = 1; g.buildings.temple = 1; }
    const brannoc = s.roster.find((h) => h.defId === 'brannoc')!;
    // Brannoc is in the party: posts are for heroes who stay in town.
    expect(jobBlock(s, brannoc, 'weaponsmith')).toMatch(/in a party/);
    expect(assignJob(s, 'weaponsmith', brannoc.uid)).toBe(false);
    // On the bench he can. The forge is one of his haunts.
    s.parties[0].slots[0] = null;
    expect(haunts('brannoc')).toContain('weaponsmith');
    expect(assignJob(s, 'weaponsmith', brannoc.uid)).toBe(true);
    expect(fits(s, brannoc, 'weaponsmith')).toBe(true);
    const sword = ITEM_BY_ID.sword_1;
    expect(town.forgeMs(s, sword)).toBe(Math.round(town.forgeMs(plain, sword) * 0.6));
    // Someone with no love for the Temple helps there half as much.
    const dorrik = addHero(s, 'dorrik');
    expect(fits(s, dorrik, 'temple')).toBe(false);
    expect(assignJob(s, 'temple', dorrik.uid)).toBe(true);
    expect(town.woundDurationMs(s, 2)).toBeCloseTo(town.woundDurationMs(plain, 2) * 0.9);
    // One post each: moving Dorrik to the forge leaves the Temple empty and relieves Brannoc.
    expect(assignJob(s, 'weaponsmith', dorrik.uid)).toBe(true);
    expect(jobHolder(s, 'temple')).toBeNull();
    expect(jobHolder(s, 'weaponsmith')?.defId).toBe('dorrik');
    expect(jobOf(s, brannoc.uid)).toBeNull();
    expect(town.forgeMs(s, sword)).toBe(Math.round(town.forgeMs(plain, sword) * 0.6));
  });

  it('a post counts for nothing while its holder is scouting or wounded', () => {
    const s = newGame(0);
    s.buildings.stables = 1;
    s.buildings.guildhall = 1;
    const tamra = addHero(s, 'tamra');
    expect(assignJob(s, 'stables', tamra.uid)).toBe(true);
    expect(activePosts(s, 1000)).toHaveLength(1);
    expect(activePosts(s, 1000)[0].fit).toBe(true);
    tamra.woundedUntil = 5000;
    expect(activePosts(s, 1000)).toHaveLength(0);
    expect(activePosts(s, 6000)).toHaveLength(1);
    s.scouting.push({ id: 1, uid: tamra.uid, regionId: 'oldmill', startedAt: 0, endsAt: 9e9, seed: 1, open: true });
    expect(activePosts(s, 6000)).toHaveLength(0);
    s.scouting = [];
    // A post that parties take along: a drill sergeant at the Guild Hall.
    const edric = addHero(s, 'edric');
    expect(fits(s, edric, 'guildhall')).toBe(true);
    assignJob(s, 'guildhall', edric.uid);
    expect(tripMods(s, 6000)).toEqual({ xp: 1.1 });
    leavePost(s, edric.uid);
    expect(tripMods(s, 6000)).toBeUndefined();
  });

  it('habits are learned by watching: noticing a hero happens once', () => {
    const s = newGame(0);
    expect(noticed(s, 'brannoc')).toBe(false);
    expect(notice(s, 'brannoc')).toBe(true);
    expect(notice(s, 'brannoc')).toBe(false);
    expect(noticed(s, 'brannoc')).toBe(true);
    expect(notice(s, 'nobody')).toBe(false);
    expect(Object.keys(JOBS).sort()).toEqual(BUILDINGS.map((b) => b.id).sort());
  });
});

describe('the Guild Games', () => {
  const bigGuild = () => {
    const s = newGame(0);
    s.tutorial.done = true;
    for (const id of ['dorrik', 'rowan', 'briar', 'urzog', 'mudtail', 'pip', 'caelum', 'hollis', 'hilda', 'edric', 'tamsin', 'varra']) addHero(s, id);
    return s;
  };
  const uid = (s: ReturnType<typeof newGame>, id: string) => s.roster.find((h) => h.defId === id)!.uid;

  it('names one trial a week: the same place, rule and dice all week, another next week', () => {
    const a = trialOf(100);
    expect(trialOf(100)).toEqual(a);
    expect(weekOf(100 * WEEK_MS + 5)).toBe(100);
    expect(weekOf(101 * WEEK_MS)).toBe(101);
    const year = Array.from({ length: 52 }, (_, w) => trialOf(2900 + w));
    expect(new Set(year.map((t) => t.rule.id)).size).toBe(TRIAL_RULES.length);
    expect(new Set(year.map((t) => t.regionId)).size).toBeGreaterThan(12);
    for (const t of year) {
      const r = REGION_BY_ID[t.regionId];
      expect(r.tier >= 2 && r.tier <= 4 && !r.siege && !r.requires && !r.skull).toBe(true);
      expect(t.size).toBe(t.rule.id === 'four' ? 4 : 5);
    }
  });

  it('holds the entrants to the rule', () => {
    const s = bigGuild();
    const week = (id: string) => { for (let w = 0; ; w++) if (trialOf(w).rule.id === id) return trialOf(w); };
    const commons = week('commons');
    expect(trialBlock(s, commons, ['brannoc', 'ssiv', 'lyra', 'elowen', 'mirela'].map((id) => uid(s, id)))).toBeNull();
    expect(trialBlock(s, commons, ['brannoc', 'ssiv', 'lyra', 'elowen', 'varra'].map((id) => uid(s, id)))).toMatch(/Varra may not enter/);
    expect(trialBlock(s, commons, ['brannoc', 'ssiv'].map((id) => uid(s, id)))).toMatch(/Pick 5/);
    const each = week('oneofeach');
    expect(trialBlock(s, each, ['brannoc', 'hollis', 'lyra', 'elowen', 'mirela'].map((id) => uid(s, id)))).toMatch(/share a class/);
    expect(trialBlock(s, week('kin'), ['brannoc', 'dorrik', 'hilda', 'elowen', 'mirela'].map((id) => uid(s, id)))).toBeNull();
    expect(trialBlock(s, week('four'), ['brannoc', 'ssiv', 'lyra', 'mirela'].map((id) => uid(s, id)))).toBeNull();
    // A small guild has nobody to choose between: the Games aren't open to it yet.
    expect(trialOpen(newGame(0))).toBe(false);
    expect(trialOpen(s)).toBe(true);
  });

  it('is fought at once at the same strength for everyone, scored, paid, and only once a week', () => {
    const s = bigGuild();
    const t = trialOf(3000);
    const allowed = s.roster.filter((h) => !t.rule.allows || t.rule.allows(h));
    // Any five (or four) that pass the rule: try picks until one does.
    let picks: string[] = [];
    for (let i = 0; i < allowed.length && !picks.length; i++) {
      const tryThese = [...allowed.slice(i), ...allowed.slice(0, i)].slice(0, t.size).map((h) => h.uid);
      if (!trialBlock(s, t, tryThese)) picks = tryThese;
    }
    if (!picks.length) picks = ['brannoc', 'dorrik', 'hilda', 'elowen', 'mirela'].map((id) => uid(s, id)).slice(0, t.size);
    // Levels don't matter: everyone is brought to the trial's strength.
    const before = fightTrial(s, t, picks);
    for (const h of s.roster) h.level = 20;
    expect(fightTrial(s, t, picks)).toEqual(before);
    const packs = s.packs.recruit * 5 + s.pieces.recruit;
    const xp = s.roster.map((h) => h.xp).join();
    const out = enterTrial(s, t, picks);
    if (!out) throw new Error(String(trialBlock(s, t, picks)));
    expect(out.result.score).toBe(trialScore(out.report));
    expect(out.result.medal).toBe(medalOf(out.report));
    expect(trialDone(s, t.week)?.score).toBe(out.result.score);
    // Nothing is risked: no XP, no wounds; a medal pays in pack pieces or a pack.
    expect(s.roster.map((h) => h.xp).join()).toBe(xp);
    expect(s.roster.every((h) => !h.woundedUntil)).toBe(true);
    expect(s.packs.recruit * 5 + s.pieces.recruit - packs).toBe({ none: 0, bronze: 2, silver: 5, gold: 5 }[out.result.medal]);
    expect(enterTrial(s, t, picks)).toBeNull();
    expect(trialBlock(s, t, picks)).toMatch(/had its attempt/);
    // Next week it can enter again, and the record remembers.
    expect(trialDone(s, t.week + 1)).toBeNull();
    expect(trialBests(s, trialOf(t.week + 1)).ever).toBe(out.result.score);
  }, 60_000);
});

describe('the six beacons', () => {
  afterEach(() => setWorld(0));

  it('one stands at ring 6 in every direction, in every world, where any party can walk', () => {
    for (const seed of [0, 5, 4242]) {
      setWorld(seed);
      const at = beaconAreas();
      expect(Object.keys(at).sort()).toEqual(BEACONS.map((b) => b.id).sort());
      expect(new Set(Object.values(at)).size).toBe(6);
      for (const [id, area] of Object.entries(at)) {
        const r = REGION_BY_ID[area];
        expect(r.ring).toBe(6);
        expect(r.requires).toBeUndefined();
        expect(beaconSide(r).id).toBe(id);
        expect(beaconAt(area)?.id).toBe(id);
      }
    }
  });

  it('goes with its land where north and south have changed places', () => {
    const frost = BEACON_BY_ID.frostlamp;
    // What the north-west of the classic map is made of: snow and old forest (data/frontier).
    const cold = ['snow', 'mountain', 'forest', 'haunted'];
    // The classic map: the Frost Lantern stands in the cold north-west.
    setWorld(0);
    expect(beaconWay(frost)).toBe('the north-west');
    expect(REGION_BY_ID[beaconAreas().frostlamp].r).toBeLessThan(0);
    expect(cold).toContain(REGION_BY_ID[beaconAreas().frostlamp].biome);
    // A flipped world: the snow and the old forest are in the south-west now, and so is the lantern
    // (not in the marsh and coast that lie to the north-west there).
    const flipped = [5, 7, 4243].filter(worldFlipped);
    expect(flipped.length).toBeGreaterThan(0);
    for (const seed of flipped) {
      setWorld(seed);
      expect(beaconAngle(frost)).toBe(120);
      expect(beaconWay(frost)).toBe('the south-west');
      const at = REGION_BY_ID[beaconAreas().frostlamp];
      expect(at.r).toBeGreaterThan(0);
      expect(cold).toContain(at.biome);
      // East and west stay where they are.
      expect(beaconWay(BEACON_BY_ID.ember)).toBe('the east');
      expect(beaconWay(BEACON_BY_ID.tidelight)).toBe('the west');
      expect(beaconWay(BEACON_BY_ID.mirelamp)).toBe('the north-west');
    }
  });

  it('is lit by beating every group there in one trip, and then that side of the map opens to scouts', () => {
    const s = newGame(0);
    const area = beaconAreas().ember;
    const report = (cleared: number) => ({ regionId: area, outcome: 'returned', groupsCleared: cleared, groupsTotal: 8 }) as never;
    expect(lightBeacon(s, report(7))).toBeNull();
    expect(lightBeacon(s, { ...(report(8) as object), outcome: 'retreated' } as never)).toBeNull();
    const champs = s.packs.champion;
    expect(lightBeacon(s, report(8))?.name).toBe('The Ember Beacon');
    expect(s.packs.champion).toBe(champs + 1);
    expect(lightBeacon(s, report(8))).toBeNull();
    expect(beaconLit(s, 'ember')).toBe(true);
    // East of town, from ring 4 out: land only has to touch land already on the map.
    const here = REGION_BY_ID[area];
    const beyond = neighbours(here).find((n) => n.ring === 7 && beaconSide(n).id === 'ember')!;
    s.explored.push(area);
    expect(inBeaconLight(s, beyond)).toBe(true);
    expect(canReach(s, beyond)).toBe(true);
    const dark = newGame(0);
    dark.explored.push(area);
    expect(canReach(dark, beyond)).toBe(false);
    // The other sides are as they were.
    const west = REGION_BY_ID[beaconAreas().tidelight];
    s.explored.push(west.id);
    const westBeyond = neighbours(west).find((n) => n.ring === 7)!;
    expect(inBeaconLight(s, westBeyond)).toBe(false);
    expect(canReach(s, westBeyond)).toBe(false);
  });
});
