// Keyboard, gamepad and mobile input share the same driving actions.
// up/down/left/right drive & navigate, drift=Space, item=X/RightShift,
// start=Enter, back=Esc, pause=P, recover=R, mute=M, fullscreen=F,
// camera=C, debug=Backquote.

const KEYMAP = {
  Digit1:'sector0', Digit2:'sector1', Digit3:'sector2', Digit4:'sector3',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'drift',
  KeyX: 'item',
  ShiftRight: 'item',
  Enter: 'start',
  Escape: 'back',
  KeyP: 'pause',
  KeyR: 'recover',
  KeyM: 'mute',
  KeyF: 'fullscreen',
  KeyC: 'camera',
  KeyG: 'ghost',
  KeyJ: 'mirrorView',
  KeyK: 'p2mirrorView',
  KeyT: 'tune',
  KeyB: 'rear',
  KeyN: 'p2rear',
  KeyH: 'photo',
  KeyL: 'fullReplay',
  KeyV: 'replay',
  KeyW: 'p2up',
  KeyS: 'p2down',
  KeyA: 'p2left',
  KeyD: 'p2right',
  ShiftLeft: 'p2drift',
  KeyQ: 'p2item',
  KeyE: 'p2recover',
  KeyZ: 'p2camera',
  Backquote: 'debug',
};

// Gamepad mapping (standard layout):
//   left stick X / dpad -> steer + menu nav, A -> select + gas, B -> back +
//   brake, X -> item, Y -> rear, LB -> drift, RB -> jump, RT/LT -> gas/brake, Start -> pause.
// 'accel'/'brake' are race-only aliases so A/B can also mean select/back
// in menus without scrolling them.
const GP_DEADZONE = 0.35;

class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.gpDown = new Set();      // actions currently held on the gamepad
    this.axes=[{},{}];
    this.repeat=new Map();
    this.gamepadConnected = false;
    this.anyPressed = false;
    this.onFirstInteraction = null; // used to unlock audio
    this._interacted = false;
  }

  init() {
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const action = KEYMAP[e.code];
      if (action) e.preventDefault();
      if (!this._interacted) {
        this._interacted = true;
        this.onFirstInteraction?.();
      }
      if (e.repeat) return;
      this.anyPressed = true;
      if (action) {
        if (this.touch) this.touch.driving = false;
        this.down.add(action);
        this.pressed.add(action);
      }
    });
    window.addEventListener('keyup', (e) => {
      const action = KEYMAP[e.code];
      if (action) this.down.delete(action);
    });
    // Clicks also count as the unlocking gesture (for audio autoplay policy)
    window.addEventListener('pointerdown', () => {
      if (!this._interacted) {
        this._interacted = true;
        this.onFirstInteraction?.();
      }
    });
    // Avoid stuck keys when the window loses focus
    window.addEventListener('blur', () => this.down.clear());
  }

  isDown(action) { return this.down.has(action) || this.gpDown.has(action); }
  justPressed(action) { return this.pressed.has(action); }

  drive(second = false) {
    const prefix = second ? 'p2' : '';
    const key = action => this.down.has(prefix + action) || this.gpDown.has(prefix+'pad'+action);
    const {gas=0,stop=0,stick=0}=this.axes[Number(second)];
    const controls = {
      throttle: this.isDown(prefix + 'up') || this.isDown(prefix+'accel') ? 1 : gas,
      brake: this.isDown(prefix + 'down') || this.isDown(prefix+'brake') ? 1 : stop,
      steer: Number(key('right')) - Number(key('left')) || stick,
      drift: this.isDown(prefix + 'drift'),
      driftPressed: this.justPressed(prefix + 'drift'),
      glide: this.isDown(prefix+'jump') || this.isDown(second?'ghost':'replay'),
      jump: this.justPressed(prefix + 'jump') || this.justPressed(second?'ghost':'replay'),
      useItem: this.justPressed(prefix + 'item'),
      recover: this.justPressed(prefix + 'recover'),
    };
    if (!second && this.touch?.driving && this.touch.active) this.touch.apply(controls);
    return controls;
  }

  // Call once per update step, before scenes read input
  pollGamepad(driving=true,split=false) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const active=Array.from(pads).filter(p=>p?.connected);
    this.gamepadConnected=!!active.length;
    const next = new Set();
    for(let i=0;i<2;i++){
      const axes=this.axes[i];
      axes.stick=axes.gas=axes.stop=0;
      const gp=active[i];
      if(!gp || (i&&driving&&!split))continue;
      const prefix=i&&driving?'p2':'';
      const add=key=>next.add(prefix+key);
      const b = (i) => !!gp.buttons[i]?.pressed;
      const ax = gp.axes[0] || 0;
      axes.stick = Math.sign(ax) * Math.pow(Math.max(0, (Math.abs(ax) - 0.12) / 0.88), 1.35);
      if (b(14)) add('padleft');
      if (b(15)) add('padright');
      if (ax < -GP_DEADZONE || b(14)) add('left');
      if (ax > GP_DEADZONE || b(15)) add('right');
      if (b(12)||!driving&&gp.axes[1]<-GP_DEADZONE) add('up');
      if (b(13)||!driving&&gp.axes[1]>GP_DEADZONE) add('down');
      if (b(0)) { next.add('start');add('accel'); }
      if (b(1)) {add('brake');if(!driving)next.add('back')}
      if (b(2)) {add('item');if(!driving){next.add('tune');next.add('ghost');next.add('photo')}}
      if (b(3)) add(driving?'rear':'fullReplay');
      if (b(5)) add(driving?'jump':'replay');
      if (b(4)) add('drift');
      axes.stop = gp.buttons[6]?.value ?? Number(b(6));
      axes.gas = gp.buttons[7]?.value ?? Number(b(7));
      if (b(10)) add('recover');
      if (b(11)) add('camera');
      if (b(8)) next.add('back');  // select button backs out of menus
      if (b(9)) next.add('pause');
    }
    for (const a of next) {
      if (!this.gpDown.has(a)) this.pressed.add(a);
    }
    for(const a of ['up','down','left','right']){
      const held=!driving && next.has(a)?(this.repeat.get(a)||0)+1:0;
      if(held>=24 && held%8===0)this.pressed.add(a);
      this.repeat.set(a,held);
    }
    if(!this._interacted && next.size && this.onFirstInteraction){
      this._interacted=true;this.onFirstInteraction();
    }
    if (this.touch && (next.size || Math.abs(this.axes[0].stick)>.35 || this.axes[0].gas>.1 || this.axes[0].stop>.1)) {
      this.touch.driving = false;
    }
    this.gpDown = next;
  }

  endFrame() {
    this.touch?.pressed.clear();
    this.pressed.clear();
    this.anyPressed = false;
  }
}

export const input = new Input();
