// Run in the local game page from the developer console:
// await (await import('./tools/playtest.mjs')).playtest()
// Use a fresh browser profile: each real finish writes to the local career.
import {AIController} from '../src/game/ai.js';
import {mulberry32} from '../src/engine/math.js';
import {TRACKS,DIFFICULTIES} from '../src/game/data.js';
import {SURF} from '../src/game/track.js';
import {input} from '../src/engine/input.js';

function check(ok,label){
  if(!ok)throw new Error(label);
}

export async function playtest({extended=false}={}){
  const game=window.rk;
  const report=[];
  const random=Math.random, prefs=structuredClone(game.prefs);
  const press=action=>{
    input.pressed.add(action);
    game.scene.update(1/60);
    input.endFrame();
  };
  function drive(label){
    const r=game.scene;
    for(const v of r.views)r.ai.set(v.player,new AIController(v.player,r.track,1,v.number));
    let draft=0;
    for(let i=0;i<45000 && game.scene===r;i++){
      r.update(1/60);
      if(r.player.draft>.5)draft++;
    }
    check(game.scene!==r && r.views.every(v=>v.player.lapTimes.length===r.totalLaps),label+' incomplete');
    const score=JSON.stringify(game.career.stats);
    press('replay');
    const replay=game.scene.replay;
    check(replay?.duration===8,label+' missing tape');
    const start=replay.current.time;
    for(let i=0;i<120;i++)game.scene.update(1/60);
    check(replay.current.time>start,label+' static replay');
    game.renderer.draw(game,1/60);
    game.ui.draw();
    press('back');
    check(!game.scene.replay && score===JSON.stringify(game.career.stats),label+' replay changed score');
    press('fullReplay');
    const full=game.scene.replay;
    check(full.duration>=r.player.finishTime-.02 && full.current.time<start,label+' full race');
    press('pause');
    press('right');
    check(full.paused && full.elapsed===5,label+' replay seeking');
    press('back');
    check(score===JSON.stringify(game.career.stats),label+' replay scored twice');
    return {seconds:Math.round(r.player.finishTime),draft,wall:r.wallHits};
  }
  try{
    Math.random=mulberry32(2304);
    Object.assign(game.prefs,{rivals:7,mirror:false,engine:100,weather:'AUTO'});
    for(const {id} of TRACKS){
      game.loadTrack(id);
      const t=game.track;
      const paths=[...t.samples,...t.shortcuts.flatMap(sc=>sc.points)];
      for(const [i,p] of paths.entries()){
        check(t.surfaceAt(p.x,p.y,i)!==SURF.WALL,id+' wall at '+i);
        check(!t.solids.some(o=>Math.hypot(p.x-o.x,p.y-o.y)<o.radius+11),id+' solid at '+i);
        check(Number.isFinite(t.elevationAt(p.x,p.y,i)),id+' height at '+i);
        if(i>=t.samples.length)continue;
        for(const offset of [-49,49]){
          check(t.surfaceAt(p.x-p.dy*offset,p.y+p.dx*offset,i)!==SURF.WALL,id+' lane wall '+i);
        }
        const arm=t.cameraClearance(p.x,p.y,p.dx,p.dy,151);
        check(arm>=44 && arm<=151,id+' camera '+i);
      }
      const cases=DIFFICULTIES.map(level=>['gp',level,'wide',3]);
      cases.push(['tt','NORMAL','wide',2],['vs','HARD','wide',1],['vs','NORMAL','crt',1]);
      const runs=[];
      for(const [mode,difficulty,displayMode,laps] of cases){
        Object.assign(game.prefs,{laps,difficulty,displayMode});
        game.applyPrefs();
        game.startRace('blaze',mode,'onyx');
        runs.push(drive(id+' '+mode+' '+difficulty));
      }
      report.push({id,paths:paths.length,runs});
    }
    if(extended){
      for(const {id} of TRACKS){
        const series=[];
        for(const engine of [50,100,150,200]){
          Object.assign(game.prefs,{engine,mirror:true,weather:'DYNAMIC',difficulty:'HARD',laps:engine===200?5:1});
          game.loadTrack(id);
          const t=game.track;
          for(const [i,p] of t.samples.entries()){
            check(t.surfaceAt(p.x,p.y,i)!==SURF.WALL,id+' mirror lane '+i);
            check(!t.solids.some(o=>Math.hypot(p.x-o.x,p.y-o.y)<o.radius+11),id+' mirror solid '+i);
            check(Math.abs(t.elevationAt(p.x,p.y,i)-(p.elevation||0))<.5,id+' mirror height '+i);
          }
          game.startRace('minty','gp');
          series.push(drive(id+' mirror '+engine));
        }
        report.push({id:id+' mirror',runs:series});
      }
    }
    game.prefs.laps=1;
    game.startCup('minty',0);
    for(let i=0;i<TRACKS.length;i++){
      drive('cup '+game.track.id);
      check(game.cup.round===i+1 && game.cup.rows.reduce((n,row)=>n+row.points,0)===58*(i+1),'points');
      press('start');
      if(game.cup.next)press('start');
    }
    check(game.scene.page==='podium','missing podium');
    return report;
  }finally{
    Math.random=random;
    game.prefs=prefs;
    game.loadTrack(game.track.id);
    game.applyPrefs();
    game.quitToMenu();
  }
}
