import test from 'node:test';
import assert from 'node:assert/strict';
import { T, dispose } from '../src/three/geometry.js';
import { Car } from '../src/three/car.js';
import { Renderer } from '../src/three/renderer.js';
import { RaceScene, CAMERA_MODES } from '../src/game/race.js';
import { RACERS, TRACKS } from '../src/game/data.js';
import { buildSamples, ROAD_W } from '../src/game/track.js';
import { addTerrain } from '../src/three/world.js';
import { mulberry32 } from '../src/engine/math.js';

test('mountains, hills and skyline clear each circuit including the final bend', () => {
  for(const {id} of TRACKS){
    const {samples} = buildSamples(id);
    // Include the inside line across the last bend as well as the main road.
    const a = samples[1300], b = samples[1380];
    const points = Array.from({length:21},(_,i)=>({
      x:a.x+(b.x-a.x)*i/20, y:a.y+(b.y-a.y)*i/20
    }));
    const track = {id,samples,shortcuts:[{points}]};
    const route = samples.concat(points);
    let count = 0;
    const check = (x,z,radius) => {
      count++;
      const limit = (radius+ROAD_W/2+100)**2;
      const hit = route.findIndex(p=>(p.x-x)**2+(p.y-z)**2<limit);
      assert.equal(hit,-1,id+' terrain intersects route at '+hit);
    };
    const round = (x,y,z,w,h,d)=>check(x,z,Math.max(w,d));
    const skyline = {peak:round,orb:round,box:(x,y,z,w,h,d)=>check(x,z,Math.hypot(w,d)/2)};
    addTerrain(skyline,track,mulberry32(934));
    assert.ok(count>0);
  }
});

test('car follows the road, steers the front axle and keeps its shadow on the ground', t => {
  // Stub only the paint operations for plate and contact-shadow textures.
  const ctx = { fillRect(){}, fillText(){}, createRadialGradient: () => ({addColorStop(){}}) };
  globalThis.document = {createElement: () => ({getContext: () => ctx})};
  t.after(() => { delete globalThis.document; });
  const scene = new T.Scene(), car = new Car(scene);
  const track = {samples: [{grade:.12,bank:-.05}], elevationAt: () => 20};
  const kart = {racer:RACERS[0], sampleIdx:0, x:100, y:200, heading:0, z:0, zOff:0,
    steering:.8, distance:37, braking:false, boostT:0};
  const prefs = {paint:{}};
  car.drive(kart,track,prefs,0);
  assert.equal(car.root.rotation.x,.12);
  assert.equal(car.root.rotation.z,-.05);
  for(const {front,pivot,wheel} of car.wheels){
    assert.equal(pivot.rotation.y,front?-.8*.37:0);
    assert.equal(wheel.rotation.x,-10);
  }
  const y = car.shadow.getWorldPosition(new T.Vector3()).y;
  const lamp = car.lamp.color.getHex();
  Object.assign(kart,{z:40,braking:true,boostT:1});
  car.drive(kart,track,prefs,1);
  assert.equal(car.root.position.y,60.6);
  assert.ok(Math.abs(car.shadow.getWorldPosition(new T.Vector3()).y-y)<.5);
  assert.ok(car.shadow.material.opacity<1);
  assert.notEqual(car.lamp.color.getHex(),lamp);
  assert.ok(car.fire.visible);
  dispose(scene);
});

test('chase cameras clear crests and rise part way with the airborne car', () => {
  const race = new RaceScene({}, {});
  race.track = {tunnels:[], elevationAt:x=>x<0?39:0};
  race.countdownT = 0;
  const player = {x:0,y:0,speed:0,heading:0,steerVis:0,z:0};
  const cam = {angle:0,bank:0,boost:0};
  for(const [camMode,mode] of CAMERA_MODES.entries()){
    const v = {player,cam,camMode,tunnelT:0};
    player.z = 0;
    race.updateCamera(v,1);
    assert.equal(cam.x,-mode.back);
    assert.equal(cam.height,39+mode.height);
    const start = cam.height;
    player.z = 50;
    race.updateCamera(v,1);
    assert.ok(cam.height>start && cam.height<start+50);
  }
});

test('graphics scaling is bounded and recovers without changing the simulation', () => {
  const renderer = Object.assign(Object.create(Renderer.prototype),{scale:1,elapsed:0});
  for(let i=0;i<600;i++)renderer.adapt(1/25);
  assert.equal(renderer.scale,.58);
  for(let i=0;i<1200;i++)renderer.adapt(1/60);
  assert.equal(renderer.scale,1);
});

test('a scene change disposes shared textures once and releases instanced buffers', () => {
  const group = new T.Group(), map = new T.Texture();
  const item = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshPhongMaterial({map,envMap:map}),2);
  group.add(item, new T.Mesh(item.geometry,item.material));
  for(const resource of [item,item.geometry,item.material,map]){
    let count = 0;
    resource.addEventListener('dispose',()=>count++);
    resource.disposals = ()=>count;
  }
  dispose(group);
  for(const resource of [item,item.geometry,item.material,map])assert.equal(resource.disposals(),1);
});
