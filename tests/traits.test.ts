import { describe, expect, it } from 'vitest';
import { HEROES, HERO_BY_ID } from '../src/core/data/heroes';
import { SIGNATURES, TRAITS, signatureEffect, signatureRankAt } from '../src/core/data/traits';
import { signatureRank, stats } from '../src/core/heroes';
import { buildReport, createSim, damage, heroCombat, runUntil, step, type Sim, type SimParams, type Unit } from '../src/core/sim/expedition';
import { addHero, newGame } from '../src/core/state';
import type { Orders, Row } from '../src/core/types';

const orders: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };

/** A party of these heroes (the first two in front), all at the same stars and level. */
function party(ids: string[], stars = 1, level = 1) {
  const state = newGame(0);
  state.roster = [];
  return ids.map((id, i) => {
    const hero = addHero(state, id);
    hero.stars = stars;
    hero.level = level;
    return { hero, row: (i < 2 ? 'front' : 'back') as Row, items: [] };
  });
}

function trip(ids: string[], opts: { stars?: number; level?: number; region?: string; seed?: number } & Partial<SimParams> = {}): Sim {
  const { stars, level, region, seed, ...rest } = opts;
  return createSim({ regionId: region ?? 'greenhollow', party: party(ids, stars, level), orders, seed: seed ?? 1, ...rest });
}

const hero = (s: Sim, id: string): Unit => s.units.find((u) => u.defId === id)!;
const foe = (s: Sim): Unit => s.units.find((u) => u.side === 'enemy' && u.alive && !u.structure)!;
const STARTERS = ['brannoc', 'ssiv', 'lyra', 'elowen', 'mirela'];

/** Steps until the party is in a fight (or gives up). */
function intoFight(s: Sim): boolean {
  for (let i = 0; i < 4000 && s.phase !== 'done'; i++) {
    step(s);
    if (s.inCombat) return true;
  }
  return false;
}

/** The average of many blows of the same strength on one unit, healed up in between. */
function averageBlow(s: Sim, from: Unit, to: Unit, hpPct: number, n = 400): number {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    to.hp = to.maxHp * hpPct;
    to.alive = true;
    sum += damage(s, from, to, 20, false);
  }
  to.hp = to.maxHp;
  return sum / n;
}

describe('traits and signatures: the data', () => {
  it('gives every hero a trait and a signature, written out in plain words', () => {
    for (const d of HEROES) {
      expect(TRAITS[d.id], `${d.id} has a trait`).toBeDefined();
      expect(SIGNATURES[d.id], `${d.id} has a signature`).toBeDefined();
      expect(HERO_BY_ID[d.id].trait).toMatch(/^[A-Z][^:]+: \S.+$/);
      expect(d.signature).toBe(SIGNATURES[d.id].name);
      for (const rank of [1, 2, 3]) {
        const text = signatureEffect(SIGNATURES[d.id], rank);
        expect(text).toMatch(/^[A-Z0-9].*\. Ready every \d+ s.*\.$/);
        expect(text).not.toMatch(/undefined|NaN/);
      }
    }
    // Nothing in the tables for heroes that don't exist.
    for (const id of [...Object.keys(TRAITS), ...Object.keys(SIGNATURES)]) expect(HERO_BY_ID[id], id).toBeDefined();
  });

  it('unlocks the signature at three stars, and raises it at four and six', () => {
    expect([1, 2, 3, 4, 5, 6].map(signatureRankAt)).toEqual([0, 0, 1, 2, 2, 3]);
    const [p] = party(['brannoc'], 2);
    expect(signatureRank(p.hero)).toBe(0);
    p.hero.stars = 3;
    expect(signatureRank(p.hero)).toBe(1);
    // A higher rank says bigger numbers.
    expect(signatureEffect(SIGNATURES.dorrik, 1)).toContain('110% damage');
    expect(signatureEffect(SIGNATURES.dorrik, 3)).toContain('165% damage');
  });
});

describe('traits in a fight', () => {
  it("changes the hero's own numbers: High ground, Steady hands", () => {
    const [caelum, mirela] = party(['caelum', 'mirela']);
    expect(heroCombat(caelum.hero).range).toBeCloseTo(260 * 1.2);
    expect(heroCombat(mirela.hero).heal).toBeCloseTo(stats(mirela.hero).arcana * 1.1 * 1.1);
  });

  it('reaches the whole trip: Marching song, Light touch, Dreamward, Keen eyes, War drums', () => {
    const plain = trip(STARTERS);
    expect(plain.chestGold).toBe(1);
    expect(plain.fearless).toBe(false);
    expect(plain.spotter).toBe(hero(plain, 'lyra').id);
    const s = trip(['brannoc', 'rowan', 'tamsin', 'selune', 'gorm']);
    // (Brannoc leads both parties: his own pace as Captain is in both numbers.)
    expect(s.roadMult / plain.roadMult).toBeCloseTo(1.1);
    expect(s.chestGold).toBeCloseTo(1.2);
    expect(s.fearless).toBe(true);
    expect(s.spotter).toBeNull();
    // War drums: everyone swings 6% more often than they would alone.
    const alone = trip(['brannoc']);
    expect(hero(s, 'brannoc').attackRate).toBeCloseTo(hero(alone, 'brannoc').attackRate / 1.06);
  });

  it('Stubborn: Brannoc takes 15% less below half health', () => {
    const s = trip(STARTERS);
    const b = hero(s, 'brannoc');
    const e = foe(s);
    const fresh = averageBlow(s, e, b, 1);
    const hurt = averageBlow(s, e, b, 0.4);
    expect(hurt / fresh).toBeGreaterThan(0.8);
    expect(hurt / fresh).toBeLessThan(0.9);
  });

  it('Shield wall: the front row takes less while Varra stands, and only then', () => {
    const s = trip(['varra', 'brannoc', 'lyra', 'elowen', 'mirela']);
    const e = foe(s);
    const front = hero(s, 'brannoc');
    const back = hero(s, 'lyra');
    const sheltered = averageBlow(s, e, front, 1);
    const behind = averageBlow(s, e, back, 1);
    hero(s, 'varra').alive = false;
    const open = averageBlow(s, e, front, 1);
    const behindToo = averageBlow(s, e, back, 1);
    expect(sheltered / open).toBeGreaterThan(0.85);
    expect(sheltered / open).toBeLessThan(0.95);
    expect(behind / behindToo).toBeGreaterThan(0.95);
  });

  it('Deathless: Hollis survives one killing blow per trip', () => {
    const s = trip(['hollis', 'brannoc', 'lyra', 'elowen', 'mirela']);
    const h = hero(s, 'hollis');
    damage(s, foe(s), h, 1e6, false);
    expect(h.alive).toBe(true);
    expect(h.hp).toBeGreaterThan(0);
    damage(s, foe(s), h, 1e6, false);
    expect(h.alive).toBe(false);
  });

  it('Blink: Nyx dodges the first hit of each fight', () => {
    const s = trip(['brannoc', 'nyx', 'lyra', 'elowen', 'mirela']);
    expect(intoFight(s)).toBe(true);
    const n = hero(s, 'nyx');
    n.dodgeReady = true;
    const before = n.hp;
    expect(damage(s, foe(s), n, 30, false)).toBe(0);
    expect(n.hp).toBe(before);
    expect(damage(s, foe(s), n, 30, false)).toBeGreaterThan(0);
  });

  it('Chivalry: Edric takes part of a blow aimed at the most hurt ally', () => {
    const s = trip(['edric', 'brannoc', 'lyra', 'elowen', 'mirela']);
    const e = hero(s, 'edric');
    const weak = hero(s, 'elowen');
    for (const u of s.units) if (u.side === 'hero') { u.x = e.x; u.y = e.y; }
    weak.hp = weak.maxHp * 0.3;
    const before = e.hp;
    damage(s, foe(s), weak, 40, false);
    expect(e.hp).toBeLessThan(before);
  });

  it('Venom and Mischief show up in an ordinary fight', () => {
    const s = trip(['brannoc', 'ssiv', 'pip', 'elowen', 'mirela'], { level: 6 });
    const ssiv = hero(s, 'ssiv');
    let poisoned = false;
    let fooled = false;
    for (let i = 0; i < 4000 && s.phase !== 'done' && !(poisoned && fooled); i++) {
      step(s);
      for (const u of s.units) {
        if (u.side !== 'enemy') continue;
        if (u.dotBy === ssiv.id && u.dotKind === 'poison') poisoned = true;
        if ((u.charmUntil ?? 0) > s.tick) fooled = true;
      }
    }
    expect(poisoned).toBe(true);
    expect(fooled).toBe(true);
  });

  it('kills by a charmed monster still count for the party', () => {
    const s = trip(STARTERS);
    expect(intoFight(s)).toBe(true);
    const [a, b] = s.units.filter((u) => u.side === 'enemy' && u.alive && s.groups[u.group].active);
    a.charmUntil = s.tick + 50;
    const gold = s.gold;
    damage(s, a, b, 1e6, false);
    expect(b.alive).toBe(false);
    expect(s.enemiesDefeated).toBe(1);
    expect(s.gold).toBeGreaterThan(gold);
  });
});

describe('signatures in a fight', () => {
  it('stay locked below three stars, and are used from three stars on', () => {
    const low = trip(STARTERS, { stars: 2, level: 12, region: 'brackenwood' });
    expect(low.units.every((u) => !u.sig)).toBe(true);
    runUntil(low, []);
    expect(Object.keys(low.casts)).toHaveLength(0);

    let lyraCasts = 0;
    let all = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const s = trip(STARTERS, { stars: 3, level: 12, region: 'brackenwood', seed });
      const lyra = hero(s, 'lyra');
      expect(lyra.sig?.name).toBe("Hunter's Mark");
      runUntil(s, []);
      lyraCasts += s.casts[lyra.key] ?? 0;
      all += Object.values(s.casts).reduce((a, b) => a + b, 0);
    }
    expect(lyraCasts).toBeGreaterThan(0);
    expect(all).toBeGreaterThan(lyraCasts);
  });

  it('replay exactly from the same seed', () => {
    const run = () => buildReport(runUntil(trip(STARTERS, { stars: 3, level: 12, region: 'watchtower', seed: 77 }), []));
    expect(run()).toEqual(run());
  });

  it('Stand Firm: hurt, Brannoc takes less damage and makes them come to him', () => {
    const s = trip(STARTERS, { stars: 3, level: 8 });
    expect(intoFight(s)).toBe(true);
    const b = hero(s, 'brannoc');
    b.hp = b.maxHp * 0.4;
    b.sigReadyAt = 0;
    b.cd = 0;
    for (let i = 0; i < 40 && !s.casts[b.key]; i++) step(s);
    expect(s.casts[b.key]).toBe(1);
    expect(b.guardUntil).toBeGreaterThan(s.tick);
    expect(b.guardMul).toBe(SIGNATURES.brannoc.guard);
    expect(s.units.some((u) => u.side === 'enemy' && u.tauntBy === b.id)).toBe(true);
    expect(s.chronicle.some((l) => l.includes('Stand Firm'))).toBe(true);
  });

  it('Lantern Prayer: Mirela mends the whole party when it is hurt', () => {
    const s = trip(STARTERS, { stars: 3, level: 8 });
    expect(intoFight(s)).toBe(true);
    const m = hero(s, 'mirela');
    const members = s.units.filter((u) => u.side === 'hero');
    for (const u of members) u.hp = u.maxHp * 0.5;
    m.sigReadyAt = 0;
    m.cd = 0;
    for (let i = 0; i < 40 && !s.casts[m.key]; i++) step(s);
    expect(s.casts[m.key]).toBe(1);
  });

  it('Song for the Fallen: Lament sings one knocked-out ally back up, once a trip', () => {
    const s = trip(['brannoc', 'ssiv', 'lyra', 'lament', 'mirela'], { stars: 3, level: 8, region: 'oldmill' });
    expect(intoFight(s)).toBe(true);
    const l = hero(s, 'lament');
    const down = hero(s, 'lyra');
    down.alive = false;
    down.hp = 0;
    l.sigReadyAt = 0;
    l.cd = 0;
    for (let i = 0; i < 40 && !down.alive; i++) step(s);
    expect(down.alive).toBe(true);
    expect(l.sigSpent).toBe(true);
    down.alive = false;
    down.hp = 0;
    l.sigReadyAt = 0;
    for (let i = 0; i < 40; i++) step(s);
    expect(down.alive).toBe(false);
  });

  it('prints what traits and signatures are worth (printed, not asserted)', () => {
    // The same party three ways: as it was before (no traits, no signatures), with traits, and with both.
    const strip = (s: Sim, traits: boolean) => {
      for (const u of s.units) {
        u.sig = undefined;
        if (traits) u.trait = undefined;
      }
      if (traits) {
        s.wards = [];
        s.guardian = null;
        s.spotter = null;
        s.fearless = false;
      }
      return s;
    };
    const rows: string[] = [];
    // (Each party is a good way under the area's recommended power, so the difference shows.)
    for (const [region, level] of [['cinderreach', 5], ['abbey', 7], ['stormcliff', 14], ['cairnmoor', 17]] as const) {
      const tally = (make: (seed: number) => Sim) => {
        let home = 0;
        let clean = 0;
        let gold = 0;
        const n = 24;
        for (let seed = 1; seed <= n; seed++) {
          const r = buildReport(runUntil(make(seed), []));
          if (r.outcome === 'returned') home++;
          if (Object.values(r.heroHpPct).every((p) => p > 0)) clean++;
          gold += r.gold;
        }
        return `${home}/${n} home, ${clean} clean, ${Math.round(gold / n)} gold`;
      };
      const make = (seed: number) => trip(STARTERS, { stars: 3, level, region, seed });
      rows.push(`${region} (level ${level}, 3★): bare ${tally((s) => strip(make(s), true))} | traits ${tally((s) => strip(make(s), false))} | traits + signatures ${tally(make)}`);
    }
    console.log(`\nWhat traits and signatures add (starter party):\n${rows.join('\n')}\n`);
  }, 120_000);
});
