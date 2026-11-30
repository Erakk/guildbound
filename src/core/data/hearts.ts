// Hearts. Every trail goes somewhere: at its far end is the area's heart, a named place with a keeper,
// its guards and the best of the area's loot. What the heart is follows from who holds the land (the
// family of monsters that makes up most of the area), so the guild knows where a trip is headed before
// the party leaves.
//
// Not every trip has one. The meadows outside town are a plain walk; a siege ends at its fortress; a lord's
// lair is its own heart; and a party sent after a site the scouts found goes for that instead.

import { ENEMY_BY_ID } from './world';
import type { RegionDef } from '../types';

/** Which picture stands at the end of the trail. */
export type HeartArt = 'den' | 'hall' | 'crypt' | 'stones' | 'pool';

export interface HeartDef {
  /** The place ("the Great Den"), and who keeps it ("the Pack Mother"). */
  place: string;
  keeper: string;
  art: HeartArt;
  /** What the party sees from its door: "The door of the Great Den: <door>." */
  door: string;
  /** Told when the keeper falls. */
  taken: string;
}

const BY_FAMILY: Record<string, HeartDef> = {
  Goblins: { place: 'the Chief\'s Hall', keeper: 'the Goblin Chief', art: 'hall', door: 'a stockade of sharpened stakes, with drums going behind it', taken: 'The drums stopped. It would be a good while before they were heard on the road again.' },
  Bandits: { place: 'the Robbers\' Roost', keeper: 'the Robber Chief', art: 'hall', door: 'a gate made of stolen cartwheels, and a lookout whistling the alarm', taken: 'The roost stood empty, and the roads were safer for it.' },
  Beasts: { place: 'the Great Den', keeper: 'the Pack Mother', art: 'den', door: 'a cave mouth ringed with gnawed bones', taken: 'The den lay quiet. The flocks would sleep easier.' },
  Undead: { place: 'the Sunken Crypt', keeper: 'the Crypt Warden', art: 'crypt', door: 'a crypt door standing open on the dark', taken: 'The crypt door was shut again, and wedged shut.' },
  'Sea and reef': { place: 'the Tide Cave', keeper: 'the Old Shell', art: 'den', door: 'a sea cave booming with the tide', taken: 'The cave gave up what the tide had hoarded.' },
  'Swamp horrors': { place: 'the Black Pool', keeper: 'the Thing in the Pool', art: 'pool', door: 'still black water, and something moving under it', taken: 'The pool went still, and for once it was only water.' },
  'Trolls and giants': { place: 'the Giant\'s Larder', keeper: 'the Larder-Keeper', art: 'den', door: 'a cave hung with cooking pots the size of carts', taken: 'Nothing in the larder would be eaten now.' },
  Cultists: { place: 'the Hidden Altar', keeper: 'the High Chanter', art: 'stones', door: 'a ring of black stones, and chanting that stopped when the party came in sight', taken: 'The altar was cast down and the chanting ended.' },
  Dragonkin: { place: 'the Brood Nest', keeper: 'the Brood Guardian', art: 'den', door: 'a scorched hollow full of cracked shells', taken: 'The nest was cold. Whatever had hatched here would not come back to it.' },
  'Fire and ash': { place: 'the Ember Pit', keeper: 'the Pit-Tender', art: 'pool', door: 'a pit glowing like a forge', taken: 'The pit dimmed to a sullen red and stayed that way.' },
  Frost: { place: 'the Ice Hollow', keeper: 'the Hollow\'s Hunter', art: 'den', door: 'a hollow of blue ice with breath hanging in it', taken: 'The hollow was only cold now, and empty.' },
  'Spirits and fae': { place: 'the Whispering Ring', keeper: 'the Voice of the Ring', art: 'stones', door: 'a ring of stones where the air shimmered', taken: 'The whispering stopped, and the stones were only stones.' },
  Constructs: { place: 'the Buried Workshop', keeper: 'the First-Made', art: 'crypt', door: 'a bronze door half sunk in the earth', taken: 'The workshop fell silent, every wheel in it stopped.' },
};

const GENERIC: HeartDef = { place: 'the Lair', keeper: 'the Lair\'s Keeper', art: 'den', door: 'a dark opening, and the smell of something that lives there', taken: 'The lair was empty at last.' };

/** The family that holds an area: the one that makes up most of its monsters. */
export function rulingFamily(r: RegionDef): string {
  const weight = new Map<string, number>();
  for (const p of r.enemyPool) {
    const fam = ENEMY_BY_ID[p.id]?.family ?? '';
    weight.set(fam, (weight.get(fam) ?? 0) + p.weight);
  }
  return [...weight].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

/** Areas whose trips have no heart of this kind (see the note at the top). */
export function hasHeart(r: RegionDef): boolean {
  return r.id !== 'greenhollow' && !r.siege && !r.boss;
}

/** The heart of an area: where its trail ends. Null for areas without one. */
export function heartOf(r: RegionDef): (HeartDef & { family: string }) | null {
  if (!hasHeart(r)) return null;
  const family = rulingFamily(r);
  return { ...(BY_FAMILY[family] ?? GENERIC), family };
}

/** "The Great Den", for a title. */
export function heartTitle(h: { place: string }): string {
  return h.place[0].toUpperCase() + h.place.slice(1);
}
