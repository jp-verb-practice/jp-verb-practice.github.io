/* ことばの旅人 — particles: bursts, coins, ambient scenery and cosmetic auras.
   Everything is drawn as chunky squares snapped to the sprite pixel grid so effects
   feel like part of the pixel art rather than a smooth overlay. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, rnd = (a,b) => a + Math.random()*(b-a), pick = JV.rand;
const FX = JV.fx = {};
const PETAL = ['#ffd6e2','#f7a9c0','#ffc0d0','#ffffff'], LEAF = ['#ee5a2e','#f79a3a','#ffd27a','#c93a2a'], GOLD = ['#fff0a0','#f2bf3e','#ffd86a'];

class Particles {
  constructor(){ this.list = []; this.max = 420; }
  add(p){ if (this.list.length >= this.max) this.list.shift(); p.life = 0; p.ttl = p.ttl || 1; p.size = p.size || 1; this.list.push(p); return p; }
  clear(){ this.list.length = 0; }
  update(dt){
    const L = this.list;
    for (let i=L.length-1; i>=0; i--) { const p = L[i]; p.life += dt;
      if (p.delay > 0) { p.delay -= dt; p.life = 0; continue; }
      if (p.to) {                                      // homing (coins flying to the purse)
        const k = Math.min(1, p.life/p.ttl), e = k*k*(3-2*k); p.x = p.x0 + (p.to[0]-p.x0)*e + Math.sin(k*Math.PI)*p.arc; p.y = p.y0 + (p.to[1]-p.y0)*e - Math.sin(k*Math.PI)*Math.abs(p.arc)*0.6;
        if (k >= 1) { L.splice(i,1); if (p.done) p.done(); } continue; }
      if (p.life >= p.ttl) { L.splice(i,1); continue; }
      p.vy = (p.vy||0) + (p.g||0)*dt; if (p.drag) { const d = Math.pow(p.drag, dt*60); p.vx *= d; p.vy *= d; }
      p.x += (p.vx||0)*dt + (p.wob ? Math.sin(p.life*p.wobF + p.ph)*p.wob*dt : 0); p.y += p.vy*dt;
      if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -0.45; p.vx *= 0.7; if (Math.abs(p.vy) < 14) p.vy = 0; }
    }
  }
  /* ctx is already scaled so 1 unit = 1 logical stage px; u = logical size of one sprite pixel */
  draw(ctx, u){
    const sn = v => Math.round(v/u)*u;
    for (const p of this.list) { if (p.delay > 0) continue;
      const k = p.life/p.ttl, a = p.to ? 1 : p.fade === false ? 1 : k > 0.7 ? 1-(k-0.7)/0.3 : (p.fadeIn ? Math.min(1, k/p.fadeIn) : 1);
      ctx.globalAlpha = Math.max(0, Math.min(1, a*(p.alpha ?? 1)));
      const x = sn(p.x), y = sn(p.y), s = p.size*u; ctx.fillStyle = p.col;
      switch (p.shape) {
        case 'star': { const t = Math.floor(p.life*10)%2; ctx.fillRect(x, y-s, s, s*3); ctx.fillRect(x-s, y, s*3, s); if (t) { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, s, s); } break; }
        case 'petal': { const f = Math.floor(p.life*6+p.ph)%4; ctx.fillRect(x, y, f%2 ? s*2 : s, f%2 ? s : s*2); break; }
        case 'leaf': drawLeaf(ctx, p, x, y, s); break;
        case 'coin': { const f = Math.floor(p.life*12+p.ph)%4, w = [3,2,1,2][f]; ctx.fillStyle = '#b57e17'; ctx.fillRect(x-w*u/2-u/2, y-2*u, (w+1)*u, 5*u); ctx.fillStyle = '#f2bf3e'; ctx.fillRect(x-w*u/2, y-1.5*u, w*u, 4*u); ctx.fillStyle = '#fff0a0'; ctx.fillRect(x-w*u/2, y-1.5*u, u, 2*u); break; }
        case 'ring': { const r = (p.r0 + (p.r1-p.r0)*k); ctx.fillRect(x-r, y-u/2, u, u); ctx.fillRect(x+r, y-u/2, u, u); ctx.fillRect(x-u/2, y-r, u, u); ctx.fillRect(x-u/2, y+r, u, u); const d = r*0.707; ctx.fillRect(x-d, y-d, u, u); ctx.fillRect(x+d, y-d, u, u); ctx.fillRect(x-d, y+d, u, u); ctx.fillRect(x+d, y+d, u, u); break; }
        case 'heart': ctx.fillRect(x, y, u, u); ctx.fillRect(x+2*u, y, u, u); ctx.fillRect(x, y+u, 3*u, u); ctx.fillRect(x+u, y+2*u, u, u); break;
        case 'bubble': ctx.fillRect(x+u, y, s, u); ctx.fillRect(x+u, y+s+u, s, u); ctx.fillRect(x, y+u, u, s); ctx.fillRect(x+s+u, y+u, u, s); ctx.fillStyle = '#fff'; ctx.fillRect(x+u, y+u, u, u); break;
        case 'note': ctx.fillRect(x, y, u*2, u*2); ctx.fillRect(x+u, y-u*4, u, u*5); ctx.fillRect(x+u*2, y-u*4, u*2, u); ctx.fillRect(x+u*3, y-u*3, u, u); break;
        case 'flame': { const f = Math.floor(p.life*9+p.ph)%2; ctx.fillRect(x, y, u*3, u*3); ctx.fillRect(x+u, y-u*(f+1), u, u*(f+1)); ctx.fillStyle = '#e8fbff'; ctx.fillRect(x+u, y+u, u, u); break; }
        case 'bolt': ctx.fillRect(x, y, u, u*2); ctx.fillRect(x+u, y+u*2, u, u*2); ctx.fillRect(x, y+u*4, u, u*2); break;
        case 'slash': { ctx.globalAlpha = (1-k)*0.95; const n = p.len|0; for (let i=0;i<n;i++){ const t = i/n - 0.5; ctx.fillRect(sn(p.x + t*p.dx), sn(p.y + t*p.dy - Math.sin((t+0.5)*Math.PI)*p.bow), u*(1+ (Math.abs(t)<0.3?1:0)), u*(1+(Math.abs(t)<0.3?1:0))); } break; }
        case 'text': { const sc = p.scale*(k<0.12 ? 0.6+k/0.12*0.6 : k<0.2 ? 1.2-(k-0.12)/0.08*0.2 : 1); PX.text(ctx, p.text, p.x - PX.textWidth(p.text, sc)/2, p.y, sc, p.col, p.outline || '#1d1830'); break; }
        case 'fish': { const dir = p.dir; ctx.fillRect(x-2*u, y-u, 5*u, 2*u); ctx.fillRect(x-dir*3*u-(dir>0?0:-u)*0, y-u*1.5, u, 3*u); ctx.fillStyle = p.col2; ctx.fillRect(x, y-u, 2*u, u); ctx.fillStyle = '#1d1830'; ctx.fillRect(x+dir*2*u, y-u, u, u); break; }
        /* 3.0 aura shapes (items6.js): drawn on the pixel grid, flap / flutter from p.f or the particle's age */
        case 'crane': { const d = p.dir || 1, f = p.f ?? (Math.floor(p.life*8 + (p.ph||0)) % 2), c2 = p.col2 || '#c8cfe0', P = (i, j, c) => { ctx.fillStyle = c; ctx.fillRect(x + (d > 0 ? i : -i)*u, y + j*u, u, u); };
          [-3,-2,-1,0,1].forEach(i => P(i, 0, p.col)); P(2, -1, p.col); P(3, -2, p.col); P(4, -2, p.beak || '#e8384a'); P(-4, -1, p.col);
          if (f) { P(-1, -1, c2); P(0, -1, c2); P(-1, -2, p.col); P(-2, -3, p.col); } else { P(-1, 1, c2); P(0, 1, c2); P(-1, 2, p.col); } break; }
        case 'bat': { const f = p.f ?? (Math.floor(p.life*11 + (p.ph||0)) % 2); ctx.fillRect(x, y, 2*u, 2*u); ctx.fillRect(x, y - u, u, u); ctx.fillRect(x + u, y - u, u, u);
          if (f) { ctx.fillRect(x - 2*u, y - u, 2*u, u); ctx.fillRect(x - 3*u, y - 2*u, u, u); ctx.fillRect(x + 2*u, y - u, 2*u, u); ctx.fillRect(x + 4*u, y - 2*u, u, u); }
          else { ctx.fillRect(x - 2*u, y, 2*u, u); ctx.fillRect(x - 3*u, y + u, u, u); ctx.fillRect(x + 2*u, y, 2*u, u); ctx.fillRect(x + 4*u, y + u, u, u); } break; }
        case 'moon': { const r = p.r || 5; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r*r - j*j)); ctx.fillRect(x - w*u, y + j*u, (w*2 + 1)*u, u); }
          ctx.fillStyle = p.col2 || '#e8d890'; ctx.fillRect(x - 2*u, y - u, 2*u, u); ctx.fillRect(x + u, y + 2*u, u, u); ctx.fillRect(x + 2*u, y - 3*u, u, u); ctx.fillRect(x - 3*u, y + 2*u, u, u);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x - (r - 1)*u, y - 2*u, u, 2*u); break; }
        case 'ofuda': { ctx.fillRect(x, y, 3*u, 6*u); ctx.fillStyle = p.col2 || '#d8303a'; ctx.fillRect(x, y, 3*u, u); ctx.fillRect(x + u, y + 2*u, u, 2*u); ctx.fillStyle = p.col3 || '#2a1f38'; ctx.fillRect(x + u, y + 5*u, u, u); break; }
        default: ctx.fillRect(x, y, s, s);
      }
    }
    ctx.globalAlpha = 1;
  }
  /* ---------- bursts ---------- */
  burst(x, y, n, o={}){ for (let i=0;i<n;i++){ const a = rnd(0, Math.PI*2), sp = rnd(o.s0||40, o.s1||160);
    this.add({ x, y, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp-(o.up||40), g:o.g ?? 320, drag:0.94, ttl:rnd(0.35, o.ttl||0.8), size:pick(o.sizes||[1,1,2]), col:pick(o.cols||GOLD), shape:o.shape||'sq', ph:rnd(0,6) }); } }
  dust(x, y, n=6, col='#e9dfc8'){ for (let i=0;i<n;i++) this.add({ x:x+rnd(-10,10), y:y-rnd(0,3), vx:rnd(-50,50), vy:rnd(-45,-10), g:60, drag:0.9, ttl:rnd(0.25,0.5), size:pick([1,2,2]), col, alpha:0.85 }); }
  ring(x, y, col='#fff', r1=40, u=2){ this.add({ x, y, shape:'ring', r0:6, r1, ttl:0.35, col }); }
  text(x, y, text, o={}){ return this.add({ x, y, vy:o.vy ?? -42, drag:0.93, ttl:o.ttl||1.0, shape:'text', text, scale:o.scale||2, col:o.col||'#fff7c2', outline:o.outline, fade:true }); }
  slash(x, y, w=70, h=-30, col='#ffffff'){ this.add({ x, y, shape:'slash', dx:w, dy:h, bow:10, len:22, ttl:0.22, col }); }
  coins(x, y, tx, ty, n, each){ for (let i=0;i<n;i++) this.add({ x, y, x0:x+rnd(-8,8), y0:y+rnd(-8,8), to:[tx,ty], arc:rnd(-60,60), ttl:rnd(0.45,0.8), delay:i*0.045, shape:'coin', col:'#f2bf3e', ph:rnd(0,4), done: each }); }
  confetti(x, y, n=40){ this.burst(x, y, n, { cols:['#f0564e','#f2bf3e','#6cbf4b','#4f8fe0','#f79ab1','#ffffff'], s0:80, s1:300, up:140, g:380, ttl:1.5, shape:'petal', sizes:[1,2] }); }
}
FX.Particles = Particles;

/* ---------- maple leaves: a small pixel leaf in three tones that turns over as it falls ---------- */
const LEAVES = {
  5: ['..#..', 'l.#.#', '#####', '.##d.', '..d..'],
  7: ['...#...', '.l.#.#.', 'l#####d', '.#####.', '#.###.d', '..#d#..', '...d...'],
  9: ['....#....', '...l##...', 'l..l##..#', 'l#.###.#d', '#l#####dd', '.#######.', '#.#####.d', '.#..d..d.', '....d....']
};
const TONES = new Map();
function tones(col){ let t = TONES.get(col); if (t) return t; const m = /^#([0-9a-f]{6})$/i.exec(col);
  if (!m) t = [col, col, col]; else { const n = parseInt(m[1], 16), ch = k => [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v)*k : v*(1 + k))))), css = a => `rgb(${a[0]},${a[1]},${a[2]})`; t = [col, css(ch(-0.3)), css(ch(0.28))]; }
  TONES.set(col, t); return t; }
function drawLeaf(ctx, p, x, y, s){
  const rows = LEAVES[p.leaf] || LEAVES[5], n = rows.length, t = tones(p.col), turn = Math.cos(p.life*(p.spin || 3.2) + p.ph), w = Math.max(1, Math.round(n*Math.abs(turn))), flip = turn < 0, x0 = x - Math.round(w/2)*s, y0 = y - Math.round(n/2)*s;
  for (let j=0; j<n; j++) { const row = rows[j]; for (let i=0; i<w; i++) { const c = row[Math.min(n-1, Math.floor((flip ? w-1-i : i)*n/w + (n/w)/2 - 0.5 + 0.5))]; if (c === '.') continue; ctx.fillStyle = c === 'd' ? t[1] : c === 'l' ? t[2] : t[0]; ctx.fillRect(x0 + i*s, y0 + j*s, s, s); } }
}

/* ---------- level glow: a soft halo in the sprite's own shape. draw() paints the sprite; px is the blur in canvas pixels ---------- */
FX.GLOWS = { red:'#ff3b30', blue:'#2f8bff', yellow:'#ffd60a' };
FX.glow = (c, id, T, px, draw) => {
  if (!id || id === 'off') return; const pulse = 1 + 0.16*Math.sin(T*3.2);
  c.save();
  if (id === 'rainbow') { for (let i=0;i<6;i++) { const a = T*1.5 + i*1.047; c.shadowColor = `hsl(${Math.round(T*110 + i*60) % 360} 100% 56%)`; c.shadowBlur = px*pulse; c.shadowOffsetX = Math.cos(a)*px*0.62; c.shadowOffsetY = Math.sin(a)*px*0.62; draw(); } }
  else { c.shadowColor = FX.GLOWS[id] || id; c.shadowBlur = px*pulse; draw(); draw(); c.shadowBlur = px*0.45*pulse; draw(); }
  c.restore();
};

/* ---------- cosmetic auras: called every frame with the wearer's position ---------- */
/* x,y = feet (logical px). h = character height. moving: true while dashing. acc: per-actor accumulator object */
FX.aura = (id, ps, x, y, dt, moving, acc) => {
  acc.t = (acc.t||0) + dt; acc.n = (acc.n||0) + dt;
  const every = (sec, fn) => { while (acc.n > sec) { acc.n -= sec; fn(); } };
  switch (id) {
    case 'petals': every(moving?0.04:0.22, () => ps.add({ x:x+rnd(-40,40), y:y-rnd(60,120), vx:rnd(-30,-8), vy:rnd(18,40), wob:30, wobF:3, ph:rnd(0,6), ttl:rnd(1.6,2.6), col:pick(PETAL), shape:'petal', size:1, fadeIn:0.1 })); break;
    case 'leaves': every(moving?0.05:0.26, () => ps.add({ x:x+rnd(-44,44), y:y-rnd(50,120), vx:rnd(-40,-10), vy:rnd(20,46), wob:44, wobF:2.4, ph:rnd(0,6), ttl:rnd(1.6,2.6), col:pick(LEAF), shape:'leaf', size:1, fadeIn:0.1 })); break;
    case 'snow': every(0.12, () => ps.add({ x:x+rnd(-50,50), y:y-rnd(90,130), vx:rnd(-8,8), vy:rnd(22,40), wob:18, wobF:2, ph:rnd(0,6), ttl:rnd(2,3), col:'#ffffff', size:pick([1,1,2]), fadeIn:0.1 })); break;
    case 'shabon': every(0.3, () => ps.add({ x:x+rnd(-30,30), y:y-rnd(10,50), vx:rnd(-10,10), vy:rnd(-40,-18), wob:20, wobF:2, ph:rnd(0,6), ttl:rnd(1.5,2.4), col:pick(['#bfe9ff','#ffd6f2','#d6ffd9']), shape:'bubble', size:pick([2,3,4]), fadeIn:0.1 })); break;
    case 'onpu': every(0.42, () => ps.add({ x:x+rnd(-26,26), y:y-rnd(60,90), vx:rnd(-12,12), vy:rnd(-34,-20), wob:26, wobF:4, ph:rnd(0,6), ttl:1.5, col:pick(['#fff7c2','#ffb3c8','#bfe9ff']), shape:'note', fadeIn:0.1 })); break;
    case 'hotaru': every(0.2, () => ps.add({ x:x+rnd(-55,55), y:y-rnd(10,110), vx:rnd(-14,14), vy:rnd(-12,12), wob:30, wobF:1.5, ph:rnd(0,6), ttl:rnd(1.2,2.2), col:pick(['#eaff8a','#c8f560','#fff7a8']), size:1, fadeIn:0.35 })); break;
    case 'sparkle': every(moving?0.05:0.2, () => ps.add({ x:x+rnd(-36,36), y:y-rnd(6,110), vy:-8, ttl:rnd(0.4,0.8), col:pick(['#fff7a8','#ffffff','#ffd86a']), shape:'star', size:1, fadeIn:0.2 })); break;
    case 'glow': every(0.3, () => ps.add({ x:x+rnd(-24,24), y:y-rnd(20,90), vy:-14, ttl:rnd(0.6,1.1), col:pick(['#ffd24a','#ffb347']), size:1, fadeIn:0.3 })); break;
    case 'spark': case 'inazuma': every(id==='spark'?0.4:0.14, () => ps.add({ x:x+rnd(-36,36), y:y-rnd(20,110), ttl:0.16, col:pick(['#fff7a8','#ffffff','#9fe4ff']), shape:'bolt', fade:false })); break;
    case 'foxfire': { every(0.1, () => { const a = acc.t*2.4 + (acc.k = (acc.k||0)+1)%3*2.094; ps.add({ x:x+Math.cos(a)*44, y:y-58+Math.sin(a)*20, vy:-26, ttl:0.6, col:pick(['#7fd8ff','#4fb6ff','#b8f0ff']), shape:'flame', ph:rnd(0,6) }); }); break; }
    case 'nijitrail': every(moving?0.012:0.09, () => { const hcol = `hsl(${(acc.t*220)%360} 90% 62%)`; ps.add({ x:x-rnd(8,20), y:y-rnd(4,84), vx:moving?-60:-14, vy:0, ttl:moving?0.7:0.5, col:hcol, size:2 }); }); break;
    case 'koi': { if (!acc.fish) acc.fish = [0, Math.PI]; every(0.03, () => { acc.fish.forEach((ph, i) => { const a = acc.t*1.7 + ph, fx = x+Math.cos(a)*50, fy = y-52+Math.sin(a)*18;
        ps.add({ x:fx, y:fy, ttl:0.05, fade:false, shape:'fish', dir:-Math.sin(a) > 0 ? 1 : -1, col:i ? '#ffffff' : '#f0564e', col2:i ? '#f0564e' : '#ffffff', alpha:0.9 });
        if (Math.random()<0.25) ps.add({ x:fx, y:fy, ttl:0.5, col:'#bfe9ff', size:1, alpha:0.6 }); }); }); break; }
    /* 2.0 auras (items5.js) */
    case 'yoihanabi': every(moving ? 0.5 : 0.85, () => { const cx = x+rnd(-42,42), cy = y-rnd(122,150), col = pick(['#ff6a6a','#ffd24a','#7fd0ff','#ff9ad0','#9fff9a']);
      ps.add({ x:cx, y:cy+40, vy:-122, ttl:0.32, col:'#fff7c2', size:1 });
      const col2 = pick(['#ff6a6a','#ffd24a','#7fd0ff','#ff9ad0','#9fff9a']);
      for (let i=0;i<18;i++){ const a = i/18*6.283, sp = i%2 ? 110 : 80; ps.add({ x:cx, y:cy, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp, g:50, drag:0.94, ttl:0.95, delay:0.32, col:i%2 ? col : col2, size:i%2 ? 2 : 1 }); }
      ps.add({ x:cx, y:cy, ttl:0.18, delay:0.32, col:'#ffffff', size:3 }); }); break;
    case 'rasen': every(0.03, () => { acc.k = (acc.k||0)+1; const s2 = acc.k%2, a = acc.t*3.2 + s2*Math.PI, h = (acc.t*52 + s2*60) % 120;
      ps.add({ x:x+Math.cos(a)*40, y:y-6-h, vx:-Math.sin(a)*40, vy:-30, ttl:1.0, col:pick(['#ff8ab0','#ffb3c8','#ffffff','#f7a9c0']), shape:'petal', size:pick([1,2]), fadeIn:0.1 }); }); break;
    case 'kazekiri': { every(0.016, () => { for (let r=0;r<2;r++){ const a = acc.t*3.4 + r*Math.PI;   /* each wisp lingers a moment, so the orbit leaves a ribbon behind it */
        ps.add({ x:x+Math.cos(a)*50, y:y-36-r*34+Math.sin(a)*13, ttl:0.32, col:'#ffffff', alpha:0.9, size:2 });
        ps.add({ x:x+Math.cos(a+0.05)*46, y:y-36-r*34+Math.sin(a+0.05)*12, ttl:0.22, col:'#bfe6ff', alpha:0.8, size:1 }); } });
      if (Math.random() < dt*1.2) ps.add({ x:x-50, y:y-rnd(20,80), vx:rnd(80,140), vy:rnd(-30,10), wob:30, wobF:4, ph:rnd(0,6), ttl:1.1, col:pick(LEAF), shape:'leaf', size:1 }); break; }
    case 'sumie': every(0.08, () => { const a = rnd(0,6.283), r = rnd(24,50), cx = x+Math.cos(a)*r, cy = y-62+Math.sin(a)*r*0.6, tx = -Math.sin(a), ty = Math.cos(a)*0.6, ink = pick(['#14101c','#2a2434','#3e3650']), ttl = rnd(0.8,1.2);
      for (let k=0;k<4;k++) ps.add({ x:cx + tx*k*4, y:cy + ty*k*4, vx:tx*30, vy:ty*30-6, drag:0.97, ttl:ttl - k*0.12, col:ink, size:k < 2 ? 3 : 2, alpha:0.9, fadeIn:0.1 });   /* a short brush stroke */
      if (Math.random() < 0.15) ps.add({ x:x+rnd(-36,36), y:y-rnd(30,100), ttl:1.0, col:'#d8303a', size:3, fadeIn:0.2 }); }); break;
    /* 3.0 auras (items6.js) — the first five are on the shop shelf from day one, the last three are earned */
    case 'senbazuru': { every(0.03, () => { for (let i = 0; i < 3; i++) { const a = acc.t*1.3 + i*2.094, cx = x + Math.cos(a)*48, cy = y - 72 + Math.sin(a)*14 + Math.sin(acc.t*2.6 + i*1.7)*6, f = Math.floor(acc.t*7 + i*1.3) % 2;
        ps.add({ x:cx, y:cy, ttl:0.035, fade:false, shape:'crane', dir:-Math.sin(a) > 0 ? 1 : -1, f, col:['#ffffff','#ffd6e2','#cfe6ff'][i], col2:['#d8dce8','#f7a9c0','#9fc4e8'][i], alpha:Math.sin(a) < 0 ? 0.6 : 1 }); } });
      if (Math.random() < dt*0.8) ps.add({ x:x + rnd(-40,40), y:y - rnd(50,100), vy:-10, ttl:0.6, col:'#fff3a8', shape:'star', size:1, fadeIn:0.2 }); break; }
    case 'suisei': every(0.016, () => { const a = acc.t*2.1, hx = x + Math.cos(a)*62, hy = y - 74 + Math.sin(a)*26 - Math.cos(a*0.5)*10;
      ps.add({ x:hx, y:hy, ttl:0.03, fade:false, col:'#ffffff', size:3 });
      ps.add({ x:hx + rnd(-2,2), y:hy + rnd(-2,2), vx:rnd(-8,8), vy:rnd(-6,6), ttl:rnd(0.45,0.75), col:pick(['#bfe9ff','#9fd0ff','#c9a6ff','#fff3a8']), size:pick([1,2,2]) });
      if (Math.random() < 0.08) ps.add({ x:hx, y:hy, vx:rnd(-30,30), vy:rnd(10,40), ttl:0.8, col:'#ffffff', shape:'star', size:1 }); }); break;
    case 'tsukimi': { const mx = x + 34, my = y - 134 + Math.sin(acc.t*1.2)*3;
      every(0.03, () => { ps.add({ x:mx, y:my, ttl:0.035, fade:false, shape:'moon', r:7, col:'#fff6c8', col2:'#efdc94' });
        const drift = ((acc.t*7) % 60) - 30, fade = 1 - Math.abs(drift)/30;   /* a wisp of cloud slides across the moon */
        for (let k = 0; k < 5; k++) ps.add({ x:mx + drift + (k - 2)*4, y:my + 4 + (k === 2 ? -2 : 0), ttl:0.035, fade:false, col:'#c8cce0', size:k === 2 ? 3 : 2, alpha:0.75*fade });
        for (let k = 0; k < 3; k++) ps.add({ x:mx - drift*0.7 + (k - 1)*4 - 6, y:my - 6, ttl:0.035, fade:false, col:'#d8dcec', size:2, alpha:0.55*fade }); });
      acc.b = (acc.b || 0) + dt; if (acc.b > 0.8) { acc.b = 0; const s = Math.random() < 0.5 ? -1 : 1; ps.add({ x:mx, y:my + 4, vx:s*rnd(40,70), vy:rnd(-10,25), wob:30, wobF:5, ph:rnd(0,6), ttl:1.5, col:'#2a2438', shape:'bat', fadeIn:0.15 }); }
      if (Math.random() < dt*2) ps.add({ x:x + rnd(-50,50), y:y - rnd(80,150), ttl:0.7, col:'#fff3c2', shape:'star', size:1, fadeIn:0.3 }); break; }
    case 'chanoyu': every(0.06, () => { ps.add({ x:x + rnd(-26,26), y:y - rnd(30,70), vx:rnd(-4,4), vy:-rnd(16,28), wob:20, wobF:1.6, ph:rnd(0,6), ttl:rnd(1.4,2), col:pick(['#ffffff','#f0fae8']), alpha:0.42, size:pick([3,3,4]), fadeIn:0.3 });
      if (Math.random() < 0.3) ps.add({ x:x + rnd(-40,40), y:y - rnd(80,125), vx:rnd(-14,14), vy:rnd(10,22), wob:26, wobF:3, ph:rnd(0,6), ttl:rnd(1.6,2.2), col:pick(['#6a9a2a','#8ab83a','#4a7a1a']), shape:'leaf', size:1, fadeIn:0.1 });
      if (Math.random() < 0.3) ps.add({ x:x + rnd(-22,22), y:y - rnd(10,50), vy:-rnd(20,34), wob:10, wobF:3, ph:rnd(0,6), ttl:1.1, col:'#bfe08a', shape:'bubble', size:2, alpha:0.8, fadeIn:0.1 }); }); break;
    case 'kane': { acc.k = (acc.k || 0) + dt; if (acc.k > (moving ? 1.0 : 1.7)) { acc.k = 0;
        [0, 0.22].forEach((dl, w) => { for (let i = 0; i < 30; i++) { const a = i/30*6.283; ps.add({ x:x + Math.cos(a)*8, y:y - 2 + Math.sin(a)*3, vx:Math.cos(a)*(78 - w*14), vy:Math.sin(a)*(26 - w*5), drag:0.985, ttl:1.0, delay:dl, col:w ? '#fff3a8' : '#ffd24a', size:1, alpha:0.85 }); } });
        for (let i = 0; i < 16; i++) { const a = i/16*6.283; ps.add({ x:x + Math.cos(a)*10, y:y - 64 + Math.sin(a)*10, vx:Math.cos(a)*60, vy:Math.sin(a)*60, drag:0.97, ttl:0.6, col:'#ffe9a0', size:1, alpha:0.6 }); } }
      if (Math.random() < dt*1.2) ps.add({ x:x + rnd(-30,30), y:y - rnd(70,110), vy:-22, wob:14, wobF:3, ph:rnd(0,6), ttl:1.3, col:pick(['#ffd24a','#fff3a8']), shape:'note', fadeIn:0.1 }); break; }
    case 'enso': { const per = 3.2, ph = acc.t % per, cx = x, cy = y - 58;   /* a gold-ink circle painted in one stroke, thick at the start and dry at the end */
      if (ph < 2.0) every(0.024, () => { const k = Math.min(1, (acc.t % per)/2.0), a = -2.2 + k*6.283*0.94, w = 1 - k*0.55, left = per - (acc.t % per) - 0.1;
        ps.add({ x:cx + Math.cos(a)*62, y:cy + Math.sin(a)*54, ttl:left, col:k > 0.8 && Math.random() < 0.4 ? '#c8901c' : '#ecb53c', size:w > 0.6 ? 4 : 3, alpha:0.95 });
        if (Math.random() < 0.45) ps.add({ x:cx + Math.cos(a)*62 + 1, y:cy + Math.sin(a)*54 - 1, ttl:left, col:'#fff3a8', size:1, alpha:0.9 });
        if (Math.random() < w*0.35) ps.add({ x:cx + Math.cos(a)*(57 + rnd(0,10)), y:cy + Math.sin(a)*(49 + rnd(0,10)), ttl:left, col:'#c8901c', size:1, alpha:0.85 });
        if (Math.random() < 0.06) ps.add({ x:cx + Math.cos(a)*62, y:cy + Math.sin(a)*54, vy:-20, ttl:0.8, col:'#ffffff', shape:'star', size:1 }); });
      else acc.n = 0;
      if (ph > 2.0 && ph - dt <= 2.0) { ps.add({ x:cx + 50, y:cy + 40, ttl:1.1, col:'#d8303a', size:5, alpha:0.95 }); ps.add({ x:cx + 52, y:cy + 42, ttl:1.1, col:'#fff3e0', size:2 }); }   /* and the red seal */
      break; }
    case 'homurabane': every(0.04, () => { const flap = Math.sin(acc.t*4.2);   /* two wings of flame from the shoulders: a leading edge and a ragged lower edge of feathers */
        [-1, 1].forEach(s => { for (let i = 1; i <= 5; i++) { const k = i/5, wx = x - 4 + s*(8 + 54*k), wy = y - 54 - 44*Math.sin(k*2.2) - flap*18*k + (s > 0 ? 0 : -3);
            ps.add({ x:wx + rnd(-3,3), y:wy + rnd(-3,3), vx:rnd(-8,8), vy:-rnd(4,16), ttl:rnd(0.16,0.26), col:k > 0.75 ? pick(['#fff3a8','#ffffff']) : k > 0.35 ? pick(['#ffd24a','#ffb347']) : pick(['#ff6a2a','#e8384a']), shape:'flame', ph:rnd(0,6), alpha:s > 0 ? 1 : 0.75 });
            if (i >= 2 && i <= 4) ps.add({ x:wx - s*4, y:wy + 14*(1 - k) + 10, vx:rnd(-6,6), vy:-rnd(4,14), ttl:rnd(0.18,0.28), col:pick(['#ff6a2a','#e8384a','#ffb347']), shape:'flame', ph:rnd(0,6), alpha:s > 0 ? 0.9 : 0.65 });
            if (i === 5) ps.add({ x:wx, y:wy + 6, vy:30, vx:s*-10, ttl:0.3, col:'#ff8a3a', size:1 }); } });
      if (Math.random() < 0.3) ps.add({ x:x + rnd(-30,30), y:y - rnd(10,60), vx:rnd(-10,10), vy:-rnd(40,70), ttl:0.9, col:pick(['#ffd24a','#ff8a3a']), size:1 }); }); break;
    case 'ofuda_wa': every(0.03, () => { for (let i = 0; i < 8; i++) { const ring = i % 2, a = (ring ? -1 : 1)*acc.t*1.6 + Math.floor(i/2)*1.571 + ring*0.785, cy = y - (ring ? 114 : 32),
        back = Math.sin(a) < 0, sway = Math.sin(acc.t*6 + i)*2;
      ps.add({ x:x + Math.cos(a)*50, y:cy + Math.sin(a)*14 + sway, ttl:0.035, fade:false, shape:'ofuda', col:'#fff8e8', col2:i % 4 === 1 ? '#ffd24a' : '#d8303a', alpha:back ? 0.5 : 1 }); }
      if (Math.random() < 0.3) ps.add({ x:x + rnd(-50,50), y:y - rnd(30,110), vy:-14, ttl:0.6, col:pick(['#ffd24a','#fff3a8','#ffffff']), shape:'star', size:1, fadeIn:0.2 }); }); break;
    default: {                                   // table-driven auras (see items2.js)
      const it = JV.items.byId[id], r = it && it.rec; if (!r) break; const cols = r.cols || ['#ffffff'], col = () => pick(cols), ph = () => rnd(0,6);
      switch (r.m) {
        case 'fall': every(r.rate*(moving?0.5:1), () => ps.add({ x:x+rnd(-46,46), y:y-rnd(70,125), vx:rnd(-24,-6), vy:r.vy ?? rnd(20,44), wob:r.wob ?? 32, wobF:2.6, ph:ph(), ttl:rnd(1.3,2.3), col:col(), shape:r.shape, size:r.size||1, fadeIn:0.1 })); break;
        case 'rise': every(r.rate, () => ps.add({ x:x+rnd(-30,30), y:y-rnd(8,70), vx:rnd(-8,8), vy:rnd(-44,-20), wob:18, wobF:3, ph:ph(), ttl:rnd(1,1.7), col:col(), shape:r.shape, size:r.size||1, fadeIn:0.15 })); break;
        case 'twinkle': every(moving ? r.rate*0.4 : r.rate, () => ps.add({ x:x+rnd(-40,40), y:y-rnd(6,112), vy:-6, ttl:rnd(0.4,0.8), col:col(), shape:r.shape, size:1, fadeIn:0.2 })); break;
        case 'wander': every(r.rate, () => ps.add({ x:x+rnd(-50,50), y:y-rnd(20,110), vx:rnd(-20,20), vy:rnd(-14,14), wob:40, wobF:3, ph:ph(), ttl:rnd(1.5,2.5), col:col(), shape:r.shape, size:1, fadeIn:0.2 })); break;
        case 'orbit': every(r.rate, () => { acc.k = (acc.k||0)+1; const a = acc.t*2.2 + (acc.k%3)*2.094, Rr = r.r || 44; ps.add({ x:x+Math.cos(a)*Rr, y:y-58+Math.sin(a)*Rr*0.45, vy:-22, ttl:0.55, col:col(), shape:r.shape, ph:ph() }); }); break;
        case 'streak': every(r.rate, () => { const sx = x+rnd(-20,70), sy = y-rnd(70,130); for (let i=0;i<5;i++) ps.add({ x:sx+i*4, y:sy-i*4, vx:-130, vy:130, ttl:0.45-i*0.05, col:cols[i ? 1+(i%(cols.length-1||1)) : 0] || cols[0], size:i ? 1 : 2 }); }); break;
        case 'galaxy': every(r.rate, () => { acc.k = (acc.k||0)+1; const rr = rnd(10,58), a = acc.t*0.8 + (acc.k%2)*Math.PI + rr*0.06; ps.add({ x:x+Math.cos(a)*rr, y:y-56+Math.sin(a)*rr*0.42, ttl:rnd(0.5,1), col:col(), shape:rr<22 ? 'star' : 'sq', size:1, fadeIn:0.3 }); }); break;
        case 'curtain': every(r.rate, () => { const u = rnd(-1,1); ps.add({ x:x+u*56, y:y-100+Math.sin(acc.t*1.5+u*4)*10, vy:rnd(14,30), ttl:rnd(0.7,1.2), col:cols[Math.floor((u+1)*2+acc.t) % cols.length], size:2, alpha:0.55, fadeIn:0.3 }); }); break;
        case 'dragons': every(0.03, () => { [0, Math.PI].forEach(p0 => { for (let sg=0; sg<6; sg++){ const a = acc.t*2 + p0 - sg*0.16; ps.add({ x:x+Math.cos(a)*50, y:y-54+Math.sin(a)*20+Math.sin(acc.t*6+sg)*2, ttl:0.05, fade:false, col:sg ? (sg%2 ? '#f2bf3e' : '#c88a1c') : '#fff3a8', size:sg===0 ? 3 : 2 }); } }); }); break;
      }
    }
  }
};

/* ---------- ambient scenery per level (drawn over the painted backgrounds) ---------- */
FX.AMBIENT = [null,
  { type:'steam' }, { type:'leaves', cols:['#9fce62','#c9e89a','#6f9f3e'], rate:0.5 }, { type:'leaves', cols:['#9fce62','#d8e78b','#6cbf4b'], rate:0.35 },
  { type:'petals', cols:['#ffffff','#ffd6f2','#c8b6ff','#fff3a8'], rate:0.3 }, { type:'motes' }, { type:'glint' }, { type:'glint' },
  { type:'petals', cols:PETAL, rate:0.14 }, { type:'motes' }, { type:'steam2' }
];
FX.ambient = (level, ps, W, H, dt, acc) => {
  const cfg = level && typeof level === 'object' ? level : FX.AMBIENT[level]; if (!cfg) return; acc.n = (acc.n||0) + dt;
  const every = (sec, fn) => { while (acc.n > sec) { acc.n -= sec; fn(); } };
  switch (cfg.type) {
    case 'birds': every(cfg.rate || 7, () => { const dir = Math.random() < 0.5 ? 1 : -1, y = H*rnd(0.06,0.3), sp = rnd(38,70)*dir, x0 = dir > 0 ? -20 : W+20, n = Math.floor(rnd(2,5));
        for (let i=0;i<n;i++){ const bx = x0 - dir*i*rnd(14,22), by = y + i*rnd(-7,9); [[0,0],[-3,-2],[3,-2],[-5,-3],[5,-3]].forEach(([dx,dy]) => ps.add({ x:bx+dx, y:by+dy, vx:sp, vy:0, ttl:(W+80)/Math.abs(sp), col:cfg.col || '#2a2f45', size:1, alpha:0.85 })); } }); break;
    case 'fireflies': every(0.22, () => ps.add({ x:rnd(0,W), y:H*rnd(0.45,0.86), vx:rnd(-10,10), vy:rnd(-8,4), wob:16, wobF:1.3, ph:rnd(0,6), ttl:rnd(2.2,4.2), col:pick(['#e9ff8a','#c8ff6a','#fff3a8']), size:pick([1,1,2]), alpha:0.9, fadeIn:0.5 })); break;
    case 'twinkle': every(0.16, () => ps.add({ x:rnd(0,W), y:H*rnd(0.02,0.34), ttl:rnd(0.5,1.1), col:pick(['#ffffff','#fff3c2','#bfe9ff']), shape:Math.random()<0.4?'star':'sq', size:1, alpha:0.85, fadeIn:0.4 })); break;
    case 'shooting': every(cfg.rate || 6, () => { const x = rnd(W*0.2,W), y = rnd(0,H*0.18); for (let i=0;i<9;i++) ps.add({ x:x+i*5, y:y-i*3, vx:-330, vy:200, ttl:0.75, delay:i*0.012, col:i<3?'#ffffff':'#bfe9ff', size:i<3?2:1, alpha:1-i*0.09 }); }); break;
    case 'butterflies': every(1.1, () => ps.add({ x:rnd(0,W), y:H*rnd(0.45,0.74), vx:rnd(-26,26), vy:rnd(-14,6), wob:22, wobF:5, ph:rnd(0,6), ttl:rnd(3,5), col:pick(['#ffffff','#fff3a8','#ffd6f2','#bfe9ff']), shape:'petal', size:1, alpha:0.95, fadeIn:0.2 })); break;
    case 'steam': every(0.09, () => ps.add({ x:W*rnd(0.42,0.86), y:H*rnd(0.6,0.72), vx:rnd(-6,6), vy:rnd(-26,-12), wob:14, wobF:1.2, ph:rnd(0,6), ttl:rnd(1.8,3), col:'#ffffff', size:pick([2,3,4]), alpha:0.22, fadeIn:0.3 })); break;
    case 'steam2': every(0.2, () => ps.add({ x:W*rnd(0.2,0.8), y:H*rnd(0.38,0.5), vx:rnd(-4,4), vy:rnd(-20,-10), wob:10, wobF:1.2, ph:rnd(0,6), ttl:rnd(1.5,2.5), col:'#fff3dc', size:pick([2,3]), alpha:0.18, fadeIn:0.3 })); break;
    case 'leaves': every(cfg.rate, () => ps.add({ x:rnd(0,W*1.1), y:-14, vx:rnd(-46,-14), vy:rnd(26,54), wob:40, wobF:2.2, ph:rnd(0,6), ttl:rnd(5,9), col:pick(cfg.cols), shape:'leaf', leaf:pick([5,7,7]), size:1, alpha:0.95 })); break;
    case 'petals': every(cfg.rate, () => ps.add({ x:rnd(0,W*1.15), y:-8, vx:rnd(-50,-16), vy:rnd(24,50), wob:36, wobF:2.6, ph:rnd(0,6), ttl:rnd(5,9), col:pick(cfg.cols), shape:'petal', size:1, alpha:0.95 })); break;
    case 'motes': every(0.3, () => ps.add({ x:rnd(0,W), y:rnd(H*0.15,H*0.8), vx:rnd(6,18), vy:rnd(-6,6), wob:10, wobF:1, ph:rnd(0,6), ttl:rnd(2,4), col:pick(['#fff3c2','#ffffff']), size:1, alpha:0.5, fadeIn:0.3 })); break;
    case 'snow': every(0.05, () => ps.add({ x:rnd(0,W*1.1), y:-6, vx:rnd(-22,-4), vy:rnd(34,70), wob:22, wobF:2, ph:rnd(0,6), ttl:rnd(5,8), col:'#ffffff', size:pick([1,1,2]), alpha:0.95 })); break;
    case 'neon': every(0.1, () => ps.add({ x:rnd(0,W), y:rnd(H*0.08,H*0.6), ttl:rnd(0.25,0.6), col:pick(['#ff4d8d','#4fd0ff','#ffd24a','#7dff8a','#c98aff']), size:pick([1,2]), alpha:0.8, fadeIn:0.3 })); break;
    case 'fireworks': every(1.4, () => ps.burst(rnd(W*0.1,W*0.9), rnd(50,170), 28, { cols:[pick(['#ff4d6d','#ffd24a','#4fd0ff','#7dff8a','#ff8ad0']),'#ffffff'], s0:40, s1:150, up:0, g:70, ttl:1.4, shape:'star', sizes:[1] })); break;
    case 'glint': every(0.12, () => ps.add({ x:rnd(W*0.05,W*0.95), y:H*rnd(0.4,0.56), ttl:rnd(0.3,0.7), col:'#ffffff', shape:Math.random()<0.3?'star':'sq', size:1, alpha:0.75, fadeIn:0.3 })); break;
  }
};
})();
