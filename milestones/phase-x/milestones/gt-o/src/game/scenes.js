// Non-race scenes: Title, Menu, Options, Credits, Racer Select, Results.
// Menus render over a slowly orbiting mode-7 view of the track.

import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { drawText, textWidth } from '../engine/font.js';
import { clamp, formatTime, TAU } from '../engine/math.js';
import { MODES } from '../engine/display.js';
import { drawSky } from './mode7.js';
import { encodeGhost } from './ghost.js';
import { KART_FW, KART_FH, KART_FRAMES } from './sprites.js';
import { RACERS, TRACKS, PAINTS, DIFFICULTIES, LAP_OPTIONS, MODES as GAME_MODES } from './data.js';
import { drawIsland, drawPodium } from './island.js';

const ORDINALS = ['1ST', '2ND', '3RD', '4TH'];
const ORD_COLORS = ['#ffd83d', '#cfcfd8', '#d89a5a', '#9ab0c8'];

// Shared orbiting-camera backdrop for all menu scenes
export function drawBackdrop(game, ctx, time, dim = 0.45) {
  const W = game.display.W, H = game.display.H;
  game.mode7.setViewport(W, H);
  const a = game.prefs.reducedMotion ? 0 : time * .12;
  const cam = {
    x: game.trackCenter.x + Math.cos(a) * 620,
    y: game.trackCenter.y + Math.sin(a) * 620,
    angle: a + Math.PI,
    height: 95,
  };
  drawSky(ctx, game.skyPanorama, cam.angle, W);
  game.mode7.render(ctx, cam);
  cam.back = 0;
  game.scenery.render(ctx,game.mode7,cam);
  if (dim > 0) {
    ctx.fillStyle = `rgba(8,8,20,${dim})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function menuNav(items) {
  let idx = null;
  if (input.justPressed('up')) idx = -1;
  if (input.justPressed('down')) idx = 1;
  if (idx !== null) audio.sfx('move');
  return idx;
}

// ---- Boot ------------------------------------------------------------------
// Faux-BIOS power-on screen. Lines appear over ~2s; Enter skips.

export class BootScene {
  constructor(game) { this.game = game; this.t = 0; }

  update(dt) {
    this.t += dt;
    if (this.t > 3.2 || (this.t > 0.7 && input.justPressed('start'))) {
      this.game.setScene(new TitleScene(this.game));
    }
  }

  render(ctx) {
    const W = this.game.display.W, H = this.game.display.H;
    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, W, H);
    const lines = [
      [0.0, 'BIG B SYSTEMS', '#4fe3c0', 2],
      [0.2, 'RETRO KART BIOS V1.0', '#9090a8', 1],
      [0.6, 'MEM CHECK........ 4096K OK', '#7df07d', 1],
      [1.0, 'GT BODYWORK...... READY', '#7df07d', 1],
      [1.4, 'PROCEDURAL FX.... READY', '#7df07d', 1],
      [1.8, 'SOUND............ READY', '#7df07d', 1],
    ];
    let y = 22;
    for (const [at, text, color, scale] of lines) {
      if (this.t >= at) drawText(ctx, text, 18, y, { color, scale });
      y += 7 * scale + 5;
    }
    if (this.t >= 2.2 && (this.game.prefs.reducedMotion || Math.floor(this.t * 2.2) % 2 === 0)) {
      drawText(ctx, 'BOOT OK - PRESS ENTER', 18, y + 6, { color: '#ffd83d' });
    }
    // blinking cursor block, like a terminal
    if (Math.floor(this.t * 3) % 2 === 0) {
      ctx.fillStyle = '#4fe3c0';
      ctx.fillRect(W - 14, H - 14, 6, 8);
    }
  }
}

// ---- Title -----------------------------------------------------------------

export class TitleScene {
  constructor(game) { this.game = game; this.t = 0; }

  enter() { audio.playMusic('title'); }

  update(dt) {
    this.t = input.anyPressed ? 0 : this.t + dt;
    if (this.t > 18 && !this.game.prefs.reducedMotion) {
      this.game.startDemo();
      return;
    }
    if (input.justPressed('start')) {
      audio.sfx('select');
      this.game.setScene(new MenuScene(this.game));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t, 0.25);

    const bob = game.prefs.reducedMotion ? 0 : Math.sin(this.t * 2) * 2;
    drawText(ctx, 'RETRO KART', W / 2, H * 0.16 + bob, { align: 'center', scale: 4, color: '#ffd83d', outline: '#7a2030' });
    drawText(ctx, 'GP', W / 2, H * 0.16 + 24 + bob, { align: 'center', scale: 4, color: '#ff6a5e', outline: '#7a2030' });

    const t = game.prefs.reducedMotion ? 0 : this.t;
    const racer = RACERS[Math.floor(t / 6) % RACERS.length];
    const sheet = game.sprites.karts[racer.id];
    const frame = 14 + Math.round(2 * Math.sin(t*1.05));
    ctx.fillStyle='#0c0b1e99';
    ctx.beginPath();
    ctx.ellipse(W/2,166,75,9,0,0,TAU);
    ctx.fill();
    ctx.drawImage(sheet, frame*KART_FW, 0, KART_FW, KART_FH, W/2-85, 83, 170, 92);

    drawText(ctx, input.gamepadConnected ? 'PRESS A' : 'PRESS ENTER', W/2, 188,
      { align:'center',scale:2,color:'#fff',outline:'#181828' });
    drawText(ctx, '(C) 2026 BIG B - ALL ASSETS CC0/ORIGINAL', W / 2, H - 10, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
    if (!audio.unlocked) {
      drawText(ctx, 'PRESS ANY KEY FOR SOUND', W / 2, 209, { align: 'center', color: '#dddff4', shadow: '#181828' });
    }
  }
}

// ---- Main menu ---------------------------------------------------------------

const MENU_ITEMS = ['RACE', 'CONTROLS', 'OPTIONS', 'CAREER', 'CREDITS'];

export class MenuScene {
  constructor(game) { this.game = game; this.t = 0; this.sel = 0; }

  enter() { audio.playMusic('title'); } // no-op if already playing

  update(dt) {
    this.t += dt;
    const nav = menuNav();
    if (nav) this.sel = (this.sel + nav + MENU_ITEMS.length) % MENU_ITEMS.length;
    if (input.justPressed('back')) {
      audio.sfx('back');
      this.game.setScene(new TitleScene(this.game));
      return;
    }
    if (input.justPressed('start')) {
      audio.sfx('select');
      if (this.sel === 0) this.game.setScene(new ModeSelectScene(this.game));
      else if (this.sel === 1) this.game.setScene(new ControlsScene(this.game));
      else if (this.sel === 2) this.game.setScene(new OptionsScene(this.game));
      else if (this.sel === 3) this.game.setScene(new CareerScene(this.game));
      else this.game.setScene(new CreditsScene(this.game));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t);
    drawText(ctx, 'RETRO KART GP', W / 2, 18, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    MENU_ITEMS.forEach((label, i) => {
      const y = H * 0.36 + i * 18;
      const sel = i === this.sel;
      if (sel) drawText(ctx, '>', W / 2 - textWidth(label, 2) / 2 - 12, y, { scale: 2, color: '#ffd83d' });
      drawText(ctx, label, W / 2, y, { align: 'center', scale: 2, color: sel ? '#fff' : '#9090a8', shadow: '#181828' });
    });
    drawText(ctx, 'ENTER: SELECT   ESC: BACK', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Options -------------------------------------------------------------------

export class OptionsScene {
  constructor(game) { this.game = game; this.t = 0; this.sel = 0; }

  rows() {
    const p = this.game.prefs;
    const cycle = (label, key, values) => ({
      label, value: p[key],
      change: d => {
        p[key] = values[(values.indexOf(p[key]) + d + values.length) % values.length];
        this.game.rebuildSky();
      },
    });
    return [
      { label: 'DISPLAY', value: MODES[p.displayMode].label, change: (d) => { p.displayMode = p.displayMode === 'wide' ? 'crt' : 'wide'; this.game.applyPrefs(); } },
      { label: 'SCANLINES', value: p.scanlines ? 'ON' : 'OFF', change: () => { p.scanlines = !p.scanlines; this.game.applyPrefs(); } },
      { label: 'MUSIC VOL', value: `${Math.round(p.musicVol * 100)}%`, change: (d) => { p.musicVol = clamp(Math.round((p.musicVol + d * 0.1) * 10) / 10, 0, 1); this.game.applyPrefs(); } },
      { label: 'SFX VOL', value: `${Math.round(p.sfxVol * 100)}%`, change: (d) => { p.sfxVol = clamp(Math.round((p.sfxVol + d * 0.1) * 10) / 10, 0, 1); this.game.applyPrefs(); } },
      {
        label: 'DIFFICULTY', value: p.difficulty,
        change: (d) => {
          const i = DIFFICULTIES.indexOf(p.difficulty);
          p.difficulty = DIFFICULTIES[(i + d + DIFFICULTIES.length) % DIFFICULTIES.length];
        },
      },
      {
        label: 'LAPS', value: String(p.laps),
        change: (d) => {
          const i = LAP_OPTIONS.indexOf(p.laps);
          p.laps = LAP_OPTIONS[(i + d + LAP_OPTIONS.length) % LAP_OPTIONS.length];
        },
      },
      { label: 'REDUCED MOTION', value: p.reducedMotion ? 'ON' : 'OFF', change: () => { p.reducedMotion = !p.reducedMotion; } },
      cycle('LIGHT', 'sky', ['AUTO', 'DAY', 'DUSK', 'NIGHT']),
      cycle('WEATHER', 'weather', ['AUTO', 'CLEAR', 'RAIN', 'SNOW']),
      { label: 'BACK', value: '', change: null },
    ];
  }

  update(dt) {
    this.t += dt;
    const rows = this.rows();
    const nav = menuNav();
    if (nav) this.sel = (this.sel + nav + rows.length) % rows.length;
    const row = rows[this.sel];
    if ((input.justPressed('left') || input.justPressed('right') || input.justPressed('start')) && row.change) {
      row.change(input.justPressed('left') ? -1 : 1);
      audio.sfx('select');
      this.game.savePrefs();
    } else if (input.justPressed('start') && !row.change) {
      audio.sfx('back');
      this.game.setScene(new MenuScene(this.game));
      return;
    }
    if (input.justPressed('back')) {
      audio.sfx('back');
      this.game.setScene(new MenuScene(this.game));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t);
    drawText(ctx, 'OPTIONS', W / 2, 18, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    this.rows().forEach((row, i) => {
      const y = H * 0.24 + i * 16;
      const sel = i === this.sel;
      if (sel) drawText(ctx, '>', W * 0.18 - 10, y, { scale: 2, color: '#ffd83d' });
      drawText(ctx, row.label, W * 0.18, y, { scale: 2, color: sel ? '#fff' : '#9090a8', shadow: '#181828' });
      drawText(ctx, row.value, W * 0.82, y, { align: 'right', scale: 2, color: sel ? '#4fe3c0' : '#7a8a90', shadow: '#181828' });
    });
    drawText(ctx, 'LEFT/RIGHT OR ENTER: CHANGE', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Controls ------------------------------------------------------------------

const CONTROL_ROWS = [
  ['UP / DOWN', 'ACCELERATE / BRAKE-REVERSE'],
  ['LEFT / RIGHT', 'STEER'],
  ['SPACE (HOLD)', 'HOP + DRIFT, RELEASE = TURBO'],
  ['X OR R-SHIFT', 'USE ITEM'],
  ['ENTER', 'SELECT / START'],
  ['ESC OR P', 'PAUSE / BACK'],
  ['R', 'RECOVER TO TRACK'],
  ['C', 'CAMERA VIEW'],
  ['M', 'MUTE'],
  ['F', 'FULLSCREEN'],
  ['`', 'DEBUG OVERLAY'],
  ['PAD: STICK', 'STEER + MENUS'],
  ['PAD: A / B', 'GAS+SELECT / BRAKE'],
  ['PAD: X RB RT', 'ITEM / DRIFT / GAS'],
  ['PAD: START SEL', 'PAUSE / BACK'],
  ['PAD: L3 R3', 'RECOVER / CAMERA'],
  ['P2: WASD', 'DRIVE'],
  ['LEFT SHIFT / Q', 'P2 DRIFT / ITEM'],
  ['E / Z', 'P2 RECOVER / CAMERA'],
];

export class ControlsScene {
  constructor(game) { this.game = game; this.t = 0; }

  update(dt) {
    this.t += dt;
    if (input.justPressed('back') || input.justPressed('start')) {
      audio.sfx('back');
      this.game.setScene(new MenuScene(this.game));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t, 0.6);
    drawText(ctx, 'CONTROLS', W / 2, 14, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    const mid = W * 0.46;
    CONTROL_ROWS.forEach(([key, desc], i) => {
      const y = 34 + i * 9;
      drawText(ctx, key, mid - 6, y, { align: 'right', color: '#4fe3c0', shadow: '#181828' });
      drawText(ctx, desc, mid + 6, y, { color: '#e8e8f0', shadow: '#181828' });
    });
    drawText(ctx, 'ESC: BACK', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Credits ---------------------------------------------------------------------

const CREDIT_LINES = [
  ['RETRO KART GP', '#ffd83d'],
  ['AN ORIGINAL KART RACER', '#cfcfd8'],
  ['', '#fff'],
  ['CODE: BIG B', '#fff'],
  ['', '#fff'],
  ['ISLAND GRAND PRIX', '#4fe3c0'],
  ['SUNSET LOOP GP', '#ffd83d'],
  ['NEON HARBOR', '#57ffea'],
  ['POWDER PASS', '#9cdaff'],
  ['', '#fff'],
  ['ORIGINAL PIXEL ART AND CHIPTUNES', '#9090a8'],
];

export class CreditsScene {
  constructor(game) { this.game = game; this.t = 0; }

  update(dt) {
    this.t += dt;
    if (input.justPressed('back') || input.justPressed('start')) {
      audio.sfx('back');
      this.game.setScene(new MenuScene(this.game));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t, 0.6);
    CREDIT_LINES.forEach(([line, color], i) => {
      drawText(ctx, line, W / 2, 22 + i * 13, { align: 'center', color, shadow: '#181828', scale: i === 0 ? 2 : 1 });
    });
    drawText(ctx, 'ESC: BACK', W / 2, H - 10, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Mode select --------------------------------------------------------------------

export class ModeSelectScene {
  constructor(game, selected = 'cup') {
    this.game = game;
    this.t = 0;
    this.modes = Object.keys(GAME_MODES);
    this.sel = this.modes.indexOf(selected);
  }

  update(dt) {
    this.t += dt;
    const nav = menuNav();
    if (nav) this.sel = (this.sel + nav + this.modes.length) % this.modes.length;
    if (input.justPressed('back')) {
      audio.sfx('back');
      this.game.setScene(new MenuScene(this.game));
      return;
    }
    if (input.justPressed('start')) {
      audio.sfx('select');
      this.game.setScene(new SelectScene(this.game, this.modes[this.sel]));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t);
    drawText(ctx, 'SELECT MODE', W / 2, 18, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    this.modes.forEach((id, i) => {
      const m = GAME_MODES[id];
      const y = 50 + i * 44;
      const sel = i === this.sel;
      ctx.fillStyle = sel ? 'rgba(40,40,80,0.9)' : 'rgba(16,16,32,0.75)';
      ctx.fillRect(W * 0.2, y - 6, W * 0.6, 34);
      ctx.strokeStyle = sel ? '#ffd83d' : '#404058';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(W * 0.2 + 0.5, y - 5.5, W * 0.6 - 1, 33);
      if (sel) drawText(ctx, '>', W * 0.2 - 10, y + 2, { scale: 2, color: '#ffd83d' });
      drawText(ctx, m.name, W / 2, y, { align: 'center', scale: 2, color: sel ? '#fff' : '#9090a8', shadow: '#181828' });
      drawText(ctx, m.blurb, W / 2, y + 16, { align: 'center', color: sel ? '#4fe3c0' : '#7a8a90', shadow: '#181828' });
    });
    drawText(ctx, 'ENTER: SELECT   ESC: BACK', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Track select -------------------------------------------------------------------

function copyBest(game, event, book = game.ghosts) {
  if (!book.best || !event.clipboardData) return;
  event.clipboardData.setData('text/plain', encodeGhost(book.best));
  event.preventDefault();
  game.toast('BEST GHOST COPIED');
}

const modifier = /Mac/.test(navigator.platform) ? 'CMD' : 'CTRL';

export class TrackSelectScene {
  constructor(game, mode, racerId, secondId) {
    this.game = game;
    this.mode = mode;
    this.racerId = racerId;
    this.secondId = secondId;
    this.t = 0;
    this.sel = 0;
  }

  copyGhost(event) {
    if (this.mode === 'tt') copyBest(this.game, event, this.game.bookFor(TRACKS[this.sel].id));
  }

  pasteGhost(event) {
    if (this.mode !== 'tt') return;
    event.preventDefault();
    const ok = this.game.bookFor(TRACKS[this.sel].id).import(event.clipboardData?.getData('text/plain'));
    this.game.toast(ok ? 'GUEST GHOST READY' : 'INVALID GHOST FOR THIS TRACK');
    audio.sfx(ok ? 'select' : 'wrong');
  }

  update(dt) {
    this.t += dt;
    if (this.mode === 'tt' && input.justPressed('ghost')) {
      this.game.bookFor(TRACKS[this.sel].id).cycle();
      audio.sfx('move');
    }
    if (input.justPressed('left')) { this.sel = (this.sel + TRACKS.length - 1) % TRACKS.length; audio.sfx('move'); }
    if (input.justPressed('right')) { this.sel = (this.sel + 1) % TRACKS.length; audio.sfx('move'); }
    if (input.justPressed('back')) {
      audio.sfx('back');
      const first = this.secondId ? this.racerId : null;
      this.game.setScene(new SelectScene(this.game, this.mode, first, this.secondId || this.racerId));
      return;
    }
    if (input.justPressed('start')) {
      const track = TRACKS[this.sel];
      audio.sfx('select');
      if (this.mode === 'cup') this.game.startCup(this.racerId, this.sel);
      else {
        this.game.loadTrack(track.id);
        this.game.startRace(this.racerId, this.mode, this.secondId);
      }
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawIsland(ctx, W, this.sel, game.prefs.reducedMotion ? 0 : this.t);
    const cup = this.mode === 'cup';
    const track = TRACKS[this.sel];
    drawText(ctx, GAME_MODES[this.mode].name, W / 2, 11, { align: 'center', scale: 2, color: '#ffd83d', shadow: '#181828' });
    drawText(ctx, cup ? 'PICK THE OPENING CIRCUIT' : 'SELECT CIRCUIT', W / 2, 28, { align: 'center', color: '#aeedff' });
    drawText(ctx, track.name, W / 2, 170, { align: 'center', color: track.color, scale: 2, shadow: '#181828' });
    if (cup) {
      const route = TRACKS.map((_, i) => TRACKS[(i + this.sel) % TRACKS.length].name);
      drawText(ctx, route.join('  >  '), W / 2, 194, { align: 'center', shadow: '#181828' });
    } else if (this.mode !== 'tt') {
      const sky = game.prefs.sky === 'AUTO' ? track.sky : game.prefs.sky;
      const weather = game.prefs.weather === 'AUTO' ? track.weather : game.prefs.weather;
      drawText(ctx, sky + '   ' + weather + '   LAPS ' + game.prefs.laps, W / 2, 194, { align: 'center' });
    }
    if (this.mode === 'tt') {
      const book = game.bookFor(TRACKS[this.sel].id);
      const target = book.target;
      const time = target ? target.racer.name + ' ' + formatTime(target.ticks / 60) : '';
      const label = book.mode === 'BEST' && !target ? 'NO RECORD' : book.mode;
      drawText(ctx, `G: GHOST ${label}  ${time}`, W / 2, 191, { align: 'center', color: '#4fe3c0', shadow: '#181828' });
      const copy = book.best ? modifier + '+C: COPY BEST   ' : '';
      drawText(ctx, copy + modifier + '+V: PASTE GUEST', W / 2, 202, { align: 'center', shadow: '#181828' });
    }
    drawText(ctx, 'LEFT/RIGHT: CHOOSE   ENTER: RACE!   ESC: BACK', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Racer select -------------------------------------------------------------------

export class SelectScene {
  constructor(game, mode = 'gp', first = null, selected = null) {
    this.game = game;
    this.mode = mode;
    this.first = first;
    this.t = 0;
    this.sel = RACERS.findIndex(r => selected ? r.id === selected : r.id !== first);
  }

  update(dt) {
    this.t += dt;
    const left = input.justPressed('left') || (this.first && input.justPressed('p2left'));
    const right = input.justPressed('right') || (this.first && input.justPressed('p2right'));
    if (input.justPressed('up') || input.justPressed('down')) {
      const r = RACERS[this.sel];
      const delta = input.justPressed('up') ? 1 : -1;
      this.game.repaint(r, ((this.game.prefs.paint[r.id] || 0) + delta + PAINTS.length) % PAINTS.length);
      this.game.savePrefs();
      audio.sfx('move');
    }
    if (left || right) {
      do {
        this.sel = (this.sel + RACERS.length + (left ? -1 : 1)) % RACERS.length;
      } while (RACERS[this.sel].id === this.first);
      audio.sfx('move');
    }
    if (input.justPressed('back')) {
      audio.sfx('back');
      this.game.setScene(this.first ? new SelectScene(this.game, this.mode, null, this.first)
        : new ModeSelectScene(this.game, this.mode));
      return;
    }
    if (input.justPressed('start')) {
      audio.sfx('select');
      const id = RACERS[this.sel].id;
      if (this.mode === 'vs' && !this.first) this.game.setScene(new SelectScene(this.game, this.mode, id));
      else this.game.setScene(new TrackSelectScene(this.game, this.mode, this.first || id, this.first ? id : null));
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t);
    const title = this.mode === 'vs' ? (this.first ? 'PLAYER 2' : 'PLAYER 1') + ' - CHOOSE RACER' : 'CHOOSE YOUR RACER';
    drawText(ctx, title, W / 2, 16, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    if (this.mode === 'vs') {
      drawText(ctx, this.first ? 'WASD   L-SHIFT: DRIFT   Q: ITEM   E: RECOVER   Z: CAMERA' : 'ARROWS   SPACE: DRIFT   X: ITEM   R: RECOVER   C: CAMERA',
        W / 2, 36, { align: 'center', color: '#4fe3c0', shadow: '#181828' });
    }

    const cardW = Math.floor(W / 4.6);
    const gap = Math.floor((W - cardW * 4) / 5);
    RACERS.forEach((r, i) => {
      if (Math.floor(this.sel / 4) !== Math.floor(i / 4)) return;
      const x = gap + (i % 4) * (cardW + gap);
      const y = H * 0.24;
      const cardH = H * 0.5;
      const sel = i === this.sel;
      ctx.fillStyle = sel ? 'rgba(40,40,80,0.9)' : 'rgba(16,16,32,0.75)';
      ctx.fillRect(x, y, cardW, cardH);
      ctx.strokeStyle = sel ? r.uiColor : '#404058';
      ctx.lineWidth = sel ? 2 : 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cardW - 1, cardH - 1);

      // rotating kart preview
      if (r.id === this.first) drawText(ctx, 'P1', x + cardW / 2, y + 5, { align: 'center', color: '#ffd83d' });
      const sheet = game.sprites.karts[r.id];
      const frame = sel && !game.prefs.reducedMotion ? (14 + Math.floor(this.t * 9)) % KART_FRAMES : 14;
      const kw = cardW - 3, kh = kw * KART_FH / KART_FW;
      ctx.drawImage(sheet, frame * KART_FW, 0, KART_FW, KART_FH,
        Math.round(x + cardW / 2 - kw / 2), Math.round(y + 42 - kh/2), Math.round(kw), Math.round(kh));

      drawText(ctx, r.name, x + cardW / 2, y + cardH - 38, { align: 'center', scale: 2, color: sel ? '#fff' : '#9090a8', shadow: '#181828' });
      // stat bars
      const bars = [['SPD', r.stats.speed], ['GRP', r.stats.grip]];
      bars.forEach(([label, v], bi) => {
        const by = y + cardH - 20 + bi * 8;
        drawText(ctx, label, x + 5, by, { color: '#9090a8' });
        ctx.fillStyle = '#2a2a40';
        ctx.fillRect(x + 22, by + 1, cardW - 28, 3);
        ctx.fillStyle = r.uiColor;
        ctx.fillRect(x + 22, by + 1, Math.round((cardW - 28) * (v - 0.7) / 0.45), 3);
      });
    });

    const racer = RACERS[this.sel];
    const paint = PAINTS[game.prefs.paint[racer.id] || 0];
    drawText(ctx, 'RACER ' + (this.sel + 1) + '/8   PAINT: ' + paint.name, W / 2, 190,
      { align: 'center', color: paint.accent || racer.uiColor, scale: 2, shadow: '#181828' });
    const medal = ['GOLD', 'SILVER', 'BRONZE'].indexOf(paint.name);
    if (medal >= 0) {
      const earned = game.career.stats.medals[medal] > 0;
      drawText(ctx, earned ? 'CUP FINISH EARNED' : 'CUP PAINT   FREE PLAY', W/2, 209, { align:'center', shadow:'#181828' });
    }
    drawText(ctx, 'LEFT/RIGHT: RACER   UP/DOWN: PAINT   ENTER: NEXT   ESC: BACK', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}

// ---- Results --------------------------------------------------------------------------

export class CupScene {
  constructor(game, racerId) {
    this.game = game;
    this.racerId = racerId;
    this.t = 0;
    this.page = 'scores';
  }

  update(dt) {
    this.t += dt;
    const { game } = this;
    const cup = game.cup;
    if (input.justPressed('back')) {
      if (this.page === 'map') this.page = 'scores';
      else game.quitToMenu();
      return;
    }
    if (this.page === 'podium' && input.justPressed('recover')) {
      game.startCup(this.racerId, TRACKS.indexOf(cup.order[0]));
      return;
    }
    if (!input.justPressed('start')) return;
    audio.sfx('select');
    if (this.page === 'scores') {
      this.page = cup.next ? 'map' : 'podium';
      this.t = 0;
      if (!cup.next) audio.sfx('fanfare');
    } else if (this.page === 'map') {
      game.loadTrack(cup.next.id);
      game.startRace(this.racerId, 'cup');
    } else game.quitToMenu();
  }

  render(ctx) {
    const { game } = this;
    const W = game.display.W, cup = game.cup;
    const t = game.prefs.reducedMotion ? 0 : this.t;
    const label = (text, y, scale = 1, color = '#fff') =>
      drawText(ctx, text, W/2, y, { align: 'center', color, scale, shadow: '#101020' });
    if (this.page === 'map') {
      drawIsland(ctx, W, TRACKS.indexOf(cup.next), t, cup);
      label('GRAND PRIX   ' + (cup.round + 1) + '/3', 13, 2, '#ffdf52');
      label(cup.next.name, 174, 2, cup.next.color);
      label('ENTER: RACE   ESC: STANDINGS', 223);
      return;
    }
    drawBackdrop(game, ctx, t, 0.67);
    if (this.page === 'podium') {
      drawPodium(ctx, game, t);
      label('GRAND PRIX PODIUM', 16, 2, '#ffdf52');
      const rank = cup.rows.findIndex(r => r.isPlayer);
      label(['GOLD TROPHY','SILVER TROPHY','BRONZE TROPHY','4TH PLACE'][rank], 196, 2, ORD_COLORS[rank]);
      if (rank < 3) label(['GOLD','SILVER','BRONZE'][rank] + ' PAINT EARNED', 211, 1, ORD_COLORS[rank]);
      label('ENTER: MENU   R: NEW CUP', 224);
      return;
    }
    label('GRAND PRIX   ' + cup.round + '/3', 16, 2, '#ffdf52');
    label(game.track.name, 37, 1, game.track.color);
    const col = [W/2-133,W/2-95,W/2-23,W/2+37,W/2+89];
    ['RANK','DRIVER','RACE','GAIN','TOTAL'].forEach((s,i)=>drawText(ctx,s,col[i],61,{color:'#83dace'}));
    cup.rows.forEach((r,i) => {
      const y = 75 + 25*i;
      if (r.isPlayer) { ctx.fillStyle = '#344060'; ctx.fillRect(W/2-141,y-5,282,20); }
      [ORDINALS[i],r.racer.name,ORDINALS[r.place-1],'+'+r.gain,r.points].forEach((s,j) =>
        drawText(ctx,s,col[j],y,{scale:2,color:j===1?r.racer.uiColor:'#fff'}));
    });
    label(cup.order.map((r,i)=>i<cup.round?ORDINALS[cup.places[i]-1]:r.name).join('  >  '), 184, 1, '#7ceadb');
    label(cup.next ? 'ENTER: NEXT ROUND   ESC: QUIT CUP' : 'ENTER: PODIUM', 222);
  }
}

class CareerScene {
  constructor(game) { this.game = game; }
  update() {
    if (input.justPressed('back') || input.justPressed('start')) this.game.quitToMenu();
  }
  render(ctx) {
    const game = this.game, x = game.display.W/2;
    const { races,wins,laps,cups,medals,records } = game.career.stats;
    drawBackdrop(game,ctx,0,0.7);
    const center = (s,y,scale=1,color='#fff') => drawText(ctx,s,x,y,{align:'center',scale,color});
    center('PLAYER 1 CAREER',14,2,'#ffdc50');
    center(`RACES ${races}    WINS ${wins}    LAPS ${laps}    CUPS ${cups}`,43);
    center(`GOLD ${medals[0]}    SILVER ${medals[1]}    BRONZE ${medals[2]}`,61,1,'#ffdc50');
    center('FASTEST LAPS',86,2,'#4fe3c0');
    for (const [j,title] of ['CIRCUIT','RACE','TRIAL'].entries()) drawText(ctx,title,x-132+j*96,111,{color:'#99c9e6'});
    TRACKS.forEach((track,i)=>{
      const y = 127 + i*26;
      drawText(ctx,track.name,x-132,y,{color:track.color});
      for (const [j,key] of ['-race','-tt'].entries()) {
        const record = records[track.id+key];
        const ghost = j ? game.bookFor(track.id).best : null;
        const fasterGhost = ghost && ghost.ticks/60 < (record?.time ?? Infinity);
        const time = fasterGhost ? ghost.ticks/60 : record?.time;
        const name = fasterGhost ? ghost.racer.name : record?.racer || '';
        drawText(ctx,formatTime(time)+' '+name,x-36+j*96,y);
      }
    });
    center('ENTER: MENU',223);
  }
}

export class ResultsScene {
  copyGhost(event) {
    if (this.mode === 'tt') copyBest(this.game, event);
  }

  constructor(game, standings, racerId, mode = 'gp') {
    this.game = game;
    this.standings = standings;
    this.racerId = racerId;
    this.mode = mode;
    this.t = 0;
  }

  enter() { audio.playMusic('title'); }

  update(dt) {
    this.t += dt;
    if (input.justPressed('start') || input.justPressed('back')) {
      audio.sfx('select');
      this.game.setScene(new MenuScene(this.game));
    } else if (input.justPressed('recover')) {
      audio.sfx('select');
      this.game.startRace(this.racerId, this.mode, this.standings.find(s => s.playerNo === 2)?.racer.id);
    }
  }

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    drawBackdrop(game, ctx, this.t, 0.55);

    if (this.mode === 'tt') {
      this.renderTimeTrial(ctx, W, H);
      return;
    }
    drawText(ctx, 'RACE RESULTS', W / 2, 16, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    drawText(ctx, game.track.name, W / 2, 30, { align: 'center', color: '#cfcfd8', shadow: '#181828' });

    this.standings.forEach((s, i) => {
      // rows slide in one at a time
      if (this.t < 0.3 + i * 0.25) return;
      const y = H * 0.28 + i * 20;
      drawText(ctx, ORDINALS[i], W * 0.14, y, { scale: 2, color: ORD_COLORS[i], shadow: '#181828' });
      drawText(ctx, s.racer.name, W * 0.32, y, {
        scale: 2,
        color: s.isPlayer ? '#fff' : '#9090a8',
        shadow: '#181828',
      });
      drawText(ctx, s.estimated ? 'EST ' + formatTime(s.time) : formatTime(s.time), W * 0.86, y,
        { align: 'right', scale: s.estimated ? 1 : 2, color: '#cfcfd8', shadow: '#181828' });
      if (s.isPlayer) drawText(ctx, this.mode === 'vs' ? 'P' + s.playerNo : '>', W * 0.14 - 20, y, { scale: 2, color: s.racer.uiColor });
    });

    const player = this.standings.find((s) => s.isPlayer);
    if (this.mode === 'vs' && this.t > 1.5) {
      for (const s of this.standings.filter(row => row.isPlayer)) {
        drawText(ctx, 'P' + s.playerNo + ' BEST ' + formatTime(s.bestLap), W * (s.playerNo === 1 ? 0.3 : 0.7), H * 0.78,
          { align: 'center', color: s.racer.uiColor, shadow: '#181828' });
      }
    } else if (player?.bestLap != null && this.t > 1.5) {
      drawText(ctx, `BEST LAP ${formatTime(player.bestLap)}`, W / 2, H * 0.78, { align: 'center', color: '#4fe3c0', shadow: '#181828' });
    }
    drawText(ctx, 'ENTER: MENU   R: REMATCH', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }

  renderTimeTrial(ctx, W, H) {
    const s = this.standings.find((x) => x.isPlayer) || this.standings[0];
    drawText(ctx, 'TIME TRIAL', W / 2, 16, { align: 'center', scale: 2, color: '#ffd83d', outline: '#181828' });
    drawText(ctx, this.game.track.name, W / 2, 30, { align: 'center', color: '#cfcfd8', shadow: '#181828' });

    drawText(ctx, 'TOTAL', W * 0.3, H * 0.28, { color: '#9090a8', shadow: '#181828' });
    drawText(ctx, formatTime(s.time), W * 0.3, H * 0.28 + 10, { scale: 2, color: '#fff', shadow: '#181828' });
    drawText(ctx, 'BEST LAP', W * 0.7 - 30, H * 0.28, { color: '#9090a8', shadow: '#181828' });
    drawText(ctx, formatTime(s.bestLap), W * 0.7 - 30, H * 0.28 + 10, { scale: 2, color: '#4fe3c0', shadow: '#181828' });

    (s.lapTimes || []).forEach((lt, i) => {
      if (this.t < 0.3 + i * 0.2) return;
      const y = H * 0.48 + i * 13;
      const best = lt === s.bestLap;
      drawText(ctx, `LAP ${i + 1}`, W * 0.34, y, { color: best ? '#4fe3c0' : '#9090a8', shadow: '#181828' });
      drawText(ctx, formatTime(lt), W * 0.66, y, { align: 'right', color: best ? '#4fe3c0' : '#e8e8f0', shadow: '#181828' });
    });

    const book = this.game.ghosts;
    if (book.best) {
      const title = s.newBest ? 'NEW RECORD!' : 'RECORD';
      const status = book.saved ? '' : '  SESSION ONLY';
      drawText(ctx, title + ' ' + formatTime(book.best.ticks / 60) + status, W / 2, 187, { align: 'center', color: '#ffd83d', shadow: '#181828' });
      drawText(ctx, modifier + '+C: COPY BEST GHOST', W / 2, 200, { align: 'center', shadow: '#181828' });
    }
    drawText(ctx, 'ENTER: MENU   R: RETRY', W / 2, H - 12, { align: 'center', color: '#b8b8cc', shadow: '#181828' });
  }
}
