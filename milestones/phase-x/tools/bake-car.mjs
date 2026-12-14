// Offline art tool only. Run with three and pngjs installed, from repository root.
// Flat-shaded orthographic views; reserved palette entries carry paint masks.
import * as T from 'three';
import { PNG } from 'pngjs';
import { writeFileSync } from 'node:fs';

const W = 96, H = 52, count = 40;
const image = new PNG({ width: W * count, height: H });
const model = new T.Group();
const paint = -1, stripe = -2, lamp = -3;
const black = 0x151827, rubber = 0x20222c, glass = 0x253756, steel = 0xb0c1d4;
function part(geometry, color, x=0, y=0, z=0) {
  const m = new T.Mesh(geometry);
  m.position.set(x,y,z);
  m.userData.color = color;
  model.add(m);
  return m;
}
function box(x,y,z,w,h,l,color) {
  return part(new T.BoxGeometry(w,h,l),color,x,y,z);
}
// Each cross-section specifies longitudinal position, half-width and height.
function shell(rows,base,color) {
  const vertices = [], indices = [];
  for(const [z,w,h] of rows) {
    const i=vertices.length/3;
    vertices.push(-w,base,z, -w,h-0.11,z, -w+0.13,h,z, w-0.13,h,z, w,h-0.11,z, w,base,z);
    if(i) for(let j=i;j<i+5;j++) indices.push(j-6,j,j+1,j-6,j+1,j-5);
  }
  for(const i of [0,vertices.length/3-6]) for(let j=1;j<5;j++) indices.push(i,i+j,i+j+1);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  part(geo,color);
}
shell([[-2.06,.87,.56],[-1.53,1.03,.78],[-.96,1.01,.84],[.6,1,.82],[1.39,1.06,.93],[1.98,.98,.87]],.21,paint);
shell([[-1.04,.88,.83],[-.38,.72,1.27],[.46,.73,1.29],[1.38,.92,.92]],.79,glass);
shell([[-.41,.71,1.28],[.03,.74,1.34],[.47,.73,1.31]],1.22,paint);
box(0,1.344,.04,.28,.018,.64,stripe);
box(0,.72,-1.55,.29,.025,.99,stripe).rotation.x=-.225;
box(0,.91,1.65,.29,.025,.64,stripe).rotation.x=.09;
box(0,.745,1.989,1.82,.21,.04,black);
box(0,.44,2,1.83,.24,.09,paint);
box(0,.265,2.04,1.73,.17,.11,black);
box(0,.53,2.057,.47,.15,.02,0xffdfa2);
box(0,.36,-2.06,1.12,.23,.08,black);
box(0,.18,-2.05,1.96,.07,.24,black);
box(0,.19,-2.16,1.94,.04,.04,stripe);
box(0,1.14,1.91,2.12,.075,.29,black);
box(0,1.17,2.06,2.08,.042,.025,stripe);
for(let j=-2;j<=2;j++) box(j*.17,.25,2.102,.036,.17,.05,0x43495b);
for(const s of [-1,1]){
  box(s*.61,.985,1.88,.062,.35,.12,black);
  box(s*1.04,1.13,1.92,.05,.18,.38,paint);
  box(s*.97,.22,0,.13,.13,2.9,black);
  box(s*1.018,.32,0,.055,.072,2.9,stripe);
  box(s*.76,.55,-2.074,.38,.14,.054,0xfaffff);
  box(s*.77,.39,-2.092,.33,.11,.04,black);
  box(s*.95,.98,-.64,.28,.115,.18,paint);
  box(s*.96,.99,-.539,.24,.079,.04,black);
  box(s*.81,1.055,.61,.052,.51,.14,paint).rotation.z=s*.34;
  box(s*.82,1.06,-.68,.055,.6,.06,paint).rotation.x=.93;
  box(s*.69,1.11,.93,.075,.06,1.03,paint).rotation.x=.39;
  box(s*.32,1.04,1.109,.23,.041,.037,0x6ca2ba);
  for(const z of [-1.34,1.32]){
    function disc(x,r,w,c){
      part(new T.CylinderGeometry(r,r,w,20),c,s*x,.37,z).rotation.z=Math.PI/2;
    }
    disc(.92,.38,.33,rubber);
    disc(1.091,.272,.026,steel);
    disc(1.109,.23,.025,black);
    for(let j=0;j<4;j++)box(s*1.128,.37,z,.02,.457,.038,steel).rotation.x=j*Math.PI/4;
    disc(1.14,.08,.03,stripe);
  }
  for(const x of [.5,.77]){
    part(new T.CylinderGeometry(.099,.099,.04,12),lamp,s*x,.749,2.025).rotation.x=Math.PI/2;
    box(s*x,.765,2.05,.09,.038,.01,0xffab85);
  }
  for(const [r,z,c] of [[.09,2.12,steel],[.055,2.15,black]])
    part(new T.CylinderGeometry(r,r,.12,14),c,s*.65,.285,z).rotation.x=Math.PI/2;
}
const light=new T.Vector3(-.5,1,.3).normalize();
for(let f=0;f<count;f++){
  const depth=new Float32Array(W*H).fill(-Infinity);
  model.rotation.set(.309,-2*Math.PI*f/count,0);
  model.updateMatrixWorld();
  for(const mesh of model.children){
    const geo=mesh.geometry, pos=geo.attributes.position;
    const points=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld));
    for(let i=0;i<geo.index.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>points[geo.index.getX(i+j)]);
      const normal=T.Triangle.getNormal(a,b,c,new T.Vector3());
      if(normal.z<0)normal.negate();
      if(normal.z<.00001)continue;
      const k=.64+.53*normal.dot(light);
      const color=mesh.userData.color;
      const rgb=color<0?[255+color,0,Math.round(k*200)]:[16,8,0].map(n=>Math.min(255,Math.round(((color>>n)&255)*k)));
      const tri=new T.Triangle(a,b,c);
      const pt=new T.Vector3();
      const xx=p=>48+p.x*20, yy=p=>38-p.y*20;
      for(let y=Math.max(0,Math.floor(Math.min(yy(a),yy(b),yy(c))));y<=Math.min(H-1,Math.max(yy(a),yy(b),yy(c)));y++)
      for(let x=Math.max(0,Math.floor(Math.min(xx(a),xx(b),xx(c))));x<=Math.min(W-1,Math.max(xx(a),xx(b),xx(c)));x++){
        pt.set((x+.5-48)/20,(38-y-.5)/20,0);
        pt.z=normal.dot(a.clone().sub(pt))/normal.z;
        if(pt.z<=depth[y*W+x]||!tri.containsPoint(pt))continue;
        depth[y*W+x]=pt.z;
        image.data.set([...rgb,255],4*(y*image.width+f*W+x));
      }
    }
  }
}
writeFileSync('assets/gt.png',PNG.sync.write(image));
