import {input} from '../engine/input.js';
import {clamp,formatTime} from '../engine/math.js';
import {CUPS,ACHIEVEMENTS} from '../game/career.js';
import {STORY,CHAPTERS} from '../game/worlds.js';
import {RaceScene} from '../game/race.js';
import {OnlineRoom} from '../game/online.js';
import {ChapterScene,MenuScene,ModeSelectScene,SelectScene,TrackSelectScene,CupSelectScene,OptionsScene,ControlsScene,CreditsScene,CupScene,CareerScene,MENU_ITEMS,CONTROL_ROWS} from '../game/scenes.js';
import {ITEMS} from '../game/overdrive.js';
import {RACERS,TRACKS,PAINTS,MODES} from '../game/data.js';

const yellow='#ffdb37', aqua='#72f9ff', ink='#0d1933', panel='rgba(10,22,47,.88)';
const place=['1st','2nd','3rd','4th','5th','6th','7th','8th'];
const action=name=>input.pressed.add(name);
const next=()=>action('start'),back=()=>action('back');

export class Interface {
  constructor(game){
    this.game=game;
    this.canvas=document.getElementById('hud');
    this.ctx=this.canvas.getContext('2d');
    this.archive=document.getElementById('archive');
    this.rear=[1,2].map(i=>{
      const button=document.getElementById('rear'+i);
      button.addEventListener('click',()=>{
        action(i===1?'rear':'p2rear');
        button.blur();
      });
      return button;
    });
    this.hits=[];
    const hit=e=>this.hits.find(h=>e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h);
    this.canvas.addEventListener('pointermove',e=>{
      const f=game.scene.photo;
      if(f && this.canvas.hasPointerCapture(e.pointerId)){
        f.yaw+=e.movementX*.005;
        f.pitch=clamp(f.pitch-e.movementY*.005,-1.54,1.54);
      }
      this.canvas.style.cursor=hit(e)?'pointer':f?'grab':'default';
    });
    this.canvas.addEventListener('pointerdown',e=>{
      e.preventDefault();
      const target=hit(e);
      if(target)target.run();
      else if(game.scene.photo)this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('wheel',e=>{
      if(game.scene.photo)game.scene.photo.fov=clamp(game.scene.photo.fov+e.deltaY*.04,22,95);
      if(game.scene instanceof SelectScene || game.scene instanceof TrackSelectScene) action(e.deltaY<0?'left':'right')});
  }
  text(label,x,y,size,color='white',align='left',width=999,italic=false){
    const c=this.ctx;
    c.save();
    c.font=(italic?'italic 1000 ':'800 ')+size+'px "Arial Black", Arial, sans-serif';
    c.textAlign=align;c.textBaseline='middle';
    if(color!==ink){c.shadowColor='#070a3280';c.shadowBlur=3;c.shadowOffsetY=2;}
    c.fillStyle=color;
    c.fillText(label,x,y,width);
    c.restore();
  }
  slab(x,y,w,h,color=panel){
    const c=this.ctx;
    c.fillStyle=color;c.beginPath();
    c.moveTo(x+h*.16,y);c.lineTo(x+w,y);c.lineTo(x+w-h*.16,y+h);c.lineTo(x,y+h);
    c.closePath();c.fill();
  }
  button(label,x,y,w,h,run,selected=false,value=''){
    const c=this.ctx, m=c.getTransform();
    const color=selected?ink:'white';
    this.slab(x,y,w,h,selected?yellow:panel);
    if(selected){
      this.slab(x+2,y,h*.26,h,'#ff6631');
      const slide=this.game.prefs.reducedMotion?0:Math.sin((this.game.scene.t||0)*5)*2;
      if(run && label && !value && w>210)for(let i=0;i<3;i++){
        this.slab(x+w-h*(1.18-i*.21)+slide,y+h*.23,h*.17,h*.54,'#ff9a23');
      }
    }
    this.text(label,x+h*.44,y+h*.52,h*.43,color,'left',w*(value ? .52:.8),true);
    if(label!=='II')this.text(value||'>',x+w-h*.33,y+h*.51,value?h*.37:h*.5,selected?ink:aqua,'right',w*.36,true);
    if(run)this.hits.push({x:(x*m.a+m.e)/this.ratio,y:(y*m.d+m.f)/this.ratio,w:w*m.a/this.ratio,h:h*m.d/this.ratio,run});
  }
  draw(){
    const game=this.game,s=game.scene,c=this.ctx;
    const W=innerWidth,H=innerHeight;
    const ratio=this.ratio=Math.min(devicePixelRatio,game.touch.enabled?1.5:2);
    if(this.canvas.width!==Math.floor(W*ratio)||this.canvas.height!==Math.floor(H*ratio)){
      this.canvas.width=W*ratio;this.canvas.height=H*ratio;
    }
    document.getElementById('loading').hidden=true;
    this.archive.hidden=game.online||!this.archive.childElementCount||!(s instanceof MenuScene);
    this.rear.forEach((b,i)=>{
      const active=!game.touch.active && s instanceof RaceScene && !s.paused && !s.flyby && s.mode!=='demo' && !!s.views[i];
      if(b.hidden===active)b.hidden=!active;
      if(!active)return;
      const w=s.vertical?W/2:W,h=s.split&&!s.vertical?H/2:H;
      const scale=Math.min(1.4,w/490,h/365);
      b.style.minHeight=Math.min(32,Math.max(24,40*scale))+'px';
      b.style.right=((s.vertical&&!i?w:0)+14*scale)+'px';
      b.style.top=((s.split&&!s.vertical&&i?h:0)+82*scale)+'px';
      const rear=s.views[i].rear;
      if(b.getAttribute('aria-pressed')!==String(rear)){
        b.setAttribute('aria-pressed',String(rear));
        b.textContent=rear?'Front view':'Rear view';
      }
    });
    c.setTransform(ratio,0,0,ratio,0,0);
    c.clearRect(0,0,W,H);
    this.hits=[];
    if(s.photo){
      this.button('SAVE PNG',12,12,136,39,next,true);
      this.button('BACK',W-114,12,102,39,back);
      return;
    }
    if(s.replay){
      const tape=s.replay;
      this.slab(14,16,Math.min(174,W-150),42);
      this.text(tape.highlight?'HIGHLIGHTS':tape.full?'RACE REPLAY':'FINISH REPLAY',26,38,17,yellow,'left',Math.min(150,W-180));
      this.slab(W/2-108,H-104,216,32);
      this.text(formatTime(tape.elapsed)+' / '+formatTime(tape.duration),W/2,H-88,16,aqua,'center',195);
      this.button(tape.paused?'PLAY':'PAUSE',W/2-55,H-66,110,41,()=>action('pause'),true);
      this.button('-5s',W/2-140,H-66,76,41,()=>action('left'));
      this.button('+5s',W/2+64,H-66,76,41,()=>action('right'));
      this.button('BACK',W-127,16,113,42,back,true);
      this.button(tape.cameraName,14,65,Math.min(174,W-90),39,()=>action('camera'),false,'C');
      c.fillStyle=yellow;c.fillRect(0,H-5,W*tape.elapsed/tape.duration,5);
    }else if(s instanceof RaceScene){
      const w=s.vertical?W/2:W,h=s.split&&!s.vertical?H/2:H;
      s.views.forEach((v,i)=>{
        c.save();c.translate(i&&s.vertical?w:0,i&&!s.vertical?h:0);
        c.beginPath();c.rect(0,0,w,h);c.clip();
        this.race(s,v,w,h);
        c.restore();
      });
      if(s.split){
        c.fillStyle=ink;
        if(s.vertical)c.fillRect(w-2,0,4,H);else c.fillRect(0,h-2,W,4);
      }
      if(s.paused){
        this.hits=[];
        c.fillStyle='#07132ebf';c.fillRect(0,0,W,H);
        const extra=s.sectors.length*28;
        const scale=Math.min(W/380,H/(360+2*extra),1.3);
        c.save();c.translate(W/2,H/2);c.scale(scale,scale);
        this.text(s.room?'RACE IS LIVE':'PAUSED',0,-105-extra,45,'white','center',300,true);
        s.pauseItems.forEach((label,i)=>this.button(label,-150,-65-extra+56*i,300,50,
          ()=>{s.pauseSel=i;next()},s.pauseSel===i,s.sectors[i-3]?String(i-2):''));
        c.restore();
      }else if(s.mode!=='demo' && !game.touch.active){
        const n=Math.min(42,W*.08,H*.12);
        if(!s.flyby){
          const cockpit=s.views.some(v=>v.camMode===4&&!v.rear);
          const x=cockpit?W-n*1.24-14*Math.min(1.4,w/490,h/365):W/2-n*.62;
          this.button('II',x,H-n-8,n*1.24,n,()=>action('pause'));
        }
      }
    }else this.menu(s,W,H);
    if(game.toastT>0 && !s.replay){
      const y=game.touch.active?Math.max(108,H*.32):H-53;
      this.slab(W/2-145,y,290,36,ink);
      this.text(game.toastText,W/2,y+19,16,yellow,'center',268);
    }
    if(game.debug)this.text(Math.round(game.fps)+' FPS   '+game.renderer.w+' x '+game.renderer.h,14,H/2,15,aqua);
  }
  menu(s,W,H){
    const c=this.ctx, game=this.game;
    const tall=W/H<1;
    const full=s instanceof ControlsScene||s instanceof CareerScene||s.standings||s.page==='scores';
    const centered=full||s.page==='podium';
    const g=c.createLinearGradient(0,0,tall?0:W,tall?H:0);
    g.addColorStop(0,tall?'#12244822':'#041331ea');
    g.addColorStop(.43,tall?'#09183766':'#0f254267');
    g.addColorStop(1,tall?'#061532ff':'#0b214000');
    c.fillStyle=full?'#06122dcc':g;c.fillRect(0,0,W,H);
    if(game.touch.enabled && (s instanceof ModeSelectScene || s instanceof OptionsScene || s instanceof ControlsScene)){
      this.touchMenu(s,W,H);
      return;
    }
    const scale=Math.min(W/(full?620:tall?435:920),H/(tall&&!full?1010:690),1.7);
    const x=centered||tall?W/2:Math.max(24,W*.065)+185*scale;
    const y=tall&&!full && !centered?H-345*scale:H*.5;
    c.save();c.translate(x,y);c.scale(scale,scale);
    const start=-190;
    const txt=(l,yy,size=22,color='white')=>this.text(l,0,yy,size,color,'center',full?560:380,true);
    const heading=label=>{
      const motion=game.prefs.reducedMotion ? 1:clamp((s.t??1)*4,0,1);
      this.slab(-180,-249,55+82*(1-motion)**2,7,yellow);
      this.slab(-118+82*(1-motion)**2,-249,22,7,aqua);
      this.text(label,-181,-207,46,'white','left',385,true);
    };
    const go=(label='CONTINUE',yy=207)=>this.button(label,start,yy,380,54,next,true);
    const choose=i=>{s.sel=i;next()};
    const pair=(label,y,prev,nxt)=>{
      this.slab(-184,y,368,62);
      this.text(label,0,y+32,25,'white','center',234,true);
      this.button('',-190,y,61,62,()=>action(prev),true,'<');
      this.button('',129,y,61,62,()=>action(nxt),true,'>');
    };
    if(s instanceof MenuScene){
      const logoY=tall?-H/scale+420:-228;
      c.save();c.translate(-177,logoY);c.transform(1,0,-.12,1,0,0);
      c.fillStyle='#ff532f';c.fillRect(0,-41,64,9);
      for(let i=0;i<12;i++){c.fillStyle='white';c.fillRect(72+8*i,-43+(i%2)*6,8,6)}
      this.text(game.online?'SKYBREAK GP    /    3.2 ONLINE':'SKYBREAK GP    /    3.2 SOLO',0,-12,21,aqua,'left',343,true);
      this.text('WORLDS',-5,43,80,'#ff5638','left',371,true);
      this.text('WORLDS',-5,37,80,'white','left',371,true);
      this.text('UNLEASHED',-3,95,59,'#bd282c','left',371,true);
      this.text('UNLEASHED',-3,90,59,yellow,'left',371,true);

      c.restore();
      MENU_ITEMS.forEach((l,i)=>this.button(l,start+(i===0?10:0),(tall?-136:-81)+i*68,345,57,()=>choose(i),s.sel===i));
    }else if(s instanceof ModeSelectScene){
      heading('RACE MODE');
      const stride=game.online?37:41;
      s.modes.forEach((id,i)=>this.button(MODES[id].name,start,-157+i*stride,380,stride-4,()=>choose(i),s.sel===i,id==='online'?'1 VS 1':''));
    }else if(s instanceof OnlineRoom){
      const room=s.state;
      heading(room?.times?'RACE RESULT':'ONLINE DUEL');
      if(room){
        const {engine,laps,mirror}=room.config;
        txt(game.track.name,-139,27,yellow);
        txt(engine+'cc   /   '+laps+(laps===1?' LAP':' LAPS')+(mirror?'   /   MIRROR':''),-99,18,aqua);
        for(const i of [0,1]){
          const driver=RACERS.find(r=>r.id===room.drivers[i]),y=-62+i*57;
          this.slab(start,y,380,50);
          this.slab(start,y,10,50,driver?.uiColor||'#8896af');
          this.text(driver?driver.name+(i===room.seat?'   /   YOU':''):'OPEN SEAT',-168,y+26,20,'white','left',200,true);
          const time=room.times?.[i];
          const status=room.ready[i]?'READY':room.times?(time==null?'DNF':formatTime(time)):driver?'IN ROOM':'WAITING';
          this.text(status,168,y+26,19,room.ready[i]?yellow:aqua,'right',130,true);
        }
        if(room.times){
          const [a,b]=room.times.map(v=>v??Infinity);
          txt(a===b?'DEAD HEAT':(a<b?0:1)===room.seat?'YOU WIN!':'SECOND PLACE',79,28,yellow);
        }else txt(room.drivers.length<2?'WAITING FOR A FRIEND':'BOTH DRIVERS CONNECTED',78,19,aqua);
      }else txt('CONNECTING...',0,24,aqua);
      s.actions.forEach((label,i)=>this.button(label,start,110+i*52,380,46,()=>s.choose(label),s.sel===i));
    }else if(s instanceof SelectScene){
      const r=RACERS[s.sel],paint=game.prefs.paint[r.id]||0;
      if(s.tuning){
        heading('CUSTOMISE');
        s.parts().forEach((p,i)=>{
          const yy=-145+i*75;
          this.button(p.name,-138,yy,276,55,()=>{s.row=i;p.change(1)},s.row===i,p.value);
          for(const d of [-1,1])this.button('',d<0?-190:141,yy,49,55,()=>{s.row=i;p.change(d)},false,d<0?'<':'>');
        });
        this.button('DONE',start,170,380,53,()=>action('tune'),s.row===4);
      }else{
      heading(s.mode==='online'?(game.invite?'JOIN DUEL':'HOST DUEL'):s.mode==='vs'?(s.first?'PLAYER 2':'PLAYER 1'):'GARAGE');
      pair(r.name,-147,'left','right');
      txt((s.sel+1)+' / 8',-63,17,aqua);
      pair(PAINTS[paint].name,-40,'down','up');
      PAINTS.forEach((p,i)=>{
        c.fillStyle=p.body||r.colors.body;c.beginPath();c.arc(-133+38*i,50,12,0,7);c.fill();
        if(i===paint){c.strokeStyle='white';c.lineWidth=3;c.stroke()}
        this.hits.push({x:x+(-151+38*i)*scale,y:y+32*scale,w:36*scale,h:36*scale,run:()=>{
          game.repaint(r,i);game.savePrefs();
        }});
      });
      ['speed','grip'].forEach((stat,i)=>{
        this.text(stat.toUpperCase(),-170,100+35*i,18);
        this.slab(-69,93+35*i,232,13,ink);this.slab(-69,93+35*i,(r.stats[stat]-.6)*455,13,aqua);
      });
      this.button('CUSTOMISE',start,163,380,42,()=>action('tune'),false,game.touch.enabled?'':'T');
      go(game.invite?'JOIN ROOM':s.mode==='vs'&&!s.first?'PLAYER 2':s.mode==='story'?'CHAPTERS':s.mode==='cup'?'CUPS':'CIRCUITS',212);
      }
    }else if(s instanceof ChapterScene){
      heading(STORY);
      s.chapters.forEach(({id,name},i)=>{
        const stars=game.career.stats.story?.[id]||0;
        this.button(name,start,-151+i*56,380,48,()=>choose(i),s.sel===i,stars+' / 2');
      });
      const chapter=CHAPTERS[s.chapters[s.sel].id];
      txt(chapter.line,151,20,yellow);
      txt('BONUS   /   '+chapter.goal,185,19,aqua);
      txt('CHAPTER '+(s.sel+1)+'    /    3 LAPS',225,16);
    }else if(s instanceof CupSelectScene){
      heading(s.building?'CUSTOM CUP':'GRAND PRIX');
      if(s.building){
        const pages=Math.ceil(TRACKS.length/10),page=s.customPage??Math.min(pages-1,Math.floor(s.sel/10));
        for(const d of [-1,1])this.button(d<0?'PREVIOUS':'NEXT',d<0?start:7,-162,182,32,()=>{
          s.customPage=(page+d+pages)%pages;s.sel=s.customPage*10;
        });
        TRACKS.forEach((tr,i)=>{
          if(Math.floor(i/10)!==page)return;
          const slot=s.order.indexOf(i);
          this.button(tr.name,start,-123+(i%10)*32,380,29,()=>choose(i),s.sel===i,slot<0?'+':'#'+(slot+1));
        });
        this.button('START CUP',start,205,380,49,()=>choose(TRACKS.length),s.sel===TRACKS.length,s.order.length+' ROUNDS');
      }else{
        CUPS.forEach(({name,order},i)=>this.button(name,start,-158+i*45,380,40,()=>choose(i),s.sel===i,order?order.length+' RACES':'BUILD'));
        txt(game.prefs.engine+'cc    /    '+(game.prefs.mirror?'MIRROR':'STANDARD'),220,20,aqua);
      }
    }else if(s instanceof TrackSelectScene || s.page==='map'){
      const cup=s.page==='map',tr=cup?game.cup.next:TRACKS[s.sel];
      heading(cup?'ROUND '+(game.cup.round+1)+' / '+game.cup.order.length:'CIRCUIT '+(s.sel+1)+' / '+TRACKS.length);
      this.map(tr.id,0,tr.adventure?-66:-48,tr.adventure?173:210);
      if(cup)txt(tr.name,96,30,yellow);
      else pair(tr.name,69,'left','right');
      if(tr.adventure && s.t%12<7){
        const name=tr.forks[Math.floor(s.t/12)%tr.forks.length][2];
        this.slab(-181,31,362,27);
        txt(name+(game.career.stats.crests?.includes(name)?'   /   FOUND':''),45,16,yellow);
      }
      if(cup&&game.cup.story)txt('BONUS   /   '+CHAPTERS[tr.id].goal,156,20,aqua);
      else if(s.mode==='tt'){
        const book=game.bookFor(tr.id);
        this.button('GHOST',start,140,380,42,()=>action('ghost'),false,book.mode);
      }else if(MODES[s.mode]?.challenge)txt(MODES[s.mode].blurb,160,18,aqua);
      else if(s.mode==='practice')txt(game.prefs.engine+'cc   /   UNLIMITED LAPS',160,18,aqua);
      else if(s.mode==='online')txt(game.prefs.engine+'cc   /   '+game.prefs.laps+(game.prefs.laps===1?' LAP':' LAPS')+(game.prefs.mirror?'   /   MIRROR':''),160,18,aqua);
      else txt(game.prefs.engine+'cc   /   '+(game.prefs.mirror?'MIRROR   /   ':'')+game.prefs.laps+' LAP'+(game.prefs.laps===1?'':'S')+'    /    '+game.prefs.difficulty,160,18,aqua);
      go(s.mode==='online'?'CREATE ROOM':s.mode==='practice'?'DRIVE':'START RACE',194);
    }else if(s instanceof OptionsScene){
      heading('OPTIONS');
      s.rows().forEach((r,i)=>this.button(r.label,start,-163+i*28,380,26,()=>choose(i),s.sel===i,r.value));
    }else if(s instanceof ControlsScene){
      txt('CONTROLS',-275,38,yellow);
      CONTROL_ROWS.forEach(([key,desc],i)=>{
        this.text(key,-278,-234+i*18,16,aqua);
        this.text(desc,-65,-234+i*18,16);
      });
      txt('Time Trial: G  /  Copy or paste ghost on circuit select',235,17);
    }else if(s instanceof CreditsScene){
      heading('CREDITS');txt('RETRO KART GP 3D',-80,30,yellow);
      txt('BIG B',-25,25);txt('Original cars, circuits and music',38,18);
      txt('3D graphics powered by Three.js',76,18,aqua);
    }else if(s instanceof CareerScene){
      const stats=game.career.stats;
      txt('CAREER   /   '+game.prefs.engine+'cc'+(game.prefs.mirror?' MIRROR':''),-262,34,yellow);
      txt(stats.races+' races      '+stats.wins+' wins      '+stats.laps+' laps      '+stats.cups+' cups',-213);
      txt(stats.medals[0]+' gold    '+stats.medals[1]+' silver    '+stats.medals[2]+' bronze    /    '+(stats.crests?.length||0)+' of '+TRACKS.reduce((n,t)=>n+(t.forks?.length||0),0)+' crests',-175,20,aqua);
      ['CIRCUIT','RACE','TRIAL'].forEach((v,i)=>this.text(v,[-270,-10,144][i],-131,18,yellow));
      TRACKS.forEach((tr,i)=>{
        const found=tr.forks?.filter(([, ,key])=>stats.crests?.includes(key)).length;
        this.text(tr.name+(tr.adventure?'   '+found+'/'+tr.forks.length:''),-270,-109+i*13.6,13,'white','left',238);
        ['-race','-tt'].forEach((k,j)=>this.text(formatTime(stats.records[game.recordKey(tr.id)+k]?.time),j?144:-10,-109+i*13.6,13));
      });
      ACHIEVEMENTS.forEach((name,i)=>this.text(name,-193+193*(i%3),235+26*Math.floor(i/3),17,
        stats.awards.includes(name)?yellow:'#99a6be','center',170,true));
    }else if(s.page==='podium'){
      if(!game.prefs.reducedMotion)for(let j=0;j<75;j++){
        c.fillStyle=[yellow,aqua,'#ff532f'][j%3];
        c.fillRect(Math.sin(j*1.83)*W/scale/2,((j*59+s.t*112)%(H/scale))-H/scale/2,5,9);
      }
      txt(game.cup.name,-265,43,yellow);txt(game.cup.rows[0].racer.name+' WINS',-213,29);
      txt(game.cup.rows.findIndex(r=>r.isPlayer)+1+' / '+game.cup.rows.length+'    YOUR RESULT',119,20);
      go('MAIN MENU',165);this.button('NEW CUP',start,226,380,44,()=>action('recover'));
    }else{
      const drivers=s.standings||game.cup.rows;
      txt(s.challenge?MODES[s.mode].name:s.standings?'RACE RESULTS':'CUP STANDINGS',-247,41,yellow);
      txt(s.challenge?s.challenge.label:game.cup?.chapter?
        (game.cup.chapter.bonus?'2 / 2   BONUS WON':'1 / 2   FINISHED')+'   /   '+game.cup.chapter.goal:game.track.name,-191,21,aqua);
      drivers.forEach((d,i)=>{
        c.save();
        if(!game.prefs.reducedMotion){
          const reveal=clamp((s.t-i*.07)*5,0,1);
          c.translate(-80*(1-reveal)**2,0);
          c.globalAlpha=reveal;
        }
        const y=-167+i*38;
        this.slab(-270,y,540,35,d.isPlayer?'#204c78':panel);
        this.text(place[i],-243,y+18,21,yellow,'left',76,true);
        this.text(d.racer.name+(d.playerNo?'   P'+d.playerNo:''),-156,y+18,19);
        const time=s.challenge?(d.out?'OUT':s.challenge.failed&&d.isPlayer?'DNF':s.mode==='knockout'?('P'+(i+1)):formatTime(d.time)):(d.estimated?'EST  ':'')+formatTime(d.time);
        this.text(s.standings?time:'+'+d.gain+'    '+d.points+' PTS',243,y+18,18,aqua,'right');
        c.restore();
      });
      if(s.mode==='tt'){
        const d=drivers[0];
        d.lapTimes.forEach((t,i)=>txt('LAP '+(i+1)+'      '+formatTime(t),-63+i*28,19));
        txt((d.newBest?'NEW BEST   ':'BEST   ')+formatTime(d.bestLap),91,22,yellow);
      }
      if(s.challenge && drivers.length===1){
        txt(game.track.name,-69,27,aqua);
        txt(s.challenge.newBest?'PERSONAL BEST':s.challenge.failed?'TRY AGAIN':'CHALLENGE COMPLETE',-18,25,yellow);
        if(s.mode==='stunt')txt('BEST    '+s.challenge.best+' PTS',24,21);
      }
      if(s.fullTape?.moments?.length)this.button('HIGHLIGHTS',s.standings?8:start,143,s.standings?182:380,48,()=>action('photo'),false,'H');
      if(s.standings)this.button('REMATCH',start,143,s.fullTape?.moments?.length?182:380,48,()=>action('recover'));
      if(s.tape?.duration)this.button('FINISH REPLAY',-119,274,187,38,()=>action('replay'));
      if(s.fullTape?.duration)this.button('FULL REPLAY',79,274,188,38,()=>action('fullReplay'));
      go();
    }
    if(!(s instanceof MenuScene || s instanceof OptionsScene || s instanceof OnlineRoom) && s.page!=='podium'){
      const left=full?-269:-185;
      this.button('BACK',left,274,135,38,back);
    }
    c.restore();
  }
  touchMenu(s,W,H){
    const mode=s instanceof ModeSelectScene,options=s instanceof OptionsScene;
    const rows=mode?s.modes.map(id=>({label:MODES[id].name,value:id==='online'?'1 VS 1':''})):
      options?s.rows().slice(0,-1):[
        {label:'STEERING',value:'STICK / TILT'},{label:'THROTTLE',value:'AUTO'},
        {label:'BRAKE',value:'REVERSE'},{label:'DRIFT',value:'SLIDE / BOOST'},
        {label:'JUMP',value:'TRICK / GLIDE'},{label:'ITEM',value:'USE POWER'}
      ];
    const columns=W>=520&&H<600?(options&&W>=620?3:2):H<750&&options?2:1;
    const lines=Math.ceil(rows.length/columns);
    const height=Math.min(56,(H-72)/lines);
    const width=Math.min(380,(W-(W>=620?80:24))/columns);
    const x=(W-width*columns)/2, y=(H-height*lines)/2+25;
    this.text(mode?'RACE MODE':options?'OPTIONS':'CONTROLS',x+6,y-33,26,yellow,'left',width*columns-132,true);
    this.button('BACK',x+width*columns-112,y-54,108,41,back);
    rows.forEach(({label,value},i)=>{
      const xx=x+width*(i%columns),yy=y+height*Math.floor(i/columns);
      const run=mode||options?()=>{s.sel=i;next()}:null;
      this.button(label,xx+2,yy,width-5,height-4,run,s.sel===i,value);
    });
  }
  map(id,cx,cy,size,karts=[]){
    const track=this.game.track;
    if(track.id!==id)return;
    const c=this.ctx;
    const px=x=>cx+(track.minimap.mapX(x)-32)*size/64;
    const py=y=>cy+(track.minimap.mapY(y)-32)*size/64;
    c.beginPath();
    track.samples.forEach((s,i)=>{if(i%6===0)c.lineTo(px(s.x),py(s.y))});
    c.closePath();c.lineJoin='round';
    c.lineWidth=size*.073;c.strokeStyle=ink;c.stroke();
    c.lineWidth=size*.038;c.strokeStyle='#fff';c.stroke();
    if(track.skyway){
      c.beginPath();
      for(const sc of track.shortcuts){
        c.moveTo(px(sc.points[0].x),py(sc.points[0].y));
        sc.points.forEach(p=>c.lineTo(px(p.x),py(p.y)));
      }
      c.lineWidth=size*.025;c.strokeStyle=yellow;c.stroke();
      for(const tube of track.tunnels){
        c.beginPath();c.moveTo(px(tube.x),py(tube.y));c.lineTo(px(tube.x+tube.dir*tube.length),py(tube.y));
        c.lineWidth=size*.033;c.strokeStyle=aqua;c.stroke();
      }
    }
    for(const k of karts){
      if(k.out)continue;
      c.beginPath();c.arc(px(k.x),py(k.y),k.isPlayer?6:4,0,7);
      c.fillStyle=k.racer.uiColor;c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
    }
  }
  touchRace(s,v,W,H){
    const k=v.player,rect=this.game.touch.rect;
    const compact=W<=520;
    const x=rect.left,y=rect.top,mid=W/2;
    const span=Math.min(rect.width-(compact?0:202),342);
    const unit=span/3;
    const label=s.practice?'PRACTICE':s.mode==='tt'?'TRIAL':s.karts.length===1?'SOLO':
      place[s.positionOf(k)]+' / '+s.karts.length;
    const lap=Math.max(1,Math.min(k.lap,s.totalLaps));
    const time=formatTime(k.finished?k.finishTime:s.raceTime);
    const lapLabel=s.challenge?s.challenge.status:'LAP '+lap+(s.practice?'':' / '+s.totalLaps);
    for(const [i,t] of [label,lapLabel,time].entries()){
      this.slab(x+i*unit,y,unit-2,41);
      this.text(t,x+(i+.5)*unit,y+21,i===0?21:15,[yellow,aqua,'white'][i],'center',unit-16,true);
    }
    const mirror=v.mirror && !v.skipMirror && !v.hideMirror && !v.rear;
    if(mirror && rect.width>765){
      const w=Math.min(194,rect.width-span-222);
      this.ctx.drawImage(v.mirror,x+span+9,y,w,w/4);
    }
    const speed=Math.round(Math.hypot(k.vx,k.vy)*.62);
    const meter=compact?x+51:mid,base=compact?y+66:rect.bottom-20;
    this.slab(meter-51,base-17,102,34);
    this.text(speed,meter+4,base+1,23,'white','right',48,true);
    this.text(k.speed<-1?'REV':'KM/H',meter+8,base+1,11,aqua);
    if(k.drift||k.boostT>0){
      this.slab(meter-43,base+15,86*clamp(k.drift?k.drift.charge/1.62:k.boostT/1.2,0,1),5,k.drift?yellow:aqua);
    }
    const under=y+(compact?97:49);
    const status=s.mode==='tt'||s.practice?'BEST '+formatTime(s.ghost?.book.best?s.ghost.book.best.ticks/60:v.best??null):
      k.itemRoll>0?'?':k.item||k.power||(k.shield?'SHIELD':'');
    let row=under;
    const badge=(t,color)=>{
      this.slab(x,row,108,23);
      this.text(t,x+54,row+12,13,color,'center',96,true);
      row+=26;
    };
    if(status)badge(status.toUpperCase(),yellow);
    if(s.track.skyway && H>=360)badge(k.magnetic?'MAGNETIC':'RINGS  '+k.collected.size+' / '+s.track.rings.length,aqua);
    const size=Math.min(90,rect.bottom-row-135);
    if(size>=52)this.map(s.track.id,x+57,row+size*.55,size,s.karts);
    let msg=k.wrongWayT>1.2?'WRONG WAY':v.messageT>0?v.message:'';
    if(k.fallT)msg='OFF COURSE';
    else if(s.room && s.grace)msg='FINISH IN '+s.grace+'s';
    else if(k.recoveryT>.55)msg='BACK ON TRACK';
    else if(v.lapPopupT>0)msg=formatTime(k.lapTimes.at(-1));
    const cy=Math.max(y+(compact?116:86),H*.27);
    if(s.phase==='countdown'){
      this.slab(mid-53,cy-16,106,32,ink);
      for(let i=0;i<3;i++){
        this.ctx.beginPath();this.ctx.arc(mid+28*(i-1),cy,9,0,7);
        this.ctx.fillStyle=s.countdownT<3-i?'#ff4639':'#49516c';this.ctx.fill();
      }
    }else if(msg)this.text(msg,mid,cy,26,v.messageT>0?v.messageColor:yellow,'center',Math.min(W-150,300),true);
    else if(s.radioUntil>s.time && H>400){
      const w=Math.min(W-150,280);
      this.slab(mid-w/2,cy-14,w,28);
      this.text(s.radio,mid,cy,15,'white','center',w-18,true);
    }
  }
  race(s,v,W,H){
    const c=this.ctx,k=v.player;
    const scale=Math.min(1.4, W/490,H/365);
    c.scale(scale,scale);
    const w=W/scale,h=H/scale;
    if(s.flyby>0){
      c.fillStyle=ink;
      c.fillRect(0,0,w,20);c.fillRect(0,h-20,w,20);
      this.text(s.game.prefs.engine+'cc    /    '+(s.track.mirror?'MIRROR    /    ':'')+s.game.sky,26,46,17,'white','left',w-52,true);
      if(!s.split && s.karts.length>1 && h>470){
        s.karts.forEach((o,i)=>{
          const y=65+i*30;
          this.slab(21,y,172,27,panel);
          this.slab(21,y,8,27,o.racer.uiColor);
          this.text((i+1)+'   '+o.racer.name,40,y+14,15,i? 'white':yellow,'left',146);
        });
      }
      const width=Math.min(w-130,400);
      this.slab(0,h-(s.chapter?142:104),width,s.chapter?120:82);
      this.text(s.track.name,29,h-(s.chapter?115:62),35,yellow,'left',width-60,true);
      if(s.chapter){
        this.text(s.chapter.line,29,h-80,18,'white','left',width-48);
        this.text('BONUS   /   '+s.chapter.goal,29,h-50,18,aqua,'left',width-48,true);
      }
      this.button('SKIP',w-118,h-91,100,44,next,true);
      return;
    }
    if(!s.calm && k.speed>180 && (v.cam.boost>.05 || k.gliding)){
      c.save();c.translate(w/2,h*.48);c.scale(w,h);
      c.strokeStyle=k.submerged?'#92fbff':'white';c.lineWidth=.0017;
      for(let i=0;i<32;i++){
        const f=(s.time*3.6+i*.618)%1,a=i*2.4;
        c.globalAlpha=(k.gliding?.16:.24*v.cam.boost)*Math.sin(f*Math.PI);
        c.beginPath();c.moveTo(Math.cos(a)*(.38+.26*f),Math.sin(a)*(.38+.26*f));
        c.lineTo(Math.cos(a)*(.45+.32*f),Math.sin(a)*(.45+.32*f));c.stroke();
      }
      c.restore();
    }
    if(this.game.touch.active){
      c.scale(1/scale,1/scale);
      this.touchRace(s,v,W,H);
      return;
    }
    this.slab(12,14,144,62);
    this.slab(12,14,13,62,k.racer.uiColor);
    if(s.challenge && s.karts.length===1)this.text(s.mode==='stunt'?'STUNTS':'SPRINT',84,47,24,yellow,'center',115,true);
    else if(s.practice)this.text('PRACTICE',84,47,23,yellow,'center',115,true);
    else if(s.mode==='tt')this.text('TRIAL',84,47,31,yellow,'center',108,true);
    else{
      this.text(place[s.positionOf(k)],29,47,39,yellow,'left',75,true);
      this.text(s.split?'P'+v.number:s.mode==='cup'?'R'+(s.game.cup.round+1):'/'+s.karts.length,123,48,18,'white','center');
    }
    this.slab(w-170,14,157,60);
    if(s.challenge)this.text(s.challenge.status,w-92,46,21,yellow,'center',140,true);
    else{
    this.text('LAP',w-148,46,17,aqua);
    this.text(s.practice?Math.max(k.lap,1):Math.min(s.totalLaps,Math.max(k.lap,1))+' / '+s.totalLaps,w-37,46,26,'white','right',71,true);
    }
    const mirror=v.mirror && !v.skipMirror && !v.hideMirror && !v.rear && s.mode!=='demo';
    const span=Math.min(256,w-350), timerY=mirror?span*.25+24:16;
    if(mirror){
      c.fillStyle='#0c1423';
      c.fillRect((w-span)/2-4,9,span+8,span/4+8);
      c.drawImage(v.mirror,(w-span)/2,13,span,span/4);
    }
    this.slab(w/2-68,timerY,136,31,panel);
    this.text(formatTime(k.finished?k.finishTime:s.raceTime),w/2,timerY+16,19,'white','center',122);
    if(s.practice){
      this.slab(12,85,155,32);
      this.text('BEST   '+formatTime(v.best??null),22,101,16,'white','left',132);
    }else if(s.mode==='tt'){
      this.slab(12,85,155,32);
      this.text('BEST   '+formatTime(s.ghost.book.best?s.ghost.book.best.ticks/60:null),22,101,16,'white','left',132);
      const delta=s.ghost.delta;
      if(delta!=null)this.text((delta>=0?'+':'')+delta.toFixed(2),22,129,22,delta>0?'#ff9177':aqua);
    }else if(s.itemsEnabled){
      this.slab(15,85,118,32);
      const item=k.itemRoll>0?ITEMS[Math.floor(s.time*15)%ITEMS.length].toUpperCase():k.item?.toUpperCase();
      this.text(item||(k.power?k.power.toUpperCase()+' '+Math.ceil(k.powerT):k.shield?'SHIELD':'ITEM'),73,102,16,k.item?yellow:aqua,'center');
    }
    if(s.mode!=='demo' && !k.finished){
      const width=Math.max(100,82/scale), height=Math.max(33,26/scale);
      const y=86+Math.max(41,36/scale);
      const ready=k.airborne?k.z>6 && !k.trick && k.vz>-60 && k.trickCooldown<=0
        :k.jumpCooldown<=0 && k.speed>18;
      this.button(k.gliding?'GLIDE':k.airborne?'TRICK':'JUMP',w-width-16,y,width,height,
        ()=>action(v.number===1?'jump':'p2jump'),ready && k.airborne,v.number===1?'V':'G');
    }
    if(v.lapPopupT>0)this.text(formatTime(k.lapTimes.at(-1)),w/2,timerY+45,19,yellow,'center');
    this.map(s.track.id,88,h-85,131,s.karts);
    const speed=Math.round(Math.hypot(k.vx,k.vy)*.62);
    if(v.camMode!==4||v.rear){
      this.slab(w-193,h-98,174,75);
      this.slab(w-192,h-98,8,75,k.boostT>0?yellow:k.braking?'#ff5337':aqua);
      this.text(speed,w-83,h-59,47,'white','right',91,true);
      this.text(k.speed<-1?'REV':'KM/H',w-73,h-48,14,aqua);
      const rev=s.phase==='countdown'&&v.gas ? .85+.1*Math.sin(s.time*28):k.rev;
      this.text('G'+(k.gear<0?'R':k.gear),w-73,h-67,15,yellow);
      for(let j=0;j<20;j++)this.slab(w-173+j*7,h-90,5,8,rev*20>j?(j<15?aqua:j<18?yellow:'#ff5033'):'#45547b');
    }
    if(k.draft>.1 && !k.drift && k.boostT<=0){
      this.slab(w-186,h-134,170,29);
      this.text('DRAFT',w-170,h-119,14,aqua);
      this.slab(w-108,h-124,78*k.draft,10,aqua);
    }
    if(k.drift||k.boostT>0){
      this.slab(w-186,h-134,170,29);
      this.text(k.drift?'DRIFT':'BOOST',w-170,h-119,14,yellow);
      this.slab(w-108,h-124,78*clamp(k.drift?k.drift.charge/1.62:k.boostT/1.2,0,1),10,k.drift?.level===2?yellow:aqua);
    }
    let msg=k.finished?s.challenge?.result||'FINISH':k.wrongWayT>1.2?'WRONG WAY':v.messageT>0?v.message:'';
    if(s.phase==='countdown'||s.raceTime<.55){
      this.slab(w/2-70,timerY+34,140,39,ink);
      for(let i=0;i<3;i++){
        c.beginPath();c.arc(w/2+36*(i-1),timerY+53,12,0,7);
        c.fillStyle=s.countdownT<=0?'#42ff79':s.countdownT<3-i?'#ff4639':'#49516c';
        c.fill();
      }
    }
    if(s.track.skyway && !k.fallT && s.phase==='racing'){
      const magnetic=s.track.inside(k.sampleIdx);
      const top=s.mode==='tt'?147:124;
      this.slab(15,top,118,26);
      this.text(magnetic?'MAGNETIC':'RINGS  '+k.collected.size+' / '+s.track.rings.length,73,top+14,14,magnetic?aqua:yellow,'center',106);
      if(s.mode!=='tt'){
        this.slab(15,154,118,25);
        this.text('SPINS  '+k.tricks,71,169,14,yellow,'center',99);
      }
    }
    if(s.track.adventure && s.phase==='racing' && h>430){
      const sector=k.branch?.name||s.track.rooms.find(o=>k.sampleIdx>=o.a&&k.sampleIdx<=o.b)?.name;
      if(sector){
        this.slab(11,h-192,155,28);
        this.text(sector,88,h-178,16,k.branch?yellow:aqua,'center',139,true);
      }
    }
    if(s.rival && s.phase==='racing' && h>502 && !s.rival.kart.finished){
      const rival=s.rival,k=rival.kart;
      this.slab(15,185,148,27);
      this.text(k.racer.name+'   /   '+(rival.reactionUntil>s.time?'REVENGE':place[s.positionOf(k)]),
        87,200,15,rival.reactionUntil>s.time?'#ff865d':aqua,'center',137,true);
    }
    if(k.fallT)msg='OFF COURSE';
    else if(s.room && s.grace)msg=(k.finished?'FINISHED':'FINISH IN')+'   '+s.grace+'s';
    else if(k.recoveryT>.55)msg='BACK ON TRACK';
    if(msg)this.text(msg,w/2,Math.max(h*.31,timerY+98,w<730?181:0),42,v.messageT>0?v.messageColor:yellow,'center',Math.min(w-44,340),true);
    if(!msg && !s.split && s.radioUntil>s.time && h>420 && s.phase==='racing'){
      const width=Math.min(w-48,366);
      this.slab((w-width)/2,h-151,width,30);
      this.text(s.radio,w/2,h-135,17,'white','center',width-23,true);
    }
    if(s.mode==='demo')this.button('MENU',w/2-65,h-70,130,45,next,true);
  }
}
