import {T} from './geometry.js';

// Reuse a folded leaf instead of stretching a sphere for each frond.
const frond=new T.BufferGeometry();
frond.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-1, -1,.35,-.25, 0,1,-.25, 1,.35,-.25,
  -.64,-.1,.56, 0,.48,.56, .64,-.1,.56, 0,-1,1,
],3));
frond.setIndex([0,1,2,0,2,3,1,4,2,2,4,5,2,5,3,3,5,6,4,7,5,5,7,6]);
frond.computeVertexNormals();
const trunk=new T.CylinderGeometry(1,1,1,6,1,true);
const coconut=new T.IcosahedronGeometry(1);

// Route-specific roadside silhouettes. All positions use the same ground plane
// as the collision map. Large structures are outside the driveable corridor.
export function vegetation(b,track,x,z,h){
  if(track.id==='canyon'){
    const c=0x488055;
    b.add(b.tube,x,h*.43,z,3,h,3,c);
    for(const s of [-1,1]){
      b.box(x+5*s,h*.45+s*4,z,12,4,5,c);
      b.add(b.tube,x+10*s,h*.55+s*4,z,2.6,h*.24,2.6,c);
      b.orb(x+10*s,h*.68+s*4,z,2.9,2.4,2.9,0xff6472);
    }
    return true;
  }
  if(track.id!=='coast' && track.id!=='island')return false;
  for(let j=0;j<6;j++)b.add(trunk,x+j*j*.22,(j+.45)*h*.167,z,3.7-j*.25,h*.195,3.7-j*.25,j%2?0xaa7043:0x925034);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4+x;
    b.add(frond,x+6+Math.sin(a)*h*.22,h,z+Math.cos(a)*h*.22,h*.11,h*.09,h*.27,
      j%2?0x28925a:0x72c12e,a,j%2 ? .35:-.14);
  }
  for(const s of [-1,1])b.add(coconut,x+6+s*3,h-5,z,3,4,3,0x80452e);
  return true;
}

function turret(b,x,z,h){
  b.add(b.tube,x,h/2-2,z,33,h+3,33,0x9896b1);
  b.add(b.tube,x,h-9,z,38,12,38,0xc9bdc0);
  b.peak(x,h+31,z,46,73,46,0x453570);
  b.box(x,h+75,z,2,33,2,0xffce63);
  b.box(x+14,h+84,z,26,13,1,0xe82b4c);
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4;
    for(let y=22;y<h-20;y+=33)b.box(x+32*Math.sin(a),y,z+32*Math.cos(a),7,16,4,0xffd676,a,0,b.lit);
  }
}

export function district(b,track,d,i){
  const {x,y:z}=d;
  if(track.id==='sakura'){
    for(let j=0;j<3;j++){
      const r=36-j*6;
      b.box(x,14+j*29,z,r*1.42,30,r*1.42,0xffecd1,-d.angle);
      b.box(x,18+j*29,z,r*1.45,9,r*1.45,0x96252f,-d.angle);
      b.peak(x,35+j*29,z,r*1.47,21,r*1.47,0x343451);
    }
  }else if(track.id==='forge'||track.id==='orbit'){
    for(let j=0;j<4;j++){
      b.box(x,15+j*30,z,56,30,46,0x39354e,-d.angle);
      b.box(x,26+j*30,z,57,4,47,track.trim,-d.angle,0,b.lit);
    }
  }else if(track.id==='castle'){
    turret(b,x,z,88+i%3*32);
  }else if(track.id==='coast'||track.id==='wind'){
    const count=i%3+3;
    for(let j=0;j<count;j++){
      b.box(x,8+j*21,z,52,23,43,[0xff9581,0xfde6ad,0xc4edfa][i%3],-d.angle);
      b.box(x,19+j*21,z,59,3,50,0xfffaf6,-d.angle);
      for(const s of [-1,1]){
        b.box(x-s*22*Math.sin(d.angle),11+j*21,z+s*22*Math.cos(d.angle),43,11,2,0x3f98b7,-d.angle);
        b.box(x-s*24*Math.sin(d.angle),6+j*21,z+s*24*Math.cos(d.angle),49,3,2,0xfffff0,-d.angle);
      }
    }
  }else if(track.id==='canyon'){
    b.box(x,16,z,52,36,44,0xb3653b,-d.angle);
    b.box(x,38,z,58,7,52,0x753438,-d.angle);
    b.box(x,41,z,51,14,41,0xeaa455,-d.angle);
    for(const s of [-1,1])b.box(x-s*23*Math.sin(d.angle),12,z+s*23*Math.cos(d.angle),39,17,3,0x553634,-d.angle);
  }else{
    b.add(b.tube,x,13,z,24,33,24,0xe5aa5a);
    b.peak(x,39,z,39,32,39,0x985334);
    b.peak(x,44,z,35,29,35,0xffc563);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      b.box(x+24*Math.sin(a),16,z+24*Math.cos(a),11,13,3,0x185c68,a);
    }
  }
}

export function landmarks(b,track){
  if(!['castle','canyon','coast','island'].includes(track.id))return;
  let count=0;
  for(let i=20;i<track.samples.length;i+=55){
    const s=track.samples[i];
    const side=i%2?1:-1;
    const x=s.x-s.dy*side*273,z=s.y+s.dx*side*273;
    if(!track.clearSite(x,z,140))continue;
    if(track.id==='castle'){
      b.box(x,38,z,160,82,28,0x8887a1);
      for(let j=-6;j<=6;j++)b.box(x+12*j,83,z,6,10,29,0xb7a6bb);
      for(const offset of [-76,76])turret(b,x+offset,z,143);
      turret(b,x,z-42,217);
    }else if(track.id==='canyon'){
      const h=132+92*Math.cos(i);
      for(let j=0;j<6;j++){
        const r=115-j*9;
        b.add(b.tube,x,h*(j+.4)/6,z,r,h/5.5,r,[0x883d2d,0xad4027,0xdb6534,0xe78849,0xb3442c,0xffb55e][j],.3*j);
      }
    }else if(track.id==='island'){
      b.orb(x,10,z,103,70,101,0x435753);
      for(const dir of [-1,1]){
        b.orb(x+dir*36,76,z,55,61,54,0x338947);
        vegetation(b,track,x+dir*40,z+41,157);
      }
    }else if(count%3===0){
      for(let j=0;j<7;j++)b.add(b.tube,x,10+j*23,z,36-j*2,24,36-j*2,j%2?0xe53643:0xfff7e0);
      b.add(b.tube,x,162,z,34,5,34,0x365076);
      b.add(b.tube,x,177,z,20,25,20,0xffefa4,0,0,b.lit);
      b.peak(x,201,z,32,26,32,0xce374c);
    }else{
      for(let j=-3;j<=3;j++){
        b.box(x+j*32,10,z,2,25,2,0xf5f4ea);
        b.peak(x+j*32,22,z,17,9,17,j%2?0xfa3955:0x2eaac9);
      }
    }
    count++;
  }
}
