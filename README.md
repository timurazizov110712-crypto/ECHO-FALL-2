# ECHO FALL 2.0 — The Lowwater Relay

A first-person survival chapter set on the Tidefen Coast of **The Shattered Atlas**. Beyond a broken spillway, Captain Mira's ferry is still calling. One witness reel can carry a bearing to the ferry or preserve the last shift's voices.

## Play and share

[**Play ECHO FALL 2.0 in your browser**](https://timurazizov110712-crypto.github.io/ECHO-FALL-2/)

Use a desktop browser with WebGL 2. Choose **Begin expedition**, then follow the task at the top left of the screen.

To play offline, run the build and packaging commands below. Extract **ECHO FALL - Share.zip** and open **Play ECHO FALL.html**. The standalone file includes all graphics, fonts, audio and both campaigns.

Share the link above or send the ZIP to a friend. The title screen’s **Play the original** opens the 2D campaign.

Look for the orange entrance at the field office. **J** opens Mira's mission log, including Nyra's optional search for the missing roll call. **Q** sounds Echo Sight, briefly rebuilding lost structures and revealing hidden signals. Listeners also hear it. **F** replays your last four seconds of movement and discharges as a decoy.

| Input | Action |
| --- | --- |
| WASD, Shift, Space | Move, run, jump. Run toward low cover and press Space to vault |
| Mouse, or click and drag | Look around |
| Left / right arrows, Page Up / Down | Turn, look up or down without a mouse |
| C, or hold Control | Crouch |
| E / Q / F | Interact / Echo Sight / Echo Clone |
| Left click (or K), right click (or Z), R | Shoot, aim, reload |
| V | Stun nearby machines |
| L / 1 / 2 | Lamp / dressing / thermal flask |
| B (also I) / M / J | Inventory and crafting / map / missions |
| P or Esc | Pause and access saves or settings |

Progress saves at interactions, pauses and regular intervals. In the pause menu, **Export save** produces a JSON file. **Import save** restores it in another browser or after moving the game. If you already played the offline file, export that save and import it in the online game’s pause menu. Each site stores its own save.

When a machine approaches, the radio warns you and shows its direction. Use the rifle or pistol, or distract it with an Echo Clone. Search a wreck with **E** for spare rounds. The heater by the starting street refills your ammo. Your older Lowwater saves open with the new equipment.

## Develop

Node.js 22+ and npm are sufficient. From the repository root:

```sh
npm ci
npm run build
npm test
npm start
```

`npm run share` packages the release using Python 3.

The build produces `dist/index.html`. Open it directly or visit the local server on port 3000. The build runs offline after installing dependencies. The GitHub Actions workflow tests the game, then publishes the standalone HTML to GitHub Pages on updates to `main`.

`npm run test:browser` runs the packaged game in an isolated Chromium profile through a temporary local HTTP server. Set `CHROME_PATH` if Chrome is not in its standard platform path. Set `ECHO_SCREENSHOTS=1` to capture test images in `test-output/`. On a Mac with Chrome, `node test/hardware-smoke.mjs dist/index.html` launches the local file with an isolated temporary profile and measures three short scenes. It also verifies the B inventory, equipping a weapon, firing, reloading, an outdoor encounter, browser reload and saving.

The equipment card images are baked from the game’s own models. Run `node scripts/render-loadout.mjs` after changing their geometry.

## Source layout

| Location | Responsibility |
| --- | --- |
| `legacy/` | Verified, byte-identical original campaign |
| `src/district.js`, `physics.js` | Shared surveyed geometry, walkable surfaces, collision and route finding |
| `src/simulation.js`, `listeners.js`, `combat.js`, `echo-clone.js` | Fixed-step movement, survival, pursuit, replay, inventory, quests and endings |
| `src/scene.js`, `architecture.js`, `terrain.js`, `site-dressing.js`, `models.js`, `river-life.js`, `view-gear.js`, `materials.js`, `batch.js` | 3D environment, echo wave, equipment, weather and material batches |
| `src/main.js`, `panels.js`, `loadout.js`, `atlas.js`, `style.css` | Input, menus, HUD, tuning, map and workshop |
| `src/audio.js`, `persistence.js` | Synthesized soundscape and storage with backup and portable saves |
| `assets/`, `licenses/` | Bundled art, optimized CC0 assets and full distribution notices |
| `docs/`, `test/` | Recovery audit, milestone status and repeatable verification |

See [the recovery audit](docs/RECOVERY.md), [development progress](docs/PROGRESS.md) and [asset credits](licenses/ASSETS.md).
