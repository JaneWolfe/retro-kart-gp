import {T,mesh,Batch,canvasTexture} from './geometry.js';
import {skyCircuit} from './skyway.js';
import {signatures,lampGlows} from './signatures.js';
import {roadway,sign} from './road.js';
import {mulberry32} from '../engine/math.js';
import {ROAD_W,WORLD} from '../game/track.js';
import {turf,ridgeBatch,roadside,motion} from './landscape.js';
import {vegetation,district,landmarks} from './destinations.js';

function backdrop(scene,track,sky,rng){
  const night=sky==='NIGHT',dusk=sky==='DUSK',snow=track.id==='powder';
  const horizon=({dread:'#463667',abyss:'#157498',magma:'#fb7c52',metro:'#713977'})[track.id]|| (night?'#6351a3':dusk?'#ffb68e':'#c6efff');
  scene.background=new T.Color(horizon);
  scene.fog=new T.Fog(horizon,330,2880);
  const texture=canvasTexture(2048,768,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h*.54);
    grad.addColorStop(0,night?'#050c2c':dusk?'#2158a7':'#1266df');
    grad.addColorStop(.61,night?'#20205b':dusk?'#6179cb':'#5cc8ff');
    if(dusk)grad.addColorStop(.85,'#ff9382');
    grad.addColorStop(.99,horizon);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    if(night)for(let i=0;i<1300;i++){
      g.fillStyle='#e4fbff';g.fillRect(rng()*w,rng()*380,rng()*2,1);
    }
    for(let i=0;i<48;i++){
      const x=rng()*w,y=225+rng()*153;
      g.fillStyle=night?'#9386ff21':dusk?'#fff3ddad':'#ffffffc9';
      g.beginPath();
      for(let j=0;j<12;j++){
        g.moveTo(x+j*14,y);
        g.ellipse(x+j*9,y-rng()*10,12+rng()*33,4+rng()*18,0,0,Math.PI*2);
      }
      g.fill();
    }
    g.fillStyle=night?'#f6faff':'#fff7d5';
    g.beginPath();g.ellipse(1100,320,track.id==='dread'?72:25,track.id==='dread'?52:18,0,0,7);g.fill();
  });
  const dome=mesh(scene,new T.SphereGeometry(3650,40,20),new T.MeshBasicMaterial({map:texture,side:T.BackSide,fog:false,depthWrite:false}));
  dome.renderOrder=-10;
  const cycle={value:0};
  if(sky==='CYCLE')dome.material.onBeforeCompile=shader=>{
    shader.uniforms.nightfall=cycle;
    shader.fragmentShader='uniform float nightfall;\n'+shader.fragmentShader.replace('#include <map_fragment>',
      `#include <map_fragment>
      float dusk=sin(nightfall*3.14159);
      float stars=step(.999,fract(sin(dot(floor(vMapUv*vec2(1800.,900.)),vec2(41.7,89.3)))*9724.)) * step(.53,vMapUv.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.028,.108)+stars*.8,nightfall);
      diffuseColor.rgb+=vec3(.64,.11,.03)*dusk*(1.-smoothstep(.5,.69,vMapUv.y));`);
  };
  const sun=new T.DirectionalLight(night?0xabbfff:dusk?0xffdfac:0xfff8e8,night?1.1:2);
  sun.castShadow=true;
  sun.shadow.radius=2;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-320,right:320,top:320,bottom:-320,near:5,far:1500});
  sun.shadow.normalBias=.28;sun.shadow.bias=-.0003;
  scene.add(sun,sun.target,new T.HemisphereLight(night?0x9597ef:0xf1f8ff,snow?0x9ac9ee:night?0x836699:0xd9a884,night?1.45:1.9));
  // One small sky probe shared by all cars and the water, not a second render.
  const reflection=canvasTexture(512,256,(g,w,h)=>{
    g.drawImage(texture.image,0,0,w,h);
    g.fillStyle=night?'#201643':'#506183';
    g.fillRect(0,132,w,h);
    for(let i=0;i<32;i++)g.fillRect(i*16,117+10*Math.sin(i*14),12,22);
  });
  reflection.mapping=T.EquirectangularReflectionMapping;
  return {sun,dome,reflection,cycle};
}

function village(b,d,index,snow,night){
  const angle=-d.angle, cos=Math.cos(d.angle),sin=Math.sin(d.angle);
  const box=(u,h,v,w,height,depth,c,tilt=0,mat)=>b.box(d.x+cos*u-sin*v,h,d.y+sin*u+cos*v,w,height,depth,c,angle,tilt,mat);
  const walls=[0xffe299,0xffaf92,0xfff5df,0x93dfde][index%4];
  const roof=snow?0xf5fbff:[0xbf4937,0x387c99,0xd26438][index%3];
  box(0,21,0,56,45,44,walls);
  for(const s of [-1,1]){
    box(0,50,s*13,65,5,34,roof,s*.56);
    for(let j=-2;j<=2;j++)box(0,57-Math.abs(j)*4,s*j*4,55,6,7,walls);
    for(const x of [-18,0,18]){
      for(const y of [12,32]){
        box(x,y,22.4*s,11,14,1.5,0x734948);
        box(x,y,23.4*s,9,12,1,night?0xffdf85:0x85d3f1,0,night?b.lit:undefined);
        box(x,y,24*s,1,12,1,0xfff5da);
        box(x,y,24*s,9,1,1,0xfff5da);
      }
      box(28.5*s,23,x,1,14,7,0x4c729e);
    }
    box(0,2,23*s,56,5,2,0xb69072);
    box(0,10,s*24,11,20,2,roof);
    box(3,10,s*25,1.8,1.8,2,0xffd41b);
    for(const u of [-18,18]){
      box(u,6,s*26,14,3,6,0x854833);
      for(const j of [-4,0,4])box(u+j,8,s*26,3,3,3,index%2?0xe85371:0xffda6b);
    }
    for(let i=0;i<11;i++)box(-25+i*5,21,27*s,5.1,1.7,12,i%2?0xfffcef:0xed4856,s*.28);
  }
  box(16,57,8,8,25,8,0xb56046);
  box(16,70,8,10,3,10,0x783838);
}

export function addTerrain(skyline,track,rng){
  const snow=track.id==='powder',neon=track.id==='neon';
  // Keep the whole footprint beyond the kerbs, runoff and chase camera.
  const routes=track.samples.concat(...track.shortcuts.map(sc=>sc.points));
  const clearance=ROAD_W/2+120;
  const center=WORLD/2;
  const outerEdge=routes.reduce((r,p)=>Math.max(r,Math.hypot(p.x-center,p.y-center)),0);
  for(let i=0;i<82;i++){
    const footprint=neon?Math.hypot(169,156)/2:530;
    const a=i*2.4,r=Math.max(2450+rng()*680,outerEdge+clearance+footprint);
    const x=center+Math.cos(a)*r,z=center+Math.sin(a)*r,h=220+rng()*590;
    if(neon){
      skyline.box(x,h*.5,z,160,h,148,0x302876);
      skyline.box(x,h,z,169,9,156,0xff50cd,0,0,skyline.lit);
    }else{
      skyline.peak(x,h*.5-10,z,530,h,520,track.hill??(snow?0x7395bd:0x65af86));
      skyline.peak(x,h*.85-6,z,163,h*.3,160,track.peak??0xf1fbff);
    }
  }
  for(let i=0;i<110;i++){
    const x=rng()*4120,z=rng()*4120;
    if(routes.some(p=>(p.x-x)**2+(p.y-z)**2<(310+clearance)**2))continue;
    const h=130+rng()*240;
    if(!neon)skyline.orb(x,-26,z,295,h,310,track.hill??(snow?0xd2ebff:rng()>.5?0x4da85c:0x85c944));
  }
}

function nature(scene,b,track,rng,crowd,grass,night){
  const snow=track.id==='powder',neon=track.id==='neon';
  const floor=mesh(scene,new T.PlaneGeometry(9500,9500),grass);
  floor.rotation.x=-Math.PI/2;floor.position.set(2048,-2.9,2048);
  const skyline=ridgeBatch(scene);
  addTerrain(skyline,track,rng);
  skyline.finish();
  let count=0;
  const skyscraper=canvasTexture(256,512,(g,w,h)=>{
    g.fillStyle='#231d53';g.fillRect(0,0,w,h);
    for(let x=6;x<w;x+=18)for(let y=14;y<h;y+=25){
      g.fillStyle=rng()<.34?'#312c5e':rng()<.8?'#85e6ff':'#ffd599';
      g.fillRect(x,y,12,15);
    }
  });
  const city=new T.MeshBasicMaterial({map:skyscraper,vertexColors:true});
  for(const d of track.decor){
    const x=d.x,z=d.y,h=d.size;
    if(d.type==='tree'){
      if(vegetation(b,track,x,z,h))continue;
      b.add(b.tube,x,h*.2,z,h*.075,h*.45,h*.075,0x825531);
      const shade=track.foliage??(rng()>.5?0x2b9356:0x267f55);
      if(!snow && d.variant===1){
        for(const j of [-1,0,1])b.orb(x+j*h*.18,h*(j?.73:.99),z,h*.31,h*.4,h*.32,j?shade:(track.leaf??0x74b640));
        continue;
      }
      for(let i=0;i<3;i++){
        const w=h*(.43-.085*i);
        b.peak(x,h*(.55+i*.25),z,w,h*.63,w,i===2?(track.leaf??0x67c651):shade);
        if(snow)b.peak(x,h*(.63+i*.25),z,w*.79,h*.5,w*.79,0xf2fbff);
      }
    }else if(d.type==='tower'){
      const y=90+rng()*260;
      b.box(x,y/2-2,z,h*.82,y,h*.82,0xffffff,-d.angle,0,city);
      for(const level of [y-29,y-3])b.box(x,level,z,h*.86,3,h*.86,rng()<.5?0x67faff:0xff4ccf,-d.angle,0,b.lit);
    }else if(d.type==='house' && track.trim)district(b,track,d,count++);
    else if(d.type==='house')village(b,d,count++,snow,night);
    else if(d.type==='bush')b.orb(x,1,z,h*.7,h*.46,h*.72,snow?0xfcfdff:0x54ad3b);
    else if(d.type==='lamp'){
      b.box(x,27,z,2,54,2,0x233355);
      b.orb(x,55,z,5,5,5,0xfff0a2,0,0,b.lit);
    }else if(d.type==='grandstand'){
      for(let i=0;i<6;i++){
        b.box(x,i*4,z-i*8,129,8,10,0x4b5881);
        for(let j=-7;j<=7;j++){
          const group=crowd[(i+j+9)%3],u=x+j*8,v=z-i*8,h=i*4+7;
          const shirt=[0xffca26,0xff524a,0x2fcddd,0x7650ce][Math.floor(rng()*4)];
          group.orb(u,h,v,3,4,3,shirt);
          for(const arm of [-1,1])group.orb(u+3*arm,h+1+(j%3===0?3:0),v,1,2.9,1,shirt);
          group.orb(u,h+4,v,2.3,2.5,2.3,[0xffd29a,0x97583a,0xcf8457][(j+7)%3]);
          group.orb(u,h+5.7,v,2.6,1.35,2.7,shirt);
        }
      }
      for(let i=0;i<12;i++)b.box(x-60+i*11,52,z-20,11,5,60,i%2?0xffffff:0xe83f4a);
      for(const s of [-1,1])b.box(x+s*61,25,z-34,4,51,4,0x364168);
    }else if(d.type==='landmark' && neon){
      for(let j=0;j<3;j++)b.box(x,12+j*25,z,85,24,34,[0xf06b43,0x4c6eb4,0xe6bf4b][j],-d.angle);
      b.box(x+45,63,z,7,131,7,0xffb837);
      b.box(x+16,130,z,146,9,9,0xffb837);
      b.box(x-50,110,z,2,35,2,0xffe474);
    }
  }
  const chevrons=[-1,1].map(s=>sign(s===1?'>>>':'<<<','#ffca31','#181625'));
  for(const d of track.decor.filter(o=>o.type==='sign')){
    const s=track.samples.reduce((a,p)=>(p.x-d.x)**2+(p.y-d.y)**2<(a.x-d.x)**2+(a.y-d.y)**2?p:a);
    const y=track.elevationAt(d.x,d.y);
    b.box(d.x,y+9,d.y,2,21,2,0x29354a);
    const face=mesh(scene,new T.PlaneGeometry(35,12),chevrons[d.dir>0?1:0]);
    face.position.set(d.x,y+21,d.y);
    face.rotation.y=-Math.atan2(s.dy,s.dx)-Math.PI/2;
  }
}

export function world(track,sky){
  const scene=new T.Scene(),b=new Batch(scene),rng=mulberry32(934);
  const {sun,dome,reflection,cycle}=backdrop(scene,track,sky,rng);
  if(track.skyway)return skyCircuit(scene,b,track,sun,dome,reflection,cycle,sky);
  const grass=turf(track);
  const {boostMap:pad,animateBridge,surface}=roadway(scene,b,track,grass);
  const crowd=Array.from({length:3},()=>new Batch(new T.Group()));
  nature(scene,b,track,rng,crowd,grass,sky==='NIGHT');
  roadside(b,track);
  landmarks(b,track);
  const animateRoute=signatures(scene,b,track);
  if(sky!=='DAY')lampGlows(scene,track);
  const animateWorld=motion(scene,b,track);
  for(const group of crowd){
    group.finish();
    scene.add(group.parent);
  }
  const {lake}=track;
  const waterMap=canvasTexture(512,512,g=>{
    g.fillStyle=track.water||'#22b6dd';g.fillRect(0,0,512,512);
    for(let i=0;i<460;i++){
      g.fillStyle=i%3?'#cbffff63':'#368acf55';
      g.fillRect(rng()*512,rng()*512,6+rng()*44,1+rng()*3);
    }
  });
  waterMap.repeat.set(4,4);
  const aqua=new T.MeshPhongMaterial({map:waterMap,shininess:65,specular:0x9cdbff,
    envMap:reflection,combine:T.MixOperation,reflectivity:.25});
  // Bake the shoreline once from water level instead of redrawing six faces per frame.
  let probe=null;
  const water=[];
  function reflectLake(renderer,enabled){
    if(!enabled || probe)return;
    probe=new T.WebGLCubeRenderTarget(128,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    const eye=new T.CubeCamera(2,4400,probe);
    eye.position.set(lake.x,8,lake.y);
    dome.position.copy(eye.position);
    for(const surface of water)surface.visible=false;
    eye.update(renderer,scene);
    for(const surface of water)surface.visible=true;
    aqua.envMap=probe.texture;
    aqua.reflectivity=.4;
    aqua.needsUpdate=true;
  }
  const lakeMesh=mesh(scene,new T.CircleGeometry(1,64),aqua);
  water.push(lakeMesh);
  lakeMesh.scale.set(lake.rx,lake.ry,1);
  lakeMesh.rotation.x=-Math.PI/2;
  lakeMesh.position.set(lake.x,-1.95,lake.y);
  if(track.id==='coast'||track.id==='island'||track.id==='wind'){
    // Border the seaward side of the start straight without flooding the infield.
    const beach=mesh(scene,new T.PlaneGeometry(6300,2500,42,1),aqua);
    water.push(beach);
    const edge=beach.geometry.attributes.position;
    for(let i=0;i<43;i++){
      const x=2048+edge.getX(i);
      const south=track.samples.reduce((z,p)=>Math.abs(p.x-x)<160?Math.max(z,p.y):z,track.samples[0].y-60);
      edge.setY(i,1250+track.samples[0].y-south);
    }
    beach.rotation.x=-Math.PI/2;
    beach.position.set(2048,-2.18,track.samples[0].y+1410);
    for(let i=0;i<7;i++){
      const x=440+i*461,z=4240+140*Math.cos(i);
      b.orb(x,-3,z,158,29,106,0xffdc9e);
      vegetation(b,track,x,z,126);
      vegetation(b,track,x+52,z,90);
    }
  }
  const mid=track.samples[Math.floor((track.bridge[0]+track.bridge[1])/2)];
  const river=mesh(scene,new T.PlaneGeometry(226,850),aqua);
  water.push(river);
  river.position.set(mid.x,-2,mid.y);river.rotation.set(-Math.PI/2,-Math.atan2(mid.dy,mid.dx),0,'YXZ');
  const falls=mesh(scene,new T.PlaneGeometry(130,92),new T.MeshBasicMaterial({map:waterMap,side:T.DoubleSide}));
  const bank=track.clearSite(mid.x-mid.dy*376,mid.y+mid.dx*376,196)?1:-1;
  falls.position.set(mid.x-mid.dy*376*bank,43,mid.y+mid.dx*376*bank);
  falls.visible=track.clearSite(falls.position.x,falls.position.z,196);
  falls.rotation.y=-Math.atan2(mid.dy,mid.dx);
  if(falls.visible)for(const s of [-1,1])b.orb(falls.position.x+mid.dx*s*110,0,falls.position.z+mid.dy*s*110,68,131,75,0x768697);
  const flags=[];
  const flagMat=sign('GP','#e53747');
  flagMat.map.repeat.x=-1;
  for(let i=0;i<10;i++){
    const p=track.samples[5+i*6];
    const x=p.x+p.dy*78,z=p.y-p.dx*78;
    b.box(x,30,z,1.2,60,1.2,0x424e66);
    const o=mesh(scene,new T.PlaneGeometry(21,10,6,1).translate(10,0,0),flagMat);
    o.position.set(x,55,z);flags.push(o);
  }
  b.finish();
  const puddleMat=new T.MeshPhongMaterial({color:0x4c6787,envMap:reflection,reflectivity:.55,
    combine:T.MixOperation,shininess:98,transparent:true,opacity:.68,depthWrite:false});
  const puddles=track.puddles.map(p=>{
    const o=mesh(scene,new T.CircleGeometry(1,28),puddleMat);
    o.position.set(p.x,track.elevationAt(p.x,p.y,p.idx)+.36,p.y);
    o.rotation.set(-Math.PI/2,-Math.atan2(p.dy,p.dx),0,'YXZ');
    o.scale.set(p.length,p.width,1);
    return o;
  });
  const intensity=sun.intensity;
  const ambient=scene.children.find(o=>o.isHemisphereLight),skyLight=ambient.intensity;
  const dayFog=scene.fog.color.clone(),nightFog=new T.Color(0x292252);
  const dry=surface.specular.clone(),wet=new T.Color(0x647794);
  return {scene,sun,dome,reflection,reflectLake,release:()=>probe?.dispose(),animate(t,weather){
    animateBridge();
    const storm=weather==='RAIN'||weather==='SNOW';
    cycle.value=sky==='CYCLE' ? .5-.5*Math.cos(t*Math.PI/66):0;
    for(const pool of puddles)pool.visible=weather==='RAIN';
    ambient.intensity=skyLight*(1-.52*cycle.value);
    ambient.color.setHex(sky==='NIGHT'?0x9597ef:0xf1f8ff).lerp(nightFog,cycle.value*.48);
    scene.fog.color.copy(dayFog).lerp(nightFog,cycle.value);
    scene.fog.far=storm?1850:2880;
    sun.intensity=intensity*(1-.66*cycle.value)*(storm ? .81:1)*(.97+.06*Math.cos(t*.22));
    surface.specular.copy(weather==='RAIN'?wet:dry);
    animateRoute(t);
    animateWorld(t);
    dome.rotation.y=.04*Math.sin(t*.1);
    for(const [i,g] of crowd.entries())g.parent.position.y=1.8*Math.sin(i*2+t*5);
    waterMap.offset.y=t*.23;
    waterMap.offset.x=.04*Math.sin(t);
    aqua.reflectivity=(probe ? .42:.26)+.04*Math.sin(.78*t);
    lakeMesh.position.y=-1.94+.16*Math.sin(1.7*t);
    pad.offset.y=-t*.8;
    for(const [i,f] of flags.entries()) f.rotation.y=.7+Math.sin(i+t*3)*.22;
  }};
}
