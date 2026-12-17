import {T,mesh,Batch,canvasTexture} from './geometry.js';
import {adventureArt,adventureRoad,obstacleModel} from './adventure.js';
import {sign} from './road.js';
import {twist,platformOffset,hazardPose} from '../game/skyway.js';
import {mulberry32,TAU} from '../engine/math.js';

const axle=new T.Vector3(1,0,0),roll=new T.Quaternion();
export function followTwist(track,obj){
  const p=obj.position,q=twist(track,p.x,p.z,p.y);
  p.set(q.x,q.y,q.z);
  if(q.angle)obj.quaternion.premultiply(roll.setFromAxisAngle(axle,Math.atan2(q.upZ,q.upY)));
}

export function rollCamera(track,camera,k){
  const lens=camera.position;
  const point=twist(track,lens.x,lens.z,lens.y);
  const dir=new T.Vector3();
  camera.getWorldDirection(dir);
  const aim=twist(track,lens.x+dir.x*105,lens.z+dir.z*105,lens.y+dir.y*105);
  const road=twist(track,k.x,k.y,0);
  if(!point.angle && !road.angle && !aim.angle)return;
  lens.set(point.x,point.y,point.z);
  camera.up.set(0,road.upY,road.upZ);
  camera.lookAt(aim.x,aim.y,aim.z);
  camera.up.set(0,1,0);
}

const solid=color=>new T.MeshPhongMaterial({color,side:T.DoubleSide});
const glow=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
const colour=hex=>'#'+hex.toString(16).padStart(6,'0');

function roadPaint(track,cut){
  if(track.adventure)return adventureRoad(track,cut);
  const rng=mulberry32(31);
  const map=canvasTexture(768,768,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,0);
    grad.addColorStop(0,'#323c5b');grad.addColorStop(.5,cut?'#5d4473':'#606889');grad.addColorStop(1,'#303a56');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<30000;i++){
      g.fillStyle=rng()<.5?'#ffffff15':'#0d174222';
      g.fillRect(rng()*w,rng()*h,3,1.4);
    }
    for(const x of [0,w]){
      g.save();g.translate(x,0);if(x)g.scale(-1,1);
      g.fillStyle=cut?'#fabc34':colour(track.trim);g.fillRect(0,0,64,h);
      g.fillStyle='#fafbff';g.fillRect(68,0,6,h);
      for(let i=-1;i<8;i++){
        const y=i*96;g.beginPath();g.moveTo(0,y);g.lineTo(57,y+26);
        g.lineTo(57,y+78);g.lineTo(0,y+52);g.fill();
      }
      for(const x of [148,209,314]){
        const lane=g.createLinearGradient(x-28,0,x+28,0);
        lane.addColorStop(0,'#17204600');lane.addColorStop(.5,'#17204645');lane.addColorStop(1,'#17204600');
        g.fillStyle=lane;g.fillRect(x-28,0,56,h);
      }
      g.restore();
    }
    g.fillStyle='#151d40bb';g.fillRect(0,1,w,3);
    for(let y=0;y<768;y+=256){
      g.fillStyle='#e3f7ffb0';
      if(!cut)for(const x of [281,487])g.fillRect(x,y+10,6,92);
      else{
        g.beginPath();g.moveTo(241,y+109);g.lineTo(384,y+42);g.lineTo(527,y+109);
        g.lineWidth=26;g.strokeStyle='#ffec8aff';g.stroke();
      }
    }
  });
  return new T.MeshPhongMaterial({map,side:T.DoubleSide,shininess:24,specular:0x343757,emissive:0x242331});
}

function ribbon(root,t,list,from,to,edgeA,edgeB,mat,step,offset=0){
  const pos=[],indices=[],uv=[];
  for(let i=from;i<=to;i++){
    const p=list[i%list.length],n=(i-from)*2;
    for(const [j,[d,h]] of [edgeA,edgeB].entries()){
      const q=twist(t,p.x-p.dy*(d+offset),p.y+p.dx*(d+offset),p.elevation+h);
      pos.push(q.x,q.y,q.z);
      uv.push(j,(i-from)*step/152);
    }
    if(i>from)indices.push(n-2,n-1,n,n,n-1,n+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  return mesh(root,geo,mat);
}

function ribbonRoad(scene,t){
  const plates=[],main=roadPaint(t,false),cut=roadPaint(t,true),base=solid(0x273450);
  const glowTrim=glow(t.trim),gold=glow(0xffc530),white=glow(0xebfeff);
  for(const road of [t.route,...t.shortcuts]){
    const bypass=road!==t.route,list=road.points,step=bypass?road.distances.at(-1)/144:t.length/list.length;
    const n=bypass?list.length-1:list.length;
    let start=bypass?(t.adventure?0:11):0;
    const end=bypass&&!t.adventure?134:n;
    const section=i=>t.decks.find(d=>d.road===road && i>=d.from && i<d.to);
    const fenced=i=>!bypass && !t.open(i);
    while(start<end){
      if(road.sky && (start===34||start===101)){start+=6;continue}
      const d=section(start),rail=fenced(start),width=d?.width??(bypass?(t.adventure?54:44):t.inside(start)?66:76);
      let last=start+1;
      while(last<end && section(last)===d && fenced(last)===rail &&
            (bypass?!road.sky||![34,101].includes(last):t.inside(last)===t.inside(start)) && last-start<96)last++;
      const root=d?.travel||d?.breakAt?new T.Group():scene;
      if(root!==scene){
        scene.add(root);
        plates.push({root,d,p:list[Math.floor((d.from+d.to)/2)]});
      }
      const top=bypass ? .35 : 0;
      const band=(a,b,mat)=>ribbon(root,t,list,start,last,a,b,mat,step);
      band([-width,top],[width,top],bypass?cut:main);
      for(const side of [-1,1]){
        const edge=side*width;
        band([edge,top],[edge,-12],base);
        band([edge+side,-3],[edge+side,-7],d||bypass?gold:glowTrim);
        if(rail){
          band([edge,0],[edge,12],base);
          band([edge-side*.4,7],[edge-side*.4,10],glowTrim);
          band([edge,12],[edge-side*3,12],white);
        }else if(d)band([edge,top+.14],[edge-side*4,top+.14],gold);
      }
      start=last;
    }
  }
  return plates;
}

function portal(scene,b,t,tube){
  const {x,y,dir,length}=tube;
  const ringMat=glow(t.trim),white=glow(0xfff8d9),accent=glow(t.accent);
  const rim=new T.TorusGeometry(118,3,6,48);
  const shell=mesh(scene,new T.CylinderGeometry(123,123,length,48,1,true),
    new T.MeshPhongMaterial({color:0x1c2555,side:T.DoubleSide,transparent:true,opacity:.43,depthWrite:false}));
  shell.position.set(x+dir*length/2,78,y);shell.rotation.z=Math.PI/2;
  for(let i=0;i<=24;i++){
    const px=x+dir*length*i/24;
    const ring=mesh(scene,rim,i%4===0?white:i%2?ringMat:accent);
    ring.rotation.y=Math.PI/2;ring.position.set(px,78,y);
    if(i%4===0){
      for(let j=0;j<12;j++){
        const a=j*TAU/12;
        b.box(px,78+Math.cos(a)*127,y+Math.sin(a)*127,28,15,59,0x303956,0,a);
        b.box(px,78+Math.cos(a)*118,y+Math.sin(a)*118,14,2,34,j%3?0xf4f5ff:t.accent,0,a,b.lit);
      }
    }
  }
  // A fixed ceiling and floor outside the ribbon give the roll a horizon.
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    b.box(x+dir*length/2,78+Math.cos(a)*121,y+Math.sin(a)*121,length,5,15,0x222649,0,a);
    b.box(x+dir*length/2,78+Math.cos(a)*117,y+Math.sin(a)*117,length,2,2,i%2?t.trim:t.accent,0,a,b.lit);
  }
}

function padTexture(ramp){
  return new T.MeshBasicMaterial({side:T.DoubleSide,map:canvasTexture(256,128,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,0);
    grad.addColorStop(0,ramp?'#fc3865':'#2868fd');grad.addColorStop(.5,ramp?'#ff9623':'#16eeef');
    grad.addColorStop(1,ramp?'#fc3865':'#2868fd');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.strokeStyle='#fff9ba';g.lineWidth=8;g.strokeRect(0,0,w,h);
    for(let y=0;y<108;y+=38){
      g.beginPath();g.moveTo(18,y+32);g.lineTo(128,y+11);g.lineTo(238,y+32);
      g.lineWidth=14;g.strokeStyle='#fffeea';g.stroke();
    }
  })});
}

function gantry(scene,b,p,label,trim,width=182,height=95){
  const yaw=-Math.atan2(p.dy,p.dx)-Math.PI/2,h=p.elevation+height;
  for(const side of [-1,1]){
    const x=p.x-p.dy*side*width/2,z=p.y+p.dx*side*width/2;
    b.box(x,h-height/2,z,10,height+16,11,0x233557,yaw);
    b.box(x-p.dx*6,h-height/2,z-p.dy*6,6,height-18,2,trim,yaw,0,b.lit);
  }
  b.box(p.x,h,p.y,width+22,34,13,trim,yaw,0,b.lit);
  const face=mesh(scene,new T.PlaneGeometry(width+8,28),sign(label,'#11214e'));
  face.position.set(p.x-p.dx*7,h,p.y-p.dy*7);
  face.rotation.y=yaw;
}

function hazards(scene,t){
  return t.hazards.filter(o=>!o.train).map(o=>{
    const root=new T.Group(),head=new T.Group();
    scene.add(root);root.add(head);
    const b=new Batch(head),wide=o.kind===1;
    const w=wide?43:27;
    if(t.adventure)obstacleModel(b,t,w);
    else{
    b.box(0,12,0,w,21,23,0xed294f);
    b.box(0,12,0,w+.3,10,23.5,0x2c2948);
    for(const side of [-1,1]){
      b.box(8*side,13,0,6,4,24,0xfff697,0,0,b.lit);
      b.box(side*(w*.5-1),4,0,5,7,24,0xffa61f);
      b.box(side*(w*.5-1),22,0,5,6,24,0xffa61f);
    }
    b.box(0,25,0,w-10,4,15,0xff4774,0,0,b.lit);
    }
    b.finish();
    const p=o.p;
    root.userData.roadHazard=true;
    const line=mesh(scene,new T.BoxGeometry(132,1,3),glow(0xff6955));
    line.position.set(p.x,p.elevation+.35,p.y);
    root.rotation.y=line.rotation.y=-Math.atan2(p.dy,p.dx)-Math.PI/2;
    return time=>{
      root.visible=line.visible=!(o.stage>t.stage);
      if(!root.visible)return;
      const {x,y}=hazardPose(o,time);
      root.position.set(x,t.elevationAt(x,y,o.idx),y);
      head.position.y=1+Math.sin(time*5+o.idx);
      if(t.id==='toy')head.rotation.y=.22*Math.cos(time*3);
      if(t.id==='magma')head.rotation.z=time*4;
      if(t.id==='cloud'||t.id==='flux')head.rotation.y=time*3;
    };
  });
}

export function skyCircuit(scene,b,t,sun,dome,reflection,cycle,sky){
  const plates=ribbonRoad(scene,t),obstacles=hazards(scene,t);
  const rng=mulberry32(345),night=sky==='NIGHT',solar=t.id==='sol';
  const ground=mesh(scene,new T.PlaneGeometry(18000,18000),glow(t.adventure?({toy:0x24123d,haunt:0x100819,tide:0x064957,rail:0x6a4547,rift:0x351156,dread:0x171630,magma:0xe0351f,cloud:0x79ccfc,abyss:0x04364f,metro:0x161032,flux:0x221344})[t.id]:night?0x16204e:solar?0xfb8c74:0x67bae7));
  ground.position.set(3072,-610,3072);ground.rotation.x=-Math.PI/2;
  for(const tube of t.tunnels){
    portal(scene,b,t,tube);
    gantry(scene,b,t.samples[tube.a-4],tube.wall?'WALL RIDE':'GRAVITY LOOP',t.accent,192,122);
  }
  const pads=[padTexture(false),padTexture(true)];
  const kickers=[],lanes=[];
  for(const p of [...t.launchers,...t.boosts,...t.rescue]){
    const height=p.ramp?5:0;
    const plate=mesh(scene,new T.PlaneGeometry(p.w,p.len),pads[Number(p.ramp)]);
    if(p.stage)lanes.push({plate,stage:p.stage});
    if(t.rescue.includes(p))kickers.push(plate);
    plate.position.set(p.x,p.elevation+.9+height/2,p.y);
    plate.rotation.set(-Math.PI/2+Math.atan(height/p.len)+p.grade,-Math.PI/2-Math.atan2(p.dy,p.dx),0,'YXZ');
  }
  gantry(scene,b,t.samples[1],t.name,t.trim);
  gantry(scene,b,t.samples[t.crossing-11],t.adventure?'BREAKAWAY':'SHIFT DECKS',0xffc933);
  if(!t.adventure)gantry(scene,b,t.cut.points[23],'SKY CUT',0xffc933,92,76);
  const first=t.samples[0];
  for(let i=0;i<24;i++)for(let j=0;j<3;j++){
    const d=(i-11.5)*6;
    b.box(first.x-first.dy*d+first.dx*j*6,.29,first.y+first.dx*d+first.dy*j*6,6,.4,6,
      (i+j)%2?0xffffff:0x17243c,-Math.atan2(first.dy,first.dx),0,b.lit);
  }
  const spin=[];
  for(const ring of t.rings){
    const root=new T.Group(),inner=new T.Group();
    root.position.set(ring.x,ring.elevation+49,ring.y);
    root.rotation.y=-Math.atan2(ring.dy,ring.dx)-Math.PI/2;
    scene.add(root);root.add(inner);
    mesh(root,new T.TorusGeometry(34,3.6,10,48),glow(0xffaf14));
    mesh(root,new T.TorusGeometry(31,1.1,8,48),glow(0xffffbe));
    const segment=new T.TorusGeometry(38,1.8,7,12,.84);
    for(let i=0;i<6;i++)mesh(inner,segment,glow(i%2?0xffed59:0xff833a)).rotation.z=i*TAU/6;
    spin.push(time=>inner.rotation.z=time*1.8);
  }
  const live=[];
  if(t.adventure)adventureArt(scene,b,t,spin,live,{ribbon,glow,solid,gantry});
  else scenery(scene,b,t,night,rng,spin);
  spectators(scene,t,spin);
  b.finish();
  const fog=scene.fog.color.clone(),base=sun.intensity;
  return {scene,sun,dome,reflection,release(){},reflectLake(){},animate(time,weather,race){
    const clock=t.clock;
    for(const l of lanes)l.plate.visible=t.stage>=l.stage;
    kickers.forEach((o,i)=>o.visible=t.stage>i+1);
    for(const {root,d,p} of plates){
      const slide=platformOffset(d,clock);
      root.position.set(-p.dy*slide,t.fallen(d)?-Math.min(550,460*(clock-t.changedAt)**2):0,p.dx*slide);
      root.visible=!t.fallen(d)||root.position.y>-490;
    }
    for(const update of live)update(clock,race);
    for(const update of obstacles)update(clock);
    for(const update of spin)update(time);
    cycle.value=sky==='CYCLE' ? .5-.5*Math.cos(time*Math.PI/66):0;
    scene.fog.color.copy(fog).lerp(new T.Color(0x292252),cycle.value);
    scene.fog.far=t.id==='haunt'?1240:t.id==='dread'?1630:t.id==='abyss'?1830:weather==='CLEAR'?3100:2180;
    sun.intensity=base*(1-.65*cycle.value);
  }};
}

function scenery(scene,b,t,night,rng,spin){
  const sol=t.id==='sol';
  const cloud=night?0x5e689e:sol?0xffdfb4:0xf5fdff;
  const far=(x,z,r)=>[t.samples,t.cut.points].every(list=>list.every(p=>(p.x-x)**2+(p.y-z)**2>r*r));
  for(let i=0;i<128;i++){
    const x=rng()*7800-750,z=rng()*7800-750;
    for(let j=0;j<5;j++)b.orb(x+Math.sin(j*7)*260,-450+rng()*130,z+Math.cos(j*7)*220,
      184+rng()*160,120+rng()*104,220+rng()*140,cloud);
  }
  // Floating stadium islands. No tower or island is placed above a driveable line.
  for(let i=0;i<190;i++){
    const x=rng()*8100-950,z=rng()*8100-950;
    if(!far(x,z,384))continue;
    const y=20+rng()*272;
    b.add(b.cone,x,y-246,z,176,460,176,night?0x413269:sol?0xcb6442:0x517193,0,Math.PI);
    b.add(b.tube,x,y-21,z,186,52,186,night?0x3b4375:sol?0xf29250:0x47ad87);
    b.add(b.tube,x,y+7,z,191,14,191,night?0xf247be:sol?0xffde74:0x96dd6a);
    if(night){
      for(let j=-1;j<=1;j++){
        const h=94+rng()*343;
        b.box(x+j*74,y+h/2,z,67,h,78,0x222358);
        for(let floor=20;floor<h;floor+=31)b.box(x+j*74,y+floor,z,69,6,80,j?t.trim:t.accent,0,0,b.lit);
        b.box(x+j*74,y+h,z,74,6,85,0xffdeb6,0,0,b.lit);
      }
    }else if(sol){
      for(let j=0;j<8;j++){
        const h=320-24*j;
        b.add(b.tube,x,y+14+j*42,z,h*.47,43,h*.37,j%2?0xd55b38:0xf9954a);
      }
      for(let j=0;j<5;j++)b.box(x+76*Math.cos(j*3),y+51,z+112*Math.sin(j*3),23,81,20,0x27a589);
    }else{
      for(let j=0;j<6;j++){
        const px=x+rng()*215-108,pz=z+rng()*215-108;
        b.box(px,y+26,pz,9,26,9,0x945033);
        b.orb(px,y+64,pz,30,44,30,j%2?0x26b075:0x73d561);
      }
      b.box(x,y+63,z,114,110,106,0xfff4c4);
      b.peak(x,y+150,z,98,79,98,0xf55131);
      for(let j=0;j<4;j++)b.box(x+28*j-42,y+78,z,13,26,110,0x39526e);
    }
  }
  // Balloons, turbine wheels and orbital beacons mark the different skylines.
  for(let i=0;i<46;i++){
    const p=t.samples[20+i*30],d=(i%2?1:-1)*(280+rng()*157);
    const x=p.x-p.dy*d,z=p.y+p.dx*d;
    if(!far(x,z,215))continue;
    const y=p.elevation+65+rng()*248;
    const rotor=new T.Group();scene.add(rotor);
    rotor.position.set(x,y,z);
    const color=[0xff4461,0xffb824,t.trim,0x22d5c4][i%4];
    if(night||sol){
      rotor.rotation.y=-Math.atan2(p.dy,p.dx)-Math.PI/2;
      for(const radius of [77,84])mesh(rotor,new T.TorusGeometry(radius,3,7,44),glow(radius===77?t.trim:0xfff3ab));
      for(let j=0;j<8;j++){
        const a=TAU*j/8;
        const ray=mesh(rotor,new T.BoxGeometry(10,75,6),glow(j%2?t.accent:t.trim));
        ray.position.set(Math.cos(a)*45,Math.sin(a)*45,0);ray.rotation.z=a+Math.PI/2;
      }
      mesh(rotor,new T.CylinderGeometry(22,22,12,14),solid(0x193453)).rotation.x=Math.PI/2;
      spin.push(time=>rotor.rotation.z=time*.88);
    }else{
      const skin=canvasTexture(256,128,g=>{
        for(let j=0;j<12;j++){
          g.fillStyle=j%2?'#fff4e6':colour(color);
          g.fillRect(j*256/12,0,23,128);
        }
        g.fillStyle=colour(color);g.fillRect(0,84,256,13);
      });
      const balloon=mesh(rotor,new T.SphereGeometry(58,24,16),new T.MeshPhongMaterial({map:skin}));
      balloon.scale.y=1.2;
      mesh(rotor,new T.CylinderGeometry(31,14,34,16),solid(color)).position.y=-65;
      mesh(rotor,new T.BoxGeometry(24,19,22),solid(0xbd6831)).position.y=-111;
      for(const d of [-1,1])mesh(rotor,new T.BoxGeometry(1.5,32,1.5),solid(0x3e2a42)).position.set(d*10,-92,0);
      spin.push(time=>{rotor.position.y=y+18*Math.sin(time*.77+i);rotor.rotation.y=i+time*.26});
    }
  }
  for(let i=0;i<t.samples.length;i+=5){
    const p=t.samples[i],yaw=-Math.atan2(p.dy,p.dx);
    if(t.open(i)||t.inside(i))continue;
    for(const s of [-1,1]){
      const x=p.x-p.dy*s*79,z=p.y+p.dx*s*79;
      b.box(x,p.elevation-6,z,7,41,8,0x233352,yaw);
      b.box(x,p.elevation+15,z,8,4,9,t.accent,yaw,0,b.lit);
      if(i%20===0 && far(x-p.dy*s*67,z+p.dx*s*67,109)){
        b.box(x,p.elevation+38,z,4,65,4,0x354679,yaw);
        b.box(x,p.elevation+58,z,5,40,6,t.trim,yaw,0,b.lit);
        b.box(x,p.elevation+84,z,7,11,7,0xffffff,yaw,0,b.lit);
      }
    }
  }
  const arrows=sign('>>>','#192e58','#ffe641');
  const reverse=sign('<<<','#192e58','#ffe641');
  for(let i=8;i<t.samples.length-15;i+=9){
    const p=t.samples[i],q=t.samples[i+12],bend=p.dx*q.dy-p.dy*q.dx;
    if(t.open(i)||Math.abs(bend)<.225)continue;
    const d=-Math.sign(bend)*90;
    if(!far(p.x-p.dy*d,p.y+p.dx*d,82))continue;
    const face=mesh(scene,new T.PlaneGeometry(57,20),bend>0?arrows:reverse);
    face.position.set(p.x-p.dy*d,p.elevation+27,p.y+p.dx*d);
    face.rotation.y=-Math.atan2(p.dy,p.dx)-Math.PI/2+Math.sign(bend)*.66;
  }
}

function spectators(scene,t,spin){
  const palette=[0xff5158,0x17edcd,0xffae1b,0xdb4be1,0xfff4a1];
  for(const side of [-1,1]){
    const p=t.samples[9],root=new T.Group();
    root.rotation.y=-Math.atan2(p.dy,p.dx);
    root.position.set(p.x-p.dy*side*134,0,p.y+p.dx*side*134);
    scene.add(root);
    const grand=new Batch(root,600);
    for(let j=0;j<3;j++)grand.box(0,9+j*7,j*side*19,248,18+j*14,21,0x30365a);
    grand.box(0,91,17*side,263,6,90,t.trim);
    for(const x of [-117,117])grand.box(x,42,43*side,6,97,6,0x262849);
    grand.finish();
    for(let j=0;j<3;j++){
      const row=new T.Group(),b=new Batch(row);
      root.add(row);
      for(let i=0;i<14;i++){
        const x=i*17-110,y=26+14*j,z=j*side*19;
        b.box(x,y,z,10,13,8,palette[(i+j)%5]);
        b.orb(x,y+10,z,5,5,5,0xffc690);
        b.box(x,y+14,z,11,4,11,palette[(i+3)%5]);
        b.box(x+6,y+11,z,3,14,3,0xffc690);
      }
      b.finish();
      spin.push(time=>row.position.y=2+2*Math.sin(time*6+2*j));
    }
  }
}
