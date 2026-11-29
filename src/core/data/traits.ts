// Traits and signature abilities: what the two lines on a hero's card do in a fight.
//
// A trait is always on. A signature is something the hero does by themselves in a fight once they have
// three stars: it waits for its moment (`when`) and then for its cooldown. It grows stronger at four stars
// and again at six (design doc: "signature ability unlocked", "upgraded", "becomes an ultimate").
//
// Everything here is plain data. The expedition simulation reads it: traits in sim/expedition.ts (search
// for `.trait`), signatures in sim/signatures.ts. The words on the card come from here too, so the text
// and the numbers sit side by side.

// ---- Traits ----

export interface TraitMods {
  // The hero's own numbers (also shown in the hero window's "In a fight" panel).
  atk?: number;
  heal?: number;
  range?: number;
  /** Damage multiplier at night. */
  nightAtk?: number;

  // Damage the hero takes (multipliers).
  taken?: number;
  /** While below half health. */
  takenLow?: number;
  /** From big monsters. */
  takenBig?: number;
  /** From these enemy families. */
  takenFrom?: { families: string[]; mult: number };
  /** The first hit of every fight misses. */
  dodgeFirst?: boolean;
  /** Survives one killing blow per trip. */
  deathless?: boolean;
  /** Share of max health regained every second, in a fight or not. */
  regen?: number;
  /** Share of the hero's attack dealt back to anyone who hits them in melee. */
  thorns?: number;

  // The hero's attacks.
  /** Share of each hit dealt again as poison over 4 seconds. */
  poison?: number;
  /** The same, as fire. */
  burn?: number;
  /** Seconds the target is slowed. */
  slow?: number;
  /** Share of the target's armor ignored. */
  pierce?: number;
  /** Multiplier on the first strike of every fight. */
  opener?: number;
  vsBig?: number;
  /** Against gates, nests, tombs and constructs. */
  vsStructure?: number;
  /** Paces enemies near the target are dragged toward it. */
  pull?: number;
  /** Share of max health healed on a kill. */
  killHeal?: number;
  /** Gold per danger tier lifted off every foe this hero fells. */
  killGold?: number;

  // The hero's heals.
  /** Multiplier on allies below 40% health. */
  healLow?: number;
  /** Share of each heal given again over 4 seconds. */
  healHot?: number;
  /** Share of each heal that also reaches allies beside the one healed. */
  healSplash?: number;
  /** Share of each heal dealt as damage to the nearest undead. */
  healSmite?: number;
  /** Damage multiplier on a healed ally for 3 seconds. */
  healGuard?: number;

  // The whole party, for the whole trip.
  /** Attacks this much faster (1.1 = 10% faster). */
  partyRate?: number;
  partyHeal?: number;
  partyAtk?: number;
  /** Walking speed. */
  road?: number;
  gold?: number;
  chestGold?: number;
  /** Gold from big monsters. */
  bigGold?: number;
  /** The Guildmaster's mana regeneration. */
  mana?: number;
  /** No hesitating, no fleeing, and low morale costs no damage. */
  fearless?: boolean;
  /** Always spots ambushes, trapped chests and mimics. */
  spot?: boolean;
  /** One more chest on coasts, in marshes and at sea. */
  tideChest?: boolean;

  // The party, while this hero is on their feet.
  partyTaken?: number;
  frontTaken?: number;
  /** Allies within reach of the hero (not the hero). */
  nearTaken?: number;
  /** Share of every blow on the most hurt ally that this hero takes instead. */
  guardWeakest?: number;
  /** When an ally is knocked out: damage multiplier for everyone still standing. */
  dirge?: number;

  /** When a fight starts, one enemy attacks its own side for this many seconds. */
  confuse?: number;

  // Raising the dead (Necromancers do it at 40% without a trait).
  raise?: number;
  /** Seconds the raised dead last (12 without a trait). */
  raiseTtl?: number;
  /** Share of its old attack a raised foe keeps (0.6 without a trait). */
  raiseAtk?: number;

  // Beastmasters' animals.
  petAtk?: number;
  petHp?: number;
  petCrit?: number;
  petOpener?: number;
  /** Share of its health the animal gets back when a fight is won. */
  petFeast?: number;
}

export interface TraitDef extends TraitMods {
  name: string;
  /** What it does, in the card's words. The card shows "Name: text". */
  text: string;
}

const T = (name: string, text: string, mods: TraitMods): TraitDef => ({ name, text, ...mods });

export const TRAITS: Record<string, TraitDef> = {
  // Ironroot
  brannoc: T('Stubborn', 'takes 15% less damage below half health', { takenLow: 0.85 }),
  hilda: T('Rune-ward', 'allies near her take 7% less damage', { nearTaken: 0.93 }),
  dorrik: T('Demolitions', '+50% damage to gates, nests and constructs', { vsStructure: 1.5 }),
  grimgar: T('Heavy bolts', 'every bolt slows what it hits for a moment', { slow: 1 }),
  varra: T('Shield wall', 'the front row takes 10% less damage', { frontTaken: 0.9 }),
  // Freeholders
  mirela: T('Steady hands', 'heals 10% more', { heal: 1.1 }),
  edric: T('Chivalry', 'takes a quarter of every blow aimed at the most hurt ally', { guardWeakest: 0.25 }),
  rowan: T('Light touch', '+20% gold from chests', { chestGold: 1.2 }),
  tamsin: T('Marching song', 'the party travels 10% faster', { road: 1.1 }),
  // Thornkin
  lyra: T('Keen eyes', 'spots ambushes, trapped chests and mimics in time', { spot: true }),
  briar: T('Ambusher', 'the first strike in every fight deals double damage', { opener: 2 }),
  faelan: T('Rot magic', 'spells leave a weak poison on everything they hit', { poison: 0.15 }),
  sylwen: T('Regrowth', 'heals keep mending for 4 more seconds', { healHot: 0.3 }),
  // Ashborn
  kragga: T('Bloodlust', 'heals 5% of own health on every kill', { killHeal: 0.05 }),
  urzog: T('Big arm', 'thrown axes hit big monsters 20% harder', { vsBig: 1.2 }),
  gorm: T('War drums', 'the party attacks 6% faster', { partyRate: 1.06 }),
  ashka: T('Kindling', 'spells set everything they hit alight', { burn: 0.2 }),
  embermaw: T('Living furnace', 'burns enemies who strike him', { thorns: 0.25 }),
  // Fenfolk
  ssiv: T('Venom', 'attacks poison for a quarter of the hit again over 4 seconds', { poison: 0.25 }),
  mudtail: T('Thick hide', 'regenerates 1% health every second', { regen: 0.01 }),
  oss: T('Cleansing rain', 'heals also wash over allies beside the one healed', { healSplash: 0.25 }),
  ixa: T('Undertow', 'spells drag enemies together', { pull: 26 }),
  // Moonveil
  elowen: T('Moonlit', '+15% damage at night', { nightAtk: 1.15 }),
  pip: T('Mischief', 'as a fight starts, one enemy turns on its own side for 3 seconds', { confuse: 3 }),
  nyx: T('Blink', 'dodges the first hit of each fight', { dodgeFirst: true }),
  selune: T('Dreamward', 'the party is immune to fear', { fearless: true }),
  // Dawnwings
  aurelia: T('Sanctuary', 'the party heals 10% more', { partyHeal: 1.1 }),
  seraphiel: T('Mercy', 'heals 20% more on allies below 40% health', { healLow: 1.2 }),
  caelum: T('High ground', '+20% range', { range: 1.2 }),
  lumen: T('Hymn', 'the party takes 5% less damage', { partyTaken: 0.95 }),
  // Hollowed
  hollis: T('Deathless', 'survives one killing blow per trip', { deathless: true }),
  vesper: T('Cold touch', 'attacks slow for a moment', { slow: 1 }),
  wren: T('Bone arrows', "ignore half the target's armor", { pierce: 0.5 }),
  morrow: T('Grave tide', 'raises fallen foes to fight', { raise: 0.3 }),

  // Beastmasters
  tamra: T('Pack bond', 'her wolf hits 20% harder', { petAtk: 1.2 }),
  grukk: T('Stampede', "his boar's first hit in every fight deals double damage", { petOpener: 2 }),
  bogga: T('Big appetite', 'her toad heals when it wins a fight', { petFeast: 0.3 }),
  graves: T('Bone hound', 'his dog shrugs off wounds (+30% health)', { petHp: 1.3 }),
  isolde: T('Moon wolf', 'her wolf strikes from the shadows (25% critical hits)', { petCrit: 0.25 }),
  // Paladins
  gwen: T('Lay on hands', 'healing is 15% stronger', { heal: 1.15 }),
  torvald: T('Rune-plate', 'takes 10% less damage', { taken: 0.9 }),
  solenne: T('Radiance', 'her heals also burn the nearest undead', { healSmite: 0.5 }),
  // Necromancers
  ossian: T('Old friends', 'raised dead last half again as long', { raiseTtl: 18 }),
  grell: T('Bog bodies', 'raises fallen foes more often', { raise: 0.6 }),
  vanthe: T('Dream thread', 'raised dead hit harder', { raiseAtk: 0.8 }),
  // Dragonslayers
  fenn: T('Trophy hunter', '+30% gold from big monsters', { bigGold: 1.3 }),
  bruni: T('Fireproof beard', 'takes 20% less damage from big foes', { takenBig: 0.8 }),
  valerian: T('Dive', 'the first strike in every fight deals double damage', { opener: 2 }),
  skarr: T('Scorched', 'takes half damage from fire creatures and dragonkin', { takenFrom: { families: ['Fire and ash', 'Dragonkin'], mult: 0.5 } }),
  aldric: T('Legend', 'the party knows no fear and hits 5% harder', { fearless: true, partyAtk: 1.05 }),

  // Secret heroes
  marta: T('Royal blood', 'doors open for her (+10% gold for the party)', { gold: 1.1 }),
  oakhewn: T('Living armor', 'grows back what is cut away (1.2% health a second)', { regen: 0.012 }),
  runa: T('Rune-lit', "the Guildmaster's mana returns 25% faster", { mana: 1.25 }),
  yssa: T('Cauterize', 'allies she heals take 15% less damage for 3 seconds', { healGuard: 0.85 }),
  quill: T('Tide-eyed', 'finds one more chest on coasts, in marshes and at sea', { tideChest: true }),
  sable: T('Eclipse', '+20% damage at night', { nightAtk: 1.2 }),
  corvin: T('Light fingers', 'lifts a few coins off every foe felled', { killGold: 2 }),
  lament: T('Dirge', 'when an ally falls, everyone left fights 10% harder', { dirge: 1.1 }),
};

/** The card's trait line. */
export function traitText(id: string): string {
  const t = TRAITS[id];
  return t ? `${t.name}: ${t.text}` : '';
}

/** Biomes where a Tide-eyed hero finds an extra chest. */
export const TIDE_BIOMES = ['coast', 'marsh', 'sea'];
/** How long poison and fire from traits last (seconds), and a heal-over-time from a trait. */
export const TRAIT_DOT_SEC = 4;
export const TRAIT_HOT_SEC = 4;
/** How close an ally has to stand for a "near" trait. */
export const NEAR_RANGE = 180;

// ---- Signatures ----

/** When the hero reaches for it. */
export type SigWhen =
  /** Any fight. */
  | 'always'
  /** Two or more foes, or a big one. */
  | 'crowd'
  /** The hero is below 55% health. */
  | 'hurt'
  /** Someone in the party is below half health. */
  | 'allyHurt'
  /** The party as a whole is hurt. */
  | 'partyHurt'
  /** A party member is knocked out. */
  | 'allyDown';

/** Who a striking signature goes for. */
export type SigAim = 'target' | 'biggest' | 'weakest' | 'backline' | 'self';

export interface SignatureDef {
  name: string;
  /** The moment, in a sentence. */
  text: string;
  /** What the hero calls out. */
  shout: string;
  /** Colours the flash on the map. */
  kind: 'strike' | 'heal' | 'guard' | 'song' | 'dark';
  when: SigWhen;
  /** Seconds before it can be used again. */
  cd: number;

  // On the enemy.
  aim?: SigAim;
  /** Multiplier on the hero's attack. */
  dmg?: number;
  /** Everything this close to the aim (0: just the one). */
  radius?: number;
  /** Separate foes hit, nearest first. */
  volley?: number;
  pierce?: boolean;
  /** The hero appears beside the target first. */
  blink?: boolean;
  vs?: { family?: string; big?: boolean; structure?: boolean; mult: number };
  /** A small foe below this share of its health is killed outright. */
  execute?: number;
  /** Seconds. */
  slow?: number;
  root?: number;
  stun?: number;
  /** Multiplier on the hero's attack, dealt over 5 seconds. */
  dot?: number;
  pull?: boolean;
  /** Seconds the foe takes 30% more damage from everyone. */
  mark?: number;
  /** Seconds that `charmN` foes fight for the party. */
  charm?: number;
  charmN?: number;
  /** Seconds that foes nearby must attack the hero. */
  taunt?: number;

  // On the party.
  who?: 'self' | 'party';
  /** Multiplier on the hero's healing. */
  heal?: number;
  /** Share of each ally's own health. */
  healPct?: number;
  /** Multiplier on the hero's healing, given over 6 seconds. */
  hot?: number;
  healWho?: 'party' | 'weakest';
  /** A shield worth this share of the hero's health. */
  shield?: number;
  /** Damage multiplier, for `guardSec` seconds. */
  guard?: number;
  guardSec?: number;
  /** Seconds of +25% damage. */
  rally?: number;
  /** Seconds of 35% more speed. */
  haste?: number;
  /** Seconds without fear. */
  ward?: number;
  summon?: { sprite: string; label: string; n: number; sec: number; atk: number; hp: number };
  /** A knocked-out ally gets up with this share of their health. Once a trip. */
  revive?: number;

  /** Gold per danger tier. */
  gold?: number;
  mana?: number;
  /** Multiplier at night. */
  night?: number;
}

type Fx = Omit<SignatureDef, 'name' | 'text' | 'shout' | 'kind' | 'when' | 'cd'>;
const S = (name: string, shout: string, kind: SignatureDef['kind'], when: SigWhen, cd: number, text: string, fx: Fx): SignatureDef => ({ name, shout, kind, when, cd, text, ...fx });

export const SIGNATURES: Record<string, SignatureDef> = {
  // Ironroot
  brannoc: S('Stand Firm', 'Stand firm!', 'guard', 'hurt', 40, 'Plants both feet and dares them all to try.', { who: 'self', guard: 0.8, guardSec: 4, taunt: 3 }),
  hilda: S('Stone Blessing', 'Stone keep you!', 'guard', 'crowd', 30, 'Runes of stone settle on every ally.', { who: 'party', shield: 0.1 }),
  dorrik: S('Short Fuse', 'Fire in the hole!', 'strike', 'crowd', 18, 'Lobs a bomb into the thick of them.', { dmg: 1.1, radius: 95, vs: { structure: true, mult: 2 } }),
  grimgar: S('Piercing Volley', 'One bolt each.', 'strike', 'crowd', 16, 'Three bolts, three targets, straight through their armor.', { dmg: 1, volley: 3, pierce: true }),
  varra: S('Hold the Hall', 'Behind me!', 'guard', 'partyHurt', 34, 'Locks shields with everyone near.', { who: 'party', guard: 0.8, guardSec: 5 }),
  // Freeholders
  mirela: S('Lantern Prayer', 'Light, find them!', 'heal', 'partyHurt', 28, 'Raises the lantern, and the whole party mends.', { heal: 0.8, healWho: 'party' }),
  edric: S('Challenge', 'Face me!', 'guard', 'allyHurt', 34, 'Calls every enemy out by name.', { who: 'self', taunt: 3, guard: 0.8, guardSec: 5 }),
  rowan: S('Pickpocket', 'Yoink.', 'strike', 'always', 15, 'A quick cut, and a quicker hand in the purse.', { dmg: 1.4, gold: 6 }),
  tamsin: S('Ballad of Courage', 'Sing it with me!', 'song', 'crowd', 30, 'A song that makes everyone hit harder and fear nothing.', { who: 'party', rally: 5, ward: 5 }),
  // Thornkin
  lyra: S("Hunter's Mark", 'That one.', 'strike', 'always', 20, 'Marks the biggest foe for everyone to bring down.', { aim: 'biggest', dmg: 1.2, mark: 5 }),
  briar: S('Bramble Trap', 'Mind the thorns.', 'strike', 'crowd', 20, 'Thorns burst from the ground and hold them fast.', { dmg: 0.5, radius: 110, root: 3 }),
  faelan: S('Spore Cloud', 'Breathe deep.', 'dark', 'crowd', 20, 'A cloud of spores settles over the enemy.', { dmg: 0.5, radius: 120, dot: 0.8 }),
  sylwen: S("Grove's Embrace", 'Rest now.', 'heal', 'allyHurt', 22, 'Wraps the most hurt ally in green light.', { heal: 1.6, hot: 0.8, healWho: 'weakest' }),
  // Ashborn
  kragga: S('Berserk', 'MORE!', 'song', 'hurt', 28, 'Sees red.', { who: 'self', rally: 6, haste: 6 }),
  urzog: S('Axe Storm', 'Catch!', 'strike', 'crowd', 16, 'Three axes, thrown all at once.', { dmg: 0.9, volley: 3 }),
  gorm: S('Thunder Beat', 'BOOM!', 'song', 'crowd', 28, 'One beat of the great drum knocks them off their feet.', { aim: 'self', radius: 220, stun: 1.5 }),
  ashka: S('Ash Rain', 'Burn.', 'strike', 'crowd', 22, 'Burning ash falls on the target and everything near it.', { dmg: 0.8, radius: 130, dot: 0.5 }),
  embermaw: S('Eruption', 'ENOUGH!', 'strike', 'crowd', 22, 'Erupts, scorching everything around him.', { aim: 'self', dmg: 1.2, radius: 140, dot: 0.4 }),
  // Fenfolk
  ssiv: S('Venom Ambush', 'Sssurprise.', 'dark', 'always', 16, 'Slips behind the biggest foe with a blade dripping venom.', { aim: 'biggest', blink: true, dmg: 1.5, dot: 1 }),
  mudtail: S('Bog Grip', 'Stay.', 'guard', 'crowd', 30, 'The ground turns to bog under the enemy.', { aim: 'self', radius: 150, root: 2, taunt: 3 }),
  oss: S('Swamp Mist', 'Hush now.', 'heal', 'partyHurt', 30, 'A healing mist that hides the party.', { heal: 0.6, healWho: 'party', who: 'party', guard: 0.85, guardSec: 4 }),
  ixa: S('Drowning Grasp', 'Down you go.', 'dark', 'crowd', 22, 'Dark water drags them together and under.', { dmg: 0.7, radius: 140, pull: true, slow: 3 }),
  // Moonveil
  elowen: S('Starfall', 'Look up!', 'strike', 'crowd', 20, 'Calls down a handful of stars.', { dmg: 0.8, radius: 120, night: 1.3 }),
  pip: S('Bewilder', 'Wrong way, silly.', 'song', 'crowd', 26, 'Two enemies forget whose side they are on.', { charm: 3, charmN: 2 }),
  nyx: S('Shadow Swap', 'Behind you.', 'strike', 'always', 16, 'Steps out of the shadows behind their back line.', { aim: 'backline', blink: true, dmg: 2 }),
  selune: S('Moonwell', 'Sleep. I will keep watch.', 'heal', 'partyHurt', 30, 'Moonlight pools around the party and keeps mending.', { heal: 0.5, hot: 0.6, healWho: 'party' }),
  // Dawnwings
  aurelia: S('Radiant Bulwark', 'Stand in my light!', 'guard', 'crowd', 30, 'A wall of light in front of every ally.', { who: 'party', shield: 0.1 }),
  seraphiel: S('Halo of Mending', 'No one falls today.', 'heal', 'allyHurt', 28, 'A halo of light that mends everyone at once.', { heal: 0.8, healWho: 'party' }),
  caelum: S('Sunlance', 'Got you.', 'strike', 'always', 15, 'One arrow of sunlight, straight through armor.', { aim: 'biggest', dmg: 2, pierce: true }),
  lumen: S('Song of Dawn', 'Sing with me!', 'song', 'crowd', 30, 'A hymn that lifts every arm and closes wounds.', { who: 'party', rally: 5, healPct: 0.05 }),
  // Hollowed
  hollis: S('Grave Oath', 'I still stand.', 'guard', 'hurt', 40, 'Remembers the oath, and will not fall.', { who: 'self', guard: 0.7, guardSec: 4, taunt: 3 }),
  vesper: S('Chill of the Tomb', '...', 'dark', 'crowd', 18, 'The cold of the grave spreads from the blade.', { dmg: 0.8, radius: 110, slow: 4 }),
  wren: S('Mourning Shot', 'For the fallen.', 'strike', 'always', 16, 'An arrow for whoever stands at the back.', { aim: 'backline', dmg: 1.8, pierce: true }),
  morrow: S('Grave Tide', 'Rise.', 'dark', 'crowd', 30, 'Two of the long dead climb out to fight.', { summon: { sprite: 'skeleton', label: 'Risen dead', n: 2, sec: 10, atk: 0.4, hp: 0.4 } }),

  // Beastmasters
  tamra: S('Call the Pack', 'To me!', 'song', 'crowd', 30, 'Whistles, and two more wolves come running.', { summon: { sprite: 'pet_wolf', label: 'Pack wolf', n: 2, sec: 8, atk: 0.4, hp: 0.35 } }),
  grukk: S('Tusk Charge', 'Squealer, GO!', 'strike', 'always', 16, 'A charge that leaves the target seeing stars.', { dmg: 1.6, stun: 1.5 }),
  bogga: S('Swallow Whole', 'Go on, then.', 'dark', 'always', 20, 'The toad swallows a wounded foe whole.', { aim: 'weakest', dmg: 1.6, execute: 0.3 }),
  graves: S('Fetch', 'Fetch.', 'strike', 'always', 16, 'The hound drags someone out of their back line.', { aim: 'backline', dmg: 1.4, stun: 2 }),
  isolde: S('Howl at the Moon', 'Now we hunt.', 'song', 'crowd', 30, 'A howl that freezes them and stirs the party.', { aim: 'self', radius: 220, stun: 1.5, who: 'party', rally: 4 }),
  // Paladins
  gwen: S('Oath of Mercy', 'I have you.', 'heal', 'allyHurt', 28, 'Kneels, and every wound in the party closes a little.', { heal: 0.9, healWho: 'party' }),
  torvald: S('Hammer of Vows', 'Sworn!', 'strike', 'always', 16, 'One blow of the oath-hammer.', { dmg: 1.6, stun: 2 }),
  solenne: S('Judgement', 'The night ends here.', 'strike', 'crowd', 24, 'A pillar of dawn on the enemy, and its warmth on the party.', { dmg: 1.2, radius: 140, vs: { family: 'Undead', mult: 2 }, heal: 0.5, healWho: 'party' }),
  // Necromancers
  ossian: S('Rise', 'Get up.', 'dark', 'crowd', 30, 'Two old friends climb out of the ground.', { summon: { sprite: 'skeleton', label: 'Old friend', n: 2, sec: 12, atk: 0.4, hp: 0.5 } }),
  grell: S('Mire Call', 'The swamp keeps you.', 'dark', 'crowd', 22, 'Hands of mud grab every ankle near the target.', { dmg: 0.6, radius: 120, root: 3 }),
  vanthe: S('Last Dream', 'Sleep, and wake for me.', 'dark', 'crowd', 26, 'The strongest of them dreams it is on the other side.', { charm: 4, charmN: 1 }),
  // Dragonslayers
  fenn: S('Heartseeker', 'There.', 'strike', 'always', 15, 'One thrust at the biggest thing in sight.', { aim: 'biggest', dmg: 1.8, vs: { big: true, mult: 1.4 } }),
  bruni: S('Anvil Drop', 'Mind your heads!', 'strike', 'crowd', 20, 'Brings the hammer down like an anvil.', { dmg: 1, radius: 100, stun: 1 }),
  valerian: S('Falling Sun', 'Look up.', 'strike', 'always', 18, 'Dives on the biggest foe from high above.', { aim: 'biggest', blink: true, dmg: 1.2, radius: 100 }),
  skarr: S('Wyrmbreaker', 'Your fire tickles.', 'strike', 'always', 18, 'A blow that cracks scale and armor alike.', { aim: 'biggest', dmg: 1.8, mark: 5, vs: { family: 'Dragonkin', mult: 1.5 } }),
  aldric: S('Dragonfall', 'I have done this before.', 'strike', 'always', 22, 'The stroke that felled two dragons.', { aim: 'biggest', dmg: 2, vs: { big: true, mult: 1.5 }, who: 'party', rally: 5 }),

  // Secret heroes
  marta: S('Crown of Knives', 'Kneel.', 'strike', 'crowd', 16, 'A ring of thrown knives.', { dmg: 0.9, volley: 4 }),
  oakhewn: S('Rootbound Stand', 'The forest stands.', 'guard', 'hurt', 40, 'Roots hold the enemy where they stand.', { aim: 'self', radius: 150, root: 3, taunt: 3, who: 'self', guard: 0.8, guardSec: 4 }),
  runa: S('Word of the Deep', 'Hear it.', 'strike', 'crowd', 24, 'Speaks one of the old words aloud.', { dmg: 1, radius: 140, stun: 1.5, mana: 15 }),
  yssa: S('Hearthfire', 'Hold still.', 'heal', 'partyHurt', 28, 'Fire that closes wounds and hardens skin.', { heal: 0.7, healWho: 'party', who: 'party', guard: 0.85, guardSec: 4 }),
  quill: S('Riptide Volley', 'With the tide.', 'strike', 'crowd', 16, 'Three arrows that pull like the tide.', { dmg: 0.9, volley: 3, slow: 3 }),
  sable: S('Blade of the Long Night', 'Night falls.', 'song', 'always', 26, 'For a few breaths, nothing is as fast.', { who: 'self', rally: 6, haste: 6 }),
  corvin: S('Magpie Strike', 'Shiny!', 'strike', 'always', 14, 'A stab, and something shiny changes owner.', { dmg: 1.5, gold: 10 }),
  lament: S('Song for the Fallen', 'Not yet. Get up.', 'heal', 'allyDown', 40, 'Sings a knocked-out ally back onto their feet.', { revive: 0.4 }),
};

/** Stars a signature needs, and how much stronger it is at each rank (index = rank). */
export const SIG_STARS = [0, 3, 4, 6];
export const SIG_POWER = [0, 1, 1.25, 1.5];
/** Below this share of health a hero counts as hurt (`when: 'hurt'`). */
export const SIG_HURT = 0.55;
/** How long a signature's poison or fire and its heal-over-time last (seconds). */
export const SIG_DOT_SEC = 5;
export const SIG_HOT_SEC = 6;
/** How much more damage a marked foe takes. */
export const MARK_MULT = 1.3;

/** A signature's rank at this many stars: 0 (locked), 1, 2 or 3. */
export function signatureRankAt(stars: number): number {
  return stars >= SIG_STARS[3] ? 3 : stars >= SIG_STARS[2] ? 2 : stars >= SIG_STARS[1] ? 1 : 0;
}

const WHEN_TEXT: Record<SigWhen, string> = {
  always: '',
  crowd: ', when there are two or more foes or a big one',
  hurt: `, when below ${Math.round(SIG_HURT * 100)}% health`,
  allyHurt: ', when an ally is below half health',
  partyHurt: ', when the party is hurt',
  allyDown: ', when an ally is knocked out',
};

/** What a signature does, in numbers, written from the data so the two can't drift apart. */
export function signatureEffect(s: SignatureDef, rank = 1): string {
  const k = SIG_POWER[Math.max(1, Math.min(3, rank))];
  const pct = (x: number) => `${Math.round(x * k * 100)}%`;
  const less = (m: number) => `${Math.round((1 - m) * 100)}%`;
  const them = s.who === 'party' ? 'the party' : 'the hero';
  const parts: string[] = [];
  const area = s.radius ? (s.aim === 'self' ? 'every foe around' : 'the target and every foe near it') : null;
  const one = s.aim === 'biggest' ? 'the biggest foe' : s.aim === 'weakest' ? 'the weakest foe' : s.aim === 'backline' ? 'a foe at the back' : 'the target';
  const whom = s.volley ? `up to ${s.volley} foes` : area ?? one;
  if (s.dmg) {
    let t = `${pct(s.dmg)} damage to ${whom}`;
    if (s.pierce) t += ', ignoring armor';
    if (s.vs) t += ` (×${s.vs.mult} against ${s.vs.family ? s.vs.family.toLowerCase() : s.vs.big ? 'big monsters' : 'gates, nests and constructs'})`;
    if (s.night) t += ` (×${s.night} at night)`;
    parts.push(t);
  }
  const held: string[] = [];
  if (s.root) held.push(`rooted for ${s.root} s`);
  if (s.stun) held.push(`stunned for ${s.stun} s`);
  if (s.slow) held.push(`slowed for ${s.slow} s`);
  if (s.pull) held.push('dragged together');
  if (held.length) parts.push(s.dmg ? `they are ${held.join(' and ')}` : `${whom[0].toUpperCase()}${whom.slice(1)} is ${held.join(' and ')}`);
  if (s.dot) parts.push(`${pct(s.dot)} more over ${SIG_DOT_SEC} s`);
  if (s.mark) parts.push(`the foe takes ${Math.round((MARK_MULT - 1) * 100)}% more damage from everyone for ${s.mark} s`);
  if (s.execute) parts.push(`a small foe below ${Math.round(s.execute * 100)}% health is finished outright`);
  if (s.charm) parts.push(`${s.charmN === 1 ? 'the strongest foe fights' : `${s.charmN ?? 1} foes fight`} for the party for ${s.charm} s`);
  if (s.taunt) parts.push(`foes nearby must attack the hero for ${s.taunt} s`);
  if (s.heal) parts.push(`heals ${s.healWho === 'weakest' ? 'the most hurt ally' : 'everyone'} for ${pct(s.heal)} of a normal heal`);
  if (s.healPct) parts.push(`heals everyone for ${pct(s.healPct)} of their health`);
  if (s.hot) parts.push(`${pct(s.hot)} more over ${SIG_HOT_SEC} s`);
  if (s.shield) parts.push(`a shield on every ally worth ${pct(s.shield)} of the hero's health`);
  if (s.guard) parts.push(`${them} takes ${less(s.guard)} less damage for ${s.guardSec ?? 5} s`);
  if (s.rally) parts.push(`${them} deals 25% more damage for ${s.rally} s`);
  if (s.haste) parts.push(`${them} is 35% faster for ${s.haste} s`);
  if (s.ward) parts.push(`no fear for ${s.ward} s`);
  if (s.summon) parts.push(`${s.summon.n} allies fight beside the party for ${s.summon.sec} s`);
  if (s.revive) parts.push(`a knocked-out ally gets up with ${Math.round(s.revive * 100)}% health, once a trip`);
  if (s.gold) parts.push(`steals ${Math.round(s.gold * k)} gold per danger tier`);
  if (s.mana) parts.push(`restores ${s.mana} mana`);
  const body = parts.join('; ');
  return `${body[0].toUpperCase()}${body.slice(1)}. Ready every ${s.cd} s${WHEN_TEXT[s.when]}.`;
}
