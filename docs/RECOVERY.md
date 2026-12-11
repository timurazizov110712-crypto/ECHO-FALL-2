# The original campaign

**ECHOFALL — The Shattered Atlas** was recovered as a standalone HTML game. The original campaign is bundled in `legacy/ECHOFALL.html` and opens from **Play the original** on the ECHO FALL 2.0 title screen.

The preserved file has 75,318 bytes and SHA-256 `fb65e90b74aca8947bd0ea2bf33682dc7510e438dafc56205ab7e9701e8a32ec`. A test verifies the checksum and the original save key.

## Architecture and mechanics

**ECHOFALL — The Shattered Atlas** is a procedural 2D browser game. One HTML document owns the canvases, DOM overlays, stylesheet, inline JavaScript and generated audio. Static inspection found one stylesheet, one script, 93 named functions and no external HTTP asset references. The game draws landscapes, structures, enemies, particles, atlas and player with Canvas 2D paths, gradients and text. Web Audio oscillators produce its sound cues. There are no original 3D meshes, texture atlases, recorded voices or animation clips to convert.

| System | Recovered behavior | Treatment in 2.0 |
| --- | --- | --- |
| World and story | An 8,000 × 5,500 logical world with six regions, sixteen named sites, four anchors, four regional guardians and the final encounter at the Fracture Spire. Captain Mira, Ivo and Nyra establish Haven's story, equipment and exploration. | Lowwater is a new Tidefen Coast district. Mira calls from Haven, Ivo supplies the receiver design and Nyra's atlas records visited sites. The full six-region campaign remains playable in Classic. |
| Echo Sight | Investigating the Echo Stone unlocks an energy-gated scan that reveals caches and guides the player to anchors. | Q reveals equipment signals and the hidden roll call, traces a wave across surfaces and briefly reconstructs a walkable deck. Listeners investigate the sound. A stone at Workers’ Row carries a recovered inscription. |
| Echo Clone | A four-second rolling history of movement and shots drives a translucent replay with a recharge time. | F replays four seconds of 3D movement. Recorded discharges can interrupt listeners and the moving clone can draw pursuit. |
| Combat and movement | A pulse weapon, dash, Nova Pulse, shield, energy, critical hits, ranged wisps, stalkers and turrets. Guardians unlock anchor restoration. The hoverboard is an Ivo upgrade. | First-person acceleration, sprint, crouch and jump support the new terrain. A short-range Nova circuit uses craftable arc cells. Crouching, line of sight, cover, sound and patrol routes offer ways past the machines. |
| Progress | Shards fund six workshop upgrade lines. XP raises stats. Caches, lore tablets, liberation of camps, safe travel and quest flags persist. | Echo shards and salvaged parts fit the capacitor. Survey, salvage and missions earn XP, with a larger stamina reserve at Field Operator. A recovered roll call changes the epilogue. |
| Rendering and state | A single animation loop updates globals shared by UI, AI, quests and Canvas drawing. A local version-4 save tracks the player, discoveries, caches, enemies and anchors. | Simulation, layout, pathfinding, render assets, UI and persistence are separate modules. Lowwater uses its own versioned save. The Classic entry runs the original document and retains its original save key. |

## Engine decision

The recovered version already had a useful distribution format: one HTML file, no installer and no runtime account. Canvas 2D has no depth buffer, perspective scene, shadow pipeline or skinned 3D assets to carry forward. Three.js supplies WebGL 2 rendering while retaining JavaScript, Web Audio and the offline file workflow. Godot or Unity would require rebuilding the campaign systems and changing the delivery format. A native-engine port offers little immediate benefit for this district on an M1 with 8 GiB.

The renderer batches static geometry by material, chunks foliage, reuses textures, caps display scale, and updates a bounded shadow map selectively. Low Power reduces render resolution and disables shadow-map rendering. Save data, objective logic and collision tests run independently of the renderer.

Classic saves stay under the original browser storage key. Browsers may give different local files different storage origins. To continue an existing Classic save, use the original file in the browser where it was played.
