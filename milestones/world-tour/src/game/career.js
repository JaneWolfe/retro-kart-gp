import { TRACKS } from './data.js';

const KEY = 'retro-kart-tour-career';
const POINTS = [10, 6, 3, 1];

export class Championship {
  constructor(first) {
    this.order = [...TRACKS.slice(first), ...TRACKS.slice(0, first)];
    this.round = 0;
    this.rows = [];
    this.places = [];
  }

  get next() { return this.order[this.round]; }

  score(results) {
    if (!this.next) return;
    this.places.push(results.findIndex(s => s.isPlayer) + 1);
    this.rows = results.map((s, i) => {
      const previous = this.rows.find(r => r.racer.id === s.racer.id);
      return {
        racer: s.racer, isPlayer: s.isPlayer, gain: POINTS[i],
        points: (previous?.points || 0) + POINTS[i],
        wins: (previous?.wins || 0) + Number(i === 0), place: i + 1,
      };
    }).sort((a, b) => b.points - a.points || b.wins - a.wins || a.place - b.place);
    this.round++;
  }
}

export class Career {
  constructor() {
    this.stats = { version: 2, races: 0, wins: 0, laps: 0, cups: 0, medals: [0, 0, 0], records: {} };
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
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

  finish(track, results, mode, cup) {
    const s = this.stats;
    const player = results.find(row => row.playerNo === 1);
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
    const key = track.id + (mode === 'tt' ? '-tt' : '-race');
    if (player.bestLap != null && (!s.records[key] || player.bestLap < s.records[key].time)) {
      s.records[key] = { time: player.bestLap, racer: player.racer.name };
    }
    try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
  }
}
