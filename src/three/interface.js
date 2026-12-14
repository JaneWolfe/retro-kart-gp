import {input} from '../engine/input.js';
import {clamp,formatTime} from '../engine/math.js';
import {RaceScene} from '../game/race.js';
import {MenuScene,ModeSelectScene,SelectScene,TrackSelectScene,OptionsScene,ControlsScene,CreditsScene,CupScene,CareerScene,MENU_ITEMS,CONTROL_ROWS} from '../game/scenes.js';
import {RACERS,TRACKS,PAINTS,MODES} from '../game/data.js';

const yellow='#ffdb37', aqua='#72f9ff', ink='#0d1933', panel='rgba(10,22,47,.88)';
const place=['1st','2nd','3rd','4th'];
const action=name=>input.pressed.add(name);
const next=()=>action('start'),back=()=>action('back');

export class Interface {
  constructor(game){
    this.game=game;
    this.canvas=document.getElementById('hud');
    this.ctx=this.canvas.getContext('2d');
    this.classic=document.getElementById('classic');
    this.hits=[];
    const hit=e=>this.hits.find(h=>e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h);
    this.canvas.addEventListener('pointermove',e=>{this.canvas.style.cursor=hit(e)?'pointer':'default'});
    this.canvas.addEventListener('pointerdown',e=>{
      e.preventDefault();
      const target=hit(e);
      if(target)target.run();
    });
    this.canvas.addEventListener('wheel',e=>{if(game.scene instanceof SelectScene || game.scene instanceof TrackSelectScene) action(e.deltaY<0?'left':'right')});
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
    if(selected)this.slab(x+2,y,h*.26,h,'#ff6631');
    this.text(label,x+h*.44,y+h*.52,h*.43,color,'left',w*(value ? .52:.8),true);
    if(label!=='II')this.text(value||'>',x+w-h*.33,y+h*.51,value?h*.37:h*.5,selected?ink:aqua,'right',w*.36,true);
    if(run)this.hits.push({x:(x*m.a+m.e)/this.ratio,y:(y*m.d+m.f)/this.ratio,w:w*m.a/this.ratio,h:h*m.d/this.ratio,run});
  }
  draw(){
    const game=this.game,s=game.scene,c=this.ctx;
    const W=innerWidth,H=innerHeight;
    const ratio=this.ratio=Math.min(devicePixelRatio,2);
    if(this.canvas.width!==Math.floor(W*ratio)||this.canvas.height!==Math.floor(H*ratio)){
      this.canvas.width=W*ratio;this.canvas.height=H*ratio;
    }
    document.getElementById('loading').hidden=true;
    this.classic.hidden=!(s instanceof MenuScene);
    document.getElementById('previous').hidden=this.classic.hidden;
    c.setTransform(ratio,0,0,ratio,0,0);
    c.clearRect(0,0,W,H);
    this.hits=[];
    if(s.replay){
      const tape=s.replay;
      this.slab(14,16,174,42);
      this.text('FINISH REPLAY',32,38,17,yellow);
      this.button('BACK',W-127,16,113,42,back,true);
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
        const scale=Math.min(W/380,H/360,1.3);
        c.save();c.translate(W/2,H/2);c.scale(scale,scale);
        this.text('PAUSED',0,-105,45,'white','center',300,true);
        ['RESUME','RESTART','QUIT TO MENU'].forEach((label,i)=>this.button(label,-150,-57+58*i,300,50,()=>{s.pauseSel=i;next()},s.pauseSel===i));
        c.restore();
      }else if(s.mode!=='demo'){
        const n=Math.min(42,W*.08,H*.12);
        if(!s.flyby)this.button('II',W/2-n*.62,H-n-8,n*1.24,n,()=>action('pause'));
      }
    }else this.menu(s,W,H);
    if(game.toastT>0){
      this.slab(W/2-145,H-53,290,36,ink);
      this.text(game.toastText,W/2,H-34,16,yellow,'center',268);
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
    const scale=Math.min(W/(full?620:tall?435:920),H/(tall&&!full?1010:690),1.7);
    const x=centered||tall?W/2:Math.max(24,W*.065)+185*scale;
    const y=tall&&!full && !centered?H-345*scale:H*.5;
    c.save();c.translate(x,y);c.scale(scale,scale);
    const start=-190;
    const txt=(l,yy,size=22,color='white')=>this.text(l,0,yy,size,color,'center',full?560:380,true);
    const heading=label=>{
      this.slab(-180,-249,55,7,yellow);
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
      this.text('RETRO KART',0,-2,58,'white','left',368,true);
      this.text('GP',-2,64,100,yellow,'left',160,true);
      this.slab(163,31,115,64,'#f64732');
      this.text('3D',219,66,56,'white','center',100,true);
      this.text('WORLD TOUR',164,117,20,'white','left',181,true);
      c.restore();
      MENU_ITEMS.forEach((l,i)=>this.button(l,start+(i===0?10:0),(tall?-136:-81)+i*68,345,57,()=>choose(i),s.sel===i));
    }else if(s instanceof ModeSelectScene){
      heading('RACE MODE');
      s.modes.forEach((id,i)=>this.button(MODES[id].name,start,-139+i*78,380,65,()=>choose(i),s.sel===i));
    }else if(s instanceof SelectScene){
      const r=RACERS[s.sel],paint=game.prefs.paint[r.id]||0;
      heading(s.mode==='vs'?(s.first?'PLAYER 2':'PLAYER 1'):'GARAGE');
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
      go(s.mode==='vs'&&!s.first?'PLAYER 2':'CIRCUITS',177);
    }else if(s instanceof TrackSelectScene || s.page==='map'){
      const cup=s.page==='map',tr=cup?game.cup.next:TRACKS[s.sel];
      heading(cup?'ROUND '+(game.cup.round+1)+' / '+TRACKS.length:'CIRCUIT '+(s.sel+1)+' / '+TRACKS.length);
      this.map(tr.id,0,-48,210);
      if(cup)txt(tr.name,96,30,yellow);
      else pair(tr.name,69,'left','right');
      if(s.mode==='tt'){
        const book=game.bookFor(tr.id);
        this.button('GHOST',start,140,380,42,()=>action('ghost'),false,book.mode);
      }else txt(game.prefs.laps+' LAP'+(game.prefs.laps===1?'':'S')+'    /    '+game.prefs.difficulty,160,18,aqua);
      go('START RACE',194);
    }else if(s instanceof OptionsScene){
      heading('OPTIONS');
      s.rows().forEach((r,i)=>this.button(r.label,start,-167+i*43,380,39,()=>choose(i),s.sel===i,r.value));
    }else if(s instanceof ControlsScene){
      txt('CONTROLS',-275,38,yellow);
      CONTROL_ROWS.forEach(([key,desc],i)=>{
        this.text(key,-278,-231+i*24,16,aqua);
        this.text(desc,-65,-231+i*24,16);
      });
      txt('Time Trial: G  /  Copy or paste ghost on circuit select',235,17);
    }else if(s instanceof CreditsScene){
      heading('CREDITS');txt('RETRO KART GP 3D',-80,30,yellow);
      txt('BIG B',-25,25);txt('Original cars, circuits and music',38,18);
      txt('3D graphics powered by Three.js',76,18,aqua);
    }else if(s instanceof CareerScene){
      const stats=game.career.stats;
      txt('CAREER',-240,44,yellow);
      txt(stats.races+' races      '+stats.wins+' wins      '+stats.laps+' laps      '+stats.cups+' cups',-163);
      txt(stats.medals[0]+' gold     '+stats.medals[1]+' silver     '+stats.medals[2]+' bronze',-116,21,aqua);
      ['CIRCUIT','RACE','TRIAL'].forEach((v,i)=>this.text(v,[-270,-10,144][i],-63,18,yellow));
      TRACKS.forEach((tr,i)=>{
        this.text(tr.name,-270,-20+i*41,20,'white','left',238);
        ['-race','-tt'].forEach((k,j)=>this.text(formatTime(stats.records[tr.id+k]?.time),j?144:-10,-20+i*41,22));
      });
    }else if(s.page==='podium'){
      txt('GRAND PRIX',-265,43,yellow);txt(game.cup.rows[0].racer.name+' WINS',-213,29);
      txt(game.cup.rows.findIndex(r=>r.isPlayer)+1+' / 4    YOUR RESULT',119,20);
      go('MAIN MENU',165);this.button('NEW CUP',start,226,380,44,()=>action('recover'));
    }else{
      const drivers=s.standings||game.cup.rows;
      txt(s.standings?'RACE RESULTS':'CUP STANDINGS',-247,41,yellow);
      txt(game.track.name,-191,21,aqua);
      drivers.forEach((d,i)=>{
        c.save();
        if(!game.prefs.reducedMotion){
          const reveal=clamp((s.t-i*.07)*5,0,1);
          c.translate(-80*(1-reveal)**2,0);
          c.globalAlpha=reveal;
        }
        const y=-141+i*57;
        this.slab(-270,y,540,49,d.isPlayer?'#204c78':panel);
        this.text(place[i],-243,y+26,24,yellow,'left',76,true);
        this.text(d.racer.name+(d.playerNo?'   P'+d.playerNo:''),-156,y+26,22);
        const time=(d.estimated?'EST  ':'')+formatTime(d.time);
        this.text(s.standings?time:'+'+d.gain+'    '+d.points+' PTS',243,y+26,21,aqua,'right');
        c.restore();
      });
      if(s.mode==='tt'){
        const d=drivers[0];
        d.lapTimes.forEach((t,i)=>txt('LAP '+(i+1)+'      '+formatTime(t),-63+i*28,19));
        txt((d.newBest?'NEW BEST   ':'BEST   ')+formatTime(d.bestLap),91,22,yellow);
      }
      if(s.standings)this.button('REMATCH',start,143,380,48,()=>action('recover'));
      if(s.tape?.duration)this.button('FINISH REPLAY',34,274,228,38,()=>action('replay'));
      go();
    }
    if(!(s instanceof MenuScene || s instanceof OptionsScene) && s.page!=='podium'){
      const left=full?-269:-185;
      this.button('BACK',left,274,135,38,back);
    }
    c.restore();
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
    for(const k of karts){
      c.beginPath();c.arc(px(k.x),py(k.y),k.isPlayer?6:4,0,7);
      c.fillStyle=k.racer.uiColor;c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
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
      this.text('WORLD TOUR    /    '+s.game.sky,26,46,17,'white','left',w-52,true);
      const width=Math.min(w-130,400);
      this.slab(0,h-104,width,82);
      this.text(s.track.name,29,h-62,35,yellow,'left',width-60,true);
      this.button('SKIP',w-118,h-91,100,44,next,true);
      return;
    }
    this.slab(12,14,144,62);
    if(s.mode==='tt')this.text('TRIAL',84,47,31,yellow,'center',108,true);
    else{
      this.text(place[s.positionOf(k)],29,47,39,yellow,'left',75,true);
      this.text(s.split?'P'+v.number:s.mode==='cup'?'R'+(s.game.cup.round+1):'/4',123,48,18,'white','center');
    }
    this.slab(w-170,14,157,60);
    this.text('LAP',w-148,46,17,aqua);
    this.text(Math.min(s.totalLaps,Math.max(k.lap,1))+' / '+s.totalLaps,w-37,46,26,'white','right',71,true);
    this.slab(w/2-71,16,142,42,panel);
    this.text(formatTime(k.finished?k.finishTime:s.raceTime),w/2,38,22,'white','center',122);
    if(s.mode==='tt'){
      this.slab(12,85,155,32);
      this.text('BEST   '+formatTime(s.ghost.book.best?s.ghost.book.best.ticks/60:null),22,101,16,'white','left',132);
      const delta=s.ghost.delta;
      if(delta!=null)this.text((delta>=0?'+':'')+delta.toFixed(2),22,129,22,delta>0?'#ff9177':aqua);
    }else{
      this.slab(15,85,118,32);
      const item=k.itemRoll>0?['TURBO','OIL','SHIELD','PUCK'][Math.floor(s.time*15)%4]:k.item?.toUpperCase();
      this.text(item||(k.shield?'SHIELD':'ITEM'),73,102,16,k.item?yellow:aqua,'center');
    }
    if(v.lapPopupT>0)this.text(formatTime(k.lapTimes.at(-1)),w/2,68,19,yellow,'center');
    this.map(s.track.id,88,h-85,131,s.karts);
    const speed=Math.round(Math.hypot(k.vx,k.vy)*.62);
    this.slab(w-193,h-98,174,75);
    this.text(speed,w-83,h-59,47,'white','right',91,true);
    this.text(k.speed<-1?'REV':'KM/H',w-73,h-48,14,aqua);
    for(let j=0;j<20;j++)this.slab(w-173+j*7,h-90,5,8,speed>j*10?(j<15?aqua:yellow):'#45547b');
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
    let msg=k.finished?'FINISH':k.wrongWayT>1.2?'WRONG WAY':v.messageT>0?v.message:'';
    if(s.phase==='countdown')msg=String(clamp(Math.ceil(s.countdownT),1,3));
    if(msg)this.text(msg,w/2,h*.31,54,yellow,'center',340,true);
    if(s.mode==='demo')this.button('MENU',w/2-65,h-70,130,45,next,true);
  }
}
