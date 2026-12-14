// Menu navigation. The HD interface draws these states and routes pointer actions.
import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { clamp } from '../engine/math.js';
import { encodeGhost } from './ghost.js';
import { RACERS, TRACKS, PAINTS, DIFFICULTIES, LAP_OPTIONS, MODES as GAME_MODES } from './data.js';

function menuNav(items) {
  let idx = null;
  if (input.justPressed('up')) idx = -1;
  if (input.justPressed('down')) idx = 1;
  if (idx !== null) audio.sfx('move');
  return idx;
}

// ---- Main menu ---------------------------------------------------------------

export const MENU_ITEMS = ['RACE', 'CONTROLS', 'OPTIONS', 'CAREER', 'CREDITS'];

export class MenuScene {
  constructor(game) { this.game = game; this.t = 0; this.sel = 0; }

  enter() { audio.playMusic('title'); } // no-op if already playing

  update(dt) {
    this.t += dt;
    if(!this.game.prefs.reducedMotion && this.t>45){this.game.startDemo();return}
    if(input.anyPressed||input.pressed.size)this.t=0;
    const nav = menuNav();
    if (nav) this.sel = (this.sel + nav + MENU_ITEMS.length) % MENU_ITEMS.length;

    if (input.justPressed('start')) {
      audio.sfx('select');
      if (this.sel === 0) this.game.setScene(new ModeSelectScene(this.game));
      else if (this.sel === 1) this.game.setScene(new ControlsScene(this.game));
      else if (this.sel === 2) this.game.setScene(new OptionsScene(this.game));
      else if (this.sel === 3) this.game.setScene(new CareerScene(this.game));
      else this.game.setScene(new CreditsScene(this.game));
    }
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
      { label: 'SPLIT SCREEN', value: p.displayMode === 'wide' ? 'STACKED' : 'SIDE BY SIDE', change: (d) => { p.displayMode = p.displayMode === 'wide' ? 'crt' : 'wide'; this.game.applyPrefs(); } },
      cycle('QUALITY','quality',['AUTO','HIGH','LOW']),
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

}

// ---- Controls ------------------------------------------------------------------

export const CONTROL_ROWS = [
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

}

// ---- Credits ---------------------------------------------------------------------

export class CreditsScene {
  constructor(game) { this.game = game; this.t = 0; }

  update(dt) {
    this.t += dt;
    if (input.justPressed('back') || input.justPressed('start')) {
      audio.sfx('back');
      this.game.setScene(new MenuScene(this.game));
    }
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

}

// ---- Track select -------------------------------------------------------------------

function copyBest(game, event, book = game.ghosts) {
  if (!book.best || !event.clipboardData) return;
  event.clipboardData.setData('text/plain', encodeGhost(book.best));
  event.preventDefault();
  game.toast('BEST GHOST COPIED');
}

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

}

// ---- Results --------------------------------------------------------------------------

function replayInput(scene,dt){
  if(scene.replay){
    if(input.justPressed('back')||input.justPressed('start')||input.justPressed('replay')||
       scene.replay.update(dt))scene.replay=null;
    return true;
  }
  if(!scene.tape?.duration||!input.justPressed('replay'))return false;
  scene.replay=scene.tape;
  scene.replay.elapsed=0;
  audio.sfx('select');
  return true;
}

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
    if(this.page==='scores' && replayInput(this,dt))return;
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

}

export class CareerScene {
  constructor(game) { this.game = game; }
  update() {
    if (input.justPressed('back') || input.justPressed('start')) this.game.quitToMenu();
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
    if(replayInput(this,dt))return;
    this.t += dt;
    if (input.justPressed('start') || input.justPressed('back')) {
      audio.sfx('select');
      this.game.setScene(new MenuScene(this.game));
    } else if (input.justPressed('recover')) {
      audio.sfx('select');
      this.game.startRace(this.racerId, this.mode, this.standings.find(s => s.playerNo === 2)?.racer.id);
    }
  }

}
