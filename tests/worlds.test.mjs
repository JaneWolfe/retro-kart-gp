import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceScene} from '../src/game/race.js';
import {buildTrack,SURF} from '../src/game/track.js';
import {twist} from '../src/game/skyway.js';
import {STORY,WORLDS} from '../src/game/worlds.js';
import {CUPS,Championship,Career} from '../src/game/career.js';
import {ChapterScene} from '../src/game/scenes.js';
import {input} from '../src/engine/input.js';
import {TRACKS} from '../src/game/data.js';
import {audio} from '../src/engine/audio.js';

function race(id,mode='practice'){
  const r=new RaceScene({prefs:{engine:100},track:buildTrack(id),weather:'CLEAR'},{mode});
  r.enter();
  return r;
}

test('Overdrive stays a six-course cup and every story chapter is immediately selectable',()=>{
  assert.equal(CUPS.find(c=>c.name==='ADVENTURE CUP').order.length,6);
  assert.deepEqual(CUPS[0].order.map(i=>TRACKS[i].id),WORLDS.map(t=>t.id));
  const game={career:{stats:{}},startCup(id,order,name){this.cup=new Championship(order,name)}};
  for(let i=0;i<WORLDS.length;i++){
    const s=new ChapterScene(game,'blaze');
    s.sel=i;
    input.pressed.add('start');s.update(1/60);input.endFrame();
    assert.equal(game.cup.name,STORY);
    assert.equal(game.cup.next.id,WORLDS[i].id);
    assert.equal(game.cup.order.length,WORLDS.length-i);
  }
});

test('chapter awards use the best run, remember the next chapter and select the nearest rival',()=>{
  const career=new Career(),r=race('toy','gp');
  const cup=new Championship(CUPS[0].order,STORY);
  r.game.cup=cup;r.mode='cup';r.enter();
  assert.equal(r.totalLaps,3);
  r.player.crests.add('INSERT COIN');
  const rows=r.buildStandings();
  cup.score(rows);
  assert.equal(cup.chapter.bonus,true);
  assert.equal(cup.rival,rows[1].racer.id);
  career.finish(r.track,rows,'cup',cup);
  assert.equal(career.stats.nextChapter,'haunt');
  assert.equal(career.stats.story.toy,2);
  rows[0].bonus=false;
  career.finish(r.track,rows,'cup',cup);
  assert.equal(career.stats.story.toy,2);
});

test('magnetic wall and inverted highway share the same cross section in both layouts',()=>{
  for(const mirror of [true,false]){
    const t=buildTrack('rift',mirror);
    const [wall,loop]=t.tunnels;
    const mid=o=>twist(t,o.x+o.dir*o.length/2,o.y,0);
    assert.ok(Math.abs(mid(wall).upY)<1e-6);
    assert.equal(mid(loop).upY,-1);
    assert.equal(mid(loop).y,156);
  }
});

test('player can smash a crate once per reset and replay snapshots keep their timestamps',()=>{
  const r=race('toy'),p=r.track.props[0],k=r.player;
  Object.assign(k,{x:p.x,y:p.y,speed:125});
  r.time=1;r.updateObstacles(1/60);r.fullTape.record(r);
  assert.equal(r.broken[0],1);
  assert.ok(k.boostT>0);
  r.time=2;r.updateObstacles(1/60);
  assert.equal(r.broken[0],1);
  r.time=10;r.updateObstacles(1/60);
  assert.equal(r.broken[0],10);
  assert.equal(r.fullTape.frames[0].broken[0],1);
});

test('folding ramps are live only when the matching geometry is deployed',()=>{
  for(const id of ['haunt','rail','rift']){
    const t=buildTrack(id);
    const ramps=t.launchers.filter(p=>p.stage);
    assert.ok(ramps.length);
    for(const p of ramps){
      t.stage=p.stage-1;assert.notEqual(t.surfaceAt(p.x,p.y,p.i),SURF.JUMP);
      t.stage++;assert.equal(t.surfaceAt(p.x,p.y,p.i),SURF.JUMP);
    }
  }
});

test('two pads produce independent drive, brake and jump inputs and menu B backs out',()=>{
  const pads=[-1,1].map(x=>({connected:true,axes:[x,-1],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}));
  const prev=Object.getOwnPropertyDescriptor(navigator,'getGamepads');
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
  try{
    pads[0].buttons[0].pressed=pads[1].buttons[1].pressed=pads[1].buttons[5].pressed=true;
    input.pollGamepad(true,true);
    assert.ok(input.drive().steer<0 && input.drive(true).steer>0);
    assert.equal(input.drive().throttle,1);assert.equal(input.drive(true).throttle,0);
    assert.equal(input.drive(true).brake,1);assert.ok(input.drive(true).jump);
    assert.ok(!input.justPressed('back'));
    input.endFrame();input.pollGamepad(false);
    assert.ok(input.justPressed('up') && input.justPressed('back'));
  }finally{
    pads.length=0;input.pollGamepad();input.endFrame();
    if(prev)Object.defineProperty(navigator,'getGamepads',prev);else delete navigator.getGamepads;
  }
});

test('announcer never switches to a UK or network voice and respects mute',()=>{
  const spoken=[];
  globalThis.speechSynthesis={getVoices:()=>[{lang:'en-GB',localService:true},{lang:'en-US',localService:false}],speak:line=>spoken.push(line),cancel(){}};
  globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
  try{
    audio.unlocked=true;
    audio.announce('First');assert.equal(spoken.length,0);
    const voice={lang:'en-US',localService:true};
    speechSynthesis.getVoices=()=>[voice];audio.announce('Second');
    assert.equal(spoken[0].voice,voice);
    audio.setMuted(true);audio.announce('Third');
    assert.equal(spoken.length,1);
  }finally{
    audio.unlocked=false;audio.voice=null;audio.setMuted(false);
    delete globalThis.speechSynthesis;delete globalThis.SpeechSynthesisUtterance;
  }
});

test('gallery moves the wall boundary, keeping the middle lane clear',()=>{
  const t=buildTrack('haunt'),i=t.portraits[0],p=t.samples[i],d=i%2?-62:62;
  const edge=()=>t.surfaceAt(p.x-p.dy*d,p.y+p.dx*d,i);
  t.moveBridge((Math.PI-i)/1.5);
  assert.notEqual(edge(),SURF.WALL);
  t.stage=2;
  assert.equal(edge(),SURF.WALL);
  assert.notEqual(t.surfaceAt(p.x,p.y,i),SURF.WALL);
  t.moveBridge((2*Math.PI-i)/1.5);
  assert.notEqual(edge(),SURF.WALL);
});

test('the carriage gap waits for traffic and clears at all classes',()=>{
  for(const mirror of [false,true])for(const engine of [50,100,150,200]){
    const r=new RaceScene({track:buildTrack('rail',mirror),prefs:{engine},weather:'CLEAR'},{mode:'practice'});
    r.enter();
    const t=r.track,k=r.player,i=t.carriage.from-10,p=t.samples[i];
    Object.assign(k,{x:p.x,y:p.y,sampleIdx:i,heading:Math.atan2(p.dy,p.dx),lap:2,vx:p.dx*150,vy:p.dy*150});
    r.phase='racing';r.countdownT=r.flyby=0;
    r.update(1/60);
    assert.equal(t.stage,1);
    t.stage=2;
    const q=t.samples[t.carriage.from+2];
    assert.equal(t.locate(q.x,q.y).voided,true);
    for(let j=0;j<320&&k.sampleIdx<t.carriage.to+4;j++){
      k.update(1/60,{steer:0,throttle:1},t,true);
    }
    assert.ok(!k.falls && k.sampleIdx>=t.carriage.to+4);
  }
});
