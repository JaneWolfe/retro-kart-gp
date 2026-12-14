// Retro Kart GP — bootstrap, game loop, scene manager, global hotkeys.

import { Display } from './engine/display.js';
import { input } from './engine/input.js';
import { audio } from './engine/audio.js';
import { assets } from './engine/assets.js';
import { drawText } from './engine/font.js';
import { mulberry32 } from './engine/math.js';
import { buildTrack } from './game/track.js';
import { Mode7, buildSkyPanorama } from './game/mode7.js';
import { buildSprites, makeKartSheet } from './game/sprites.js';
import { Scenery } from './game/scenery.js';
import { RACERS, TRACKS, PAINTS } from './game/data.js';
import { BootScene, MenuScene, ResultsScene, CupScene, TitleScene } from './game/scenes.js';
import { Career, Championship } from './game/career.js';
import { RaceScene } from './game/race.js';
import { GhostBook } from './game/ghost.js';

const PREFS_KEY = 'retro-kart-gp-prefs';

const game = {
  display: new Display(),
  prefs: {
    displayMode: 'wide', scanlines: false, musicVol: 0.7, sfxVol: 0.8, muted: false,
    difficulty: 'NORMAL', laps: 3, reducedMotion: false,
    sky: 'AUTO', weather: 'AUTO', paint: {},
  },
  scene: null,
  debug: false,
  fps: 60,
  toastText: null,
  toastT: 0,
  skyPanorama: null,
  career: new Career(),
  books: new Map(),
  demoIndex: 0,

  bookFor(id) {
    if (!this.books.has(id)) this.books.set(id, new GhostBook(id));
    return this.books.get(id);
  },

  repaint(racer, index) {
    const paint = PAINTS[index] || PAINTS[0];
    this.sprites.karts[racer.id] = makeKartSheet({ ...racer.colors, ...paint });
    this.prefs.paint[racer.id] = index;
  },

  loadTrack(id) {
    if (this.track?.id !== id) {
      this.track = buildTrack(id);
      this.scenery = new Scenery(this.track, this.sprites);
      this.mode7 = new Mode7(this.track.texture);
      this.mode7.elevationAt = this.track.elevationAt;
      this.track.texture = null; // the sampler now owns the pixels
      this.ghosts = this.bookFor(id);
      const samples = this.track.samples;
      this.trackCenter = {
        x: samples.reduce((sum, s) => sum + s.x, 0) / samples.length,
        y: samples.reduce((sum, s) => sum + s.y, 0) / samples.length,
      };
    }
    this.rebuildSky();
  },

  startDemo() {
    const idx = this.demoIndex++;
    this.loadTrack(TRACKS[idx % TRACKS.length].id);
    this.startRace(RACERS[idx % RACERS.length].id, 'demo');
  },

  endDemo() { this.setScene(new TitleScene(this)); },

  startCup(racerId, first) {
    this.cup = new Championship(first);
    this.loadTrack(this.cup.next.id);
    this.startRace(racerId, 'cup');
  },

  setScene(scene) {
    this.scene?.leave?.();
    this.toastT = 0;
    this.scene = scene;
    scene.enter?.();
  },

  startRace(racerId, mode = 'gp', secondId) {
    this.setScene(new RaceScene(this, { racerId, mode, secondId }));
  },

  showResults(standings, racerId, mode = 'gp') {
    const cup = mode === 'cup' ? this.cup : null;
    if (cup) cup.score(standings);
    const saved = this.career.finish(this.track, standings, mode, cup);
    this.setScene(cup ? new CupScene(this, racerId) : new ResultsScene(this, standings, racerId, mode));
    if (!saved) this.toast('CAREER - SESSION ONLY');
  },

  quitToMenu() {
    this.cup = null;
    this.setScene(new MenuScene(this));
  },

  toast(text) {
    this.toastText = text;
    this.toastT = 1.6;
  },

  loadPrefs() {
    try {
      Object.assign(this.prefs, JSON.parse(localStorage.getItem(PREFS_KEY)) || {});
    } catch {}
  },

  savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs)); } catch {}
  },

  applyPrefs() {
    const p = this.prefs;
    if (this.display.mode !== p.displayMode) {
      this.display.setMode(p.displayMode);
      this.rebuildSky();
    }
    this.display.setScanlines(p.scanlines);
    audio.setMusicVolume(p.musicVol);
    audio.setSfxVolume(p.sfxVol);
    audio.setMuted(p.muted);
  },

  rebuildSky() {
    const W = this.display.W, H = this.display.H;
    this.sky = this.prefs.sky === 'AUTO' ? this.track.sky : this.prefs.sky;
    this.weather = this.prefs.weather === 'AUTO' ? this.track.weather : this.prefs.weather;
    this.skyPanorama = buildSkyPanorama(W, Math.round(H * 0.4), mulberry32(7), this.sky, this.track.id);
  },
};

function drawLoadingScreen(progress) {
  const ctx = game.display.ctx;
  const W = game.display.W, H = game.display.H;
  ctx.fillStyle = '#101020';
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, 'RETRO KART GP', W / 2, H * 0.35, { align: 'center', scale: 3, color: '#ffd83d', outline: '#7a2030' });
  drawText(ctx, 'LOADING...', W / 2, H * 0.55, { align: 'center', color: '#cfcfd8' });
  ctx.fillStyle = '#2a2a40';
  ctx.fillRect(W / 2 - 50, H * 0.62, 100, 5);
  ctx.fillStyle = '#4fe3c0';
  ctx.fillRect(W / 2 - 50, H * 0.62, Math.round(100 * progress), 5);
}

function handleGlobalKeys() {
  if (input.justPressed('mute')) {
    game.prefs.muted = audio.toggleMute();
    game.savePrefs();
    game.toast(game.prefs.muted ? 'MUTED' : 'SOUND ON');
  }
  if (input.justPressed('fullscreen')) {
    game.display.toggleFullscreen();
  }
  if (input.justPressed('debug')) {
    game.debug = !game.debug;
    game.toast(game.debug ? 'DEBUG ON' : 'DEBUG OFF');
  }
}

function drawToast(ctx) {
  if (game.toastT <= 0) return;
  const W = game.display.W, H = game.display.H;
  ctx.globalAlpha = Math.min(1, game.toastT * 2.5);
  const y = game.scene.vertical ? 34 : H - 24;
  drawText(ctx, game.toastText, W / 2, y, { align: 'center', color: '#ffd83d', outline: '#181828' });
  ctx.globalAlpha = 1;
}

async function init() {
  game.loadPrefs();
  game.display.setMode(game.prefs.displayMode);
  game.display.setScanlines(game.prefs.scanlines);
  input.init();
  input.onFirstInteraction = () => {
    audio.unlock();
    if (game.scene instanceof RaceScene) audio.engineStart();
    audio.setMusicVolume(game.prefs.musicVol);
    audio.setSfxVolume(game.prefs.sfxVol);
    audio.setMuted(game.prefs.muted);
    // restart whatever song the current scene wanted
    if (audio.currentSong) {
      const song = audio.currentSong;
      audio.currentSong = null;
      audio.playMusic(song);
    }
  };

  drawLoadingScreen(0);
  await assets.loadAll((p) => drawLoadingScreen(p));
  audio.attachAssets(assets.audio);

  // build procedural content
  game.sprites = buildSprites(RACERS, mulberry32(99));
  for (const r of RACERS) {
    if (game.prefs.paint[r.id]) game.repaint(r, game.prefs.paint[r.id]);
  }
  game.loadTrack('sunset');
  // Only handle deliberate copy/paste gestures on Time Trial menus.
  document.addEventListener('copy', e => game.scene?.copyGhost?.(e));
  document.addEventListener('paste', e => game.scene?.pasteGhost?.(e));

  // auto-pause the race when the tab is hidden
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.scene instanceof RaceScene && game.scene.mode !== 'demo' && !game.scene.paused) {
      game.scene.paused = true;
      audio.engineUpdate(0, {});
    }
  });

  window.rk = game; // console access for debugging

  game.setScene(new BootScene(game));
  requestAnimationFrame(loop);
}

// Fixed-timestep update with render decoupled
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
let fpsAvg = 60;

function loop(now) {
  requestAnimationFrame(loop);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25; // tab was hidden; don't catapult the simulation
  fpsAvg = fpsAvg * 0.95 + (1 / Math.max(dt, 1e-4)) * 0.05;
  game.fps = fpsAvg;

  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    input.pollGamepad();
    handleGlobalKeys();
    game.scene.update(STEP);
    if (game.toastT > 0) game.toastT -= STEP;
    input.endFrame();
    acc -= STEP;
    steps++;
  }
  if (steps === 5) acc = 0;

  game.scene.render(game.display.ctx);
  drawToast(game.display.ctx);
}

init();
