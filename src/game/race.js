// The race scene: countdown -> racing -> finish. Owns karts, AI, camera,
// items, particles, audio hooks and pause menu. The renderer consumes these views.

import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { angleLerp, clamp, damp, wrapAngle, TAU } from '../engine/math.js';
import { Kart, resolveKartCollisions, resolveSolidCollisions } from './kart.js';
import { AIController } from './ai.js';
import { GhostRun } from './ghost.js';
import {Challenge} from './challenge.js';
import {power,roulette,updateStage} from './overdrive.js';
import {CHAPTERS} from './worlds.js';
import { hazardPose } from './skyway.js';
import { FinishTape } from './replay.js';
import { MODES,RACERS, DIFFICULTY_TUNING } from './data.js';
import { N_SAMPLES, SURF, nearestSampleIdx } from './track.js';


export const CAMERA_MODES = [
  { name: 'NEAR', back: 78, height: 28 },
  { name: 'FAR', back: 109, height: 43 },
  { name: 'HIGH', back: 135, height: 65 },
  { name: 'BONNET', back: 78, height: 28 },
  { name: 'COCKPIT', back: 78, height: 28 },
];
export const PAUSE_ITEMS = ['RESUME', 'PHOTO MODE', 'RESTART', 'QUIT TO MENU'];
export const ENGINE_SCALE = {50:.74, 100:1, 150:1.15, 200:1.32};
const SPARK_COLORS = [null, '#4fd0ff', '#ffb030'];

export function updateDraft(k,field,dt){
  const x=Math.cos(k.heading),y=Math.sin(k.heading);
  const tucked=k.speed>115 && !k.finished && !k.airborne && !k.drift && k.spinT<=0 &&
    field.some(o=>{
      if(Math.abs((k.roadHeight||0)-(o.roadHeight||0))>35 || o===k||o.finished||o.airborne||o.speed<110||Math.cos(o.heading-k.heading)<.92)return false;
      const dx=o.x-k.x,dy=o.y-k.y,gap=dx*x+dy*y;
      return gap>22 && gap<164 && Math.abs(dx*y-dy*x)<17+gap*.055;
    });
  k.draft=clamp(k.draft+(tucked?1.25:-.85)*dt,0,1);
}

export class RaceScene {
  constructor(game, { racerId, mode = 'gp', secondId, controls }) {
    this.game = game;
    this.racerId = racerId;
    this.mode = mode;
    this.secondId = secondId;
    this.controls=controls;
    this.split = mode === 'vs';
  }

  enter() {
    const game = this.game;
    this.track = game.track;
    this.track.stage=1;this.track.changedAt=0;
    this.stands=this.track.decor?.filter(d=>d.type==='grandstand')||[];
    this.practice = this.mode === 'practice';
    this.sectors=this.practice && this.track.skyway && !this.track.adventure ? [
      ['GRAVITY LOOP',this.track.tunnels[0].a-11,this.track.samples[this.track.tunnels[0].a+50]],
      ['SHIFT DECKS',this.track.crossing-13,this.track.samples[this.track.crossing+10]],
      ['SKY CUT',this.track.cut.entry-10,this.track.cut.points[16]],
      ['AIR RINGS',this.track.launchers[0].i-13,this.track.rings[0]],
    ] : [];
    if(this.practice && this.track.adventure){
      const t=this.track;
      this.sectors=[...t.shortcuts.map(sc=>[sc.name,sc.entry-6,sc.points[16]]),
        ['BREAKAWAY',t.crossing-13,t.samples[t.crossing+6]]];
      if(this.sectors.length<4)this.sectors.push(t.tunnels.length?
        ['INVERSION',t.tunnels[0].a-11,t.samples[t.tunnels[0].a+40]]:
        [t.rooms[0].name,t.rooms[0].a-8,t.samples[t.rooms[0].a+5]]);
    }
    this.pauseItems=[...PAUSE_ITEMS.slice(0,3),...this.sectors.map(([name])=>name),PAUSE_ITEMS.at(-1)];
    this.totalLaps = this.practice ? Infinity : MODES[this.mode]?.challenge?1:game.prefs.laps || 3;
    this.chapter=this.mode==='cup'&&game.cup?.story?CHAPTERS[this.track.id]:null;
    if(this.chapter)this.totalLaps=3;
    this.itemsEnabled = !['sprint','stunt','tt'].includes(this.mode) && !this.practice;
    this.ghost = this.mode === 'tt' ? new GhostRun(game.ghosts) : null;
    this.tuning = DIFFICULTY_TUNING[game.prefs.difficulty] || DIFFICULTY_TUNING.NORMAL;
    this.allowShortcuts = this.tuning.skill >= 0.98;
    this.calm = !!game.prefs.reducedMotion;

    const playerRacer = RACERS.find((r) => r.id === this.racerId) || RACERS[0];
    const index = RACERS.indexOf(playerRacer);
    const others = !this.itemsEnabled ? [] : [1, 3, 6, 2, 4, 5, 7].map(offset =>
      RACERS[(index + offset) % RACERS.length]);
    if (this.split) {
      const second = others.findIndex(r => r.id === this.secondId);
      if (second > 0) others.unshift(...others.splice(second, 1));
      this.vertical = game.display.mode === 'crt';
    }
    const lineup = [playerRacer, ...others.slice(0,Math.max(this.mode==='knockout'?1:0,(game.prefs.rivals??7)+Number(this.split)))];
    const grid = this.track.startGrid(lineup.length);

    this.karts = lineup.map((racer, i) => new Kart({
      x: grid[i].x, y: grid[i].y, heading: grid[i].heading,
      racer, isPlayer: i === 0 || (this.split && i === 1), sampleIdx: grid[i].idx,
    }));
    for(const k of this.karts)k.engine=ENGINE_SCALE[game.prefs.engine]||1;
    this.player = this.karts[0];
    this.challenge=MODES[this.mode]?.challenge?new Challenge(this):null;
    this.weather=game.weather==='DYNAMIC'?this.track.weather:game.weather;
    this.obstacles=this.track.skyway ? this.track.hazards.map(h=>({...h,offset:0,cooldown:0})) : this.itemsEnabled ? [this.track.anchor(3),this.track.anchor(12)].map(idx=>({
      idx,offset:0,cooldown:0,x:this.track.samples[idx].x,y:this.track.samples[idx].y
    })) : [];
    this.photo=null;
    this.lastPlace = 0;
    this.passCooldown = 0;
    this.ai = new Map();
    this.views = this.karts.filter(k => k.isPlayer).map((player, i) => ({
      player, number: i + 1, rear:false, camMode: 0, hideMirror:!game.prefs.liveMirror||game.prefs.quality==='COMPACT', tunnelT: 0, messageT: 0, lapPopupT: 0,
      cam: { angle: player.heading, bank: 0, boost: 0 },
    }));
    this.karts.slice(this.views.length).forEach((k, i) => {
      this.ai.set(k, new AIController(k, this.track, this.tuning.skill + i * .013, RACERS.indexOf(k.racer)));
    });
    this.rival=null;
    if(this.ai.size && !this.split && this.mode!=='demo'){
      const target=this.karts.find(k=>k.racer.id===game.cup?.rival) || this.karts[1];
      this.rival=this.ai.get(target);
      this.rival.duel=this.player;
    }

    for (const box of this.track.itemBoxes) box.respawn = 0;

    this.phase = 'countdown';
    this.flyby = this.calm || this.mode === 'demo' ? 0 : 2.6;
    if (this.mode === 'demo') this.ai.set(this.player, new AIController(this.player, this.track));
    this.countdownT = 3.6;
    this.lastCount = 4;
    this.raceTime = 0;
    this.time = 0;
    this.finishT = 0;
    this.tape=new FinishTape();
    this.fullTape=new FinishTape(true);
    this.paused = false;
    this.pauseSel = 0;
    this.particles = [];
    this.trails = [];
    this.hazardHits=0;
    this.broken=[];
    this.radioUntil=0;
    this.suggested=new Set();
    this.shortcutTip=null;
    if(this.track.skyway)this.stands=[this.track.samples[0]];
    this.wallHits = 0;   // player barrier impacts (debug overlay)
    this.wallSfxT = 0;
    this.pucks = [];     // fired projectiles
    this.oils = [];      // dropped slicks
    for (const view of this.views) this.updateCamera(view, 0);

    audio.stopMusic();
    audio.engineStart();
  }

  leave() {
    audio.engineStop();
    audio.duckMusic(false);
  }

  showMessage(view, text, color = '#fff', dur = 1.6) {
    view.message = text;
    view.messageColor = color;
    view.messageT = dur;
  }

  positionOf(kart) {
    if(kart.out)return kart.out-1;
    let pos = 0;
    for (const k of this.karts) {
      if (k === kart||k.out) continue;
      const tied = k.finished && kart.finished ? k.finishTime === kart.finishTime
        : !k.finished && !kart.finished && k.totalProgress === kart.totalProgress;
      if (tied && this.karts.indexOf(k) < this.karts.indexOf(kart)) pos++;
      if (k.finished && kart.finished) {
        if (k.finishTime < kart.finishTime) pos++;
      } else if (k.finished) pos++;
      else if (!kart.finished && k.totalProgress > kart.totalProgress) pos++;
    }
    return pos;
  }

  // ---- update --------------------------------------------------------------

  report(text,nav=false){
    const p=this.game.prefs;
    if(this.mode==='demo'||this.split||(!nav&&p.announcer==='OFF')||(nav&&!p.navigator))return;
    this.radio=text;
    this.radioUntil=this.time+2.85;
    if(p.announcer==='US')audio.announce(text);
  }

  navigation(){
    const k=this.player;
    if(this.shortcutTip && this.time>this.shortcutTip.until)this.shortcutTip=null;
    if(k.events.includes('fall') && this.shortcutTip){
      this.report('Recalculating. That was not a road.',true);
      this.shortcutTip=null;
    }
    if(k.events.includes('sky_cut')){
      this.report('Shortcut confirmed. I had my doubts.',true);
      this.shortcutTip=null;
    }
    if(k.branch||this.radioUntil>this.time||this.suggested.has(k.lap))return;
    const sc=this.track.shortcuts.find(o=>o.entry-k.sampleIdx>=40 && o.entry-k.sampleIdx<=42);
    if(!sc)return;
    const a=this.track.samples[sc.entry],q=sc.points[21];
    const turn=(q.y-a.y)*a.dx-(q.x-a.x)*a.dy<0?'Left':'Right';
    this.suggested.add(k.lap);
    this.shortcutTip={until:this.time+15};
    this.report(turn+' for '+sc.name.toLowerCase()+'. Trust me.',true);
  }

  update(dt) {
    if (this.mode === 'demo' && (this.time > 27 || input.anyPressed || input.pressed.size)) {
      if (input.justPressed('start')) this.game.quitToMenu();
      else this.game.endDemo();
      return;
    }
    if(this.photo){this.updatePhoto(dt);return}
    for(let i=0;i<this.sectors.length;i++){
      if(input.justPressed('sector'+i)){this.goToSector(i);return}
    }
    if(input.justPressed('photo') && !this.flyby && !this.paused){this.openPhoto();return}
    if (this.paused) { this.updatePause(); return; }
    this.time += dt;
    this.track.moveBridge(this.time);
    if ((input.justPressed('back') || input.justPressed('pause')) && this.phase !== 'finished') {
      this.paused = true;
      audio.silence();
      this.pauseSel = 0;
      audio.engineUpdate(0, {});
      audio.sfx('back');
      return;
    }
    for (const view of this.views) {
      if(input.justPressed(view.number===1?'mirrorView':'p2mirrorView'))view.hideMirror=!view.hideMirror;
      if(!this.flyby && input.justPressed(view.number===1?'rear':'p2rear'))view.rear=!view.rear;
      if (input.justPressed(view.number === 1 ? 'camera' : 'p2camera')) {
        view.camMode = (view.camMode + 1) % CAMERA_MODES.length;
        this.game.toast((this.split ? 'P' + view.number + ' ' : '') + 'CAMERA: ' + CAMERA_MODES[view.camMode].name);
      }
      if (view.messageT > 0) view.messageT -= dt;
      if (view.lapPopupT > 0) view.lapPopupT -= dt;
    }
    if (this.wallSfxT > 0) this.wallSfxT -= dt;

    if (this.flyby > 0) {
      this.flyby = input.justPressed('start') ? 0 : Math.max(0, this.flyby - dt);
      for (const view of this.views) this.updateCamera(view, dt);
      return;
    }
    // countdown
    if (this.phase === 'countdown') {
      for(const v of this.views){
        const gas=(this.controls?.[v.number-1]??input.drive(v.number===2)).throttle>.45;
        if(gas && !v.gas)v.launch=this.countdownT<=.6 && this.countdownT>.04;
        v.gas=gas;
      }
      this.countdownT -= dt;
      const count = Math.ceil(this.countdownT);
      if (count !== this.lastCount && count >= 1) {
        this.lastCount = count;
        if (count <= 3) audio.sfx('count');
      }
      if (this.countdownT <= 0) {
        this.phase = 'racing';
        audio.sfx('go');
        audio.playMusic(this.track.id==='sunset' ? 'race' : this.track.id);
        for(const v of this.views){
          const launch=v.launch && v.gas;
          if(launch){v.player.boostT=1.1;audio.sfx('boost')}
          this.showMessage(v,launch?'FAST START!':'GO!', '#3de05a', 1);
        }
      }
    }

    const racing = this.phase !== 'countdown';
    if (racing) this.raceTime += dt; // keeps running so late AI finishers get real times

    if(this.game.weather==='DYNAMIC'){
      const storm=this.track.id==='powder'?'SNOW':'RAIN';
      this.weather=Math.floor(this.raceTime/22)%2 ? storm : 'CLEAR';
    }
    if(racing){
      const stage=this.track.stage;
      updateStage(this);
      if(stage!==this.track.stage && this.track.unleashed)this.report(this.track.chapters[this.track.stage-1].toLowerCase()+'!');
    }
    // controls + physics
    for (const kart of this.karts) {
      if(kart.out)continue;
      let ctl;
      if (!racing) {
        ctl = { throttle: 0, brake: 0, steer: 0 };
      } else if (this.ai.has(kart)) {
        ctl = this.ai.get(kart).getControls(dt, this.time, this);
      } else {
        ctl = this.controls?.[Number(kart!==this.player)]??input.drive(kart !== this.player);
      }
      if (ctl.useItem && !kart.fallT && !kart.finished && this.itemsEnabled && kart.spinT <= 0) this.tryUseItem(kart);
      if(racing && this.itemsEnabled)updateDraft(kart,this.karts,dt);
      kart.wet=this.weather==='RAIN' && !this.playerInTunnel(kart) && this.mode!=='tt';
      kart.puddle=kart.wet && !!this.track.puddles?.some(p=>{
        const x=kart.x-p.x,y=kart.y-p.y;
        return ((x*p.dx+y*p.dy)/p.length)**2+((y*p.dx-x*p.dy)/p.width)**2<1;
      });
      kart.update(dt, ctl, this.track, racing);
      if(!kart.finished && kart.isPlayer && kart.events.some(e=>['crest','ring','sky_cut','trick_land','fall'].includes(e)))this.fullTape.mark(this.raceTime);
      if(kart.events.includes('respawn')||ctl.recover){
        const controller=this.ai.get(kart);
        if(controller){controller.scPath=null;controller.scCooldown=5;controller.reverseT=0}
        const view=this.views.find(v=>v.player===kart);
        if(view)view.cam.angle=kart.heading;
      }
      // item roulette resolves here (needs positions for the weighting)
      if (kart.itemRoll > 0) {
        kart.itemRoll -= dt;
        if (kart.itemRoll <= 0) {
          kart.item = this.rollItem(kart);
          if (kart.isPlayer) audio.sfx('item_get');
        }
      }
    }

    // Pace the field against the leading human, regardless of seat.
    const leader = Math.max(...this.views.map(v => v.player.finished
      ? (this.totalLaps + 1) * N_SAMPLES : v.player.totalProgress));
    for (const k of this.karts) {
      if (k.isPlayer) continue;
      const gap = leader - k.totalProgress;
      k.speedScale = clamp(1 + gap * this.tuning.rubberGain, this.tuning.rubberMin, this.tuning.rubberMax);
    }

    const hits = resolveKartCollisions(this.karts.filter(k => !k.finished));
    for (const h of hits) {
      if (h.a.isPlayer || h.b.isPlayer) audio.sfx('thud');
    }
    resolveSolidCollisions(this.karts, this.track.solids);
    this.ghost?.update(this.player, this.track);

    this.updateObstacles(dt);
    this.updateItemBoxes(dt);
    this.updatePucks(dt);
    this.updateOils(dt);
    if(racing && this.track.unleashed && !this.player.finished && !this.split && this.game.prefs.navigator)this.navigation();
    if(racing && this.phase!=='finished')this.challenge?.update(this,dt);
    // Hits and shield pops append events after physics; consume them before
    // the next Kart.update clears the event queue.
    if(!this.controls)for (const kart of this.karts)if(!kart.out)this.handleKartEvents(kart);
    this.updateParticles(dt);
    if(!this.controls)for (const view of this.views) this.updateCamera(view, dt);

    // Follow the remaining human when P1 is on automatic after finishing.
    const activeView = this.views.find(v => !v.player.finished) || this.views[0];
    const driver = activeView.player;
    this.passCooldown -= dt;
    const place = this.positionOf(this.player);
    if (place !== this.lastPlace && this.raceTime > 2 && !this.player.finished && this.passCooldown <= 0) {
      if(place===0 && this.time>this.radioUntil+10)this.report('You take the lead!');
      audio.sfx(place < this.lastPlace ? 'pass' : 'passed');
      this.passCooldown = 1;
    }
    this.lastPlace = place;
    const sp = clamp(Math.abs(driver.speed) / 300, 0, 1);
    audio.engineUpdate(this.phase==='countdown'?(activeView.gas ? .67:0):.64*sp+.36*driver.rev, {
      listener: driver, stands:this.stands, finalLap:driver.lap===this.totalLaps,
      setting: this.track.id, rain: this.weather === 'RAIN',
      rivals: this.karts.filter(k => k !== driver),
      tunnel: activeView.tunnelT,
      drift: !!driver.drift,
      boost: driver.boostT > 0,
      offroad: driver.surface === SURF.GRASS && sp > 0.05,
    });

    // finish handling
    for (const k of this.karts) {
      if(k.finished || (k.lap<=this.totalLaps && !(k===this.player && this.challenge?.result)))continue;
      k.finished = true;
      k.finishTime = this.raceTime;
      if (k.isPlayer) {
        const view = this.views.find(v => v.player === k);
        if (this.ghost) this.ghost.kart = null;
        this.showMessage(view, this.challenge?.result||'FINISH!', '#ffd83d', 3.5);
        audio.sfx('finish');
        this.ai.set(k, new AIController(k, this.track, 0.9, 0));
      }
    }
    if(!this.controls && racing && !this.practice && this.mode!=='demo' && this.phase!=='finished'){
      this.tape.record(this);
      this.fullTape.record(this);
    }
    if (this.views.every(v => v.player.finished)) this.phase = 'finished';
    if(this.controls)return;
    if (this.phase === 'finished') {
      this.finishT += dt;
      if (this.finishT > 3 || input.justPressed('start')) {
        if (this.mode === 'demo') { this.game.endDemo(); return; }
        this.game.showResults(this.buildStandings(), this.racerId, this.mode);
        this.game.scene.challenge=this.challenge;
        this.game.scene.tape=this.tape;
        this.game.scene.fullTape=this.fullTape;
      }
    }
  }

  playerInTunnel(player = this.player) {
    const idx = player.sampleIdx;
    if(player.branch?.secret)return !player.branch.sky && player.branchU>26 && player.branchU<119;
    return this.track.rooms?.some(t=>idx>=t.a && idx<=t.b) || this.track.tunnels.some((t) => idx >= t.a && idx <= t.b);
  }

  handleKartEvents(kart) {
    for (const ev of kart.events) {
      if (kart.isPlayer) {
        switch (ev) {
          case 'crest':
            audio.sfx('crest');
            this.showMessage(this.views.find(v=>v.player===kart),'CREST  '+kart.crests.size+' / '+this.track.shortcuts.length,'#ffd754',1.3);
            break;
          case 'ring':
            audio.sfx('spark');
            this.showMessage(this.views.find(v=>v.player===kart),'RING BOOST!', '#ffdb37',.55);
            break;
          case 'sky_cut':
            audio.sfx('trick');
            this.showMessage(this.views.find(v=>v.player===kart),kart.lastSecret||'SKY CUT!', '#ffdd34',1.05);
            break;
          case 'trick':audio.sfx('spark');break;
          case 'trick_land':{
            audio.sfx('trick');
            this.showMessage(this.views.find(v=>v.player===kart),(kart.perfect?'PERFECT ':kart.trickDir?'ROLL ':'SPIN ')+(kart.combo>1?'x'+kart.combo:'BOOST!'), '#7cfff0',.74);
            this.emitBoostFlames(kart);
            break;
          }
          case 'fall':audio.sfx('drop');break;
          case 'respawn':audio.sfx('shield_up');break;
          case 'hop': audio.sfx('hop'); break;
          case 'jump': audio.sfx('jump'); break;
          case 'land': audio.sfx('land'); break;
          case 'spin': audio.sfx('spin'); break;
          case 'shield_pop': audio.sfx('shield_pop'); break;
          case 'boost': audio.sfx('boost'); break;
          case 'spark': audio.sfx('spark'); break;
          case 'item_get': audio.sfx('item_get'); break;
          case 'lap': {
            const view = this.views.find(v => v.player === kart);
            view.lapPopupT = 2.5;
            if(this.practice && kart.lapTimes.length){
              view.best=Math.min(view.best??Infinity,kart.lapTimes.at(-1));
              if(kart.lapTimes.length>2)kart.lapTimes.shift();
            }
            if (kart.lap === this.totalLaps) {
              if(this.totalLaps>1)this.report('Final lap!');
              this.showMessage(view, 'FINAL LAP!', '#ff8040');
              audio.sfx('final_lap');
            } else if (kart.lap <= this.totalLaps) {
              this.showMessage(view, `LAP ${kart.lap}`, '#fff', 1.2);
              audio.sfx('lap');
            }
            break;
          }
        }
      }
      // particles for everyone
      if (ev === 'boost') this.emitBoostFlames(kart);
      if (ev === 'land') {
        for (let i = 0; i < 5; i++) this.emitDust(kart);
      }
      if (ev === 'spin') {
        if (!kart.isPlayer) audio.sfx('spin');
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          this.particles.push({
            x: kart.x + Math.cos(a) * 8, y: kart.y + Math.sin(a) * 8,
            vx: Math.cos(a) * 70, vy: Math.sin(a) * 70,
            life: 0.4, maxLife: 0.4, size: 4, color: '#d8d8e0',
          });
        }
      }
      if (ev === 'wall' || ev==='hazard') {
        if (kart.isPlayer) {
          if(ev==='hazard')this.hazardHits++;
          else this.wallHits++;
          if (this.wallSfxT <= 0) { audio.sfx('thud'); this.wallSfxT = 0.25; }
        }
        for (let i = 0; i < 4; i++) {
          this.particles.push({
            x: kart.x + (Math.random() - 0.5) * 10,
            y: kart.y + (Math.random() - 0.5) * 10,
            vx: -kart.vx * 0.2, vy: -kart.vy * 0.2,
            life: 0.3, maxLife: 0.3, size: 4, color: '#e8e4dc',
          });
        }
      }
    }
    if(kart.fallT || this.track.inside?.(kart.sampleIdx))return;
    // continuous particles (reduced motion: far fewer)
    const pRate = this.calm ? 0.15 : 1;
    if (kart.puddle && kart.speed>45 && !this.calm)this.emitDust(kart);
    if (kart.drift && Math.random() < 0.6 * pRate) this.emitDriftSmoke(kart);
    const snow = this.track.id === 'powder';
    const wet = this.weather === 'RAIN';
    const loose = kart.surface === SURF.GRASS || kart.surface === SURF.DIRT;
    if (!kart.airborne && (loose || wet || snow) && Math.abs(kart.speed) > 60 && Math.random() < 0.4 * pRate) {
      this.emitDust(kart);
    }
    if (!kart.airborne && (kart.drift || kart.braking || snow) && kart.speed > 50 &&
        (!kart.lastMark || Math.hypot(kart.lastMark.x-kart.x,kart.lastMark.y-kart.y) > 5)) {
      const mark = {sampleIdx:kart.sampleIdx,x:kart.x, y:kart.y, angle:kart.heading, time:this.time};
      if (kart.lastMark && this.time-kart.lastMark.time<.15 && Math.hypot(kart.lastMark.x-kart.x,kart.lastMark.y-kart.y)<14) {
        this.trails.push({a:kart.lastMark,b:mark});
      }
      kart.lastMark = mark;
    }
  }

  // ---- items v2 -------------------------------------------------------------

  // Position-weighted roulette: leaders get tools, backmarkers get speed.
  rollItem(kart) {
    const n = this.karts.length;
    const frac = n > 1 ? this.positionOf(kart) / (n - 1) : 1;
    return roulette(frac);
  }

  tryUseItem(kart) {
    const item = kart.item;
    if (!item) return;
    if(!['turbo','shield','puck','oil'].includes(item)){
      const v=this.views.find(v=>v.player===kart);
      if(!power(this,kart,item)){
        if(v)this.showMessage(v,'CLEAR ROAD NEEDED','#ffdf8c',.64);
        return;
      }
      kart.item=kart.stolen||null;kart.stolen=null;
      if(v){
        audio.sfx(item==='pulse'?'thud':'boost');
        this.showMessage(v,item.toUpperCase()+'!', '#79ffe1',.68);
      }
      return;
    }
    kart.item = null;
    switch (item) {
      case 'turbo':
        kart.boostT = Math.max(kart.boostT, 1.2);
        if (kart.isPlayer) audio.sfx('boost');
        this.emitBoostFlames(kart);
        break;
      case 'shield':
        kart.shield = true;
        if (kart.isPlayer) audio.sfx('shield_up');
        break;
      case 'puck': {
        const sp = Math.hypot(kart.vx, kart.vy) + 330;
        this.pucks.push({
          x: kart.x + Math.cos(kart.heading) * 16,
          y: kart.y + Math.sin(kart.heading) * 16,
          vx: Math.cos(kart.heading) * sp,
          vy: Math.sin(kart.heading) * sp,
          t: 0, bounces: 0, owner: kart, sampleIdx: kart.sampleIdx,
        });
        audio.sfx('puck_fire');
        break;
      }
      case 'oil':
        this.oils.push({
          x: kart.x - Math.cos(kart.heading) * 24,
          y: kart.y - Math.sin(kart.heading) * 24,
          sampleIdx:kart.sampleIdx,life: 18, owner: kart, armT: 0.8, contacts: new Set(),
        });
        if (kart.isPlayer) audio.sfx('oil_drop');
        break;
    }
  }

  popPuck(i, color = '#ff8030') {
    const p = this.pucks[i];
    for (let k = 0; k < 6; k++) {
      this.particles.push({
        x: p.x, y: p.y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90,
        life: 0.3, maxLife: 0.3, size: 4, color: k % 2 ? color : '#e8e4dc',
      });
    }
    this.pucks.splice(i, 1);
  }

  updatePucks(dt) {
    const t = this.track;
    for (let i = this.pucks.length - 1; i >= 0; i--) {
      const p = this.pucks[i];
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.t > 6 || p.x < -100 || p.y < -100 || p.x > (t.size||4096)+100 || p.y > (t.size||4096)+100) { this.popPuck(i); continue; }
      p.sampleIdx = nearestSampleIdx(t, p.x, p.y, p.sampleIdx, true);
      // barrier bounce (same normal trick as karts: walls run parallel to track)
      if (t.surfaceAt(p.x | 0, p.y | 0,p.sampleIdx) === SURF.WALL) {
        const sm = t.samples[p.sampleIdx];
        const px = -sm.dy, py = sm.dx;
        const lat = (p.x - sm.x) * px + (p.y - sm.y) * py;
        const sgn = lat >= 0 ? 1 : -1;
        const nx = -px * sgn, ny = -py * sgn;
        const vn = p.vx * nx + p.vy * ny;
        if (vn < 0) { p.vx -= 2 * vn * nx; p.vy -= 2 * vn * ny; }
        p.x += nx * 4; p.y += ny * 4;
        if (++p.bounces > 4) { this.popPuck(i); continue; }
        audio.sfx('puck_bounce');
      }
      // solid decor kills it
      let dead = false;
      for (const s of t.solids) {
        const dx = p.x - s.x, dy = p.y - s.y;
        if (dx * dx + dy * dy < (s.radius + 5) ** 2) { dead = true; break; }
      }
      if (dead) { this.popPuck(i); continue; }
      // kart hits
      for (const k of this.karts) {
        if (k.finished || (k === p.owner && p.t < 0.6)) continue;
        const dx = k.x - p.x, dy = k.y - p.y;
        if(Math.abs((k.roadHeight||0)-(t.samples[p.sampleIdx].elevation||0))>20)continue;
        if (dx * dx + dy * dy < 17 * 17) {
          k.spinOut(); // shield handling inside
          this.popPuck(i);
          dead = true;
          break;
        }
      }
      if (dead) continue;
    }
  }

  updateOils(dt) {
    for (let i = this.oils.length - 1; i >= 0; i--) {
      const o = this.oils[i];
      o.life -= dt;
      if (o.armT > 0) o.armT -= dt;
      if (o.life <= 0) { this.oils.splice(i, 1); continue; }
      for (const k of this.karts) {
        const dx = k.x - o.x, dy = k.y - o.y;
        if (k.finished || k.airborne || Math.abs((k.roadHeight||0)-(this.track?.samples[o.sampleIdx]?.elevation||0))>18 || dx * dx + dy * dy >= 16 * 16) {
          o.contacts.delete(k);
        } else if (!o.contacts.has(k) && (k !== o.owner || o.armT <= 0)) {
          o.contacts.add(k);
          k.spinOut();
        }
      }
    }
  }

  updateObstacles(dt){
    this.track.props?.forEach(({x,y},i)=>{
      if(this.time-this.broken[i]<8)return;
      for(const k of this.karts){
        if(k.out||k.finished||k.fallT||k.z>22||k.speed<36||Math.hypot(k.x-x,k.y-y)>24)continue;
        this.broken[i]=this.time;
        k.boostT=Math.max(k.boostT,.56);
        k.events.push('boost');
        break;
      }
    });
    for(const o of this.obstacles){
      o.cooldown=Math.max(0,o.cooldown-dt);
      const p=this.track.samples[o.idx];
      if(this.track.skyway){
        if(o.stage>this.track.stage)continue;
        const h=hazardPose(o,this.time);
        o.x=h.x;o.y=h.y;o.offset=h.side;
        for(const k of this.karts){
          if(k.power==='phase' || k.finished || k.fallT || k.hazardT || k.recoveryT || k.z>22)continue;
          const x=k.x-o.x,y=k.y-o.y;
          if(Math.abs(x*p.dx+y*p.dy)>23 || Math.abs(y*p.dx-x*p.dy)>(o.train?217:o.kind===1?31:23))continue;
          k.hazardT=.8;
          if(k.shield){k.shield=false;k.events.push('shield_pop')}
          else{
            k.vx*=.48;k.vy*=.48;k.speed*=.48;k.boostT=0;k.impactT=.21;
            k.events.push('hazard');
          }
        }
        continue;
      }
      o.offset=38*Math.sin(this.raceTime*1.55+o.idx);
      o.x=p.x-p.dy*o.offset;
      o.y=p.y+p.dx*o.offset;
      if(o.cooldown>0)continue;
      for(const k of this.karts){
        if(k.power==='phase' || k.finished || k.airborne || Math.hypot(k.x-o.x,k.y-o.y)>18)continue;
        o.cooldown=3;
        if(k.boostT<=0 && !k.shield){k.vx*=.76;k.vy*=.76}
        if(k.isPlayer)audio.sfx('thud');
        for(let j=0;j<8;j++)this.emitDust(k);
        break;
      }
    }
  }

  updateItemBoxes(dt) {
    if (!this.itemsEnabled) return;
    for (const box of this.track.itemBoxes) {
      if (box.respawn > 0) { box.respawn -= dt; continue; }
      for (const kart of this.karts) {
        if (kart.finished || kart.fallT || kart.z>32 || kart.item || kart.itemRoll > 0) continue;
        const dx = kart.x - box.x, dy = kart.y - box.y;
        if (dx * dx + dy * dy < (kart.power==='magnet'?105:20)**2) {
          box.respawn = 3;
          kart.itemRoll = 0.9;
          if (kart.isPlayer) audio.sfx('item_tick');
          break;
        }
      }
    }
  }

  updateCamera(view, dt) {
    const mode = CAMERA_MODES[view.camMode];
    const { player: k, cam } = view;
    view.tunnelT = clamp(view.tunnelT + (this.playerInTunnel(k) ? 5 : -5) * dt, 0, 1);
    // reduced motion: camera tracks tighter, less swing
    const speed = clamp(k.speed / 225, 0, 1);
    const ahead = k.branch?.points[Math.min(k.branch.points.length-1,Math.floor(k.branchU)+10)] || this.track.samples?.[(k.sampleIdx + 15 + Math.round(speed*15)) % N_SAMPLES];
    const curve = ahead ? wrapAngle(Math.atan2(ahead.y-k.y, ahead.x-k.x)-k.heading) : 0;
    const path = k.heading + Math.sin(curve);
    const travel = k.speed > 30 ? Math.atan2(k.vy,k.vx) : k.heading;
    const aim = this.calm || !ahead ? k.heading : angleLerp(
      angleLerp(k.heading,travel,k.drift ? .55 : .18), path, speed*.32);
    cam.angle = angleLerp(cam.angle, aim, damp(this.calm ? 11 : 7.5, dt));
    const lean = this.calm ? 0 : clamp(k.steerVis, -1, 1) * speed * 0.032;
    const road = k.branch?.points[Math.floor(k.branchU)]||this.track.samples?.[k.sampleIdx];
    cam.bank += ((this.calm ? 0 : lean + (road?.bank || 0)*.32) - cam.bank) * damp(4, dt);
    cam.boost += ((!this.calm && k.boostT > 0 ? 1 : 0) - cam.boost) * damp(6, dt);
    // Start looking at the gate and settle behind the car before the lights.
    const t = this.calm ? 0 : clamp((this.countdownT - 0.45) / 2.1, 0, 1);
    const intro = t * t * (3 - 2 * t);
    if (intro > 0) {
      const gate = this.track.samples[5];
      cam.angle = angleLerp(k.heading, Math.atan2(gate.y - k.y, gate.x - k.x), intro);
    }
    const impact=this.calm?0:(k.impactT||0)*Math.sin((this.time||0)*65);
    cam.back = mode.back + 14*cam.boost + (this.calm?0:speed*9+(k.load||0)*5+Math.min(9,(k.z||0)*.16)) + 46*intro;
    cam.lead=this.calm?0:clamp(Math.sin(curve)*speed*.18,-.12,.12);
    const dx=Math.cos(cam.angle),dy=Math.sin(cam.angle);
    const limit=this.track.cameraClearance?.(k.x,k.y,dx,dy,cam.back) ?? cam.back;
    cam.arm=Math.min(limit,(cam.arm??limit)+dt*140);
    cam.x = k.x - dx * cam.arm - dy*impact*7;
    cam.y = k.y - dy * cam.arm + dx*impact*7;
    const ground = this.track.elevationAt?.(k.x,k.y,k.sampleIdx) || 0;
    const behind = this.track.elevationAt?.(cam.x,cam.y,k.sampleIdx) || 0;
    cam.height = mode.height + 38 * intro + Math.max(behind,ground-10) + (k.z || 0)*.67
      + (this.calm ? 0 : (k.heave||0)*.82+impact*8-3.2*Math.sin(Math.PI*(k.landT||0)/.21));
    if(this.track.skyway && k.fallT){
      cam.height=ground+42;
    }
    if (this.flyby > 0) {
      const f = 1 - this.flyby / 2.6;
      const start=this.chapter?this.track.rooms[0].a-10:16;
      const idx = Math.floor(start + f * 93);
      const a = this.track.samples[idx], b = this.track.samples[idx+1];
      const mix = (start + f*93) - idx;
      cam.x = a.x + (b.x-a.x)*mix;
      cam.y = a.y + (b.y-a.y)*mix;
      cam.angle = Math.atan2(a.dy,a.dx) + .16*Math.sin(f*Math.PI*2);
      cam.back = 0;
      const entry=this.chapter?0:this.track.bridge[0];
      const approach=clamp((entry-5-16-f*93)/30,0,1);
      const sweep=approach*approach*(3-2*approach);
      cam.height = Math.min(151-f*105,66+86*sweep) + (a.elevation || 0);
      cam.x -= a.dy*62*Math.sin(f*Math.PI);
      cam.y += a.dx*62*Math.sin(f*Math.PI);
      cam.angle -= .44*Math.sin(f*Math.PI);
    }
  }

  openPhoto(){
    const camera=this.game.renderer.camera;
    const dir=camera.getWorldDirection(camera.position.clone());
    this.photo={position:camera.position.clone(),yaw:Math.atan2(dir.z,dir.x),pitch:Math.asin(dir.y),fov:camera.fov};
    this.paused=true;
    this.pauseSel=0;
    audio.engineUpdate(0,{});
  }

  updatePhoto(dt){
    if(input.justPressed('back')||input.justPressed('photo')||input.justPressed('pause')){
      this.photo=null;
      return;
    }
    const f=this.photo;
    const axis=(a,b)=>Number(input.isDown(a))-Number(input.isDown(b));
    f.yaw+=axis('right','left')*dt*1.8;
    f.pitch=clamp(f.pitch+axis('up','down')*dt*1.3,-1.54,1.54);
    const step=dt*(input.isDown('p2drift')?320:100);
    const forward=step*axis('p2up','p2down'),side=step*axis('p2right','p2left');
    f.position.x+=forward*Math.cos(f.yaw)-side*Math.sin(f.yaw);
    f.position.z+=forward*Math.sin(f.yaw)+side*Math.cos(f.yaw);
    f.position.y=clamp(f.position.y+step*axis('p2recover','p2item'),1,940);
    if(input.justPressed('start'))f.save=true;
  }

  goToSector(i){
    const k=this.player,v=this.views[0];
    if(this.track.adventure)this.track.stage=i===this.track.shortcuts.length?3:1;
    k.safeIdx=this.sectors[i][1];
    k.recover(this.track);
    const target=this.sectors[i][2];
    k.heading=Math.atan2(target.y-k.y,target.x-k.x);
    k.speed=155;k.vx=Math.cos(k.heading)*k.speed;k.vy=Math.sin(k.heading)*k.speed;
    k.recoveryT=0;
    k.passedHalf=false;
    // Discard the interrupted lap. Timing starts again at the finish line.
    k.circuit=k.lap=0;
    k.lapTimes.length=0;
    k.lastMark=null;
    this.trails.length=this.particles.length=0;
    k.collected.clear();
    v.cam.angle=k.heading;
    v.rear=false;v.lapPopupT=0;
    this.paused=false;
    this.flyby=this.countdownT=0;
    this.phase='racing';
    this.raceTime=Math.max(this.raceTime,.6);
    this.updateCamera(v,1);
    this.showMessage(v,this.sectors[i][0], '#fff',.65);
    audio.playMusic(this.track.id);
  }

  updatePause() {
    if (input.justPressed('up')) { this.pauseSel = (this.pauseSel + this.pauseItems.length - 1) % this.pauseItems.length; audio.sfx('move'); }
    if (input.justPressed('down')) { this.pauseSel = (this.pauseSel + 1) % this.pauseItems.length; audio.sfx('move'); }
    if (input.justPressed('back') || input.justPressed('pause')) { this.paused = false; return; }
    if (input.justPressed('start')) {
      audio.sfx('select');
      if (this.pauseSel === 0) this.paused = false;
      else if (this.pauseSel === 1) this.openPhoto();
      else if (this.pauseSel === 2) { this.leave(); this.enter(); }
      else if(this.sectors[this.pauseSel-3])this.goToSector(this.pauseSel-3);
      else this.game.quitToMenu();
    }
  }

  buildStandings() {
    // Unfinished karts get an estimated time from their average pace.
    const list = [...this.karts].sort((a, b) => this.positionOf(a) - this.positionOf(b));
    return list.map((k) => {
      let time = k.finishTime;
      if (time == null) {
        const progress = Math.max(1, k.totalProgress - N_SAMPLES + 16);
        const pace = this.raceTime / Math.max(1, progress);
        const remaining = Math.max(0,(this.totalLaps + 1) * N_SAMPLES - k.totalProgress);
        time = this.raceTime + remaining * pace;
      }
      return {
        racer: k.racer,
        bonus:k===this.player && !!this.chapter?.won(k,this.positionOf(k)+1),
        isPlayer: k.isPlayer,
        crests:[...k.crests],
        playerNo: this.views.find(v => v.player === k)?.number,
        time,
        out:k.out,
        estimated: k.finishTime == null,
        bestLap: k.lapTimes.length ? Math.min(...k.lapTimes) : null,
        lapTimes: k.lapTimes.slice(),
        newBest: this.ghost?.newBest,
      };
    });
  }

  // ---- particles -------------------------------------------------------------

  emitDriftSmoke(kart) {
    const back = -10;
    for (const side of [-7, 7]) {
      this.particles.push({
        x: kart.x + Math.cos(kart.heading) * back - Math.sin(kart.heading) * side,
        y: kart.y + Math.sin(kart.heading) * back + Math.cos(kart.heading) * side,
        vx: -kart.vx * 0.1, vy: -kart.vy * 0.1,
        life: 0.4, maxLife: 0.4, size: 5, mist: !kart.drift?.level,
        color: kart.drift && kart.drift.level > 0 ? SPARK_COLORS[kart.drift.level] : '#d8d8e0',
      });
    }
  }

  emitDust(kart) {
    this.particles.push({
      x: kart.x - Math.cos(kart.heading) * 16 + (Math.random() - 0.5) * 18,
      y: kart.y - Math.sin(kart.heading) * 16 + (Math.random() - 0.5) * 18,
      vx: -kart.vx*.09, vy: -kart.vy*.09, life: 0.38, maxLife: 0.38, size: 4, mist:true,
      color: this.track.id === 'powder' ? '#f6fcff' : kart.surface === SURF.DIRT ? '#b49064'
        : this.weather === 'RAIN' ? '#96bfdc' : '#7a9a50',
    });
  }

  emitBoostFlames(kart) {
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: kart.x - Math.cos(kart.heading) * 12,
        y: kart.y - Math.sin(kart.heading) * 12,
        vx: -Math.cos(kart.heading) * 60 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(kart.heading) * 60 + (Math.random() - 0.5) * 30,
        life: 0.3, maxLife: 0.3, size: 5,
        color: i % 2 ? '#ff8030' : '#ffd83d',
      });
    }
  }

  updateParticles(dt) {
    while (this.trails.length && (this.trails.length>180 || this.time-this.trails[0].b.time>3)) this.trails.shift();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
}
