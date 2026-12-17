# Skybreak GP 3.0: Worlds Unleashed

Local, unlocked playtest. Launch Play Worlds Unleashed.html. Play Overdrive.html
is the separate 2.0 standalone. No hosting or external services required.

| Phase | Implemented |
| --- | --- |
| BM | Speed streaks, chase pullback, suspension landing response and extended drift reward. |
| BN | Moving arms, passing train, overhead traffic, cheering stands and breakable boost crates. |
| BO | Five circuits, three lap states per circuit, including folding ramps and a carriage gap. |
| BP | Eleven more secret routes, including a pixel arcade, crypt and hidden organ loft. |
| BQ | Retractable wings, underwater propulsion and magnetic wall ride and inversion. |
| BR | New road surfaces, scenery, underwater fog and lighting. Checkpoint documented in TEST_CHECKLIST.md. |
| BS | Named rival, pursuit and counterattack behaviour, course-aware lines and closest points rival. |
| BT | Five adaptive scores, ambience, local US announcer, captions and optional route-guide quips. |
| BU | The Last Detour: five selectable chapters, bonus goals, flybys, progress and podium. |
| BV | Two standard pads, controller menus and Compact graphics. Physical Pi and pad tests pending. |

## BC to BL: Overdrive

| Phase | Implemented |
| --- | --- |
| BC | Acceleration, braking grip, countersteering and suspension response. |
| BD | Deployable glider, rolls, perfect landings and trick chains. |
| BE | Traffic-safe deck collapse and magnetic gap jumps, stage-aware replays. |
| BF | Twelve weighted items, including warp, flight, pulse and magnet. |
| BG | Four rival styles influence defence, pursuit, risk and line errors. |
| BH | Body details, reflective paint, driver motion, boost trails and crowds. Audit at 9e43f7c. |
| BI | Six-world Adventure Cup including Hollowkeep, 13 crest passages, weather and hazards. |
| BJ | Elimination, Stunt Run, Survival and Checkpoint Sprint with separate records. |
| BK | Course previews, grid lineup, highlights, podium motion and six scores. |
| BL | Local packaging, route, visual, performance, challenge and full race checks. |

## Skybreak GP

- Faster racing, manual jumps, airborne steering and landing boosts on all 14 tracks.
- Skybreak Cup: Halo Heights, Solar Straits and Nova Rush. Each combines gravity
  tunnels, moving hazards, shifting decks, boost rings and a two-gap Sky Cut.
- Automatic fall recovery, four Free Practice starts, mirrored courses, split
  screen, AI, race replays and separate records for this release.
- Standalone offline launch alongside the preserved Championship 2.0 file.

## AS to BB: Championship Edition 2.0

| Phase | Implemented |
| --- | --- |
| AS | Standalone HTML, visible startup stages, retry and graphics recovery, settings and career backups. |
| AT | Chassis inertia, steering response, suspension, lateral slip, wet and puddle traction. |
| AU | Corner anticipation, load and impact responses, bonnet and cockpit views, independent live mirrors. |
| AV | Custom wheels, spoilers, liveries and numbers, revised bodies, steering, lights and exhausts. |
| AW | Day cycle, scenery, weather, road reflections, shadows, puddles and spray. |
| AX | Elevation, banking, jumps, tunnels, shortcuts and four new circuits with distinct landmarks. |
| AY | Committed passing, drafting, rivals and defending, configurable grids and unlimited practice. |
| AZ | Chassis voices, gear cuts, tyre slip, positional sound, four circuit themes and final-lap accents. |
| BA | Garage turntable, starting-grid close-up, HUD, animated podium and selectable replay cameras. |
| BB | Automated race, launch, save, replay, graphics and performance checks; lower-cost mirror mode. |

The mandatory [AX visual and performance checkpoint](TEST_CHECKLIST.md) passed
before AY. Its playable commit is `3edb95e`. All content remains unlocked.
Championship 1.0 is preserved in `milestones/championship/`.

## AI to AR: Championship 1.0

| Phase | Implemented |
| --- | --- |
| AI | Progressive steering, countersteer charge, trail braking, launch timing and six-gear rev display. |
| AJ | Vineyards, city crossing, ski lift, marina, arches, canopy and castle courtyard. |
| AK | Higher mountain passes, cliffs, a separated figure-eight and an extended castle climb. |
| AL | Cockpit trim, seats, turning steering wheel, cooling vents, brake glows and model-specific exhausts. |
| AM | Water-level reflection capture, lamp halos, changing sunlight, precipitation haze and wet-road lighting. |
| AN | Eight-car grids, passing lanes, defensive profiles, occasional missed apexes and hazard avoidance. |
| AO | Dynamic weather, knock-down moving bollards, animated gondolas, crowds and a hinged drawbridge. |
| AP | Four preset series, custom order, four classes, mirror layouts, records, achievements and scoring. |
| AQ | Live previews, start lights, garage, celebration, music layers, photo mode, full and finish replay. |
| AR | Unit tests and extended browser race, geometry, replay and presentation checks. |

Rear view is independent for each seat. All playtesting content is open.

## Y–AH: Local World Tour Playtest

| Phase | Implemented |
| --- | --- |
| Y | Route clearance, camera obstruction checks, wall contact and shortcut transitions. |
| Z | Spring suspension, steering load, countersteering and revised throttle response. |
| AA | Eight GT variants, detailed wheels, open and roofed cockpits, helmeted drivers. |
| AB | Sculpted terrain, textured ground, roadside fences, flowers, trees and building details. |
| AC | Softer shadows, sunset colour, night windows, fog and reflected skies. |
| AD | Viaduct traffic, train, sailboat, flock, spectators, flags and flowing water. |
| AE | Draft and passing, defensive lines, revised shortcut braking and item effects. |
| AF | Flyby, results animation, finish replay, draft HUD, gear and wind audio. |
| AG | Four new tracks, music, landmarks and a seven-round championship. |
| AH | Adaptive shadow and weather budgets, geometry reduction, browser and controller simulations. |

Phase X is preserved under milestones/phase-x/. No publishing or progression gates.

## P–X: Local 3D Playtest

The main game now runs on WebGL 2. The previous [GT build](milestones/gt-o/)
remains independently playable. See [README.md](README.md) for launchers.
All modes, finishes, racers and tracks are immediately available.

| Phase | Implemented in the 3D playtest |
| --- | --- |
| P | Three.js renderer with perspective, depth testing, full-window resizing and two-player viewports. |
| Q | Real-time GT models for player, rivals and ghost. Steering, wheel rotation, body movement, glass, lights, exhaust and selectable liveries. |
| R | Road cross-sections with elevation and banking, textured kerbs, barriers, ramps, bridge spans and enclosed tunnels. |
| S | Village, grandstand, flags, alpine terrain, foliage, signs, city skyline, harbour props and water. |
| T | Day, dusk and night lighting, moving shadows, sky reflections, headlamps, rain, snow, tyre spray and skid marks. |
| U | Speed and turn-aware chase views, flyby, drift and jump framing, gradient and bank forces, reduced motion. |
| V | Scalable interface, live garage, circuit maps, HUD, results, podium and pointer navigation. |
| W | Sunset Loop GP, Neon Harbor and Powder Pass in all four modes, separate 3D saves. |
| X | Batched scenery, instanced effects, adaptive resolution, quality options, regression tests and local browser playtests. |

Quality is device-dependent. The next checks are physical gamepads, two
human drivers, audio and sustained performance on other devices.
See [TEST_CHECKLIST.md](TEST_CHECKLIST.md).

## Historical Roadmap

The following notes describe the previous Canvas builds. The original
plan is preserved in [the Phase O roadmap](milestones/gt-o/ROADMAP.md).

## Phase A — Complete the game shell (parked Day-3 work) ✅ DONE 2026-06-13

- ✅ Mode select: Grand Prix / Time Trial (TT = solo, no items, lap-time HUD
  and per-lap results).
- ✅ Track select with locked NEON HARBOR / POWDER PASS placeholders.
- ✅ Options: difficulty, laps (1/3/5), reduced motion — all persisted.
- ✅ Gamepad support (verified via stubbed Gamepad API end-to-end).
- ✅ Deployed: <https://janewolfe.github.io/retro-kart-gp/> (repo made
  public — required for Pages on the free plan).

## Phase B — Items v2 + smarter AI ✅ DONE 2026-06-13

- ✅ Items: turbo, puck (bounces off barriers up to 4x), oil slick (18s,
  owner-armed), shield (blocks one hit). Position-weighted roulette —
  backmarkers get turbo, leaders get tools. Honest cycling roulette icon.
- ✅ Spin-out state: control lock + spin animation + 1.2s immunity.
- ✅ AI: fires pucks at karts ahead, drops oil when chased, shields promptly,
  drifts sustained corners (earns mini-turbos), takes shortcuts on HARD.
- ✅ Fixed: displacement-based AI stuck detection (wall-pinned karts at
  ~24 u/s never triggered the old speed<18 check).

## Phase C — Time Trial ghosts + split-screen 2P (implemented locally)

- Ghost recording: position/heading stream @ 30 Hz, delta-compressed to
  localStorage; ghost renders as a translucent kart. Best-lap ghost per track.
- Ghost sharing: serialize to a compact string for copy-paste racing.
- Local split-screen: two stacked/side-by-side viewports (total mode-7 pixel
  cost is unchanged when split), P2 on WASD + Left Shift/Q, dual HUD,
  shared minimap, 2-human results. CRT mode = vertical split.
- Remaining playtest: two humans on one keyboard and gamepad + keyboard.

## Phase D — Depth and immersion (implemented locally)

- Screen-space depth buffer, drive-through gates and occlusion of other
  karts, items, effects and scenery. Player visibility takes priority.
- Fixed textured facades, stacked roof tiles, grandstand, raised rails,
  roadside shadows and layered woods, all in Canvas 2D.
- Ridge Pass: column-rendered walls, overhead ribs, open portals, illuminated
  asphalt and short engine reflections. Uses the existing tunnel path.
- Camera: countdown sweep, steering lean and boost pullback (all disabled
  by Reduced Motion). Distant road filtering reduces shimmer.

## Phase E — More world: tracks, GP, world map (implemented locally)

- Track 2 "NEON HARBOR" (night city: neon palette, dark sky panorama,
  headlights) and Track 3 "POWDER PASS" (snow: low-grip ice patches).
  Layouts share the sampled track builder, bridge, ramp and shortcut logic.
- Grand Prix flow: 3-track cup, points table between races, podium scene.
- World map screen: stylized island with circuit markers, cup progress —
  the "immersive, professional" front door of the game.
- Ambient life everywhere: chimney smoke, flags, birds, water animation,
  weather overlay (rain/snow), day variants.

## Phase F — Audio & theater polish (implemented locally)

- Original procedural per-track themes, with optional local audio overrides.
- AI kart engine sounds with distance attenuation + simple doppler.
- Race intro camera flyby, landing squash, position-change stingers,
  results podium with fanfare.

## Phases G through O: local GT playtest

- G: Sunset start geometry, corrected arrows, recovery and jump fixes, visibility.
- H: analogue steering and pedals, progressive digital steering, brake priority,
  reverse delay, controlled drift release and wall scrapes.
- I: speed, jump, travel and corner-aware chase camera. 40-angle GT bodywork,
  brake lights, weight transfer and landing movement for every racer.
- J: profiled road meshes, banking and grade load, shared by both views.
- K: waterfront, farmland, shopfronts, dock cranes, alpine walls, themed
  portals and bridges, wet reflections, headlights, spray and tyre trails.
- L: revised racing lines, overtaking, shortcut routes and progress tracking.
- M: engine load, stereo passes, surface feedback, wind and rain.
- N: new title and showroom, HUD gauges, ghost delta, finish and podium.
- O: scenery culling, pre-baked vehicle views, browser playtests and regressions.

## Playtesting build

- Eight racers, eight paint choices, career and lap records, attract mode,
  raised spans, ice physics, drift and shortcut tuning.
- All content is accessible immediately. Trophies mark finishes as earned.
- No deployment. Remaining manual checks are in TEST_CHECKLIST.md.
