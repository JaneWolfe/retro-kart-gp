# Skybreak GP 2.0: Overdrive

Local playtesting branch: `codex/overdrive`.
All twenty circuits, eight racers, eight paints, custom parts and nine modes are open.
WebGL 2 is required. The game includes Three.js and generates its assets locally.

## Play on this Mac

Double-click **[Play Overdrive.html](Play%20Overdrive.html)**.
No service or installation needed. Opening the root index.html from Finder
also redirects to the standalone version. Use the same launch method each
time to keep the same browser saves.

The original **[Skybreak GP](Play%20Skybreak%20GP.html)** and **[Championship 2.0](Play%20Championship%202.html)** also work offline.
For the local server version, double-click **Play 3D.command** for Overdrive,
**Play Championship.command** for 1.0, **Play World Tour.command**
for the preserved World Tour, **Play Phase X.command**
for the three-circuit 3D milestone or **Play GT.command** for the original GT.
Leave the server window open while you play.
The launchers use Python 3, reuse this project's server if available and
otherwise start a local server. If port 8000 is busy with another project,
use the address opened by the launcher.

Alternatively, run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder:

- [Play Overdrive](http://localhost:8000/?build=overdrive)
- [Play Skybreak GP](http://localhost:8000/Play%20Skybreak%20GP.html)
- [Play Championship 2.0](http://localhost:8000/Play%20Championship%202.html)
- [Play Championship 1.0](http://localhost:8000/milestones/championship/)
- [Play World Tour](http://localhost:8000/milestones/world-tour/)
- [Play Phase X](http://localhost:8000/milestones/phase-x/)
- [Play GT Phase O](http://localhost:8000/milestones/gt-o/)

Earlier editions use the server. Racing requires
a keyboard or gamepad; menus also support pointing and tapping.

## Preserved Builds

The [Phase X archive](milestones/Retro-Kart-GP-Phase-X.zip) includes the
Sunset Loop mountain fix and its own copy of the GT milestone. The live
snapshot in `milestones/phase-x/` is independent of the new code.

`milestones/gt-o/` contains the standalone GT game and its original documentation.
[Phase O archive](milestones/Retro-Kart-GT-Phase-O.zip) is a second copy.
To restore it independently, extract the zip and start the same Python
server from inside the extracted gt-o folder. Use the root address then.

Settings, ghosts and career data are separate for each edition. They live
in browser storage, not in the archive. Use the same browser profile,
hostname and port to see your previous times.

## First Drive

Choose **Race > Grand Prix**, pick a car and select **Adventure Cup**.
Start at Hollowkeep Castle. Look for gold studs at the forks. Drive at
the gold diamond on the bookcase: the shelves slide apart as you approach.
For a preview, wait on circuit select to see each passage in turn.

In **Free Practice** at Hollowkeep, jump directly to **1** False Bookcase,
**2** Bell Shaft, **3** Crypt Run or **4** Breakaway (the broken bridge).
On the other five Adventure tracks, 1 and 2 start the passages, 3 the
bridge and 4 a featured section. You can also pick these from pause.
Collect the gold crests in the passages and finish a normal race, cup round
or time trial to record them in Career. Practice does not save crests.
Nothing requires crests to play.

Hold **V** (P2: **G**, controller: **RB**) as you descend to glide. Tap
again in the air to spin, or steer while tapping to roll. Straighten up
before touchdown for a perfect landing; chain tricks within five seconds.
Later laps add hazards, alternate boost lanes and automatic launchers for
broken bridges. Time trials keep the first-lap layout.

**Skybreak Cup** is also available. The three
longer circuits start at Halo Heights. The camera rolls with the road
through each gravity tunnel. Keep steering relative to the kart.

- Press **V** while moving to jump over a sweeping barrier. Steer in the air
  and press **V** again for a spin and a landing boost. Player 2 uses **G**.
- Orange launch pads jump automatically. Aim through the five gold rings
  on each lap for extra speed. Blue pads give a boost on the ground.
- Watch the moving decks and try the gold **Sky Cut** at the fork. Cross
  two gaps and a sideways shuttle to bypass the hairpin. Miss the road
  and the game returns you to a safe spot with brief collision protection.
- In **Free Practice** on the three Skybreak circuits, press **1** for Gravity Loop,
  **2** for Shift Decks, **3** for Sky Cut or **4** for Air Rings. The same
  starts are on the pause menu. Skipping ahead discards the partial lap.

## Modes

- **Grand Prix** — choose Adventure Cup, Skybreak Cup, World Tour, Sun, Summit, Crown or Custom Cup.
  Select circuits in race order; select one again to remove it.
  Your custom order is saved. Points are 15/12/10/8/6/4/2/1. Ties go to the
  driver with more wins, then the better result in the latest race.
  Enter advances through standings, map and podium. Esc from standings
  leaves the cup; in-progress cups are not saved.
- **Single Race** — race zero to seven AI rivals on any circuit with items and boost pads.
- **Time Trial** — solo, no items. Race a replay of your fastest lap or a friend's.
- **2 Player** — local split screen with two human drivers and up to six CPU rivals.
  Select the two racers in order. Choose stacked or side-by-side views in Options. Both players must finish before results appear.
- **Elimination**: last place drops out at each distance interval. At least one AI rival joins.
- **Stunt Run**: one solo lap. Score for tricks, boosts, rings and shortcuts. Gold at 3,500 points.
- **Survival**: finish a lap with three lives. Hard hits, spins and falls cost lives.
- **Checkpoint Sprint**: cross eight timing sectors in one lap before the clock runs down.
  Shortcuts count towards sector progress; going back cannot earn time twice.
- **Free Practice**: solo unlimited laps with session-best timing. No items, replays or career writes. Pause and quit to end the session.

All circuits, drivers and finishes are available immediately. Choose among
eight racers using Left/Right. Up/Down cycles eight paint schemes per driver.
Press **T** or choose **Customise** in the garage to change wheels, spoiler,
livery and race number per car. Options > AI Rivals sets the field size
for races and cups, capped at eight cars including both human drivers.
Career tracks Player 1's achievements, completed races, wins, laps, trophies
and fastest laps per circuit, class and layout. The idle menu demo does not affect your records.

Choose **Options > Engine Class** (50cc, 100cc, 150cc, 200cc) and **Mirror**
before racing. Class and mirror settings apply to every mode.
Options also cover split layout, graphics quality, music/SFX volume, difficulty,
lap count (1/3/5), reduced motion, lighting (auto/day/dusk/night/cycle) and
weather (auto/dynamic/clear/rain/snow). Dynamic weather changes every 22
seconds. Rain reduces grip outside tunnels except in trials. Ice is track-specific. A standard
gamepad works out of the box (stick/dpad steer, A gas/select, B brake,
X item, Y rear view, LB drift, RB jump or spin, Start pause, analogue RT/LT for gas/brake, L3 recover,
R3 camera). Press a key or click once for browser audio.

For a launch boost, start accelerating in the final 0.6 seconds before green.
Tuck in behind a fast rival on a straight to build draft and pull out to pass.
Driving uses progressive steering and braking. Hold the brake after
stopping to reverse. Release drift when the gauge turns blue or gold. EST
on results is a projection for a rival still racing when results opened.

## Items

**X** (P2: **Q**) uses the current item. Turbo, puck, oil and shield return.
Warp advances along a clear road; magnet attracts pickups; pulse spins
nearby rivals and clears oil; flight holds the kart aloft; surge raises
the speed limit; phase passes through competitors and hazards; siphon
takes a nearby item or gives a small boost; vault makes an extra-high jump.

## Controls

| Key | Action |
| --- | --- |
| Arrows | Drive / navigate menus |
| Space | Hop + drift (hold while steering; release for mini-turbo) |
| V / G | Jump, trick or hold to glide |
| 1 / 2 / 3 / 4 | Free Practice starts on Skybreak circuits |
| X / Right Shift | Use item |
| Enter | Select / start / skip flyby |
| Esc / P | Pause / back |
| R | Recover to track (rematch on results screen) |
| B / N | Toggle rear view for P1 / P2, also available below each lap counter |
| J / K | Toggle live mirror independently for P1 / P2 |
| T | Open or close garage customisation |
| H | Photo mode during a race; highlights on results when available |
| V / L | Finish / full race replay from results or cup standings |
| Space / Left / Right in replay | Pause / rewind five seconds / skip five seconds |
| Enter or Esc in replay | Return to standings |
| M | Mute |
| F | Fullscreen |
| C | Camera (near / far / high / bonnet / cockpit) or replay angle |
| ` | Debug overlay |

Player 1 uses the usual controls or a gamepad. Player 2 uses **WASD** to
drive, **Left Shift** to drift, **Q** for items, **E** to recover, and **Z**
to change camera. Pause and restart are shared.

Photo mode freezes the whole race. WASD moves, Q/E lowers or raises the
camera, Left Shift moves faster, arrows or dragging look around, and the
wheel zooms. Enter downloads a PNG without the HUD. Esc returns to pause.

Replays last until leaving the results. Finish replay covers eight seconds.
Full replay follows the race from the lights, using fewer samples on long
runs and interpolating between them. It does not change the score.
Cycle Auto, Chase, Trackside, Aerial and Front with C or the on-screen
camera selector. Enclosed sections use a follow shot for clearance.

## Sharing Time Trial ghosts

Timing starts each time you start a new lap at the line. Your fastest lap
up to 10 minutes is recorded automatically for this track in this browser.
Records are local to the site, so localhost and the published site are separate.

On Time Trial results or the circuit map, press **Cmd+C**
(**Ctrl+C** on Windows/Linux) to copy your best replay as text. Paste a
friend's code with **Cmd+V** or **Ctrl+V** on the Time Trial track selection.
Press **G** there to cycle between best, guest (if loaded), and off.
Guest replays last until reload and never replace your record. Turning
playback off does not stop recording.

Replay codes use RK2. The live time difference is an estimate based on
distance around the course.

## Graphics

Auto quality adjusts 3D resolution independently of the HUD and physics.
High favours clarity up to 1920 x 1080. Low uses a smaller buffer and omits
dynamic shadows and updates the live mirror every other frame. Reduced
Motion limits camera movement, effects and idle animation.

## Circuits

- **Hollowkeep Castle:** Torchlit battlements, a clock tower and three secret routes.
- **Volcano Valley:** Lava, rolling rocks, a mine and the Caldera Leap.
- **Cloud Kingdom:** Wind-assisted gliding, a kite loft and airborne shuttles.
- **Deep Sea Express:** Dive into the reef, pass a shipwreck and race the rising tide.
- **Midnight Metropolis:** Rooftops, taxis, neon shops and a passing train.
- **Gravity Falls:** Opposing magnetic spirals, steep reactor climbs and the Photon Sling.
- **Halo Heights:** Floating village, balloons and a daylight spiral.
- **Solar Straits:** Sunset mesas, wind wheels and a reverse spiral.
- **Nova Rush:** Neon towers, faster moving decks and two opposing gravity tunnels.
- **Neon Harbor:** Night skyline, neon waterfront, rain, headlights and a
  two-level interchange and Ocean Link tunnel.
- **Powder Pass:** Ski gondolas and an ice cavern, alpine switchbacks with snow and four low-grip
  blue ice zones. Brake before the ice and keep steering inputs small.
- **Sunset Loop GP:** The original dusk route, vineyards and waterfall descent.
- **Coral Riviera:** Marina, beach hotels, lighthouses and a sweeping seafront.
- **Red Rock Rush:** A sunset climb through stone arches, red mesas and the Copper Mine.
- **Mango Atoll:** Palm-lined bends, a timber bridge, lagoon and volcanic skyline.
- **Crown Heights:** Illuminated drawbridge and a climbing arc around castle towers.
- **Blossom Bend:** Red gates and lanterns through flowering hillside trees.
- **Gale Coast:** Working wind turbines, rain and a moving sun.
- **Ember Foundry:** Illuminated gantries and a high industrial climb at night.
- **Orbit Park:** Banked corners, luminous hoops and a ringed planet.

## Development

To rebuild the standalone edition after changing the source, put esbuild
on PATH (or set ESBUILD to its executable path) and run
`node tools/standalone.mjs`. The local server loads the source directly.
The independent 1.0 milestone lives in `milestones/championship/`.

See [ROADMAP.md](ROADMAP.md) for milestones and [TEST_CHECKLIST.md](TEST_CHECKLIST.md)
for checks. Run `node --experimental-default-type=module --test tests/*.test.mjs`
with a recent Node.js. Three.js r187 is bundled under [its MIT licence](vendor/three/LICENSE).
Cars, scenery, textures, sound effects and music are generated locally.
