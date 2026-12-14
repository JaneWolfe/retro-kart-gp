import { assets } from '../engine/assets.js';
import { TAU } from '../engine/math.js';
import { drawText } from '../engine/font.js';

const SS = 4; // supersample factor

function downscale(big, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(big, 0, 0, w, h);
  return c;
}

export const KART_FW = 96;
export const KART_FH = 52;
export const KART_FRAMES = 40;

export function makeKartSheet(colors) {
  const sheet = document.createElement('canvas');
  sheet.width = KART_FW * KART_FRAMES;
  sheet.height = KART_FH * 2;
  const ctx = sheet.getContext('2d');
  const atlas = assets.images.get('gt');
  if (!atlas) throw new Error('Missing local GT atlas');
  ctx.drawImage(atlas, 0, 0);
  const pixels = ctx.getImageData(0, 0, sheet.width, KART_FH);
  const d = pixels.data;
  const paint = [0, colors.body, colors.accent, '#ff2824'].map(c => c && parseInt(c.slice(1), 16));
  const lamps = [];
  for (let i = 0; i < d.length; i += 4) {
    const channel = 255 - d[i];
    if (channel < 1 || channel > 3 || d[i+1]) continue;
    if (channel === 3) lamps.push(i);
    const shade = channel === 3 ? .76 : d[i+2] / 200;
    for (let j = 0; j < 3; j++) {
      d[i+j] = ((paint[channel] >> (16-j*8)) & 255) * shade + Math.max(0, shade-.92)*165;
    }
  }
  ctx.putImageData(pixels,0,0);
  for (const i of lamps) d.set([255,95,54],i);
  ctx.putImageData(pixels,0,KART_FH);
  return sheet;
}

export function makeItemBox() {
  const s = 18, big = document.createElement('canvas');
  big.width = big.height = s * SS;
  const g = big.getContext('2d');
  const c = (s * SS) / 2;
  g.save();
  g.translate(c, c);
  g.rotate(Math.PI / 4);
  const grad = g.createLinearGradient(-c * 0.6, -c * 0.6, c * 0.6, c * 0.6);
  grad.addColorStop(0, '#3ee0d8');
  grad.addColorStop(0.5, '#7a5cff');
  grad.addColorStop(1, '#ff5ca8');
  g.fillStyle = grad;
  g.globalAlpha = 0.88;
  g.fillRect(-c * 0.58, -c * 0.58, c * 1.16, c * 1.16);
  g.globalAlpha = 1;
  g.strokeStyle = '#ffffff';
  g.lineWidth = SS;
  g.strokeRect(-c * 0.58, -c * 0.58, c * 1.16, c * 1.16);
  g.restore();
  const small = downscale(big, s, s);
  const sg = small.getContext('2d');
  drawText(sg, '?', s / 2, s / 2 - 2.5, { color: '#ffffff', align: 'center', shadow: '#303060' });
  return small;
}

export function makeTree(rng, snow = false) {
  const w = 26, h = 42;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  const cx = (w * SS) / 2;
  g.fillStyle = '#6b4226';
  g.fillRect(cx - 2 * SS, (h - 16) * SS, 4 * SS, 16 * SS);
  const greens = snow ? ['#edffff', '#b9e1f9', '#3b7281'] : ['#1d6e35', '#27843f', '#33994a'];
  let top = 2 * SS;
  for (let i = 0; i < 3; i++) {
    const half = (6 + i * 2.6) * SS * (0.9 + rng() * 0.2);
    const bh = 13 * SS;
    g.fillStyle = greens[i];
    g.beginPath();
    g.moveTo(cx, top);
    g.lineTo(cx - half, top + bh);
    g.lineTo(cx + half, top + bh);
    g.closePath();
    g.fill();
    g.fillStyle = snow ? '#6c96b9' : '#143f38';
    g.beginPath();
    g.moveTo(cx,top);
    g.lineTo(cx+half,top+bh);
    g.lineTo(cx+SS,top+bh-SS);
    g.fill();
    top += 8 * SS;
  }
  return downscale(big, w, h);
}

export function makeSign(dir) { // dir: -1 chevron points left, 1 right
  const w = 20, h = 26;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  const cx = (w * SS) / 2;
  g.fillStyle = '#777';
  g.fillRect(cx - 1.5 * SS, 12 * SS, 3 * SS, 14 * SS);
  g.fillStyle = '#e8b020';
  g.fillRect(cx - 9 * SS, 0, 18 * SS, 13 * SS);
  g.strokeStyle = '#222';
  g.lineWidth = SS;
  g.strokeRect(cx - 9 * SS, 0, 18 * SS, 13 * SS);
  g.strokeStyle = '#222';
  g.lineWidth = 2.5 * SS;
  for (const off of [-4, 2]) {
    g.beginPath();
    g.moveTo(cx + (off - 2 * dir) * SS, 2.5 * SS);
    g.lineTo(cx + (off + 2 * dir) * SS, 6.5 * SS);
    g.lineTo(cx + (off - 2 * dir) * SS, 10.5 * SS);
    g.stroke();
  }
  return downscale(big, w, h);
}

export const HOUSE_PALETTES = [
  { wall: '#d8c8a8', roof: '#a04038', trim: '#7a5c3a' },
  { wall: '#b8c8d8', roof: '#3a5a8a', trim: '#5a6a7a' },
  { wall: '#d8b890', roof: '#6a8a4a', trim: '#8a6a4a' },
];

export function makeHouse(variant) {
  const w = 56, h = 52;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  const pal = HOUSE_PALETTES[variant % HOUSE_PALETTES.length];
  const W2 = w * SS;
  // walls
  g.fillStyle = pal.wall;
  g.fillRect(4 * SS, 22 * SS, (w - 8) * SS, (h - 22) * SS);
  g.strokeStyle = '#2a2430';
  g.lineWidth = SS;
  g.strokeRect(4 * SS, 22 * SS, (w - 8) * SS, (h - 22) * SS);
  // roof
  g.fillStyle = pal.roof;
  g.beginPath();
  g.moveTo(0, 24 * SS);
  g.lineTo(W2 / 2, 2 * SS);
  g.lineTo(W2, 24 * SS);
  g.closePath();
  g.fill();
  g.strokeStyle = '#241c28';
  g.stroke();
  // roof shading stripes
  g.fillStyle = 'rgba(0,0,0,0.15)';
  for (let i = 0; i < 4; i++) {
    g.fillRect((6 + i * 12) * SS, (8 + i * 4) * SS, 8 * SS, 2 * SS);
  }
  // chimney
  g.fillStyle = pal.trim;
  g.fillRect((w - 18) * SS, 4 * SS, 6 * SS, 12 * SS);
  // door
  g.fillStyle = pal.trim;
  g.fillRect((w / 2 - 5) * SS, (h - 16) * SS, 10 * SS, 16 * SS);
  g.fillStyle = '#ffd83d';
  g.fillRect((w / 2 + 1) * SS, (h - 9) * SS, 2 * SS, 2 * SS);
  // lit windows
  g.fillStyle = '#ffd27a';
  for (const wx of [10, w - 18]) {
    g.fillRect(wx * SS, 28 * SS, 8 * SS, 8 * SS);
    g.strokeStyle = '#2a2430';
    g.strokeRect(wx * SS, 28 * SS, 8 * SS, 8 * SS);
  }
  return downscale(big, w, h);
}

export function makeGrandstand() {
  const w = 96, h = 50;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  // stand body
  g.fillStyle = '#5a5a68';
  g.fillRect(2 * SS, 16 * SS, (w - 4) * SS, (h - 16) * SS);
  g.strokeStyle = '#23232e';
  g.lineWidth = SS;
  g.strokeRect(2 * SS, 16 * SS, (w - 4) * SS, (h - 16) * SS);
  // tiered rows of crowd (random bright pixels)
  const crowd = ['#ff6a5e', '#ffd83d', '#4fe3c0', '#b08aff', '#f0f0f0', '#e8915a'];
  let seed = 12345;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let row = 0; row < 3; row++) {
    const ry = (20 + row * 9) * SS;
    g.fillStyle = '#3c3c48';
    g.fillRect(4 * SS, ry + 5 * SS, (w - 8) * SS, 3 * SS);
    for (let cx = 6; cx < w - 6; cx += 4) {
      if (rnd() < 0.82) {
        g.fillStyle = crowd[(rnd() * crowd.length) | 0];
        g.fillRect(cx * SS, ry, 3 * SS, 4 * SS);
      }
    }
  }
  // striped awning
  for (let cx = 0; cx < w; cx += 12) {
    g.fillStyle = (cx / 12) % 2 ? '#e8e4dc' : '#cf3a30';
    g.fillRect(cx * SS, 8 * SS, 12 * SS, 8 * SS);
  }
  g.fillStyle = '#23232e';
  g.fillRect(0, 14 * SS, w * SS, 2 * SS);
  return downscale(big, w, h);
}

export function makeBanner(name = 'SUNSET GP') {
  // drawn at 1x — mostly rectangles and text, supersampling would blur it
  const w = 150, h = 28;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  // board
  g.fillStyle = '#1c4a8a';
  g.fillRect(0, 4, w, 24);
  g.strokeStyle = '#101820';
  g.strokeRect(0.5, 4.5, w - 1, 23);
  // checker trim
  for (let cx = 0; cx < w; cx += 5) {
    g.fillStyle = (cx / 5) % 2 ? '#f0f0ee' : '#1c1c20';
    g.fillRect(cx, 4, 5, 3);
    g.fillStyle = (cx / 5) % 2 ? '#1c1c20' : '#f0f0ee';
    g.fillRect(cx, 25, 5, 3);
  }
  drawText(g, name, w / 2, 9, { align: 'center', scale: 2, color: '#ffd83d', shadow: '#0a1020' });
  // little flags on the posts
  g.fillStyle = '#ff6a5e';
  g.beginPath(); g.moveTo(4, 0); g.lineTo(14, 3); g.lineTo(4, 6); g.fill();
  g.fillStyle = '#4fe3c0';
  g.beginPath(); g.moveTo(w - 4, 0); g.lineTo(w - 14, 3); g.lineTo(w - 4, 6); g.fill();
  return c;
}

export function makeTunnelPortal(name = 'RIDGE PASS') {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 120;
  const g = c.getContext('2d');
  // A transparent 136 x 88 opening, aligned with the tube's inner edges.
  g.fillStyle = '#302c46';
  g.fillRect(0, 0, 192, 120);
  for (let row = 0; row < 15; row++) {
    for (let col = -1; col < 12; col++) {
      g.fillStyle = ['#68627c', '#706b83', '#78728a'][(row * 7 + col * 5 + 6) % 3];
      g.fillRect(col * 16 + (row % 2) * 8, row * 8, 15, 7);
    }
  }
  g.fillStyle = '#bcb6bd';
  g.fillRect(0, 0, 192, 4);
  g.fillRect(20, 24, 152, 96);
  g.fillStyle = '#282539';
  g.fillRect(24, 28, 144, 92);
  g.fillRect(50, 6, 92, 16);
  drawText(g, name, 96, 9, { align: 'center', scale: 2, color: '#ffda80' });
  for (const x of [11, 177]) {
    for (let y = 42; y < 120; y += 12) {
      g.fillStyle = '#ffbd4d';
      g.fillRect(x - 4, y, 10, 5);
    }
  }
  g.clearRect(28, 32, 136, 88);
  return c;
}

export function makeBalloons() {
  const w = 30, h = 42;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  const cols = ['#ff5c5c', '#ffd83d', '#4f9cff'];
  const pos = [[8, 8], [20, 6], [14, 14]];
  g.strokeStyle = 'rgba(240,240,240,0.8)';
  g.lineWidth = SS * 0.8;
  pos.forEach(([bx, by], i) => {
    g.beginPath();
    g.moveTo(bx * SS, (by + 6) * SS);
    g.lineTo((w / 2) * SS, (h - 6) * SS);
    g.stroke();
    g.fillStyle = cols[i];
    g.beginPath();
    g.ellipse(bx * SS, by * SS, 6 * SS, 7 * SS, 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect((bx - 2) * SS, (by - 3) * SS, 2 * SS, 2 * SS);
  });
  g.fillStyle = '#7a5c3a';
  g.fillRect((w / 2 - 4) * SS, (h - 7) * SS, 8 * SS, 6 * SS);
  return downscale(big, w, h);
}

export function makeLamp() {
  const w = 12, h = 30;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  g.fillStyle = '#3c3c48';
  g.fillRect((w / 2 - 1) * SS, 6 * SS, 2 * SS, (h - 6) * SS);
  g.fillRect((w / 2 - 3) * SS, (h - 2) * SS, 6 * SS, 2 * SS);
  // warm glow
  g.fillStyle = 'rgba(255,210,122,0.35)';
  g.beginPath();
  g.arc((w / 2) * SS, 5 * SS, 5 * SS, 0, TAU);
  g.fill();
  g.fillStyle = '#ffd27a';
  g.beginPath();
  g.arc((w / 2) * SS, 5 * SS, 2.5 * SS, 0, TAU);
  g.fill();
  return downscale(big, w, h);
}

export function makeBush(rng) {
  const w = 22, h = 16;
  const big = document.createElement('canvas');
  big.width = w * SS; big.height = h * SS;
  const g = big.getContext('2d');
  for (const [bx, by, r] of [[7, 10, 6], [14, 9, 6.5], [11, 6, 5]]) {
    g.fillStyle = ['#27843f', '#1d6e35', '#33994a'][(rng() * 3) | 0];
    g.beginPath();
    g.arc(bx * SS, by * SS, r * SS, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ['#ff8ab0', '#ffd83d', '#f0f0f0'][(rng() * 3) | 0];
    g.fillRect((4 + rng() * 14) * SS, (4 + rng() * 8) * SS, 1.5 * SS, 1.5 * SS);
  }
  return downscale(big, w, h);
}

export function makeBoltIcon() {
  const s = 12;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#ffd83d';
  g.beginPath();
  g.moveTo(8, 0); g.lineTo(3, 7); g.lineTo(6, 7);
  g.lineTo(4, 12); g.lineTo(10, 5); g.lineTo(7, 5);
  g.closePath();
  g.fill();
  return c;
}

export function makePuckIcon() {
  const c = document.createElement('canvas');
  c.width = c.height = 12;
  const g = c.getContext('2d');
  g.fillStyle = '#ff8030';
  g.beginPath(); g.ellipse(6, 7, 5.5, 3.5, 0, 0, TAU); g.fill();
  g.fillStyle = '#2a2a32';
  g.beginPath(); g.ellipse(6, 5.5, 5.5, 3.5, 0, 0, TAU); g.fill();
  g.fillStyle = '#4a4a55';
  g.beginPath(); g.ellipse(6, 5, 3.5, 2, 0, 0, TAU); g.fill();
  return c;
}

export function makeOilIcon() {
  const c = document.createElement('canvas');
  c.width = c.height = 12;
  const g = c.getContext('2d');
  g.fillStyle = '#1c1626';
  g.beginPath(); g.ellipse(6, 9, 5.5, 2.5, 0, 0, TAU); g.fill();
  // drip
  g.beginPath();
  g.moveTo(6, 0); g.quadraticCurveTo(9, 5, 6, 7); g.quadraticCurveTo(3, 5, 6, 0);
  g.fill();
  g.fillStyle = '#6a5c8a';
  g.fillRect(5, 3, 1, 2);
  return c;
}

export function makeShieldIcon() {
  const c = document.createElement('canvas');
  c.width = c.height = 12;
  const g = c.getContext('2d');
  g.strokeStyle = '#4fd0ff';
  g.lineWidth = 1.5;
  g.beginPath(); g.arc(6, 6, 4.7, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(79,208,255,0.35)';
  g.beginPath(); g.arc(6, 6, 4, 0, TAU); g.fill();
  g.fillStyle = '#d8f4ff';
  g.fillRect(3, 3, 2, 2);
  return c;
}

export function buildSprites(racers, rng) {
  const karts = {};
  for (const r of racers) karts[r.id] = makeKartSheet(r.colors);
  return {
    karts,
    itemBox: makeItemBox(),
    trees: [makeTree(rng), makeTree(rng), makeTree(rng)],
    pines: [makeTree(rng, true), makeTree(rng, true), makeTree(rng, true)],
    signL: makeSign(-1),
    signR: makeSign(1),
    houses: [makeHouse(0), makeHouse(1), makeHouse(2)],
    grandstand: makeGrandstand(),
    banner: makeBanner(),
    portal: makeTunnelPortal(),
    balloons: makeBalloons(),
    lamp: makeLamp(),
    bushes: [makeBush(rng), makeBush(rng)],
    bolt: makeBoltIcon(),
    icons: {
      turbo: makeBoltIcon(),
      puck: makePuckIcon(),
      oil: makeOilIcon(),
      shield: makeShieldIcon(),
    },
  };
}
