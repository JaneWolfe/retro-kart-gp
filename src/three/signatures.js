import {T,Batch,mesh,canvasTexture} from './geometry.js';

const lateral=(p,d)=>[p.x-p.dy*d,p.y+p.dx*d];
const angle=p=>-Math.atan2(p.dy,p.dx);

export function signatures(scene,b,track){
  const {id,anchor,samples,clearSite,lake}=track;
  const updates=[];
  const lit=0xffdf72;
  if(id==='sakura'){
    for(let i=26;i<anchor(2);i+=19){
      const p=samples[i],a=angle(p),h=(p.elevation||0)+96;
      for(const d of [-1,1]){
        const [x,z]=lateral(p,d*105);
        if(clearSite(x,z,11)){
          b.add(b.tube,x,h/2,z,6,h+15,6,0xbc291d);
          b.add(b.tube,x,15,z,8,32,8,0x25223a);
        }
        const [u,v]=lateral(p,d*66);
        b.orb(u,h-23,v,6,10,6,0xff835c,0,0,b.lit);
      }
      b.box(p.x,h,p.y,12,10,267,0xcc3120,a);
      b.box(p.x,h+8,p.y,16,6,280,0x313141,a);
      b.box(p.x,h-11,p.y,9,6,232,0x841528,a);
    }
  }else if(id==='wind'){
    for(let i=24;i<anchor(5);i+=41){
      const p=samples[i],[x,z]=lateral(p,track.mirror?-238:238);
      if(!clearSite(x,z,94))continue;
      const y=(p.elevation||0)+138;
      b.add(b.tube,x,y/2,z,6,y,6,0xf0f2ef);
      const turbine=new T.Group();
      scene.add(turbine);
      turbine.position.set(x,y,z);
      turbine.rotation.y=angle(p)+.62;
      const rotor=new T.Group();
      turbine.add(rotor);
      const blade=new T.MeshLambertMaterial({color:0xfffaf2});
      for(let j=0;j<3;j++){
        const arm=mesh(rotor,new T.ConeGeometry(6,83,6).translate(0,41,0),blade);
        arm.rotation.z=j*2*Math.PI/3;
      }
      b.orb(x,y,z,11,11,11,0xf04237);
      updates.push(t=>{rotor.rotation.z=t*1.13+i});
    }
  }else if(id==='forge'){
    for(let i=20;i<anchor(8);i+=17){
      const p=samples[i],a=angle(p),h=(p.elevation||0)+98;
      for(const side of [-1,1]){
        const [x,z]=lateral(p,side*194);
        if(!clearSite(x,z,44))continue;
        b.add(b.tube,x,h*.77,z,35,h*1.55,35,0x432831);
        for(let j=1;j<6;j++)b.add(b.tube,x,j*h*.306,z,37,6,37,0xff8016,0,0,b.lit);
        b.orb(x,h*1.56,z,29,8,29,0xffb529,0,0,b.lit);
      }
      b.box(p.x,h,p.y,18,14,416,0x492b3e,a);
      b.box(p.x,h-7,p.y,11,4,416,0xff5f1b,a,0,b.lit);
    }
  }else if(id==='orbit'){
    for(let i=32;i<anchor(3);i+=12){
      const p=samples[i],h=(p.elevation||0)+24;
      const arc=new T.TorusGeometry(112,3,7,44,Math.PI);
      b.add(arc,p.x,h-22,p.y,1,1,1,i%24===8?0x47fff6:0xfd78d8,angle(p)+Math.PI/2,0,b.lit);
    }
    const planet=mesh(scene,new T.SphereGeometry(295,40,24),new T.MeshPhongMaterial({color:0xbca3f4}));
    planet.position.set(track.mirror?-530:4626,890,2780);
    const rings=mesh(planet,new T.RingGeometry(362,522,72),new T.MeshBasicMaterial({color:0xffcbb4,side:T.DoubleSide}));
    rings.rotation.set(1.15,.29,.51);
  }
  if(id==='sunset'){
    // Terraced vine rows and a clock tower at the village square.
    for(let i=anchor(2);i<anchor(4);i+=3)for(let n=0;n<5;n++){
      const p=samples[i], [x,z]=lateral(p,146+n*31);
      if(!clearSite(x,z,20))continue;
      const h=(p.elevation||0)+n*6;
      b.box(x,h/2,z,34,h+5,29,0x98bd43,angle(p));
      b.box(x,h+7,z,2,13,2,0x774335,angle(p));
      b.box(x,h+11,z,32,8,11,n%2?0x398743:0x5ca939,angle(p));
      b.orb(x,h+8,z-5,2.2,3,2,0x57356e);
    }
    const fall=samples[anchor(4)-22], [fx,fz]=lateral(fall,-240);
    if(clearSite(fx,fz,135)){
      b.orb(fx,24,fz,116,171,115,0x637967);
      const map=canvasTexture(128,128,g=>{
        g.fillStyle='#50cde6';g.fillRect(0,0,128,128);
        for(let i=0;i<72;i++){
          g.fillStyle=i%2?'#d0fcff97':'#f3fffd67';
          g.fillRect((i*43)%128,i*73%128,3,42);
        }
      });
      const cascade=mesh(scene,new T.PlaneGeometry(99,161),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
      const [x,z]=lateral(fall,-125);
      cascade.position.set(x,87,z);
      cascade.rotation.y=angle(fall);
      for(let i=-5;i<=5;i++)b.orb(x+fall.dx*i*10,11,z+fall.dy*i*10,13,10,11,0xd3fbff);
      updates.push(t=>{map.offset.y=t*.78});
    }
    const [x,z]=lateral(samples[36],-191);
    if(clearSite(x,z,56)){
      b.box(x,59,z,51,121,51,0xffe8ac);
      b.box(x,117,z,62,7,62,0xbc6335);
      b.peak(x,145,z,43,55,43,0xc64231);
      for(const d of [-1,1]){
        b.orb(x+d*26,89,z,2,18,18,0xfffdde);
        b.box(x+d*29,95,z,3,13,2,0x24264d);
        b.box(x+d*29,89,z+4,3,2,10,0x24264d);
      }
    }
  }
  if(id==='powder'){
    const p=samples[anchor(3)],h=(p.elevation||0)+176;
    const [ax,az]=lateral(p,-336),[bx,bz]=lateral(p,336);
    for(const [x,z] of [[ax,az],[bx,bz]])if(clearSite(x,z,21)){
      b.box(x,h/2,z,9,h,9,0x596176);
      b.box(x,h,z,36,6,7,0x5a729a,angle(p));
    }
    b.box(p.x,h,p.y,2,2,672,0x313643,angle(p));
    for(let j=0;j<5;j++){
      const car=new T.Group(),cab=new Batch(car,100);
      cab.box(18,14,17,33,26,27,j%2?0xf92e32:0xffb91b);
      cab.box(18,19,17,34,12,28,0x18416a);
      cab.box(18,36,17,2,19,2,0x494459);
      cab.finish();
      scene.add(car);
      updates.push(t=>{
        const f=(j*.2+t*.051)%1;
        car.position.set(ax+(bx-ax)*f-18,h-45,az+(bz-az)*f-17);
      });
    }
  }
  if(id==='coast'){
    for(let j=-4;j<=4;j++){
      const x=lake.x+j*94,z=lake.y+92;
      b.box(x,1,z+86,16,6,185,0x995132);
      b.orb(x+32,3,z,16,10,42,0xfcfff7);
      b.box(x+32,43,z,2,85,2,0x454c6c);
      for(let i=0;i<12;i++)b.box(x+32,18+i*5,z+15-i,2,5,30-i*2,j%2?0xff6453:0xcff8ff);
    }
    for(let i=26;i<anchor(2);i+=4){
      const p=samples[i],d=track.mirror?-1:1;
      const [x,z]=lateral(p,d*156);
      if(!clearSite(x,z,38))continue;
      b.box(x,1,z,47,4,53,0xeca779,angle(p));
      b.box(x,16,z,2,32,2,0x274155);
      b.peak(x,34,z,21,10,21,i%8===2?0xff6455:0xfffbce);
    }
  }
  if(id==='canyon'){
    for(const i of [anchor(4),track.jumpIdx+8]){
      const p=samples[i],h=(p.elevation||0)+114;
      for(const side of [-1,1]){
        const [x,z]=lateral(p,158*side);
        if(!clearSite(x,z,66))continue;
        for(let j=0;j<6;j++)b.add(b.tube,x,(j+.45)*h/6,z,59-3*j,h/5,52, j%2?0xc65732:0xe17d40);
      }
      for(let j=-7;j<=7;j++){
        const [x,z]=lateral(p,21*j);
        b.box(x,h+34-j*j*.67,z,55,32+Math.abs(j)*2,28,j%2?0xc65732:0xe17d40,angle(p));
      }
    }
    for(let i=track.tunnels[0].a;i<track.tunnels[0].b;i+=9){
      const p=samples[i];
      for(const d of [-63,63]){
        const [x,z]=lateral(p,d);
        b.box(x,40,z,8,80,7,0x875238,angle(p));
      }
      b.box(p.x,80,p.y,12,10,139,0xab7152,angle(p));
      b.box(p.x,72,p.y,12,7,13,lit,0,0,b.lit);
    }
  }
  if(id==='island'){
    const x=track.mirror?-480:4530,z=2170;
    const rock=new T.CylinderGeometry(120,615,752,18);
    b.add(rock,x,362,z,1,1,1,0x69494e);
    b.add(b.tube,x,742,z,131,11,131,0xff5e2d,0,0,b.lit);
    for(let j=0;j<7;j++)b.orb(x+j*23,770+j*56,z,55+j*11,49,62+j*9,0x898083);
    for(let i=anchor(5);i<anchor(7);i+=5){
      const p=samples[i],h=(p.elevation||0)+147+19*Math.sin(i);
      for(const side of [-1,1]){
        const [x,z]=lateral(p,side*141);
        if(!clearSite(x,z,28))continue;
        b.add(b.tube,x,h*.5,z,11,h,11,0x785139);
        const [u,v]=lateral(p,side*(92+Math.sin(i*7)*18));
        b.orb(u,h,v,100,32,91,i%2?0x37814c:0x68ac3a);
      }
    }
  }
  if(id==='castle'){
    for(let i=22;i<track.bridge[0];i+=3)for(const side of [-1,1]){
      const p=samples[i],[x,z]=lateral(p,side*145);
      if(!clearSite(x,z,27))continue;
      b.box(x,29,z,36,61,18,0x8f869d,angle(p));
      b.box(x,64,z,14,12,20,0xdac2aa,angle(p));
      b.box(x,36,z,7,19,20,lit,angle(p),0,b.lit);
    }
    for(let i=anchor(11);i<anchor(13);i+=4){
      const p=samples[i], [x,z]=lateral(p,116);
      if(!clearSite(x,z,18))continue;
      b.box(x,(p.elevation||0)+12,z,5,27,5,0x464368);
      b.orb(x,(p.elevation||0)+28,z,5,7,5,lit,0,0,b.lit);
    }
  }
  if(id==='neon'){
    // Moving silhouettes behind the blue tunnel lining.
    const {a,b:end}=track.tunnels[0];
    for(let j=0;j<12;j++){
      const fish=mesh(scene,new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:j%2?0x124263:0x387aa1}));
      fish.scale.set(9,3,2);
      updates.push(t=>{
        const f=(j/12+t*.028)%1,idx=a+3+f*(end-a-6),i=Math.floor(idx);
        const p=samples[i],next=samples[i+1];
        const [x,z]=lateral(p,j%2?65:-65);
        fish.position.set(x+(next.x-p.x)*(idx-i),27+14*Math.sin(j+t),z+(next.y-p.y)*(idx-i));
        fish.rotation.y=angle(p);
      });
    }
  }
  return t=>{for(const update of updates)update(t)};
}

// A soft light skirt on bright lamps; no full-screen blur pass on mobile.
export function lampGlows(scene,track){
  const mat=new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    map:canvasTexture(64,64,g=>{
      const f=g.createRadialGradient(32,32,0,32,32,32);
      f.addColorStop(0,'#fff7db');f.addColorStop(.18,'#ffc76761');f.addColorStop(1,'#ffb15d00');
      g.fillStyle=f;g.fillRect(0,0,64,64);
    })});
  for(const d of track.decor.filter(o=>o.type==='lamp')){
    const sprite=new T.Sprite(mat);
    sprite.position.set(d.x,55,d.y);
    sprite.scale.setScalar(47);
    scene.add(sprite);
  }
}
