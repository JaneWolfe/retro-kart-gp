import {followTwist,rollCamera} from './skyway.js';
import {T,mesh,dispose,canvasTexture} from './geometry.js';
import {Cockpit,mirror} from './cockpit.js';
import {createStudio} from './studio.js';
import {Car} from './car.js';
import {world} from './world.js';
import {RACERS,TRACKS} from '../game/data.js';
import {clamp,mulberry32} from '../engine/math.js';
import {RaceScene} from '../game/race.js';
import {ChapterScene,SelectScene,TrackSelectScene} from '../game/scenes.js';

function pool(scene,n,geometry,material){
  return Array.from({length:n},()=>mesh(scene,geometry,material));
}
function effects(scene,track){
  const boxMap=canvasTexture(128,128,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,128,128);
    grad.addColorStop(0,'#30ebff');grad.addColorStop(.6,'#396fff');grad.addColorStop(1,'#c72fff');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.strokeStyle='#cffcff';g.lineWidth=9;g.strokeRect(0,0,w,h);
    g.font='italic 900 106px Arial';g.fillStyle='white';g.fillText('?',31,103);
  });
  const boxes=pool(scene,track.itemBoxes.length,new T.BoxGeometry(15,15,15),new T.MeshBasicMaterial({map:boxMap}));
  const gate=new T.Group();
  scene.add(gate);
  const lime=new T.MeshBasicMaterial({color:0x81ffb3});
  for(const d of [-1,1])mesh(gate,new T.BoxGeometry(3,92,4),lime).position.set(d*63,46,0);
  mesh(gate,new T.BoxGeometry(129,4,4),lime).position.y=92;
  const oils=pool(scene,20,new T.CylinderGeometry(15,15,.55,20),new T.MeshPhongMaterial({color:0x170e2c,specular:0x985df0}));
  const pucks=pool(scene,12,new T.CylinderGeometry(7,7,5,18),new T.MeshPhongMaterial({color:0xff4621,emissive:0x991400}));
  const obstacles=Array.from({length:2},()=>{
    const root=new T.Group();
    scene.add(root);
    for(const [y,h,r,color] of [[2,4,9,0x242243],[8,8,7.5,0xff4215],[14,4,7,0xffeda5],[18,4,6.5,0xff4215]]){
      const piece=mesh(root,new T.CylinderGeometry(r-.4,r,h,10),new T.MeshPhongMaterial({color}));
      piece.position.y=y;
      piece.castShadow=true;
    }
    return root;
  });
  const particles=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),560);
  particles.frustumCulled=false;
  scene.add(particles);
  const mist=canvasTexture(64,64,g=>{
    const fade=g.createRadialGradient(32,32,0,32,32,32);
    fade.addColorStop(0,'#ffffffac');
    fade.addColorStop(1,'#ffffff00');
    g.fillStyle=fade;
    g.fillRect(0,0,64,64);
  });
  const spray=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:mist,side:T.DoubleSide,transparent:true,depthWrite:false
  }),180);
  spray.frustumCulled=false;
  scene.add(spray);
  const m=new T.Object3D(),color=new T.Color();
  const rng=mulberry32(12);
  const drops=Array.from({length:650},()=>[rng()*700,rng()*360,rng()*700]);
  const rain=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xdbf8ff,transparent:true,opacity:.55,depthWrite:false}),drops.length);
  rain.frustumCulled=false;
  scene.add(rain);
  return {
    weather(view,type,t,low){
      const wet=type==='RAIN';
      rain.visible=type!=='CLEAR' && view && view.tunnelT<.4;
      if(!rain.visible)return;
      const {x,y}=view.player;
      rain.count=low?240:drops.length;
      for(let i=0;i<rain.count;i++){
        const [a,b,c]=drops[i];
        m.position.set(a+700*Math.round((x-a)/700),360-((b+t*(wet?345:44))%360),c+700*Math.round((y-c)/700));
        m.scale.set(wet ? .45:1.75,wet?8:1.75,wet ? .45:1.75);
        m.rotation.set(0,0,wet ? .18:0);
        m.updateMatrix();
        rain.setMatrixAt(i,m.matrix);
      }
      rain.instanceMatrix.needsUpdate=true;
    },
    update(r,t){
      const objects=(list,items,height)=>{
        list.forEach((o,i)=>{
          const p=items?.[i];
          o.visible=!!p && !(p.respawn>0);
          if(!o.visible)return;
          o.position.set(p.x,track.elevationAt(p.x,p.y,p.sampleIdx)+height,p.y);
          o.rotation.set(0,0,0);
          if(list===boxes){
            o.position.y+=Math.sin(t*3+i)*2;
            o.rotation.set(.28,t*2,.22);
          }
          if(track.skyway)followTwist(track,o);
        });
      };
      gate.visible=r?.mode==='sprint' && r.challenge.gates<8;
      if(gate.visible){
        const p=track.samples[((r.challenge.gates+1)*track.samples.length/8)%track.samples.length];
        gate.position.set(p.x,p.elevation||0,p.y);gate.rotation.set(0,-Math.atan2(p.dy,p.dx)-Math.PI/2,0);
        if(track.skyway)followTwist(track,gate);
      }
      objects(obstacles,track.skyway?null:r?.obstacles,0);
      for(const [i,o] of obstacles.entries())if(o.visible){
        const hit=r.obstacles[i].cooldown;
        o.visible=hit<.4;
        o.scale.y=1-hit/.4;
        o.rotation.y=t*4;
      }
      objects(boxes,r?.itemsEnabled?(r.boxes||track.itemBoxes):null,12);
      objects(oils,r?.oils,.75);objects(pucks,r?.pucks,3.5);
      for(const o of boxes)if(o.visible)o.scale.setScalar(1+.075*Math.sin(t*5+o.position.x));
      for(const o of oils)if(o.visible)o.material.specular.setHSL((t*.4)%1,.75,.57);
      for(const o of pucks)if(o.visible)o.material.emissive.setRGB(.6+.35*Math.sin(18*t),.08,.02);
      particles.count=0;
      spray.count=0;
      function particle(x,y,z,s,h,d,c,a){
        if(particles.count>=560)return;
        m.position.set(x,y,z);m.rotation.set(0,a,0);m.scale.set(s,h,d);
        m.updateMatrix();
        if(track.skyway){followTwist(track,m);m.updateMatrix()}
        particles.setMatrixAt(particles.count,m.matrix);
        particles.setColorAt(particles.count++,color.set(c));
      }
      if(r){
        if(!r.calm)for(const k of r.karts){
          if(!k.gliding && !(k.boostT>0))continue;
          const dx=Math.cos(k.heading),dy=Math.sin(k.heading);
          for(let i=0;i<12;i++){
            const u=(t*2.6+i*.37)%1,d=20+u*72,l=(i%2?1:-1)*(k.gliding?32:7+u*5);
            particle(k.x-d*dx-l*dy,track.elevationAt(k.x,k.y,k.sampleIdx)+k.z+(k.gliding?11:4)+u*4,
              k.y-d*dy+l*dx,16*(1-u),.6,.7,i%3?'#47ffff':'#fffaf2',-k.heading);
          }
        }
        for(const p of r.pucks){
          const angle=Math.atan2(p.vy,p.vx);
          for(let j=1;j<5;j++){
            const x=p.x-j*7*Math.cos(angle),z=p.y-j*7*Math.sin(angle);
            particle(x,track.elevationAt(x,z,p.sampleIdx)+3,z,7,4-j*.8,6-j,j<3?'#ffcf39':'#ff643b',-angle);
          }
        }
        for(const pt of r.particles){
          const s=pt.size*pt.life/pt.maxLife;
          const y=track.elevationAt(pt.x,pt.y)+2+6*(1-pt.life/pt.maxLife);
          if(pt.mist){
            if(spray.count>=180)continue;
            m.position.set(pt.x,y,pt.y);
            m.rotation.set(-.4,Math.atan2(pt.vx,pt.vy),0,'YXZ');
            m.scale.set(s*2.9,s*2.3,1);
            m.updateMatrix();
            spray.setMatrixAt(spray.count,m.matrix);
            spray.setColorAt(spray.count++,color.set(pt.color));
          }else particle(pt.x,y,pt.y,s*.55,s*.45,s,pt.color,t*4);
        }
        for(const {a,b} of r.trails){
          const angle=Math.atan2(b.y-a.y,b.x-a.x);
          for(const side of [-8,8]){
            const x=a.x-Math.sin(angle)*side,z=a.y+Math.cos(angle)*side;
            particle(x,track.elevationAt(x,z,a.sampleIdx)+.36,z,7,.15,1.8,'#444456',-angle);
          }
        }
        if(r.phase==='finished' && !r.calm){
          const k=r.player;
          for(let j=0;j<130;j++)particle(k.x+Math.sin(13*j)*80,100-(j*57+t*50)%100,k.y+Math.cos(j)*80,2,1,1,['#ff3837','#ffdb34','#1cf5dd'][j%3],t*4);
        }
      }
      particles.instanceMatrix.needsUpdate=true;
      if(particles.instanceColor)particles.instanceColor.needsUpdate=true;
      spray.instanceMatrix.needsUpdate=true;
      if(spray.instanceColor)spray.instanceColor.needsUpdate=true;
    }
  };
}

export class Renderer {
  constructor(canvas){
    this.webgl=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.webgl.shadowMap.enabled=true;
    this.webgl.shadowMap.type=T.PCFShadowMap;
    this.webgl.shadowMap.autoUpdate=false;
    this.camera=new T.PerspectiveCamera(56,1,1,4400);
    this.cockpit=new Cockpit();
    this.scale=1;
    this.elapsed=0;
  }
  setup(game){
    const key=game.track.recordKey+game.sky;
    if(this.key===key && this.course===game.track)return;
    this.course=game.track;
    if(this.env){this.env.release();dispose(this.env.scene)}
    this.studio=null;
    this.key=key;
    this.env=world(game.track,game.sky);
    const scene=this.env.scene;
    this.cars=Array.from({length:9},(_,i)=>new Car(scene,i===8,this.env.reflection));
    this.fx=effects(scene,game.track);
    this.hazards=scene.children.filter(o=>o.userData.roadHazard);
    this.fill=new T.PointLight(0xffecd3,12500,175);
    scene.add(this.fill);
    this.headlamp=new T.SpotLight(0xfff6c2,54000,360,.54,.64,1.85);
    scene.add(this.headlamp,this.headlamp.target);
  }
  resize(){
    const ratio=Math.min(devicePixelRatio,this.mobileAuto?1.5:Infinity,
      (this.mobileAuto?1440:1920)/innerWidth,(this.mobileAuto?1440:1080)/innerHeight)*this.scale;
    const w=Math.floor(innerWidth*ratio),h=Math.floor(innerHeight*ratio);
    if(w!==this.w||h!==this.h){
      this.w=w;this.h=h;this.webgl.setSize(w,h,false);
    }
  }
  adapt(dt){
    if(dt>.25)return;
    this.elapsed+=dt;
    this.frames=(this.frames||0)+1;
    if(this.elapsed<1.6)return;
    const fps=this.frames/this.elapsed;
    this.frames=this.elapsed=0;
    this.scale=clamp(this.scale+(fps<42?-.12:fps>56 ? .06:0),.58,1);
  }
  draw(game,dt){
    const s=game.scene;
    const race=s instanceof RaceScene?s:s.replay?.current;
    const t=game.prefs.reducedMotion?0:race?race.time:s.t||0;
    if(s instanceof TrackSelectScene && TRACKS[s.sel].id!==game.track.id) game.loadTrack(TRACKS[s.sel].id);
    if(s instanceof ChapterScene && s.chapters[s.sel].id!==game.track.id)game.loadTrack(s.chapters[s.sel].id);
    if(s.page==='map' && game.cup.next.id!==game.track.id) game.loadTrack(game.cup.next.id);
    this.setup(game);
    this.mobileAuto=game.touch?.enabled && game.prefs.quality==='AUTO';
    if(game.prefs.quality==='AUTO')this.adapt(dt);
    else this.scale=game.prefs.quality==='HIGH'?1:game.prefs.quality==='COMPACT'?.5:.64;
    const compact=game.prefs.quality==='COMPACT';
    const low=compact||game.prefs.quality==='LOW'||(game.prefs.quality==='AUTO'&&(this.mobileAuto||this.scale<.7));
    this.webgl.shadowMap.enabled=!low;
    this.resize();
    const {scene,sun,dome}=this.env;
    const {camera,webgl:w}=this;
    const track=game.track;
    this.fill.visible=!race && track.unleashed && game.sky==='NIGHT';
    if(this.fill.visible){
      const p=track.samples[12];
      this.fill.position.set(p.x-32,p.elevation+49,p.y+38);
    }
    const weather=race?.weather||game.weather;
    track.stage=race?.stage??(race?track.stage:1);
    if(race?.changedAt!=null)track.changedAt=race.changedAt;
    track.moveBridge(race?.time??t);
    this.env.animate(t,weather,race);
    if(compact)scene.fog.far=Math.min(scene.fog.far,1400);
    this.fx.update(race,t);
    const podium=s.page==='podium', garage=s instanceof SelectScene;
    if(podium||garage){
      this.studio??=createStudio(scene);
      const {root,hall,tiers,turntable,podium:stage}=this.studio;
      hall.scale.setScalar(podium?Math.max(1.45,1.1*this.h/this.w):1);
      root.visible=true;
      turntable.visible=garage;
      stage.visible=podium;
      turntable.rotation.y=t*.42;
      if(podium)tiers.forEach((tier,i)=>tier.visible=i<game.cup.rows.length);
    }else if(this.studio)this.studio.root.visible=false;
    if(race){
      this.cars.forEach((car,i)=>{
        const k= i===8?race.ghost?.kart:race.karts[i];
        car.root.visible=!!k&&!k.out;
        if(k)car.drive(k,track,game.prefs,t);
      });
    }else{
      const choice=RACERS[s instanceof SelectScene?s.sel:0];
      const featured=RACERS.find(r=>r.id===s.racerId)||choice;

      this.cars.forEach((car,i)=>{
        car.root.visible=i===0 || (podium && i<Math.min(3,game.cup.rows.length));
        if(!car.root.visible)return;
        const racer=podium?game.cup.rows[i].racer:featured;
        const p=track.samples[track.skyway?12:32];
        car.livery(racer,game.prefs);
        if(garage||podium){
          car.root.position.copy(this.studio.root.position);
          if(podium)car.root.position.add(this.studio.tiers[i].position);
          car.root.position.y+=.5+(podium&&!game.prefs.reducedMotion?Math.max(0,Math.sin(t*4-i))*(i===0?4:1.6):0);
        }else car.root.position.set(p.x,(p.elevation||0)+.5,p.y);
        car.root.rotation.set(0,Math.PI/2+(garage?t*.42:podium?[0,-.2,.2][i]:0),0);
        car.body.rotation.set(0,0,0);
        car.driver.rotation.set(0,Math.sin(t*1.6)*.2,0);
        car.shadow.visible=true;
        car.shadow.position.y=.018;
        car.shadow.material.opacity=1;
        car.lamp.color.setHex(0xfe2041);
        car.jets.visible=car.wings.visible=car.wave.visible=false;
        car.fire.visible=car.bubble.visible=car.glow.visible=false;
        car.steeringWheel.rotation.z=-.23;
        car.body.position.y=s instanceof SelectScene ? .008*Math.cos(t*3):0;
        for(const wheel of car.wheels)wheel.pivot.rotation.set(0,wheel.front?-.15:0,0);
      });
    }
    const photo=race?.photo;
    const views=photo?[race.views[0]]:race?race.views:[null];
    const split=race?.split&&!photo;
    const vertical=split&&race.vertical;
    if(!garage && !podium)this.env.reflectLake(w,!low);
    w.setScissorTest(true);
    for(let i=0;i<views.length;i++){
      const view=views[i];
      const W=vertical?Math.floor(this.w/2):this.w,H=split&&!vertical?Math.floor(this.h/2):this.h;
      const x=i&&vertical?W:0,y=!i&&split&&!vertical?H:0;
      let drivingView=0;
      camera.aspect=W/H;
      camera.far=compact?1600:4400;
      dome.scale.setScalar(compact?.4:1);
      camera.clearViewOffset();
      let focus=this.cars[0].root.position;
      this.headlamp.visible=false;
      this.fx.weather(view,weather,t,low);
      if(view){
        const {player:k,cam}=view;
        const rear=view.rear && !race.flyby;
        const a=rear?k.heading+Math.PI:cam.angle;
        const z=track.elevationAt(k.x,k.y,k.sampleIdx);
        focus=this.cars[view.carIndex??i].root.position;
        view.grade=(k.branch?.points[Math.floor(k.branchU)]||track.samples[k.sampleIdx])?.grade||0;
        view.skipMirror=this.mobileAuto && this.scale<.8;
        if(view.number && !photo && !rear && !race.flyby && !view.hideMirror && !view.skipMirror && race.mode!=='demo'){
          // Reuse the last mirror frame on alternate low-quality draws.
          view.deferMirror=low && !!view.mirror && !view.deferMirror;
          if(!view.deferMirror){
            race.karts.forEach((o,j)=>{this.cars[j].root.visible=!o.out});
            mirror(w,scene,view,this.cars,dome,z,low,x,y,W,H,track);
          }
        }
        const speed=clamp(k.speed/240,0,1);
        const dx=Math.cos(a),dz=Math.sin(a);
        camera.position.set(cam.x,cam.height,cam.y);
        if(rear){
          const arm=track.cameraClearance(k.x,k.y,dx,dz,84);
          const x=k.x-dx*arm,y=k.y-dz*arm;
          camera.position.set(x,Math.max(z-6,track.elevationAt(x,y,k.sampleIdx))+35+k.z*.5,y);
        }
        camera.fov=clamp(56+(race.calm?0:speed*5+cam.boost*6)+Math.max(0,1.2-W/H)*20,48,81);
        const look=track.elevationAt(k.x+dx*75,k.y+dz*75,k.sampleIdx);
        const lead=rear?0:cam.lead||0;
        camera.lookAt(k.x+Math.cos(a+lead)*67,z+14+(look-z)*.58+k.z*.5,k.y+Math.sin(a+lead)*67);
        camera.rotateZ(rear?0:-cam.bank);
        if(race.flyby>1.05){
          camera.lookAt(cam.x+dx*190,cam.height*.25,cam.y+dz*190);
          camera.fov=49+race.flyby*6;
        }else if(race.flyby>0){
          const f=race.flyby/1.05,b=43+32*f,side=28-18*f;
          const hx=Math.cos(k.heading),hz=Math.sin(k.heading);
          camera.position.set(k.x+hx*b-hz*side,z+11+10*f,k.y+hz*b+hx*side);
          camera.lookAt(k.x,z+9,k.y);
          camera.fov=45+Math.max(0,1-camera.aspect)*34;
        }else if(race.phase==='finished' && !race.calm && !k.fallT && !race.challenge?.failed && race.finishT<2.65 && !view.tunnelT){
          const swing=.45+race.finishT*.47;
          camera.position.set(k.x+dx*64-dz*34*Math.cos(swing),z+17+race.finishT*4+k.z,k.y+dz*64+dx*34*Math.cos(swing));
          camera.lookAt(k.x,z+9+k.z,k.y);camera.fov=43;
        }else if(s.replay && view.tunnelT<.08 && !track.tunnels.some(t=>k.sampleIdx>=t.a-20 && k.sampleIdx<=t.b+20)){
          const shot=s.replay.shot;
          if(shot!==1 && !k.branch && !(track.adventure && track.rooms.some(a=>k.sampleIdx>=a.a-14 && k.sampleIdx<=a.b+14))){
            const idx=k.sampleIdx,road=track.samples[idx];
            // Keep the lens below bridge beams, gates, gantries and the upper deck.
            const sheltered=idx<22 || idx>track.samples.length-20 || track.underDeck(idx) ||
              (idx>=track.bridge[0]-17 && idx<=track.bridge[1]+18) ||
              (track.id==='sakura' && idx<track.anchor(2)+15) ||
              (track.id==='forge' && idx<track.anchor(8)+15) ||
              (track.id==='orbit' && idx<track.anchor(3)+15) ||
              (track.id==='canyon' && [track.anchor(4),track.jumpIdx+8].some(i=>Math.abs(i-idx)<17));
            const aerial=sheltered?[-36,15,68]:[-58,32,137];
            const [along,side,h]=shot===2?[32,49,15]:shot===3?aerial:[71,-9,21];
            camera.position.set(k.x+road.dx*along-road.dy*side,z+h+k.z*.75,k.y+road.dy*along+road.dx*side);
            const lead=shot===3 ? (sheltered?4:16) : 0;
            camera.lookAt(k.x+dx*lead,z+9+k.z,k.y+dz*lead);
            camera.fov=(shot===2?46:54)+Math.max(0,1-camera.aspect)*38;
          }
        }
        if(!rear && !photo && !race.flyby && view.camMode>=3 && race.phase!=='finished'){
          drivingView=view.camMode;
          const yaw=k.heading+(cam.lead||0)*.65, lift=drivingView===4?15:12;
          const slope=view.grade;
          const dir=drivingView===4?1:9;
          camera.position.set(k.x+dir*Math.cos(k.heading),z+lift+k.z+dir*slope+(race.calm?0:k.heave*.45),k.y+dir*Math.sin(k.heading));
          camera.lookAt(k.x+Math.cos(yaw)*105,camera.position.y+98*slope-8+(race.calm?0:k.pitch*1.9),k.y+Math.sin(yaw)*105);
          camera.rotateZ(-cam.bank);
          camera.fov=68+Math.max(0,1-W/H)*20+cam.boost*3;
        }
        if(game.sky==='NIGHT'||(game.sky==='CYCLE'&&Math.cos(t*Math.PI/66)<.16)||view.tunnelT>.1||weather==='RAIN'){
          this.headlamp.visible=true;
          this.headlamp.intensity=drivingView ? 8500 : weather==='RAIN'?21000:33000;
          this.headlamp.position.set(k.x+Math.cos(k.heading)*18,z+13+k.z,k.y+Math.sin(k.heading)*18);
          this.headlamp.target.position.set(k.x+Math.cos(k.heading)*77,z+view.grade*77,k.y+Math.sin(k.heading)*77);
        }
        if(track.skyway && !photo){
          if(k.fallT){
            drivingView=0;
            const off=90+36*k.fallT;
            camera.position.set(k.x-dx*off,z+48+k.z*.23,k.y-dz*off);
            camera.lookAt(k.x,z+6+k.z*.8,k.y);
          }
          if(!race.flyby || race.flyby>1.05)rollCamera(track,camera,race.flyby?{x:cam.x,y:cam.y}:k);
          if(this.headlamp.visible){
            followTwist(track,this.headlamp);
            followTwist(track,this.headlamp.target);
          }
        }
        if(photo){
          camera.position.copy(photo.position);
          const {yaw,pitch}=photo;
          camera.lookAt(camera.position.x+Math.cos(yaw),camera.position.y+Math.tan(pitch),camera.position.z+Math.sin(yaw));
          camera.fov=photo.fov;
        }
        race.karts.forEach((o,j)=>{
          const bx=o.x-k.x,bz=o.y-k.y;
          this.cars[j].root.visible=o===k?!drivingView:!o.out && (!!photo||!!s.replay||!!race.flyby||bx*dx+bz*dz>-16||Math.abs(bz*dx-bx*dz)>21);
        });
      }else{
        const portrait=W/H<1;
        const {x:cx,z:cz}=focus;
        const orbit=podium ? .18*Math.sin(t*.72):.54+.09*Math.sin(t*.46);
        const distance=podium?Math.max(171,165/camera.aspect):portrait?Math.max(111,53/camera.aspect):garage?76:88;
        camera.position.set(cx-distance*Math.cos(orbit),focus.y+(podium?34:21)+distance*.058,cz+distance*Math.sin(orbit));
        camera.fov=portrait?52:43;
        camera.lookAt(cx,focus.y+(podium?-5:10),cz);
        if(!podium){
          camera.setViewOffset(W,H,portrait?0:-W*.192,portrait?H*(garage ? .26 : .225):H*.075,W,H);
        }
      }
      if(s instanceof TrackSelectScene || s instanceof ChapterScene || s.page==='map'){
        const preview=track.adventure && t%12<7;
        const cursor=26+(t*15)%1380, index=Math.floor(cursor), f=cursor-index;
        const point=i=>{
          const a=track.samples[i],b=track.samples[i+1];
          const mix=k=>(a[k]||0)*(1-f)+(b[k]||0)*f;
          return {x:mix('x'),y:mix('y'),dx:mix('dx'),dy:mix('dy'),h:mix('elevation')};
        };
        const p=point(index), q=point(index+23);
        camera.position.set(p.x-p.dy*34,61+p.h,p.y+p.dx*34);
        camera.lookAt(q.x,14+q.h,q.y);
        if(track.skyway)rollCamera(track,camera,{x:p.x,y:p.y});
        if(preview){
          const path=track.shortcuts[Math.floor(t/12)%track.shortcuts.length].points;
          const n=5+Math.floor(t%12*9),u=path[n],v=path[n+10];
          camera.position.set(u.x,u.elevation+29,u.y);
          camera.lookAt(v.x,v.elevation+11,v.y);
        }
        camera.fov=58;
      }
      camera.updateProjectionMatrix();
      dome.position.copy(camera.position);
      if(!i||focus.distanceToSquared(sun.target.position)>220**2){
        sun.target.position.copy(focus);
        sun.position.set(focus.x-230,focus.y+490,focus.z+250);
        w.shadowMap.needsUpdate=true;
      }
      w.setViewport(x,y,W,H);w.setScissor(x,y,W,H);
      const dive=track.id==='tide' && camera.position.y<-42;
      // Only mask props between this chase lens and the driver. Other players
      // and the rear mirror must still see the same obstacle.
      const masked=[];
      if(view&&!photo&&!race.flyby&&!drivingView&&!view.rear){
        const ax=focus.x-camera.position.x,az=focus.z-camera.position.z;
        for(const o of this.hazards){
          if(!o.visible)continue;
          const x=o.position.x-camera.position.x,z=o.position.z-camera.position.z;
          const f=(x*ax+z*az)/(ax*ax+az*az);
          if(f>0&&f<.91&&Math.hypot(x-f*ax,z-f*az)<34){
            masked.push(o);o.visible=false;
          }
        }
      }
      const clearFog=dive?scene.fog:null;
      if(dive)scene.fog=this.deepFog??=new T.Fog(0x067691,28,870);
      w.render(scene,camera);
      for(const o of masked)o.visible=true;
      if(dive)scene.fog=clearFog;
      if(drivingView)this.cockpit.draw(w,W/H,view.player,this.cars[i].paint.color,drivingView===4);
    }
    w.setScissorTest(false);
    if(photo?.save){
      photo.save=false;
      const link=document.createElement('a');
      link.download=track.id+'-photo.png';
      link.href=w.domElement.toDataURL('image/png');
      link.click();
    }
  }
}
