// The Guild Games in the Guild Hall: this week's trial, picking who enters, the result, and the record.

import { HERO_BY_ID } from '../../core/data/heroes';
import { REGION_BY_ID } from '../../core/data/world';
import { areaBriefing, ROLE_INFO } from '../../core/briefing';
import { MEDAL_PRIZE, MEDAL_TEXT, TRIAL_RULES, trialBests, trialBlock, trialDone, trialOf, weekOf, WEEK_MS, type TrialDef, type TrialResult } from '../../core/trial';
import type { ExpeditionReport } from '../../core/types';
import type { App } from '../app';
import { modal } from '../app';
import { heroCard } from '../card';
import { fmtTime, h, setChildren } from '../dom';

const MEDAL_COLOR = { none: '#a8977a', bronze: '#c98a52', silver: '#d8d8e0', gold: '#f1d27a' } as const;
const ruleName = (id: string) => TRIAL_RULES.find((r) => r.id === id)?.name ?? id;

/** The Games' panel: what this week asks, and the guild's attempt or the way in. */
export function gamesPanel(app: App): HTMLElement {
  const s = app.game.state;
  const now = app.game.now();
  const t = trialOf(weekOf(now));
  const region = REGION_BY_ID[t.regionId];
  const done = trialDone(s, t.week);
  const bests = trialBests(s, t);
  const left = (t.week + 1) * WEEK_MS - now;
  const past = (s.trials ?? []).filter((x) => x.week !== t.week).slice(-5).reverse();
  return h('div.panel.col', { style: { gap: '8px' } },
    h('div.row', { style: { alignItems: 'baseline' } }, h('div.section-title.grow', { style: { margin: '0' } }, 'THE GUILD GAMES · THIS WEEK'),
      h('span.dim', { style: { fontSize: '13px' } }, `a new trial in ${left > 86_400_000 ? `${Math.ceil(left / 86_400_000)} days` : fmtTime(left / 1000)}`)),
    h('div', h('b', `${t.rule.name} at ${region.name}. `), h('span.muted', `${t.rule.text} Everyone who enters fights at level ${t.level} with ${t.stars} stars and no gear, so it is the five you pick that counts. One attempt; nothing is risked.`)),
    done
      ? h('div', h('b', { style: { color: MEDAL_COLOR[done.medal] } }, `${done.medal === 'none' ? 'No medal' : done.medal[0].toUpperCase() + done.medal.slice(1)} · ${done.score} points. `),
        h('span.muted', `Entered: ${done.heroes.map((id) => HERO_BY_ID[id]?.name ?? id).join(', ')}.`))
      : h('div', h('button.btn', { onclick: () => entryModal(app, t) }, `Choose your ${t.size === 4 ? 'four' : 'five'}`)),
    bests.ever !== null ? h('div.dim', { style: { fontSize: '13px' } },
      `The guild's best: ${bests.ever} points${bests.place !== null ? ` · here ${bests.place}` : ''}${bests.rule !== null ? ` · under this rule ${bests.rule}` : ''}.`) : null,
    past.length ? h('div.col', { style: { gap: '2px', fontSize: '13px', borderTop: '1px solid #3b2a1c', paddingTop: '6px' } },
      ...past.map((x) => h('span.dim', `${ruleName(x.rule)} at ${REGION_BY_ID[x.regionId]?.name ?? x.regionId}: `, h('span', { style: { color: MEDAL_COLOR[x.medal] } }, x.medal === 'none' ? 'no medal' : x.medal), `, ${x.score} points`))) : null);
}

/** Picking who enters. */
function entryModal(app: App, t: TrialDef) {
  const game = app.game;
  const picked: string[] = [];
  const box = h('div.panel.col', { style: { gap: '12px' } });
  const close = modal(box);
  const region = REGION_BY_ID[t.regionId];
  const render = () => {
    const s = game.state;
    const block = trialBlock(s, t, picked);
    const heroes = picked.map((u) => s.roster.find((x) => x.uid === u)!).filter(Boolean);
    const b = areaBriefing(region, heroes);
    setChildren(box,
      h('h2', `${t.rule.name} at ${region.name}`),
      h('p.muted', `${t.rule.text} Pick ${t.size}. Everyone fights at level ${t.level} with ${t.stars} stars and no gear; the first one picked leads. The trial is fought at once, and the heroes stay home.`),
      b.threats.length ? h('div.dim', { style: { fontSize: '13px' } }, 'Out there: ' + b.threats.map((x) => `${ROLE_INFO[x.role].name.toLowerCase()} ${Math.round(x.share * 100)}%${x.answers.length ? ` (${x.answers.join(', ')})` : ''}`).join(' · ')) : null,
      // (The padding keeps the first row's ribbons, which stand above their cards, inside the scrolling box.)
      h('div.grid-cards', { style: { maxHeight: '420px', overflow: 'auto', paddingTop: '12px' } }, [...s.roster].sort((x, y) => HERO_BY_ID[x.defId].name.localeCompare(HERO_BY_ID[y.defId].name)).map((x) => {
        const barred = !!t.rule.allows && !t.rule.allows(x);
        const on = picked.includes(x.uid);
        return heroCard(x, { small: true, dim: barred || (!on && picked.length >= t.size), ribbon: on ? { text: picked[0] === x.uid ? 'Leads' : 'Entered', kind: 'up' } : undefined,
          onClick: () => {
            if (barred) return;
            if (on) picked.splice(picked.indexOf(x.uid), 1);
            else if (picked.length < t.size) picked.push(x.uid);
            render();
          } });
      })),
      h('div.row', { style: { gap: '10px', alignItems: 'center' } },
        h('button.btn', { disabled: !!block, onclick: () => {
          const out = game.enterTrial(picked);
          if (!out) return;
          close();
          resultModal(app, t, out.report, out.result);
        } }, 'Enter the trial'),
        h('button.btn.secondary', { onclick: () => close() }, 'Not yet'),
        block ? h('span', { style: { color: '#e0b04a', fontSize: '14px' } }, block) : null));
  };
  render();
}

/** How it went. */
function resultModal(app: App, t: TrialDef, r: ExpeditionReport, res: TrialResult) {
  const region = REGION_BY_ID[t.regionId];
  const box = h('div.panel.parch.col', { style: { gap: '10px' } });
  const close = modal(box);
  const names = Object.entries(r.heroHpPct).map(([uid, p]) => `${HERO_BY_ID[app.game.state.roster.find((x) => x.uid === uid)?.defId ?? '']?.name ?? '?'} ${p}%`);
  setChildren(box,
    h('div.section-title', { style: { color: '#7a5a2e' } }, `THE GUILD GAMES · ${t.rule.name.toUpperCase()}`),
    h('h2', { style: { color: '#2b1f14' } }, `${r.outcome === 'returned' ? 'Back from' : 'Turned back at'} ${region.name}`),
    h('div.stat-tiles',
      h('div', h('b', res.score), h('span', 'Points')),
      h('div', h('b', res.medal === 'none' ? 'None' : res.medal[0].toUpperCase() + res.medal.slice(1)), h('span', 'Medal')),
      h('div', h('b', r.enemiesDefeated), h('span', 'Foes defeated')),
      h('div', h('b', `${r.groupsCleared} / ${r.groupsTotal}`), h('span', 'Groups beaten'))),
    h('p', { style: { color: '#2b1f14' } }, h('b', MEDAL_TEXT[res.medal]), ` The prize: ${MEDAL_PRIZE[res.medal]}.`),
    h('p.muted', names.join(' · ')),
    h('div.col', { style: { gap: '2px', fontSize: '14px', maxHeight: '260px', overflow: 'auto', color: '#3a2a1a' } }, r.chronicle.map((l) => h('span', l))),
    h('div', h('button.btn', { onclick: () => close() }, 'Close')));
}
