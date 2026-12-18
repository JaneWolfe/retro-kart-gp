# Worlds Unleashed Online 3.2

- [x] Chrome touch emulation: 390x844 and 844x390 Online Duel, solo
      simultaneous steering and drift, jump, reverse input, touch cancel,
      pause, rear view, rotation to 320x568 and 568x320.
- [x] Local 1280x800 keyboard host and 844x390 touch guest: moving WebGL
      pixels, same simulated tilt steering and kart recovery on both,
      denied sensor permission falls back to stick, leave notification.
- [x] Temporary Chrome profile: valid manifest and installability checks,
      PNG icon sizes, offline navigation loads solo mode without an invite.
- [ ] Physical iPhone and Android: sensor direction, audio, browser bars,
      long-session thermals, home-screen launch, tilt permission, public duel.

# Worlds Unleashed Online 3.1

- [x] Server simulation builds two-player grids on all 25 courses. Tests for
      valid controls, stale inputs, room capacity, origins, invitations, finish
      timing and the second driver's 30-second window.
- [x] Two local Chrome profiles, real sockets: keyboard lobby, copied invite,
      driver selection, Ready, countdown, independent driving at 1280x800 and
      390x844, disconnect notification. A separate automated 150cc Gravity Falls
      duel returned identical results to both browsers and restarted by mutual
      rematch. No local career changes.
- [ ] After hosting, try a private invite on two separate networks, check
      latency, verify the live HTTPS address and test wake-up after idle.

# Worlds Unleashed 3.0: local release checks (17 December 2026)

## BR checkpoint before BS

- [x] Fixed the Marble Run rejoin and Organ Loft crossing. The route and
      championship suites passed (13 tests). Adventure coverage now spans
      24 passages x 2 orientations x 4 classes, plus 88 bridge runs.
- [x] Chrome on Apple M4, 1280x800 Auto and 390x844 Low. Inspected 15
      desktop and five portrait scenes, verified changing WebGL pixels on
      every new course. Short samples (23 frame intervals after warmup)
      rounded to 60 fps per circuit in both viewports.
- [x] Fixed a crate obscuring the chase camera, surface fish above water
      and dark title lighting. Rechecked Atlantis, Express and Highway
      before beginning the later phases.

## BV release

- [x] 66 tests: node --test tests/*.test.mjs. Includes dual pad simulation,
      local-only voice selection, saves, moving gallery, roof gap, ramps,
      crate snapshots and wall/loop orientation. Corrected a missing camera
      height default caught by the reduced-motion regression.
- [x] Chrome extended playtest, repeated after train and gallery changes:
      150 standard finishes (GP, trials, split), 100 mirrored and 25 World
      Tour rounds. Geometry, score, replay seek and podium checks passed.
- [x] 100 challenge results (four modes x 25 tracks) and rematches.
      Five story rounds, ratings persisted on reload. Independently ran
      all five chapters in the standalone build, 15 laps and podium.
- [x] Direct index.html redirect, keyboard menu, grid launch, narrow chapter
      selection and archive navigation to the unchanged Play Overdrive.html.
      Repeat screenshot and pixel checks at both viewport sizes.
- [x] Compact, 1280x720 desktop browser, 640x360 3D buffer, split screen:
      two simulated standard pads, independent acceleration and P2 rear
      camera. Final samples 59-60 fps, p95 16.7-16.8 ms over 60 intervals.
- [ ] Physical pads, mobile devices and Raspberry Pi not tested. Check
      sustained performance, audio unlock, available US voice, steering,
      camera comfort, reconnects and two-player usability on target hardware.

# Overdrive: BL release checks

- [x] 57 Node tests. Among them: 104 Adventure passage runs (13 routes,
      both orientations and four engine classes), with crest and exit
      assertions, plus 48 late-lap bridge crossings on the new courses.
- [x] Chrome, fresh local profile: tools/playtest.mjs extended:true passed
      220 simulated finishes. 120 standard (including TT and both split
      layouts), 80 mirrored class runs and 20 World Tour rounds. Checked
      routes, camera arm, replays, seeking, scoring and podium transition.
- [x] All 80 combinations of the four challenge modes and 20 circuits reached
      results with an automated driver, including losses. Checked rematches,
      highlights and isolation from ordinary career races.
- [x] Opened index.html locally, verified redirect, chose Adventure Cup,
      entered Free Practice with the keyboard, drove toward False Bookcase,
      checked custom-cup pagination and opened the original Skybreak GP
      from the menu. Previous standalone unchanged from 1762b19.
- [x] Standalone file: six AI-assisted one-lap Adventure Cup rounds. Five
      collected crests and cup count survived reload. Scoring unchanged by
      highlights. Inspected podium, stage 3 reef, upside-down tube, castle
      interiors, 390x844 portrait and both split layouts; checked changing
      WebGL pixels. Short desktop Chrome samples (1280x800, automatic
      quality, 60 intervals per course after warmup): 60 fps rounded for
      all 20, p95 16.7-16.8 ms. An earlier source run measured 56 on Flux.
- [ ] Human playtest: two people, controller feel, tunnel comfort, volume,
      difficulty balance and long sessions on other hardware and browsers.

# Overdrive: BH checkpoint before BI

- 52 tests, including 24 mirrored/class bridge crossings, the previous 24
  shortcut runs, perfect landings, gliding and all 12 item activations.
- The first full pass failed at Halo Heights. Braking for the second bend
  made the magnetic launch fall short. Fixed the carry and reran the suite.
- tools/playtest.mjs with extended:true passed 154 finishes across 14 tracks,
  including class, mirror, replay, points and camera clearance checks. Two
  player wall contacts across the 140 individual runs, both mirrored 200cc.
- Desktop Chrome at 1280x800: 60 measured frame intervals per track after
  warmup, 60 fps rounded, p95 16.7-16.8 ms, changing canvas pixels on all.
  Inspected near/glide, far/inverted, high/stacked, side-by-side bonnet,
  cockpit at 390x844 and rain. Not a test on physical mobile hardware.

# Skybreak GP

- [x] 49 automated tests including moving-platform support, jump clearance,
      inverted camera and kart, fall recovery and practice lap validity.
- [x] 24 shortcut runs across three circuits, four engine classes and both orientations.
- [x] 154 simulated finishes: 84 standard, 56 mirrored and a 14-race World Tour.
      Checked results, points, finish and full replays, pause and seeking.
- [x] Headless desktop Chrome: short 85-frame samples after warmup on all
      14 tracks averaged about 60 fps with a 95th percentile around 17 ms.
      Checked changing canvas pixels and framing in desktop, narrow and split
      views. These measurements are not a mobile hardware benchmark.
- [x] Inspected the tunnel roof, inverted kart, deck crossing, gold shortcut,
      ring jump, jump and rear buttons and four Free Practice starts.
- [ ] Play on physical controllers and check the spin timing, camera comfort
      through both Nova tunnels and visibility of the landing zones in traffic.

# Championship 2.0

## AX checkpoint before AY

- Passed all 38 tests. In headless Chrome on the development Mac, captured
  85 frames per circuit, discarding 16 warmup frames. All eleven averaged
  about 60 fps with p95 about 17 ms. These are short measurements, not a
  guarantee on other devices. WebGL frame samples changed on every route.
- Inspected all eleven grids across five camera modes including stacked
  844x390, portrait 390x844 and 1280x800 side-by-side. Corrected a missing
  body triangle, glare in the bonnet view and mirror spill between views.
  Repeated the performance and screenshot pass after the corrections.
- Checked 33,070 centreline and shortcut points across standard and mirrored
  layouts for height, wall and solid conflicts. Inspected Sunset's last turn,
  Neon's lower deck, Gale at night, the tunnel, a ramp and a foundry crest.

## BB checks

- Run `node --experimental-default-type=module --test tests/*.test.mjs`.
  43 tests passed, including field sizes, practice, passing commitments,
  rival memory, part selection and replay camera changes.
- In a clean browser profile on localhost, run
  `await (await import('./tools/playtest.mjs')).playtest({extended:true})`.
  The harness writes local career data. 121 simulated finishes: 66 standard
  races and trials, 44 mirrored runs including eleven five-lap 200cc races,
  plus eleven World Tour rounds. Full and finish replay, seeking and scoring
  checks passed. No player wall impacts reported in the 110 individual runs.
- Repeated AX frame checks on the eleven circuits after AY to BA, including
  split screen and mobile-sized viewports. All produced moving frames and
  averaged about 60 fps with 17 ms p95 over the short Chrome samples.
- Checked showroom, starting grid and podium in portrait and landscape.
  Moved the studio wall behind the podium camera, lowered the aerial shot
  under bridge beams, and kept notifications off replay controls.
- Tested the double-click file and index redirect without a server dependency:
  changed wheels, drove Free Practice on Orbit Park, toggled rear view and
  mirror, and reloaded to confirm the saved kit. Verified the older 1.0 launch
  on localhost and recovery from malformed settings in a temporary profile.
- On the four new tracks, Web Audio ran with advancing sequences, engine,
  gear, rival and crowd signals. Headless checks cannot judge the subjective
  mix. Physical phones, controllers and sustained low-end GPU sessions still
  need hands-on testing.

## Historical: Championship Edition 1.0

## AR checks

- Run `node --experimental-default-type=module --test tests/*.test.mjs`.
- In a fresh browser profile on localhost, run
  `await (await import('./tools/playtest.mjs')).playtest({extended:true})`.
  This writes real career data. The standard pass has 42 scenarios and seven
  cup rounds; extended adds 28 mirrored runs across four classes, including
  seven five-lap races at 200cc. Both replay lengths must leave scoring intact.
- Check rear buttons, B/N, pad Y, camera height and throttle while looking back.
  Confirm split cameras are independent, pause freezes and restart resets.
- Check custom ordering, map back to scores and full replay on the same track.
  Verify photo download, return to pause, rematch, podium and World Tour launch.
- Inspect the lower and upper Neon Harbor crossing, bridge motion, tunnel
  cameras and final bends. Check moving WebGL frames on desktop and phone
  layouts, in both split orientations. Physical phone and gamepad checks
  remain separate from desktop browser emulation.

## Historical: World Tour

## AF checkpoint (before AG)

- Passed 28 Node tests and three-track browser suite: 18 race scenarios
  plus three cup rounds. Checked 4,464 road and shortcut samples.
- Checked moving WebGL pixels and screenshots for desktop, portrait and
  landscape phone dimensions, both split layouts, results and replay.
- Played a finish tape, returned to results and checked scores did not change.

## AH local verification

Run `node --experimental-default-type=module --test tests/*.test.mjs`.
For the browser suite, open the game in a fresh profile and run
`await (await import('./tools/playtest.mjs')).playtest()` in the console.
The suite writes actual results and ghosts, so do not use a personal profile.

- Passed 32 Node tests including simulated standard-pad buttons, analogue
  input, disconnect, suspension recovery, slipstream and rewind buffer.
- Seven routes, three difficulties, two-lap trials and both split layouts:
  42 scenarios plus seven championship rounds. Checked 10,514 route samples.
- Three seeded three-lap Hard races per circuit to check shortcut collisions.
- Headless Chrome at 1280x800: short samples near the start, approximately
  60 fps on this machine. Mango Atoll's sampled stacked view went from
  about 537k to 180k triangles per view after the vegetation changes.
- Checked local launch destinations and loaded both previous editions.
- Still manual: a real controller, two human players, sustained low-end
  device performance and listening for audio balance.

## Phase X: local playtest

Run `node --experimental-default-type=module --test tests/*.test.mjs`.
Use Play 3D.command and Play GT.command for the two local editions.

- [x] Verify browser rendering and pixel changes at 1280x800, 844x390
      and 390x844. Inspect both split layouts, bridge, tunnel and jump.
- [x] Simulate three laps with three seeds per difficulty per circuit.
      Check the player finishes; results may project unfinished rivals.
- [x] Complete two-lap Time Trial and two-driver simulations on every track.
- [x] Choose paint, finish a three-round cup and check career after reload.
- [x] Drive using keyboard, change camera, pause and return using pointer.
- [x] Open the Phase O link, start a GT race and test archive integrity.
- [ ] Compare controllers and keyboard in a two-person race.
- [ ] Check sound levels and sustained frame pacing on real devices.
- [ ] Check camera visibility during collisions and off-road recovery by hand.

The remaining notes below describe the earlier editions.

## GT (G through O): local playtest

These checks supersede older references to visible FPS/CP labels, original
grid positions, RK1 ghosts and small karts.

- [ ] Compare partial and full steering, triggers and reversing on a physical pad.
- [ ] Compare jump camera and road crests in all three chase modes.
- [ ] Drive side by side in both split layouts with two people.
- [ ] Check sound balance with headphones, especially passing and tunnels.
- [ ] Compare keyboard countersteer and release at both charge levels.

## Phases E and F: local playtest

Run `node --experimental-default-type=module --test tests/*.test.mjs`.

- [x] Simulated Single Race, Time Trial and 2 Player to completion on
      all three circuits. Ran three-lap Hard simulations and checked ice.
- [x] Keyboard-driven cup opening at Neon Harbor, points, route, podium,
      and local persistence of career and paint after reload.
- [x] Independent ghost records on reload and wrong-circuit rejection.
- [x] Chrome and Brave short desktop frame samples, narrow Chrome canvas,
      keyboard controls, music selection and rival voice levels.
- [x] Title demo starts and exits without updating career.
- [ ] Two humans sharing a keyboard, plus physical gamepad and keyboard.
- [ ] Listen for music balance, passing engines, overtake and podium cues.
- [ ] Playtest ice grip, drifting and difficulty on other machines and Safari.
- [ ] Long-session performance, tab switching and repeated cup restarts.

Run `python3 -m http.server 8000`, open <http://localhost:8000>.

## Phase D

Run `node --experimental-default-type=module --test tests/*.test.mjs`
with Node 22 to include both rendering and race rule tests.

- [x] Transparent openings, near-plane clipping, ceiling coverage, and
      reduced-motion camera behavior tested without a browser.
- [x] Chrome: checked gate, village, tunnel entry, interior, exit, sharp
      turns, engine reflection gain, split-screen isolation and full laps.
- [x] Checked canvas pixels and framing at 1280x800 and 390x844.
- [ ] Human playtest: steering lean, boost pullback, engine reflection level,
      gate clearance, and split-screen frame pacing on target hardware.

## Phase C

Run `node --experimental-default-type=module --test tests/race.test.mjs`
with Node 22 for race rules, controls, and replay regression tests.
No Node installation is needed to play.

- [x] Chrome: simulated three-lap GP, five-lap Time Trial and two-player
      races through results. Checked keyboard selection, P2 independence,
      pause, restart, and rematch preserving driver order.
- [x] Record survives reload; simulated copy/paste loads a guest only
      for this session. Invalid codes and wrong tracks are rejected.
- [x] Widescreen and CRT split layouts, camera framing, 390px viewport fit.
- [ ] Race with two humans. Check simultaneous key rollover on the actual
      keyboard, plus gamepad P1 and keyboard P2.
- [ ] Share a ghost through a real chat or text editor between browsers.
- [ ] Compare replay visibility, handling and frame pacing with two drivers.

## Earlier automated checks (headless browser)
- [x] Game boots with zero console errors/warnings
- [x] Retro BIOS boot screen renders (asset report lines), skippable with Enter
- [x] Boot → Title → Menu → Select → Race → Results → Menu full loop
- [x] Race HUD shows always-on speedometer (KMH) and FPS readout
- [x] Music/SFX volume settings (0–100% in 10% steps) apply live and persist
- [x] Audio unlocks from a mouse click as well as a keypress
- [x] Barriers ring the circuit; driving into one bounces the kart back with
      speed loss, registers a WALL HIT, and never tunnels through
- [x] HUD shows checkpoint validity lamp (CP -- / CP OK) under the lap counter
- [x] Debug overlay shows surface name, checkpoint state, and wall-hit count
- [x] CONTROLS page in the main menu lists every binding
- [x] Sunset Loop GP world (4096 map): village + banner + grandstand, forest,
      tunnel (overlay + portals + tube walls verified), hairpin, ramp jump
      (launch -> clears dirt gap -> lands on road), lake, 60 FPS held
- [x] Both shortcuts surface-classified DIRT end-to-end; driving one slides
      sampleIdx smoothly with no lap glitches, checkpoint flag intact
- [x] Solid decor collision: full-speed ram into a house stops at the
      collision ring, never clips inside
- [x] AI completes laps on the new layout (best laps ~57-60s)
- [x] Mode select -> kart -> circuit map; all tracks selectable
- [x] Time Trial: solo kart, no item boxes, LAST/BEST HUD, per-lap results
- [x] Difficulty/laps/reduced-motion options change live and persist
- [x] Gamepad mapping verified end-to-end via stubbed Gamepad API
- [x] Deployed to GitHub Pages, repo public
- [x] Puck: fires, flies, bounces off barriers (max 4), spins out victims,
      owner-safe for 0.6s, dies on solid decor
- [x] Oil slick: drops behind, arms after 0.8s for the owner, spins karts
- [x] Shield: blocks exactly one puck/oil hit (pop, no spin)
- [x] Roulette is position-weighted (verified 400-sample distribution) and
      the HUD cycles all four icons honestly
- [x] AI fires pucks at targets ahead, drops oil when chased, drifts long
      corners (~1.7s holds, earns mini-turbos), takes shortcuts when allowed
- [x] AI stuck-recovery now catches wall-pinned crawling (displacement test)
- [x] Full GP race with items completes to results at normal pace (~58s laps)

## Manual checks for Phase B
- [ ] Getting puck'd feels fair (spin duration, immunity window)
- [ ] Oil slicks are visible enough to dodge at speed
- [ ] Shield bubble reads clearly; popping it is satisfying
- [ ] AI item usage feels alive but not oppressive on NORMAL
- [ ] HARD AI shortcut-taking is noticeable

## Manual checks for Phase A
- [ ] Play with a REAL gamepad (only a stubbed pad was tested): steering
      deadzone feel, A/B/X/bumpers/triggers, Start pauses, Select backs out
- [ ] EASY feels beatable, HARD feels pushy (rubber-band tuning)
- [ ] 1-lap and 5-lap races start/finish correctly
- [ ] Reduced motion: no blinking anywhere, calmer camera, sparse particles
- [ ] https://janewolfe.github.io/retro-kart-gp/ plays identically to local
- [x] 60 FPS sustained in race (426x240, debug overlay confirms)
- [x] Speed cap holds: 230 u/s flat, ~303 only during boost pads
- [x] AI completes 3 laps (~57s) and the race auto-finishes to results
- [x] Lap counter requires passing mid-track (no off-road lap exploit)
- [x] CRT 320x240 + scanlines toggle, prefs persist in localStorage
- [x] Pause menu (resume / restart / quit), camera cycle, mute toggle
- [x] AudioContext running, procedural music sequencer active, 0 assets → all fallbacks

## Manual checks needed (need human eyes/ears/hands)

### Boot & title
- [ ] BIOS-style boot screen plays (~3s), Enter skips it after a beat
- [ ] Title shows orbiting track backdrop after boot
- [ ] Title music (procedural chiptune) starts after first key press OR click
- [ ] A kart scrolls across the bottom of the title screen

### Menus
- [ ] Arrow keys + Enter navigate; menu blip/select sounds play
- [ ] Esc backs out of every submenu
- [ ] Controls page is readable in both display modes
- [ ] Options: display mode switches instantly, scanlines visible in CRT mode
- [ ] Music/SFX volume steps (left/right) audibly raise/lower levels independently
- [ ] Credits screen lists asset plan, Esc returns

### Race — feel (most important manual pass)
- [ ] Countdown: 3 beeps + GO, karts can't move before GO
- [ ] Engine pitch rises with speed; idle hum at standstill
- [ ] Steering feels responsive at speed; kart leans into turns visually
- [ ] **Drift: hold Space + steer → hop, then slide; sparks turn cyan (~1.1s)
      then orange (~2.3s); release Space → mini-turbo burst** (tuning feedback wanted)
- [ ] Driving onto grass slows you down hard + dust + engine wobble
- [ ] Hitting a barrier bounces you back with a thud (does it feel fair?)
- [ ] Barrier visuals look right at the tightest corners (no stripe glitches)
- [ ] CP lamp flips to OK at mid-track (inside the tunnel), back to -- at the line

### Sunset Loop GP world (new — feel pass wanted)
- [ ] Ramp jump feels good at full speed; landing short into the dirt gap
      punishes but doesn't feel broken
- [ ] Both shortcuts are findable and worth it with a clean line/boost
      (A: dirt chord across the U-bend; B: jump-entry alley before the finish)
- [ ] Tunnel: lamps pass by, ceiling stays continuous, tube walls bounce
- [ ] Village houses feel solid but never block the racing line
- [ ] Banner/portal openings read clearly head-on and from the side
- [ ] Minimap reads: lake blob, brown shortcut lines, darker tunnel section
- [ ] Boost pads (orange chevrons) give a burst + sound
- [ ] Item box pickup → roulette → one of four items; X/Right Shift fires it
- [ ] R recovers to the track centerline facing forward
- [ ] Driving backwards for >1.5s shows WRONG WAY
- [ ] Bumping AI karts pushes both apart with a thud
- [ ] C cycles NEAR/FAR/HIGH cameras mid-race
- [ ] Esc/P pauses; engine sound stops while paused; race music ducks on quit

### Race — flow
- [ ] LAP 2 / FINAL LAP messages + jingles at the line
- [ ] Position indicator (1ST–4TH) matches what you see
- [ ] Speedometer reacts to acceleration/grass/boost (turns gold while boosting)
- [ ] Minimap dots track all four karts
- [ ] FINISH! → autopilot drives your kart → results within ~3s
- [ ] Results: standings, times, best lap; Enter → menu, R → rematch

### Display / system
- [ ] F toggles fullscreen; image stays sharp and integer-scaled on a 4K monitor
- [ ] Window resize keeps the canvas crisp (no blur, no distortion)
- [ ] M mutes everywhere; MUTED toast appears; persists across reload
- [ ] Hiding the tab mid-race auto-pauses
- [ ] Backtick shows FPS/speed/surface debug overlay

### Known limitations
See the latest HANDOFF.md entry. Signs are decorative, trees are solid,
and distant ground can shimmer.
