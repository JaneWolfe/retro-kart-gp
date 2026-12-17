// WebAudio: procedural chiptune music, synth SFX, and a kart engine voice.
import { SURF } from '../game/track.js';

// Pitch, secondary harmonic and intake cut-off for each chassis.
const MOTORS={
  blaze:[.95,1.01,1360], minty:[1.13,1.5,1150], volt:[1.22,2.01,940], onyx:[.73,1.495,1030],
  nova:[1.03,2.02,1250], rose:[1.08,1.015,910], dash:[.89,1.51,1440], ember:[.81,2.01,1530],
};
const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Songs are described as chord progressions; the sequencer arpeggiates them.
// chords: [rootMidi, minor?] — one chord per bar, 16 sixteenth-steps per bar.
const SONGS = {
  neon: {
    bpm: 138, chords: [[42,1],[45,0],[40,0],[47,1],[42,1],[38,0],[45,0],[40,0]],
    lead: [0,-1,3,2,-1,1,2,-1,0,2,-1,3,2,-1,1,-1],
    bassSteps: [0,2,3,6,8,10,11,14], kick: [0,4,8,12], snare: [4,12], hat: [2,6,10,14],
    leadVol: 0.095, bassVol: 0.2, voice: 'sawtooth',
  },
  powder: {
    bpm: 126, chords: [[50,0],[55,0],[47,1],[45,0],[43,0],[50,0],[52,1],[45,0]],
    lead: [3,-1,2,-1,1,2,0,-1,1,-1,2,3,-1,2,1,-1],
    bassSteps: [0,3,6,8,11,14], kick: [0,6,8], snare: [4,12], hat: [2,7,10,15],
    leadVol: 0.23, bassVol: 0.17, voice: 'triangle',
  },
  title: {
    bpm: 104,
    chords: [[48, 0], [45, 1], [41, 0], [43, 0]], // C  Am  F  G
    lead: [0, -1, -1, 1, -1, -1, 2, -1, 3, -1, 2, -1, 1, -1, 2, -1],
    bassSteps: [0, 4, 8, 12],
    kick: [0, 8], snare: [], hatEvery: 4,
    leadVol: 0.10, bassVol: 0.15,
  },
  race: {
    bpm: 150,
    chords: [[45, 1], [48, 0], [41, 0], [43, 0]], // Am  C  F  G
    lead: [0, 0, 1, 2, 3, -1, 2, 1, 0, -1, 3, 2, 1, 2, 3, -1],
    bassSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    kick: [0, 8], snare: [4, 12], hatEvery: 2,
    leadVol: 0.085, bassVol: 0.13,
  },
};

for(const [id,bpm,roots,pattern,voice] of [
  ['toy',146,[48,53,50,55],[0,2,3,-1,2,-1,1,0,2,1,3,-1,3,-1,2,-1],'triangle'],
  ['haunt',122,[38,33,34,37,38,41,39,33],[0,-1,-1,1,2,-1,-1,0,3,-1,1,-1,2,-1,0,-1],'sine'],
  ['tide',136,[50,45,47,43],[3,-1,1,2,-1,0,1,-1,2,3,-1,2,0,-1,1,-1],'sine'],
  ['rail',159,[43,48,45,50],[0,-1,2,0,1,2,-1,3,0,-1,2,0,3,1,-1,2],'triangle'],
  ['rift',174,[40,47,45,43],[0,1,2,-1,0,2,1,3,0,2,-1,3,1,2,3,-1],'triangle'],
  ['dread',124,[38,39,38,33,34,31,33,37],[0,-1,2,1,3,-1,-1,0,2,-1,3,-1,1,-1,0,-1],'triangle'],
  ['magma',164,[40,43,38,35],[0,0,1,-1,2,0,1,3,-1,1,2,-1,3,-1,1,2],'sawtooth'],
  ['cloud',148,[53,50,48,46],[3,-1,1,0,2,-1,3,1,-1,2,0,2,-1,1,0,-1],'sine'],
  ['abyss',115,[38,45,41,43],[0,-1,-1,3,1,-1,2,-1,1,2,-1,3,-1,2,1,-1],'sine'],
  ['metro',158,[40,45,47,43],[0,-1,3,2,1,0,2,-1,1,-1,0,1,-1,3,1,2],'square'],
  ['flux',172,[43,48,40,38],[2,3,-1,1,0,1,-1,3,0,2,1,3,-1,1,2,1],'triangle'],
  ['halo',156,[48,43,45,41,48,47,45,43],[2,3,-1,2,1,-1,2,3,0,1,-1,3,-1,2,1,-1],'triangle'],
  ['sol',162,[50,45,47,43],[0,1,-1,0,2,-1,3,1,-1,1,2,3,2,-1,0,1],'sine'],
  ['nova',166,[40,43,45,47],[0,2,1,-1,3,1,-1,0,2,3,2,-1,0,-1,1,2],'sawtooth'],
  ['sakura',128,[50,47,43,45,50,54,43,45],[2,-1,3,-1,1,2,-1,0,-1,1,2,-1,3,2,1,-1],'sine'],
  ['wind',142,[43,50,52,48],[0,1,-1,2,-1,1,2,-1,3,-1,2,-1,1,2,3,-1],'triangle'],
  ['forge',158,[38,41,33,36],[0,-1,0,2,-1,1,-1,2,0,-1,3,2,1,-1,0,-1],'sawtooth'],
  ['orbit',144,[47,43,40,45,47,50,40,45],[3,-1,1,2,-1,0,1,2,3,2,-1,1,0,-1,2,-1],'triangle'],
  ['podium',122,[48,52,53,55,57,53,55,48],[0,-1,2,3,-1,2,-1,1,2,-1,3,-1,1,2,-1,-1],'triangle'],
  ['coast',132,[45,50,52,47],[0,2,-1,1,3,-1,1,-1,2,1,-1,0,1,-1,2,3],'triangle'],
  ['canyon',148,[38,41,43,40],[0,-1,2,0,-1,1,2,-1,3,2,1,-1,0,1,-1,2],'sawtooth'],
  ['island',124,[48,43,45,41],[2,-1,3,2,1,-1,0,1,-1,2,-1,1,3,1,-1,2],'sine'],
  ['castle',154,[40,36,38,35],[3,2,1,2,0,2,1,-1,2,1,0,1,3,2,1,2],'square'],
]){
  SONGS[id]={...SONGS.race,bpm,voice,lead:pattern,leadVol:voice==='sine' ? .23:.085,
    chords:roots.map((r,i)=>[r,id==='haunt'||id==='dread'||(id==='castle'||id==='canyon'?i%2===0:i===2)])};
}

class AudioSys {
  constructor() {
    this.ctx = null;
    this.unlocked = false;
    this.muted = false;
    this.musicVol = 1; // 0..1, scaled onto the base gains below
    this.sfxVol = 1;
    this.ducked = false;
    this.assetBuffers = new Map(); // key -> ArrayBuffer
    this.decoded = new Map();      // key -> AudioBuffer
    this.seq = null;
    this.musicSource = null;
    this.currentSong = null;
    this.engine = null;
  }

  attachAssets(audioMap) { this.assetBuffers = audioMap; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this._musicTarget();
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.7 * this.sfxVol;
      this.sfxGain.connect(this.master);
      // Shared 1s white-noise buffer for percussion / drift hiss
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // Decode any downloaded music in the background
      for (const [key, buf] of this.assetBuffers) {
        this.ctx.decodeAudioData(buf.slice(0)).then((ab) => {
          this.decoded.set(key, ab);
        }).catch(() => {});
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.unlocked = true;
  }

  setMuted(m) {
    this.muted = m;
    if(m)this.silence();
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.02);
  }
  toggleMute() { this.setMuted(!this.muted); return this.muted; }

  silence(){
    if(this.line)globalThis.speechSynthesis?.cancel();
    this.line=null;
  }

  announce(text){
    const synth=globalThis.speechSynthesis;
    if(!synth||!this.unlocked||this.muted||!this.sfxVol)return;
    this.voice??=synth.getVoices().find(v=>v.localService && /^en[-_]US$/i.test(v.lang));
    if(!this.voice)return;
    this.silence();
    const line=this.line=new SpeechSynthesisUtterance(text);
    line.voice=this.voice;line.lang='en-US';line.rate=1.02;line.pitch=.93;line.volume=this.sfxVol;
    line.onend=line.onerror=()=>{if(this.line===line)this.line=null};
    synth.speak(line);
  }

  _musicTarget() {
    return 0.55 * this.musicVol * (this.ducked ? 0.33 : 1);
  }

  setMusicVolume(v) {
    this.musicVol = v;
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(this._musicTarget(), this.ctx.currentTime, 0.02);
  }

  setSfxVolume(v) {
    this.sfxVol = v;
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(0.7 * v, this.ctx.currentTime, 0.02);
  }

  duckMusic(d) {
    this.ducked = d;
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(this._musicTarget(), this.ctx.currentTime, 0.1);
  }

  // ---- generic voices ----------------------------------------------------

  _tone({ f0, f1 = null, dur = 0.08, type = 'square', vol = 0.4, when = 0, dest = null }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t);
    if (f1 != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(dest || this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise({ dur = 0.1, vol = 0.3, type = 'bandpass', freq = 2000, q = 1, when = 0, dest = null }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(dest || this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // ---- named SFX ---------------------------------------------------------

  sfx(name) {
    if (!this.ctx) return;
    switch (name) {
      case 'crest':
        [523,659,784,1046,1568].forEach((f,i)=>this._tone({f0:f,when:i*.08,dur:.37,type:'sine',vol:.29}));
        break;
      case 'trick':
        [660,880,1320].forEach((f,i)=>this._tone({f0:f,when:i*.064,dur:.2,type:'triangle',vol:.29}));
        break;
      case 'drop':this._tone({f0:430,f1:43,dur:.8,type:'triangle',vol:.32});break;
      case 'move': this._tone({ f0: 660, f1: 880, dur: 0.05, vol: 0.25 }); break;
      case 'select': this._tone({ f0: 660, dur: 0.06, vol: 0.3 }); this._tone({ f0: 990, dur: 0.1, vol: 0.3, when: 0.06 }); break;
      case 'pass': this._tone({ f0: 640, f1: 1120, dur: 0.14, vol: 0.16 }); break;
      case 'passed': this._tone({ f0: 470, f1: 300, dur: 0.14, vol: 0.13 }); break;
      case 'fanfare':
        [60,64,67,72,71,72,76,79,84].forEach((note,i) => {
          this._tone({ f0: midiFreq(note), dur: i === 8 ? 1.2 : 0.25, vol: 0.23, when: i * 0.15 });
          this._tone({ f0: midiFreq(note - 12), type: 'triangle', dur: 0.48, vol: 0.3, when: i * 0.15 });
        });
        break;
      case 'back': this._tone({ f0: 440, f1: 220, dur: 0.1, vol: 0.25 }); break;
      case 'count': this._tone({ f0: 440, dur: 0.12, vol: 0.45 }); break;
      case 'go': this._tone({ f0: 880, dur: 0.35, vol: 0.5 }); break;
      case 'hop': this._tone({ f0: 300, f1: 520, dur: 0.08, type: 'triangle', vol: 0.3 }); break;
      case 'jump': this._tone({ f0: 260, f1: 720, dur: 0.22, type: 'triangle', vol: 0.32 }); this._noise({ dur: 0.18, vol: 0.12, type: 'highpass', freq: 3000 }); break;
      case 'land': this._noise({ dur: 0.12, vol: 0.3, type: 'lowpass', freq: 500 }); this._tone({ f0: 140, f1: 70, dur: 0.09, type: 'triangle', vol: 0.3 }); break;
      case 'boost': this._tone({ f0: 180, f1: 900, dur: 0.35, type: 'sawtooth', vol: 0.35 }); break;
      case 'spark': this._tone({ f0: 1200, f1: 1800, dur: 0.06, vol: 0.2 }); break;
      case 'item_tick': this._tone({ f0: 1046, dur: 0.03, vol: 0.18 }); break;
      case 'item_get': this._tone({ f0: 784, dur: 0.07, vol: 0.3 }); this._tone({ f0: 1175, dur: 0.12, vol: 0.3, when: 0.07 }); break;
      case 'lap': [523, 659, 784, 1046].forEach((f, i) => this._tone({ f0: f, dur: 0.1, vol: 0.3, when: i * 0.08 })); break;
      case 'final_lap': [784, 784, 1046].forEach((f, i) => this._tone({ f0: f, dur: 0.12, vol: 0.35, when: i * 0.12 })); break;
      case 'finish': [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this._tone({ f0: f, dur: 0.16, vol: 0.35, when: i * 0.13 })); break;
      case 'thud': this._noise({ dur: 0.12, vol: 0.4, type: 'lowpass', freq: 300 }); this._tone({ f0: 120, f1: 60, dur: 0.1, type: 'triangle', vol: 0.4 }); break;
      case 'wrong': this._tone({ f0: 330, f1: 160, dur: 0.25, type: 'sawtooth', vol: 0.25 }); break;
      case 'puck_fire': this._tone({ f0: 900, f1: 250, dur: 0.16, type: 'sawtooth', vol: 0.3 }); this._noise({ dur: 0.08, vol: 0.12, freq: 3500 }); break;
      case 'puck_bounce': this._tone({ f0: 700, f1: 500, dur: 0.05, type: 'square', vol: 0.2 }); break;
      case 'spin': [440, 392, 330, 262, 220].forEach((f, i) => this._tone({ f0: f, dur: 0.09, type: 'square', vol: 0.28, when: i * 0.07 })); break;
      case 'shield_up': this._tone({ f0: 523, dur: 0.08, vol: 0.25 }); this._tone({ f0: 784, dur: 0.14, vol: 0.25, when: 0.07 }); break;
      case 'shield_pop': this._noise({ dur: 0.1, vol: 0.3, freq: 2500 }); this._tone({ f0: 600, f1: 200, dur: 0.12, type: 'triangle', vol: 0.3 }); break;
      case 'oil_drop': this._tone({ f0: 200, f1: 90, dur: 0.14, type: 'triangle', vol: 0.3 }); break;
    }
  }

  // ---- music -------------------------------------------------------------

  playMusic(name) {
    if (!this.ctx) { this.currentSong = name; return; }
    if (this.currentSong === name && (this.seq || this.musicSource)) return;
    this.stopMusic();
    this.currentSong = name;
    const assetKey = 'music_' + name;
    const buf = this.decoded.get(assetKey);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(this.musicGain);
      src.start();
      this.musicSource = src;
      return;
    }
    this._startSeq(SONGS[name]||SONGS.race);
  }

  stopMusic() {
    if (this.musicSource) { try { this.musicSource.stop(); } catch {} this.musicSource = null; }
    if (this.seq) { clearInterval(this.seq.timer); this.seq = null; }
    this.currentSong = null;
    this.finalLap=false;
  }

  _startSeq(song) {
    const stepDur = 60 / song.bpm / 4;
    this.seq = {
      song, stepDur, step: 0,
      nextT: this.ctx.currentTime + 0.06,
      timer: setInterval(() => this._pump(), 40),
    };
  }

  _pump() {
    const s = this.seq;
    if (!s) return;
    while (s.nextT < this.ctx.currentTime + 0.2) {
      this._playStep(s.song, s.step, s.nextT, s.stepDur);
      s.step = (s.step + 1) % (s.song.chords.length * 16);
      s.nextT += s.stepDur;
    }
  }

  _playStep(song, step, t, stepDur) {
    const bar = (step / 16) | 0;
    const sub = step % 16;
    const [root, minor] = song.chords[bar % song.chords.length];
    const tones = [root + 12, root + 12 + (minor ? 3 : 4), root + 19, root + 24];
    const when = t - this.ctx.currentTime;
    if(this.intensity && sub%4===2){
      this._tone({f0:midiFreq(tones[bar%3]+12),dur:stepDur*2,type:'triangle',vol:.09,when,dest:this.musicGain});
    }
    // Offbeat chords and a softer answering phrase every other bar.
    if(sub===2 || sub===10)for(const note of tones.slice(0,3)){
      this._tone({f0:midiFreq(note),dur:stepDur*4,type:'sine',vol:.068,when,dest:this.musicGain});
    }
    if(bar%2 && [6,9,13].includes(sub)){
      this._tone({f0:midiFreq(tones[sub%3]+12),dur:stepDur*2,type:'triangle',vol:.059,when,dest:this.musicGain});
    }
    if(this.finalLap && [0,3,6,8,11,14].includes(sub)){
      this._tone({f0:midiFreq(tones[(sub+bar)%3]+12),dur:stepDur*1.7,type:'sine',vol:.083,when,dest:this.musicGain});
      this._noise({dur:.045,vol:.053,freq:4900,when,dest:this.musicGain});
    }
    const li = song.lead[sub];
    if (li >= 0) {
      this._tone({
        f0: midiFreq(tones[li]), dur: stepDur * 0.9, type: song.voice || 'triangle',
        vol: song.leadVol, when, dest: this.musicGain,
      });
    }
    // bass (triangle)
    if (song.bassSteps.includes(sub)) {
      const note = sub === 14 ? root + 7 : root;
      this._tone({
        f0: midiFreq(note), dur: stepDur * 1.6, type: 'triangle',
        vol: song.bassVol, when, dest: this.musicGain,
      });
    }
    // drums
    if (song.kick.includes(sub)) {
      this._tone({ f0: 120, f1: 40, dur: 0.1, type: 'sine', vol: 0.4, when, dest: this.musicGain });
    }
    if (song.snare.includes(sub)) {
      this._noise({ dur: 0.09, vol: 0.18, freq: 1800, when, dest: this.musicGain });
    }
    if (song.hat ? song.hat.includes(sub) : sub % song.hatEvery === 0) {
      this._noise({ dur: 0.03, vol: 0.06, type: 'highpass', freq: 6000, when, dest: this.musicGain });
    }
  }

  // ---- engine voice -------------------------------------------------------

  engineStart() {
    if (!this.ctx || this.engine) return;
    const e = {};
    e.osc = this.ctx.createOscillator();
    e.osc.type = 'sawtooth';
    e.osc.frequency.value = 55;
    e.osc2 = this.ctx.createOscillator();
    e.osc2.type = 'square';
    e.osc2.frequency.value = 57;
    e.filter = this.ctx.createBiquadFilter();
    e.filter.type = 'lowpass';
    e.filter.frequency.value = 500;
    e.gain = this.ctx.createGain();
    e.gain.gain.value = 0;
    e.osc.connect(e.filter);
    e.osc2.connect(e.filter);
    e.filter.connect(e.gain).connect(this.sfxGain);
    // Two quiet early reflections, with no feedback loop to outlive the engine.
    e.reflections = this.ctx.createGain();
    e.reflections.gain.value = 0;
    e.gain.connect(e.reflections);
    for (const [seconds, level] of [[0.057, 0.28], [0.113, 0.15]]) {
      const delay = this.ctx.createDelay(0.2);
      delay.delayTime.value = seconds;
      const gain = this.ctx.createGain();
      gain.gain.value = level;
      e.reflections.connect(delay).connect(gain).connect(this.sfxGain);
    }
    // drift / off-road hiss
    e.noise = this.ctx.createBufferSource();
    e.noise.buffer = this.noiseBuf;
    e.noise.loop = true;
    e.noiseFilter = this.ctx.createBiquadFilter();
    e.noiseFilter.type = 'bandpass';
    e.noiseFilter.frequency.value = 2600;
    e.noiseGain = this.ctx.createGain();
    e.noiseGain.gain.value = 0;
    e.noise.connect(e.noiseFilter).connect(e.noiseGain).connect(this.sfxGain);
    e.wind = this.ctx.createBiquadFilter();
    e.wind.type = 'lowpass';
    e.windGain = this.ctx.createGain();
    e.windGain.gain.value = 0;
    e.noise.connect(e.wind).connect(e.windGain).connect(this.sfxGain);
    e.skid = this.ctx.createOscillator();
    e.skidGain = this.ctx.createGain();
    e.skidGain.gain.value = 0;
    e.skid.connect(e.skidGain).connect(this.sfxGain);
    e.skid.start();
    e.crowd = this.ctx.createBiquadFilter();
    e.crowd.type='bandpass';
    e.crowd.Q.value=2;
    e.crowdGain=this.ctx.createGain();
    e.crowdGain.gain.value=0;
    e.crowdPan=this.ctx.createStereoPanner();
    e.noise.connect(e.crowd).connect(e.crowdGain).connect(e.crowdPan).connect(this.sfxGain);
    e.rivals = [];
    e.osc.start(); e.osc2.start(); e.noise.start();
    this.engine = e;
  }

  engineUpdate(speed01, { drift = false, boost = false, offroad = false, tunnel = 0, listener, rivals = [], setting, rain, stands=[], finalLap=false } = {}) {
    const e = this.engine;
    if (!e) return;
    const t = this.ctx.currentTime;
    const load = listener?.braking ? 0 : listener?.throttle || 0;
    this.finalLap=finalLap;
    this.intensity=boost||drift;
    if(listener && t>=(e.nextAmbient||0)){
      e.nextAmbient=t+3.8;
      if(listener.submerged){
        for(let i=0;i<5;i++)this._tone({f0:270+i*50,f1:900,dur:.16,when:i*.13,vol:.047,type:'sine'});
        e.nextAmbient=t+1.6;
      }else if(setting==='rail'){
        if(tunnel>.3)for(const f0 of [311,370,466])this._tone({f0,f1:f0*.93,dur:1.5,vol:.077,type:'triangle'});
        else{
          const interval=.19-.1*speed01;
          for(let j=0;j<4;j++)this._noise({dur:.062,freq:j%2?950:540,vol:.076,when:j*interval});
          e.nextAmbient=t+interval*5;
        }
      }else if(setting==='haunt'){
        for(const f0 of [146,294,436,623])this._tone({f0,dur:2.7,vol:.074,type:'sine'});
      }else if(setting==='toy'){
        this._tone({f0:listener.branch?880:220,f1:listener.branch?1760:93,dur:.32,vol:.067,type:'triangle'});
      }else if(listener.magnetic)this._tone({f0:65,f1:255,dur:1.48,type:'sine',vol:.12});
    }
    const gear=listener?.gear;
    const [pitch,harmonic,cutoff]=MOTORS[listener?.racer?.id]||MOTORS.blaze;
    const rpm=Math.max(speed01,listener?.rev||0);
    let f=pitch*(43+146*rpm+load*15+(boost?28:0));
    let proximity=0,pan=0;
    for(const stand of stands){
      const x=stand.x-listener.x,y=stand.y-listener.y,d=Math.max(1,Math.hypot(x,y));
      const level=1-d/400;
      if(level>proximity){
        proximity=level;
        pan=(y*Math.cos(listener.heading)-x*Math.sin(listener.heading))/d;
      }
    }
    e.crowdPan.pan.setTargetAtTime(pan,t,.09);
    e.crowd.frequency.setTargetAtTime(910+135*Math.sin(t*6)+220*proximity,t,.12);
    e.crowdGain.gain.setTargetAtTime(proximity*(finalLap ? .21 : .14)*(1-tunnel),t,.14);
    const surface = listener?.airborne ? null : listener?.surface;
    const kerb = surface === SURF.CURB, dirt = surface === SURF.DIRT, ice = surface === SURF.ICE;
    if (kerb) f += Math.sin(t*95)*17;
    e.wind.frequency.setTargetAtTime(listener?.submerged?175:(rain ? 2200 : setting === 'powder' ? 850 : 460) + 300*speed01,t,.12);
    e.windGain.gain.setTargetAtTime(listener ? (rain ? .047 : .016) * (1-tunnel) + speed01**2*.14*(1-.65*listener.draft) : 0,t,.08);
    if(listener && gear!==e.lastGear && e.lastGear!=null && listener.throttle>.5 && t>=(e.shiftEnd||0)){
      e.shiftEnd=t+.11;
      this._tone({f0:106,f1:46,type:"triangle",vol:.12,dur:.095});
      this._noise({dur:.075,vol:.08,type:'lowpass',freq:710});
    }
    e.lastGear=gear;
    const slip = Math.max(0,(listener?.slip||0)-.32)+(drift ? .22 : 0);
    const shifting=t<e.shiftEnd;
    e.skid.frequency.setTargetAtTime(530+slip*220+Math.sin(t*37)*24,t,.035);
    e.skidGain.gain.setTargetAtTime(surface!=null && !offroad && !dirt ? slip*.049*speed01 : 0,t,.045);
    if (offroad) f += Math.sin(t * 40) * 12;
    e.osc.frequency.setTargetAtTime(f, t, 0.05);
    e.osc2.frequency.setTargetAtTime(f * harmonic + 2, t, 0.05);
    e.filter.frequency.setTargetAtTime(260 + cutoff * rpm + (boost ? 800 : 0), t, 0.08);
    e.gain.gain.setTargetAtTime(listener ? (.033 + .038 * speed01 + load*.026)*(shifting ? .44 : 1) : 0, t, 0.028);
    for (let i = 0; i < Math.max(e.rivals.length, rivals.length); i++) {
      if (!e.rivals[i]) {
        const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
        osc.type = 'triangle';
        gain.gain.value = 0;
        const pan = this.ctx.createStereoPanner();
        osc.connect(gain).connect(pan).connect(this.sfxGain);
        osc.start();
        e.rivals.push({ osc, gain, pan });
      }
      const { osc, gain } = e.rivals[i];
      const k = rivals[i];
      if (!listener || !k || k.finished) {
        gain.gain.setTargetAtTime(0, t, 0.05);
        continue;
      }
      const dx = k.x - listener.x, dy = k.y - listener.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      e.rivals[i].pan.pan.setTargetAtTime((dy*Math.cos(listener.heading)-dx*Math.sin(listener.heading))/d,t,.05);
      const closing = (dx * (listener.vx - k.vx) + dy * (listener.vy - k.vy)) / d;
      const pitch = (MOTORS[k.racer.id]||MOTORS.blaze)[0]*(60+139*k.rev+Math.abs(k.speed)*.16) * (1 + closing / 2600);
      osc.frequency.setTargetAtTime(pitch, t, 0.08);
      gain.gain.setTargetAtTime(0.07 * Math.max(0, 1 - d / 340) ** 2, t, 0.05);
    }
    e.reflections.gain.setTargetAtTime(tunnel, t, 0.09);
    const roadNoise = kerb ? .19 + .09*Math.sin(t*95) : dirt ? .15 : ice ? .07 : offroad ? .1 : 0;
    const hiss = (drift ? .09 : 0) + roadNoise*speed01;
    e.noiseGain.gain.setTargetAtTime(hiss, t, 0.06);
    e.noiseFilter.frequency.setTargetAtTime(kerb ? 260 : dirt ? 1350 : ice ? 4600 : offroad ? 900 : 2600,t,.045);
  }

  engineStop() {
    this.silence();
    this.intensity=false;
    const e = this.engine;
    if (!e) return;
    const t = this.ctx.currentTime;
    e.gain.gain.setTargetAtTime(0, t, 0.05);
    e.noiseGain.gain.setTargetAtTime(0, t, 0.05);
    e.windGain.gain.setTargetAtTime(0,t,.05);
    e.skidGain.gain.setTargetAtTime(0,t,.05);
    e.crowdGain.gain.setTargetAtTime(0,t,.06);
    e.skid.stop(t+.3);
    for (const v of e.rivals) {
      v.gain.gain.setTargetAtTime(0, t, 0.05);
      v.osc.stop(t + 0.3);
    }
    setTimeout(() => {
      try { e.osc.stop(); e.osc2.stop(); e.noise.stop(); } catch {}
    }, 300);
    this.engine = null;
  }
}

export const audio = new AudioSys();
