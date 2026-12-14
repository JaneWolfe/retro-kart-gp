import { TRACKS } from './data.js';
import { buildSamples } from './track.js';
import { drawText } from '../engine/font.js';
import { mulberry32, TAU } from '../engine/math.js';
import { KART_FW, KART_FH } from './sprites.js';

const paths = TRACKS.map(t => buildSamples(t.id).samples.filter((_, i) => i % 12 === 0));
const pins = [[-91, 110], [0, 84], [92, 108]];

function shape(ctx, color, pts) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(Math.round(x), Math.round(y));
  ctx.closePath();
  ctx.fill();
}

export function drawIsland(ctx, W, selected, t, cup = null) {
  const rng = mulberry32(384);
  ctx.fillStyle = '#101c38';
  ctx.fillRect(0, 0, W, 240);
  ctx.save();
  ctx.translate(W / 2, 0);
  for (let y = 38; y <= 163; y++) {
    const shade = Math.min(1, (y - 38) / 24, (163 - y) / 24);
    ctx.fillStyle = 'rgba(14,116,150,' + shade + ')';
    ctx.fillRect(-W / 2, y, W, 1);
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = i % 2 ? '#3897ae' : '#196484';
    ctx.fillRect(Math.round(W * (rng() - 0.5) + 3 * Math.sin(t + i)), 52 + Math.floor(rng() * 96), 2 + rng() * 10, 1);
  }
  for (const [i, [x, y]] of pins.entries()) {
    ctx.save();
    ctx.translate(x, y);
    const outer = Array.from({ length: 24 }, (_, j) => {
      const a = j * TAU / 24, r = 0.86 + rng() * 0.19;
      return [Math.sin(a) * 58 * r, Math.cos(a) * 40 * r];
    });
    for (const [dy, color] of [[6, '#0a506d'], [4, '#8dded8'], [2, '#e7b767'], [0, ['#61aa60','#57568c','#b4d6ec'][i]]]) {
      shape(ctx, color, outer.map(([u,v]) => [u,v + dy]));
    }
    for (let j = 0; j < 12; j++) {
      const u = j * 6 - 34, v = -16 + Math.floor(rng() * 12);
      if (i === 1) {
        const h = 10 + Math.floor(rng() * 19);
        ctx.fillStyle = '#26284e';
        ctx.fillRect(u,v - h,6,h);
        ctx.fillStyle = j % 2 ? '#ff7fbc' : '#63fafa';
        for (let f = 2; f < h; f += 4) ctx.fillRect(u + 1,v - h + f,3,1);
      } else if (i === 2 && j % 3 === 0) {
        const h = 25 + rng() * 14;
        shape(ctx,'#527ca7',[[u-17,v],[u,v-h],[u+19,v]]);
        shape(ctx,'#f5fbff',[[u-9,v-h/2],[u,v-h],[u+12,v-h/2],[u+3,v-h*0.64],[u,v-h*0.48]]);
      } else if (i === 0) {
        shape(ctx,'#205742',[[u-4,v],[u,v-13],[u+4,v]]);
        if (j % 4 === 2) {
          ctx.fillStyle = '#ffe6ad'; ctx.fillRect(u,v-5,10,8);
          shape(ctx,'#c64e42',[[u-1,v-5],[u+5,v-11],[u+11,v-5]]);
        }
      }
    }
    ctx.beginPath();
    for (const s of paths[i]) ctx.lineTo((s.x - 2048) / 51, (s.y - 2048) / 74 + 5);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6; ctx.strokeStyle = '#171937'; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = selected === i ? '#ffe471' : '#eff8fa'; ctx.stroke();
    const round = cup?.order.findIndex(track => track.id === TRACKS[i].id);
    const place = cup?.places[round];
    const py = selected === i ? Math.round(Math.sin(t * 4) * 2) : 0;
    ctx.fillStyle = selected === i ? '#ffca43' : '#202442';
    ctx.fillRect(-10,-6 + py,21,17);
    drawText(ctx, place ? 'P' + place : String(i + 1), 0,-2 + py,
      { align: 'center', scale: place ? 1 : 2, color: selected === i ? '#201839' : '#fff' });
    drawText(ctx, TRACKS[i].name, 0, 30, { align: 'center', outline: '#13213b', color: selected === i ? '#ffdf5c' : '#fff' });
    ctx.restore();
  }
  ctx.restore();
}

export function drawPodium(ctx, game, t) {
  const W = game.display.W;
  const rows = game.cup.rows;
  const rng = mulberry32(73);
  for (let j = 0; j < 70; j++) {
    ctx.fillStyle = ['#ffd641','#fc6f81','#65e6db'][j % 3];
    ctx.fillRect(Math.floor(rng() * W), Math.floor((rng() * 215 + t * (17 + rng() * 20)) % 215), 2, 3);
  }
  for (const [i, x] of [W/2, W/2-81, W/2+81].entries()) {
    const row = rows[i], y = 123 + i * 17;
    const color = ['#ffd85c','#d5e3f3','#e39662'][i];
    ctx.fillStyle = '#282a48'; ctx.fillRect(x - 39, y, 78, 188 - y);
    ctx.fillStyle = color; ctx.fillRect(x - 39, y, 78, 4);
    const frame = 16 + Math.round(Math.sin(t * 1.6) * 3);
    ctx.drawImage(game.sprites.karts[row.racer.id],frame * KART_FW,0,KART_FW,KART_FH,x-40,y-42,80,43);
    drawText(ctx, row.racer.name, x, y+9, { scale: 2, align:'center', color });
    drawText(ctx, row.points + ' PTS', x, y+22, { align:'center' });
  }
  ctx.fillStyle = '#ffdb4c';
  const x = W / 2;
  ctx.fillRect(x-10,44,20,12);
  ctx.fillRect(x-7,56,14,4);
  ctx.fillRect(x-2,60,4,8);
  ctx.fillRect(x-9,68,18,3);
  ctx.strokeStyle = '#ffdb4c'; ctx.lineWidth = 2; ctx.strokeRect(x-14,46,28,8);
  drawText(ctx,'1',x,47,{align:'center',color:'#9b541e'});
}
