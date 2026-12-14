import test from 'node:test';
import assert from 'node:assert/strict';
import { Kart, resolveKartCollisions } from '../src/game/kart.js';
import { RACERS } from '../src/game/data.js';
import { buildSamples, N_SAMPLES, SURF } from '../src/game/track.js';
import { RaceScene } from '../src/game/race.js';
import { Career } from '../src/game/career.js';
import { input } from '../src/engine/input.js';

const track = { ...buildSamples(), surfaceAt:()=>SURF.ROAD };
const car = () => new Kart({...track.samples[0],heading:0,isPlayer:true,racer:RACERS[0]});
function drive(k,n,controls) {
  for (let i=0;i<n;i++) k.update(1/60,{steer:0,...controls},track,true);
}

test('Sunset grid points down the start straight',()=>{
  const start=track.samples[N_SAMPLES-16], line=track.samples[0];
  assert.ok(start.dx*line.dx+start.dy*line.dy > .98);
});

test('partial stick and trigger values survive polling',()=>{
  const previous=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  const pad={axes:[.4],buttons:[],connected:true};
  pad.buttons[7]={value:.45,pressed:true};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  try {
    input.pollGamepad();
    const controls=input.drive();
    assert.ok(controls.steer>0 && controls.steer<.4);
    assert.equal(controls.throttle,.45);
    assert.equal(input.drive(true).steer,0);
  } finally {
    pad.connected=false;
    input.pollGamepad();
    input.endFrame();
    if(previous) Object.defineProperty(navigator,'getGamepads',previous);
    else delete navigator.getGamepads;
  }
});

test('brake cancels turbo and beats gas, reversing only after a hold',()=>{
  const k=car();
  k.speed=k.vx=230;
  k.boostT=1;
  drive(k,60,{throttle:1,brake:1});
  assert.equal(k.speed,0);
  assert.equal(k.boostT,0);
  drive(k,9,{brake:1});
  assert.equal(k.speed,0);
  drive(k,15,{brake:1});
  assert.ok(k.speed<0);
});

test('full-lock drift stays charged until release',()=>{
  const k=car();
  k.speed=k.vx=230;
  const held={steer:1,drift:true,throttle:1};
  drive(k,1,{...held,driftPressed:true});
  drive(k,89,held);
  assert.equal(k.drift.level,2);
  assert.equal(k.boostT,0);
  drive(k,1,{drift:false,throttle:1});
  assert.ok(k.boostT>.9);
});

test('jump clears hop offset; recovery grounds the car',()=>{
  const k=car();
  k.speed=k.vx=230;
  k.hopT=.14;
  k.update(1/60,{steer:0},{...track,surfaceAt:()=>SURF.JUMP},true);
  assert.ok(k.airborne);
  assert.equal(k.zOff,0);
  drive(k,12,{throttle:1});
  k.recover(track);
  assert.deepEqual([k.z,k.vz,k.speed,k.hopT],[0,0,0,0]);
});

test('airborne car clears ground traffic',()=>{
  const a=car(),b=car();
  a.z=18;
  b.x+=5;
  const x=b.x;
  resolveKartCollisions([a,b]);
  assert.equal(b.x,x);
});

test('unfinished rivals use distance from grid and carry an estimate label',()=>{
  const race=new RaceScene({},{});
  const a=car(),b=car();
  a.finished=true;
  a.finishTime=55;
  b.circuit=1;
  b.sampleIdx=N_SAMPLES/2;
  race.karts=[a,b];
  race.views=[{player:a,number:1}];
  race.raceTime=60;
  race.totalLaps=1;
  const results=race.buildStandings();
  assert.equal(results[0].estimated,false);
  assert.equal(results[1].estimated,true);
  assert.ok(results[1].time>118 && results[1].time<120);
});

test('old saves retain medals and archive incompatible lap times',()=>{
  const prior={wins:2,medals:[1,0,0],records:{'sunset-tt':{time:38}}};
  globalThis.localStorage={getItem:()=>JSON.stringify(prior)};
  try {
    const {stats}=new Career();
    assert.deepEqual(stats.legacyRecords,prior.records);
    assert.deepEqual(stats.records,{});
    assert.equal(stats.wins,2);
    assert.deepEqual(stats.medals,prior.medals);
  } finally { delete globalThis.localStorage; }
});
