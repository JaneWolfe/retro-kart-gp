// The race scene: countdown -> racing -> finish. Owns karts, AI, camera,
// items, particles, audio hooks, pause menu, and all in-race rendering.

import { input } from '../engine/input.js';
import { audio } from '../engine/audio.js';
import { drawText } from '../engine/font.js';
import { angleLerp, clamp, damp, wrapAngle, TAU } from '../engine/math.js';
import { Kart, resolveKartCollisions, resolveSolidCollisions } from './kart.js';
import { AIController } from './ai.js';
import { GhostRun } from './ghost.js';
import { drawWeather, drawDetails, headlights } from './ambient.js';
import { CAMERA_MODES, drawSky } from './mode7.js';
import { drawHUD, drawMinimap, drawCountdown, drawPauseMenu } from './hud.js';
import { KART_FW, KART_FH, KART_FRAMES } from './sprites.js';
import { RACERS, DIFFICULTY_TUNING } from './data.js';
import { N_SAMPLES, SURF, SURF_NAMES, nearestSampleIdx } from './track.js';

const KART_WORLD_SIZE = 48;

const PAUSE_ITEMS = ['RESUME', 'RESTART', 'QUIT TO MENU'];
const SPARK_COLORS = [null, '#4fd0ff', '#ffb030'];

export class RaceScene {
  constructor(game, { racerId, mode = 'gp', secondId }) {
    this.game = game;
    this.racerId = racerId;
    this.mode = mode;
    this.secondId = secondId;
    this.split = mode === 'vs';
  }

  enter() {
    const game = this.game;
    this.track = game.track;
    this.mode7 = game.mode7;
    this.sprites = game.sprites;
    this.totalLaps = game.prefs.laps || 3;
    this.itemsEnabled = this.mode !== 'tt';
    this.ghost = this.itemsEnabled ? null : new GhostRun(game.ghosts);
    this.tuning = DIFFICULTY_TUNING[game.prefs.difficulty] || DIFFICULTY_TUNING.NORMAL;
    this.allowShortcuts = this.tuning.skill >= 0.98;
    this.calm = !!game.prefs.reducedMotion;

    const playerRacer = RACERS.find((r) => r.id === this.racerId) || RACERS[0];
    const index = RACERS.indexOf(playerRacer);
    const others = this.mode === 'tt' ? [] : [1, 3, 6, 2, 4, 5, 7].map(offset =>
      RACERS[(index + offset) % RACERS.length]);
    if (this.split) {
      const second = others.findIndex(r => r.id === this.secondId);
      if (second > 0) others.unshift(...others.splice(second, 1));
      const canvas = document.createElement('canvas');
      this.vertical = game.display.mode === 'crt';
      canvas.width = this.vertical ? game.display.W / 2 : game.display.W;
      canvas.height = this.vertical ? game.display.H : game.display.H / 2;
      this.viewCtx = canvas.getContext('2d', { alpha: false });
      this.viewCtx.imageSmoothingEnabled = false;
    }
    const lineup = [playerRacer, ...others.slice(0, 3)];
    const grid = this.track.startGrid(lineup.length);
    if (this.split) {
      // Start the humans abreast, the same distance from the timing line.
      const s = this.track.samples[grid[0].idx];
      grid[1] = { ...grid[0], x: s.x - s.dy * 24, y: s.y + s.dx * 24 };
    }

    this.karts = lineup.map((racer, i) => new Kart({
      x: grid[i].x, y: grid[i].y, heading: grid[i].heading,
      racer, isPlayer: i === 0 || (this.split && i === 1), sampleIdx: grid[i].idx,
    }));
    this.player = this.karts[0];
    this.lastPlace = 0;
    this.passCooldown = 0;
    this.ai = new Map();
    this.views = this.karts.filter(k => k.isPlayer).map((player, i) => ({
      player, number: i + 1, camMode: 0, tunnelT: 0, messageT: 0, lapPopupT: 0,
      cam: { angle: player.heading, bank: 0, boost: 0 },
    }));
    this.karts.slice(this.views.length).forEach((k, i) => {
      this.ai.set(k, new AIController(k, this.track, this.tuning.skill + i * 0.04, i + 1));
    });

    for (const box of this.track.itemBoxes) box.respawn = 0;

    this.phase = 'countdown';
    this.flyby = this.calm || this.mode === 'demo' ? 0 : 2.6;
    if (this.mode === 'demo') this.ai.set(this.player, new AIController(this.player, this.track));
    this.countdownT = 3.6;
    this.lastCount = 4;
    this.raceTime = 0;
    this.time = 0;
    this.finishT = 0;
    this.paused = false;
    this.pauseSel = 0;
    this.particles = [];
    this.trails = [];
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
    let pos = 0;
    for (const k of this.karts) {
      if (k === kart) continue;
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

  update(dt) {
    if (this.mode === 'demo' && (this.time > 27 || input.anyPressed || input.pressed.size)) {
      if (input.justPressed('start')) this.game.quitToMenu();
      else this.game.endDemo();
      return;
    }
    if (this.paused) { this.updatePause(); return; }
    this.time += dt;
    if ((input.justPressed('back') || input.justPressed('pause')) && this.phase !== 'finished') {
      this.paused = true;
      this.pauseSel = 0;
      audio.engineUpdate(0, {});
      audio.sfx('back');
      return;
    }
    for (const view of this.views) {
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
      this.countdownT -= dt;
      const count = Math.ceil(this.countdownT);
      if (count !== this.lastCount && count >= 1) {
        this.lastCount = count;
        if (count <= 3) audio.sfx('count');
      }
      if (this.countdownT <= 0) {
        this.phase = 'racing';
        audio.sfx('go');
        audio.playMusic(this.track.id === 'sunset' ? 'race' : this.track.id);
        for (const view of this.views) this.showMessage(view, 'GO!', '#3de05a', 1);
      }
    }

    const racing = this.phase !== 'countdown';
    if (racing) this.raceTime += dt; // keeps running so late AI finishers get real times

    // controls + physics
    for (const kart of this.karts) {
      let ctl;
      if (!racing) {
        ctl = { throttle: 0, brake: 0, steer: 0 };
      } else if (this.ai.has(kart)) {
        ctl = this.ai.get(kart).getControls(dt, this.time, this);
      } else {
        ctl = input.drive(kart !== this.player);
      }
      if (ctl.useItem && !kart.finished && this.itemsEnabled && kart.spinT <= 0) this.tryUseItem(kart);
      kart.update(dt, ctl, this.track, racing);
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

    this.updateItemBoxes(dt);
    this.updatePucks(dt);
    this.updateOils(dt);
    // Hits and shield pops append events after physics; consume them before
    // the next Kart.update clears the event queue.
    for (const kart of this.karts) this.handleKartEvents(kart);
    this.updateParticles(dt);
    for (const view of this.views) this.updateCamera(view, dt);

    // Follow the remaining human when P1 is on automatic after finishing.
    const activeView = this.views.find(v => !v.player.finished) || this.views[0];
    const driver = activeView.player;
    this.passCooldown -= dt;
    const place = this.positionOf(this.player);
    if (place !== this.lastPlace && this.raceTime > 2 && !this.player.finished && this.passCooldown <= 0) {
      audio.sfx(place < this.lastPlace ? 'pass' : 'passed');
      this.passCooldown = 1;
    }
    this.lastPlace = place;
    const sp = clamp(Math.abs(driver.speed) / 300, 0, 1);
    audio.engineUpdate(sp, {
      listener: driver,
      setting: this.track.id, rain: this.game.weather === 'RAIN',
      rivals: this.karts.filter(k => k !== driver),
      tunnel: activeView.tunnelT,
      drift: !!driver.drift,
      boost: driver.boostT > 0,
      offroad: driver.surface === SURF.GRASS && sp > 0.05,
    });

    // finish handling
    for (const k of this.karts) {
      if (k.finished || k.lap <= this.totalLaps) continue;
      k.finished = true;
      k.finishTime = this.raceTime;
      if (k.isPlayer) {
        const view = this.views.find(v => v.player === k);
        if (this.ghost) this.ghost.kart = null;
        this.showMessage(view, 'FINISH!', '#ffd83d', 3.5);
        audio.sfx('finish');
        this.ai.set(k, new AIController(k, this.track, 0.9, 0));
      }
    }
    if (this.views.every(v => v.player.finished)) this.phase = 'finished';
    if (this.phase === 'finished') {
      this.finishT += dt;
      if (this.finishT > 3 || input.justPressed('start')) {
        if (this.mode === 'demo') { this.game.endDemo(); return; }
        this.game.showResults(this.buildStandings(), this.racerId, this.mode);
      }
    }
  }

  playerInTunnel(player = this.player) {
    const idx = player.sampleIdx;
    return this.track.tunnels.some((t) => idx >= t.a && idx <= t.b);
  }

  handleKartEvents(kart) {
    for (const ev of kart.events) {
      if (kart.isPlayer) {
        switch (ev) {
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
            if (kart.lap === this.totalLaps) {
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
      if (ev === 'wall') {
        if (kart.isPlayer) {
          this.wallHits++;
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
    // continuous particles (reduced motion: far fewer)
    const pRate = this.calm ? 0.15 : 1;
    if (kart.drift && Math.random() < 0.6 * pRate) this.emitDriftSmoke(kart);
    const snow = this.track.id === 'powder';
    const wet = this.game.weather === 'RAIN';
    const loose = kart.surface === SURF.GRASS || kart.surface === SURF.DIRT;
    if (!kart.airborne && (loose || wet || snow) && Math.abs(kart.speed) > 60 && Math.random() < 0.4 * pRate) {
      this.emitDust(kart);
    }
    if (!kart.airborne && (kart.drift || kart.braking || snow) && kart.speed > 50 &&
        (!kart.lastMark || Math.hypot(kart.lastMark.x-kart.x,kart.lastMark.y-kart.y) > 5)) {
      const mark = {x:kart.x, y:kart.y, angle:kart.heading, time:this.time};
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
    const table = [
      ['turbo', 0.15 + 0.35 * frac],
      ['puck', 0.35 - 0.12 * frac],
      ['oil', 0.28 - 0.13 * frac],
      ['shield', 0.22 - 0.1 * frac],
    ];
    let total = 0;
    for (const [, w] of table) total += w;
    let r = Math.random() * total;
    for (const [item, w] of table) {
      r -= w;
      if (r <= 0) return item;
    }
    return 'turbo';
  }

  tryUseItem(kart) {
    const item = kart.item;
    if (!item) return;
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
          life: 18, owner: kart, armT: 0.8, contacts: new Set(),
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
      if (p.t > 6 || p.x < -100 || p.y < -100 || p.x > 4196 || p.y > 4196) { this.popPuck(i); continue; }
      p.sampleIdx = nearestSampleIdx(t, p.x, p.y, p.sampleIdx, true);
      // barrier bounce (same normal trick as karts: walls run parallel to track)
      if (t.surfaceAt(p.x | 0, p.y | 0) === SURF.WALL) {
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
        if (k.finished || k.airborne || dx * dx + dy * dy >= 16 * 16) {
          o.contacts.delete(k);
        } else if (!o.contacts.has(k) && (k !== o.owner || o.armT <= 0)) {
          o.contacts.add(k);
          k.spinOut();
        }
      }
    }
  }

  updateItemBoxes(dt) {
    if (!this.itemsEnabled) return;
    for (const box of this.track.itemBoxes) {
      if (box.respawn > 0) { box.respawn -= dt; continue; }
      for (const kart of this.karts) {
        if (kart.finished || kart.item || kart.itemRoll > 0) continue;
        const dx = kart.x - box.x, dy = kart.y - box.y;
        if (dx * dx + dy * dy < 20 * 20) {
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
    const ahead = this.track.samples?.[(k.sampleIdx + 22) % N_SAMPLES];
    const curve = ahead ? wrapAngle(Math.atan2(ahead.y-k.y, ahead.x-k.x)-k.heading) : 0;
    const path = k.heading + Math.sin(curve);
    const travel = k.speed > 30 ? Math.atan2(k.vy,k.vx) : k.heading;
    const aim = this.calm || !ahead ? k.heading : angleLerp(
      angleLerp(k.heading,travel,k.drift ? .55 : .18), path, speed*.24);
    cam.angle = angleLerp(cam.angle, aim, damp(this.calm ? 11 : 7.5, dt));
    const lean = this.calm ? 0 : clamp(k.steerVis, -1, 1) * speed * 0.032;
    const road = this.track.samples?.[k.sampleIdx];
    cam.bank += ((this.calm ? 0 : lean + (road?.bank || 0)*.32) - cam.bank) * damp(4, dt);
    cam.boost += ((!this.calm && k.boostT > 0 ? 1 : 0) - cam.boost) * damp(6, dt);
    // Start looking at the gate and settle behind the car before the lights.
    const t = this.calm ? 0 : clamp((this.countdownT - 0.45) / 2.1, 0, 1);
    const intro = t * t * (3 - 2 * t);
    if (intro > 0) {
      const gate = this.track.samples[5];
      cam.angle = angleLerp(k.heading, Math.atan2(gate.y - k.y, gate.x - k.x), intro);
    }
    cam.back = mode.back + 14 * cam.boost + (this.calm ? 0 : speed * 9) + (205 - mode.back) * intro;
    cam.x = k.x - Math.cos(cam.angle) * cam.back;
    cam.y = k.y - Math.sin(cam.angle) * cam.back;
    cam.height = mode.height + (58 - mode.height) * intro;
    cam.height += (k.z || 0) * .47 + (this.calm ? 0 : 3*speed - (k.pitch || 0)*1.3);
    cam.height += this.track.elevationAt?.(k.x, k.y) || 0;
    if (this.flyby > 0) {
      const f = 1 - this.flyby / 2.6;
      const idx = Math.floor(16 + f * 93);
      const a = this.track.samples[idx], b = this.track.samples[idx+1];
      const mix = (16 + f*93) - idx;
      cam.x = a.x + (b.x-a.x)*mix;
      cam.y = a.y + (b.y-a.y)*mix;
      cam.angle = Math.atan2(a.dy,a.dx) + .16*Math.sin(f*Math.PI*2);
      cam.back = 0;
      cam.height = 130 - f*78 + (a.elevation || 0);
    }
  }

  updatePause() {
    if (input.justPressed('up')) { this.pauseSel = (this.pauseSel + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length; audio.sfx('move'); }
    if (input.justPressed('down')) { this.pauseSel = (this.pauseSel + 1) % PAUSE_ITEMS.length; audio.sfx('move'); }
    if (input.justPressed('back') || input.justPressed('pause')) { this.paused = false; return; }
    if (input.justPressed('start')) {
      audio.sfx('select');
      if (this.pauseSel === 0) this.paused = false;
      else if (this.pauseSel === 1) { this.leave(); this.enter(); }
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
        isPlayer: k.isPlayer,
        playerNo: this.views.find(v => v.player === k)?.number,
        time,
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
        life: 0.4, maxLife: 0.4, size: 5,
        color: kart.drift && kart.drift.level > 0 ? SPARK_COLORS[kart.drift.level] : '#d8d8e0',
      });
    }
  }

  emitDust(kart) {
    this.particles.push({
      x: kart.x - Math.cos(kart.heading) * 16 + (Math.random() - 0.5) * 18,
      y: kart.y - Math.sin(kart.heading) * 16 + (Math.random() - 0.5) * 18,
      vx: -kart.vx*.09, vy: -kart.vy*.09, life: 0.38, maxLife: 0.38, size: 4,
      color: this.track.id === 'powder' ? '#f6fcff' : kart.surface === SURF.DIRT ? '#b49064'
        : this.game.weather === 'RAIN' ? '#96bfdc' : '#7a9a50',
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

  // ---- render -------------------------------------------------------------

  render(ctx) {
    const game = this.game;
    const W = game.display.W, H = game.display.H;
    if (this.split) {
      // putImageData ignores transforms. Reuse one half-size buffer for both views.
      const canvas = this.viewCtx.canvas;
      for (const view of this.views) {
        this.renderView(this.viewCtx, view, canvas.width, canvas.height);
        const offset = view.number - 1;
        ctx.drawImage(canvas, this.vertical ? offset * canvas.width : 0, this.vertical ? 0 : offset * canvas.height);
      }
      ctx.fillStyle = '#101020';
      if (this.vertical) ctx.fillRect(W / 2 - 1, 0, 2, H);
      else ctx.fillRect(0, H / 2 - 1, W, 2);
      const x = this.vertical ? W / 2 - 32 : W - 68;
      const y = this.vertical ? H - 67 : H / 2 - 32;
      ctx.fillStyle = 'rgba(10,10,30,0.65)';
      ctx.fillRect(x - 1, y - 1, 66, 66);
      drawMinimap(ctx, this, x, y);
    } else {
      this.renderView(ctx, this.views[0], W, H);
    }
    if (this.phase === 'finished' && !this.calm) {
      for(let i=0;i<68;i++) {
        ctx.fillStyle=['#ffd93c','#ff6664','#70edf2','#fff'][i%4];
        ctx.fillRect((i*149+Math.sin(this.time*4+i)*9)%W,(this.finishT*(61+i%31)+i*53)%(H+50)-50,3,2);
      }
    }
    if (this.paused) drawPauseMenu(ctx, PAUSE_ITEMS, this.pauseSel, W, H);
    if (game.debug) this.renderDebug(ctx, W, H);
  }

  renderView(ctx, view, W, H) {
    const { cam } = view;
    this.mode7.setViewport(W, H);
    if (Math.abs(cam.bank) > 0.002) {
      if (!this.bankCtx) {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        this.bankCtx = c.getContext('2d', { alpha: false });
        this.bankCtx.imageSmoothingEnabled = false;
      }
      this.renderWorld(this.bankCtx, view, W, H);
      // Shear only the world. The kart stays centered and the HUD stays level.
      ctx.save();
      const scale = 1 + Math.abs(cam.bank) * W / H;
      ctx.translate(W / 2, H / 2);
      ctx.transform(1, cam.bank, 0, scale, 0, 0);
      ctx.drawImage(this.bankCtx.canvas, -W / 2, -H / 2);
      ctx.restore();
    } else {
      this.renderWorld(ctx, view, W, H);
    }
    drawWeather(ctx, this, view, W, H);
    if (this.flyby > 0) {
      drawText(ctx, this.track.name, W/2, H*0.18, { scale: 2, align: 'center', outline: '#111426', color: this.track.color });
      drawText(ctx, 'ENTER: SKIP', W/2, H-14, { align: 'center', outline: '#111426' });
      return;
    }
    if (view.player.finished) {
      const y=Math.round(H*.33)-4;
      ctx.fillStyle='#101020c9';
      ctx.fillRect(0,y,W,this.split?19:25);
      for (const x of [0,W-24]) for(let i=0;i<6;i++) {
        ctx.fillStyle=i%2?'#131629':'#fff';
        ctx.fillRect(x+i*4,y,4,4);
        ctx.fillRect(x+i*4,y+(this.split?15:21),4,4);
      }
    }
    drawHUD(ctx, this, view, W, H);
    if (this.mode === 'demo') drawText(ctx, 'DEMO   PRESS ENTER', W/2, H-30, { align: 'center', scale: 2, outline: '#161126', color: '#ffda4e' });
    if (this.phase === 'countdown' || (this.phase === 'racing' && this.raceTime < 0.55)) {
      drawCountdown(ctx, Math.max(0, Math.ceil(this.countdownT)), W, H);
    }
  }

  renderWorld(ctx, view, W, H) {
    const { cam } = view;
    drawSky(ctx, this.game.skyPanorama, cam.angle, W, this.mode7.horizonY, this.mode7.focal);
    this.mode7.render(ctx, cam);
    const scenery = this.game.scenery;
    scenery.render(ctx, this.mode7, cam);
    if (this.game.sky === 'NIGHT') {
      ctx.fillStyle = 'rgba(8,12,44,0.32)';
      ctx.fillRect(0,this.mode7.horizonY,W,H-this.mode7.horizonY);
      if (!this.flyby) headlights(ctx, this.mode7, cam, view.player, scenery.depth);
    }
    drawDetails(ctx, this, view);
    ctx.lineWidth = 1;
    for (const {a,b} of this.trails) {
      const tyre = (m,side) => this.mode7.project(cam,m.x-Math.sin(m.angle)*side,m.y+Math.cos(m.angle)*side);
      for (const side of [-7,7]) {
        const p = tyre(a,side), q = tyre(b,side);
        if (!p || !q || p.depth<55 || p.depth>470 || p.y>=H || p.x<0 || p.x>=W) continue;
        if (scenery.depth[(p.y|0)*W+(p.x|0)] < p.depth-12) continue;
        ctx.strokeStyle = 'rgba(19,20,34,' + (3-this.time+b.time)*.12 + ')';
        ctx.lineWidth = Math.max(1,p.scale*1.7);
        ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(q.x,q.y); ctx.stroke();
      }
    }
    ctx.lineWidth = 1;

    // gather billboards, sort far-to-near
    const sprites = [];
    for (const d of this.track.billboards) {
      if (Math.abs(d.x-cam.x)>1900 || Math.abs(d.y-cam.y)>1900) continue;
      const p = this.mode7.project(cam, d.x, d.y);
      if (!p || p.depth > 1550 || p.x < -120 || p.x > W + 120) continue;
      if (p.depth < cam.back && Math.abs(p.x - W / 2) < (d.size / 2 + 14) * p.scale) continue;
      const img = this.decorSprite(d);
      if (!img) continue;
      let yOff = 0;
      if (d.type === 'balloons') yOff = -6 - Math.sin(this.time * 1.8 + d.x * 0.01) * 4;
      sprites.push({ p, img, worldSize: d.size, yOff });
    }
    for (const box of this.itemsEnabled ? this.track.itemBoxes : []) {
      if (box.respawn > 0) continue;
      const p = this.mode7.project(cam, box.x, box.y);
      if (!p || p.x < -40 || p.x > W + 40) continue;
      const bob = Math.sin(this.time * 3 + box.x) * 3;
      sprites.push({ p, img: this.sprites.itemBox, worldSize: 16, yOff: -8 - bob, spin: true });
    }
    for (const o of this.oils) {
      const p = this.mode7.project(cam, o.x, o.y);
      if (!p || p.x < -40 || p.x > W + 40) continue;
      sprites.push({ p, oil: o });
    }
    for (const pk of this.pucks) {
      const p = this.mode7.project(cam, pk.x, pk.y);
      if (!p || p.x < -40 || p.x > W + 40) continue;
      sprites.push({ p, puck: pk });
    }
    if (this.ghost?.kart) {
      const k = this.ghost.kart;
      const p = this.mode7.project(cam, k.x, k.y);
      if (p) sprites.push({ p, ghost: k });
    }
    for (const k of this.karts) {
      const p = this.mode7.project(cam, k.x, k.y);
      if (!p) continue;
      sprites.push({ p, kart: k });
    }
    for (const pt of this.particles) {
      const p = this.mode7.project(cam, pt.x, pt.y);
      if (!p) continue;
      sprites.push({ p, particle: pt });
    }
    sprites.sort((a, b) => b.p.depth - a.p.depth);

    for (const s of sprites) {
      const { p } = s;
      const kart = s.kart || s.ghost;
      const radius = (kart ? 25 : s.worldSize || 16) * p.scale + 2;
      const rise = kart ? (40 + kart.z + kart.zOff) * p.scale : radius * 2.5;
      const clipped = kart !== view.player && scenery.clip(ctx, p, radius, rise);
      if (clipped === 'hidden') continue;
      if (s.ghost) {
        ctx.globalAlpha = 0.45;
        this.drawKart(ctx, s.ghost, s.p, cam);
        ctx.globalAlpha = 1;
      } else if (s.kart) {
        if (p.depth < cam.back - 1 && Math.abs(p.x-W/2) < 22*p.scale) {
          ctx.globalAlpha = clamp(.13 + Math.abs(p.x-W/2)/(26*p.scale), .13, 1);
        }
        this.drawKart(ctx, s.kart, s.p, cam);
        ctx.globalAlpha = 1;
      }
      else if (s.oil) {
        // flat decal on the road
        const w = 26 * s.p.scale, h = 9 * s.p.scale;
        ctx.globalAlpha = Math.min(0.85, s.oil.life);
        ctx.fillStyle = '#16121f';
        ctx.beginPath();
        ctx.ellipse(s.p.x, s.p.y - h * 0.3, w / 2, h / 2, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(120,100,170,0.35)';
        ctx.beginPath();
        ctx.ellipse(s.p.x - w * 0.12, s.p.y - h * 0.4, w * 0.18, h * 0.2, 0, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (s.puck) {
        const r = Math.max(1.5, 6.5 * s.p.scale);
        ctx.fillStyle = '#ff8030';
        ctx.beginPath();
        ctx.ellipse(s.p.x, s.p.y - r * 0.5, r, r * 0.55, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#2a2a32';
        ctx.beginPath();
        ctx.ellipse(s.p.x, s.p.y - r * 0.8, r, r * 0.55, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#4a4a55';
        ctx.beginPath();
        ctx.ellipse(s.p.x, s.p.y - r * 0.9, r * 0.6, r * 0.3, 0, 0, TAU);
        ctx.fill();
      } else if (s.particle) {
        const pt = s.particle;
        ctx.globalAlpha = pt.life / pt.maxLife * 0.8;
        ctx.fillStyle = pt.color;
        const sz = Math.max(1, pt.size * s.p.scale * 0.55);
        ctx.fillRect(Math.round(s.p.x - sz / 2), Math.round(s.p.y - sz), Math.round(sz), Math.round(sz));
        ctx.globalAlpha = 1;
      } else {
        const sc = (s.worldSize * s.p.scale) / s.img.width;
        let w = s.img.width * sc;
        const h = s.img.height * sc;
        if (s.spin) w *= 0.55 + 0.45 * Math.abs(Math.cos(this.time * 4));
        ctx.drawImage(s.img, Math.round(s.p.x - w / 2), Math.round(s.p.y - h + (s.yOff || 0) * sc), Math.round(w), Math.round(h));
      }
      if (clipped === 'partial') ctx.restore();
    }
  }

  decorSprite(d) {
    const s = this.sprites;
    switch (d.type) {
      case 'tree': return (this.track.id === 'powder' ? s.pines : s.trees)[d.variant];
      case 'sign': return d.dir < 0 ? s.signL : s.signR;
      case 'balloons': return s.balloons;
      case 'lamp': return s.lamp;
      case 'bush': return s.bushes[(d.x | 0) % 2];
      default: return null;
    }
  }

  drawKart(ctx, kart, p, cam) {
    const sheet = this.sprites.karts[kart.racer.id];
    ctx.save();
    // pick view frame from heading relative to camera
    let rel = kart.heading - cam.angle + kart.spinAngle;
    rel += (kart.steerVis || 0) * 0.08;
    let frame = Math.round((rel / TAU) * KART_FRAMES) % KART_FRAMES;
    if (frame < 0) frame += KART_FRAMES;

    const sc = (KART_WORLD_SIZE * p.scale) / KART_FW;
    const squash = this.calm || !kart.landT ? 0 : Math.sin(kart.landT / 0.21 * Math.PI) * 0.13;
    const w = KART_FW * sc * (1 + squash * 0.45), h = KART_FH * sc * (1 - squash);
    const lift = kart.zOff + kart.z; // hop + ramp-jump height
    const y = Math.round(p.y - h - lift * p.scale);

    // shadow stays on the ground, shrinking as the kart flies
    const shScale = 1 / (1 + lift * 0.02);
    ctx.fillStyle = 'rgba(10,10,20,0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x + lift*.16, p.y - h*.11, w * (.25 + .24*Math.abs(Math.sin(rel))) * shScale, Math.max(1.5, h * 0.16 * shScale), 0, 0, TAU);
    ctx.fill();

    // drift sparks under the wheels
    if (kart.drift && kart.drift.level > 0) {
      ctx.fillStyle = SPARK_COLORS[kart.drift.level];
      for (const side of [-0.3, 0.3]) {
        if (Math.random() < 0.8) {
          ctx.fillRect(Math.round(p.x + w * side - 1), Math.round(p.y - 2 - Math.random() * 3), 2, 2);
        }
      }
    }

    if(this.game.weather==='RAIN' && !lift && !this.playerInTunnel(kart)) {
      ctx.save();
      ctx.globalAlpha *= .2;
      ctx.translate(p.x,p.y-1);
      ctx.scale(1,-.58);
      ctx.drawImage(sheet,frame*KART_FW,0,KART_FW,KART_FH,-w/2,-h,w,h);
      ctx.restore();
    }
    ctx.save();
    const bounce = kart.surface === SURF.CURB && kart.speed > 50 ? Math.sin(this.time*65) : 0;
    ctx.translate(p.x, y+h);
    if (!this.calm && !kart.spinAngle) {
      ctx.rotate((kart.roll || 0)*.053 - (this.track.samples[kart.sampleIdx]?.bank || 0));
      ctx.scale(1,1 + (kart.pitch || 0)*.044 + bounce*.022);
    }
    ctx.drawImage(sheet, frame * KART_FW, kart.braking ? KART_FH : 0, KART_FW, KART_FH,
      -Math.round(w/2), -Math.round(h), Math.round(w), Math.round(h));
    ctx.restore();

    // boost glow
    if (kart.boostT > 0) {
      ctx.save();
      ctx.globalAlpha *= 0.5 + Math.sin(this.time * 30) * 0.2;
      ctx.fillStyle = '#ff8030';
      for (const s of [-1,1]) ctx.fillRect(Math.round(p.x+s*w*.14)-2, y+Math.round(h*.83), 4, Math.ceil(h*.18));
      ctx.restore();
    }

    // shield bubble
    if (kart.shield) {
      const pulse = this.calm ? 0.55 : 0.45 + Math.sin(this.time * 6) * 0.15;
      ctx.strokeStyle = `rgba(79,208,255,${pulse})`;
      ctx.lineWidth = Math.max(1, w * 0.05);
      ctx.beginPath();
      ctx.ellipse(p.x, y + h * 0.55, w * 0.62, h * 0.72, 0, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = 'rgba(79,208,255,0.12)';
      ctx.fill();
    }
    ctx.restore();
  }

  renderDebug(ctx, W, H) {
    const k = this.player;
    const lines = [
      `FPS ${this.game.fps.toFixed(0)}`,
      `SPD ${Math.hypot(k.vx, k.vy).toFixed(0)} SURF ${SURF_NAMES[k.surface]}`,
      `IDX ${k.sampleIdx}/${N_SAMPLES} LAP ${k.lap}`,
      `CHECKPOINT ${k.passedHalf ? 'OK' : 'PENDING'}`,
      `WALL HITS ${this.wallHits}`,
      `AIR ${k.z.toFixed(0)} TUNNEL ${this.playerInTunnel() ? 'Y' : 'N'}`,
      `ITEM ${k.item || '-'} PK ${this.pucks.length} OIL ${this.oils.length}${k.shield ? ' SHLD' : ''}${k.spinT > 0 ? ' SPIN' : ''}`,
      `DRIFT ${k.drift ? k.drift.charge.toFixed(2) : '-'} BOOST ${k.boostT.toFixed(2)}`,
      `CAM ${CAMERA_MODES[this.views[0].camMode].name}`,
    ];
    ctx.fillStyle = 'rgba(8,8,20,0.6)';
    ctx.fillRect(2, 30, 132, lines.length * 8 + 4);
    lines.forEach((l, i) => drawText(ctx, l, 5, 33 + i * 8, { color: '#7df07d' }));
  }
}
