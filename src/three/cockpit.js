import {rollCamera} from './skyway.js';
import {T,mesh,canvasTexture} from './geometry.js';

// A separate near pass keeps the dash in frame across split layouts and different body styles.
export class Cockpit {
  constructor(){
    const scene=this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
    this.camera.position.z=5;
    scene.add(new T.HemisphereLight(0xf5fbff,0xbfcada,1.9));
    const light=new T.DirectionalLight(0xffefd8,1.95);
    light.position.set(-3,5,2);
    scene.add(light);
    const dark=new T.MeshPhongMaterial({color:0x191e29});
    const chrome=new T.MeshPhongMaterial({color:0x95adbc});
    const trim=this.trim=new T.MeshPhongMaterial({color:0xff5421});
    const box=(group,w,h,d,x,y,z,m)=>mesh(group,new T.BoxGeometry(w,h,d),m).position.set(x,y,z);
    const dash=this.dash=new T.Group();
    scene.add(dash);
    box(dash,16,1,1,0,-1.06,-.8,dark);
    box(dash,16,.022,1,0,-.58,-.24,trim);
    const hood=this.hood=new T.Group();
    scene.add(hood);
    const bonnet=mesh(hood,new T.SphereGeometry(1,48,18),trim);
    bonnet.scale.set(4,.49,.8);bonnet.position.y=-1.16;
    for(const d of [-1,1]){
      const vent=mesh(hood,new T.SphereGeometry(1,28,10),dark);
      vent.position.set(d*.66,-.86,.68);vent.scale.set(.17,.057,.2);
      const post=mesh(dash,new T.BoxGeometry(.1,3,.2),dark);
      post.position.set(d*1.42,.05,0);post.rotation.z=d*.34;
    }
    const wheel=this.wheel=new T.Group();
    dash.add(wheel);wheel.position.set(0,-1.23,.25);
    mesh(wheel,new T.TorusGeometry(.535,.056,12,64),dark);
    box(wheel,.045,.122,.12,0,.536,0,trim);
    for(const a of [0,Math.PI,-Math.PI/2]){
      const spoke=mesh(wheel,new T.BoxGeometry(.47,.092,.08),chrome);
      spoke.position.set(.26*Math.cos(a),.26*Math.sin(a),0);
      spoke.rotation.z=a;
    }
    mesh(wheel,new T.CylinderGeometry(.155,.155,.14,32),dark).rotation.x=Math.PI/2;
    this.screen=canvasTexture(512,144,()=>{});
    mesh(dash,new T.PlaneGeometry(.76,.22),new T.MeshBasicMaterial({map:this.screen})).position.set(0,-.863,.06);
  }

  draw(w,aspect,k,paint,interior){
    const cam=this.camera;
    cam.left=-aspect;cam.right=aspect;cam.updateProjectionMatrix();
    this.trim.color.copy(paint);
    this.dash.visible=interior;this.hood.visible=!interior;
    if(interior){
      this.dash.scale.x=Math.min(1.55,aspect*.84);
      this.wheel.rotation.z=-(k.steering||0)*1.33;
      const c=this.screen.image.getContext('2d');
      c.fillStyle='#091322';c.fillRect(0,0,512,144);
      c.fillStyle='#f4ffff';c.font='italic 900 82px Arial';c.textAlign='center';
      c.fillText(Math.round(Math.abs(k.speed)*.62),219,99);
      c.fillStyle='#ffcd39';c.fillText(k.gear===-1?'R':k.gear,373,99);
      for(let i=0;i<24;i++){
        c.fillStyle=k.rev*24>i?(i>18?'#ff6049':'#51ffe4'):'#334455';
        c.fillRect(18+i*20,113,16,17);
      }
      this.screen.needsUpdate=true;
    }
    const clear=w.autoClear;
    w.autoClear=false;
    w.clearDepth();
    w.render(this.scene,cam);
    w.autoClear=clear;
  }
}

// Copy only a narrow rear frustum, before drawing the main viewport over it.
export function mirror(w,scene,view,cars,dome,z,low,x,y,viewportWidth,viewportHeight,track){
  const k=view.player;
  const buffer=view.mirror??=document.createElement('canvas');
  const width=Math.min(low?240:420,viewportWidth,viewportHeight*4);
  const height=Math.floor(width/4);
  if(buffer.width!==width){buffer.width=width;buffer.height=height}
  const cam=view.mirrorCam??=new T.PerspectiveCamera(29,4,1.5,850);
  const dx=Math.cos(k.heading),dz=Math.sin(k.heading);
  cam.position.set(k.x-dx*18,z+19+k.z,k.y-dz*18);
  cam.lookAt(k.x-dx*104,z+10+k.z-85*view.grade,k.y-dz*104);
  if(track.skyway)rollCamera(track,cam,k);
  dome.position.copy(cam.position);
  const hero=cars[view.number-1];
  hero.root.visible=false;
  w.setViewport(x,y,width,height);
  w.setScissor(x,y,width,height);
  w.render(scene,cam);
  hero.root.visible=true;
  const c=buffer.getContext('2d');
  c.setTransform(-1,0,0,1,width,0);
  c.drawImage(w.domElement,x,w.domElement.height-height-y,width,height,0,0,width,height);
}
