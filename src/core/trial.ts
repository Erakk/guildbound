// The Guild Games: one trial a week, the same for a whole week, one attempt.
//
// Every week the Games name a place, a rule about who may go, and a strength every entrant is brought to
// (the same level and stars for everyone, no gear). So it isn't won by the strongest roster but by the best
// five for that place under that rule: traits, signatures and class edges are all there is to choose with.
// The trial is fought at once, by the heroes alone (the Captain decides everything), and scored. A medal
// pays a small prize; the score goes in the guild's record, to beat next time the place or the rule returns.
//
// Entering costs nothing and risks nothing: nobody is wounded, nothing is lost, and the heroes stay home.

import { HERO_BY_ID } from './data/heroes';
import { REGIONS } from './data/world';
import { Rng } from './rng';
import { buildReport, createSim, runUntil } from './sim/expedition';
import type { ExpeditionReport, GameState, HeroInstance, Orders, Row } from './types';

export const WEEK_MS = 7 * 24 * 3600 * 1000;

export function weekOf(now: number): number {
  return Math.floor(now / WEEK_MS);
}

export interface TrialRule {
  id: string;
  name: string;
  text: string;
  /** How many go (five unless the rule says otherwise). */
  size?: number;
  /** Everyone stands in the back row. */
  allBack?: boolean;
  /** May this hero enter at all? */
  allows?: (h: HeroInstance) => boolean;
  /** Is this five (or four) allowed together? A reason if not. */
  party?: (hs: HeroInstance[]) => string | null;
}

const d = (h: HeroInstance) => HERO_BY_ID[h.defId];

export const TRIAL_RULES: TrialRule[] = [
  { id: 'commons', name: 'The Common Cup', text: 'Only Common heroes may enter.', allows: (h) => d(h).rarity === 'common' },
  { id: 'nohealer', name: 'No Mercy', text: 'No Clerics and no Paladins.', allows: (h) => d(h).heroClass !== 'cleric' && d(h).heroClass !== 'paladin' },
  { id: 'noline', name: 'Nobody Holds the Line', text: 'No Warriors, Paladins or Dragonslayers.', allows: (h) => !['warrior', 'paladin', 'dragonslayer'].includes(d(h).heroClass) },
  { id: 'four', name: 'Short-handed', text: 'Four heroes, not five.', size: 4 },
  { id: 'oneofeach', name: 'One of Each', text: 'No two heroes of the same class.',
    party: (hs) => (new Set(hs.map((h) => d(h).heroClass)).size === hs.length ? null : 'Two of them share a class.') },
  { id: 'kin', name: 'Kinsfolk', text: 'At least three heroes of one tribe.',
    party: (hs) => (hs.some((h) => hs.filter((x) => d(x).tribe === d(h).tribe).length >= 3) ? null : 'No three of them are of one tribe.') },
  { id: 'strangers', name: 'Five Strangers', text: 'No two heroes of the same tribe.',
    party: (hs) => (new Set(hs.map((h) => d(h).tribe)).size === hs.length ? null : 'Two of them share a tribe.') },
  { id: 'back', name: 'From Afar', text: 'Everyone stands in the back row.', allBack: true },
];

export interface TrialDef {
  week: number;
  regionId: string;
  rule: TrialRule;
  seed: number;
  /** Every entrant fights at this level, with this many stars and no gear. */
  level: number;
  stars: number;
  size: number;
}

/** Entrants' level by the place's danger tier: a fair fight, not a safe one. */
const TRIAL_LEVEL = [0, 2, 4, 8, 15];
export const TRIAL_STARS = 3;
/** The Games open once the guild has a real choice of who to send. */
export const TRIAL_ROSTER = 7;

/** Places the Games are held: the hand-made areas of rings 1-3 that any party can walk into, tiers 2-4. */
function trialPlaces() {
  return REGIONS.filter((r) => !r.id.startsWith('far_') && !r.siege && !r.requires && !r.skull && r.tier >= 2 && r.tier <= 4);
}

/** The week's trial. The same week always names the same place and rule. */
export function trialOf(week: number): TrialDef {
  const rng = new Rng(((week * 2654435761) >>> 0) % 2147483646 + 1);
  const places = trialPlaces();
  const region = places[rng.int(0, places.length - 1)];
  const rule = TRIAL_RULES[rng.int(0, TRIAL_RULES.length - 1)];
  return { week, regionId: region.id, rule, seed: rng.int(1, 2147483646), level: TRIAL_LEVEL[region.tier] ?? 8, stars: TRIAL_STARS, size: rule.size ?? 5 };
}

export function trialOpen(s: GameState): boolean {
  return s.tutorial.done && s.roster.length >= TRIAL_ROSTER;
}

/** This week's attempt, if it has been made. */
export function trialDone(s: GameState, week: number) {
  return (s.trials ?? []).find((t) => t.week === week) ?? null;
}

/** Why these heroes can't enter this trial, or null if they can. */
export function trialBlock(s: GameState, t: TrialDef, uids: string[]): string | null {
  if (!trialOpen(s)) return `The Games open to guilds with ${TRIAL_ROSTER} heroes or more.`;
  if (trialDone(s, t.week)) return 'The guild has had its attempt this week.';
  const hs = uids.map((u) => s.roster.find((h) => h.uid === u)).filter((h): h is HeroInstance => !!h);
  if (hs.length !== uids.length || new Set(uids).size !== uids.length) return 'Pick heroes of the guild, each once.';
  if (hs.length !== t.size) return `Pick ${t.size} heroes (${hs.length} picked).`;
  const barred = hs.find((h) => t.rule.allows && !t.rule.allows(h));
  if (barred) return `${d(barred).name} may not enter: ${t.rule.text}`;
  return t.rule.party?.(hs) ?? null;
}

export type Medal = 'none' | 'bronze' | 'silver' | 'gold';
export const MEDAL_TEXT: Record<Medal, string> = {
  none: 'No medal: the party turned back.',
  bronze: 'Bronze: the party came home.',
  silver: 'Silver: home with nobody knocked out.',
  gold: 'Gold: every monster group beaten, and nobody knocked out.',
};
export const MEDAL_PRIZE: Record<Medal, string> = {
  none: 'nothing', bronze: '2 Recruit Pack pieces', silver: 'a Recruit Pack', gold: 'a Recruit Pack and 3 Veteran Pack pieces',
};

export function medalOf(r: ExpeditionReport): Medal {
  if (r.outcome !== 'returned') return 'none';
  const clean = Object.values(r.heroHpPct).every((p) => p > 0);
  if (!clean) return 'bronze';
  return r.groupsTotal > 0 && r.groupsCleared >= r.groupsTotal ? 'gold' : 'silver';
}

/** The score: what the party did out there, in one number. */
export function trialScore(r: ExpeditionReport): number {
  const standing = Object.values(r.heroHpPct).filter((p) => p > 0).length;
  const health = Object.values(r.heroHpPct).reduce((a, p) => a + p, 0);
  return Math.round(r.gold + r.enemiesDefeated * 10 + standing * 100 + health + (r.outcome === 'returned' ? 200 : 0)
    + (r.groupsTotal > 0 && r.groupsCleared >= r.groupsTotal ? 300 : 0));
}

const FRONT = new Set(['warrior', 'paladin', 'dragonslayer', 'rogue']);
const ORDERS: Orders = { focus: 'explore', stance: 'balanced', retreatAtPct: 25 };

/** How the trial would go for these heroes: fought at once, everyone brought to the trial's strength. */
export function fightTrial(s: GameState, t: TrialDef, uids: string[]): ExpeditionReport {
  const hs = uids.map((u) => s.roster.find((h) => h.uid === u)!);
  const party = hs.map((h) => ({
    hero: { ...h, level: t.level, stars: Math.min(t.stars, 6), awakened: 0, gear: {}, xp: 0 },
    row: (t.rule.allBack ? 'back' : FRONT.has(d(h).heroClass) ? 'front' : 'back') as Row,
    items: [],
  }));
  // The strongest leads (ties: the first picked).
  const sim = createSim({ regionId: t.regionId, party, orders: ORDERS, seed: t.seed, captain: uids[0], time: 'day', season: 'summer' });
  return buildReport(runUntil(sim, []));
}

export interface TrialResult { week: number; regionId: string; rule: string; score: number; medal: Medal; heroes: string[] }

/** Enters the week's trial: fights it, records the result and pays the prize. Returns the report and the result. */
export function enterTrial(s: GameState, t: TrialDef, uids: string[]): { report: ExpeditionReport; result: TrialResult } | null {
  if (trialBlock(s, t, uids)) return null;
  const report = fightTrial(s, t, uids);
  const medal = medalOf(report);
  const result: TrialResult = { week: t.week, regionId: t.regionId, rule: t.rule.id, score: trialScore(report), medal, heroes: uids.map((u) => s.roster.find((h) => h.uid === u)!.defId) };
  s.trials = [...(s.trials ?? []), result].slice(-30);
  if (medal === 'bronze') s.pieces.recruit += 2;
  if (medal === 'silver' || medal === 'gold') s.packs.recruit += 1;
  if (medal === 'gold') s.pieces.veteran += 3;
  return { report, result };
}

/** The guild's best score so far in this place, and under this rule (earlier weeks only). */
export function trialBests(s: GameState, t: TrialDef): { place: number | null; rule: number | null; ever: number | null } {
  const past = (s.trials ?? []).filter((x) => x.week !== t.week);
  const best = (xs: TrialResult[]) => (xs.length ? Math.max(...xs.map((x) => x.score)) : null);
  return { place: best(past.filter((x) => x.regionId === t.regionId)), rule: best(past.filter((x) => x.rule === t.rule.id)), ever: best(past) };
}
