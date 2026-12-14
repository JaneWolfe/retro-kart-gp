import test from 'node:test';
import assert from 'node:assert/strict';
import {input} from '../src/engine/input.js';
import {TRACKS,RACERS} from '../src/game/data.js';
import {buildSamples,SURF,WORLD} from '../src/game/track.js';
import {RaceScene,ENGINE_SCALE} from '../src/game/race.js';
import {Championship,Career,CUPS} from '../src/game/career.js';
import {CupScene,CupSelectScene} from '../src/game/scenes.js';
import {FinishTape} from '../src/game/replay.js';
import {resolveKartCollisions} from '../src/game/kart.js';

const dt=1/60;
function press(scene,key){
  input.pressed.add(key);
  scene.update(dt);
  input.endFrame();
}

test('mirror reflects geometry and tangent for all eleven tracks',()=>{
  for(const {id} of TRACKS){
    const normal=buildSamples(id).samples;
    const mirror=buildSamples(id,true).samples;
    normal.forEach((p,i)=>{
      const q=mirror[i];
      assert.ok(Math.abs(WORLD-p.x-q.x)<1e-7 && Math.abs(p.y-q.y)<1e-7);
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

test('split cameras toggle independently, preserve driving, reset on restart and reward late gas',()=>{
  const track={...buildSamples(),id:'sunset',tunnels:[],itemBoxes:[],solids:[],anchor:i=>i*60,
    surfaceAt:()=>SURF.ROAD,moveBridge(){},startGrid(n){
      return Array.from({length:n},(_,i)=>({...this.samples[1424-i*6],idx:1424-i*6,heading:0}));
    }};
  const game={track,prefs:{engine:150,reducedMotion:true},weather:'CLEAR',display:{mode:'wide'}};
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
