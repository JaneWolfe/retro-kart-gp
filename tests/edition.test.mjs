import test from 'node:test';
import assert from 'node:assert/strict';
import {input} from '../src/engine/input.js';
import {TRACKS,RACERS} from '../src/game/data.js';
import {buildSamples,SURF} from '../src/game/track.js';
import {RaceScene,ENGINE_SCALE} from '../src/game/race.js';
import {Championship,Career,CUPS} from '../src/game/career.js';
import {AIController} from '../src/game/ai.js';
import {CupScene,CupSelectScene,SelectScene} from '../src/game/scenes.js';
import {FinishTape} from '../src/game/replay.js';
import {resolveKartCollisions} from '../src/game/kart.js';

const dt=1/60;
function press(scene,key){
  input.pressed.add(key);
  scene.update(dt);
  input.endFrame();
}

test('mirror reflects geometry and tangent for all fourteen tracks',()=>{
  for(const {id} of TRACKS){
    const {samples:normal,size}=buildSamples(id);
    const mirror=buildSamples(id,true).samples;
    normal.forEach((p,i)=>{
      const q=mirror[i];
      assert.ok(Math.abs(size-p.x-q.x)<1e-7 && Math.abs(p.y-q.y)<1e-7);
      assert.ok(Math.abs(p.dx+q.dx)<1e-7 && Math.abs(p.dy-q.dy)<1e-7);
    });
  }
});

test('custom cup preserves tap order and removal, and map back restores the scored circuit',()=>{
  let selected;
  const game={prefs:{customCup:[]},savePrefs(){},startCup:(id,order)=>{selected=order},
    loadTrack(id){this.loaded=id}};
  const builder=new CupSelectScene(game,'blaze');
  builder.sel=CUPS.length-1;
  press(builder,'start');
  for(const i of [3,2,5,2,TRACKS.length]){builder.sel=i;press(builder,'start')}
  assert.deepEqual(selected,[3,5]);
  assert.deepEqual(game.prefs.customCup,selected);
  game.cup=new Championship(selected,'CUSTOM CUP');
  game.cup.round=1;
  const scores=new CupScene(game,'blaze');
  press(scores,'start');
  assert.equal(scores.page,'map');
  press(scores,'back');
  assert.equal(game.loaded,TRACKS[3].id);
});

test('eight-driver scoring, achievements and lap records are separate by variant',()=>{
  const cup=new Championship([0,1,2]);
  const results=RACERS.map((racer,i)=>({racer,isPlayer:!i,playerNo:i?null:1,lapTimes:[42],bestLap:42}));
  const career=new Career();
  for(let i=0;i<3;i++){
    cup.score(results);
    career.finish({...TRACKS[i],recordKey:TRACKS[i].id+'-50-mirror',mirror:true},results,'cup',cup);
  }
  assert.equal(cup.rows[0].points,45);
  assert.equal(cup.rows[7].points,3);
  assert.ok(career.stats.awards.includes('CLEAN SWEEP'));
  assert.equal(career.stats.records['sunset-50-mirror-race'].time,42);
  assert.equal(career.stats.records['sunset-50-race'],undefined);
});

function mockGame(){
  const track={...buildSamples(),id:'sunset',tunnels:[],itemBoxes:[],solids:[],anchor:i=>i*60,
    surfaceAt:()=>SURF.ROAD,moveBridge(){},startGrid(n){
      return Array.from({length:n},(_,i)=>({...this.samples[1424-i*6],idx:1424-i*6,heading:0}));
    }};
  const game={track,prefs:{engine:150,reducedMotion:true},weather:'CLEAR',display:{mode:'wide'}};
  return game;
}

test('split cameras toggle independently, preserve driving, reset on restart and reward late gas',()=>{
  const game=mockGame();
  const race=new RaceScene(game,{mode:'vs',racerId:'blaze',secondId:'onyx'});
  race.enter();
  assert.equal(race.karts.length,8);
  assert.equal(race.ai.size,6);
  assert.ok(race.karts.every(k=>k.engine===ENGINE_SCALE[150]));
  press(race,'rear');
  press(race,'p2rear');
  press(race,'rear');
  assert.deepEqual(race.views.map(v=>v.rear),[false,true]);
  race.countdownT=.4;
  input.down.add('up');
  try{for(let i=0;i<30;i++)race.update(dt)}finally{input.down.clear()}
  assert.ok(race.player.boostT>0 && race.player.speed>race.karts[1].speed);
  race.enter();
  assert.ok(race.views.every(v=>!v.rear));
});

test('overlapping cars on different road levels do not collide',()=>{
  const a={x:1,y:1,z:0,roadHeight:155},b={x:2,y:1,z:0,roadHeight:0};
  resolveKartCollisions([a,b]);
  assert.equal(a.x,1);
  assert.equal(b.x,2);
});

test('full replay retains the start, interpolates and pauses after downsampling',()=>{
  const tape=new FinishTape(true);
  const player={racer:RACERS[0],heading:0,x:0,y:0};
  const race={karts:[player],views:[{player,cam:{angle:0}}],oils:[],pucks:[]};
  for(let i=0;i<21000;i++){
    player.x=i;
    race.time=i/60;
    tape.record(race);
  }
  assert.ok(tape.frames.length<=4800);
  assert.equal(tape.duration,350);
  assert.equal(tape.current.karts[0].x,0);
  tape.elapsed=201.25;
  tape.paused=true;
  tape.update(1);
  assert.equal(tape.current.views[0].player.x,201.25*60);
  assert.equal(player.x,20999);
});

test('free practice can run beyond the lap limit without items, career or replay growth',()=>{
  const game=mockGame();
  const race=new RaceScene(game,{mode:'practice',racerId:'blaze'});
  race.enter();
  assert.equal(race.karts.length,1);
  assert.equal(race.ghost,null);
  assert.equal(race.itemsEnabled,false);
  race.countdownT=0;
  const k=race.player;
  for(const time of [34,28,32,31,35,36]){
    k.lap++;
    k.lapTimes.push(time);
    k.events=['lap'];
    race.handleKartEvents(k);
    race.update(dt);
  }
  assert.equal(race.views[0].best,28);
  assert.equal(k.finished,false);
  assert.equal(race.fullTape.frames.length,0);
  assert.ok(k.lapTimes.length<=2);
});

test('grid selector never displaces either player or exceeds capacity',()=>{
  const game=mockGame();
  for(const rivals of [0,1,3,6,7]){
    game.prefs.rivals=rivals;
    for(const mode of ['gp','vs','cup']){
      const r=new RaceScene(game,{racerId:'blaze',secondId:'onyx',mode});
      r.enter();
      assert.equal(r.ai.size,Math.min(mode==='vs'?6:7,rivals));
      assert.equal(r.karts.length,r.ai.size+r.views.length);
      if(mode==='vs')assert.equal(r.views[1].player.racer.id,'onyx');
    }
  }
});

test('rival follows a tow, commits to a passing lane and remembers who overtook',()=>{
  const track={samples:Array.from({length:100},(_,i)=>({x:10*i,y:0,dx:1,dy:0}))};
  const k={x:0,y:0,heading:0,vx:160,vy:0,speed:160,sampleIdx:0,draft:0,spinT:0};
  const o={...k,x:110,y:13}, race={karts:[k,o]};
  const ai=new AIController(k,track,1,1);
  ai.getControls(dt,3,race);
  assert.ok(ai.passOffset>0 && !ai.passUntil);
  o.x=40;
  ai.getControls(dt,3.1,race);
  assert.ok(ai.passLane<0 && ai.passUntil>3.3);
  o.y=-12;
  ai.getControls(dt,3.2,race);
  assert.ok(ai.passLane<0);
  o.x=-5;
  ai.getControls(dt,4,race);
  o.x=3;
  ai.getControls(dt,4.1,race);
  assert.equal(ai.rival,o);
  ai.getControls(dt,12,race);
  assert.equal(ai.rival,null);
});

test('customisation wraps parts and numbers without overwriting other settings',()=>{
  const game={prefs:{kit:{}},savePrefs(){}};
  const scene=new SelectScene(game,'gp',null,'blaze');
  for(let i=0;i<4;i++)scene.parts()[i].change(-1);
  scene.parts()[3].change(-1);
  assert.deepEqual(game.prefs.kit.blaze,{wheels:3,spoiler:3,livery:3,number:99});
  scene.parts()[3].change(1);
  assert.equal(scene.parts()[3].value,'00');
});

test('director cycles shots without seeking or unpausing a replay',()=>{
  const tape=new FinishTape(true);
  tape.elapsed=8;
  tape.paused=true;
  assert.equal(tape.shot,3);
  for(const name of ['CHASE','TRACKSIDE','AERIAL','FRONT','AUTO']){
    tape.cycleCamera();
    assert.equal(tape.cameraName,name);
    assert.equal(tape.elapsed,8);
    assert.ok(tape.paused);
  }
});
