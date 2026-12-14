// Mode-7 style floor renderer: per-scanline affine sampling of the 4096x4096
// ground texture into an ImageData buffer. The texture wraps, so driving off
// the map shows tiled grass.

export const CAMERA_MODES = [
  { name: 'NEAR', back: 130, height: 38 },
  { name: 'FAR', back: 165, height: 52 },
  { name: 'HIGH', back: 200, height: 70 },
];

export class Mode7 {
  constructor(textureCanvas) {
    // texture must be square with a power-of-two size (the sampler wraps
    // coordinates with a bitmask)
    const size = textureCanvas.width;
    this.texMask = size - 1;
    this.texShift = Math.log2(size);
    const g = textureCanvas.getContext('2d');
    this.tex = new Uint32Array(
      g.getImageData(0, 0, size, size).data.buffer
    );
    // Two small filtered copies soften far-road aliasing without filtering
    // nearby asphalt or allocating a full mip chain for the 4096px track.
    this.levels = [this.tex];
    for (const factor of [4, 16]) {
      const c = document.createElement('canvas');
      c.width = c.height = size / factor;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(textureCanvas, 0, 0, c.width, c.height);
      this.levels.push(new Uint32Array(ctx.getImageData(0, 0, c.width, c.height).data.buffer));
    }
    this.w = 0;
  }

  setViewport(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    this.horizonY = Math.round(h * 0.4);
    this.floorH = h - this.horizonY;
    this.img = new ImageData(w, this.floorH);
    this.buf = new Uint32Array(this.img.data.buffer);
    // Bound vertical framing for stacked and side-by-side split screens.
    this.focal = Math.min(h * 1.54, Math.max(h * 0.9, w * Math.sqrt(3) / 2));
    // distance fog, rebuilt per size
    this._fog = null;
  }

  // cam: {x, y, angle, height}
  render(ctx, cam) {
    const { w, floorH, focal, buf, texMask, texShift } = this;
    const cosA = Math.cos(cam.angle), sinA = Math.sin(cam.angle);
    const halfW = w / 2;
    let o = 0;
    for (let sy = 0; sy < floorH; sy++) {
      const d = (cam.height * focal) / (sy + 0.5);
      const level = d > 950 ? 2 : d > 400 ? 1 : 0;
      const tex = this.levels[level];
      const shift = texShift - 2 * level, mask = texMask >> (2 * level);
      const scale = 1 / (1 << (level * 2));
      const step = d / focal * scale;
      const stepX = -sinA * step;
      const stepY = cosA * step;
      let wx = (cam.x + cosA * d) * scale - stepX * (halfW - 0.5);
      let wy = (cam.y + sinA * d) * scale - stepY * (halfW - 0.5);
      for (let sx = 0; sx < w; sx++) {
        buf[o++] = tex[((wy & mask) << shift) | (wx & mask)];
        wx += stepX;
        wy += stepY;
      }
    }
    ctx.putImageData(this.img, 0, this.horizonY);
    // distance fog: darken toward the horizon
    if (!this._fog) {
      const fog = ctx.createLinearGradient(0, this.horizonY, 0, this.horizonY + floorH * 0.45);
      fog.addColorStop(0, 'rgba(48,26,64,1)');
      fog.addColorStop(0.18, 'rgba(70,35,66,0.44)');
      fog.addColorStop(1, 'rgba(30,16,48,0)');
      this._fog = fog;
    }
    ctx.fillStyle = this._fog;
    ctx.fillRect(0, this.horizonY, w, floorH * 0.45);
  }

  // Project a world point to screen. Returns null when behind the camera.
  project(cam, wx, wy) {
    const cosA = Math.cos(cam.angle), sinA = Math.sin(cam.angle);
    const dx = wx - cam.x, dy = wy - cam.y;
    const depth = dx * cosA + dy * sinA;
    if (depth < 6) return null;
    const lateral = -dx * sinA + dy * cosA;
    return {
      x: this.w / 2 + (lateral * this.focal) / depth,
      y: this.horizonY + ((cam.height - (this.elevationAt?.(wx, wy) || 0)) * this.focal) / depth,
      scale: this.focal / depth,
      depth,
    };
  }
}

// Pre-rendered wrapping sky panorama (sunset gradient, sun, hills, clouds).
export function buildSkyPanorama(w, skyH, rng, sky = 'DUSK', id = 'sunset') {
  const panW = w * 6; // 60° hfov -> panorama is 6 screens wide
  const c = document.createElement('canvas');
  c.width = panW;
  c.height = skyH;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, skyH);
  const night = sky === 'NIGHT', day = sky === 'DAY';
  const colors = night ? ['#040a22','#111740','#393376','#cf4da0']
    : day ? ['#136fb1','#5ab8ef','#a1e2fc','#ffefe1']
    : ['#1a1040','#5a2a6e','#c2566e','#f0925a'];
  [0,0.45,0.8,1].forEach((stop,i) => grad.addColorStop(stop,colors[i]));
  g.fillStyle = grad;
  g.fillRect(0, 0, panW, skyH);
  // sun
  const sunX = panW * 0.25, sunY = skyH * (night || day ? 0.32 : 0.72);
  if (night) {
    g.fillStyle = '#c3ddff';
    for (let i=0; i<350; i++) g.fillRect(rng()*panW|0,rng()*skyH*0.7|0,1,1);
  }
  for (let r = 26; r >= 12; r -= 7) {
    g.fillStyle = r > 12 ? 'rgba(255,226,180,0.16)' : night ? '#bcf2ff' : '#ffdc88';
    g.beginPath();
    g.arc(sunX, sunY, r, 0, Math.PI * 2);
    g.fill();
  }
  // clouds
  g.fillStyle = night ? '#413865' : day ? '#eefaff' : 'rgba(255,170,170,0.5)';
  for (let i = 0; i < 10; i++) {
    const cx = rng() * panW, cy = skyH * (0.2 + rng() * 0.4);
    const cw = 30 + rng() * 50;
    g.fillRect(cx, cy, cw, 4);
    g.fillRect(cx + 8, cy - 3, cw * 0.6, 3);
  }
  // two hill silhouettes (frequencies chosen so the panorama tiles seamlessly)
  const hills = (base, amp1, amp2, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, skyH);
    const k1 = (Math.PI * 2 * 3) / panW, k2 = (Math.PI * 2 * 7) / panW;
    for (let x = 0; x <= panW; x += 4) {
      g.lineTo(x, base - Math.sin(x * k1) * amp1 - Math.sin(x * k2 + 1.3) * amp2);
    }
    g.lineTo(panW, skyH);
    g.closePath();
    g.fill();
  };
  hills(skyH * 0.78, 11, 5, day ? '#799fca' : '#3a2050');
  if (id === 'powder') {
    for (let x = 0; x < panW + 50; x += 68) {
      const y = 12 + Math.floor(rng() * 30);
      for (let j=y;j<skyH;j++) {
        g.fillStyle = j < y+19 ? '#e8f8ff' : '#6689ac';
        g.fillRect(x-(j-y),j,j-y+1,1);
        g.fillStyle = j < y+13 ? '#aecbe3' : '#415a82';
        g.fillRect(x,j,j-y,1);
      }
    }
  } else if (id === 'neon') {
    for (let x=0;x<panW;x+=14) {
      const y = 28 + Math.floor(rng() * 46);
      g.fillStyle = '#131b39'; g.fillRect(x,y,14,skyH-y);
      g.fillStyle = x%3 ? '#59c7f1' : '#ff7ab7';
      for (let j=y+4;j<skyH;j+=4) if(rng()<0.7) g.fillRect(x+3,j,7,1);
    }
  }
  hills(skyH * 0.9, 8, 4, day ? '#47688b' : '#2a1840');
  // haze line at the horizon
  g.fillStyle = 'rgba(255,180,130,0.35)';
  g.fillRect(0, skyH - 2, panW, 2);
  return c;
}

export function drawSky(ctx, panorama, angle, w, height = panorama.height, focal = w * Math.sqrt(3) / 2) {
  const panW = panorama.width;
  // Anchor the sky to the view direction across both split-screen FOVs.
  const span = Math.round(panW * Math.atan(w / (2 * focal)) / Math.PI);
  const center = (angle / (Math.PI * 2) + 1 / 12) * panW;
  const off = ((Math.round(center - span / 2) % panW) + panW) % panW;
  const first = Math.min(panW - off, span);
  const width = Math.round(w * first / span);
  ctx.drawImage(panorama, off, 0, first, panorama.height, 0, 0, width, height);
  if (first < span) {
    ctx.drawImage(panorama, 0, 0, span - first, panorama.height, width, 0, w - width, height);
  }
}
