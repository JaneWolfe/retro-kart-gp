import {T,Batch,mesh,canvasTexture} from './geometry.js';
import {mulberry32,TAU,clamp} from '../engine/math.js';
import {sign} from './road.js';
import {hazardPose,portraitLane} from '../game/skyway.js';

const at=(p,d=0,h=0,f=0)=>[p.x-p.dy*d+p.dx*f,p.elevation+h,p.y+p.dx*d+p.dy*f];
const yaw=p=>-Math.atan2(p.dy,p.dx)-Math.PI/2;
const candy=[0xff4445,0xffbe28,0x1ebccc,0x72cf28,0x8257ec];
function group(parent,p,d=0,h=0){
  const obj=new T.Group();
  parent.add(obj);
  obj.position.set(...at(p,d,h));obj.rotation.y=yaw(p);
  return obj;
}

// Every animated prop uses race time so seeking a replay also rewinds it.
function breakables(scene,t,live,{solid,glow}){
  const box=new T.BoxGeometry(1,1,1),wood=solid(t.id==='haunt'?0x80508a:t.trim),band=glow(0xffde6a);
  t.props.forEach(({x,y,p},i)=>{
    const obj=group(scene,p);
    obj.userData.roadHazard=true;
    obj.position.set(x,p.elevation+10,y);
    const pieces=[];
    for(let j=0;j<4;j++){
      const piece=mesh(obj,box,j===1?band:wood);
      piece.scale.set(21,4.9,21);
      pieces.push(piece);
    }
    const star=mesh(obj,new T.OctahedronGeometry(5),band);
    star.position.set(0,15,0);
    live.push((time,race)=>{
      const age=time-race?.broken?.[i],burst=age>=0&&age<8;
      obj.visible=!burst || age<.64;
      if(!obj.visible)return;
      star.visible=!burst;
      star.rotation.y=time*4;
      pieces.forEach((piece,j)=>{
        const f=burst?age/.64:0;
        piece.rotation.z=f*(j-1.5)*5;
        piece.position.set((j-1.5)*30*f,5*j-7.5+f*(118-156*f),f*(j%2?31:-34));
      });
    });
  });
}
function flow(scene,t,live,{ribbon}){
  for(const zone of t.zones){
    if(zone.type==='walls')continue;
    const rail=zone.type==='train';
    for(const d of [-1,1]){
      const reverse=zone.type==='belt'&&d===(t.mirror?1:-1);
      const map=canvasTexture(128,256,g=>{
        g.fillStyle=rail?'#503331':reverse?'#993132':'#125d74';g.fillRect(0,0,128,256);
        for(let i=0;i<4;i++){
          g.fillStyle=rail?'#b56947':'#193449';g.fillRect(0,64*i,128,4);
          g.fillStyle=rail?'#fec872':reverse?'#ff9464':'#75fff5';
          if(rail){g.fillRect(11,64*i+8,105,3);continue}
          g.beginPath();g.moveTo(8,64*i+37);g.lineTo(64,64*i+12);g.lineTo(120,64*i+37);
          g.lineWidth=10;g.strokeStyle=g.fillStyle;g.stroke();
        }
      });
      const mat=new T.MeshPhongMaterial({map,emissive:0x122237,side:T.DoubleSide});
      const a=rail?49:zone.type==='current'?1:5,b=rail?73:zone.type==='current'?32:66;
      const strip=ribbon(scene,t,t.samples,zone.a,zone.b,[a*d,.42],[b*d,.42],mat,t.length/t.samples.length);
      map.repeat.y=reverse?1:-1;
      live.push(time=>{strip.visible=t.stage>=zone.stage;map.offset.y=time*(rail?1.74:.79)});
    }
  }
}
function pixels(scene,b,t,live,api){
  const sc=t.shortcuts[0],p=sc.points[27],a=yaw(p);
  for(const d of [-1,1]){
    b.box(...at(p,d*92,84),46,209,103,0x351952,a);
    b.box(...at(p,d*74,87,-54),6,175,6,0xff4cf8,a,0,b.lit);
    b.box(...at(p,d*94,51,-69),42,14,55,0x6f2ad0,a);
    b.box(...at(p,d*93,68,-78),5,21,6,0xc2d7ff,a);
    b.orb(...at(p,d*93,82,-78),11,11,11,0xff3434);
  }
  b.box(...at(p,0,164),218,81,99,0x25183a,a);
  const marquee=mesh(scene,new T.PlaneGeometry(207,63),sign('1 UP   /   99','#080728','#baff36'));
  marquee.position.set(...at(p,0,166,-51));marquee.rotation.y=a;
  const wall=new T.MeshBasicMaterial({side:T.DoubleSide,map:canvasTexture(256,256,g=>{
    g.fillStyle='#120f35';g.fillRect(0,0,256,256);
    g.strokeStyle='#3953cc';g.lineWidth=2;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++)g.strokeRect(i*32,j*32,32,32);
    for(let i=0;i<6;i++)for(let j=0;j<7;j++){
      if(['0110110','1111111','1011101','1111111','0110110','1000001'][i][j]==='1'){
        g.fillStyle=i<3?'#fdd549':'#fa407b';g.fillRect(72+j*16,74+i*16,16,16);
      }
    }
  })});
  for(const d of [-1,1])api.ribbon(scene,t,sc.points,29,116,[65*d,6],[65*d,75],wall,sc.distances.at(-1)/144);
  live.push(time=>wall.map.offset.y=time*.4);
}
function toyworks(scene,b,t,live,api,clear){
  const s=t.samples;
  pixels(scene,b,t,live,api);
  const letters=['G','P','3','A','B','C'].map(l=>sign(l,'#ffefbf','#b52528'));
  for(let i=3;i<s.length;i+=9){
    const p=s[i],a=yaw(p);
    for(const d of [-1,1]){
      const distance=d*(i%2?194:231),[x,,z]=at(p,distance);
      if(!clear(x,z,186))continue;
      const height=1+i%4;
      for(let j=-2;j<height;j++){
        const c=candy[(i+j+3)%5],h=99*j+37;
        b.box(...at(p,distance,h),98,98,98,c,a);
        for(const f of [-1,1]){
          b.box(...at(p,distance,h+43*f,-50),97,7,3,0xffde83,a);
          b.box(...at(p,distance+43*f,h,-50),7,88,3,0xffde83,a);
        }
        if(j===height-1){
          const glyph=mesh(scene,new T.PlaneGeometry(74,74),letters[(i/9|0)%6]);
          glyph.position.set(...at(p,distance,h,-51));glyph.rotation.y=a;
        }
      }
    }
  }
  for(const o of t.hazards.filter(o=>!o.stage)){
    const arm=group(scene,o.p),steel=api.solid(0x504559);
    const piston=mesh(arm,new T.BoxGeometry(11,68,10),steel);
    const wrist=mesh(arm,new T.BoxGeometry(27,17,23),api.solid(0xffac19));
    b.box(...at(o.p,0,101),209,14,18,0xffaa21,yaw(o.p));
    for(const d of [-1,1])b.box(...at(o.p,97*d,47),10,104,18,0x313351,yaw(o.p));
    live.push(time=>{
      const {side}=hazardPose(o,time);
      piston.position.set(side,67,0);wrist.position.set(side,37,0);
    });
  }
  const vent=t.rooms.at(-1);
  for(let i=vent.a;i<vent.b;i+=15){
    const p=s[i],root=group(scene,p,0,91);
    for(let j=0;j<3;j++)mesh(root,new T.BoxGeometry(65,6,3),api.solid(0x4ee8f2)).rotation.z=j*Math.PI/3;
    live.push(time=>{root.visible=t.stage===3;root.rotation.order='YXZ';root.rotation.z=time*5});
  }
}
function castle(scene,b,t,live,api){
  const s=t.samples;
  for(const i of t.portraits){
    const p=s[i],d=i%2?-1:1;
    const frame=group(scene,p,d*88,47);
    frame.rotation.y-=d*1.05;
    mesh(frame,new T.BoxGeometry(47,64,5),api.solid(0xc87c31));
    mesh(frame,new T.BoxGeometry(40,57,7),api.solid(0x43113f));
    const face=mesh(frame,new T.SphereGeometry(14,10,8),api.solid(0x573769));
    face.scale.set(1,1.44,.52);face.position.z=4;
    const eyes=[-1,1].map(x=>{
      const eye=mesh(frame,new T.BoxGeometry(5,3,3),api.glow(0xff6a32));
      eye.position.set(x*6,5,12);return eye;
    });
    live.push(time=>{
      frame.position.set(...at(p,portraitLane(i,time,t.stage),34));
      for(const eye of eyes)eye.scale.y=.1+Math.abs(Math.sin(time*1.8+i));
    });
  }
  for(const ramp of t.launchers.filter(o=>o.stage)){
    for(let i=0;i<6;i++){
      const step=mesh(scene,new T.BoxGeometry(54,7,11),api.solid(0x7b5278));
      step.rotation.y=yaw(ramp);
      live.push(time=>{
        const f=t.stage>=ramp.stage?clamp((time-t.changedAt)*1.2,0,1):0;
        step.position.set(...at(ramp,(1-f)*103,(1-f)*(i*8+1)-f*4,i*10-30));
      });
    }
  }
  for(let i=t.rooms[4].a;i<t.rooms[4].b;i+=3){
    const p=s[i],d=i%2?-1:1;
    const block=mesh(scene,new T.BoxGeometry(22,25,22),api.solid(0x77617f));
    live.push(time=>{
      const f=t.stage===3?(time*.72+i*.47)%1:0;
      block.position.set(...at(p,d*(91-32*Math.sin(f*Math.PI)),98-f*f*221));
      block.rotation.z=f*6;
    });
  }
  for(const sc of t.shortcuts)for(let i=35;i<112;i+=7){
    const p=sc.points[i];
    for(const d of [-1,1]){
      const h=sc.name==='ORGAN LOFT'?54+22*Math.sin(i):31;
      b.add(b.tube,...at(p,d*56,h/2),6,h,6,sc.name==='ORGAN LOFT'?0xfdb843:0xad9e98);
      b.orb(...at(p,d*56,h+6),8,9,7,0xf2dec4);
      for(const x of [-3,3])b.orb(...at(p,d*56+x,h+7,-6),2,2,2,0x491441);
    }
  }
}
function atlantis(scene,b,t,live,api,clear){
  const city=new T.Group();scene.add(city);
  const temples=new Batch(city);
  for(let i=2;i<t.samples.length;i+=12){
    const p=t.samples[i],a=yaw(p);
    for(const d of [-1,1]){
      const [x,,z]=at(p,d*210);
      if(!clear(x,z,187))continue;
      if(p.elevation<-35||i%3===0){
        const h=130+(i%7)*18;
        temples.box(x,p.elevation-121,z,113,232,155,0xd09b5b,a);
        for(const f of [-54,0,54]){
          temples.add(temples.tube,...at(p,d*193,h*.5,f),14,h,14,0xffedc3);
          for(const y of [8,h-9])temples.box(...at(p,d*193,y,f),37,14,37,0xe6a632,a);
        }
        temples.box(...at(p,d*193,h+4),65,16,165,0xffeb98,a);
        temples.peak(...at(p,d*193,h+42),61,76,86,0x27cca6,a);
      }else{
        b.orb(x,p.elevation-84,z,100,109,108,0xffcd77);
        b.add(b.tube,x,p.elevation+72,z,6,114,7,0x994a3a);
        for(let j=0;j<7;j++){
          const v=j*TAU/7;
          b.orb(x+29*Math.sin(v),p.elevation+126,z+29*Math.cos(v),13,7,43,j%2?0x63df34:0x159d68,v,.24);
        }
      }
    }
  }
  temples.finish();
  live.push(time=>city.position.y=t.stage===3?174*clamp((time-t.changedAt)/4,0,1):0);
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,6,4),api.glow(0x97fffa),240);
  scene.add(bubbles);bubbles.frustumCulled=false;
  const v=new T.Object3D();
  live.push(time=>{
    for(let j=0;j<240;j++){
      const p=t.samples[t.anchor([1.39,4.7,7.5,16.62][j%4])+j%23];
      v.position.set(...at(p,(j%3-1)*52+8*Math.sin(j+time),120*((time*.65+.618*j)%1)));
      v.scale.setScalar(.7+j%5*.48);v.updateMatrix();bubbles.setMatrixAt(j,v.matrix);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  });
}

function mountainRail(scene,b,t,live,api,clear){
  const rng=mulberry32(235);
  for(let i=0;i<299;i++){
    const x=rng()*7700-800,z=rng()*7700-800,h=470+rng()*830;
    if(!clear(x,z,373))continue;
    b.peak(x,-20,z,277,h,330,i%2?0x513552:0x935954);
    b.peak(x,.36*h-18,z,82,.29*h,97,0xffefdf);
  }
  const s=t.samples;
  for(let i=2;i<s.length;i+=5){
    const p=s[i];
    if(!t.open(i)){
      b.box(...at(p,0,-49),149,87,95,0x9a3231,yaw(p),p.grade);
      for(const d of [-1,1]){
        b.box(...at(p,73*d,-44),7,37,80,0xffbc56,yaw(p),p.grade,b.lit);
        b.box(...at(p,74*d,-68),7,6,100,0xffc864,yaw(p),p.grade);
      }
    }
    if(i%4===2){
      const [x,,z]=at(p,222);
      if(clear(x,z,188)){
        b.box(x,p.elevation-173,z,18,441,20,0x572924);
        for(let j=0;j<3;j++)b.peak(x,p.elevation+10+j*35,z,58-j*11,125,58,0x174544);
      }
    }
  }
  for(const f of [1.66,7.83,11.72,12.35,19.43,20.86]){
    const p=s[t.anchor(f)],a=yaw(p);
    for(const d of [-1,1])b.box(...at(p,d*91,43),14,108,14,0x462e39,a);
    b.box(...at(p,0,93),205,17,24,0x572839,a);
    for(let i=-6;i<=6;i++)b.box(...at(p,i*14,93,-13),13,12,3,i%2?0xffcc2f:0x151322,a,0,b.lit);
  }
  // Place a passing train on the long, straight departure and a second on the far platform.
  for(const [from,to] of [[0,2.67],[9.25,11.37]]){
    const start=t.anchor(from),end=t.anchor(to),count=end-start;
    const side=t.mirror?-1:1;
    for(let i=start;i<=end;i+=4){
      const p=s[i];
      b.box(...at(p,side*177,-53),100,9,92,0x754333,yaw(p),p.grade);
      for(const d of [-1,1])b.box(...at(p,side*177+d*31,-47),6,8,96,0xadb9cb,yaw(p),p.grade);
    }
    for(let i=0;i<7;i++){
      const obj=new T.Group();scene.add(obj);
      const coach=new Batch(obj);
      coach.box(0,0,0,82,74,134,i?0xc12732:0x2a3744);
      coach.box(0,6,0,84,26,131,0xffdc83,0,0,coach.lit);
      coach.box(0,37,0,88,10,139,0x172336);
      if(!i){
        coach.add(coach.tube,0,64,-39,15,52,15,0x1e2134);
        coach.add(coach.tube,0,88,-39,21,8,21,0xf1af32);
      }
      for(let j=-2;j<3;j++){
        coach.box(0,7,j*28,85,29,6,0x772623);
        coach.add(coach.tube,0,-34,j*24,11,84,11,0x242234,Math.PI/2,Math.PI/2);
      }
      coach.finish();
      live.push(time=>{
        const u=(time*10+from*13)%(count+64)-i*7;
        obj.visible=u>=0&&u<count;
        if(!obj.visible)return;
        const j=start+Math.floor(u),p=s[j];
        obj.position.set(...at(p,side*177,0,(u%1)*t.length/s.length));
        obj.rotation.set(p.grade,yaw(p),0,'YXZ');
      });
    }
  }
  // The roof run is exposed from the second lap.
  const car=t.rooms[1];
  for(let i=car.a;i<car.b;i+=5){
    const p=s[i],a=yaw(p);
    for(const d of [-1,1]){
      b.box(...at(p,d*89,20),14,31,51,0x863631,a);
      b.box(...at(p,d*89,48),14,44,11,0xffc275,a);
      b.orb(...at(p,d*89,76),10,12,10,0xffef99,a,0,b.lit);
    }
  }
}
function highway(scene,b,t,live,api,clear){
  const rng=mulberry32(257);
  for(let i=0;i<365;i++){
    const x=rng()*7040-440,z=rng()*7040-440,h=220+rng()*1000;
    if(!clear(x,z,244))continue;
    const c=i%3===0?t.trim:i%3===1?t.accent:0x64dfff;
    b.box(x,h/2-401,z,171,h+211,163,0x292355);
    for(let j=-235;j<h-300;j+=44){
      b.box(x,j,z,172,16,164,c,0,0,b.lit);
    }
    for(let j=-3;j<=3;j++){
      b.box(x+j*26,h/2-401,z,9,h+214,167,0x2d2e57);
      b.box(x,h/2-401,z+j*26,174,h+214,9,0x2d2e57);
    }
  }
  pixels(scene,b,t,live,api);
  const s=t.samples;
  for(const [a,z] of [[3.67,5.1],[11.56,13.68],[18.51,20.32]]){
    const from=t.anchor(a),end=t.anchor(z);
    api.ribbon(scene,t,s,from,end,[-72,179],[72,179],api.solid(0x182449),t.length/s.length);
    for(const d of [-1,1])api.ribbon(scene,t,s,from,end,[d*73,177],[d*68,177],api.glow(t.accent),t.length/s.length);
    for(let j=0;j<5;j++){
      const obj=new T.Group();scene.add(obj);
      const car=new Batch(obj);
      car.box(0,0,0,21,9,38,candy[j]);
      car.box(0,6,0,17,7,21,0x14213a);
      car.box(0,3,20,19,4,2,0xff4028,0,0,car.lit);
      for(const d of [-1,1])for(const f of [-12,12])car.box(d*10,-3,f,5,8,9,0x14142b);
      car.finish();
      live.push(time=>{
        const u=(time*13+j*19)%(end-from),p=s[end-Math.floor(u)];
        obj.position.set(...at(p,(j%3-1)*37,170,-(u%1)*t.length/s.length));
        obj.rotation.set(-p.grade,yaw(p)+Math.PI,Math.PI,'YXZ');
      });
    }
  }
  for(const f of [3.13,5.9,14.22,17.65,20.06,21.69]){
    const p=s[t.anchor(f)],root=group(scene,p,0,48);
    for(let i=0;i<3;i++)mesh(root,new T.TorusGeometry(88+i*8,3,6,8),api.glow(i%2?t.accent:t.trim));
    root.rotation.order='YXZ';live.push(time=>root.rotation.z=.38*time);
  }
}
export function worldArt(scene,b,t,live,api,clear){
  breakables(scene,t,live,api);
  flow(scene,t,live,api);
  const build={toy:toyworks,haunt:castle,tide:atlantis,rail:mountainRail,rift:highway};
  build[t.id](scene,b,t,live,api,clear);
}
