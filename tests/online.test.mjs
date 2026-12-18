import test from 'node:test';
import assert from 'node:assert/strict';
import {once,on} from 'node:events';
import {WebSocket} from 'ws';
import {createHost} from '../server/index.mjs';
import {Match,settings} from '../server/match.mjs';
import {readInvite} from '../src/game/online.js';
import {TRACKS} from '../src/game/data.js';
import {AIController} from '../src/game/ai.js';

const config={track:'toy',engine:100,mirror:false,laps:1};
const drivers=['blaze','minty'];

test('only recognised room settings and well-formed invitations are accepted',()=>{
  const id='1234567890abcdefabcdefab';
  assert.deepEqual(readInvite('#race='+id+'&host=onyx'),{id,host:'onyx'});
  assert.equal(readInvite('#race=123&host=onyx'),null);
  assert.equal(readInvite('#race='+id+'&host=test'),null);
  assert.deepEqual(settings({...config,extra:'ignored'}),config);
  for(const field of [{engine:250},{track:'__proto__'},{mirror:'true'},{laps:2}]){
    assert.equal(settings({...config,...field}),null);
  }
});

test('server builds a two-car grid on every course and never accepts client positions or scores',()=>{
  for(const {id} of TRACKS){
    const m=new Match({...config,track:id},drivers);
    assert.deepEqual(m.race.karts.map(k=>k.racer.id),drivers);
    assert.equal(m.drive(0,{throttle:10,steer:0,brake:0}),false);
    assert.ok(m.drive(1,{throttle:1,brake:0,steer:.1,x:-100,finishTime:0,lap:2}));
    m.step();
    const frame=m.snapshot();
    assert.equal(frame.cars[1].finishTime,null);
    assert.equal(frame.cars[1].lap,0);
    assert.ok(frame.cars[1].x>0);
    assert.ok(!JSON.stringify(frame).includes('NaN'));
    assert.equal(m.race.fullTape.frames.length,0);
  }
});

test('both drivers finish a server-controlled race with authoritative times',()=>{
  const m=new Match({...config,mirror:true},drivers);
  const controllers=m.race.karts.map((k,i)=>new AIController(k,m.race.track,1,i));
  let times;
  for(let j=0;j<18000&&!times;j++){
    controllers.forEach((bot,i)=>{
      const c=bot.getControls(1/60,m.race.time,m.race);
      m.drive(i,{throttle:0,brake:0,steer:0,...c});
    });
    times=m.step();
    if(j%3===0)m.snapshot();
  }
  assert.ok(times?.every(t=>t>0));
  assert.deepEqual(times,m.race.karts.map(k=>k.finishTime));
  assert.ok(!m.race.tape.frames.length);
});

test('dropped controls return to neutral, and the second driver gets a finish window',()=>{
  const m=new Match(config,drivers);
  m.drive(0,{throttle:1,steer:.6,brake:0,jump:true});
  for(let i=0;i<32;i++)m.step();
  assert.equal(m.controls[0].throttle,0);
  assert.equal(m.controls[0].steer,0);
  m.race.phase='racing';
  m.race.player.lap=2;
  m.step();
  assert.equal(m.snapshot().grace,30);
  let result;
  for(let i=0;i<1800;i++)result=m.step();
  assert.deepEqual(result,[m.race.player.finishTime,null]);
});

test('host serves only the game and refuses extra seats, stale invites and foreign origins', {timeout:10000}, async t=>{
  const host=createHost();
  host.listen(0,'127.0.0.1');
  await once(host,'listening');
  const base='http://127.0.0.1:'+host.address().port;
  const url=base.replace('http','ws')+'/race';
  const clients=[];
  t.after(()=>{for(const socket of clients)socket.terminate();host.close()});
  const page=await (await fetch(base)).text();
  assert.ok(page.includes('data-online="1"')&&!page.includes('href="Play%20Overdrive'));
  assert.ok(page.includes('href="/manifest.webmanifest"'));
  const solo=await (await fetch(base+'/solo')).text();
  assert.ok(solo.includes('<body>')&&!solo.includes('data-online="1"'));
  const worker=await fetch(base+'/sw.js');
  assert.match(worker.headers.get('content-type'),/javascript/);
  assert.match(await worker.text(),/\/\/ [a-f0-9]{64}$/);
  const manifest=await (await fetch(base+'/manifest.webmanifest')).json();
  assert.equal(manifest.start_url,'/');
  assert.equal(manifest.display,'standalone');
  for(const {src,sizes} of manifest.icons){
    const icon=await fetch(base+src);
    assert.equal(icon.headers.get('content-type'),'image/png');
    const bytes=Buffer.from(await icon.arrayBuffer());
    assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),sizes);
  }
  assert.equal((await fetch(base+'/icon-180.png')).status,200);
  assert.equal((await fetch(base+'/server/index.mjs')).status,404);
  assert.equal((await fetch(base+'/.git/config')).status,404);
  assert.equal((await fetch(base+'/health')).status,200);
  const foreign=new WebSocket(url,{origin:'https://example.org'});
  await once(foreign,'error');
  const connect=async()=>{
    const socket=new WebSocket(url,{origin:base});
    clients.push(socket);
    await once(socket,'open');
    return socket;
  };
  const receive=async socket=>JSON.parse((await once(socket,'message'))[0]);
  const send=(socket,msg)=>socket.send(JSON.stringify(msg));
  const a=await connect();
  send(a,{type:'host',driver:'blaze',...config});
  const {id}=await receive(a);
  const b=await connect();
  send(b,{type:'join',driver:'minty',id});
  const both=await Promise.all([receive(a),receive(b)]);
  assert.deepEqual(both.map(o=>o.seat),[0,1]);
  const c=await connect();
  send(c,{type:'join',id,driver:'onyx'});
  assert.equal((await receive(c)).message,'Room already full');
  send(a,{type:'ready',ready:true});
  const status=await Promise.all([receive(a),receive(b)]);
  assert.ok(status.every(o=>o.ready[0]&&!o.ready[1]));
  send(b,{type:'ready',ready:true});
  const frames=await Promise.all([a,b].map(async socket=>{
    for await(const [raw] of on(socket,'message')){
      const frame=JSON.parse(raw);
      if(frame.type==='frame')return frame;
    }
  }));
  assert.deepEqual(frames[0],frames[1]);
  const ended=new Promise(resolve=>a.on('message',raw=>{
    const data=JSON.parse(raw);
    if(data.type==='error')resolve(data.message);
  }));
  b.close();
  assert.equal(await ended,'Opponent disconnected');
  const stale=await connect();
  send(stale,{type:'join',id,driver:'onyx'});
  assert.equal((await receive(stale)).message,'Invite expired');
});
