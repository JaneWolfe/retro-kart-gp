// Catch-up effects favour the back of the grid. The second column is the
// change in weight between first and last, not an absolute probability.
const weights={
  turbo:[16,15],puck:[19,-11],oil:[17,-13],shield:[15,-7],
  warp:[1,14],magnet:[8,3],pulse:[6,5],flight:[2,8],
  surge:[2,12],phase:[5,2],siphon:[3,4],vault:[6,1],
};
export const ITEMS=Object.keys(weights);
export function roulette(frac){
  const odds=Object.values(weights).map(([w,d])=>w+d*frac);
  let roll=Math.random()*odds.reduce((a,b)=>a+b,0);
  return ITEMS[odds.findIndex(w=>(roll-=w)<=0)]||'turbo';
}

export function power(race,k,name){
  const track=race.track;
  if(name==='warp'){
    // Do not cross the timing line, skip a gate, or teleport out of a fork.
    const i=k.sampleIdx,step=Math.round(285*track.samples.length/track.length);
    let end=Math.min(i+step,track.samples.length-2);
    if(k.onCut || k.airborne || k.branch || track.open?.(i))end=i;
    for(let j=i+1;j<=end;j++){
      if(track.open?.(j) || track.jumpIdx===j || track.inside?.(j)){end=j-1;break}
    }
    if(end<=i+2)return false;
    const p=track.samples[end],speed=Math.max(166,k.speed);
    Object.assign(k,{x:p.x,y:p.y,heading:Math.atan2(p.dy,p.dx),sampleIdx:end,safeIdx:end,
      vx:p.dx*speed,vy:p.dy*speed,speed,drift:null,recoveryT:.48,boostT:.61});
    const v=race.views.find(v=>v.player===k);
    if(v)v.cam.angle=k.heading;
    k.waveT=.46;
  }else if(name==='pulse'||name==='siphon'){
    const close=race.karts.filter(o=>o!==k && !o.finished && !o.fallT && o.power!=='phase' &&
      Math.abs((k.roadHeight||0)-(o.roadHeight||0))<34 && Math.hypot(k.x-o.x,k.y-o.y)<168);
    k.waveT=.46;
    if(name==='pulse'){
      for(const o of close)o.spinOut();
      race.oils=race.oils.filter(o=>Math.hypot(k.x-o.x,k.y-o.y)>168);
    }else{
      const other=close.find(o=>o.item && !o.shield);
      if(other){k.stolen=other.item;other.item=null}
      else k.boostT=Math.max(k.boostT,.68);
    }
  }else if(name==='vault'){
    if(k.airborne || race.playerInTunnel(k))return false;
    k.launch(260,1.1);k.boostT=1.2;
  }else{
    k.power=name;
    k.powerT={flight:1.85,magnet:7,phase:4,surge:2.8}[name];
    if(name==='flight')k.launch(120,2);
    if(name==='surge')k.boostT=k.powerT;
  }
  return true;
}

// All drivers, the renderer and the replay see the same state. Delay the
// collapse while anyone is on or approaching the deck.
export function updateStage(r){
  const t=r.track;
  if(!t.skyway || r.mode==='tt')return;
  const lap=Math.min(3,Math.max(1,...r.karts.map(k=>k.lap)));
  if(lap<=t.stage || r.karts.some(k=>k.sampleIdx>=t.crossing-25 && k.sampleIdx<t.crossing+48))return;
  if(t.carriage && r.karts.some(k=>k.sampleIdx>=t.carriage.from-25 && k.sampleIdx<t.carriage.to+9))return;
  t.stage=lap;
  t.changedAt=r.time;
  for(const v of r.views)r.showMessage(v,t.chapters?.[lap-1] || (lap===2?'BRIDGE DOWN':'DOUBLE BREAK'),'#ffd74a',2);
}
