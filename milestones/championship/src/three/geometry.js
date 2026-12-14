import * as T from '../../vendor/three/three.module.js';

export { T };
export function canvasTexture(w,h,draw) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  return map;
}

export function mesh(parent,geo,material) {
  const m=new T.Mesh(geo,material);
  parent.add(m);
  m.receiveShadow=true;
  return m;
}

export function dispose(group) {
  const resources=new Set();
  group.traverse(o=>{
    if(o.isInstancedMesh)resources.add(o);
    if(o.shadow)resources.add(o.shadow);
    if(o.geometry)resources.add(o.geometry);
    if(o.material){
      resources.add(o.material);
      if(o.material.map) resources.add(o.material.map);
      if(o.material.envMap)resources.add(o.material.envMap);
    }
  });
  for(const r of resources)r.dispose();
  group.removeFromParent();
}

// Combine nearby static props by material. Each tile can be culled independently.
export class Batch {
  constructor(parent, size=680){
    this.parent=parent;
    this.size=size;
    this.groups=new Map();
    this.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    this.lit=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    this.tmp=new T.Object3D();
    this.normal=new T.Matrix3();
    this.vector=new T.Vector3();
    this.color=new T.Color();
    this.cube=new T.BoxGeometry();
    this.ball=new T.SphereGeometry(1,10,7);
    this.cone=new T.ConeGeometry(1,1,10);
    this.tube=new T.CylinderGeometry(1,1,1,10);
  }
  add(geometry,x,y,z,w,h,d,color,angle=0,tilt=0,mat=this.material){
    const key=mat.id+':'+Math.floor(x/this.size)+':'+Math.floor(z/this.size);
    if(!this.groups.has(key))this.groups.set(key,{mat,positions:[],normals:[],colors:[],indices:[],uv:[]});
    const out=this.groups.get(key), t=this.tmp;
    t.position.set(x,y,z);
    t.rotation.set(tilt,angle,0,'YXZ');
    t.scale.set(w,h,d);
    t.updateMatrix();
    const normal=this.normal.getNormalMatrix(t.matrix);
    const v=this.vector, c=this.color.set(color);
    const {position,normal:n,uv}=geometry.attributes;
    const start=out.positions.length/3;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(t.matrix);
      out.positions.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();
      out.normals.push(v.x,v.y,v.z);
      out.colors.push(c.r,c.g,c.b);
      if(uv && mat.map)out.uv.push(uv.getX(i),uv.getY(i));
    }
    for(let i=0;i<(geometry.index?.count ?? position.count);i++)out.indices.push(start+(geometry.index?.getX(i)??i));
  }
  box(...args){this.add(this.cube,...args)}
  orb(...args){this.add(this.ball,...args)}
  peak(...args){this.add(this.cone,...args)}
  finish(){
    for(const g of this.groups.values()){
      const geo=new T.BufferGeometry();
      for(const [name,arr] of [['position',g.positions],['normal',g.normals],['color',g.colors],['uv',g.uv]]){
        if(arr.length)geo.setAttribute(name,new T.Float32BufferAttribute(arr,name==='uv'?2:3));
      }
      geo.setIndex(g.indices);
      const o=mesh(this.parent,geo,g.mat);
      o.castShadow=g.mat!==this.lit;
    }
    this.groups.clear();
  }
}
