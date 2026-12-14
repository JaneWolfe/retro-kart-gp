// Retro Kart GP — bootstrap, game loop, scene manager, global hotkeys.

import {Renderer} from './three/renderer.js';
import {Interface} from './three/interface.js';
import { input } from './engine/input.js';
import { audio } from './engine/audio.js';
import { buildTrack } from './game/track.js';
import { RACERS, TRACKS } from './game/data.js';
import { MenuScene, ResultsScene, CupScene } from './game/scenes.js';
import { Career, Championship } from './game/career.js';
import { RaceScene } from './game/race.js';
import { GhostBook } from './game/ghost.js';

const PREFS_KEY = 'retro-kart-championship-prefs';

const game = {
  display: {mode:'wide',toggleFullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}},
  prefs: {
    displayMode: 'wide', quality:'AUTO', musicVol: 0.7, sfxVol: 0.8, muted: false,
    difficulty: 'NORMAL', engine:100, mirror:false, customCup:[], laps: 3, reducedMotion: false,
    sky: 'AUTO', weather: 'AUTO', paint: {},
  },
  scene: null,
  debug: false,
  fps: 60,
  toastText: null,
  toastT: 0,
  career: new Career(),
  books: new Map(),
  demoIndex: 0,

  recordKey(id) {
    return id + '-' + this.prefs.engine + (this.prefs.mirror ? '-mirror' : '');
  },

  bookFor(id) {
    id = this.recordKey(id);
    if (!this.books.has(id)) this.books.set(id, new GhostBook(id));
    return this.books.get(id);
  },

  repaint(racer, index) {
    this.prefs.paint[racer.id] = index;
  },

  loadTrack(id) {
    if (this.track?.recordKey !== this.recordKey(id)) {
      this.track = buildTrack(id, this.prefs.mirror);
      this.track.recordKey = this.recordKey(id);
      this.ghosts = this.bookFor(id);
    }
    this.rebuildSky();
  },

  startDemo() {
    const idx = this.demoIndex++;
    this.loadTrack(TRACKS[idx % TRACKS.length].id);
    this.startRace(RACERS[idx % RACERS.length].id, 'demo');
  },

  endDemo() { this.quitToMenu(); },

  startCup(racerId, first, name) {
    this.cup = new Championship(first, name);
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
    if (saved && this.career.earned.length) this.toast(this.career.earned.join(' / '));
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
      this.display.mode=p.displayMode;
      this.rebuildSky();
    }

    audio.setMusicVolume(p.musicVol);
    audio.setSfxVolume(p.sfxVol);
    audio.setMuted(p.muted);
  },

  rebuildSky() {
    this.sky = this.prefs.sky === 'AUTO' ? this.track.sky : this.prefs.sky;
    this.weather = this.prefs.weather === 'AUTO' ? this.track.weather : this.prefs.weather;
  },
};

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

async function init() {
  game.loadPrefs();
  game.display.mode=game.prefs.displayMode;
  game.renderer=new Renderer(document.getElementById('world'));
  game.ui=new Interface(game);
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

  game.setScene(new MenuScene(game));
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

  game.renderer.draw(game,dt);
  game.ui.draw();
}

init().catch(error=>{
  console.error(error);
  document.getElementById('loading').textContent='3D unavailable. Enable WebGL 2 or open the GT milestone.';
});
