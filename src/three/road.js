import { T, mesh, canvasTexture } from './geometry.js';
import {mulberry32} from '../engine/math.js';

function asphalt(neon,snow){
  return canvasTexture(512,512,(g,w,h)=>{
    const rng=mulberry32(62);
    g.fillStyle=neon?'#383758':snow?'#768998':'#68677a';
    g.fillRect(0,0,w,h);
    for(let i=0;i<46000;i++){
      g.fillStyle=rng()<.5?'#ffffff10':'#10103216';
      g.fillRect(rng()*w,rng()*h,rng()*2+1,1+rng()*2);
    }
    for(const x of [31,481]){
      g.fillStyle=neon?(x<256?'#55fbff':'#ff73c1'):'#fffbec';
      g.fillRect(x-4,0,8,h);
    }
    g.fillStyle=neon?'#bdf6ff80':'#fffbd197';
    for(let i=0;i<4;i++)g.fillRect(253,i*128,6,52);
    for(const x of [141,203,307,369]){
      const lane=g.createLinearGradient(x-23,0,x+23,0);
      lane.addColorStop(0,'#13163800');lane.addColorStop(.5,'#13163822');lane.addColorStop(1,'#13163800');
      g.fillStyle=lane;g.fillRect(x-23,0,46,h);
    }
    if(neon)for(let i=0;i<650;i++){
      const x=rng()*w;
      g.fillStyle=x<250?'#13dfff12':'#ff51bc12';
      g.fillRect(x,rng()*512,rng()*6,rng()*36);
    }
  });
}

export function sign(text,bg='#132654',ink='#ffffff'){
  return new T.MeshBasicMaterial({side:T.DoubleSide,map:canvasTexture(768,144,(g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    g.fillStyle=ink;
    for(let i=0;i<48;i++)g.fillRect(i*16,i%2*8,16,8);
    g.textAlign='center';g.font='italic 1000 86px Arial';
    g.fillText(text,w/2,110,w-44);
  })});
}

// A pair of vertices per cross-section. World coordinates use X,Z for the
// simulation plane, with grade and crossfall on Y.
function strip(group,rows,material,length=1) {
  const pos=[],uv=[],indices=[];
  let distance=0;
  rows.forEach(([a,b],i)=>{
    const prev=rows[i-1];
    if(i) distance+=Math.hypot(a[0]+b[0]-prev[0][0]-prev[1][0],a[2]+b[2]-prev[0][2]-prev[1][2])/2;
    pos.push(...a,...b);
    uv.push(0,distance/length,1,distance/length);
    const n=i*2;
    if(i)indices.push(n-2,n-1,n,n,n-1,n+1);
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(group,geo,material);
}
const material=(color,map=null)=>new T.MeshLambertMaterial({color,map,side:T.DoubleSide});
const line=(s,v,y=0)=>[s.x-v*s.dy,(s.elevation||0)+(s.bank||0)*v+y,s.y+v*s.dx];

export function roadway(group,b,track,grass){
  const {samples,bridge,boostPads,jumpIdx,tunnels,shortcuts,ice}=track;
  const neon=track.id==='neon',snow=track.id==='powder';
  const surface=new T.MeshPhongMaterial({map:asphalt(neon,snow),side:T.DoubleSide,
    specular:neon?0x778baf:0x20202f,shininess:neon?22:8});
  const edge=material(0xffffff,canvasTexture(32,128,(g,w,h)=>{
    g.fillStyle='#fff8e8';g.fillRect(0,0,w,h);
    g.fillStyle=neon?'#9a4fff':snow?'#4288ed':track.trim?track.color:'#ed3748';g.fillRect(0,0,w,h/2);
  }));
  const rail=material(0xffffff,canvasTexture(256,64,(g,w,h)=>{
    g.fillStyle=neon?'#292651':snow?'#84a5cc':track.trim?track.color:'#ef4347';g.fillRect(0,0,w,h);
    g.fillStyle=neon?'#59fff7':'#fffdf9';g.fillRect(0,0,w,h/2);
    g.fillStyle='#00042d40';g.fillRect(0,0,52,h);
    g.fillStyle='#ffffff88';g.fillRect(w-15,0,15,h);
  }));
  const asphaltRows=[...samples,samples[0]];
  for(let i=0;i<samples.length;i+=120){
    const rows=asphaltRows.slice(i,i+121);
    strip(group,rows.map(s=>[line(s,-60),line(s,60)]),surface,184);
    for(const side of [-1,1]){
      strip(group,rows.map(s=>[line(s,60*side,.04),line(s,69*side,.04)]),edge,42);
      strip(group,rows.map((s,j)=>{
        const river=i+j>=bridge[0] && i+j<=bridge[1];
        return [line(s,69*side,-.14),line(s,(river?70:121)*side,-.32)];
      }),grass);
      strip(group,rows.map((s,j)=>{
        const river=i+j>=bridge[0] && i+j<=bridge[1];
        return [line(s,(river?70:121)*side,-.32),[s.x-side*s.dy*(river?70:182),-3,s.y+side*s.dx*(river?70:182)]];
      }),grass);
    }
  }
  for(const points of track.wallSegments){
    for(let j=0;j<points.length-1;j+=80){
      strip(group,points.slice(j,j+81).map(p=>{
        const y=track.elevationAt(p.x,p.y);
        return [[p.x,y-2,p.y],[p.x,y+10,p.y]];
      }),rail,55);
    }
  }
  const dirt=material(0xc08651);
  for(const sc of shortcuts){
    const rows=sc.points.map((p,i)=>{
      const q=sc.points[i+1]||p,r=sc.points[i-1]||p;
      const l=Math.hypot(q.x-r.x,q.y-r.y);
      const s={...p,dx:(q.x-r.x)/l,dy:(q.y-r.y)/l};
      const w=sc===shortcuts[0]?23:30;
      return [line(s,-w,.23),line(s,w,.23)];
    });
    strip(group,rows,dirt);
  }
  strip(group,samples.slice(jumpIdx+3,jumpIdx+16).map(s=>[line(s,-56,.16),line(s,56,.16)]),dirt);
  const frozen=material(0x91ebff,canvasTexture(256,256,(g,w,h)=>{
    g.fillStyle='#bcefff';g.fillRect(0,0,w,h);
    g.fillStyle='#ffffff';for(let j=0;j<10;j++)g.fillRect(j*103%256,j*73%256,61,4);
  }));
  for(const i of ice)strip(group,samples.slice(i,i+19).map(s=>[line(s,-46,.24),line(s,46,.24)]),frozen,100);
  const boostMap=canvasTexture(128,192,(g,w,h)=>{
    g.fillStyle='#ff6414';g.fillRect(0,0,w,h);
    for(let y=0;y<190;y+=64){
      g.beginPath();g.moveTo(0,y+47);g.lineTo(64,y+18);g.lineTo(w,y+47);
      g.lineWidth=24;g.strokeStyle='#fff5a4';g.stroke();
    }
  });
  const pad=new T.MeshBasicMaterial({map:boostMap,side:T.DoubleSide});
  function launch(s,width,len,mat,high){
    const o=mesh(group,new T.PlaneGeometry(width,len),mat);
    o.position.set(s.x,(s.elevation||0)+high/2+.48,s.y);
    o.rotation.set(-Math.PI/2+Math.atan(high/len)+(s.grade||0),-Math.PI/2-Math.atan2(s.dy,s.dx),s.bank||0,'YXZ');
  }
  for(const i of boostPads)launch(samples[i],40,68,pad,0);
  const ramp=material(0xffffff,canvasTexture(256,64,(g,w,h)=>{
    g.fillStyle='#ffcc25';g.fillRect(0,0,w,h);
    g.fillStyle='#22202f';for(let i=-10;i<270;i+=32)g.fillRect(i,12,16,40);
  }));
  launch(samples[jumpIdx+1],96,25,ramp,3);
  const sc=shortcuts[1].points;
  launch({...sc[5],dx:sc[6].x-sc[5].x,dy:sc[6].y-sc[5].y},40,22,ramp,3);
  const checker=material(0xffffff,canvasTexture(768,96,(g,w,h)=>{
    for(let i=0;i<32;i++)for(let j=0;j<4;j++){
      g.fillStyle=(i+j)%2?'#fff':'#171e2d';g.fillRect(i*24,j*24,24,24);
    }
  }));
  launch(samples[0],120,15,checker,0);
  const trim=track.trim??(neon?0x47fff9:snow?0x269eee:0xffbb29);
  function gantry(s,text){
    const angle=-Math.atan2(s.dy,s.dx)-Math.PI/2;
    for(const side of [-1,1]){
      const [x,y,z]=line(s,side*72);
      b.box(x,y+48,z,9,96,10,0x283551,angle);
      for(let j=0;j<5;j++)b.box(x,y+5+j*10,z,9.4,4,10.4,trim,angle,0,b.lit);
    }
    b.box(s.x,90,s.y,162,29,9,trim,angle);
    const face=mesh(group,new T.PlaneGeometry(130,25),sign(text));
    face.position.set(s.x-s.dx*5.6,90,s.y-s.dy*5.6);
    face.rotation.y=angle;
  }
  gantry(samples[1],track.name);
  const [a,end]=bridge;
  for(const side of [-1,1]){
    const cable=[];
    for(let i=a;i<=end;i++){
      const h=30+80*Math.pow(Math.cos((i-a)/(end-a)*Math.PI),2);
      const [x,,z]=line(samples[i],70*side);
      cable.push(new T.Vector3(x,h,z));
    }
    mesh(group,new T.TubeGeometry(new T.CatmullRomCurve3(cable),64,1.6,6),material(trim));
  }
  for(let i=a;i<=end;i+=2){
    const s=samples[i],angle=-Math.atan2(s.dy,s.dx);
    for(const side of [-1,1]){
      const [x,y,z]=line(s,side*70);
      b.box(x,y-16,z,23,52,5,0x35466b,angle);
      b.box(x,y+11,z,23,3,6,trim,angle,0,b.lit);
      if(i===a+4||i>=end-5&&i<=end-4){
        b.box(x,51,z,13,145,12,trim,angle);
        b.box(s.x,103,s.y,12,9,152,0x394469,angle);
      }
      const cableY=30+80*Math.pow(Math.cos((i-a)/(end-a)*Math.PI),2);
      b.box(x,y+(cableY-y)/2,z,2,cableY-y,2,trim);
    }
  }
  for(const {a,b:end} of tunnels){
    const rows=samples.slice(a,end+1);
    const dark=material(neon?0x353264:snow?0x70889c:0x554257);
    for(const side of [-1,1]){
      const x=68*side;
      strip(group, rows.map(s=>[line(s,x,-1),line(s,x,76)]),dark);
      strip(group, rows.map(s=>[line(s,x,76),line(s,(x*.65),94)]),dark);
      for(let j=0;j<rows.length;j+=7){
        const s=rows[j],angle=-Math.atan2(s.dy,s.dx);
        const [wx,,wz]=line(s,x);
        b.box(wx,38,wz,5,76,5,0x27304a,angle);
        const [lx,,lz]=line(s,side*63);
        b.box(lx,54,lz,38,4,4,trim,angle,0,b.lit);
        b.box(lx,7,lz,42,2,3,0xfff4af,angle,0,b.lit);
      }
    }
    strip(group,rows.map(s=>[line(s,-45,94),line(s,45,94)]),dark);
    gantry(rows[0],track.portal||(neon?'PORT LINK':snow?'ICE SUMMIT':'RIDGE PASS'));
  }
  return boostMap;
}
