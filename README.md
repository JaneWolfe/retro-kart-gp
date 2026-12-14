# Retro Kart GP 3D: Championship Edition

Playtesting branch: `codex/championship-edition`, phases AI to AR. All seven circuits, eight racers, eight paint
finishes and four modes are open. Nothing needs to be installed with npm.
The new game uses WebGL 2 and a bundled copy of Three.js.

## Play on this Mac

Double-click **Play 3D.command** for Championship Edition, **Play World Tour.command**
for the preserved World Tour, **Play Phase X.command**
for the three-circuit 3D milestone or **Play GT.command** for the original GT.
Leave the server window open while you play.
The launchers use Python 3, reuse this project's server if available and
otherwise start a local server. If port 8000 is busy with another project,
use the address opened by the launcher.

Alternatively, run `python3 -m http.server 8000 --bind 127.0.0.1` in this folder:

- [Play Championship Edition](http://localhost:8000/?build=championship)
- [Play World Tour](http://localhost:8000/milestones/world-tour/)
- [Play Phase X](http://localhost:8000/milestones/phase-x/)
- [Play GT Phase O](http://localhost:8000/milestones/gt-o/)

The main menu links to all three earlier editions. Use a launcher instead of
opening index.html directly. Racing requires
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

## Modes

- **Grand Prix** — choose World Tour, Sun, Summit, Crown or Custom Cup.
  Select circuits in race order; select one again to remove it.
  Your custom order is saved. Points are 15/12/10/8/6/4/2/1. Ties go to the
  driver with more wins, then the better result in the latest race.
  Enter advances through standings, map and podium. Esc from standings
  leaves the cup; in-progress cups are not saved.
- **Single Race** — race 7 AI rivals on any circuit with items and boost pads.
- **Time Trial** — solo, no items. Race a replay of your fastest lap or a friend's.
- **2 Player** — local split screen with two human drivers and six CPU rivals.
  Select the two racers in order. Choose stacked or side-by-side views in Options. Both players must finish before results appear.

All circuits, drivers and finishes are available immediately. Choose among
eight racers using Left/Right. Up/Down cycles eight paint schemes per driver.
Career tracks Player 1's achievements, completed races, wins, laps, trophies
and fastest laps per circuit, class and layout. The idle menu demo does not affect your records.

Choose **Options > Engine Class** (50cc, 100cc, 150cc, 200cc) and **Mirror**
before racing. Class and mirror settings apply to every mode.
Options also cover split layout, graphics quality, music/SFX volume, difficulty,
lap count (1/3/5), reduced motion, lighting (auto/day/dusk/night) and
weather (auto/dynamic/clear/rain/snow). Dynamic weather changes every 22
seconds. Rain reduces grip outside tunnels except in trials. Ice is track-specific. A standard
gamepad works out of the box (stick/dpad steer, A gas/select, B brake,
X item, Y rear view, bumpers drift, Start pause, analogue RT/LT for gas/brake, L3 recover,
R3 camera). Press a key or click once for browser audio.

For a launch boost, start accelerating in the final 0.6 seconds before green.
Tuck in behind a fast rival on a straight to build draft and pull out to pass.
Driving uses progressive steering and braking. Hold the brake after
stopping to reverse. Release drift when the gauge turns blue or gold. EST
on results is a projection for a rival still racing when results opened.

## Controls

| Key | Action |
| --- | --- |
| Arrows | Drive / navigate menus |
| Space | Hop + drift (hold while steering; release for mini-turbo) |
| X / Right Shift | Use item |
| Enter | Select / start / skip flyby |
| Esc / P | Pause / back |
| R | Recover to track (rematch on results screen) |
| B / N | Toggle rear view for P1 / P2, also available below each lap counter |
| H | Photo mode, also on the pause menu |
| V / L | Finish / full race replay from results or cup standings |
| Space / Left / Right in replay | Pause / rewind five seconds / skip five seconds |
| Enter or Esc in replay | Return to standings |
| M | Mute |
| F | Fullscreen |
| C | Camera (near / far / high) |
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
dynamic shadows. Press **C** to compare Near, Far and High views. Reduced
Motion limits camera movement, effects and idle animation.

## Circuits

- **Neon Harbor:** Night skyline, neon waterfront, rain, headlights and a
  two-level interchange and Ocean Link tunnel.
- **Powder Pass:** Ski gondolas and an ice cavern, alpine switchbacks with snow and four low-grip
  blue ice zones. Brake before the ice and keep steering inputs small.
- **Sunset Loop GP:** The original dusk route, vineyards and waterfall descent.
- **Coral Riviera:** Marina, beach hotels, lighthouses and a sweeping seafront.
- **Red Rock Rush:** A sunset climb through stone arches, red mesas and the Copper Mine.
- **Mango Atoll:** Palm-lined bends, a timber bridge, lagoon and volcanic skyline.
- **Crown Heights:** Illuminated drawbridge and a climbing arc around castle towers.

## Development

See [ROADMAP.md](ROADMAP.md) for milestones and [TEST_CHECKLIST.md](TEST_CHECKLIST.md)
for checks. Run `node --experimental-default-type=module --test tests/*.test.mjs`
with a recent Node.js. Three.js r187 is bundled under [its MIT licence](vendor/three/LICENSE).
Cars, scenery, textures, sound effects and music are generated locally.
