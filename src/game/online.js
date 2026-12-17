import {RaceScene,CAMERA_MODES} from './race.js';
import {input} from '../engine/input.js';
import {audio} from '../engine/audio.js';
import {angleLerp,clamp} from '../engine/math.js';
import {RACERS} from './data.js';
import {buildTrack} from './track.js';

export function readInvite(hash){
  const q=new URLSearchParams(hash.slice(1)),id=q.get('race'),host=q.get('host');
  return /^[a-f0-9]{24}$/.test(id)&&RACERS.some(r=>r.id===host)?{id,host}:null;
}

export class OnlineRoom {
  constructor(game,driver,invite){
    this.game=game;
    this.driver=driver;
    this.invite=invite;
    this.t=0;
    this.sel=0;
  }
  connect(){
    const game=this.game,{engine,laps,mirror}=game.prefs;
    const url=new URL('/race',location.href);
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    const socket=this.socket=new WebSocket(url);
    socket.onopen=()=>this.send(this.invite?
      {type:'join',id:this.invite.id,driver:this.driver}:
      {type:'host',driver:this.driver,track:game.track.id,engine,laps,mirror});
    socket.onclose=()=>this.fail('Connection lost');
    socket.onmessage=event=>{
      if(this.closed)return;
      const data=JSON.parse(event.data);
      if(data.type==='error')this.fail(data.message);
      if(data.type==='lobby'){
        const first=!this.state;
        if(this.state?.drivers.length!==data.drivers.length)this.sel=0;
        this.state=data;
        if(first){
          const {track,mirror}=data.config;
          this.previous={track:game.track,sky:game.sky,weather:game.weather};
          if(game.track.id!==track||game.track.mirror!==mirror){
            game.track=buildTrack(track,mirror);
            game.track.recordKey='online-'+track+'-'+Number(mirror);
          }
          game.weather=game.track.weather;game.sky=game.track.sky;
        }
        if(game.scene!==this){
          this.sel=0;
          game.setScene(this);
          audio.playMusic('title');
        }
      }
      if(data.type==='start'){
        const race=new OnlineRace(game,this);
        game.setScene(race);
      }
      if(data.type==='frame' && game.scene.room===this)game.scene.receive(data);
    };
  }
  send(data){
    if(this.socket.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(data));
  }
  fail(reason){
    if(this.closed)return;
    this.exit();
    this.game.toast(reason);
  }
  exit(){
    this.closed=true;
    this.socket?.close();
    if(this.previous)Object.assign(this.game,this.previous);
    this.game.quitToMenu();
  }
  async copy(){
    const {id,drivers}=this.state;
    const url=new URL('/',location.href);
    url.hash=new URLSearchParams({race:id,host:drivers[0]});
    try{
      await navigator.clipboard.writeText(url.href);
      this.game.toast('INVITE LINK COPIED');
    }catch{
      window.prompt('Share this race link',url.href);
    }
  }
  get actions(){
    const s=this.state;
    if(!s)return ['LEAVE'];
    const actions=[s.ready[s.seat]?'CANCEL READY':s.times?'REMATCH':'READY'];
    if(!s.seat && s.drivers.length===1)actions.unshift('COPY INVITE');
    actions.push('LEAVE');
    return actions;
  }
  choose(label){
    if(label==='COPY INVITE')return this.copy();
    if(label==='LEAVE')return this.exit();
    this.send({type:'ready',ready:!this.state.ready[this.state.seat]});
  }
  update(dt){
    this.t+=dt;
    const actions=this.actions;
    const delta=Number(input.justPressed('down'))-Number(input.justPressed('up'));
    this.sel=(this.sel+delta+actions.length)%actions.length;
    if(input.justPressed('back'))this.exit();
    else if(input.justPressed('start'))this.choose(actions[this.sel]);
  }
}

const smooth=['x','y','z','zOff','speed','steering','heave','roll','pitch','distance'];
class OnlineRace extends RaceScene {
  constructor(game,room){
    const {drivers}=room.state;
    super(game,{mode:'vs',racerId:drivers[0],secondId:drivers[1]});
    this.room=room;
  }
  enter(){
    super.enter();
    this.karts.length=2;
    this.ai.clear();
    this.split=false;
    this.mode='online';
    this.flyby=0;
    this.pauseItems=['RESUME','LEAVE RACE'];
    this.totalLaps=this.room.state.config.laps;
    if(this.room.state.seat){
      this.karts.reverse();this.views.reverse();
    }
    this.player=this.karts[0];
    this.karts[1].isPlayer=false;
    this.views.length=1;
    this.views[0].number=1;
    this.sinceSend=0;
    this.arrival=performance.now();
  }
  positionOf(k){return k.place??super.positionOf(k)}
  receive(data){
    const seat=this.room.state.seat;
    if(seat)data.cars.reverse();
    this.before=this.frame;
    this.frame=data;
    this.arrival=performance.now();
    const t=this.track;
    t.stage=data.stage;t.changedAt=data.changed;
    this.broken=data.broken;this.grace=data.grace;
    this.oils=data.oils;this.pucks=data.pucks;
    if(!t.skyway)this.obstacles=data.obstacles;
    t.itemBoxes.forEach((b,i)=>b.respawn=data.boxes[i]);
    if(this.phase==='countdown'&&data.count<=0){
      this.phase='racing';
      audio.sfx('go');audio.playMusic(t.id==='sunset'?'race':t.id);
      this.showMessage(this.views[0],'GO!', '#3de05a',.9);
    }else if(data.count>0 && Math.ceil(data.count)<Math.ceil(this.countdownT))audio.sfx('count');
    this.countdownT=data.count;
    this.raceTime=data.clock;
    data.cars.forEach((state,i)=>{
      const k=this.karts[i],done=k.finished;
      Object.assign(k,state,{branch:t.shortcuts[state.path],crests:new Set(state.crests),collected:new Set(state.collected)});
      if(!done && k.finished)audio.sfx('finish');
      if(!i && (state.events.includes('respawn')||state.events.includes('fall')))this.views[0].cam.angle=k.heading;
      this.handleKartEvents(k);
    });
  }
  update(dt){
    const elapsed=(performance.now()-this.arrival)/1000;
    if(elapsed>12)return this.room.fail('Connection lost');
    if(input.justPressed('pause')||input.justPressed('back')){
      this.paused=!this.paused;
      this.pauseSel=0;
    }else if(this.paused){
      if(input.justPressed('up')||input.justPressed('down'))this.pauseSel=1-this.pauseSel;
      if(input.justPressed('start')){
        if(this.pauseSel)return this.room.exit();
        this.paused=false;
      }
    }
    const v=this.views[0];
    if(!this.paused){
      if(input.justPressed('rear'))v.rear=!v.rear;
      if(input.justPressed('mirrorView'))v.hideMirror=!v.hideMirror;
      if(input.justPressed('camera'))v.camMode=(v.camMode+1)%CAMERA_MODES.length;
    }
    const ctl=this.paused||document.hidden?{steer:0,throttle:0,brake:0}:input.drive();
    this.sinceSend+=dt;
    if(this.sinceSend>=1/30||ctl.jump||ctl.useItem||ctl.driftPressed||ctl.recover){
      this.sinceSend=0;
      this.room.send({type:'drive',...ctl});
    }
    if(!this.frame)return;
    // Buffer a single 20 Hz frame. Never blend across respawns or warp jumps.
    const blend=clamp(elapsed*20,0,1);
    this.time=this.frame.time;
    if(this.before){
      this.time=this.before.time+(this.time-this.before.time)*blend;
      this.karts.forEach((k,i)=>{
        const a=this.before.cars[i],b=this.frame.cars[i];
        if(Math.hypot(a.x-b.x,a.y-b.y)>55)return;
        for(const key of smooth)k[key]=a[key]+(b[key]-a[key])*blend;
        k.heading=angleLerp(a.heading,b.heading,blend);
      });
    }
    this.track.moveBridge(this.time);
    v.gas=ctl.throttle>.45;
    v.messageT-=dt;v.lapPopupT-=dt;
    this.wallSfxT-=dt;
    this.updateCamera(v,dt);
    this.updateParticles(dt);
    const k=this.player;
    audio.engineUpdate(this.paused?0:k.rev,this.paused?{}:{
      listener:k,rivals:[this.karts[1]],stands:this.stands,tunnel:v.tunnelT,
      boost:k.boostT>0,drift:!!k.drift,setting:this.track.id,finalLap:k.lap===this.totalLaps,rain:this.weather==='RAIN'
    });
  }
}
