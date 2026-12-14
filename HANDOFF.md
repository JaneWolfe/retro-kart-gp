# Overdrive (BC to BL)

Branch: `codex/overdrive`. Local only. Source version: Play 3D.command.
Offline version: Play Overdrive.html. Rebuild using `node tools/standalone.mjs`
with esbuild on PATH or ESBUILD set. Never regenerate the earlier Play
Skybreak GP.html (preserved at 1762b19). Overdrive saves use overdrive-1-.
The mandatory BH checkpoint is 9e43f7c.

- src/game/adventure.js: six authored layouts, secret routes, room spans,
  climbs, lap events. src/three/adventure.js: world geometry and animations.
- src/game/skyway.js: shared road support, projection, bridge and timed hazards.
- src/game/overdrive.js: powers and stage changes. src/game/challenge.js:
  elimination, survival, trick scoring and timed gates.
- Run tests from README, then tools/playtest.mjs from an isolated localhost
  browser profile with extended:true. The latter writes test saves.

## Historical: Skybreak GP

Local branch: `codex/skybreak-gp`. Open Play Skybreak GP.html directly or
use Play 3D.command for the live source. Rebuild with esbuild on PATH and
`node tools/standalone.mjs`. Keep Play Championship 2.html unchanged; it is
the independent previous release. Skybreak uses separate skybreak-1- saves.

- src/game/skyway.js defines the layouts, road support, moving surfaces,
  hazard positions and the transform from flat driving coordinates to 3D.
- src/three/skyway.js builds the visible courses. Use the race clock for
  interactive geometry so pause, replay and reduced motion stay in sync.
- tests/skybreak.test.mjs covers inversion, falls, platforms, shortcuts,
  hazards and practice starts. See TEST_CHECKLIST.md for the release checks.

## Historical: Championship Edition 2.0 (AS to BB)

Use the root Play Championship 2.html for offline play, or Play 3D.command
for localhost development. Source lives on `codex/championship-2-playtest`.
Do not publish from main. The AX checkpoint is `3edb95e`.

- Regenerate the standalone HTML with `node tools/standalone.mjs` and esbuild
  after source changes. Never patch the generated bundle directly.
- The 2.0 browser keys use retro-kart-2-. File and server saves are separate.
- Play Championship.command opens the previous version under milestones/championship/.
  Do not edit preserved editions when working on the current game.
- See README.md for controls and TEST_CHECKLIST.md for the audit and scenarios.

## Historical: Championship Edition (AI to AR)

Use Play 3D.command for the root game. The championship branch is
`codex/championship-edition`; do not deploy it from main for playtesting.
World Tour now runs from milestones/world-tour/ via Play World Tour.command.
Championship uses separate retro-kart-championship- save keys.

- Track samples and hints distinguish Neon Harbor's two crossing levels.
  Pass sampleIdx to elevationAt and surfaceAt for moving objects.
- Crown Heights uses moveBridge(time) for physics and rendered replay poses.
- FinishTape(true) holds the bounded full race; FinishTape() holds the finish.
- See the root README and TEST_CHECKLIST for current controls and checks.

## Historical: World Tour (AH)

Run Play 3D.command. The 3D game in the root is World Tour. Its local saves
use retro-kart-tour- keys. Play Phase X.command and Play GT.command open
independent preserved versions under milestones/. Keep both snapshots intact.

- The seven tracks share collision maps, sampled road profiles and AI.
  track.js supplies camera clearance, shortcut geometry and scenery checks.
- landscape.js and destinations.js add terrain, landmarks and motion.
- FinishTape in src/game/replay.js records a rolling eight seconds at 30 Hz.
  Results use the renderer without advancing the live race or scoring again.
- See TEST_CHECKLIST.md for the AF checkpoint and AH browser suite.

## Historical: Phase X local playtest

Keep the game local and unlocked. The root is the WebGL 2 version. Do not
edit milestones/gt-o in place. Its independent archive contains the source,
assets and documentation from immediately before Phase P, including local
work that was not in Git. See README.md for launch and recovery.

- src/main.js runs the fixed 60 Hz simulation and draws the active scene.
- src/game/track.js supplies both collision data and sampled road profiles.
- src/game/race.js owns the per-driver chase cameras and split-screen state.
- src/three/renderer.js consumes that state. world.js and road.js construct
  the current circuit. geometry.js batches scenery and releases resources.
  car.js builds vehicles, and interface.js draws the menus and HUD.
- Three.js r187 and its licence are in vendor/three. No external service or
  build is required. GT-only modules and the sprite baker remain historical.
- Keep the retro-kart-3d- browser keys separate from GT. Changing ports
  or browser profiles also changes which data is visible.

## Historical notes: Phases E and F

- This is a local build. Do not publish without a new request. All three
  circuits, eight drivers and eight paints are available without progression.
- The UI uses `cup` for Grand Prix and retains `gp` internally for Single
  Race. `career.js` scores by driver ID and stores P1 statistics. The cup
  itself is in memory. `island.js` draws actual course paths and the podium.
- `game.loadTrack` builds one world at a time and keeps per-track ghost
  books. `track.js` contains the course layouts, ice zones and bridge heights.
  `scenery.js` projects the raised deck. `ambient.js` handles moving scenery,
  weather and headlights. All music is procedural unless supplied locally.
- The previous notes below are historical. See TEST_CHECKLIST.md for
  current validation and outstanding real-hardware checks.

## Previous handoff: Phase D local build

## Phase D

- `scenery.js` bakes world-aligned faces at boot. It projects walls by
  column and horizontal spans by row, then clips sprites against a reusable
  per-pixel depth buffer. Each split-screen view consumes that buffer before
  the other view starts. The local kart always draws without a scenery mask.
- `track.js` supplies building orientations, existing barrier paths and the
  tunnel cross-sections. The extra treeline is decorative. Shadows and tunnel
  light are baked into the visual texture, not the surface map.
- `mode7.js` uses two filtered texture sizes in the distance. The camera
  shear in `race.js` applies before the HUD. Engine reflections use two
  delay taps on the shared engine voice, following its active driver.
- Chrome checks: completed simulated races in GP, TT, and both 2P layouts.
  Short live samples with one driver in the tunnel and another in the village
  ran around 60 FPS here. This is not a guarantee for other hardware.
- Remaining: manual steering/audio feel, particularly with two people.
  Very close scenery can cut away during sharp turns to preserve sightlines.
  Props and karts still use pixel sprites. No deployment was performed.
  Next roadmap phase: additional tracks and a multi-race cup.

---

## Previous handoff: Phase C local build

## Audit and Phase C

- The previous two commits delivered Phases A and B. Only Sunset Loop is
  playable. Neon Harbor and Powder Pass are locked. The historical notes
  below describe earlier builds, not the current backlog.
- Fixed false lap records after reversing across the line, slow acceleration
  out of reverse, repeated oil hits through shields, dropped impact events,
  AI stuck timers running before GO, debug items in solo mode, and camera
  clipping. Signed circuit progress is separate from validated timed laps.
- Time Trial: `ghost.js` records 30 Hz poses and an exact final tick. The
  fastest lap (up to ten minutes) persists by track ID. Guest codes are
  display-only, never used for physics or ranking. Copy/paste operates on
  user clipboard events only. Storage failures leave a session-only record.
- 2 Player: `vs` shares the world, items and map. `RaceScene.views` holds
  per-player cameras, messages and tunnel state. A single half-size canvas
  is reused for both views. Finished drivers coast under AI control and
  can't collect items, hit other drivers or end the race early.
- Browser checks used Chrome, simulated drivers, keyboard input and
  synthetic clipboard events. See TEST_CHECKLIST.md for remaining checks.
  No publication or deployment was performed for Phase C.
- Next roadmap milestone: Phase D gate depth and tunnel visuals. The
  billboard clipping near portals, estimated times for unfinished CPU
  drivers and shared engine audio are still limitations.

---

## Previous handoff (2026-06-13: Phases A + B complete)

## NEW: Phase B — items v2 + smarter AI

- Items (race.js owns roll/use; kart.js only stores `item`/`shield`/spin
  state): TURBO boost, PUCK projectile (race.pucks: barrier reflection via
  the track-parallel normal trick, max 4 bounces, dies on solid decor,
  owner-immune 0.6s), OIL slick (race.oils, 18s life, 0.8s owner arming),
  SHIELD (one-hit bubble, consumed inside `Kart.spinOut()`).
- `rollItem()` weights by position: leaders get tools, backmarkers turbo.
  HUD roulette cycles all four icons (sprites.icons).
- Spin-out: 1.1s control lock + `spinAngle` added to the sprite view angle,
  hard speed decay, then 1.2s immunity (`spinCooldown`).
- AI (ai.js): puck when a kart is ahead within 280 units and ±23° of the
  nose; oil when chased within 150; shield promptly; drifts corners with
  turn 0.3-0.9 at skill>=0.9 (holds ~1.7s, earns mini-turbos); follows
  shortcut polylines when `race.allowShortcuts` (HARD only).
- BUGFIX: AI stuck detection is now displacement-based (1.5s window, <35
  units moved -> reverse). The old speed<18 check never fired for karts
  wall-pinned at ~24 u/s, which could strand them for an entire race.
- Verification note: the preview tab was hidden this session (Chrome stops
  rAF), so checks ran by stepping `scene.update(1/60)` synchronously in
  evals — full flow nav, every item interaction, weighted-roulette
  distribution (400 rolls), AI drift/shortcut counters over 50 sim-seconds,
  and a complete autopilot GP (58s laps, normal pace) all pass; render
  smoke-tested with all new entities on screen. No fresh screenshots —
  visual polish pass needs human eyes.

---

# Previous handoff (2026-06-13: Phase A game shell complete)

## NEW: Phase A (roadmap) — modes, options, gamepad, deployed

- Live at <https://janewolfe.github.io/retro-kart-gp/> (repo is now PUBLIC —
  required for Pages on the free plan; relative asset paths already worked
  under the /retro-kart-gp/ subpath).
- Flow: Menu → Mode select (GRAND PRIX / TIME TRIAL) → Kart select →
  Track select (Sunset Loop GP + two locked placeholder cards that buzz) →
  Race. Time Trial = solo, no item boxes, LAST/BEST lap HUD top-left,
  per-lap results screen (R retries with the same mode).
- New persisted options: DIFFICULTY (EASY/NORMAL/HARD →
  `DIFFICULTY_TUNING` in data.js: AI skill + rubber-band strength/clamps),
  LAPS (1/3/5 → `race.totalLaps`, `TOTAL_LAPS` constant removed),
  REDUCED MOTION (fewer particles, tighter camera damp, no blinking text).
- Gamepad (input.js `pollGamepad`, standard mapping): stick/dpad steer+nav,
  A = select+gas ('accel' alias so menus don't scroll), B = brake only
  (deliberately NOT 'back' — it would pause mid-race), X/Y item, bumpers
  drift, LT brake, RT gas, Select = back, Start = pause. Verified by
  stubbing navigator.getGamepads. NOT yet tested with a physical pad.

---

# Previous handoff (2026-06-11: Sunset Loop GP world update)

## NEW: Sunset Loop GP (full kart-game level)

The world grew to 4096x4096 (`WORLD` in track.js; mode7.js derives its
sampling mask from the texture size). One lap ≈ 12,800 units ≈ 55s
(AI best laps 57–60s, races ~2.6 min). Layout in driving order: village
boulevard (start banner, grandstand, solid houses, lamps) → forest S-curves →
top-right corner → tunnel through a painted hill (portal billboards, interior
lamps, full-screen ceiling/dim overlay via `RaceScene.renderTunnelOverlay`,
tube walls at road-edge ±68) → hairpin → ramp straight (JUMP strip launches
airborne arc over a DIRT gap) → U-bend → lakeside → finish. Two dirt
shortcuts: A cuts the U-bend, B is a jump-entry alley between houses cutting
the final corner. The mid-track checkpoint (`passedHalf`) sits inside the
tunnel, so laps can't be cheated around it.

New systems: surfaces DIRT (cap ×0.8) and JUMP (blue channel of the surface
map; walls stay in green); airborne kart state (`z`/`vz`, gravity 520,
heading locked, no surface caps in air); `nearestSampleIdx` widens its search
window ±24→±90 on dirt/air so shortcuts can't break progress tracking;
`resolveSolidCollisions` makes houses/trees/posts solid (fixes old known bug
2); `buildWallSegments` takes shortcut openings + skip-ranges (no barriers
through the village — houses line the street there). All verified headless:
probes for surface classification, corridor wall scan, jump arc (peak ~56,
clears the gap), shortcut progress trace, house ram, 60 FPS held.

---

# Previous handoff (2026-06-10, Day 1 complete + Day 2 track rules)

## State: playable vertical slice, verified in-browser

Full game loop works end to end with zero console errors at 60 FPS:
BIOS-style boot screen → title → menu/options/credits → racer select
(4 original racers) → 3-lap race on "Sunset Loop" vs 3 AI → results with
times/best lap → menu. The Day-1 spec is fully met: boot screen, PRESS
ENTER title, menu, pixel-perfect 426x240/320x240 scaling, input manager,
scene manager, drivable kart, HUD with speed + FPS, audio unlock on
keypress or click, and localStorage settings (display mode, music volume,
SFX volume, CRT scanlines).

Day 2 track rules are also in: red/white barriers ring the circuit ~50 units
off the road edge (SURF.WALL in the surface map's green channel), with
reflect-and-scrape bounce physics (restitution 0.45, 20% speed loss, never
tunnels — verified by driving into a wall at 230 u/s). The HUD has a
checkpoint-validity lamp (CP --/OK), the debug overlay reports surface name,
checkpoint state and wall-hit count, and the main menu gained a CONTROLS
page listing every binding.
Verified headlessly (screenshots + state inspection); the **drift feel has
not been hand-tested** — only AI/straight-line driving was verified live.

No assets are downloaded yet; everything on screen/speaker is procedural
(that path is fully exercised). `assets/README.md` documents drop-in paths.

## Architecture (all vanilla ES modules, no build)

- `src/main.js` — game object, prefs (localStorage), fixed-timestep loop
  (60 Hz update, max 5 catch-up steps), scene manager, global keys (M/F/`),
  toasts. `window.rk` exposes the game object in the console.
- `src/engine/` — `display.js` (426x240 wide / 320x240 CRT, integer
  device-pixel scaling, scanline overlay, fullscreen), `input.js` (action
  map, justPressed/isDown), `audio.js` (WebAudio: procedural chiptune
  sequencer w/ chord-arp songs, synth SFX, engine voice; decodes and prefers
  /assets music when present), `assets.js` (MANIFEST + graceful 404s),
  `font.js` (3x5 bitmap font, glyph cache), `math.js`.
- `src/game/` — `track.js` (Catmull-Rom centerline → 2048² ground texture,
  1024² surface-type map GRASS/ROAD/CURB/BOOST, 720 uniform samples for
  AI/progress, item boxes, boost pads, decor, minimap, start grid),
  `mode7.js` (per-scanline affine floor renderer into ImageData + sprite
  projection + sky panorama), `kart.js` (velocity-vector physics, grip
  blending, hop→drift→mini-turbo, boost, lap validation, collisions),
  `ai.js` (lookahead chase + corner braking + stuck recovery), `race.js`
  (scene: countdown/race/finish, camera, particles, items, pause, debug),
  `hud.js`, `scenes.js` (boot/title/menu/options/credits/select/results over
  an orbiting mode-7 backdrop), `sprites.js` (procedural baking: 16-angle
  pseudo-3D kart sheets, item box, trees, signs), `data.js` (racers, laps).

## Tuning constants worth knowing

- `kart.js`: BASE_MAX_SPEED 230, ACCEL 300, TURN_RATE 2.3, drift charge
  thresholds 1.1s/2.3s → 0.5s/0.95s mini-turbo, boost ×1.32, grass ×0.45.
- `ai.js`: cornerLimit `(90 + 200·e^(−2.6·turn)) · skill`; rubber-band in
  `race.js` clamps AI speedScale to ±10% based on sample gap to player.
- `mode7.js`: 60° hFOV, horizon at 40% height; cameras NEAR/FAR/HIGH.
- Lap counting: crossing sample window 0±40 with `passedHalf` checkpoint
  (sample 360±60) required — blocks cross-country lap exploits.

## Known bugs / honest limitations

1. **Drift handling and the new level are untested by a human.** Physics and
   layout verified numerically/visually headless; jump feel, shortcut
   worthiness, and tunnel pacing need a real driver.
2. ~~Trees have no collision~~ — fixed by `resolveSolidCollisions` (houses,
   trees, lamps, banner/portal posts are all solid). Signs remain
   non-solid decorations. Banner/portal arches are camera-facing billboards:
   they skew when passed at an angle (accepted retro illusion). House
   sprites' visual edges may kiss the curb at max size; their collision
   circles stay off the lane (verified ≥63 units from centerline vs 60 lane
   half-width).
3. Shortcut B's alley is tight by design; AI never takes shortcuts (classic
   behavior, also keeps them honest).
3. Item roulette always resolves to Turbo (single item type, by design today,
   but the flashing roulette implies variety that isn't there).
4. AI never drifts and has no engine audio (player only).
5. Far ground rows shimmer (no mip-mapping on the mode-7 sampler); partially
   hidden by the horizon fog gradient.
6. Standings for karts that haven't finished use a crude pace extrapolation —
   their displayed times can be a few seconds off plausible.
7. Esc both pauses and exits fullscreen (browser behavior); P is the
   reliable pause inside fullscreen.
8. `python http.server` sends no cache headers; Chrome served stale modules
   during development. **Hard-reload (Cmd+Shift+R) after editing files.**
9. Kart sprites sit ~1px above their shadow at some angles (baking margin).
10. Background-tab music scheduling relies on a throttled setInterval; brief
    stutter possible when returning (race auto-pauses, menus don't).
11. The countdown's red/green light panel is plain; intro camera pan would
    help the start feel less abrupt.

## Suggested Day 2 priorities

1. Hand-tune drift feel + mini-turbo strength (the core fun).
2. Item variety: at least one offensive (puck/shell-alike, original styling)
   and one hazard (oil slick); make the roulette honest.
3. Download + wire the CC0 assets (music first — biggest mood upgrade;
   `audio.js` already prefers decoded asset buffers).
4. Collision circles for trees/signs (data already in `track.decor`).
5. A second track (track.js already takes any control-point list) and a
   simple 2-track GP points mode.
6. AI drift usage + per-kart engine audio with distance attenuation.
7. Title-screen attract mode (autopilot ghost race — autopilot already works).

## Dev environment notes

- Run: `python3 -m http.server 8000` from the repo root.
- `.claude/launch.json` exists for the IDE preview panel, but the sandboxed
  preview server cannot read this Documents folder (macOS TCC) — the
  workaround used today: run the real server in a terminal, keep the preview
  on port 8001, and navigate its browser to `http://127.0.0.1:8000`.
- A `python3 -m http.server 8000` instance may still be running from today's
  session (started in the background).
