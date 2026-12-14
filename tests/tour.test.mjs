import test from 'node:test';
import assert from 'node:assert/strict';
import {RACERS} from '../src/game/data.js';
import {Kart} from '../src/game/kart.js';
import {updateDraft} from '../src/game/race.js';
import {FinishTape} from '../src/game/replay.js';
import {input} from '../src/engine/input.js';
import {buildSamples,SURF} from '../src/game/track.js';

const track={...buildSamples(),surfaceAt:()=>SURF.ROAD};
const car=()=>new Kart({...track.samples[0],heading:0,racer:RACERS[0]});

test('draft builds behind moving traffic and decays out of line',()=>{
  const a=car(),b=car();
  a.speed=b.speed=190;
  b.x+=80;
  const normal=a.maxSpeed;
  for(let i=0;i<60;i++)updateDraft(a,[a,b],1/60);
  assert.ok(a.maxSpeed>normal);
  b.y+=60;
  for(let i=0;i<90;i++)updateDraft(a,[a,b],1/60);
  assert.equal(a.maxSpeed,normal);
  b.y-=60;
  b.heading=Math.PI;
  updateDraft(a,[a,b],1/60);
  assert.equal(a.draft,0);
});

test('landing compresses the suspension, settles and resets on recovery',()=>{
  const k=car();
  k.z=1;k.vz=-150;
  k.update(1/60,{steer:0},track,true);
  assert.ok(k.heave<0);
  for(let i=0;i<60;i++)k.update(1/60,{steer:0},track,true);
  assert.ok(Math.abs(k.heave)<.001);
  k.heaveV=36;k.draft=1;
  k.recover(track);
  assert.deepEqual([k.heave,k.heaveV,k.draft],[0,0,0]);
});

test('replay wraps after eight seconds without moving live cars or items',()=>{
  const tape=new FinishTape(),a=car(),b=car();
  const race={karts:[a,b],views:[a,b].map(player=>({player,cam:{angle:0}})),
    oils:[],pucks:[],track:{itemBoxes:[{x:1,y:2,respawn:1}]},itemsEnabled:true};
  for(let i=0;i<600;i++){
    race.time=i/60;
    a.x=i;
    tape.record(race);
  }
  assert.equal(tape.duration,8);
  assert.equal(tape.current.karts[0].x,120);
  race.track.itemBoxes[0].respawn=0;
  assert.equal(tape.current.boxes[0].respawn,1);
  tape.update(1);
  assert.equal(tape.current.karts[0].x,180);
  assert.equal(a.x,599);
  assert.equal(tape.update(9),true);
});

test('standard controller buttons, holds, analogue triggers and disconnect',()=>{
  const pad={connected:true,axes:[-.72],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
  const previous=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  try{
    for(const i of [2,4,9,10,11])pad.buttons[i].pressed=true;
    pad.buttons[7].value=.7;
    input.pollGamepad();
    const ctl=input.drive();
    assert.ok(ctl.steer<0 && ctl.useItem && ctl.driftPressed && ctl.recover);
    assert.equal(ctl.throttle,.7);
    assert.ok(input.justPressed('pause') && input.justPressed('camera'));
    input.endFrame();
    input.pollGamepad();
    assert.ok(input.drive().drift && !input.drive().driftPressed);
    pad.connected=false;
    input.pollGamepad();
    assert.equal(input.drive().steer,0);
    assert.equal(input.drive().throttle,0);
    assert.equal(input.drive().drift,false);
  }finally{
    if(previous)Object.defineProperty(navigator,'getGamepads',previous);
    else delete navigator.getGamepads;
    input.endFrame();
  }
});
