// Menu navigation. The HD interface draws these states and routes pointer actions.
import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { clamp } from '../engine/math.js';
import { CUPS } from './career.js';
import { STORY } from './worlds.js';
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
      label, value: String(p[key]),
      change: d => {
        p[key] = values[(values.indexOf(p[key]) + d + values.length) % values.length];
        this.game.rebuildSky();
      },
    });
    return [
      { label: 'SPLIT SCREEN', value: p.displayMode === 'wide' ? 'STACKED' : 'SIDE BY SIDE', change: (d) => { p.displayMode = p.displayMode === 'wide' ? 'crt' : 'wide'; this.game.applyPrefs(); } },
      {label:'ENGINE CLASS', value:p.engine+'cc', change:d=>{
        const classes=[50,100,150,200];
        p.engine=classes[(classes.indexOf(p.engine)+d+4)%4];
        this.game.loadTrack(this.game.track.id);
      }},
      {label:'MIRROR',value:p.mirror?'ON':'OFF',change:()=>{
        p.mirror=!p.mirror;
        this.game.loadTrack(this.game.track.id);
      }},
      {label:'REAR MIRROR',value:p.liveMirror?'ON':'OFF',change:()=>{p.liveMirror=!p.liveMirror}},
      cycle('QUALITY','quality',['AUTO','HIGH','LOW','COMPACT']),
      { label: 'MUSIC VOL', value: `${Math.round(p.musicVol * 100)}%`, change: (d) => { p.musicVol = clamp(Math.round((p.musicVol + d * 0.1) * 10) / 10, 0, 1); this.game.applyPrefs(); } },
      { label: 'SFX VOL', value: `${Math.round(p.sfxVol * 100)}%`, change: (d) => { p.sfxVol = clamp(Math.round((p.sfxVol + d * 0.1) * 10) / 10, 0, 1); this.game.applyPrefs(); } },
      {
        label: 'DIFFICULTY', value: p.difficulty,
        change: (d) => {
          const i = DIFFICULTIES.indexOf(p.difficulty);
          p.difficulty = DIFFICULTIES[(i + d + DIFFICULTIES.length) % DIFFICULTIES.length];
        },
      },
      cycle('AI RIVALS','rivals',[0,1,2,3,4,5,6,7]),
      {
        label: 'LAPS', value: String(p.laps),
        change: (d) => {
          const i = LAP_OPTIONS.indexOf(p.laps);
          p.laps = LAP_OPTIONS[(i + d + LAP_OPTIONS.length) % LAP_OPTIONS.length];
        },
      },
      { label: 'REDUCED MOTION', value: p.reducedMotion ? 'ON' : 'OFF', change: () => { p.reducedMotion = !p.reducedMotion; } },
      cycle('LIGHT', 'sky', ['AUTO', 'DAY', 'DUSK', 'NIGHT','CYCLE']),
      cycle('WEATHER', 'weather', ['AUTO', 'DYNAMIC', 'CLEAR', 'RAIN', 'SNOW']),
      cycle('ANNOUNCER','announcer',['US','CAPTIONS','OFF']),
      {label:'THE SHORTCUT',value:p.navigator?'ON':'OFF',change:()=>{p.navigator=!p.navigator}},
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
  ['C', 'RACE / REPLAY CAMERA'],
  ['J / K', 'REAR MIRROR: P1 / P2'],
  ['T', 'CUSTOMISE IN GARAGE'],
  ['B / N / PAD Y', 'REAR VIEW: P1 / P2 / P1'],
  ['H', 'PHOTO: WASD MOVE, Q/E HEIGHT'],
  ['V / L', 'FINISH / FULL REPLAY'],
  ['M', 'MUTE'],
  ['F', 'FULLSCREEN'],
  ['`', 'DEBUG OVERLAY'],
  ['PAD: STICK', 'STEER + MENUS'],
  ['PAD: A / B', 'GAS + SELECT / BRAKE + BACK'],
  ['PAD: X LB RT', 'ITEM / DRIFT / GAS'],
  ['V / G / PAD RB', 'JUMP / TRICK / HOLD TO GLIDE'],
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
  constructor(game, selected = 'story') {
    this.game = game;
    this.t = 0;
    this.modes = Object.keys(GAME_MODES).filter(id=>id!=='online'||game.online);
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

export class ChapterScene {
  constructor(game,racerId){
    this.game=game;
    this.racerId=racerId;
    this.chapters=TRACKS.filter(t=>t.unleashed);
    this.sel=Math.max(0,this.chapters.findIndex(t=>t.id===game.career.stats.nextChapter));
    this.t=0;
  }
  update(dt){
    this.t+=dt;
    const n=this.chapters.length;
    this.sel=(this.sel+(menuNav()||0)+n)%n;
    if(input.justPressed('back'))this.game.setScene(new SelectScene(this.game,'story',null,this.racerId));
    else if(input.justPressed('start')){
      audio.sfx('select');
      const order=this.chapters.slice(this.sel).map(t=>TRACKS.indexOf(t));
      this.game.startCup(this.racerId,order,STORY);
    }
  }
}

export class CupSelectScene {
  constructor(game,racerId) {
    this.game=game;
    this.racerId=racerId;
    this.sel=0;
    this.t=0;
    this.order=game.prefs.customCup.slice();
  }
  update(dt) {
    this.t+=dt;
    const n=this.building ? TRACKS.length+1 : CUPS.length;
    const nav=menuNav();
    if(nav){
      this.sel=(this.sel+nav+n)%n;
      if(this.building)this.customPage=Math.floor(Math.min(this.sel,TRACKS.length-1)/10);
    }
    if(input.justPressed('back')){
      if(this.building){this.building=false;this.sel=CUPS.length-1}
      else this.game.setScene(new SelectScene(this.game,'cup',null,this.racerId));
      return;
    }
    if(!input.justPressed('start'))return;
    audio.sfx('select');
    const cup=CUPS[this.sel];
    if(!this.building){
      if(cup.order)this.game.startCup(this.racerId,cup.order,cup.name);
      else {this.building=true;this.sel=0;this.customPage=0}
    }else if(this.sel<TRACKS.length){
      const i=this.order.indexOf(this.sel);
      if(i===-1)this.order.push(this.sel);
      else this.order.splice(i,1);
      this.game.prefs.customCup=this.order.slice();
      this.game.savePrefs();
    }else if(this.order.length)this.game.startCup(this.racerId,this.order,'CUSTOM CUP');
    else this.game.toast('CHOOSE A CIRCUIT');
  }
}

export class TrackSelectScene {
  constructor(game, mode, racerId, secondId) {
    this.game = game;
    this.mode = mode;
    this.racerId = racerId;
    this.secondId = secondId;
    this.t = 0;
    this.sel = TRACKS.findIndex(tr=>tr.unleashed);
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
      this.game.loadTrack(track.id);
      this.game.startRace(this.racerId, this.mode, this.secondId);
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

  parts(){
    const r=RACERS[this.sel], kit=this.game.prefs.kit[r.id]||{};
    return [
      ['WHEELS','wheels',['FACTORY','GOLD MESH','CARBON','RALLY']],
      ['SPOILER','spoiler',['FACTORY','LIP','SPORT','GT']],
      ['LIVERY','livery',['SINGLE','TWIN','OFFSET','CLEAN']],
      ['NUMBER','number',null],
    ].map(([name,key,values])=>{
      const n=kit[key]??(key==='number'?this.sel+1:0);
      return {name,value:values?values[n]:String(n).padStart(2,'0'),change:d=>{
        const count=values?.length||100;
        this.game.prefs.kit[r.id]={...kit,[key]:(n+d+count)%count};
        this.game.savePrefs();
      }};
    });
  }

  update(dt) {
    this.t += dt;
    if(input.justPressed('tune')){this.tuning=!this.tuning;this.row=0;return}
    if(this.tuning){
      if(input.justPressed('back')){this.tuning=false;return}
      this.row=(this.row+(menuNav()||0)+5)%5;
      if(this.row===4){if(input.justPressed('start'))this.tuning=false;return}
      const d=input.justPressed('left')?-1:input.justPressed('right')||input.justPressed('start')?1:0;
      if(d)this.parts()[this.row].change(d);
      return;
    }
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
      if(this.mode==='online')this.game.invite=null;
      this.game.setScene(this.first && this.mode==='vs' ? new SelectScene(this.game, this.mode, null, this.first)
        : new ModeSelectScene(this.game, this.mode));
      return;
    }
    if (input.justPressed('start')) {
      audio.sfx('select');
      const id = RACERS[this.sel].id;
      if(this.mode==='online'&&this.game.invite)this.game.startRace(id,'online');
      else if (this.mode === 'vs' && !this.first) this.game.setScene(new SelectScene(this.game, this.mode, id));
      else if(this.mode==='cup')this.game.setScene(new CupSelectScene(this.game,id));
      else if(this.mode==='story')this.game.setScene(new ChapterScene(this.game,id));
      else this.game.setScene(new TrackSelectScene(this.game, this.mode, this.first || id, this.first ? id : null));
    }
  }

}

// ---- Results --------------------------------------------------------------------------

function replayInput(scene,dt){
  if(scene.replay){
    const tape=scene.replay;
    if(input.justPressed('camera'))tape.cycleCamera();
    if(input.justPressed('pause')||input.justPressed('drift'))tape.paused=!tape.paused;
    const seek=Number(input.justPressed('right'))-Number(input.justPressed('left'));
    if(seek)tape.elapsed=clamp(tape.elapsed+seek*5,0,tape.duration-.01);
    if(input.justPressed('back')||input.justPressed('start')||input.justPressed('replay')||input.justPressed('fullReplay')||
       scene.replay.update(dt))scene.replay=null;
    return true;
  }
  const tape=input.justPressed('photo')?scene.fullTape?.highlights():input.justPressed('fullReplay') ? scene.fullTape : input.justPressed('replay') ? scene.tape : null;
  if(!tape?.duration)return false;
  scene.replay=tape;
  tape.camera=scene.game.prefs.reducedMotion?1:0;
  tape.paused=false;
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
      if (this.page === 'map'){
        game.loadTrack(cup.order[cup.round-1].id);
        this.page='scores';
      }
      else game.quitToMenu();
      return;
    }
    if (this.page === 'podium' && input.justPressed('recover')) {
      game.startCup(this.racerId, cup.order.map(tr=>TRACKS.indexOf(tr)), cup.name);
      return;
    }
    if (!input.justPressed('start')) return;
    audio.sfx('select');
    if (this.page === 'scores') {
      this.page = cup.next ? 'map' : 'podium';
      this.t = 0;
      if (!cup.next) {audio.playMusic('podium');audio.sfx('fanfare')}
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
