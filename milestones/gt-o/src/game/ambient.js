// World-anchored details are projected into the same depth layer as the road.
export function drawDetails(ctx, race, view) {
  const { cam } = view;
  const { track, mode7, game } = race;
  const t = race.calm ? 0 : race.time;
  const mark = (x, y, z, w, h, color) => {
    const p = mode7.project(cam, x, y);
    if (!p || p.depth > 850 || p.depth < 40) return;
    const px = Math.round(p.x), py = Math.round(p.y - z * p.scale);
    if (px < 0 || px >= mode7.w || py < 0 || py >= mode7.h) return;
    if (game.scenery.depth[py * mode7.w + px] < p.depth - 2) return;
    ctx.fillStyle = color;
    ctx.fillRect(px,py,Math.max(1,Math.round(w*p.scale)),Math.max(1,Math.round(h*p.scale)));
  };
  for (const d of track.animated) {
    if (d.type === 'house') {
      for (let i = 0; i < 4; i++) {
        const f = (t * 0.36 + i / 4 + d.x) % 1;
        mark(d.x + 12 + f*18, d.y, d.size * 0.85 + f*47, 4+f*7, 5+f*5, 'rgba(230,231,244,' + (1-f)*0.52 + ')');
      }
    } else if (d.type === 'grandstand') {
      const dx = Math.cos(d.angle), dy = Math.sin(d.angle);
      for (let j = -5; j <= 5; j++) {
        const z = 30 + Math.sin(t * 6 + j * 1.7) * 3;
        mark(d.x + dx*j*9 - dy*29, d.y + dy*j*9 + dx*29,z,4,5,j%2?'#ffd954':'#63f7fc');
      }
    } else if (d.type === 'banner') {
      for (const side of [-1,1]) {
        const x = d.x - Math.sin(d.angle)*side*72;
        const y = d.y + Math.cos(d.angle)*side*72;
        mark(x,y,127,1,23,'#e9ecff');
        for (let j=0;j<9;j++) mark(x+j*2,y+j,127 + 1.5*Math.sin(t*6-j*0.8),2.6,9,side>0?'#48ebdb':'#ff5056');
      }
    }
  }
  const lake = track.lake;
  if (Math.abs(lake.x-cam.x)>lake.rx+860 || Math.abs(lake.y-cam.y)>lake.ry+860) return;
  for (let i=0;i<75;i++) {
    const a = i*2.4, radius = (i%17)/19;
    mark(lake.x + Math.cos(a)*lake.rx*radius + Math.sin(t+i)*10,
      lake.y + Math.sin(a)*lake.ry*radius,1,10+8*Math.sin(t*2+i),1,'#9eeafa');
  }
}

export function drawWeather(ctx, race, view, W, H) {
  if (view.tunnelT > 0.5) return;
  const { weather, sky } = race.game;
  const t = race.calm ? 0 : race.time;
  const rush = race.calm ? 0 : Math.max(0,view.player.speed/300);
  if (sky !== 'NIGHT' && weather === 'CLEAR' && !race.calm) {
    ctx.fillStyle = '#292341';
    for (let i=0;i<4;i++) {
      const x = Math.floor(((t*13 + i*13 - view.cam.angle*70) % W + W)%W);
      const y = Math.floor(H*0.18 + i*3 + Math.sin(t+i)*3);
      const dy = Math.sin(t*5+i)>0?1:-1;
      ctx.fillRect(x,y,2,1);
      ctx.fillRect(x-2,y+dy,2,1);
      ctx.fillRect(x+2,y+dy,2,1);
    }
  }
  if (weather === 'CLEAR') return;
  const rain = weather === 'RAIN';
  ctx.fillStyle = rain ? '#bbdcff85' : '#ffffffdb';
  const count = (race.calm ? 20 : 100) * W * H / (426*240);
  for (let i=0;i<count;i++) {
    const speed = 1 + (i%4)*0.18;
    const fall = t * speed * (rain?170:32);
    const y = Math.floor((i*73.53 + fall)%H);
    const x0 = ((i*137.32 + (rain ? -fall*0.24 : Math.sin(i+t)*11) - view.cam.angle*50)%W+W)%W;
    const parallax = (x0-W/2)*rush*(y/H-.3)*speed*.4;
    const x = Math.floor(x0+parallax);
    if (rain) {
      const length = 2+Math.round(speed*rush*2);
      ctx.fillRect(x+1,y,1,length);
      ctx.fillRect(x+Math.round(parallax*.05),y+length,1,length);
    } else {
      const n = i%3 ? 1 : 2;
      ctx.fillRect(x,y,n,n);
    }
  }
}

// Project two pools along the asphalt; only expose pixels with ground depth.
export function headlights(ctx, projection, cam, kart, depth) {
  const {w,h,horizonY}=projection;
  const forward=Math.cos(kart.heading), side=Math.sin(kart.heading);
  for(const sign of [-1,1]) {
    const originX=kart.x-side*sign*8, originY=kart.y+forward*sign*8;
    const p=projection.project(cam,originX+forward*25,originY+side*25);
    const q=projection.project(cam,originX+forward*215,originY+side*215);
    if(!p || !q || p.y<=q.y) continue;
    const light=ctx.createLinearGradient(p.x,p.y,q.x,q.y);
    light.addColorStop(0,'#fffcd530');
    light.addColorStop(.54,'#ffedb543');
    light.addColorStop(1,'#fffad300');
    ctx.fillStyle=light;
    ctx.beginPath();
    for(let y=Math.max(horizonY+1,Math.ceil(q.y));y<Math.min(h,p.y);y++){
      const t=(p.y-y)/(p.y-q.y);
      const cx=p.x+(q.x-p.x)*t;
      const radius=(1-t)*12*p.scale+t*51*q.scale;
      const d=1/((1-t)/p.depth+t/q.depth);
      let start=-1;
      const end=Math.min(w,Math.ceil(cx+radius));
      for(let x=Math.max(0,Math.floor(cx-radius));x<=end;x++) {
        const clear=x<end && depth[y*w+x]>=d-14;
        if(clear && start<0) start=x;
        if(!clear && start>=0) {ctx.rect(start,y,x-start,1);start=-1;}
      }
    }
    ctx.fill();
  }
}
