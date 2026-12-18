import {icons} from '../../vendor/lucide/controls.js';
import {clamp} from './math.js';

export function response(distance,deadZone=.075){
  return Math.sign(distance)*clamp((Math.abs(distance)-deadZone)/(1-deadZone),0,1);
}

// Project gravity onto the screen's horizontal axis in either landscape orientation.
export function bank(beta,gamma,angle){
  const rad=Math.PI/180;
  const x=Math.cos(beta*rad)*Math.sin(gamma*rad)*Math.cos(angle*rad)
    +Math.sin(beta*rad)*Math.sin(angle*rad);
  return Math.asin(clamp(x,-1,1))/rad;
}

export class TouchInput {
  constructor(){
    this.held=new Map();
    this.pressed=new Set();
    this.reset();
  }
  reset(){
    this.held.clear();
    this.pressed.clear();
    this.stick=0;
    this.tilt=0;
    this.center=null;
  }
  hold(id,key){
    if(this.held.has(key))return;
    this.held.set(key,id);
    this.pressed.add(key);
  }
  release(id,key){
    if(this.held.get(key)!==id)return;
    this.held.delete(key);
    if(key==='stick')this.stick=0;
  }
  get steering(){return this.held.has('stick')?this.stick:this.tilt}
  apply(ctl){
    const held=key=>this.held.has(key);
    ctl.brake=held('brake')?1:ctl.brake;
    ctl.throttle=ctl.brake?0:1;
    ctl.steer=this.steering;
    ctl.drift ||= held('drift');
    ctl.driftPressed ||= this.pressed.has('drift');
    ctl.jump ||= this.pressed.has('jump');
    ctl.glide ||= held('jump');
    ctl.useItem ||= this.pressed.has('item');
    ctl.recover ||= this.pressed.has('recover');
  }
}

export class TouchDeck extends TouchInput {
  constructor(game,input){
    super();
    this.game=game;
    input.touch=this;
    this.enabled=matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints>0 && !matchMedia('(any-hover:hover)').matches);
    this.driving=this.enabled;
    this.active=false;
    const root=this.root=document.createElement('div');
    root.id='deck';
    root.hidden=true;
    document.body.append(root);
    this.buttons={};
    const make=(key,name,icon,label='')=>{
      const b=document.createElement('button');
      b.type='button';
      b.dataset.pad=key;
      b.title=name;
      b.setAttribute('aria-label',name);
      b.innerHTML=icons[icon]+'<span>'+label+'</span>';
      root.append(b);
      this.buttons[key]=b;
      return b;
    };
    const stick=make('stick','Steer','MoveHorizontal');
    stick.innerHTML=icons.ChevronLeft+'<b>'+icons.MoveHorizontal+'</b>'+icons.ChevronRight;
    make('brake','Brake / reverse','ChevronsDown','Brake');
    make('drift','Drift','Wind','Drift');
    make('jump','Jump / trick / glide','ArrowUpFromLine','Jump');
    make('item','Use item','Bomb','Item');
    make('recover','Return to track','RotateCcw');
    make('rear','Rear view','Eye').setAttribute('aria-pressed','false');
    make('tilt','Tilt steering','Smartphone').setAttribute('aria-pressed','false');
    make('pause','Pause menu','Pause');

    window.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch')this.enabled=this.driving=true;
    },true);
    root.addEventListener('contextmenu',e=>e.preventDefault());
    // Mobile Safari requires motion permission to be requested from a user gesture.
    this.buttons.tilt.addEventListener('click',()=>this.toggleTilt());
    root.addEventListener('pointerdown',e=>{
      const b=e.target.closest('button');
      if(!b || e.button!==0)return;
      const key=b.dataset.pad;
      if(key==='tilt')return;
      e.preventDefault();
      if(key==='pause'||key==='rear'){input.pressed.add(key);return}
      if(this.held.has(key))return;
      b.setPointerCapture(e.pointerId);
      this.hold(e.pointerId,key);
      b.classList.add('held');
      if(key==='stick')this.move(e);
    });
    root.addEventListener('pointermove',e=>this.move(e));
    const release=e=>{
      const b=e.target.closest('button');
      if(!b || this.held.get(b.dataset.pad)!==e.pointerId)return;
      this.release(e.pointerId,b.dataset.pad);
      b.classList.remove('held');
      this.drawStick();
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,release);
    for(const type of ['blur','pagehide','orientationchange','resize'])window.addEventListener(type,()=>{
      this.bounds=null;
      this.clearTouches();
    });
    document.addEventListener('visibilitychange',()=>this.clearTouches());
    this.orientation=e=>{
      if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma)||!this.active||document.hidden)return;
      const angle=screen.orientation?.angle??window.orientation??0;
      const value=bank(e.beta,e.gamma,angle);
      if(this.angle!==angle||this.center===null){
        this.angle=angle;
        this.center=value;
        this.tilt=0;
      }
      clearTimeout(this.timeout);
      this.tilt+=.35*(response((value-this.center)/24,.1)-this.tilt);
      this.drawStick();
    };
  }
  move(e){
    if(this.held.get('stick')!==e.pointerId)return;
    const box=this.buttons.stick.getBoundingClientRect();
    this.stick=response((e.clientX-box.left-box.width/2)/(box.width*.34));
    this.drawStick();
  }
  drawStick(){
    this.buttons.stick.style.setProperty('--shift',this.steering*76+'%');
  }
  clearTouches(){
    this.reset();
    for(const b of Object.values(this.buttons))b.classList.remove('held');
    this.drawStick();
  }
  disableTilt(){
    clearTimeout(this.timeout);
    window.removeEventListener('deviceorientation',this.orientation);
    this.tilting=false;
    this.tilt=0;
    this.center=null;
    this.drawStick();
    this.buttons.tilt.setAttribute('aria-pressed','false');
  }
  async toggleTilt(){
    if(this.tilting){this.disableTilt();return}
    const api=window.DeviceOrientationEvent;
    try{
      if(!api || (api.requestPermission && await api.requestPermission()!=='granted'))throw Error();
      if(this.root.hidden)return;
      this.tilting=true;
      this.buttons.tilt.setAttribute('aria-pressed','true');
      window.addEventListener('deviceorientation',this.orientation);
      this.timeout=setTimeout(()=>{
        this.disableTilt();
        this.game.toast('NO MOTION DATA');
      },2500);
    }catch{
      this.game.toast('TILT UNAVAILABLE');
    }
  }
  sync(race){
    this.active=this.driving && !!race && !race.split && !race.paused && !race.flyby &&
      !race.player.finished && race.mode!=='demo' && !document.hidden;
    if(!this.active){
      if(!this.root.hidden){
        this.root.hidden=true;
        this.clearTouches();
      }
      if(this.tilting && (!race || !this.driving || race.player.finished))this.disableTilt();
      return;
    }
    if(this.root.hidden)this.root.hidden=false;
    if(this.bounds!==innerWidth+'x'+innerHeight){
      this.bounds=innerWidth+'x'+innerHeight;
      this.rect=this.root.getBoundingClientRect();
    }
    if(this.buttons.item.hidden===race.itemsEnabled)this.buttons.item.hidden=!race.itemsEnabled;
    const rear=String(race.views[0].rear);
    if(this.buttons.rear.getAttribute('aria-pressed')!==rear)this.buttons.rear.setAttribute('aria-pressed',rear);
    const k=race.player;
    this.buttons.item.classList.toggle('loaded',!!k.item);
    const jump=this.buttons.jump.lastElementChild;
    const label=k.gliding?'Glide':k.airborne?'Trick':'Jump';
    if(jump.textContent!==label)jump.textContent=label;
  }
}
