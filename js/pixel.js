/* ことばの旅人 — pixel engine.
   Every character and item in the game is drawn in code onto a small 96×96 pixel frame,
   one "part" at a time. Each part gets its own selective dark outline, so overlapping
   pieces (an arm over a body, a hat over a head) read like hand-pixelled sprites and
   equipment can be layered freely. Colors are packed 0xAABBGGRR (little-endian RGBA). */
(function(){
'use strict';
const JV = window.JV, PX = JV.px = {};
const FW = PX.FW = 96, FH = PX.FH = 96;
PX.CX = 48; PX.GY = 88;            // sprite center column and ground row

/* ---------------- color ---------------- */
const rgba = PX.rgba = (r,g,b,a=255) => ((a<<24)|(b<<16)|(g<<8)|r)>>>0;
const hexCache = new Map();
const hex = PX.hex = h => {
  if (typeof h === 'number') return h;
  let c = hexCache.get(h);
  if (c === undefined) {
    const s = h[0]==='#' ? h.slice(1) : h;
    c = rgba(parseInt(s.slice(0,2),16), parseInt(s.slice(2,4),16), parseInt(s.slice(4,6),16));
    hexCache.set(h, c);
  }
  return c;
};
const unpack = c => [c&255, (c>>8)&255, (c>>16)&255];
PX.css = c => { const [r,g,b] = unpack(c); return `rgb(${r},${g},${b})`; };
const mix = PX.mix = (a,b,t) => {
  const A=unpack(hex(a)), B=unpack(hex(b));
  return rgba(Math.round(A[0]+(B[0]-A[0])*t), Math.round(A[1]+(B[1]-A[1])*t), Math.round(A[2]+(B[2]-A[2])*t));
};
function toHsl(c){
  let [r,g,b]=unpack(c); r/=255; g/=255; b/=255;
  const mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2; let h=0,s=0;
  if(mx!==mn){ const d=mx-mn; s=l>.5?d/(2-mx-mn):d/(mx+mn);
    h = mx===r ? (g-b)/d+(g<b?6:0) : mx===g ? (b-r)/d+2 : (r-g)/d+4; h*=60; }
  return [h,s,l];
}
function fromHsl(h,s,l){
  h=((h%360)+360)%360; s=Math.max(0,Math.min(1,s)); l=Math.max(0,Math.min(1,l));
  const c=(1-Math.abs(2*l-1))*s, x=c*(1-Math.abs((h/60)%2-1)), m=l-c/2;
  let r=0,g=0,b=0;
  if(h<60){r=c;g=x;} else if(h<120){r=x;g=c;} else if(h<180){g=c;b=x;} else if(h<240){g=x;b=c;} else if(h<300){r=x;b=c;} else {r=c;b=x;}
  return rgba(Math.round((r+m)*255), Math.round((g+m)*255), Math.round((b+m)*255));
}
PX.hsl = fromHsl;
const toward = (h,target,amt) => { let d=((target-h+540)%360)-180; return h + Math.max(-amt, Math.min(amt, d)); };
/* tone(c, dl): lighter tones drift toward warm yellow, darker toward cool violet (hue-shifted ramps) */
const tone = PX.tone = (c, dl, ds=0) => {
  const [h,s,l] = toHsl(hex(c));
  const hh = dl>=0 ? toward(h,55,dl*90) : toward(h,255,-dl*110);
  return fromHsl(hh, s*(1+ds)+(dl<0?0.04:-0.03), l+dl);
};
const rampCache = new Map();
/* ramp('#hex') → {l, b, d, k}: light / base / dark / deep.  ramp([l,b,d]) for hand-picked ramps. */
const ramp = PX.ramp = src => {
  if (src && typeof src === 'object' && !Array.isArray(src)) return src;
  const key = Array.isArray(src) ? src.join() : src;
  let r = rampCache.get(key);
  if (!r) {
    if (Array.isArray(src)) { r = {l:hex(src[0]), b:hex(src[1]), d:hex(src[2]), k:src[3]?hex(src[3]):tone(src[2],-0.12)}; }
    else { const b=hex(src); r = {l:tone(b,0.105), b, d:tone(b,-0.115), k:tone(b,-0.24)}; }
    rampCache.set(key, r);
  }
  return r;
};
const olCache = new Map();
const INKC = hex('#14101f');
/* selective outline color for a pixel color */
const outlineOf = PX.outlineOf = c => {
  let o = olCache.get(c);
  if (o === undefined) {
    const [h,s,l] = toHsl(c);
    o = mix(fromHsl(toward(h,255,26), Math.min(1,s*1.05+0.05), l*0.26), INKC, 0.5);
    olCache.set(c, o);
  }
  return o;
};
PX.C = {
  ink: hex('#1d1830'), white: hex('#ffffff'), cream: hex('#fff4dc'), blush: hex('#f58a8f'),
  gold: ramp(['#fff0a0','#f2bf3e','#c88a1c','#8a5a10']), steel: ramp(['#ffffff','#dfe7ee','#a9b6c4','#6f7d90']),
  wood: ramp(['#c99560','#a26f3d','#774c27','#4e2f17']), red: ramp(['#f7705a','#d83f2c','#a3261c','#6e1616']),
  skin: ramp(['#ffe0c2','#f6c49d','#dc9d78','#b5735a']), straw: ramp(['#f5dd9a','#dfbd62','#b8913c','#836325']),
  black: ramp(['#4b5069','#2b2e44','#1a1b2e','#0f0f1c']), paper: ramp(['#ffffff','#f6efe0','#d9cdb6','#a89c88'])
};

/* ---------------- drawing surface ---------------- */
class G {
  constructor(w=FW, h=FH){
    this.w=w; this.h=h;
    this.img = new ImageData(w,h);
    this.main = new Uint32Array(this.img.data.buffer);
    this.layer = new Uint32Array(w*h);
    this.t = this.main; this.inPart = false;
    this.x0=w; this.y0=h; this.x1=-1; this.y1=-1;
    this.A = {};                      // anchors published by the character for equipment
  }
  clear(){ this.main.fill(0); this.t=this.main; this.inPart=false; this.A={}; }
  /* Draw a self-contained piece: everything drawn inside fn() is outlined as one silhouette
     and then stamped over what is already on the sprite. */
  part(fn, outline=true){
    if (this.inPart) { fn(); return; }
    const w=this.w, h=this.h, L=this.layer, M=this.main;
    this.t=L; this.inPart=true; this.x0=w; this.y0=h; this.x1=-1; this.y1=-1;
    fn();
    this.t=M; this.inPart=false;
    if (this.x1 < 0) return;
    const x0=Math.max(0,this.x0-1), y0=Math.max(0,this.y0-1), x1=Math.min(w-1,this.x1+1), y1=Math.min(h-1,this.y1+1);
    for (let y=y0; y<=y1; y++) for (let x=x0; x<=x1; x++) {
      const i=y*w+x, c=L[i];
      if (c) { M[i]=c; continue; }
      if (!outline) continue;
      let n = 0;
      if (x>0 && (n=L[i-1])) {} else if (x<w-1 && (n=L[i+1])) {} else if (y>0 && (n=L[i-w])) {} else if (y<h-1 && (n=L[i+w])) {}
      if (n) M[i] = outlineOf(n);
    }
    for (let y=y0; y<=y1; y++) L.fill(0, y*w+x0, y*w+x1+1);
  }
  p(x,y,c){
    x|=0; y|=0;
    if (x<0||y<0||x>=this.w||y>=this.h) return;
    this.t[y*this.w+x]=c;
    if (this.inPart) { if(x<this.x0)this.x0=x; if(x>this.x1)this.x1=x; if(y<this.y0)this.y0=y; if(y>this.y1)this.y1=y; }
  }
  get(x,y){ x|=0; y|=0; return (x<0||y<0||x>=this.w||y>=this.h) ? 0 : this.t[y*this.w+x]; }
  rect(x,y,w,h,c){ for(let j=0;j<h;j++) for(let i=0;i<w;i++) this.p(x+i,y+j,c); }
  hl(x,y,n,c){ for(let i=0;i<n;i++) this.p(x+i,y,c); }
  vl(x,y,n,c){ for(let i=0;i<n;i++) this.p(x,y+i,c); }
  /* shaded box: light top edge, dark bottom/right edge */
  rectS(x,y,w,h,R){
    R=ramp(R); this.rect(x,y,w,h,R.b);
    if (h>=3) { this.hl(x,y+h-1,w,R.d); if (h>=5) this.hl(x,y,w-1,R.l); }
    if (w>=4) this.vl(x+w-1,y,h,R.d);
  }
  _rowInset(j,h,r){ const k = j<r ? r-j-0.5 : (j>=h-r ? j-(h-r)+0.5 : 0); return k ? r-Math.round(Math.sqrt(Math.max(0,r*r-k*k))) : 0; }
  rrect(x,y,w,h,r,c){ for(let j=0;j<h;j++){ const n=this._rowInset(j,h,r); for(let i=n;i<w-n;i++) this.p(x+i,y+j,c); } }
  rrectS(x,y,w,h,r,R){
    R=ramp(R);
    for(let j=0;j<h;j++){ const n=this._rowInset(j,h,r);
      for(let i=n;i<w-n;i++){
        const edgeB = j>=h-2 || i>=w-n-(w>10?2:1), edgeT = j<=(h>12?1:0) && i<w-n-3;
        this.p(x+i,y+j, edgeB&&!(j<2&&i<w/2) ? R.d : edgeT ? R.l : R.b);
      } }
  }
  /* oval in a bounding box */
  oval(x,y,w,h,c){
    const rx=w/2, ry=h/2, cx=x+rx;
    for(let j=0;j<h;j++){ const dy=(j+0.5-ry)/ry, half=Math.sqrt(Math.max(0,1-dy*dy))*rx;
      const a=Math.round(cx-half), b=Math.round(cx+half); for(let i=a;i<b;i++) this.p(i,y+j,c); }
  }
  /* shaded oval: light from the upper-left, crescent shadow lower-right. hi=false skips the highlight */
  ovalS(x,y,w,h,R,hi=true,sh=0.52){
    R=ramp(R);
    const rx=w/2, ry=h/2, cx=x+rx;
    for(let j=0;j<h;j++){ const dy=(j+0.5-ry)/ry, half=Math.sqrt(Math.max(0,1-dy*dy))*rx;
      const a=Math.round(cx-half), b=Math.round(cx+half);
      for(let i=a;i<b;i++){ const dx=(i+0.5-cx)/rx, v=dx*0.5+dy*0.86;
        this.p(i,y+j, v>sh ? R.d : (hi && v<-0.66 && w>=7) ? R.l : R.b); } }
  }
  /* a column of rows given as half-widths (silhouettes that are not ovals: rice balls, mountains, cones) */
  rowsS(cx,top,halves,R){
    R=ramp(R); const n=halves.length;
    for(let j=0;j<n;j++){ const hf=halves[j], nx=halves[Math.min(n-1,j+1)];
      for(let i=-hf;i<hf;i++) this.p(cx+i, top+j, (i>=hf-2 || j===n-1 || (i>=nx-1 && j>n*0.6)) ? R.d : (i<=-hf+1 && j<n*0.55 && j>0) ? R.l : R.b); }
  }
  /* repaint only pixels that currently belong to ramp `from` where test(x,y) is true — for markings, masks, patches */
  mark(x,y,w,h,from,to,test){
    const F=ramp(from), T=ramp(to);
    this.repaint(x,y,w,h,(c,i,j)=> (c===F.b||c===F.l||c===F.d) && (!test||test(i,j)) ? (c===F.d?T.d:c===F.l?T.l:T.b) : 0);
  }
  /* top half of an oval (helmets, caps, mushroom tops): w wide, h tall, flat edge at the bottom */
  dome(x,y,w,h,R){
    R=ramp(R); const rx=w/2, cx=x+rx;
    for(let j=0;j<h;j++){ const dy=(j+0.5-h)/h, half=Math.sqrt(Math.max(0,1-dy*dy))*rx, a=Math.round(cx-half), b=Math.round(cx+half);
      for(let i=a;i<b;i++){ const dx=(i+0.5-cx)/rx, v=dx*0.62+dy*0.7; this.p(i,y+j, (dx>0.56 || j===h-1&&h>4) ? R.d : v<-0.72 ? R.l : R.b); } }
  }
  /* bottom half of an oval (bowls, cups, bellies) */
  bowl(x,y,w,h,R){
    R=ramp(R); const rx=w/2, cx=x+rx;
    for(let j=0;j<h;j++){ const dy=(j+0.5)/h, half=Math.sqrt(Math.max(0,1-dy*dy))*rx, a=Math.round(cx-half), b=Math.round(cx+half);
      for(let i=a;i<b;i++){ const dx=(i+0.5-cx)/rx, v=dx*0.6+dy*0.75; this.p(i,y+j, v>0.5 ? R.d : (dx<-0.5 && dy<0.5) ? R.l : R.b); } }
  }
  line(x0,y0,x1,y1,c,th=1){
    x0=Math.round(x0); y0=Math.round(y0); x1=Math.round(x1); y1=Math.round(y1);
    const dx=Math.abs(x1-x0), dy=Math.abs(y1-y0), sx=x0<x1?1:-1, sy=y0<y1?1:-1; let err=dx-dy;
    const o=Math.floor((th-1)/2);
    for(;;){
      if (th===1) this.p(x0,y0,c); else this.rect(x0-o,y0-o,th,th,c);
      if (x0===x1 && y0===y1) break;
      const e2=2*err; if(e2>-dy){err-=dy;x0+=sx;} if(e2<dx){err+=dx;y0+=sy;}
    }
  }
  /* filled polygon, pts = [[x,y],...] */
  poly(pts,c){
    let y0=Infinity,y1=-Infinity; for(const p of pts){ if(p[1]<y0)y0=p[1]; if(p[1]>y1)y1=p[1]; }
    y0=Math.floor(y0); y1=Math.ceil(y1);
    for(let y=y0;y<=y1;y++){ const yy=y+0.5, xs=[];
      for(let i=0;i<pts.length;i++){ const a=pts[i], b=pts[(i+1)%pts.length];
        if ((a[1]<=yy && b[1]>yy) || (b[1]<=yy && a[1]>yy)) xs.push(a[0]+(yy-a[1])/(b[1]-a[1])*(b[0]-a[0])); }
      xs.sort((p,q)=>p-q);
      for(let k=0;k+1<xs.length;k+=2) for(let x=Math.round(xs[k]); x<Math.round(xs[k+1]); x++) this.p(x,y,c);
    }
  }
  /* rim-shade everything inside a box that currently has color R.b (use after poly / stamps) */
  rim(x,y,w,h,R){
    R=ramp(R); const b=R.b, hits=[];
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ if(this.get(i,j)!==b) continue;
      const below=this.get(i,j+1), right=this.get(i+1,j), above=this.get(i,j-1), left=this.get(i-1,j);
      if(!below||!right) hits.push(i,j,R.d); else if(!above&&!left) hits.push(i,j,R.l); else if(!above&&h>6) hits.push(i,j,R.l); }
    for(let k=0;k<hits.length;k+=3) this.p(hits[k],hits[k+1],hits[k+2]);
  }
  /* ASCII pixel art. rows: ['..ab..', ...]; legend: {a: color}. '.' and ' ' are transparent. */
  stamp(x,y,rows,legend,flip=false){
    for(let j=0;j<rows.length;j++){ const row=rows[j], n=row.length;
      for(let i=0;i<n;i++){ const ch=row[flip?n-1-i:i]; if(ch==='.'||ch===' ') continue; const c=legend[ch]; if(c!==undefined) this.p(x+i,y+j,c); } }
  }
  /* rotate ASCII art about (px,py) in art space and place that pivot at (ax,ay). ang: radians, clockwise */
  stampRot(ax,ay,rows,legend,px,py,ang,flip=false){
    const h=rows.length, w=rows[0].length, cs=Math.cos(ang), sn=Math.sin(ang);
    const R=Math.ceil(Math.hypot(Math.max(px,w-px), Math.max(py,h-py)))+1;
    for(let dy=-R;dy<=R;dy++) for(let dx=-R;dx<=R;dx++){
      let sx=Math.floor(cs*dx+sn*dy+px+0.5), sy=Math.floor(-sn*dx+cs*dy+py+0.5);
      if(sx<0||sy<0||sx>=w||sy>=h) continue;
      const ch=rows[sy][flip?w-1-sx:sx]; if(ch==='.'||ch===' ') continue;
      const c=legend[ch]; if(c!==undefined) this.p(ax+dx,ay+dy,c);
    }
  }
  /* repaint existing pixels of the current target inside a box: fn(color,x,y) → new color or 0/undefined to keep */
  repaint(x,y,w,h,fn){
    for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){ const c=this.get(i,j); if(!c) continue; const n=fn(c,i,j); if(n) this.p(i,j,n); }
  }
  toCanvas(canvas){ canvas.getContext('2d').putImageData(this.img,0,0); }
}
PX.G = G;

/* ---------------- 5×7 bitmap font for in-world numbers and shouts ---------------- */
const FONT = {
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],
 F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],
 K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
 U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],
 Z:[31,1,2,4,8,16,31],'0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],
 '4':[2,6,10,18,31,2,2],'5':[31,16,30,1,1,17,14],'6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],
 '9':[14,17,17,15,1,2,12],'+':[0,4,4,31,4,4,0],'-':[0,0,0,31,0,0,0],'x':[0,17,10,4,10,17,0],'!':[4,4,4,4,4,0,4],
 '?':[14,17,1,2,4,0,4],'.':[0,0,0,0,0,0,4],',':[0,0,0,0,0,4,8],':':[0,4,0,0,0,4,0],'/':[1,1,2,4,8,16,16],"'":[4,4,0,0,0,0,0],
 '*':[4,4,31,14,14,27,17],'$':[10,31,31,31,14,4,0],' ':[0,0,0,0,0,0,0]
};
PX.textWidth = (str, s=1) => str.length*6*s - s;
/* draw pixel text on a 2D context. x,y = top-left in context units; s = size of one font pixel */
PX.text = (ctx, str, x, y, s, fill, outline) => {
  str = String(str).toUpperCase().replace(/×/g,'x');
  const pass = (ox,oy,col) => {
    ctx.fillStyle = col;
    for (let k=0;k<str.length;k++){ const gl=FONT[str[k]]||FONT['?'];
      for (let r=0;r<7;r++){ const bits=gl[r]; if(!bits) continue;
        for (let c=0;c<5;c++) if (bits & (16>>c)) ctx.fillRect(Math.round(x+(k*6+c)*s+ox), Math.round(y+r*s+oy), Math.ceil(s), Math.ceil(s)); } }
  };
  if (outline) { for (const [ox,oy] of [[-s,0],[s,0],[0,-s],[0,s],[-s,-s],[s,-s],[-s,s],[s,s],[0,2*s]]) pass(ox,oy,outline); }
  pass(0,0,fill);
};
})();
