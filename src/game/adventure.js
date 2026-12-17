import {WORLDS} from './worlds.js';
import {clamp} from '../engine/math.js';

// Control points run in racing order. The fork indices, room spans and
// climbs refer to these authored landmarks, never percentages of another map.
export const ADVENTURE=[
  {id:'dread',name:'HOLLOWKEEP CASTLE',sky:'NIGHT',trim:0xb881ff,accent:0x6bffce,
    chapters:['DUSK AT THE KEEP','THE CLOCK STRIKES','THE CURSE AWAKENS'],
    roads:[[1300,5550],[2490,5550],[3450,5010],[4210,4960],[5640,4780],[5720,3510],[4350,3050],[4370,2070],[5550,1620],[5130,560],[3670,550],[2710,330],[1640,490],[490,720],[480,1840],[1670,1750],[2740,1760],[3540,2650],[2670,3480],[1410,3440],[460,3890],[610,5200]],
    forks:[[3,6,'FALSE BOOKCASE'],[10,14,'BELL SHAFT'],[15,19,'CRYPT RUN']],
    rooms:[[.86,2.38,'GREAT HALL'],[6.8,8.6,'CLOCKWORK'],[15.7,18.3,'CATACOMBS']],
    climbs:[[.4,2.96,96],[6.2,9.8,157],[15.4,18.8,111],[19.2,21.7,65]],cross:8.76},
  {id:'magma',name:'VOLCANO VALLEY',sky:'DUSK',trim:0xff6132,accent:0xffdc41,
    chapters:['TREMORS','BRIDGE COLLAPSE','ERUPTION'],
    roads:[[1390,5490],[2550,5490],[3410,5820],[4610,5160],[5490,4980],[5660,3890],[4400,3170],[5160,2440],[5690,1160],[4640,560],[3510,1260],[2510,500],[1080,550],[460,1640],[1590,2040],[3000,1900],[3640,2690],[3100,3820],[1780,3560],[430,3340],[550,4450],[630,5280]],
    forks:[[3,6,'LAVA FLUE'],[14,18,'CALDERA LEAP']],
    rooms:[[1.4,2.4,'CINDER MINE'],[11.2,13.4,'BASALT CUT']],
    climbs:[[.5,2.98,125],[6.2,9.2,288],[10.3,13.7,166],[14.2,17.8,200],[18.4,21.5,135]],cross:9.35},
  {id:'cloud',name:'CLOUD KINGDOM',sky:'DAY',trim:0x26aeef,accent:0xff66a7,
    chapters:['TAILWIND','TEMPEST','JET STREAM'],
    roads:[[1190,5020],[2160,5020],[3050,5630],[4120,5220],[5460,5320],[5720,4200],[4950,2970],[5570,1830],[4740,660],[3640,1170],[2430,500],[1350,1050],[410,660],[670,1990],[1880,2200],[3190,1790],[3980,2550],[3430,3770],[1880,3800],[920,3510],[390,3800],[530,4720]],
    forks:[[3,6,'KITE LOFT'],[14,18,'WIND TUNNEL']],
    rooms:[[2.16,2.92,'WINDMILL'],[10.1,11.62,'RAINBOW HALL']],
    climbs:[[.25,2.96,205],[6.2,8.45,226],[9.7,13.64,245],[14.4,17.88,270],[18.18,21.8,162]],cross:8.64},
  {id:'abyss',name:'DEEP SEA EXPRESS',sky:'NIGHT',trim:0x29ebcb,accent:0xffbf4d,
    chapters:['DIVE','HULL BREACH','RISING TIDE'],
    roads:[[1230,5550],[2270,5550],[3410,5330],[4380,5630],[5550,4900],[5220,3730],[4020,3200],[5110,2530],[5690,1180],[4580,430],[3210,720],[1970,430],[850,990],[390,2060],[1660,2490],[2860,1850],[3270,2730],[2770,3820],[1650,4000],[710,3390],[360,4230],[470,5150]],
    forks:[[3,6,'WRECK HATCH'],[14,18,'REEF VENT']],
    rooms:[[.65,2.87,'GLASS REEF'],[6.7,8.3,'PRESSURE LOCK'],[10,13.4,'ABYSSAL TUBE'],[18.85,20.8,'SURFACE LIFT']],
    climbs:[[.52,2.89,-142],[6.2,8.55,-195],[9.75,13.91,-204],[14.1,17.9,-125],[18.11,21.67,-133]],cross:8.6},
  {id:'metro',name:'MIDNIGHT METROPOLIS',sky:'NIGHT',trim:0xfe4c91,accent:0x51f6ff,
    chapters:['LAST TRAIN','RUSH HOUR','EXPRESS SERVICE'],
    roads:[[1350,5570],[2350,5570],[3220,4780],[4270,4830],[5530,5070],[5650,3470],[4390,2830],[5120,2060],[5720,1190],[5180,530],[3450,530],[2210,530],[600,540],[530,1630],[1690,1740],[3120,1710],[3590,2610],[3060,3640],[1810,3650],[710,2890],[470,4090],[620,5200]],
    forks:[[3,6,'ARCADE VENT'],[14,18,'ROOFTOP GAP']],
    rooms:[[1.14,2.54,'NEON PLAZA'],[9.87,11.46,'CENTRAL STATION'],[15,16.78,'SKY MALL']],
    climbs:[[.3,2.97,168],[6.2,8.4,180],[10.16,13.7,206],[14.1,17.95,183],[18.2,21.7,216]],cross:8.66},
  {id:'flux',name:'GRAVITY FALLS',sky:'CYCLE',trim:0x78ff83,accent:0xef76ff,
    chapters:['IGNITION','POLARITY FLIP','ZERO G'],
    roads:[[1180,5590],[2180,5590],[3410,5590],[4370,5590],[5400,4950],[5780,3470],[4740,2920],[5280,1990],[5620,1000],[4810,570],[3440,570],[2000,570],[700,740],[680,1730],[1840,2070],[3430,1730],[4030,3000],[3300,4160],[1900,3830],[1040,3150],[440,4000],[530,5080]],
    forks:[[3,6,'ORBITAL CHUTE'],[14,18,'PHOTON SLING']],
    rooms:[[6.4,7.59,'MAGNET CORE'],[15.1,17.45,'REACTOR']],
    climbs:[[6.18,7.87,296],[11.7,13.8,202],[14.08,17.86,372],[18.12,21.67,257]],cross:7.96},
  ...WORLDS,
].map(t=>({...t,adventure:true,skyway:true,weather:'CLEAR',color:'#'+t.trim.toString(16).padStart(6,'0')}));

export const adventureLayouts=Object.fromEntries(ADVENTURE.map(t=>[t.id,t.roads.map(([x,y])=>({x,y}))]));

export function secretRoute(samples,entry,exit,name,sky,depth){
  const a=samples[entry],b=samples[exit],points=[],distances=[0];
  const distance=Math.hypot(b.x-a.x,b.y-a.y),reach=distance*.31;
  for(let i=0;i<=144;i++){
    const t=i/144,u=1-t;
    const axis=(v,d)=>a[v]*u**3+3*(a[v]+reach*(.52*a[d]+.48*(b[v]-a[v])/distance))*u*u*t+
      3*(b[v]-reach*(.52*b[d]+.48*(b[v]-a[v])/distance))*u*t*t+b[v]*t**3;
    const elevation=depth*Math.sin(Math.PI*clamp((i-27)/90,0,1))**2;
    const p={x:axis('x','dx'),y:axis('y','dy'),elevation};
    if(i){
      const q=points[i-1],len=Math.hypot(p.x-q.x,p.y-q.y);
      q.dx=(p.x-q.x)/len;q.dy=(p.y-q.y)/len;q.grade=(elevation-q.elevation)/len;
      distances.push(distances[i-1]+len);
    }
    points.push(p);
  }
  Object.assign(points[144],{dx:b.dx,dy:b.dy,grade:0});
  return {entry,exit,name,points,distances,sky,paved:true,secret:true};
}
