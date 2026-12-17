import {followTwist} from './skyway.js';
import {T, Batch, canvasTexture, mesh} from './geometry.js';
import {PAINTS,RACERS} from '../game/data.js';

// cabin height, nose width, tail height, wing height, wheel spokes, lamp style
const designs=[
  [1.24,.88,.88,1.12,6,0], [1.04,.78,.82,0,5,1],
  [1.37,.97,1.02,1.32,8,2], [1.14,.95,.89,1.04,4,1],
  [1.30,.81,.92,1.19,7,2], [1.02,.84,.80,.92,8,0],
  [1.42,.98,1.04,0,6,1], [1.17,.91,.97,1.34,5,2],
];

const paint=-1, stripe=-2, lamp=-3;
const outlets=[[-.68,.68],[-.15,.15],[-.74,-.54,.54,.74],[-.57,.57],[-.72,-.52,.52,.72],[0],[-.67,.67],[-.25,0,.25]];
function sculpt(model,materials,steelMat,variant,kit){
  const [roof,nose,tail,stockWing,,style]=designs[variant];
  const wing=[stockWing,0,tail+.28,tail+.51][kit.spoiler||0];
  const livery=kit.livery||0;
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
    // A rounded shoulder with shared normals catches the sky along both fenders.
    const path=new T.CatmullRomCurve3(rows.map(([z,w,h])=>new T.Vector3(w,h,z)));
    const profile=path.getPoints((rows.length-1)*3);
    const count=14;
    for(const {x:w,y:h,z} of profile){
      const i=vertices.length/3;
      vertices.push(-w+.04,base,z);
      for(const d of [-1,1])for(let n=0;n<=5;n++){
        const a=(d===-1?n:5-n)*Math.PI/10;
        vertices.push(d*(w-.19+.19*Math.cos(a)),h-.17+.17*Math.sin(a),z);
      }
      vertices.push(w-.04,base,z);
      if(i)for(let j=i;j<i+count-1;j++)indices.push(j-count,j,j+1,j-count,j+1,j-count+1);
    }
    for(const i of [0,vertices.length/3-count]){
      const first=vertices.length/3;
      vertices.push(...vertices.slice(i*3,(i+count)*3));
      for(let j=1;j<count-1;j++)indices.push(first,first+j,first+j+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    part(geo,color);
  }
  shell([[-2.06,nose,.56],[-1.81,.98,.675],[-1.53,1.03,.78],[-.96,1.01,.84],
    [-.3,.958,.81],[.6,.98,.82],[1.15,1.045,tail+.025],[1.45,1.06,tail+.06],[1.98,.98,tail]],.21,paint);
  // Wraparound screen and open cockpit leave the helmet visible in chase view.
  shell([[-1.04,.88,.83],[-.46,.75,roof],[-.41,.74,roof-.01]],.79,glass);
  box(0,roof,-.44,1.46,.056,.07,black);
  box(0,.844,.23,1.53,.085,1.29,black);
  // Bucket seats, upholstered bolsters, dashboard and instrument binnacle.
  box(0,.97,-.36,1.36,.19,.19,black);
  for(const side of [-1,1]){
    box(side*.47,1.01,.29,.31,.27,.56,0x31334c);
    box(side*.43,1.08,.48,.11,.44,.24,stripe).rotation.x=.22;
    box(side*.715,.98,.12,.085,.16,.86,black);
    box(side*.58,1.05,-.25,.125,.078,.04,0xbcc2cd);
  }
  box(0,1.11,.54,.74,.51,.17,black).rotation.x=.21;
  box(0,1.34,.62,.42,.155,.16,0x30334e);
  for(const x of [-.17,0,.17]){
    part(new T.CylinderGeometry(.074,.074,.05,14),steel,x,1.12,-.278).rotation.x=Math.PI/2;
    part(new T.CylinderGeometry(.061,.061,.05,14),0x184669,x,1.12,-.267).rotation.x=Math.PI/2;
    box(x,1.14,-.237,.012,.055,.012,0xff9d40);
  }
  for(const x of outlets[variant]){
    const size=outlets[variant].length===1 ? .15:.098;
    for(const [r,z,c] of [[size,2.12,steel],[size*.76,2.135,black],[size*.53,2.14,0x352c3e]])
      part(new T.CylinderGeometry(r,r,.14,18),c,x,.294,z).rotation.x=Math.PI/2;
  }
  if(variant===2||variant===6){
    box(0,1.56,.04,1.56,.095,1.16,paint);
    box(0,1.615,.04,.28,.025,1.16,stripe);
    box(0,1.50,.6,1.6,.04,.09,black);
  }
  for(const x of [[0],[-.18,.18],[.36],[]][livery]){
    const width=livery===1 ? .12:.28;
    box(x,.688,-1.795,width,.021,.58,stripe).rotation.x=-.394;
    box(x,.82,-1.285,width,.021,.50,stripe).rotation.x=-.105;
    box(x,tail+.045,1.71,width,.025,.55,stripe).rotation.x=.112;
  }
  box(0,.745,1.989,1.82,.21,.04,black);
  box(0,.44,2,1.83,.24,.09,paint);
  box(0,.265,2.04,1.73,.17,.11,black);
  box(0,.53,2.057,.47,.15,.02,0xffdfa2);
  box(0,.36,-2.06,1.12,.23,.08,black);
  for(let i=-4;i<=4;i++) box(i*.115,.36,-2.109,.017,.18,.02,0x454b61);
  box(0,.18,-2.05,1.96,.07,.24,black);
  box(0,.19,-2.16,1.94,.04,.04,stripe);
  if(wing){
    box(0,wing,1.91,2.12,.066,.29,black);
    box(0,wing+.03,2.06,2.08,.042,.025,stripe);
  }else box(0,tail+.07,1.96,1.85,.09,.11,stripe);
  for(let j=-2;j<=2;j++) box(j*.17,.25,2.102,.036,.17,.05,0x43495b);
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      box(s*(.49+.115*j),.302,2.107,.039,.14,.14,steel).rotation.x=-.27;
      box(s*(.48+.116*j),.626,2.045,.083,.026,.026,stripe);
    }
    box(s*1.014,.441,.08,.036,.077,1.16,steel);
    box(s*1.052,.329,-.21,.06,.054,1.45,stripe);
    if(wing){
      box(s*.61,(wing+tail)/2,1.88,.062,wing-tail,.12,black);
      box(s*1.04,wing,1.92,.05,.15,.38,paint);
    }
    box(s*.82,.89,.17,.13,.14,1.48,paint);
    box(s*.86,.88,1.07,.19,.22,.6,paint);
    box(s*.975,.62,.27,.055,.05,.21,steel);
    box(s*.994,.57,.64,.025,.42,.018,black);
    for(const z of [-1.34,1.32]){
      const arch=new T.TorusGeometry(.429,.043,6,20,Math.PI);
      arch.rotateY(Math.PI/2);
      part(arch,paint,s*1.046,.389,z);
    }
    box(s*.97,.22,0,.13,.13,2.9,black);
    box(s*1.018,.32,0,.055,.072,2.9,stripe);
    box(s*.688,.504,-2.07,.44,.165,.067,black);
    box(s*.69,.516,-2.109,.386,.079,.035,0xfaffff);
    box(s*.85,.49,-2.122,.048,.119,.023,0xb3faff);
    box(s*.48,.781,-1.46,.24,.03,.21,black).rotation.x=-.15;
    box(s*.77,.39,-2.092,.33,.11,.04,black);
    box(s*.95,.98,-.64,.28,.115,.18,paint);
    box(s*.96,.99,-.539,.24,.079,.04,black);
    box(s*.74,(roof+.83)/2,-.73,.064,Math.hypot(roof-.83,.58),.077,paint).rotation.x=Math.atan2(.58,roof-.83);
    if(roof>1.33){
      box(s*.74,1.2,.53,.095,.74,.16,paint);
      box(s*.74,(1.56+roof)/2,-.44,.07,1.56-roof,.09,black);
    }
    for(let j=0;j<4;j++)box(s*.46,tail+.075,1.46+.078*j,.38,.015,.04,black).rotation.x=.1;
    if(style===1)box(s*.55,.75,2.027,.65,.104,.057,lamp);
    else if(style===2)for(let j=0;j<3;j++)box(s*(.43+.17*j),.75,2.027,.087,.17,.06,lamp);
    else for(const x of [.49,.78]){
      part(new T.CylinderGeometry(.114,.114,.04,12),lamp,s*x,.749,2.025).rotation.x=Math.PI/2;
      box(s*x,.765,2.05,.09,.038,.01,0xffab85);
    }
    // Shoulder crease, rocker vents, flared fender lips and diffuser.
    if(livery===2)for(let j=0;j<5;j++)box(s*1.027,.4+.058*j,.12-.08*j,.022,.061,.64,stripe);
    box(s*1.019,.716,-.26,.026,.021,1.38,stripe);
    for(let j=0;j<3;j++){
      box(s*1.012,.39+j*.061,-.665,.055,.034,.38,black);
      box(s*(.87-j*.113),.165,1.932,.043,.134,.34,black);
    }
    box(s*.7,.57,-2.135,.35,.03,.015,0xfbffff);
    box(s*.96,.99,-.51,.222,.068,.015,glass);
    part(new T.TorusGeometry(.404,.023,5,24,Math.PI).rotateY(Math.PI/2),black,s*1.072,.379,1.32);
  }
}

function driver(body,helmet){
  const pivot=new T.Group();
  pivot.position.set(0,.92,.16);
  body.add(pivot);
  const b=new Batch(pivot,100);
  const dark=0x18203a;
  b.orb(1,1.04,1,.37,.29,.25,dark);
  b.orb(1,1.36,1,.304,.31,.32,helmet);
  b.orb(1,1.36,.87,.318,.175,.25,dark);
  b.orb(1,1.41,.836,.32,.058,.25,0x4282aa);
  b.orb(1,1.36,1,.312,.072,.329,dark);
  b.orb(1,1.42,1,.078,.267,.309,0xffb723);
  for(const s of [-1,1]){
    b.orb(1+s*.284,1.08,.79,.119,.105,.294,helmet);
    b.orb(1+s*.24,1.12,.56,.095,.09,.09,dark);
  }
  b.finish();
  for(const o of pivot.children)o.position.setScalar(-1);
  return pivot;
}

export class Car {
  constructor(parent,ghost=false,envMap=null){
    this.root=new T.Group();
    this.body=new T.Group();
    this.root.add(this.body);
    parent.add(this.root);
    this.root.scale.setScalar(9.6);
    const glossy=(color,shininess=48)=>new T.MeshPhongMaterial({color,shininess,specular:0x444455,side:T.DoubleSide,vertexColors:true});
    this.kit={};
    this.paint=glossy(0xffffff,65);
    this.stripe=glossy(0xffffff);
    this.lamp=new T.MeshBasicMaterial({color:0xff2439});
    const glass=glossy(0x213859,100);
    Object.assign(glass,{envMap,combine:T.MixOperation,reflectivity:.43});
    Object.assign(this.paint,{envMap,combine:T.MixOperation,reflectivity:.18});
    glass.specular.setHex(0xbfdfff);
    const materials=new Map([[paint,this.paint],[stripe,this.stripe],[lamp,this.lamp],[0x253756,glass]]);
    const base=glossy(0xffffff);
    this.headlight=new T.MeshBasicMaterial({color:0xfffce8});
    materials.set(0xfaffff,this.headlight);
    this.materials=materials;
    this.base=base;
    this.ghost=ghost;
    this.buildBody(RACERS[0]);
    this.wheels=[];
    this.buildWheels();
    this.details();
    this.steeringWheel=new T.Group();
    this.body.add(this.steeringWheel);
    this.steeringWheel.position.set(0,1.111,-.19);
    this.steeringWheel.rotation.x=-.29;
    const rim=new T.MeshPhongMaterial({color:0x11131d,shininess:35});
    mesh(this.steeringWheel,new T.TorusGeometry(.242,.036,8,28),rim);
    mesh(this.steeringWheel,new T.CylinderGeometry(.071,.071,.055,12),rim).rotation.x=1.57;
    for(const a of [0,Math.PI,-Math.PI/2]){
      const spoke=mesh(this.steeringWheel,new T.BoxGeometry(.16,.042,.026),rim);
      spoke.rotation.z=a;
      spoke.position.set(.14*Math.cos(a),.14*Math.sin(a),0);
    }
    mesh(this.steeringWheel,new T.BoxGeometry(.05,.08,.08),new T.MeshBasicMaterial({color:0xffba44})).position.y=.24;
    if(ghost)this.steeringWheel.visible=false;
  }

  buildBody(racer){
    if(this.shell){
      this.driver.traverse(o=>o.material?.dispose());
      this.shell.traverse(o=>o.geometry?.dispose());
      this.shell.removeFromParent();
    }
    this.racer=racer;
    this.shell=new T.Group();
    this.body.add(this.shell);
    const {materials}=this;
    const model=new T.Group(), batch=new Batch(this.shell,1e5);
    sculpt(model,materials,this.base,RACERS.indexOf(racer),this.kit);
    // Keep car pieces in one cell, even across the centre of the axle.
    for(const m of model.children){
      const p=m.position;
      batch.add(m.geometry,p.x+5,p.y,p.z+5,1,1,1,materials.has(m.userData.color)?0xffffff:m.userData.color,
        m.rotation.y,m.rotation.x,m.material);
      m.geometry.dispose();
    }
    batch.finish();
    for(const m of this.shell.children) m.position.set(-5,0,-5);
    this.driver=driver(this.shell,racer.colors.helmet);
    this.shell.traverse(o=>{
      if(o.isMesh)o.castShadow=!this.ghost;
      if(o.material && this.ghost)Object.assign(o.material,{transparent:true,opacity:.36,depthWrite:false});
    });
  }

  buildWheels(){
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
      const alloy=[0xe6eaff,0xdeb361,0x3c4355,0xeae4dd][this.kit.wheels||0];
      ring(.382,.35,0,0x16171c);
      const wall=new T.TorusGeometry(.322,.066,8,28).rotateY(Math.PI/2);
      b.add(wall,1+.143*side,1,1,1,1,1,0x22242b);
      for(const x of [-.12,-.04,.04,.12])ring(.384,.009,x,0x070a0e);
      ring(.278,.026,.19,0xcdd7ec);
      ring(.234,.027,.2,0x192036);
      const spokes=[designs[RACERS.indexOf(this.racer)][4],10,4,7][this.kit.wheels||0];
      ring(.174,.02,.216,0x596070);
      ring(.13,.02,.225,0x323742);
      for(let j=0;j<spokes;j++)b.box(1+.22*side,1,1,.027,.49,.029,alloy,0,j*Math.PI/spokes);
      for(const offset of [-.09,.09])ring(.387,.027,offset,0x090c13);
      ring(.075,.03,.24,alloy);
      for(let j=0;j<5;j++)b.box(1+.257*side,1+.054*Math.cos(j*1.257),1+.054*Math.sin(j*1.257),.013,.017,.017,0x101625);
      b.finish();
      for(const m of wheel.children)m.position.set(-1,-1,-1);
      this.wheels.push({pivot,wheel,front,side});
    }
  }
  details(){
    const ghost=this.ghost;
    const plate=canvasTexture(128,40,(g,w,h)=>{
      g.fillStyle='#fff8dd';g.fillRect(0,0,w,h);
      g.fillStyle='#152343';g.font='900 33px Arial';g.textAlign='center';g.fillText('GP  3D',64,32);
    });
    mesh(this.body,new T.PlaneGeometry(.53,.158),new T.MeshBasicMaterial({map:plate})).position.set(0,.528,2.072);
    this.plate=plate;
    this.wings=new T.Group();
    this.body.add(this.wings);
    this.jets=new T.Group();
    this.body.add(this.jets);
    const neon=new T.MeshBasicMaterial({color:0x5effff});
    for(const d of [-1,1]){
      const fan=mesh(this.jets,new T.TorusGeometry(.335,.057,6,22),neon);
      fan.position.set(d*.78,.59,2.19);
      for(let i=0;i<3;i++)mesh(fan,new T.BoxGeometry(.095,.61,.07),this.stripe).rotation.z=i*Math.PI/3;
    }
    for(const side of [-1,1]){
      const wing=new T.BufferGeometry();
      wing.setAttribute('position',new T.Float32BufferAttribute([
        side*.7,1,-1,side*3.35,1.37,1.12,side*.7,1,1.28],3));
      wing.computeVertexNormals();
      mesh(this.wings,wing,this.stripe);
      const fin=mesh(this.wings,new T.BoxGeometry(.065,.37,.48),this.paint);
      fin.position.set(side*3.27,1.49,1.08);
      const spar=mesh(this.wings,new T.BoxGeometry(.1,.095,3.4),this.paint);
      spar.position.set(side*2,1.19,.068);spar.rotation.y=side*.897;
    }
    this.wave=mesh(this.root,new T.TorusGeometry(1,.023,6,48),new T.MeshBasicMaterial({
      color:0x45ffeb,transparent:true,depthWrite:false}));
    this.wave.rotation.x=-Math.PI/2;
    this.wave.position.y=.32;
    this.wave.visible=this.wings.visible=false;
    this.fire=new T.Group();
    this.body.add(this.fire);
    for(let i=0;i<4;i++){
      const plume=mesh(this.fire,new T.ConeGeometry(.115,.82,12),new T.MeshBasicMaterial({color:0x55eeff}));
      plume.position.set(0,.29,2.55);
      plume.rotation.x=Math.PI/2;
    }
    const glow=new T.SpriteMaterial({
      map:canvasTexture(64,64,g=>{
        const f=g.createRadialGradient(32,32,0,32,32,32);
        f.addColorStop(0,'#fff6c0');f.addColorStop(.25,'#ff431e99');f.addColorStop(1,'#ff192100');
        g.fillStyle=f;g.fillRect(0,0,64,64);
      }),transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    });
    this.glow=new T.Group();
    this.body.add(this.glow);
    for(const sign of [-1,1]){
      const sprite=new T.Sprite(glow);
      sprite.position.set(sign*.63,.75,2.155);
      sprite.scale.set(1.13,.74,1);
      this.glow.add(sprite);
    }
    this.glow.visible=false;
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
    const kit=prefs.kit?.[racer.id]||{};
    const number=kit.number??RACERS.indexOf(racer)+1;
    if(number!==this.number){
      this.number=number;
      const g=this.plate.image.getContext('2d');
      g.fillStyle='#fff8dd';g.fillRect(0,0,128,40);
      g.fillStyle='#172438';g.font='italic 900 34px Arial';g.textAlign='center';
      g.fillText('GP '+String(number).padStart(2,'0'),64,33);
      this.plate.needsUpdate=true;
    }
    if(this.racer!==racer||this.kit.spoiler!==kit.spoiler||this.kit.livery!==kit.livery||this.kit.wheels!==kit.wheels){
      this.kit={...kit};
      this.buildBody(racer);
      for(const {pivot} of this.wheels){
        pivot.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
        pivot.removeFromParent();
      }
      this.wheels=[];
      this.buildWheels();
      if(this.ghost)for(const {wheel} of this.wheels)wheel.traverse(o=>{
        if(o.material)Object.assign(o.material,{transparent:true,opacity:.36,depthWrite:false});
      });
    }
    const scheme=PAINTS[prefs.paint[racer.id]] || PAINTS[0];
    this.paint.color.set(scheme.body||racer.colors.body);
    this.stripe.color.set(scheme.accent||racer.colors.accent);
  }

  drive(k,track,prefs,t){
    this.livery(k.racer,prefs);
    const lift=k.z+k.zOff;
    const road=k.branch?.points[Math.floor(k.branchU)]||track.samples[k.sampleIdx];
    const h=track.elevationAt(k.x,k.y,k.sampleIdx);
    this.root.position.set(k.x,h+lift+.6,k.y);
    this.root.rotation.set(road?.grade||0,-k.heading-Math.PI/2+(k.spinAngle||0),road?.bank||0,'YXZ');
    if(track.skyway)followTwist(track,this.root);
    this.shadow.visible=!k.fallT;
    this.shadow.position.y=.018-lift/9.6;
    this.shadow.material.opacity=1/(1+Math.max(0,lift)*.05);
    const roll=prefs.reducedMotion?0:k.roll||0;
    const pitch=prefs.reducedMotion?0:k.pitch||0;
    const trick=prefs.reducedMotion?0:k.trickAngle||0;
    if(trick){
      if(k.trickDir)this.root.rotateZ(trick*k.trickDir);
      else this.root.rotateY(trick);
    }
    this.jets.visible=!!k.submerged;
    if(k.submerged)for(const fan of this.jets.children)fan.rotation.z=t*18;
    this.wings.visible=k.wing>.06 || !!k.gliding;
    this.wings.scale.x=prefs.reducedMotion?1:Math.max(.08,k.wing??1);
    this.wave.visible=k.waveT>0;
    if(this.wave.visible){
      this.wave.scale.setScalar(1+(1-k.waveT/.46)*16);
      this.wave.material.opacity=k.waveT*2;
    }
    if(k.fallT)this.root.rotateZ(k.fallT*1.45);
    this.body.rotation.set(pitch*.078+(k.vz||0)*.0006,0,roll*.086);
    this.headlight.color.setHex(track.sky==='NIGHT'||k.wet?0xfffbd6:0xccedff);
    this.body.position.y=prefs.reducedMotion?0:(k.heave||0)/9.6;
    this.steeringWheel.rotation.z=-(k.steering||0)*1.09;
    this.glow.visible=!this.ghost && !!k.braking;
    this.driver.rotation.set(-pitch*.13+(k.landT||0)*.45,-(k.steering||0)*.62+
      (k.drift?k.drift.dir*.2:0),roll*.26+Math.sin(trick)*.25);
    this.driver.position.y=.92+.055*Math.sin(trick*.5);
    this.lamp.color.setHex(k.braking?0xff9671:0xf51a37);
    this.bubble.visible=!!k.shield || !!k.power;
    this.bubble.material.color.setHex(({magnet:0xffad18,phase:0xe577ff,surge:0xff5336,flight:0x66ffb1})[k.power]||0x66eaff);
    this.bubble.material.opacity=.21+.07*Math.cos(t*6);
    this.fire.visible=k.boostT>0 || (k.braking && k.speed>145 && Math.sin(32*t)>.6);
    if(this.fire.visible){
      const pipes=outlets[RACERS.indexOf(k.racer)];
      this.fire.children.forEach((p,i)=>{
        p.visible=i<pipes.length;
        p.position.x=pipes[i]??0;
        p.scale.y=(k.boostT>0?1:.43)+.29*Math.sin(t*37+i);
        p.material.color.setHex(k.boostT>0?0x65edff:0xff9825);
      });
    }
    for(const w of this.wheels){
      w.pivot.rotation.z=k.magnetic?w.side*1.26:0;
      w.pivot.rotation.y=w.front?-(k.steering||0)*.37:0;
      w.wheel.rotation.x=-(k.distance||0)/3.7;
      const bump=k.surface===2 && !prefs.reducedMotion ? .034*Math.sin(t*70+w.side):0;
      w.pivot.position.y=.38+bump+.026*roll*w.side+.014*(w.front?-1:1)*pitch;
    }
  }
}
