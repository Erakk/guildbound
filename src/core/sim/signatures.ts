// Signature abilities in a fight (the data is in data/traits.ts).
//
// A hero with three stars or more uses their signature by themselves: when its moment has come (`when`),
// its cooldown has run out and, for a strike, someone is within reach. It takes the place of one ordinary
// attack or heal. Everything is decided from the simulation's own state and dice, so trips replay exactly.

import { MANA_MAX, TPS, damage, dist, log, once, setDot, wound, type Sim, type Unit } from './expedition';
import { SIG_DOT_SEC, SIG_HOT_SEC, SIG_HURT, SIG_POWER, type SignatureDef } from '../data/traits';
import { canReach } from './siege';

/** Party members proper: not animals, raised dead, freed prisoners or wagons. */
const isMember = (u: Unit) => u.side === 'hero' && !u.pet && !u.minion && !u.freed && !u.cart;
const pct = (u: Unit) => u.hp / u.maxHp;
/** Ticks into a fight before anyone reaches for their signature (short enough that quick fights see them too). */
const FIRST_BREATH = 6;
/** How far a taunt carries. */
const TAUNT_RANGE = 280;
/** Foes a signature can be aimed at. */
const aimable = (f: Unit) => f.alive && !f.gone && !f.flees;
/** Foes that can be thrown about, held or turned (not walls, nests or bosses). */
const movable = (f: Unit) => !f.structure && !f.fixed && !f.nest && !f.boss;

/**
 * A fight begins: first strikes and dodges are fresh again, signatures wait a breath, and a hero with
 * Mischief fools one of the enemy into attacking its own side.
 */
export function startFight(sim: Sim, allies: Unit[], foes: Unit[]) {
  for (const a of allies) {
    a.openerReady = true;
    a.dodgeReady = true;
    if (a.sig) a.sigReadyAt = Math.max(a.sigReadyAt ?? 0, sim.tick + FIRST_BREATH);
  }
  for (const h of allies) {
    const sec = h.trait?.confuse;
    if (!sec) continue;
    const marks = foes.filter((f) => aimable(f) && movable(f) && !f.thief && (f.charmUntil ?? 0) <= sim.tick);
    // (Not the last one standing: there would be nobody for it to hit.)
    if (marks.length < 2) continue;
    const fool = sim.rng.pick(marks);
    charm(sim, fool, sec);
    sim.events.push({ t: 'shout', id: h.id, text: 'Psst. Behind you!' });
    once(sim, `mischief-${h.id}`, `${h.name} whispered something to a ${fool.name}, and it turned on its own side.`);
  }
}

function charm(sim: Sim, f: Unit, sec: number) {
  f.charmUntil = sim.tick + sec * TPS;
  f.targetId = null;
  f.tauntUntil = 0;
}

/** Is this the signature's moment? */
function moment(sim: Sim, u: Unit, s: SignatureDef, foes: Unit[], members: Unit[]): boolean {
  switch (s.when) {
    case 'always': return true;
    case 'crowd': return foes.filter((f) => !f.structure).length >= 2 || foes.some((f) => f.big || f.boss);
    case 'hurt': return pct(u) < SIG_HURT;
    case 'allyHurt': return members.some((m) => pct(m) < 0.5);
    case 'partyHurt': return members.some((m) => pct(m) < 0.45) || members.reduce((a, m) => a + pct(m), 0) / Math.max(1, members.length) < 0.75;
    case 'allyDown': return !u.sigSpent && sim.units.some((x) => isMember(x) && !x.alive && !!x.defId);
  }
}

/** Who a striking signature goes for among the foes it could be aimed at, or null if nobody is in reach. */
function pickTarget(u: Unit, s: SignatureDef, foes: Unit[], reach: number): Unit | null {
  const near = foes.filter((f) => dist(u, f) <= reach);
  if (!near.length) return null;
  const soft = near.filter((f) => !f.structure);
  const pool = soft.length ? soft : near;
  switch (s.aim) {
    case 'biggest': return pool.reduce((a, b) => (b.maxHp > a.maxHp ? b : a));
    case 'weakest': return pool.reduce((a, b) => (pct(b) < pct(a) ? b : a));
    case 'backline': {
      const back = pool.filter((f) => f.range > 100);
      const from = back.length ? back : pool;
      return from.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a));
    }
    default: {
      const cur = near.find((f) => f.id === u.targetId);
      return cur ?? near.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a));
    }
  }
}

/**
 * Uses the hero's signature if its moment has come. Returns true if it was used (it takes their turn).
 * `foes` are the enemies in the fight, `friends` everyone on the party's side.
 */
export function trySignature(sim: Sim, u: Unit, foes: Unit[], friends: Unit[]): boolean {
  const s = u.sig;
  if (!s || (u.sigReadyAt ?? 0) > sim.tick || !foes.length) return false;
  const members = friends.filter((f) => f.alive && isMember(f));
  if (!moment(sim, u, s, foes, members)) return false;

  // Who it lands on.
  const offensive = !!(s.dmg || s.root || s.stun || s.slow || s.mark || s.execute || s.pull);
  const around = s.aim === 'self';
  // At a fortress nobody strikes across the wall or up at the towers, and nobody appears behind the lines.
  const open = foes.filter((f) => aimable(f) && (!sim.siege || canReach(sim, u, f)));
  const blink = !!s.blink && !sim.siege;
  const reach = blink ? 460 : u.range + (u.range > 100 ? 60 : 30);
  let target: Unit | null = null;
  let victims: Unit[] = [];
  if (offensive) {
    if (around) {
      victims = foes.filter((f) => aimable(f) && dist(u, f) <= (s.radius ?? 0));
      if (!victims.length) return false;
    } else if (s.volley) {
      victims = open.filter((f) => dist(u, f) <= reach).sort((a, b) => dist(u, a) - dist(u, b) || a.id - b.id).slice(0, s.volley);
      if (!victims.length) return false;
      target = victims[0];
    } else {
      target = pickTarget(u, s, open, reach);
      if (!target) return false;
      const at = target;
      victims = s.radius ? foes.filter((f) => aimable(f) && dist(f, at) <= s.radius!) : [at];
    }
  }
  const charmed = s.charm
    ? foes.filter((f) => aimable(f) && movable(f) && !f.thief && (f.charmUntil ?? 0) <= sim.tick).sort((a, b) => b.maxHp - a.maxHp || a.id - b.id).slice(0, s.charmN ?? 1)
    : [];
  // (Nobody to turn, or it would leave no one for them to fight.)
  if (s.charm && (!charmed.length || foes.filter((f) => aimable(f) && !f.structure).length < 2)) return false;
  const down = s.revive ? sim.units.find((x) => isMember(x) && !x.alive && !!x.defId) : undefined;
  if (s.revive && !down) return false;
  // (A challenge needs someone near enough to hear it.)
  if (s.taunt && !foes.some((f) => aimable(f) && !f.structure && dist(u, f) <= TAUNT_RANGE)) return false;

  // It happens.
  const rank = Math.max(1, Math.min(3, u.sigRank ?? 1));
  const k = SIG_POWER[rank] * (s.night && sim.time === 'night' ? s.night : 1);
  u.sigReadyAt = sim.tick + s.cd * TPS;
  u.cd = u.attackRate;
  sim.casts[u.key] = (sim.casts[u.key] ?? 0) + 1;
  sim.events.push({ t: 'shout', id: u.id, text: s.shout });
  once(sim, `sig-${u.id}`, `${u.name}: ${s.name}! ${s.text}`);

  // Out of the shadows, or out of the sky.
  if (blink && target) {
    const d = dist(u, target) || 1;
    if (d > 60) {
      u.x = target.x - ((target.x - u.x) / d) * 40;
      u.y = target.y - ((target.y - u.y) / d) * 40;
    }
  }
  const centre = around || !target ? u : target;
  sim.events.push({ t: 'spell', spell: `sig_${s.kind}`, x: centre.x, y: centre.y, r: s.radius ?? (offensive ? 46 : 70) });

  for (const f of victims) {
    if (s.pull && f !== target && movable(f)) {
      const d = dist(f, centre);
      if (d > 36) {
        f.x += ((centre.x - f.x) / d) * (d - 36) * 0.8;
        f.y += ((centre.y - f.y) / d) * (d - 36) * 0.8;
      }
    }
    if (s.dmg) {
      let m = s.dmg * k;
      if (s.vs && ((s.vs.family && f.family === s.vs.family) || (s.vs.big && f.big) || (s.vs.structure && (f.structure || f.family === 'Constructs')))) m *= s.vs.mult;
      const dealt = damage(sim, u, f, u.atk * m, false, { pierce: s.pierce ? 1 : 0 });
      if (s.dot && dealt > 0) setDot(sim, u, f, u.atk * s.dot * k, SIG_DOT_SEC, s.kind === 'dark' ? 'poison' : 'burn');
    }
    if (!f.alive) continue;
    // A small foe that is nearly done for is finished outright.
    if (s.execute && !f.big && movable(f) && pct(f) < s.execute) {
      wound(sim, u, f, f.hp + (f.shield ?? 0) + 1);
      continue;
    }
    if (f.structure) continue;
    if (s.slow) f.slowUntil = Math.max(f.slowUntil ?? 0, sim.tick + s.slow * TPS);
    if (s.root && !f.boss) f.rootUntil = Math.max(f.rootUntil ?? 0, sim.tick + s.root * TPS);
    // (Bosses shake a stun off twice as fast.)
    if (s.stun) f.stunUntil = Math.max(f.stunUntil ?? 0, sim.tick + Math.round(s.stun * (f.boss ? 0.5 : 1) * TPS));
    if (s.mark) f.markUntil = Math.max(f.markUntil ?? 0, sim.tick + s.mark * TPS);
  }
  for (const f of charmed) charm(sim, f, s.charm!);
  if (s.taunt) {
    for (const f of foes) {
      if (!aimable(f) || f.structure || dist(u, f) > TAUNT_RANGE || (f.charmUntil ?? 0) > sim.tick) continue;
      f.tauntBy = u.id;
      f.tauntUntil = sim.tick + s.taunt * TPS;
    }
  }

  // The party's side of it.
  const mine = friends.filter((f) => f.alive && !f.cart && !f.minion);
  const who = s.who === 'party' ? mine : [u];
  if (s.heal || s.healPct) {
    const to = s.healWho === 'weakest' ? [mine.reduce((a, b) => (pct(b) < pct(a) ? b : a), u)] : mine;
    for (const f of to) {
      const amt = Math.min(f.maxHp - f.hp, (s.heal ? u.heal * s.heal : 0) * k + (s.healPct ? f.maxHp * s.healPct * k : 0));
      f.hp += amt;
      if (amt >= 1) sim.events.push({ t: 'heal', x: f.x, y: f.y - 30, amount: Math.round(amt) });
      if (s.hot) {
        f.hotHps = (u.heal * s.hot * k) / SIG_HOT_SEC;
        f.hotUntil = sim.tick + SIG_HOT_SEC * TPS;
      }
    }
  }
  if (s.shield) for (const f of mine) f.shield = Math.max(f.shield ?? 0, u.maxHp * s.shield * k);
  if (s.guard) {
    for (const f of who) {
      f.guardMul = (f.guardUntil ?? 0) > sim.tick ? Math.min(f.guardMul ?? 1, s.guard) : s.guard;
      f.guardUntil = Math.max(f.guardUntil ?? 0, sim.tick + (s.guardSec ?? 5) * TPS);
    }
  }
  if (s.rally) for (const f of who) f.rallyUntil = Math.max(f.rallyUntil ?? 0, sim.tick + s.rally * TPS);
  if (s.haste) for (const f of who) f.hasteUntil = Math.max(f.hasteUntil ?? 0, sim.tick + s.haste * TPS);
  if (s.ward) {
    for (const f of who) {
      f.wardUntil = Math.max(f.wardUntil ?? 0, sim.tick + s.ward * TPS);
      f.hesitate = 0;
      f.fleeing = 0;
    }
  }
  if (s.summon) {
    const m = s.summon;
    for (let i = 0; i < m.n; i++) {
      const a = (i / m.n) * Math.PI * 2;
      const hp = u.maxHp * m.hp * k;
      sim.units.push({
        id: sim.nextId++, side: 'hero', key: `${u.key}:called`, name: m.label, sprite: m.sprite, role: 'brute', slot: -1, row: 'front', fx: 0, fy: 0,
        x: u.x + 46 + Math.cos(a) * 26, y: u.y + Math.sin(a) * 26, homeX: 0, homeY: 0,
        hp, maxHp: hp, atk: u.atk * m.atk * k, def: u.def * 0.6, heal: 0, range: 42, speed: 125, attackRate: 1.1, crit: 0.05, splash: 0,
        cd: 0, alive: true, targetId: null, group: -1, facing: 1, kills: 0, gold: 0, xp: 0, hesitate: 0, fleeing: 0,
        minion: true, ownerId: u.id, expiresAt: sim.tick + m.sec * TPS,
      });
    }
  }
  if (down && s.revive) {
    u.sigSpent = true;
    down.alive = true;
    down.fallen = false;
    down.hp = down.maxHp * Math.min(0.8, s.revive * k);
    sim.events.push({ t: 'heal', x: down.x, y: down.y - 30, amount: Math.round(down.hp) });
    sim.events.push({ t: 'shout', id: down.id, text: 'I heard you.' });
    log(sim, `${u.name} sang ${down.name} back onto their feet.`);
  }
  if (s.gold) {
    const coins = Math.round(s.gold * sim.region.tier * k);
    sim.gold += coins;
    sim.events.push({ t: 'loot', x: centre.x, y: centre.y - 20, gold: coins });
  }
  if (s.mana) sim.mana = Math.min(MANA_MAX, sim.mana + s.mana);
  return true;
}
