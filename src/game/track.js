// Shared road samples, surface map and circuit furniture.

import { catmullRom, mulberry32, TAU } from '../engine/math.js';
import { skyLayouts, buildSkyway, SKY_SIZE } from './skyway.js';
import { TRACKS } from './data.js';

export const WORLD = 4096; // power of two (mode-7 sampler wraps via bitmask)
export const ROAD_W = 120;
export const TUNNEL_HALF = ROAD_W / 2 + 8;
export const N_SAMPLES = 1440;

export const SURF = { GRASS: 0, ROAD: 1, CURB: 2, DIRT: 3, BOOST: 4, JUMP: 5, ICE: 6, WALL: 8 };
export const SURF_NAMES = { 0: 'GRASS', 1: 'ROAD', 2: 'CURB', 3: 'DIRT', 4: 'BOOST', 5: 'JUMP', 8: 'WALL' };

SURF_NAMES[SURF.ICE] = 'ICE';
// barrier centerline distance from the road centerline
const WALL_OFF = ROAD_W / 2 + 50;

// "Sunset Loop GP" — one lap, in driving order:
// village boulevard (start) -> right sweep -> forest S-curves -> top-right
// corner -> tunnel through the hill -> hairpin -> ramp straight with a jump
// over a dirt gap -> U-bend -> lakeside -> final corner -> finish.
// Shortcut A cuts the U-bend (dirt); Shortcut B is a jump-entry alley
// between village houses cutting the final corner.
const CONTROL = [
  { x: 1040, y: 3480 },   // A start straight
  { x: 1720, y: 3490 },  // B village mid
  { x: 2350, y: 3480 },  // C village end
  { x: 3100, y: 3300 },  // D right sweep
  { x: 3550, y: 2800 },  // E up the right side
  { x: 3350, y: 2300 },  // F S-in
  { x: 3600, y: 1800 },  // G S-out (forest)
  { x: 3400, y: 1250 },  // H top-right corner
  { x: 2850, y: 950 },   // I tunnel entrance
  { x: 2250, y: 850 },   // J tunnel mid
  { x: 1700, y: 900 },   // K tunnel exit
  { x: 1150, y: 800 },   // L run to hairpin
  { x: 650, y: 1000 },   // M hairpin apex
  { x: 900, y: 1500 },   // N hairpin exit
  { x: 1600, y: 1900 },  // O ramp straight mid
  { x: 2300, y: 2300 },  // P straight end
  { x: 2500, y: 2850 },  // Q U-bend east
  { x: 1900, y: 3050 },  // R lakeside curve
  { x: 970, y: 2930 },  // S lake south shore
  { x: 395, y: 3220 },  // T final corner
  { x: 570, y: 3460 },
];

const layouts = {
  ...skyLayouts,
  sunset: CONTROL,
  sakura: [
    [1090,3470],[1960,3470],[2630,3090],[3470,3270],[3550,2640],
    [2930,1990],[3440,1530],[3640,930],[3070,570],[2400,960],
    [1810,590],[1150,400],[490,830],[650,1480],[1410,1420],
    [2090,1400],[2400,1970],[1910,2510],[1030,2310],[380,2760],[540,3370],
  ].map(([x,y])=>({x,y})),
  wind: [
    [1220,3560],[2140,3560],[3050,3410],[3580,2810],[3510,2050],
    [2900,1710],[3520,1070],[3040,440],[2310,450],[1940,970],
    [1220,650],[550,460],[380,1040],[730,1620],[1460,1510],
    [2050,1690],[2530,2190],[2160,2770],[1270,2620],[550,2560],[580,3300],
  ].map(([x,y])=>({x,y})),
  forge: [
    [1190,3390],[1890,3390],[2700,3540],[3370,3050],[2970,2460],
    [3660,2090],[3680,1340],[3380,620],[2720,580],[2240,1020],
    [1730,450],[1060,460],[510,940],[740,1520],[1410,1560],
    [2180,1490],[2510,1950],[2040,2400],[1160,2280],[460,2640],[590,3290],
  ].map(([x,y])=>({x,y})),
  orbit: [
    [1180,3540],[1840,3540],[2570,3170],[3260,3540],[3760,3000],
    [3370,2460],[2890,1850],[3450,1330],[3190,640],[2390,470],
    [1640,840],[1170,390],[500,690],[380,1450],[1070,1700],
    [1700,1440],[2300,1940],[1840,2460],[970,2370],[430,2830],[680,3430],
  ].map(([x,y])=>({x,y})),
  coast: [
    [1150,3570],[2050,3570],[2870,3510],[3520,3080],[3720,2410],
    [3500,1870],[3030,1710],[2880,1190],[2590,670],[2000,480],
    [1370,510],[730,780],[430,1250],[770,1560],[1440,1470],
    [2150,1740],[2340,2250],[1890,2600],[990,2490],[390,3140],
    [625,3510],
  ].map(([x,y])=>({x,y})),
  canyon: [
    [1080,3500],[1750,3500],[2290,3140],[2770,3350],[3420,3250],
    [3750,2470],[3210,1940],[3540,1300],[3330,680],[2580,440],
    [1920,750],[1440,510],[670,510],[450,1050],[1110,1350],
    [1910,1370],[2300,2090],[1740,2440],[850,2070],[370,2820],
    [590,3410],
  ].map(([x,y])=>({x,y})),
  island: [
    [1240,3330],[1880,3330],[2590,3630],[3310,3430],[3600,2800],
    [3260,2280],[3570,1720],[3640,1080],[3050,780],[2450,960],
    [1950,490],[1040,430],[460,1010],[730,1590],[1400,1620],
    [1900,1430],[2420,1870],[2230,2490],[1270,2330],[510,2570],
    [660,3170],
  ].map(([x,y])=>({x,y})),
  castle: [
    [1090,3460],[1990,3460],[2820,3460],[3500,3000],[3070,2400],
    [3660,1860],[3060,1330],[3540,820],[3080,410],[2350,680],
    [1690,460],[870,620],[390,1440],[1050,1890],[1450,1250],
    [2120,1510],[2400,2160],[1850,2610],[1120,2390],[455,2710],
    [580,3330],
  ].map(([x,y])=>({x,y})),
  neon: [
    [1120,3480],[1970,3480],[2670,3480],[3610,2830],[2760,1480],
    [3210,1140],[3710,1560],[2840,2520],[2460,1490],[2140,650],
    [1590,650],[1050,650],[610,820],[510,1350],[1100,1630],
    [2030,1630],[2300,2190],[1860,2680],[860,2650],[480,3080],
  ].map(([x,y]) => ({ x,y })),
  powder: [
    [930,3390],[1590,3060],[2360,3370],[3070,3010],[3550,2400],
    [3040,2000],[3360,1440],[3590,900],[3040,530],[2460,670],
    [2020,950],[1510,960],[1020,610],[510,990],[760,1550],
    [1610,1760],[2220,2110],[1740,2500],[910,2320],[450,2850],
  ].map(([x,y]) => ({ x,y })),
};

export function buildSamples(id = 'sunset', mirror = false) {
  const size=skyLayouts[id]?SKY_SIZE:WORLD;
  const points = mirror ? layouts[id].map(({x,y})=>({x:size-x,y})) : layouts[id];
  // Dense pass for arc length, then uniform resample
  const dense = [];
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n], p1 = points[i];
    const p2 = points[(i + 1) % n], p3 = points[(i + 2) % n];
    for (let s = 0; s < 160; s++) {
      dense.push(catmullRom(p0, p1, p2, p3, s / 160));
    }
  }
  let total = 0;
  const lens = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1], b = dense[i % dense.length];
    total += Math.hypot(b.x - a.x, b.y - a.y);
    lens.push(total);
  }
  const samples = [];
  let di = 0;
  for (let i = 0; i < N_SAMPLES; i++) {
    const target = (i / N_SAMPLES) * total;
    while (lens[di + 1] < target && di < dense.length - 1) di++;
    const a = dense[di], b = dense[(di + 1) % dense.length];
    const t = (target - lens[di]) / Math.max(1e-6, lens[di + 1] - lens[di]);
    samples.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  for (let i = 0; i < N_SAMPLES; i++) {
    const a = samples[i], b = samples[(i + 1) % N_SAMPLES];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    a.dx = (b.x - a.x) / d;
    a.dy = (b.y - a.y) / d;
  }
  return { samples, length: total, size };
}

function tracePath(ctx, samples) {
  ctx.beginPath();
  ctx.moveTo(samples[0].x, samples[0].y);
  for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
  ctx.closePath();
}

// Barrier polylines at ±WALL_OFF from the centerline. Offset paths
// self-intersect at tight corners, which would drop wall fragments onto the
// racing line — so any point that ends up closer than WALL_OFF to *any*
// centerline sample is culled, leaving a gap (runoff) at sharp corner insides.
function buildWallSegments(samples, openings = [], skipRanges = []) {
  const segs = [];
  const minD2 = (WALL_OFF - 4) ** 2;
  const openD2 = 103 ** 2;
  for (const side of [-1, 1]) {
    let cur = null;
    for (let i = 0; i <= N_SAMPLES; i++) {
      const ii = i % N_SAMPLES;
      if (skipRanges.some((r) => ii >= r.a && ii <= r.b)) { cur = null; continue; }
      const s = samples[ii];
      const x = s.x - s.dy * WALL_OFF * side;
      const y = s.y + s.dx * WALL_OFF * side;
      let ok = true;
      for (let j = 0; j < N_SAMPLES; j += 2) {
        const c = samples[j];
        const dx = x - c.x, dy = y - c.y;
        if (dx * dx + dy * dy < minD2) { ok = false; break; }
      }
      // gaps where shortcuts cross the barrier ring
      if (ok) {
        for (const o of openings) {
          const dx = x - o.x, dy = y - o.y;
          if (dx * dx + dy * dy < openD2) { ok = false; break; }
        }
      }
      if (ok) {
        if (!cur) { cur = []; segs.push(cur); }
        cur.push({ x, y, idx:ii });
      } else {
        cur = null;
      }
    }
  }
  return segs.filter((seg) => seg.length > 2);
}

// Trace a sub-range of centerline samples (inclusive, may not wrap)
function traceRange(ctx, samples, a, b, off = 0) {
  ctx.beginPath();
  for (let i = a; i <= b; i++) {
    const s = samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
    const x = s.x - s.dy * off, y = s.y + s.dx * off;
    if (i === a) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
}

// Interpolate a polyline into evenly spaced points (for painting + culling)
function polyPoints(pts, spacing) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.round(d / spacing));
    for (let k = 0; k < n; k++) {
      out.push({ x: a.x + (b.x - a.x) * (k / n), y: a.y + (b.y - a.y) * (k / n) });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function traceSegments(ctx, segs) {
  ctx.beginPath();
  for (const seg of segs) {
    ctx.moveTo(seg[0].x, seg[0].y);
    for (let i = 1; i < seg.length; i++) ctx.lineTo(seg[i].x, seg[i].y);
  }
}

function curvatureAt(samples, i, span = 12) {
  const a = samples[i], b = samples[(i + span) % N_SAMPLES];
  // In screen coordinates positive rotation turns right.
  return a.dx * b.dy - a.dy * b.dx;
}

export function buildTrack(id = 'sunset', mirror = false, canvas = () => document.createElement('canvas')) {
  if(skyLayouts[id])return buildSkyway(TRACKS.find(t=>t.id===id),mirror,buildSamples(id,mirror),SURF);
  const neon = id === 'neon', snow = id === 'powder';
  const rng = mulberry32(20260610);
  const { samples, length } = buildSamples(id, mirror);

  // ---- feature anchors (resolved to sample indices so layout tweaks are safe)
  const reflect = x => mirror ? WORLD-x : x;
  const idxNear = (x, y) => {
    x = reflect(x);
    let best = 0, bd = Infinity;
    for (let i = 0; i < N_SAMPLES; i++) {
      const s = samples[i];
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  const at = (i) => samples[((i % N_SAMPLES) + N_SAMPLES) % N_SAMPLES];
  const offPt = (i, off) => {
    const s = at(i);
    return { x: s.x - s.dy * off, y: s.y + s.dx * off };
  };

  const anchors = layouts[id].map(p=>idxNear(p.x,p.y));
  const anchor = n => anchors[n];
  const tunnel = { a: anchor(neon ? 9 : 8) + 8, b: anchor(id === 'sunset' ? 10 : 11) - 8 };
  const jumpIdx = id === 'sunset' ? idxNear(1250, 1700) : anchor(14) + 18;
  const gap = { a: jumpIdx + 3, b: jumpIdx + 15 }; // dirt gap to fly over
  const hairpinExit = anchor(13);
  const villageEnd = anchor(2);

  // Shortcut A: dirt chord across the U-bend (P..R), east of the lake
  const scA = {
    entry: idxNear(2300, 2300) - 6,
    exit: idxNear(1900, 3050) + 14,
  };
  scA.points = polyPoints([
    offPt(scA.entry, 0),
    { x: reflect(2230), y: 2560 },
    { x: reflect(2140), y: 2840 },
    offPt(scA.exit, 0),
  ], 40);
  // Start the alley early, with room to align before the launch strip.
  if (id !== 'sunset') {
    scA.entry = anchor(15) - 16;
    scA.exit = anchor(17) + 16;
    scA.points = polyPoints([at(scA.entry), at(scA.exit)], 38);
  }
  const scB = { entry: anchor(18) - 8, exit: anchor(19) + (id === 'sunset' ? 33 : 18) };
  scB.points = polyPoints([at(scB.entry), at(scB.exit)], 36);
  const shortcuts = [scA, scB];
  for (const route of shortcuts) {
    // Ease sharp junctions into the road tangent. A straight chord here can
    // require a 115-degree change in heading at the exit.
    if((route===scA && id!=='sunset') || (route===scB && id==='sunset')){
      const a=at(route.entry),b=at(route.exit);
      const reach=Math.min(310,Math.hypot(b.x-a.x,b.y-a.y)*.34);
      const curve=Array.from({length:13},(_,i)=>{
        const t=i/12,u=1-t;
        const axis=(k,d)=>a[k]*u**3+3*(a[k]+reach*a[d])*u*u*t+
          3*(b[k]-reach*b[d])*u*t*t+b[k]*t**3;
        return {x:axis('x','dx'),y:axis('y','dy')};
      });
      route.points=polyPoints(curve,34);
    }
    route.distances = [0];
    for (let j=1;j<route.points.length;j++) {
      const a=route.points[j-1], b=route.points[j];
      route.distances.push(route.distances[j-1]+Math.hypot(a.x-b.x,a.y-b.y));
    }
  }
  // The four new routes have a narrow asphalt jump bypass instead of a dirt chord.
  if(['wind','forge','orbit','sakura'].includes(id)){
    scA.paved=true;
    scA.jump=Math.floor(scA.points.length*.54);
  }
  const shortcutOpenings = [...scA.points, ...scB.points];

  const lake = id==='coast' ? {x:1310,y:2010,rx:610,ry:338}
    : id==='canyon' ? {x:1360,y:1820,rx:380,ry:186}
    : id==='island' ? {x:1500,y:1980,rx:445,ry:226}
    : id==='castle' ? {x:1570,y:1990,rx:300,ry:209}
    : ['sakura','wind','orbit','forge'].includes(id)?{x:1410,y:1980,rx:295,ry:160}
    : neon ? { x: 1460, y: 2110, rx: 520, ry: 375 }
    : snow ? { x: 1310, y: 2040, rx: 280, ry: 146 }
    : { x: 1430, y: 2580, rx: 380, ry: 290 };
  lake.x = reflect(lake.x);
  const bridge = neon ? [anchor(14) + 27, anchor(15) - 19] : [anchor(1) - 25, anchor(1) + 15];
  // Resolve the two branches of the interchange independently of the 2D map.
  const crossing=neon?{}:null;
  if(neon){
    let best=Infinity;
    for(let i=anchor(3);i<anchor(4);i++)for(let j=anchor(6);j<anchor(7);j++){
      const d=(at(i).x-at(j).x)**2+(at(i).y-at(j).y)**2;
      if(d<best){best=d;crossing.upper=i;crossing.lower=j}
    }
  }
  const onDeck=i=>neon && Math.abs(i-crossing.upper)<=54;
  const underDeck=i=>neon && Math.abs(i-crossing.lower)<=40;
  const puddles=[19,anchor(2)-12,hairpinExit+11,scA.exit+23].map((idx,i)=>{
    const p=at(idx);
    return {...offPt(idx,i%2?22:-24),idx,dx:p.dx,dy:p.dy,width:14,length:31};
  });
  const ice = snow ? [anchor(3) - 34, anchor(6) - 16, anchor(12) - 24, anchor(17) + 15] : [];

  // No barriers through the village — the houses line the road there.
  const wallSegments = buildWallSegments(samples, shortcutOpenings, [
    { a: 6, b: villageEnd - 4 },
    ...(neon?[{a:crossing.upper-54,b:crossing.upper+54},{a:crossing.lower-39,b:crossing.lower+39}]:[]),
  ]);
  const boostPads = [
    (villageEnd + 22) % N_SAMPLES,
    (tunnel.b + 26) % N_SAMPLES,
    (hairpinExit + 24) % N_SAMPLES,
    (scA.exit + 40) % N_SAMPLES,
  ];
  const alleyJump = scB.points[5];
  const alleyDir = Math.atan2(scB.points[2].y - scB.points[1].y, scB.points[2].x - scB.points[1].x);
  // ---- surface map (half resolution) --------------------------------------
  const SURF_SIZE = WORLD / 2;
  const SURF_SHIFT = Math.log2(SURF_SIZE);
  const sc = canvas();
  sc.width = sc.height = SURF_SIZE;
  const sg = sc.getContext('2d');
  sg.fillStyle = 'rgb(0,0,0)';
  sg.fillRect(0, 0, SURF_SIZE, SURF_SIZE);
  sg.save();
  sg.scale(0.5, 0.5);
  sg.lineJoin = 'round';
  // walls live in the green channel so antialiased edges against the road
  // (red channel) can't be misread as boost pads
  sg.strokeStyle = 'rgb(0,255,0)';
  sg.lineWidth = 12;
  sg.lineCap = 'round';
  traceSegments(sg, wallSegments);
  sg.stroke();
  tracePath(sg, samples);
  sg.lineWidth = ROAD_W + 18;
  sg.strokeStyle = 'rgb(160,0,0)'; // curb
  sg.stroke();
  sg.lineWidth = ROAD_W;
  sg.strokeStyle = 'rgb(80,0,0)';  // road
  sg.stroke();
  sg.fillStyle = 'rgb(200,0,0)';   // boost
  for (const idx of boostPads) {
    const s = samples[idx];
    sg.save();
    sg.translate(s.x, s.y);
    sg.rotate(Math.atan2(s.dy, s.dx));
    sg.fillRect(-30, -20, 70, 40);
    sg.restore();
  }
  // dirt (blue channel): shortcuts + the gap on the ramp straight
  sg.strokeStyle = 'rgb(0,0,140)';
  sg.lineCap = 'round';
  for (const sc of shortcuts) {
    sg.beginPath();
    sg.moveTo(sc.points[0].x, sc.points[0].y);
    for (let i = 1; i < sc.points.length; i++) sg.lineTo(sc.points[i].x, sc.points[i].y);
    sg.strokeStyle=sc.paved?'rgb(80,0,0)':'rgb(0,0,140)';
    sg.lineWidth = sc === scB ? 60 : 46;
    sg.stroke();
  }
  traceRange(sg, samples, gap.a, gap.b);
  sg.lineCap = 'butt';
  sg.lineWidth = ROAD_W - 8;
  sg.stroke();
  // jump strips (saturated blue)
  sg.fillStyle = 'rgb(0,0,255)';
  {
    if(scA.paved){
      const p=scA.points[scA.jump],q=scA.points[scA.jump+1];
      sg.save();
      sg.translate(p.x,p.y);
      sg.rotate(Math.atan2(q.y-p.y,q.x-p.x));
      sg.fillRect(-12,-17,28,34);
      sg.restore();
    }
    const s = at(jumpIdx);
    sg.save();
    sg.translate(s.x, s.y);
    sg.rotate(Math.atan2(s.dy, s.dx));
    sg.fillRect(-4, -(ROAD_W - 24) / 2, 26, ROAD_W - 24);
    sg.restore();
    sg.save();
    sg.translate(alleyJump.x, alleyJump.y);
    sg.rotate(alleyDir);
    sg.fillRect(-4, -20, 22, 40);
    sg.restore();
  }
  for (const idx of ice) {
    traceRange(sg, samples, idx, idx + 18);
    sg.lineCap = 'butt';
    sg.lineWidth = 92;
    sg.strokeStyle = 'rgb(0,170,160)';
    sg.stroke();
  }
  // tunnel tube: tight walls hugging the road edges through the hill
  sg.strokeStyle = 'rgb(0,255,0)';
  sg.lineWidth = 10;
  for (const [start, end, width] of [[tunnel.a, tunnel.b, TUNNEL_HALF], [...bridge, 70]]) {
    for (const off of [-width, width]) {
      traceRange(sg, samples, start, end, off);
      sg.stroke();
    }
  }
  sg.restore();
  const sdata = sg.getImageData(0, 0, SURF_SIZE, SURF_SIZE).data;
  const surface = new Uint8Array(SURF_SIZE * SURF_SIZE);
  for (let i = 0; i < surface.length; i++) {
    const r = sdata[i * 4];
    const g2 = sdata[i * 4 + 1];
    const b = sdata[i * 4 + 2];
    surface[i] = (g2 >= 100 && r < 40 && b < 100) ? SURF.WALL
      : g2 > 130 && b > 120 && r < 40 ? SURF.ICE
      : b >= 220 ? SURF.JUMP
      : b >= 100 ? SURF.DIRT
      : r >= 180 ? SURF.BOOST
      : r >= 120 ? SURF.CURB
      : r >= 40 ? SURF.ROAD
      : SURF.GRASS;
  }

  const surfaceAt = (x, y, hint) => {
    if(onDeck(hint)||underDeck(hint)){
      const p=at(hint);
      const side=Math.abs((y-p.y)*p.dx-(x-p.x)*p.dy);
      if(side>WALL_OFF-6)return SURF.WALL;
      return side<=60?SURF.ROAD:side<=69?SURF.CURB:SURF.GRASS;
    }
    if (x < 0 || y < 0 || x >= WORLD || y >= WORLD) return SURF.GRASS;
    return surface[((y >> 1) << SURF_SHIFT) | (x >> 1)];
  };

  // ---- decorations ---------------------------------------------------------
  let decor = [];
  const inIdxRange = (i, a, b) => {
    const n = ((i - a + N_SAMPLES) % N_SAMPLES);
    return n <= ((b - a + N_SAMPLES) % N_SAMPLES);
  };
  const nearLake = (x, y, pad) =>
    ((x - lake.x) / (lake.rx + pad)) ** 2 + ((y - lake.y) / (lake.ry + pad)) ** 2 < 1;
  const nearShortcut = (x, y, pad) =>
    shortcutOpenings.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < pad * pad);

  // start banner + invisible posts holding it up
  {
    const b = offPt(1, 0);
    decor.push({ type: 'banner', ...b, angle: Math.atan2(at(1).dy, at(1).dx) });
    for (const off of [-72, 72]) {
      const p = offPt(1, off);
      decor.push({ type: 'post', x: p.x, y: p.y, size: 0, invisible: true, solid: true, radius: 9 });
    }
  }
  // Grandstand just past the line, outside the left barrier.
  {
    const p = offPt(14, -164);
    decor.push({ type: 'grandstand', ...p, angle: Math.atan2(at(14).dy, at(14).dx), size: 120, solid: true, radius: 34 });
  }
  // village houses line the boulevard on both sides
  for (let i = 24, v = 0; i < villageEnd - 8; i += 26, v++) {
    for (const side of [-1, 1]) {
      if (rng() < 0.25) continue;
      const idx = i + (side > 0 ? 9 : 0);
      const p = offPt(idx, side * (124 + rng() * 12));
      const angle = Math.atan2(at(idx).dy, at(idx).dx);
      decor.push({ type: 'house', variant: v % 3, ...p, angle, size: 64 + rng() * 10, solid: true, radius: 21 });
      v++;
    }
    if (i % 52 < 26) {
      const lp = offPt(i + 13, (i % 104 < 52 ? 1 : -1) * 76);
      decor.push({ type: 'lamp', x: lp.x, y: lp.y, size: 26, solid: true, radius: 4 });
    }
  }
  // alley houses framing shortcut B (the gap between them IS the alley)
  for (const [pt, ang] of [[scB.points[(scB.points.length * 0.35) | 0], alleyDir], [scB.points[(scB.points.length * 0.65) | 0], alleyDir]]) {
    for (const side of [-1, 1]) {
      decor.push({
        type: 'house', variant: (rng() * 3) | 0, angle: ang,
        x: pt.x - Math.sin(ang) * 78 * side,
        y: pt.y + Math.cos(ang) * 78 * side,
        size: 62, solid: true, radius: 22,
      });
    }
  }
  // The tunnel renderer uses the same cross-sections as the solid posts.
  for (const idx of [tunnel.a, tunnel.b]) {
    for (const off of [-74, 74]) {
      const q = offPt(idx, off);
      decor.push({ type: 'post', x: q.x, y: q.y, size: 0, invisible: true, solid: true, radius: 9 });
    }
  }
  // balloons by the lake shore and the village entrance
  for (const [bx, by] of [[lake.x - lake.rx - 90, lake.y - 120], [lake.x + lake.rx + 70, lake.y + 60], [lake.x, lake.y + lake.ry + 90]]) {
    decor.push({ type: 'balloons', x: bx, y: by, size: 34 });
  }
  {
    const p = offPt(20, -120);
    decor.push({ type: 'balloons', x: p.x, y: p.y, size: 34 });
  }
  // bushes around the lake shore
  for (let k = 0; k < 14; k++) {
    const a = rng() * TAU;
    const x = lake.x + Math.cos(a) * (lake.rx + 70 + rng() * 60);
    const y = lake.y + Math.sin(a) * (lake.ry + 70 + rng() * 60);
    if (surfaceAt(x | 0, y | 0) === SURF.GRASS && !nearShortcut(x, y, 60)) {
      decor.push({ type: 'bush', x, y, size: 16 + rng() * 8 });
    }
  }
  // pine forest everywhere else (skips village, tunnel hill, lake, shortcuts)
  for (let i = 0; i < N_SAMPLES; i += 12) {
    if (rng() < 0.4) continue;
    if (inIdxRange(i, 0, villageEnd) || inIdxRange(i, tunnel.a - 16, tunnel.b + 16)) continue;
    const s = samples[i];
    const side = rng() < 0.5 ? 1 : -1;
    const dist = ROAD_W / 2 + 80 + rng() * 150;
    const x = s.x - s.dy * dist * side;
    const y = s.y + s.dx * dist * side;
    if (x < 60 || y < 60 || x > WORLD - 60 || y > WORLD - 60) continue;
    if (surfaceAt(x | 0, y | 0) !== SURF.GRASS) continue;
    if (nearLake(x, y, 120) || nearShortcut(x, y, 90)) continue;
    decor.push({ type: 'tree', variant: (rng() * 3) | 0, x, y, size: 30 + rng() * 14, solid: true, radius: 9 });
  }
  // A second, non-colliding treeline gives the bends parallax. Keep these
  // well behind barriers, clear of crossovers, shortcuts and the lake.
  const woods = mulberry32(420);
  for (let i = villageEnd; i < N_SAMPLES - 75; i += 4) {
    if (inIdxRange(i, tunnel.a - 18, tunnel.b + 18)) continue;
    const forest = i < tunnel.a;
    for (const side of [-1, 1]) {
      if (woods() > (forest ? 0.92 : 0.54)) continue;
      const off = (146 + woods() * 180) * side;
      const p = offPt(i, off);
      if (nearLake(p.x, p.y, 50) || nearShortcut(p.x, p.y, 95) ||
          surfaceAt(p.x | 0, p.y | 0) !== SURF.GRASS ||
          samples.some(s => (s.x - p.x) ** 2 + (s.y - p.y) ** 2 < 138 ** 2)) continue;
      decor.push({ type: 'tree', ...p, variant: i % 3, size: 38 + woods() * 40 });
    }
  }
  // arrow signs before the two sharpest corners
  const curvs = [];
  for (let i = 0; i < N_SAMPLES; i += 6) {
    curvs.push({ i, c: curvatureAt(samples, i, 16) });
  }
  curvs.sort((a, b) => Math.abs(b.c) - Math.abs(a.c));
  const used = [];
  for (const cv of curvs) {
    if (used.length >= 2) break;
    if (used.some((u) => Math.min(Math.abs(u - cv.i), N_SAMPLES - Math.abs(u - cv.i)) < 80)) continue;
    used.push(cv.i);
    const before = (cv.i - 26 + N_SAMPLES) % N_SAMPLES;
    for (let k = 0; k < 3; k++) {
      const s = samples[(before + k * 8) % N_SAMPLES];
      const side = cv.c > 0 ? -1 : 1; // outside of the turn
      decor.push({
        type: 'sign',
        dir: Math.sign(cv.c),
        x: s.x - s.dy * (ROAD_W / 2 + 26) * side,
        y: s.y + s.dx * (ROAD_W / 2 + 26) * side,
        size: 24,
      });
    }
  }

  for (const i of [42, 102, tunnel.b+42, scA.entry-63, scA.exit+33]) {
    const s=at(i);
    const side = i%3 ? -1 : 1;
    decor.push({type:'landmark', ...offPt(i,side*172),angle:Math.atan2(s.dy,s.dx),size:120});
  }
  if (neon) {
    for (const d of decor) {
      if (d.type === 'tree') {
        d.type = 'tower';
        d.angle = 0;
        d.size = d.solid ? 30 : 60;
      }
      if (d.type === 'house') d.type = 'tower';
    }
  }
  // Check the whole route, not just the bend that spawned the scenery.
  const clearSite = (x,y,radius) =>
    !nearShortcut(x,y,radius+43) &&
    !samples.some(p=>(p.x-x)**2+(p.y-y)**2 < (radius+70)**2);
  decor=decor.filter(d=>{
    const radius={house:40,tower:d.size*.6,tree:d.size*.45,bush:d.size*.72,
      landmark:92,grandstand:67,lamp:5,sign:15}[d.type];
    if(!radius)return true;
    if(!clearSite(d.x,d.y,radius))return false;
    if(d.type==='house'||d.type==='tower')d.radius=radius*.8;
    d.footprint=radius;
    return true;
  });
  const obstacles=decor.filter(d=>d.footprint>=10 && d.type!=='sign' && d.type!=='bush');
  function cameraClearance(x,y,dx,dy,arm){
    for(const d of obstacles){
      const u=x-d.x,v=y-d.y;
      const along=u*dx+v*dy,r=d.footprint+6;
      if(along<=0||along>arm+r)continue;
      const side=u*dy-v*dx;
      if(Math.abs(side)<r)arm=Math.min(arm,Math.max(44,along-Math.sqrt(r*r-side*side)));
    }
    return arm;
  }
  // Profiled cross-sections shared by projection, physics and the road mesh.
  const mountain=['castle','canyon','forge','orbit'].includes(id);
  const bankScale=['wind','orbit'].includes(id)?1.95:1.34;
  const rises = [
    [...bridge, id==='castle'?0:18, 0],
    neon ? [crossing.upper-79,crossing.upper+79,162,.035] :
      [anchor(2)+24, anchor(4)+20, mountain?158:snow?185:id==='coast'?140:96,.09],
    neon ? [anchor(4)+18,anchor(6)-8,64,.055] :
      [anchor(5)-16, anchor(6)+34, mountain?112:snow?86:49, .075],
    [neon?crossing.lower+43:anchor(6)+38, tunnel.a-18, mountain?108:snow?96:48, .065],
    [tunnel.b+12, id==='castle'?anchor(14)+8:hairpinExit-10, id==='castle'?174:mountain?68:snow ? 37 : 25, .075],
  ].filter(([a,b]) => b-a >= 28);
  const elevationBins = new Map();
  const bin = (x,y) => (x>>7) + (y>>7)*64;
  for (const [start,end,height,bank] of rises) {
    for (let i=start; i<=end; i++) {
      const f=(i-start)/(end-start);
      const summit=id==='castle' && start===tunnel.b+12 ? .69 : .5;
      const progress=f<summit ? f/(2*summit) : .5+(f-summit)/(2-2*summit);
      const s=at(i), shape=Math.sin(Math.PI*progress)**2;
      s.elevation = height * shape;
      s.grade = height*Math.PI*Math.sin(2*Math.PI*progress)/((end-start)*length/N_SAMPLES*(f<summit?2*summit:2-2*summit));
      s.bank = -bank * bankScale * shape * Math.tanh(curvatureAt(samples,i-9,18)*4);
      if (i===end) continue;
      for(let x=s.x-132;x<=s.x+260;x+=128) for(let y=s.y-132;y<=s.y+260;y+=128) {
        const key=bin(x,y);
        if(!elevationBins.has(key)) elevationBins.set(key,[]);
        elevationBins.get(key).push(i);
      }
    }
  }
  function moveBridge(t){
    if(id!=='castle')return;
    const [start,end]=bridge;
    const lift=23*(1-Math.cos(t*.58));
    const slope=lift*2/((end-start)*length/N_SAMPLES);
    for(let i=start;i<=end;i++){
      const progress=(i-start)/(end-start);
      samples[i].elevation=lift*(1-Math.abs(2*progress-1));
      samples[i].grade=progress<.5?slope:-slope;
    }
  }
  const elevationAt = (x, y, hint) => {
    if(underDeck(hint))return 0;
    const indices = elevationBins.get(bin(x,y));
    if (!indices) return 0;
    let best = 124**2, z=0;
    for(const i of indices) {
      const a=samples[i], b=samples[i+1];
      const dx=b.x-a.x, dy=b.y-a.y;
      const f=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
      const dist=(x-a.x-f*dx)**2+(y-a.y-f*dy)**2;
      if(dist>=best) continue;
      best=dist;
      const lateral=(y-a.y)*a.dx-(x-a.x)*a.dy;
      z=a.elevation+(b.elevation-a.elevation)*f+lateral*(a.bank+(b.bank-a.bank)*f);
    }
    return z;
  };
  const itemBoxes = [];
  for (const idx of [60, (tunnel.b + 45) % N_SAMPLES, (scA.entry - 40 + N_SAMPLES) % N_SAMPLES]) {
    for (const off of [-34, 0, 34]) {
      const s = samples[idx];
      itemBoxes.push({
        x: s.x - s.dy * off,
        y: s.y + s.dx * off,
        respawn: 0,
      });
    }
  }

  // ---- minimap -------------------------------------------------------------
  const minimap = canvas();
  minimap.width = minimap.height = 64;
  {
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (const s of samples) {
      minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
      minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y);
    }
    const pad = 5;
    const sc2 = Math.min((64 - pad * 2) / (maxX - minX), (64 - pad * 2) / (maxY - minY));
    const ox = (64 - (maxX - minX) * sc2) / 2 - minX * sc2;
    const oy = (64 - (maxY - minY) * sc2) / 2 - minY * sc2;
    const mg = minimap.getContext('2d');
    mg.beginPath();
    for (let i = 0; i < N_SAMPLES; i += 4) {
      const s = samples[i];
      const x = s.x * sc2 + ox, y = s.y * sc2 + oy;
      if (i === 0) mg.moveTo(x, y); else mg.lineTo(x, y);
    }
    mg.closePath();
    mg.lineWidth = 6; mg.strokeStyle = 'rgba(10,10,20,0.75)'; mg.stroke();
    mg.lineWidth = 3; mg.strokeStyle = '#cfcfd8'; mg.stroke();
    // lake
    mg.fillStyle = 'rgba(70,120,210,0.85)';
    mg.beginPath();
    mg.ellipse(lake.x * sc2 + ox, lake.y * sc2 + oy, lake.rx * sc2, lake.ry * sc2, 0.2, 0, TAU);
    mg.fill();
    // dirt shortcuts
    mg.lineWidth = 1.5;
    mg.strokeStyle = 'rgba(190,150,90,0.9)';
    for (const sc of shortcuts) {
      mg.beginPath();
      mg.moveTo(sc.points[0].x * sc2 + ox, sc.points[0].y * sc2 + oy);
      for (const p of sc.points) mg.lineTo(p.x * sc2 + ox, p.y * sc2 + oy);
      mg.stroke();
    }
    // tunnel section darker
    mg.lineWidth = 3;
    mg.strokeStyle = '#55506a';
    mg.beginPath();
    for (let i = tunnel.a; i <= tunnel.b; i += 4) {
      const s = at(i);
      if (i === tunnel.a) mg.moveTo(s.x * sc2 + ox, s.y * sc2 + oy);
      else mg.lineTo(s.x * sc2 + ox, s.y * sc2 + oy);
    }
    mg.stroke();
    // start tick
    const s0 = samples[0];
    mg.fillStyle = '#ffd83d';
    mg.fillRect(s0.x * sc2 + ox - 2, s0.y * sc2 + oy - 2, 4, 4);
    minimap.toWorld = null;
    minimap.mapX = (x) => x * sc2 + ox;
    minimap.mapY = (y) => y * sc2 + oy;
  }

  return {
    ...TRACKS.find(t => t.id === id),
    mirror, puddles, anchor, crossing, onDeck, underDeck, moveBridge, bridge, ice, elevationAt, rises, jumpIdx,
    surfaceAt,clearSite,cameraClearance,
    samples,
    length,
    boostPads,
    itemBoxes,
    decor,
    billboards: decor.filter(d => !d.invisible && d.angle == null),
    animated: decor.filter(d => ['house','grandstand','banner'].includes(d.type)),
    wallSegments,
    solids: decor.filter((d) => d.solid),
    tunnels: [tunnel],
    shortcuts,
    lake,
    minimap,
    startGrid(n) {
      const grid = [];
      for (let i = 0; i < n; i++) {
        const idx = (N_SAMPLES - 16 - Math.floor(i / 2) * 6 + N_SAMPLES) % N_SAMPLES;
        const s = samples[idx];
        const off = (i % 2 === 0 ? -1 : 1) * 24;
        grid.push({
          x: s.x - s.dy * off,
          y: s.y + s.dx * off,
          heading: Math.atan2(s.dy, s.dx),
          idx,
        });
      }
      return grid;
    },
  };
}

export function nearestSampleIdx(track, x, y, hint, wide = false) {
  const samples = track.samples;
  if(track.skyway)return track.locate(x,y,hint).index;
  // Project progress along a shortcut, not across the nearest hairpin.
  for (const sc of track.shortcuts || []) {
    if (!sc.distances || (hint != null && (hint < sc.entry-20 || hint > sc.exit+40))) continue;
    let best=31**2, dist=-1;
    for(let j=1;j<sc.points.length;j++) {
      const a=sc.points[j-1], b=sc.points[j];
      const dx=b.x-a.x, dy=b.y-a.y;
      const f=Math.min(1,Math.max(0,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
      const d=(x-a.x-f*dx)**2+(y-a.y-f*dy)**2;
      if (d>=best) continue;
      best=d;
      dist=sc.distances[j-1]+f*(sc.distances[j]-sc.distances[j-1]);
    }
    const len=sc.distances.at(-1);
    if (dist>12 && dist<len-12) return Math.round(sc.entry+(sc.exit-sc.entry)*dist/len);
  }
  if (hint == null) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < N_SAMPLES; i += 4) {
      const s = samples[i];
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    hint = best;
  }
  const win = wide ? 90 : 24;
  let best = hint, bd = Infinity;
  for (let k = -win; k <= win; k++) {
    const i = (hint + k + N_SAMPLES) % N_SAMPLES;
    const s = samples[i];
    const d = (s.x - x) ** 2 + (s.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
