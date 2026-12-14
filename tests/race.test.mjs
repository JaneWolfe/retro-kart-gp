import test from 'node:test';
import assert from 'node:assert/strict';
import { Kart } from '../src/game/kart.js';
import { RACERS } from '../src/game/data.js';
import { RaceScene } from '../src/game/race.js';
import { N_SAMPLES, SURF } from '../src/game/track.js';
import { input } from '../src/engine/input.js';
import { GhostBook, GhostRun, encodeGhost, decodeGhost, ghostAt } from '../src/game/ghost.js';

const dt = 1 / 60;
const track = {
  surfaceAt: () => SURF.ROAD,
  samples: Array.from({ length: N_SAMPLES }, (_, x) => ({ x, y: 0, dx: 1, dy: 0 })),
};

function driver() {
  return new Kart({ x: 0, y: 0, sampleIdx: N_SAMPLES - 1, heading: 0, racer: RACERS[0] });
}

test('backtracking over the line never resets the clock or adds a lap', () => {
  const k = driver();
  function move(index) {
    k.x = index;
    k.update(dt, { steer: 0 }, track, true);
  }
  move(0);
  for (let i = 1; i < N_SAMPLES; i++) move(i);
  move(0);
  assert.equal(k.lap, 2);
  const start = k.lapStart;
  move(N_SAMPLES - 1);
  assert.equal(k.totalProgress, 2 * N_SAMPLES - 1);
  move(0);
  assert.equal(k.lapStart, start);
  assert.equal(k.lapTimes.length, 1);
  assert.equal(k.passedHalf, false);
  for (let i = 1; i < N_SAMPLES; i++) move(i);
  move(0);
  assert.equal(k.lapTimes.length, 2);
  assert.ok(k.lapTimes[1] > k.lapTimes[0]);
});

test('accelerating brakes out of reverse', () => {
  const k = driver();
  k.speed = k.vx = -70;
  for (let i = 0; i < 20; i++) k.update(dt, { steer: 0, throttle: 1 }, track, true);
  assert.ok(k.speed > 0);
});

test('oil absorbs one shield per contact, not another hit on the next tick', () => {
  const race = new RaceScene({}, {});
  const k = driver();
  race.oils = [];
  race.karts = [k];
  k.item = 'oil';
  race.tryUseItem(k);
  k.x = -24;
  k.shield = true;
  race.updateOils(dt);
  assert.ok(k.shield);
  for (let i = 0; i < 60; i++) race.updateOils(dt);
  assert.deepEqual(k.events, ['shield_pop']);
  assert.equal(k.spinT, 0);
  k.x = 0;
  race.updateOils(dt);
  k.x = -24;
  race.updateOils(dt);
  assert.ok(k.spinT > 0);
});

test('keyboard driving, drift and item presses are independent', () => {
  input.down.add('up').add('right').add('p2left').add('p2drift');
  input.pressed.add('p2drift').add('item');
  const a = input.drive(), b = input.drive(true);
  input.down.clear();
  input.endFrame();
  assert.deepEqual([a.throttle, a.steer, a.drift, a.useItem], [1, 1, false, true]);
  assert.deepEqual([b.throttle, b.steer, b.driftPressed, b.useItem], [0, -1, true, false]);
});

test('ghost records from the timing line, keeps odd final ticks, ignores slower laps', () => {
  const book = new GhostBook('sunset');
  const run = new GhostRun(book);
  const k = driver();
  run.update(k);
  assert.equal(run.frames, null);
  k.lap = 1;
  for (let i = 0; i <= 8; i++) {
    k.x = i;
    k.events = i === 3 || i === 8 ? ['lap'] : [];
    run.update(k);
  }
  assert.equal(book.best.ticks, 3);
  assert.equal(book.best.frames.length, 3);
  assert.equal(ghostAt(book.best, 1).x, 1);
  assert.equal(ghostAt(book.best, 3).x, 3);
  assert.equal(ghostAt(book.best, 4), null);
  assert.equal(run.kart.x, 0);
});

test('guest replay round trip, heading wrap, jumps and malformed data', () => {
  const book = new GhostBook('sunset');
  const frames = [
    { x: 3300, y: 500, heading: 3.1, z: 0 },
    { x: 3301.5, y: 498, heading: -3.1, z: 50.5 },
    { x: -20, y: 1100, heading: 0, z: 0 },
  ];
  book.submit(RACERS[2], 4, frames);
  const code = encodeGhost(book.best);
  assert.equal(decodeGhost(code, 'neon'), null);
  assert.equal(book.import(code.slice(0, -4)), false);
  assert.equal(book.import('RK1:sunset:blaze:1:AAAA'), false);
  assert.equal(book.import(code.replace(':volt:', ':bogus:')), false);
  assert.equal(book.import(code), true);
  assert.notEqual(book.target, book.best);
  assert.equal(ghostAt(book.target, 2).z, 50.5);
  assert.ok(Math.abs(ghostAt(book.target, 1).heading - Math.PI) < 0.05);
  assert.equal(ghostAt(book.target, 4).x, -20);
  book.cycle();
  assert.equal(book.target, null);
  book.cycle();
  assert.equal(book.target, book.best);
});
