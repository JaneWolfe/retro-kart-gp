import test from 'node:test';
import assert from 'node:assert/strict';
import {buildTrack,buildSamples,SURF} from '../src/game/track.js';
import {SKY_ROUTES,TRACKS,RACERS} from '../src/game/data.js';
import {RaceScene,ENGINE_SCALE} from '../src/game/race.js';
import {Kart} from '../src/game/kart.js';
import {AIController} from '../src/game/ai.js';
import {twist,platformOffset,hazardPose} from '../src/game/skyway.js';
import {T} from '../src/three/geometry.js';
import {rollCamera,followTwist} from '../src/three/skyway.js';
import {input} from '../src/engine/input.js';

const dt=1/60;
function practice(track,engine=100){
  const race=new RaceScene({track,prefs:{engine},weather:'CLEAR'},{mode:'practice'});
  race.enter();
  return race;
}
function at(track,i,speed=0){
  const p=track.samples[i];
  const k=new Kart({...p,sampleIdx:i,racer:RACERS[0],heading:Math.atan2(p.dy,p.dx)});
  k.speed=speed;k.vx=speed*p.dx;k.vy=speed*p.dy;
  return k;
}

test('sky races are longer than every previous circuit and have driveable centre lines',()=>{
  const max=Math.max(...TRACKS.filter(t=>!t.skyway).map(t=>buildSamples(t.id).length));
  for(const {id} of SKY_ROUTES)for(const mirror of [false,true]){
    const t=buildTrack(id,mirror);
    assert.ok(t.length>max);
    assert.equal(t.hazards.length,10);
    t.samples.forEach((p,i)=>{
      assert.ok(!t.locate(p.x,p.y,i).voided);
      assert.notEqual(t.surfaceAt(p.x,p.y,i),SURF.WALL);
    });
  }
});

test('a continuous spiral carries car and camera upside down and back on either layout',()=>{
  for(const {id} of SKY_ROUTES)for(const mirror of [false,true]){
    const t=buildTrack(id,mirror);
    for(const tube of t.tunnels){
      let last;
      for(let i=0;i<=100;i++){
        const x=tube.x+tube.dir*tube.length*i/100;
        const p=twist(t,x,tube.y,0);
        if(last)assert.ok(Math.hypot(p.y-last.y,p.z-last.z)<10);
        last=p;
        if(i!==50)continue;
        const kart=new T.Group(),cam=new T.PerspectiveCamera();
        kart.position.set(x,0,tube.y);
        cam.position.set(x-45*tube.dir,30,tube.y);
        cam.lookAt(x+45*tube.dir,10,tube.y);
        followTwist(t,kart);rollCamera(t,cam,{x,y:tube.y});
        assert.ok(kart.position.y>155 && cam.position.y>120);
        for(const model of [kart,cam]){
          assert.ok(new T.Vector3(0,1,0).applyQuaternion(model.quaternion).y<-.95);
        }
      }
      assert.ok(Math.abs(last.y)<.001 && last.upY>.999);
    }
  }
});

test('grounded cars ride shuttles; falling restores a safe checkpoint without awarding a lap',()=>{
  const t=buildTrack('halo'),k=at(t,t.crossing+5);
  k.safeIdx=t.crossing-10;
  k.lap=k.circuit=2;
  k.update(dt,{steer:0},t,true);
  const x=k.x,y=k.y,d=k.ride;
  assert.ok(d);
  t.moveBridge(.5);
  k.update(dt,{steer:0},t,true);
  assert.ok(Math.abs(Math.hypot(k.x-x,k.y-y)-Math.abs(platformOffset(d,.5)-platformOffset(d,0)))<.01);
  const p=t.samples[k.sampleIdx];
  k.x+=p.dy*90;k.y-=p.dx*90;
  for(let i=0;i<31;i++)k.update(dt,{steer:0},t,true);
  assert.ok(k.fallT>0 && k.z<-50);
  for(let i=0;i<28;i++)k.update(dt,{steer:0},t,true);
  assert.equal(k.falls,1);
  assert.equal(k.sampleIdx,t.crossing-10);
  assert.equal(k.lap,2);
  assert.equal(k.lapTimes.length,0);
  assert.ok(k.recoveryT>0 && !k.spinOut());
});

test('a timed jump clears a moving hazard that slows a grounded car; a spin rewards only landing',()=>{
  const t=buildTrack('halo'),r=practice(t),o=r.obstacles[0];
  const k=r.player,p=hazardPose(o,.36);
  Object.assign(k,{x:p.x,y:p.y,speed:250,vx:250});
  r.time=.36;r.updateObstacles(dt);
  assert.ok(k.speed<150 && k.hazardT>0);
  const jumper=at(t,o.idx-5,250);
  for(let i=0;i<21;i++)jumper.update(dt,{throttle:1,steer:0,jump:i===0||i===8},t,true);
  assert.ok(jumper.z>28 && jumper.trickAngle>0 && jumper.boostT===0);
  Object.assign(jumper,{x:p.x,y:p.y,sampleIdx:o.idx});
  r.karts=[jumper];r.updateObstacles(dt);
  assert.equal(jumper.hazardT,0);
  for(let i=0;i<26;i++)jumper.update(dt,{steer:0,throttle:1},t,true);
  assert.equal(jumper.tricks,1);
  assert.ok(jumper.boostT>0);
});

test('all 24 class and layout combinations can jump both gaps and finish the shortcut',()=>{
  for(const {id} of SKY_ROUTES)for(const mirror of [false,true])for(const engine of Object.keys(ENGINE_SCALE)){
    const track=buildTrack(id,mirror),r=practice(track,Number(engine)),k=r.player;
    r.goToSector(2);
    const driver=new AIController(k,track,1,0);
    r.ai.set(k,driver);
    driver.scPath={pts:track.cut.points,exit:track.cut.exit,i:1,until:20};
    let jumps=0,rewards=0;
    for(let i=0;i<1000 && k.sampleIdx<track.cut.exit+22;i++){
      r.update(dt);
      if(k.events.includes('jump'))jumps++;
      if(k.events.includes('sky_cut'))rewards++;
    }
    assert.ok(k.sampleIdx>=track.cut.exit+22);
    assert.deepEqual([jumps,rewards,k.falls],[2,1,0],id+' mirror='+mirror+' engine='+engine);
  }
});

test('practice starts point at a collectible ring and do not create fake lap records',()=>{
  input.down.add('up');
  try{
    for(const {id} of SKY_ROUTES)for(const mirror of [false,true]){
      const r=practice(buildTrack(id,mirror)),k=r.player;
      k.lap=k.circuit=3;k.passedHalf=true;
      r.goToSector(3);
      for(let i=0;i<110;i++)r.update(dt);
      assert.equal(k.rings,1);
      assert.equal(k.lapTimes.length,0);
      assert.equal(k.lap,0);
      assert.equal(r.fullTape.frames.length,0);
    }
  }finally{input.down.clear()}
});
