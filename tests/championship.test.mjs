import test from 'node:test';
import assert from 'node:assert/strict';
import { Career, Championship } from '../src/game/career.js';
import { TRACKS, RACERS, PAINTS } from '../src/game/data.js';
import { buildSamples, SURF } from '../src/game/track.js';
import { Kart } from '../src/game/kart.js';
import { AIController } from '../src/game/ai.js';

const results = order => order.map(i => ({
  racer: RACERS[i], isPlayer: !i, playerNo: !i ? 1 : undefined,
  bestLap: 55, lapTimes: [55, 58],
}));

test('any track can open the cup and all fourteen layouts are distinct and closed', () => {
  assert.equal(TRACKS.length,14);
  assert.equal(RACERS.length, 8);
  assert.equal(PAINTS.length, 8);
  const lengths = new Set();
  for (const [i, track] of TRACKS.entries()) {
    assert.ok(!track.locked);
    const cup = new Championship(i);
    assert.equal(cup.next, track);
    assert.equal(new Set(cup.order).size, TRACKS.length);
    const { samples, length } = buildSamples(track.id);
    lengths.add(length);
    const first = samples[0], last = samples.at(-1);
    assert.ok(Math.hypot(first.x-last.x, first.y-last.y) <= length/samples.length*1.01);
    assert.ok(samples.every(s => Number.isFinite(s.dx) && Number.isFinite(s.dy)));
  }
  assert.equal(lengths.size, TRACKS.length);
});

test('cup points follow driver IDs, then wins and most recent finish break ties', () => {
  const cup = new Championship([1,2,3,4,5,6,0]);
  cup.score(results([0,1,2,3]));
  assert.equal(cup.next.id,'powder');
  cup.score(results([1,0,3,2]));
  assert.equal(cup.rows[0].racer, RACERS[1]);
  assert.equal(cup.rows[0].points, 27);
  assert.equal(cup.next.id, 'coast');
  for(let i=0;i<4;i++)cup.score(results([0,2,3,1]));
  assert.equal(cup.next.id,'sunset');
  cup.score(results([0,2,3,1]));
  cup.score(results([1,2,3,0]));
  assert.equal(cup.next, undefined);
  assert.deepEqual(cup.places, [1,2,1,1,1,1,1]);
  assert.equal(cup.rows[0].points, 102);
  assert.equal(cup.rows.reduce((sum,r)=>sum+r.points,0), 315);
});

test('career records persist by circuit and mode, and only completed cups award medals', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: k=>data.get(k), setItem: (k,v)=>data.set(k,v) };
  try {
    const career = new Career();
    const cup = new Championship(0);
    const rows = results([0,1,2,3]);
    for (const track of TRACKS) {
      cup.score(rows);
      career.finish(track,rows,'cup',cup);
    }
    rows[0].bestLap = 61;
    career.finish(TRACKS[0],rows,'tt',null);
    career.finish(TRACKS[0],rows,'gp',null);
    const { records, medals, laps, wins, races } = new Career().stats;
    assert.deepEqual(medals,[1,0,0]);
    assert.equal(laps,(TRACKS.length+2)*2);
    assert.equal(wins,TRACKS.length+1);
    assert.equal(races,TRACKS.length+1);
    assert.equal(records['sunset-tt'].time,61);
    assert.equal(records['sunset-race'].time,55);
    assert.equal(Object.keys(records).length,TRACKS.length+1);
  } finally { delete globalThis.localStorage; }
});

test('ice preserves more lateral velocity than dry road', () => {
  const { samples } = buildSamples('powder');
  const run = surface => {
    const k = new Kart({ ...samples[0], heading: 0, racer: RACERS[0] });
    k.vy = 100;
    k.update(1/60, {steer:0}, {samples, surfaceAt:()=>surface}, true);
    return k.vy;
  };
  assert.ok(run(SURF.ICE) > run(SURF.ROAD));
});

test('an AI that jumps past shortcut markers keeps targeting the exit', () => {
  const k = new Kart({x:105,y:0,heading:0,racer:RACERS[0]});
  const ai = new AIController(k,buildSamples('neon'));
  ai.scPath = { pts:[0,40,80,120,160,200].map(x=>({x,y:0})), i:1, until:5 };
  const c = ai.getControls(1/60,1);
  assert.equal(ai.scPath.i,4);
  assert.equal(c.steer,0);
  ai.getControls(1/60,6);
  assert.equal(ai.scPath,null);
});
