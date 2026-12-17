import { TRACKS, SKY_ROUTES } from './data.js';
import {STORY,CHAPTERS} from './worlds.js';

import {readSave,writeSave} from '../engine/storage.js';
const KEY = 'worlds-3-career';
const validCareer=s=>s?.records && typeof s.records==='object' && Array.isArray(s.medals)
  && s.medals.length===3 && (s.version!==2 || Array.isArray(s.awards));
export const POINTS = [15,12,10,8,6,4,2,1];
export const CUPS = [
  {name:'UNLEASHED CUP',order:TRACKS.map((t,i)=>t.unleashed?i:-1).filter(i=>i>=0)},
  {name:'ADVENTURE CUP',order:TRACKS.map((t,i)=>t.adventure&&!t.unleashed?i:-1).filter(i=>i>=0)},
  {name:'SKYBREAK CUP',order:SKY_ROUTES.map(route=>TRACKS.indexOf(route))},
  {name:'WORLD TOUR', order:TRACKS.map((_,i)=>i)},
  {name:'SUN CUP', order:[0,3,5]},
  {name:'SUMMIT CUP', order:[4,2,6]},
  {name:'CROWN CUP', order:[1,5,2,6]},
  {name:'CUSTOM CUP'},
];
export const ACHIEVEMENTS = ['FIRST WIN','GOLD CUP','CLEAN SWEEP','MIRROR WIN','50 LAPS','TRIAL ACE'];

export class Championship {
  constructor(first = 0, name = 'WORLD TOUR') {
    this.name = name;
    this.story=name===STORY;
    this.order = Array.isArray(first) ? first.map(i=>TRACKS[i]) : [...TRACKS.slice(first), ...TRACKS.slice(0, first)];
    this.round = 0;
    this.rows = [];
    this.places = [];
  }

  get next() { return this.order[this.round]; }

  score(results) {
    if (!this.next) return;
    this.places.push(results.findIndex(s => s.isPlayer) + 1);
    if(this.story){
      const run=results.find(s=>s.isPlayer);
      this.chapter={...CHAPTERS[this.next.id],bonus:!!run.bonus};
    }
    this.rows = results.map((s, i) => {
      const previous = this.rows.find(r => r.racer.id === s.racer.id);
      return {
        racer: s.racer, isPlayer: s.isPlayer, gain: POINTS[i],
        points: (previous?.points || 0) + POINTS[i],
        wins: (previous?.wins || 0) + Number(i === 0), place: i + 1,
      };
    }).sort((a, b) => b.points - a.points || b.wins - a.wins || a.place - b.place);
    this.round++;
    const player=this.rows.find(r=>r.isPlayer);
    this.rival=this.rows.filter(r=>!r.isPlayer).sort((a,b)=>
      Math.abs(a.points-player.points)-Math.abs(b.points-player.points))[0]?.racer.id;
  }
}

export class Career {
  constructor() {
    this.stats = { version: 2, races: 0, wins: 0, laps: 0, cups: 0, medals: [0, 0, 0], records: {}, awards: [] };
    try {
      const data = readSave(KEY,validCareer);
      if (data?.records && data.medals?.length === 3) {
        Object.assign(this.stats, data);
        if (data.version !== 2) {
          this.stats.legacyRecords = data.records;
          this.stats.records = {};
          this.stats.version = 2;
        }
      }
    } catch {}
  }

  challenge(run){
    const records=this.stats.challenges??={};
    const best=records[run.recordKey]||0;
    run.newBest=!run.failed && run.value>best;
    if(run.newBest)records[run.recordKey]=run.value;
    run.best=records[run.recordKey]||0;
    this.earned=[];
    return writeSave(KEY,this.stats,validCareer);
  }

  finish(track, results, mode, cup) {
    const s = this.stats;
    const player = results.find(row => row.playerNo === 1);
    if(cup?.story){
      const stars=s.story??={};
      stars[track.id]=Math.max(stars[track.id]||0,player.bonus?2:1);
      s.nextChapter=cup.next?.id;
    }
    s.crests=[...new Set([...(Array.isArray(s.crests)?s.crests:[]),...(player.crests||[])])];
    s.laps += player.lapTimes.length;
    if (mode !== 'tt') {
      s.races++;
      if (results[0] === player) s.wins++;
    }
    if (cup && !cup.next) {
      s.cups++;
      const rank = cup.rows.findIndex(row => row.isPlayer);
      if (rank >= 0 && rank < 3) s.medals[rank]++;
    }
    const earned = [s.wins>0, s.medals[0]>0, cup && !cup.next && cup.round>=3 && cup.places.every(p=>p===1),
      track.mirror && mode!=='tt' && results[0]===player, s.laps>=50, mode==='tt' && player.bestLap!=null];
    this.earned = ACHIEVEMENTS.filter((name,i)=>earned[i] && !s.awards.includes(name));
    s.awards.push(...this.earned);
    const key = (track.recordKey || track.id) + (mode === 'tt' ? '-tt' : '-race');
    if (player.bestLap != null && (!s.records[key] || player.bestLap < s.records[key].time)) {
      s.records[key] = { time: player.bestLap, racer: player.racer.name };
    }
    return writeSave(KEY,s,validCareer);
  }
}
