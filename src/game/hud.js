// In-race HUD: position, lap, timer, item slot, minimap, center messages.

import { drawText, textWidth } from '../engine/font.js';
import { formatTime } from '../engine/math.js';

const ORDINALS = ['1ST', '2ND', '3RD', '4TH'];
const ORD_COLORS = ['#ffd83d', '#cfcfd8', '#d89a5a', '#9ab0c8'];

export function drawHUD(ctx, race, view, W, H) {
  const { player } = view;
  const compact = race.split;
  const right = W - (compact && !race.vertical ? 78 : 8);

  // Position or time trial reference.
  if (race.mode === 'tt') {
    const last = player.lapTimes.length ? player.lapTimes[player.lapTimes.length - 1] : null;
    const book = race.ghost.book;
    const best = book.best ? book.best.ticks / 60 : null;
    drawText(ctx, `LAST ${formatTime(last)}`, 8, 8, { color: '#e8e8f0', shadow: '#181828' });
    drawText(ctx, `BEST ${formatTime(best)}`, 8, 17, { color: '#4fe3c0', shadow: '#181828' });
    if (book.target) {
      const label = book.mode === 'GUEST' ? 'GUEST ' + formatTime(book.target.ticks / 60) : 'GHOST ' + book.target.racer.name;
      drawText(ctx, label, 8, 26, { color: '#88dfff', shadow: '#181828' });
    }
    if (race.ghost.delta != null && book.target) {
      const delta = race.ghost.delta;
      drawText(ctx, (delta>0 ? '+' : '') + delta.toFixed(2),8,36,
        {color:delta>0?'#ff936e':'#76ffac',outline:'#181828'});
    }
  } else {
    const pos = race.positionOf(player);
    drawText(ctx, ORDINALS[pos], compact ? 28 : 8, 8, { scale: compact ? 2 : 3, color: ORD_COLORS[pos], outline: '#181828' });
    if (compact) drawText(ctx, 'P' + view.number, 7, 8, { scale: 2, color: player.racer.uiColor, outline: '#181828' });
  }

  // Lap counter
  const lap = Math.min(Math.max(player.lap, 1), race.totalLaps);
  drawText(ctx, player.finished ? 'FINISH' : `LAP ${lap}/${race.totalLaps}`, right, 9, { align: 'right', scale: compact ? 1 : 2, color: '#fff', outline: '#181828' });

  // race timer (top-center) — locks to the player's final time after the line
  const timerX = compact && !race.vertical ? 98 : W / 2;
  drawText(ctx, formatTime(player.finished ? player.finishTime : race.raceTime), timerX, 8, { align: 'center', color: '#e8e8f0', shadow: '#181828' });
  if (view.lapPopupT > 0 && player.lapTimes.length) {
    drawText(ctx, formatTime(player.lapTimes[player.lapTimes.length - 1]), timerX, 18, {
      align: 'center', color: '#ffd83d', shadow: '#181828',
    });
  }

  // item slot (bottom-left) — hidden in Time Trial
  const slotX = race.vertical && view.number === 2 ? W - 62 : 7;
  let speedX = slotX + 27;
  ctx.fillStyle = '#0c1327cb';
  ctx.fillRect(slotX-2,H-30,race.itemsEnabled?64:39,27);
  if (race.itemsEnabled) {
    ctx.fillStyle = 'rgba(16,16,32,0.7)';
    ctx.fillRect(slotX, H - 27, 22, 22);
    ctx.strokeStyle = '#cfcfd8';
    ctx.lineWidth = 1;
    ctx.strokeRect(slotX + 0.5, H - 26.5, 21, 21);
    const icons = race.sprites.icons;
    if (player.itemRoll > 0) {
      // honest roulette: cycle through everything that could come up
      const cycle = ['turbo', 'puck', 'oil', 'shield'];
      ctx.drawImage(icons[cycle[Math.floor(race.time * 12) % cycle.length]], slotX + 5, H - 22);
    } else if (player.item && icons[player.item]) {
      ctx.drawImage(icons[player.item], slotX + 5, H - 22);
    }
  } else {
    speedX = 8;
  }

  // speedometer (world units scaled to a kmh-ish number)
  const kmh = Math.round(Math.hypot(player.vx, player.vy) * 0.62);
  drawText(ctx, String(kmh), speedX, H - 24, { scale: 2, color: player.boostT > 0 ? '#ffd83d' : '#fff', outline: '#181828' });
  drawText(ctx, player.speed < -4 ? 'REV' : 'KMH', speedX, H - 12, { color: '#caf1ff', shadow: '#181828' });
  for(let i=0;i<11;i++) {
    ctx.fillStyle = kmh > i*17 ? (i>8?'#ff7858':'#51ebcd') : '#455369';
    ctx.fillRect(speedX+i*3,H-28,2,2);
  }
  if (player.drift || player.boostT>0) {
    const charge = player.drift?.charge;
    const fraction = charge == null ? player.boostT/1.2 : charge < .62 ? charge/.62 : (charge-.62);
    ctx.fillStyle = '#101729';
    ctx.fillRect(slotX-1,H-42,58,10);
    ctx.fillStyle = charge == null || charge>=1.62 ? '#ffad45' : charge>=.62 ? '#48dfff' : '#dddff4';
    ctx.fillRect(slotX+28,H-39,Math.min(26,Math.round(26*fraction)),4);
    drawText(ctx,charge == null ? 'BOOST' : 'DRIFT',slotX+1,H-40,{color:'#fff'});
  }
  if (race.mode === 'cup') {
    drawText(ctx, 'CUP ' + (race.game.cup.round + 1) + '/3', W - 8, 35, { align: 'right', shadow: '#181828', color: '#ffdb56' });
  }

  if (!compact) drawMinimap(ctx, race, W - race.track.minimap.width - 5, H - race.track.minimap.height - 3);

  if (view.message && (player.finished || view.messageT > 0)) {
    ctx.globalAlpha = player.finished ? 1 : Math.min(1, view.messageT * 3);
    drawText(ctx, view.message, W / 2, H * (view.message === 'GO!' ? 0.21 : 0.33), {
      align: 'center', scale: compact ? 2 : 3, color: view.messageColor, outline: '#181828',
    });
    ctx.globalAlpha = 1;
  }

  if (!player.finished && player.wrongWayT > 1.2 && (race.calm || Math.floor(race.time * 3) % 2 === 0)) {
    drawText(ctx, 'WRONG WAY!', W / 2, H * 0.48, { align: 'center', scale: 2, color: '#ff5050', outline: '#181828' });
  }
}

export function drawMinimap(ctx, race, mx, my) {
  const mm = race.track.minimap;
  ctx.globalAlpha = 0.9;
  ctx.drawImage(mm, mx, my);
  ctx.globalAlpha = 1;
  const ghost = race.ghost?.kart;
  if (ghost) {
    ctx.fillStyle = '#88dfff';
    ctx.fillRect(mx + mm.mapX(ghost.x) - 2, my + mm.mapY(ghost.y) - 2, 4, 4);
  }
  // Draw players last so CPU markers can't hide them on a crowded grid.
  for (let i = race.karts.length - 1; i >= 0; i--) {
    const k = race.karts[i];
    const x = mx + mm.mapX(k.x), y = my + mm.mapY(k.y);
    if (k.isPlayer) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
    }
    ctx.fillStyle = k.racer.uiColor;
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
}

export function drawCountdown(ctx, count, W, H) {
  // count: 3,2,1 then 0 = GO
  const cx = W / 2, cy = Math.round(H * 0.42);
  ctx.fillStyle = 'rgba(16,16,32,0.8)';
  ctx.fillRect(cx - 34, cy - 8, 68, 26);
  for (let i = 0; i < 3; i++) {
    const lit = count <= 3 - i && count > 0;
    const go = count === 0;
    ctx.fillStyle = go ? '#3de05a' : lit ? '#ff4040' : '#402030';
    ctx.beginPath();
    ctx.arc(cx - 20 + i * 20, cy + 5, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawPauseMenu(ctx, items, selected, W, H) {
  ctx.fillStyle = 'rgba(8,8,20,0.72)';
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'PAUSED', W / 2, H * 0.22, { align: 'center', scale: 3, color: '#ffd83d', outline: '#181828' });
  items.forEach((label, i) => {
    const y = H * 0.45 + i * 16;
    const sel = i === selected;
    if (sel) drawText(ctx, '>', W / 2 - textWidth(label, 2) / 2 - 12, y, { scale: 2, color: '#ffd83d' });
    drawText(ctx, label, W / 2, y, {
      align: 'center', scale: 2,
      color: sel ? '#ffffff' : '#9090a8',
      shadow: '#181828',
    });
  });
}
