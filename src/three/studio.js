import {Batch,T,mesh,canvasTexture} from './geometry.js';

// A separate set high above the circuit shares the car pool and light rig.
export function createStudio(scene){
  const root=new T.Group(), podium=new T.Group(), turntable=new T.Group();
  root.position.set(2048,900,2048);
  root.add(podium,turntable);
  scene.add(root);
  const hall=new T.Group();
  root.add(hall);
  const shell=new Batch(hall,500);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24, x=Math.sin(a), z=Math.cos(a);
    shell.box(x*170,51,z*170,22.4,120,3,i%2?0x274868:0x294f6d,a);
    shell.box(x*167,50,z*167,1,118,2,0x142636,a);
    for(const h of [1,47,50,86]){
      shell.box(x*166,h,z*166,22,h===47?2:.65,2,h<50?0x45f0ed:0xf6fcff,a,0,shell.lit);
    }
    if(i%3===1)shell.box(x*165,25,z*165,2,33,1,0xc4f8ff,a,.19,shell.lit);
  }
  shell.finish();
  const ground=mesh(hall,new T.CircleGeometry(180,80),new T.MeshPhongMaterial({color:0x183342,specular:0x69adc4}));
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-5;
  for(const [r,y,h,color] of [[42,-3,4,0x14263b],[41.8,-1.6,.75,0x5dfaf6],[41,-.6,1.2,0x607887]]){
    mesh(turntable,new T.CylinderGeometry(r,r,h,96),h<1?new T.MeshBasicMaterial({color})
      :new T.MeshPhongMaterial({color,specular:0xb7c1c6})).position.y=y;
  }
  const ticks=new Batch(turntable);
  for(let i=0;i<96;i++){
    const a=Math.PI*i/48;
    ticks.box(Math.sin(a)*38,.04,Math.cos(a)*38,.55,.06,i%8?1:3,i%8?0xbad9e3:0xffdf57,a,0,ticks.lit);
  }
  ticks.finish();
  const tiers=[13,6,1].map((height,i)=>{
    const base=new T.Group(), color=[0xffcf38,0xe1ecff,0xf08948][i];
    base.position.set(i?8:0,height,[0,-41,41][i]);
    podium.add(base);
    mesh(base,new T.BoxGeometry(52,height+5,40),new T.MeshPhongMaterial({color:0x274365})).position.y=-(height+5)/2;
    mesh(base,new T.BoxGeometry(52.5,1.3,40.2),new T.MeshBasicMaterial({color})).position.y=-.65;
    const map=canvasTexture(128,128,g=>{
      g.font='italic 900 116px Arial';g.textAlign='center';g.fillStyle='white';g.fillText(i+1,64,108);
    });
    const size=Math.min(12,height+3);
    const medal=mesh(base,new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map,color,transparent:true}));
    medal.position.set(-26.1,-size/2-1.3,0);
    medal.rotation.y=-Math.PI/2;
    return base;
  });
  return {root,hall,podium,turntable,tiers};
}
