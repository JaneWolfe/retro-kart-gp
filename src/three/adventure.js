import {T,mesh,Batch,canvasTexture} from './geometry.js';
import {mulberry32,TAU} from '../engine/math.js';
import {worldArt} from './worlds.js';
import {sign} from './road.js';

const hex=n=>'#'+n.toString(16).padStart(6,'0');
const yaw=p=>-Math.atan2(p.dy,p.dx)-Math.PI/2;
const side=(p,d,h=0,f=0)=>[p.x-p.dy*d+p.dx*f,p.elevation+h,p.y+p.dx*d+p.dy*f];
const colorways={
  toy:['#ce8752','#743e33','#fff3a9','#251446'],
  haunt:['#514269','#231835','#e7ad46','#621331'],
  tide:['#4699a7','#184b6d','#ffd67e','#0d5683'],
  rail:['#725b57','#312537','#ffd048','#722733'],
  rift:['#333d68','#1c1842','#75ffde','#260f53'],
  dread:['#51435e','#342e49','#e1ae5c','#711c42'],
  magma:['#422f3e','#292232','#ffb42e','#9c3423'],
  cloud:['#b8c9e3','#669ace','#fffde3','#814cc3'],
  abyss:['#226479','#16344c','#76efdc','#115181'],
  metro:['#39476c','#242439','#ed578f','#771453'],
  flux:['#263462','#2e1c4c','#83ffd2','#52279b'],
};

export function adventureRoad(t,cut){
  const [light,dark,edge,carpet]=colorways[t.id],rng=mulberry32(11);
  const map=canvasTexture(768,768,(g,w,h)=>{
    g.fillStyle=dark;g.fillRect(0,0,w,h);
    const blocks=t.id==='haunt'||t.id==='dread'||t.id==='magma';
    for(let y=0;y<8;y++)for(let x=-1;x<6;x++){
      g.globalAlpha=.65+rng()*.35;
      g.fillStyle=light;
      g.fillRect(x*128+(y%2)*64,y*96,blocks?125:127,blocks?93:95);
    }
    g.globalAlpha=1;
    if(t.id==='haunt'||t.id==='dread'||cut){
      const x=cut?118:230;
      g.fillStyle=carpet;g.fillRect(x,0,w-2*x,h);
      for(const d of [x+16,w-x-16]){
        g.fillStyle='#edbd6c';g.fillRect(d,0,4,h);
        for(let i=0;i<8;i++){
          g.save();g.translate(d,40+i*96);g.rotate(Math.PI/4);g.fillRect(-9,-9,18,18);g.restore();
        }
      }
    }else if(t.id==='toy'||t.id==='rail'){
      for(let i=0;i<12;i++){
        g.fillStyle=i%2?'#27172750':'#ffe69720';g.fillRect(0,i*64,w,60);
        for(let j=0;j<12;j++){
          g.fillStyle='#28133345';g.fillRect(rng()*w,i*64+rng()*56,65+rng()*88,1+rng()*3);
        }
      }
      for(const x of [151,617]){
        g.fillStyle='#361c2a';g.fillRect(x-16,0,32,h);
        g.fillStyle=t.id==='rail'?'#a3a6b3':'#f3bc6f';g.fillRect(x-12,0,24,h);
        g.fillStyle='#fff3c1';g.fillRect(x-9,0,4,h);
        for(let j=0;j<12;j++){g.fillStyle='#432e39';g.fillRect(x-3,j*64+21,7,9)}
      }
    }else if(t.id==='metro'||t.id==='rift'){
      for(const x of [254,510])for(let i=0;i<3;i++){
        g.fillStyle='white';g.fillRect(x,i*256,8,114);
      }
    }
    for(let i=0;i<26000;i++){
      g.fillStyle=rng()<.5?'#ffffff17':'#100c2944';g.fillRect(rng()*w,rng()*h,2+rng()*5,2);
    }
    for(const x of [0,w]){
      g.save();g.translate(x,0);if(x)g.scale(-1,1);
      const shadow=g.createLinearGradient(0,0,245,0);
      shadow.addColorStop(0,'#100d31b0');shadow.addColorStop(1,'#0c132800');
      g.fillStyle=shadow;g.fillRect(0,0,248,h);
      g.fillStyle=cut?'#ffc444':edge;g.fillRect(41,0,9,h);
      for(let i=0;i<8;i++){
        g.fillStyle=i%2?dark:cut?'#ffae2d':hex(t.trim);g.fillRect(0,i*96,34,95);
      }
      g.restore();
    }
    if(cut || t.id==='flux')for(let j=0;j<3;j++){
      g.strokeStyle=cut?'#ffdc70':'#5afddc';g.lineWidth=16;g.beginPath();
      g.moveTo(304,j*256+98);g.lineTo(384,j*256+37);g.lineTo(464,j*256+98);g.stroke();
    }
  });
  return new T.MeshPhongMaterial({map,side:T.DoubleSide,emissive:0x12101e,shininess:34,specular:0x45405e});
}

function masonry(id,books){
  const rng=mulberry32(610);
  return new T.MeshLambertMaterial({side:T.DoubleSide,emissive:0x19141e,map:canvasTexture(512,512,(g,w,h)=>{
    g.fillStyle='#191733';g.fillRect(0,0,w,h);
    if(books){
      for(let j=0;j<5;j++){
        for(let x=0;x<w;){
          const y=j*102,th=15+rng()*20,top=y+7+rng()*30;
          g.fillStyle=['#65384a','#247373','#76447b','#a24435','#42588b'][Math.floor(rng()*5)];
          g.fillRect(x,top,th-2,y+90-top);g.fillStyle='#d39952';
          for(const f of [top+5,top+9,y+78])g.fillRect(x,f,th-2,2);
          x+=th;
        }
        g.fillStyle='#673434';g.fillRect(0,j*102+91,w,11);
        g.fillStyle='#d68d48';g.fillRect(0,j*102+92,w,3);
      }
    }else{
      for(let j=0;j<8;j++)for(let x=-1;x<4;x++){
        const px=128*x+j%2*64,y=j*64;
        g.globalAlpha=.65+rng()*.32;
        g.fillStyle=colorways[id][0];g.fillRect(px,y,126,61);
        g.fillStyle='#ffffff29';g.fillRect(px,y,124,4);
        g.fillStyle='#0000004a';g.fillRect(px,y+58,126,3);
      }
      for(let i=0;i<6000;i++){
        g.fillStyle='#09092042';g.fillRect(rng()*512,rng()*512,4,2);
      }
    }
  })});
}

export function obstacleModel(b,t,w){
  const id=t.id;
  if(id==='toy'){
    b.box(0,12,0,w,22,21,0xfd4333);
    b.box(0,15,0,w-3,10,23,0x131d3b);
    b.box(0,24,0,5,6,5,0xffc231);
    for(const d of [-1,1]){
      b.box(7*d,15,12,4,5,2,0x5affec,0,0,b.lit);
      b.box(d*(w/2+2),11,0,5,12,7,0xffb321);
    }
  }else if(id==='tide'){
    b.orb(0,12,0,14,12,13,0x1b3647);
    for(let i=0;i<6;i++)b.orb(14*Math.sin(i*1.047),12+12*Math.cos(i*1.047),3,4,4,6,0xff5322,0,0,b.lit);
    b.box(0,12,11,13,4,6,0xffff87,0,0,b.lit);
  }else if(id==='rail'){
    b.box(0,12,0,w,20,20,0x8b321d);
    for(const d of [-1,1]){
      b.box(d*w*.31,12,0,4,22,23,0xffca56);
      b.box(0,12+d*7,0,w+1,3,22,0xffe685);
    }
  }else if(id==='magma'){
    b.orb(0,12,0,15,14,15,0x482b37);
    for(let j=0;j<6;j++)b.box(11*Math.sin(j),8*Math.cos(j),0,5,5,27,0xff6727,0,0,b.lit);
  }else if(id==='dread'||id==='haunt'){
    // A ghostly court guard with a trailing shroud.
    b.orb(0,16,0,13,13,11,0x74e5bc,0,0,b.lit);
    b.add(b.tube,0,9,0,13,14,11,0x74e5bc,0,0,b.lit);
    for(const s of [-1,1])b.orb(4*s,17,10,2.6,4,2,0x171432);
    for(let i=-2;i<=2;i++)b.orb(i*5,3,0,3,3,9,0x74e5bc,0,0,b.lit);
  }else if(id==='metro'||id==='rift'){
    b.box(0,9,0,w,13,22,0xffaf18);
    b.box(0,18,0,w*.8,9,18,0x151339);
    for(const d of [-1,1]){
      b.box(d*9,9,12,7,4,2,0xffffd6,0,0,b.lit);
      b.box(0,4,8*d,w+2,7,6,0x121220);
    }
  }else{
    b.add(b.tube,0,11,0,14,20,14,0x262441);
    for(const d of [-1,1])b.box(0,11+7*d,0,w,4,18,t.accent,0,0,b.lit);
    b.orb(0,19,0,9,8,9,t.trim,0,0,b.lit);
  }
}

function castleTower(b,x,y,z,r,h,spire=true){
  b.add(b.tube,x,y+h*.5,z,r,h,r,0x554a68);
  for(const f of [.08,.45,.92,1])b.add(b.tube,x,y+h*f,z,r*1.11,12,r*1.11,0x2d2846);
  for(let j=0;j<10;j++){
    const a=j*TAU/10;
    const u=x+Math.sin(a)*r*.98,v=z+Math.cos(a)*r*.98;
    b.box(u,y+h+10,v,r*.34,25,18,0x625679,a);
    for(let k=1;k<=3;k++){
      b.box(u,y+h*(.14+k*.19),v,r*.18,33,6,0x261e3a,a);
      b.box(u,y+h*(.14+k*.19),v,r*.092,24,7,k===1?0x7effdf:0xffc464,a,0,b.lit);
    }
  }
  if(spire){
    b.peak(x,y+h+r*.96,z,r*1.29,r*2.22,r*1.29,0x572149);
    b.orb(x,y+h+2.08*r,z,8,9,8,0xffc247);
    b.box(x,y+h+2.36*r,z,3,r*.66,3,0xdb9460);
    b.box(x+.34*r,y+h+2.56*r,z,r*.7,r*.27,3,0xe8345e);
  }
}

function clock(scene,b,p,spin){
  const root=new T.Group();
  root.position.set(...side(p,0,142));root.rotation.y=yaw(p);scene.add(root);
  const face=canvasTexture(512,512,g=>{
    g.fillStyle='#ffd679';g.beginPath();g.arc(256,256,254,0,TAU);g.fill();
    g.translate(256,256);
    for(let i=0;i<60;i++){
      g.rotate(TAU/60);g.fillStyle='#482036';g.fillRect(-3,-240,6,i%5?12:28);
    }
    for(let i=1;i<=12;i++){
      g.textAlign='center';g.font='bold 56px Georgia';g.fillText(i,180*Math.sin(i*TAU/12),-180*Math.cos(i*TAU/12)+19);
    }
  });
  mesh(root,new T.CircleGeometry(44,48),new T.MeshBasicMaterial({map:face}));
  mesh(root,new T.TorusGeometry(46,4,6,40),new T.MeshPhongMaterial({color:0xf9ad45}));
  for(let j=0;j<2;j++){
    const hand=new T.Group();root.add(hand);
    mesh(hand,new T.BoxGeometry(3,24+j*12,2),new T.MeshBasicMaterial({color:0x3e1631})).position.set(0,11+j*5,2+j);
    spin.push(time=>hand.rotation.z=-time*(j?.72:.06)-j);
  }
  for(const d of [-1,1]){
    const gear=new T.Group();root.add(gear);gear.position.x=d*79;
    const brass=new T.MeshPhongMaterial({color:0xf2a74b});
    mesh(gear,new T.TorusGeometry(26,5,6,24),brass);
    for(let i=0;i<6;i++)mesh(gear,new T.BoxGeometry(6,67,6),brass).rotation.z=i*Math.PI/6;
    spin.push(time=>gear.rotation.z=d*time*.84);
    b.box(...side(p,d*106,70),14,152,17,0x392945,yaw(p));
  }
  b.box(...side(p,0,147,14),235,99,21,0x291c3b,yaw(p));
}

function halls(scene,b,t,spin,live,api){
  const {ribbon,glow,solid,gantry}=api,id=t.id,castle=id==='dread'||id==='haunt',sea=id==='abyss'||id==='tide';
  const stone=masonry(id,false),books=castle?masonry(id,true):stone;
  const trim=glow(t.accent),beam=solid(0x241e38);
  const glass=new T.MeshPhongMaterial({color:0x8ef5ff,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide});
  const hall=(list,a,end,name,secret)=>{
    const wide=secret?69:107,height=secret?104:129;
    const step=secret?Math.hypot(list[70].x-list[69].x,list[70].y-list[69].y):t.length/list.length;
    const wall=sea?glass:name==='FALSE BOOKCASE'?books:stone;
    const band=(p,q,mat)=>ribbon(scene,t,list,a,end,p,q,mat,step);
    const roof=[];
    for(const d of [-1,1]){
      const x=d*wide;
      roof.push(band([x,-12],[x,height-28],wall),band([x,height-28],[x*.7,height],wall),
        band([x-d,3],[x-d,6],trim),band([x-d,height-36],[x-d,height-32],trim));
    }
    roof.push(band([-wide*.7,height],[wide*.7,height],sea?glass:beam));
    if(name==='DINING CAR')live.push(()=>{for(const o of roof)o.visible=t.stage===1});
    const stride=Math.round(117/step);
    for(let i=a;i<=end;i+=stride){
      const p=list[i],dir=yaw(p),j=(i-a)/stride;
      for(const d of [-1,1]){
        const x=d*(wide-5);
        b.box(...side(p,x,height*.41),10,height*.92,12,0x322841,dir);
        b.box(...side(p,x-d*6,height*.43),3,height*.82,5,j%2?t.trim:t.accent,dir,0,b.lit);
        if(name==='BELL SHAFT'&&j%2===0){
          const root=new T.Group();
          root.rotation.y=dir;root.position.set(...side(p,x-d*8,84));scene.add(root);
          const brass=solid(0xd89238);
          mesh(root,new T.CylinderGeometry(7,15,23,14),brass).position.y=-19;
          mesh(root,new T.CylinderGeometry(17,17,4,14),brass).position.y=-31;
          mesh(root,new T.SphereGeometry(5,8,6),trim).position.y=-35;
          spin.push(time=>root.rotation.x=Math.sin(time*2+j)*.54);
        }else if(name==='CRYPT RUN'||name==='CATACOMBS'){
          const q=list[Math.min(i+Math.floor(stride/2),end)],a=yaw(q);
          b.box(...side(q,x,41),8,67,40,0x171528,a);
          for(const f of [-1,1]){
            b.box(...side(q,x-d*5,39,14*f),3,58,5,0xb57d58,a);
            b.orb(...side(q,x-d*6,47,6*f),3,2,3,0xff4e41,0,0,b.lit);
          }
          b.box(...side(q,x-d*5,66),3,6,31,0xb57d58,a);
        }else if(castle){
          b.box(...side(p,x-d*8,28),10,4,17,0xc68943,dir);
          for(const f of [-5,0,5]){
            b.box(...side(p,x-d*10,34,f),2.5,10,2.5,0xffefbb,dir);
            b.orb(...side(p,x-d*10,42,f),2,4,2,0xff9a28,0,0,b.lit);
          }
          if(!secret){
            // Stained lancets set into the long wall, clear of the racing line.
            const q=list[Math.min(i+3,end)];
            for(let m=-2;m<=2;m++){
              const h=42-5*Math.abs(m);
              b.box(...side(q,d*(wide-4),32+h/2,7*m),3,h,6,m%2?0x9549cd:0x3fbfd5,yaw(q),0,b.lit);
            }
            b.box(...side(q,d*(wide-6),52),4,3,38,0xe2b070,yaw(q));
          }
        }
      }
      if(name==='CLOCKWORK' && j%3===0){
        const cog=new T.Group();
        scene.add(cog);cog.position.set(...side(p,(j%2?1:-1)*76,89));
        cog.rotation.y=dir;
        const metal=solid(0xda9640);
        mesh(cog,new T.TorusGeometry(23,5,6,28),metal);
        for(let n=0;n<6;n++)mesh(cog,new T.BoxGeometry(60,6,6),metal).rotation.z=n*Math.PI/6;
        spin.push(time=>cog.rotation.z=time*(j%2?-1:1));
      }
      b.box(...side(p,0,height-6),wide*1.72,9,12,0x322645,dir);
      b.box(...side(p,0,height-12),wide*1.45,2,6,j%2?t.trim:0xffce86,dir,0,b.lit);
      if(name==='GREAT HALL' && j%2===0){
        b.box(...side(p,0,height-20),3,24,3,0xffc777);
        b.add(b.tube,...side(p,0,height-32),22,3,22,0xc99251);
        for(let n=0;n<8;n++)b.orb(...side(p,20*Math.cos(n*TAU/8),height-28,20*Math.sin(n*TAU/8)),2,5,2,0xffdf84,0,0,b.lit);
      }
    }
    if(!secret)gantry(scene,b,list[a-2],name,t.accent,199,100);
  };
  for(const room of t.rooms)hall(t.samples,room.a,room.b,room.name,false);
  for(const sc of t.shortcuts){
    const pts=sc.points;
    const crest=new T.Group();
    scene.add(crest);
    const center=pts[72];
    crest.position.set(...side(center,0,19));
    mesh(crest,new T.TorusGeometry(13,1.8,6,32),glow(0xffa923));
    const gem=mesh(crest,new T.OctahedronGeometry(10),glow(0xffec89));
    gem.scale.set(.78,1.15,.64);
    live.push((time,race)=>{
      const slide=sc.sky?t.carry(t.decks[4],0):{dx:0,dy:0};
      crest.position.set(center.x+slide.dx,center.elevation+19+2*Math.sin(time*3),center.y+slide.dy);
      crest.rotation.y=yaw(center)+Math.sin(time*3)*.78;
      crest.visible=!race?.views?.every(v=>v.player.crests?.has(sc.name));
    });
    if(!sc.sky)hall(pts,27,117,sc.name,true);
    const p=pts[27],a=yaw(p);
    // A split facade slides into its jambs when a kart commits to the line.
    const root=new T.Group();scene.add(root);root.rotation.y=a;root.position.set(...side(p,0,0));
    const door=castle?books:stone;
    const slabs=[-1,1].map(d=>{
      const slab=mesh(root,new T.BoxGeometry(61,95,5),door);
      slab.position.set(d*31,47,0);
      mesh(slab,new T.BoxGeometry(3,74,6),trim).position.x=-d*28;
      const seal=mesh(slab,new T.BoxGeometry(12,12,8),glow(0xffdd63));
      seal.rotation.z=Math.PI/4;seal.position.x=-d*17;
      return slab;
    });
    if(sc.sky)root.visible=false;
    else live.push((time,race)=>{
      let nearest=350;
      for(const k of race?.karts||[])nearest=Math.min(nearest,Math.hypot(k.x-p.x,k.y-p.y));
      const f=race?Math.max(0,Math.min(1,(350-nearest)/190)):1;
      slabs.forEach((s,i)=>s.position.x=(i?1:-1)*(31+65*f*f*(3-2*f)));
    });
    if(!sc.sky)gantry(scene,b,pts[30],sc.name,0xffd66a,123,80);
    else gantry(scene,b,pts[24],sc.name,0xffce33,108,86);
    for(let i=8;i<28;i+=4){
      const q=pts[i];
      for(const d of [-1,1])b.orb(...side(q,41*d,9),2.7,4,2.7,0xffde59,0,0,b.lit);
    }
  }
}

// Each world gets its own skyline and objects at driving height. Protect
// the full width of every hidden path as well as the racing line.
export function adventureArt(scene,b,t,spin,live,api){
  const {glow,solid}=api,{id,samples:s}=t,rng=mulberry32(t.length|0);
  const paths=[s,...t.shortcuts.map(sc=>sc.points)];
  const clear=(x,z,r)=>paths.every(list=>list.every(p=>(p.x-x)**2+(p.y-z)**2>r*r));
  halls(scene,b,t,spin,live,api);
  if(t.unleashed)worldArt(scene,b,t,live,api,clear);
  const ocean=id==='abyss'||id==='tide',keep=id==='dread'||id==='haunt',hot=id==='magma',sky=id==='cloud',city=id==='metro';
  const fog=scene.fog;
  if(keep||ocean)fog.near=180;
  const arrows=[sign('<<<','#1d1932','#ffde5d'),sign('>>>','#1d1932','#ffde5d')];
  for(let i=5;i<s.length-13;i+=6){
    const p=s[i],q=s[i+12],bend=p.dx*q.dy-p.dy*q.dx;
    if(t.inside(i)||t.open(i))continue;
    for(const d of [-1,1]){
      const a=yaw(p),x=81*d;
      b.box(...side(p,x,1),6,27,8,0x26213b,a);
      b.box(...side(p,x,14),6,4,8,t.accent,a,0,b.lit);
      if(i%18===5){
        b.box(...side(p,x,31),4,53,4,0x352d49,a);
        if(keep){
          b.box(...side(p,x,54),12,5,12,0xbd7342,a);
          b.peak(...side(p,x,65),7,20,7,0xff9a3b,a,0,b.lit);
          b.peak(...side(p,x,62),8,10,8,0xffeb73,a,0,b.lit);
        }else b.box(...side(p,x,51),5,16,6,t.trim,a,0,b.lit);
      }
    }
    if(Math.abs(bend)>.21){
      const face=mesh(scene,new T.PlaneGeometry(46,16),arrows[Number(bend>0)]);
      face.position.set(...side(p,-Math.sign(bend)*84,28));
      face.rotation.y=yaw(p)+Math.sign(bend)*.47;
    }
  }
  if(keep){
    clock(scene,b,s[t.rooms[1].a-9],spin);
    for(const i of [37,146,420,971,1307,1394]){
      const p=s[i];
      for(const d of [-1,1]){
        const [x,h,z]=side(p,192*d,-150);
        if(!clear(x,z,190))continue;
        castleTower(b,x,h,z,79,370);
        b.box(...side(p,118*d,110),29,105,6,0x891d4b,yaw(p));
        b.box(...side(p,118*d,120,-4),6,45,3,0xffc15d,yaw(p));
      }
    }
    for(let i=10;i<1400;i+=10){
      const p=s[i],d=i%20?1:-1;
      if(t.open(i)||t.rooms.some(r=>r.a<i&&r.b>i))continue;
      const [x,h,z]=side(p,135*d,-10);
      if(!clear(x,z,128))continue;
      b.box(x,h-38,z,89,68,89,0x343144);
      b.box(x,h+14,z,38,41,13,0x786e82,yaw(p));
      b.orb(x,h+31,z,19,15,8,0x786e82,yaw(p));
      b.box(x,h+58,z,7,33,7,0x736f80);b.box(x,h+63,z,23,6,7,0x736f80,yaw(p));
    }
  }
  if(t.unleashed&&!keep&&!ocean)return;
  for(let i=0;i<240;i++){
    const x=rng()*7450-660,z=rng()*7450-660,h=80+rng()*470;
    if(!clear(x,z,city?245:315))continue;
    if(keep){
      if(i%3===0)castleTower(b,x,-320,z,81,h+344,i%2===0);
      else{
        b.peak(x,h*.42-165,z,185,h+410,185,i%3===1?0x211831:0x3b3151);
        for(let j=0;j<5;j++)b.peak(x+73*Math.sin(j*4),h*.8-22,z+74*Math.cos(j*4),28,113,29,0x172c39);
      }
    }else if(hot){
      for(let j=0;j<4;j++){
        const r=189-j*39;
        b.add(b.tube,x,-235+j*h*.22,z,r,226,r*.9,j%2?0x582e36:0x823935);
        b.add(b.tube,x,-140+j*h*.22,z,r+3,12,r*.91,0xff5d23,0,0,b.lit);
      }
      b.peak(x,h*.65-91,z,56,85,52,0xff5b21,0,0,b.lit);
    }else if(sky){
      b.add(b.cone,x,h*.4-127,z,141,244,141,0x98705a,0,Math.PI);
      b.add(b.tube,x,h*.4,z,150,31,150,0x68c570);
      for(let j=0;j<4;j++){
        b.orb(x+90*Math.cos(j*2),h*.4-33,z+90*Math.sin(j*2),98,42,88,0xfff6ee);
      }
      b.add(b.tube,x,h*.4+98,z,62,178,62,0xfff6de);
      b.peak(x,h*.4+235,z,87,109,87,i%2?0xff5794:0x5344ab);
      for(let j=0;j<5;j++)b.box(x,h*.4+38+j*29,z,126,9,126,0x639ff2);
    }else if(city){
      const base=h*1.22;
      b.box(x,base*.5-123,z,171,base+370,167,0x24213d);
      for(let j=-54;j<base+40;j+=34){
        b.box(x,j,z,173,10,169,i%4?t.trim:0xffc68c,0,0,b.lit);
        for(let n=-2;n<=2;n++)b.box(x+n*33,j,z,11,12,170,0x231e3a);
      }
      b.box(x,base+60,z,180,9,176,t.accent,0,0,b.lit);
      b.box(x,base+120,z,5,122,5,0x322942);
    }else if(ocean){
      b.peak(x,-244,z,199,h+288,190,0x16485b);
      for(let j=0;j<6;j++){
        const px=x+85*Math.cos(j*1.7),pz=z+85*Math.sin(j*1.7),c=j%2?0xff7368:0xaf58cf;
        b.add(b.tube,px,h*.34-228,pz,13,244,13,c);
        for(let d=-1;d<2;d++)b.orb(px+d*26,h*.34-115,pz,18,60-j*3,19,c);
      }
    }else{
      b.orb(x,h*.53-184,z,146,146,146,i%2?0x7332a8:0x1e728c);
      b.add(b.tube,x,h*.53-184,z,206,8,206,t.trim,0,.39,b.lit);
    }
  }
  if(hot){
    const lava=mesh(scene,new T.PlaneGeometry(12800,12800),glow(0xed3b14));
    lava.position.set(3072,-97,3072);lava.rotation.x=-Math.PI/2;
    for(let i=0;i<400;i++)b.box(rng()*6500,-53,rng()*6500,70+rng()*200,2,7,0xff9c28,i,0,b.lit);
    const volcano=new T.Group();scene.add(volcano);
    const p=s[t.anchor(8)], [x,,z]=side(p,t.mirror?-660:660,0,350);
    volcano.position.set(x,0,z);
    mesh(volcano,new T.CylinderGeometry(142,510,601,24),solid(0x59303b)).position.y=210;
    mesh(volcano,new T.TorusGeometry(147,26,7,24),glow(0xff7a26)).rotation.x=Math.PI/2;
    volcano.children[1].position.y=510;
    const sparks=new T.InstancedMesh(new T.DodecahedronGeometry(12),glow(0xffb62c),90);
    volcano.add(sparks);sparks.frustumCulled=false;
    const m=new T.Object3D();
    spin.push(time=>{
      lava.position.y=-121+t.stage*9+Math.sin(time)*3;
      for(let j=0;j<90;j++){
        const u=(time*.44+j*.167)%1;
        m.position.set(Math.cos(j)*366*u,512+t.stage*484*u*(1-u),Math.sin(j)*356*u);
        m.updateMatrix();sparks.setMatrixAt(j,m.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    });
  }
  for(let i=0;i<32;i++){
    const p=s[(i*43+26)%s.length],d=i%2?1:-1;
    const [x,h,z]=side(p,d*(180+rng()*107),42+rng()*96);
    if(t.inside(i*43+26) || !clear(x,z,160))continue;
    const u=new T.Group();scene.add(u);u.position.set(x,h,z);
    if(ocean){
      const school=new Batch(u);
      for(let j=0;j<6;j++){
        const v=Math.sin(j*4)*23,f=j*27,c=j%2?0xff9e57:0x5ce7fb;
        school.orb(f,v,f,19,9,7,c,0,0,school.lit);
        school.box(f-19,v,f,9,19,4,c,0,0,school.lit);
        school.orb(f+12,v+3,f+5,2,2,2,0x1c2235);
      }
      school.finish();u.rotation.y=yaw(p);
      spin.push(time=>{u.position.y=(id==='tide'?Math.min(-121,h):h)+21*Math.sin(time+i);u.position.x=x+85*Math.cos(time*.5+i)});
    }else if(sky || id==='flux'){
      u.rotation.y=yaw(p);
      const c=glow(i%3?t.accent:t.trim);
      mesh(u,new T.TorusGeometry(72,4,6,40),c);
      for(let j=0;j<4;j++)mesh(u,new T.BoxGeometry(11,161,8),j%2?c:glow(0xffde81)).rotation.z=j*Math.PI/4;
      spin.push(time=>u.rotation.z=time*(.6+.3*t.stage));
    }else if(city){
      const signboard=mesh(u,new T.PlaneGeometry(181,59),sign(['NIGHT SHIFT','METRO','24H','PIXEL PARK'][i%4],'#40183e',i%2?'#ff86ea':'#7effff'));
      signboard.rotation.y=yaw(p)+d*.74;
    }else if(keep){
      const m=glow(0x191027);
      for(const side of [-1,1]){
        const wing=mesh(u,new T.ConeGeometry(11,34,4),m);
        wing.position.x=side*15;wing.rotation.z=side*1.3;
      }
      spin.push(time=>{
        u.position.y=h+53*Math.sin(time+i);u.position.x=x+165*Math.sin(.74*time+i);
        u.scale.y=.65+Math.sin(time*13)*.45;
      });
    }
  }
  if(city)railway(scene,b,t,live);
  if(ocean){
    const flood=mesh(scene,new T.PlaneGeometry(13500,13500),new T.MeshBasicMaterial({
      color:0x24cff8,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide}));
    flood.position.set(3072,-310,3072);flood.rotation.x=-Math.PI/2;
    live.push(()=>flood.position.y=id==='tide'?-42:-295+t.stage*74);
    const p=s[t.anchor(4.2)];
    const wreck=new T.Group();scene.add(wreck);wreck.position.set(...side(p,t.mirror?-345:345,-24));wreck.rotation.set(.26,yaw(p),-.21);
    const wood=solid(0x844437);
    mesh(wreck,new T.CylinderGeometry(114,64,96,12),wood).scale.z=1.72;
    for(let j=-1;j<=1;j++){
      mesh(wreck,new T.BoxGeometry(6,282,6),wood).position.set(0,156,j*84);
      mesh(wreck,new T.BoxGeometry(133,132,6),solid(0xf3cb95)).position.set(0,201,j*84);
    }
    const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,6,5),glow(0x81dcf0),860);
    scene.add(bubbles);bubbles.frustumCulled=false;
    const m=new T.Object3D();
    spin.push(time=>{
      for(let i=0;i<860;i++){
        const p=s[i*19%s.length];
        m.position.set(...side(p,(i%2?1:-1)*(106+45*Math.cos(i*8)),(i*51+time*33)%261-34));
        m.scale.setScalar(1.4+Math.cos(i));m.updateMatrix();bubbles.setMatrixAt(i,m.matrix);
      }
      bubbles.instanceMatrix.needsUpdate=true;
    });
  }
}

function railway(scene,b,t,live){
  const p=t.samples[t.anchor(10)],a=yaw(p),train=new T.Group(),cars=new Batch(train);
  scene.add(train);train.rotation.y=a;
  for(const d of [-1,1])b.box(...side(p,0,.48,d*9),716,1,3,0xb5d6ff,a,0,b.lit);
  for(let i=-2;i<=2;i++){
    const x=i*84;
    cars.box(x,14,0,81,26,25,0xe92f69);
    cars.box(x,27,0,81,3,26,0xffb64a);
    for(let j=-2;j<=2;j++)cars.box(x+15*j,17,0,11,9,26,0xffffc9,0,0,cars.lit);
    for(const d of [-1,1])cars.box(x+27*d,4,0,17,7,27,0x1c2243);
  }
  cars.finish();
  live.push(time=>train.position.set(...side(p,t.trainOffset(time),0)));
}
