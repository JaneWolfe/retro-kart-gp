import {clamp,lerp} from '../engine/math.js';

import {adventureLayouts,secretRoute} from './adventure.js';
export const SKY_SIZE=6144;
const points=rows=>rows.map(([x,y])=>({x,y}));
export const skyLayouts={
  ...adventureLayouts,
  halo:points([
    [1350,5530],[2450,5530],[3650,5530],[4660,5530],[5520,5110],[5610,4130],
    [5030,3180],[5560,2270],[5380,1080],[4500,620],[3140,620],[1750,620],
    [670,1120],[820,2100],[1940,2250],[3270,2250],[4080,3030],[3380,3920],
    [1920,3920],[780,3970],[430,4800],[680,5470],
  ]),
  sol:points([
    [1350,5540],[2450,5540],[3740,5350],[4890,5650],[5600,4930],[4870,4040],
    [5610,3110],[4730,2090],[5410,1090],[4470,530],[3050,530],[1640,530],
    [530,1170],[960,1930],[1830,2350],[3440,2350],[3960,3100],[3380,3820],
    [1850,3820],[850,3290],[420,4250],[630,5360],
  ]),
  nova:points([
    [1350,5500],[2530,5500],[3660,5500],[4670,5500],[5590,5120],[5140,4080],
    [5770,2870],[4920,2020],[5600,1100],[4570,540],[3100,540],[1540,540],
    [460,960],[640,1890],[1680,2200],[3380,2190],[4110,2980],[3460,3890],
    [1730,3890],[1070,3290],[440,4160],[640,5380],
  ]),
};

// Physics uses an unrolled driving plane. Bend the whole cross-section, not
// just the driver's model: offset, altitude and the local up vector rotate together.
export function twist(track,x,y,height){
  for(const tube of track.tunnels){
    const d=(x-tube.x)*tube.dir;
    if(d<=0 || d>=tube.length || Math.abs(y-tube.y)>310)continue;
    const p=clamp((d-110)/(tube.length-220),0,1);
    const phase=p<.46?p/.46:p>.54?(p-.54)/.46+1:1;
    const u=phase<1?phase:phase-1;
    const angle=tube.wall?tube.spin*Math.PI*.5*Math.sin(Math.min(1,p*4,(1-p)*4)*Math.PI/2)**2:tube.spin*Math.PI*((phase>=1?1:0)+u*u*(3-2*u));
    const sn=Math.sin(angle),cs=Math.cos(angle),side=(y-tube.y)*tube.dir;
    return {x,y:78+(height-78)*cs+side*sn,z:tube.y+tube.dir*(side*cs-(height-78)*sn),
      angle,upY:cs,upZ:-tube.dir*sn};
  }
  return {x,y:height,z:y,angle:0,upY:1,upZ:0};
}

export function platformOffset(deck,time){
  return deck.travel*Math.sin(deck.rate*time+deck.phase);
}

export function hazardPose(o,time){
  const side=o.train?(time*235)%1880-940:(o.lane||0)+o.span*Math.sin(time*o.rate+o.phase);
  return {x:o.p.x-o.p.dy*side,y:o.p.y+o.p.dx*side,side};
}

export function portraitLane(index,time,stage){
  return (index%2?-1:1)*(stage<2?95:76+19*Math.cos(time*1.5+index));
}

const along=(p,d)=>({x:p.x-d*p.dy,y:p.y+d*p.dx});
export function buildSkyway(meta,mirror,layout,SURF){
  const {samples,length}=layout,n=samples.length,step=length/n;
  const {id}=meta,hard=id==='nova',gold=id==='sol';
  const anchors=skyLayouts[id].map(({x,y})=>{
    if(mirror)x=SKY_SIZE-x;
    let index=0,d=Infinity;
    samples.forEach((p,i)=>{
      const dist=(p.x-x)**2+(p.y-y)**2;
      if(dist<d){index=i;d=dist}
    });
    return index;
  });
  const anchor=i=>Math.round(lerp(anchors[Math.floor(i)],anchors[Math.floor(i)+1]??n,i%1));
  const adv=meta.adventure;
  const rooms=(meta.rooms||[]).map(([a,b,name])=>({a:anchor(a),b:anchor(b),name}));
  const tunnels=[];
  const tube=(a,b,spin)=>{
    const start=samples[a],end=samples[b];
    tunnels.push({a,b,x:start.x,y:start.y,length:Math.abs(end.x-start.x),
      dir:Math.sign(end.x-start.x),spin:mirror?-spin:spin});
  };
  if(id==='rift'||(adv?id==='flux':!gold))tube(42,anchor(3)-3,1);
  if(id==='rift')tunnels[0].wall=true;
  if(gold||hard||id==='flux'||id==='rift')tube(anchor(9)+4,anchor(11)-3,-1);
  const inside=i=>tunnels.some(t=>i>=t.a && i<=t.b);
  // Flatten the approaches before rolling the ribbon around the tube axis.
  for(const t of tunnels){
    for(let i=t.a-12;i<=t.b+12;i++){
      const s=samples[i],f=clamp(Math.min(i-t.a+12,t.b+12-i)/12,0,1);
      s.y=lerp(s.y,t.y,f*f*(3-2*f));
    }
  }
  const climbs=[[anchor(3)+10,anchor(5)+10,120],[anchor(6)+6,anchor(8)-13,176],
    [anchor(11)+12,anchor(13)-6,90],[anchor(18)+15,anchor(20)+10,95]];
  if(adv)climbs.splice(0,climbs.length,...meta.climbs.map(([a,b,h])=>[anchor(a),anchor(b),h]));
  else if(!gold)climbs.push([anchor(9)+3,anchor(11)-6,144]);
  for(let i=0;i<n;i++){
    const s=samples[i],q=samples[(i+1)%n],len=Math.hypot(q.x-s.x,q.y-s.y);
    s.dx=(q.x-s.x)/len;s.dy=(q.y-s.y)/len;s.elevation=0;
    for(const [start,end,h] of climbs)if(i>start && i<end){
      s.elevation=h*Math.sin(Math.PI*(i-start)/(end-start))**2;
    }
  }
  samples.forEach((s,i)=>{s.grade=(samples[(i+1)%n].elevation-s.elevation)/step});
  // Shortcut around the hairpin: two launch gaps, a lateral shuttle and a boost exit.
  const entry=anchor(14),exit=anchor(18),a=samples[entry],b=samples[exit],reach=640;
  const path=[],distances=[0];
  for(let i=0;i<=144;i++){
    const t=i/144,u=1-t;
    const axis=(k,d)=>a[k]*u**3+3*(a[k]+reach*a[d])*u*u*t+
      3*(b[k]-reach*b[d])*u*t*t+b[k]*t**3;
    const p={x:axis('x','dx'),y:axis('y','dy'),elevation:0};
    if(i){
      const q=path[i-1],len=Math.hypot(p.x-q.x,p.y-q.y);
      q.dx=(p.x-q.x)/len;q.dy=(p.y-q.y)/len;
      distances.push(distances[i-1]+len);
    }
    path.push(p);
  }
  Object.assign(path.at(-1),{dx:b.dx,dy:b.dy});
  const shortcuts=adv?meta.forks.map(([a,b,name],i)=>{
    const sky=i>0 && !['haunt','tide'].includes(id) && id!=='dread' && id!=='abyss';
    return secretRoute(samples,anchor(a),anchor(b),name,sky,sky?0:(id==='dread'||id==='haunt')&&i===1?108:-86);
  }):[{entry,exit,points:path,distances,paved:true,sky:true}];
  const cut=shortcuts.at(-1);
  const route={points:samples},decks=[];
  const deck=(road,from,to,width,travel=0)=>{
    const section={road,from,to,width,travel,phase:decks.length*2.3,rate:hard?1.95:1.42};
    decks.push(section);
    return section;
  };
  const crossing=adv?anchor(meta.cross):anchor(5)+22;
  for(let i=0;i<3;i++)deck(route,crossing+i*13,crossing+13+i*13,hard?46:52,hard?21:16);
  if(cut.sky){
    deck(cut,40,61,42);
    deck(cut,61,84,39,hard?23:17);
    deck(cut,84,101,42);
  }
  let state;
  const launchers=[],boosts=[];
  const pad=(road,i,w=60,off=0,ramp=false)=>{
    const p=road.points[i];
    const tile={...along(p,off),dx:p.dx,dy:p.dy,elevation:p.elevation,grade:p.grade||0,w,i,road,
      len:ramp?40:62,ramp};
    (ramp?launchers:boosts).push(tile);
  };
  pad(route,19,114);
  pad(route,anchor(3)+15,57,24);
  pad(route,anchor(8)+24,115);
  pad(route,anchor(13)+12,72);
  pad(route,anchor(17)+14,80);
  pad(route,n-55,66);
  for(const i of adv?[anchor(id==='flux'||id==='rift'?3.7:1.55),anchor(4.62),anchor(6.75),anchor(13.12),anchor(16.14),anchor(20.37)]:
      [anchor(4)+20,anchor(7)+19,anchor(12)+21,anchor(15)-15,anchor(19)+18])pad(route,i,126,0,true);
  for(const sc of shortcuts){
    pad(sc,22,86);
    if(sc.sky)for(const i of [30,95])pad(sc,i,92,0,true);
    else pad(sc,72,82);
    pad(sc,119,84);
  }
  const rescue=[];
  const zones=[],props=[],portraits=[];
  let carriage=null;
  if(meta.unleashed){
    const zone=(from,to,type,stage=1)=>{
      zones.push({a:anchor(from),b:anchor(to),type,stage});
    };
    const kicker=(f,stage)=>{
      pad(route,anchor(f),138,0,true);
      launchers.at(-1).stage=stage;
    };
    if(id==='toy'){
      zone(3.62,5.66,'belt');zone(11.56,13.22,'belt',2);zone(18.88,21.21,'fan',3);
    }else if(id==='haunt'){
      kicker(6.42,2);kicker(19.67,3);
      zone(11.58,13.51,'walls',2);
      const gallery=rooms[2];
      for(let i=gallery.a+4;i<gallery.b;i+=9)portraits.push(i);
    }else if(id==='tide'){
      zone(1.04,2.1,'current');zone(6.38,8.37,'current',2);zone(15.05,17.44,'current',2);
    }else if(id==='rail'){
      zone(.34,2.82,'train');zone(9.58,12.91,'train');kicker(11.52,2);kicker(7.85,3);
      const start=anchor(11.52)+4;
      carriage=deck(route,start,start+8,76);
      carriage.breakAt=2;
    }else{
      zone(15.24,17.54,'warp');kicker(20.07,3);
    }
    for(const [i,f] of [.82,2.7,4.85,6.25,11.95,13.5,15.76,17.51,19.88,20.94].entries()){
      const idx=anchor(f),p=samples[idx];
      if(inside(idx))continue;
      props.push({...along(p,(i%2?47:-47)*(mirror?-1:1)),idx,p});
    }
  }
  for(const j of [0,2]){
    pad(route,crossing+13*j-3,144,0,true);
    rescue.push(launchers.pop());
  }
  const rings=launchers.filter(tile=>tile.road===route&&!tile.stage).map((tile,i)=>{
    const idx=tile.i+6,p=samples[idx];
    return {idx,...p,...along(p,[0,-16,12,-10,16,0][i]*(mirror?-1:1))};
  });
  const hazards=(adv?(meta.special??[2.41,3.92,5.4,7.37,9.95,11.66,12.34,15.1,17.12,18.69,19.6,21.17]).map(anchor).filter(i=>!inside(i) && (i<crossing-18||i>crossing+44)):[anchor(3)+34,anchor(4)-14,anchor(6)+10,anchor(7)-13,anchor(8)+9,
    anchor(12)-8,anchor(15)+8,anchor(17)-6,anchor(19)-15,n-69]).map((idx,i)=>({
      idx,p:samples[idx],kind:i%3,span:i%3===1?39:49,phase:i*1.3,rate:(gold?1.75:hard?2.1:1.45)+i%3*.23
    }));
  if(adv){
    // New racing lines on laps two and three, with alternating safe lanes.
    for(const [i,f] of [4.26,12.72,16.73,20.84].entries()){
      const idx=anchor(f),p=samples[idx],dir=(i%2?1:-1)*(mirror?-1:1);
      const stage=2+i%2;
      hazards.push({idx,p,stage,kind:1,span:18,offset:0,lane:dir*32,rate:2,phase:i});
      pad(route,idx,52,-dir*38);
      boosts.at(-1).stage=stage;
    }
  }
  const trainOffset=t=>(t*235)%1880-940;
  if(id==='metro')hazards.push({idx:anchor(10),p:samples[anchor(10)],train:true,offset:0});
  const itemBoxes=[anchor(3)+2,anchor(6)+34,anchor(11)+17,anchor(14)-23,anchor(18)+20,n-46]
    .flatMap(i=>[-37,0,37].map(d=>({...along(samples[i],d),sampleIdx:i,respawn:0})));
  const open=i=>carriage&&i>=carriage.from-6&&i<carriage.to+3 || i>=crossing-6 && i<crossing+45 || shortcuts.some(sc=>i>=sc.entry-7 && i<sc.entry+36 ||
    i>=sc.exit-34 && i<sc.exit+(adv?4:9)) || !adv && i>anchor(15) && i<anchor(15)+22;
  // Spatial index covers both branches so departure, projection of lap
  // progress and rejoining all use the same continuous segment distances.
  const bins=new Map(),key=(x,y)=>(x>>8)+64*(y>>8);
  for(const road of [route,...shortcuts]){
    const list=road.points;
    for(let i=0;i<list.length-(road!==route?1:0);i++){
      const p=list[i],q=list[(i+1)%list.length],seg={road,i,p,len:Math.hypot(q.x-p.x,q.y-p.y)};
      const cell=key(p.x,p.y);
      if(!bins.has(cell))bins.set(cell,[]);
      bins.get(cell).push(seg);
    }
  }
  function locate(x,y,hint){
    let best=Infinity,road=route,u=hint??0,lateral=0,segment;
    let mainDistance=Infinity,mainIndex=0;
    const cell=key(x,y);
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
      const group=bins.get(cell+a*64+b);
      if(!group)continue;
      for(const seg of group){
        const {p,len}=seg,dx=x-p.x,dy=y-p.y;
        const d=clamp(dx*p.dx+dy*p.dy,0,len);
        const dist=(dx-p.dx*d)**2+(dy-p.dy*d)**2;
        if(seg.road===route && dist<mainDistance){
          mainDistance=dist;
          mainIndex=seg.i;
        }
        if(dist>=best)continue;
        best=dist;road=seg.road;u=seg.i+d/len;segment=seg;
        lateral=dy*p.dx-dx*p.dy;
      }
    }
    const index=road!==route?Math.round(lerp(road.entry,road.exit,u/144)):Math.round(u)%n;
    const section=decks.find(d=>d.road===road && u>=d.from && u<d.to);
    const gap=section && fallen(section) || road.sky && (u>=34 && u<40 || u>=101 && u<107);
    const width=section?.width??(road!==route?(adv?54:44):inside(index)?66:76);
    const fenced=road===route && !open(index);
    const offset=section?platformOffset(section,time):0;
    if(section && segment){
      const p=section.road.points[Math.floor((section.from+section.to)/2)];
      lateral+=offset*(1-p.dx*segment.p.dx-p.dy*segment.p.dy);
    }
    // Where the roads merge, a car can straddle both ribbons. Use their
    // union for support even if the narrower branch is closer to its centre.
    const merged=road!==route && (u<32 || u>112) && mainDistance<=78**2 &&
      (Math.abs(mainIndex-road.entry)<36 || Math.abs(mainIndex-road.exit)<36);
    const voided=gap || !segment || (!fenced && !merged && Math.abs(lateral-offset)>width+2);
    return {index,u,lateral,road,width,fenced,section,offset,voided,segment};
  }
  let time=0;
  function elevationAt(x,y,hint){
    const {segment,u}=locate(x,y,hint);
    if(!segment)return 0;
    return lerp(segment.p.elevation,segment.road.points[(segment.i+1)%n].elevation,u-segment.i);
  }
  const covers=(tile,x,y)=>Math.abs((x-tile.x)*tile.dx+(y-tile.y)*tile.dy)<tile.len/2 &&
    Math.abs((y-tile.y)*tile.dx-(x-tile.x)*tile.dy)<tile.w/2;
  function fallen(d){return state.stage>=d.breakAt || state.stage>1 && (d===decks[0] || (state.stage===3 && d===decks[2]))}
  function surfaceAt(x,y,hint){
    const {fenced,lateral,width,index}=locate(x,y,hint);
    if(fenced && Math.abs(lateral)>width)return SURF.WALL;
    if(portraits.length && state.stage>=2){
      for(const j of portraits){
        if(Math.abs(j-index)>1)continue;
        const lane=portraitLane(j,time,state.stage);
        if(lateral*Math.sign(lane)>Math.abs(lane)-12)return SURF.WALL;
      }
    }
    if(launchers.some(t=>(!t.stage||state.stage>=t.stage)&&covers(t,x,y)) || rescue.some((p,i)=>state.stage>i+1 && covers(p,x,y)))return SURF.JUMP;
    if(boosts.some(t=>(!t.stage||state.stage>=t.stage)&&covers(t,x,y)))return SURF.BOOST;
    return SURF.ROAD;
  }
  return state={stage:1,trainOffset,rescue,fallen,...meta,...layout,mirror,tunnels,inside,anchor,route,cut,open,locate,surfaceAt,elevationAt,
    carriage,portraits,zones,props,decks,launchers,boosts,rings,hazards,shortcuts,rooms,crossing,itemBoxes,decor:[],puddles:[],solids:[],
    bridge:[anchor(1),anchor(2)],underDeck:()=>false,cameraClearance:(x,y,dx,dy,arm)=>arm,
    minimap:{mapX:x=>32+(x-SKY_SIZE/2)*.0105,mapY:y=>32+(y-SKY_SIZE/2)*.0105},
    carry(d,previous){
      const p=d.road.points[Math.floor((d.from+d.to)/2)],shift=platformOffset(d,time);
      return {shift,dx:-p.dy*(shift-previous),dy:p.dx*(shift-previous)};
    },
    moveBridge(t){time=t},get clock(){return time},
    startGrid(count){
      return Array.from({length:count},(_,i)=>{
        const idx=n-12-Math.floor(i/2)*5,p=samples[idx];
        return {...along(p,i%2?24:-24),heading:Math.atan2(p.dy,p.dx),idx};
      });
    },
  };
}
