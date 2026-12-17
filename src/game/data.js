// Original racers — no resemblance to any existing kart franchise.
export const RACERS = [
  {
    id: 'blaze', name: 'BLAZE',
    colors: { body: '#d8383c', accent: '#ffd83d', helmet: '#f0f0f0' },
    uiColor: '#ff6a5e',
    stats: { speed: 1.0, grip: 0.92 },
  },
  {
    id: 'minty', name: 'MINTY',
    colors: { body: '#2cb59a', accent: '#ffffff', helmet: '#ffd1e8' },
    uiColor: '#4fe3c0',
    stats: { speed: 0.94, grip: 1.08 },
  },
  {
    id: 'volt', name: 'VOLT',
    colors: { body: '#e8b020', accent: '#3050d0', helmet: '#202030' },
    uiColor: '#ffd83d',
    stats: { speed: 0.97, grip: 1.0 },
  },
  {
    id: 'onyx', name: 'ONYX',
    colors: { body: '#5a3f8f', accent: '#ff5ca8', helmet: '#c0c0d0' },
    uiColor: '#b08aff',
    stats: { speed: 1.03, grip: 0.85 },
  },
  {
    id: 'nova', name: 'NOVA', uiColor: '#69dfff',
    colors: { body: '#1484ce', accent: '#9cffff', helmet: '#ffbe59' },
    stats: { speed: 0.99, grip: 0.98 },
  },
  {
    id: 'rose', name: 'ROSE', uiColor: '#ff78b5',
    colors: { body: '#cd3175', accent: '#ffdec4', helmet: '#58e0da' },
    stats: { speed: 0.96, grip: 1.06 },
  },
  {
    id: 'dash', name: 'DASH', uiColor: '#a0ea52',
    colors: { body: '#82c423', accent: '#20243e', helmet: '#faff9b' },
    stats: { speed: 1.01, grip: 0.91 },
  },
  {
    id: 'ember', name: 'EMBER', uiColor: '#ff944f',
    colors: { body: '#f87926', accent: '#ffe379', helmet: '#363553' },
    stats: { speed: 1.02, grip: 0.88 },
  },
];

export const PAINTS = [
  { name: 'STOCK' },
  { name: 'TIDAL', body: '#12bce9', accent: '#ecff93' },
  { name: 'FLARE', body: '#eb4065', accent: '#ffc650' },
  { name: 'GOLD', body: '#ffba29', accent: '#fff5a8' },
  { name: 'STEALTH', body: '#30334c', accent: '#70ffb7' },
  { name: 'PEARL', body: '#ececf7', accent: '#ab58fc' },
  { name: 'BRONZE', body: '#bf7044', accent: '#ffe099' },
  { name: 'SILVER', body: '#abbacc', accent: '#f3fcff' },
];

export const DEFAULT_LAPS = 3;
export const LAP_OPTIONS = [1, 3, 5];
export const DIFFICULTIES = ['EASY', 'NORMAL', 'HARD'];

// AI tuning per difficulty: base skill and rubber-band behavior
export const DIFFICULTY_TUNING = {
  EASY: { skill: 0.87, rubberGain: 0.0003, rubberMin: 0.85, rubberMax: 1.04 },
  NORMAL: { skill: 0.93, rubberGain: 0.00045, rubberMin: 0.9, rubberMax: 1.1 },
  HARD: { skill: 0.985, rubberGain: 0.0006, rubberMin: 0.97, rubberMax: 1.13 },
};

import {ADVENTURE} from './adventure.js';
export const SKY_ROUTES = [
  {id:'halo',name:'HALO HEIGHTS',sky:'DAY',color:'#16c6e3',trim:0x06cbea,accent:0xff5347},
  {id:'sol',name:'SOLAR STRAITS',sky:'DUSK',color:'#ff7846',trim:0xff642b,accent:0xffdc35},
  {id:'nova',name:'NOVA RUSH',sky:'NIGHT',color:'#ef57a6',trim:0xe93392,accent:0x4cfff2},
].map(r=>({...r,weather:'CLEAR',skyway:true}));

export const TRACKS = [
  { id: 'sunset', name: 'SUNSET LOOP GP', sky: 'DUSK', weather: 'CLEAR', color: '#ffbe59' },
  { id: 'neon', name: 'NEON HARBOR', sky: 'NIGHT', weather: 'RAIN', color: '#57ffea' },
  { id: 'powder', name: 'POWDER PASS', sky: 'DAY', weather: 'SNOW', color: '#9cdaff' },
  { id: 'coast', name: 'CORAL RIVIERA', sky: 'DAY', weather: 'CLEAR', color: '#f5526e',
    turf:'#f5de9f', trim:0xf34662, portal:'CLIFF ROAD', hill:0x4daca4, peak:0x9edbcb, water:'#21bfda' },
  { id: 'canyon', name: 'RED ROCK RUSH', sky: 'DUSK', weather: 'CLEAR', color: '#fa783d',
    turf:'#eca969', trim:0xe77429, portal:'COPPER MINE', hill:0xc95031, peak:0xf59251, water:'#369ca2' },
  { id: 'island', name: 'MANGO ATOLL', sky: 'DAY', weather: 'CLEAR', color: '#22c496',
    turf:'#97d750', trim:0x00bd9b, portal:'LAVA TUBE', hill:0x237457, peak:0x437958, water:'#0ceacc' },
  { id: 'castle', name: 'CROWN HEIGHTS', sky: 'NIGHT', weather: 'CLEAR', color: '#ffce53',
    turf:'#477d65', trim:0xedb848, portal:'ROYAL VAULT', hill:0x5f6089, peak:0xcae5fd, water:'#426cc4' },
  {id:'sakura',name:'BLOSSOM BEND',sky:'DAY',weather:'CLEAR',color:'#ff5592',
    turf:'#79bb72',trim:0xe93359,portal:'LANTERN PATH',hill:0x5e958f,peak:0xe8e5fa,foliage:0xf299bb,leaf:0xffc4da},
  {id:'wind',name:'GALE COAST',sky:'CYCLE',weather:'RAIN',color:'#28c7d4',
    turf:'#67b179',trim:0x058ead,portal:'SEA TUNNEL',hill:0x5c938f,peak:0xbde5d9,water:'#2389bc'},
  {id:'forge',name:'EMBER FOUNDRY',sky:'NIGHT',weather:'CLEAR',color:'#ff6537',
    turf:'#514454',trim:0xff6229,portal:'FURNACE 04',hill:0x653949,peak:0xe85633,water:'#f34915',foliage:0x733945,leaf:0xee6b32},
  {id:'orbit',name:'ORBIT PARK',sky:'DUSK',weather:'CLEAR',color:'#5cf0ee',
    turf:'#549089',trim:0x30bdbd,portal:'SECTOR 09',hill:0x494d87,peak:0xabbafa,water:'#3b65cd'},
  ...SKY_ROUTES,...ADVENTURE,
];

export const MODES = {
  story:{name:'ADVENTURE',blurb:'THE LAST DETOUR'},
  online:{name:'ONLINE DUEL',blurb:'PRIVATE RACE'},
  cup: { name: 'GRAND PRIX', blurb: 'PRESET OR CUSTOM CUPS' },
  gp: { name: 'SINGLE RACE', blurb: 'RACE 7 RIVALS WITH ITEMS' },
  tt: { name: 'TIME TRIAL', blurb: 'SOLO. RACE YOUR BEST GHOST.' },
  vs: { name: '2 PLAYER', blurb: 'SPLIT SCREEN' },
  knockout:{name:'ELIMINATION',challenge:true,blurb:'LAST CAR STANDING'},
  stunt:{name:'STUNT RUN',challenge:true,blurb:'GOLD   /   3,500 PTS'},
  survival:{name:'SURVIVAL',challenge:true,blurb:'3 LIVES   /   1 LAP'},
  sprint:{name:'CHECKPOINT SPRINT',challenge:true,blurb:'8 GATES   /   1 LAP'},
  practice: { name: 'FREE PRACTICE', blurb: 'SOLO. UNLIMITED LAPS.' },
};
