import {T,mesh,canvasTexture,Batch} from './geometry.js';
import {mulberry32} from '../engine/math.js';

// Project both shoulder and field textures in world coordinates for seamless bends.
export function turf(track){
  const rng=mulberry32(51);
  const base=track.turf||(track.id==='powder'?'#d9ecff':track.id==='neon'?'#353452':'#83c649');
  const map=canvasTexture(256,256,g=>{
    g.fillStyle=base;g.fillRect(0,0,256,256);
    for(let i=0;i<6000;i++){
      g.fillStyle=i%2?'#fcffbd2b':'#203b5b19';
      g.fillRect(rng()*256,rng()*256,1+rng()*3,1+rng()*6);
    }
    g.fillStyle='#ffffff0b';g.fillRect(0,0,128,256);
  });
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv=(modelMatrix*vec4(position,1.)).xz/165.;');
  };
  return mat;
}

export function ridgeBatch(scene){
  const batch=new Batch(scene,1400);
  const rng=mulberry32(51);
  const rock=canvasTexture(256,256,g=>{
    g.fillStyle='#fff';g.fillRect(0,0,256,256);
    for(let i=0;i<1200;i++){
      g.fillStyle=i%4?'#24365011':'#4622430a';
      g.fillRect(rng()*256,rng()*256,2+rng()*20,2+rng()*9);
    }
  });
  const cliff=new T.MeshLambertMaterial({map:rock,vertexColors:true,side:T.DoubleSide});
  const peaks=Array.from({length:5},(_,n)=>{
    const geo=new T.ConeGeometry(1,1,20,7, true);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const a=Math.atan2(x,z),f=y+.5;
      const scale=.89+.085*Math.sin(a*5+n)+.063*Math.cos(a*8+y*7);
      p.setXYZ(i,x*scale+f*.14*Math.cos(n*4),y+.055*Math.sin(a*6+n)*Math.sin(f*Math.PI),z*scale);
    }
    geo.computeVertexNormals();
    return geo;
  });
  let i=0;
  batch.peak=(x,y,z,w,h,d,c)=>{
    const top=w<200;
    if(!top)i=(i+1)%peaks.length;
    batch.add(peaks[i],x+(top?172*Math.cos(i*4)*.3:0),y,z,w,h,d,c,0,0,cliff);
  };
  return batch;
}

export function roadside(b,track){
  const rng=mulberry32(721);
  const snow=track.id==='powder',city=track.id==='neon';
  for(let i=0;i<track.samples.length;i+=4){
    if(track.tunnels.some(t=>i>t.a-2&&i<t.b+2)||i>=track.bridge[0]&&i<=track.bridge[1])continue;
    const s=track.samples[i],a=-Math.atan2(s.dy,s.dx);
    const side=i%8?1:-1;
    const x=s.x-s.dy*side*94,z=s.y+s.dx*side*94;
    if(!track.clearSite(x,z,14))continue;
    const y=track.elevationAt(x,z);
    if(city||snow||i%24===0){
      b.box(x,y+5,z,1.9,12,2,0x37455c,a);
      b.box(x,y+10,z,2.3,3,2.3,city?0x45edff:0xffb12a,a,0,b.lit);
    }else{
      for(let j=0;j<5;j++){
        const u=x+rng()*11,v=z+rng()*11;
        b.box(u,y+1,v,.55,3,.55,0x23743e);
        b.add(b.cone,u,y+3,v,1.2,1.5,1.2,[0xffe532,0xff537a,0xfff8ea][i%3],a,Math.PI);
      }
    }
    if(city||i%12!==0||track.id==='island')continue;
    const u=s.x-s.dy*side*146,v=s.y+s.dx*side*146;
    if(!track.clearSite(u,v,55))continue;
    const color=snow?0x795a4c:0xfff5cf;
    for(const n of [-42,0,42])b.box(u+s.dx*n,5,v+s.dy*n,3,17,3,color,a);
    for(const h of [5,11])b.box(u,h,v,90,2,2,color,a);
  }
}

function vehicle(train,color){
  const root=new T.Group(),b=new Batch(root,1000);
  const count=train?4:1;
  for(let j=0;j<count;j++){
    const x=50+j*87,w=train?84:38;
    b.box(x,6,20,w,12,18,color);
    b.box(x,14,20,w-9,10,16,0x244269);
    b.box(x,20,20,w-8,3,17,0xfff9d6);
    for(const side of [-1,1]){
      for(let n=-1;n<=1;n++)b.box(x+n*(w-9)*.31,14,20+side*8.1,1.5,10,1,color);
      for(const sign of [-1,1])b.orb(x+w*.34*sign,2,20+side*8,4,4,2,0x202533);
    }
    b.box(x+w/2,6,20,1,3,14,0xffe993,0,0,b.lit);
  }
  b.finish();
  return root;
}

export function motion(scene,b,track){
  // The northern viaduct is outside even the highest bend of the course.
  const z=Math.min(...track.samples.map(p=>p.y))-305;
  for(let i=0;i<9;i++){
    const x=240+i*470;
    b.box(x,82,z,471,10,68,0x626784);
    b.box(x,39,z,20,91,57,0x85849a);
    b.box(x,89,z+33,471,7,2,0xffedce);
    b.box(x,88,z-14,471,2,12,0x393440);
  }
  const convoy=[vehicle(true,0xff462f),vehicle(false,0xffb220),vehicle(false,0x4a87e9)];
  for(const obj of convoy)scene.add(obj);
  const boat=new T.Group(),ship=new Batch(boat);
  ship.box(0,3,0,15,7,43,0xff542f);
  ship.box(0,7,0,14,3,41,0xfffaf1);
  ship.box(0,18,0,1,35,1,0x413149);
  for(let j=0;j<10;j++)ship.box(0,10+2.5*j,6-j*.6,.9,2.6,15-j*1.4,0xffefb7);
  ship.finish();scene.add(boat);
  const birds=Array.from({length:7},()=>{
    const group=new T.Group();
    for(const side of [-1,1]){
      const wing=mesh(group,new T.ConeGeometry(1.6,10,4).rotateZ(-side*Math.PI/2).translate(4*side,0,0),
        new T.MeshBasicMaterial({color:0xfff9e7}));
      wing.userData.side=side;
    }
    scene.add(group);
    return group;
  });
  const lake=track.lake;
  return t=>{
    convoy.forEach((obj,i)=>{
      const travel=(t*(i===0?122:88)+2590+i*1410)%5500;
      obj.position.set(i?4880-travel:travel-690,91,z+(i?35:-34));
      obj.rotation.y=i?Math.PI:0;
    });
    const a=t*.23;
    boat.position.set(lake.x+lake.rx*.46*Math.sin(a),Math.sin(t*2)-1,lake.y+lake.ry*.44*Math.cos(a));
    boat.rotation.y=Math.atan2(lake.rx*Math.cos(a),-lake.ry*Math.sin(a));
    birds.forEach((o,i)=>{
      const f=t*.16+i*.09;
      o.position.set(lake.x+Math.sin(f)*590,140+Math.sin(f*2)*32+i*4,lake.y+Math.cos(f)*530);
      o.rotation.y=f;
      for(const wing of o.children)wing.rotation.z=wing.userData.side*(.19+.47*Math.sin(t*5+i));
    });
  };
}
