import test from 'node:test';
import assert from 'node:assert/strict';
import {RaceScene,ENGINE_SCALE} from '../src/game/race.js';
import {buildTrack} from '../src/game/track.js';
import {AIController} from '../src/game/ai.js';
import {SKY_ROUTES} from '../src/game/data.js';
import {ITEMS,updateStage} from '../src/game/overdrive.js';

function scene(id='halo',mirror=false,engine=100,mode='practice'){
  const r=new RaceScene({track:buildTrack(id,mirror),prefs:{engine},weather:'CLEAR'},{mode});
  r.enter();
  return r;
}

test('deck change waits for traffic; both broken spans work at every engine class',()=>{
  for(const {id} of SKY_ROUTES)for(const mirror of [false,true])for(const engine in ENGINE_SCALE){
    const r=scene(id,mirror,engine),k=r.player,t=r.track;
    r.goToSector(1);
    k.lap=3;
    updateStage(r);
    assert.equal(t.stage,1);
    t.stage=3;
    r.ai.set(k,new AIController(k,t));
    for(let i=0;i<600 && k.sampleIdx<t.crossing+47;i++)r.update(1/60);
    assert.ok(k.sampleIdx>=t.crossing+47 && !k.falls,id+' '+engine+' '+mirror+' falls '+k.falls);
  }
});

test('glide extends a directional trick, straightening for landing earns a perfect',()=>{
  const r=scene(),k=r.player,t=r.track;
  k.speed=k.vx=190;
  for(let i=0;i<55;i++)k.update(1/60,{steer:i===10?-1:0,throttle:1,jump:i===0||i===10,glide:true},t,true);
  assert.equal(k.trickDir,-1);
  assert.ok(k.airborne && k.gliding);
  for(let i=0;i<50;i++)k.update(1/60,{steer:0,throttle:1},t,true);
  assert.equal(k.perfects,1);
  assert.equal(k.combo,1);
  assert.ok(!k.gliding);
});

test('all twelve powers activate, pulse respects shields and warp cannot cross the line',()=>{
  assert.equal(new Set(ITEMS).size,12);
  for(const item of ITEMS){
    const r=scene('halo',false,100,'gp'),[k,o]=r.karts;
    k.item=item;
    o.shield=true;
    if(item==='warp'){
      k.sampleIdx=1439;
      r.tryUseItem(k);
      assert.equal(k.item,item);
      k.sampleIdx=10;
    }
    r.tryUseItem(k);
    assert.equal(k.item,null,item);
    if(item==='pulse')assert.ok(!o.shield && !o.spinT);
    if(item==='warp')assert.ok(k.sampleIdx>10 && !k.lap);
    if(item==='flight')assert.ok(k.airborne);
  }
});

import {ADVENTURE} from '../src/game/adventure.js';
import {Challenge} from '../src/game/challenge.js';

test('104 secret routes and 48 broken bridges are driveable, with one reward per completed fork',()=>{
  for(const {id} of ADVENTURE)for(const mirror of [false,true])for(const engine in ENGINE_SCALE){
    const r=scene(id,mirror,engine),t=r.track;
    for(const [i,sc] of [...t.shortcuts,null].entries()){
      r.enter();r.goToSector(i);
      const k=r.player,d=new AIController(k,t);
      r.ai.set(k,d);
      if(sc)d.scPath={pts:sc.points,exit:sc.exit,i:1,until:30};
      let rewards=0;
      const goal=sc?sc.exit+19:t.crossing+47;
      for(let j=0;j<1350 && k.sampleIdx<goal;j++){
        r.update(1/60);
        if(k.events.includes('sky_cut'))rewards++;
      }
      assert.ok(k.sampleIdx>=goal && !k.falls && !k.lap,id+' '+engine+' '+mirror+' '+i);
      assert.equal(rewards,Number(!!sc));
      if(sc)assert.ok(k.crests.has(sc.name),id+' '+engine+' '+mirror+' '+i);
    }
  }
});

test('no hidden passage intersects a different road beyond its merge zone',()=>{
  for(const {id} of ADVENTURE){
    const t=buildTrack(id);
    for(const sc of t.shortcuts){
      for(const p of sc.points.slice(26,118)){
        for(const list of [t.route,...t.shortcuts.filter(o=>o!==sc)]){
          assert.ok(list.points.every(q=>(p.x-q.x)**2+(p.y-q.y)**2>160**2),id+' '+sc.name);
        }
      }
    }
  }
});

test('checkpoint progress cannot be farmed by reversing and expiry ends sprint',()=>{
  const r=scene('dread',false,100,'sprint'),k=r.player,c=r.challenge;
  k.circuit=k.lap=1;k.sampleIdx=196;
  c.update(r,.01);k.sampleIdx=38;c.update(r,.01);k.sampleIdx=196;c.update(r,.01);
  assert.equal(c.gates,1);
  c.update(r,200);
  assert.equal(c.result,'TIME UP');
  assert.equal(c.failed,true);
});

test('survival damage cooldown and stunt combo scoring are independent',()=>{
  const r=scene('dread',false,100,'survival'),k=r.player,c=r.challenge;
  k.events=['hazard','spin'];c.update(r,.1);c.update(r,.1);
  assert.equal(c.lives,2);
  c.update(r,2);c.update(r,2);
  assert.equal(c.result,'OUT OF LIVES');
  r.mode='stunt';const run=new Challenge(r);
  k.events=['trick_land','ring'];k.combo=3;k.perfect=true;
  run.update(r,.01);assert.equal(run.points,790);
});

test('elimination drops the last driver and resolves a human loss without an extra lap',()=>{
  const r=scene('dread',false,100,'knockout'),k=r.player,c=r.challenge;
  for(const o of r.karts){o.lap=o.circuit=1;o.sampleIdx=45}
  k.sampleIdx=215;c.update(r,.01);
  assert.equal(c.left,7);
  assert.equal(r.karts.at(-1).out,8);
  k.sampleIdx=8;r.karts[1].sampleIdx=370;c.update(r,.01);
  assert.equal(c.result,'ELIMINATED');
  assert.equal(r.positionOf(k),6);
});
