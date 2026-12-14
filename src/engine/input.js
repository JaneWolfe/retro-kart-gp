// Keyboard input mapped to game actions.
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
    this.stick = this.gas = this.stop = 0;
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
    const key = action => this.down.has(prefix + action) || (!second && this.gpDown.has('pad' + action));
    return {
      throttle: this.isDown(prefix + 'up') || (!second && this.isDown('accel')) ? 1 : second ? 0 : this.gas,
      brake: this.isDown(prefix + 'down') || (!second && this.isDown('brake')) ? 1 : second ? 0 : this.stop,
      steer: Number(key('right')) - Number(key('left')) || (second ? 0 : this.stick),
      drift: this.isDown(prefix + 'drift'),
      driftPressed: this.justPressed(prefix + 'drift'),
      glide: this.isDown(prefix+'jump') || this.isDown(second?'ghost':'replay'),
      jump: this.justPressed(prefix + 'jump') || this.justPressed(second?'ghost':'replay'),
      useItem: this.justPressed(prefix + 'item'),
      recover: this.justPressed(prefix + 'recover'),
    };
  }

  // Call once per update step, before scenes read input
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp = null;
    for (const p of pads) { if (p && p.connected) { gp = p; break; } }
    this.gamepadConnected = !!gp;
    const next = new Set();
    this.stick = this.gas = this.stop = 0;
    if (gp) {
      const b = (i) => !!gp.buttons[i]?.pressed;
      const ax = gp.axes[0] || 0;
      this.stick = Math.sign(ax) * Math.pow(Math.max(0, (Math.abs(ax) - 0.12) / 0.88), 1.35);
      if (b(14)) next.add('padleft');
      if (b(15)) next.add('padright');
      if (ax < -GP_DEADZONE || b(14)) next.add('left');
      if (ax > GP_DEADZONE || b(15)) next.add('right');
      if (b(12)) next.add('up');
      if (b(13)) next.add('down');
      if (b(0)) { next.add('start'); next.add('accel'); }
      if (b(1)) next.add('brake'); // brake only — 'back' would pause mid-race
      if (b(2)) next.add('item');
      if (b(3)) next.add('rear');
      if (b(5)) next.add('jump');
      if (b(4)) next.add('drift');
      this.stop = gp.buttons[6]?.value ?? Number(b(6));
      this.gas = gp.buttons[7]?.value ?? Number(b(7));
      if (b(10)) next.add('recover');
      if (b(11)) next.add('camera');
      if (b(8)) next.add('back');  // select button backs out of menus
      if (b(9)) next.add('pause');
    }
    for (const a of next) {
      if (!this.gpDown.has(a)) this.pressed.add(a);
    }
    this.gpDown = next;
  }

  endFrame() {
    this.pressed.clear();
    this.anyPressed = false;
  }
}

export const input = new Input();
