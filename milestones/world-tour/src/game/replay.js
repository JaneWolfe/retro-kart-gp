// A bounded 30 Hz recording, separate from scoring and persistent lap ghosts.
const capacity=240;
const fields=['x','y','z','zOff','heading','spinAngle','sampleIdx','steering','speed',
  'distance','roll','pitch','heave','vz','braking','shield','boostT','surface'];

export class FinishTape {
  constructor(){
    this.frames=[];
    this.next=0;
    this.tick=0;
    this.elapsed=0;
  }
  record(race){
    if(this.tick++%2)return;
    const frame=this.frames[this.next]??={karts:[],particles:[],trails:[],time:0};
    frame.time=race.time;
    race.karts.forEach((k,i)=>{
      const pose=frame.karts[i]??={racer:k.racer};
      for(const key of fields)pose[key]=k[key];
    });
    frame.oils=race.oils.map(({x,y})=>({x,y}));
    frame.pucks=race.pucks.map(({x,y,vx,vy})=>({x,y,vx,vy}));
    frame.calm=race.calm;
    frame.itemsEnabled=race.itemsEnabled;
    if(race.itemsEnabled)frame.boxes=race.track.itemBoxes.map(({x,y,respawn})=>({x,y,respawn}));
    // Follow the last human across the line, including a split-screen finish.
    const index=race.views.length===1 || !race.views[0].player.finished ||
      (race.views[1].player.finished && race.views[1].player.finishTime<=race.views[0].player.finishTime)?0:1;
    frame.views=[{player:frame.karts[index],cam:{...race.views[index].cam},
      tunnelT:race.views[index].tunnelT,carIndex:index}];
    this.next=(this.next+1)%capacity;
  }
  get duration(){return this.frames.length/30}
  get current(){
    const n=Math.min(this.frames.length-1,Math.floor(this.elapsed*30));
    return this.frames[(this.next+n)%this.frames.length];
  }
  update(dt){
    this.elapsed+=dt*(this.elapsed>this.duration-2 ? .6 : 1);
    return this.elapsed>=this.duration;
  }
}
