/* ことばの旅人 — 回転寿司, the conveyor-belt sushi level.
   Seen from the table: plates glide right → left along the belt. The plate carrying a word is the timer:
   answer before it slips under the kitchen curtain on the left. A correct answer pops the dome off and the
   dish flies to your character, who eats it in one happy bite.
   The restaurant is painted once into an image; the belt, the plates and everything that moves are drawn
   live on the stage canvas, so they line up at any screen width. */
(function(){
'use strict';
const JV = window.JV, SU = JV.sushi = {};
const rng = seed => () => (seed = (seed*1664525 + 1013904223) >>> 0) / 4294967296;
/* belt geometry, in stage units (the stage is 500 tall) */
const B = SU.B = { rail:214, top:222, plate:248, bottom:260, front:270, hatch:64 };
SU.scale = U => U*1.5;   /* dishes are drawn a little larger than the characters' pixels so they read at a glance */

/* ---------------- tiny pixel painter ---------------- */
function art(w, h, fn){ const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const r = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  const e = (cx, cy, rx, ry, col) => { g.fillStyle = col; for (let y = Math.floor(cy-ry); y <= Math.ceil(cy+ry); y++) for (let x = Math.floor(cx-rx); x <= Math.ceil(cx+rx); x++) { const dx = (x+0.5-cx)/rx, dy = (y+0.5-cy)/ry; if (dx*dx + dy*dy <= 1) g.fillRect(x, y, 1, 1); } };
  fn({ r, e, p:(x, y, col) => r(x, y, 1, 1, col), g }); return c; }
const RICE = ['#8a8494','#dcd8e4','#ffffff'], NORI = '#14201a';
const rice = d => { d.e(10, 9.5, 7.5, 3, RICE[0]); d.e(10, 9, 7, 2.6, RICE[1]); d.e(9, 8.6, 5, 1.6, RICE[2]); };
const FOODS = SU.FOODS = {
  maguro:{ jp:'まぐろ', draw:d => { rice(d); d.e(10, 6, 8.2, 3.2, '#6a0e1c'); d.e(10, 5.6, 7.6, 2.7, '#c8243a'); d.e(8, 5, 4, 1.2, '#ff7a8a'); } },
  salmon:{ jp:'サーモン', draw:d => { rice(d); d.e(10, 6, 8.2, 3.2, '#9a3a12'); d.e(10, 5.6, 7.6, 2.7, '#f0783a'); for (let x=4; x<17; x+=3) { d.p(x, 4, '#ffe0c8'); d.p(x+1, 5, '#ffe0c8'); d.p(x+2, 6, '#ffe0c8'); } } },
  tamago:{ jp:'たまご', draw:d => { rice(d); d.r(3, 3, 14, 5, '#b88a10'); d.r(3, 3, 14, 4, '#f2c83a'); d.r(4, 3, 12, 1, '#fff0a0'); d.r(9, 3, 2, 8, NORI); } },
  inari:{ jp:'いなり', draw:d => { d.e(10, 7.5, 8.5, 4.6, '#6a340c'); d.e(10, 7, 8, 4, '#c47a2a'); d.e(9, 5.6, 5.5, 2, '#e8a050'); [[6,7],[12,8],[9,9],[14,6],[5,9]].forEach(([x,y]) => d.p(x, y, '#9a5418')); } },
  ebi:{ jp:'えび', draw:d => { rice(d); d.e(9, 6, 8, 3, '#b8401c'); d.e(9, 5.6, 7.4, 2.5, '#ffffff'); for (let x=3; x<16; x+=3) d.r(x, 4, 2, 4, '#f26a3a'); d.r(16, 3, 3, 2, '#e0402a'); d.r(17, 5, 2, 2, '#e0402a'); } },
  ikura:{ jp:'いくら', draw:d => { d.r(3, 5, 14, 7, NORI); d.r(3, 5, 14, 1, '#2e4636'); for (let i=0;i<5;i++) { d.e(5+i*2.6, 4.2, 1.6, 1.6, '#e8501a'); d.p(4+i*2.6, 3, '#fff0c0'); } } },
  tekka:{ jp:'てっかまき', draw:d => { for (let i=0;i<3;i++) { const x = 4 + i*6; d.e(x, 7, 3, 3.4, NORI); d.e(x, 6.6, 2.3, 2.6, '#ffffff'); d.e(x, 6.6, 1.1, 1.3, '#d8243a'); } } },
  melon:{ jp:'メロンアイス', dessert:true, draw:d => { d.r(5, 8, 10, 4, '#cfe8f4'); d.r(6, 11, 8, 1, '#9cc4d8'); d.r(5, 8, 10, 1, '#ffffff'); d.e(10, 6, 5.6, 4.2, '#4f9a3c'); d.e(10, 5.6, 5, 3.6, '#8fdc6a'); d.e(8.6, 4.4, 2.2, 1.4, '#d6ff9a'); [[8,7],[12,6],[10,8],[13,4]].forEach(([x,y]) => d.p(x, y, '#3f7a2c')); d.e(14, 2.4, 1.5, 1.5, '#e0243a'); d.p(14, 1, '#ffb0b8'); d.r(15, 0, 1, 2, '#3a6a24'); } },
  purin:{ jp:'プリン', dessert:true, draw:d => { d.r(5, 4, 10, 7, '#c89a20'); d.r(5, 4, 10, 6, '#f6d466'); d.r(6, 4, 2, 6, '#fff0a8'); d.r(6, 2, 8, 3, '#5a2a0c'); d.r(7, 2, 5, 1, '#8a4a1a'); d.e(10, 1.2, 1.3, 1.2, '#e0243a'); } },
  edamame:{ jp:'えだまめ', draw:d => { for (let i=0;i<4;i++) { d.e(5+i*3.4, 8-(i%2), 3.2, 1.7, '#2f6a2a'); d.e(5+i*3.4, 7.6-(i%2), 2.6, 1.2, '#7ac850'); } } },
  ramen:{ jp:'ミニラーメン', draw:d => { d.e(10, 7, 8, 4, '#7a1a14'); d.e(10, 6.4, 7.4, 3, '#e0b070'); d.r(5, 5, 10, 1, '#fff0a0'); d.r(6, 6, 8, 1, '#ffe080'); d.e(13, 5, 1.8, 1.4, '#ffffff'); d.p(13, 5, '#f2c83a'); d.r(6, 4, 3, 1, '#2f8a3a'); } }
};
const FOOD_IDS = SU.FOOD_IDS = Object.keys(FOODS);
const sprites = {};
SU.food = id => sprites['f'+id] || (sprites['f'+id] = art(20, 13, FOODS[id].draw));
const PLATES = { blue:['#1e2c6a','#3a54b0','#7a96e8'], red:['#6a0e18','#c8283a','#ff8a8a'], gold:['#7a5210','#d9a441','#fff0a0'], black:['#14141c','#2e2e3a','#6a6a80'] };
SU.plate = kind => sprites['p'+kind] || (sprites['p'+kind] = art(28, 7, d => { const P = PLATES[kind] || PLATES.blue;
  d.e(14, 4.6, 13, 2.2, 'rgba(0,0,0,.28)'); d.e(14, 3.4, 13.5, 3, P[0]); d.e(14, 3, 13, 2.6, P[1]); d.e(14, 3, 10, 1.7, '#f4f6ff'); d.e(14, 2.8, 8, 1.1, '#ffffff'); d.r(4, 2, 4, 1, P[2]); }));
SU.dome = () => sprites.dome || (sprites.dome = art(26, 17, d => { const g = d.g;
  for (let y=0; y<17; y++) for (let x=0; x<26; x++) { const dx = (x+0.5-13)/12.5, dy = (y+0.5-16)/15.5; const r2 = dx*dx + dy*dy; if (r2 > 1 || y > 15) continue;
    const edge = r2 > 0.8; g.fillStyle = edge ? 'rgba(232,244,255,.85)' : (x - y === 5 || x - y === 6) ? 'rgba(255,255,255,.7)' : 'rgba(220,238,255,.16)'; g.fillRect(x, y, 1, 1); }
  d.r(11, 0, 4, 2, '#4a4458'); d.r(12, 0, 2, 1, '#9a94aa'); d.r(1, 15, 24, 1, 'rgba(255,255,255,.6)'); }));

/* ---------------- the restaurant, painted once (590 × 250, shown at 2×) ---------------- */
let bgURL = null;
SU.backdrop = () => { if (bgURL) return bgURL;
  const W = 590, H = 250, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), rnd = rng(17);
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  /* ceiling slats and lights */
  R(0, 0, W, 18, '#3a2416'); for (let x = -20; x < W + 20; x += 10) for (let y = 0; y < 18; y++) { const xx = x + Math.round(y*0.8); R(xx, y, 6, 1, y % 2 ? '#b07a44' : '#c88e52'); R(xx + 6, y, 1, 1, '#5a3a1e'); }
  [70, 220, 370, 520].forEach(x => { R(x-6, 4, 13, 5, '#fff4d0'); R(x-4, 5, 9, 3, '#ffffff'); g.fillStyle = 'rgba(255,240,200,.10)'; g.beginPath(); g.moveTo(x-6, 9); g.lineTo(x+7, 9); g.lineTo(x+40, 100); g.lineTo(x-40, 100); g.fill(); });
  /* warm wooden wall */
  for (let y = 18; y < 98; y++) for (let x = 0; x < W; x += 2) { const plank = Math.floor(x/42); R(x, y, 2, 1, x % 42 < 2 ? '#8a5a30' : ((plank*7 + (y>>3)) % 5 === 0 ? '#c99a62' : '#d6aa70')); }
  for (let i = 0; i < 40; i++) R(rnd()*W, 20 + rnd()*76, 6 + rnd()*14, 1, '#c08a52');
  /* a capsule-prize machine on the wall */
  const cap = (x) => { R(x, 24, 58, 50, '#e8f4ff'); R(x+2, 26, 54, 40, '#bfe2ff'); const cols = ['#ff7a9a','#ffd24a','#6ad8ff','#8aff9a','#c49aff','#ff9a4a']; for (let i = 0; i < 26; i++) { const bx = x + 7 + rnd()*44, by = 36 + rnd()*26; g.fillStyle = cols[i % 6]; g.beginPath(); g.arc(bx, by, 3.6, 0, 7); g.fill(); R(bx-1, by-2, 1, 1, '#ffffff'); }
    R(x, 24, 58, 2, '#ffffff'); R(x, 66, 58, 12, '#f6f6fa'); R(x+20, 69, 18, 6, '#2a2438'); R(x+24, 70, 10, 3, '#4a4458'); R(x-2, 78, 62, 3, '#c8c8d6'); g.fillStyle = '#e8384a'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('ガチャ', x+29, 22); };
  cap(28);
  /* menu posters */
  const poster = (x, y, w, h, seed, warm) => { const r = rng(seed); R(x-1, y-1, w+2, h+2, '#2a1a12'); R(x, y, w, h, '#fffaf0'); R(x, y, w, 7, warm ? '#c8283a' : '#2a3c8a');
    for (let i = 0; i < 6; i++) { const px = x + 3 + (i % 3)*((w-6)/3), py = y + 10 + Math.floor(i/3)*((h-13)/2), bw = (w-6)/3 - 3, bh = (h-13)/2 - 3; R(px, py, bw, bh, '#3a2a20');
      g.fillStyle = ['#f0783a','#c8243a','#f2c83a','#8fdc6a','#e0b070','#ffffff'][(i + seed) % 6]; g.beginPath(); g.ellipse(px + bw/2, py + bh*0.55, bw*0.34, bh*0.26, 0, 0, 7); g.fill(); R(px + 2, py + bh - 3, bw - 4, 1, '#ffe08a'); } };
  poster(118, 26, 66, 56, 3, true); poster(196, 28, 56, 52, 8, false); poster(420, 26, 70, 56, 11, true); poster(500, 30, 54, 50, 5, false);
  /* the order tablet */
  R(282, 30, 92, 58, '#f0ece4'); R(282, 30, 92, 2, '#ffffff'); R(287, 35, 82, 46, '#1e2a48'); for (let rr = 0; rr < 2; rr++) for (let i = 0; i < 4; i++) { R(291 + i*20, 39 + rr*20, 16, 16, '#3a4a70'); R(293 + i*20, 41 + rr*20, 12, 9, ['#e0465a','#ff9a5a','#ffe46a','#6ac84a','#8aa4f0','#f4ece0','#f79ab1','#8fdc6a'][rr*4 + i]); }
  R(350, 80, 18, 4, '#e0363e'); R(326, 88, 6, 10, '#c8c4bc');
  /* seat numbers */
  [[92, '22'], [262, '23'], [400, '24']].forEach(([x, n]) => { R(x, 82, 18, 13, '#fffaf0'); R(x, 82, 18, 1, '#c8c4bc'); g.fillStyle = '#2a2438'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText(n, x + 9, 92); });
  /* express shelf and sign strip */
  R(0, 97, W, 6, '#eef3fa'); R(0, 97, W, 1, '#ffffff'); R(0, 102, W, 1, '#a8b4c8'); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, 95, W, 2);
  R(0, 103, W, 4, '#14101a');
  /* behind the belt: a stainless panel (the belt itself is drawn live) */
  R(0, 107, W, 30, '#b9c3cf'); for (let x = 0; x < W; x += 3) R(x, 107, 1, 30, x % 6 ? '#c4ced9' : '#aeb8c4');
  /* counter front under the belt */
  R(0, 137, W, 4, '#e4eaf0'); R(0, 141, W, 34, '#2a2430'); for (let x = 0; x < W; x += 74) { R(x, 141, 2, 34, '#1a1620'); R(x + 30, 148, 22, 12, '#3a3448'); R(x + 31, 149, 20, 2, '#5a5468'); }
  R(0, 175, W, 3, '#140f16');
  /* the table: dark wood, the traveler walks along it */
  for (let y = 178; y < H; y++) for (let x = 0; x < W; x += 2) R(x, y, 2, 1, ((x*3 + y*7) % 23 < 3) ? '#4a3428' : ((y + Math.floor(x/9)) % 7 === 0 ? '#3a281e' : '#33241a'));
  R(0, 178, W, 2, '#6a4a36');
  /* soy sauce, a tissue box and a stack of clean plates */
  const props = x => { R(x, 186, 14, 20, '#1a1414'); R(x+3, 182, 8, 5, '#c8283a'); R(x+2, 188, 10, 12, '#3a1414'); R(x+3, 189, 3, 9, '#6a2a2a');
    R(x + 22, 184, 26, 18, '#26262e'); R(x + 24, 186, 22, 4, '#e8384a'); R(x + 30, 180, 12, 6, '#ffffff');
    for (let i = 0; i < 5; i++) { R(x + 56, 198 - i*3, 26, 3, i % 2 ? '#e6e2da' : '#f6f2ea'); R(x + 56, 200 - i*3, 26, 1, '#b8b2a8'); } };
  props(14); props(500);
  return bgURL = cv.toDataURL('image/png');
};

/* ---------------- the live belt ---------------- */
const KINDS = ['blue','blue','blue','red','black','gold'];
const pick = a => a[Math.floor(Math.random()*a.length)];
class Belt {
  constructor(LW){ this.off = 0; this.v = 0; this.deco = []; this.fly = []; this.lw = LW; let x = 120; while (x < LW + 80) { this.deco.push(Belt.dish(x)); x += 130 + Math.random()*110; } }
  static dish(x){ return { x, food: Math.random() < 0.86 ? pick(FOOD_IDS) : null, kind: pick(KINDS), dome: Math.random() < 0.45 }; }
  /* a word arrives: its plate is cleared of neighbours and given a dish of its own */
  claim(card){ const px = card.x + card.w/2; this.deco = this.deco.filter(p => Math.abs(p.x - px) > 78); card.dish = { food: pick(FOOD_IDS), kind: Math.random() < 0.3 ? 'red' : pick(KINDS) }; }
  step(dt, v, LW, cards){ this.lw = LW; this.v = v; const d = v*dt; this.off = (this.off + d) % 30;
    this.deco.forEach(p => { p.x -= d; }); this.deco = this.deco.filter(p => p.x > -60);
    let maxX = -999; this.deco.forEach(p => { maxX = Math.max(maxX, p.x); }); cards.forEach(c => { if (c && c.dish) maxX = Math.max(maxX, c.x + c.w/2); });
    if (maxX < LW + 30) { const x = Math.max(LW + 40, maxX + 130 + Math.random()*110); this.deco.push(Belt.dish(x)); }
    for (let i = this.fly.length - 1; i >= 0; i--) { const f = this.fly[i]; f.t += dt; if (f.t >= f.ttl) { this.fly.splice(i, 1); if (f.done) f.done(); } }
  }
  /* the dome pops off and the dish flies to the traveler's mouth */
  eat(card, tx, ty, done){ const px = card.x + card.w/2, py = B.plate - 8;
    this.deco.push({ x:px, food:null, kind:card.dish.kind, dome:false });
    this.fly.push({ type:'dome', x:px, y:py - 10, vx:(Math.random() - 0.5)*120, vy:-260, rot:0, vr:(Math.random() < 0.5 ? -1 : 1)*7, t:0, ttl:0.9 });
    this.fly.push({ type:'dish', food:card.dish.food, x0:px, y0:py, x1:tx, y1:ty, t:0, ttl:0.62, done }); }
  /* a plate the traveler did not answer in time slides under the curtain */
  lose(card){ this.deco.push({ x:card.x + card.w/2, food:card.dish ? card.dish.food : null, kind:card.dish ? card.dish.kind : 'blue', dome:true }); }
  draw(ctx, U, T, cards){
    const LW = this.lw, R = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }, s = SU.scale(U);
    R(0, B.rail, LW, 8, '#c9d2dc'); R(0, B.rail, LW, 2, '#f2f6fa'); R(0, B.rail + 6, LW, 2, '#8e99a6');
    R(0, B.top, LW, B.bottom - B.top, '#3a3f47'); R(0, B.top, LW, 2, '#555c66');
    for (let x = -this.off; x < LW + 30; x += 30) R(x, B.top + 2, 3, B.bottom - B.top - 2, '#2a2e34');
    R(0, B.bottom, LW, B.front - B.bottom, '#d7dee6'); R(0, B.bottom, LW, 2, '#ffffff'); R(0, B.front - 2, LW, 2, '#7d8894'); R(0, B.front, LW, 4, 'rgba(0,0,0,.22)');
    const plateAt = (x, kind, food, dome, alpha) => { const P = SU.plate(kind), pw = P.width*s, ph = P.height*s; ctx.globalAlpha = alpha ?? 1;
      ctx.drawImage(P, Math.round(x - pw/2), Math.round(B.plate - ph*0.6), pw, ph);
      if (food) { const F = SU.food(food), fw = F.width*s, fh = F.height*s; ctx.drawImage(F, Math.round(x - fw/2), Math.round(B.plate - fh + 2*s), fw, fh); }
      if (dome) { const D = SU.dome(), dw = D.width*s, dh = D.height*s; ctx.drawImage(D, Math.round(x - dw/2), Math.round(B.plate - dh + 3*s), dw, dh); }
      ctx.globalAlpha = 1; };
    this.deco.forEach(p => plateAt(p.x, p.kind, p.food, p.dome));
    cards.forEach(c => { if (!c || !c.dish) return; const x = c.x + c.w/2, cardBottom = c.y + (c.h || 60);
      plateAt(x, c.dish.kind, c.dish.food, true);
      /* the little stand that holds the word's card */
      R(Math.round(x - s/2), cardBottom, s, Math.max(0, B.plate - 16*s - cardBottom), '#4a4458'); R(Math.round(x - 3*s), cardBottom - s, 6*s, 2*s, '#2a2438'); });
    this.fly.forEach(f => { const k = f.t/f.ttl;
      if (f.type === 'dome') { const D = SU.dome(), dw = D.width*s, dh = D.height*s, x = f.x + f.vx*f.t, y = f.y + f.vy*f.t + 520*f.t*f.t; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - k); ctx.translate(x, y); ctx.rotate(f.vr*f.t); ctx.drawImage(D, -dw/2, -dh/2, dw, dh); ctx.restore(); }
      else { const F = SU.food(f.food), e = k*k*(3 - 2*k), x = f.x0 + (f.x1 - f.x0)*e, y = f.y0 + (f.y1 - f.y0)*e - Math.sin(k*Math.PI)*110, sc = 1 + Math.sin(k*Math.PI)*0.5 - k*0.55, fw = F.width*s*sc, fh = F.height*s*sc;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(k*9)*0.3); ctx.drawImage(F, -fw/2, -fh/2, fw, fh); ctx.restore(); } });
    /* kitchen curtains at either end: plates come out on the right and go home on the left */
    const noren = (x0, w, flip) => { R(x0, B.rail - 18, w, B.front - B.rail + 22, '#1b1410'); R(x0, B.rail - 22, w, 4, '#5a3a22');
      const n = 3; for (let i = 0; i < n; i++) { const sw = Math.round(Math.sin(T*1.6 + i*1.7)*1.5), xx = x0 + i*(w/n) + 1; R(xx + sw, B.rail - 18, w/n - 2, 46, '#26407c'); R(xx + sw, B.rail - 18, w/n - 2, 3, '#1a2c5a'); }
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x0 + w/2, B.rail + 4, 7, 0, 7); ctx.fill(); ctx.fillStyle = '#26407c'; ctx.beginPath(); ctx.arc(x0 + w/2 + (flip ? -2 : 2), B.rail + 4, 4.5, 0, 7); ctx.fill(); };
    noren(0, B.hatch, false); noren(LW - 46, 46, true);
  }
}
SU.Belt = Belt;
JV.LEVELS.push({ name:'回転寿司', reading:'かいてんずし', en:'Conveyor-Belt Sushi', def:'A sushi restaurant where little plates ride past on a conveyor belt. Take yours before it goes by!', proc:'kaiten', belt:true, bottom:34, get img(){ return SU.backdrop(); } });
})();
