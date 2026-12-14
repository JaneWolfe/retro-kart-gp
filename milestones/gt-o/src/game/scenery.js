// A small depth layer for the Mode 7 world. Upright faces are sampled by
// column, horizontal surfaces by row. Textures and tracks are baked once.
import { TUNNEL_HALF } from './track.js';
import { drawText } from '../engine/font.js';
import { HOUSE_PALETTES, makeBanner, makeTunnelPortal } from './sprites.js';

function texture(canvas) {
  const { width, height } = canvas;
  const image = canvas.getContext('2d').getImageData(0, 0, width, height);
  return { width, height, pixels: new Uint32Array(image.data.buffer) };
}

function paint(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  const rect = (color, ...args) => {
    g.fillStyle = color;
    g.fillRect(...args);
  };
  draw(rect, g);
  return texture(c);
}

function sideWall(pal) {
  return paint(48, 52, rect => {
    rect(pal.wall, 0, 22, 48, 30);
    rect('#21193366', 0, 22, 48, 30);
    rect('#231d30', 0, 22, 48, 2);
    rect(pal.trim, 0, 49, 48, 3);
    for (const x of [7, 29]) {
      rect('#282032', x, 29, 12, 13);
      rect('#ffbd71', x + 2, 30, 8, 10);
      rect(pal.trim, x + 5, 30, 1, 11);
      rect(pal.trim, x, 35, 11, 1);
      rect('#eac7a4', x - 1, 42, 14, 1);
    }
  });
}

function tunnelPanel(accent) {
  return paint(90, 88, (rect, g) => {
    rect('#24243a', 0, 0, 90, 88);
    rect('#393852', 0, 12, 90, 53);
    for (let x = 0; x < 90; x += 15) {
      rect('#2a293f', x, 12, 1, 53);
      rect('#4a4760', x + 1, 12, 1, 53);
    }
    rect('#18182d', 0, 61, 90, 20);
    rect('#975740', 0, 63, 90, 5);
    rect(accent, 0, 63, 90, 3);
    rect('#7a7380', 0, 80, 90, 2);
    rect('#16172b', 0, 0, 5, 88);
    rect('#54516a', 5, 0, 2, 88);
    rect('#ffde8c', 8, 71, 7, 3);
    const glow = g.createRadialGradient(45, 19, 3, 45, 19, 44);
    glow.addColorStop(0, 'rgba(255,209,133,0.65)');
    glow.addColorStop(1, 'rgba(255,161,85,0)');
    rect(glow, 0, 0, 90, 64);
    rect('#111423', 29, 15, 32, 8);
    rect('#ffb450', 30, 16, 30, 6);
    rect(accent, 31, 17, 28, 4);
  });
}

function axes(origin, dx, dy) {
  return (u, v) => ({ x: origin.x + u * dx - v * dy, y: origin.y + u * dy + v * dx });
}

function buildFaces(track, sprites) {
  const faces = [];
  let group = null;
  const wall = (a, b, bottom, top, mat, repeat = 1) =>
    faces.push({ a, b, bottom, top, mat, repeat, group });
  const solid = color => paint(1, 1, rect => rect(color, 0, 0, 1, 1));
  const colors = new Map();
  const lid = (a, b, c, d, z, color) => {
    if (!colors.has(color)) colors.set(color, solid(color).pixels[0]);
    faces.push({ a, b, c, d, z, color: colors.get(color), group });
  };
  const frame = solid('#272337');
  const post = paint(8, 56, rect => {
    rect('#393b54', 0, 0, 8, 56);
    rect('#9693a2', 0, 0, 2, 56);
    for (let y = 35; y < 56; y += 6) rect('#ffbb44', 0, y, 8, 3);
  });
  const banner = texture(track.id === 'sunset' ? sprites.banner : makeBanner(track.name));
  const towers = ['#54fdff', '#fc58bf', '#ffc461'].map((light,i) => paint(48, 128, (rect,g) => {
    rect('#15162e', 0, 0, 48, 128);
    rect('#363464', 2, 0, 44, 128);
    for (let y = 8; y < 106; y += 7) {
      rect('#11152e', 4, y, 40, 5);
      for (let x = 6; x < 42; x += 6) {
        if ((x * y + y) % 13 < 7) rect(light, x, y, 4, 3);
      }
    }
    rect(light, 1, 1, 46, 2);
    rect(light, 0, 1, 2, 125);
    rect(light, 0, 107, 48, 3);
    rect('#131531', 8, 114, 32, 14);
    rect('#9fceff', 10, 115, 28, 5);
    rect('#0b0f27', 2, 78, 44, 18);
    rect(light, 2, 78, 44, 1);
    rect(light, 2, 95, 44, 1);
    drawText(g, ['PORT','NEON','PIER'][i], 24, 82, { scale: 2, align: 'center', color: light });
  }));
  const fronts = sprites.houses.map(texture);
  const dock = paint(80,32,(rect,g)=>{
    rect('#af4137',0,0,80,32);
    for(let i=0;i<80;i+=5) rect('#73324a',i,0,2,32);
    rect('#292942',0,6,80,19);
    drawText(g,'DOCK 07',40,10,{scale:2,align:'center',color:'#82fcff'});
  });
  const stone = paint(50,24,rect=>{
    rect('#5f5354',0,0,50,24);
    for(let i=0;i<3;i++) for(let x=-8;x<50;x+=16)
      rect((x+i)%3?'#97827b':'#b59984',x+i%2*8,i*8,15,7);
  });
  const shop = paint(60,20,(rect,g)=>{
    rect('#133a3e',0,0,60,20);
    rect('#ffcf7a',0,0,60,2);
    drawText(g,'CAFE',30,5,{align:'center',scale:2,color:'#ffe5a3'});
  });
  const sides = HOUSE_PALETTES.map(sideWall);
  const tiles = HOUSE_PALETTES.map(pal => paint(24, 2, rect => {
    rect(pal.roof, 0, 0, 24, 2);
    rect('#1c132c44', 0, 0, 24, 2);
    rect('#1c132c55', 0, 1, 24, 1);
  }));
  for (const obj of track.decor) {
    if (obj.angle == null) continue;
    group = obj.type === 'banner' ? null : obj;
    const at = axes(obj, Math.cos(obj.angle), Math.sin(obj.angle));
    if (obj.type === 'landmark') {
      if (track.id === 'neon') {
        const crane = solid('#ffb63d');
        for (const side of [-1,1]) {
          wall(at(30*side,0),at(30*side+6,0),0,132,crane);
          wall(at(60*side,-22),at(60*side,22),0,42,dock);
          wall(at(-60,22*side),at(60,22*side),0,42,dock);
        }
        wall(at(-89,0),at(64,0),112,124,crane);
        wall(at(-80,0),at(-78,0),77,112,frame);
        wall(at(-86,0),at(-72,0),72,80,solid('#6ffcff'));
      } else if (track.id === 'powder') {
        for (let j=-3;j<=3;j++) {
          const height=82+Math.cos(j*2+obj.x)*32;
          const a=at(24*j,0), b=at(24*j+24,0);
          wall(a,b,0,height,stone);
          wall(a,b,height,height+13,solid('#f5ffff'));
        }
      } else {
        wall(at(-75,0),at(75,0),0,23,stone,3);
        for(const s of [-1,1]) wall(at(55*s,0),at(55*s+8,0),0,36,stone);
      }
    } else if (obj.type === 'banner') {
      for (const y of [-72, 72]) {
        for (const sign of [-1, 1]) {
          wall(at(sign * 4, y - 4), at(sign * 4, y + 4), 0, 80, post);
          wall(at(-4, y + sign * 4), at(4, y + sign * 4), 0, 80, frame);
        }
      }
      wall(at(-5, -80), at(-5, 80), 80, 110, banner);
      wall(at(5, 80), at(5, -80), 80, 110, banner);
      lid(at(-5, -80), at(5, -80), at(5, 80), at(-5, 80), 80, '#161931');
      for (const y of [-80, 80]) wall(at(-5, y), at(5, y), 80, 105, frame);
    } else if (obj.type === 'tower') {
      const r = obj.size * 0.42;
      const index = Math.floor(obj.x) % 3;
      const h = 76 + Math.floor(obj.y) % 130;
      for (const sign of [-1, 1]) {
        wall(at(-r, sign * r), at(r, sign * r), 0, h, towers[index]);
        wall(at(sign * r, -r), at(sign * r, r), 0, h, towers[(index + 1) % 3]);
      }
    } else if (obj.type === 'house') {
      const r = obj.size / 2, h = obj.size * 52 / 56;
      const v = obj.variant;
      if (!v && track.id==='sunset') {
        for (const s of [-1,1]) wall(at(-s*25,s*24),at(s*25,s*24),21,36,shop);
      }
      for (const sign of [-1, 1]) {
        wall(at(-sign * r, sign * 23), at(sign * r, sign * 23), 0, h, fronts[v]);
        wall(at(sign * r * 0.86, -23), at(sign * r * 0.86, 23), 0, h, sides[v]);
        // Stacked tile courses follow the gable silhouette all the way to the ridge.
        for (let row = 0; row < 11; row++) {
          const x = sign * r * (1 - row / 11);
          const next = sign * r * (1 - (row + 1) / 11);
          const bottom = h * (28 + 2 * row) / 52;
          const top = h * (30 + 2 * row) / 52;
          wall(at(x, -23), at(x, 23), bottom, top, tiles[v]);
          lid(at(x, -23), at(next, -23), at(next, 23), at(x, 23), top, HOUSE_PALETTES[v].roof);
        }
      }
      lid(at(-r * 0.86, -23), at(r * 0.86, -23), at(r * 0.86, 23), at(-r * 0.86, 23), h * 0.54, HOUSE_PALETTES[v].roof);
    } else if (obj.type === 'grandstand') {
      const stand = texture(sprites.grandstand);
      const end = paint(54, 45, rect => {
        rect('#37344a', 0, 0, 54, 45);
        for (let y = 2; y < 45; y += 8) rect('#57556a', 0, y, 54, 2);
        for (const x of [2, 46]) rect('#242133', x, 0, 5, 45);
        rect('#28253a', 15, 16, 24, 29);
        rect('#244d77', 17, 18, 20, 27);
        rect('#ffce83', 20, 21, 14, 5);
        rect('#131528', 26, 18, 2, 27);
        rect('#ffb952', 14, 11, 26, 2);
      });
      const stripe = paint(24, 10, rect => {
        rect('#782f3d', 0, 0, 24, 10);
        rect('#ebc3a3', 12, 0, 12, 10);
      });
      for (const sign of [-1, 1]) {
        wall(at(-60, sign * 27), at(60, sign * 27), 0, 66, stand);
        wall(at(sign * 57, -27), at(sign * 57, 27), 0, 45, end);
        wall(at(sign * 60, -27), at(sign * 60, 27), 45, 55, stripe, 2);
      }
      lid(at(-60, -27), at(60, -27), at(60, 27), at(-60, 27), 55, '#ad4841');
    }
  }

  group = null;
  const portal = texture(track.id === 'sunset' ? sprites.portal :
    makeTunnelPortal(track.id === 'neon' ? 'PORT LINK' : 'ICE SUMMIT'));
  const panel = tunnelPanel(track.color);
  const rock = paint(96, 140, rect => {
    rect('#51485f', 0, 0, 96, 140);
    for (let i = 0; i < 28; i++) {
      rect(i % 2 ? '#453f55' : '#64566c', i * 37 % 93, 14 + i * 21 % 123, 16, 7);
    }
    rect('#264935', 0, 0, 96, 16);
    rect('#428150', 0, 0, 96, 7);
    for (let x = 0; x < 96; x += 9) rect('#396640', x, 4, 9, x % 17);
    if (track.id !== 'sunset') rect(track.id === 'neon' ? '#364270' : '#effaff',0,0,96,18);
  });
  const section = i => {
    const s = track.samples[i];
    const at = axes(s, s.dx, s.dy);
    return v => at(0, v);
  };
  for (const { a, b } of track.tunnels) {
    for (const end of [a, b]) {
      const p = section(end);
      const sign = end === a ? 1 : -1;
      group = 'portal';
      wall(p(-96 * sign), p(96 * sign), 0, 120, portal);
      group = 'shell';
      for (const side of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const outer = section(end + sign * (j + 1) * 2);
          const inner = section(end + sign * j * 2);
          wall(inner(side * (96 + j * 25)), outer(side * (121 + j * 25)), 0, 110 - 19 * j, rock);
        }
      }
      group = null;
    }
    for (let i = a; i < b; i += 10) {
      const from = section(i), to = section(Math.min(i + 10, b));
      const rib = section(i + 1);
      const w = TUNNEL_HALF;
      group = 'inside';
      wall(from(-w), to(-w), 0, 88, panel);
      wall(to(w), from(w), 0, 88, panel);
      group = 'shell';
      for (const side of [-1, 1]) {
        const height = Math.min(175, 120 + Math.min(i - a, b - i) * 2);
        wall(from(96 * side), to(96 * side), 0, height, rock);
      }
      group = null;
      lid(from(-w), from(w), to(w), to(-w), 88, '#1b1b30');
      lid(from(-w), from(w), rib(w), rib(-w), 87, '#43415a');
      for (const v of [-44, 44]) {
        lid(from(v - 3), from(v + 3), to(v + 3), to(v - 3), 87, '#302d46');
      }
    }
  }

  const [start, end] = track.bridge;
  const accent = solid(track.color);
  for (let i = start; i < end; i++) {
    const p = section(i), q = section(i + 1);
    const z = track.samples[i].elevation;
    for (const y of [-70, 70]) {
      wall(p(y), q(y), 0, z + 8, frame);
      wall(p(y), q(y), z + 8, z + 11, accent);
      if ((i-start)%4 === 0) wall(p(y - 2), p(y + 2), 0, z + 17, frame);
    }
  }
  for (const i of [start + 4, end - 4]) {
    const p = section(i);
    for (const y of [-72, 72]) {
      wall(p(y - 6), p(y + 6), 0, 132, frame);
      wall(p(y - 2), p(y + 2), 0, 130, accent);
    }
    wall(p(-78), p(78), 96, 105, frame);
    wall(p(-78), p(78), 106, 109, accent);
    if (track.id === 'neon') {
      for (let j=0;j<4;j++) {
        const q=section(i+j*2);
        wall(q(-78),q(78),110,113,accent);
      }
    } else if (track.id === 'powder') {
      for (const side of [-1,1]) wall(p(78*side),p(40*side),109,119,solid('#ecfaff'));
    }
  }
  const rail = paint(40, 12, rect => {
    rect(track.id === 'neon' ? '#c82b95' : '#b63139', 0, 0, 40, 12);
    rect(track.id === 'neon' ? '#38e8fb' : '#e3d5ce', 20, 0, 20, 12);
    rect('#fff3dc', 0, 0, 40, 2);
    rect('#281c3455', 0, 6, 40, 1);
    rect('#282538', 0, 10, 40, 2);
    if (track.id === 'powder') {
      rect('#effaff',0,0,40,8);
      rect('#89b6d9',0,8,40,4);
      rect('#34709e',0,1,6,10);
    }
  });
  for (const points of track.wallSegments) {
    for (let i = 0; i < points.length - 1; i += 4) {
      const a = points[i], b = points[Math.min(i + 4, points.length - 1)];
      wall(a, b, 0, 11, rail);
      faces.at(-1).za = track.elevationAt(a.x,a.y);
      faces.at(-1).zb = track.elevationAt(b.x,b.y);
    }
  }
  return faces;
}

// Shared by both views, repainted immediately before each view's sprites.
export class Scenery {
  constructor(track, sprites) {
    this.faces = buildFaces(track, sprites);
    this.decks = track.rises.map(([a,b,,bank]) => {
      const w = bank ? 114 : 70;
      return track.samples.slice(a,b+1).map(s => [-w,w].map(v =>
        ({x:s.x-s.dy*v, y:s.y+s.dx*v, z:s.elevation+s.bank*v})));
    });
    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
  }

  render(ctx, projection, cam) {
    const { w, h, focal, horizonY } = projection;
    if (this.w !== w || this.h !== h) {
      this.w = this.canvas.width = w;
      this.h = this.canvas.height = h;
      this.image = new ImageData(w, h);
      this.pixels = new Uint32Array(this.image.data.buffer);
      this.depth = new Float32Array(w * h);
    }
    this.pixels.fill(0);
    this.depth.fill(Infinity);
    const cos = Math.cos(cam.angle), sin = Math.sin(cam.angle);
    const point = p => {
      const x = p.x - cam.x, y = p.y - cam.y;
      return { u: y * cos - x * sin, d: x * cos + y * sin };
    };
    this.f = focal;
    this.hy = horizonY;
    this.height = cam.height;
    this.back = cam.back;
    for (const deck of this.decks) this.drawDeck(projection, point, deck);
    const slope = w / (2 * focal);
    // Cut away scenery between the chase camera and the driver as a unit.
    // Otherwise a turn against a wall can leave the camera outside the tube.
    let previous, hidden;
    for (const face of this.faces) {
      const group = face.group;
      if (previous !== group) {
        previous = group;
        hidden = false;
        if (group && typeof group === 'object') {
          const center = point(group);
          hidden = center.d < cam.back && Math.abs(center.u) < group.size * 0.58;
        }
      }
      if (hidden) continue;
      const a = point(face.a), b = point(face.b);
      if (Math.max(a.d, b.d) < -180 || Math.min(a.d, b.d) > 2000) continue;
      if (Math.min(Math.abs(a.u), Math.abs(b.u)) > 200 + Math.max(a.d, b.d) * slope &&
          Math.sign(a.u) === Math.sign(b.u)) continue;
      if (face.c) {
        this.horizontal([a, b, point(face.c), point(face.d)], face);
      } else {
        if (Math.max(a.d, b.d) < 5 || Math.min(a.d, b.d) > 1800) continue;
        if (group === 'inside' && a.u * b.d - b.u * a.d > 0) continue;
        if (group === 'shell' && Math.min(a.d, b.d) < cam.back + 8) continue;
        if ((a.u > a.d * slope && b.u > b.d * slope) ||
            (a.u < -a.d * slope && b.u < -b.d * slope)) continue;
        this.vertical(a, b, face);
      }
    }
    this.ctx.putImageData(this.image, 0, 0);
    ctx.drawImage(this.canvas, 0, 0);
  }

  // Rasterize the bridge strip in screen space, interpolating reciprocal
  // depth so the road texture stays registered with the flat approach.
  drawDeck(projection, point, deck) {
    const { w, h, f, height, hy, depth, pixels } = this;
    let prev;
    for (const pair of deck) {
      const center = point(pair[0]);
      if (center.d < -245 || center.d > 1640 || Math.abs(center.u) > 245 + Math.max(0,center.d+245)*w/(2*f)) {
        prev=null;
        continue;
      }
      const row = pair.map(p => {
        const { u, d } = point(p);
        if (d < 5 || d > 1400) return null;
        return { x:w/2 + f*u/d, y:hy + f*(height-p.z)/d, q:1/d, u:p.x/d, v:p.y/d };
      });
      if (prev && row[0] && row[1] && prev[0] && prev[1]) {
        for (const [a,b,c] of [[prev[0],prev[1],row[0]], [row[0],prev[1],row[1]]]) {
          const det = (b.y-c.y)*(a.x-c.x) + (c.x-b.x)*(a.y-c.y);
          if (Math.abs(det) < 0.001) continue;
          const left = Math.max(0,Math.floor(Math.min(a.x,b.x,c.x)));
          const right = Math.min(w,Math.ceil(Math.max(a.x,b.x,c.x)));
          const top = Math.max(0,Math.floor(Math.min(a.y,b.y,c.y)));
          const bottom = Math.min(h,Math.ceil(Math.max(a.y,b.y,c.y)));
          for (let y=top; y<bottom; y++) for (let x=left; x<right; x++) {
            const dx = x+0.5-c.x, dy = y+0.5-c.y;
            const l = ((b.y-c.y)*dx + (c.x-b.x)*dy)/det;
            const m = ((c.y-a.y)*dx + (a.x-c.x)*dy)/det;
            const n = 1-l-m;
            if (Math.min(l,m,n) < -1e-6) continue;
            const d = 1 / (l*a.q + m*b.q + n*c.q);
            const i = y*w+x;
            if (d >= depth[i]) continue;
            const tx = Math.floor(d*(l*a.u + m*b.u + n*c.u));
            const ty = Math.floor(d*(l*a.v + m*b.v + n*c.v));
            pixels[i] = projection.tex[(ty << projection.texShift) | tx];
            depth[i] = d;
          }
        }
      }
      prev = row;
    }
  }

  vertical(a, b, { bottom, top, mat, repeat, group, za = 0, zb = 0 }) {
    const { w, h, hy, height, f, pixels, depth } = this;
    const du = b.u - a.u, dd = b.d - a.d;
    // Clip at the eye plane before dividing. Intersect each column ray
    // with the original segment so a grazing facade doesn't warp.
    const project = p => w / 2 + f * (p.d < 5 ? (p.u + du * (5 - p.d) / dd) / 5 : p.u / p.d);
    const x0 = project(a), x1 = project(b);
    const left = Math.max(0, Math.round(Math.min(x0, x1)));
    const right = Math.min(w, Math.round(Math.max(x0, x1)));
    for (let x = left; x < right; x++) {
      const ray = (x + 0.5 - w / 2) / f;
      const t = (a.d * ray - a.u) / (du - dd * ray);
      const d = a.d + dd * t;
      if (d < 5 || (group === 'portal' && d < this.back - 12)) continue;
      const relative = height - za - t*(zb-za);
      const y0 = hy + (relative - top) * f / d;
      const y1 = hy + (relative - bottom) * f / d;
      const tx = Math.min(mat.width - 1, Math.floor(t * repeat * mat.width) % mat.width);
      const step = mat.height / (y1 - y0);
      const end = Math.min(h, Math.round(y1));
      for (let y = Math.max(0, Math.round(y0)); y < end; y++) {
        const i = y * w + x;
        if (d >= depth[i]) continue;
        const ty = Math.floor((y + 0.5 - y0) * step);
        const color = mat.pixels[ty * mat.width + tx];
        if (color >>> 24) {
          depth[i] = d;
          pixels[i] = color;
        }
      }
    }
  }

  horizontal(points, { z, color }) {
    const { w, h, hy, height, f, pixels, depth } = this;
    let near = Infinity, far = 0;
    for (const p of points) {
      near = Math.min(near, p.d);
      far = Math.max(far, p.d);
    }
    if (far < 5 || near > 1800 || z === height) return;
    const k = (height - z) * f;
    const a = hy + k / Math.max(near, 5), b = hy + k / far;
    const end = Math.min(h, Math.round(Math.max(a, b)));
    for (let y = Math.max(0, Math.round(Math.min(a, b))); y < end; y++) {
      const d = k / (y + 0.5 - hy);
      let left = w, right = 0;
      let prev = points[3];
      for (const p of points) {
        if ((prev.d > d) !== (p.d > d)) {
          const u = prev.u + (p.u - prev.u) * (d - prev.d) / (p.d - prev.d);
          const x = Math.round(w / 2 + f * u / d);
          left = Math.min(left, x);
          right = Math.max(right, x);
        }
        prev = p;
      }
      for (let x = Math.max(0, left); x < Math.min(w, right); x++) {
        const i = y * w + x;
        if (d < depth[i]) {
          depth[i] = d;
          pixels[i] = color;
        }
      }
    }
  }

  // Only build a clip path where a foreground surface crosses a billboard.
  // Group covered pixels into spans, keeping the usual clear case cheap.
  clip(ctx, p, radius, rise) {
    const { w, h, depth } = this;
    const x0 = Math.max(0, Math.floor(p.x - radius));
    const x1 = Math.min(w, Math.ceil(p.x + radius));
    const y0 = Math.max(0, Math.floor(p.y - rise));
    const y1 = Math.min(h, Math.ceil(p.y + radius));
    if (x0 >= x1 || y0 >= y1) return 'hidden';
    let covered = 0;
    let path;
    for (let y = y0; y < y1; y++) {
      let x = x0;
      while (x < x1) {
        if (depth[y * w + x] >= p.depth) { x++; continue; }
        const start = x;
        while (x < x1 && depth[y * w + x] < p.depth) x++;
        covered += x - start;
        if (!path) {
          path = new Path2D();
          path.rect(0, 0, w, h);
        }
        path.rect(start, y, x - start, 1);
      }
    }
    if (!path) return 'clear';
    if (covered === (x1 - x0) * (y1 - y0)) return 'hidden';
    ctx.save();
    ctx.clip(path, 'evenodd');
    return 'partial';
  }
}
