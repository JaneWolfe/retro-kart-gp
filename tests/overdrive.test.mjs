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
})
