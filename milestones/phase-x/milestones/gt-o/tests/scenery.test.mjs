import test from 'node:test';
import assert from 'node:assert/strict';
import { Scenery } from '../src/game/scenery.js';
import { RaceScene } from '../src/game/race.js';
import { CAMERA_MODES } from '../src/game/mode7.js';

// Exercise the actual rasterizer without a DOM, canvas or downloaded assets.
function buffer() {
  const view = Object.create(Scenery.prototype);
  Object.assign(view, {
    w: 40, h: 30, f: 20, hy: 10, height: 5, back: 10,
    pixels: new Uint32Array(1200), depth: new Float32Array(1200).fill(Infinity),
  });
  return view;
}

const white = 0xffffffff;
const red = 0xff0000ff;
const face = (pixels, top = 10) => ({
  mat: { width: pixels.length, height: 1, pixels }, bottom: 0, top, repeat: 1,
});

test('a transparent gate reveals the far surface only inside the opening', () => {
  for (const reverse of [true, false]) {
    const v = buffer();
    const gate = () => v.vertical({ u: -9, d: 10 }, { u: 9, d: 10 }, face([red, 0, red]));
    const wall = () => v.vertical({ u: -20, d: 20 }, { u: 20, d: 20 }, face([white]));
    for (const draw of reverse ? [gate, wall] : [wall, gate]) draw();
    const row = 10 * v.w;
    assert.equal(v.pixels[row + 5], red);
    assert.equal(v.depth[row + 5], 10);
    assert.equal(v.pixels[row + 20], white);
    assert.equal(v.depth[row + 20], 20);
    assert.equal(v.pixels[row + 35], red);
  }
});

test('ceiling covers the upper view but leaves the road and exit visible', () => {
  const v = buffer();
  v.horizontal([{ u: -10, d: -3 }, { u: 10, d: -3 }, { u: 10, d: 35 }, { u: -10, d: 35 }],
    { z: 10, color: white });
  assert.equal(v.pixels[20], white);
  assert.equal(v.pixels[9 * v.w + 20], 0);
  assert.equal(v.pixels[15 * v.w + 20], 0);
});

test('an angled wall clips at the near plane and texture depth increases across it', () => {
  const v = buffer();
  v.vertical({ u: -10, d: -5 }, { u: 10, d: 20 }, face([white]));
  const row = v.depth.subarray(10 * v.w, 11 * v.w);
  assert.ok(row[15] >= 5 && row[15] < row[20] && row[20] < row[25]);
  assert.equal(row[35], Infinity);
});

test('reduced motion disables the intro sweep, corner lean and boost pullback', () => {
  const race = new RaceScene({}, {});
  race.track = { tunnels: [{ a: 10, b: 30 }] };
  race.calm = true;
  race.countdownT = 3;
  const view = {
    player: { x: 500, y: 400, heading: 0, speed: 230, steerVis: 1, boostT: 1, sampleIdx: 12 },
    cam: { angle: 0, boost: 0, bank: 0 }, camMode: 0, tunnelT: 0,
  };
  race.updateCamera(view, 1);
  assert.equal(view.cam.bank, 0);
  assert.equal(view.cam.back, CAMERA_MODES[0].back);
  assert.equal(view.tunnelT, 1);
  race.calm = false;
  race.countdownT = 0;
  view.player.sampleIdx = 32;
  race.updateCamera(view, 1);
  assert.ok(view.cam.bank > 0 && view.cam.bank <= 0.032);
  assert.ok(view.cam.back > CAMERA_MODES[0].back);
  assert.equal(view.tunnelT, 0);
});
