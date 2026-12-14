# Retro Kart GP

An original SNES/N64-inspired kart racer for desktop browsers. Vanilla
HTML/CSS/JS with ES modules and Canvas 2D — no build step, no dependencies.

**Published build:** <https://janewolfe.github.io/retro-kart-gp/>. Run locally
for changes that have not been deployed yet.

## Modes

- **Grand Prix** — choose any opening circuit, then race the other two
  against the same three rivals. Points are 10/6/3/1. Ties go to the
  driver with more wins, then the better result in the latest race.
  Enter advances through standings, map and podium. Esc from standings
  leaves the cup; in-progress cups are not saved.
- **Single Race** — race 3 AI rivals on any circuit with items and boost pads.
- **Time Trial** — solo, no items. Race a replay of your fastest lap or a friend's.
- **2 Player** — local split screen with two human drivers and two CPU rivals.
  Select the two racers in order. Widescreen stacks the views; CRT puts them
  side by side. Both players must finish before results appear.

All circuits, drivers and finishes are available immediately. Choose among
eight racers using Left/Right. Up/Down cycles eight paint schemes per driver.
Podium finishes mark the matching metallic paint as earned without restricting
other finishes. Career tracks Player 1's completed races, wins, laps, trophies
and fastest laps per circuit. The idle title demo does not affect your records.

Options cover display mode, CRT scanlines, music/SFX volume, difficulty,
lap count (1/3/5), reduced motion, lighting (auto/day/dusk/night) and
weather (auto/clear/rain/snow). Weather is visual; ice is track-specific. A standard
gamepad works out of the box (stick/dpad steer, A gas/select, B brake,
X item, bumpers drift, Start pause, analogue RT/LT for gas/brake, L3 recover,
R3 camera). Press a key or click once for browser audio.

The GT playtest adds progressive steering and braking. Hold the brake after
stopping to reverse. Release drift when the gauge turns blue or gold. EST
on results is a projection for a rival still racing when results opened.

## Run locally

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. (A local server is required because the game
uses ES modules; opening `index.html` directly will not work.)

## Controls

| Key | Action |
| --- | --- |
| Arrows | Drive / navigate menus |
| Space | Hop + drift (hold while steering; release for mini-turbo) |
| X / Right Shift | Use item |
| Enter | Select / start / skip flyby |
| Esc / P | Pause / back |
| R | Recover to track (rematch on results screen) |
| M | Mute |
| F | Fullscreen |
| C | Camera (near / far / high) |
| ` | Debug overlay |

Player 1 uses the usual controls or a gamepad. Player 2 uses **WASD** to
drive, **Left Shift** to drift, **Q** for items, **E** to recover, and **Z**
to change camera. Pause and restart are shared.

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

The GT build uses RK2 ghosts and new lap records because of the revised track
and handling. Older RK1 ghosts stay in browser storage but cannot be raced
here. The old times are archived in legacyRecords. Medals and totals carry over.
The live time difference is approximate, based on distance around the course.

## Display

Two internal resolutions, selectable in Options: 426x240 retro widescreen
(default) and 320x240 CRT 4:3 with optional scanlines. The canvas is scaled
with integer device-pixel scaling and `image-rendering: pixelated`, so it
stays sharp on hi-DPI monitors.

## Circuits

- **Neon Harbor:** Night skyline, neon waterfront, rain, headlights and a
  raised bridge near the end of the lap.
- **Powder Pass:** Daylight alpine switchbacks with snow and four low-grip
  blue ice zones. Brake before the ice and keep steering inputs small.
- **Sunset Loop GP:** The original dusk route, now with a river crossing.

Sunset Loop features a village boulevard under
a SUNSET GP banner, forest S-curves, a tunnel through the hill, a hairpin, a
ramp jump over a dirt gap, a lakeside run — plus two risky dirt shortcuts
(slower surface, shorter line) and boost pads. Buildings, trees, and posts
are solid; barriers bounce you back on the rest of the lap.

The local build uses a depth layer over the retro Mode 7 road. Look for
the grandstand and layered rooftops on the first straight, then the lit
Ridge Pass tunnel after the forest. Press **C** to compare the three
camera views. **Options > Reduced Motion** turns off the countdown sweep,
corner lean, boost pullback, flyby, idle demo and landing squash.

## Assets

Each circuit has its own synthesized chiptune. The original GT car views are
bundled in assets/gt.png. The offline source is tools/bake-car.mjs (Three.js
and pngjs); no package installation or artwork build is needed to play.
Optional audio overrides are listed in assets/README.md.
