# ECHO FALL development progress

**Current release** 2.0.0-slice.2, *The Lowwater Relay*

**Date** 10 December 2026

The 3D district, its two endings and the original Shattered Atlas campaign are playable.

## Combat and exploration update

| Milestone | Playable change |
| --- | --- |
| Protect the existing game | A backup of the previous play file and friends’ ZIP was verified before editing. |
| Defend yourself | A machine can now hunt you outdoors. The radio tells you which way to look. Close attacks have a wind-up and can be interrupted. Shoot with the rifle or pistol, dodge, stun, or send an Echo Clone. Recover ammo from a wreck, a supply case or the heater. |
| Equip and resupply | B opens a loadout grid with original in-game renders, ammo counts, equipment inspection, supplies and crafting. The rifle supports held fire. The pistol fires once per click. Both share spare rounds and have separate magazines and reload times. |
| Move and explore | Run toward low barriers and press Space to vault. The path checks the obstacle and landing. Birds leave their roost when you run close, scan or fire. On the river, Mira’s ferry docks or sails away according to your decision. |
| Read your task | The HUD directs you to the orange office door, the broken bridge and the underground radio. The mission log and final choice use shorter directions. |
| Keep existing progress | Version 1 Lowwater saves gain a full loadout and retain their mission, inventory and ending. The new save format records ammo, encounters, wrecks, reloads and the ferry. The original 2D campaign keeps its existing save slot. |

**Release checks**

- All 22 simulation checks pass. New coverage includes shots hitting cover, attack warnings, interruptions, encounter spacing, two different magazines, reload cancellation, salvage, safe vault landings, both ferry routes and migration from the first chapter build.
- The original campaign checksum is `fb65e90b74aca8947bd0ea2bf33682dc7510e438dafc56205ab7e9701e8a32ec`.
- The standalone HTML is 3,686,885 bytes. Its SHA-256 is `17c021bff895d813508b4f05f76ea46db509892c094f9a02802c8352a7cfdb1f`.
- The packaged game runs offline in Chrome. The playthrough checks B inventory, changing weapons, aiming, mouse and keyboard shots, a confirmed kill, reloading, an incoming hunter, held automatic fire, a street vault, crafting, save import and export, both endings, compact menus and the original campaign.

**Final target-Mac run**

Chrome’s Apple M1 Metal renderer ran the verified local play file at 1440 × 900 on Balanced. Each scene was sampled for approximately six to nine seconds in a separate browser profile.

| Scene | Frames | Mean FPS | Median frame | 95th percentile frame |
| --- | ---: | ---: | ---: | ---: |
| Street at dawn, moving and firing | 544 | 60.0 | 16.7 ms | 16.7 ms |
| Rainy forest, turning with an approaching machine | 365 | 60.0 | 16.7 ms | 16.7 ms |
| Underground radio after dark with flashlight | 358 | 59.8 | 16.7 ms | 16.7 ms |

The hardware run also exercised the inventory, sidearm, reload, hunter arrival, saving and reopening the local file. It reported zero script exceptions. An earlier candidate averaged 54.9 FPS in the forest sample. Longer sessions, battery life and Safari performance remain unmeasured.

## First Lowwater release

The following milestones and measurements document version 2.0.0-slice.1.

## Milestones

| Milestone | Delivered | Verification |
| --- | --- | --- |
| 0. Recover The Shattered Atlas | Located the project and its aliases, verified a backup of all 14 files, recovered the canonical source and inventoried its mechanics. | ZIP integrity, per-file SHA-256, original campaign launch and save. See [recovery record](RECOVERY.md). |
| 1. Make a district traversable | A continuous Tidefen district with Workers’ Row, the field office, a broken spillway, fir reserve and underground relay. The operator can enter buildings, crouch, jump, sprint, descend a ramp and recover from a fall. | Fixed-step traversal from spawn to the relay using ordinary movement, door and wall collision checks, head height, shelter, stamina and recovery. |
| 2. Restore the game's identity | Mira's dispatch, Ivo's workshop, Nyra's survey atlas, the Echo Stone, shards, Q Echo Sight and F Echo Clone. The receiver rebuilds the crossing, exposes signals and attracts listeners. Clones repeat four seconds of movement and recorded discharges. | Range and timing tests, recorded map returns, replay interpolation and discharge, line of sight, route finding, investigation, pursuit and interruption. |
| 3. Finish a story with consequences | Recover the witness reel, cross the gap, tune Haven's 88.4 MHz carrier, then broadcast a ferry bearing or archive the last shift. The optional roll call changes the closing scene. Broadcasting silences the machines. Archiving sustains a 22-second reconstruction. Free roaming continues after either ending. | Both choices reached through the console. The wrong frequency, duplicate rewards, repeat resolution and hidden-record conditions are covered. |
| 4. Finish the field kit and presentation | Gloved hands and a modeled receiver, cinematic title, soundscape, day/night, mist and rain, bounded shadows, scanned surfaces and props, pack weight, consumables, crafting, upgrade, XP ranks, journal, map bearings, settings, autosave and portable saves. | Pack, crafting, status effects and weather tests; packaged browser controls, settings persistence, file import/export, modal navigation, atlas and compact-window layout. |
| 5. Release | One offline HTML file, a friends' ZIP, original campaign entry, Git source, repeatable build, asset notices and CI configuration. | Verified the play file inside the ZIP, served the same bytes in the preview, and launched the file directly on the Mac. No external runtime requests in the browser suite. |

## Target-machine measurements

Chrome 158.0.8127.108, Apple M1 Metal renderer, MacBookAir10,1, 8 GiB, Balanced graphics, 1440 × 900 render buffer. Each run used a separate test browser profile. The script samples requestAnimationFrame intervals while the game renders, including turns or movement.

| Scene | Sampled frames | Mean FPS | Median frame | 95th percentile frame |
| --- | ---: | ---: | ---: | ---: |
| Dawn street, walking, echo and clone | 462 | 59.2 | 16.7 ms | 16.8 ms |
| Fir reserve in rain, turning | 364 | 60.0 | 16.7 ms | 16.8 ms |
| Underground relay at night with lamp, turning | 358 | 60.0 | 16.7 ms | 16.7 ms |

These roughly six-to-eight-second scene samples measure frame cadence in a headless Chrome window. They do not measure input-to-display latency, sustained thermal behavior or battery life. Safari performance has not been measured. The Mac test also confirmed local-file launch, movement, saving, reloading and zero script exceptions.

## Release evidence

- Game size: 3,597,838 bytes; SHA-256 `46cf6f32cbde650a9d0361835ac1bcf5bc6b98fd809406c8d954a4e8eca17b7a`.
- `npm test`: all 13 simulation, persistence and recovery checks pass. One test plays the entire main route with the ordinary fixed-step movement system. Component fixtures test specific conditions independently.
- `npm run test:browser`: title, Classic launch/save, 3D start, movement, echo, workshop, atlas and custom bearings, optional journal tracking, Echo Stone, imported and exported field records, reload, tuner and both endings passed. The browser suite imports checkpoint fixtures to exercise later UI without repeating the walking test.
- `node test/hardware-smoke.mjs <game.html>`: the table above is from the exact release file. Full legacy browser save data is never used for testing.
- The original was rehashed on the Mac during installation. The new build and backup live in separate folders.

## Scope after the first release

The 3D chapter contains one bounded, freely explorable district, five survey landmarks, two roaming listeners, one main mission and one optional investigation. The other regions, regional guardians, hoverboard and Fracture Spire currently belong to the playable Classic campaign.

The next content milestone is a connected route from Lowwater to Lost Reeds Camp. It should carry the chosen transmission and the roll call forward. Before widening the playable area, validate the new district boundary, the previous chapter's saves, and a longer battery-powered playthrough on the 8 GiB Air. That expansion is pending.
