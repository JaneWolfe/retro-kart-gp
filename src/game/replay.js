import {angleLerp} from '../engine/math.js';

// A rolling 30 Hz finish and a bounded, progressively sampled full recording.
const capacity=240;
const CAMERAS=['AUTO','CHASE','TRACKSIDE','AERIAL','FRONT'];
const fields=['x','y','z','zOff','heading','spinAngle','sampleIdx','steering','speed','wing','submerged','magnetic',
  'branch','branchU','out','trickAngle','trickDir','gliding','power','waveT','fallT','recoveryT','distance','roll','pitch','heave','vz','braking','shield','boostT','surface'];

export class FinishTape {
  constructor(full=false){
    this.full=full;
    this.camera=0;
    this.step=2;
    this.frames=[];
    this.next=0;
    this.tick=0;
    this.moments=[];
    this.elapsed=0;
  }
  mark(time){
    if(time-(this.moments.at(-1)??-6)>5)this.moments.push(time);
    if(this.moments.length>24)this.moments.shift();
  }
  highlights(){
    if(!this.moments.length)return null;
    const tape=new FinishTape(true);
    tape.step=this.step;
    tape.highlight=true;
    const marks=this.moments.filter(t=>t<this.duration-4).slice(-4);
    marks.push(this.duration-1);
    tape.frames=this.frames.filter((_,i)=>marks.some(t=>Math.abs(i*this.step/60-t)<1.85));
    tape.tick=tape.frames.length*this.step;
    tape.next=tape.frames.length;
    return tape;
  }
  get cameraName(){return CAMERAS[this.camera]}
  get shot(){return this.camera || 1+Math.floor(this.elapsed/3.5)%4}
  cycleCamera(){this.camera=(this.camera+1)%CAMERAS.length}
  record(race){
    if(this.tick++%this.step)return;
    // Keep the entire timeline, reducing sampling frequency for long sessions.
    if(this.full && this.frames.length>=4800){
      this.frames=this.frames.filter((_,i)=>i%2===0);
      this.step*=2;
      this.next=this.frames.length;
    }
    const frame=this.frames[this.next]??={karts:[],particles:[],trails:[],time:0};
    frame.time=race.time;
    if(race.broken?.length)frame.broken=race.broken.slice();
    frame.stage=race.track?.stage;frame.changedAt=race.track?.changedAt;
    frame.weather=race.weather;
    frame.obstacles=race.track?.skyway ? [] : race.obstacles?.map(({x,y,cooldown})=>({x,y,cooldown}));
    race.karts.forEach((k,i)=>{
      const pose=frame.karts[i]??={racer:k.racer};
      for(const key of fields)pose[key]=k[key];
    });
    frame.oils=race.oils.map(({x,y,sampleIdx})=>({x,y,sampleIdx}));
    frame.pucks=race.pucks.map(({x,y,vx,vy,sampleIdx})=>({x,y,vx,vy,sampleIdx}));
    frame.calm=race.calm;
    frame.itemsEnabled=race.itemsEnabled;
    if(race.itemsEnabled)frame.boxes=race.track.itemBoxes.map(({x,y,respawn})=>({x,y,respawn}));
    // Follow the last human across the line, including a split-screen finish.
    const index=race.views.length===1 || !race.views[0].player.finished ||
      (race.views[1].player.finished && race.views[1].player.finishTime<=race.views[0].player.finishTime)?0:1;
    frame.views=[{player:frame.karts[index],cam:{...race.views[index].cam},
      tunnelT:race.views[index].tunnelT,carIndex:index}];
    this.next=this.full ? this.next+1 : (this.next+1)%capacity;
  }
  get duration(){return this.tick && this.full ? this.tick/60 : this.frames.length/30}
  get current(){
    const cursor=this.elapsed*60/this.step;
    const n=Math.min(this.frames.length-1,Math.floor(cursor));
    const frame=this.frames[(this.next+n)%this.frames.length];
    if(!this.full || n<0 || n===this.frames.length-1)return frame;
    const next=this.frames[n+1], mix=cursor-n;
    if(this.highlight && next.time-frame.time>.5)return frame;
    const blend=(a,b,keys)=>{
      const out={...a};
      for(const key of keys)if(Number.isFinite(a[key]) && Number.isFinite(b[key])){
        out[key]=a[key]+mix*(b[key]-a[key]);
      }
      return out;
    };
    const karts=frame.karts.map((k,i)=>{
      const q=next.karts[i];
      if(Math.hypot(q.x-k.x,q.y-k.y)>100)return k;
      const pose=blend(k,q,['x','y','z','zOff','distance','roll','pitch','heave','steering']);
      pose.trickAngle=angleLerp(k.trickAngle||0,q.trickAngle||0,mix);
      pose.heading=angleLerp(k.heading,q.heading,mix);
      return pose;
    });
    const v=frame.views[0],w=next.views[0];
    const cam=v.carIndex===w.carIndex?blend(v.cam,w.cam,['x','y','height','bank','boost']):{...v.cam};
    if(v.carIndex===w.carIndex)cam.angle=angleLerp(v.cam.angle,w.cam.angle,mix);
    return {...frame,karts,time:frame.time+(next.time-frame.time)*mix,
      views:[{...v,cam,player:karts[v.carIndex]}]};
  }
  update(dt){
    if(this.paused)return false;
    this.elapsed+=dt*(!this.full && this.elapsed>this.duration-2 ? .6 : 1);
    return this.elapsed>=this.duration;
  }
}
