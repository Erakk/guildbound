// Founding a guild: the first thing a new Guildmaster sees (and what an empty save slot opens on).
// Pick a charter, give the guild a name, and decide whether it gets a world of its own or the classic map.
// Also: the guild's books (save slots, retiring a guild, the annals), shown in the Guild Hall.

import { CHARTERS, charterDef, NO_CHARTER, type CharterDef } from '../../core/data/charters';
import { CLASS_NAMES, HERO_BY_ID, TRIBE_NAMES } from '../../core/data/heroes';
import { ITEM_BY_ID } from '../../core/data/items';
import { worldFlipped } from '../../core/data/world';
import { activeSlot, annals, guildName, pendingLegacy, slotInfo, SLOTS } from '../../core/state';
import type { App } from '../app';
import { modal } from '../app';
import { h, setChildren } from '../dom';

const ROMAN = ['I', 'II', 'III'];

function charterCard(c: CharterDef, on: boolean, pick: () => void): HTMLElement {
  const r = c.recruit ? HERO_BY_ID[c.recruit] : null;
  return h(`div.panel.col.charter${on ? '.on' : ''}`, { onclick: pick, style: { gap: '6px', cursor: 'pointer' } },
    h('div.row', { style: { alignItems: 'baseline', gap: '8px' } },
      h('h3.grow', c.name), c.tribe ? h('span.dim', { style: { fontSize: '12px' } }, TRIBE_NAMES[c.tribe].toUpperCase()) : null),
    h('div.muted', { style: { fontStyle: 'italic', fontSize: '14px' } }, `“${c.motto}”`),
    ...c.boon.map((t) => h('div', { style: { fontSize: '14px', color: '#a8d878' } }, `+ ${t}`)),
    ...c.bane.map((t) => h('div', { style: { fontSize: '14px', color: '#e0907a' } }, `- ${t}`)),
    r ? h('div', { style: { fontSize: '14px', color: '#f1d27a' } }, `Joins the first five: ${r.name} ${r.title} (${CLASS_NAMES[r.heroClass]})`) : null);
}

/** The founding screen, over everything else. Calls `done` once the guild exists. */
export function foundingOverlay(app: App, done: () => void): HTMLElement {
  const root = h('div.founding');
  let charter = 'free';
  let classic = false;
  const name = h('input.name-input', { type: 'text', maxLength: 40, placeholder: 'The Greyford Guild' }) as HTMLInputElement;
  const render = () => {
    const left = pendingLegacy();
    const slot = activeSlot();
    const others = Array.from({ length: SLOTS }, (_, i) => slotInfo(i)).filter((o) => !o.empty && o.slot !== slot);
    setChildren(root, h('div.founding-in.col', { style: { gap: '16px' } },
      h('div.panel.parch.col', { style: { gap: '6px' } },
        h('div.section-title', { style: { color: '#7a5a2e' } }, `GREYFORD · THE GUILD'S BOOKS · PAGE ${ROMAN[slot] ?? slot + 1}`),
        h('h1', { style: { color: '#2b1f14' } }, 'Found your guild'),
        h('p.muted', 'A guild is founded under a charter: who stands behind it, what that gives, and what it costs. The charter is for the life of the guild. Another guild, on another page of the books, can swear another.')),
      left ? h('div.panel', { style: { borderColor: '#e2b84a' } }, h('b', `Left by ${left.from}: `),
        left.kind === 'item' ? `${ITEM_BY_ID[left.id]?.name ?? 'an heirloom'} will be in this guild's stores.` : `a young ${HERO_BY_ID[left.id]?.name ?? 'hero'} of the old hero's line will join this guild.`) : null,
      h('div.panel.col', { style: { gap: '8px' } },
        h('div.section-title', { style: { margin: '0' } }, 'THE GUILD\'S NAME'), name),
      h('div.section-title', { style: { margin: '0' } }, 'ITS CHARTER'),
      h('div.charters', CHARTERS.map((c) => charterCard(c, c.id === charter, () => { charter = c.id; render(); }))),
      h('div.panel.col', { style: { gap: '8px' } },
        h('div.section-title', { style: { margin: '0' } }, 'ITS WORLD'),
        h('div.row.wrap', { style: { gap: '8px' } },
          h(`button.btn.secondary.small${classic ? '' : '.on'}`, { onclick: () => { classic = false; render(); } }, `${classic ? '○' : '●'} A world of its own`),
          h(`button.btn.secondary.small${classic ? '.on' : ''}`, { onclick: () => { classic = true; render(); } }, `${classic ? '●' : '○'} The classic map`)),
        h('span.dim', { style: { fontSize: '13px' } }, classic
          ? 'The Frontier Marches as first drawn: the same map as every guild before this one.'
          : 'The land near town is the same for every guild. Further out, other monsters have moved into the old places, the far Marches are different lands altogether, and north and south may have changed places.')),
      h('div.row', { style: { gap: '12px', alignItems: 'center' } },
        h('button.btn', { onclick: () => {
          app.game.found({ charter, name: name.value, classicWorld: classic });
          root.remove();
          done();
        } }, 'Found the guild'),
        h('span.muted.found-line', `${charterDef(charter).name}${name.value.trim() ? ` · ${name.value.trim()}` : ''}`)),
      // Other pages of the books that hold a guild: a way back without founding anything.
      others.length ? h('div.row.wrap', { style: { gap: '8px', alignItems: 'center', borderTop: '1px solid #4a3626', paddingTop: '12px' } },
        h('span.muted', 'Or go back to'),
        ...others.map((o) => h('button.btn.secondary.small', { onclick: () => {
          root.remove();
          app.game.switchSlot(o.slot);
          done();
        } }, `${o.name} (page ${ROMAN[o.slot]})`))) : null,
    ));
  };
  // Typing a name shouldn't rebuild the screen (and lose the cursor): only the line by the button changes.
  name.addEventListener('input', () => {
    const line = root.querySelector('.founding-in .found-line');
    if (line) line.textContent = `${charterDef(charter).name}${name.value.trim() ? ` · ${name.value.trim()}` : ''}`;
  });
  render();
  document.body.appendChild(root);
  return root;
}

/** The Guild Hall's panel for the guild itself: its charter and world, the other pages of the books, and the annals. */
export function guildBooks(app: App): HTMLElement {
  const g = app.game;
  const s = g.state;
  const c = charterDef(s.charter);
  const cur = activeSlot();
  const fmtDate = (ms: number) => (ms ? new Date(ms).toLocaleDateString() : '');
  const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
  const tally = (x: { trips: number; explored: number; heroes: number }, sep: string) => [count(x.trips, 'trip'), count(x.explored, 'area'), count(x.heroes, 'hero', 'heroes')].join(sep);
  // (For a while a guild without a charter was written into the annals under the guild's default name.)
  const charterOf = (name: string) => (name === 'The Greyford Guild' ? NO_CHARTER : name);
  const world = !s.worldSeed ? 'the classic map' : `a world of its own (no. ${s.worldSeed.toString(36).toUpperCase()}${worldFlipped(s.worldSeed) ? ', north and south changed places' : ''})`;
  const rows = Array.from({ length: SLOTS }, (_, i) => {
    const info = slotInfo(i);
    const playing = i === cur;
    return h('div.row', { style: { alignItems: 'center', gap: '8px', borderTop: '1px solid #3b2a1c', paddingTop: '6px' } },
      h('div.grow', h('b', `Page ${ROMAN[i]}: `), info.empty ? h('span.dim', 'empty') : h('span', `${info.name}`),
        info.empty ? null : h('div.dim', { style: { fontSize: '12px' } }, `${info.charter} · ${tally(info, ' · ')}${playing ? '' : ` · last played ${fmtDate(info.lastSeen)}`}`)),
      playing ? h('span', { style: { color: '#f1d27a', fontSize: '13px' } }, 'playing now')
        : h('button.btn.small', { onclick: () => { g.switchSlot(i); app.go('town'); } }, info.empty ? 'Found a guild here' : 'Play'),
      !playing && !info.empty ? h('button.btn.secondary.small', { onclick: () => { if (confirm(`Delete ${info.name} for good? It leaves nothing behind. (To leave something to another guild, play it and retire it.)`)) g.deleteSlot(i); } }, 'Delete') : null);
  });
  const past = annals();
  return h('div.panel.col', { style: { gap: '8px' } },
    h('div.section-title', { style: { margin: '0' } }, 'THE GUILD\'S BOOKS'),
    h('div', h('b', guildName(s)), h('span.muted', ` · ${c.name}${c.motto ? ` · “${c.motto}”` : ''}`)),
    c.boon.length || c.bane.length ? h('div.col', { style: { gap: '2px', fontSize: '13px' } },
      ...c.boon.map((t) => h('span', { style: { color: '#a8d878' } }, `+ ${t}`)), ...c.bane.map((t) => h('span', { style: { color: '#e0907a' } }, `- ${t}`))) : null,
    h('div.dim', { style: { fontSize: '13px' } }, `Its world: ${world}.${s.heir ? ` Left to it by ${s.heir.from}: ${s.heir.kind === 'item' ? ITEM_BY_ID[s.heir.id]?.name ?? 'an heirloom' : `${HERO_BY_ID[s.heir.id]?.name ?? 'a hero'}'s line`}.` : ''}`),
    ...rows,
    h('div.row', { style: { gap: '8px', marginTop: '4px' } },
      h('button.btn.secondary.small', { onclick: () => retireDialog(app) }, 'Retire this guild…')),
    past.length ? h('div.col', { style: { gap: '2px', fontSize: '13px', borderTop: '1px solid #3b2a1c', paddingTop: '6px' } },
      h('b', 'The annals'),
      ...past.slice().reverse().slice(0, 8).map((a) => h('span.dim', `${a.name} (${charterOf(a.charter)}): ${tally(a, ', ')}. Retired ${fmtDate(a.retired)}${a.left ? `, leaving ${a.left}` : ''}.`))) : null);
}

/** Retiring: what it means, and the one thing the guild leaves to the next one founded. */
function retireDialog(app: App) {
  const s = app.game.state;
  let left: { kind: 'item' | 'hero'; id: string } | undefined;
  const box = h('div.panel.col', { style: { gap: '12px' } });
  const itemIds = [...new Set(s.items.map((i) => i.defId))].filter((id) => ITEM_BY_ID[id]).sort((a, b) => ITEM_BY_ID[b].tier - ITEM_BY_ID[a].tier || ITEM_BY_ID[a].name.localeCompare(ITEM_BY_ID[b].name));
  const heroIds = [...s.roster].sort((a, b) => b.stars - a.stars || b.level - a.level).map((x) => x.defId);
  const opt = (label: string, sub: string, v: typeof left) => {
    const on = left?.kind === v?.kind && left?.id === v?.id;
    return h(`button.btn.secondary.small${on ? '.on' : ''}`, { style: { textAlign: 'left' }, onclick: () => { left = v; render(); } }, `${on ? '● ' : '○ '}${label}`, sub ? h('span.dim', ` ${sub}`) : null);
  };
  const render = () => setChildren(box,
    h('h2', `Retire ${guildName(s)}?`),
    h('p', 'The guild closes its doors. Its heroes, town and map are gone, and its page in the books is empty again. It gets a line in the annals.'),
    h('p.muted', 'It may leave one thing to the next guild founded, on any page: a piece of gear from its stores, or one hero whose line carries on (the new guild gets a young namesake: the same card, untrained).'),
    h('div.col', { style: { gap: '4px', maxHeight: '300px', overflow: 'auto' } },
      opt('Nothing', '', undefined),
      ...itemIds.map((id) => opt(ITEM_BY_ID[id].name, `gear${ITEM_BY_ID[id].named ? ', named' : ''}`, { kind: 'item', id })),
      ...heroIds.map((id) => opt(`${HERO_BY_ID[id].name} ${HERO_BY_ID[id].title}`, `${HERO_BY_ID[id].rarity} ${CLASS_NAMES[HERO_BY_ID[id].heroClass]}`, { kind: 'hero', id }))),
    h('div.row', { style: { gap: '8px' } },
      h('button.btn', { onclick: () => { close(); app.game.retire(left); app.go('town'); } }, 'Retire the guild'),
      h('button.btn.secondary', { onclick: () => close() }, 'Keep playing')));
  const close = modal(box);
  render();
}
