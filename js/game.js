/* ことばの旅人 — the adventure: stage rendering, actors, the falling-word loop, rewards and menus.
   The core rules are the original game's: ten places, ten correct answers to cross each one,
   word cards fall from the sky, a missed card costs a heart, and a golden rival waits at the end. */
(function(){
'use strict';
const JV = window.JV, { $, $$, el, escHTML, clamp, lerp, rand, randInt, fmt } = JV;
const PX = JV.px, R = JV.rig, AN = JV.anim, FX = JV.fx, L = JV.lang, PR = JV.progress, AU = JV.audio, sfx = AU.sfx;
const G = JV.game = {};
const LH = 500, SCORE_KEY = 'verbs58FallingScoresV1', NEED = 10;
/* each journey visits ten of the twenty places, in a fresh order */
const sceneOf = n => run && run.arcade ? JV.LEVELS[run.arcade.scene] : JV.LEVELS[(run && run.scenes) ? run.scenes[n-1] : n];
const bossLvl = () => !!run && (run.arcade ? run.arcade.bossNow : run.level === 10);
const pickScenes = () => { const ids = []; for (let i=1;i<JV.LEVELS.length;i++) ids.push(i); for (let i=ids.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } const out = ids.slice(0, 10), b = out.findIndex(i => JV.LEVELS[i].belt); if (b === 9) [out[0], out[9]] = [out[9], out[0]]; return out; };
JV.LEVELS.forEach((l, i) => { if (l && !l.amb) l.amb = FX.AMBIENT[i]; });
/* every place has a second painting at another time of day (night, or morning for the two night scenes); each journey picks at random */
JV.LEVELS.forEach((l, i) => { if (l && !l.proc && l.img) { l.alt = l.img.replace(/\.webp$/, '-alt.jpg'); l.altTime = (i === 5 || i === 8) ? ['あさ','Morning'] : ['よる','Night']; } });
const sceneSrc = (sc, alt) => alt && sc.alt ? sc.alt : sc.img;
const isAlt = n => !!(run && run.alt && run.alt[run.arcade ? 0 : n-1] && sceneOf(n) && sceneOf(n).alt);
const DIFF = { easy:{ jp:'やさしい', en:'Easy', stars:1, mult:1, note:'Half a heart per miss' }, medium:{ jp:'ふつう', en:'Normal', stars:2, mult:1.25, note:'One heart per miss' },
               hard:{ jp:'むずかしい', en:'Hard', stars:3, mult:1.5, note:'Words fall 20% faster' }, extreme:{ jp:'げきむず', en:'Extreme', stars:4, mult:2, note:'One heart. No mistakes.' } };
/* koban come in 15% slower than they used to, so every purse feels earned */
const ECON = 0.85, coinMult = () => DIFF[run.diff].mult*ECON, econ = n => Math.max(1, Math.round(n*ECON));
const bi = (jp, en) => `<span class="bi"><b>${jp}</b><small>${en}</small></span>`;
const stars = n => '<span class="stars">' + '★'.repeat(n) + '</span>';
G.stars = stars; G.bi = bi; G.DIFF = DIFF;
DIFF.easy.loot = 1; DIFF.medium.loot = 1.15; DIFF.hard.loot = 1.2; DIFF.extreme.loot = 1.3;   /* harder roads: better odds of rare finds */
JV.LEVELS[9].start = 0.185;   /* Yokohama: start to the right of the flower planter */

let wrap, stage, canvas, ctx, overlay, promptLayer, hud, deck, input, hubEl;
let LW = 1180, scale = 1, k = 1, U = 2, T = 0, lastT = 0, mode = 'title';
const ps = new FX.Particles(), amb = new FX.Particles(), ambAcc = {};
const timers = []; const after = (sec, fn) => timers.push({ t:T+sec, fn });   // game-clock timers (immune to tab throttling)
let bgSrc = '';
let hero = null, boss = null, run = null, shake = 0, bgLevel = -1, floorY = 440, titleLeafAcc = { n:0 };

/* ================= actors ================= */
class Actor {
  constructor(charId, loadout, o={}){ this.sprite = new R.Sprite(charId, loadout); this.x = o.x||0; this.y = o.y||0; this.state = 'idle'; this.t0 = T; this.seed = Math.random()*9; this.size = o.size||1; this.flip = !!o.flip; this.acc = {}; this.aura = null; this.vis = true; this.queue = []; }
  get style(){ return this.sprite.def.move; }
  set(state, o={}){ this.state = state; this.t0 = T; this.then = o.then || null; this.next = o.next || null; if (o.from != null) { this.fromX = o.from; this.toX = o.to; } this.landed = false; return this; }
  dashTo(x, then){ this.set('dash', { from:this.x, to:x, then, next:this.rest||'idle' }); }
  update(dt){
    if (this.ov) { const o = this.ov, P = this.P = AN.pose(o.state, T - o.t0, T, this.seed, this.style); this.x = o.x; this.lift = o.lift || 0; this.flip = !!o.flip; if (o.rot) P.rot = (P.rot||0) + o.rot; P.sx = (P.sx||1)*(o.sx ?? 1); P.sy = (P.sy||1)*(o.sy ?? 1);
      const aura = this.aura; if (aura && this.vis && !o.hidden) FX.aura(aura, ps, this.x, this.y - this.lift, dt, true, this.acc); return; }
    const t = T - this.t0, P = this.P = AN.pose(this.state, t, T, this.seed, this.style), dur = AN.DUR[this.state];
    if (this.state === 'dash' || this.state === 'walkto') {
      if (this.state === 'walkto') { const d = this.toX - this.x, sp = 170*dt; Object.assign(P, AN.pose('walk', t, T, this.seed, this.style)); if (Math.abs(d) <= sp) { this.x = this.toX; this.finish(); } else this.x += Math.sign(d)*sp; }
      else { this.x = lerp(this.fromX, this.toX, P.travel); if (P.land && !this.landed) { this.landed = true; ps.dust(this.x, this.y, 7); sfx.land(); if (this.style === 'stomp') shake = Math.max(shake, 5); } }
    }
    if (dur && t >= dur && this.state !== 'walkto') this.finish();
    const aura = this.aura; if (aura && this.vis) FX.aura(aura, ps, this.x, this.y - (this.lift||0), dt, this.state === 'dash', this.acc);
  }
  finish(){ const then = this.then; this.then = null; this.state = this.next || this.rest || 'idle'; this.next = null; this.t0 = T; if (then) then(); }
  draw(c){
    if (!this.vis || !this.P) return; const o = this.ov; if (o && o.hidden) return; const P = this.P, u = U*this.size, sc = this.flip ? -1 : 1, A = o ? (o.alpha ?? 1) : 1;
    const img = this.sprite.draw(P), mt = this.sprite.mount(P), lift = mt ? mt.lift*u : 0, up = this.lift||0, at = (x, upp) => [Math.round(x*k)/k, Math.round((this.y - upp + P.oy*u)*k)/k], [dx, dy] = at(this.x, up);
    c.globalAlpha = A; c.fillStyle = 'rgba(20,16,36,.28)'; const sw = Math.max(4*u, (13 - Math.min(9, (-P.oy + up/u)*0.4))*u); c.beginPath(); c.ellipse(dx, this.y+u, sw, u*2.2, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    const blit = (x0, y0, alpha, rot, piv, fl, main) => { const s2 = fl ? -1 : 1; c.save(); c.globalAlpha = alpha; c.translate(x0, y0); if (piv) c.translate(0, -piv*u); c.rotate((rot||0)*s2); if (piv) c.translate(0, piv*u); c.scale((P.sx||1)*s2, P.sy||1);
      const put = () => { if (mt) c.drawImage(mt.canvas, -PX.CX*u, -PX.GY*u, PX.FW*u, PX.FH*u); c.drawImage(img, -PX.CX*u, -PX.GY*u - lift, PX.FW*u, PX.FH*u); };
      if (main && alpha > 0.99 && this.glow) FX.glow(c, this.glow, T, 5.5*u*k, put); put(); c.restore(); };
    const rot = P.rot || 0, piv = o ? o.piv : 0;
    if (this.ghosts) this.ghosts.forEach(gh => { const [gx, gy] = at(gh.x, gh.up || 0); blit(gx, gy, gh.a*A, gh.rot ?? rot, gh.piv ?? piv, gh.flip ?? this.flip, false); });
    if (this.style === 'blur' && this.state === 'dash' && P.travel > 0.05 && P.travel < 1) { blit(dx - 46*sc, dy, 0.18, rot, 0, this.flip); blit(dx - 24*sc, dy, 0.36, rot, 0, this.flip); }
    blit(dx, dy, A, rot, piv, this.flip, true);
  }
}
G.Actor = Actor;
function makeHero(){ const id = PR.char(), lo = PR.loadout(id), a = new Actor(id, lo, { x:hero ? hero.x : 120, y:floorY }); a.aura = JV.items.auraOf(a.sprite.L, a.sprite.def); a.glow = PR.glowOf(id); return a; }
G.refreshHero = () => { if (!hero) return; const x = hero.x, st = hero.state, t0 = hero.t0, fl = hero.flip, up = hero.lift; hero = makeHero(); hero.x = x; hero.y = floorY; hero.state = st === 'dash' ? 'idle' : st; hero.t0 = t0; hero.flip = fl; hero.lift = up; };
G.heroAura = a => { const Lr = a.sprite.L; return (Lr.fx && Lr.fx.fx) || (Lr.hand && Lr.hand.aura) || (Lr.back && Lr.back.aura) || a.sprite.def.aura || null; };

/* ================= stage layout + render loop ================= */
/* the height the controls really need. On phones the controls stretch to fill the screen, so their own height cannot be used: that fed back into the stage size and shrank it on every pass. */
function deckNatural(){ const t = deck.getBoundingClientRect().top; let b = t; for (const c of deck.children) { if (c.offsetHeight) b = Math.max(b, c.getBoundingClientRect().bottom); } return Math.ceil(b - t + (parseFloat(getComputedStyle(deck).paddingBottom) || 0)); }
function layout(){
  if (!wrap || wrap.offsetParent === null) return;
  const card = $('#gameCard'), theatre = card.classList.contains('theatre'), menu = wrap.classList.contains('menu');
  let W = wrap.clientWidth, W0 = 0; if (W < 20) return;
  let H; const vv = window.visualViewport, shrunk = theatre && vv && window.innerHeight - vv.height > 80, vh = shrunk ? vv.height : window.innerHeight;
  if (shrunk) { card.style.height = vv.height + 'px'; card.style.top = vv.offsetTop + 'px'; card.style.bottom = 'auto'; } else if (card.style.height) { card.style.height = ''; card.style.top = ''; card.style.bottom = ''; }
  if (theatre) { card.style.maxWidth = ''; const cs = getComputedStyle(card), side = cs.flexDirection === 'row';   /* landscape phone: stage on the left, controls on the right */
    H = Math.max(shrunk ? 110 : 160, vh - (side ? 0 : deckNatural()) - (parseFloat(cs.paddingTop)||0) - (parseFloat(cs.paddingBottom)||0) - 4); const a = W < 820 ? clamp(W/H, 1.05, 2.36) : 2.36; LW = Math.round(LH*a); scale = Math.min(W/LW, H/LH); H = Math.min(H, LH*scale); }
  else { card.style.maxWidth = ''; let W1 = wrap.clientWidth; const a = clamp(W1/330, 1.3, 2.36); LW = Math.round(LH*a); scale = W1/LW; H = LH*scale;
    const room = window.innerHeight - (wrap.getBoundingClientRect().top + window.scrollY) - deck.offsetHeight - 14;   /* keep stage + controls on one screen */
    if (H > room && room > 230 && W1 > 700) { card.style.maxWidth = Math.round(room*LW/LH) + 'px'; W1 = wrap.clientWidth; scale = W1/LW; H = LH*scale; }
    W0 = W1; if (menu && !(room > 230 && W1 > 700)) { const need = Math.min(overlay.scrollHeight+8, window.innerHeight*0.86); if (need > H) { H = need; scale = Math.max(scale, H/LH); } } }
  if (W0) W = W0;
  wrap.style.height = Math.round(H)+'px';
  stage.classList.toggle('narrow', LW < 900); stage.classList.toggle('tiny', LW < 640);
  stage.style.width = LW+'px'; stage.style.transform = `translate(${(W-LW*scale)/2}px, ${(H-LH*scale)/2}px) scale(${scale})`;
  const dpr = Math.min(window.devicePixelRatio||1, 3); k = scale*dpr;
  const cw = Math.round(LW*k), chh = Math.round(LH*k); if (canvas.width !== cw || canvas.height !== chh) { canvas.width = cw; canvas.height = chh; }
  const upx = Math.max(1, Math.round(2.2*k)); U = upx/k;
  computeFloor();
  if (mode === 'title' && hero && hero.state !== 'dash') { if (tm.moved) { const b = titleBounds(); hero.x = clamp(hero.x, b[0], b[1]); } else hero.x = titleX(); }
}
/* on a narrow phone the stage is cropped at the sides: keep the title hero inside the part you can see */
const titleX = () => { const vis = Math.min(LW, wrap.clientWidth/scale); return (LW - vis)/2 + Math.max(74, vis*0.2); };
function computeFloor(){
  const lvl = mode === 'title' || mode === 'setup' ? 0 : (run ? run.level : 0);
  if (!lvl) { floorY = LH - 95*Math.max(LW/1279, LH/720); }   /* the title painting is anchored to its bottom edge, so the stone path is always under the hero's feet */
  else { const sc = sceneOf(lvl); if (sc.proc) floorY = LH - sc.bottom; else { const s = Math.max(LW/1672, LH/941), crop = (941*s - LH)/2; floorY = LH - ((82 + sc.bottom)/0.7057*s - crop); } }
  if (hero) hero.y = floorY; if (boss) boss.y = floorY;
}
function setBg(level){
  const sc = level ? sceneOf(level) : null, src = sc ? sceneSrc(sc, isAlt(level)) : 'assets/scenes/game-title-bg.jpg', a = $('#bgA'), b = $('#bgB');
  if (level === bgLevel && src === bgSrc) return; bgLevel = level; bgSrc = src;
  const front = a.classList.contains('show') ? a : b, back = front === a ? b : a;
  back.classList.toggle('pix', !!(sc && sc.proc)); back.classList.toggle('low', !level);
  back.onload = () => { back.classList.add('show'); front.classList.remove('show'); }; back.src = src; if (back.complete) back.onload();
  amb.clear(); computeFloor();
}
function loop(now){ requestAnimationFrame(loop); frame(now); }
function frame(now){
  const tt = now/1000, dt = Math.max(0, Math.min(0.05, tt - lastT || 0.016)); lastT = tt; T += dt;
  if (!canvas || wrap.offsetParent === null || $('#gameCard').classList.contains('in-hub')) return;
  for (let i=timers.length-1; i>=0; i--) if (timers[i].t <= T) { const f = timers[i].fn; timers.splice(i,1); f(); }
  if (mode === 'playing') stepGame(dt); else stepTitle(dt);
  if (!run || !run.paused) stepSpecial(dt); stepShots(dt); stepBig(dt);
  if (belt) { const sm = run ? (T < (run.freezeUntil||0) ? 0 : T < (run.slowUntil||0) ? 0.45 : 1) : 0, live = mode === 'playing' && run && !run.paused && !run.pendingMiss && !run.over; belt.step(dt, live ? (run.cur ? run.cur.speed : speed())*beltK()*sm : 0, LW, run ? [run.cur, run.cur2] : []); }
  if (hero) hero.update(dt); if (boss) boss.update(dt); stepPet(dt);
  const still = PR.settings().reduceMotion;
  if (!still) { if (bgLevel > 0) ambientAll(dt); else { titleLeafAcc.n += dt; while (titleLeafAcc.n > 0.42) { titleLeafAcc.n -= 0.42; amb.add({ x:Math.random()*LW*1.15, y:-24, vx:-18-Math.random()*34, vy:24+Math.random()*26, wob:52, wobF:1.6+Math.random()*0.9, ph:Math.random()*6, ttl:8+Math.random()*5, col:rand(['#e8482a','#f0702c','#f79a3a','#ffc94f','#c93a2a']), shape:'leaf', leaf:rand([7,9,9]), spin:2+Math.random()*1.6, size:1, alpha:1 }); } } }
  amb.update(dt); ps.update(dt*(SP ? SP.psScale : 1));
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,canvas.width,canvas.height); ctx.imageSmoothingEnabled = false;
  const sx = shake > 0.3 && !still ? (Math.random()-0.5)*shake : 0, sy = shake > 0.3 && !still ? (Math.random()-0.5)*shake : 0; shake *= Math.pow(0.02, dt);
  ctx.setTransform(k,0,0,k,sx*k,sy*k);
  amb.draw(ctx, U);
  if (belt) belt.draw(ctx, U, T, run ? [run.cur, run.cur2] : []);
  drawOverlay(); drawBig('back'); drawSpecial('back');
  if (boss) boss.draw(ctx); if (pet) pet.draw(ctx); if (hero) hero.draw(ctx);
  drawSpecial('front'); drawBig('front');
  ps.draw(ctx, U); drawShots(); drawBolts(dt);
}

/* ================= streak specials: every character has a signature move =================
   On every multiple of a character's streak number (samurai: 8 in a row; everyone else 7–10) the usual hop to the
   next spot becomes a show: Sora rides a tidal wave, Beni spins up a crimson tornado in slow motion, Kin calls down
   lightning and leaps… Falling words hold still while it plays. Effects are drawn live in chunky pixels. */
const eIO = t => t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2, eOut = t => 1 - Math.pow(1 - t, 3), segT = (t, a, b) => clamp((t - a)/(b - a), 0, 1), arcY = (t, h) => 4*h*t*(1 - t);
const SPX = (jp, en, at, fx, o) => Object.assign({ jp, en, at, fx }, o || {});
const BLUE = ['#0e2a6a','#1f50b0','#3c86e0','#9ad6ff','#ffffff'], REDS = ['#4a0812','#9c1428','#e0362e','#ff8a4a','#ffd0a0'], TEAL = ['#0a3a3a','#117a78','#3cc0b0','#a8f0e0','#ffffff'];
const SPECIALS = G.SPECIALS = {
  samurai_ai:     SPX('おおなみのり', 'Tidal Wave', 8, 'wave', { cols:BLUE }),
  samurai_beni:   SPX('ぐれんせんぷう', 'Crimson Tornado', 8, 'whirl', { cols:REDS, tint:'#ff2a2a', slow:0.35, dur:3.6, spin:7 }),
  samurai_sui:    SPX('うずしお', 'Whirlpool', 8, 'vortex', { cols:TEAL }),
  samurai_kin:    SPX('らいこうちょうやく', 'Thunder Leap', 8, 'lightning', { cols:['#6a3c0c','#e8b236','#fff06a','#ffffff'] }),
  samurai_rai:    SPX('いなずまたつまき', 'Thunder Tornado', 8, 'whirl', { cols:['#04123a','#1440b0','#2f8cff','#9ae6ff','#ffffff'], tint:'#2a7aff', slow:0.4, dur:3.8, spin:8, storm:true }),
  samurai_yukari: SPX('ふじふぶき', 'Wisteria Storm', 8, 'vanish', { kind:'petal', cols:['#c4a0f0','#8a5ad0','#f0e0ff','#ffffff'] }),
  samurai_midori: SPX('ちくりんしっぷう', 'Bamboo Cyclone', 8, 'dash', { trail:'leaf', cols:['#2d7a47','#6ac84a','#c8f08a','#ffffff'] }),
  samurai_momo:   SPX('ももはなび', 'Peach Blossom Burst', 8, 'leap', { land:'bloom', cols:['#ffb3c8','#ff7aa0','#fff0f4','#ffd24a'] }),
  samurai_gin:    SPX('みかづきぎり', 'Moonlit Crescent', 8, 'crescent', { cols:['#2a3450','#8ea0c0','#d8e4f4','#ffffff'] }),
  samurai_sumi:   SPX('かげぶんしん', 'Shadow Clones', 8, 'clones', { cols:['#0a0812','#2a2438','#d6404a','#ffffff'] }),
  niji:           SPX('にじのかけはし', 'Rainbow Bridge', 8, 'rainbow'),
  onigiri:        SPX('おにぎりころがし', 'Rice Roll', 7, 'roll', { cols:['#ffffff','#f6f4fa','#1e3024'] }),
  dango:          SPX('さんしょくはね', 'Triple Bounce', 9, 'bounce3', { cols:['#f4a8c0','#f6f4fa','#9ccc5a'] }),
  kinoko:         SPX('ほうしジャンプ', 'Spore Puff', 7, 'leap', { launch:'puff', cols:['#d6404a','#fff6ea','#e8e0ff','#ffd6e6'] }),
  kaeru:          SPX('はすのはだいジャンプ', 'Lily-Pad Mega Hop', 7, 'leap', { launch:'lily', cols:['#2c6a3a','#6cb84a','#bff0ff','#ffffff'] }),
  takenoko:       SPX('たけのこはっしゃ', 'Bamboo Catapult', 8, 'leap', { launch:'sprout', cols:['#123a1a','#2a6a2a','#4f9a3c','#9ad06a'] }),
  shiba:          SPX('ぜんりょくしっそう', 'Zoomies', 7, 'dash', { trail:'zoom', cols:['#e89a4a','#ffffff','#ffd06a','#f4e8d8'] }),
  tanuki:         SPX('ドロンへんげ', 'Leaf Transform', 9, 'vanish', { kind:'leafsmoke', cols:['#2c6a3a','#4f9a50','#d8d4e4','#9a7048'] }),
  taiyaki:        SPX('そらおよぎ', 'Sky Swim', 8, 'swim', { cols:['#3a86e0','#9ad6ff','#ffffff','#d8903a'] }),
  sushi:          SPX('わさびロケット', 'Wasabi Rocket', 8, 'leap', { launch:'rocket', cols:['#2f7a2a','#7ad04a','#d6ff9a','#ffffff'] }),
  suika:          SPX('なつわり', 'Summer Smash', 8, 'leap', { land:'smash', cols:['#38a040','#e83a4a','#1a1424','#ff8a9a'] }),
  usagi:          SPX('つきのはねうさぎ', 'Moon Hop', 8, 'leap', { launch:'moon', cols:['#fff6c0','#ffe08a','#ffffff','#c8d8f0'] }),
  saru:           SPX('かんけつせん', 'Geyser Launch', 8, 'leap', { launch:'geyser', cols:['#6aa0c8','#c8e4f4','#ffffff','#9ad6ff'] }),
  kitsune:        SPX('きつねびのたび', 'Foxfire Flight', 9, 'vanish', { kind:'fox', cols:['#1a3a8a','#3a8ae8','#8ad8ff','#e0ffff'] }),
  neko:           SPX('ねこまっしぐら', 'Great Pounce', 7, 'leap', { launch:'pounce', cols:['#b06a3a','#f4ece0','#f49aa0','#ffffff'] }),
  matcha:         SPX('ちゃのゆうず', 'Tea Whirl', 9, 'whirl', { cols:['#2a4a12','#5a8a24','#88b83a','#c4e878','#ffffff'], tint:'#6ac84a', slow:0.6, dur:3.2, small:true, spin:9 }),
  momiji:         SPX('もみじおろし', 'Maple Gale', 8, 'dash', { trail:'maple', cols:['#c93a2a','#ee5a2e','#ffd27a','#ffffff'] }),
  kappa:          SPX('かわながれ', 'River Slide', 8, 'dash', { trail:'stream', cols:['#1c5a62','#2f8e8e','#6cc8b8','#ffffff'] }),
  daruma:         SPX('ななころびやおき', 'Seven Falls, Eight Rises', 10, 'tumble', { cols:['#d83a3a','#e8b236','#ffffff'] }),
  ramen:          SPX('ゆげロケット', 'Noodle Whip', 9, 'dash', { trail:'noodle', cols:['#f2c83a','#fff0a0','#ffffff','#e0b070'] }),
  sakura:         SPX('さくらふぶき', 'Sakura Storm', 8, 'vanish', { kind:'petal', cols:['#ffd6e2','#f7a9c0','#ffffff','#ff8ab0'] }),
  oni:            SPX('おにのじならし', 'Oni Quake', 8, 'leap', { land:'quake', cols:['#8a2a1a','#c8372f','#ffb347','#5a4a40'] }),
  fuji:           SPX('ふじのふんか', 'Mountain Eruption', 10, 'leap', { launch:'eruption', slow:0.6, cols:['#4f78c0','#ffffff','#ff8a3a','#ffd06a','#8a849a'] }),
  chochin:        SPX('ちょうちんながし', 'Lantern Drift', 9, 'leap', { launch:'lantern', cols:['#e9503a','#ffd24a','#fff3a8','#ffffff'] }),
  tsuru:          SPX('せんねんのまい', 'Thousand-Year Soar', 10, 'leap', { launch:'soar', cols:['#ffffff','#e8384a','#fff6c0','#c8d8f0'] }),
  ninja:          SPX('しゅりけんのじゅつ', 'Shuriken Storm', 7, 'ninja', { cols:['#3a3448','#8a849a','#d8d4e4','#d6404a'] }),
  hayate:         SPX('むげんざん', 'Phantom Thousand Cuts', 8, 'hayate', { cols:['#161226','#3e3858','#d8303a','#ffffff','#9fe4ff'] }),
  kyubi:          SPX('きゅうびのほむら', 'Nine-Tail Inferno', 9, 'vanish', { kind:'fox', nine:true, cols:['#1a3a8a','#3a8ae8','#8ad8ff','#e0ffff'] }),
  ryu:            SPX('りゅうのぼり', 'Dragon Ascent', 10, 'leap', { launch:'dragon', cols:['#1f6a4a','#3cc07a','#ffd24a','#fff6c0'] }),
  _default:       SPX('ひっさつ', 'Special Move', 8, 'leap', { launch:'pounce', cols:['#ffd24a','#ffffff','#ff8a3a','#fff3a8'] })
};
/* the ninja's everyday moves: a forward roll or a flying kick, with a star thrown at the word */
const MINI = { flip:SPX('', '', 0, 'flip', { dur:0.78, mini:true, cols:['#ffffff','#fff3a8','#ffd24a'] }), twirl:SPX('', '', 0, 'twirl', { dur:0.85, mini:true, cols:['#ffffff','#9fe4ff','#ffb3c8','#fff3a8'] }), roll:SPX('', '', 0, 'roll', { dur:0.62, mini:true, cols:['#3a3448','#8a849a','#d8d4e4'] }), blink:SPX('', '', 0, 'blink', { dur:0.7, mini:true, cols:['#161226','#d8303a','#ffffff','#9fe4ff'] }), kick:SPX('', '', 0, 'kick', { dur:0.62, mini:true, cols:['#3a3448','#8a849a','#d8d4e4'] }) };
/* leap timing per take-off: preparation, time in the air, peak height */
const LEAPS = { pounce:[0.45,0.7,70], puff:[0.35,0.85,90], lily:[0.35,1.0,150], sprout:[0.7,0.9,140], rocket:[0.55,0.9,150], moon:[0.35,1.5,170,1], geyser:[0.7,0.9,160],
  eruption:[1.0,1.1,190], lantern:[0.4,1.5,120,1], soar:[0.45,1.6,170,1], dragon:[0.5,1.6,190,1], bloom:[0.35,0.9,110], smash:[0.3,0.9,100], quake:[0.35,0.8,110] };
const specialOf = id => SPECIALS[id] || SPECIALS._default;
let SP = null; const SHOTS = [], BIGFX = [];
G._special = () => SP;
function specialDur(d){ if (d.dur) return d.dur; if (d.fx === 'leap') { const L = LEAPS[d.launch || d.land] || LEAPS.pounce; return L[0] + L[1] + 0.6; }
  return { wave:2.6, vortex:2.4, lightning:2.1, vanish:2.0, dash:1.9, swim:2.1, crescent:2.0, clones:2.0, roll:1.8, tumble:2.2, bounce3:2.0, rainbow:2.4, ninja:2.4, kick:0.62, hayate:3.0 }[d.fx] || 2; }
function startSpecial(x0, x1, then, mini){
  const id = hero.sprite.charId, d = mini ? MINI[mini] : specialOf(id), dur = specialDur(d);
  SP = { id, d, fx:d.fx, t:0, dur, x0, x1, then, once:{}, ghosts:[], gAcc:0, mini:!!mini, path:[], psScale:1, darken:0, tint:null };
  hero.ov = { state:'ready', x:x0, lift:0, flip:false, rot:0, alpha:1, hidden:false, sx:1, sy:1, piv:0, t0:T }; hero.ghosts = SP.ghosts;
  if (!mini) { if (run) run.freezeUntil = Math.max(run.freezeUntil || 0, T + dur + 0.25); banner(d.jp, d.en + '!', 'abil sp'); sfx.combo(4); setTimeout(() => sfx.slash(), 90); }
}
function endSpecial(){ const s = SP; if (!s) return; SP = null; hero.ov = null; hero.ghosts = null; hero.x = s.x1; hero.lift = 0; hero.flip = false; hero.set(hero.rest || 'idle'); if (s.then) s.then(); }
function cancelSpecial(){ SP = null; if (hero) { hero.ov = null; hero.ghosts = null; hero.lift = 0; } SHOTS.length = 0; BIGFX.length = 0; }
const once = k => SP.once[k] ? false : (SP.once[k] = true);
const spark = (x, y, cols, n, o={}) => ps.burst(x, y, n, Object.assign({ cols, s0:80, s1:260, up:60, g:300, ttl:0.9, shape:'sq', sizes:[1,2,2] }, o));
/* the tornado specials (Beni's crimson tornado, Matcha's tea whirl, Rai's thunder tornado): the traveler spins faster and
   faster for a moment, then a huge funnel roars up and swallows them — they stay hidden inside it while it tears across to
   the next spot — and when it bursts they are standing there. Rai's funnel is blue and full of lightning. */
function stepStorm(s, d, o, t, dt, x0, x1, g, C, st){ const D = s.dur, R = Math.random, storm = !!d.storm;
  const grow = 0.32*eOut(segT(t, 0.05, 0.5)) + 0.68*eOut(segT(t, 0.45, 0.9)), go = eIO(segT(t, 0.95, D - 0.8)), fade = segT(t, D - 0.7, D), hide = segT(t, 0.5, 0.8);
  s.cx = x0 + (x1 - x0)*go; s.grow = grow*(1 - fade); s.spinT = t*4 + t*t*3; s.psScale = fade < 1 ? (d.slow || 0.5) : 1; s.intense = segT(t, 0.45, 0.85)*(1 - fade);
  o.x = s.cx; o.lift = (16 + Math.sin(t*6)*4)*Math.min(1, t*3)*(1 - fade); st(fade > 0.35 ? 'cheer' : 'ready');
  if (fade < 0.35) { const rate = 10 + t*t*60; o.sx = Math.cos(t*rate); }
  o.alpha = fade > 0.2 ? 1 : 1 - hide; o.hidden = hide >= 1 && fade <= 0.2;
  s.darken = (storm ? 0.5 : 0.28)*s.grow; s.tint = [d.tint || C[2], (storm ? 0.16 : 0.14)*s.grow]; shake = Math.max(shake, 1 + (d.small ? 3 : 5)*s.grow*s.intense);
  for (let i = 0; i < 2; i++) if (R() < s.grow) ps.add({ x:s.cx + (R() - 0.5)*170*s.grow, y:g - R()*330*s.grow, vx:(R() - 0.5)*140, vy:-60 - R()*120, ttl:0.6, col:rand(C), size:rand([1,2,2]) });
  if (R() < 0.6*s.grow) ps.add({ x:s.cx + (R() < 0.5 ? -1 : 1)*(60 + R()*60)*s.grow, y:g - 4, vx:(R() - 0.5)*200, vy:-40 - R()*60, g:300, ttl:0.5, col:'#d9cdb6', size:rand([1,2]) });   // dust kicked up at the base
  if (hide >= 1 && once('gone')) { ps.ring(s.cx, g - 80, C[3], 120); sfx.whoosh(); }
  if (storm) {
    if (t > 0.6 && R() < 0.7*s.grow) ps.add({ x:s.cx + (R() - 0.5)*160*s.grow, y:g - 20 - R()*300*s.grow, ttl:0.14, col:R() < 0.5 ? '#fff7a8' : '#ffffff', shape:'bolt', fade:false });
    if (t > 0.3 && once('s0')) { strike(x0 + 90, g - 4); after(0.12, () => strike(x0 - 80, g - 4)); flash(); shake = Math.max(shake, 10); sfx.boss(); }
    s.zap = (s.zap || 0) - dt; if (s.grow > 0.7 && go > 0 && fade <= 0 && s.zap <= 0) { s.zap = 0.3 + R()*0.25; strike(s.cx + (R() < 0.5 ? -1 : 1)*(60 + R()*100), g - 4); shake = Math.max(shake, 8); sfx.slash(); } }
  else if (t > 0.3 && once('s0')) sfx.boss();
  if (fade > 0 && once('burst')) { spark(s.cx, g - 60, C, 60, { s0:180, s1:460, up:140, ttl:1.3, sizes:[1,2,3] }); ps.ring(s.cx, g - 60, C[3], 170); ps.ring(s.cx, g - 60, '#ffffff', 110); shake = Math.max(shake, storm ? 14 : 10); sfx.boss();
    if (storm) { strike(s.cx, g - 4); after(0.1, () => strike(s.cx - 44, g - 4)); after(0.18, () => strike(s.cx + 44, g - 4)); flash(); } }
}
function stepSpecial(dt){
  if (!SP) return; if (!hero || !hero.ov) { SP = null; return; }   /* the traveler was swapped mid-move */ const s = SP, d = s.d, o = hero.ov, x0 = s.x0, x1 = s.x1, g = floorY; s.t += dt; const t = s.t, R = Math.random, C = d.cols || ['#ffffff','#ffd24a','#ffffff','#fff3a8'];
  const st = n => { if (o.state !== n) { o.state = n; o.t0 = T; } };
  o.lift = 0; o.rot = 0; o.sx = 1; o.sy = 1; o.alpha = 1; o.hidden = false; o.flip = false; o.piv = 0; s.darken = 0; s.tint = null; s.ghostOn = false; s.gGap = 0.05; s.psScale = 1;
  switch (s.fx) {
    case 'wave': { const rise = segT(t, 0, 0.5), go = eIO(segT(t, 0.5, 1.9)), crash = segT(t, 1.9, 2.6);
      s.crest = x0 - 40 + (x1 - x0 + 70)*go; s.H = 150*eOut(rise)*(1 - crash) + Math.sin(t*9)*3*(1 - crash);
      if (crash <= 0) { o.x = s.crest - 18; o.lift = Math.max(0, s.H*0.86); st('ready'); o.rot = -0.12; o.sx = 1.06; s.ghostOn = go > 0 && go < 1; }
      else { o.x = x1; o.lift = s.H*0.86*(1 - eOut(Math.min(1, crash*2.2))); st(crash > 0.4 ? 'cheer' : 'jump'); }
      if (s.H > 20 && R() < 0.9) ps.add({ x:s.crest + 8 + R()*24, y:g - s.H, vx:60 + R()*140, vy:-80 - R()*100, g:420, ttl:0.7, col:R() < 0.6 ? '#ffffff' : '#bfe6ff', size:rand([1,2]) });
      if (crash > 0 && once('crash')) { spark(x1, g - 8, ['#ffffff','#9ad6ff','#3c86e0'], 50, { s0:120, s1:360, up:240, g:520, ttl:1.1, sizes:[1,2,3] }); ps.ring(x1, g - 6, '#ffffff', 130); shake = Math.max(shake, 10); sfx.land(); sfx.boss(); }
      break; }
    case 'whirl': stepStorm(s, d, o, t, dt, x0, x1, g, C, st); break;
    case 'vortex': { const sink = segT(t, 0.15, 0.6), go = eIO(segT(t, 0.6, 1.3)), up = segT(t, 1.3, 1.9);
      s.vx = up > 0 ? x1 : x0 + (x1 - x0)*go; s.vr = 64*Math.min(1, t*3)*(1 - segT(t, 1.8, 2.3)); s.up = up;
      if (sink < 1) { o.x = x0; o.sy = 1 - sink*0.6; o.alpha = 1 - sink; st('cheer'); o.sx = Math.cos(t*14); }
      else if (up <= 0) { o.hidden = true; o.x = s.vx; }
      else { o.x = x1; o.lift = arcY(Math.min(1, up*1.15), 130); st(up > 0.75 ? 'cheer' : 'jump'); s.ghostOn = up < 0.8; }
      if (up > 0 && once('spout')) { spark(x1, g - 4, C, 40, { s0:60, s1:200, up:420, g:520, ttl:1.2 }); ps.ring(x1, g - 4, '#ffffff', 90); sfx.land(); shake = Math.max(shake, 6); }
      break; }
    case 'lightning': { const charge = segT(t, 0.25, 0.65), leap = segT(t, 0.65, 1.35);
      s.darken = t < 1.6 ? 0.5*Math.min(1, t*4) : 0.5*(1 - segT(t, 1.6, 2.1));
      if (t > 0.25 && once('b1')) { strike(x0, g - 4); flash(); shake = Math.max(shake, 10); sfx.boss(); }
      if (leap <= 0) { o.x = x0; st('ready'); o.sy = 1 - 0.14*charge; o.sx = 1 + 0.08*charge; if (charge > 0 && R() < 0.8) ps.add({ x:x0 + (R() - 0.5)*70, y:g - 20 - R()*90, ttl:0.18, col:R() < 0.5 ? '#fff7a8' : '#ffffff', shape:'bolt', fade:false }); }
      else if (leap < 1) { o.x = x0 + (x1 - x0)*eIO(leap); o.lift = arcY(leap, 140); st('jump'); s.ghostOn = true; s.gGap = 0.03; }
      else { o.x = x1; st('cheer'); }
      if (t > 1.35 && once('b2')) { strike(x1, g - 4); after(0.08, () => strike(x1 + 34, g - 4)); flash(); ps.ring(x1, g - 4, '#fff06a', 140); spark(x1, g - 6, C, 36, { s0:140, s1:380, up:160 }); shake = Math.max(shake, 13); sfx.boss(); }
      break; }
    case 'vanish': { const out = segT(t, 0.25, 0.6), mid = segT(t, 0.6, 1.25), inn = segT(t, 1.25, 1.6);
      s.tx = x0 + (x1 - x0)*eIO(mid); s.mid = mid; if (d.nine) s.darken = 0.32*Math.min(1, t*3)*(1 - segT(t, 1.5, 2.0));
      if (out < 1) { o.x = x0; o.alpha = 1 - out; st('ready'); o.sy = 1 - out*0.3; }
      else if (inn <= 0) { o.hidden = true; o.x = s.tx; }
      else { o.x = x1; o.alpha = inn; st('cheer'); }
      const poof = x => { if (d.kind === 'petal') spark(x, g - 50, C, 44, { s0:80, s1:280, up:140, g:50, ttl:1.5, shape:'petal' });
        else if (d.kind === 'fox') { spark(x, g - 50, C, 30, { s0:60, s1:220, up:120, g:-40, ttl:1.1, shape:'flame' }); ps.ring(x, g - 50, '#8ad8ff', 100); }
        else { addBig('smoke', { x, y:g - 40, ttl:0.9, r:70, cols:['#d8d4e4','#b8b2c8','#ffffff'] }); spark(x, g - 40, ['#4f9a50','#2c6a3a','#9ad06a'], 22, { shape:'leaf', s0:60, s1:200, g:60, ttl:1.3 }); ps.text(x, g - 140, 'POOF!', { scale:3, col:'#ffffff', ttl:0.9 }); }
        sfx.dash(); };
      if (out > 0 && once('out')) poof(x0); if (inn > 0 && once('in')) poof(x1);
      if (out >= 1 && inn <= 0) { const n = d.kind === 'petal' ? 6 : 3; for (let i = 0; i < n; i++) { const a = R()*6.28, rr = 20 + R()*50;
        ps.add({ x:s.tx + Math.cos(a)*rr, y:g - 60 + Math.sin(a)*rr*0.7, vx:-Math.sin(a)*90, vy:Math.cos(a)*60 - 20, ttl:0.7, col:rand(C), shape:d.kind === 'petal' ? 'petal' : d.kind === 'fox' ? 'flame' : 'leaf', size:rand([1,2]) }); } }
      break; }
    case 'dash': case 'swim': { const go = segT(t, 0.2, 1.3), set = segT(t, 1.3, s.dur);
      let xx = x0 + (x1 - x0)*eIO(go); if (d.trail === 'zoom') { xx += Math.sin(go*Math.PI)*70; o.lift = Math.abs(Math.sin(go*Math.PI*5))*14; }
      if (s.fx === 'swim') { o.lift = (80*Math.sin(go*Math.PI) + Math.sin(go*Math.PI*3)*16)*Math.sin(go*Math.PI); o.rot = Math.cos(go*Math.PI*3)*0.25*Math.sin(go*Math.PI); }
      o.x = go < 1 ? xx : x1; st(go > 0 && go < 1 ? (s.fx === 'swim' ? 'jump' : 'walk') : set > 0 ? 'cheer' : 'ready'); s.ghostOn = go > 0 && go < 1; s.gGap = 0.035;
      if (go > 0 && go < 1) { s.path.push({ x:o.x, y:g - o.lift, t });
        if (d.trail === 'leaf' || d.trail === 'maple') for (let i = 0; i < 3; i++) ps.add({ x:o.x + (R() - 0.5)*60, y:g - 20 - R()*90, vx:-120 - R()*140, vy:(R() - 0.5)*80, wob:30, wobF:4, ph:R()*6, ttl:0.8, col:rand(C.slice(0, 3)), shape:'leaf', leaf:d.trail === 'maple' ? 7 : 5, size:1 });
        if (d.trail === 'zoom') { if (R() < 0.6) ps.dust(o.x - 14, g, 2, '#e9dfc8'); }
        if (d.trail === 'stream' && R() < 0.8) ps.add({ x:o.x - 10, y:g - 6, vx:-60 - R()*80, vy:-120 - R()*100, g:520, ttl:0.6, col:rand(C.slice(1)), size:rand([1,2]) });
        if (d.trail === 'noodle' && R() < 0.4) ps.add({ x:o.x + (R() - 0.5)*30, y:g - 70, vx:(R() - 0.5)*20, vy:-50, ttl:1.0, col:'#ffffff', alpha:0.6, size:3 });
        if (s.fx === 'swim' && R() < 0.7) ps.add({ x:o.x - 16, y:g - o.lift - 40 + (R() - 0.5)*20, vx:-30, vy:-30 - R()*40, ttl:1.1, col:'#bfe6ff', shape:'bubble', size:rand([2,3]) }); }
      if (set > 0 && once('land')) { spark(x1, g - 8, C, 26, { s0:100, s1:280 }); shake = Math.max(shake, 4); sfx.land(); }
      break; }
    case 'crescent': case 'clones': { const dash = segT(t, 0.55, 0.85);
      s.darken = 0.42*Math.min(1, t*5)*(1 - segT(t, 1.4, 2.0));
      if (s.fx === 'clones' && t > 0.12 && once('clones')) { [0.25, 0.5, 0.75].forEach(f => s.ghosts.push({ x:x0 + (x1 - x0)*f + (R() - 0.5)*20, up:0, a:0.62, keep:true, flip:R() < 0.3 })); spark(x0, g - 40, ['#2a2438','#5a5468','#d6404a'], 20, { s0:40, s1:140 }); sfx.dash(); }
      if (dash <= 0) { o.x = x0; st('ready'); o.sy = 0.9; }
      else if (dash < 1) { o.x = x0 + (x1 - x0)*eOut(dash); st('slash'); s.ghostOn = true; s.gGap = 0.012; }
      else { o.x = x1; st('cheer'); }
      if (dash > 0 && once('slash')) { s.slashT = t; shake = Math.max(shake, 7); sfx.slash(); setTimeout(() => sfx.slash(), 120); if (s.fx === 'crescent') flash(); }
      if (s.fx === 'clones') s.ghosts.forEach(gh => { if (gh.keep && o.x >= gh.x - 4 && dash > 0) { gh.keep = false; gh.a = 0.5; addBig('smoke', { x:gh.x, y:g - 40, ttl:0.6, r:40, cols:['#2a2438','#5a5468','#8a849a'] }); } });
      break; }
    case 'leap': { const L = LEAPS[d.launch || d.land] || LEAPS.pounce, prep = L[0], air = L[1], peak = L[2], glide = !!L[3], kind = d.launch || d.land;
      const pre = segT(t, 0, prep), fly = segT(t, prep, prep + air);
      if (d.slow && fly > 0 && fly < 1) s.psScale = d.slow;
      if (fly <= 0) { o.x = x0; st('ready'); o.sy = 1 - 0.14*eOut(pre); o.sx = 1 + 0.08*eOut(pre); if (kind === 'sprout') o.lift = 46*eOut(pre);
        if (kind === 'eruption') shake = Math.max(shake, 5*pre); if (kind === 'geyser' || kind === 'eruption' || kind === 'rocket') o.x += Math.sin(t*60)*1.5; }
      else if (fly < 1) { const e = glide ? fly : eIO(fly); o.x = x0 + (x1 - x0)*e; o.lift = arcY(fly, peak) + (kind === 'sprout' ? 46*(1 - fly) : 0); st('jump'); s.ghostOn = !glide; if (glide) o.rot = Math.sin(fly*Math.PI*2)*0.12; s.path.push({ x:o.x, y:g - o.lift - 40, t }); }
      else { o.x = x1; st('cheer'); }
      if (fly > 0 && once('launch')) launchFx(kind, x0, C);
      if (fly > 0 && fly < 1) trailFx(kind, o.x, g - o.lift, C);
      if (fly >= 1 && once('landfx')) landFx(d.land || '', x1, C);
      break; }
    case 'roll': case 'tumble': case 'bounce3': case 'kick': case 'flip': case 'twirl': { const D = s.dur, go = segT(t, s.mini ? 0.02 : 0.2, s.mini ? D*0.92 : D - 0.4);
      o.x = x0 + (x1 - x0)*(s.fx === 'bounce3' ? go : eIO(go)); st(go < 1 ? (s.fx === 'kick' || s.fx === 'flip' || s.fx === 'twirl' ? 'jump' : 'ready') : 'cheer');
      if (s.fx === 'flip') { o.lift = arcY(go, 96); o.piv = 20; o.rot = -eIO(go)*Math.PI*2; s.ghostOn = go > 0.05 && go < 0.95; s.gGap = 0.03; if (go > 0.5 && once('top')) { ps.burst(o.x, g - o.lift - 50, 12, { cols:C, s0:60, s1:180, ttl:0.7, shape:'star' }); sfx.flourish(); } if (go >= 1 && once('fl')) ps.dust(x1, g, 6); }
      if (s.fx === 'twirl') { o.lift = arcY(go, 64); o.sx = Math.cos(go*Math.PI*8); if (go > 0 && go < 1 && R() < 0.7) ps.add({ x:o.x + (R() - 0.5)*60, y:g - o.lift - 20 - R()*80, vy:-30, ttl:0.7, col:rand(C), shape:'star', size:1 }); if (go > 0.1 && once('tw')) sfx.flourish(); }
      if (s.fx === 'roll') { o.piv = 20; o.rot = eIO(go)*Math.PI*(s.mini ? 2 : 4); s.ghostOn = go > 0 && go < 1; if (!s.mini && R() < 0.6) ps.add({ x:o.x + (R() - 0.5)*30, y:g - 10, vx:-80*R(), vy:-90*R(), g:300, ttl:0.6, col:'#ffffff', size:1 }); }
      if (s.fx === 'kick') { o.lift = arcY(go, 46); o.rot = -0.55*Math.sin(go*Math.PI); s.ghostOn = true; s.gGap = 0.03; }
      if (s.fx === 'tumble') { o.piv = 18; o.rot = Math.sin(go*Math.PI*7)*1.2*(1 - go*0.7); o.lift = Math.abs(Math.sin(go*Math.PI*3))*48*(1 - go*0.4); if (go > 0 && go < 1 && Math.abs(Math.sin(go*Math.PI*3)) < 0.08 && once('tb' + Math.round(go*3))) { ps.ring(o.x, g - 2, rand(C), 60); shake = Math.max(shake, 5); sfx.land(); } }
      if (s.fx === 'bounce3') { const kk = (go*3) % 1, i = Math.min(2, Math.floor(go*3)); o.lift = go < 1 ? arcY(kk, 110 - i*26) : 0; if (kk < 0.2) { o.sy = 0.84; o.sx = 1.14; }
        if (go > 0 && go < 1 && once('b' + i)) { ps.ring(o.x, g - 2, C[i], 70); spark(o.x, g - 4, [C[i], '#ffffff'], 14); sfx.correct(3 + i*2); } }
      if (!s.mini && go >= 1 && once('done')) { ps.confetti(x1, g - 60, 26); shake = Math.max(shake, 3); }
      break; }
    case 'rainbow': { const slide = segT(t, 0.6, 1.7); s.build = segT(t, 0, 0.6); s.fade = segT(t, 1.8, 2.4);
      if (slide <= 0) { o.x = x0; st('ready'); } else if (slide < 1) { const e = eIO(slide); o.x = x0 + (x1 - x0)*e; o.lift = arcY(e, 150) + 10; st('jump'); s.ghostOn = true;
        if (R() < 0.9) ps.add({ x:o.x, y:g - o.lift - 20, vx:-40 - R()*60, vy:(R() - 0.5)*40, ttl:0.8, col:`hsl(${Math.round(R()*360)} 90% 65%)`, shape:'star', size:1 }); }
      else { o.x = x1; st('cheer'); }
      break; }
    /* Hayate's everyday move: crouch, vanish into a blur, and arrive mid-cut with a crescent of white and red */
    case 'blink': { const go = segT(t, 0.1, 0.27), dir = x1 >= x0 ? 1 : -1;
      if (go <= 0) { o.x = x0; st('ready'); o.sy = 1 - 0.12*segT(t, 0, 0.1); o.sx = 1 + 0.06*segT(t, 0, 0.1); }
      else if (go < 1) { o.x = x0 + (x1 - x0)*eOut(go); st('dash'); o.sx = 1.22; o.sy = 0.9; o.alpha = 0.8; s.ghostOn = true; s.gGap = 0.008;
        if (R() < 0.9) ps.add({ x:o.x - dir*(20 + R()*40), y:g - 10 - R()*80, vx:-dir*(300 + R()*200), ttl:0.22, col:rand(['#ffffff','#d8d4e4','#d8303a']), size:rand([1,2]) }); }
      else { o.x = x1; st(t < 0.55 ? 'slash' : 'ready'); }
      if (go > 0 && once('go')) sfx.whoosh();
      if (go >= 1 && once('cut')) { addBig('cut', { x:x1 + dir*24, y:g - 64, r:62, dir, ttl:0.5, th:16 }); spark(x1 + dir*40, g - 70, ['#ffffff','#ffb3b3','#d8303a'], 16, { s0:100, s1:280, ttl:0.5 }); shake = Math.max(shake, 5); sfx.slash(); setTimeout(() => sfx.slash(), 70); }
      break; }
    /* Hayate's special: a smoke bomb, then a storm of blurred cuts back and forth across the dark —
       then stillness, the scabbard clicks, and every cut opens at once with a volley of stars */
    case 'hayate': { const dashes = 6, d0 = 0.35, dd = 0.17, endD = d0 + dashes*dd, click = 2.0;
      s.darken = 0.6*Math.min(1, t*4)*(1 - segT(t, 2.3, 3.0)); s.tint = ['#d8303a', 0.12*Math.min(1, t*3)*(1 - segT(t, 2.2, 2.9))];
      if (t > 0.15 && once('bomb')) { addBig('smoke', { x:x0, y:g - 40, ttl:1.0, r:110, cols:['#2a2438','#4a4458','#8a849a'] }); addBig('glow', { x:LW*0.5, y:150, ttl:2.7, r:260, col:'rgba(216,48,58,' }); sfx.dash(); sfx.boss(); shake = Math.max(shake, 6); }
      if (!s.pts) { const L0 = Math.max(70, Math.min(x0, x1) - 170), L1 = Math.min(LW - 70, Math.max(x0, x1) + 170); s.pts = [{ x:x0, h:0 }]; for (let i = 0; i < dashes; i++) s.pts.push({ x:i % 2 ? L0 + R()*60 : L1 - R()*60, h:30 + R()*130 }); s.pts.push({ x:x1, h:0 }); }
      if (t < d0) { o.x = x0; st('ready'); o.sy = 0.9; o.alpha = t > 0.2 ? 1 - segT(t, 0.2, d0) : 1; }
      else if (t < endD + dd) { const i = Math.min(dashes, Math.floor((t - d0)/dd)), u = eOut(segT(t - d0 - i*dd, 0, dd*0.75)), a = s.pts[i], b = s.pts[i + 1];
        o.x = a.x + (b.x - a.x)*u; o.lift = a.h + (b.h - a.h)*u; o.flip = b.x < a.x; st('slash'); o.rot = (b.x < a.x ? 1 : -1)*0.25; o.sx = 1.2; o.alpha = 0.92; s.ghostOn = true; s.gGap = 0.006;
        if (u >= 1 && once('d' + i)) { const ang = (R() - 0.5)*1.1, len = 230 + R()*120, cx = b.x, cy = g - b.h - 50;
          addBig('slice', { x0:cx - Math.cos(ang)*len/2, y0:cy - Math.sin(ang)*len/2, x1:cx + Math.cos(ang)*len/2, y1:cy + Math.sin(ang)*len/2, ttl:click - t + 0.6, pop:click - t });
          spark(cx, cy, ['#ffffff','#d8303a'], 10, { s0:80, s1:220, ttl:0.4 }); shake = Math.max(shake, 4); sfx.slash(); } }
      else { o.x = x1; o.flip = false; st(t < click + 0.15 ? 'ready' : 'cheer'); if (t < click) { o.sy = 0.94; } }
      if (t > click && once('click')) { flash(); shake = Math.max(shake, 16); sfx.boss(); sfx.combo(4); ps.text(x1, g - 190, 'ZAN!', { scale:6, col:'#ffffff', ttl:1.2 });
        for (let i = 0; i < 8; i++) after(i*0.05, () => throwStar(x1 + 18, g - 70, 120 + R()*(LW - 240), 60 + R()*(g - 200), { ttl:0.28, big:true, kunai:i % 3 === 2 })); }
      break; }
    case 'ninja': { const xm = x0 + (x1 - x0)*0.45, roll = segT(t, 0.15, 0.85), kick = segT(t, 1.25, 1.75);
      if (t > 0.08 && once('smoke')) { addBig('smoke', { x:x0, y:g - 40, ttl:0.8, r:64, cols:['#d8d4e4','#8a849a','#ffffff'] }); sfx.dash(); }
      if (roll <= 0) { o.x = x0; st('ready'); }
      else if (roll < 1) { o.x = x0 + (xm - x0)*eIO(roll); o.piv = 18; o.rot = roll*Math.PI*4; s.ghostOn = true; s.gGap = 0.03; }
      else if (t < 1.25) { o.x = xm; st('slash'); }
      else if (kick < 1) { o.x = xm + (x1 - xm)*eIO(kick); o.lift = arcY(kick, 70); o.rot = -0.5; st('jump'); s.ghostOn = true; s.gGap = 0.025; }
      else { o.x = x1; st('cheer'); }
      if (t > 0.95 && once('throw')) { for (let i = 0; i < 5; i++) throwStar(xm + 18, g - 64, xm + 140 + i*70 + R()*30, g - 140 - R()*180, { ttl:0.32 + i*0.05, big:true }); }
      if (kick >= 1 && once('land')) { ps.dust(x1, g, 12); shake = Math.max(shake, 6); ps.text(x1, g - 150, 'KICK!', { scale:4, col:'#ffffff', ttl:0.9 }); sfx.land(); }
      break; }
  }
  if (s.ghostOn) { s.gAcc += dt; if (s.gAcc > s.gGap) { s.gAcc = 0; s.ghosts.push({ x:o.x, up:o.lift, a:0.55, rot:o.rot, piv:o.piv, flip:o.flip }); } }
  s.ghosts.forEach(gh => { if (!gh.keep) gh.a -= dt*2.4; }); s.ghosts = s.ghosts.filter(gh => gh.a > 0); hero.ghosts = s.ghosts;
  if (s.path.length > 60) s.path.shift();
  if (t >= s.dur) endSpecial();
}
function launchFx(kind, x, C){ const g = floorY, R = Math.random;
  if (kind === 'puff') { addBig('smoke', { x, y:g - 20, ttl:1.0, r:80, cols:['#fff6ea','#ffd6e6','#e8e0ff'] }); spark(x, g - 10, C, 30, { s0:40, s1:160, up:120, g:-30, ttl:1.6, sizes:[2,3] }); }
  else if (kind === 'lily' || kind === 'geyser') { ps.ring(x, g - 2, '#bff0ff', 110); spark(x, g - 4, ['#ffffff','#9ad6ff','#6aa0c8'], 40, { s0:60, s1:220, up:380, g:520, ttl:1.1 }); if (kind === 'geyser') { addBig('geyser', { x, y:g, ttl:1.1, h:220 }); shake = Math.max(shake, 6); } }
  else if (kind === 'sprout') spark(x, g - 50, ['#9ad06a','#4f9a3c','#2a6a2a'], 26, { shape:'leaf', s0:80, s1:240, g:80, ttl:1.3 });
  else if (kind === 'rocket') { addBig('smoke', { x, y:g - 10, ttl:0.9, r:70, cols:['#e8f0e0','#c8d8c0','#ffffff'] }); shake = Math.max(shake, 7); sfx.boss(); }
  else if (kind === 'eruption') { addBig('volcano', { x, y:g, ttl:2.2 }); spark(x, g - 10, ['#ff8a3a','#ffd06a','#e0362e','#3a3448'], 70, { s0:200, s1:520, up:420, g:500, ttl:1.6, sizes:[2,3,4] }); shake = Math.max(shake, 14); flash(); sfx.boss(); }
  else if (kind === 'moon') addBig('moon', { x:clamp(x + 200, 160, LW - 160), y:150, ttl:2.0, r:70 });
  else if (kind === 'dragon') { addBig('glow', { x, y:g - 60, ttl:0.6, r:120, col:'rgba(255,214,90,' }); sfx.boss(); }
  else if (kind === 'soar' || kind === 'lantern') addBig('glow', { x, y:g - 60, ttl:0.7, r:100, col:kind === 'lantern' ? 'rgba(255,180,90,' : 'rgba(255,255,255,' });
  else { ps.dust(x, g, 10); sfx.dash(); }
  sfx.dash();
}
function trailFx(kind, x, y, C){ const R = Math.random;
  if (kind === 'rocket') { for (let i = 0; i < 3; i++) ps.add({ x:x + (R() - 0.5)*14, y:y + 2, vx:(R() - 0.5)*40, vy:120 + R()*120, ttl:0.45, col:rand(['#7ad04a','#d6ff9a','#ffffff','#2f7a2a']), shape:'flame', size:rand([1,2]) }); }
  else if (kind === 'moon' && R() < 0.6) ps.add({ x:x + (R() - 0.5)*120, y:y - 40 + (R() - 0.5)*120, ttl:0.8, col:rand(['#ffffff','#fff3a8']), shape:'star', size:1, fadeIn:0.2 });
  else if (kind === 'lantern') { if (R() < 0.7) ps.add({ x:x + (R() - 0.5)*90, y:y - 40 + (R() - 0.5)*90, vy:-20, ttl:1.0, col:rand(['#fff3a8','#ffd24a']), size:1, fadeIn:0.3 }); }
  else if (kind === 'soar') { if (R() < 0.5) ps.add({ x:x - 10, y:y - 40 + (R() - 0.5)*30, vx:-60 - R()*60, vy:20 + R()*30, wob:30, wobF:3, ph:R()*6, ttl:1.4, col:'#ffffff', shape:'petal', size:2 }); }
  else if (kind === 'eruption') { if (R() < 0.8) ps.add({ x:R()*LW, y:-10, vx:-20, vy:60 + R()*60, ttl:2.0, col:rand(['#8a849a','#5a5468','#ff8a3a']), size:rand([1,2]) }); }
  else if (kind === 'dragon') { if (R() < 0.8) ps.add({ x:x + (R() - 0.5)*30, y:y - 30 + (R() - 0.5)*30, vx:-50, vy:(R() - 0.5)*30, ttl:0.8, col:rand(['#ffd24a','#fff6c0','#3cc07a']), shape:'star', size:1 }); }
  else if (R() < 0.5) ps.add({ x:x + (R() - 0.5)*24, y:y - 30, vx:-60, vy:(R() - 0.5)*40, ttl:0.5, col:rand(C), size:rand([1,2]) });
}
function landFx(kind, x, C){ const g = floorY;
  if (kind === 'bloom') { addBig('bloom', { x, y:g - 70, ttl:1.6, r:110, cols:['#ffb3c8','#ff7aa0','#fff0f4','#ffd24a'] }); spark(x, g - 60, ['#ffb3c8','#ff7aa0','#ffffff'], 40, { shape:'petal', s0:80, s1:300, up:140, g:60, ttl:1.6 }); shake = Math.max(shake, 4); }
  else if (kind === 'smash') { spark(x, g - 30, ['#38a040','#e83a4a','#ff8a9a','#2a7a30'], 46, { s0:160, s1:420, up:260, g:600, ttl:1.2, sizes:[2,3,4] }); spark(x, g - 30, ['#1a1424'], 16, { s0:120, s1:300, up:220, g:600, ttl:1.0, sizes:[1] }); ps.text(x, g - 160, 'SMASH!', { scale:4, col:'#ff8a9a' }); shake = Math.max(shake, 9); sfx.boss(); }
  else if (kind === 'quake') { addBig('quake', { x, y:g, ttl:1.2 }); spark(x, g - 6, ['#8a7a6a','#5a4a40','#c8b8a8'], 40, { s0:120, s1:380, up:280, g:700, ttl:1.0, sizes:[2,3] }); shake = Math.max(shake, 16); flash(); sfx.boss(); sfx.land(); }
  else { ps.ring(x, g - 6, C[2] || '#ffffff', 100); spark(x, g - 8, C, 24, { s0:100, s1:300 }); shake = Math.max(shake, 4); sfx.land(); }
}
/* throwing stars: they spin to their target and burst */
function throwStar(x, y, tx, ty, o={}){ SHOTS.push({ x, y, tx, ty, t:0, ttl:o.ttl || 0.2, big:!!o.big, kunai:!!o.kunai }); sfx.slash(); }
function stepShots(dt){ for (let i = SHOTS.length - 1; i >= 0; i--) { const s = SHOTS[i]; s.t += dt; if (s.t >= s.ttl) { SHOTS.splice(i, 1);
  ps.burst(s.tx, s.ty, s.big ? 26 : 14, { cols:['#fff3a8','#ffb347','#ff6a3a','#ffffff'], s0:80, s1:s.big ? 320 : 200, up:40, g:200, ttl:0.6, sizes:[1,2,2] }); ps.ring(s.tx, s.ty, '#ffd24a', s.big ? 84 : 50); ps.dust(s.tx, s.ty, 4, '#8a849a'); shake = Math.max(shake, s.big ? 6 : 3); sfx.land(); } } }
function drawShots(){ const b = Math.max(2, Math.round(U));
  SHOTS.forEach(s => { const k2 = s.t/s.ttl, x = s.x + (s.tx - s.x)*k2, y = s.y + (s.ty - s.y)*k2 - Math.sin(k2*Math.PI)*24, sz = s.big ? 2.2 : 1.6;
    if (s.kunai) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s.ty - s.y, s.tx - s.x)); const q = b*sz*0.8;   /* a kunai flies point-first */
      ctx.fillStyle = '#2a2438'; ctx.fillRect(-q*5, -q*0.5, q*3, q); ctx.fillStyle = '#d8303a'; ctx.fillRect(-q*4.2, -q*0.5, q*0.6, q); ctx.fillRect(-q*2.6, -q*0.5, q*0.6, q);
      ctx.strokeStyle = '#8a849a'; ctx.lineWidth = q*0.6; ctx.strokeRect(-q*6.4, -q*0.7, q*1.4, q*1.4); ctx.fillStyle = '#b8bccb'; ctx.fillRect(-q*2, -q, q*3.2, q*2); ctx.fillStyle = '#e8ecf4'; ctx.fillRect(-q*2, -q, q*3.2, q*0.7); ctx.fillRect(q*1.2, -q*0.5, q*1.2, q); ctx.restore(); return; }
    ctx.save(); ctx.translate(x, y); ctx.rotate(s.t*28); ctx.fillStyle = '#5a5468'; ctx.fillRect(-b*sz, -b*sz, b*2*sz, b*2*sz);
    ctx.fillStyle = '#d8d4e4'; [[0,-1],[1,0],[0,1],[-1,0]].forEach(([ax, ay]) => { ctx.fillRect(ax*b*2*sz - b*0.5*sz, ay*b*2*sz - b*0.5*sz, b*sz, b*sz); ctx.fillRect(ax*b*3.2*sz - b*0.5*sz, ay*b*3.2*sz - b*0.5*sz, b*sz, b*sz); });
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-b*0.5, -b*0.5, b, b); ctx.restore(); }); }

/* ---------------- drawing helpers, in chunky pixels ---------------- */
const BLK = () => Math.max(2, Math.round(U));
const PXR = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
function disc(cx, cy, r, c, sq=1){ const b = BLK(); ctx.fillStyle = c; for (let y = -r; y <= r; y += b) { const w = Math.sqrt(Math.max(0, r*r - y*y)); ctx.fillRect(Math.round(cx - w), Math.round(cy + y*sq), Math.round(w*2), Math.max(1, Math.round(b*sq))); } }
function dots(cx, cy, r, c, n, sq=1, rot=0, sz=1){ const b = BLK()*sz; ctx.fillStyle = c; n = n || Math.max(12, Math.round(r*0.7)); for (let i = 0; i < n; i++) { const a = rot + i/n*Math.PI*2; ctx.fillRect(Math.round(cx + Math.cos(a)*r - b/2), Math.round(cy + Math.sin(a)*r*sq - b/2), b, b); } }
function drawWave(crest, H, g, cols, dir=1){ if (H < 2) return; const b = BLK()*2;
  for (let x = crest - 330*dir; dir > 0 ? x < crest + 36 : x > crest - 36; x += b*dir) { const dx = (x - crest)*dir; const f = dx <= 0 ? Math.pow(Math.max(0, 1 + dx/330), 1.7) : 1 - dx/36*0.6;
    const hh = H*f + Math.sin(T*8 + x*0.06)*3; if (hh < 2) continue; const top = g + 8 - hh, X = dir > 0 ? x : x - b;
    PXR(X, top, b, hh + 6, cols[0]); PXR(X, top, b, hh*0.62, cols[1]); PXR(X, top, b, hh*0.3, cols[2]); PXR(X, top, b, b*1.2, cols[3]); PXR(X, top, b, b*0.5, cols[4]);
    if ((Math.round(x/b) + Math.floor(T*7)) % 6 === 0) PXR(X, top + hh*0.35, b, hh*0.25, 'rgba(255,255,255,.18)'); }
  /* the curling lip */
  const cx = crest + 6*dir, cy = g + 8 - H + 18; for (let a = Math.PI; a > -0.4; a -= 0.16) { const px = cx + Math.cos(a)*18*dir, py = cy - Math.sin(a)*18; PXR(px - b/2, py - b/2, b, b, a > 0.4 ? '#ffffff' : cols[3]); } }
function drawWhirl(cx, g, grow, t, cols, layer, small){ const N = 26, Hh = (small ? 200 : 330)*grow, b = BLK(), spd = small ? 7 : 4.2; if (Hh < 6) return;
  for (let i = 0; i < N; i++) { const y = g + 4 - i*(Hh/N), r = (14 + i*(small ? 2.8 : 4.8))*grow + 6, cxx = cx + Math.sin(t*2.4 + i*0.33)*i*1.1, n = 16 + i*2;
    if (layer === 'back') { ctx.globalAlpha = 0.24; ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.ellipse(cxx, y, r, r*0.26 + 2, 0, 0, 7); ctx.fill(); }
    for (let j = 0; j < n; j++) { const a = t*(spd + i*0.12) + j*6.283/n - i*0.3, front = Math.sin(a) > 0; if ((layer === 'front') !== front) continue;
      const streak = (j % 4) < 2, c = streak ? cols[Math.min(cols.length - 1, front ? 3 : 2)] : cols[(i + j) % 2];
      ctx.globalAlpha = front ? (streak ? 0.95 : 0.55) : 0.9; PXR(cxx + Math.cos(a)*r - b*1.5, y + Math.sin(a)*r*0.26 - b*0.75, b*3, b*1.5, c); } }
  ctx.globalAlpha = 1; }
/* the tornado funnel, drawn in chunky pixels: a glow behind, translucent rings and bright horizontal bands that whip
   around it, widening toward the top. Once it has grown, its front is solid enough to hide whoever is inside. */
const rgbaOf = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a.toFixed(2)})`; };
function drawStorm(s, g, C, layer){ const grow = s.grow, k = s.intense || 0; if (grow < 0.03) return; const sz = s.d.small ? 0.82 : 1, cx = s.cx, Hh = 370*grow*sz, N = 36, b = BLK();
  if (layer === 'back') { ctx.globalAlpha = 0.55*grow; disc(cx, g + 4, 100*grow*sz, C[1], 0.18); const gr = ctx.createRadialGradient(cx, g - Hh*0.45, 10, cx, g - Hh*0.45, Hh*0.8);
    gr.addColorStop(0, rgbaOf(C[3], 0.42*grow)); gr.addColorStop(1, rgbaOf(C[1], 0)); ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(cx - Hh, g - Hh*1.3, Hh*2, Hh*1.4); }
  for (let i = 0; i < N; i++) { const y = g + 4 - i*(Hh/N), r = ((14 + i*5.6)*grow + 6)*sz, cxx = cx + Math.sin(s.spinT*0.7 + i*0.28)*i*1.1*grow, n = 18 + i*2;
    if (layer === 'front' && k < 0.4 && i > N*(0.12 + k)) continue;   /* while the traveler spins up, only the base swirls in front: you can see them turning */
    if (layer === 'front') { ctx.globalAlpha = (0.16 + 0.6*k)*grow*(i < N*0.45 ? 1 : Math.max(0.12, 1 - (i/N - 0.45)*1.9)); ctx.fillStyle = i % 2 ? C[2] : C[1]; ctx.beginPath(); ctx.ellipse(cxx, y, r*0.78, r*0.2 + 3, 0, 0, 7); ctx.fill();
      if ((i + Math.floor(s.spinT*3)) % 4 === 0) { ctx.globalAlpha = 0.5*grow; PXR(cxx - r*0.75, y - b/2, r*1.5, b, C[3]); } }   /* glowing bands, like a whipping cloud */
    else { ctx.globalAlpha = 0.42*(1 - 0.75*i/N); ctx.fillStyle = C[1]; ctx.beginPath(); ctx.ellipse(cxx, y, r, r*0.26 + 2, 0, 0, 7); ctx.fill(); }   /* fainter toward the top: an open mouth, not a lid */
    for (let j = 0; j < n; j++) { const a = s.spinT*(1.2 + i*0.03) + j*6.283/n - i*0.3, front = Math.sin(a) > 0; if ((layer === 'front') !== front) continue;
      const streak = (j % 3) < 2, c = streak ? (front ? (j % 6 === 0 ? C[4] : C[3]) : C[2]) : C[(i + j) % 2 ? 1 : 2];
      ctx.globalAlpha = front ? (streak ? 1 : 0.7) : 0.95; PXR(cxx + Math.cos(a)*r - b*2.5, y + Math.sin(a)*r*0.26 - b*0.75, b*5, b*1.5, c); } }
  ctx.globalAlpha = 1; if (layer === 'front' && s.d.storm && grow > 0.2 && k > 0.45) drawArcs(cx, g, grow); }
/* electric arcs crackling inside Rai's funnel: fresh zigzags every frame, cyan with white cores */
function drawArcs(cx, g, grow){ const b = BLK(), Hh = 330*grow, n = 3 + Math.floor(Math.random()*3);
  for (let k = 0; k < n; k++) { let y = g - 10 - Math.random()*Hh*0.5, x = cx + (Math.random() - 0.5)*60*grow; const steps = 6 + Math.floor(Math.random()*6), col = Math.random() < 0.5 ? '#bff4ff' : '#fff7a8';
    for (let i = 0; i < steps; i++) { const ny = y - (10 + Math.random()*22), w = (14 + (g - ny)*0.55)*grow, nx = clamp(x + (Math.random() - 0.5)*44, cx - w, cx + w);
      const dx = nx - x, dy = ny - y, m = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))/b));
      for (let j = 0; j <= m; j++) { const px = x + dx*j/m, py = y + dy*j/m; ctx.globalAlpha = 0.9; PXR(px - b, py - b, b*2, b*2, col); ctx.globalAlpha = 1; PXR(px - b/2, py - b/2, b, b, '#ffffff'); }
      x = nx; y = ny; } } }
function drawMoon(x, y, r, a){ ctx.globalAlpha = a*0.35; disc(x, y, r*1.3, '#fff6d0'); ctx.globalAlpha = a; disc(x, y, r, '#fff3c8'); disc(x - r*0.3, y - r*0.2, r*0.2, '#efe2b0'); disc(x + r*0.35, y + r*0.25, r*0.14, '#efe2b0'); disc(x + r*0.1, y - r*0.45, r*0.1, '#efe2b0'); ctx.globalAlpha = 1; }
function drawSerpent(pts, cols, head){ if (pts.length < 2) return; const n = pts.length;
  for (let i = 0; i < n; i += 2) { const p = pts[i], k2 = i/n, r = 6 + k2*12; ctx.globalAlpha = 0.25 + k2*0.75; disc(p.x, p.y, r, cols[0]); disc(p.x, p.y - r*0.3, r*0.7, cols[1]); if (i % 4 === 0) PXR(p.x - 2, p.y - r - 4, 4, 6, cols[2]); }
  ctx.globalAlpha = 1; if (head) { const p = pts[n - 1], q = pts[Math.max(0, n - 3)], dir = p.x >= q.x ? 1 : -1;
    disc(p.x, p.y, 20, cols[0]); disc(p.x + 12*dir, p.y + 2, 13, cols[1]); PXR(p.x + 4*dir - 3, p.y - 10, 6, 6, '#ffffff'); PXR(p.x + 5*dir - 1, p.y - 9, 3, 4, '#1a1428');
    PXR(p.x - 14*dir, p.y - 30, 4, 16, cols[2]); PXR(p.x - 6*dir, p.y - 32, 4, 14, cols[2]); PXR(p.x + 18*dir, p.y + 8, 14*dir, 3, cols[3]); } }
/* the big effects that sit around the special or a legendary item's talent */
function addBig(type, o){ BIGFX.push(Object.assign({ type, t:0, ttl:1.4, once:{} }, o)); }
function stepBig(dt){ for (let i = BIGFX.length - 1; i >= 0; i--) { const f = BIGFX[i]; f.t += dt; const B = BIG[f.type]; if (B && B.step) B.step(f, dt); if (f.t >= f.ttl) BIGFX.splice(i, 1); } }
function drawBig(layer){ BIGFX.forEach(f => { const B = BIG[f.type]; if (B && B[layer]) B[layer](f, clamp(f.t/f.ttl, 0, 1)); }); }
const BIG = {
  /* Hayate's crescent: a fat arc of white with a red edge, swept in a blink and fading */
  cut:{ front(f, k2){ const a = 1 - eOut(k2), sweep = Math.min(1, k2*6), n = 34, a0 = -2.5, a1 = 1.0; if (a <= 0.02) return;
    for (let i = 0; i <= n*sweep; i++) { const u = i/n, an = a0 + (a1 - a0)*u, th = Math.sin(u*Math.PI)*(f.th || 14) + 2, x = f.x + Math.cos(an)*f.r*(f.dir || 1), y = f.y + Math.sin(an)*f.r*0.8;
      ctx.globalAlpha = a*0.6; PXR(x - th*0.6, y - th*0.6, th*1.2, th*1.2, '#d8303a'); ctx.globalAlpha = a; PXR(x - th*0.32, y - th*0.32, th*0.64, th*0.64, '#ffffff'); } ctx.globalAlpha = 1; } },
  /* a straight cut hanging in the air until f.pop, then it bursts open */
  slice:{ front(f, k2){ const t = f.t, grow = Math.min(1, t/0.08), popped = t >= f.pop, k3 = popped ? segT(t, f.pop, f.ttl) : 0, b = BLK();
    if (popped && !f.once.p) { f.once.p = 1; for (let i = 0; i < 12; i++) { const u = Math.random(); ps.add({ x:f.x0 + (f.x1 - f.x0)*u, y:f.y0 + (f.y1 - f.y0)*u, vx:(Math.random() - 0.5)*240, vy:-80 - Math.random()*160, g:300, ttl:0.7, col:rand(['#ffffff','#d8303a','#ffb3b3']), size:rand([1,2]) }); } }
    const x1 = f.x0 + (f.x1 - f.x0)*grow, y1 = f.y0 + (f.y1 - f.y0)*grow, len = Math.hypot(x1 - f.x0, y1 - f.y0), m = Math.max(1, Math.round(len/b)), nx = -(y1 - f.y0)/(len || 1), ny = (x1 - f.x0)/(len || 1);
    const line = (off, w, col, a) => { ctx.globalAlpha = a; for (let j = 0; j <= m; j++) { const px = f.x0 + (x1 - f.x0)*j/m + nx*off, py = f.y0 + (y1 - f.y0)*j/m + ny*off; PXR(px - w/2, py - w/2, w, w, col); } };
    if (!popped) { line(0, b*(t < 0.12 ? 4 : 2.2), '#d8303a', 0.45); line(0, b*(t < 0.12 ? 2 : 1), '#ffffff', 0.95); }
    else { const a = 1 - eOut(k3), off = b*(1 + 7*eOut(k3));   /* the cut opens: two edges spring apart, a flash runs down the middle */
      if (k3 < 0.25) line(0, b*3*(1 - k3*4), '#ffffff', 1);
      [off, -off].forEach(o2 => { line(o2, b*2, '#d8303a', a*0.6); line(o2, b, '#ffffff', a); }); }
    ctx.globalAlpha = 1; } },
  smoke:{ front(f, k2){ const n = 7; for (let i = 0; i < n; i++) { const a = i/n*6.28 + f.x*0.01, rr = f.r*(0.3 + k2*0.7), x = f.x + Math.cos(a)*rr*0.8, y = f.y + Math.sin(a)*rr*0.45 - k2*30;
    ctx.globalAlpha = Math.max(0, 1 - k2)*0.9; disc(x, y, f.r*0.42*(0.6 + k2*0.6), f.cols[i % f.cols.length]); } ctx.globalAlpha = 1; } },
  glow:{ back(f, k2){ const gr = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r*(0.6 + k2)); gr.addColorStop(0, f.col + (0.6*(1 - k2)).toFixed(2) + ')'); gr.addColorStop(1, f.col + '0)'); ctx.fillStyle = gr; ctx.fillRect(f.x - f.r*2, f.y - f.r*2, f.r*4, f.r*4); } },
  geyser:{ back(f, k2){ const h = f.h*Math.sin(Math.min(1, k2*1.6)*Math.PI*0.5)*(1 - segT(k2, 0.6, 1)), b = BLK()*2; for (let y = 0; y < h; y += b) { const w = 26 + Math.sin(y*0.12 + T*16)*4; PXR(f.x - w/2, f.y - y - b, w, b, y > h - 12 ? '#ffffff' : (y/b) % 3 ? '#9ad6ff' : '#c8e4f4'); } } },
  volcano:{ back(f, k2){ const h = 110*eOut(Math.min(1, k2*3))*(1 - segT(k2, 0.75, 1)), b = BLK()*2; for (let y = 0; y < h; y += b) { const w = 120 - y*0.8; PXR(f.x - w/2, f.y - y - b, w, b, y > h - 16 ? '#ff8a3a' : '#5a4a58'); }
    if (h > 10) { PXR(f.x - 14, f.y - h - 6, 28, 8, '#ffd06a'); ctx.globalAlpha = 0.5; disc(f.x, f.y - h - 40, 50 + k2*60, '#8a849a'); ctx.globalAlpha = 1; } } },
  moon:{ back(f, k2){ const a = Math.min(1, k2*4)*(1 - segT(k2, 0.8, 1)); drawMoon(f.x, f.y + (1 - eOut(Math.min(1, k2*2)))*80, f.r, a); } },
  bloom:{ back(f, k2){ const open = eOut(Math.min(1, k2*2.2)), a = 1 - segT(k2, 0.7, 1), n = 8; ctx.globalAlpha = a;
    for (let i = 0; i < n; i++) { const an = i/n*6.283 + k2*0.8, rr = f.r*0.55*open; disc(f.x + Math.cos(an)*rr, f.y + Math.sin(an)*rr*0.8, f.r*0.36*open, f.cols[i % 2]); }
    disc(f.x, f.y, f.r*0.22*open, f.cols[3]); dots(f.x, f.y, f.r*0.3*open, f.cols[2], 10, 0.8, k2*3); ctx.globalAlpha = 1; } },
  quake:{ back(f, k2){ const a = 1 - k2; ctx.globalAlpha = a; for (let i = 0; i < 3; i++) { const r = (40 + i*60)*eOut(Math.min(1, k2*1.6 + i*0.1)); dots(f.x, f.y - 2, r, i % 2 ? '#c8b8a8' : '#ffb347', Math.round(r*0.5), 0.18); }
    const b = BLK(); for (let i = -3; i <= 3; i++) { let x = f.x, y = f.y - 2; for (let s = 0; s < 8; s++) { x += i*10 + Math.sin(s*7 + i)*6; y += (s % 2 ? 1 : -1)*2; PXR(x, y, b*2, b, '#2a1a12'); } } ctx.globalAlpha = 1; } }
};
/* darkness, colored light and the like that sit over the whole scene, under the characters */
function drawOverlay(){ let dark = SP ? SP.darken : 0, tint = SP ? SP.tint : null;
  BIGFX.forEach(f => { if (f.dark) dark = Math.max(dark, f.dark*Math.sin(Math.min(1, f.t/f.ttl)*Math.PI)); if (f.tint) tint = [f.tint, 0.18*Math.sin(Math.min(1, f.t/f.ttl)*Math.PI)]; });
  if (dark > 0.01) { ctx.fillStyle = `rgba(8,6,22,${dark.toFixed(3)})`; ctx.fillRect(-20, -20, LW + 40, LH + 40); }
  if (tint && tint[1] > 0.01) { ctx.globalAlpha = tint[1]; ctx.fillStyle = tint[0]; ctx.fillRect(-20, -20, LW + 40, LH + 40); ctx.globalAlpha = 1; } }
function drawSpecial(layer){ const s = SP; if (!s) return; const g = floorY, C = s.d.cols || [];
  switch (s.fx) {
    case 'wave': if (layer === 'back') { drawWave(s.crest, s.H, g, C); if (s.once.crash) { const k2 = segT(s.t, 1.9, 2.6); ctx.globalAlpha = 1 - k2; disc(s.x1, g + 4, 60 + k2*140, '#ffffff', 0.12); ctx.globalAlpha = 1; } } break;
    case 'whirl': drawStorm(s, g, C, layer); break;
    case 'vortex': if (layer === 'back') { for (let i = 0; i < 6; i++) dots(s.vx, g + 2, s.vr*(1 - i/6), C[(i % 3) + 1], 18, 0.22, -s.t*8*(1 + i*0.3)); if (s.up > 0 && s.up < 0.85) { const h = hero.ov ? hero.ov.lift : 0, b = BLK()*2; for (let y = 0; y < h; y += b) PXR(s.x1 - 14 + Math.sin(y*0.2 + T*20)*2, g - y - b, 28, b, (y/b) % 3 ? C[2] : C[3]); } } break;
    case 'vanish': if (layer === 'front' && s.d.kind === 'fox') { const n = s.d.nine ? 9 : 3, cx = hero.ov && !hero.ov.hidden ? hero.ov.x : s.tx, cy = g - 60, rr = s.d.nine ? 70 : 48;
        for (let i = 0; i < n; i++) { const a = s.t*4 + i/n*6.283, x = cx + Math.cos(a)*rr, y = cy + Math.sin(a)*rr*0.6, fl = Math.sin(T*20 + i)*2; disc(x, y, 10, C[1]); disc(x, y - 4 + fl, 7, C[2]); disc(x, y - 7 + fl, 4, C[3]); } } break;
    case 'dash': case 'swim': if (layer === 'back') {
      if (s.d.trail === 'stream' && s.path.length > 1) { const k2 = segT(s.t, 1.3, s.dur); ctx.globalAlpha = 1 - k2; const xs = s.path[0].x, xe = s.path[s.path.length - 1].x, b = BLK()*2; for (let x = xs; x < xe; x += b) PXR(x, g - 6 + Math.sin(x*0.08 + s.t*12)*2, b, 10, ((x/b) | 0) % 4 ? C[2] : C[3]); ctx.globalAlpha = 1; }
      if (s.d.trail === 'noodle' && s.path.length > 1) { const k2 = segT(s.t, 1.3, s.dur); ctx.globalAlpha = 1 - k2; for (let r = 0; r < 3; r++) s.path.forEach((p, i) => PXR(p.x - 6, g - 48 - r*10 + Math.sin(i*0.6 + r*2 + s.t*10)*12, 6, 5, r === 1 ? C[1] : C[0])); ctx.globalAlpha = 1; }
      if ((s.d.trail === 'leaf' || s.d.trail === 'maple' || s.d.trail === 'zoom') && hero.ov && segT(s.t, 0.2, 1.3) < 1 && s.t > 0.2) for (let i = 0; i < 6; i++) { const y = g - 20 - i*16, len = 60 + (i*37 % 50); ctx.globalAlpha = 0.5; PXR(hero.ov.x - 30 - len - ((s.t*600 + i*40) % 40), y, len, 2, '#ffffff'); ctx.globalAlpha = 1; } } break;
    case 'crescent': if (layer === 'back' && s.darken > 0.05) drawMoon(LW*0.72, 110, 48, s.darken*2); if (layer === 'front' && s.slashT) { const k2 = segT(s.t - s.slashT, 0, 0.9), a = 1 - k2; if (a <= 0) break; const b = BLK()*2;
        for (let i = 0; i <= 40; i++) { const u = i/40, x = s.x0 + (s.x1 - s.x0 + 80)*u - 40, th = Math.sin(u*Math.PI)*18 + 2, y = g - 50 - Math.sin(u*Math.PI)*130; ctx.globalAlpha = a; PXR(x - b/2, y - th/2, b, th, '#ffffff'); ctx.globalAlpha = a*0.5; PXR(x - b/2, y - th, b, th*2, C[2]); } ctx.globalAlpha = 1; } break;
    case 'rainbow': { if (layer !== 'back') break; const a = 1 - s.fade, cols = ['#ff4d4d','#ff9a3a','#ffd24a','#5ac85a','#4fa0ff','#5a5ad8','#b06ae0'], b = BLK()*2;
      for (let i = 0; i < 7; i++) for (let u = 0; u <= s.build; u += 0.012) { const x = s.x0 - 20 + (s.x1 - s.x0 + 40)*u, y = g - 4 - arcY(u, 150) - i*b; ctx.globalAlpha = a; PXR(x, y, b, b, cols[i]); } ctx.globalAlpha = 1; break; }
    case 'leap': { const kind = s.d.launch || s.d.land;
      if (layer === 'back' && kind === 'sprout') { const h = hero.ov ? Math.min(hero.ov.lift, 46*eOut(segT(s.t, 0, 0.7))) : 0, b = BLK()*2; if (s.t < 1.2) { ctx.globalAlpha = 1 - segT(s.t, 0.9, 1.2); for (let y = 0; y < h + 10; y += b) PXR(s.x0 - 9, g - y - b, 18, b, (y/b) % 4 === 0 ? '#9ad06a' : '#4f9a3c'); ctx.globalAlpha = 1; } }
      if (layer === 'back' && kind === 'lily' && s.t < 0.8) { ctx.globalAlpha = 1 - segT(s.t, 0.5, 0.8); disc(s.x0, g + 2, 36, '#2c6a3a', 0.25); disc(s.x0, g, 30, '#6cb84a', 0.22); ctx.globalAlpha = 1; }
      if (layer === 'back' && kind === 'dragon') drawSerpent(s.path, s.d.cols, true);
      if (layer === 'front' && kind === 'lantern' && hero.ov) { const gr = ctx.createRadialGradient(hero.ov.x, g - hero.ov.lift - 40, 0, hero.ov.x, g - hero.ov.lift - 40, 90); gr.addColorStop(0, 'rgba(255,200,110,.45)'); gr.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = gr; ctx.fillRect(hero.ov.x - 90, g - hero.ov.lift - 130, 180, 180); }
      if (layer === 'back' && kind === 'soar' && hero.ov && hero.ov.lift > 20) { ctx.globalAlpha = 0.5; for (let i = 0; i < 2; i++) { const y = g - hero.ov.lift - 40 + i*10; PXR(hero.ov.x - 160, y, 120, 2, '#ffffff'); } ctx.globalAlpha = 1; }
      break; }
  }
}
/* ================= legendary talents: the big shows ================= */
const RAINBOW7 = ['#ff4d4d','#ff9a3a','#ffd24a','#5ac85a','#4fa0ff','#5a5ad8','#b06ae0'];
Object.assign(BIG, {
  void:{ step(f, dt){ const R = Math.random; for (let i = 0; i < 4; i++) { const a = R()*6.283, r = 150 + R()*60, sp = 260; ps.add({ x:f.x + Math.cos(a)*r, y:f.y + Math.sin(a)*r*0.7, vx:-Math.cos(a)*sp, vy:-Math.sin(a)*sp*0.7, ttl:r/sp*0.95, col:rand(['#c49aff','#ffffff','#6a3aa8','#9ad6ff']), size:rand([1,2]), fade:false }); }
      if (f.t > f.ttl*0.85 && !f.once.end) { f.once.end = 1; ps.burst(f.x, f.y, 40, { cols:['#c49aff','#ffffff','#6a3aa8'], s0:160, s1:420, up:0, g:0, ttl:0.8 }); ps.ring(f.x, f.y, '#c49aff', 160); shake = Math.max(shake, 9); sfx.boss(); } },
    back(f, k2){ const r = 50*Math.sin(Math.min(1, k2*1.2)*Math.PI*0.5)*(1 - segT(k2, 0.85, 1));
      for (let i = 0; i < 3; i++) dots(f.x, f.y, r + 12 + i*12, ['#c49aff','#ffffff','#6a3aa8'][i], 30 + i*6, 0.32, T*(3 - i*0.7), 1);
      disc(f.x, f.y, r, '#05020a'); dots(f.x, f.y, r, '#8a5ad0', 26, 1, -T*4); } },
  phoenix:{ pos(f, k2){ return [-120 + (LW + 240)*k2, f.y + Math.sin(k2*Math.PI*2)*50]; },
    step(f){ const [x, y] = BIG.phoenix.pos(f, f.t/f.ttl); for (let i = 0; i < 4; i++) ps.add({ x:x - 20 + (Math.random() - 0.5)*30, y:y + (Math.random() - 0.5)*24, vx:-80 - Math.random()*80, vy:30 + Math.random()*40, ttl:0.7, col:rand(['#ffd24a','#ff7a3a','#e0362e','#fff3a8']), shape:'flame', size:rand([1,2]) }); },
    front(f, k2){ const [x, y] = BIG.phoenix.pos(f, k2), fl = Math.sin(f.t*16), C3 = ['#ffd24a','#ff7a3a','#e0362e'], circ = (cx, cy, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); };
      ctx.save(); ctx.translate(x, y); ctx.scale(2.4, 2.4);
      for (let i = 0; i < 3; i++) for (let s2 = 0; s2 < 12; s2++) { ctx.globalAlpha = 1 - s2/12; ctx.fillStyle = C3[i]; ctx.fillRect(-26 - s2*8, (i - 1)*6 + Math.sin(s2*0.8 + f.t*10 + i)*4 - 2, 4, 4); }
      ctx.globalAlpha = 1; [[-1, fl, '#e0362e', 50], [1, -fl, '#ff7a3a', 46], [1, -fl, '#ffd24a', 30]].forEach(([sd, ff, c, l]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-30, -l*ff*sd - 6); ctx.lineTo(-10, -l*ff*sd*0.6); ctx.lineTo(10, -4); ctx.fill(); });
      circ(0, 0, 12, '#e0362e'); circ(2, -2, 9, '#ff7a3a'); circ(14, -8, 8, '#ffd24a'); ctx.fillStyle = '#fff3a8'; ctx.fillRect(21, -9, 7, 3); ctx.fillStyle = '#1a1428'; ctx.fillRect(15, -11, 3, 3); ctx.fillStyle = '#ffd24a'; ctx.fillRect(10, -22, 3, 9); ctx.fillRect(14, -20, 2, 6);
      ctx.restore(); } },
  skydragon:{ pos(f, tt){ const k2 = clamp(tt/f.ttl, 0, 1); return { x:LW + 140 - (LW + 520)*k2, y:150 + Math.sin(tt*5)*50 + Math.sin(tt*2.3)*20 }; },
    back(f){ const pts = []; for (let i = 22; i >= 0; i--) pts.push(BIG.skydragon.pos(f, f.t - i*0.035)); drawSerpent(pts, ['#1f50b0','#5ab0ff','#ffd24a','#ffffff'], true); },
    step(f){ const p = BIG.skydragon.pos(f, f.t); if (Math.random() < 0.9) ps.add({ x:p.x + 20, y:p.y + (Math.random() - 0.5)*30, vx:60, vy:(Math.random() - 0.5)*30, ttl:0.8, col:rand(['#ffd24a','#9ad6ff','#ffffff']), shape:'star', size:1 }); } },
  tsunami:{ back(f, k2){ const crest = -120 + (LW + 320)*eIO(k2), H = 130*Math.sin(k2*Math.PI); drawWave(crest, H, floorY, BLUE); },
    step(f){ const k2 = f.t/f.ttl, crest = -120 + (LW + 320)*eIO(k2), H = 130*Math.sin(k2*Math.PI); if (H > 20) for (let i = 0; i < 2; i++) ps.add({ x:crest + Math.random()*20, y:floorY - H, vx:80 + Math.random()*120, vy:-90 - Math.random()*90, g:420, ttl:0.7, col:Math.random() < 0.6 ? '#ffffff' : '#bfe6ff', size:rand([1,2]) }); } },
  icicle:{ back(f, k2){ const grow = eOut(Math.min(1, k2*3.5)), gone = segT(k2, 0.75, 1);
      f.xs.forEach((x, i) => { const h = f.hs[i]*grow*(1 - gone), w = 22 + (i % 3)*6, y = floorY + 4; if (h < 2) return;
        ctx.fillStyle = '#6fb8e8'; ctx.beginPath(); ctx.moveTo(x - w/2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w/2, y); ctx.fill();
        ctx.fillStyle = '#d6f2ff'; ctx.beginPath(); ctx.moveTo(x - w/4, y); ctx.lineTo(x, y - h); ctx.lineTo(x + 2, y); ctx.fill(); PXR(x - 1, y - h, 2, h*0.4, '#ffffff'); });
      if (gone > 0 && !f.once.shatter) { f.once.shatter = 1; f.xs.forEach((x, i) => ps.burst(x, floorY - f.hs[i]*0.5, 12, { cols:['#ffffff','#bfe9ff','#6fb8e8'], s0:80, s1:260, up:120, ttl:0.8 })); sfx.land(); } } },
  skysplit:{ front(f, k2){ const w = 6 + Math.sin(k2*Math.PI)*46, a = 1 - segT(k2, 0.7, 1);
      ctx.globalAlpha = a*0.35; PXR(f.x - w*2, 0, w*4, LH, '#fff6c8'); ctx.globalAlpha = a; PXR(f.x - w/2, 0, w, LH, '#ffffff');
      for (let i = 0; i < 8; i++) { const y = 40 + i*55, len = 60 + Math.sin(i*3 + f.t*20)*30; PXR(f.x - w/2 - len, y, len, 2, '#ffffff'); PXR(f.x + w/2, y + 20, len, 2, '#ffffff'); } ctx.globalAlpha = 1; } },
  prism:{ front(f, k2){ const a = Math.sin(k2*Math.PI), dx = f.x1 - f.x0, dy = f.y1 - f.y0, len = Math.hypot(dx, dy) || 1, nx = -dy/len, ny = dx/len, b = BLK();
      for (let i = 0; i < 7; i++) { const off = (i - 3)*4*a; ctx.globalAlpha = a; for (let s = 0; s <= 1; s += 0.02) { const wv = Math.sin(s*20 + f.t*30)*2; PXR(f.x0 + dx*s + nx*(off + wv) - b/2, f.y0 + dy*s + ny*(off + wv) - b/2, b, b, RAINBOW7[i]); } }
      ctx.globalAlpha = a; disc(f.x1, f.y1, 18*a + 4, '#ffffff'); ctx.globalAlpha = 1; },
    step(f){ if (Math.random() < 0.9) ps.add({ x:f.x1, y:f.y1, vx:(Math.random() - 0.5)*300, vy:(Math.random() - 0.5)*300, ttl:0.5, col:rand(RAINBOW7), shape:'star', size:1 }); } },
  nova:{ front(f, k2){ const a = 1 - k2, b = BLK();
      for (let i = 0; i < 16; i++) { const an = i/16*6.283 + k2*0.6, l = 40 + eOut(k2)*220; ctx.globalAlpha = a; for (let s = 20; s < l; s += b*2) PXR(f.x + Math.cos(an)*s - b/2, f.y + Math.sin(an)*s - b/2, b, b, i % 2 ? '#fff3a8' : '#c9a6ff'); }
      [0, 0.15, 0.3].forEach((d, i) => { const kk = segT(k2, d, 1); if (kk > 0) dots(f.x, f.y, 20 + eOut(kk)*200, ['#ffffff','#ffd24a','#c9a6ff'][i], 48, 1, 0, 1.5); });
      disc(f.x, f.y, 26*(1 - k2) + 2, '#ffffff'); ctx.globalAlpha = 1; } },
  meteor:{ front(f, k2){ const fall = Math.min(1, k2/0.55); if (fall >= 1) return; const x = f.x + 320*(1 - fall), y = -80 + (floorY + 80)*fall*fall;
      for (let s = 0; s < 14; s++) { ctx.globalAlpha = 1 - s/14; disc(x + s*14, y - s*14*0.9*(fall < 0.2 ? 1 : 1.6), 18 - s, ['#fff3a8','#ffd06a','#ff8a3a','#e0362e'][s % 4]); }
      ctx.globalAlpha = 1; disc(x, y, 22, '#5a5468'); disc(x - 4, y - 4, 14, '#8a849a'); disc(x + 6, y + 5, 5, '#3a3448'); },
    step(f){ if (f.t/f.ttl > 0.55 && !f.once.hit) { f.once.hit = 1; addBig('quake', { x:f.x, y:floorY, ttl:1.2 }); ps.burst(f.x, floorY - 20, 60, { cols:['#ff8a3a','#ffd06a','#e0362e','#5a5468','#ffffff'], s0:160, s1:520, up:320, g:600, ttl:1.4, sizes:[2,3,4] }); ps.ring(f.x, floorY - 10, '#ffd06a', 180); shake = Math.max(shake, 16); flash(); sfx.boss(); sfx.land(); } } },
  clock:{ back(f, k2){ const a = Math.min(1, k2*5)*(1 - segT(k2, 0.85, 1)), r = 120; ctx.globalAlpha = a*0.25; disc(f.x, f.y, r, '#cfe0ff'); ctx.globalAlpha = a;
      dots(f.x, f.y, r, '#ffffff', 60, 1, 0, 1); for (let i = 0; i < 12; i++) { const an = i/12*6.283; PXR(f.x + Math.cos(an)*(r - 14) - 3, f.y + Math.sin(an)*(r - 14) - 3, 6, 6, '#ffffff'); }
      const hand = (an, l, w) => { for (let s = 0; s < l; s += 3) PXR(f.x + Math.cos(an)*s - w/2, f.y + Math.sin(an)*s - w/2, w, w, '#ffffff'); };
      hand(-Math.PI/2 - f.t*3, r*0.75, 4); hand(-Math.PI/2 - f.t*0.6, r*0.5, 6); disc(f.x, f.y, 7, '#ffd24a'); ctx.globalAlpha = 1; } },
  drums:{ front(f, k2){ const a = 1 - segT(k2, 0.6, 1), r = 50 + eOut(k2)*140; ctx.globalAlpha = a;
      let px = null, py = null; for (let i = 0; i <= 40; i++) { const an = i/40*6.283, jr = r + (Math.random() - 0.5)*18, x = f.x + Math.cos(an)*jr, y = f.y + Math.sin(an)*jr*0.7; if (px !== null) { ctx.strokeStyle = i % 2 ? '#fff7a8' : '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke(); } px = x; py = y; }
      for (let i = 0; i < 6; i++) { const an = i/6*6.283 + f.t*3, x = f.x + Math.cos(an)*(r*0.55), y = f.y + Math.sin(an)*(r*0.55)*0.7; disc(x, y, 12, '#c8372f'); disc(x, y, 5, '#ffd24a'); } ctx.globalAlpha = 1; } },
  sun:{ back(f, k2){ const a = Math.sin(k2*Math.PI); ctx.globalAlpha = a*0.6; ctx.fillStyle = '#ffd86a';
      for (let i = 0; i < 12; i++) { const an = i/12*6.283 + f.t*0.6; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(an - 0.09)*LW, f.y + Math.sin(an - 0.09)*LW); ctx.lineTo(f.x + Math.cos(an + 0.09)*LW, f.y + Math.sin(an + 0.09)*LW); ctx.fill(); }
      ctx.globalAlpha = a; disc(f.x, f.y, 40, '#fff3a8'); disc(f.x, f.y, 26, '#ffffff'); ctx.globalAlpha = 1; } },
  tornado:{ cx(f, k2){ return -80 + (LW + 160)*k2; }, back(f, k2){ drawWhirl(BIG.tornado.cx(f, k2), floorY, Math.sin(k2*Math.PI), f.t, f.cols, 'back', true); }, front(f, k2){ drawWhirl(BIG.tornado.cx(f, k2), floorY, Math.sin(k2*Math.PI), f.t, f.cols, 'front', true); },
    step(f){ const k2 = f.t/f.ttl; if (Math.random() < 0.8) ps.add({ x:BIG.tornado.cx(f, k2) + (Math.random() - 0.5)*90, y:floorY - Math.random()*160, vx:(Math.random() - 0.5)*120, vy:-80, ttl:0.6, col:rand(['#ffffff','#c8d4e0','#4f9a50']), shape:'leaf', size:1 }); } },
  koi:{ back(f, k2){ const rise = Math.min(1, k2/0.55), b = BLK()*2;
      if (rise < 1) { ctx.globalAlpha = 0.7; for (let y = 0; y < LH; y += b) PXR(f.x - 30, y, 60, b, (Math.floor(y/b + f.t*20) % 3) ? '#5ab0ff' : '#bfe6ff'); ctx.globalAlpha = 1;
        const y = floorY - 20 - (floorY - 140)*eIO(rise), w = Math.sin(f.t*14)*4; disc(f.x + w, y, 16, '#ff7a3a', 1.3); disc(f.x + w, y - 6, 9, '#ffffff'); PXR(f.x + w - 10, y + 16, 20, 10, '#ff7a3a'); PXR(f.x + w - 4, y - 14, 3, 3, '#1a1428'); }
      else { const pts = []; for (let i = 18; i >= 0; i--) { const tt = Math.max(0, (k2 - 0.55)*f.ttl - i*0.03); pts.push({ x:f.x + Math.sin(tt*6)*60, y:140 - tt*220 }); } drawSerpent(pts, ['#1f50b0','#5ab0ff','#ffd24a','#ffffff'], true); } },
    step(f){ if (f.t/f.ttl > 0.55 && !f.once.tf) { f.once.tf = 1; flash(); ps.burst(f.x, 140, 40, { cols:['#ffd24a','#5ab0ff','#ffffff'], s0:120, s1:360, up:80, ttl:1.0, shape:'star' }); ps.text(f.x, 100, 'DRAGON!', { scale:4, col:'#ffd24a' }); sfx.boss(); } } },
  firework:{ front(f, k2){ const a = 1 - k2; ctx.globalAlpha = a; for (let ring = 0; ring < 2; ring++) dots(f.x, f.y + k2*20, (30 + eOut(k2)*110)*(1 - ring*0.4), ring ? '#ffffff' : f.col, 28, 1, ring*0.1, 1.2); ctx.globalAlpha = 1; } },
  foxring:{ front(f, k2){ for (let i = 0; i < 9; i++) { const an = f.t*5 + i/9*6.283, orb = k2 < 0.5, kk = segT(k2, 0.5, 0.95);
      const x = orb ? f.x + Math.cos(an)*80 : lerp(f.x + Math.cos(an)*80, f.tx, eIO(kk)), y = orb ? f.y + Math.sin(an)*50 : lerp(f.y + Math.sin(an)*50, f.ty, eIO(kk)), fl = Math.sin(T*20 + i)*2;
      if (kk >= 1) continue; disc(x, y, 11, '#3a8ae8'); disc(x, y - 4 + fl, 7, '#8ad8ff'); disc(x, y - 7 + fl, 4, '#e0ffff'); } },
    step(f){ if (f.t/f.ttl > 0.95 && !f.once.hit) { f.once.hit = 1; ps.burst(f.tx, f.ty, 36, { cols:['#3a8ae8','#8ad8ff','#e0ffff'], s0:120, s1:340, up:40, ttl:0.9, shape:'flame' }); ps.ring(f.tx, f.ty, '#8ad8ff', 120); sfx.boss(); } } },
  aurora:{ back(f, k2){ const a = Math.sin(k2*Math.PI), b = BLK()*2, cols = ['#3cff9a','#2fd0c0','#7a8aff','#c06ae0'];
      for (let x = -20; x < LW + 20; x += b) { const base = 40 + Math.sin(x*0.006 + f.t*0.8)*30, h = 110 + Math.sin(x*0.013 + f.t*1.7)*50, c = cols[Math.floor((x*0.004 + f.t*0.5)) & 3];
        for (let y = 0; y < h; y += b) { ctx.globalAlpha = a*0.55*(1 - y/h)*(0.6 + 0.4*Math.sin(x*0.05 + y*0.02 + f.t*3)); PXR(x, base + y, b, b, c); } } ctx.globalAlpha = 1; } },
  ribbons:{ back(f, k2){ const head = -200 + (LW + 700)*k2, b = BLK()*2, a = 1 - segT(k2, 0.8, 1); ctx.globalAlpha = a;
      for (let i = 0; i < 7; i++) for (let x = Math.max(-20, head - 600); x < Math.min(LW + 20, head); x += b) { const y = 110 + i*b*1.5 + Math.sin(x*0.018 + f.t*5)*40; PXR(x, y, b, b*1.5, RAINBOW7[i]); }
      ctx.globalAlpha = 1; } }
});
/* legendary talents: returns true when it knows the show */
function legendPerk(p, cx, cy){ const hx = hero.x, hy = hero.y - 60, R = Math.random;
  switch (p.fx) {
    case 'void': addBig('void', { x:cx, y:clamp(cy, 120, LH - 180), ttl:1.8, dark:0.4 }); sfx.boss(); return true;
    case 'phoenix': addBig('phoenix', { ttl:2.0, y:150 }); ps.text(hx, hy - 80, '$ +1/2', { scale:3, col:'#ff6b81' }); return true;
    case 'dragon': addBig('skydragon', { ttl:2.2 }); sfx.boss(); return true;
    case 'tsunami': addBig('tsunami', { ttl:2.0 }); shake = Math.max(shake, 6); sfx.land(); return true;
    case 'icicle': { const xs = [], hs = []; for (let i = 0; i < 7; i++) { xs.push(clamp(cx + (i - 3)*70 + (R() - 0.5)*20, 30, LW - 30)); hs.push(70 + R()*90); } addBig('icicle', { ttl:1.6, xs, hs, tint:'#9fd4f5' }); sfx.land(); return true; }
    case 'skysplit': addBig('skysplit', { x:cx, ttl:1.0 }); flash(); shake = Math.max(shake, 10); sfx.slash(); setTimeout(() => sfx.boss(), 120); return true;
    case 'prism': addBig('prism', { x0:hx + 20, y0:hy, x1:cx, y1:cy, ttl:0.9 }); return true;
    case 'supernova': addBig('nova', { x:cx, y:clamp(cy, 100, LH - 160), ttl:1.3 }); ps.burst(cx, cy, 40, { cols:['#ffffff','#fff3a8','#c9a6ff'], s0:120, s1:420, up:0, g:40, ttl:1.1, shape:'star' }); shake = Math.max(shake, 8); sfx.boss(); return true;
    case 'bigmeteor': addBig('meteor', { x:clamp(cx, 80, LW - 80), ttl:1.1 }); return true;
    case 'timestop': addBig('clock', { x:LW/2, y:200, ttl:p.freeze || 3, tint:'#9fb8e8', dark:0.18 }); sfx.combo(3); return true;
    case 'drums': addBig('drums', { x:hx, y:hy, ttl:1.2 }); strike(cx, cy + 30); flash(); shake = Math.max(shake, 9); sfx.boss(); return true;
    case 'sunburst': addBig('sun', { x:hx, y:hy - 20, ttl:1.5 }); return true;
    case 'tornado': addBig('tornado', { ttl:2.0, cols:['#5a6a7a','#c8d4e0','#ffffff','#e8eef4','#ffffff'] }); shake = Math.max(shake, 4); return true;
    case 'koi': addBig('koi', { x:clamp(cx, 80, LW - 80), ttl:2.0 }); return true;
    case 'grandfireworks': for (let i = 0; i < 6; i++) after(i*0.18, () => { const x = 120 + R()*(LW - 240), y = 70 + R()*150, col = rand(['#f0564e','#ffd24a','#6cbf4b','#4f8fe0','#f79ab1','#c9a6ff']);
      addBig('firework', { x, y, col, ttl:1.1 }); ps.burst(x, y, 26, { cols:[col, '#ffffff'], s0:90, s1:240, g:160, ttl:1.1, shape:'star' }); sfx.coin(); }); return true;
    case 'bigmoon': addBig('moon', { x:LW*0.7, y:150, r:110, ttl:3.0, dark:0.42 }); for (let i = 0; i < 30; i++) ps.add({ x:R()*LW, y:R()*LH*0.5, ttl:2 + R(), col:rand(['#ffffff','#fff3a8']), shape:'star', size:1, fadeIn:0.4 }); return true;
    case 'foxring': addBig('foxring', { x:hx, y:hy - 10, tx:cx, ty:cy, ttl:1.4 }); return true;
    case 'bigbloom': addBig('bloom', { x:cx, y:clamp(cy, 120, LH - 180), ttl:1.8, r:170, cols:['#ffb3c8','#ff7aa0','#fff0f4','#ffd24a'] }); ps.burst(cx, cy, 40, { cols:['#ffb3c8','#ff7aa0','#ffffff'], s0:80, s1:300, up:120, g:60, ttl:1.6, shape:'petal' }); return true;
    case 'rainbowwave': addBig('ribbons', { ttl:1.8 }); return true;
    case 'aurora': addBig('aurora', { ttl:2.6, dark:0.3 }); for (let i = 0; i < 24; i++) ps.add({ x:R()*LW, y:R()*LH*0.45, ttl:2 + R(), col:rand(['#ffffff','#bff0ff']), shape:'star', size:1, fadeIn:0.4 }); return true;
  }
  return false;
}
/* ================= arcade: one favorite place, endless waves ================= */
const rareAdd = () => run && run.arcade ? run.arcade.rareAdd : 0;
function showArcade(){
  mode = 'setup'; const list = JV.LEVELS.map((l, i) => i).filter(i => i > 0);
  let sel = list[0], pg = 0;   /* always opens on the first page */
  showOverlay(`<div class="panel setup2 arcade">
    <div class="s-head"><span class="s-kicker">アーケード · Arcade</span><h3>どこであそぶ？<small>Pick a place to play</small></h3></div>
    <div class="arc-row"><button class="pg-arrow" id="arcPrev" type="button" aria-label="Previous places">‹</button><div class="arc-cards" id="arcCards"></div><button class="pg-arrow" id="arcNext" type="button" aria-label="More places">›</button></div>
    <div class="pg-dots" id="arcDots"></div>
    <p class="s-note arc-note">Endless waves in one place, with 3 hearts. Every wave is a little faster, hearts turn up more often and rare finds get likelier. A boss steps in every 4–5 waves. All the koban you earn are yours to keep. ⚡ Past wave 15, a storm might bring someone new…</p>
    <div class="s-foot"><button class="btn secondary sm" id="arcBack" type="button">← もどる</button><span></span><button class="btn gold big" id="arcGo" type="button" autofocus>${bi('つぎへ','Next')} →</button></div></div>`, 'dim');
  const per = () => { const w = overlay.clientWidth; return w < 560 ? 2 : w < 900 ? 3 : 4; };
  const pagesN = () => Math.ceil(list.length/per());
  const draw = (focusSel) => { const n = per(), pages = pagesN(); pg = ((pg % pages) + pages) % pages;
    const box = $('#arcCards'), hadFocus = focusSel || box.contains(document.activeElement); box.style.gridTemplateColumns = `repeat(${n}, minmax(0,1fr))`;
    box.innerHTML = list.slice(pg*n, pg*n + n).map(i => { const l = JV.LEVELS[i], best = PR.S.best['arc' + i] || 0;
      return `<button type="button" class="arc-card ${i === sel ? 'on' : ''}" data-arc="${i}" aria-pressed="${i === sel}"><span class="arc-thumb${l.proc ? ' pix' : ''}" style="background-image:url('${l.img}')"></span><b class="jp">${escHTML(l.name)}</b><small>${escHTML(l.en)}</small><em>${best ? 'Best · Wave ' + best : 'まだ · Not played'}</em></button>`; }).join('');
    $('#arcDots').innerHTML = `<span>${pg + 1} / ${pages}</span>`;
    if (hadFocus) { const c = box.querySelector('.arc-card.on'); if (c) c.focus(); } };
  const go = () => { overlay.onclick = null; PR.setSetting('arcadeScene', sel); showSetup(sel); };
  /* the arrows wrap around: left from the first page goes to the last, right from the last comes back to the first */
  const turn = d => { pg += d; const n = per(), first = list[((pg % pagesN()) + pagesN()) % pagesN()*n]; if (first != null) sel = first; sfx.tab(); draw(); };
  const step = d => { const i = (list.indexOf(sel) + d + list.length) % list.length; sel = list[i]; pg = Math.floor(i/per()); sfx.hover(); draw(); };
  overlay.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'arcPrev') turn(-1); else if (b.id === 'arcNext') turn(1);
    else if (b.dataset.arc) { const i = +b.dataset.arc; if (i === sel && (e.detail > 1 || e.detail === 0)) return go(); sel = i; sfx.hover(); draw(e.detail === 0); }
    else if (b.id === 'arcGo') go(); else if (b.id === 'arcBack') { overlay.onclick = null; showModes(); } };
  /* ← → pick a place (wrapping at the ends), Enter plays it */
  overlay._keys = (k, e) => { if (k === 'ArrowLeft' || k === 'ArrowRight') { step(k === 'ArrowLeft' ? -1 : 1); return true; }
    if (k === 'Enter' && !(e.target.closest && e.target.closest('#arcBack,#arcPrev,#arcNext'))) { go(); return true; } return false; };
  draw();
}
G.showArcade = showArcade;
/* a wave is cleared: no stopping — a quick cheer, the counter ticks up, and the traveler runs on into the next, faster wave */
function arcadeClear(){
  const A = run.arcade, n = run.level, mult = coinMult(), flawless = run.levelClean, wasBoss = A.bossNow, r0 = run;
  const bonus = Math.round((20 + 6*Math.min(n, 30))*mult), fb = flawless ? Math.round(30*mult) : 0, bossBonus = wasBoss ? Math.round(120*mult) : 0; PR.bump('levelsCleared'); if (flawless) PR.bump('flawlessLevels');
  let loot = null; if (wasBoss) { A.bosses++; PR.bump('bossWins'); loot = PR.rollLoot(rand([['hand'], ['head','top','legs','back','fx']]), lootM(), A.rareAdd + 0.05); if (boss) { const b = boss; b.rest = 'bow'; b.set('bow', { next:'sad' }); after(0.7, () => { if (boss === b) b.dashTo(LW + 160, () => { if (boss === b) boss = null; }); }); } sfx.victory(); }
  const total = bonus + fb + bossBonus; PR.earn(total, 'level'); run.coins += total; gainXp(wasBoss ? 30 : 10); if (!wasBoss) sfx.waveUp(); hero.rest = 'cheer'; hero.set('cheer'); ps.confetti(hero.x, hero.y - 70, 30);
  const key = 'arc' + A.scene, prev = PR.S.best[key] || 0, rec = n > prev; if (rec) { PR.S.best[key] = n; PR.save(); }
  /* every wave: faster (two rolls of 1–3%), hearts a little likelier, rare finds likelier — the numbers stay secret */
  A.speedMul *= 1 + (randInt(1, 3) + randInt(1, 3))/100; A.heartP += randInt(1, 3)/100; A.rareAdd += 0.01;
  if (wasBoss) A.nextBoss = n + randInt(4, 5); A.bossNow = n + 1 === A.nextBoss; if (A.bossNow) run.bossDef = nextArcBoss();
  ps.text(LW/2, 132, wasBoss ? 'BOSS DEFEATED!' : 'WAVE ' + n + ' CLEAR!', { scale:5, col:wasBoss ? '#ffd24a' : '#ffffff', ttl:1.5, vy:-10 });
  ps.text(LW/2, 186, '+' + fmt(total) + ' 小判' + (flawless ? '  むきず!' : ''), { scale:3, col:'#ffe08a', ttl:1.5, vy:-10 });
  after(0.55, () => { if (run !== r0 || run.over) return; ps.text(LW/2, 232, 'SPEED UP!', { scale:4, col:'#9fe4ff', ttl:1.2, vy:-14 }); sfx.speedUp(); });
  if (rec && prev > 0 && !A.bestShown) { A.bestShown = true; after(0.9, () => { if (run === r0) ps.text(LW/2, 276, 'NEW BEST!', { scale:3, col:'#ff8ad0', ttl:1.4 }); }); }
  if (loot) after(0.4, () => chestPop(loot, 'ボスのたから · Boss prize'));
  /* Rai, the storm samurai, can answer the call from wave 15 on: 10% there, 2% more for every wave after */
  const RAI = 'samurai_rai', raiP = 0.10 + 0.02*(n - 15);
  if (n >= 15 && JV.characters.byId[RAI] && !PR.ownsChar(RAI) && Math.random() < raiP) { PR.grant('char', RAI, 'arcade'); PR.saveNow(); const rai = JV.characters.byId[RAI]; JV.bus.emit('character:earned', rai);
    after(0.35, () => { strike(hero.x + 30, floorY - 4); after(0.12, () => strike(hero.x - 50, floorY - 4)); flash(); shake = Math.max(shake, 12); banner('らいがなかまに！', 'A storm rolls in… Rai the Storm Samurai joined you!', 'abil'); }); }
  PR.checkAchievements();
  /* run off to the right and come back in from the left on the next wave; now and then the road brings an encounter */
  const go = () => { if (run !== r0 || run.over) return; beginLevel(n + 1, true, true); };
  after(1.0, () => { if (run !== r0 || run.over) return; hero.rest = 'ready'; hero.dashTo(LW + 60, () => {
    if (run !== r0 || run.over) return;
    if (!A.bossNow && Math.random() < 0.15) { run.enc = [n]; mode = 'levelclear'; setDeck(false); maybeEncounter(n, () => { hideOverlay(); mode = 'playing'; go(); }); } else go(); }); });
}
/* a reward drops in as a treasure chest: it rattles, bursts open and shows what was inside — without stopping play */
function chestPop(it, label){
  if (!it) return; const host = $('#stage'); if (!host) return; $$('.chest-pop', host).forEach(o => o.classList.add('gone'));
  const e = el('div', { class:'chest-pop r' + it.rarity }, `<div class="cp-box">${art('chest')}</div><div class="cp-item">${sparkArt('item:' + it.id)}<small>${escHTML(label)}</small><b>${escHTML(it.name.jp)}</b><span>${escHTML(it.name.short || it.name.en)} · ${stars(it.rarity)}</span></div>`);
  host.appendChild(e); paintArts(e); sfx.chestShake(); after(0.3, () => sfx.chestShake()); after(0.6, () => sfx.chestShake());
  after(0.9, () => { e.classList.add('open'); sfx.chestOpen(); const r = e.getBoundingClientRect(), sr = stage.getBoundingClientRect(), x = (r.left + r.width/2 - sr.left)/scale, y = (r.top + r.height*0.45 - sr.top)/scale;
    ps.burst(x, y, 34, { cols:['#ffd24a','#ffffff','#fff3a8', it.rarity >= 5 ? '#ff8ad0' : '#9fe4ff'], s0:90, s1:320, up:120, ttl:1.2, shape:'star' }); ps.ring(x, y, '#ffe08a', 120); if (it.rarity >= 4) sfx.unlock(it.rarity); });
  after(4.2, () => e.classList.add('gone'));
}
G._chest = chestPop;
/* out of hearts: the arcade run ends, everything earned is kept */
function arcadeOver(){
  if (!run || run.over) return; run.over = true; mode = 'over'; clearPrompt(); setDeck(false); $('#missFlash').classList.remove('show'); cancelSpecial();
  const A = run.arcade, waves = run.level, key = 'arc' + A.scene, best = Math.max(PR.S.best[key] || 0, waves - 1); PR.S.best[key] = best;
  PR.max('bestScore', Math.round(run.score)); const got = PR.checkAchievements(); PR.saveNow(); JV.bus.emit('game:state', { running:false });
  sfx.gameOver(); hero.rest = 'sad'; hero.set('sad');
  const lv = sceneOf(waves), r0 = run;
  after(1.1, () => { if (run !== r0 || mode !== 'over') return; showOverlay(`<div class="panel end">
      <div class="ribbon">${bi('ゲームオーバー','Arcade over at Wave ' + waves)}</div>
      <p class="clear-line"><span class="jp"><ruby>${lv.name}<rt>${lv.reading}</rt></ruby></span> · Best here: Wave ${best || 0}${A.bosses ? ` · ${A.bosses} boss${A.bosses > 1 ? 'es' : ''} beaten` : ''}</p>
      <div class="end-stats"><div><b>${run.score % 1 ? run.score.toFixed(1) : run.score}</b><span>てん Score</span></div><div><b><i class="koban"></i>${fmt(run.coins)}</b><span>小判 earned (kept)</span></div><div><b>×${run.bestCombo}</b><span>Best combo</span></div><div><b>${waves - 1}</b><span>Waves cleared</span></div></div>
      ${got.chars.map(c => `<p class="unlock-line">🎉 New friend: <b>${escHTML(c.name.jp)}</b> ${escHTML(c.name.en)}!</p>`).join('')}
      <div class="end-form"><input id="scoreName" type="text" maxlength="20" autocomplete="nickname" placeholder="なまえ · Name"><button class="btn secondary" id="saveScore">Save score</button></div>
      <div class="panel-nav"><button class="btn secondary" id="endShop">${bi('おみせ','Shop')}</button><button class="btn secondary" id="endArc">${bi('ばしょ','Places')}</button><button class="btn gold big" id="endAgain" autofocus>${bi('もういちど','Play again')}</button></div></div>`, 'dim');
    $('#saveScore').onclick = e => { saveScore($('#scoreName').value); e.target.textContent = 'Saved ✓'; e.target.disabled = true; };
    $('#endAgain').onclick = () => startRun({ arcade:A.scene }); $('#endArc').onclick = showArcade; $('#endShop').onclick = () => { showTitle(); JV.shop.open('shop'); }; });
}
/* the sushi belt: dishes fly to the traveler, who eats them */
let belt = null;
const beltK = () => (LW - 60)/(LH - 90);
function eatCard(c){ const e = c.el; e.classList.add('eaten'); after(0.35, () => e.remove());
  const tx = (bossLvl() && boss && run.correctLevel >= NEED) ? boss.x - 70 : heroXFor(run.correctLevel), ty = floorY - 64;
  belt.eat(c, tx + 12, ty, () => { ps.burst(tx + 12, ty, 18, { cols:['#ffffff','#ffd24a','#ff8ab0'], s0:60, s1:220, up:60, ttl:0.6, shape:'star' }); ps.ring(tx + 12, ty, '#ffffff', 54); ps.text(tx + 10, ty - 70, rand(['YUM!','NOM!','MMM!','UMAI!']), { scale:3, col:'#ffe08a', ttl:0.9 }); sfx.coin(); });
  sfx.dash(); }
/* ================= the title screen is a little playground: walk about and jump while you decide ================= */
const tm = { l:false, r:false, air:false, vy:0, target:null, moved:false };
const titleLive = () => mode === 'title' && !!hero && overlay.classList.contains('title') && wrap.offsetParent !== null && !$('#gameCard').classList.contains('in-hub');
const titleBounds = () => { const vis = Math.min(LW, wrap.clientWidth/scale); return [(LW - vis)/2 + 44, (LW + vis)/2 - 44]; };
function titleReset(){ tm.l = tm.r = tm.air = false; tm.vy = 0; tm.target = null; tm.moved = false; if (hero) { hero.flip = false; hero.lift = 0; } }
function titleJump(){ if (!titleLive() || tm.air) return; tm.air = true; tm.vy = -560; hero.set('jump'); sfx.dash(); }
function stepTitle(dt){
  if (!titleLive()) { if (hero && (tm.air || hero.lift || hero.state === 'walk' || hero.state === 'jump')) { tm.air = tm.l = tm.r = false; tm.target = null; hero.lift = 0; if (hero.state === 'walk' || hero.state === 'jump') hero.set(hero.rest || 'idle'); } return; }
  const [minX, maxX] = titleBounds();
  let dir = (tm.r ? 1 : 0) - (tm.l ? 1 : 0);
  if (!dir && tm.target != null) { const d = tm.target - hero.x; if (Math.abs(d) < 5) tm.target = null; else dir = Math.sign(d); }
  if (dir) { const nx = clamp(hero.x + dir*190*dt, minX, maxX); if (nx === hero.x) tm.target = null; hero.x = nx; hero.flip = dir < 0; tm.moved = true; }
  if (tm.air) { tm.vy += 1500*dt; hero.lift = Math.max(0, (hero.lift||0) - tm.vy*dt); if (hero.lift <= 0 && tm.vy > 0) { hero.lift = 0; tm.air = false; ps.dust(hero.x, hero.y, 6); sfx.land(); } }
  const want = tm.air ? 'jump' : dir ? 'walk' : 'idle';
  if (want !== 'idle') { if (hero.state !== want) hero.set(want); } else if (hero.state === 'walk' || hero.state === 'jump') hero.set('idle');
}
function initTitlePlay(){
  const act = e => { if (e.ctrlKey || e.metaKey || e.altKey) return null; const t = e.target, tag = t && t.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return null;
    const c = e.code, k = e.key; return c === 'ArrowLeft' || c === 'KeyA' || k === 'ArrowLeft' ? 'l' : c === 'ArrowRight' || c === 'KeyD' || k === 'ArrowRight' ? 'r' : c === 'Space' || c === 'KeyW' || k === ' ' ? 'j' : null; };   /* ↑ ↓ step through the title menu */
  document.addEventListener('keydown', e => { if (!titleLive()) return; const a = act(e); if (!a) return; e.preventDefault(); if (a === 'j') { if (!e.repeat) titleJump(); } else { tm[a] = true; tm.target = null; } });
  document.addEventListener('keyup', e => { const a = act(e); if (a === 'l') tm.l = false; else if (a === 'r') tm.r = false; else if (a === 'j' && titleLive()) e.preventDefault(); });
  window.addEventListener('blur', () => { tm.l = tm.r = false; });
  /* touch or mouse: tap to the left or right to walk there, tap up high (or on the character) to jump */
  overlay.addEventListener('pointerdown', e => { if (!titleLive() || e.target.closest('button,a,input,select,.coin-pill')) return;
    const sr = stage.getBoundingClientRect(), x = (e.clientX - sr.left)/scale, y = (e.clientY - sr.top)/scale, [minX, maxX] = titleBounds();
    if (y < hero.y - 190 || (Math.abs(x - hero.x) < 36 && y > hero.y - 130)) titleJump(); else tm.target = clamp(x, minX, maxX); });
}
/* ================= every character grows: experience, levels and what they learn ================= */
const lootM = () => DIFF[run.diff].loot * (PR.hasTrait('loot') ? 1.1 : 1);
function gainXp(n){
  if (!run || !hero) return; run.xp = (run.xp||0) + n; run.levelXp = (run.levelXp||0) + n; const up = PR.addXp(n); if (!up) return;
  const tr = PR.TRAITS[up], nm = hero.sprite.def.name; hero.glow = PR.glowOf();
  sfx.unlock(4); banner('レベル ' + up + '！', (nm.short || nm.en) + ' learned ' + tr.en, 'abil'); ps.confetti(hero.x, hero.y - 70, 44); ps.ring(hero.x, hero.y - 60, '#fff7a8', 150); ps.text(hero.x, hero.y - 165, 'LEVEL UP!', { scale:4, col:'#ffe08a', ttl:1.6 });
  JV.toast(`⭐ <b>${escHTML(nm.jp)}</b> Lv ${up} — <b>${tr.jp}</b> ${tr.en}: ${escHTML(tr.text)}`, 6500);
}
const xpLine = () => { const id = PR.char(), l = PR.charLevel(id), nm = hero.sprite.def.name; return `★ ${escHTML(nm.short || nm.en)} Lv ${l}${l < 10 ? ' · ' + (PR.XP_AT[l+1] - PR.charXp(id)) + ' XP to Lv ' + (l+1) : ' · MAX'}`; };

/* ================= overlays ================= */
function showOverlay(html, cls=''){ overlay._keys = null; overlay.className = 'overlay show ' + cls; overlay.innerHTML = html; paintArts(); wrap.classList.add('menu'); layout(); fitPanel(); overlay.scrollTop = 0; const f = overlay.querySelector('[autofocus]'); if (f) f.focus(); return overlay; }
/* a menu taller than the stage is shrunk to fit (down to 60%); past that the overlay scrolls */
function fitPanel(){ const p = overlay && overlay.firstElementChild; if (!p || !overlay.classList.contains('show') || overlay.classList.contains('title')) return;
  p.style.zoom = ''; const avail = overlay.clientHeight - 16, h = p.offsetHeight; if (avail > 120 && h > avail) p.style.zoom = Math.max(0.55, avail/h).toFixed(3); }
G.fitPanel = fitPanel;
function hideOverlay(){ overlay.className = 'overlay'; overlay.innerHTML = ''; wrap.classList.remove('menu'); layout(); }
const coinPill = () => `<span class="coin-pill" data-coins><i class="koban"></i><b>${fmt(PR.coins())}</b></span>`;
function syncCoins(){ $$('[data-coins] b').forEach(b => b.textContent = fmt(PR.coins())); }
G.coinPill = coinPill;

function showTitle(){
  if (autoTh) { autoTh = false; setTheatre(false); }
  mode = 'title'; run = null; boss = null; belt = null; cancelSpecial(); clearPrompt(); setBg(0); hud.classList.add('hidden'); deck.classList.add('idle'); setDeck(false); $('#missFlash').classList.remove('show');
  if (!hero) hero = makeHero(); else G.refreshHero(); titleReset(); hero.x = titleX(); hero.y = floorY; hero.rest = 'idle'; hero.set('appear', { next:'idle' }); hero.vis = true; spawnPet();
  AU.context('adventure'); JV.bus.emit('game:state', { running:false });
  const c = hero.sprite.def;
  showOverlay(`<div class="title-screen">
      <div class="title-top">${coinPill()}</div>
      <h2 class="game-logo">ことばの<ruby>旅人<rt>たびびと</rt></ruby></h2><p class="game-sub">Word Traveler · a Japanese verb adventure</p>
      <div class="title-menu">
        <button class="btn gold big" id="tStart" autofocus>${bi('はじめる','Start')}</button>
        <div class="title-row"><button class="btn menu" id="tShop">${bi('おみせ','Shop')}</button><button class="btn menu" id="tWardrobe">${bi('キャラクター','Character')}</button><button class="btn menu" id="tRecords">${bi('じっせき','Records')}</button><button class="btn menu" id="tSave">${bi('セーブ・ロード','Save &amp; Load')}</button></div>
        <div class="title-row small"><button class="btn secondary sm" id="tBoard">🏆 Leaderboard</button><button class="btn secondary sm" id="tSound">♪ Sound</button></div>
      </div>
      <p class="title-credit">An interactive verb adventure by <a href="https://sites.google.com/view/coleshort/" target="_blank" rel="noopener">かつ</a> · ©2026 · ver. 2.0</p></div>`, 'title');
  $('#tStart').onclick = () => { AU.start(); showModes(); };
  $('#tSave').onclick = () => { AU.start(); showSaveLoad(showTitle); };
  $('#tShop').onclick = () => { AU.start(); JV.shop.open('shop'); };
  $('#tWardrobe').onclick = () => { AU.start(); JV.shop.open('wardrobe'); };
  $('#tRecords').onclick = () => { AU.start(); JV.shop.open('records'); };
  $('#tBoard').onclick = () => showLeaderboard(showTitle);
  $('#tSound').onclick = () => showSound(showTitle);
  if (!PR.S.seen.welcome) { PR.S.seen.welcome = 1; PR.save(); setTimeout(() => JV.toast(PR.S.seen.migrated ? 'おかえり！ Your unlocked characters came with you — plus 200 小判 to spend.' : 'ようこそ！ Here are 200 小判 to get you started.'), 700); }
}
G.showTitle = showTitle;

/* はじめる opens this: two ways to play, then the menus for the one chosen */
function showModes(){
  mode = 'setup'; const best = PR.stat('arcadeBest');
  showOverlay(`<div class="panel setup2 modes">
    <div class="s-head"><span class="s-kicker">はじめる · Start</span><h3>どうあそぶ？<small>How do you want to play?</small></h3></div>
    <div class="mode-cards">
      <button type="button" class="mode-card journey" id="mJourney" autofocus><span class="mode-ic" aria-hidden="true">⛩</span><b class="jp">たび</b><small>Journey</small><span class="mode-txt">Ten places in a row, with a boss waiting at the end. Win to meet new friends and find treasure.</span></button>
      <button type="button" class="mode-card arcade" id="mArcade"><span class="mode-ic" aria-hidden="true">🕹</span><b class="jp">アーケード</b><small>Arcade</small><span class="mode-txt">Pick your favorite place and play endless waves with 3 hearts. Every wave gets faster.${best ? ` <em>Best: Wave ${best}</em>` : ''}</span></button>
    </div>
    <div class="s-foot"><button class="btn secondary sm" id="mBack" type="button">← もどる</button><span></span><button class="btn secondary sm" id="mLoad" type="button">📂 ${bi('ロード','Load game')}</button></div></div>`, 'dim');
  $('#mJourney').onclick = () => showSetup(); $('#mArcade').onclick = () => showArcade(); $('#mBack').onclick = showTitle; $('#mLoad').onclick = () => showSaveLoad(showModes);
}
G.showModes = showModes;

/* セーブ・ロード: the whole save as one code to keep somewhere safe, and a place to paste it back */
function showSaveLoad(back){
  const SD = JV.saveData; mode = 'setup';
  showOverlay(`<div class="panel saveload">
    <h3>${bi('セーブ・ロード','Save &amp; Load')}</h3>
    <section class="sl-box save"><h4>💾 あなたのセーブコード <small>Your save code</small></h4>
      <p class="sl-note"><b>Keep this code somewhere safe</b> — copy it into a notes app or an email to yourself, or download it as a file. If this browser’s data is ever cleared, paste the code below (on this or any other device) to get all your progress back.</p>
      <textarea id="slCode" rows="3" readonly spellcheck="false" aria-label="Your save code">つくっています… Making your code…</textarea>
      <div class="data-row"><button id="slCopy" class="btn gold sm" type="button">📋 Copy code</button><button id="slDown" class="btn secondary sm" type="button">⬇ Download save file</button></div>
      <p class="sl-small">The code changes as you play, so copy a fresh one after a good session.</p></section>
    <section class="sl-box load"><h4>📂 ロード <small>Load a saved game</small></h4>
      <label class="sl-note" for="slIn">Paste your save code here, or upload a save file. Loading replaces the progress on this device.</label>
      <textarea id="slIn" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="KOTOBA1.… paste your save code here"></textarea>
      <div class="data-row"><button id="slLoad" class="btn gold sm" type="button">${bi('ロード','Load this code')}</button><button id="slUp" class="btn secondary sm" type="button">⬆ Upload save file</button><input id="slFile" type="file" accept=".txt,.json,text/plain,application/json" hidden></div>
      <p id="slMsg" class="sl-msg" role="status" aria-live="polite"></p></section>
    <div class="panel-nav"><button class="btn secondary" id="slBack" type="button" autofocus>← もどる</button></div></div>`, 'dim');
  const msg = t => { $('#slMsg').textContent = t; }, code = $('#slCode'), loadBtn = $('#slLoad');
  let pending = null, timer = 0;
  if (!SD) { code.value = 'Save codes are not available in this window.'; return; }
  SD.makeCode().then(c => { if (overlay.contains(code)) code.value = c; }, () => { code.value = 'The code could not be made in this browser. Use the Settings page’s Export instead.'; });
  code.onfocus = () => code.select();
  $('#slCopy').onclick = () => { code.focus(); code.select(); const done = ok => { $('#slCopy').textContent = ok ? '✓ Copied' : 'Select the code and copy it'; setTimeout(() => { const b = $('#slCopy'); if (b) b.textContent = '📋 Copy code'; }, 2500); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(code.value).then(() => done(true), () => done(document.execCommand && document.execCommand('copy'))); } catch (_) {}
    try { done(document.execCommand('copy')); } catch (_) { done(false); } };
  $('#slDown').onclick = () => { const name = `kotoba-no-tabibito-save-${new Date().toISOString().slice(0,10)}.txt`, text = `ことばの旅人 · Word Traveler save code (${new Date().toLocaleDateString()})\nOpen the game, choose セーブ・ロード (Save & Load), and paste this code or upload this file to get your progress back.\n\n${code.value}\n`;
    try { const url = URL.createObjectURL(new Blob([text], { type:'text/plain' })), a = el('a', { href:url, download:name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000); msg(`Saved as ${name}. Keep it somewhere safe.`); }
    catch (_) { msg('This window cannot save files. Copy the code instead.'); } };
  const disarm = () => { pending = null; loadBtn.dataset.armed = ''; loadBtn.innerHTML = bi('ロード','Load this code'); };
  const arm = (entries, from) => { pending = entries; loadBtn.dataset.armed = '1'; loadBtn.textContent = 'Press again to load it'; msg(`Found ${from}: ${SD.describe(entries)}. Loading replaces the progress on this device.`); sfx.hover(); clearTimeout(timer); timer = setTimeout(() => { if (overlay.contains(loadBtn)) { disarm(); msg(''); } }, 15000); };
  const check = (text, from) => SD.decode(text).then(json => { const c = SD.checkImport(json); if (typeof c === 'string') { disarm(); msg(c); sfx.deny(); } else arm(c, from); }, err => { disarm(); msg(String(err && err.message || err)); sfx.deny(); });
  loadBtn.onclick = () => { if (loadBtn.dataset.armed === '1' && pending) { const e = pending; disarm(); if (SD.applyImport(e)) { msg('Loaded! Restarting the game…'); sfx.unlock(3); setTimeout(() => location.reload(), 600); } else msg('This browser would not store the data (private mode or storage full).'); return; }
    const t = $('#slIn').value.trim(); if (!t) { msg('Paste your save code into the box first.'); sfx.deny(); return; } check(t, 'a saved game'); };
  $('#slIn').oninput = () => { if (pending) { disarm(); msg(''); } };
  $('#slUp').onclick = () => { const f = $('#slFile'); f.value = ''; f.click(); };
  $('#slFile').onchange = e => { const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 6e6) return msg('That file is too large to be a save.');
    const r = new FileReader(); r.onload = () => check(String(r.result), '“' + f.name + '”'); r.onerror = () => msg('The file could not be read.'); r.readAsText(f); };
  $('#slBack').onclick = () => { clearTimeout(timer); back(); };
}
G.showSaveLoad = showSaveLoad;

/* menus: the arrow keys move between buttons and Enter presses the one in focus. On the title screen ← → still walk
   the traveler, so ↑ ↓ step through the menu there. A panel can claim keys for itself through overlay._keys. */
function menuKeys(e){
  if (e.ctrlKey || e.metaKey || e.altKey || !overlay || !overlay.classList.contains('show') || mode === 'playing' || $('#gameCard').classList.contains('in-hub')) return;
  const k = e.key, t = e.target, tag = t && t.tagName; if (!/^(Arrow(Up|Down|Left|Right)|Enter)$/.test(k)) return;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
  if (t && t !== document.body && !overlay.contains(t)) return;
  if (overlay._keys && overlay._keys(k, e)) { e.preventDefault(); return; }
  if (k === 'Enter') { if (!overlay.contains(t)) { const f = overlay.querySelector('[autofocus]'); if (f && !f.disabled) { e.preventDefault(); f.click(); } } return; }
  const title = overlay.classList.contains('title'); if (title && (k === 'ArrowLeft' || k === 'ArrowRight')) return;
  const items = $$('button, input:not([type=hidden]), select, textarea', overlay).filter(b => !b.disabled && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
  if (!items.length) return; e.preventDefault();
  const cur = items.includes(document.activeElement) ? document.activeElement : null;
  if (!cur) { (overlay.querySelector('[autofocus]:not([disabled])') || items[0]).focus(); return; }
  if (title) { const i = items.indexOf(cur), n = items.length; items[(i + (k === 'ArrowDown' ? 1 : -1) + n) % n].focus(); sfx.hover(); return; }
  const r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width/2, cy = r0.top + r0.height/2, dx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0, dy = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0;
  let best = null, bs = Infinity;
  items.forEach(b => { if (b === cur) return; const r = b.getBoundingClientRect(), x = r.left + r.width/2, y = r.top + r.height/2, along = dx ? (x - cx)*dx : (y - cy)*dy, across = dx ? Math.abs(y - cy) : Math.abs(x - cx);
    const edge = dx ? (dx > 0 ? r.left >= r0.right - 4 : r.right <= r0.left + 4) : (dy > 0 ? r.top >= r0.bottom - 4 : r.bottom <= r0.top + 4);
    if (along <= 2 || !edge) return; const sc = along + across*2.2; if (sc < bs) { bs = sc; best = b; } });
  if (best) { best.focus(); sfx.hover(); }
}

let setupArc = 0;
function showSetup(a){
  const arc = typeof a === 'number' ? a : a === 'keep' ? setupArc : 0; setupArc = arc;
  mode = 'setup'; let pg = 0;
  const lists = JV.vocab.listSummaries(), on = (b, f) => { b.classList.toggle('on', !!f); b.setAttribute('aria-pressed', String(!!f)); };
  const chip = (attr, val, label, extra='') => `<button class="chip" type="button" ${attr}="${val}" ${extra}>${label}</button>`;
  const groups = [...new Set(JV.packs.list.map(p => p.group))];
  const packSel = `<select id="setupPack" aria-label="Word pack">${groups.map(gp => `<optgroup label="${escHTML(gp)}">${JV.packs.list.filter(p => p.group === gp).map(p => `<option value="${p.id}">${escHTML(p.jp)} — ${escHTML(p.en)} (${p.rows.length})</option>`).join('')}</optgroup>`).join('')}</select>`;
  const pages = [
    ['ことば','Words', `<div class="chips">${chip('data-src','builtin',`どうし <small>Verb Practice · ${JV.VERBS.length}</small>`)}${chip('data-src','pack','かな・かんじ <small>Kana · Grades 1–6</small>')}${chip('data-src','custom','Custom <small>my lists</small>', lists.length ? '' : 'disabled')}</div>
      ${packSel}${lists.length ? `<select id="setupList" aria-label="Custom list">${lists.map(x => `<option value="${escHTML(x.id)}" ${x.id===JV.vocab.selectedListId()?'selected':''}>${escHTML(x.name)} (${x.count})</option>`).join('')}</select>` : ''}<p class="s-note" id="srcNote"></p>`, ''],
    ['むき','Direction', `<div class="seg">${chip('data-mode','recall','English → 日本語')}${chip('data-mode','meaning','日本語 → English')}</div><div class="chips">${chip('data-fur','1','ふ Furigana')}</div><p class="s-note">You can flip direction while playing — the level you are on starts again.</p>`, ''],
    ['どうし','Verbs &amp; forms', `<div class="chips">${[['1','五段 Godan'],['2','一段 Ichidan'],['irr','不規則 Irregular']].map(([v,l]) => chip('data-group',v,l)).join('')}</div><div class="chips">${[['dict','辞書形 Dictionary'],['masu','ます-form'],['te','て-form']].map(([v,l]) => chip('data-form',v,l)).join('')}</div><p class="s-note" id="verbNote"></p>`, 's-verbs'],
    ['わざ','Special ability', `<div class="chips abil-chips">${Object.entries(ABIL).map(([id,a]) => chip('data-abil', id, `${abilOpen(id) ? '' : '🔒 '}${a.jp} <small>${a.en}</small>`, (abilOpen(id) ? '' : 'disabled ') + `title="${escHTML(a.desc + (abilOpen(id) ? '' : ' — to unlock: ' + a.needText))}"`)).join('')}</div><p class="s-note" id="abilNote"></p>`, ''],
    ['むずかしさ','Difficulty', `<div class="diffs">${Object.entries(DIFF).map(([id,d]) => `<button class="diff" type="button" data-diff="${id}"><b>${d.jp}</b><span>${d.en}</span>${stars(d.stars)}<small>${d.note}</small><em>小判 ×${d.mult}${d.loot > 1 ? ' · たから ×' + d.loot : ''}</em></button>`).join('')}</div>`, '']
  ];
  showOverlay(`<div class="panel setup2 wiz">
    <div class="s-head"><span class="s-kicker">${arc ? 'アーケード · Arcade · ' + escHTML(JV.LEVELS[arc].en) : 'たび · Journey'}</span><h3><ruby>旅<rt>たび</rt></ruby>のじゅんび</h3></div>
    <div class="wiz-row"><button class="pg-arrow" id="wPrev" type="button" aria-label="Previous step">‹</button>
      <div class="wiz-pages">${pages.map(([jp,en,html,cls], i) => `<section class="s-card ${cls}" data-pg="${i}"><h4><i>${i+1}</i>${jp}<small>${en}</small></h4>${html}</section>`).join('')}</div>
      <button class="pg-arrow" id="wNext" type="button" aria-label="Next step">›</button></div>
    <div class="wiz-dots">${pages.map((p, i) => `<button type="button" data-dot="${i}" aria-label="Step ${i+1}: ${p[1].replace('&amp;','and')}"></button>`).join('')}</div>
    <div class="s-foot"><button class="btn secondary sm" id="sBack" type="button">← もどる</button><button class="btn secondary sm" id="sHelp" type="button">⌨ How to type Japanese</button><span id="setupErr" class="setup-err" aria-live="polite"></span><button class="btn gold big" id="sGo" type="button" autofocus>${bi('しゅっぱつ！','Set off!')}</button></div></div>`, 'dim');
  const curSrc = () => { const st = PR.settings(); return st.wordsrc === 'pack' && JV.packs.byId[st.pack] ? 'pack' : JV.vocab.gameSource().type; };
  const show = () => { $$('[data-pg]', overlay).forEach(s => s.classList.toggle('cur', +s.dataset.pg === pg)); $$('[data-dot]', overlay).forEach(d => d.classList.toggle('on', +d.dataset.dot === pg)); $('#wPrev').disabled = pg === 0; $('#wNext').disabled = pg === pages.length-1; fitPanel(); };
  /* everything updates in place — no re-render, so nothing flickers */
  const sync = () => { const st = PR.settings(), src = curSrc(), verbs = src === 'builtin';
    $$('[data-src]', overlay).forEach(b => on(b, b.dataset.src === src)); const ls = $('#setupList'), ps = $('#setupPack'); if (ls) ls.classList.toggle('hidden', src !== 'custom'); ps.classList.toggle('hidden', src !== 'pack'); if (st.pack && JV.packs.byId[st.pack]) ps.value = st.pack;
    $('#srcNote').textContent = src === 'pack' ? (JV.packs.byId[st.pack].kana ? 'Read each kana and type its sound — or flip direction to type the kana itself.' : JV.packs.byId[st.pack].label === 'かんじ' ? 'Kanji words: type the reading in kana (or romaji), or flip direction to answer in English.' : 'First-grade words: read them, or type them in Japanese.') : src === 'custom' ? 'Your own lists from the 単語 tab.' : 'The 58 verbs in dictionary, ます and て forms.';
    $$('[data-mode]', overlay).forEach(b => on(b, b.dataset.mode === st.mode)); $$('[data-fur]', overlay).forEach(b => on(b, st.script === 'furigana'));
    $$('[data-group]', overlay).forEach(b => { on(b, st.groups.includes(b.dataset.group)); b.disabled = !verbs; }); $$('[data-form]', overlay).forEach(b => { on(b, st.forms.includes(b.dataset.form)); b.disabled = !verbs; });
    $('#verbNote').textContent = verbs ? 'Choose which verb groups and forms to practice.' : 'These options apply to Verb Practice only.';
    $$('[data-diff]', overlay).forEach(b => on(b, b.dataset.diff === st.difficulty));
    const cur = curAbil(); $$('[data-abil]', overlay).forEach(b => on(b, b.dataset.abil === cur));
    const locked = Object.keys(ABIL).filter(id => !abilOpen(id)).map(id => ABIL[id]); $('#abilNote').innerHTML = `<b>${ABIL[cur].jp}</b> — ${ABIL[cur].desc} When the gauge is full: <kbd>Space</kbd> (answer box empty), <kbd>Tab</kbd>, or type <b>つかえ</b>.${locked.length ? `<details class="abil-locks"><summary>🔒 How to unlock the other ${locked.length}</summary>${locked.map(a => `${a.en}: ${a.needText}`).join(' · ')}</details>` : ''}`;
    $('#setupErr').textContent = ''; };
  const pickPack = id => { const p = JV.packs.byId[id] || JV.packs.list[0]; PR.setSetting('wordsrc', 'pack'); PR.setSetting('pack', p.id); if (p.mode) PR.setSetting('mode', p.mode); };
  overlay.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, st = PR.settings(), tog = (key, v) => PR.setSetting(key, st[key].includes(v) ? st[key].filter(x => x !== v) : st[key].concat(v));
    if (b.id === 'wPrev') { pg = Math.max(0, pg-1); return show(); } if (b.id === 'wNext') { pg = Math.min(pages.length-1, pg+1); return show(); } if (d.dot) { pg = +d.dot; return show(); }
    if (d.src === 'pack') pickPack(st.pack); else if (d.src) { PR.setSetting('wordsrc', 'vocab'); JV.vocab.selectSource(d.src, d.src === 'custom' ? ($('#setupList')||{}).value : undefined); }
    else if (d.mode) PR.setSetting('mode', d.mode); else if (d.fur) PR.setSetting('script', st.script === 'furigana' ? 'kanji' : 'furigana');
    else if (d.group) tog('groups', d.group); else if (d.form) tog('forms', d.form); else if (d.diff) PR.setSetting('difficulty', d.diff); else if (d.abil) PR.setSetting('ability', d.abil); else return; sync(); };
  const ls = $('#setupList'); if (ls) ls.onchange = () => { PR.setSetting('wordsrc', 'vocab'); JV.vocab.selectSource('custom', ls.value); sync(); };
  $('#setupPack').onchange = e => { pickPack(e.target.value); sync(); };
  const leave = fn => () => { overlay.onclick = null; fn(); };
  $('#sBack').onclick = leave(arc ? showArcade : showModes); $('#sHelp').onclick = leave(showTypingHelp);
  $('#sGo').onclick = () => { const s2 = PR.settings(); if (curSrc() === 'builtin' && (!s2.groups.length || !s2.forms.length)) { pg = 2; show(); $('#setupErr').textContent = !s2.groups.length ? 'Choose at least one verb group.' : 'Choose at least one form.'; sfx.deny(); return; } overlay.onclick = null; startRun(arc ? { arcade:arc } : {}); };
  show(); sync();
}
function showTypingHelp(){
  showOverlay(`<div class="panel help"><h3>${bi('にほんごのにゅうりょく','How to type in Japanese')}</h3><div class="help-grid">
    <div class="help-card"><h4>⌘ Mac</h4><p><b>System Settings → Keyboard → Text Input → Edit</b>, then add Japanese.</p><p>Switch with <b>Control-Space</b> or the 🌐 key.</p></div>
    <div class="help-card"><h4>⊞ Windows</h4><p><b>Settings → Time &amp; language → Language &amp; region</b>, then add Japanese.</p><p>Switch with <b>Windows-Space</b> and use Microsoft IME.</p></div>
    <div class="help-card"><h4>◎ iPhone / iPad</h4><p><b>Settings → General → Keyboard → Keyboards</b>, then add Japanese.</p><p>Use the <b>globe key</b> to switch keyboards.</p></div></div>
    <p class="hint">Type with your normal keys once Japanese input is on. Kana is recommended — it earns a small bonus — but romaji is accepted too.</p>
    <div class="panel-nav"><button class="btn secondary" id="hBack" autofocus>← Back</button></div></div>`, 'dim');
  $('#hBack').onclick = () => showSetup('keep');
}
function showSound(back){
  const st = PR.settings(), np = AU.nowPlaying(), pl = AU.playlist(), again = () => showSound(back);
  showOverlay(`<div class="panel sound"><h3>${bi('おと','Sound')}</h3>
    <div class="slider-row"><button class="chip ${st.musicOn?'on':''}" id="mOn" aria-pressed="${st.musicOn}">♪ ${bi('おんがく','Music')}</button><input type="range" id="mVol" min="0" max="1" step="0.05" value="${st.music}" aria-label="Music volume"></div>
    <div class="player">
      <div class="pl-head"><div class="pl-now"><span id="np">${np ? `♪ ${escHTML(np.title)} — ${escHTML(np.artist)}` : '♪ —'}</span><button class="btn secondary sm" id="npNext" type="button" aria-label="Next song" title="Next song">≫</button></div>
      <div class="pl-lists">${AU.PLAYLISTS.map(([id, jp, en]) => `<button type="button" class="chip ${pl === id ? 'on' : ''}" data-list="${id}" aria-pressed="${pl === id}">${jp} <small>${en}</small></button>`).join('')}</div></div>
      <div class="pl-tracks">${AU.TRACKS.map(t => `<button type="button" class="pl-track ${np && np.id === t.id ? 'on' : ''} ${pl !== 'all' && t.list !== pl ? 'off' : ''}" data-track="${t.id}"><b>${escHTML(t.title)}</b><small>${escHTML(t.artist)} · ${t.list === 'calm' ? 'Calm' : 'Adventure'}</small></button>`).join('')}</div>
    </div>
    <div class="slider-row"><button class="chip ${st.sfxOn?'on':''}" id="sOn" aria-pressed="${st.sfxOn}">🔔 ${bi('こうかおん','Effects')}</button><input type="range" id="sVol" min="0" max="1" step="0.05" value="${st.sfx}" aria-label="Sound effects volume"></div>
    <div class="sound-row2"><button class="chip ${st.reduceMotion?'on':''}" id="rm" aria-pressed="${st.reduceMotion}">${bi('ゆっくり','Reduce motion')}</button>
    <div class="field"><label>${bi('あいことば','Secret word')}</label><div class="chips"><input type="text" id="code" maxlength="12" autocomplete="off" placeholder="…"><button class="btn secondary sm" id="codeGo">OK</button><span class="hint" id="codeMsg" aria-live="polite"></span></div></div></div>
    <div class="panel-nav"><button class="btn gold" id="sdBack" autofocus>${bi('とじる','Close')}</button></div></div>`, 'dim');
  const musicOn = () => { if (!PR.settings().musicOn) PR.setSetting('musicOn', true); };
  $('#mOn').onclick = () => { PR.setSetting('musicOn', !PR.settings().musicOn); AU.refresh(); again(); };
  $('#npNext').onclick = () => { musicOn(); AU.skip(); AU.refresh(); again(); };
  $$('[data-list]', overlay).forEach(b => b.onclick = () => { musicOn(); AU.setPlaylist(b.dataset.list); AU.refresh(); again(); });
  $$('[data-track]', overlay).forEach(b => b.onclick = () => { musicOn(); AU.playTrack(b.dataset.track); AU.refresh(); again(); });
  $('#sOn').onclick = () => { PR.setSetting('sfxOn', !PR.settings().sfxOn); AU.refresh(); again(); };
  $('#rm').onclick = () => { PR.setSetting('reduceMotion', !PR.settings().reduceMotion); again(); };
  $('#mVol').oninput = e => { PR.setSetting('music', +e.target.value); if (!PR.settings().musicOn) PR.setSetting('musicOn', true); AU.refresh(); };
  $('#sVol').oninput = e => { PR.setSetting('sfx', +e.target.value); AU.refresh(); }; $('#sVol').onchange = () => sfx.coin();
  const redeem = () => { const r = PR.redeemCode($('#code').value); $('#codeMsg').textContent = r.msg; if (r.ok) { sfx.unlock(3); $('#code').value = ''; } else sfx.deny(); };
  $('#codeGo').onclick = redeem; $('#code').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) redeem(); };
  $('#sdBack').onclick = back;
}
G.showSound = showSound;

/* ---------- leaderboard (same storage as the original game) ---------- */
const loadScores = () => { const s = JV.store.getJSON(SCORE_KEY, []); return Array.isArray(s) ? s : []; };
function boardHTML(){ const s = loadScores().slice(0,10);
  return `<div class="tablewrap board"><table><thead><tr><th>#</th><th>なまえ Player</th><th>てん Score</th><th>Level</th><th>Difficulty</th></tr></thead><tbody>${s.length ? s.map((r,i) => `<tr><td>${i+1}</td><td>${escHTML(r.name)}</td><td>${fmt(r.score)}</td><td>${r.level}</td><td>${escHTML((DIFF[r.difficulty]||DIFF.medium).en)}</td></tr>`).join('') : '<tr><td colspan="5" class="small">No saved scores yet.</td></tr>'}</tbody></table></div>`; }
function showLeaderboard(back){ showOverlay(`<div class="panel"><h3>🏆 ${bi('ランキング','Leaderboard')}</h3>${boardHTML()}<div class="panel-nav"><button class="btn gold" id="lbBack" autofocus>${bi('とじる','Close')}</button></div></div>`, 'dim'); $('#lbBack').onclick = back; }
function saveScore(name){ const s = loadScores(); s.push({ name:(name||'').trim().slice(0,20)||'Player', score:Math.round(run.score*10)/10, level:run.level, difficulty:run.diff, t:Date.now() }); s.sort((a,b) => b.score-a.score || b.level-a.level || a.t-b.t); JV.store.setJSON(SCORE_KEY, s.slice(0,10)); }

/* ================= the run ================= */
function setDeck(on){ input.disabled = !on; $('#btnSubmit').disabled = !on; $('#btnPause').disabled = !(run && !run.over); }
const maxLives = () => run && run.arcade ? 3 : run && run.diff === 'extreme' ? 1 : 3;
/* two or three encounters per journey, at random points between levels */
const pickEnc = () => { const gaps = [1,2,3,4,5,6,7,8,9]; for (let i=gaps.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [gaps[i], gaps[j]] = [gaps[j], gaps[i]]; } return gaps.slice(0, randInt(2,3)); };
function buildQueue(){ const pool = run.pool, out = []; let prev = null;
  const ws = pool.map(v => PR.weight(v, run.forms)), total = ws.reduce((a,b) => a+b, 0);
  const pickW = () => { let r = Math.random()*total; for (let i=0;i<pool.length;i++) { r -= ws[i]; if (r <= 0) return pool[i]; } return pool[pool.length-1]; };
  while (out.length < NEED) { let v = pickW(), guard = 0; while (pool.length > 1 && v === prev && guard++ < 12) v = pickW(); out.push(v); prev = v; } return out; }
function startRun(o){
  o = o && o.arcade ? o : {};
  const st = PR.settings(), pack = st.wordsrc === 'pack' ? JV.packs.byId[st.pack] : null, src = pack ? { type:'custom', name:pack.en, entries:JV.packs.entries(pack) } : JV.vocab.gameSource(), custom = src.type === 'custom';
  let pool = custom ? src.entries : JV.VERBS.filter(v => st.groups.includes(v.g)); if (!pool.length) pool = JV.VERBS;
  run = { arcade:o.arcade ? { scene:o.arcade, speedMul:1, heartP:0.03, rareAdd:0, nextBoss:randInt(4,5), bossNow:false, bosses:0 } : null, pack:pack ? pack.id : null, label:pack ? pack.label : 'word', scenes:pickScenes(), alt:Array.from({ length:10 }, () => Math.random() < 0.5), found:0, level:1, score:0, coins:0, combo:0, bestCombo:0, correct:0, misses:0, wrong:0, diff:st.difficulty, mode:st.mode, custom, pool, forms:custom ? ['dict'] : st.forms.slice(), listName:src.name,
          lives:null, enc:o.arcade ? [] : pickEnc(), encSeen:[], bossDef:rand(BOSSES), correctLevel:0, levelClean:true, over:false, paused:false, pendingMiss:false, cur:null, romajiWarned:false, spCharge:0, flairIn:randInt(8, 20), t0:Date.now() };
  PR.bump('runs'); if (custom && !pack) PR.bump('customRuns');
  if (JV.kb && JV.kb.touch() && window.innerWidth < 820 && !$('#gameCard').classList.contains('theatre')) { autoTh = true; setTheatre(true); }
  hideOverlay(); hud.classList.remove('hidden'); deck.classList.remove('idle'); mode = 'playing'; JV.bus.emit('game:state', { running:true });
  input.placeholder = run.mode === 'meaning' ? 'Type the English meaning…' : 'かな・漢字・romaji…';
  sfx.start(); beginLevel(1);
}
function beginLevel(n, again, flow){
  cancelSpecial(); run.level = n; run.correctLevel = 0; run.gen = (run.gen||0) + 1; run.keepUsed = false; run.levelXp = 0; run.fb = null; hero.flip = false; hero.lift = 0; if ((n === 1 && !again) || run.lives == null) run.lives = maxLives();
  if (PR.hasTrait('ki')) run.ki = Math.max(run.ki||0, 0.3); run.queue = buildQueue(); run.qIndex = 0; run.levelClean = true; run.levelCoins = 0; run.levelStart = T;
  run.heartSlot = randInt(0, NEED-1); run.heartUsed = false; run.romajiWarned = false; run.pendingMiss = false; run.paused = false;
  setBg(n); clearPrompt(); if (!flow) ps.clear(); belt = sceneOf(n).belt && JV.sushi ? new JV.sushi.Belt(LW) : null; if (!run.arcade) { PR.max('maxLevel', n); if (run.diff === 'hard' || run.diff === 'extreme') PR.max('hardLevel', n); }
  const lv = sceneOf(n); $('#levelBtn').dataset.n = n; $('#levelBtn').innerHTML = `<small>${run.arcade ? 'WAVE' : 'LEVEL'} ${n}${isAlt(n) ? ' · ' + lv.altTime[0] : ''}</small><ruby>${lv.name}<rt>${lv.reading}</rt></ruby>`;
  hero.rest = 'ready'; hero.x = -40; hero.y = floorY; hero.vis = true; hero.state = 'walkto'; hero.toX = startX(); hero.t0 = T; hero.then = () => { if (mode === 'playing' && !run.cur && !run.paused) spawnPrompt(); }; hero.next = 'ready';
  boss = null; run.bossPowered = false;
  if (bossLvl()) { const B = run.bossDef || (run.bossDef = BOSSES[0]); if (run.arcade) run.bossPowered = markBossSeen(B) > 0;
    boss = new Actor(B.char, B.lo, { x:LW+60, y:floorY, flip:true, size:B.size }); boss.aura = B.aura; boss.rest = 'ready'; run.skillT = 0; run.skillNext = 5; sfx.bossIn();
    const tip = (SKILLS[B.skill] || {}).tip || '', tip2 = run.bossPowered && B.skill2 ? (SKILLS[B.skill2] || {}).tip : '';
    after(1.3, () => { if (run && bossLvl() && !run.over) banner(B.jp + (run.bossPowered ? ' ＋' : ''), tip + (tip2 ? ' · NEW: ' + tip2.toLowerCase() : ''), 'abil'); }); run.bossT = 0; run.bossNext = 2.5; run.bossX = 0.9; boss.set('walkto'); boss.toX = bossXpx(); boss.state = 'walkto'; boss.next = 'ready'; }
  spawnPet(); updateHUD(); setDeck(true); input.value = ''; input.focus();
  ps.text(LW/2, 150, bossLvl() ? 'BOSS BATTLE!' : (run.arcade ? 'WAVE ' : 'LEVEL ')+n, { scale:5, ttl:1.6, vy:-12, col:bossLvl()?'#ffd24a':'#ffffff' });
  PR.checkAchievements();
}
const startX = () => { const sc = run && run.scenes ? sceneOf(run.level) : null; return LW >= 900 ? Math.round(LW*((sc && sc.start) || 0.11)) : 86; }, endX = () => (run && bossLvl() ? LW*0.5 : LW - 120);
const heroXFor = c => lerp(startX(), endX(), c/NEED);
const bossXpx = () => lerp(LW*0.52, LW-110, clamp(run.bossX, 0, 1));
function speed(){ const A = run.arcade, bl = bossLvl(), lvl = A ? 1 : bl ? 9 : run.level, s = 39.6*(1 + Math.min(0.8, (run.diff==='hard'?0.2:0) + 0.05*(lvl-1)))*(PR.hasTrait('slow') ? 0.94 : 1)*(A ? A.speedMul : 1); return bl ? s*1.15 : s; }
function clearPrompt(){ if (run && run.cur && run.cur.el) run.cur.el.remove(); if (run) { run.cur = null; run.cur2 = null; } if (promptLayer) promptLayer.innerHTML = ''; }
const jpHTML = (v, field) => { const h = L.displayAnswerHTML(v, field); return PR.settings().script === 'furigana' ? h : L.stripRubyHTML(h); };
const formChip = field => run.custom ? [run.label || 'word','w'] : field === 'dict' ? ['辞書形 · dictionary','d'] : field === 'masu' ? ['ます-form','m'] : ['て-form','t'];
function makeCard(v, yOff, avoid){
  const field = run.custom ? 'dict' : rand(run.forms.length ? run.forms : ['dict','masu','te']);
  const heart = !avoid && (run.arcade ? run.lives < 3 && Math.random() < run.arcade.heartP : run.diff !== 'extreme' && !run.heartUsed && run.lives <= 2.5 && run.qIndex >= run.heartSlot), [label, cls] = formChip(field);
  const e = el('div', { class:'prompt f-'+cls }, `${heart ? '<span class="p-heart" aria-label="Bonus heart">♥</span>' : ''}<div class="p-main ${run.mode==='meaning'?'jp':''}">${run.mode === 'meaning' ? jpHTML(v, field) : escHTML(v.meaning)}</div><div class="p-form">${escHTML(label)}</div>`);
  promptLayer.appendChild(e);
  const w = e.offsetWidth, wide = LW > 980, minX = bossLvl() ? LW*0.22 : wide ? 210 : 14, maxX = Math.max(minX, LW - w - (wide ? 360 : 14));
  if (belt) { const h = e.offsetHeight, bx = avoid ? avoid.x + avoid.w + 180 : LW - w*0.55, by = Math.round(JV.sushi.B.plate - 17*JV.sushi.scale(U) - 8 - h); e.style.left = '0px'; e.classList.add('belt'); e.style.transform = `translate(${bx}px, ${by}px)`;
    const card = { v, field, el:e, heart, x:bx, w, h, y:by, age:0, speed:speed(), tries:0, belt:true }; belt.claim(card); return card; }
  let x = minX + Math.random()*(maxX-minX);
  if (avoid) { const mid = (minX+maxX)/2; x = avoid.x + avoid.w/2 < mid + w/2 ? Math.min(maxX, Math.max(avoid.x + avoid.w + 16, mid)) : Math.max(minX, Math.min(avoid.x - w - 16, mid - w)); }
  e.style.left = x+'px';
  return { v, field, el:e, heart, x, w, y:-e.offsetHeight-4-(yOff||0), age:0, speed:speed(), tries:0 };
}
function spawnPrompt(){
  clearPrompt(); if (mode !== 'playing' || run.paused || run.pendingMiss || run.over) return;
  run.cur = makeCard(run.queue[run.qIndex], 0); if (T < (run.hintUntil||0)) addHint(run.cur);
  if (run.fireNext) { run.fireNext = false; const c0 = run.cur; after(0.75, () => launchFireball(c0)); }
  /* the boss sometimes throws two words at once: answer them in either order */
  const bk = boss && run.bossDef ? run.bossDef.id : '';
  if (bossHas('fast') && Math.random() < 0.45) { const c = run.cur; c.speed *= 1.38; c.fast = true; c.el.classList.add('fast'); ps.text(c.x + c.w/2, 96, 'FAST! x2', { scale:3, col:'#c9a6ff', ttl:1.1 }); }
  if (boss && bossLvl() && run.correctLevel >= 1 && run.correctLevel < NEED-1 && Math.random() < (bossHas('double') ? 0.38 : bk === 'kyubi' ? 0.2 : 0)) {
    const others = run.pool.filter(v => v !== run.cur.v);
    if (others.length) { run.cur2 = makeCard(rand(others), 70, run.cur); run.cur2.speed *= 0.92; boss.set('slash', { next:'ready' }); sfx.boss(); ps.text(LW/2, 118, 'DOUBLE!', { scale:4, col:'#ffd24a', ttl:1.1 }); }
  }
  input.value = ''; hero.rest = 'ready'; if (hero.state === 'idle' || hero.state === 'worry') hero.set('ready');
}
function stepGame(dt){
  if (!run || run.paused || run.over) return;
  if (boss && bossLvl() && !run.pendingMiss) {
    run.bossX = Math.max(0, run.bossX - dt*0.02); if (boss.state !== 'walkto' && boss.state !== 'hurt') boss.x = lerp(boss.x, bossXpx() + Math.sin(T*1.7)*14, 0.08);
    run.bossT = (run.bossT||0) + dt;                    // the boss paces, taunts and flourishes between words
    if (run.bossT > (run.bossNext||2) && boss.state === 'ready') { run.bossT = 0; run.bossNext = 1.5 + Math.random()*1.9; const r = Math.random();
      if (r < 0.4) boss.set('slash', { next:'ready' });
      else if (r < 0.7) { const b = boss; b.set('cheer'); after(0.72, () => { if (boss === b && b.state === 'cheer') b.set('ready'); }); }
      else { boss.set('appear', { next:'ready' }); ps.text(boss.x - 20, boss.y - 150, rand(['HA HA!','TOO SLOW!','COME ON!','NOT YET!']), { scale:3, col:'#ffd24a', ttl:1.1 }); ps.dust(boss.x, boss.y, 8); shake = Math.max(shake, 4); } }
    bossSkill(dt);
  }
  stepPetSkill(dt); stepFireball(dt);
  const c = run.cur;
  if (!c && !SP && !run.pendingMiss && run.correctLevel < NEED && hero.state !== 'walkto' && hero.state !== 'dash') { run.idle = (run.idle||0) + dt; if (run.idle > 0.7) { run.idle = 0; spawnPrompt(); } } else run.idle = 0;   // safety net: never leave the sky empty
  if (!c || run.pendingMiss) return;
  let anyDanger = false;
  for (const k of [run.cur, run.cur2]) { if (!k) continue;
    const sm = T < (run.freezeUntil||0) ? 0 : (T < (run.slowUntil||0) ? 0.45 : 1)*(T < (run.gustUntil||0) ? 2.2 : 1); k.age += dt*sm; k.el.classList.toggle('slowed', sm < 1);
    if (k.belt) { k.x -= k.speed*beltK()*dt*sm; k.el.style.transform = `translate(${k.x}px, ${k.y}px)`; const edge = k.x + k.w/2, dz = edge < JV.sushi.B.hatch + 240; k.el.classList.toggle('danger', dz); anyDanger = anyDanger || dz; if (edge < JV.sushi.B.hatch - 10) { if (belt) belt.lose(k); miss(k); return; } continue; }
    k.y += k.speed*dt*sm; k.el.style.transform = `translateY(${k.y}px)`;
    const floor = LH - k.el.offsetHeight - 16, danger = k.y > floor - 110; k.el.classList.toggle('danger', danger); anyDanger = anyDanger || danger;
    if (k.y > floor) { miss(k); return; } }
  if (anyDanger && hero.state === 'ready') { hero.rest = 'worry'; hero.set('worry'); }
}
function points(c){ const decay = Math.max(0, c.age - 1.75), steps = decay <= 0 ? 0 : Math.ceil((decay-1e-9)/0.5); return Math.max(1, 10 - steps*0.5); }
function submit(){
  if (mode !== 'playing' || !run || run.paused || run.pendingMiss || !run.cur) return;
  if (JV.kb) JV.kb.finalize(input);
  const val = input.value; if (!L.normalize(val)) return;
  for (const c of [run.cur, run.cur2]) { if (!c) continue;
    if (run.mode === 'meaning') { if (L.isEnglishCorrect(val, c.v)) return correct(c, false); }
    else if (L.isCorrect(val, c.v, c.field) || (!c.v.noRomaji && L.isRomajiCorrect(val, c.v, c.field))) return correct(c, L.isRomajiEntry(val)); }
  /* つかえ ("use it!"), typed as kana or romaji, fires the special ability — unless it is the answer to a word on screen */
  if (/^(tsukae|tukae|つかえ|ツカエ|使え)$/.test(L.normalize(val))) { input.value = ''; if ((run.ki||0) >= 1) fireAbility(); else { ps.text(hero.x, hero.y - 160, 'NOT CHARGED YET', { scale:3, col:'#ffe08a', ttl:1.1 }); sfx.deny(); } return; }
  wrong(run.cur);
}
function wrong(c){
  c.tries++; run.wrong++; run.levelClean = false; spLose();
  if (run.combo > 1 && !run.keepUsed && PR.hasTrait('keep')) { run.keepUsed = true; c.kept = true; ps.text(c.x + c.w/2, clamp(c.y - 8, 40, LH-120), 'STREAK KEPT', { scale:3, col:'#9fe4ff', ttl:1.3 }); } else { run.combo = 0; c.kept = false; }
  PR.bump('wrong'); sfx.wrong();
  input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); input.value = ''; input.focus();
  feedback('✕ もういちど！ Try again', 'bad'); updateHUD();
}
const autoSp = () => !!(JV.kb && JV.kb.touch());
const spAt = () => specialOf(hero.sprite.charId).at;
function spLose(){ if (run && (run.spCharge||0) < spAt()) run.spCharge = 0; }
/* Shift (or the meter button) lets a saved special loose: the traveler answers the word on screen with their signature move */
function fireSpecial(){
  if (!run || run.over || run.paused || mode !== 'playing' || run.pendingMiss || SP || !run.cur || hero.state === 'walkto' || hero.state === 'dash') return false;
  if ((run.spCharge||0) < spAt()) { ps.text(hero.x, hero.y - 160, 'NOT CHARGED YET', { scale:3, col:'#ffe08a', ttl:1 }); sfx.deny(); return false; }
  if (run.cur2) correct(run.cur2, false, true); if (run.cur) correct(run.cur, false, false, true); return true;
}
G._t2 = { fireSpecial, sp:() => run && run.spCharge };
function correct(c, romaji, burn, viaSp){
  const dbl = !burn && run.dblPts > 0; if (dbl) run.dblPts--;
  const pts = burn ? 5 : points(c)*(dbl ? 2 : 1), first = !burn && !viaSp && c.tries === 0, mult = coinMult();
  run.score += pts; run.correct++; run.correctLevel++; run.qIndex++; run.combo = burn ? run.combo : (first || c.kept || viaSp) ? run.combo+1 : 1; run.bestCombo = Math.max(run.bestCombo, run.combo);
  const comboBonus = run.combo >= 20 ? 5 : run.combo >= 10 ? 3 : run.combo >= 5 ? 2 : run.combo >= 3 ? 1 : 0, kana = run.mode === 'recall' && !romaji && !burn;
  let coins = Math.round((Math.max(1, Math.ceil(pts/2)) + comboBonus + (first ? (PR.hasTrait('coin') ? 2 : 1) : 0) + (kana?1:0)) * mult * (c.fast ? 2 : 1));
  if (!burn && !viaSp) PR.bump('correct'); if (first) PR.bump('firstTry'); if (kana) PR.bump('kanaAnswers'); if (run.mode === 'meaning' && !burn) PR.bump('j2eCorrect'); if (c.age < 2 && !burn) PR.bump('fastAnswers'); PR.max('bestCombo', run.bestCombo);
  const tier = burn || viaSp ? 0 : PR.recordMastery(c.v, c.field, first);
  if (tier) { const b = [0,15,30,60][tier]; coins += b; sfx.mastery(); ps.text(c.x + c.w/2, c.y - 6, ['','BRONZE!','SILVER!','GOLD MASTERY!'][tier], { scale:3, col:['','#e8a05a','#dfe7ee','#ffd24a'][tier], ttl:1.5 }); JV.bus.emit('progress:changed', {}); }
  if (romaji && !run.romajiWarned) { run.romajiWarned = true; JV.toast('Romaji accepted — try kana next time for a bonus 小判!'); }
  /* juice */
  const cx = c.x + c.w/2, cy = clamp(c.y + 30, 30, LH-80);
  if (burn) { burnCard(c.el); if (c.belt && belt) belt.deco.push({ x:c.x + c.w/2, food:null, kind:c.dish.kind, dome:false }); } else if (c.belt && belt) eatCard(c); else sliceCard(c.el); if (c === run.cur2) run.cur2 = null; else { run.cur = run.cur2 || null; run.cur2 = null; } input.value = '';
  sfx.correct(Math.min(9, run.combo-1)); sfx.dash(); setTimeout(() => sfx.slash(), 60);
  if (!burn && !c.belt) ps.slash(cx, cy, c.w*0.9, -34); if (!burn && hero.sprite.charId === 'ninja') throwStar(hero.x + 18, hero.y - 64, cx, cy);
  if (!burn && hero.sprite.charId === 'hayate') { const hx0 = hero.x + 18, hy0 = hero.y - 70, kn = run.combo % 3 === 0; for (let i = 0; i < 3; i++) after(i*0.045, () => throwStar(hx0, hy0, cx + (i - 1)*30, cy + (i - 1)*12, { ttl:0.2 + i*0.02, kunai:kn && i === 1 })); } ps.burst(cx, cy, 10, { cols:['#ffffff','#fff3a8','#ffd24a'], s0:60, s1:200, ttl:0.6, shape:'star' }); ps.ring(cx, cy, '#ffffff', 46);
  ps.text(cx, cy-34, '+'+(pts%1 ? pts.toFixed(1) : pts), { scale:4, col:'#ffffff' });
  if (run.combo >= 3) ps.text(cx, cy-64, 'COMBO x'+run.combo, { scale:run.combo >= 10 ? 4 : 3, col:run.combo >= 20 ? '#ff8ad0' : run.combo >= 10 ? '#ffb347' : '#ffe08a', ttl:1.1 });
  if ([5,10,20,30,50].includes(run.combo)) { sfx.combo(Math.min(4, run.combo/10|0)); shake = Math.max(shake, 6); ps.confetti(hero.x, hero.y-60, 18); }
  if (c.heart) { run.heartUsed = true; const old = run.lives; run.lives = Math.min(3, run.lives+1); if (run.lives > old) { sfx.heart(); ps.text(cx, cy-90, '$ +1', { scale:4, col:'#ff6b81' }); } }
  if (run.coinRain > 0 && !burn) { run.coinRain--; coins *= 2; ps.text(cx, cy - 120, '×2 小判', { scale:3, col:'#ffd24a', ttl:1 }); }
  if (dbl) ps.text(cx, cy - 92, '★ ×2', { scale:3, col:'#fff7a8', ttl:1 });
  if (run.tsubame > 0 && !burn) { run.tsubame--; after(0.05, () => { if (run) { run.ki = Math.min(1, (run.ki||0) + 0.25); updateKi(); } }); ps.text(hero.x, hero.y - 130, 'つばめ +25%', { scale:3, col:'#9fe4ff', ttl:1 }); }
  payCoins(coins, cx, cy);
  feedback(`✓ ${run.mode === 'meaning' ? escHTML(c.v.meaning) : L.displayAnswerHTML(c.v, c.field)}`, 'good');
  const done = run.correctLevel >= NEED;
  if (boss) { run.bossX = Math.min(1, run.bossX + 0.1); }
  hero.rest = 'idle'; if (SP) endSpecial();
  const tgt = done && boss ? boss.x - 70 : heroXFor(run.correctLevel), sd = specialOf(hero.sprite.charId), wasFull = (run.spCharge||0) >= sd.at;
  /* the streak special charges with answers in a row. On a phone it goes off the moment it is full; on a keyboard it is saved for Shift. */
  if (!burn && !viaSp) run.spCharge = wasFull ? sd.at : (first || c.kept) ? Math.min(sd.at, (run.spCharge||0) + 1) : 1;
  const spOn = !!viaSp || (!burn && autoSp() && run.spCharge >= sd.at); if (spOn) run.spCharge = 0;
  else if (!wasFull && run.spCharge >= sd.at) { sfx.ready(); ps.text(hero.x, hero.y - 170, 'SPECIAL READY · SHIFT', { scale:3, col:'#fff3a8', ttl:1.5 }); }
  /* every 8–20 answers the traveler shows off a little on the way to the next spot */
  let flair = null; if (!burn && !spOn) { run.flairIn = (run.flairIn == null ? randInt(8, 20) : run.flairIn) - 1; if (run.flairIn <= 0) { run.flairIn = randInt(8, 20); flair = rand(['flip','twirl']); } }
  const landed = () => {
    if (boss) { sfx.boss(); shake = Math.max(shake, 7); ps.burst(boss.x-10, boss.y-60, 12, { cols:['#ffd24a','#ffffff'], shape:'star' }); boss.set('hurt', { next:'ready' }); boss.x = Math.min(LW-90, boss.x + 26); }
    if (done) { bossLvl() && !run.arcade ? finish(true) : levelClear(); }
  };
  if (spOn) startSpecial(hero.x, tgt, landed); else if (flair) startSpecial(hero.x, tgt, landed, flair); else if (!burn && hero.sprite.charId === 'ninja') startSpecial(hero.x, tgt, landed, run.combo % 2 ? 'roll' : 'kick'); else if (!burn && hero.sprite.charId === 'hayate') startSpecial(hero.x, tgt, landed, 'blink'); else hero.dashTo(tgt, landed);
  if (!burn) { onCorrectExtras(c, first, tier, cx, cy); gainXp(first ? 3 : 1); }
  updateHUD();
  const r0 = run, g0 = run.gen; if (!done) after(spOn ? specialDur(sd)*0.8 : 0.33, () => { if (mode === 'playing' && run === r0 && run.gen === g0 && !run.cur && !run.pendingMiss && !run.paused) spawnPrompt(); });
}
function payCoins(n, x, y){ if (!n) return; run.coins += n; run.levelCoins += n; PR.earn(n, 'answer'); const r = $('#hudCoins').getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const tx = (r.left + r.width/2 - sr.left)/scale, ty = (r.top + r.height/2 - sr.top)/scale; ps.coins(x, y, tx, ty, Math.min(8, Math.max(2, Math.round(n/3))), () => { sfx.coin(); const h = $('#hudCoins'); h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }); }
function sliceCard(e){ const a = e, b = e.cloneNode(true); a.classList.add('cut','cut-a'); b.classList.add('cut','cut-b'); b.style.transform = a.style.transform; a.style.setProperty('--y', a.style.transform); promptLayer.appendChild(b); const y = a.style.transform; [a,b].forEach(n => { n.style.setProperty('--ty', y.replace('translateY(','').replace(')','')); after(0.52, () => n.remove()); }); }
function miss(c){
  if (run.pendingMiss) return; run.pendingMiss = true; run.cur = null; run.cur2 = null; promptLayer.innerHTML = ''; if (c.heart) run.heartUsed = true;
  if (T < (run.veilUntil||0)) { JV.toast('かすみがくれ！ The mist hid that miss — no heart lost.'); } else if (run.wards > 0) { run.wards--; JV.toast(`まもりふだ！ The ward took that miss.${run.wards ? ' One more left.' : ''}`); } else if (run.omamori) { run.omamori = 0; JV.toast('おまもり！ Your charm absorbed that miss.'); } else if (!run.guardUsed && run.diff !== 'extreme' && PR.hasTrait('guard')) { run.guardUsed = true; JV.toast('ねばり！ Second Wind — that miss cost no heart.'); } else run.lives = Math.max(0, run.lives - (run.diff === 'easy' ? 0.5 : 1)); run.misses++; run.combo = 0; run.levelClean = false; spLose(); PR.bump('misses'); PR.recordMiss(c.v, c.field);
  if (SP) endSpecial(); sfx.miss(); shake = 9; hero.rest = 'sad'; hero.set('hurt', { next:'sad' }); ps.dust(c.x + c.w/2, LH-20, 10, '#d9cdb6'); updateHUD(); setDeck(false);
  const mf = $('#missFlash');
  mf.innerHTML = `<div class="mf-label">${run.mode === 'meaning' ? '日本語 → English' : 'English → 日本語'}</div><div class="mf-jp jp">${jpHTML(c.v, c.field)}</div><div class="mf-en">${escHTML(c.v.meaning)}</div><div class="mf-form">${escHTML(formChip(c.field)[0])}</div>`;
  mf.classList.add('show'); feedback(maxLives() === 1 ? 'Extreme: one miss ends the journey.' : 'Study the answer — a different word is coming.', 'bad');
  const r0 = run, g0 = run.gen; after(1.9, () => { if (run !== r0 || run.gen !== g0) return; mf.classList.remove('show'); if (run.over) return; run.pendingMiss = false;
    if (run.lives <= 0) { if (boss) { boss.dashTo(hero.x + 60, () => finish(false)); } else finish(false); return; }
    run.queue[run.qIndex] = rand(run.pool.filter(v => v !== c.v).length ? run.pool.filter(v => v !== c.v) : run.pool); hero.rest = 'ready'; hero.set('ready'); setDeck(!run.paused); if (!run.paused) { input.focus(); spawnPrompt(); } });
}
function feedback(html, cls=''){ const f = $('#feedback'); f.className = 'feedback ' + cls; f.innerHTML = html; clearTimeout(f._t); f._t = setTimeout(() => { f.innerHTML = ''; }, 2600); }
function updateHUD(){
  if (!run) return; const slots = maxLives(); let h = '';
  for (let i=0;i<slots;i++){ const r = run.lives - i; h += `<span class="heart ${r >= 1 ? 'full' : r >= 0.5 ? 'half' : 'empty'}">♥</span>`; }
  $('#hudLives').innerHTML = h; $('#hudLives').setAttribute('aria-label', `${run.lives} lives`);
  $('#hudScore').textContent = run.score % 1 ? run.score.toFixed(1) : run.score;
  $('#hudCoins b').textContent = fmt(PR.coins());
  const cb = $('#hudCombo'); cb.textContent = run.combo >= 2 ? `れんぞく ×${run.combo}` : ''; cb.className = 'hud-combo ' + (run.combo >= 20 ? 't3' : run.combo >= 10 ? 't2' : run.combo >= 5 ? 't1' : '');
  $('#hudPips').innerHTML = Array.from({ length:NEED }, (_,i) => `<i class="${i < run.correctLevel ? 'on' : ''}"></i>`).join('');
  $('#btnFuri').classList.toggle('on', PR.settings().script === 'furigana'); updateKi();
  const at = spAt(), ch = Math.min(at, run.spCharge||0), sb = $('#btnSp'); if (sb) { $('#spPips').innerHTML = Array.from({ length:at }, (_, i) => `<i class="${i < ch ? 'on' : ''}"></i>`).join(''); sb.classList.toggle('full', ch >= at && !autoSp()); sb.classList.toggle('auto', autoSp()); }
}
function levelClear(){
  if (run.arcade) return arcadeClear();
  mode = 'levelclear'; clearPrompt(); setDeck(false); const n = run.level, mult = coinMult(), flawless = run.levelClean;
  const bonus = Math.round((20 + 10*n) * mult), fb = flawless ? Math.round(40*mult) : 0; PR.bump('levelsCleared'); if (flawless) PR.bump('flawlessLevels');
  const healed = run.lives < maxLives(); if (healed) { run.lives = Math.min(maxLives(), run.lives + 1); updateHUD(); }   /* at most one heart comes back after a level */
  PR.earn(bonus + fb, 'level'); run.coins += bonus + fb; gainXp(10); sfx.levelClear(); hero.rest = 'cheer'; hero.set('cheer'); ps.confetti(hero.x, hero.y-70, 46); ps.confetti(LW*0.5, 120, 30);
  const got = PR.checkAchievements(), next = sceneOf(n+1), lv = sceneOf(n);
  const r0 = run; after(0.9, () => { if (mode !== 'levelclear' || run !== r0) return; showOverlay(`<div class="panel clear">
      <div class="ribbon">${bi('クリア！','Level '+n+' cleared!')}</div>
      <p class="clear-line">${escHTML(hero.sprite.def.name.short || hero.sprite.def.name.en)} crossed <span class="jp"><ruby>${lv.name}<rt>${lv.reading}</rt></ruby></span>.</p>
      <div class="tally"><div><span>Answers</span><b><i class="koban"></i>${fmt(run.levelCoins)}</b></div><div><span>Level bonus</span><b><i class="koban"></i>${fmt(bonus)}</b></div>${flawless ? `<div class="hi"><span>むきず！ Flawless</span><b><i class="koban"></i>${fmt(fb)}</b></div>` : ''}${healed ? '<div class="hi"><span>ひとやすみ · One heart restored</span><b>♥ +1</b></div>' : ''}<div><span>けいけんち · ${escHTML(hero.sprite.def.name.short || hero.sprite.def.name.en)} ★Lv ${PR.charLevel()}</span><b class="xp-b">+${run.levelXp||0} XP</b></div><div class="total"><span>Purse</span><b>${coinPill()}</b></div></div>
      ${got.chars.map(c => `<p class="unlock-line">🎉 New friend: <b>${escHTML(c.name.jp)}</b> ${escHTML(c.name.en)}!</p>`).join('')}
      <p class="next-line">つぎは <b class="jp"><ruby>${next.name}<rt>${next.reading}</rt></ruby></b> · ${escHTML(next.en)}</p>
      <div class="panel-nav"><span class="lc-leave"><button class="btn secondary sm" id="lcShop">Stop &amp; shop</button></span><button class="btn gold big" id="nextLvl" autofocus>${bi('すすむ','Continue')} →</button></div></div>`, 'clear');
    $('#nextLvl').onclick = () => maybeEncounter(n, () => { hideOverlay(); mode = 'playing'; beginLevel(n+1); }); $('#lcShop').onclick = () => cashOut('shop'); });
}
function finish(won){
  if (run && run.arcade && !run.over) return arcadeOver();
  if (!run || run.over) return; run.over = true; mode = 'over'; clearPrompt(); setDeck(false); $('#missFlash').classList.remove('show');
  const mult = coinMult(); let bonus = 0, record = false;
  let loot = null;
  if (won) { loot = { char:PR.unlockNextChar(), weapon:PR.rollLoot(['hand'], lootM()), gear:PR.rollLoot(['head','top','legs','back','fx'], lootM()), mount:PR.rollMount() }; PR.S.stats['won_'+run.diff] = 1; if (!run.misses && !run.wrong) PR.bump('flawlessWins'); bonus += Math.round(300*mult); PR.bump('wins'); PR.bump('bossWins'); if (run.diff !== 'easy') PR.bump('winsNormalPlus'); if (run.diff === 'hard' || run.diff === 'extreme') PR.bump('winsHardPlus'); if (run.diff === 'extreme') PR.bump('winsExtreme'); if (run.custom && !run.pack) PR.bump('customWins'); }
  if (run.score > PR.stat('bestScore') && run.score >= 50) { record = PR.stat('bestScore') > 0; if (record) bonus += 100; } PR.max('bestScore', Math.round(run.score));
  if (bonus) { PR.earn(bonus, 'finish'); run.coins += bonus; }
  if (won) gainXp(50);
  const got = PR.checkAchievements(); PR.saveNow(); JV.bus.emit('game:state', { running:false });
  if (won) { sfx.victory(); hero.rest = 'cheer'; hero.set('cheer'); if (boss) { boss.rest = 'bow'; boss.set('bow', { next:'sad' }); } for (let i=0;i<4;i++) setTimeout(() => ps.confetti(LW*(0.2+0.2*i), 110, 40), i*180); }
  else { sfx.gameOver(); hero.rest = 'sad'; hero.set('sad'); }
  const acc = run.correct + run.misses + run.wrong ? Math.round(run.correct/(run.correct+run.misses+run.wrong)*100) : 0;
  const r0 = run; after(won ? 1.5 : 1.1, () => { if (run !== r0 || mode !== 'over') return; showOverlay(`<div class="panel end ${won?'won':''}">
      <div class="ribbon">${won ? bi('<ruby>お疲<rt>つか</rt></ruby>れ<ruby>様<rt>さま</rt></ruby>でした！','Journey complete!') : bi('ここまで','Journey paused at Level '+run.level)}</div>
      <p class="clear-line">${won ? 'You rebuffed ' + escHTML((run.bossDef || BOSSES[0]).en) + ' and finished the road.' : 'Every traveler rests sometimes. Your koban and mastery are saved.'}</p>
      <p class="xp-line">${xpLine()} · +${run.xp||0} XP this journey</p>
      <div class="end-stats"><div><b>${run.score % 1 ? run.score.toFixed(1) : run.score}</b><span>てん Score${record ? ' · NEW BEST!' : ''}</span></div><div><b><i class="koban"></i>${fmt(run.coins)}</b><span>小判 earned</span></div><div><b>×${run.bestCombo}</b><span>Best combo</span></div><div><b>${acc}%</b><span>Accuracy</span></div></div>
      ${loot ? `<p class="loot-title">${bi('せんりひん','Spoils of victory')}</p><div class="loot">${lootCard('キャラクター · New character', loot.char, 'Every character has joined you!')}${lootCard('ぶき · Weapon', loot.weapon, 'Every weapon collected!')}${lootCard('そうび · Gear', loot.gear, 'Everything collected!')}${loot.mount ? lootCard('のりもの · A surprise mount!', loot.mount, '') : ''}</div>` : ''}
      <div class="end-form"><input id="scoreName" type="text" maxlength="20" autocomplete="nickname" placeholder="なまえ · Name"><button class="btn secondary" id="saveScore">Save score</button></div>
      <div class="panel-nav"><button class="btn secondary" id="endShop">${bi('おみせ','Shop')}</button><button class="btn secondary" id="endTitle">${bi('タイトル','Title')}</button><button class="btn gold big" id="endAgain" autofocus>${bi('もういちど','Play again')}</button></div></div>`, 'dim');
    $('#saveScore').onclick = e => { saveScore($('#scoreName').value); e.target.textContent = 'Saved ✓'; e.target.disabled = true; };
    $('#endAgain').onclick = showSetup; $('#endTitle').onclick = showTitle; $('#endShop').onclick = () => { showTitle(); JV.shop.open('shop'); }; });
}
const lootCard = (label, d, none) => d ? `<div class="loot-card r${d.rarity}">${sparkArt((d.slot ? 'item:' : 'char:') + d.id)}<small>${label}</small><b>${escHTML(d.name.jp)}</b><span>${escHTML(d.name.short || d.name.en)}</span>${stars(d.rarity)}<em>${PR.RARITY[d.rarity].en}</em></div>` : `<div class="loot-card none"><small>${label}</small><span>${none}</span></div>`;
/* stop here, keep everything earned so far, and go somewhere else */
function cashOut(dest){
  if (!run) return; const earned = run.coins; run.paused = false; run.over = true; mode = 'over'; clearPrompt(); PR.max('bestScore', Math.round(run.score)); PR.checkAchievements(); PR.saveNow(); JV.bus.emit('game:state', { running:false });
  hideOverlay(); showTitle(); JV.toast(`<i class="koban"></i>${fmt(earned)} 小判 from this journey are safely in your purse.`); if (dest) JV.shop.open(dest);
}
function pause(force){
  if (!run || run.over || (mode !== 'playing' && mode !== 'paused')) return;
  const on = force === undefined ? !run.paused : force; if (on === run.paused) return; run.paused = on;
  if (on) { mode = 'paused'; sfx.pause(); setDeck(false); hero.set('sleep'); showOverlay(`<div class="panel pause"><h3>${bi('ひとやすみ','Paused')}</h3><p class="hint">Level ${run.level} · ${fmt(run.coins)} 小判 this run · <kbd>Space</kbd> resumes</p>
      <div class="panel-nav col"><button class="btn gold big" id="pResume" autofocus>${bi('つづける','Resume')}</button><button class="btn secondary" id="pSound">♪ Sound</button><div class="cash-out"><span>${bi('ここまでにする','Stop here & keep your koban')}</span><div><button class="btn secondary sm" id="pShop">→ おみせ Shop</button><button class="btn secondary sm" id="pTitle">→ Title</button><button class="btn secondary sm" id="pQuit">Results</button></div></div></div></div>`, 'dim');
    $('#pResume').onclick = () => pause(false); $('#pSound').onclick = () => showSound(() => { run.paused = false; pause(true); });
    $('#pQuit').onclick = () => { run.paused = false; hideOverlay(); finish(false); }; $('#pShop').onclick = () => cashOut('shop'); $('#pTitle').onclick = () => cashOut(); }
  else { hideOverlay(); mode = 'playing'; hero.set(hero.rest || 'ready'); setDeck(!run.pendingMiss); input.focus(); if (!run.cur && !run.pendingMiss && hero.state !== 'walkto') spawnPrompt(); }
}
G.isRunning = () => !!run && !run.over;
G.pauseForTab = () => { if (G.isRunning() && !run.paused && mode === 'playing') pause(true); };
function levelInfo(){ if (!run) return; const lv = sceneOf(run.level), was = run.paused; if (!was) { run.paused = true; mode = 'paused'; setDeck(false); }
  showOverlay(`<div class="panel info"><div class="eyebrow">Level ${run.level}</div><div class="info-jp jp"><ruby>${lv.name}<rt>${lv.reading}</rt></ruby></div><p class="info-en">${escHTML(lv.en)}</p><p>${escHTML(lv.def)}</p><div class="panel-nav"><button class="btn gold" id="liBack" autofocus>${bi('もどる','Return')}</button></div></div>`, 'dim');
  $('#liBack').onclick = () => { hideOverlay(); run.paused = false; mode = 'playing'; setDeck(!run.pendingMiss); input.focus(); }; }

/* ================= abilities: correct answers charge a special move ================= */
/* ================= the boss at the end of the road: one of four, each with its own trick ================= */
const BOSSES = G.BOSSES = [
  { id:'shogun', char:'samurai_sumi', lo:{ head:'kabuto', top:'shogun', hand:'naginata', legs:'suneate' }, aura:'inazuma', size:1.22, jp:'こがねのしょうぐん', en:'the Golden Shogun', skill:'double', skill2:'quake' },
  { id:'oni',    char:'oni',   lo:{ hand:'kanabo' },      aura:'hinoko',  size:1.3,  jp:'あかおに',         en:'the Red Oni',          skill:'stomp',  skill2:'gust' },
  { id:'kyubi',  char:'kyubi', lo:{},                     aura:'foxfire', size:1.2,  jp:'きゅうびのきつね', en:'the Nine-Tailed Fox',  skill:'fog',    skill2:'mirror' },
  { id:'ninja',  char:'ninja', lo:{ head:'hachi_kuro' },  aura:'yami',    size:1.15, jp:'かげのにんじゃ',   en:'the Shadow Ninja',     skill:'fast',   skill2:'vanish', also:['vanish'] }
];
/* arcade only: sixteen more, so twenty in all. Each has a trick; once you have met one, it comes back with a second. */
const ARC_BOSSES = [
  { id:'ryujin',   char:'ryu',            lo:{},                                  aura:'sparkle',  size:1.35, jp:'あらしのりゅうじん', en:'the Storm Dragon',       skill:'gust',   skill2:'dusk' },
  { id:'kappa',    char:'kappa',          lo:{ hand:'tsurizao' },                 aura:'shabon',   size:1.3,  jp:'かわのかっぱ',       en:'the River Kappa',        skill:'zigzag', skill2:'flicker' },
  { id:'tanuki',   char:'tanuki',         lo:{ head:'kasa', hand:'chochin' },     aura:'leaves',   size:1.3,  jp:'ばけだぬき',         en:'the Trickster Tanuki',   skill:'vanish', skill2:'mirror' },
  { id:'daruma',   char:'daruma',         lo:{},                                  aura:'hinoko',   size:1.4,  jp:'くろがねだるま',     en:'the Iron Daruma',        skill:'quake',  skill2:'stomp' },
  { id:'tsuru',    char:'tsuru',          lo:{ head:'eboshi' },                   aura:'snow',     size:1.25, jp:'せんねんのつる',     en:'the Crane Sage',         skill:'gust',   skill2:'fog' },
  { id:'fuji',     char:'fuji',           lo:{},                                  aura:'snow',     size:1.3,  jp:'やまのぬし',         en:'the Mountain Spirit',    skill:'quake',  skill2:'shrink' },
  { id:'chochin',  char:'chochin',        lo:{},                                  aura:'hinoko',   size:1.35, jp:'ちょうちんおばけ',   en:'the Lantern Ghost',      skill:'flicker',skill2:'dusk' },
  { id:'gin',      char:'samurai_gin',    lo:{ head:'jingasa', top:'yoroi', hand:'katana', legs:'suneate' }, aura:'spark', size:1.22, jp:'ぎんのろうにん', en:'the Silver Ronin', skill:'fast', skill2:'double' },
  { id:'yukari',   char:'samurai_yukari', lo:{ head:'tsukikanmuri', top:'uchikake' }, aura:'petals', size:1.22, jp:'ふじのまじょ',       en:'the Wisteria Witch',     skill:'fog',    skill2:'wobble' },
  { id:'kitsune',  char:'kitsune',        lo:{ head:'kitsunemen', hand:'wagasa' }, aura:'foxfire', size:1.3,  jp:'きつねのとうぞく',   en:'the Fox Bandit',         skill:'vanish', skill2:'fast' },
  { id:'saru',     char:'saru',           lo:{ head:'oukan', hand:'bo' },         aura:'sparkle',  size:1.35, jp:'さるのおう',         en:'the Monkey King',        skill:'zigzag', skill2:'vanish' },
  { id:'usagi',    char:'usagi',          lo:{ hand:'kozuchi' },                  aura:'sparkle',  size:1.35, jp:'つきのうさぎ',       en:'the Moon Rabbit',        skill:'wobble', skill2:'gust' },
  { id:'neko',     char:'neko',           lo:{},                                  aura:'yami',     size:1.4,  jp:'ばけねこ',           en:'the Bakeneko',           skill:'dusk',   skill2:'mirror' },
  { id:'beni',     char:'samurai_beni',   lo:{ head:'kabuto', top:'yoroi', hand:'naginata', legs:'suneate_aka' }, aura:'hinoko', size:1.22, jp:'くれないのたいしょう', en:'the Crimson General', skill:'double', skill2:'quake' },
  { id:'kinoko',   char:'kinoko',         lo:{},                                  aura:'glow',     size:1.45, jp:'どくきのこ',         en:'the Poison Mushroom',    skill:'wobble', skill2:'fog' },
  { id:'raiden',   char:'samurai_rai',    lo:{ head:'kabuto', top:'yoroi_kuro', hand:'raijin' }, aura:'inazuma', size:1.24, jp:'らいじんしょうぐん', en:'the Thunder Warlord', skill:'flicker', skill2:'fast' }
];
G.ARC_BOSSES = ARC_BOSSES;
/* what each trick does: spawn tricks change how words arrive, timed tricks fire every few seconds */
const SKILLS = {
  double:  { tip:'Throws two words at once' },
  fast:    { tip:'Some words fly fast — and pay double' },
  stomp:   { tip:'Stomps — words lurch toward you', timed:true },
  fog:     { tip:'Hides words behind fox fire', timed:true },
  vanish:  { tip:'Makes words jump somewhere else', timed:true },
  gust:    { tip:'Whips up a gale — words rush for a moment', timed:true },
  zigzag:  { tip:'Sets words swaying side to side', timed:true },
  flicker: { tip:'Makes words blink in and out', timed:true },
  dusk:    { tip:'Dims the words', timed:true },
  wobble:  { tip:'Makes words wobble', timed:true },
  quake:   { tip:'Shakes the ground — everything jolts', timed:true },
  mirror:  { tip:'Flips words back to front for a moment', timed:true },
  shrink:  { tip:'Shrinks the words', timed:true }
};
/* the tricks of the boss in this fight: its first, its second once you have met it before, and any it always has */
const bossSkills = () => { const B = run && run.bossDef; if (!B) return []; const out = [B.skill].concat(B.also || []); if (run.bossPowered && B.skill2) out.push(B.skill2); return [...new Set(out)]; };
const bossHas = k => !!boss && bossLvl() && bossSkills().includes(k);
/* arcade: the next boss is one you have met the fewest times, so nobody comes back until all twenty have been seen */
function nextArcBoss(){ const all = BOSSES.concat(ARC_BOSSES), seen = PR.S.bossSeen || (PR.S.bossSeen = {}), low = Math.min(...all.map(b => seen[b.id] || 0));
  const pick = rand(all.filter(b => (seen[b.id] || 0) === low && (!run || !run.bossDef || b.id !== run.bossDef.id || all.length === 1))) || rand(all); return pick; }
function markBossSeen(B){ const seen = PR.S.bossSeen || (PR.S.bossSeen = {}); const before = seen[B.id] || 0; seen[B.id] = before + 1; PR.save(); return before; }
const card = (q, cls, sec) => { const e2 = q.el; e2.classList.add(cls); after(sec, () => e2.classList.remove(cls)); };
function bossSkill(dt){
  const B = run.bossDef, c = run.cur; if (!B || !boss || !c) return;
  run.skillT = (run.skillT||0) + dt; if (run.skillT < (run.skillNext||6)) return;
  const cards = [run.cur, run.cur2].filter(Boolean), room = LH - 250, timed = bossSkills().filter(k => SKILLS[k] && SKILLS[k].timed);
  if (!timed.length) return; const k = rand(timed), say = (t, col) => ps.text(LW/2, 118, t, { scale:4, col, ttl:1.1 }), pose = st => { const b = boss; b.set(st, { next:'ready' }); };
  if (k === 'stomp') { if (c.y > room) return; pose('slash'); sfx.boss(); sfx.land(); shake = Math.max(shake, 12); cards.forEach(q => { if (q.belt) q.x -= 80; else q.y += 44; }); ps.dust(boss.x, boss.y, 16); ps.dust(hero.x, hero.y, 8); say('STOMP!', '#ff8a6a'); }
  else if (k === 'fog') { const b = boss; b.set('cheer'); after(0.7, () => { if (boss === b && b.state === 'cheer') b.set('ready'); }); sfx.boss();
    cards.forEach(q => { card(q, 'veil', 1.5); for (let i=0;i<12;i++) ps.add({ x:q.x + Math.random()*q.w, y:q.y + 20 + Math.random()*40, vy:-30-Math.random()*40, ttl:0.9, col:rand(['#7fd0ff','#bfe9ff','#ffffff']), shape:'star' }); }); say('FOX FIRE!', '#9fe4ff'); }
  else if (k === 'vanish') { if (c.y < 30 || c.y > room) return; const nx = clamp(c.x + (Math.random() < 0.5 ? -1 : 1)*(120 + Math.random()*120), LW*0.22, Math.max(LW*0.22, LW - c.w - 20));
    ps.dust(c.x + c.w/2, c.y + 30, 10, '#6a5a8a'); c.x = nx; if (!c.belt) c.el.style.left = nx + 'px'; ps.dust(nx + c.w/2, c.y + 30, 10, '#6a5a8a'); pose('slash'); sfx.dash(); say('VANISH!', '#c9a6ff'); }
  else if (k === 'gust') { run.gustUntil = T + 1.6; pose('slash'); sfx.whoosh(); for (let i = 0; i < 26; i++) ps.add({ x:LW + 10, y:60 + Math.random()*(LH - 160), vx:-500 - Math.random()*300, vy:(Math.random() - 0.5)*30, ttl:1.2, col:'#ffffff', alpha:0.7, size:rand([1,2]) }); say('GALE!', '#dff6ff'); }
  else if (k === 'zigzag') { cards.forEach(q => card(q, 'zig', 3)); pose('cheer'); sfx.whoosh(); say('SWAY!', '#9ff0c0'); }
  else if (k === 'flicker') { cards.forEach(q => card(q, 'flick', 2.6)); pose('appear'); sfx.boss(); say('BLINK!', '#fff3a8'); }
  else if (k === 'dusk') { cards.forEach(q => card(q, 'dusk', 2.6)); pose('cheer'); sfx.boss(); say('DUSK!', '#b8a6ff'); }
  else if (k === 'wobble') { cards.forEach(q => card(q, 'wob', 3)); pose('cheer'); sfx.whoosh(); say('WOBBLE!', '#ffb3c8'); }
  else if (k === 'quake') { if (c.y > room) return; pose('slash'); sfx.boss(); sfx.land(); shake = Math.max(shake, 18); cards.forEach(q => { if (q.belt) q.x -= 40; else q.y += 22; card(q, 'jolt', 0.6); }); ps.dust(LW*0.3, floorY, 12); ps.dust(LW*0.7, floorY, 12); say('QUAKE!', '#ffb347'); }
  else if (k === 'mirror') { cards.forEach(q => card(q, 'mirror', 1.6)); pose('appear'); sfx.boss(); say('MIRROR!', '#c9e4ff'); }
  else if (k === 'shrink') { cards.forEach(q => card(q, 'tiny', 3)); pose('cheer'); sfx.boss(); say('SHRINK!', '#d6ffd9'); }
  else return;
  run.skillT = 0; run.skillNext = (run.bossPowered ? 4 : 5) + Math.random()*4;
}
const ABIL = G.ABILITIES = {
  kiai:     { jp:'きあい', en:'Focus', desc:'Words fall at half speed for 6 seconds.', need:null },
  tokitome: { jp:'ときとめ', en:'Time Stop', desc:'Freezes every falling word for 5 seconds.', need:'irr', needText:'master the Irregular verbs' },
  iyashi:   { jp:'いやしのかぜ', en:'Healing Wind', desc:'Restores one heart (or 50 小判 at full health).', need:'2', needText:'master the Ichidan verbs' },
  issen:    { jp:'いっせん', en:'Lightning Slash', desc:'Cuts down every word on screen for you. A power of the Thunder Blade.', need:null, weapon:'raijin', needText:'wield the Thunder Blade (らいじんとう)' },
  oikaze:   { jp:'おいかぜ', en:'Tailwind', desc:'Blows every word back to where it started, fresh and full of points.', stat:['arcadeBest', 5], needText:'reach Arcade wave 5' },
  mamori:   { jp:'まもりふだ', en:'Warding Charm', desc:'Your next two misses cost no hearts.', stat:['wins', 1], needText:'finish a journey' },
  koban:    { jp:'こばんのあめ', en:'Coin Rain', desc:'Your next 6 answers pay double 小判.', stat:['correct', 500], needText:'answer 500 words correctly' },
  mikiwame: { jp:'みきわめ', en:'Insight', desc:'Shows the first letter of every answer for 8 seconds.', stat:['bestCombo', 25], needText:'reach a 25-answer combo' },
  /* 2.0: three more, each opened by a milestone */
  kasumi:   { jp:'かすみがくれ', en:'Mist Veil', desc:'A mist rolls in for 8 seconds: words fall at half speed and a miss costs no heart.', stat:['flawlessLevels', 5], needText:'clear 5 levels without a mistake' },
  tsubame:  { jp:'つばめがえし', en:'Swallow Return', desc:'Your next 5 answers each give back a quarter of the gauge — chain it again and again.', stat:['bossWins', 6], needText:'defeat 6 bosses' },
  hoshifuri:{ jp:'ほしふり', en:'Starfall', desc:'A rain of stars knocks every word halfway back up, and your next 3 answers score double.', stat:['kanaAnswers', 300], needText:'answer 300 words in kana or kanji' }
};
const abilOpen = id => { const a = ABIL[id]; return a.weapon ? PR.equipped('hand') === a.weapon : a.stat ? PR.stat(a.stat[0]) >= a.stat[1] : (!a.need || PR.catMastered(a.need)); };
/* Insight: the first letter of the answer, shown on the card */
const hintOf = c => { const v = c.v; if (run.mode === 'meaning') return String(v.meaning || '').replace(/^(to|a|an|the)\s+/i, '').charAt(0); return Array.from(String((c.field === 'dict' ? v.kana : v[c.field]) || v.kana || ''))[0] || ''; };
function addHint(c){ if (!c || !c.el || c.el.querySelector('.p-hint')) return; const h = hintOf(c); if (h) c.el.insertAdjacentHTML('beforeend', `<span class="p-hint">${escHTML(h)}…</span>`); }
const curAbil = () => { const a = PR.settings().ability; return ABIL[a] && abilOpen(a) ? a : 'kiai'; };
function updateKi(){ const b = $('#kiBar i'), btn = $('#btnKi'); if (!run || !b) return; const full = (run.ki||0) >= 1; b.style.width = Math.round(Math.min(1, run.ki||0)*100)+'%'; btn.classList.toggle('full', full); btn.disabled = !full;
  if (JV.kb) JV.kb.sync(run.mode);
  $('#kiName').textContent = ABIL[curAbil()].jp; $('#btnDir').textContent = run.mode === 'recall' ? 'EN→日' : '日→EN'; $('#hudCharm').classList.toggle('hidden', !run.omamori && !(run.wards > 0)); }
function banner(jp, en, cls=''){ const b = $('#bigBanner'); b.innerHTML = `<b>${jp}</b><small>${en}</small>`; b.className = 'big-banner ' + cls; void b.offsetWidth; b.classList.add('show'); }
function flash(){ if (PR.settings().reduceMotion) return; const f = $('#stageFlash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function fireAbility(){
  if (!run || run.over || run.paused || mode !== 'playing' || (run.ki||0) < 1) return; const id = curAbil(), a = ABIL[id]; run.ki = 0;
  sfx.combo(4); sfx.slash(); shake = Math.max(shake, 8); hero.set('slash', { next:hero.rest || 'ready' }); banner(a.jp, a.en, 'abil'); ps.ring(hero.x, hero.y-60, '#fff7a8', 130); ps.confetti(hero.x, hero.y-70, 30);
  if (id === 'kiai') run.slowUntil = T + 6;
  else if (id === 'tokitome') { run.freezeUntil = T + 5; for (let i=0;i<40;i++) ps.add({ x:Math.random()*LW, y:Math.random()*LH*0.8, ttl:1.2, col:'#bfe9ff', shape:'star', size:1, fadeIn:0.2 }); }
  else if (id === 'iyashi') { const max = run.diff === 'extreme' ? 1 : 3; if (run.lives < max) { run.lives = Math.min(max, run.lives+1); sfx.heart(); } else payCoins(50, hero.x, hero.y-80);
    for (let i=0;i<24;i++) ps.add({ x:hero.x+(Math.random()-0.5)*130, y:hero.y-Math.random()*40, vy:-60-Math.random()*40, ttl:1.2, col:rand(['#8ff0a4','#d6ffd9','#ffffff']), shape:'heart' }); }
  else if (id === 'oikaze') { sfx.whoosh(); [run.cur, run.cur2].forEach(q => { if (!q) return; q.age = 0; if (q.belt) q.x = Math.max(q.x, LW - q.w*0.55); else q.y = Math.min(q.y, 6); });
    for (let i = 0; i < 40; i++) ps.add({ x:-10, y:40 + Math.random()*(LH - 140), vx:520 + Math.random()*300, vy:-60 - Math.random()*80, ttl:1.1, col:rand(['#ffffff','#dff6ff','#bff0c8']), alpha:0.8, size:rand([1,2]) }); }
  else if (id === 'mamori') { run.wards = 2; for (let i = 0; i < 18; i++) ps.add({ x:hero.x + (Math.random() - 0.5)*90, y:hero.y - 40 - Math.random()*90, vy:-30, ttl:1.1, col:rand(['#ffffff','#ff6b81','#ffe08a']), shape:'star', size:1 }); }
  else if (id === 'koban') { run.coinRain = 6; for (let i = 0; i < 30; i++) ps.add({ x:Math.random()*LW, y:-10 - Math.random()*80, vy:160 + Math.random()*120, g:200, ttl:1.6, col:'#ffd24a', shape:'coin', size:2 }); sfx.coin(); }
  else if (id === 'kasumi') { run.slowUntil = Math.max(run.slowUntil||0, T + 8); run.veilUntil = T + 8; addBig('smoke', { x:hero.x, y:floorY - 40, ttl:1.4, r:150, cols:['#ffffff','#e6eef6','#c8d4e4'] });
    for (let i = 0; i < 46; i++) ps.add({ x:Math.random()*LW, y:LH*0.2 + Math.random()*LH*0.6, vx:30 + Math.random()*40, wob:20, wobF:1, ph:Math.random()*6, ttl:2.4 + Math.random()*2, col:rand(['#ffffff','#e6eef6']), size:rand([2,3,4]), alpha:0.35, fadeIn:0.4 }); }
  else if (id === 'tsubame') { run.tsubame = 5; for (let i = 0; i < 6; i++) { const y = 80 + i*50; ps.slash(LW*0.5, y, LW*0.9, (i%2 ? 1 : -1)*30, rand(['#ffffff','#bfe9ff','#9fe4ff'])); } sfx.whoosh(); }
  else if (id === 'hoshifuri') { run.dblPts = 3; sfx.whoosh(); [run.cur, run.cur2].forEach(q => { if (!q) return; q.age *= 0.45; if (q.belt) q.x = q.x + (LW - q.w*0.55 - q.x)*0.5; else q.y = Math.max(6, q.y*0.45); });
    for (let i = 0; i < 34; i++) { const x = Math.random()*LW; ps.add({ x, y:-20 - Math.random()*200, vx:-90, vy:380 + Math.random()*160, ttl:1.2, col:rand(['#fff7a8','#ffffff','#ffd24a']), shape:'star', size:rand([1,2]), delay:Math.random()*0.5 }); } }
  else if (id === 'mikiwame') { run.hintUntil = T + 8; [run.cur, run.cur2].forEach(addHint); ps.ring(hero.x, hero.y - 70, '#9fe4ff', 160); }
  else if (id === 'issen') { flash(); [run.cur, run.cur2].forEach(q => { if (q) strike(q.x + q.w/2, q.y + 30); }); for (let i=0;i<10;i++) ps.add({ x:Math.random()*LW, y:Math.random()*LH*0.6, ttl:0.25, col:'#fff7a8', shape:'bolt', fade:false, delay:i*0.03 });
    const second = run.cur2; if (second) correct(second, false); if (run.cur && run.correctLevel < NEED && mode === 'playing') correct(run.cur, false); }
  updateHUD();
}
/* the longer the streak, the bigger the show */
function onCorrectExtras(c, first, tier, cx, cy){
  JV.items.perksOf(hero.sprite.L).filter(p => run.combo > 0 && run.combo % p.every === 0).forEach((p, i) => { if (!i) weaponPerk(p, cx, cy); else after(i*0.6, () => { if (run && !run.over) weaponPerk(p, cx, cy - i*30); }); });
  run.ki = Math.min(1, (run.ki||0) + (PR.hasTrait('charge') ? 1.25 : 1)/8*(1 + Math.min(0.6, run.combo*0.04)));
  const cb = run.combo, lv = cb >= 30 ? 4 : cb >= 20 ? 3 : cb >= 10 ? 2 : cb >= 5 ? 1 : 0;
  for (let i=1;i<=lv;i++) after(i*0.07, () => { ps.slash(cx+(Math.random()-0.5)*70, cy+(Math.random()-0.5)*44, 80+i*16, (i%2 ? 1 : -1)*38, ['#fff7a8','#ffb3c8','#9fe4ff','#c9a6ff'][i-1]); sfx.slash(); });
  if (lv >= 2) for (let i=0;i<4+lv*2;i++) ps.add({ x:cx+(Math.random()-0.5)*170, y:cy+(Math.random()-0.5)*90, ttl:0.2, col:'#fff7a8', shape:'bolt', fade:false, delay:Math.random()*0.2 });
  if (lv >= 3) ps.ring(cx, cy, '#ffd6f2', 96);
  if (lv >= 4) { ps.confetti(cx, cy, 26); ps.ring(hero.x, hero.y-60, '#fff7a8', 150); for (let i=0;i<14;i++) ps.add({ x:hero.x+(Math.random()-0.5)*40, y:hero.y-10, vx:(Math.random()-0.5)*260, vy:-200-Math.random()*160, g:300, ttl:0.9, col:`hsl(${Math.random()*360} 90% 65%)`, shape:'star' }); }
  const praise = { 5:['いいね！','Nice!'], 10:['すごい！','Amazing!'], 15:['さすが！','Brilliant!'], 20:['かんぺき！','Perfect!'], 30:['たつじん！','Masterful!'], 40:['かみわざ！','Godlike!'], 50:['でんせつ！','Legendary!'] }[cb];
  if (praise) banner(praise[0], praise[1] + ' ×' + cb, 'c' + Math.min(4, lv));
  /* now and then, something is lying by the road (after level 5; at most two per journey) */
  if ((run.arcade ? run.level > 2 && run.found < 1 + Math.floor(run.level/4) : run.level > 5 && run.found < 2) && Math.random() < 0.06) { const it = PR.rollLoot(['head','top','legs','hand','back','fx'], lootM(), rareAdd()); if (it) { run.found++; sfx.unlock(it.rarity); ps.confetti(hero.x, hero.y-60, 26); ps.text(hero.x, hero.y-150, 'FOUND!', { scale:4, col:'#ffd24a', ttl:1.4 });
      JV.toast(`✨ みつけた！ You found <b>${escHTML(it.name.jp)}</b> ${escHTML(it.name.en)} ${stars(it.rarity)}`, 5200); } }
  petXp(first ? 1 : 0.3); if (tier) petXp(10);
  if (pet && pet.state !== 'dash') { const p = pet; after(0.12, () => { if (pet !== p) return; p.set('cheer'); after(0.72, () => { if (pet === p && p.state === 'cheer') p.set('idle'); }); }); }
}
function toggleDir(){
  if (!run || run.over) return; run.mode = run.mode === 'recall' ? 'meaning' : 'recall'; PR.setSetting('mode', run.mode);
  input.placeholder = run.mode === 'meaning' ? 'Type the English meaning…' : 'かな・漢字・romaji…'; input.value = ''; sfx.tab();
  if (mode !== 'playing') { updateHUD(); return; }
  /* a new direction is a new challenge: the level starts over. Score, koban, hearts and streak are kept. */
  $('#missFlash').classList.remove('show'); run.fireNext = false; beginLevel(run.level, true);
  feedback((run.mode === 'meaning' ? '日本語 → English' : 'English → 日本語') + ' · むきをかえた — this level starts again', '');
}

/* ================= companions: little friends who follow you and grow as you master words ================= */
const PETS = G.PETS = [
  { id:'kitsune', char:'kitsune', jp:['こぎつね','わかぎつね','いなりぎつね'], en:['Fox Kit','Young Fox','Inari Fox'], skill:{ id:'fetch', n:5, every:[40,60], text:'Fox fire: finds 5 小判 every 40–60 seconds.' } },
  { id:'tanuki',  char:'tanuki',  jp:['こだぬき','たぬき','おおだぬき'],       en:['Tanuki Cub','Tanuki','Great Tanuki'], skill:{ id:'ki', every:[40,60], text:'Belly drum: charges your ability by 20% every 40–60 seconds.' } },
  { id:'neko',    char:'neko',    jp:['こねこ','ねこ','ふくねこ'],             en:['Kitten','Cat','Lucky Cat'], skill:{ id:'heal', every:[60,90], text:'Purr: restores half a heart every 60–90 seconds.' } },
  { id:'kaeru',   char:'kaeru',   jp:['こがえる','かえる','がまのぬし'],       en:['Froglet','Frog','Toad Lord'], skill:{ id:'slow', every:[35,50], text:'Croak: slows falling words for 2.5 seconds every 35–50 seconds.' } },
  { id:'usagi',   char:'usagi',   jp:['こうさぎ','うさぎ','つきうさぎ'],       en:['Bunny','Rabbit','Moon Rabbit'], skill:{ id:'bump', every:[10,20], text:'Hop: jumps up and bumps a falling word back up every 10–20 seconds, for extra time.' } },
  { id:'shiba',   char:'shiba',   jp:['こいぬ','しばいぬ','ばんけん'],         en:['Puppy','Shiba','Guardian Dog'], skill:{ id:'freeze', every:[25,40], text:'Stay!: freezes the falling words — or the sushi belt — for 3 seconds every 25–40 seconds.' } }
];
let pet = null;
G.petLook = id => { const d = PETS.find(p => p.id === id), st = PR.petStage(id), lo = {}; if (st === 2) lo.head = 'hachi_aka'; if (st === 3) lo.head = 'oukan'; return { def:d, stage:st, char:d.char, loadout:lo, size:[0.46,0.6,0.74][st-1], aura:st === 3 ? 'sparkle' : null }; };
function spawnPet(){ const id = PR.S.pet; if (!id || !PR.S.pets[id] || !hero) { pet = null; return; } const k = G.petLook(id), x = pet ? pet.x : hero.x - 50;
  pet = new Actor(k.char, k.loadout, { x, y:floorY, size:k.size }); pet.aura = k.aura; pet.rest = 'idle'; pet.petId = id; }
G.refreshPet = spawnPet;
function petXp(n){ const id = PR.S.pet; if (!id || !PR.S.pets[id]) return; const before = PR.petStage(id); PR.S.pets[id].xp = (PR.S.pets[id].xp||0) + n; PR.save();
  const now = PR.petStage(id); if (now > before) { const d = PETS.find(p => p.id === id); sfx.unlock(3); banner('しんか！', `${d.en[before-1]} grew into ${d.en[now-1]}!`, 'abil'); spawnPet(); if (pet) ps.confetti(pet.x, pet.y-40, 40); } }
function stepPet(dt){ if (!pet || !hero) return; const side = hero.flip ? -1 : 1, tx = hero.x - side*(50 + (hero.sprite.L.mount ? 16 : 0)); pet.flip = !!hero.flip;
  if (pet.state !== 'dash') { if (Math.abs(tx - pet.x) > 80) pet.dashTo(tx); else pet.x += (tx - pet.x)*Math.min(1, dt*3); } pet.y = floorY; pet.update(dt); }

/* ================= encounters on the road: optional challenges with their own rewards ================= */
const ENC = [
  { id:'chest',    jp:'たからばこ',     en:'A treasure chest',       text:'A lacquered chest sits beside the road. Its lock is a word puzzle.', n:1 },
  { id:'traveler', jp:'なぞのたびびと', en:'A mysterious traveler', text:'“Answer my two riddles,” says the stranger, “and I shall introduce you to a friend.”', n:2 },
  { id:'merchant', jp:'たびのあきんど', en:'A rare merchant',        text:'“For a clever customer, I keep a special price. Two words, and it is yours to consider.”', n:2 },
  { id:'shrine',   jp:'かくれたほこら', en:'A hidden shrine',        text:'Moss covers a tiny roadside shrine. A wooden plaque asks a single question.', n:1 },
  { id:'temple',   jp:'ふるいおてら',   en:'An abandoned temple',    text:'Three stone tablets guard what the monks left behind. One mistake and the door stays shut.', n:3 },
  { id:'teahouse', jp:'とうげのちゃや', en:'A teahouse on the pass', text:'Steam rises from a kettle. “One word for a cup of tea,” says the old woman.', n:1 },
  { id:'fortune',  jp:'おみくじ',       en:'A fortune stall',        text:'A box of paper fortunes rattles as you pass. One word, one draw.', n:1 },
  { id:'festival', jp:'えんにち',       en:'A festival stall',       text:'Lanterns, drums and a prize booth. “Two words and you may pick from the top shelf!”', n:2 }
];
const ENC_ART = {
  chest:    [[6,14,20,13,'#8a5a34'],[6,10,20,6,'#a26f3d'],[6,15,20,2,'#f2bf3e'],[14,13,4,6,'#f2bf3e'],[15,15,2,2,'#2a1f38'],[6,10,20,1,'#c99560'],[8,26,3,2,'#5a3524'],[21,26,3,2,'#5a3524']],
  traveler: [[9,6,14,2,'#dfbd62'],[11,4,10,2,'#dfbd62'],[13,2,6,2,'#b8913c'],[12,8,8,6,'#f6c49d'],[13,10,2,2,'#2a1f38'],[17,10,2,2,'#2a1f38'],[9,14,14,13,'#5a4a7a'],[11,14,10,2,'#c8372f'],[23,12,2,16,'#8a5a34'],[10,27,5,2,'#3a2c4a'],[17,27,5,2,'#3a2c4a']],
  merchant: [[4,10,12,14,'#5fa544'],[4,10,12,2,'#8fce62'],[6,14,3,3,'#f3ecd0'],[11,18,3,3,'#f3ecd0'],[17,5,10,2,'#dfbd62'],[18,7,8,6,'#f6c49d'],[20,9,2,2,'#2a1f38'],[24,9,1,2,'#2a1f38'],[16,13,12,13,'#2b63c6'],[16,13,12,2,'#ffffff'],[17,26,4,2,'#3a2c4a'],[23,26,4,2,'#3a2c4a'],[28,8,2,6,'#e9503a'],[28,10,2,2,'#ffd24a']],
  shrine:   [[5,8,22,3,'#d83f2c'],[3,5,26,3,'#b8362a'],[8,11,3,17,'#d83f2c'],[21,11,3,17,'#d83f2c'],[8,14,16,2,'#d83f2c'],[13,18,6,8,'#8a8a96'],[12,17,8,2,'#6a6a78'],[14,21,4,3,'#2a1f38'],[2,28,28,2,'#6f9a45'],[6,26,3,2,'#8fce62'],[24,25,3,3,'#8fce62']],
  temple:   [[2,9,28,3,'#4a5069'],[5,6,22,3,'#5a6282'],[9,3,14,3,'#6a7296'],[6,12,20,14,'#b9a57a'],[6,12,20,2,'#8a7a55'],[13,17,6,9,'#3a2c4a'],[8,15,3,5,'#6a5a3a'],[21,15,3,5,'#6a5a3a'],[3,26,26,3,'#8a8a96'],[4,28,3,2,'#6f9a45'],[20,22,4,1,'#6f9a45']]
};
function maybeEncounter(level, go){
  if (!run.enc || !run.enc.includes(level)) return go();
  const first = !PR.S.seen.enc, pool = ENC.filter(e => !run.encSeen.includes(e.id) && (e.id !== 'teahouse' || run.lives < maxLives()) && (e.id !== 'traveler' || PETS.some(p => !PR.S.pets[p.id]) || Math.random() < 0.3));
  const e = first ? ENC[1] : rand(pool.length ? pool : ENC); PR.S.seen.enc = 1; PR.save(); run.encSeen.push(e.id); encounter(e, go);
}
G._encounter = id => encounter(ENC.find(e => e.id === id), () => { hideOverlay(); if (run && !run.over) mode = 'playing'; });
function encounter(e, go){
  mode = 'encounter'; sfx.achievement();
  showOverlay(`<div class="panel enc"><div class="enc-top">${encPortrait(e)}<div><div class="eyebrow">であい · An encounter</div><h3>${e.jp}<small>${e.en}</small></h3><p>${e.text}</p></div></div>
    <p class="hint">An optional challenge: ${e.n} word${e.n > 1 ? 's' : ''}, no time limit. Nothing is lost if you decline or miss.</p>
    <div class="panel-nav"><button class="btn secondary" id="encNo" type="button">${bi('さきをいそぐ','Walk on')}</button><button class="btn gold big" id="encYes" type="button" autofocus>${bi('ちょうせん！','Accept')}</button></div></div>`, 'dim');
  $('#encNo').onclick = go; $('#encYes').onclick = () => challenge(e, 0, go);
}
function challenge(e, i, go){
  const v = rand(run.pool), forms = run.forms && run.forms.length ? run.forms : ['dict','masu','te'], field = run.custom ? 'dict' : (e.id === 'shrine' && forms.includes('te') ? 'te' : rand(forms)), label = formChip(field)[0], toEn = run.mode === 'meaning';
  showOverlay(`<div class="panel enc"><div class="eyebrow">${e.jp} · ${i+1} / ${e.n}</div><div class="g-prompt f-${field}"><span class="g-en ${toEn ? 'jp' : ''}">${toEn ? jpHTML(v, field) : escHTML(v.meaning)}</span><span class="g-form">${escHTML(label)}</span></div>
    <div class="g-input"><input id="encIn" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" lang="ja" placeholder="${toEn ? 'Type the English meaning…' : 'かな・漢字・romaji…'}" autofocus><button class="btn gold" id="encGo" type="button">OK</button></div><p class="hint">One try for each word. Take your time — nothing is falling.</p></div>`, 'dim');
  let comp = false, compEnd = 0; const inp = $('#encIn'); inp.addEventListener('compositionstart', () => comp = true); inp.addEventListener('compositionend', () => { comp = false; compEnd = performance.now(); });
  const submitQ = () => { if (JV.kb) JV.kb.finalize(inp); const val = inp.value; if (!L.normalize(val)) return;
    if (toEn ? L.isEnglishCorrect(val, v) : (L.isCorrect(val, v, field) || (!v.noRomaji && L.isRomajiCorrect(val, v, field)))) { sfx.correct(4+i); PR.bump('correct'); PR.recordMastery(v, field, true); if (i+1 < e.n) challenge(e, i+1, go); else encReward(e, go); }
    else { sfx.wrong(); encEnd(e, { title:'ざんねん…', sub:`The answer was <b>${toEn ? escHTML(v.meaning) : L.displayAnswerHTML(v, field)}</b>.` }, go); } };
  $('#encGo').onclick = submitQ; inp.addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing && !comp && ev.keyCode !== 229 && performance.now() - compEnd > 60) { ev.preventDefault(); submitQ(); } });
}
/* ---------- pictures for encounters and rewards ---------- */
const PORTRAIT = { traveler:'assets/portraits/traveler.png', merchant:'assets/portraits/merchant.png' };
const art = spec => `<span class="art-frame"><canvas class="art pixel" width="96" height="96" data-art="${spec}"></canvas></span>`;
const sparkArt = spec => `<div class="reward-art">${art(spec)}<i></i><i></i><i></i><i></i><i></i><i></i></div>`;
const encPortrait = e => PORTRAIT[e.id] ? `<span class="art-frame big"><img src="${PORTRAIT[e.id]}" alt=""></span>` : `<span class="art-frame big"><canvas class="art pixel" width="96" height="96" data-art="enc:${e.id}"></canvas></span>`;
function iconArt(c, id){
  const g = new PX.G(), K = PX.C, hx = PX.hex, W = K.wood, Gd = K.gold, ink = hx('#2a1f38');
  if (id === 'chest' || id === 'koban') {
    g.part(() => { g.rrectS(22, 52, 52, 30, 3, W); g.rect(22, 62, 52, 3, Gd.b); g.rect(28, 52, 4, 30, Gd.d); g.rect(64, 52, 4, 30, Gd.d); });
    if (id === 'koban') { [[30,26],[44,18],[58,24],[38,34],[52,36]].forEach(([x,y]) => g.part(() => { g.ovalS(x, y, 11, 14, Gd); g.vl(x+5, y+4, 6, Gd.d); })); g.part(() => { g.rrectS(20, 46, 56, 8, 2, ['#3a2c4a','#2a1f38','#1a1428']); }); }
    else g.part(() => { g.dome(20, 32, 56, 20, ['#d9a56e','#b57a45','#85522b']); g.rect(20, 50, 56, 4, Gd.b); g.rect(27, 36, 4, 16, Gd.b); g.rect(65, 36, 4, 16, Gd.b); });
    g.part(() => { g.rrectS(43, 48, 10, 12, 2, Gd); g.rect(47, 53, 2, 4, ink); });
  } else if (id === 'shrine') {
    g.part(() => g.rrectS(14, 78, 68, 8, 3, ['#a9de7a','#6f9a45','#4a6f2b']));
    g.part(() => { g.rectS(28, 36, 6, 44, K.red); g.rect(28, 74, 6, 6, ink); }); g.part(() => { g.rectS(62, 36, 6, 44, K.red); g.rect(62, 74, 6, 6, ink); });
    g.part(() => g.rectS(26, 46, 44, 5, K.red)); g.part(() => g.rrectS(20, 28, 56, 7, 2, K.red)); g.part(() => g.rrectS(15, 20, 66, 7, 3, ['#4b5069','#2b2e44','#1a1b2e']));
    g.part(() => { g.rectS(43, 35, 10, 10, Gd); g.rect(46, 38, 4, 4, ink); });
    g.part(() => { g.rrectS(42, 62, 12, 16, 2, K.steel); g.rect(45, 66, 6, 5, hx('#ffe08a')); g.rrectS(39, 58, 18, 5, 2, ['#8a8a96','#6a6a78','#4a4a58']); });
  } else if (id === 'temple') {
    g.part(() => { g.rrectS(12, 76, 72, 10, 2, ['#b9bcc8','#8a8a96','#62626e']); g.hl(14, 80, 68, hx('#62626e')); });
    g.part(() => { g.rectS(24, 48, 48, 29, ['#fff3dc','#e8d8b4','#c0a878']); g.rect(42, 58, 12, 19, hx('#3a2c4a')); g.rect(43, 59, 4, 17, hx('#5a456e')); g.rectS(27, 48, 4, 29, K.red); g.rectS(65, 48, 4, 29, K.red); });
    g.part(() => { g.poly([[8,50],[26,34],[70,34],[88,50]], hx('#4b5069')); g.rim(8, 33, 82, 18, ['#6a7090','#4b5069','#2b2e44']); g.rect(8, 48, 80, 3, hx('#2b2e44')); });
    g.part(() => { g.rectS(34, 26, 28, 9, ['#fff3dc','#e8d8b4','#c0a878']); });
    g.part(() => { g.poly([[24,28],[38,14],[58,14],[72,28]], hx('#4b5069')); g.rim(24, 13, 50, 16, ['#6a7090','#4b5069','#2b2e44']); });
    g.part(() => { g.rect(47, 6, 2, 9, Gd.b); g.p(47, 5, Gd.l); });
    [[16,74],[76,73],[30,84]].forEach(([x,y]) => { g.p(x, y, hx('#6f9a45')); g.p(x+1, y, hx('#8fce62')); });
  } else if (id === 'teahouse' || id === 'tea') {   /* a cup of green tea and three-color dango */
    g.part(() => g.rrectS(16, 76, 64, 7, 3, W));
    g.part(() => { g.rrectS(22, 46, 36, 30, 8, ['#ffffff','#e9e2d2','#b9ad98']); g.rect(25, 49, 30, 5, hx('#8fbf5a')); g.rect(25, 49, 30, 1, hx('#b9dc86')); g.rect(22, 63, 36, 3, hx('#4f8fe0')); });
    g.part(() => g.line(70, 40, 70, 76, W.d, 2));
    [['#ffd6e6','#f79ab1','#c86a86'], ['#ffffff','#f4f1ea','#cfc7b0'], ['#d6f0b0','#8fbf5a','#5f8a3a']].forEach((r, i) => g.part(() => g.ovalS(64, 42 + i*10, 12, 10, r)));
    [[32,36],[36,28],[32,20],[44,38],[48,30],[44,22]].forEach(([x, y]) => { g.p(x, y, hx('#ffffff')); g.p(x, y+1, hx('#e8e0d0')); g.p(x+1, y+2, hx('#ffffff')); });
  } else if (id === 'fortune') {   /* an omikuji box with fortune sticks */
    g.part(() => { g.line(45, 30, 36, 8, hx('#e8d8b4'), 2); g.line(48, 30, 50, 5, hx('#fff3dc'), 2); g.line(51, 30, 62, 11, hx('#e8d8b4'), 2); g.rect(35, 6, 3, 3, hx('#d83f2c')); g.rect(49, 3, 3, 3, hx('#d83f2c')); g.rect(61, 9, 3, 3, hx('#d83f2c')); });
    g.part(() => { g.rrectS(30, 28, 36, 54, 4, K.red); g.rect(30, 36, 36, 3, Gd.b); g.rect(30, 73, 36, 3, Gd.b); g.rect(40, 44, 16, 24, hx('#fff3d0')); g.rect(47, 47, 2, 18, ink); g.rect(43, 50, 10, 2, ink); g.rect(43, 59, 10, 2, ink); });
    g.part(() => g.rrectS(42, 24, 12, 6, 2, ['#4b5069','#2b2e44','#1a1b2e']));
  } else if (id === 'festival') {   /* a red festival lantern */
    g.part(() => { g.rect(46, 6, 4, 10, ink); g.rrectS(37, 14, 22, 6, 2, ['#4b5069','#2b2e44','#1a1b2e']); });
    g.part(() => { g.ovalS(24, 18, 48, 54, K.red); [28, 38, 48, 58].forEach(y => g.hl(28, y, 40, hx('#b8362a'))); g.rect(41, 30, 14, 30, hx('#ffe9a8')); g.rect(47, 33, 2, 24, ink); g.rect(43, 38, 10, 2, ink); g.rect(43, 50, 10, 2, ink); });
    g.part(() => { g.rrectS(37, 70, 22, 6, 2, ['#4b5069','#2b2e44','#1a1b2e']); g.rect(46, 76, 4, 5, Gd.b); g.rect(44, 81, 8, 5, Gd.d); });
  } else {   /* omamori charm */
    g.part(() => { g.line(48, 30, 48, 14, hx('#ffffff'), 2); g.ovalS(44, 10, 9, 8, ['#ffffff','#f4f1ea','#cfc7b0']); });
    g.part(() => { g.rrectS(32, 28, 32, 50, 5, K.red); g.rect(36, 30, 24, 3, Gd.b); g.rect(38, 40, 20, 28, hx('#fff3d0')); g.rect(46, 44, 4, 20, ink); g.rect(42, 48, 12, 3, ink); g.rect(42, 58, 12, 3, ink); });
  }
  const tmp = document.createElement('canvas'); tmp.width = PX.FW; tmp.height = PX.FH; g.toCanvas(tmp); c.drawImage(tmp, 0, 0);
}
function paintArts(root){
  $$('canvas[data-art]', root || overlay).forEach(cv => { const i = cv.dataset.art.indexOf(':'), kind = i < 0 ? cv.dataset.art : cv.dataset.art.slice(0, i), id = cv.dataset.art.slice(i+1), c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 96, 96);
    const P = AN.pose('idle', 0.2, 1.37, 0, 'walk'); P.by = 0; P.eyes = 'happy'; P.mouth = 'open'; P.aL = -2.4; P.aR = 2.4; P.item = 0.3; P.oy = 0;
    const blit = (sp, dy) => { const img = sp.draw(P), mt = sp.mount(P); if (mt) { c.drawImage(mt.canvas, 0, 4); c.drawImage(img, 0, 4 - mt.lift); } else c.drawImage(img, 11, 20 - dy, 74, 74, 0, 0, 96, 96); };   /* zoom in on the figure */
    try {
      if (kind === 'char') blit(new R.Sprite(id, PR.loadout(id)), 4);
      else if (kind === 'pet') { const k = G.petLook(id); blit(new R.Sprite(k.char, k.loadout), 2); }
      else if (kind === 'item') { const it = JV.items.byId[id], base = JV.items.compatible(it, JV.characters.byId[PR.char()]) ? PR.char() : 'samurai_kin'; blit(new R.Sprite(base, { [it.slot]: id }), 4); }
      else iconArt(c, id);
    } catch (err) { console.error('art failed', cv.dataset.art, err); } });
}
function encEnd(e, r, go, extra=''){
  showOverlay(`<div class="panel enc reward-panel"><div class="eyebrow">${e.jp}</div>${r.art ? sparkArt(r.art) : ''}<h3 class="rw-title">${r.title}</h3>${r.sub ? `<p class="rw-sub">${r.sub}</p>` : ''}${extra}
    <div class="panel-nav"><span></span><button class="btn gold big" id="encOn" type="button" autofocus>${bi('すすむ','Travel on')} →</button></div></div>`, 'dim'); $('#encOn').onclick = go; }
function encReward(e, go){
  sfx.unlock(3); const mult = coinMult(), nm = it => `${escHTML(it.name.jp)} <small>${escHTML(it.name.en)}</small>`;
  const shopPool = (lo, hi) => JV.items.list.filter(i => !i.secret && !i.free && !i.dropOnly && i.slot !== 'mount' && i.rarity >= lo && i.rarity <= hi && !PR.ownsItem(i.id));
  if (e.id === 'chest') { const n = Math.round((80 + 20*run.level)*mult); PR.earn(n, 'chest'); run.coins += n; return encEnd(e, { art:'koban', title:`<i class="koban"></i>${n} 小判`, sub:'The chest was full of koban!' }, go); }
  if (e.id === 'traveler') { const left = PETS.filter(p => !PR.S.pets[p.id]);
    if (left.length) { const p = rand(left); PR.addPet(p.id); spawnPet(); return encEnd(e, { art:'pet:'+p.id, title:`${p.jp[0]} <small>${p.en[0]}</small>`, sub:'A new companion joined you! <span>Choose companions in キャラクター → おとも.</span>' }, go); }
    const it = PR.rollLoot(['head','back','legs'], lootM()); return encEnd(e, it ? { art:'item:'+it.id, title:nm(it), sub:`${stars(it.rarity)} A gift from the traveler.` } : { title:'ありがとう', sub:'The traveler bows and walks on.' }, go); }
  if (e.id === 'teahouse') { if (run.lives < maxLives()) { run.lives = Math.min(maxLives(), run.lives + 1); sfx.heart(); updateHUD(); return encEnd(e, { art:'tea', title:'♥ +1 <small>One heart restored</small>', sub:'Hot tea and three-color dango.' }, go); }
    const n = Math.round(40*mult); PR.earn(n, 'tea'); run.coins += n; return encEnd(e, { art:'tea', title:`<i class="koban"></i>${n} 小判`, sub:'“You look well already — take this for the road.”' }, go); }
  if (e.id === 'fortune') { const r = Math.random(), f = r < 0.2 ? ['だいきち','Great blessing', 150, true] : r < 0.6 ? ['きち','Blessing', 70, false] : ['しょうきち','Small blessing', 30, false], n = Math.round(f[2]*mult); PR.earn(n, 'fortune'); run.coins += n; if (f[3]) run.ki = 1; else if (r >= 0.6) run.omamori = 1; updateHUD();
    return encEnd(e, { art:'fortune', title:`${f[0]} <small>${f[1]}</small>`, sub:`<i class="koban"></i>${n} 小判${f[3] ? ' · ability fully charged' : r >= 0.6 ? ' · and a charm that forgives your next miss' : ''}` }, go); }
  if (e.id === 'festival') { const it = PR.rollLoot(['head','hand','back'], lootM()); if (it) return encEnd(e, { art:'item:'+it.id, title:nm(it), sub:`${stars(it.rarity)} A prize from the top shelf!` }, go);
    const n = Math.round(90*mult); PR.earn(n, 'festival'); run.coins += n; return encEnd(e, { art:'koban', title:`<i class="koban"></i>${n} 小判`, sub:'You already have every prize, so the stall pays in koban.' }, go); }
  if (e.id === 'shrine') { run.ki = 1; run.omamori = 1; updateHUD(); return encEnd(e, { art:'charm', title:'おまもり <small>Lucky charm</small>', sub:'Ability charged · your next miss is forgiven.' }, go); }
  if (e.id === 'temple') { const pool = shopPool(3, 5), r = Math.max(3, PR.rollRarity(lootM())), tier = pool.filter(i => i.rarity === r), it = pool.length ? rand(tier.length ? tier : pool) : null; if (it) PR.grant('item', it.id, 'temple');
    return encEnd(e, it ? { art:'item:'+it.id, title:nm(it), sub:`${stars(it.rarity)} The temple's treasure is yours.` } : { title:'からっぽ', sub:'You already own every treasure here.' }, go); }
  const pool = shopPool(3, 4).filter(i => i.price), it = pool.length ? rand(pool) : null; if (!it) return encEnd(e, { title:'うりきれ', sub:'“You already own everything I carry!”' }, go);
  const deal = Math.max(10, Math.round(it.price*0.4/10)*10), can = PR.coins() >= deal;
  encEnd(e, { art:'item:'+it.id, title:nm(it), sub:`${stars(it.rarity)} Today only: <s>${fmt(it.price)}</s> <b><i class="koban"></i>${fmt(deal)}</b>` }, go, `<div class="rw-buy"><button class="btn gold" id="encBuy" type="button" ${can ? '' : 'disabled'}>${can ? 'かう · Buy' : 'Not enough 小判'}</button></div>`);
  const b = $('#encBuy'); if (b) b.onclick = () => { if (!PR.spend(deal)) return; PR.grant('item', it.id, 'deal'); sfx.purchase(); b.textContent = '✓ まいどあり！'; b.disabled = true; };
}
/* ================= lightning bolts, the flame sword's fireball, and the livelier backdrops ================= */
const bolts = [];
function strike(x, y){
  const pts = [[x + (Math.random()-0.5)*80, -12]], n = 10;
  for (let i=1;i<n;i++){ const t = i/n; pts.push([x + (1-t)*(Math.random()-0.5)*170, t*y]); } pts.push([x, y]);
  const forks = []; for (let f=0; f<3; f++){ const a = pts[2 + Math.floor(Math.random()*6)], dir = Math.random() < 0.5 ? -1 : 1, fp = [a]; let fx = a[0], fy = a[1]; for (let j=0;j<3;j++){ fx += dir*(18+Math.random()*34); fy += 14+Math.random()*28; fp.push([fx, fy]); } forks.push(fp); }
  bolts.push({ pts, forks, t:0, ttl:0.46 });
}
function drawBolts(dt){
  for (let i=bolts.length-1; i>=0; i--) { const b = bolts[i]; b.t += dt; if (b.t >= b.ttl) { bolts.splice(i, 1); continue; }
    const a = (b.t < 0.09 || (b.t > 0.15 && b.t < 0.25)) ? 1 : Math.max(0, 1 - b.t/b.ttl)*0.55;   /* two flickers, then a fading afterglow */
    const path = (p, w, col) => { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let j=1;j<p.length;j++) ctx.lineTo(p[j][0], p[j][1]); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineJoin = 'miter'; ctx.stroke(); };
    path(b.pts, 18, `rgba(255,236,130,${0.22*a})`); path(b.pts, 8, `rgba(255,247,168,${0.75*a})`); path(b.pts, 3, `rgba(255,255,255,${a})`);
    b.forks.forEach(f => { path(f, 5, `rgba(255,247,168,${0.5*a})`); path(f, 2, `rgba(255,255,255,${0.9*a})`); }); }
}
/* the flame sword: the next word to fall is hit by a fireball and curls up like a burnt scroll */
function launchFireball(c){ if (!run || run.over || mode !== 'playing' || run.cur !== c || run.pendingMiss) return; hero.set('slash', { next:hero.rest || 'ready' }); sfx.dash(); sfx.slash(); run.fb = { c, x:hero.x + 22, y:hero.y - 72 }; }
function stepFireball(dt){
  const f = run.fb; if (!f) return; const c = f.c; if (run.cur !== c && run.cur2 !== c) { run.fb = null; return; }
  const tx = c.x + c.w/2, ty = c.y + 34, dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1, sp = 640*dt;
  for (let i=0;i<5;i++) ps.add({ x:f.x + (Math.random()-0.5)*14, y:f.y + (Math.random()-0.5)*14, vx:(Math.random()-0.5)*50, vy:(Math.random()-0.5)*50 + 16, ttl:0.22+Math.random()*0.28, col:rand(['#ffffff','#fff3a8','#ffd24a','#ff9a3a','#f0564e']), size:rand([2,3,3,4]) });
  if (d <= sp + 8) { run.fb = null; shake = Math.max(shake, 9); sfx.boss(); ps.ring(tx, ty, '#ffb347', 100); ps.ring(tx, ty, '#fff3a8', 56);
    for (let i=0;i<34;i++) ps.add({ x:tx + (Math.random()-0.5)*c.w*0.9, y:ty + (Math.random()-0.5)*44, vx:(Math.random()-0.5)*190, vy:-70-Math.random()*190, g:240, ttl:0.6+Math.random()*0.7, col:rand(['#ffd24a','#ff7a3a','#f0564e','#3a2010','#1a0f08']), size:rand([1,2,2,3]) });
    ps.text(tx, ty - 56, 'SIZZLE!', { scale:4, col:'#ff9a3a', ttl:1.2 }); correct(c, false, true); return; }
  f.x += dx/d*sp; f.y += dy/d*sp;
}
function burnCard(e){ const h = e.offsetHeight; e.style.setProperty('--h', h + 'px'); e.style.height = h + 'px'; e.classList.add('burn'); after(1.1, () => e.remove()); }
/* a little more life in each place: birds by day; fireflies, twinkling and shooting stars by night */
const SKY = { 1:1, 2:1, 4:1, 6:1, 7:1, 9:1, 12:1, 15:1, 18:1, 19:1, 20:1 }, ambAccs = [{}, {}, {}, {}, {}];
function ambientAll(dt){
  const sc = sceneOf(bgLevel), idx = JV.LEVELS.indexOf(sc), alt = isAlt(bgLevel), night = alt && sc.altTime[1] === 'Night', list = [sc.amb];
  if (night) { if (idx !== 5 && idx !== 10) list.push({ type:'fireflies' }); if (SKY[idx] || idx === 16) list.push({ type:'twinkle' }, { type:'shooting', rate:7 }); }
  else { if (SKY[idx] || (alt && idx === 8)) list.push({ type:'birds', rate:(idx === 6 || idx === 15) ? 5 : 8 }); if ([3, 4, 11, 13, 14].includes(idx)) list.push({ type:'butterflies' }); if (!alt && idx === 8) list.push({ type:'twinkle' }); }
  list.forEach((cfg, i) => { if (cfg) FX.ambient(cfg, amb, LW, LH, dt, i ? ambAccs[i] : ambAcc); });
}
/* ================= weapon talents: every third correct answer in a row ================= */
function weaponPerk(p, cx, cy){
  const n = econ(Array.isArray(p.coins) ? randInt(p.coins[0], p.coins[1]) : p.coins), hx = hero.x, hy = hero.y - 60, r0 = run;
  const A = o => ps.add(o), R = (a, b) => a + Math.random()*(b-a), many = (k, f) => { for (let i=0;i<k;i++) f(i); };
  after(0.2, () => { if (run !== r0 || run.over) return; payCoins(n, cx, cy - 20); ps.text(cx, cy - 96, p.en.toUpperCase() + ' +' + n, { scale:4, col:'#ffe08a', ttl:1.5 }); ps.ring(cx, cy, '#fff7c2', 84); ps.ring(hero.x, hero.y - 60, '#ffe08a', 110); });
  if (p.slow) run.slowUntil = Math.max(run.slowUntil||0, T + p.slow); if (p.ki) run.ki = Math.min(1, (run.ki||0) + p.ki);
  if (p.freeze) run.freezeUntil = Math.max(run.freezeUntil||0, T + p.freeze); if (p.heal && run.lives < maxLives()) { run.lives = Math.min(maxLives(), run.lives + p.heal); sfx.heart(); updateHUD(); }
  if (PR.settings().reduceMotion) return;
  switch (p.fx) {
    case 'fireball': run.fireNext = true; many(14, () => A({ x:hx + R(-16,30), y:hy + R(-30,20), vx:R(-30,60), vy:R(-160,-60), ttl:R(0.4,0.8), col:rand(['#ffd24a','#ff7a3a','#f0564e','#fff3a8']), shape:'star' })); ps.ring(hx, hy, '#ff9a3a', 120); break;
    case 'bolt': flash(); strike(cx, cy); after(0.13, () => strike(cx + R(-70,70), cy + R(-10,30))); banner('らいげき！', 'Thunderclap', 'abil'); ps.ring(cx, cy, '#ffffff', 170); shake = Math.max(shake, 13); sfx.boss(); many(10, i => A({ x:cx + R(-12,12), y:cy - 20 - i*42, ttl:0.3, col:i%2 ? '#fff7a8' : '#ffffff', shape:'bolt', fade:false, size:2, delay:i*0.012 })); ps.ring(cx, cy, '#fff7a8', 110); many(12, () => A({ x:cx, y:cy, vx:R(-240,240), vy:R(-240,60), g:300, ttl:0.6, col:'#9fe4ff', shape:'star' })); break;
    case 'petal': many(36, () => A({ x:R(0,LW), y:R(-40,60), vx:R(-60,-10), vy:R(60,150), wob:40, wobF:2, ph:R(0,6), ttl:R(1.6,2.6), col:rand(['#ffd6e6','#f79ab1','#ffffff']), shape:'petal' })); ps.ring(hx, hy, '#ffd6e6', 120); break;
    case 'leaf': many(16, () => A({ x:cx + R(-90,90), y:cy + R(-60,10), vx:R(-80,80), vy:R(20,110), wob:30, wobF:3, ph:R(0,6), ttl:R(1,1.6), col:rand(['#ee5a2e','#f79a3a','#ffd27a','#8fce62']), shape:'leaf' })); break;
    case 'frost': many(26, () => A({ x:R(0,LW), y:R(0,LH*0.7), vy:R(10,40), ttl:R(0.9,1.5), col:rand(['#ffffff','#bfe9ff','#9fe4ff']), shape:'star', fadeIn:0.2 })); ps.ring(cx, cy, '#bfe9ff', 120); break;
    case 'fire': shake = Math.max(shake, 5); many(22, () => A({ x:cx + R(-50,50), y:cy + R(-10,30), vx:R(-40,40), vy:R(-200,-80), ttl:R(0.5,0.9), col:rand(['#ffd24a','#ff7a3a','#f0564e','#fff3a8']), shape:'star' })); break;
    case 'moon': ps.ring(hx, hy, '#fff3a8', 170); ps.ring(cx, cy, '#ffffff', 90); many(18, () => A({ x:R(0,LW), y:R(0,LH*0.6), ttl:R(0.8,1.4), col:rand(['#ffffff','#fff3a8']), shape:'star', fadeIn:0.3 })); break;
    case 'meteor': shake = Math.max(shake, 7); many(8, i => A({ x:R(LW*0.3,LW), y:R(-60,0), vx:R(-520,-380), vy:R(380,520), ttl:0.9, col:rand(['#ffd6f2','#fff3a8','#bfe9ff']), shape:'star', size:2, delay:i*0.07 })); break;
    case 'star': many(30, () => A({ x:R(0,LW), y:R(0,LH*0.5), vx:R(-30,30), vy:R(10,50), ttl:R(1,1.8), col:rand(['#ffffff','#fff3a8','#c9a6ff','#bfe9ff']), shape:'star', fadeIn:0.2 })); break;
    case 'shadow': many(18, () => A({ x:cx + R(-80,80), y:cy + R(-50,40), vx:R(-30,30), vy:R(-40,10), ttl:R(0.6,1), col:rand(['#5a3fa0','#c9a6ff','#2a2148']), shape:'star' })); ps.ring(cx, cy, '#c9a6ff', 100); break;
    case 'quake': shake = Math.max(shake, 12); sfx.land(); ps.dust(hx, hero.y, 16); ps.dust(cx, LH - 20, 12); break;
    case 'firework': many(3, i => after(i*0.14, () => { ps.burst(R(LW*0.25, LW*0.8), R(60, 180), 22, { cols:[rand(['#f0564e','#ffd24a','#6cbf4b','#4f8fe0','#f79ab1']), '#ffffff'], s0:90, s1:230, g:160, ttl:1, shape:'star' }); sfx.coin(); })); break;
    case 'note': many(8, i => A({ x:hx + R(-20,40), y:hy, vx:R(-30,60), vy:R(-120,-60), ttl:1.1, col:rand(['#ffd24a','#ffffff','#9fe4ff']), shape:'heart', delay:i*0.05 })); break;
    case 'coin': ps.burst(cx, cy, 14, { cols:['#f2bf3e','#ffe08a'], s0:80, s1:220, g:380, ttl:0.9, shape:'star' }); break;
    case 'water': case 'rain': many(18, () => A({ x:cx + R(-120,120), y:cy + R(-120,-40), vy:R(160,300), ttl:R(0.4,0.7), col:rand(['#bfe9ff','#6fc8f5','#ffffff']) })); break;
    case 'gust': many(12, i => A({ x:hx - 20, y:hy + R(-30,30), vx:R(260,480), vy:R(-20,20), ttl:0.5, col:'#ffffff', alpha:0.7, delay:i*0.02 })); break;
    case 'sun': case 'glow': ps.ring(hx, hy, '#ffd27a', 120); many(10, () => A({ x:hx + R(-40,40), y:hy + R(-40,40), vy:R(-50,-10), ttl:0.9, col:rand(['#ffd27a','#fff3a8']), shape:'star' })); break;
    default: if (!legendPerk(p, cx, cy)) ps.burst(cx, cy, 8, { cols:['#ffffff','#ffe08a'], s0:60, s1:160, ttl:0.5, shape:'star' });
  }
}
/* ================= companion skills: each little friend helps in its own way, on its own timer ================= */
const petDef = () => pet ? PETS.find(p => p.id === pet.petId) : null;
function stepPetSkill(dt){
  const d = petDef(); if (!d || !d.skill || !run.cur || run.pendingMiss) return;
  if (run.petNext == null) { run.petT = 0; run.petNext = d.skill.every[0] + Math.random()*(d.skill.every[1] - d.skill.every[0]); }
  run.petT += dt; if (run.petT < run.petNext) return;
  if (petSkill(d)) run.petNext = null;
}
function petSkill(d){
  const s = d.skill, c = run.cur, p = pet, hop = () => { p.set('cheer'); after(0.72, () => { if (pet === p && p.state === 'cheer') p.set('idle'); }); }, say = (t, col) => ps.text(p.x, p.y - 80, t, { scale:3, col, ttl:1.3 });
  if (s.id === 'freeze') { if (T < (run.freezeUntil||0)) return false; run.freezeUntil = T + 3; hop(); say('STAY!', '#bfe9ff'); [run.cur, run.cur2].forEach(q => { if (!q) return; ps.ring(q.x + q.w/2, q.y + 30, '#bfe9ff', 80); for (let i=0;i<12;i++) ps.add({ x:q.x + Math.random()*q.w, y:q.y + Math.random()*60, ttl:1.4, col:rand(['#ffffff','#bfe9ff']), shape:'star', size:1, fadeIn:0.2 }); }); sfx.combo(2); return true; }
  if (s.id === 'bump') { if (!c || (c.belt ? c.x + c.w/2 > LW*0.55 : c.y < 130)) return false; const mx = c.x + c.w/2; p.x = clamp(mx, 40, LW - 40); hop();
    [run.cur, run.cur2].forEach(q => { if (q) { if (q.belt) q.x = Math.min(LW - q.w*0.5, q.x + 170); else q.y = Math.max(-10, q.y - 115); q.el.classList.remove('danger'); } });
    for (let i=0;i<10;i++) ps.add({ x:mx + (Math.random()-0.5)*20, y:p.y - 30 - i*((p.y - c.y - 60)/10), ttl:0.45, col:rand(['#ffffff','#ffd6f2','#fff3a8']), shape:'star', delay:i*0.02 });
    ps.ring(mx, c.y + 50, '#ffd6f2', 70); ps.text(mx, c.y + 20, 'BUMP!', { scale:3, col:'#ffd6f2', ttl:1.1 }); sfx.land(); sfx.correct(6); return true; }
  if (s.id === 'heal') { if (run.lives >= maxLives()) return false; run.lives = Math.min(maxLives(), run.lives + 0.5); hop(); sfx.heart(); say('$ +1/2', '#ff6b81'); for (let i=0;i<8;i++) ps.add({ x:p.x + (Math.random()-0.5)*50, y:p.y - 20, vy:-60-Math.random()*50, ttl:1.1, col:'#ff8aa0', shape:'heart' }); updateHUD(); return true; }
  if (s.id === 'fetch') { const n = econ(s.n); hop(); payCoins(n, p.x, p.y - 30); say('+' + n, '#ffd24a'); return true; }
  if (s.id === 'ki') { if ((run.ki||0) >= 1) return false; run.ki = Math.min(1, (run.ki||0) + 0.2); hop(); say('KI +20%', '#fff7a8'); sfx.combo(1); updateHUD(); return true; }
  if (s.id === 'slow') { run.slowUntil = Math.max(run.slowUntil||0, T + 2.5); hop(); say('SLOW!', '#8ff0a4'); ps.ring(p.x, p.y - 30, '#8ff0a4', 90); return true; }
  return false;
}
/* Restart: an in-game dialog (browser confirm boxes are blocked in some app shells) */
function askRestart(){
  if (!G.isRunning()) return showTitle();
  const was = run.paused; run.paused = true; mode = 'paused'; setDeck(false);
  showOverlay(`<div class="panel pause"><h3>${bi('やりなおす？','Restart?')}</h3><p class="hint" style="text-align:center">The ${fmt(run.coins)} 小判 you earned on this journey are already saved.</p>
    <div class="panel-nav col"><button class="btn gold big" id="rsGo" type="button">${bi('もういちど','Restart journey')}</button><button class="btn secondary" id="rsTitle" type="button">${bi('タイトルへ','Back to title')}</button><button class="btn secondary" id="rsKeep" type="button" autofocus>${bi('つづける','Keep playing')}</button></div></div>`, 'dim');
  const end = () => { run.paused = false; run.over = true; PR.max('bestScore', Math.round(run.score)); PR.checkAchievements(); PR.saveNow(); JV.bus.emit('game:state', { running:false }); };
  $('#rsGo').onclick = () => { const a = run.arcade; end(); startRun(a ? { arcade:a.scene } : {}); };
  $('#rsTitle').onclick = () => { end(); hideOverlay(); showTitle(); };
  $('#rsKeep').onclick = () => { if (was) { run.paused = false; pause(true); } else { hideOverlay(); run.paused = false; mode = 'playing'; setDeck(!run.pendingMiss); input.focus(); } };
}
let autoTh = false;
function setTheatre(on){ $('#gameCard').classList.toggle('theatre', on); document.body.classList.toggle('theatre-on', on); layout(); }
function initExtras(){
  $('#btnDir').onclick = toggleDir; $('#btnKi').onclick = () => { fireAbility(); input.focus(); };
  input.addEventListener('keydown', e => { if (e.key === 'Tab' && run && !run.over && mode === 'playing') { e.preventDefault(); fireAbility(); } });
}

/* ================= hub (shop / wardrobe / records) ================= */
G.enterHub = () => { $('#gameCard').classList.add('in-hub'); hubEl.classList.remove('hidden'); };
G.leaveHub = () => { $('#gameCard').classList.remove('in-hub'); hubEl.classList.add('hidden'); AU.context('adventure'); AU.ambience(false); showTitle(); layout(); };

/* ================= boot ================= */
G.init = () => {
  wrap = $('#stageWrap'); stage = $('#stage'); canvas = $('#stageCanvas'); ctx = canvas.getContext('2d'); overlay = $('#overlay'); promptLayer = $('#promptLayer'); hud = $('#hud'); deck = $('#deck'); input = $('#answer'); hubEl = $('#hub');
  let composing = false, compEnd = 0; input.addEventListener('compositionstart', () => composing = true); input.addEventListener('compositionend', () => { composing = false; compEnd = performance.now(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && !composing && e.keyCode !== 229 && performance.now() - compEnd > 60) { e.preventDefault(); submit(); } });
  $('#btnSubmit').onclick = () => { submit(); input.focus(); };
  $('#btnPause').onclick = () => pause();
  $('#btnRestart').onclick = askRestart;
  $('#btnTheatre').onclick = () => { $('#gameCard').classList.toggle('theatre'); document.body.classList.toggle('theatre-on', $('#gameCard').classList.contains('theatre')); layout(); };
  $('#levelBtn').onclick = levelInfo; $('#btnBoard').onclick = () => { if (run && !run.over) { const was = run.paused; run.paused = true; mode = 'paused'; setDeck(false); showLeaderboard(() => { hideOverlay(); run.paused = was; if (!was) { mode = 'playing'; setDeck(!run.pendingMiss); input.focus(); } }); } };
  $('#btnFuri').onclick = () => { PR.setSetting('script', PR.settings().script === 'furigana' ? 'kanji' : 'furigana'); updateHUD(); if (run && run.cur && run.mode === 'meaning') $('.p-main', run.cur.el).innerHTML = jpHTML(run.cur.v, run.cur.field); };
  $('#btnSound').onclick = () => { if (run && !run.over && !run.paused) { run.paused = true; mode = 'paused'; setDeck(false); showSound(() => { hideOverlay(); run.paused = false; mode = 'playing'; setDeck(!run.pendingMiss); input.focus(); }); } };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#gameCard').classList.contains('theatre')) $('#btnTheatre').click(); else if (mode === 'playing' || mode === 'paused') pause(); } });
  initTitlePlay();
  initExtras();
  /* one click mutes or unmutes the music, from any menu, the shop or the title screen */
  const mt = el('button', { id:'musicToggle', class:'music-toggle', type:'button' }); $('#gameCard').appendChild(mt);
  const syncMt = () => { const on = !!PR.settings().musicOn; mt.textContent = on ? '♪' : '🔇'; mt.classList.toggle('off', !on); mt.title = on ? 'Music on — click to mute' : 'Music off — click to play'; mt.setAttribute('aria-label', mt.title); };
  mt.onclick = () => { const on = !PR.settings().musicOn; PR.setSetting('musicOn', on); if (on) AU.start(); AU.refresh(); syncMt(); };
  JV.bus.on('settings:changed', e => { if (!e || e.key === 'musicOn') syncMt(); }); syncMt();
  /* a tap of Shift on its own (not Shift+letter for capitals) uses the saved streak special */
  let shiftAlone = false;
  document.addEventListener('keydown', e => { if (e.key === 'Shift') { if (!e.repeat) shiftAlone = true; } else shiftAlone = false; }, true);
  document.addEventListener('keyup', e => { if (e.key !== 'Shift') return; const go = shiftAlone; shiftAlone = false; if (go && !e.isComposing && mode === 'playing' && run && !run.over) fireSpecial(); }, true);
  $('#btnSp').onclick = () => { fireSpecial(); input.focus(); };
  document.addEventListener('keydown', menuKeys);
  /* Space, while the answer box is empty, uses the special ability when it is charged and otherwise pauses; Space resumes */
  let spaceHeld = false; const isSpace = e => e.key === ' ' || e.code === 'Space';
  input.addEventListener('keydown', e => { if (isSpace(e) && !e.isComposing && !composing && !input.value && mode === 'playing' && run && !run.over && !run.paused) { e.preventDefault(); spaceHeld = true; if ((run.ki||0) >= 1) fireAbility(); else pause(true); } });
  document.addEventListener('keyup', e => { if (spaceHeld && isSpace(e)) { spaceHeld = false; e.preventDefault(); } }, true);
  document.addEventListener('keydown', e => { if (isSpace(e) && !e.repeat && mode === 'paused' && run && run.paused && $('#pResume') && !(e.target.closest && e.target.closest('button,input,select,textarea,a'))) { e.preventDefault(); pause(false); } });
  if (window.visualViewport) { const fit = () => { if ($('#gameCard').classList.contains('theatre')) layout(); }; visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
  JV.bus.on('music:track', t => { const n = $('#np'); if (n) n.textContent = `♪ ${t.title} — ${t.artist}`; $$('.pl-track').forEach(b => b.classList.toggle('on', b.dataset.track === t.id)); });
  if (window.ResizeObserver) new ResizeObserver(layout).observe(wrap); window.addEventListener('resize', layout); window.addEventListener('resize', () => fitPanel()); overlay.addEventListener('toggle', () => fitPanel(), true);
  JV.bus.on('coins:changed', syncCoins); JV.bus.on('loadout:changed', () => { if (mode === 'title') { G.refreshHero(); spawnPet(); const c = hero.sprite.def, w = $('#titleWho'); if (w) w.innerHTML = `${escHTML(c.name.jp)} <small>${escHTML(c.name.short||c.name.en)}</small>`; } });
  layout(); showTitle(); requestAnimationFrame(loop);
};
G.layout = layout;
G._frame = frame; G._level = n => beginLevel(n); G._state = () => ({ mode, run, hero, boss, LW, scale, U, floorY, tm });
G._t3 = { boss:(id, powered) => { const B = BOSSES.concat(ARC_BOSSES).find(b => b.id === id); run.bossDef = B; if (run.arcade) { run.arcade.bossNow = true; if (powered) (PR.S.bossSeen || (PR.S.bossSeen = {}))[id] = 1; else if (PR.S.bossSeen) delete PR.S.bossSeen[id]; } beginLevel(run.level, true); },
  skill:k => { const B = run.bossDef, sv = [B.skill, B.also]; B.skill = k; B.also = []; const p = run.bossPowered; run.bossPowered = false; run.skillT = 99; bossSkill(0); B.skill = sv[0]; B.also = sv[1]; run.bossPowered = p; return run.skillT === 0; },
  ability:id => { run.ki = 1; PR.setSetting('ability', id); const ok = curAbil() === id; fireAbility(); return ok; }, all:() => BOSSES.concat(ARC_BOSSES).map(b => b.id) };   // dev / test hooks
G._t = { special:(x1, mini) => startSpecial(hero.x, x1 ?? hero.x + 130, null, mini), perk:id => weaponPerk(JV.items.perkOfAny(JV.items.byId[id]), LW*0.6, 220), sp:() => SP, belt:() => belt, big:() => BIGFX.length };   // dev / test hooks   // dev / test hooks
})();
