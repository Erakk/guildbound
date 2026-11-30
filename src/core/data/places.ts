// Places. Every area has a handful of places of its own: a war camp, a great beast's lair, a dungeon, a
// buried cache, a forgotten shrine, a hero's tomb, a hermit's hut. They are always the same places for a
// given area (in a given world), each with a name and a little history, and each is found in its own way:
// some by a scout searching the land, one by a scout who knows what to look for, one only by a party out
// at night, one by a party sent with the right orders, one behind the area's heart. Once a place is found
// a party can go for it, and what happens there is a piece of its own, not an ordinary trip.
//
// What the guild has found and dealt with is kept on the save (core/places.ts), and adds up to the
// area's completion.

import { Rng } from '../rng';
import type { Biome, Focus, HeroClass, RegionDef, SiteKind } from '../types';
import { hasHeart, heartOf, rulingFamily } from './hearts';
import { ENEMY_BY_ID, worldSeed } from './world';

/** How a place comes to light. */
export type Lead =
  /** A scout searching the area finds it (only a scout of this class, if one is named). */
  | { how: 'scout'; cls?: HeroClass }
  /** A party out at night comes across it. */
  | { how: 'night' }
  /** A party sent with this focus comes across it. */
  | { how: 'focus'; focus: Focus }
  /** The way to it lies behind the area's heart: it is found when the heart is taken. */
  | { how: 'heart' };

export interface PlaceDef {
  id: string;
  regionId: string;
  kind: SiteKind;
  /** "the shrine of Saint Odwin" */
  name: string;
  /** What it is, or was: told when a party gets there, and shown on the Map once it is found. */
  lore: string;
  lead: Lead;
}

const DUNGEONY: Biome[] = ['ruins', 'barrow', 'haunted', 'mountain'];

const CAMP: Record<string, [string, string]> = {
  Goblins: ['the goblin war camp', 'Goblins have dug in here, and the raids on the road start from this camp.'],
  Bandits: ['the bandit hideout', 'The gang that works these roads sleeps here, on other people\'s goods.'],
  Beasts: ['the great den', 'A pack far too big for these parts has made its den here, and it is still growing.'],
  Undead: ['the restless graveyard', 'The dead here have stopped lying down. Each night a few more walk.'],
  'Swamp horrors': ['the lurker nest', 'The things in the water breed here. The reed-cutters no longer come this way.'],
  'Trolls and giants': ['the troll camp', 'Trolls have settled on the way through, and take what they like from whoever passes.'],
  'Spirits and fae': ['the fae ring', 'The Fair Folk hold court here, and people who watch it do not always come home.'],
  'Fire and ash': ['the fire camp', 'Things of ash and ember gather here, and the ground around it has started to burn.'],
  Frost: ['the frost camp', 'Raiders out of the cold winter here, close enough to reach the farms.'],
  'Sea and reef': ['the wreckers\' camp', 'False lights are lit from here to bring ships onto the rocks.'],
  Constructs: ['the rune forge', 'Something is still making stone soldiers here, long after whoever ordered them died.'],
  Dragonkin: ['the drake roost', 'Young drakes roost here between raids on the herds.'],
  Cultists: ['the cult camp', 'A cult has pitched its tents here and is waiting, patiently, for something.'],
};

const DUNGEON: Partial<Record<Biome, string[]>> = {
  ruins: ['the forgotten crypt', 'the sunken vault'], barrow: ['the open barrow', 'the king\'s tomb'], haunted: ['the haunted cellar', 'the forgotten crypt'],
  mountain: ['the old mine', 'the dwarf-hold'], hills: ['the old mine', 'the smugglers\' tunnel'], forest: ['the sunken temple', 'the root cave'],
  sea: ['the sea cave'], coast: ['the sea cave', 'the smugglers\' tunnel'], badlands: ['the lava tube'], snow: ['the ice cave'], marsh: ['the drowned cellar'],
  plains: ['the old cellars'], farm: ['the old cellars'], sky: ['the hollow spire'],
};

const CACHE: [string, string][] = [
  ['the smugglers\' cache', 'Smugglers buried a season\'s takings here and were hanged before they could come back for it. Somebody still watches the spot.'],
  ['the buried hoard', 'A paymaster buried his chest here when the old war turned, and told one man where. That man talked.'],
  ['the hidden stash', 'Thieves have used this hollow for years. Whoever digs it up had better dig fast.'],
  ['the tax collector\'s strongbox', 'The king\'s tax cart was lost on this road a lifetime ago. Its strongbox was never found. Until now.'],
];

const SHRINE: { biomes: Biome[] | 'all'; name: string; lore: string }[] = [
  { biomes: ['plains', 'farm', 'hills'], name: 'the shrine of Saint Odwin', lore: 'Saint Odwin blessed the first ploughs of the Marches, and farmers left the first sheaf of every harvest here. Nobody has tended it since the roads grew unsafe.' },
  { biomes: ['marsh', 'haunted', 'forest'], name: 'the shrine of the Lantern Mother', lore: 'The Lantern Mother kept travellers from following the bog lights. Her lamp has been dark for sixty years, and the lights have had it their own way.' },
  { biomes: ['coast', 'sea'], name: 'the Tide Mother\'s shrine', lore: 'Fishermen\'s wives lit a candle to the Tide Mother here for every boat that was late. The last candle burned out long ago.' },
  { biomes: ['mountain', 'snow', 'sky'], name: 'the Wayfarers\' Stone', lore: 'Travellers over the passes each set one pebble on the Wayfarers\' Stone, and asked it for a clear day. The heap is taller than a man.' },
  { biomes: ['badlands'], name: 'the hearth of the Ember Smith', lore: 'The Ember Smith is said to have forged the first blades of the Ashborn at this hearth. It has not been lit in living memory.' },
  { biomes: ['barrow', 'ruins'], name: 'the shrine of the Quiet Sister', lore: 'The Quiet Sister sat with the dying after the old war and buried them herself. This shrine marks where she was buried in her turn.' },
  { biomes: 'all', name: 'the forgotten shrine', lore: 'Nobody remembers whose shrine this was. The carving shows a hand holding a lamp, worn almost smooth by other hands.' },
];

const TOMB: [string, string][] = [
  ['the tomb of Ser Edrin the Bold', 'Ser Edrin held the ford alone against a warband so that the villagers could get away. They buried him where he fell, and he has kept watch since.'],
  ['the grave of Mara Quickarrow', 'Mara Quickarrow hunted the Marches for thirty years and never lost a companion. She asked to be buried facing the road.'],
  ['the barrow of Old King Hrothmar', 'Hrothmar was king here before there was a Greyford. His barrow is only seen by moonlight, and his guard still stands at the door.'],
  ['the grave of the Nameless Guildmaster', 'The first Guildmaster of Greyford, some say. The stone carries no name, only the guild\'s mark, and it is never without fresh flowers.'],
  ['the cairn of Durgan Ironbrow', 'Durgan Ironbrow walked into these parts after a troll that had killed his brother. Both are under this cairn.'],
  ['the tomb of Sister Wenna', 'Sister Wenna drove a plague out of three villages and died of it herself. People still leave bread at her tomb, at night, so as not to be seen.'],
];

const HERMIT: [string, string][] = [
  ['Old Tobin\'s hut', 'Tobin walked out of Greyford forty years ago over a quarrel nobody remembers, and never went back. He knows every path here and most of what walks them.'],
  ['Mother Hesk\'s hut', 'Mother Hesk brews remedies from what grows here and trades them for news. She has outlived three guildmasters and says so.'],
  ['the charcoal-burner\'s hut', 'The charcoal-burner has worked this ground since he was a boy. He sees who comes and goes, and keeps count.'],
  ['the hermitage of Brother Lune', 'Brother Lune came here to be alone with his books. He is glad of company exactly once a season.'],
];

/** A steady number for an area in this world, so its places are always the same. */
function seedOf(r: RegionDef): number {
  let hash = 2166136261 ^ worldSeed();
  for (const c of r.id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return hash >>> 0;
}

/** The toughest monster that lives in an area: a lair is home to a huge one. */
function beastOf(r: RegionDef): string {
  const id = [...r.enemyPool].sort((a, b) => (ENEMY_BY_ID[b.id]?.hp ?? 0) - (ENEMY_BY_ID[a.id]?.hp ?? 0))[0].id;
  return (ENEMY_BY_ID[id]?.name ?? 'beast').toLowerCase();
}

function describe(r: RegionDef, kind: SiteKind, rng: Rng): [string, string] {
  switch (kind) {
    case 'camp': return CAMP[rulingFamily(r)] ?? ['the enemy camp', 'A war band has settled here, and the country round about pays for it.'];
    case 'lair': {
      const beast = beastOf(r);
      return [`the lair of a great ${beast}`, `A ${beast} far bigger than any other has been taking stock and travellers alike. This is where it sleeps, on what is left of them.`];
    }
    case 'dungeon': return [rng.pick(DUNGEON[r.biome] ?? ['the old dungeon']), 'Rooms under the ground, one after another: guards, traps, a locked door, a crypt, and a Warden over a vault nobody has opened in an age.'];
    case 'cache': return rng.pick(CACHE);
    case 'shrine': {
      const own = SHRINE.filter((x) => x.biomes !== 'all' && x.biomes.includes(r.biome));
      const pick = own.length && rng.chance(0.75) ? rng.pick(own) : SHRINE[SHRINE.length - 1];
      return [pick.name, pick.lore];
    }
    case 'tomb': return rng.pick(TOMB);
    case 'hermit': return rng.pick(HERMIT);
  }
}

/** Areas with places of their own: all but the battlefields. */
export function hasPlaces(r: RegionDef): boolean {
  return !r.siege;
}

const cache = new Map<string, PlaceDef[]>();

/**
 * An area's places. Four next to town, five further out, found like this:
 *  1. by any scout: a camp or a dungeon (the first area: its shrine);
 *  2. further out, by a scout who knows what to look for: a Rogue's cache, a Ranger's lair, a Beastmaster's camp;
 *  3. by a party sent with the right orders: a lair (Hunt), a cache (Treasure), a hermit (Gather);
 *  4. by a party out at night: a tomb;
 *  5. behind the heart: a shrine or a dungeon (where there is no heart, something more for a scout).
 * No two places in an area are of the same kind.
 */
export function placesOf(r: RegionDef): PlaceDef[] {
  if (!hasPlaces(r)) return [];
  const key = `${worldSeed()}:${r.id}`;
  const got = cache.get(key);
  if (got) return got;
  const rng = new Rng(seedOf(r));
  const used = new Set<SiteKind>();
  const out: PlaceDef[] = [];
  const add = (options: { kind: SiteKind; lead: Lead }[]) => {
    const open = options.filter((o) => !used.has(o.kind));
    if (!open.length) return;
    const o = rng.pick(open);
    used.add(o.kind);
    const [name, lore] = describe(r, o.kind, rng);
    out.push({ id: `${r.id}:${out.length}`, regionId: r.id, kind: o.kind, name, lore, lead: o.lead });
  };
  const first = r.id === 'greenhollow';
  // 1. Any scout.
  add(first ? [{ kind: 'shrine', lead: { how: 'scout' } }]
    : DUNGEONY.includes(r.biome) ? [{ kind: 'dungeon', lead: { how: 'scout' } }, { kind: 'dungeon', lead: { how: 'scout' } }, { kind: 'camp', lead: { how: 'scout' } }]
      : [{ kind: 'camp', lead: { how: 'scout' } }, { kind: 'camp', lead: { how: 'scout' } }, { kind: 'dungeon', lead: { how: 'scout' } }]);
  // 2. A scout who knows what to look for (not in the first ring: a new guild has few scouts to choose from).
  if (r.ring > 1) {
    add([
      { kind: 'cache', lead: { how: 'scout', cls: 'rogue' } },
      { kind: 'lair', lead: { how: 'scout', cls: 'ranger' } },
      { kind: 'camp', lead: { how: 'scout', cls: 'beastmaster' } },
    ]);
  }
  // 3. The right orders.
  add([
    { kind: 'lair', lead: { how: 'focus', focus: 'hunt' } },
    { kind: 'cache', lead: { how: 'focus', focus: 'treasure' } },
    { kind: 'hermit', lead: { how: 'focus', focus: 'gather' } },
  ]);
  // 4. By night.
  add([{ kind: 'tomb', lead: { how: 'night' } }]);
  // 5. Behind the heart; or, where there is none, one more for a scout.
  if (hasHeart(r)) add([{ kind: 'shrine', lead: { how: 'heart' } }, { kind: 'dungeon', lead: { how: 'heart' } }]);
  else add([{ kind: 'camp', lead: { how: 'scout' } }, { kind: 'cache', lead: { how: 'scout' } }, { kind: 'shrine', lead: { how: 'scout' } }]);
  cache.set(key, out);
  return out;
}

export function placeById(id: string, r: RegionDef): PlaceDef | undefined {
  return placesOf(r).find((p) => p.id === id);
}

const CLASS_WORD: Partial<Record<HeroClass, string>> = { rogue: 'Rogue', ranger: 'Ranger', beastmaster: 'Beastmaster' };
const FOCUS_WORD: Record<Focus, string> = { explore: 'to explore', treasure: 'after treasure', hunt: 'to hunt', gather: 'to gather' };

/** How a place not yet found can be found, said as a rumour: what the Map shows in its stead. */
export function leadHint(p: PlaceDef, r: RegionDef): string {
  const l = p.lead;
  switch (l.how) {
    case 'scout': return l.cls ? `Only a ${CLASS_WORD[l.cls] ?? l.cls} scouting ${r.name} would know the signs.` : `A scout searching ${r.name} would find it.`;
    case 'night': return 'It shows itself only to a party that is out by night.';
    case 'focus': return `A party sent here ${FOCUS_WORD[l.focus]} will come across it.`;
    case 'heart': return `The way to it lies behind ${heartOf(r)?.place ?? 'the heart'}: take the heart to find it.`;
  }
}

/** What each kind of place is, in a few words (the Map's list, the plate on the trip). */
export const PLACE_TEXT: Record<SiteKind, string> = {
  camp: 'Two war bands and their chief, then the camp\'s hoard.',
  lair: 'A great beast with two guards, and its hoard behind it.',
  dungeon: 'Five rooms under the ground, a Warden, and a vault.',
  cache: 'A dig, with the owners on their way back.',
  shrine: 'A vigil at three braziers, or a quiet offering.',
  tomb: 'The guard of the dead tests whoever comes.',
  hermit: 'No fight: a fire, a trade, and what the hermit knows.',
};

/** What a place is called in a list before its name is known. */
export const PLACE_KIND_NAME: Record<SiteKind, string> = { camp: 'camp', lair: 'lair', dungeon: 'dungeon', cache: 'cache', shrine: 'shrine', tomb: 'tomb', hermit: 'hermit' };
