import {N_SAMPLES} from './track.js';

// One lap per challenge. Progress gates count once even after reversing,
// using projected race distance so a legitimate shortcut is never penalised.
export class Challenge {
  constructor(r){
    this.mode=r.mode;
    this.lives=3;
    this.points=this.gates=0;
    this.damageT=0;
    this.left=r.karts.length;
    this.split=r.track.length/(8*187*r.player.engine);
    this.remaining=this.split+5;
    this.recordKey=r.track.recordKey+'-'+r.mode;
  }
  get status(){
    if(this.mode==='sprint')return this.gates+' / 8    '+Math.ceil(this.remaining)+'s';
    if(this.mode==='survival')return 'LIVES    '+this.lives+' / 3';
    if(this.mode==='stunt')return this.points+' PTS';
    return this.left+' LEFT';
  }
  update(r,dt){
    if(this.result)return;
    const k=r.player;
    const progress=Math.max(0,k.totalProgress/N_SAMPLES-1);
    const msg=(title,color='#ffda53')=>r.showMessage(r.views[0],title,color,1.1);
    if(this.mode==='knockout'){
      const running=r.karts.filter(o=>!o.out);
      const lead=Math.max(...running.map(o=>o.totalProgress/N_SAMPLES-1));
      if(lead>=(this.gates+1)/r.karts.length && running.length>1){
        const removed=running.sort((a,b)=>r.positionOf(b)-r.positionOf(a))[0];
        removed.out=running.length;
        this.gates++;
        this.left--;
        if(removed===k)this.result='ELIMINATED';
        else{
          removed.finished=true;
          removed.vx=removed.vy=removed.speed=0;
          msg(removed.racer.name+' OUT');
          if(this.left===1)this.result='LAST CAR STANDING';
        }
      }
      this.value=this.gates-Number(!!k.out);
    }else if(this.mode==='stunt'){
      const before=this.points;
      for(const e of k.events){
        if(e==='trick_land')this.points+=(k.perfect?180:100)*k.combo;
        if(e==='ring')this.points+=250;
        if(e==='sky_cut')this.points+=400;
        if(e==='boost')this.points+=50;
      }
      if(this.points>before)msg('+'+(this.points-before)+' PTS');
      this.value=this.points;
      if(k.lap>1)this.result=this.points>=3500?'GOLD':this.points>=1800?'SILVER':this.points>=900?'BRONZE':'RUN COMPLETE';
    }else if(this.mode==='sprint'){
      this.remaining=Math.max(0,this.remaining-dt);
      if(!this.remaining)this.result='TIME UP';
      else if(progress>=(this.gates+1)/8){
        this.gates++;
        if(this.gates<8){
          this.remaining+=this.split;
          msg('GATE '+this.gates+'  +'+this.split.toFixed(1)+'s');
        }else this.result='SPRINT CLEAR';
      }
      this.value=Math.round(100*this.gates+this.remaining);
    }else{
      this.damageT=Math.max(0,this.damageT-dt);
      if(!this.damageT && k.events.some(e=>['fall','wall','hazard','spin'].includes(e))){
        this.lives--;this.damageT=1.7;
        if(!this.lives)this.result='OUT OF LIVES';
        else msg(this.lives+' LIVES LEFT','#ff734b');
      }
      this.value=Math.floor(progress*100)+this.lives*100;
      if(!this.result && k.lap>1)this.result='SURVIVED';
    }
    if(this.result){
      this.label=this.result+'    /    '+(k.out?'P'+k.out:this.status);
      this.failed=!!k.out||!this.lives||!this.remaining;
    }
  }
}
