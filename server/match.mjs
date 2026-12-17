import {createCanvas} from '@napi-rs/canvas';
import {RaceScene} from '../src/game/race.js';
import {buildTrack} from '../src/game/track.js';
import {RACERS,TRACKS} from '../src/game/data.js';

export const validRacer=id=>RACERS.some(r=>r.id===id);
export function settings({track,engine,laps,mirror}){
  if(!TRACKS.some(t=>t.id===track) || ![50,100,150,200].includes(engine) ||
    ![1,3,5].includes(laps) || typeof mirror!=='boolean')return null;
  return {track,engine,laps,mirror};
}

const keys=['x','y','vx','vy','speed','z','zOff','vz','heading','steerVis','steering','rev','gear',
  'load','roll','pitch','heave','draft','braking','distance','boostT','landT','spinAngle','spinT','impactT',
  'trick','trickAngle','trickDir','trickCooldown','jumpCooldown','perfect','tricks','combo','lastSecret',
  'lap','circuit','sampleIdx','branchU','fallT','recoveryT','finished','finishTime','wrongWayT',
  'item','itemRoll','power','powerT','shield','waveT','drift','surface','wet','gliding','wing','magnetic','submerged'];
const neutral=()=>({throttle:0,brake:0,steer:0});
const edges=['jump','driftPressed','recover','useItem'];
const position=({x,y,vx,vy,sampleIdx})=>({x,y,vx,vy,sampleIdx});

// Only controls cross the trust boundary. Both cars, including the host's,
// run in the same fixed-step race, using the existing split-screen physics.
export class Match {
  constructor(config,drivers){
    const track=buildTrack(config.track,config.mirror,()=>createCanvas(1,1));
    const game={track,weather:track.weather,display:{mode:'wide'},
      prefs:{...config,rivals:0,reducedMotion:true,announcer:'OFF'}};
    this.controls=[neutral(),neutral()];
    this.race=new RaceScene(game,{racerId:drivers[0],secondId:drivers[1],mode:'vs',controls:this.controls});
    this.race.enter();
    this.lastInput=[0,0];
    this.tick=0;
    this.events=[[],[]];
  }

  drive(seat,c){
    if(!c||![c.throttle,c.brake,c.steer].every(Number.isFinite)||
       c.throttle<0||c.throttle>1||c.brake<0||c.brake>1||Math.abs(c.steer)>1)return false;
    const dest=this.controls[seat];
    this.lastInput[seat]=this.tick;
    Object.assign(dest,{throttle:c.throttle,brake:c.brake,steer:c.steer,drift:c.drift===true,glide:c.glide===true});
    for(const key of edges)dest[key] ||= c[key]===true;
    return true;
  }

  step(){
    const r=this.race;
    this.tick++;
    for(let i=0;i<2;i++)if(this.tick-this.lastInput[i]>30)this.controls[i]=neutral();
    r.update(1/60);
    for(let i=0;i<2;i++){
      for(const key of edges)this.controls[i][key]=false;
      this.events[i].push(...r.karts[i].events);
    }
    if(!this.deadline && r.karts.some(k=>k.finished))this.deadline=this.tick+30*60;
    if(r.phase==='finished' || this.tick>=this.deadline){
      return r.karts.map(k=>k.finishTime);
    }
  }

  snapshot(){
    const r=this.race,t=r.track;
    const cars=r.karts.map((k,i)=>{
      const state={};
      for(const key of keys){
        const value=k[key];
        state[key]=typeof value==='number'?Math.round(value*1000)/1000:value??null;
      }
      return {...state,place:r.positionOf(k),path:t.shortcuts.indexOf(k.branch),
        collected:[...k.collected],crests:[...k.crests],lapTimes:k.lapTimes,events:this.events[i].splice(0)};
    });
    return {type:'frame',time:r.time,clock:r.raceTime,count:r.countdownT,cars,stage:t.stage,changed:t.changedAt,
      grace:this.deadline?Math.ceil((this.deadline-this.tick)/60):null,
      broken:r.broken,boxes:t.itemBoxes.map(b=>b.respawn>0?1:0),
      obstacles:t.skyway?[]:r.obstacles.map(({x,y,cooldown})=>({x,y,cooldown})),
      pucks:r.pucks.map(position),oils:r.oils.map(position)};
  }
}
