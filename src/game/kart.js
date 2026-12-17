// Arcade kart physics: velocity vector with grip blending toward the heading,
// hop-to-drift with mini-turbo charge, boost, and surface effects.

import { clamp, wrapAngle, TAU } from '../engine/math.js';
import { nearestSampleIdx, N_SAMPLES, SURF, WORLD } from './track.js';

const BASE_MAX_SPEED = 280;   // world units / s
const ACCEL = 278;
const BRAKE = 420;
const REVERSE_MAX = 70;
const DRAG = 1.1;             // exponential drag rate
const TURN_RATE = 2.65;        // rad/s at full lock
const GRAVITY = 520;          // u/s^2 while airborne (ramp jumps)
const DIRT_SPEED = 0.9;       // dirt shortcut speed-cap factor
const GRASS_SPEED = 0.45;

export class Kart {
  constructor({ x, y, heading, racer, isPlayer = false, sampleIdx = 0 }) {
    this.racer = racer;
    this.isPlayer = isPlayer;
    this.x = x; this.y = y;
    this.heading = heading;
    this.vx = 0; this.vy = 0;
    this.speed = 0;          // signed forward speed
    this.steerVis = 0;       // smoothed steer for sprite frame
    this.steering = this.reverseHold = this.pitch = this.roll = 0;
    this.impactT = 0;
    this.distance = 0;
    this.load = this.slip = this.loadRate = this.rollRate = 0;
    this.heave = this.heaveV = this.draft = 0;
    this.landT = 0;
    this.hopT = 0;
    this.zOff = 0;           // visual hop height
    this.z = 0;              // airborne height (ramp jumps)
    this.vz = 0;
    this.jumpCooldown = 0;
    this.trick = this.trickAngle = this.tricks = this.fallT = this.falls = 0;
    this.trickCooldown=this.airTime=this.combo=this.comboT=this.perfects=0;
    this.powerT=this.waveT=0;
    this.gliding=false;
    this.rings=0;
    this.collected=new Set();
    this.crests=new Set();
    this.safeIdx=sampleIdx;
    this.recoveryT=0;
    this.hazardT=0;
    this.ride=null;
    this.drift = null;       // { dir, charge, level }
    this.boostT = 0;
    this.padCooldown = 0;
    this.surface = SURF.ROAD;
    this.engine = 1;
    // A shorter wheelbase turns faster; the heavier cars carry speed through a slide.
    this.inertia = 1+(racer.stats.speed-1)*1.4+(1-racer.stats.grip)*.55;
    this.rev = 0;
    this.gear = 1;
    this.speedScale = 1;     // AI rubber-band hook
    // race progress
    this.sampleIdx = sampleIdx;
    // Signed line crossings track position, but only new circuits start lap timers.
    this.circuit = 0;
    this.passedHalf = false;
    this.lap = 0;
    this.lapTimes = [];
    this.lapStart = 0;
    this.finished = false;
    this.finishTime = null;
    this.raceTime = 0;
    this.wrongWayT = 0;
    // items (rolled/used by the race scene)
    this.item = null;        // 'turbo' | 'puck' | 'oil' | 'shield'
    this.itemRoll = 0;
    this.shield = false;     // active bubble, blocks one hit
    // spin-out (hit by puck / oil)
    this.spinT = 0;
    this.spinCooldown = 0;
    this.spinAngle = 0;      // visual rotation while spinning
    this.events = [];        // per-frame audio/FX events consumed by the scene
  }

  get airborne() { return this.z > 0; }

  get maxSpeed() {
    let m = BASE_MAX_SPEED * this.racer.stats.speed * this.speedScale * this.engine;
    if(this.power==='surge') m*=1.42;
    else if (this.boostT > 0) m *= 1.32;
    else if (this.airborne) { /* no surface penalty in the air */ }
    else if (this.surface === SURF.GRASS) m *= GRASS_SPEED;
    else if (this.surface === SURF.DIRT) m *= DIRT_SPEED;
    else if (this.surface===SURF.ROAD) m *= 1+.095*this.draft;
    return m;
  }

  // Spin out (puck/oil hit). Returns false if shielded or recently spun.
  spinOut() {
    if (this.power==='phase' || this.fallT || this.recoveryT || this.spinT > 0 || this.spinCooldown > 0 || this.airborne) return false;
    if (this.shield) {
      this.shield = false;
      this.events.push('shield_pop');
      return false;
    }
    this.spinT = 1.1;
    this.spinAngle = 0;
    this.drift = null;
    this.boostT = 0;
    this.events.push('spin');
    return true;
  }

  // ctl: { throttle:0..1, brake:0..1, steer:-1..1, drift:bool, useItem:bool, recover:bool }
  update(dt, ctl, track, racing) {
    this.events.length = 0;
    const grip = this.racer.stats.grip;

    if(this.fallT>0){
      this.raceTime+=dt;
      this.fallT+=dt;
      this.z=-300*this.fallT**2;
      if(this.fallT>=.94){
        this.recover(track);
        this.events.push('respawn');
      }
      return;
    }
    if (ctl.recover && racing && !this.recoveryT) this.recover(track);
    if((this.powerT-=dt)<=0)this.power=null;
    this.waveT=Math.max(0,this.waveT-dt);
    this.comboT=Math.max(0,this.comboT-dt);
    if(!this.comboT || this.spinT>0 || this.impactT>0)this.combo=0;
    this.trickCooldown=Math.max(0,this.trickCooldown-dt);
    this.hazardT=Math.max(0,this.hazardT-dt);
    this.recoveryT=Math.max(0,this.recoveryT-dt);
    if(this.ride && !this.airborne){
      const {dx,dy,shift}=track.carry(this.ride,this.rideOffset);
      this.x+=dx;this.y+=dy;this.rideOffset=shift;
    }
    this.impactT = Math.max(0, this.impactT - dt);
    this.throttle = ctl.throttle || 0;
    this.braking = ctl.brake > 0;

    // spinning: controls are gone until it ends
    if (this.spinT > 0) {
      this.spinT -= dt;
      this.spinAngle += 11.4 * dt; // ~2 full turns over the spin
      ctl = { throttle: 0, brake: 0, steer: 0, drift: false, driftPressed: false, useItem: false };
      if (this.spinT <= 0) {
        this.spinAngle = 0;
        this.spinCooldown = 1.2;
      }
    } else if (this.spinCooldown > 0) {
      this.spinCooldown -= dt;
    }

    // ---- timers ----
    this.landT = Math.max(0, this.landT - dt);
    if (this.boostT > 0) this.boostT -= dt;
    const zone=track.unleashed && !this.branch && track.zones.find(o=>o.stage<=track.stage&&this.sampleIdx>=o.a&&this.sampleIdx<=o.b);
    this.submerged=track.id==='tide' && this.roadHeight+this.z<-42;
    this.magnetic=track.id==='rift' && track.inside(this.sampleIdx);
    this.wing=(this.wing||0)+((this.gliding?1:0)-(this.wing||0))*Math.min(1,dt*14);
    if (this.padCooldown > 0) this.padCooldown -= dt;
    if (this.jumpCooldown > 0) this.jumpCooldown -= dt;
    if (this.hopT > 0) {
      this.hopT -= dt;
      this.zOff = Math.sin((1 - this.hopT / 0.26) * Math.PI) * 5;
      if (this.hopT <= 0) this.zOff = 0;
    }
    if (racing) this.raceTime += dt;

    // One spin per flight. Its remaining time follows the ballistic arc.
    if(racing && ctl.jump && this.spinT<=0){
      if(this.airborne && this.z>6 && this.vz>-60 && !this.trick && this.trickCooldown<=0){
        this.trick=1;
        this.trickDir=Math.abs(ctl.steer)>.35?Math.sign(ctl.steer):0;
        this.trickDuration=(this.vz+Math.sqrt(this.vz**2+2*GRAVITY*this.z))/GRAVITY;
        this.events.push('trick');
      }else if(!this.airborne && this.jumpCooldown<=0 && this.speed>18){
        this.launch(track.inside?.(this.sampleIdx)?116:186,.83);
      }
    }
    // ---- airborne arc (ramp jumps) ----
    if (this.z > 0 || this.vz !== 0) {
      this.airTime+=dt;
      const flying=this.power==='flight';
      this.gliding=!this.deckJump && (flying || (ctl.glide && this.vz<0 && this.airTime<1.62 && this.speed>65));
      if(flying && !this.deckJump)this.vz=clamp((42-this.z)*6,-45,100);
      else if(this.gliding)this.vz=Math.max(this.vz,-32);
      this.z += this.vz * dt;
      this.vz -= GRAVITY * dt;
      if (this.z <= 0) {
        this.gliding=this.deckJump=false;
        this.heaveV = Math.max(-64,this.vz*.33);
        this.z = 0;
        this.vz = 0;
        this.landT = 0.21;
        if(this.trick){
          this.trick=this.trickAngle=0;
          this.pendingTrick=true;
        }
        this.events.push('land');
      }else if(this.trick){
        this.trick=Math.max(.0001,this.trick-dt/this.trickDuration);
        this.trickAngle=TAU*(1-this.trick);
      }
    }

    // ---- surface ----
    this.surface = track.surfaceAt(this.x | 0, this.y | 0, this.sampleIdx);
    // Damped spring in world units. The suspension absorbs landings and kerbs.
    const bump = this.surface===SURF.CURB ? .85 : this.surface===SURF.GRASS ? 1.3 : zone?.type==='train'?.42:0;
    const roadInput = this.airborne ? .65 : bump*Math.sin(this.distance*.16)*Math.min(1,Math.abs(this.speed)/100);
    this.heaveV += ((roadInput-this.heave)*435-this.heaveV*(this.landT?25:19))*dt/this.inertia;
    this.heave += this.heaveV*dt;
    if (this.surface === SURF.BOOST && this.padCooldown <= 0 && !this.airborne && racing) {
      this.boostT = Math.max(this.boostT, 0.85);
      this.padCooldown = 1.2;
      this.events.push('boost');
    }
    // ramp launch
    const rescue=track.stage>1 && (this.sampleIdx>=track.crossing-6 && this.sampleIdx<track.crossing+28 ||
      track.carriage && Math.abs(this.sampleIdx-track.carriage.from+4)<4);
    if (this.surface === SURF.JUMP && (!this.airborne || (rescue && !this.deckJump)) && (rescue || this.jumpCooldown <= 0) && racing) {
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > BASE_MAX_SPEED * 0.3 || (rescue && sp>1)) {
        if(track.skyway){
          // A magnetic kicker gives slow classes enough carry for a full gap.
          const floor=rescue?336:track.locate(this.x,this.y,this.sampleIdx).road!==track.route?284:222;
          if(sp<floor){this.vx*=floor/sp;this.vy*=floor/sp}
          this.boostT=Math.max(this.boostT,.9);
          const plunge=track.id==='rift' && track.stage===3 && Math.abs(this.sampleIdx-track.anchor(20.07))<3;
          this.launch(plunge?344:rescue?262:222,.98);
          this.deckJump=rescue;
        }else this.launch(Math.min(240,110+sp*.42),.5);
      }
    }

    // ---- drift state machine ----
    if (racing && ctl.driftPressed && this.hopT <= 0 && !this.drift && !this.airborne && Math.abs(this.speed) > 30) {
      this.hopT = 0.26;
      this.events.push('hop');
    }
    if (ctl.drift && !this.drift && this.hopT > 0 && Math.abs(ctl.steer) > 0.3 &&
        this.speed > this.maxSpeed * 0.35) {
      this.drift = { dir: Math.sign(ctl.steer), charge: 0, level: 0 };
    }
    if (this.drift) {
      if (this.speed < 28) this.drift = null;
      else if (!ctl.drift) {
        // release: mini-turbo
        if (this.drift.level === 2) { this.boostT = Math.max(this.boostT, this.drift.charge>=2.4?1.36:.95); this.events.push('boost'); }
        else if (this.drift.level === 1) { this.boostT = Math.max(this.boostT, 0.5); this.events.push('boost'); }
        this.drift = null;
      } else {
        this.drift.charge += dt * (0.76 + Math.abs(ctl.steer) * 0.55 + Math.max(0, -ctl.steer*this.drift.dir)*.19);
        const lvl = this.drift.charge >= 1.62 ? 2 : this.drift.charge >= .62 ? 1 : 0;
        if (lvl !== this.drift.level) {
          this.drift.level = lvl;
          this.events.push('spark');
        }
      }
    }

    // ---- steering ----
    const speedMag = Math.hypot(this.vx, this.vy);
    const reversing = ctl.steer*this.steering < 0;
    const rate = !ctl.steer || reversing ? 13 : 9 - Math.min(3.7, speedMag / 78);
    const response=rate*dt/this.inertia;
    this.steering += clamp(ctl.steer - this.steering, -response, response);
    const steer = this.isPlayer ? this.steering : ctl.steer;
    const speedFactor = (1 + .46*Math.max(0,this.engine-1)) * clamp(speedMag / 55, 0, 1) * (1 - clamp(speedMag / (BASE_MAX_SPEED * 1.4), 0, 1) * 0.35);
    if (this.airborne) {
      const yaw=steer*dt*(this.gliding?1.66:1.27);
      this.heading+=yaw;
      const vx=this.vx,vy=this.vy;
      this.vx=vx*Math.cos(yaw)-vy*Math.sin(yaw);
      this.vy=vx*Math.sin(yaw)+vy*Math.cos(yaw);
    } else if (this.drift) {
      const d = this.drift.dir;
      // Countersteer opens the radius without cancelling a charged slide.
      const turn = d * (1.09 + 0.77 * clamp(steer * d, -1, 1));
      this.heading += turn * TURN_RATE * 0.68 * speedFactor * dt;
    } else {
      const rev = this.speed < -5 ? -1 : 1;
      const traction = (this.surface === SURF.ICE ? .72 : 1) * (1-this.load*.095) *
        (1-.09*this.slip)*(this.puddle ? .81:1);
      this.heading += steer * TURN_RATE * speedFactor * grip * rev * traction * dt;
    }
    this.heading = wrapAngle(this.heading);
    const steerTarget = this.airborne ? 0 : (this.drift ? this.drift.dir * 1.4 : steer);
    this.steerVis += (steerTarget - this.steerVis) * Math.min(1, 10 * dt);

    // ---- forward dynamics ----
    const cosH = Math.cos(this.heading), sinH = Math.sin(this.heading);
    let fwd = this.vx * cosH + this.vy * sinH;
    let lat = -this.vx * sinH + this.vy * cosH;

    if (ctl.brake > 0) this.boostT = 0;
    const cap = this.maxSpeed;
    const contact=this.branch?.points[Math.floor(this.branchU)]||track.samples[this.sampleIdx];
    this.roadHeight=contact.elevation||0;
    const slope = contact.grade || 0;
    if(racing && !this.airborne && fwd>32 && !ctl.brake){
      if(this.submerged)fwd+=dt*30*ctl.throttle;
      if(zone){
        const side=(this.y-contact.y)*contact.dx-(this.x-contact.x)*contact.dy;
        const fast=(zone.type==='belt' && side*(track.mirror?-1:1)>0) ||
          zone.type==='current' && Math.abs(side)<32 || zone.type==='warp' || zone.type==='fan';
        if(fast)this.boostT=Math.max(this.boostT,.32);
        if(zone.type==='belt'&&!fast)fwd-=dt*68;
        if(zone.type==='current' && track.stage>=2)lat+=dt*80*Math.sin(track.clock*2);
        if(zone.type==='fan' && this.jumpCooldown<=0)this.launch(185,1.45);
      }
    }
    const bank = track.samples[this.sampleIdx].bank || 0;
    if (!this.airborne && speedMag > 30) lat -= bank*GRAVITY*dt;
    if (!this.airborne && fwd > 20) fwd -= slope * 240 * dt;
    if (!ctl.brake || ctl.throttle || fwd > 5) this.reverseHold = 0;
    if (racing) {
      // throttle only pushes below the cap, so the cap actually holds
      if (ctl.throttle > 0 && !ctl.brake && fwd < cap) {
        const launch = (1.33-.49*fwd/cap+.13*this.draft)/this.inertia *
          (1-.12*this.slip)*(this.puddle ? .76 : 1);
        fwd += (fwd < 0 ? BRAKE : ACCEL * launch * Math.sqrt(this.engine)) * ctl.throttle * dt;
      }
      if (ctl.brake > 0) {
        if (fwd > 5) fwd = Math.max(0, fwd - BRAKE * ctl.brake * dt * (this.drift ? .72 : 1 + .16*speedMag/230));
        else {
          if (!ctl.throttle) this.reverseHold += dt;
          fwd = this.reverseHold < .24 ? 0 : Math.max(fwd - 165 * ctl.brake * dt, -REVERSE_MAX);
        }
      }
    }
    if(track.id==='cloud' && this.gliding)fwd+=dt*90;
    if(track.id==='abyss' && !this.airborne && this.roadHeight<-295+74*track.stage)fwd*=Math.exp(-.45*dt);
    if (this.boostT > 0 && fwd < cap) fwd += ACCEL * 0.9 * dt;

    // drag + decay back to the cap when over it (e.g. boost just ended)
    fwd *= Math.exp(-DRAG * dt * (ctl.throttle > 0 || this.boostT > 0 ? 0.25 : 1));
    if (this.spinT > 0) fwd *= Math.exp(-2.4 * dt); // spinning sheds speed fast
    if (fwd > cap && !this.airborne) fwd += (cap - fwd) * Math.min(1, 6 * dt);

    // The powered crossing has a fixed carry, independent of braking and class.
    if(this.deckJump)fwd=track.length/track.samples.length*18.4;
    const range = Math.min(1,Math.abs(fwd)/(BASE_MAX_SPEED*this.engine*this.racer.stats.speed));
    this.gear = fwd < -1 ? -1 : Math.min(6,1+Math.floor(range*5.2));
    const rpm = this.boostT>0 ? 1 : .14 + .82*(this.gear===1 ? range*5.2 : .5+.5*(range*5.2%1));
    this.rev += (rpm-this.rev)*Math.min(1,dt*13);
    // lateral grip (drifting slides, grass/dirt slide a bit, air has none)
    let gripRate = (9.5 + 1.8*this.braking) * grip;
    if (this.airborne) gripRate = 0.1;
    else if (this.surface === SURF.ICE) gripRate = this.drift ? 1.45 : 2.6;
    else if (this.drift) gripRate = (3.6+Math.max(0,-steer*this.drift.dir)*2.25) * grip;
    else if (this.surface === SURF.GRASS) gripRate = 4.5;
    else if (this.surface === SURF.DIRT) gripRate = 6;
    if (this.wet && !this.airborne) gripRate *= this.puddle ? .56 : .89;
    const slipTarget=clamp(Math.abs(lat)/(58*grip),0,1);
    this.slip+=(slipTarget-this.slip)*Math.min(1,dt*9);
    gripRate*=(1-.14*this.slip+.06*this.load)/Math.sqrt(this.inertia);
    lat *= Math.exp(-gripRate * dt);
    // drifting flings you outward slightly
    if (this.drift) lat -= this.drift.dir * 36 * dt;

    // Spring and damper responses for longitudinal and lateral weight transfer.
    const acceleration=clamp((fwd-this.speed)/(dt*295),-1,1);
    const corner=clamp(lat/128-steer*speedMag/620+bank*1.8,-1,1);
    this.loadRate+=((acceleration-this.load)*175/this.inertia-19*this.loadRate)*dt;
    this.rollRate+=((corner-this.roll)*149/this.inertia-18*this.rollRate)*dt;
    this.load+=this.loadRate*dt;
    this.pitch=this.load;
    this.roll+=this.rollRate*dt;
    this.speed = fwd;
    this.distance += fwd*dt;
    this.vx = cosH * fwd - sinH * lat;
    this.vy = sinH * fwd + cosH * lat;
    const prevX = this.x, prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // barrier bounce: never enter a wall cell; reflect off the track-parallel
    // barrier with some restitution and scrape losses
    const lateral=track.samples[this.sampleIdx];
    const side=Math.sign((this.y-lateral.y)*lateral.dx-(this.x-lateral.x)*lateral.dy);
    if (track.surfaceAt(this.x, this.y,this.sampleIdx) === SURF.WALL ||
        track.surfaceAt(this.x-side*lateral.dy*9,this.y+side*lateral.dx*9,this.sampleIdx)===SURF.WALL) {
      const sm = track.samples[this.sampleIdx];
      const px = -sm.dy, py = sm.dx; // lateral unit vector
      const latOff = (this.x - sm.x) * px + (this.y - sm.y) * py;
      const sgn = latOff >= 0 ? 1 : -1;
      const nx = -px * sgn, ny = -py * sgn; // wall normal, toward centerline
      const vn = this.vx * nx + this.vy * ny;
      if (vn < 0) {
        this.vx -= 1.22 * vn * nx;
        this.vy -= 1.22 * vn * ny;
        const along = this.vx * sm.dx + this.vy * sm.dy;
        const tangent = Math.atan2(sm.dy, sm.dx) + (along < -10 ? Math.PI : 0);
        this.heading += wrapAngle(tangent - this.heading) * (this.impactT ? 0.24 : 0.42);
      }
      const loss = Math.abs(vn) < 55 ? 0.98 : 0.84;
      this.vx *= loss;
      this.vy *= loss;
      this.speed *= loss;
      this.x = prevX + nx * 1.5;
      this.y = prevY + ny * 1.5;
      this.drift = null;
      if (Math.abs(vn) > 30 && !this.impactT) this.events.push('wall');
      this.impactT = 0.15;
    }

    // (item roll/use handling lives in the race scene — it needs positions
    // and spawns world entities like pucks and oil slicks)

    // way off the map? snap back onto the track
    const size=track.size||WORLD;
    if (this.x < -120 || this.y < -120 || this.x > size + 120 || this.y > size + 120) {
      this.recover(track);
    }

    // ---- progress / laps ----
    // shortcuts/jumps can skip samples faster than the cheap local search
    // tolerates, so widen it while off the asphalt racing line
    const wide = this.airborne || this.surface === SURF.DIRT || this.surface === SURF.JUMP;
    const prev = this.sampleIdx;
    if(track.skyway){
      const hit=track.locate(this.x,this.y,prev);
      this.sampleIdx=hit.index;
      this.branch=hit.road===track.route?null:hit.road;
      this.branchU=hit.u;
      this.roadHeight=hit.segment?.p.elevation||0;
      if(racing && this.isPlayer && this.branch?.secret && this.onCut===this.branch &&
        Math.abs(hit.u-72)<2 && Math.abs(hit.lateral-hit.offset)<30 && !this.crests.has(this.branch.name)){
        this.crests.add(this.branch.name);
        this.events.push('crest');
      }
      if(racing && this.airborne && this.speed>0){
        for(const ring of track.rings){
          if(this.collected.has(ring.idx))continue;
          const dx=this.x-ring.x,dy=this.y-ring.y;
          const reach=this.power==='magnet'?86:30;
          if(Math.abs(dx*ring.dx+dy*ring.dy)>7 || Math.hypot(dy*ring.dx-dx*ring.dy,this.z-41)>reach)continue;
          this.collected.add(ring.idx);
          this.rings++;
          this.boostT=Math.max(this.boostT,1.34);
          this.events.push('ring');
        }
      }
      if(this.branch && hit.u>14 && hit.u<64 && this.speed>0)this.onCut=this.branch;
      if(this.onCut && hit.index>=this.onCut.exit-20 && !this.airborne){
        this.lastSecret=this.onCut.name;
        this.onCut=false;
        this.boostT=Math.max(this.boostT,1.05);
        this.events.push('sky_cut');
      }else if(this.onCut && !this.branch && hit.index<this.onCut.entry+20)this.onCut=false;
      this.ride=!this.airborne && hit.section?.travel ? hit.section : null;
      this.rideOffset=hit.offset;
      if(!this.airborne && hit.voided && racing){
        this.fallT=dt;
        this.onCut=false;
        this.falls++;
        this.vx=this.vy=this.speed=0;
        this.pendingTrick=false;
        this.events.length=0;
        this.events.push('fall');
        return;
      }
      // Rejoin before the fork or crossing, never beyond an obstacle.
      if(hit.road===track.route && !this.airborne && hit.fenced && !hit.section){
        this.safeIdx=hit.index;
      }
    }else this.sampleIdx = nearestSampleIdx(track, this.x, this.y, prev, wide);
    if(this.pendingTrick){
      this.pendingTrick=false;
      this.tricks++;
      this.combo=Math.min(5,this.combo+1);
      this.comboT=5;
      this.perfect=Math.abs(this.steering)<.17 && Math.abs(lat)<18 && !ctl.brake &&
        ![SURF.DIRT,SURF.GRASS,SURF.WALL].includes(this.surface);
      if(this.perfect)this.perfects++;
      this.trickCooldown=.68;
      this.boostT=Math.max(this.boostT,.62+.14*this.combo+(this.perfect?.32:0));
      this.events.push('trick_land');
    }
    if (racing && !this.finished) {
      if (this.circuit === this.lap && this.lap > 0 && Math.abs(this.sampleIdx - N_SAMPLES / 2) < 60) {
        this.passedHalf = true;
      }
      if (prev > N_SAMPLES - 40 && this.sampleIdx < 40) {
        this.circuit++;
        if (this.circuit > this.lap && (!this.lap || this.passedHalf)) {
          this.passedHalf = false;
          this.lap++;
          this.collected.clear();
          if (this.lap > 1) this.lapTimes.push(this.raceTime - this.lapStart);
          this.lapStart = this.raceTime;
          this.events.push(this.lap > 1 ? 'lap' : 'lap_first');
        }
      } else if (prev < 40 && this.sampleIdx > N_SAMPLES - 40) {
        this.circuit--;
      }
    }

    // wrong-way detection
    const s = this.branch?.points[Math.floor(this.branchU)]||track.samples[this.sampleIdx];
    const along = this.vx * s.dx + this.vy * s.dy;
    if (racing && along < -25) this.wrongWayT += dt;
    else this.wrongWayT = 0;
  }

  get totalProgress() {
    return this.circuit * N_SAMPLES + this.sampleIdx;
  }

  launch(velocity,cooldown){
    this.airTime=0;this.deckJump=false;
    this.vz=velocity;
    this.z=.01;
    this.jumpCooldown=cooldown;
    this.drift=this.ride=null;
    this.hopT=this.zOff=0;
    this.events.push('jump');
  }

  recover(track) {
    if(track.skyway)this.sampleIdx=this.safeIdx;
    this.deckJump=false;
    this.power=null;this.powerT=this.comboT=this.combo=0;this.gliding=false;
    this.fallT=this.trick=this.trickAngle=0;
    this.onCut=false;this.branch=null;
    this.pendingTrick=false;
    this.ride=null;
    this.recoveryT=1.4;
    const s = track.samples[this.sampleIdx];
    this.x = s.x;
    this.y = s.y;
    this.heading = Math.atan2(s.dy, s.dx);
    this.vx = this.vy = this.speed = 0;
    this.heave = this.heaveV = this.draft = 0;
    this.zOff = this.z = this.vz = this.landT = this.hopT = this.boostT = 0;
    this.steerVis = this.steering = this.pitch = this.roll = this.reverseHold = 0;
    this.spinT = this.spinAngle = this.impactT = 0;
    this.jumpCooldown = this.padCooldown = 0.6;
    this.drift = null;
    this.wrongWayT = 0;
  }
}

// Karts vs solid decor (houses, trees, posts...): push out + reflect,
// same flavor as the barrier bounce.
export function resolveSolidCollisions(karts, solids) {
  for (const k of karts) {
    for (const s of solids) {
      const R = s.radius + 10;
      const dx = k.x - s.x, dy = k.y - s.y;
      const d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d, ny = dy / d;
      k.x = s.x + nx * R;
      k.y = s.y + ny * R;
      const vn = k.vx * nx + k.vy * ny;
      if (vn < 0) {
        k.vx -= 1.4 * vn * nx;
        k.vy -= 1.4 * vn * ny;
        k.vx *= 0.8;
        k.vy *= 0.8;
        k.speed *= 0.8;
        k.drift = null;
        if (-vn > 40) k.events.push('wall');
      }
    }
  }
}

// Pairwise circle collision: push apart, dampen, report impacts.
export function resolveKartCollisions(karts) {
  const hits = [];
  const R = 19;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      if (a.power==='phase'||b.power==='phase'||a.fallT||b.fallT||a.recoveryT||b.recoveryT)continue;
      if (Math.abs(a.z+(a.roadHeight||0)-b.z-(b.roadHeight||0)) > 10) continue;
      let dx = b.x - a.x, dy = b.y - a.y;
      let d = Math.hypot(dx, dy);
      if (d >= R || d === 0) continue;
      dx /= d; dy /= d;
      const push = (R - d) / 2;
      a.x -= dx * push; a.y -= dy * push;
      b.x += dx * push; b.y += dy * push;
      const rel = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
      if (rel < 0) {
        const imp = -rel * 0.55;
        a.vx -= dx * imp; a.vy -= dy * imp;
        b.vx += dx * imp; b.vy += dy * imp;
        if (imp > 25) hits.push({ a, b, imp });
      }
    }
  }
  return hits;
}
