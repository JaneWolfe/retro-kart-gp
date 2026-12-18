import {createCanvas,Path2D} from '@napi-rs/canvas';

// A font-independent GP monogram shared by the home screen and browser tab.
export function gameIcon(size){
  const canvas=createCanvas(size,size);
  const c=canvas.getContext('2d');
  c.scale(size/512,size/512);
  c.fillStyle='#101a2b';
  c.fillRect(0,0,512,512);
  c.translate(256,256);
  c.transform(1,-.08,-.22,1,0,0);
  c.fillStyle='#ff5132';
  c.fillRect(-355,-144,338,34);
  c.fillRect(-215,110,534,31);
  c.fillStyle='#72f9ff';
  c.fillRect(-355,-164,257,9);
  c.fillRect(73,154,252,9);
  c.fillStyle='white';
  for(let i=0;i<8;i++)c.fillRect(3+i*17,-144+(i%2)*17,17,17);
  const g=new Path2D('M-16 -87 H-130 L-170 -46 V57 L-136 91 H-12 V-12 H-91 V22 H-61 V46 H-111 L-120 37 V-34 L-111 -44 H-16 Z');
  const p=new Path2D('M6 -87 H134 L170 -51 V8 L133 44 H57 V91 H6 Z M57 -44 V2 H108 L119 -9 V-34 L109 -44 Z');
  for(const shadow of [true,false]){
    c.save();
    if(shadow)c.translate(0,9);
    c.fillStyle=shadow?'#2397b4':'#ffffff';
    c.fill(g);
    c.fillStyle=shadow?'#f4672f':'#ffda32';
    c.fill(p,'evenodd');
    c.restore();
  }
  return canvas.toBuffer('image/png');
}
