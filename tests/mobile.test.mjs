import test from 'node:test';
import assert from 'node:assert/strict';
import {TouchInput,response,bank} from '../src/engine/touch.js';
import {input} from '../src/engine/input.js';
import {Match} from '../server/match.mjs';

function phone(t){
  const touch=new TouchInput();
  input.touch=touch;
  touch.driving=touch.active=true;
  t.after(()=>{input.touch=null;input.endFrame()});
  return touch;
}

test('independent fingers can drift and steer; taps survive release until the next tick',t=>{
  const pad=phone(t);
  pad.hold(1,'stick');pad.stick=-.65;
  pad.hold(2,'drift');
  pad.hold(3,'jump');
  pad.hold(4,'item');pad.release(4,'item');
  const ctl=input.drive();
  assert.equal(ctl.steer,-.65);
  assert.ok(ctl.drift && ctl.driftPressed && ctl.jump && ctl.glide && ctl.useItem);
  input.endFrame();
  pad.release(3,'stick');
  const held=input.drive();
  assert.ok(held.drift && held.glide);
  assert.equal(held.steer,-.65);
  assert.ok(!held.useItem && !held.driftPressed && !held.jump);
  pad.release(1,'stick');
  assert.equal(input.drive().steer,0);
  assert.ok(input.drive().drift);
  pad.reset();
  assert.ok(!input.drive().drift && !input.drive().glide);
});

test('braking cuts auto gas and touch never applies to another player or a controller',t=>{
  const pad=phone(t);
  assert.equal(input.drive().throttle,1);
  assert.equal(input.drive(true).throttle,0);
  pad.hold(5,'brake');
  assert.equal(input.drive().throttle,0);
  assert.equal(input.drive().brake,1);
  pad.release(5,'brake');
  assert.equal(input.drive().throttle,1);
  pad.active=false;
  assert.equal(input.drive().throttle,0);
  pad.active=true;
  pad.driving=false;
  assert.equal(input.drive().throttle,0);
});

test('tilt is orientation aware, bounded and yields to the joystick',t=>{
  const pad=phone(t);
  assert.equal(Math.round(bank(0,18,0)),18);
  assert.equal(Math.round(bank(18,0,90)),18);
  assert.equal(Math.round(bank(18,0,270)),-18);
  assert.equal(Math.round(bank(0,18,180)),-18);
  assert.equal(response(.03),0);
  assert.equal(response(3),1);
  assert.equal(response(-1.5),-1);
  pad.tilt=-.8;
  assert.equal(input.drive().steer,-.8);
  pad.hold(1,'stick');
  assert.equal(input.drive().steer,0);
  pad.release(1,'stick');
  assert.equal(input.drive().steer,-.8);
});

test('a guest phone races against a keyboard, jumps and recovers on the server',t=>{
  const m=new Match({track:'toy',engine:100,mirror:false,laps:1},['blaze','minty']);
  const pad=phone(t);
  const step=()=>{
    assert.ok(m.drive(0,{steer:0,throttle:1,brake:0}));
    assert.ok(m.drive(1,input.drive()));
    m.step();
    input.endFrame();
  };
  for(let i=0;i<285;i++)step();
  assert.ok(m.race.karts.every(k=>k.speed>30));
  pad.hold(1,'jump');step();
  assert.ok(m.race.karts[1].airborne);
  pad.reset();
  pad.hold(2,'recover');step();
  assert.ok(m.race.karts[1].recoveryT>0);
  assert.equal(m.race.karts[0].recoveryT,0);
});
