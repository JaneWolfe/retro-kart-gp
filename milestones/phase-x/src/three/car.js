import {T, Batch, canvasTexture, mesh} from './geometry.js';
import {PAINTS} from '../game/data.js';

const paint=-1, stripe=-2, lamp=-3;
function sculpt(model,materials,steelMat){
  const black = 0x151827, glass = 0x253756, steel = 0xb0c1d4;
  function part(geometry,color,x=0,y=0,z=0){
    if(!geometry.attributes.normal)geometry.computeVertexNormals();
    const m = new T.Mesh(geometry,materials.get(color) || steelMat);
    m.position.set(x,y,z);
    m.userData.color=color;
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
    part(geo.toNonIndexed(),color);
  }
  shell([[-2.06,.87,.56],[-1.53,1.03,.78],[-.96,1.01,.84],[.6,1,.82],[1.39,1.06,.93],[1.98,.98,.87]],.21,paint);
  shell([[-1.04,.88,.83],[-.38,.72,1.27],[.46,.73,1.29],[1.38,.92,.92]],.79,glass);
  shell([[-.41,.71,1.28],[.03,.74,1.34],[.47,.73,1.31]],1.22,paint);
  box(0,1.32,-.19,.29,.019,.45,stripe).rotation.x=-.133;
  box(0,1.336,.25,.29,.019,.45,stripe).rotation.x=.068;
  box(0,.68,-1.795,.29,.019,.58,stripe).rotation.x=-.394;
  box(0,.814,-1.285,.29,.019,.50,stripe).rotation.x=-.105;
  box(0,.91,1.65,.29,.025,.64,stripe).rotation.x=.09;
  box(0,.745,1.989,1.82,.21,.04,black);
  box(0,.44,2,1.83,.24,.09,paint);
  box(0,.265,2.04,1.73,.17,.11,black);
  box(0,.53,2.057,.47,.15,.02,0xffdfa2);
  box(0,.36,-2.06,1.12,.23,.08,black);
  for(let i=-4;i<=4;i++) box(i*.115,.36,-2.109,.017,.18,.02,0x454b61);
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
    box(s*.688,.504,-2.07,.44,.165,.067,black);
    box(s*.69,.516,-2.109,.386,.079,.035,0xfaffff);
    box(s*.85,.49,-2.122,.048,.119,.023,0xb3faff);
    box(s*.48,.781,-1.46,.24,.03,.21,black).rotation.x=-.15;
    box(s*.77,.39,-2.092,.33,.11,.04,black);
    box(s*.95,.98,-.64,.28,.115,.18,paint);
    box(s*.96,.99,-.539,.24,.079,.04,black);
    const pillar=new T.BoxGeometry(.052,.51,.14);
    pillar.rotateZ(s*.34);
    part(pillar,paint,s*.81,1.055,.61);
    box(s*.82,1.06,-.68,.055,.6,.06,paint).rotation.x=.93;
    box(s*.69,1.11,.93,.075,.06,1.03,paint).rotation.x=.39;
    box(s*.32,1.04,1.109,.23,.041,.037,0x6ca2ba);
    for(const x of [.49,.78]){
      part(new T.CylinderGeometry(.114,.114,.04,12),lamp,s*x,.749,2.025).rotation.x=Math.PI/2;
      box(s*x,.765,2.05,.09,.038,.01,0xffab85);
    }
    for(const [r,z,c] of [[.09,2.12,steel],[.055,2.15,black]])
      part(new T.CylinderGeometry(r,r,.12,14),c,s*.65,.285,z).rotation.x=Math.PI/2;
  }
}

export class Car {
  constructor(parent,ghost=false,envMap=null){
    this.root=new T.Group();
    this.body=new T.Group();
    this.root.add(this.body);
    parent.add(this.root);
    this.root.scale.setScalar(9.6);
    const glossy=(color,shininess=48)=>new T.MeshPhongMaterial({color,shininess,specular:0x444455,side:T.DoubleSide,vertexColors:true});
    this.paint=glossy(0xffffff,65);
    this.stripe=glossy(0xffffff);
    this.lamp=new T.MeshBasicMaterial({color:0xff2439});
    const glass=glossy(0x213859,100);
    Object.assign(glass,{envMap,combine:T.MixOperation,reflectivity:.32});
    Object.assign(this.paint,{envMap,combine:T.MixOperation,reflectivity:.075});
    glass.specular.setHex(0xbfdfff);
    const materials=new Map([[paint,this.paint],[stripe,this.stripe],[lamp,this.lamp],[0x253756,glass]]);
    const base=glossy(0xffffff);
    const model=new T.Group(), batch=new Batch(this.body,1e5);
    sculpt(model,materials,base);
    // Keep car pieces in one cell, even across the centre of the axle.
    for(const m of model.children){
      const p=m.position;
      batch.add(m.geometry,p.x+5,p.y,p.z+5,1,1,1,materials.has(m.userData.color)?0xffffff:m.userData.color,
        m.rotation.y,m.rotation.x,m.material);
      m.geometry.dispose();
    }
    batch.finish();
    for(const m of this.body.children) m.position.set(-5,0,-5);
    this.wheels=[];
    for(const side of [-1,1]) for(const front of [true,false]){
      const pivot=new T.Group(),wheel=new T.Group();
      this.root.add(pivot);
      pivot.position.set(.96*side,.378,front?-1.34:1.32);
      pivot.add(wheel);
      const b=new Batch(wheel,1e5);
      function ring(radius,width,x,color){
        const g=new T.CylinderGeometry(radius,radius,width,24);
        g.rotateZ(Math.PI/2);
        b.add(g,1+x*side,1,1,1,1,1,color);
      }
      ring(.385,.37,0,0x171924);
      ring(.278,.026,.19,0xcdd7ec);
      ring(.234,.027,.2,0x192036);
      for(let j=0;j<5;j++)b.box(1+.22*side,1,1,.024,.466,.035,0xe6eaff,0,j*Math.PI/5);
      ring(.075,.03,.24,0xfdb82d);
      b.finish();
      for(const m of wheel.children)m.position.set(-1,-1,-1);
      this.wheels.push({pivot,wheel,front,side});
    }
    const plate=canvasTexture(128,40,(g,w,h)=>{
      g.fillStyle='#fff8dd';g.fillRect(0,0,w,h);
      g.fillStyle='#152343';g.font='900 33px Arial';g.textAlign='center';g.fillText('GP  3D',64,32);
    });
    mesh(this.body,new T.PlaneGeometry(.53,.158),new T.MeshBasicMaterial({map:plate})).position.set(0,.528,2.072);
    this.fire=new T.Group();
    this.body.add(this.fire);
    for(const side of [-1,1]){
      const plume=mesh(this.fire,new T.ConeGeometry(.115,.82,12),new T.MeshBasicMaterial({color:0x55eeff}));
      plume.position.set(.65*side,.29,2.55);
      plume.rotation.x=Math.PI/2;
    }
    this.bubble=mesh(this.root,new T.SphereGeometry(2.55,22,14),new T.MeshPhongMaterial({color:0x66eaff,transparent:true,opacity:.28,depthWrite:false}));
    this.bubble.position.y=.6;
    this.shadow=mesh(this.root,new T.PlaneGeometry(3.6,5.3),new T.MeshBasicMaterial({
      map:canvasTexture(64,64,g=>{
        const grad=g.createRadialGradient(32,32,9,32,32,32);
        grad.addColorStop(0,'#151425cc');grad.addColorStop(1,'#15142500');
        g.fillStyle=grad;g.fillRect(0,0,64,64);
      }), transparent:true,depthWrite:false}));
    this.shadow.rotation.x=-Math.PI/2;
    this.body.traverse(o=>{if(o.isMesh)o.castShadow=!ghost});
    if(ghost)this.root.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.36;o.material.depthWrite=false}});
    this.fire.visible=this.bubble.visible=false;
  }

  livery(racer,prefs){
    const scheme=PAINTS[prefs.paint[racer.id]] || PAINTS[0];
    this.paint.color.set(scheme.body||racer.colors.body);
    this.stripe.color.set(scheme.accent||racer.colors.accent);
  }

  drive(k,track,prefs,t){
    this.livery(k.racer,prefs);
    const lift=k.z+k.zOff;
    const road=track.samples[k.sampleIdx];
    const h=track.elevationAt(k.x,k.y);
    this.root.position.set(k.x,h+lift+.6,k.y);
    this.root.rotation.set(road?.grade||0,-k.heading-Math.PI/2+(k.spinAngle||0),road?.bank||0,'YXZ');
    this.shadow.position.y=.018-lift/9.6;
    this.shadow.material.opacity=1/(1+lift*.05);
    const roll=prefs.reducedMotion?0:k.roll||0;
    const pitch=prefs.reducedMotion?0:k.pitch||0;
    this.body.rotation.set(pitch*.055+(k.vz||0)*.0006,0,roll*.06);
    this.body.position.y=prefs.reducedMotion?0:-.09*Math.sin((k.landT||0)*15);
    this.lamp.color.setHex(k.braking?0xff9671:0xf51a37);
    this.bubble.visible=!!k.shield;
    this.fire.visible=k.boostT>0;
    for(const w of this.wheels){
      w.pivot.rotation.y=w.front?-(k.steering||0)*.37:0;
      w.wheel.rotation.x=-(k.distance||0)/3.7;
      const bump=k.surface===2 && !prefs.reducedMotion ? .034*Math.sin(t*70+w.side):0;
      w.pivot.position.y=.38+bump;
    }
  }
}
