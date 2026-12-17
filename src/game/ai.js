// AI driver: chases a lookahead point on the racing line with a personal
// lateral offset, brakes for corners, recovers when stuck, and gets a mild
// rubber-band on top speed (applied by the race scene via kart.speedScale).
// Phase B: drifts on sustained corners, uses items with intent, and takes
// shortcuts on high difficulty.

import { clamp, wrapAngle } from '../engine/math.js';
import { N_SAMPLES, SURF } from './track.js';

export class AIController {
  constructor(kart, track, skill = 1, seed = 0) {
    this.kart = kart;
    this.track = track;
    this.skill = skill;          // 0.85..1.05 — scales corner speed & reactions
    this.lineOffset = ((seed % 3) - 1) * 16;
    this.attack = [.5,.25,.85,.6,.92,.35,.72,.45][seed%8];
    this.defense = [.3,.8,.4,.65,.2,.7,.6,.85][seed%8];
    this.style=['apex','guard','stunt','apex','hunter','guard','stunt','hunter'][seed%8];
    this.errorAt = 12+seed*3.8;
    this.error = 0;
    this.passOffset = 0;
    this.passUntil = 0;
    this.passLane = 0;
    this.lastChaser = null;
    this.rival = null;
    this.rivalUntil = 0;
    this.duel=null;
    this.retaliations=0;
    this.offsetPhase = seed * 2.1;
    this.stuckT = 0;
    this.reverseT = 0;
    // displacement-based stuck detection (catches wall-pinned crawling,
    // which keeps speed just above the naive threshold)
    this.stuckX = kart.x;
    this.stuckY = kart.y;
    this.stuckClock = 0;
    this.itemDelay = 1 + (seed % 5) * 0.7;
    // drifting state
    this.drifting = false;
    this.driftT = 0;
    this.hopArmed = false;
    // shortcut state
    this.scPath = null;
    this.scCooldown = 0;
  }

  getControls(dt, time, race = null) {
    const k = this.kart, t = this.track;
    const speed = Math.hypot(k.vx, k.vy);

    if(k.fallT){this.scPath=null;this.scCooldown=8;return {throttle:0,brake:0,steer:0}}
    let jump=!!(k.airborne && !k.trick && k.vz>25 && k.z>18 && (this.skill>.92||this.style==='stunt'));
    if (this.scCooldown > 0) this.scCooldown -= dt;

    // stuck → back up briefly
    if (this.reverseT > 0) {
      this.reverseT -= dt;
      if (this.reverseT <= 0) this.drifting = false;
      return { throttle: 0, brake: 1, steer: 0, drift: false, driftPressed: false, useItem: false };
    }
    if (speed < 18 && k.spinT <= 0) {
      this.stuckT += dt;
      if (this.stuckT > 1.6) { this.stuckT = 0; this.reverseT = 0.8; this.scPath = null; }
    } else this.stuckT = 0;
    this.stuckClock += dt;
    if (this.stuckClock > 1.5) {
      if (Math.hypot(k.x - this.stuckX, k.y - this.stuckY) < 35 && k.spinT <= 0) {
        this.reverseT = 0.9;
        this.scPath = null;
      }
      this.stuckX = k.x;
      this.stuckY = k.y;
      this.stuckClock = 0;
    }

    // maybe commit to a shortcut (high difficulty only)
    const chasing=this.duel && !this.duel.finished && this.duel.totalProgress>k.totalProgress;
    if (!this.scPath && this.scCooldown <= 0 && (race?.allowShortcuts || (this.skill>=.91 && (this.style==='stunt'||chasing) && t.skyway)) && t.shortcuts) {
      for (const sc of t.shortcuts) {
        const d = (sc.entry - k.sampleIdx + N_SAMPLES) % N_SAMPLES;
        if (d > 12 && d < 20 && Math.random() < (this.style==='guard'?.005:.012+this.attack*.032+(chasing?.022:0))) {
          this.scPath = { pts: sc.points, exit: sc.exit, i: 1, until: time + (t.skyway?17:9) };
          this.drifting = false;
          break;
        }
      }
    }

    // target: shortcut waypoint or lookahead on the racing line
    // Don't circle back for a missed marker after jumping or taking a hit.
    if (this.scPath) {
      const path = this.scPath;
      while (path.i < path.pts.length) {
        const p = path.pts[path.i], prev = path.pts[path.i - 1];
        const ahead = (p.x-k.x)*(p.x-prev.x) + (p.y-k.y)*(p.y-prev.y);
        if (ahead > 0 && Math.hypot(p.x-k.x,p.y-k.y) > 38) break;
        path.i++;
      }
      if (path.i === path.pts.length || time > path.until) {
        this.scPath = null;
        this.scCooldown = 4;
      }
    }
    let tx, ty, turnAmt;
    if (this.scPath) {
      const path = this.scPath;
      const end = path.pts.at(-1);
      const pt = Math.hypot(end.x-k.x,end.y-k.y)<105 && path.exit != null
        ? t.samples[(path.exit+9)%N_SAMPLES]
        : path.pts[Math.min(path.i + (t.skyway?6:2), path.pts.length - 1)];
      tx = pt.x; ty = pt.y;
      turnAmt = Math.abs(wrapAngle(Math.atan2(ty-k.y,tx-k.x)-k.heading))*.62;
    } else {
      const look = Math.round((7+Math.min(20,speed*.058))*(t.skyway ? .58:1));
      const idx = (k.sampleIdx + look) % N_SAMPLES;
      const s = t.samples[idx];
      const here = t.samples[k.sampleIdx];
      const bend = here.dx*s.dy - here.dy*s.dx;
      const lateral=(k.y-here.y)*here.dx-(k.x-here.x)*here.dy;
      let leader=null, chaser=null, front=166, back=-145;
      let lane=0, left=0, right=0;
      for (const rival of race?.karts || []) {
        if (rival === k || rival.finished || Math.abs(k.roadHeight-rival.roadHeight)>32) continue;
        const dx = rival.x-k.x, dy = rival.y-k.y;
        const gap = dx*here.dx + dy*here.dy;
        const side = dy*here.dx - dx*here.dy;
        if(Math.abs(side)>70 || Math.cos(k.heading-rival.heading)<.62)continue;
        if(gap>-34 && gap<110){
          if(lateral+side<0)left++; else right++;
        }
        if(gap<0 && gap>back && Math.abs(side)<40){
          chaser=rival;
          back=gap;
        }
        if(gap>0 && gap<front && Math.abs(side)<32){
          leader=rival;
          front=gap;
          lane=lateral+side;
        }
        // Remember the driver who just got past, even after they leave the tow.
        if(rival===this.lastChaser && gap>=0 && time>2){
          if(rival===this.duel){
            this.retaliations++;
            this.itemDelay=Math.min(this.itemDelay,.22);
            this.reactionUntil=time+2;
          }
          this.rival=rival;
          this.rivalUntil=time+(this.style==='hunter'?14:7);
        }
      }
      this.lastChaser=chaser;
      if(time>=this.rivalUntil)this.rival=null;
      let pass=0;
      if(time<this.passUntil){
        pass=this.passLane;
      }else if(leader){
        const attack=this.attack+(this.rival===leader ? .22 : 0)+(this.duel===leader?.15:0);
        const closing=Math.max(0,k.speed-leader.speed);
        const commit=36+attack*26+Math.min(35,closing*.55)+k.draft*31;
        if(front<commit){
          // Take a free lane, then hold it long enough to clear the other car.
          const side=left!==right ? (left>right ? 1:-1)
            : Math.abs(lane)>8 ? -Math.sign(lane) : Math.sign(bend||this.lineOffset||1);
          this.passUntil=time+.34+attack*.27;
          this.passLane=pass=side*32;
        }else if(speed>115 && Math.abs(bend)<.2){
          pass=clamp(lane-this.lineOffset*.72,-24,24);
        }
      }else if(chaser && back < -38 && chaser.speed>k.speed && this.skill>=.93 && Math.abs(bend)>.08){
        pass=Math.sign(bend)*(this.style==='guard'?33:12+this.defense*19);
      }
      if(!pass && t.unleashed && this.style!=='guard'){
        const zone=t.zones.find(z=>z.stage<=t.stage&&idx>=z.a&&idx<z.b);
        if(zone?.type==='belt')pass=t.mirror?-29:29;
        if(zone?.type==='current')pass=-this.lineOffset;
      }
      for(const obstacle of race?.obstacles||[]){
        if(obstacle.stage>t.stage)continue;
        const range=(obstacle.idx-k.sampleIdx+N_SAMPLES)%N_SAMPLES;
        if(range<18 && obstacle.cooldown<=0){
          pass=obstacle.offset<0?31:-31;
          if(t.skyway && range>0 && range*t.length/N_SAMPLES<speed*.38 &&
             Math.abs(lateral-obstacle.offset)<(obstacle.train?270:42) && this.skill>=.9)jump=true;
        }
      }
      // Occasionally miss an apex, then progressively correct the line.
      if(time>=this.errorAt && Math.abs(bend)>.12){
        this.errorAt=time+21+13*this.skill+this.attack*9;
        this.error=-Math.sign(bend)*(this.style==='apex'?9:14+this.attack*12);
      }
      this.error*=Math.exp(-2.3*dt);
      this.passOffset += (pass-this.passOffset)*dt*4;
      const narrow=t.skyway && k.sampleIdx>=t.crossing-17 && k.sampleIdx<t.crossing+40;
      const wander = narrow ? 0 : clamp(this.lineOffset*.72 + Math.sin(time*.4+this.offsetPhase)*6
        + this.passOffset + bend*14 + this.error,-32,32);
      tx = s.x - s.dy * wander;
      ty = s.y + s.dx * wander;
      const far = t.samples[(idx + 12) % N_SAMPLES];
      turnAmt = Math.max(Math.abs(bend)*.65, Math.abs(wrapAngle(Math.atan2(far.dy, far.dx) - Math.atan2(s.dy, s.dx))));
    }
    const desired = Math.atan2(ty - k.y, tx - k.x);
    const diff = wrapAngle(desired - k.heading);
    const steer = clamp(diff / 0.45, -1, 1);

    // corner speed control
    const cornerLimit = (1-Math.abs(this.error)*.007) * (108 + 239 * Math.exp(-turnAmt * 1.85)) * (this.skill+(this.rival?.finished===false ? .018 : 0)) *
      (k.wet && turnAmt>.15 ? .95:1) * (k.surface === SURF.ICE ? 0.8 : 1) + this.attack*8;
    let throttle = 1, brake = 0;
    if(t.skyway && this.scPath?.i>112 && speed>232){
      // Scrub launch speed before the tightening merge, not after leaving it.
      throttle=0;
      brake=.82;
    }else if (speed > cornerLimit) { throttle = 0; brake = turnAmt > 0.5 && !k.drift ? 0.7 : 0; }
    if (k.surface === SURF.GRASS) throttle = 1; // power through grass back to the road

    // drift on sustained corners (skilled drivers, decent speed, on asphalt)
    let drift = false, driftPressed = false;
    if (this.drifting) {
      this.driftT += dt;
      drift = true;
      // hold the slide while still steering into it; bail on straights/slow
      if (this.driftT > (this.style==='apex'?1.7:1.3) || speed < 90 || k.spinT > 0 || k.drift?.level>=(this.style==='apex'?2:1) ||
          (k.drift && k.drift.dir*steer < -.85) ||
          (this.driftT > 0.5 && Math.abs(steer) < 0.22 && turnAmt < 0.18)) {
        this.drifting = false;
        drift = false;
      }
    } else if (
      this.skill >= 0.9 && !this.scPath && k.surface === SURF.ROAD && !k.airborne &&
      speed > 155 && turnAmt > 0.24 && turnAmt < 0.54 && Math.abs(steer) > 0.52
    ) {
      this.drifting = true;
      this.driftT = 0;
      driftPressed = true;
      drift = true;
    }

    // items with intent
    let useItem = false;
    if (k.item) {
      this.itemDelay -= dt;
      if (this.itemDelay <= 0) {
        if (k.item === 'turbo') useItem = turnAmt < 0.25;
        else if (k.item === 'shield') useItem = true;
        else if (k.item === 'puck' && race) useItem = this.targetAhead(race) != null;
        else if (k.item === 'oil' && race) useItem = this.chaserBehind(race) != null;
        else if(k.item==='pulse'||k.item==='siphon')useItem=race?.karts.some(o=>o!==k && Math.hypot(o.x-k.x,o.y-k.y)<145);
        else if(k.item==='flight'||k.item==='vault'||k.item==='warp')useItem=!this.scPath && !k.airborne && turnAmt<.17 && !t.inside?.(k.sampleIdx);
        else if(k.item==='surge')useItem=turnAmt<.19;
        else if(k.item==='phase'||k.item==='magnet')useItem=true;
        if (useItem) this.itemDelay = 2 + Math.random() * 3;
      }
    }

    return { throttle, brake, steer, drift, driftPressed, useItem, jump };
  }

  targetAhead(race) {
    const k = this.kart;
    const cos = Math.cos(k.heading), sin = Math.sin(k.heading);
    for (const o of race.karts) {
      if (o === k || o.finished || Math.abs(k.roadHeight-o.roadHeight)>32) continue;
      const dx = o.x - k.x, dy = o.y - k.y;
      const d = Math.hypot(dx, dy);
      if (d > 30 && d < 280 && (dx * cos + dy * sin) / d > 0.92) return o;
    }
    return null;
  }

  chaserBehind(race) {
    const k = this.kart;
    const cos = Math.cos(k.heading), sin = Math.sin(k.heading);
    for (const o of race.karts) {
      if (o === k || o.finished || Math.abs(k.roadHeight-o.roadHeight)>32) continue;
      const dx = o.x - k.x, dy = o.y - k.y;
      const d = Math.hypot(dx, dy);
      if (d < 150 && (dx * cos + dy * sin) / d < -0.3) return o;
    }
    return null;
  }
}
