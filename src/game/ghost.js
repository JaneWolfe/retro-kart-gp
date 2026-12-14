// Fixed 60 Hz simulation; record every other tick plus the exact finish.
import { angleLerp, lerp, TAU } from '../engine/math.js';
import { SKY_SIZE } from './skyway.js';
import { RACERS } from './data.js';
import { nearestSampleIdx, N_SAMPLES } from './track.js';

const MAX_TICKS = 60 * 600;
const key = id => 'overdrive-1-ghost-' + id;

function pose(k) {
  return { x: k.x, y: k.y, heading: k.heading + k.steerVis * 0.08, z: k.z + k.zOff };
}

// Quarter-unit deltas usually fit one byte per axis. An escape marks
// absolute coordinates (first sample, recovery, or other discontinuity).
export function encodeGhost({ trackId, racer, ticks, frames }) {
  let x = 0, y = 0, bytes = '';
  for (const f of frames) {
    const nx = Math.round(f.x * 4), ny = Math.round(f.y * 4);
    if (Math.abs(nx - x) > 127 || Math.abs(ny - y) > 127) {
      bytes += String.fromCharCode(255, (nx >> 8) & 255, nx & 255, (ny >> 8) & 255, ny & 255);
    } else {
      bytes += String.fromCharCode(nx - x + 127, ny - y + 127);
    }
    bytes += String.fromCharCode(Math.round(f.heading * 256 / TAU) & 255, Math.min(255,Math.round(Math.max(0,f.z) * 2)));
    x = nx;
    y = ny;
  }
  return ['RK2', trackId, racer.id, ticks, btoa(bytes)].join(':');
}

export function decodeGhost(code, trackId) {
  if (!code || code.length > 180000) return null;
  const parts = code.trim().split(':');
  const [version, id, racerId, duration, data] = parts;
  const racer = RACERS.find(r => r.id === racerId);
  const ticks = Number(duration);
  if (parts.length !== 5 || version !== 'RK2' || id !== trackId || !racer ||
      !Number.isInteger(ticks) || ticks < 1 || ticks > MAX_TICKS) return null;
  let bytes;
  try { bytes = atob(data); } catch { return null; }
  const frames = [];
  let i = 0, x = 0, y = 0;
  const read = () => bytes.charCodeAt(i++);
  const coord = () => ((read() << 8) | read()) << 16 >> 16;
  for (let n = 0; n <= Math.ceil(ticks / 2); n++) {
    const dx = read();
    if (dx === 255) {
      x = coord();
      y = coord();
    } else {
      x += dx - 127;
      y += read() - 127;
    }
    const heading = read() * TAU / 256, z = read() / 2;
    if (i > bytes.length || Math.min(x, y) < -512 || Math.max(x, y) > (SKY_SIZE + 128) * 4) return null;
    frames.push({ x: x / 4, y: y / 4, heading, z });
  }
  if (i !== bytes.length) return null;
  return { trackId, racer, ticks, frames };
}

export function ghostAt(record, tick) {
  if (!record || tick < 0 || tick > record.ticks) return null;
  const i = Math.floor(tick / 2);
  const a = record.frames[i], b = record.frames[i + 1] || a;
  const t = tick === record.ticks ? 1 : tick / 2 - i;
  return {
    racer: record.racer, spinAngle: 0, zOff: 0,
    x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t),
    heading: angleLerp(a.heading, b.heading, t), z: lerp(a.z, b.z, t),
  };
}

export class GhostBook {
  constructor(trackId) {
    this.trackId = trackId;
    this.best = null;
    this.guest = null;
    this.mode = 'BEST';
    this.saved = true;
    try { this.best = decodeGhost(localStorage.getItem(key(trackId)), trackId); } catch {}
  }

  get target() {
    return this.mode === 'GUEST' ? this.guest : this.mode === 'BEST' ? this.best : null;
  }

  cycle() {
    const modes = this.guest ? ['BEST', 'GUEST', 'OFF'] : ['BEST', 'OFF'];
    this.mode = modes[(modes.indexOf(this.mode) + 1) % modes.length];
  }

  import(code) {
    const guest = decodeGhost(code, this.trackId);
    if (!guest) return false;
    this.guest = guest;
    this.mode = 'GUEST';
    return true;
  }

  submit(racer, ticks, frames) {
    if (ticks > MAX_TICKS || (this.best && ticks >= this.best.ticks)) return false;
    this.best = { trackId: this.trackId, racer, ticks, frames };
    try {
      localStorage.setItem(key(this.trackId), encodeGhost(this.best));
      this.saved = true;
    } catch { this.saved = false; }
    return true;
  }
}

export class GhostRun {
  constructor(book) {
    this.book = book;
    this.ticks = 0;
    this.frames = null;
    this.kart = null;
    this.newBest = false;
  }

  update(player, track) {
    if (player.finished || !player.lap) return;
    const crossing = player.events.includes('lap');
    if (this.frames) {
      this.ticks++;
      if (this.ticks <= MAX_TICKS && (crossing || this.ticks % 2 === 0)) this.frames.push(pose(player));
      if (crossing && this.book.submit(player.racer, this.ticks, this.frames)) this.newBest = true;
    }
    if (!this.frames || crossing) {
      this.ticks = 0;
      this.frames = [pose(player)];
    }
    const prev=this.ticks?this.kart?.sampleIdx:0;
    this.kart = ghostAt(this.book.target, this.ticks);
    if(track?.samples && this.kart)this.kart.sampleIdx=nearestSampleIdx(track,this.kart.x,this.kart.y,prev??0,true);
    if (!track || !this.book.target) return;
    if (this.reference !== this.book.target) {
      this.reference = this.book.target;
      this.splits = new Float32Array(N_SAMPLES).fill(-1);
      let idx=0, next=0;
      for (const [i,p] of this.reference.frames.entries()) {
        idx = nearestSampleIdx(track,p.x,p.y,idx,true);
        if (idx-next > 180 || idx < next) continue;
        while (next <= idx) this.splits[next++] = i/30;
      }
    }
    const target = this.splits[player.sampleIdx];
    this.delta = target < 0 || player.circuit !== player.lap ? null : this.ticks/60-target;
  }
}
