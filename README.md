# Guildbound

A medieval-fantasy adventure idle game: recruit heroes from card packs, send a party of five into the wild, watch them fight on a live map (or let them run while the game is closed), and spend what they bring home.

**Play online:** https://erakk.github.io/guildbound/ (saves stay in your browser). Every push to `main` rebuilds it (`.github/workflows/deploy.yml`).

Design doc and concept art live in Claude artifacts (see the design doc's "How to build it" and "Roadmap" sections).

## Run it

```powershell
npm install
npm run dev
```

Then open http://localhost:5180.

- `npm test` runs the core tests and prints a balance table per region.
- `npm run build` type-checks and builds to `dist/`.
- In the browser console, `guildbound.game` is the running game (handy for testing).

## What's in this first build

- 34 hero cards across all 8 tribes and 6 classes, with procedural sprite and card art.
- Recruit Packs (5 cards, rarity rates and the bad-luck guarantee from the design), duplicates as copies, Ascension with stars raising the level cap, signature ability at 3★.
- Party of five with front and back rows and a Captain.
- Regions with orders (focus, stance, retreat rule); see phase 3a for the world map.
- Live expeditions: AI party versus monsters, Healing Rain and Lightning Strike spells, clickable glints, chests, Recall Horn, a written chronicle.
- Offline progress: trips keep running while the game is closed and replay exactly from a seed plus recorded player inputs.
- Saves to the browser's local storage (older saves are upgraded automatically).

**Town and gear (phase 2):**

- Materials (wood, stone, iron, herbs, hides) from expeditions, by biome; a Gather focus doubles them.
- Seven buildings with levels and build timers, one project at a time, capped by the Town Hall: Town Hall, Guild Hall (+XP), Tavern (free pack on a timer), Weaponsmith, Armorer, Temple, Market.
- Gear: 66 items in three tiers across four slots (main hand, off hand, armor, jewelry), with the one-handed rule and class-specific gear. Forged to order at the Weaponsmith and Armorer (jewelry from the Market); rarely found on the road.
- Market: sell items and materials, buy materials and jewelry.
- Wounds: heroes knocked out on a trip must rest before going out again; the Temple shortens that and can heal for gold.
- Free formation: any mix of front and back rows, including all five in the back.
- Testing aid: "Finish now (test)" on construction.

**Personalities and crossroads:**

- Every hero has a personality (reckless, cowardly, shy, protective, glory hound, greedy, curious, steady), and some have a grudge against an enemy family or a favourite companion. All of it changes how they act on the live map and shows on their hero page.
- Reckless heroes and grudge-holders charge groups early; cowards hang back and flee when hurt; shy heroes hide behind allies; protectors draw fire and guard the wounded; glory hounds go for the biggest foe; greedy heroes grab chests mid-fight; curious heroes find more chests and glints; friends fly into a rage when a favourite falls.
- Trails have one or two crossroads with a side path: ruins (treasure and guards), a monster camp, a stranger (reward, or a trap), or a shrine (heal and blessing). The Captain decides from the orders, their personality and the party's mood; heroes who disagree grumble, and low morale costs damage.
- Speech bubbles on the map and the chronicle tell the story.

**The wider world (phase 3a):**

- A hex world map around Greyford with 36 areas in rings 1–3 and 14 biomes (sea, coast, mountains, snow, badlands, haunted woods, ruins, sky and more). You only see what you have explored plus the tiles next to it; sending a party into an "Unscouted" tile explores it.
- 29 enemy types in 13 families (ghouls, wraiths, trolls, ogres, wisps, imps, yetis, crabs, the Drowned, golems, wyrmlings, cultists, plus colour variants of goblins and wolves). Group sizes scale with how dangerous the monsters are, and the danger tier scales their strength.
- Tribe map abilities: 3+ Fenfolk can swim to sea areas, 3+ Dawnwings can fly to the Drifting Spires, 3+ Ironroot can tunnel into Deepdelve. The other tribes' abilities are listed as "coming soon".
- Five of one tribe in the party gives a tribe bonus (for example +20% gold for Freeholders, double herbs for Fenfolk, morale that never drops below 80 for Dawnwings).

**Spell cards and prestige classes (phase 3b):**

- 12 Guildmaster spells across all rarities: Healing Rain, Lightning Strike, Reveal, Haste, Entangling Roots, Frost Nova, Ward against Fear, Fireball, Stoneskin, Rallying Cry, Meteor and Second Wind.
- Spell cards come from packs (about 15% of cards). Duplicates level a spell up at once, and each level makes it about 20% stronger.
- The **Spells** screen is the spellbook: choose which spells go on the next trip and in which hotkey order. You get 2 slots, plus 1 per Mage Tower level (a new building, up to 5 slots). The trip keeps the spells and levels it left with, so replays stay exact.
- On the live map, an armed spell shows a targeting ring. Spell effects show on units: shields, roots, haste, rally and ward.
- The **Deeds** screen lists achievements. Some pay gold or packs; four unlock the prestige classes. Locked classes show as silhouettes, and the first unlock brings one free hero of the class.
  - **Beastmaster:** defeat 500 beasts. Throws spears and brings an animal (wolf, boar, toad, bone hound or moon wolf).
  - **Paladin:** finish 25 trips with nobody knocked out. A front-liner who also heals allies next to them.
  - **Necromancer:** clear every monster group in the Sunken Abbey in one trip. Raises fallen enemies to fight for the party until the fight ends.
  - **Dragonslayer:** slay a full-grown dragon (at Dragonmaw, or an Elder Dragon or Frost Wyrm lair in the Deep Marches). Heavy melee that hits big monsters 50% harder, and dragonkin twice as hard.
- 16 prestige heroes, with two prestige classes per tribe.

**Loose ends (phase 3s):**

- **Map figures:** each hero's sprite on the expedition map wears the head from their card portrait (hair, beard, hat, tells and expression), shrunk and with thicker outlines. Bodies, weapons and wings are as before; monsters are unchanged.
- **Tutorial:**
  - The "Open a pack" step is done once every card is turned over, not the moment the pack opens.
  - The last step's button follows the party: to the Watch screen while they're out, then "Read the report" in the Guild Hall.
- **Secrets are secret:** the Heroes screen shows secret heroes as silhouettes with "???" and nothing else. Unfound spells show a question mark instead of their sigil.
- **Pack reveal:** all five cards stay in one row. On narrow windows the pack and its cards shrink together, so they stay the same size.
- **An even difficulty curve:** generated areas used to jump to bigger monster groups at ring 6, so tier 6 caught two steps at once.

  | Tier | Half the trips come home (before) | Half the trips come home (after) |
  | --- | --- | --- |
  | 4 | 850 | 850 |
  | 5 | 1,100 | 1,050 |
  | 6 | 1,550 | 1,300 |
  | 7 | 1,720 | 1,700 |

  Group size now follows the danger tier (up to 6 through tier 6, up to 7 from tier 7), which gives about ×1.25 per tier. The map itself doesn't change. The recommendations were refitted: tier 6 is now 1,600 (was 1,650) and tier 7 is 2,000 (was 2,200).


**The town is the game (phase 3t):**

- **Greyford is the main screen:** a painted town where every guild building stands on its own plot. Click a building to open its panel: what it does, its rooms, its trade, and the builders' plans for it. Empty plots are staked out with a "(build)" sign.
- **Rooms in town:** the Guild Hall holds the Great Hall (reports, parties, contracts), the Roster (heroes), the War Table (party) and the Hall of Deeds. The Tavern holds the packs, the Mage Tower the spellbook, and the Town Gate leads out to the map. Every inner screen has a bar on top saying where you are, with the way back to town and to the other rooms in the same building.
- **The town grows with the Town Hall:** a hamlet behind a wattle fence (level 1), a village with a palisade (2), a town with cobbled streets, lamp posts, watchtowers and guards (3), a market town with stone walls and a fountain (4), and a city with round towers and a statue of the guild's founder (5). Houses fill in as buildings level up.
- **Buildings change as they level up:** the Town Hall goes from a thatched longhouse with a bell post to a palace with a spire; the Guild Hall gains a wing, a stone base, a tower and banners; the Tavern a second wing, flower boxes, lanterns and bunting; the Mage Tower a second tower, a floating crystal and a ring of runes. Building work shows scaffolding, a crane and a builder hammering.
- **A living town:** chimney smoke, waving flags, townsfolk walking the roads, and the heroes at home standing about the square (click one to see the roster). Night falls with the game clock: lit windows, lamp posts, stars and Dragonmaw glowing in the east. Seasons show too: spring blossom, autumn leaves, and snow on every roof in winter.
- **Signs and news:** each building has a sign with its level; a "!" on the Guild Hall when a party is back, the number of packs waiting on the Tavern, how many parties and scouts are out on the gate, and the wounded on the Temple. The tutorial guide points at the right building with a bouncing arrow.
- **A medieval dress:** the top bar is a carved beam with round medallions instead of tabs; panels have gold corner flourishes, buttons are wax-red with gilt edges, and news arrives on parchment.

**Painted monsters and a friendlier party screen (phase 3u):**

- **Monsters repainted** to match the hero cards: bold outlines, a shaded side, highlights and faces with character. Goblins grin under hooked noses and long ears (the archer wears a hood, the shaman a bone mask and feathers, the bomber goggles and a lit bomb, the Ironguard a helm and shield). Wolves snarl with a dark ruff, the boar has bristles and a tusk, the spider a red hourglass. Bandits hide under hoods and masks; the Bandit King has a crown, an eye patch and a beard. Skeletons have glowing eye sockets, a rusty sword and a shield, ghouls a lolling tongue, wraiths a void for a face. Trolls carry spiked clubs, the yeti roars, the imp juggles fire, the crab knight wears a tiny helm, the golem's rune glows, and the dragons breathe embers. The regional variants (frost goblins, ogres, the frost wyrm, the Grey Alpha…) still recolour the same art. Gates, tombs, cages and altars are unchanged.
- **Drag and drop on the party screen:** drag a hero between slots to swap them, from the bench onto a slot to put them in (whoever was there goes to the bench), or from a slot back to the bench to take them out. The bench now sits right under the slots.
- **Click a card for everything about the hero**, on the party screen too. The hero window gained an "In a fight" section with the numbers the battles use, gear included: health, attack, damage per second, armour, healing, critical chance, reach, speed and splash. On the party screen the window also has the party buttons: add to the party (or swap in), take out, make Captain.

**Heroes about town (phase 3v):**

- **Every hero has a hidden habit:** a few favourite spots in Greyford, what they do there, how long they linger and how fast they walk. Nothing lists them; you find out by watching. Brannoc dozes by the forge, Mudtail sits by the well for a very long time, Oakhewn stands under the old tree until birds nest on him, Rowan and Corvin drift around the market, Hollis guards the gate day and night, Ossian tends the old graves by the east wall, Gorm drums in the square, Seraphiel hardly ever leaves the Temple. All 58 heroes have one, written to fit them.
- **They walk the town:** heroes at home follow the roads between their haunts (up to 12 at a time, party members first), go into buildings and come back out (the Tavern, the Temple, the Mage Tower, the Guild Hall), and pass behind buildings and in front of the well as they should. A thought bubble shows what they are doing: a mug at the barrels, a sword at the training dummy, a fish at the well, "zZ" under the tree. Everyone keeps their own place at a spot and their own lane on the road.
- **Habits follow the town:** nobody drinks at a Tavern that isn't built yet; until it is, they make do with their other haunts. After dark most heroes head indoors, while the night owls (Elowen stargazing at the Mage Tower, Sable duelling the dummy by moonlight, Isolde walking her wolf along the wall) stay out. Wounded heroes rest in the Temple, or in the Guild Hall without one. Beastmasters bring their animal along.
- **Hover over a hero** to see what they are up to and what the town has noticed about them; click to open their hero window.
- New props for them: a training dummy by the Guild Hall and old graves by the east wall.

**Novice Packs, and a game that opens up slowly (phase 3w):**

- **Novice Packs** are a new guild's packs. They train the heroes you already have instead of flooding the roster: each card is a copy (towards the next star) or a drill worth most of a level, aimed mostly at the party. About one Novice Pack in eight brings a new Common recruit. The game starts with no packs at all. The Tavern is a new guild's source of packs: its welcome gift is a Novice Pack holding one new Rare (the tutorial's new recruit, and the only pack in the tutorial), and its free packs start one interval (4 hours at level 1) after it is built, as Novice Packs until the Town Hall reaches level 2. Adventures add a pack now and then: chests and glints in the tier-1 meadows give Novice pieces, about one pack's worth every five trips. Easy contracts pay in Novice Packs while the guild is new. Older saves start with none.
- **One thing at a time.** A new Guildmaster starts with five heroes, a Guild Hall, a Town Hall, one empty plot (the Tavern) and the map, and the top bar shows only gold. The rest opens as it starts to matter, each with a note:

  | Opens | When |
  | --- | --- |
  | Packs in the top bar | when there is a pack to open |
  | Materials in the top bar | after the first trip, each one once you have some |
  | Focus orders on the Map | after the first trip |
  | Hall of Deeds | with the first achievement, or after 3 trips |
  | Weaponsmith, Armorer and Market plots | after the tutorial's new recruit joins the party |
  | Scouting | at the tutorial's scouting step |
  | Stance and retreat orders | after 2 trips |
  | Quest board (contracts) | when the tutorial is done |
  | Temple plot | after 3 trips, or when someone comes home wounded |
  | Mage Tower plot | after 4 trips, or Town Hall 2 |
  | Day, night and seasons (top bar and Map) | after 4 trips |
  | Trouble in the Marches (and the events themselves) | after the tutorial and 4 trips |
  | Party II and the War Table's party tabs | Guild Hall level 2 |
  | Tribe bonuses and secret paths | three heroes of one tribe, or 9 heroes |
  | The Roster's secret heroes | after 6 trips |
  | Stables plot | Town Hall 3 |

  Equipment shows in the hero window once the guild owns an item, the Packs screen lists only pack types you have pieces of, and the builders' bar in town appears when the tutorial gets to building. Built buildings and anything a save already uses always stay visible.
- **News one at a time:** notes queue up and show three at once instead of piling on top of each other, and longer notes stay up long enough to read.

**The backpack (phase 3x):**

- **Gear is a backpack now.** The hero window has a paper doll (weapon, off hand, armor and jewelry around the hero's figure) and, beside it, every item the guild owns in one grid, sorted by slot and quality, with filters for each slot. Drag an item onto a slot to put it on, or off the doll back into the bag to take it off; double-click does the same. Pointing at an item opens its card right beside it, and a click keeps the card open with a Put on (or Take off) button. The card explains every number on the item in plain words ("+3 armor: taken off every hit the wearer takes"), names the classes that can wear it, notes two-handed weapons and shields, and shows what it would change for this hero (damage, armor, health, healing and speed, two-handed weapons included). The bag holds only what nobody is wearing: other heroes keep their gear.
- **Every item has an icon:** iron, steel and mithril look different, and named gear has gold fittings and a glow. The shops and the Market show the same icons.
- **The tutorial gives one Iron Sword** instead of a full set of four; the rest comes from the smiths and the Marches. The tutorial's Tavern goes up in 10 seconds (later levels as before).

**Ascension costs more than cards (phase 3y):**

- A new star still needs copies, and now also **training** (a minimum level), **gold** and the **materials of the hero's homeland** (Ironroot: iron and stone; Freeholders: wood and stone; Thornkin: herbs and wood; Ashborn: iron and hides; Fenfolk: herbs and hides; Moonveil: herbs and stone; Dawnwings: wood and herbs; Hollowed: stone and hides). From the fourth star on it also takes **Essence** (which spare copies turn into), and a Legendary's sixth star takes **Starshards**.
- Every star costs more than the last, and rarer heroes cost more (×1 for Commons up to ×2.8 for Legendaries):

  | Star | Level | Gold | Materials (first + half as much of the second) | Essence | Starshards |
  | --- | --- | --- | --- | --- | --- |
  | 1 → 2 | 8 | 150 | 8 + 4 | – | – |
  | 2 → 3 | 16 | 500 | 24 + 12 | – | – |
  | 3 → 4 | 26 | 1,500 | 55 + 28 | 3 | – |
  | 4 → 5 | 36 | 4,000 | 100 + 50 | 8 | – |
  | 5 → 6 | 46 | 9,000 | 170 + 85 | 15 | 2 |

  (Common prices; the other rarities multiply gold, materials and Essence.)
- The hero window lists each requirement, green when met and red with what you have when not. On the Roster, "Can ascend!" shows only when everything is ready, and "Copies ready" when the copies are there but something else is missing.

**Half-revealed packs (phase 3z):**

- What's in a pack is decided and saved the moment it's opened, and now the reveal is saved too. Leave the Packs screen (or close the game) before turning every card and nothing is lost: the Packs button and the Tavern sign show a "!", and the Packs screen picks the reveal up again with the cards you'd already turned still face up. This also means the tutorial's "Open a pack" step can't get stuck any more.

**The guild's hold (phase 4a):**

- Scouts can only map land next to town, or next to an area the guild has **secured**. Securing takes **hold**, earned by trips to the area: +1 for every trip that comes home, +1 more for clearing every monster group, +1 for dealing with a site, +1 for calming the area's trouble, and +3 for winning a siege there. A party that turns back adds nothing.
- Further rings need a firmer hold: 3 in ring 1, 4 in ring 2, 5 in rings 3 and 4, and 6 from ring 5 out.
- On the map, secured areas fly a green "Secured" banner and the rest show hold pips; land scouts can't reach yet is darker and labelled "Beyond reach", and its panel names the neighbouring areas that would open it and how much hold each still needs. The area panel has a Hold line, the expedition report says what the trip added, a note announces each area secured, and contracts only ask for land scouts can reach. When every reachable area is mapped, the Next Goals say which area is closest to secured.
- Older saves: every area already on the map counts as secured.

**Clearer side paths (phase 4b):**

- **Greenhollow is a plain trip:** no crossroads and no road events, just the trail, its monsters and its chests, so a new guild's first trips teach the basics.
- **Everywhere else, side paths explain themselves.** The place at the end of each side path carries a small plate saying what it is and what going there does: "Old shrine: heals the party and blesses their weapons", "Someone calling for help: help them for a reward (or walk into a trap)", "Ruined tower: treasure inside, and something guarding it", "Goblin camp: a hard fight, then the camp's loot chest", and the tribes' secret ways. The Captain calls out the choice at the crossroads ("To the shrine!" or "Keep to the road."), the outcome shows on screen (gold from a grateful stranger floats up, "A trap!", "Blessed!"), and plates fade once the party has passed by or been there. A travelling merchant's cart has a plate too, saying to click it and what it costs.

**Guarded chests and discoveries (phase 4c):**

- **Fewer chests, nearly all guarded.** A trip has 1 chest (plus one each for Treasure orders, two curious heroes, summer and a chest-loving Captain, up to 4), each at the end of its own short side path. Four kinds: a crate (unguarded, small), an iron-bound chest, a locked strongbox and a rare ornate chest that always holds an item; all but crates have guards between them and the trail. A plate over each says what it is and who guards it. Chests sit early enough on the trail that the party reaches them before turning home.
- **The Captain decides.** At each chest path the Captain's personality weighs it up (greedy Captains almost always go, cowardly ones rarely do), along with the orders (Treasure and Bold push for it, Cautious holds back), the guards, and how hurt the party is. Skipped chests leave greedy heroes grumbling.
- **Heroes react at the chest:** a Rogue picks a strongbox's lock, a protective hero spots its trap, and without either somebody gets a poisoned needle; greedy heroes shout "Mine!" and find a false bottom (+15% gold); curious ones turn over every board (better odds of an item).
- **Glints are gone; discoveries replace them.** Two to four themed things by the trail, chosen by biome: a beehive, a fairy ring, an ore vein, an abandoned campfire, a grave mound, a will-o'-wisp, a message in a bottle, a frozen adventurer, standing stones, fresh tracks, an overturned cart, glowing mushrooms, a spring, a bandit stash, an ember vent, a crab pot, an eagle's nest. Each is a choice between two things the party could do (or walking on), with real trade-offs: heal or harm the next monsters, gold now or hold for the guild, treasure that wakes the dead, a hunt for hides. Some options work better with certain classes (a Mage thaws the frozen pack at once, a Rogue covers the stash's tracks), and the card says whether this party has one.
- **You choose, or the Captain does.** As the party nears a discovery its card opens on the Watch screen, with a bar for the time left. Choose an option, or let the Captain decide when they get there in their own way (a greedy Captain digs up the stash, a steady one rests by the fire). The plate over the discovery then says what came of it. Choosing yourself counts toward the trip's Guidance as glints did; marking an ore vein or reporting a stash adds to the guild's hold on the area. The first trip's one discovery is always a campfire.
- Rewards stay about where they were: with the Captain deciding everything, trips to the first ring bring home much the same gold, materials and items as before.

**Landmarks and hazards (phase 4d):**

- **Every hand-made area has its own landmark** beside the trail, drawn as a set piece with a plate saying what it is: the sheep pasture in Greenhollow, the broken mill on Old Mill Road (the miller's daughter warns of bandits ahead), Brackenwood's lightning-struck oak, whale bones on Salt Shore, a beaver dam in Reedwater, the Elder Tree in Elderwood, the drowned bell tower of the Sunken Abbey, the Glacier Gate, a sleeping troll in Mirewood, a rude milestone on the Howling Steppe, an ogre's cooking pot on Thornback Ridge, and so on for all 36 areas. Longer trips, and the generated far rings, add a landmark of their biome as well (lighthouses, wrecks, dwarf doors, stone circles, lava falls…).
- **Passing a landmark does something small:** a rest, lifted spirits, a little gold or material, mana, experience, a few percent more damage, or a warning that weakens the next monster group. Many give more to the right tribe: Thornkin are healed by the Elder Tree, Fenfolk make friends with the beavers, Ashborn rekindle at the lava falls, Ironroot read the waystone's runes, Moonveil bathe in the moonpool. After passing, the plate says what came of it.
- **Every trail but Greenhollow's has a hazard**, a stretch drawn on the path with a plate: muddy ground, a bramble thicket that scratches, a sucking bog, a river ford, scree that drops stones, snowdrifts with no resting, a lava field that burns, a fog bank where monsters strike harder, rubble, or wind gusts. The season changes them: farm roads are dry in summer and snowed in in winter, and fords and bogs freeze into quick ice. A hero of the right tribe leads the party through at nearly full speed and doesn't get hurt (Freeholders on mud, Thornkin in brambles, Fenfolk in bogs and fords, Ironroot on scree, snow and rubble, Ashborn on lava, Moonveil in fog, Dawnwings in the wind).
- Rewards and difficulty stay where they were.

**Knockouts cost the haul; wounded heroes are easy to spot (phase 4e):**

- **Every hero knocked out costs a third of the haul** (`KNOCKOUT_LOSS` = 0.33): gold, materials and pack pieces are cut by 33% per knockout, and each item is left behind with the same chance. Two knockouts lose 66%, three or more lose everything. The report says so in red: how many heroes went down and what share of the haul was left behind. Fallen heroes (and pets, minions and freed allies) don't count.
- **Wounded heroes look it everywhere:** their card is greyed out with a red "✚ Wounded, back in N min" seal, on the War Table, the bench, the roster and in pickers. The hero window adds a line with the time left, what they can't do (trips, scouting) and, once there is a Temple, a "Heal now" button with its price. The screen redraws itself when a wound heals.
- **Sending out a party with a wounded hero** names who it is and how long they have left (e.g. "Still wounded: Ssiv (2:05 left)").
- Balance for the starter party, no clicks: safe trails don't change; trails where the party gets knocked about pay much less (Brackenwood about 209 → 144 gold, the Old Watchtower about 251 → 164).

**Scouts take an outing (phase 4f):**

- **Parties and scouts share the guild's outings** (`outingSlots`, `outingsOut`, `outingBlock` in `core/state.ts`). The Guild Hall sets how many the guild can run at once: one at first, two from level 3. A party on a trip takes one, two parties marching to a siege take two, and every scout takes one.
- So early on it's either the party or one scout: send a scout and the party waits at home until they're back, and the other way round.
- When there's no free outing, the Map says why once at the top of the scout panel and greys out every Send button, and the War Table names what is out ("Lyra is scouting Brackenwood"). The Town Gate shows "On the road · 1 of 1 outing". The tutorial's scouting step and the Guild Hall text mention it.

**Quieter trails (phase 4g):**

- **Plates on the trail only show while the mouse is over what they describe:** landmarks, hazards (anywhere along the stretch; the plate follows the pointer), crossroads (the signpost or what's at the end of the side path), chests, discoveries and the merchant's cart. One at a time, the nearest if spots overlap, drawn over the party.
- The pointer's place on the map is worked out every frame, so a still mouse keeps working while the camera pans. The discovery choice card still opens by itself, as before.

**Encounters (phase 4h):** set pieces on the trail (`src/core/sim/encounters.ts`). Every trip but the first meadows has one, longer ones two; each takes the place of one ordinary monster group, in the first 70% of the trail.

- **Ambush:** the group hides in rustling bushes on both sides of the trail and springs when the party is level with it, hitting first while the party falters. A Ranger (70%), Rogue or Beastmaster (50%) may spot it, and then the ambushers are the ones surprised.
- **Brawl:** two bands of different kinds fight each other off the trail. The Captain decides by personality, orders and the party's health: wait up to 20 seconds for a weakened winner, or charge in while they're busy and fight both. Monsters killed by monsters bring no gold and don't count as the party's kills. (None in lord areas, where the time is needed.)
- **Escort:** a merchant's wagon waits by the road and walks with the party for a stretch. Raiders spring from the side and go for the wagon. Get it through and the merchant pays gold and materials; lose it and the pay goes with it.
- **Troll bridge:** a river crosses the trail and a troll wants a toll (a fifth of the gold so far). The Captain pays, or fights for the troll's hoard. Bold Captains, a fresh party and bold orders fight; cautious ones pay. With too little gold, it's a fight.
- **Nest:** a spider nest, goblin burrow or open crypt keeps sending out monsters (up to 6, 2 at a time) until it's smashed. Ranged heroes, the Captain and glory-hounds go for the nest.
- **Thief:** a cutpurse snatches a fifth of the gold (capped by tier) and runs. Bring him down before he's 700 paces off and the gold comes back with his own purse. A Rogue (35%) or Ranger (20%) may catch his wrist first.
- Plates (on hover) explain the brawl, the wagon, the bridge and the nest; the ambush is a surprise. Ordinary groups no longer announce themselves with "Ambush!".

**Trail details (phase 4i):**

- **Orders shape discoveries:** Gather turns up ore, herbs and honey three times as often; Treasure, caches and stashes; Hunt, tracks and nests (`FOCUS_FINDS`).
- **Chests open with a moment:** the chest pops, coins burst out and bounce, and an item flies up to the party.
- **Mimics:** about one iron-bound chest or strongbox in twelve. Opening it, the chest grows teeth and bites (a greedy hero first); a Ranger or Rogue may poke it with a stick first, and then the party strikes first. Killed, it gives up the chest's loot, with a better item chance.
- **Chest traps by stance:** iron-bound (25%) and ornate (40%) chests can hold a needle (one hero), choking gas (everyone) or an alarm bell (two monsters come running). Cautious parties always check and disarm (a few seconds); Balanced ones may have a Rogue, protective or curious hero spot it; Bold ones tear it open, trap and all, for 20% more gold.
- **Rope bridges:** some mountain, hill, snow, badland and forest trails cross a gorge. The party crosses single file at 60% speed, so only the front reaches a fight first; a nearby group may hold the far end. A cowardly hero may freeze halfway; Dawnwings fly over.
- **Story loot:** unguarded crates are a dead adventurer's pack (its map marks a new site in the area when the report comes in), a goblin stash (a heap of one material) or an overturned wagon (a better chance of an item).
- **Find sets:** on some trips, three standing stones, spirit lanterns, cairns, tide bells or fire altars (by biome) stand along the trail. Click each while the party is near (they pulse); light all three for a hidden cache and +1 hold.
- **Field journal** (Hall of Deeds): every discovery seen, page by page for each kind of land explored. A full page gives +10% gold on trips to that land.
- **Area stories** (`data/stories.ts`): three chapters per area after the tutorial, told by the area's main monster family. 1: someone on the road asks for help; come home and the guild takes it on (+1 hold). 2: a tough lookout or den to clear (+1). 3: a named chief (three times as tough) with guards, and their chest (+3). The Map shows the next chapter.
- **Trip goals** (Orders → Goal): Hunt the alpha (a marked brute joins a group; a bounty), Rescue the traveller (bring them home alive: gold and +1 hold), Map the far reaches (press on into the last 15% of the trail; the party turns back later; pack pieces and +1 hold), Clear the area (beat every group; a bounty). Failing costs only time. The report says whether it was done.

**The night camp (phase 4j):** trips of 4 minutes or more make camp around 42% of the trail. The party sits in a ring round the fire for 10 seconds and talks (a fond friend saves someone the warm spot, a grudge-holder tells the old story again, and each personality's habit: the greedy one counts coins, the coward jumps at owls, the steady one cooks). Then the evening is the Guildmaster's choice card, or the Captain's: Rest well (heals half and fills the mana; a Cleric or Bard heals more), Keep watch (something prowls the camp: fight it for loot; a Ranger or Beastmaster hears it coming), or Tell stories (morale up and +15% experience, +25% with a Bard). The trip's turn-back time moves by the length of the stop.

**The road ahead (phase 4k):** the Watch screen's info box lists the next five things on the trail, in order (`roadAhead` in `sim/encounters.ts`): side paths, chests, brawls, the troll bridge, the merchant's wagon, nests, discoveries, landmarks, hazards, rope bridges, the night camp, find-set markers, the story's lookout or chief, and the goal's target. Ambushes and thieves stay a surprise. Where there's a decision coming, set a waypoint: Take the path / Keep to the road, Go for it / Leave it (chests), Charge in / Wait it out (brawls), Fight / Pay the toll (the troll), or leave it to the Captain (the default). Waypoints are player inputs, so trips still replay the same; the chronicle says when the Guildmaster's mark decided it.

**Living areas (phase 4l, `core/life.ts`):** look after an area and a settlement grows at the start of its trail: a hamlet once the area is secured (+5% gold, a welcome), a village once its story is told or after 6 trips home (+10%, a trader on the road every trip), a market town after 12 trips home (+15%, villagers mark the first group, which starts weaker, and the market adds a pack piece). The Map's "Secured" badge becomes Hamlet, Village or Town, and the area panel says what it does and what it needs to grow; on the trail, houses (and a market stall) stand at the start. Ignored trouble now grows where it sits (each time it would spread, its camp, warbands or gloom get bigger and richer, up to 3 steps) and, half-way to spreading, burns the area's settlement back a step. While an area is troubled its people hide (no perks); clearing the trouble brings them back.

**The expedition deck (phase 4m, `core/deck.ts`):** every area has a deck: its encounters, the discoveries of its kind of land, its features (rope bridge, find set) and up to three rare cards. Each trip is dealt a hand of 4 to 7 (longer trips, Explore orders and curious heroes draw more; the focus favours its discoveries; rare cards are drawn a seventh as often), and the hand decides what waits on the trail: the encounters (up to 2, or 3 on longer trips), the discoveries (up to 4, at least 1), a rope bridge or a find set. A new area's deck shows 6 cards; every point of hold opens 2 more, and a secured area has the whole deck. Cards dealt are remembered: the Map's area panel shows how much of the deck is open and seen, and "View deck" lays it out (seen cards face up, unseen face down, locked ones saying what opens them; rare cards gold-edged). A new rare card gets a toast.

- **The White Stag:** stands among the trees and runs when the party comes near. Bring it down before it gets 750 paces away: gold, a Veteran pack piece and high spirits.
- **The Lost Caravan:** a rich wreck by the road: 45-60 gold per tier and an even chance of an item.
- **Shrine of the Old Gods:** heals the party fully and blesses the rest of the trip (+20% gold and experience).

**Dungeon delves (phase 4n, `sim/delve.ts`):** a party sent to a dungeon site walks a shorter trail to the dungeon's mouth and goes down the stairs. The path carries on underground, drawn below the map: five stone rooms in a row, with doorways, torches and flagstones.

1. **The entry hall:** its guards.
2. **The trap corridor:** pressure plates and dart holes. A Rogue wedges the plates; a Cautious party creeps through testing every stone (slow, safe); anyone else takes darts all the way along.
3. **The locked door:** a Rogue picks it (2 s), a Mage reads its runes (2.5 s), otherwise they force it (7 s). The Guildmaster can click the lever on the wall to open it at once.
4. **The crypt:** sarcophagi, more monsters, and an alcove with a chest.
5. **The Warden's hall:** the Warden (the area's toughest monster, four times over, named for the dungeon) and its guards, then the vault.

The party turns back later while underground, and climbs back up the stairs on the way home. The road-ahead panel lists the way down and each room. Clearing the rooms and the Warden deals with the site (+1 hold), as before.

**Check-up (phase 4o):** watched each new piece in the game and ran balance on rings 1-4.

- Fixes from watching: a mimic now springs out past its chest, away from the trail (it was hidden among the party). Named bosses made from ordinary monsters (a dungeon's Warden, a lair's Great beast, a story chief) are drawn half again as big. The Warden is the toughest of the area's own monsters, preferring a non-beast (it was a Tusk Boar or a winter Frost Wolf). The road-ahead panel lists the Shrine of the Old Gods and the Lost Caravan.
- Balance (expected-strength party, rings 1-4): a new area's 6-card deck pays the same as no deck; a full, secured deck pays about 12-20% more (more encounters, rare cards); 95-100% of trips come home everywhere. To keep long-tended areas from stacking too high, settlements now give +3% / +6% / +10% gold (was 5/10/15) and the Lost Caravan 30-40 gold per tier (was 45-60).

**Tribe Embassies (roadmap phase 3, `core/embassy.ts`, `ui/screens/embassy.ts`):** a new building, the Embassy (left edge of town; its plot opens at Town Hall 2 after 6 trips). Its Envoys' Hall keeps desks for 2, 4, then all 8 tribes; opening a tribe's embassy costs gold and that tribe's two ascension materials.

- **Reputation (0-100) per open embassy:** any trip home with 3 or more of the tribe in the party: +2. A **tribe quest** (five of the tribe, home safe from the tribe's own land: Old Mill Road, Ironspine, Elderwood, Cinderreach, Fen of Whispers, the Gloaming, the Drifting Spires, Barrow Fields): +10 and a Tribe Pack.
- **Milestones**, each with a Tribe Pack as a token: **Friend (10)**: Tribe Packs hold 4 of the tribe instead of 3. **Ally (30)**: the tribe's gear recipe, crafted at the embassy (450 gold and 15 of each tribe material): Hearthguard Shield, Deeprune Plate, Heartwood Bow, Cinderbrand Axe, Reedfang, Moonglass Staff, Dawnstar Mace, Gravecloak (tier 3, never sold in shops). **Kin (60)**: the Legend chain, three trials in the tribe's land (The Road; The Proving: beat every group; The Calling: nobody knocked out), ending with the tribe's Legendary hero (a second copy-pair if already owned). The Thornkin and the Fenfolk have no Legend: their chain ends with their Epic (Oakhewn, Quill), at 3 stars.
- **Tribe Packs:** five hero cards at Recruit Pack odds, 3 (or 4) of them from the tribe; no spells, no effect on the Recruit Pack bad-luck counter. They're earned, not bought: unlike the design doc's first idea, gold still never buys packs.

**Animations (roadmap phase 4):**

- **Map: fog burns away.** When an area is explored, its old fog tile sits on top, scorches amber, flares at the edges, throws a few embers and fades away (about 2.5 s), once per area.
- **Map: party banners on the roads.** Each party out has a dashed, marching road from Greyford to its area and a waving banner (Party I red, Party II blue) that moves with the trip: along the road out on far trips, then with the party's progress along its trail (out as it explores, back as it heads home), then the road home (`Game.mapProgress`). Scouts carry a small blue pennant: out for the first 30% of their trip, at the area, back for the last 30%.
- **Map: stamps.** A new trouble badge, a new site count, or a new Secured / settlement badge stamps down (big and tilted to normal, with a ring of dust), once.
- Map animations are remembered in the save (`mapSeen`, `mapStamps`; an older save starts with everything seen) and survive the Map's frequent redraws (each picks up where it is).
- **Packs:** the pack shakes, its top strip tears off and flies away while light pours out (coloured by the best card inside); the cards deal out of it one after another; turning over a Rare, Epic or Legendary throws rays of light behind the card, and a Legendary flashes the screen.

**A seamless world map (`src/art/worldTerrain.ts`):** explored land is drawn as one continuous surface under the hex tiles, so lines match from hex to hex.

- **Borders:** each hex edge between two explored areas is one wiggly line, seeded by its two corners, so both neighbours draw the same border; areas of the same kind of land merge. Edges against unexplored fog stay straight.
- **Coastlines:** each hex corner is water or land from the three hexes that share it (sea and reef count 2, coast 1, water at 3 or more), so one sea hex alone doesn't drown the land beside it. The shoreline crosses each edge at a point both hexes agree on and leaves it at a right angle on both sides, so it runs on smoothly; a sandy beach and a line of foam follow it. Shorelines are worked out from the whole world, so they don't move as land is explored.
- **Roads:** one network from Greyford out through the explored land (not over the sea or the sky): each area links to a neighbour nearer town, through the middle of their shared edge, so the roads join up.
- **Tile art as scenery:** the painted tiles keep their trees, mountains and buildings, but lose their own backgrounds and anything drawn from edge to edge (roads, streams, shorelines, bands of ground), and fade out towards the hex edge. Hex outlines on explored land are thin; selection and trouble still show strong.
- **Rivers:** one network for the whole world (`riverNetwork`), so it doesn't change as land is explored. Every hex knows its steps to the sea; springs rise in some mountain, hill, glacier, mine and snow-forest areas (28 of them), and each river steps a hex nearer the sea at a time, lower ground first, so every river ends in the sea. Rivers that meet merge and run on wider. In a hex, the rivers come in through their edges, join at one point and leave through the edge towards the sea; each crossing is the same point from both sides and the river leaves it square to the edge, so rivers run on smoothly. They're drawn under the sea (they run into it at the shore) and under the roads. Springs show as a little pool.

**Spells are rare (Grimoires super rare):**

- **Grimoires** now need 10 pieces (was 6) and never turn up in ordinary chests or clicked finds; supply contracts pay a Recruit Pack instead. Grimoire pieces come only from the rare secret paths (4%), shrine sites and the bonus for trips to the world's edge (ring 10).
- **Spells in hero packs:** at most one spell card per pack, now and then, and only once the Mage Tower is built: Recruit Packs 7%, Veteran Packs 12%, Champion Packs 20% (it used to be 10-15% per card, so most Recruit Packs had one). The spell takes the place of one of the lesser cards.
- **The Mage Tower's first scholar** brings one Common spell when it's built, so the spellbook never opens empty.
- So, roughly: 1-2 spells in the early game (the tower's, and one from about a dozen Recruit Packs), a few more in the mid game, and several in the late game as Veteran and Champion Packs come in (plus the odd Grimoire).

**The first ring pays in Novice Packs:**

- On trips to the first ring (ring 1), any pack piece but a Novice one stays what it is only 1 time in 10; otherwise it's a Novice Pack piece (`RING1_KEEP`). That covers chests, cleared trouble, secret paths, sites and everything else. The chronicle names what was actually found. Starter party, ring 1: about 0.93 Novice pieces a trip, 0.10 Recruit and 0.02 Veteran pieces (a Recruit Pack every ~50 trips).
- **Contracts** pay Novice Packs in the early days (`earlyDays`: the Town Hall still at level 1, or nothing explored past ring 1). That's bounties, scout requests and supplies; it was mainly the supply contracts (paying a Recruit Pack since the Grimoire change) and the tier-2 bounties (a Recruit Pack plus Veteran pieces) that handed out Recruit Packs early.
- Two fixes found on the way: a passing rival company no longer empties a site's hoard (or the Lost Caravan), and a lair's hoard lies on the trail just past the beast (off to the side, the party could walk by it).

**Someone looks before a discovery is decided:** on the way out, when the party is about 200 paces from a discovery, one hero runs over to it (a curious one, else a Rogue or Ranger, else the Captain), calling out ("What's this?"). The party doesn't walk past it until they're standing beside it. Only then does the choice card open ("A DISCOVERY"), and the party waits 6 seconds for the Guildmaster's word, with the bar counting down, before the Captain decides; choosing sooner sends them on at once. The time spent waiting doesn't eat into the trail: the party turns back that much later. The night camp's card opens when the party sits down at the fire, and it's decided when they get up. On the way home (a trip cut short), the Captain still decides in passing.

**Trip orders open with the town:** each order comes with the building that teaches it (`ORDER_UNLOCKS` in `core/unlocks.ts`): **Focus** with the Guild Hall at level 2, **Stance** with a Weaponsmith, **When to retreat** with a Temple, **Goals** with the Town Hall at level 3, and **waypoints on the road ahead** (Watch screen) with the Stables. Until then the party goes out on steady orders (explore, balanced, retreat at 30%, no goal; the Captain makes the calls), and the Map's orders panel says which order opens next and what it needs. Each one is announced when it opens. On the area panel, the Deck line shows from Town Hall 2 and the Settlement line once the area is secured.

**Camera fix:** the Watch screen's camera centres on the party again. It averaged everyone on the party's side, including the escort wagon and the lost traveller (Rescue goal) waiting far up the trail, which pulled the view ahead of the party. It now leaves out anyone still waiting up the trail or gone, and anyone far from the leader.

**Speech bubbles follow the speaker:** on the Watch screen, a hero's (or anyone's) speech bubble rides above their head as they move, lifting a little and fading at the end, instead of staying where they stood. A new line from the same speaker replaces their last bubble.

**Gear is class-specific (`WEARS` in `core/data/items.ts`):** each class wears only its own kinds of weapon, off hand and armor; jewelry is for everyone. Rangers take bows, daggers, quivers and light or medium armor, but no swords; only bow users (Rangers, Beastmasters) carry quivers; plate is for Warriors, Paladins and Dragonslayers; staves and robes are for the spellcasters.

| Class | Weapons | Off hand | Armor |
| --- | --- | --- | --- |
| Warrior | sword, axe, mace, greatsword, warhammer | shield | heavy, medium |
| Paladin | sword, mace, greatsword, warhammer | shield | heavy, medium |
| Dragonslayer | greatsword, axe, warhammer, sword | shield | heavy, medium |
| Ranger | bow, dagger | quiver | light, medium |
| Beastmaster | axe, bow, dagger | quiver | light, medium |
| Rogue | dagger, sword | | light |
| Bard | sword, dagger, wand | tome | light, robe |
| Cleric | mace, staff | shield, tome | robe, medium |
| Mage | staff, wand | tome | robe |
| Necromancer | staff, wand, dagger | tome | robe |

- **Robes**, new at the Armorer in three tiers (Apprentice, Embroidered, Archmage): a little armor and health plus arcana, for the casters who can't wear mail.
- **In the backpack**, gear the open hero can't wear is greyed out with a ✕: it can't be dragged or put on, and its card says so ("Elowen can't use it: a Mage doesn't wear this."). Every item card and every shop row lists who wears it.
- The old rule (any hero could use any weapon at half damage) is gone. Fights ignore anything a hero can't wear, and older saves move such gear back into the backpack.

**Gear is forged in town, rarely found:**

- **The road:** a trip brings home about one piece of gear in six (it was more than one a trip). An ordinary chest holds an item about 1 time in 50 (more with Treasure orders, a strongbox or a curious hero), an ornate chest about 1 in 7, a site's hoard and a frozen pack 3 in 10 (otherwise materials), a secret find about a third as often as before, and the Lost Caravan one time in two. Named gear (Legendary chests, sieges) and the travelling merchant are unchanged. A won siege's vault holds one Mithril piece instead of three.
- **The smithies forge to order:** the Weaponsmith (weapons, tomes, quivers) and the Armorer (armor, robes, shields) no longer sell off the shelf. Pick a piece and press Forge: the gold and materials are paid up front, the piece is at the anvil for 45 seconds (iron), 3 minutes (steel) or 8 minutes (mithril), and then it goes to the backpack with a toast. Each smithy works on one piece at a time; the window shows the piece at the anvil with a countdown bar (plus "Finish now (test)"). The Market still sells jewelry off the shelf.
- Code: `startForge`, `tickForge`, `forgeJob` and `FORGE_SEC` in `core/town.ts`, the `forge` field on the save; the drop odds are `RARE_ITEMS`, `HOARD_ITEM`, `ORNATE_ITEM` and `SECRET_ITEM` in `sim/expedition.ts`.

**Playable on phones:** narrower than 760 px (or a phone held sideways), the game switches to a phone layout (the `@media` block at the end of `style.css`):

- **Tabs at the bottom**, thumb-sized, with short names (Town, Guild); the top strip keeps the clock, gold, materials and trips under way, scrolling sideways when there are many.
- **The town** keeps its height and pans sideways under a finger, starting at the square; a building's panel slides up from the bottom.
- **Screens fold:** cards two to a row, party slots three to a row, the pack's five cards in two rows, lists and grids in one column, room tabs scrolling sideways. The hero window puts the card above its text; an item's card opens as a sheet at the bottom with its Put on button.
- **The Watch screen:** the trip and party panels start folded (tap "More" for the road ahead or the chronicle), spells and the hint sit along the bottom, a discovery's choices open as a compact sheet, and the camera zooms out a little so more of the trail fits.
- **Touch:** the map pans the browser's own way (smooth, with momentum); hints say "tap" instead of "drag" on touch screens (`TOUCH` in `ui/dom.ts`), and hover effects don't stick after a tap. Everything that was drag-and-drop also works by tapping: the hero window's party buttons and the item card's Put on.

**Field stones near town:** in the first ring only the Watchtower ruins give stone, and Town Hall 2 needs 25. Now every trip to a first-ring area whose land gives no stone (Greenhollow, the Old Mill, Brackenwood, Saltshore, Reedwater) brings home 2 + tier stone from tumbled field walls along the road (3 to 4 a trip), so the town keeps growing; hills, ruins and mountains still give far more (12-16 a trip). `FIELD_STONE` and `FIELD_STONE_RING` in `sim/expedition.ts`.

**Material icons (`src/art/materials.ts`, `src/ui/mat.ts`):** a material used to be a small square of colour next to its number, and in most lists only a word. Now each of the five has a drawn icon that reads by its shape: two logs for wood, cut blocks for stone, an ingot for iron, a tied bundle of leaves for herbs, a pegged-out pelt for hides. They are drawn in the style of the item icons (dark outline, flat fills) and checked at 14 and 16 px on the dark top bar and on parchment.

- **One helper, every place:** `matIcon` and `matAmount` in `ui/mat.ts` draw the icon wherever a material appears: the top bar, building and gear costs (the Builders' Ledger, a building's panel, the smithies, the Market's jewelry), the Market's materials, a hero's ascension needs, the Embassy's costs, a supply contract on the quest board, and the trip report.
- **With or without the word:** the top bar and the cost lines show the icon and the number only, so a cost matches the count above it at a glance and a line of four costs stays on one row; hovering gives the name (in a cost, also how many are needed and how many the guild has). Everywhere else the name stands beside the icon.
- **Top bar:** the materials chip is a little wider than before, so below 1400 px the chips sit closer and drop their labels ("Gold"), as they already did below 1250 px.

**The whole hexagon selects its area:** selecting an area on the Map did not always register. An explored area's tile is scenery painted over open ground, and only the scenery, the name plate and the badges answered a click: on Greenhollow four clicks in ten landed on nothing, on the Goblin Warrens more than half. (Unscouted tiles, which are painted all over, always worked.)

- The Map now works out which tile the pointer is in from where it is (`hexAt` in `ui/hexgrid.ts`), not from what is painted under it. Every spot of a hexagon counts, and the thin gaps between tiles belong to the nearer one.
- A press is followed from the screen and the window instead of the map's own element. The map is redrawn whenever the game changes, and a redraw between pressing and letting go used to swallow the click and cut a drag short.
- A mouse drag still pans the map and selects nothing (6 px of slack for an unsteady click); on touch a tap selects (12 px of slack) and the browser pans as before. The pointer shows a hand, and the tile brightens, over the whole hexagon.

**Places and area completion (phase 5f):** a "site" used to be a random camp or shrine a scout turned up, and a trip to one looked like any other trip. Now every area has places of its own, each found in its own way, each a piece of its own to play, and the Map shows how much of an area is found and done.

- **Every area has four or five places** (`core/data/places.ts`), always the same ones for that area in that world, each of a different kind, with a name and a line of history ("the shrine of Saint Odwin", "the tomb of Ser Edrin the Bold"). A fortress has none.
- **Each is found in its own way** (`Lead`):

  | Found by | What |
  | --- | --- |
  | Any scout searching the area | a camp or a dungeon (Greenhollow: its shrine) |
  | A scout of one class (not in ring 1) | a cache (Rogue), a lair (Ranger) or a camp (Beastmaster) |
  | A party sent with the right focus | a lair (Hunt), a cache (Treasure) or a hermit (Gather) |
  | A party out by night | a tomb |
  | Taking the area's heart | a shrine or a dungeon behind it (areas without a heart: one more for a scout) |

  - A search by a scout finds one place (sometimes two) as long as there is one that scout can find; the Map says when what is left needs another class, or a party.
  - A party comes across its place partway along the trail; it goes on the Map when the report is collected. A dead adventurer's note and a hermit's stories each mark one more place, however it is usually found.
- **A trip that goes for a place is about that place** (`setupSite`, `siteStep` in `sim/expedition.ts`). The chronicle says what it is and what it was when it comes in sight, the Watch screen shows it under the trip's name, and the party goes home once it is dealt with.

  | Place | How it plays |
  | --- | --- |
  | Camp | Two war bands; the toughest of the second is the War Chief. Then the hoard, and the camp burns. |
  | Lair | A great beast of the area (six times the health) with two guards, and its hoard |
  | Dungeon | Down the stairs: five rooms, a Warden, a vault |
  | Cache | Nobody is there. The party digs (a Rogue finds the spot at once), and the owners come back as the lid comes clear. |
  | Shrine | A choice at the altar: hold the vigil (three braziers lit one by one, a fight for each, fewer foes with a Cleric or Paladin; then the full blessing and a Grimoire piece), or leave an offering (a small blessing, no fight) |
  | Tomb | The Shade of whoever lies there, and two of the old household, wait at the door and stir when the living come in sight. Beaten, the shade bows: +15% experience |
  | Hermit | No fight. Sit and listen (+15% experience, and another place marked on the Map) or trade for remedies (the party healed, herbs for the guild) |

  - The Guildmaster chooses at a shrine or a hermit once the party stands there (12 seconds; then the Captain decides by their nature). "Leave it" sends the party home and keeps the place on the Map.
  - A place dealt with is done for good, so its hoard is paid once. (Sites used to be found again and again.)
- **Completion** (`areaCompletion` in `core/places.ts`): the area secured, its story told, its heart taken, and every place found and dealt with (a place counts twice). The Map shows the per cent under each area's name and in its panel, with the list: what is done, and for each place not yet found a rumour that says how it comes to light.
  - At 100% the guild "knows every corner" of the area: +10% gold on every trip there.
- **Old saves:** a site found before this becomes the area's place of the same kind, with its name and history; one the area has no place for is dropped.
- Measured with five heroes at the area's recommended power, 10 trips each in five areas: caches, tombs, shrines (vigil) and hermits 9-10 in 10; lairs 8-10; camps 5-10, as before the War Chief (the two full bands are what makes a camp hard).

**Fewer packs from trips:** a trip brought pack pieces home nearly every time, and with the heart's hoard, the lost treasure and the vault added, a new pack came about every other run. What is in a pack is untouched; there are simply fewer of them.

- Measured first, with the starting five and no clicks, 40 trips an area: 0.42 packs a trip on average across nine areas (0.48 to 0.63 in the tier-2 areas next to town), and pieces in the report on three trips in four or more.
- **What changed:** a chest holds a piece a little over one time in four (it was four in ten; `CHEST_NO_PIECE`); the heart's hoard one time in eight (`HEART_PIECE`, was one in five); a lost treasure six times in ten (`LOST_PIECE`, was always); a market town's stalls on every other trip (`MARKET_PIECE`, was every trip); and the sealed chest, a whole pack, comes on 5% of trips plus 1.5% a danger tier (`SEALED_CHEST`, was 8% plus 2%; 12% under Treasure orders, was 18%).
- **After:** 0.29 packs a trip on average, about 30% fewer (0.33 to 0.42 in those tier-2 areas, 0.27 in the second and third rings); a whole pack's worth from one trip on 3-13% of trips instead of 3-25%.
- Not changed: the Tavern's packs, quest and achievement rewards, a secret way's piece, the pieces for calming an area, and site hoards.

**Crossroads of every mix (phase 5e):** a crossroads was always one safe way against one hard way. Now it can also set hard ways against each other, each hard in its own fashion, and it can have three ways.

- **The mix** (`CROSSROADS_MIX`): half of all crossroads still offer a safe way and a hard one; three in ten offer two hard ways of different kinds; two in ten offer three ways (half of those with one safe way among them, half all hard). Of three ways one runs up the middle (the road, if there is one) and the others bow well out to either side.
- **Two new hard ways**, beside the ruined tower, the camp and the overgrown track:
  - **Past the great beast's den:** one huge monster (the area's toughest, at 2.2 times its health, with a name: "Great Tusk Boar") and nothing else. Its hide and a bounty for whoever brings it down.
  - **The sealed vault:** no guards; its danger is the lock and the traps. A Rogue picks it and a Mage reads its runes, cleanly. Anyone else forces it: darts for two heroes, eight seconds with a crowbar, and less inside. A strongbox's worth of gold, sometimes a pack piece.
- **The Captain weighs every way**, and between two hard ways it is the flavour that decides: a glory hound wants the great beast, a reckless Captain the camp, a greedy one the sure treasure (the tower or the vault), a curious one the track nobody knows; a cowardly one takes whatever they mind least. The party's make-up counts for the vault (a Rogue or a Mage along makes it attractive, nobody for the job makes it a poor idea). Hunt orders and a bold stance favour the camp and the den; Treasure favours the tower, the track and the vault. When the two best ways are within half a point, a coin decides between those two.
- **Waypoints name a way.** With the Stables the road-ahead panel has a button for each way (older marks that only said "the safer" or "the bolder" still work). The panel lists every way with its risk and gain, and the signpost has an arm for each, painted by danger.
- **Balance:** a crossroads with no safe way is a fight whichever way the party goes, so it stands in for one of the trail's ordinary bands.
- Code: `Fork.ways` is now a list and `Fork.pick` says which way was taken; `onRoute` (was `offRoute`) says whether a group or a chest is on the party's route; `weighWays`, `wayFit`, `captainLean` (returns the way's index). Tests: `tests/crossroads.test.ts` (12).

**The guide stays out of the way:** on the Watch screen the tutorial guide used to float at a fixed spot over the trip panel, and with the road-ahead list grown taller (crossroads, the heart's door) it covered what the player needed to read; on phones it lay over the spell bar and the discovery sheet. It could be folded away but not moved.

- **Docked on the Watch screen.** The trip panel and the guide now share the left column (`.hud-col`, with a `.guide-slot` the app moves the guide into), one under the other. If the window is too short for both, the trip panel scrolls. The game's own cards (a discovery's choices, the road banner) open over the guide, never under it.
- **Movable.** Drag the guide by its header (mouse or finger) and it floats wherever it is dropped, on every screen, kept on the page when the window changes size. "Put back" returns it to its usual place. The spot is remembered by the browser (`guildbound.guidePos`), not in the save.
- On phones the docked guide uses smaller type, and the folded trip panel shows the time and the gold again on trips with a heart (the act line had pushed the gold out of sight).
- Code: `renderGuide`, `placeGuide` and `dragGuide` in `ui/app.ts`.

**The heart and three acts (phase 5d):** a trip now goes somewhere. Measured first: before this, almost no trip reached the end of its trail. The fading light sent parties home at about four fifths of the way, barely scratched, so the last fifth of every trail was never seen and nothing built toward anything.

- **Every area has a heart.** At the far end of the trail stands a named place with a keeper, its guards and a hoard: the Robbers' Roost and the Robber Chief on Old Mill Road, the Great Den and the Pack Mother in Brackenwood, the Sunken Crypt, the Black Pool, the Whispering Ring and so on. Which one follows from the family of monsters that holds the land (`core/data/hearts.ts`, thirteen families). The Map's area panel names it and counts the times the guild has taken it, and the chronicle's second line says where the trail runs.
  - No heart on the first meadows (Greenhollow), on a siege or its razed fortress, in a lord's land (the lord's lair is its own heart), on the tutorial's walk, or when the party is sent after a site the scouts found (it goes for that instead).
- **A shorter trail that ends there.** A trip with a heart walks 72% of the old trail (`HEART_TRAIL`), plus a last stretch of about 600 from the heart's door to the heart. The light fades a little later (at 70% of the trip's time instead of 62%), and a party that has gone into the heart stays until 86%. At recommended power parties now reach the door on nearly every trip, at 50-70% of the time.
- **Three acts.**
  1. *The approach* (the first 40% of the way to the door): bands are one smaller and carry three quarters of their purse.
  2. *The deep*, past a boundary stone: full-strength bands with a full purse, and chests there are more often strongboxes and ornate chests (crates and plain chests nearer town).
  3. *The heart*: the keeper is the toughest monster of the ruling family at 3.4 times its health and 1.45 times its damage, with a name of its own, and a band of guards beside it. They take the place of the trail's last two bands, so a trip has about as many fights as before, with the hard one at the end.
- **At the door the Captain decides: go in, or go home with what the party carries.** A reckless Captain or a glory hound goes in, a greedy one wants the hoard, a cowardly one will not risk it. Above all the state of the party counts: a fresh party is drawn in, a battered one turns back, and nobody is keen with a hero down, with a rescued traveller in tow, or where the dead stay dead. Bold or cautious orders, a Hunt or Treasure focus and the Clear goal weigh in, the others can talk the Captain round, and the Guildmaster's waypoint (Stables) overrules everyone. The chronicle says who chose and why, and heroes who badly wanted the other thing say so (morale).
- **What is at stake.** Inside: the keeper's purse and the heart's hoard (gold, a load of the land's raw goods for the smiths, and a pack piece one time in five, since lowered to one in eight; no gear, which stays a rare find on the road). The sealed chest a trip can bring home is now part of that hoard: only a party that took the heart can find one. And "cleared every group" (a point of hold; the Legendary chest in the deep rings) needs the heart. Against that, the keeper is where heroes get knocked out, and every knockout costs a share of the haul.
- **On screen.** The Watch screen names the act and where the trail is bound; the road-ahead panel lists "The deep begins" and the heart's door with both choices and what the Captain means to do ("The party is in good shape: Brannoc will lead them in", "Pip is cowardly and will turn back"). On the map there is a boundary stone at the deep, two banner posts at the door and the heart itself at the end of the trail. The report says how the heart went: taken, turned back from at the door, gone into and not taken, or not reached.
- **Balance, measured** (the same party with and without hearts, eight areas, 20 trips each at two strengths, no clicks): gold is about 8% up on average, from 5% in the third ring to 25-30% on Old Mill Road (where the hoard is a big share of a small haul), and down by up to a sixth where a party at the bare recommended power loses heroes to the keeper. Knockouts moved from the trail to the heart: a party that only just meets an area's power pays for going in. Pack pieces come to about a fifth of a piece a trip more. The recommended powers are unchanged.
- **Two fixes found on the way.** A chest the Captain decided to leave to its guards used to bring its guards out anyway (in 132 of 132 cases measured), so the choice changed nothing: now only a side path or a way the party has chosen brings its fight. And the report's "groups beaten" counts only groups on the party's route, so a fight off the route can no longer stand in for one left on it.
- Code: `SimHeart`, `heartLean`, `heartForecast`, `HEART_TRAIL`, `DEEP_FROM`, `HEART_PIECE` and the door's weighing (`weighHeart`) in `sim/expedition.ts`; `heartOf`, `rulingFamily` in `data/hearts.ts`; `heartsTaken` on the save. Tests: `tests/heart.test.ts` (9).
- Not done yet: the walk home is still the old empty walk (it is shorter now, with the trail).

**Crossroads with two ways (phase 5c):** the first step in making trips feel like adventures rather than a road to follow. A crossroads used to be "step off the trail to a place and come back to the same spot, or don't". Now the trail parts into two ways that meet again further on, the party walks only one of them, and the two differ in danger and in what there is to gain.

- **A safer way and a bolder way.** Every crossroads offers one of each, and which of them runs above the other on the map is chance. (Since phase 5e a crossroads can also offer two hard ways, or three ways.)
  - Safer: **the old road** (safe and quick, nothing much to find), **the pilgrims' path** (an old shrine heals 40% and blesses the party's weapons), or **toward a cry for help** (uncertain: a reward for helping, or one time in five a trap).
  - Bolder: **past the ruined tower** (guarded; two chests), **through a camp** (a hard fight; the camp's loot chest), or **the overgrown track** (something lives there, and it *may* hold a lost treasure: 45% a rich strongbox with a pack piece and a 15% item chance, otherwise a few coins in an emptied cellar; nobody knows until the party stands on the spot).
  - A tribe's secret way (three of a tribe on their home ground) takes the bolder way's place and is always taken, as before. A siege's approach offers the road or a way through a camp.
- **The Captain chooses, by who they are.** A greedy Captain goes where the treasure is, a curious one takes the way nobody knows, a reckless one or a glory hound looks for the fight, a protective one goes where someone needs help, a cowardly or shy one keeps away from trouble, and a steady one follows the orders. The orders, the others' mood and how hurt the party is still count, and a Captain with an old grudge heads for that family's camp whatever their nature. Heroes who wanted the other way grumble (morale), as before.
- **The chronicle says who really chose.** "Ssiv (Captain, greedy) led the party toward the camp", "Elowen (Captain) let the others have their way and pushed into the overgrown track", "followed the Guildmaster's orders and…", "had a score to settle and…", or, when it was too close to call, "could not choose, tossed a coin and…".
- **Clear before the party gets there.** The road-ahead panel lists a crossroads with both ways: each one's name, its risk and its gain, a bar in the colour of its danger (green, yellow, orange, red), and a line saying which way the Captain is leaning and why. With waypoints (Stables) the Guildmaster picks the way instead. On the map the signpost has an arm for each way painted in the same colours, and what lies along each way stands beside it under a plate (hover, as with everything on the trail). The Party screen says what the chosen Captain does at a crossroads.
- **Only the way taken happens.** Whatever lives on the other way never hears the party, its chests stay shut, and the party comes home by the way it went. Nothing of the trail's own (monster groups, discoveries, landmarks, hazards, rope bridges) is set down inside a crossroads.
- Chests on their own short side paths are unchanged ("go for it" or "leave it").
- Code: `Way`, `WAY_INFO`, `wayInfo`, `chosenWay`, `offRoute`, `clearStretch`, `heroWayOpinion`, `ordersWayScore`, `captainLean` and `LOST_TREASURE` in `sim/expedition.ts`; `CROSSROADS_TEXT` in `data/captains.ts`. On the path the bolder way comes first, then the safer way backwards (never walked: it brings the line back to the crossroads, so everything drawn is a real way), then the safer way; the party steps over whichever stretch it isn't walking. Tests: `tests/crossroads.test.ts` (9).

**Choices that matter, a friendlier first hour, reasons to start again (phase 5b):** ten changes from one playtest review. (Packs are untouched: what is in them stays random, and good cards stay rare.)

*The first ten minutes*

- **The tutorial trip waits at its campfire.** The party stops there for up to 45 seconds (`TUTORIAL_DECIDE_SEC`) until the Guildmaster chooses; on later trips it is still 6. The wait doesn't shorten the trip (the day is that much longer, and the clock on the Watch screen holds still meanwhile: `standingTicks`), the party doesn't turn for home in the middle of it, and the guide moves on once the campfire is settled, whoever decided.
- **Focus opens with the end of the guide**, not with the Guild Hall at level 2: "what do we want from this trip?" is the first real order, and Gather is how a new guild gets its stone. The other orders still come with their buildings. (This replaces the Focus row under "Trip orders open with the town".)
- **A new guild's clock starts at dawn** (`GameState.dawn`, `Game.clock()`): the first look at Greyford is by daylight, whatever the hour on the shared clock. Older guilds keep theirs.
- **The Tavern's first free pack comes after 15 minutes** (`FIRST_TAVERN_PACK_MS`); after that, the full interval. Its panel no longer promises Recruit Packs to a guild that gets Novice ones.
- **A sealed chest near town holds a Novice Pack**, like every other find in the first ring, and the tutorial trip has none (it used to hand over a whole Recruit Pack one trip in ten, before packs were introduced).
- **The hero window starts smaller.** Every stat says what it is for (under the number, and in full on hover). The fight numbers appear after the first trip, the ascension box after the first pack. While the guide is on "Gear up", the backpack is at the top of the window.
- **Less noise:** no "Guide: … done" notes, the Hall of Deeds opens with the third trip (not with the first report), the chronicle's cart holds the one sword it gives, and Guidance says what it is (gold for the hand you lent, up to 25%).

*Decisions*

- **A scout no longer keeps the party at home.** Scouts are counted on their own (one in the field at first, two from Guild Hall 3; `scoutSlots`), and a party whose member is out scouting may leave without them, one hero short (`travellers`). The Map says who would stay behind and shows the power of those who would go. (This replaces "Scouts take an outing", phase 4f.)
- **Class edges and the area briefing** (`core/briefing.ts`). Every class is at its best against one kind of enemy:

  | Class | Edge |
  | --- | --- |
  | Warrior, Paladin | take 10% less from brutes |
  | Ranger | +15% damage to beasts and skirmishers |
  | Beastmaster | +15% damage to beasts |
  | Rogue | +15% damage to archers, casters and healers |
  | Mage | +15% damage to swarms |
  | Necromancer | +15% damage to brutes |
  | Cleric | the party takes 8% less from casters while the Cleric stands |
  | Bard | the party takes 8% less from archers while the Bard stands |
  | Dragonslayer | (as before) big monsters and dragonkin |

  The Map's area panel has a new block, **What to expect**: the kinds of enemy that make up the area (with their share), who in the party that would go has the edge on each, what class would if nobody does, big monsters, and grudges that apply. The hero window shows each class's edge.
- **Building specialisations** (`core/data/specs.ts`). At level 3 a building takes one of two paths, for good; its panel in town offers the choice.

  | Building | One path | Or the other |
  | --- | --- | --- |
  | Town Hall | Masons' Lodge: building takes 25% less time | Treasury: buildings cost 20% less gold |
  | Guild Hall | Drill Yard: +10% XP from trips | Barracks: heroes at home get a quarter of every trip's XP |
  | Tavern | Coaching Inn: free packs 20% sooner | Fighting Pit: parties set out with +8% health |
  | Weaponsmith | Master Forge: both smithies forge in half the time | Whetstones: +6% damage on trips |
  | Armorer | Fitting Room: a shield worth 8% of health on every hero | Quartermaster: +15% materials |
  | Temple | Infirmary: wounds heal 40% faster, healing at once costs half | Chapel of Blessings: +10% healing on trips |
  | Market | Trade House: selling pays 25% more | Caravanserai: materials cost 25% less |
  | Mage Tower | Observatory: mana returns 20% faster | Library: every spell is cast one level higher |
  | Stables | Courier Post: scouts back 30% sooner | Wagon Train: +10% gold from trips |
  | Embassy | Chancery: reputation grows 50% faster | Trading Post: tribe gear recipes cost half |
- **Jobs in town, from the hidden habits** (`core/jobs.ts`). Every building has a post for one hero who isn't in a party: a striker at the forge (smithies 20% faster), a host at the Tavern, a warden of the sick at the Temple, and so on. A hero posted where their habit takes them anyway is in their element and does twice as much (Brannoc at the forge: 40%). Nothing lists the habits: watch a hero in town for a moment (or click them) and the game notes what you saw; from then on the list for a post marks them "Often seen here". A post counts for nothing while its holder is scouting or wounded, and joining a party gives it up.

*Reasons to start again*

- **Guild charters** (`core/data/charters.ts`). A new guild is founded under a charter, chosen on a founding screen along with its name: the Free Company (a fuller purse, nothing else), or one of the eight tribes', each with a boon, a price and one of its own joining the first five.

  | Charter | Gives | Costs | Joins |
  | --- | --- | --- | --- |
  | The Crown Charter (Freeholders) | 15% more gold from trips | buildings cost 25% more gold | Rowan |
  | The Deep-hall Compact (Ironroot) | building in half the time, 25% more stone and iron | Tavern packs 30% slower | Dorrik |
  | The Greenwood Pact (Thornkin) | scouts back in half the time, harder to spot | 10% less gold | Briar |
  | The Warband (Ashborn) | 10% more damage | wounds take twice as long | Urzog |
  | The Tide-bound (Fenfolk) | 50% more herbs and hides; one Fenfolk is enough to swim | building takes half again as long | Mudtail |
  | The Night Court (Moonveil) | 15% more XP | every trip leaves at night | Pip |
  | The Oath of Dawn (Dawnwings) | 15% more healing; a knockout costs a fifth of the haul | the retreat line is 10 points higher | Caelum |
  | The Long Watch (Hollowed) | trips last 15% longer; wounds heal twice as fast | Tavern packs half again as slow | Hollis |

  Guilds from before charters have none and play as they always did.
- **A world per guild** (`setWorld` in `core/data/world.ts`). A new guild gets a world seed (or, by choice, the classic map). The first ring is the same everywhere. Further out, most hand-made areas have a guest (one more kind of monster that "has moved in", so the briefing differs from guild to guild), rings 4 to 10 are rolled again (other lands, names, monsters, lairs), and half the worlds are flipped north to south. East stays east and west stays west, so the fire-lands, the sea and everything said about who lives next to whom still hold. Older saves keep the classic map.
- **Three save slots, retiring, and what a guild leaves behind.** The Guild Hall's new panel, **The guild's books**, shows the guild's name, charter and world, the three pages (play another, found a guild on an empty one, delete), and the annals. Retiring a guild gives it a line in the annals and lets it leave one thing to the next guild founded on any page: a piece of gear from its stores, or one hero whose line carries on (the new guild gets the same card, new and untrained). The first slot uses the old save key, so an existing save is simply page one. A save that can't be read is never thrown away: a copy is kept beside it.
- **The Guild Games** (`core/trial.ts`): one trial a week, the same all week, one attempt. It names a place (a hand-made area of tier 2 to 4), a rule about who may go (only Commons; no healers; nobody to hold the line; four heroes; one of each class; three of one tribe; five strangers; everyone in the back row) and a strength every entrant is brought to (the same level, three stars, no gear). So the roster's breadth decides, not its level. The trial is fought at once by the heroes alone and scored; bronze is coming home, silver is coming home with nobody knocked out, gold is beating every group as well. Medals pay in Recruit pieces or a pack. Nothing is risked: no wounds, no XP, and the heroes stay home. The Guild Hall keeps the record. Open to guilds with 7 heroes or more.
- **The six beacons** (`core/beacons.ts`): authored goals for the generated far Marches. An old beacon stands at ring 6 in each of the six directions. Beat every monster group in its area in one trip and it is lit: from then on scouts map any land on that side of the Marches (ring 4 out) that touches land already on the map, without waiting for the guild's hold. Each pays a Champion Pack; all six is a new deed (three more). The Map marks beacon areas, and Next Goals names the nearest unlit one. In a world whose north and south have changed places the beacons go with their lands (`beaconAngle`): the Frost Lantern still stands in the cold country, which is then in the south-west.

*Under the hood*

- `core/mods.ts` is where the charter, the specialisations and the posts add up. What a party takes along (`tripMods`) is worked out when it leaves and kept with the trip, so trips still replay exactly; the town's numbers (`townMult`) are asked when needed.
- Tests: `tests/improvements.test.ts` (27 tests, one group per change above).
- Balance: class edges were measured and trimmed. The starter party (3★, level 14) at Stormcliff, where its Warrior has the edge on most of what lives there, comes home 57% of the time (80 trips), from 49% without edges; near town at 1★ nothing changes. Not measured: charters, specialisations and posts stacked on top. The recommended powers are unchanged, so they read on the safe side for a guild that has collected several of these.

**Traits and signatures do what the card says (phase 5a):** until now a hero's trait and signature ability were only words on the card. Now all 58 heroes have both, as plain data in `core/data/traits.ts` (the card's text is written from the same table), read by the fight code in `sim/expedition.ts` and `sim/signatures.ts`.

- **Traits are always on.** A few of the kinds:
  - *The hero's own fighting:* Ssiv's Venom (a quarter of every hit again as poison over 4 seconds), Briar's Ambusher (the first strike of every fight deals double damage), Wren's Bone arrows (ignore half the target's armor), Nyx's Blink (dodges the first hit of each fight), Hollis's Deathless (survives one killing blow per trip), Brannoc's Stubborn (15% less damage below half health), Embermaw's Living furnace (burns whoever strikes him in melee).
  - *Healing:* Sylwen's heals keep mending, Oss's wash over allies beside the one healed, Solenne's burn the nearest undead, Yssa's harden the skin for 3 seconds.
  - *The party, while the hero stands:* Varra's Shield wall (front row takes 10% less), Hilda's Rune-ward (allies near her), Lumen's Hymn (everyone 5% less), Edric's Chivalry (he takes a quarter of every blow aimed at the most hurt ally).
  - *The whole trip:* Tamsin's Marching song (10% faster on the road), Gorm's War drums (6% faster attacks), Rowan's Light touch (+20% gold from chests), Selune's Dreamward (no hesitating, no fleeing, low morale costs nothing), Lyra's Keen eyes (always spots ambushes, trapped chests and mimics), Runa's Rune-lit (the Guildmaster's mana returns 25% faster), Quill's Tide-eyed (one more chest by the water).
  - *Tricks:* Pip's Mischief turns one enemy on its own side for 3 seconds as each fight starts; Ixa's spells drag enemies together; Morrow raises fallen foes like a Necromancer.
  - Beastmasters' traits are about their animals, Necromancers' about the dead they raise. (The six that already worked moved into the table.)
- **Signatures unlock at 3★**, grow by a quarter at 4★, and by half at 6★ (a Legendary's last star). The hero uses it without being told: when its moment has come (any fight; two or more foes or a big one; the hero is hurt; an ally is hurt; the party is hurt; an ally is down), its cooldown has run out (14 to 40 seconds, kept from fight to fight) and, for a strike, someone is in reach. It takes the place of one ordinary attack or heal. All of them are put together from the same few pieces:
  - a strike on the target, the biggest foe, the weakest or someone in their back line (some appear beside it first), on everything near the target or around the hero, or a volley at several;
  - what it leaves: a slow, roots, a stun (bosses shake it off twice as fast), poison or fire, a mark (30% more damage from everyone), a small foe finished outright, foes dragged together, foes fooled into fighting for the party, or foes forced to attack the hero;
  - for the party: a heal (once, or over 6 seconds), a shield, less damage taken for a few seconds, +25% damage, haste, no fear, allies called to fight for a while, one knocked-out ally sung back up (once a trip), a little stolen gold or mana.

  The starters': **Brannoc: Stand Firm** (hurt: foes nearby must attack him for 3 s while he takes 20% less), **Ssiv: Venom Ambush** (appears behind the biggest foe: 150% damage and as much again as poison), **Lyra: Hunter's Mark** (120% to the biggest foe, which then takes 30% more from everyone for 5 s), **Elowen: Starfall** (80% to the target and every foe near it, more at night), **Mirela: Lantern Prayer** (the party is hurt: everyone healed for 80% of a normal heal).
- **On screen:** the hero window's Signature line says what it does at the hero's rank (the numbers are written from the data) and when it grows. On the Watch screen the hero calls it out, a ring flashes where it lands (gold for strikes, green for heals, blue for guards, pink for songs, violet for dark arts), and the chronicle names it once per hero per trip. New marks on units: stars round a stunned head, drops or flames for poison and fire, green motes for mending, a pale arc for a guard, a red reticle on a marked foe, a violet swirl on a fooled one.
- **Replays stay exact:** everything is decided from the trip's own state and dice. A kill by a fooled monster counts for the party; a brawl's kills still don't. At a fortress nobody strikes across the wall or up at the towers with a signature, and nobody appears behind the lines.
- **Balance** (80 trips each, no spells; "home" = didn't retreat):

  | Party | Without either | With traits | With traits and signatures |
  | --- | --- | --- | --- |
  | Starters, 1★, near town (Greenhollow, Brackenwood, the Old Watchtower) | 98-100% home | 99-100% home | (no signatures below 3★) |
  | Starters, 3★, level 14, at Stormcliff (tier 4, well under strength) | 30% home | 39% | 49% |
  | Varra, Kragga, Grimgar, Ashka, Seraphiel, 3★, level 13, at Stormcliff | 56% home | 86% | 99% |

  For the starters that is worth about three hero levels (the same party without either comes home 33% of the time at level 16 and 57% at level 18); a party picked to fit together gets a good deal more out of it, which is the point of the design ("how well they fit together matters more than their raw power"), and the one to watch if the middle game turns out too easy. The first hours don't change. Power and the Map's recommendations still count only stats and gear, so they are a little on the safe side for parties with good traits and three stars.
- Tests: `tests/traits.test.ts` (every hero has both, in plain words; each kind of trait; signatures locked below 3★, used above, replayed exactly; a printed comparison).

**New card art (phase 3r):** every card is redrawn in the style of the final card design (Brannoc's card in the concept canvas).

- **Frames by tribe material:** Ironroot iron, Freeholder oak and brass, Thornkin bark, Ashborn obsidian with ember edges, Fenfolk verdigris, Moonveil moon-silver, Dawnwings white gold and Hollowed bone. Each has rivets, corner brackets, a name plate, the tribe's emblem, a class badge, a rarity ribbon and a parchment panel. Epic and Legendary cards get gems and a glow; Legendary cards add a foil sheen.
- **Painted portraits** (`src/art/portraits.ts`): a bust over the tribe's home.
  - Homes: a dwarf hall at dusk, farmland and a windmill, a sunlit forest, a volcano, a misty marsh, a moonlit night with moths, cloud spires, and a graveyard in the mist.
  - Each tribe has its own head: dwarves, elves with long ears, tusked Ashborn, frog-eyed Fenfolk with fins, moth-folk with antennae and dark eyes, winged Dawnwings, and pale Hollowed with glowing eyes.
- **Every hero has a persona:** hair, beard, brows, eyes and mouth set to their character, tells and a prop of their own. Some examples:
  - Brannoc: the broken horn, the scar, the gap tooth and the pipe.
  - Mirela: her lantern.
  - Rowan: a cap and a coin.
  - Tamsin: winking under a feathered cap.
  - Dorrik: a lit bomb.
  - Faelan: a mushroom hat.
  - Ssiv: sticking his tongue out.
  - Pip: sweating behind his lantern.
  - Morrow: a bone crown.
  - Bruni: a singed beard.
  - Beastmasters have their animal peeking in.

  Distinctive hair isn't hidden under the class's usual hat. All 58 heroes and the 8 secret ones are covered (secret ones show as silhouettes until found).
- **Spell cards** use the same frame in arcane silver, with the sigil glowing in a circle of runes.
- **Speed:** each card's art is drawn once and cached as an image. Names, stars, levels and text are laid over it in the game's fonts, so they stay crisp at any size.
- **Every card is 5:7, the pack's shape.** Opening a pack deals the cards at exactly the pack's size, all five the same, with backs in the pack's colours and seal. The hero window shows the card large.
- The Deeds screen's prestige portraits use the new busts. The map sprites are unchanged.

**Scouting, sites, captains and secret heroes (phase 3q):**

- **Scouts open the map.** A party can't go anywhere unmapped. Scouts are Rangers, Rogues and Beastmasters, plus a few curious others: Tamsin, Faelan, Ixa, Pip and Lumen.
  - Send one from the Map. A scouting trip is a timed job for that hero alone, settled when it ends: scouting time by ring plus the road (scouts travel light), and Rangers are 15% quicker.
  - The odds depend on the scout's power against a fifth of the area's recommendation: about 95% at full strength, 70% at three quarters, 40% at half. Thornkin get a bonus in forests and haunted woods; Rogues and Moonveil a small one everywhere.
  - A scout who is spotted comes back wounded. In a skull area there's a 35% chance they don't come back.
  - Areas that need a tribe ability need a scout of that tribe: only a Fenfolk scout can swim out to a sea area.
  - While scouting, a hero is away: their party can't leave until they're back.
- **Searching known land finds sites.** A scout searching a mapped area finds one of its places, sometimes two. (Since phase 5f every area has places of its own, found in different ways and each played its own way: see "Places and area completion" above. The table below is how sites were at first.)

  | Site | What's there |
  | --- | --- |
  | Camp | Two war bands guarding a hoard |
  | Lair | A great beast of the area (six times the health) with two guards, and its hoard |
  | Dungeon | Three rooms of monsters, then a vault |
  | Cache | Loot under a light guard |
  | Shrine | Heals the party, steadies their blows and leaves a Grimoire piece |

  - On the Map, choose "Go for" a site. Sites sit partway along the trail, and a site trip gets 20% more time.
  - A site that's dealt with is gone; one that isn't stays for another try.
  - Hoards pay gold, pack pieces (Champion pieces from tier 5) and sometimes an item (otherwise a heap of materials).
  - Slaying a Deep Marches lair beast counts for the Legendary chest.
- **Site balance**, for a party at the recommended power:
  - caches and shrines almost always;
  - camps 4–6 in 6;
  - lairs 4–6 in 6;
  - dungeons 3–4 in 6, for about 1.5–1.8 times a normal trip's gold plus the vault.
- **On screen:**
  - Map tiles show gold badges for found sites and a blue eye for scouts on the way.
  - The top bar has a chip per scout.
  - The Guild Hall has a Scouts panel with recent reports.
  - The tutorial has a new step, "Scout new land" (11 steps now), and Next Goals points at scouting early on.
  - Cartographer contracts are done by scouts.
- **Every hero is a different Captain.** 20 styles, from born leaders to people who should never be asked:

  | Grade | Styles |
  | --- | --- |
  | Great | Born to lead: +10% damage, gold and XP (Solenne, Aldric, Marta) |
  | Good | Drillmaster (+15% XP), Quartermaster (+30% materials), Pathfinder (+20% walking speed), Shadow (strikes first in every fight), Field medic (+20% healing), Lucky star (more glints and a chest), Inspiring (+8% damage and healing) |
  | Mixed | Bulwark, Hothead, Treasure nose, Miser, Scholar, Glory-seeker (bigger fights for more gold and XP), Dreamer, Grim, Worrier |
  | Poor | Tyrant (Embermaw: a brilliant fighter, an awful boss), Hopeless with maps (Pip) |
  | Plain | Mudtail, Ossian |

  It's shown in the hero window, the Party screen (colour-coded), on the Captain buttons and in the Map's orders. The chronicle names the style.
- **Secret heroes: one per tribe**, each breaking their tribe's mould:

  | Tribe | Hero |
  | --- | --- |
  | Freeholders | Marta the Lost Heir (legendary rogue) |
  | Thornkin | Oakhewn the Bark-Knight (warrior) |
  | Ironroot | Runa Deepglow (legendary mage) |
  | Ashborn | Yssa Emberpriest (cleric) |
  | Fenfolk | Quill Tidewatcher (ranger) |
  | Moonveil | Sable the Moonblade (legendary warrior) |
  | Dawnwings | Corvin Featherthief (rogue) |
  | Hollowed | Lament the Last Song (bard) |

  - They're never in packs until found. They join on their own when the guild does something that catches their eye, after which they can also turn up in packs.
  - The Heroes screen shows only silhouettes and a rumour each; the conditions are in `src/core/secretHeroes.ts`.

**Spell rework and mid-game balance (phase 3p):**

- **Spells start locked.**
  - A new guild has no spells. Building the **Mage Tower** opens the spellbook: 2 slots at level 1, then 3, 4 and 5 (a new level 4, which needs Town Hall 4).
  - Hero packs only mix in spell cards once the Mage Tower stands. Grimoires are always all spells, and cards found early wait in the collection.
  - The tutorial's "Lend a hand" step is now about clicking glints. Its gift pack is all heroes.
  - Older saves keep the slots they had: loading one raises its Mage Tower by a level.
- **Commons are blessings.** Three new spells, each lasting 30 seconds with a 45-second cooldown:
  - **Fortune's Favor:** +50% gold from foes, chests and glints, and glints twice as often.
  - **Bountiful Harvest:** double materials.
  - **Sage's Insight:** +50% XP.

  Each level adds 20% to the bonus. Reveal stays common, and the Watch screen shows running blessings with a countdown.
- **Damage is rarer:**

  | Rarity | Spells |
  | --- | --- |
  | Uncommon | Healing Rain, Haste, Ward against Fear, Entangling Roots, Stoneskin |
  | Rare | Rallying Cry, Lightning Strike, Frost Nova |
  | Epic | Fireball |
  | Legendary | Meteor, Second Wind |

  Lightning, Fireball and Meteor hit a little harder for it. 15 spells in all.
- **Power now counts gear.** On the Map and Party screens and in the hero window, power includes weapons, armor and jewelry. Hero cards still show the hero alone.
  - The old "recommended" ignored gear, which made the mid game look harder than it was. Over 40 trips, a party following it never once lost a hero.
- **New recommendations, fitted from test runs** (a sweep of levels 4–28 × no gear to Mithril × tiers 2–7, plus the Deep Marches runs):

  | Tier | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | Recommended power | 400 | 480 | 800 | 1,100 | 1,300 | 1,650 | 2,200 | 2,800 | 3,500 | 4,200 |

  The Map says whether a trip is comfortable, risky (within 15% under), dangerous or too dangerous.
- **What that gives,** in a 70-trip run of a fresh guild:
  - at the recommendation: about 84% of trips come home clean, 12% with a hero knocked out, and 4% retreat;
  - one tier above: about 70% retreat;
  - tier 5 by about trip 40, and average level 15–18 by trip 70.
- **The early stone wall:**
  - Town Hall 2 now needs 30 stone (was 50).
  - The first Market level needs no stone (was 5), so you can always buy stone.
  - Without this, a guild could sit at Town Hall 1 for 20 trips with thousands of gold it couldn't spend.

**Playtest pass (phase 3o):** a fresh game played through the tutorial and about 30 early trips (to ring 3), then the late-game screens. Fixes:

- **The tutorial guide no longer covers what it asks for.**
  - On the screen a step is about, it's a banner at the top of the page.
  - Elsewhere it floats in the corner, and the page has room to scroll out from under it.
  - Before, it hid slot 1's buttons on the Party screen, the Recruit Pack's Open button, and the bench (where the new hero goes).
- **Escape closes the window on top.**
- **Next Goals says what the Town Hall is short of** (for example "34 stone") and where that turns up, and mentions that the Market sells materials. Stone was the early bottleneck: none of the first areas give it.
- **The Market:**
  - buys materials 25 at a time, as well as 5;
  - shows named gear in gold with its lore;
  - asks before selling a piece of named gear.
- **Times over an hour show as h:mm:ss.** Before, the top-bar trip chips and the Tavern timer read "245:01".
- **The top bar:** Essence and Starshards have icons, so they still make sense when narrow windows hide the labels.
- **Small things:**
  - no more "+0" floating over heroes already at full health;
  - "Construction finished: Tavern." (it used to print the internal id);
  - a brand-new guild is welcomed, not "welcomed back";
  - "1 pack opened";
  - the prestige cards' "UNLOCKED" no longer runs into a long class name.

**The Siege of Dragonmaw (phase 3n):** the last and hardest large battle. It is fought at the Wyrm Throne, ring 9, the heart of the Dragonmaw range east of Greyford: tier 9, a skull area, and 160 minutes on the road each way.

1. **The approach:** cultist camps and drake nests on the side paths. Each one cleared means two fewer waves of the brood.
2. **The altars:** three blood altars on the field keep summoning cultists (and the odd wyrmling) until they are broken. Melee heroes go for a nearby altar.
3. **The brood:** waves of drakes, wyrmlings and cultists come down the mountain while the Elder Wyrm circles overhead.
   - Every 10 seconds she breathes fire on a spot shown on the ground just before it lands. It hits for a fifth of each hero's health (half for Ashborn) and leaves burning scorch for 14 seconds.
   - Three clickable **ballistas** stand at the field's edge. Each bolt that hits makes her break off her next pass and takes 12% off her health when she lands (up to three bolts).
4. **Kalvorax the Elder Wyrm:** she lands in front of her cave with two drakes. Below half health she rears up, breathes fire across the field and calls three more drakes.
5. **The hoard:**
   - double the usual vault gold, a Mithril item and a piece of named gear;
   - 3 Starshards, plus the Legendary chest for a slain lord (more Starshards and a likely second piece of named gear);
   - 4 Veteran and 3 Champion pieces, and a sealed chest.

   The Elder Wyrm counts as a full-grown dragon for the Dragonslayer, and Dragonmaw stays quiet for two weeks.
- **Balance**, from test runs (wins out of 8, no spells):

  | Who went | Wins |
  | --- | --- |
  | One party, awakened three times, named gear | 0 (overrun by the brood) |
  | Both parties, awakened twice, Mithril | 1 |
  | Both parties, awakened three times, Mithril | 4 |
  | Both parties, awakened three times, named gear | 6 |
  | The same, clicking the ballistas | 8 |

  It's built for both parties together.
- **Fixes along the way:**
  - The altars (and the barrow tombs) are no longer announced as an "Ambush!".
  - Encounter lines now say "an Ash Cultist", and named bosses get no article.
  - At Dragonmaw, standing in scorch gets one chronicle line for the whole party instead of one per hero.

**Rings 8 to 10: the Deep Marches (phase 3m):**

- **330 areas:** the map now runs to ring 10. Rings 8–10 add 162 generated areas, and every one of them is a skull area (heroes knocked out there can die for good).
- **Danger tiers 7–10:** ring 8 is tier 7–8, ring 9 is 8–9, ring 10 is 9–10. Above tier 7 monsters grow faster again, because these rings are made for awakened heroes. The deep tiers don't add the extra skull toughness that the three ring-4 skull areas have.
- **Long roads:** 100 minutes each way to ring 8 (about 3.7 hours in all), 160 to ring 9 (about 5.7 hours), and 240 to ring 10 (about 8.4 hours), as the design's 3–12 hour scale says.
- **The Stables** (new building, 3 levels) cut the road time to rings 5 and out by 15%, 30% or 45%. The cut is fixed when a party leaves.
- **Lords in their lairs:** about a quarter of deep areas have a lord at the end of the trail, picked by terrain:
  - an Elder Dragon in the fire-lands;
  - a Frost Wyrm in the snow;
  - a Stone Titan on the peaks;
  - the Grey Alpha in the woods and plains;
  - a Dread Lord among the dead;
  - a Leviathan by the sea and marsh.

  Drakes join the fire and mountain monsters. A Frost Wyrm counts as a full-grown dragon for the Dragonslayer.
- **Legendary chests:** slay the lord, or clear every group, and the party brings home a Legendary chest. It holds Starshards (more for a slain lord and deeper rings) and sometimes a piece of named gear. Ordinary chests out there can hold a Starshard too.
- **Named gear:** 12 one-of-a-kind items that are never sold in town, shown in gold with a line of lore. Examples: Dawnbreaker, Whisper, Starfall, the Ember Staff, Wyrmscale Mail, the Aegis of Greyford and the Crown of the Marches.
- **Awakening:** a hero at their last star and level cap can be awakened on the Heroes screen with Starshards and gold, up to three times:

  | Awakening | Cost | Each one gives |
  | --- | --- | --- |
  | First | 3 Starshards, 2,500 gold | +5 level cap, +10% every stat |
  | Second | 6 Starshards, 6,000 gold | +5 level cap, +10% every stat |
  | Third | 10 Starshards, 12,000 gold | +5 level cap, +10% every stat |

- **More pieces for the road:** coming home from ring 8 adds two Champion and two Veteran pieces; ring 9, three Champion and a Veteran; ring 10, four Champion and two Grimoire.
- **New achievements:**
  - Into the Deep (explore ring 8): a Champion Pack.
  - World's End (explore ring 10): two Champion Packs.
  - Lord of the Deep (slay 3 lair lords): two Champion Packs.
  - Awakened (awaken a hero): 3,000 gold.
- **Map:** the map can now be zoomed (+ and − buttons) and dragged. It opens centred on the selected area, and ◎ jumps back to it.
- **Balance:** test runs, 12 trips each, without spells, with a 30% retreat rule. Lords are the hardest fights; at tier 10, a fully awakened party in named gear wins about 5 in 12.

  | Party | Tier 8 | Tier 9 | Tier 10 |
  | --- | --- | --- | --- |
  | Legend (level 40, 5★, Mithril) | 8 | – | – |
  | Awakened once | 12 | 2 | 0 |
  | Awakened twice | 12 | 7 | 0 |
  | Awakened three times | 12 | 10 | 6 |
  | Awakened three times, named gear | 12 | 12 | 10 |

  A legend party wins all 12 trips at tier 7. Deaths are common for parties out of their depth.

**Rings 5 to 7: the far Marches (phase 3l):**

- **168 areas:** the map now runs to ring 7. Every hex has an area: the gaps in ring 4 are filled, and rings 5–7 are new, 119 generated areas in all.
- **Generated, but each direction keeps its character:**
  - east: fire;
  - north-east: peaks and sky islands;
  - north: snow and old forest;
  - west: the sea (Fenfolk only), and sky islands (Dawnwings only);
  - south-west: marsh and haunted woods;
  - south: barrows and plains.

  Names, monsters and descriptions come from per-terrain tables. The same map comes out every time.
- **Travel time:** far trips include a road out and home on top of the adventure: 15 minutes each way for ring 5 (about 45 minutes in all), 35 for ring 6 (about 1.5 hours), 70 for ring 7 (about 2.5 hours). On the road, the Watch screen shows a countdown, and spells and clicks wait for arrival. The report comes when the party is home. The Map shows the full trip length.
- **The long road pays:** returning from ring 5 adds a Veteran piece; ring 6, two Veteran and a Champion; ring 7, two Champion and a Veteran. Exploring ring 7 earns the Edge of the Map achievement (a Champion Pack).
- **Danger:** tiers above 4 now grow faster. A strong party handles tier 5 and about half of tier 6; an endgame party handles most of tier 7. Skull areas were retuned to stay as dangerous as before.

**More large battles (phase 3k):** sieges now come in kinds that share one engine (approach, then the battle, then the boss and the hoard; razed for two weeks after a win).

- **Barrow Uprising** (ring 4, south-west of Mirewood): an open barrow field with no walls. Four tombs keep raising the dead until the party breaks their seals (melee heroes go for a seal when one is close). Clickable holy water scorches the dead and cracks seals. With every seal broken, the Barrow King rises from the great mound and calls more of his guard when hurt.
- **The Bandit King's Hold** (ring 4, past Old King's Road): a stockade with crossbow towers, waves of bandits and war beasts, and the Bandit King in the keep. Three cages in the courtyard hold prisoners: break a cage, or click the prison key by the gate, and three freed prisoners join the fight. They aren't party members, so they get no XP or wounds.
- **Balance:** both sit alongside the Goblin Fortress. A party at the expected tier-4 strength wins 3–5 sieges in 8 without spells, and a strong party nearly always wins.
- **The Cinder Legion** (ring 6, in the fire-lands east of Greyford, 35 minutes on the road each way):
  - A burning plain. Ranks of imps, magma hounds, ash goblins and fire elementals march in while fire fissures open and the burning ground spreads.
  - Heroes standing in fire burn every second. Ashborn walk through unharmed, and fire creatures heal in it.
  - Frost Nova and clickable water cisterns put fires out.
  - The Cinder Lord waits at his black spire, and sets the ground around him alight when hurt.
  - Balance: an endgame party (level 30, 4★, Mithril) wins about half the time, and 7 in 8 with three Ashborn.
- **The Siege of Dragonmaw** (phase 3n): see below.

**Day, night, seasons and road events (phase 3j):**

- **Day and night:** a world clock runs one cycle per hour: 45 minutes of day, then 15 of night. At night, spirits and wolves join the monsters, Moonveil heroes are 15% stronger, glints are worth 50% more, and the battle map darkens around the party's lantern light.
- **Seasons:** each lasts a real day.
  - Spring: +50% herbs.
  - Summer: one more chest per trip.
  - Autumn: +30% wood and hides.
  - Winter: frost wolves appear, frozen streams speed up marsh and coast trips, and snow covers the map.
- **A trip keeps its conditions:** it uses the time and season it left in, so replays stay exact. The top bar shows the clock and season, and the Map explains what leaving now means.
- **Road events:** about a third of trips meet one of these.
  - **A travelling merchant:** click the cart to buy a good item plus tonics for the party, paid from the trip's gold.
  - **A rival company:** bold orders, or a reckless or glory-hound Captain, means a fight worth extra gold. Otherwise the rivals empty the next chests first.
  - **A sudden storm:** slower going, ranged attacks weaker, no glints, and rain on the map.

**Endgame permadeath (phase 3i):**

- **Three skull areas (tier 5):** Dragonmaw (with the Elder Dragon in its lair), the Bone Wastes and the White Silence. They sit in ring 4, as an early taste of the skull lands; the Deep Marches (rings 8–10, phase 3m) are where the real skull country begins.
- **Danger and reward:** monsters there are much tougher than the tier says, and gold is 60% richer.
- **Death:** a hero knocked out there dies for good, unless:
  - a Phoenix Feather (Market level 3, 900 gold) burns to raise them, after which the feather is gone;
  - a Cleric or Paladin drags them out (once each per trip);
  - or Second Wind raises them before the trip ends.
- **On screen:** the map warns with a ☠ badge and panel, and asks before sending anyone. The report names the fallen. Their gear returns to the storehouse, and the Guild Hall's Hall of the Fallen keeps a plaque for each, with some Essence returned.
- **Dragonslayer:** slaying the Elder Dragon unlocks the class. In tests an endgame party (level 30, 4★, Mithril) wins at Dragonmaw about 5 times in 8.

**Tutorial (phase 3h):** a guide panel walks a new player through ten steps, pulsing the tab it points at:

1. Read a hero card.
2. Form the party.
3. Send the first trip (heroes can't be knocked out on it).
4. Cast Healing Rain and click a glint.
5. Collect the report (it brings starter gear and Tavern materials).
6. Equip the sword, shield, jerkin and ring.
7. Build the Tavern.
8. Open its gift pack (a Rare hero and a spell card guaranteed).
9. Put the Rare hero in the party.
10. Send a trip alone.

While the tutorial runs, area trouble and contracts wait. Afterwards the quest board opens and a Next Goals panel points to the Weaponsmith and Town Hall level 2. "Skip tutorial" still gives the starter gear and the gift pack. Older saves skip it automatically.

**Packs from pieces, and the quest board (phase 3g):**

- Gold no longer buys packs. There are four pack types, each put together from its own pieces:
  - **Recruit** (5 pieces): the usual odds.
  - **Grimoire** (6): spell cards only.
  - **Veteran** (8): no Commons, a Rare or better guaranteed.
  - **Champion** (12): Rare or better only, an Epic or better guaranteed.
- **Pieces** come from chests (better ones in more dangerous areas), glints the Guildmaster clicks, secret paths, cleared trouble and the fortress vault.
- **Whole packs** come from sealed chests, the Tavern, achievements and the quest board.
- **Quest board** in the Guild Hall: three contracts at a time (bounties, scouting, supplies, ending trouble, storming the fortress, coming home unhurt). They pay in packs; finished or dropped contracts are replaced 20 minutes later.

**Area states (phase 3f):** the world changes while the guild is busy. Every 45 minutes a world event happens (caught up after time away, capped), and never more than three areas are troubled at once.

- **Infested:** a goblin camp moves in, right across the trail.
- **Corrupted:** fae gloom: spirits join the monsters, morale drops, and a Gloom Heart has to be destroyed.
- **Besieged:** while Gnashgut's Fortress stands, its warbands raid areas within two tiles. Razing the fortress scatters them.
- **Clearing trouble:** a trip that clears it calms the area and shields it and its neighbours from new trouble for 8 hours. Troubled trips are harder but pay more (in tests, 35–65% more gold).
- **Ignoring trouble:** it spreads to a neighbouring area after 3–5 hours.
- **On screen:** troubled areas get a coloured border and badge on the map. Their panel explains the trouble and shows when it will spread, the Guild Hall lists all current trouble with "Show on map", and the Watch screen states the goal.

**Tribe map abilities (phase 3e):** with 3 or more of a tribe in a party:

- **Gated areas (ring 4):** four new areas, alongside the three from phase 3a:
  - the Cinder Caldera (Ashborn cross lava);
  - the Veiled Glade (Moonveil; it doesn't even show on the map unless a party has 3+ Moonveil);
  - Blightmoor Crypts (Hollowed walk cursed ground);
  - Thornheart (Thornkin slip through unseen).
- **Secret paths:** in its home terrain, every tribe finds a side path nobody else sees, and always takes it. Freeholders find hidden villages, Thornkin elf-paths, Ironroot ore seams, Ashborn lava paths, Fenfolk sunken wrecks, Moonveil spirit gates, Dawnwings cliff-top eyries, and Hollowed sealed crypts (with guards). They pay out in gold, materials and items; some also heal or refill mana. The map lists the secret paths an area can hide.
- **Travel perks:** Freeholders travel 25% faster on farmland and plains, so trips there end sooner. In forests, Thornkin move unseen: only groups right by the trail notice the party, the party strikes first, and reckless heroes are held back.
- **Balance:** abilities change where a party can go, not how strong it is. In tests, a matching tribe party at tier-4 strength returns from the new areas about as often as from other tier-4 areas.

**A second party (phase 3d):**

- Guild Hall level 3 founds Party II. Each party has its own five slots, rows and Captain. A hero belongs to one party at a time; picking a hero from the other party (while it's at home) moves them over.
- Both parties can be out on different trips at once. The top bar shows a chip per trip, the Watch screen has a switcher, and reports queue up in the Guild Hall ("Next report").
- On the Map, "Who goes" picks Party I, Party II, or, for sieges, both together.
- The spellbook is the Guildmaster's: every trip takes its own copy of the spells, with its own mana.
- Older saves are upgraded: their party becomes Party I. A third party is planned for later.

**Large battle: the Goblin Fortress (phase 3c):**

- Gnashgut's Fortress sits in ring 4, next to Thornback Ridge and Ember Rift. A trip there is a siege, about twice as long as a ring-3 trip, with about a hundred goblins over the whole battle.
- **Approach:** both side paths lead to goblin camps. The Captain decides whether to take them, and each camp cleared means two fewer waves at the gate.
- **Breach:** the party breaks the gate while archers shoot from the towers. Melee heroes can't reach the towers; nobody crosses the wall until the gate is down.
- **The horde:** waves of 14 (spearmen, archers, wolf riders, bombers and shamans) pour through the gateway, up to about 40 at once. The party holds the gateway, so goblins bunch up in the gap. Once it's quiet, the heroes go after stragglers.
- **The keep:** Warlord Gnashgut and his Ironguard. The warlord rages below half health.
- **The player helps:** spells on the packed horde, and powder kegs to click (one by the wall, two inside the gate) that blow up goblins and crack the gate.
- **Aftermath:** the vault holds 1,000 gold, a Mithril item and a sealed chest. The fortress then lies razed for two weeks; until it is rebuilt, a trip there is a short visit to the ruins. Winning earns the Fortress Breaker achievement.
- **Two parties together:** with a second party, both can march to a siege as one force of 10 heroes, led by Party I's Captain.
- **Balance, without spells or kegs:** a party at the expected tier-4 strength wins about half its sieges, a strong party nearly always wins, and a weak one never gets past the camps.

## Code layout

| Folder | What's in it |
| --- | --- |
| `src/core` | Rules with no graphics: data, heroes, packs, save state |
| `src/core/sim` | The expedition simulation (10 ticks per second, deterministic) |
| `src/art` | SVG generators: hero and enemy sprites, card art, and the town of Greyford |
| `src/render` | PixiJS view of a running expedition |
| `src/ui` | HTML screens: the town, Guild Hall, Heroes, Party, Packs, Map, Watch |
| `tests` | Vitest tests for the core |
