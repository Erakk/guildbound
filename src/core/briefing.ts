// Class edges, and the briefing the Map gives for an area.
//
// Every class is at its best against one kind of enemy: a Mage against swarms, a Rogue against whoever
// stands at the back, a Warrior against brutes. The edges are small (they were measured and trimmed: they
// stack on traits and signatures, and a tank's edge counts for a lot), but an area's monsters are known
// before the party leaves, so who goes where is a decision and not just a sum. The briefing lists what
// an area is mostly made of and who in the party has the edge on it.
//
// The fight code reads CLASS_EDGE (sim/expedition.ts); the Map reads areaBriefing.

import { HERO_BY_ID } from './data/heroes';
import { TRAITS } from './data/traits';
import { ENEMY_BY_ID } from './data/world';
import type { EnemyRole, HeroClass, HeroInstance, RegionDef } from './types';

export interface ClassEdge {
  roles: EnemyRole[];
  /** `dmg`: the hero hits them harder. `guard`: the hero takes less from them. `ward`: the whole party takes less from them while the hero stands. */
  kind: 'dmg' | 'guard' | 'ward';
  mult: number;
  text: string;
}

export const CLASS_EDGE: Partial<Record<HeroClass, ClassEdge>> = {
  warrior: { roles: ['brute'], kind: 'guard', mult: 0.9, text: 'Stands up to brutes: takes 10% less damage from them.' },
  paladin: { roles: ['brute'], kind: 'guard', mult: 0.9, text: 'Stands up to brutes: takes 10% less damage from them.' },
  ranger: { roles: ['beast', 'skirmisher'], kind: 'dmg', mult: 1.15, text: 'Picks off fast movers: +15% damage to beasts and skirmishers.' },
  beastmaster: { roles: ['beast'], kind: 'dmg', mult: 1.15, text: 'Knows animals: +15% damage to beasts.' },
  rogue: { roles: ['archer', 'caster', 'healer'], kind: 'dmg', mult: 1.15, text: 'Gets at the back line: +15% damage to archers, casters and healers.' },
  mage: { roles: ['swarm'], kind: 'dmg', mult: 1.15, text: 'Burns through swarms: +15% damage to them.' },
  necromancer: { roles: ['brute'], kind: 'dmg', mult: 1.15, text: 'Rot gets under thick hide: +15% damage to brutes.' },
  cleric: { roles: ['caster'], kind: 'ward', mult: 0.92, text: 'Wards against magic: the party takes 8% less damage from casters.' },
  bard: { roles: ['archer'], kind: 'ward', mult: 0.92, text: 'A marching tune keeps heads down: the party takes 8% less damage from archers.' },
  // (Dragonslayers have theirs in the class already: big monsters and dragonkin.)
};

/** What each kind of enemy is like, for the briefing. */
export const ROLE_INFO: Record<EnemyRole, { name: string; text: string; want: string }> = {
  swarm: { name: 'Swarms', text: 'many weak foes at once', want: 'a Mage' },
  brute: { name: 'Brutes', text: 'slow, heavy hitters', want: 'a Warrior or Paladin up front, or a Necromancer' },
  archer: { name: 'Archers', text: 'they shoot whoever is most hurt', want: 'a Rogue or a Bard' },
  caster: { name: 'Casters', text: 'magic from the back', want: 'a Rogue or a Cleric' },
  healer: { name: 'Healers', text: 'they keep the others on their feet', want: 'a Rogue' },
  beast: { name: 'Beasts', text: 'fast, and straight for the front row', want: 'a Ranger or Beastmaster' },
  skirmisher: { name: 'Skirmishers', text: 'quick and hard to pin down', want: 'a Ranger' },
};

export interface ThreatLine {
  role: EnemyRole;
  /** Share of the area's monsters (0-1). */
  share: number;
  /** Party members with the edge on them (hero names). */
  answers: string[];
}

export interface Briefing {
  /** The kinds of enemy that make up most of the area, most common first. */
  threats: ThreatLine[];
  /** Heroes with a grudge against a family that lives here ("Brannoc hates goblins"). */
  grudges: string[];
  /** Big monsters live here, and who in the party is made for them. */
  big: boolean;
  bigAnswers: string[];
  /** How many of the threats the party has an edge on. */
  covered: number;
}

/** A kind of enemy has to be at least this much of an area to be worth a line. */
const WORTH_A_LINE = 0.12;

/** What an area is mostly made of, and who in this party has the edge on it. */
export function areaBriefing(region: RegionDef, party: HeroInstance[]): Briefing {
  const total = region.enemyPool.reduce((a, e) => a + e.weight, 0) || 1;
  const byRole = new Map<EnemyRole, number>();
  for (const e of region.enemyPool) {
    const role = ENEMY_BY_ID[e.id]?.role;
    if (role) byRole.set(role, (byRole.get(role) ?? 0) + e.weight / total);
  }
  const defs = party.map((h) => HERO_BY_ID[h.defId]).filter(Boolean);
  const threats = [...byRole]
    .filter(([, share]) => share >= WORTH_A_LINE)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([role, share]) => ({ role, share, answers: defs.filter((d) => CLASS_EDGE[d.heroClass]?.roles.includes(role)).map((d) => d.name) }));
  const families = new Set(region.enemyPool.map((e) => ENEMY_BY_ID[e.id]?.family));
  const grudges = defs.filter((d) => d.grudge && families.has(d.grudge)).map((d) => `${d.name} hates ${d.grudge!.toLowerCase()}`);
  const big = region.enemyPool.some((e) => (ENEMY_BY_ID[e.id]?.hp ?? 0) >= 100) || !!region.boss;
  const bigAnswers = defs.filter((d) => d.heroClass === 'dragonslayer' || TRAITS[d.id]?.vsBig).map((d) => d.name);
  return { threats, grudges, big, bigAnswers, covered: threats.filter((t) => t.answers.length).length };
}
