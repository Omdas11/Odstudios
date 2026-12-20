# Jonaki: Blade of the Hills - design

2D pixel metroidvania for ODStudios, inspired by Ori / Hollow Knight /
Swordingo in feel, original in world and art. A small firefly spirit
with a leaf blade crosses the darkened Haflong hills to relight the
five shrine lanterns.

## Core mechanics
- Run, variable-height jump, coyote time, jump buffering
- Leaf-blade slash (3-hit feel, knockback, pogo bounce on enemies/spikes)
- Health: 5 firefly masks; soul meter fills on hits, hold heal to restore 1
- Lantern checkpoints: respawn + save (localStorage)
- Shards: currency dropped by enemies, spent later on charms
- Ability gates: each zone grants one movement ability that opens
  earlier zones' blocked paths (metroidvania loop)
- Touch controls on phone, keyboard on desktop

## World map (5 zones, one connected map)
1. Misty Foothills - tutorial, slash, first lantern, walker enemies
2. Bamboo Hollow - unlock Firefly Wings (double jump); flyer enemies
3. Sunken Tea Terraces - unlock River Dash (air dash); spitter enemies,
   water hazards
4. Stone Shrine Caves - unlock Gecko Grip (wall climb); brute enemies,
   dark rooms lit by the hero
5. Skyroot Canopy - all abilities combined; boss: Shadow Hornbill
   (dive, feather volley, summon phases); relight the great lantern

## Enemies
- Crawler: ground patrol, 2 HP
- Drifter: sine-wave flyer, 1 HP (zone 2+)
- Spitter: stationary, aimed seeds (zone 3+)
- Brute: slow, armoured front, 6 HP (zone 4+)
- Boss: Shadow Hornbill, 3 phases (zone 5)

## Build order
- v1 (Muse): Zone 1 playable end to end - movement, combat, crawlers,
  spikes, lantern checkpoint, shrine goal, touch + keyboard
- v2 (GPT refine): art pass, animation, sound, balance
- v3: Zones 2-3 + double jump + dash, map screen, charms
- v4: Zones 4-5 + boss, cloud save via existing /api/saves
