// Materials on screen. Every place that shows a material goes through here, so it is the same drawn icon
// (art/materials) everywhere, with the material's name as its tooltip.

import { materialIcon } from '../art/materials';
import { MATERIAL_NAMES } from '../core/data/buildings';
import type { Material } from '../core/types';
import { h } from './dom';

/** A material's icon, `size` pixels square. Hovering it gives the name (or `title`). */
export function matIcon(m: Material, size = 16, title: string = MATERIAL_NAMES[m]): HTMLElement {
  return h('span.mat-ico', { title, role: 'img', 'aria-label': MATERIAL_NAMES[m], html: materialIcon(m, size) });
}

/**
 * The icon and an amount: "[logs] 20 wood", or just "[logs] 20" where space is short (`name: false`; the
 * tooltip still names it). `note` follows the amount, like "(have 5)"; `title` replaces the tooltip.
 */
export function matAmount(m: Material, n: number | string, opts: { size?: number; name?: boolean; note?: string; title?: string } = {}): HTMLElement {
  const title = opts.title ?? MATERIAL_NAMES[m];
  const text = `${n}${opts.name === false ? '' : ` ${MATERIAL_NAMES[m].toLowerCase()}`}${opts.note ? ` ${opts.note}` : ''}`;
  const icon = matIcon(m, opts.size ?? 16, title);
  // Beside its written name the picture adds nothing for a screen reader.
  if (opts.name !== false) for (const a of ['role', 'aria-label']) icon.removeAttribute(a);
  return h('span.mat-n', { title }, icon, text);
}

/** A list of materials and amounts as "[logs] 15 wood, [blocks] 3 stone": nodes to drop into a line of text. */
export function matList(entries: [Material, number][], size = 16): (HTMLElement | string)[] {
  return entries.flatMap(([m, n], i) => (i ? [', ', matAmount(m, n, { size })] : [matAmount(m, n, { size })]));
}
