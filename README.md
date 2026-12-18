# Skybreak GP 3.2: Worlds Unleashed Online

Hosting branch: `codex/worlds-online`. All 25 circuits, eight racers, eight paints,
custom parts and ten offline modes are open. The hosted version adds Online Duel.
WebGL 2 is required. The game includes Three.js and generates its assets locally.

## Phones and tablets

Open [Skybreak GP](https://skybreak-worlds.onrender.com/) in a browser. Check for
**3.2 ONLINE**. Landscape gives the clearest view, but portrait works too.

- Use the left thumb stick to steer. Acceleration is automatic. Hold Brake
  to slow down, then reverse; release to drive forward. Hold Drift through
  a turn. Tap Jump again in the air for a trick or hold to glide. Item fires a pickup.
- Tap the tilted phone to enable motion steering for the race. Hold the phone
  level as the sensor starts. Toggle off and on to recalibrate. Motion access
  is optional; the stick takes priority while held. Only steering input goes
  to the race server, not sensor readings.
- The circular arrow recovers the kart, the eye toggles rear view, and pause
  opens the race menu. Keyboard or gamepad input switches back to manual gas.
- **Online Duel** works across phone and desktop. **2 Player** is same-screen
  play and still needs external controls. AUTO quality adapts resolution and
  can drop the live mirror on slower phones. Rear view remains available.
- To install, use **Share > Add to Home Screen** in Safari or the install
  option in the Chrome menu on Android. After a successful first load on
  HTTPS, supported browsers can reopen the cached solo build without internet.
  Reload online to restore private races. Clearing site data clears the cache
  and saves.

## Put it online

[Deploy this branch on Render](https://render.com/deploy?repo=https://github.com/JaneWolfe/retro-kart-gp/tree/codex/worlds-online)

1. Sign in, review the single **Free** web service in Frankfurt and approve the deployment.
2. Open the service's **onrender.com** address once the build succeeds. Share that address
   for solo play. Friends can use touch, a keyboard or a gamepad.
3. For a private race, choose **Race > Online Duel**, select your driver and course,
   then **Create Room > Copy Invite**. Send that link privately. Your friend opens
   it, picks a different driver and chooses **Join Room**. Both select **Ready**.

If the shortcut doesn't select the branch, use **New > Web Service** in the
[Render dashboard](https://dashboard.render.com/). Connect `JaneWolfe/retro-kart-gp`,
choose `codex/worlds-online`, Node, Free, and use `npm ci --include=dev && npm run build`
as the build command and `npm start` as the start command. Use a single instance.
The [free service](https://render.com/docs/free) can take about a minute to wake
after 15 minutes idle. The blueprint disables automatic redeploys.
For updates, open the existing service and select **Manual Deploy > Deploy
latest commit** on the hosting branch. Any active races end on restart.

Each room has two seats. Anyone with the invite can occupy the second seat.
The host sets engine, mirror and laps in Options before creating the room.
The server runs the simulation, with normal circuit weather, items, drafting and collisions.
The race stays live while a menu is open. The second player gets 30 seconds to
finish after the winner. Both players can request a rematch. Hosting alone expires
after 15 minutes; the ready check allows 10 minutes, races 30, and results 5.
Leaving, disconnecting or restarting the server closes the room. No accounts,
online leaderboard or career writes. Results and rooms live in memory only.

To try it locally, use Node 22.14 or newer and run `npm ci`, `npm run build`
and `npm start`, then open [the local game](http://127.0.0.1:8787/) in two windows.
Localhost invites only work on the same computer. Static hosting and the
double-click file support offline modes, not Online Duel.

## Play on this Mac

Double-click **[Play Worlds Unleashed.html](Play%20Worlds%20Unleashed.html)**.
The previous build, **[Overdrive 2.0](Play%20Overdrive.html)**, has its own launcher and saves.
No service or installation needed. Opening the root index.html from Finder
also redirects to the standalone version. Use the same launch method each
time to keep the same browser saves.

The original **[Skybreak GP](Play%20Skybreak%20GP.html)** and **[Championship 2.0](Play%20Championship%202.html)** also work offline.
For the local server version, double-click **Play 3D.command** for Worlds Unleashed,
**Play Championship.command** for 1.0, **Play World Tour.command**
for the preserved World Tour, **Play Phase X.command**
for the three-circuit 3D milestone or **Play GT.command** for the original GT.
Leave the server window open while you play.
The launchers use Python 3, reuse this project's server if available and
otherwise start a local server. If port 8000 is busy with another project,
use the address opened by the launcher.

Alternatively, run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder:

- [Play Worlds Unleashed](http://localhost:8000/?build=worlds-3)
- [Play Overdrive](http://localhost:8000/Play%20Overdrive.html)
- [Play Skybreak GP](http://localhost:8000/Play%20Skybreak%20GP.html)
- [Play Championship 2.0](http://localhost:8000/Play%20Championship%202.html)
- [Play Championship 1.0](http://localhost:8000/milestones/championship/)
- [Play World Tour](http://localhost:8000/milestones/world-tour/)
- [Play Phase X](http://localhost:8000/milestones/phase-x/)
- [Play GT Phase O](http://localhost:8000/milestones/gt-o/)

Earlier editions use the server and require a keyboard or gamepad to race.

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

Choose **Race > Adventure**, pick a car, then choose **Midnight Toyworks**.
The Last Detour connects five three-lap races. Each finish earns one star
and each bonus objective earns a second. The chapter menu remembers your
next stop and your best stars. Starting from a later chapter plays from
there to the end, with fresh points. Every chapter is selectable.

In **Free Practice**, pick Midnight Toyworks and press **1** to line up
for the arcade entrance. The gold lights lead to the secret passage.
For the five worlds without story objectives, select **Grand Prix > Unleashed Cup**.

For Overdrive's original six courses, choose **Grand Prix > Adventure Cup**.
Start at Hollowkeep Castle. Look for gold studs at the forks. Drive at
the gold diamond on the bookcase: the shelves slide apart as you approach.
For a preview, wait on circuit select to see each passage in turn.

In **Free Practice** at Hollowkeep, jump directly to **1** False Bookcase,
**2** Bell Shaft, **3** Crypt Run or **4** Breakaway (the broken bridge).
In The Awakening the keys are Black Mirror, Organ Loft, Royal Crypt and Breakaway.
On the remaining Adventure tracks, 1 and 2 start the passages, 3 the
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

- **Adventure**: The Last Detour. Best chapter ratings persist independently of cup points.
- **Grand Prix** — choose Unleashed Cup, Adventure Cup, Skybreak Cup, World Tour, Sun, Summit, Crown or Custom Cup.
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
gamepad uses these bindings (stick/dpad steer, A gas/select, B brake/back,
X item, Y rear view, LB drift, RB jump or spin, Start pause, analogue RT/LT for gas/brake, L3 recover,
R3 camera). Either controller can navigate menus. X opens customisation
in the garage and highlights on results. Y opens the full replay and RB
the finish replay. In split screen the second pad drives player two.
Press a key or click once if the browser blocks controller-only audio.

**Announcer** uses one on-device American English voice when available,
otherwise captions. Select Captions or Off in Options. The Shortcut is an
independent route guide; disable that switch to remove its tips too.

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

Compact renders at half linear resolution (640 x 360 on a 720p display),
reduces the draw distance and disables dynamic shadows and the default
live mirror. Y still toggles the rear camera. For a Raspberry Pi trial,
start here with one player and fewer AI cars. Check the frame rate with
the backtick key on the actual hardware before relying on it for a gift.
The Mac performance measurements are not a Pi benchmark.

## Circuits

- **Midnight Toyworks:** Fast blue and slow red belts, mechanical arms, a giant arcade and a final-lap fan shaft.
- **Hollowkeep: The Awakening:** Moving portraits, folding stairs and three hidden passages including the Royal Crypt.
- **Atlantis Rising:** Dive below the coast, follow currents and watch the city rise on lap three.
- **Runaway Express:** Pass a mountain train, race through the dining car and jump the carriage gap after lap one.
- **The Impossible Highway:** Ride a wall, go upside down and launch into a final downhill dive.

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

After changing source, run `npm run build` and restart the Node service.
Only the Python server loads source modules directly.
The independent 1.0 milestone lives in `milestones/championship/`.

See [ROADMAP.md](ROADMAP.md) for milestones and [TEST_CHECKLIST.md](TEST_CHECKLIST.md)
for checks. Run `npm test` after installing dependencies
with a recent Node.js. Three.js r187 is bundled under [its MIT licence](vendor/three/LICENSE).
Cars, scenery, textures, sound effects and music are generated locally.
