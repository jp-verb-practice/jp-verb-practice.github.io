/* ことばの旅人 — rig + animation.
   A "pose" is a small bag of numbers (body bob, foot offsets, arm angles, expression…).
   The animator turns (state, time, movement style) into a pose; the rigs below turn a pose
   into pixels. Because equipment is drawn from the same pose and anchors, hats bounce,
   sleeves swing and swords slash together with whoever is wearing them. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, C = PX.C, ramp = PX.ramp, hex = PX.hex, tone = PX.tone;
const R = JV.rig = {}, AN = JV.anim = {};
const CX = PX.CX, GY = PX.GY;
const INK = hex('#2a1f38'), WHITE = C.white, PINK = hex('#f79aa0'), MOUTH = hex('#7a2a35'), TONGUE = hex('#f7828c'), TEAR = hex('#8fd3ff');

/* ================= animator ================= */
const ease = { outCubic: t => 1-Math.pow(1-t,3), inOut: t => t<.5 ? 2*t*t : 1-Math.pow(-2*t+2,2)/2, outBack: t => { const c=1.70158; return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2); } };
AN.ease = ease;
AN.DUR = { dash:0.62, hurt:0.75, appear:0.42, bow:1.1, slash:0.45 };
const base = (T) => ({ by:0, hy:0, hx:0, lf:[0,0], rf:[0,0], aL:-0.16, aR:0.16, item:2.15, look:0, eyes:'open', mouth:'smile',
  tail:0, ear:0, wing:0, hat:0, t:T, oy:0, sx:1, sy:1, rot:0, travel:0, air:false });

/* state: idle | ready | walk | dash | cheer | hurt | sad | worry | wave | bow | sleep | appear | slash
   t: seconds since the state began;  T: absolute seconds;  seed: per-actor phase;  style: movement style */
AN.pose = (state, t, T, seed=0, style='walk') => {
  const P = base(T), s = Math.sin, floaty = style==='float';
  const blinkPh = (T + seed*1.7) % 3.4, dbl = (Math.floor((T+seed*1.7)/3.4) % 3) === 0;
  const blinking = blinkPh < 0.12 || (dbl && blinkPh > 0.28 && blinkPh < 0.38);
  P.tail = s(T*4.2 + seed); P.ear = ((T+seed*2.3) % 5.3) < 0.16 ? 1 : 0; P.wing = 0;
  const breathe = s(T*2.5 + seed) > 0.3 ? 1 : 0;
  if (floaty) P.oy = Math.round(s(T*2.1+seed)*2) - 2;
  if (style==='wobble') P.rot = s(T*1.7+seed)*0.045;
  switch (state) {
    case 'idle': case 'ready': {
      P.by = breathe; P.item = 2.15 + s(T*1.3+seed)*0.05;
      const g = (T*0.21 + seed*0.37) % 1; P.look = g<0.12 ? 1 : (g>0.5 && g<0.6) ? -1 : 0;
      if (state==='ready') { P.look = 1; P.hx = 0; P.item = 1.75; P.aR = 0.45; P.eyes = 'focus'; }
      if (blinking) P.eyes = 'blink';
      if (style==='bounce') P.sy = 1 + s(T*2.5+seed)*0.018, P.sx = 1 - s(T*2.5+seed)*0.014;
      if (style==='hop') P.ear = (T+seed) % 2.8 < 0.35 ? 1 : 0;
      break;
    }
    case 'walk': {
      const f = Math.floor(t*8) % 4, ph = t*8*Math.PI/2;
      P.lf = [[2,0],[1,0],[-2,0],[0,-2]][f]; P.rf = [[-2,0],[0,-2],[2,0],[1,0]][f];
      P.by = f%2; P.aL = s(ph)*0.65 - 0.1; P.aR = -s(ph)*0.65 + 0.1; P.look = 1; P.hx = 1; P.item = 2.1 + s(ph)*0.12;
      P.hat = f%2 ? 0 : -0; if (blinking) P.eyes = 'blink';
      if (style==='hop') { P.oy = -Math.abs(s(t*8))*5; P.lf=[0,P.oy<-2?-1:0]; P.rf=[0,P.oy<-2?-1:0]; }
      if (style==='wobble') P.rot = s(t*9)*0.16;
      if (style==='flap') P.wing = (s(t*14)+1)/2;
      break;
    }
    case 'dash': {                       // the "correct answer!" leap forward
      const u = Math.min(1, t/AN.DUR.dash);
      const jumpH = style==='hop' ? 15 : style==='stomp' ? 6 : style==='flap' ? 13 : floaty ? 5 : style==='bounce' ? 11 : 9;
      P.look = 2; P.hx = 1;
      if (u < 0.14) {                    // anticipation
        const k = u/0.14;
        P.by = 2; P.sy = 1-0.12*k; P.sx = 1+0.1*k; P.aL = -0.8; P.aR = -0.7; P.item = -0.55; P.eyes = 'focus'; P.mouth = 'flat'; P.hx = -1; P.hat = 1;
      } else if (u < 0.62) {             // airborne
        const k = (u-0.14)/0.48;
        P.air = true; P.oy = -s(k*Math.PI)*jumpH; P.sy = 1+0.1*(1-k); P.sx = 1-0.06*(1-k);
        P.lf = [-2,-2]; P.rf = [2,-1]; P.aL = -1.1; P.aR = 2.5; P.item = JV.lerp(-0.5, 1.95, ease.outCubic(k));
        P.eyes = 'happy'; P.mouth = 'open'; P.travel = ease.outCubic(k); P.hat = k<0.5 ? -1 : 0; P.tail = 1; P.wing = (s(t*40)+1)/2;
      } else if (u < 0.8) {              // landing squash
        const k = (u-0.62)/0.18;
        P.by = 2; P.sy = 0.84+0.16*k; P.sx = 1.14-0.14*k; P.aL = -0.9; P.aR = 0.9; P.item = 1.95; P.eyes = 'happy'; P.mouth = 'open'; P.travel = 1; P.hat = 1; P.land = true;
      } else {                           // settle
        const k = (u-0.8)/0.2;
        P.sy = 1+0.04*s(k*Math.PI); P.eyes = 'happy'; P.item = JV.lerp(1.95, 2.15, ease.inOut(k)); P.travel = 1;
      }
      if (style==='roll')   { P.rot = ease.inOut(JV.clamp((u-0.1)/0.6,0,1))*Math.PI*2; }
      if (style==='wobble') { P.rot = s(u*Math.PI*3)*0.3*(1-u); }
      if (floaty)           { P.rot = s(Math.min(1,u*1.3)*Math.PI)*0.22; P.sx = 1; P.sy = 1; P.by = 0; P.oy -= 2; }
      if (style==='blur')   { P.travel = ease.outCubic(JV.clamp((u-0.08)/0.3,0,1)); if (u>0.08 && u<0.4) { P.sx = 1.18; P.sy = 0.92; P.oy = -3; } }
      break;
    }
    case 'slash': {                      // quick strike in place (boss fights, previews)
      const u = Math.min(1, t/AN.DUR.slash);
      P.look = 2; P.hx = 1; P.eyes = 'focus'; P.mouth = 'open';
      if (u < 0.25) { P.item = -0.7; P.aR = -0.4; P.by = 1; P.hx = -1; }
      else if (u < 0.6) { const k=(u-0.25)/0.35; P.item = JV.lerp(-0.7, 2.1, ease.outCubic(k)); P.aR = JV.lerp(0.2, 1.9, k); P.hx = 2; P.sx = 1.06; }
      else { const k=(u-0.6)/0.4; P.item = JV.lerp(2.1, 2.15, ease.inOut(k)); P.aR = JV.lerp(1.9, 0.16, k); P.eyes = 'happy'; }
      break;
    }
    case 'cheer': {
      const k = (t % 0.72)/0.72, n = Math.floor(t/0.72);
      P.eyes = 'happy'; P.mouth = 'open'; P.tail = s(T*14);
      if (k < 0.18) { P.by = 2; P.sy = 0.9; P.sx = 1.08; P.aL = -0.6; P.aR = 0.6; P.hat = 1; }
      else if (k < 0.74) { const a=(k-0.18)/0.56; P.air = true; P.oy = -s(a*Math.PI)*(style==='hop'?13:9); P.aL = -2.7; P.aR = 2.7; P.item = 0.05; P.lf=[-1,-2]; P.rf=[1,-2]; P.sy = 1.06; P.sx = 0.96; P.hat = -1; P.wing = (s(t*40)+1)/2;
        if (n%3===2) P.sx = Math.cos(a*Math.PI*2); }
      else { P.by = 1; P.sy = 0.94; P.sx = 1.05; P.aL = -1.4; P.aR = 1.4; P.hat = 1; }
      if (floaty) { P.sy = 1; P.sx = P.sx<0.9?P.sx:1; P.by = 0; P.rot = s(T*6)*0.12; }
      break;
    }
    case 'hurt': {
      const u = Math.min(1, t/AN.DUR.hurt);
      P.eyes = 'hurt'; P.mouth = 'o'; P.hx = -1; P.look = -1; P.aL = -1.7; P.aR = 1.7; P.item = 1.2;
      P.rot = -0.2*s(u*Math.PI*3)*(1-u); P.oy = -s(Math.min(1,u*2.2)*Math.PI)*4; P.by = u>0.5 ? 1 : 0; P.hat = u<0.3 ? -2 : 0;
      break;
    }
    case 'sad': {
      P.by = 1; P.hy = 1; P.eyes = 'sad'; P.mouth = 'frown'; P.aL = -0.05; P.aR = 0.05; P.item = 2.5; P.look = -1; P.tail = 0;
      if (blinking) P.eyes = 'blink';
      break;
    }
    case 'worry': {
      P.eyes = 'wide'; P.mouth = 'o'; P.hx = Math.floor(T*14)%2 ? 1 : 0; P.by = breathe; P.aL = -0.7; P.aR = 0.7; P.look = 1; P.item = 1.4;
      break;
    }
    case 'wave': {
      P.by = breathe; P.eyes = blinking ? 'blink' : 'happy'; P.mouth = 'open'; P.aR = 2.5 + s(t*10)*0.35; P.item = 0.1 + s(t*10)*0.3; P.aL = -0.2;
      break;
    }
    case 'bow': {
      const u = Math.min(1, t/AN.DUR.bow), k = u<0.3 ? u/0.3 : u>0.75 ? (1-u)/0.25 : 1;
      P.by = k>0.5?1:0; P.hy = Math.round(k*3); P.hx = Math.round(k*1); P.eyes = 'happy'; P.rot = k*0.16; P.aL = 0.1; P.aR = 0.3; P.hat = 0;
      break;
    }
    case 'jump': { P.air = true; P.eyes = 'happy'; P.mouth = 'open'; P.aL = -2.3; P.aR = 2.3; P.item = 0.25; P.lf = [-1,-2]; P.rf = [1,-2]; P.sy = floaty ? 1 : 1.05; P.sx = floaty ? 1 : 0.97; P.hat = -1; P.tail = 1; P.wing = (s(t*40)+1)/2; break; }
    case 'sleep': { P.by = s(T*1.4)>0 ? 1 : 0; P.hy = 1; P.eyes = 'blink'; P.mouth = 'flat'; P.tail = 0; break; }
    case 'appear': {
      const u = Math.min(1, t/AN.DUR.appear), k = ease.outBack(u);
      P.sy = 0.3+0.7*k; P.sx = 1.5-0.5*k; P.eyes = 'happy'; P.mouth = 'open'; P.aL = -2.2*u; P.aR = 2.2*u;
      break;
    }
  }
  return P;
};

/* ================= face ================= */
/* x,y: midpoint between the eyes. o: {gap, eye:'big'|'dot'|'bead'|'tall', mouth, my, blush, ink} */
R.face = (g, P, x, y, o={}) => {
  const gap = o.gap ?? 10, ink = o.ink ?? INK, look = JV.clamp(P.look|0, -2, 2) * (o.lookScale ?? 1);
  x = Math.round(x + look*0.5 + (look>0?0.5:0));
  const style = o.eye || 'big', ew = style==='big'||style==='tall' ? 3 : 2, eh = style==='big' ? 4 : style==='tall' ? 5 : style==='dot' ? 3 : 2;
  const lx = x - Math.floor(gap/2) - Math.floor(ew/2), rx = x + Math.ceil(gap/2) - Math.floor(ew/2), ey = y - Math.floor(eh/2);
  let st = P.eyes || 'open';
  const eye = (ex, side) => {
    let m = st; if (m==='wink') m = side>0 ? 'happy' : 'open';
    const my = ey + Math.floor(eh/2);
    switch (m) {
      case 'blink': g.hl(ex, my, ew+ (ew<3?1:0), ink); break;
      case 'happy': g.p(ex, my+1, ink); g.p(ex+1, my, ink); g.p(ex+2, my+1, ink); if(ew>2||true){ g.p(ex-0, my+1, ink);} break;
      case 'sad':   g.rect(ex, my-1, ew, 3, ink); g.p(side<0?ex:ex+ew-1, my-1, 0); g.p(side<0?ex+ew:ex-1, my+3, TEAR); g.p(side<0?ex+ew:ex-1, my+4, TEAR); break;
      case 'hurt':  if (side<0) { g.p(ex, my-1, ink); g.p(ex+1, my, ink); g.p(ex+2,my,ink); g.p(ex, my+1, ink); } else { g.p(ex+ew-1, my-1, ink); g.p(ex+ew-2, my, ink); g.p(ex+ew-3,my,ink); g.p(ex+ew-1, my+1, ink); } break;
      case 'wide':  g.rect(ex-1, ey-1, ew+2, eh+1, WHITE); g.rect(ex+(look>0?1:0), ey, 2, Math.max(2,eh-2), ink); break;
      case 'star':  g.p(ex+1, my-1, C.gold.b); g.hl(ex, my, 3, C.gold.l); g.p(ex+1, my+1, C.gold.b); break;
      default: {
        g.rect(ex, ey, ew, eh, ink);
        if (style==='big') { g.p(ex, ey, WHITE); if (o.shine2) g.p(ex+2, ey+eh-1, PX.tone(ink,0.22)); }
        else if (style==='tall') { g.p(ex, ey, WHITE); g.p(ex, ey+1, WHITE); }
        else if (style==='dot' && o.shine) g.p(ex, ey, WHITE);
        if (m==='focus') { if (side<0) { g.p(ex-1, ey-2, ink); g.p(ex, ey-2, ink); g.p(ex+1, ey-1, ink); g.p(ex+2,ey-1,ink);} else { g.p(ex+ew, ey-2, ink); g.p(ex+ew-1, ey-2, ink); g.p(ex+ew-2, ey-1, ink); g.p(ex+ew-3,ey-1,ink);} }
      }
    }
  };
  if (o.eye !== 'none') { eye(lx, -1); eye(rx, 1); }
  if (o.blush !== false) { const bc = o.blushCol || PINK, by = ey + eh; g.hl(lx-2, by, 2, bc); g.hl(rx+ew, by, 2, bc); }
  const mouth = o.mouth === 'none' ? 'none' : (P.mouth==='smile' && o.mouth ? o.mouth : P.mouth), my = y + (o.my ?? 5), mx = x;
  switch (mouth) {
    case 'none': break;
    case 'open':  g.rect(mx-1, my, 3, 2, MOUTH); g.p(mx, my+1, TONGUE); break;
    case 'o':     g.rect(mx-1, my, 2, 2, MOUTH); break;
    case 'flat':  g.hl(mx-1, my, 3, ink); break;
    case 'frown': g.p(mx-1, my+1, ink); g.p(mx, my, ink); g.p(mx+1, my+1, ink); break;
    case 'cat':   g.p(mx-2, my, ink); g.p(mx-1, my+1, ink); g.p(mx, my, ink); g.p(mx+1, my+1, ink); g.p(mx+2, my, ink); break;
    case 'grin':  g.rect(mx-2, my, 5, 2, MOUTH); g.hl(mx-1, my, 3, WHITE); break;
    case 'tongue':g.hl(mx-1, my, 3, ink); g.rect(mx, my+1, 2, 2, TONGUE); break;
    default:      g.p(mx-1, my, ink); g.p(mx, my+1, ink); g.p(mx+1, my, ink);
  }
};

/* ================= shared limb helpers ================= */
const DEFAULT_SHOE = { style:'zori', ramp: C.wood };
function drawFoot(g, x, y, shoe, skin, w=5){
  /* x = left edge, y = ground row (bottom of the foot) */
  const S = shoe || { style:'bare' }, r = S.ramp ? ramp(S.ramp) : null, sk = ramp(skin);
  switch (S.style) {
    case 'bare': g.rect(x, y-1, w, 2, sk.b); g.hl(x, y, w, sk.d); break;
    case 'zori': g.rect(x, y-2, w, 2, sk.b); g.hl(x, y, w+1, r.d); g.p(x+2, y-2, r.b); g.p(x+3, y-1, r.b); break;
    case 'geta': g.rect(x, y-3, w, 2, sk.b); g.hl(x-1, y-1, w+2, r.b); g.p(x, y, r.d); g.p(x+w-1, y, r.d); g.p(x+2, y-3, hex('#d83f2c')); g.p(x+3,y-2,hex('#d83f2c')); break;
    case 'tabi': g.rect(x, y-2, w, 2, r.b); g.hl(x, y-2, w-1, r.l); g.hl(x, y, w+1, r.k); g.p(x+3, y-2, r.d); break;
    case 'boot': g.rect(x, y-3, w, 3, r.b); g.hl(x, y-3, w, r.l); g.hl(x, y, w+1, r.k); g.p(x+w, y-1, r.b); break;
    case 'sock': g.rect(x, y-3, w, 3, r.b); g.hl(x, y-3, w, S.band?hex(S.band):r.l); g.hl(x, y, w+1, r.d); break;
    case 'cloud': g.rect(x, y-2, w, 2, sk.b); g.oval(x-2, y-1, w+4, 3, hex('#ffffff')); g.p(x-1,y+1,hex('#cfe6ff')); g.p(x+w,y+1,hex('#cfe6ff')); break;
    case 'skate': g.rect(x, y-3, w, 2, r.b); g.hl(x-1, y-1, w+2, r.d); g.p(x, y, hex('#ffd24a')); g.p(x+w-1, y, hex('#ffd24a')); break;
    default: g.rect(x, y-1, w, 2, sk.d);
  }
}
R.drawFoot = drawFoot;
function armTo(g, sx, sy, a, len, sleeve, hand, th=3, sleeveLen=0.62){
  const hx = sx + Math.sin(a)*len, hy = sy + Math.cos(a)*len;
  const sk = ramp(hand);
  if (sleeve) { const sl = ramp(sleeve), ex = sx + Math.sin(a)*len*sleeveLen, ey = sy + Math.cos(a)*len*sleeveLen;
    g.line(sx, sy, hx, hy, sk.b, th-1); g.line(sx, sy, ex, ey, sl.b, th); g.p(Math.round(ex), Math.round(ey)+1, sl.d); }
  else g.line(sx, sy, hx, hy, sk.b, th-1 || 1);
  const X = Math.round(hx), Y = Math.round(hy);
  g.rect(X-1, Y-1, 3, 3, sk.b); g.p(X+1, Y+1, sk.d); g.p(X-1,Y-1,sk.l);
  return { x:X, y:Y };
}
R.armTo = armTo;

/* ---------- fabric patterns: (x,y) → true where the accent color goes ---------- */
R.patterns = {
  stripes: (x,y) => ((x+y)&3)===0,
  pinstripe: (x,y) => (x%3)===0,
  hoops: (x,y) => (y%4)===0,
  ichimatsu: (x,y) => (((x>>1)+(y>>1))&1)===0,                 // checkerboard
  dots: (x,y) => (x%4===1 && y%4===1) || (x%4===3 && y%4===3),  // kanoko
  seigaiha: (x,y) => { const yy=y%4, xx=(x+((y>>2)&1)*3)%6; return (yy===0&&(xx===2||xx===3))||(yy===1&&(xx===1||xx===4))||(yy===2&&(xx===0||xx===5)); }, // waves
  asanoha: (x,y) => ((x+y)%6===0) || ((x-y+60)%6===0) || (x%6===3 && y%2===0),  // hemp leaf lattice
  yagasuri: (x,y) => { const xx=x%6; return ((y+ (xx<3?xx:5-xx))%4)===0; },      // arrow feathers
  sakura: (x,y) => { const xx=(x+((y/6|0)&1)*4)%8, yy=y%6; return (xx===2&&(yy===1||yy===3))||(yy===2&&(xx===1||xx===3)); },
  stars: (x,y) => ((x*7+y*13)%23)===0,
  scales: (x,y) => { const yy=y%3, xx=(x+((y/3|0)&1)*2)%4; return yy===0 ? xx!==0 : xx===0; }
};
function applyPattern(g, x, y, w, h, out){
  const pt = out && out.pattern; if (!pt) return;
  const fn = typeof pt.fn==='function' ? pt.fn : R.patterns[pt.fn]; if (!fn) return;
  const B = ramp(out.body), col = hex(pt.col), cold = PX.tone(col,-0.1);
  g.repaint(x, y, w, h, (c,i,j) => { if (c!==B.b && c!==B.d && c!==B.l) return 0; return fn(i-x+ (pt.ox||0), j-y) ? (c===B.d ? cold : col) : 0; });
}
/* animated sheen for rare fabrics/metals: a light band sweeps diagonally */
R.sheen = (g, x, y, w, h, T, R0, speed=26, period=44) => {
  const off = Math.floor(T*speed) % period, Rr = ramp(R0);
  g.repaint(x, y, w, h, (c,i,j) => { const k=(i+j+period-off)%period; return (k<2 && (c===Rr.b||c===Rr.d)) ? Rr.l : (k===2 && c===Rr.d) ? Rr.b : 0; });
};
/* rainbow repaint used by legendary pieces */
R.rainbow = (g, x, y, w, h, T, match) => {
  g.repaint(x, y, w, h, (c,i,j) => (match(c) ? PX.hsl((i*7 + j*9 + T*120) % 360, 0.78, match(c)===2 ? 0.48 : 0.64) : 0));
};

/* ================= biped rig ================= */
/* S: character spec. L: resolved loadout {head,top,legs,hand,back}. */
R.biped = (g, P, L, S) => {
  const by = JV.clamp(P.by|0, 0, 3), bw = S.bodyW||16, bh = (S.bodyH||12), legH = S.legH||5;
  const hipY = GY - legH, bodyTop = hipY - bh + by + 1, bodyX = CX - (bw>>1), bodyH = hipY - bodyTop + 2;
  const headW = S.headW||26, headH = S.headH||22;
  const hx = CX + (P.hx|0) + (S.headDx||0), hy = bodyTop - (headH>>1) + (S.neck ?? 3) + (P.hy|0);
  const out = (L.top && L.top.outfit) || S.outfit || {}, lw = (L.legs && L.legs.legwear) || S.legwear || {};
  const skin = S.skin || C.skin, handR = S.hand || skin, legSkin = S.legSkin || skin;
  const A = g.A;
  A.body = { x:bodyX, y:bodyTop, w:bw, h:bodyH }; A.back = { x:CX, y:bodyTop+2 }; A.ground = GY;
  A.head = { x:hx, y:hy-(headH>>1)+(P.hat|0)+(S.hatDy||0), w:S.hatW||headW-4, cy:hy };

  if (L.back && L.back.draw) L.back.draw(g, A.back, P, L.back);
  if (S.behind) S.behind(g, P, A);

  /* legs + feet */
  const shoe = lw.shoe === undefined ? (S.shoe === undefined ? DEFAULT_SHOE : S.shoe) : lw.shoe;
  const legR = lw.leg ? ramp(lw.leg) : (S.leg ? ramp(S.leg) : ramp(legSkin));
  const feet = [[CX-6+(P.lf[0]|0), GY+(P.lf[1]|0)], [CX+1+(P.rf[0]|0), GY+(P.rf[1]|0)]];
  A.feet = feet;
  if (!S.noLegs) feet.forEach(([fx,fy], i) => g.part(() => {
    const top = hipY-1; g.rect(fx+1, top, 4, Math.max(1, fy-2-top+1), legR.b); g.vl(fx+4, top, Math.max(1, fy-2-top+1), legR.d);
    drawFoot(g, fx, fy, shoe, legSkin);
  }));
  if (lw.hakama && !S.noLegs) g.part(() => {       // wide pleated trousers over both legs
    const H = ramp(lw.hakama), y0 = hipY-2, y1 = Math.min(feet[0][1], feet[1][1]) - 2, xl = Math.min(feet[0][0], CX-6)-1, xr = Math.max(feet[1][0]+5, CX+6)+1;
    for (let y=y0; y<=y1; y++) { const k=(y-y0)/Math.max(1,y1-y0), a=Math.round(JV.lerp(bodyX, xl, k)), b=Math.round(JV.lerp(bodyX+bw, xr, k)); g.hl(a, y, b-a, H.b); g.p(b-1, y, H.d); }
    for (let x=bodyX+2; x<bodyX+bw-1; x+=3) g.vl(x, y0+1, y1-y0, H.d); g.vl(CX, y0+1, y1-y0, H.k);
  });

  /* default hip item (e.g. a sheathed katana) when the hand is empty */
  if (!L.hand && S.hipItem) S.hipItem(g, P, A);

  /* torso */
  g.part(() => {
    const B = ramp(out.body || S.torso || skin);
    g.rrectS(bodyX, bodyTop, bw, bodyH, 3, B);
    if (out.skirt) { const K = ramp(out.skirt===true ? (out.body) : out.skirt); for (let j=0;j<3;j++){ g.hl(bodyX-1-(j>0?1:0), hipY+j-1, bw+2+(j>0?2:0), j===2?K.d:K.b); } }
    applyPattern(g, bodyX-2, bodyTop, bw+4, bodyH+3, out);
    if (out.kind==='armor') { const D = ramp(out.body); for (let y=bodyTop+3; y<bodyTop+bodyH-1; y+=3) g.hl(bodyX+1, y, bw-2, D.d);
      const tr = out.trim ? ramp(out.trim) : C.gold; g.vl(CX-3, bodyTop+1, bodyH-2, tr.b); g.vl(CX+2, bodyTop+1, bodyH-2, tr.b); g.p(CX-3, bodyTop+1, tr.l); g.p(CX+2, bodyTop+1, tr.l); }
    if (out.collar) { const K = ramp(out.collar); for (let j=0;j<Math.min(6,bodyH-3);j++){ g.p(CX-4+j-1, bodyTop+j, K.b); g.p(CX+3-j+1, bodyTop+j, K.b); if(j<5){ g.p(CX-4+j, bodyTop+j, K.b); } } g.rect(CX-2, bodyTop, 4, 2, ramp(out.under||skin).b); }
    if (out.belt) { const K = ramp(out.belt), yb = bodyTop + bodyH - 5; g.rect(bodyX, yb, bw, 2, K.b); g.hl(bodyX, yb+1, bw, K.d); if (out.knot) { g.rect(CX-1, yb-1, 3, 4, ramp(out.knot).b); g.p(CX+1, yb+2, ramp(out.knot).d); } }
    if (out.emblem) out.emblem(g, CX, bodyTop+3, P);
    if (out.sheen) R.sheen(g, bodyX-2, bodyTop, bw+4, bodyH+3, P.t, out.body);
    if (out.rainbow) R.rainbow(g, bodyX-2, bodyTop, bw+4, bodyH+3, P.t, c => { const B2=ramp(out.body); return c===B2.b||c===B2.l ? 1 : c===B2.d ? 2 : 0; });
  });
  if (S.between) S.between(g, P, A);

  /* head */
  S.head(g, hx, hy, P, A);
  if (L.head && L.head.draw) L.head.draw(g, A.head, P, L.head); else if (S.hat) S.hat(g, A.head, P);

  /* arms + held item */
  const shY = bodyTop + 3, armLen = S.armLen||7, slv = out.sleeve === undefined ? null : out.sleeve, th = out.wide ? 4 : 3;
  g.part(() => { armTo(g, bodyX, shY, P.aL, armLen, slv, handR, th, out.sleeveLen ?? 0.62); });
  const hand = { x: Math.round(bodyX+bw-1 + Math.sin(P.aR)*armLen), y: Math.round(shY + Math.cos(P.aR)*armLen) };
  A.hand = hand;
  if (L.hand && L.hand.draw) L.hand.draw(g, hand, P.item, P, L.hand);
  g.part(() => { armTo(g, bodyX+bw-1, shY, P.aR, armLen, slv, handR, th, out.sleeveLen ?? 0.62); });
  if (out.shoulder) { const K = ramp(out.shoulder); [[bodyX-3,-1],[bodyX+bw-3,1]].forEach(([sx]) => g.part(() => { g.rrectS(sx, shY-3, 6, 5, 2, K); g.hl(sx+1, shY, 4, K.d); if (out.trim) g.hl(sx+1, shY-3, 4, ramp(out.trim).b); })); }
  if (S.front) S.front(g, P, A);
};

/* ================= blob rig (round friends: foods, daruma, mountains…) ================= */
R.blob = (g, P, L, S) => {
  const by = JV.clamp(P.by|0, 0, 3), w = S.w, h = S.h, legH = S.legH ?? 3;
  const bottom = GY - legH + by + (S.noLegs ? legH : 0), top = bottom - h + (by>1?1:0), x0 = CX - (w>>1) + (P.hx|0)*(S.lean??0);
  const cyFace = top + (S.faceY ?? Math.round(h*0.52)) + (P.hy|0), cxFace = CX + (P.hx|0) + (S.faceDx||0);
  const out = (S.top !== false && L.top && L.top.outfit) || null, lw = (L.legs && L.legs.legwear) || S.legwear || {};
  const skin = S.limb || S.ramp, A = g.A;
  A.body = { x:x0, y:top, w, h }; A.back = { x:CX, y:top + Math.round(h*0.45) }; A.ground = GY;
  A.head = { x:CX + (P.hx|0) + (S.hatDx||0), y: top + (S.hatY||0) + (P.hat|0), w: S.hatW || Math.round(w*0.7), cy: top + (h>>1) };

  if (L.back && L.back.draw) L.back.draw(g, A.back, P, L.back);
  if (S.behind) S.behind(g, P, A);
  const shoe = lw.shoe === undefined ? (S.shoe === undefined ? { style:'bare' } : S.shoe) : lw.shoe;
  const feet = [[CX-6+(S.footDx||0)+(P.lf[0]|0), GY+(P.lf[1]|0)], [CX+1-(S.footDx||0)+(P.rf[0]|0), GY+(P.rf[1]|0)]];
  A.feet = feet;
  if (!S.noLegs) feet.forEach(([fx,fy]) => g.part(() => { const Lr = ramp(lw.leg || skin); g.rect(fx+1, bottom-2, 3, Math.max(1, fy-1-(bottom-2)), Lr.d); drawFoot(g, fx, fy, shoe, skin); }));

  g.part(() => {
    S.body(g, x0, top, w, h, P, A);
    if (out) {                                           // a robe wraps the lower part of a round body
      const wy = top + Math.round(h*(S.waist ?? 0.66)), B = ramp(out.body);
      g.repaint(x0-2, wy, w+4, bottom-wy+2, (c,i,j) => (j>=bottom-1 || i>=x0+w-3-(j-wy<2?1:0)) ? B.d : B.b);
      applyPattern(g, x0-2, wy, w+4, bottom-wy+2, out);
      const K = ramp(out.belt || out.collar || out.trim || C.gold);
      g.repaint(x0-2, wy, w+4, 2, (c,i,j) => j===wy ? K.b : K.d);
      if (out.collar) { const Kc = ramp(out.collar); for (let j=1;j<=3;j++){ g.repaint(CX-j-1, wy-j, 2, 1, () => Kc.b); g.repaint(CX+j-1, wy-j, 2, 1, () => Kc.b); } }
    }
  });
  if (S.face !== false) R.face(g, P, cxFace, cyFace, S.face || {});
  if (S.front) S.front(g, P, A);

  const armY = top + (S.armY ?? Math.round(h*0.62)) , armLen = S.armLen ?? 5, slv = out ? out.sleeve : null;
  const lx = x0 + (S.armIn ?? 1), rx = x0 + w - 1 - (S.armIn ?? 1);
  if (!S.noArms) g.part(() => { armTo(g, lx, armY, P.aL - 0.5, armLen, slv, S.hand || skin, 3, 0.5); });
  const hand = { x: Math.round(rx + Math.sin(P.aR+0.5)*armLen), y: Math.round(armY + Math.cos(P.aR+0.5)*armLen) };
  A.hand = hand;
  if (L.hand && L.hand.draw) L.hand.draw(g, hand, P.item, P, L.hand);
  if (!S.noArms) g.part(() => { armTo(g, rx, armY, P.aR + 0.5, armLen, slv, S.hand || skin, 3, 0.5); });
  if (L.head && L.head.draw) L.head.draw(g, A.head, P, L.head); else if (S.hat) S.hat(g, A.head, P);
  if (S.over) S.over(g, P, A);
};


/* ================= hero rig (the wandering samurai: taller, robed, caped) ================= */
R.hero = (g, P, L, S) => {
  const by = JV.clamp(P.by|0, 0, 3), t = P.t;
  const out = (L.top && L.top.outfit) || S.outfit || {}, lw = (L.legs && L.legs.legwear) || S.legwear || {};
  const B = ramp(out.body), skin = S.skin || C.skin, acc = ramp(S.accent || C.red);
  const y0 = GY - 34 + by, hem = GY - 6, hx = CX + (P.hx|0), hy = y0 - 8 + (P.hy|0), A = g.A;
  A.body = { x:CX-8, y:y0, w:16, h:hem-y0 }; A.back = { x:CX-3, y:y0+4 }; A.ground = GY;
  A.head = { x:hx, y:hy-8+(P.hat|0), w:16, cy:hy };

  /* cape / scarf tail streaming behind — longer and flatter while moving */
  if (S.cape !== false) g.part(() => {
    const ext = P.air ? 7 : (P.travel>0 && P.travel<1 ? 5 : 0), n = 20+ext, pts = [], low = [];
    for (let i=0;i<=n;i+=2){ const k=i/n, w = Math.sin(t*5.2 - k*4.2)*(1.2+k*2.6), x = CX-5-i, y = y0+1 + k*(P.air?2:9) + w; pts.push([x, y]); low.push([x, y + 5 + (1-k)*4 - (i>=n-2?2:0)]); }
    g.poly(pts.concat(low.reverse()), acc.b);
    const last = pts[pts.length-1]; g.rim(CX-8-n-3, y0-6, n+8, 30, acc);
    g.p(Math.round(last[0])+1, Math.round(last[1])+3, 0);
    for (let i=4;i<n;i+=6) g.line(CX-5-i, pts[i/2|0][1]+2, CX-5-i-2, pts[i/2|0][1]+5, acc.d);
  });
  if (L.back && L.back.draw) L.back.draw(g, A.back, P, L.back);
  if (S.behind) S.behind(g, P, A);

  /* legs + boots */
  const shoe = lw.shoe === undefined ? (S.shoe || { style:'boot', ramp:C.wood }) : lw.shoe, legR = ramp(lw.leg || S.leg || out.body);
  const feet = [[CX-7+(P.lf[0]|0), GY+(P.lf[1]|0)], [CX+1+(P.rf[0]|0), GY+(P.rf[1]|0)]]; A.feet = feet;
  feet.forEach(([fx,fy]) => g.part(() => { g.rect(fx+1, hem-2, 4, Math.max(1, fy-2-(hem-2)), legR.d); drawFoot(g, fx, fy, shoe, skin, 6); }));

  /* robe */
  g.part(() => {
    const half = j => Math.round(JV.lerp(7, 9.4, Math.pow(j/(hem-y0), 1.3)));
    for (let y=y0; y<=hem; y++){ const h = half(y-y0), sway = y>y0+16 ? Math.round(Math.sin(t*3+y*0.3)*(P.air?1:0.4)) : 0;
      for (let i=-h; i<h; i++) g.p(CX+i+sway, y, i>=h-2 ? B.d : (i===-h && y>y0+1) ? B.l : B.b); }
    g.hl(CX-9, hem, 18, B.d); g.rect(CX-3, y0-2, 6, 3, ramp(skin).d);
    if (!lw.hakama && out.skirt && out.skirt !== true && out.skirt !== out.body) g.mark(CX-11, y0+15, 22, hem-y0-14, B, ramp(out.skirt));
    if (lw.hakama) { const H = ramp(lw.hakama); g.mark(CX-11, y0+15, 22, hem-y0-14, B, H); for (let x=CX-6; x<CX+8; x+=3) g.vl(x, y0+17, hem-y0-17, H.d); }
    applyPattern(g, CX-11, y0, 22, hem-y0+1, out);
    const K = ramp(out.collar || S.trim || tone(B.b, 0.2));
    for (let j=0;j<10;j++){ g.p(CX-4+Math.round(j*0.55), y0+j, K.b); g.p(CX+4-Math.round(j*0.75), y0+j, K.b); }
    g.rect(CX-2, y0, 4, 3, ramp(out.under || skin).b); g.vl(CX+1, y0+15, hem-y0-15, lw.hakama ? ramp(lw.hakama).k : B.k);
    if (!lw.hakama) g.hl(CX-9, hem-1, 18, K.b);
    if (out.kind==='armor') { for (let y=y0+3; y<y0+12; y+=3) g.hl(CX-6, y, 13, B.d); for (let y=y0+17; y<hem-1; y+=4) g.hl(CX-8, y, 16, B.d); const tr = ramp(out.trim || C.gold); g.vl(CX-3, y0+3, 9, tr.b); g.vl(CX+3, y0+3, 9, tr.b); }
    const O = ramp(out.belt || C.gold), yb = y0+12; g.rect(CX-8, yb, 17, 3, O.b); g.hl(CX-8, yb, 17, O.l); g.hl(CX-8, yb+2, 17, O.d);
    if (out.knot) { g.rect(CX-1, yb-1, 3, 5, ramp(out.knot).b); }
    if (out.emblem) out.emblem(g, CX-4, y0+5, P);
    if (out.sheen) R.sheen(g, CX-11, y0, 22, hem-y0+1, t, out.body);
    if (out.rainbow) R.rainbow(g, CX-11, y0, 22, hem-y0+1, t, c => c===B.b||c===B.l ? 1 : c===B.d ? 2 : 0);
  });
  /* scarf wrap around the shoulders */
  if (S.cape !== false) g.part(() => { g.rrect(CX-9, y0-2, 18, 5, 2, acc.b); g.hl(CX-8, y0+2, 16, acc.d); g.hl(CX-7, y0-2, 8, acc.l); g.rect(CX-9, y0+2, 4, 3, acc.b); g.p(CX-9, y0+4, acc.d); });

  /* head */
  if (S.head) S.head(g, hx, hy, P, A);
  else {
    const hair = ramp(S.hair || '#2a2438');
    g.part(() => { g.poly([[hx-6,hy-5],[hx-12,hy-1+Math.round(Math.sin(t*4)*1)],[hx-11,hy+4],[hx-6,hy+1]], hair.b); });   // ponytail
    g.part(() => { g.ovalS(hx-8, hy-8, 16, 16, hair); g.ovalS(hx-6, hy-4, 13, 11, skin, false, 0.72);
      g.rect(hx-6, hy-5, 12, 2, hair.b); [-6,-3,-2,3,5].forEach(d => g.p(hx+d, hy-3, hair.b)); g.rect(hx-8, hy-2, 2, 6, hair.b); g.vl(hx+7, hy-2, 5, hair.d); });
    R.face(g, P, hx, hy+1, { gap:6, eye:'dot', shine:true, my:4 });
  }
  if (L.head && L.head.draw) L.head.draw(g, A.head, P, L.head); else if (S.hat) S.hat(g, A.head, P);

  /* arms, sheathed katana, held item */
  const shY = y0+4, armLen = 10, slv = out.sleeve === undefined ? out.body : out.sleeve, mon = S.mon;
  g.part(() => { const h = armTo(g, CX-8, shY, P.aL, armLen, slv, skin, 5, 0.74); if (mon !== false) { const mx = Math.round(CX-8+Math.sin(P.aL)*5), my = Math.round(shY+Math.cos(P.aL)*5); g.rect(mx-1, my-1, 3, 3, WHITE); g.p(mx, my, ramp(slv).b); } });
  const hand = { x: Math.round(CX+8 + Math.sin(P.aR)*armLen), y: Math.round(shY + Math.cos(P.aR)*armLen) }; A.hand = hand;
  const swinging = P.item < 1.9 || P.air;
  if (!L.hand && S.sword !== false) {
    /* the katana rides at the hip in a dark lacquered scabbard; once it is drawn it is in the hand and nowhere else */
    if (!swinging) g.part(() => { const sx = CX+2, sy = y0+15; g.line(CX-9, sy+3, CX-22, sy+9, hex('#3a2c4a'), 2); g.line(CX-9, sy+5, CX-21, sy+10, hex('#241a30'), 1); g.p(CX-22, sy+9, C.gold.b); g.p(CX-21, sy+8, C.gold.b); g.p(CX-13, sy+5, hex('#c8372f')); g.p(CX-13, sy+6, hex('#c8372f'));
      g.line(sx+1, sy, sx+7, sy-3, hex('#3a2c4a'), 2); g.p(sx+4, sy-2, C.gold.b); g.rect(sx-1, sy-1, 3, 3, C.gold.b); });
    if (swinging) JV.items.byId.katana.draw(g, hand, P.item, P);
  } else if (L.hand && L.hand.draw) L.hand.draw(g, hand, P.item, P, L.hand);
  g.part(() => { armTo(g, CX+8, shY, P.aR, armLen, slv, skin, 5, 0.74); });
  if (out.shoulder) { const K = ramp(out.shoulder); [CX-12, CX+5].forEach(sx => g.part(() => { g.rrectS(sx, shY-4, 8, 6, 2, K); g.hl(sx+1, shY-1, 6, K.d); })); }
  if (S.front) S.front(g, P, A);
};

/* ================= sprite object ================= */
/* A Sprite owns one tiny canvas and redraws its character + loadout for a given pose. */
class Sprite {
  constructor(charId, loadout){
    this.g = new PX.G(); this.canvas = document.createElement('canvas'); this.canvas.width = PX.FW; this.canvas.height = PX.FH;
    this.set(charId, loadout);
  }
  set(charId, loadout){ this.charId = charId; this.loadout = loadout || {}; this.def = JV.characters.byId[charId] || JV.characters.list[0]; this.L = JV.items.resolve(this.loadout, this.def); return this; }
  draw(P){
    const g = this.g; g.clear();
    try { this.def.draw(g, P, this.L, this.def); } catch (err) { if (!this._warned) { console.error('sprite draw failed', this.charId, err); this._warned = true; } }
    g.toCanvas(this.canvas);
    return this.canvas;
  }
  /* the creature being ridden, drawn on its own canvas; null when on foot */
  mount(P){
    const m = this.L.mount; if (!m) return null;
    if (!this.mg) { this.mg = new PX.G(); this.mcanvas = document.createElement('canvas'); this.mcanvas.width = PX.FW; this.mcanvas.height = PX.FH; }
    const g = this.mg; g.clear();
    try { m.draw(g, P); } catch (err) { if (!this._mw) { console.error('mount draw failed', m.id, err); this._mw = true; } }
    g.toCanvas(this.mcanvas); return { canvas:this.mcanvas, lift:m.lift || 12 };
  }
}
R.Sprite = Sprite;
})();
