/* ことばの旅人 — the hub: よろずや (the lantern-lit general store), the dressing room and the records wall.
   A pixel-art scene sits on top (merchant, your character trying things on); the catalog below is
   ordinary responsive DOM so it works on any screen size. */
(function(){
'use strict';
const JV = window.JV, { $, $$, el, escHTML, fmt, rand } = JV;
const PX = JV.px, R = JV.rig, AN = JV.anim, FX = JV.fx, PR = JV.progress, AU = JV.audio, sfx = AU.sfx, IT = JV.items, CH = JV.characters;
const SH = JV.shop = {}, bi = (jp, en) => `<span class="bi"><b>${jp}</b><small>${en}</small></span>`;
const stars = n => `<span class="stars r${n}">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`;
const CATS = [['char','キャラクター','Characters'],['head','ぼうし','Hats'],['top','きもの','Outfits'],['legs','はきもの','Legwear'],['hand','ぶき','Weapons'],['back','せなか','Back'],['mount','のりもの','Mounts'],['fx','オーラ','Auras'],['pet','おとも','Companions']];
const FX_ICON = { shabon:'○', onpu:'♪', petals:'✿', leaves:'🍁', snow:'❄', hotaru:'•', sparkle:'✦', inazuma:'ϟ', foxfire:'♨', nijitrail:'≋', koi:'∞' };
const SAY = {
  hello:[['いらっしゃいませ！','Welcome!'],['よろずやへようこそ！','Welcome to the general store!'],['ゆっくり見ていってね。','Take your time looking around.']],
  look:[['お目が高い！','You have a good eye!'],['それ、にあうよ。','That would suit you.'],['いいしなだよ。','That is a fine piece.']],
  poor:[['もうすこし！','Almost there!'],['また来てね。','Come back soon.'],['れんしゅう、がんばって！','Good luck practicing!']],
  thanks:[['まいどあり！','Thank you for your business!'],['ありがとうございます！','Thank you very much!'],['たいせつにしてね。','Take good care of it.']],
  room:[['きがえよう！','Let\'s get changed!'],['どれにする？','Which will it be?']],
  records:[['よくがんばったね。','You have worked hard.'],['つぎのもくひょうは？','What is the next goal?']],
  garden:[['おおきくなあれ！','Grow big and strong!'],['いいてんきだね。','Lovely weather today.'],['やさいをそだてよう！','Time to grow some vegetables!']]
};
const HIDE_IN_SHOP = ['char','pet'];   /* auras and mounts have shelves too (2.0) */
let page = 0;
let root, cv, cx, tab = 'shop', cat = 'char', sel = null, armed = null, ownedOnly = false, raf = 0, T = 0, last = 0;
let hero, heroState = 'idle', heroT0 = 0, merchant, merchState = 'idle', merchT0 = 0, sayTimer = 0;
const ps = new FX.Particles(), acc = {}, thumbs = new Map();

/* ---------------- catalog helpers ---------------- */
const defOf = s => s ? (s.kind === 'char' ? CH.byId[s.id] : IT.byId[s.id]) : null;
/* Shop: only the few things it sells. Character tab: what you own, then everything not found yet as ？？ (mounts stay a surprise). */
const entries = () => { if (cat === 'pet') return [];
  const list = cat === 'char' ? CH.list.map(c => ({ kind:'char', id:c.id, def:c })) : IT.list.filter(i => i.slot === cat).map(i => ({ kind:'item', id:i.id, def:i })), own = e => PR.owns(e.kind, e.id);
  if (tab === 'shop') return list.filter(e => e.def.shop && (!ownedOnly || own(e))).sort((a,b) => (a.def.price||0)-(b.def.price||0));
  return list.filter(e => own(e) || cat !== 'mount').map(e => { e.hidden = !own(e); return e; }).sort((a,b) => ((a.hidden?1:0)-(b.hidden?1:0)) || (a.def.rarity-b.def.rarity) || ((a.def.price||0)-(b.def.price||0))); };
const curChar = () => CH.byId[PR.char()];
function previewLoadout(){ const charId = sel && sel.kind === 'char' ? sel.id : PR.char(), lo = Object.assign({}, PR.loadout(charId)); if (sel && sel.kind === 'item') lo[IT.byId[sel.id].slot] = sel.id; return [charId, lo]; }
function refreshHero(){ const [id, lo] = previewLoadout(); if (!hero) hero = new R.Sprite(id, lo); else hero.set(id, lo); hero.aura = IT.auraOf(hero.L, hero.def); hero.glow = PR.glowOf(id); cmpRefresh(); }
function setHero(state){ heroState = state; heroT0 = T; }
function say(kind){ const [jp, en] = rand(SAY[kind]), b = $('.speech', root); if (!b) return; b.innerHTML = `<b>${jp}</b><small>${en}</small>`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); clearTimeout(sayTimer); sayTimer = setTimeout(() => b.classList.remove('pop'), 3600); }

/* thumbnails: a small still of the character (or of the current character wearing the item) */
function thumb(e){
  const key = e.kind + ':' + e.id + ':' + (e.kind === 'item' ? PR.char() : '');
  let c = thumbs.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = 64; c.height = 64; c.className = 'thumb pixel';
  const g = c.getContext('2d');
  if (e.kind === 'item' && e.def.slot === 'fx') { g.fillStyle = '#2a2236'; g.beginPath(); g.arc(32, 33, 27, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.font = '32px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(FX_ICON[e.id] || e.def.icon || '✦', 32, 35); }   /* a dark disc so the glyph shows on light cards */
  else { const base = e.kind === 'char' ? e.id : (IT.compatible(e.def, curChar()) ? PR.char() : 'samurai_ai'), lo = e.kind === 'char' ? PR.loadout(e.id) : { [e.def.slot]: e.id };
    const sp = new R.Sprite(base, lo), P = AN.pose('idle', 0.2, 1.37, 0, sp.def.move); P.by = 0; P.eyes = 'open'; if (e.kind === 'item' && e.def.slot === 'hand') { P.item = 0.5; P.aR = 0.5; }
    const img = sp.draw(P), mt = sp.mount(P), focus = e.kind === 'item' ? ({ head:[16,8], hand:[26,24], back:[10,20], top:[16,30], legs:[16,34], mount:[4,14] })[e.def.slot] : [16, 28];
    g.imageSmoothingEnabled = false;
    if (mt) { g.drawImage(mt.canvas, 4, 14, 88, 88, 0, 0, 64, 64); g.drawImage(img, 4, 14 + mt.lift, 88, 88, 0, 0, 64, 64); }
    else g.drawImage(img, focus[0], focus[1], 64, 64, 0, 0, 64, 64); }
  thumbs.set(key, c); return c;
}

/* ---------------- pixel scenes ---------------- */
const rect = (x,y,w,h,c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function sceneShop(W, H, t){
  const gy = H-14;
  ['#1b1e45','#262a5c','#3a3572','#5a4286','#8a5290','#c2688a','#e8907a'].forEach((c,i) => rect(0, i*(gy-8)/7, W, (gy-8)/7+1, c));
  for (let i=0;i<26;i++){ const x = (i*97+13)%W, y = (i*53+7)%(gy*0.5); if ((Math.floor(t*2)+i)%7) rect(x, y, 1, 1, i%3 ? '#fff' : '#ffe9a8'); }
  rect(W*0.82, 10, 9, 9, '#fff3c8'); rect(W*0.82+1, 9, 7, 11, '#fff3c8'); rect(W*0.82-1, 11, 11, 7, '#fff3c8'); rect(W*0.82+5, 11, 4, 4, '#3a3572');
  for (let x=0;x<W;x++){ const h1 = 14+Math.sin(x*0.035)*7+Math.sin(x*0.11)*3; rect(x, gy-16-h1, 1, h1+18, '#2a2456'); }
  const px = Math.round(W*0.12); [0,1,2].forEach(i => { rect(px-9+i*2, gy-34+i*9-28, 18-i*4+ i*8 - i*4, 2, '#1c183e'); rect(px-5+i, gy-52+i*9, 10-i*2+i*2, 8, '#231e4a'); }); rect(px-1, gy-64, 2, 8, '#1c183e');
  rect(0, gy, W, H-gy, '#3d2f4f'); for (let x=0;x<W;x+=12) rect(x+((x/12)%2)*3, gy+3+((x/12)%3)*3, 7, 1, '#52405f'); rect(0, gy, W, 1, '#6a5278');
  /* the stall */
  const sx = Math.round(W*0.5), sw = 150, top = gy-76;
  rect(sx-4, top+18, 4, 58, '#5a3524'); rect(sx+sw, top+18, 4, 58, '#5a3524'); rect(sx, top+18, sw, 56, '#2b2140');
  for (let i=0;i<3;i++) rect(sx+6, top+28+i*13, sw-12, 2, '#6e4630');
  ['#e9503a','#f2bf3e','#6cbf4b','#4f8fe0','#f79ab1','#fff3d0','#a45fd6'].forEach((c,i) => { rect(sx+10+i*19, top+21+((i*7)%3)*13, 7, 7, c); rect(sx+11+i*19, top+22+((i*7)%3)*13, 2, 2, '#ffffff66'); rect(sx+20+i*19, top+36+((i*5)%2)*13, 5, 5, ['#dfbd62','#d83f2c','#8fd0ff'][i%3]); });
  for (let j=0;j<10;j++) rect(sx-14+j*1.2, top+j*2, sw+28-j*2.4, 2, j%2 ? '#3a4a78' : '#2b3860'); rect(sx-16, top+19, sw+32, 2, '#1d2748');
  for (let i=0;i<7;i++){ const nx = sx+2+i*21.4, sway = Math.round(Math.sin(t*1.6+i)*1); rect(nx+sway*0.3, top+21, 20, 13, i%2 ? '#27407d' : '#2f4b8f'); rect(nx+8+sway*0.3, top+24, 4, 4, '#fff3d0'); rect(nx+sway, top+32, 20, 3, '#1f3468'); }
  return { sx, sw, gy, top, counter(){ rect(sx-8, gy-24, sw+16, 5, '#a26f3d'); rect(sx-8, gy-24, sw+16, 1, '#c99560'); rect(sx-5, gy-19, sw+10, 19, '#774c27'); for (let i=0;i<8;i++) rect(sx+i*20, gy-19, 1, 19, '#5e3a1d');
      const bx = sx+sw-22, wave = Math.floor(t*3)%2; rect(bx, gy-36, 12, 12, '#fffaf0'); rect(bx+1, gy-39, 3, 3, '#fffaf0'); rect(bx+8, gy-39, 3, 3, '#fffaf0'); rect(bx+3, gy-32, 1, 2, '#2a1f38'); rect(bx+8, gy-32, 1, 2, '#2a1f38'); rect(bx+2, gy-27, 8, 2, '#d83f2c'); rect(bx+5, gy-26, 2, 2, '#f2bf3e'); rect(bx-2, gy-36-wave*3, 3, 5, '#fffaf0');
      rect(sx+8, gy-31, 14, 7, '#dfbd62'); rect(sx+10, gy-33, 10, 2, '#b8913c'); rect(sx+30, gy-29, 6, 5, '#e9503a'); rect(sx+38, gy-30, 6, 6, '#6cbf4b'); },
    lanterns(){ [sx-22, sx+sw+12, Math.round(W*0.28)].forEach((lx,i) => { const sw2 = Math.round(Math.sin(t*1.3+i*2)*1.5), f = Math.floor(t*7+i)%5 === 0; rect(lx+4, top-4, 1, 12, '#1c183e');
        cx.fillStyle = 'rgba(255,190,90,.13)'; cx.beginPath(); cx.arc(lx+5+sw2, top+17, 22, 0, 7); cx.fill();
        rect(lx+1+sw2, top+8, 8, 2, '#2a1f38'); rect(lx+sw2, top+10, 10, 13, '#e9503a'); rect(lx+2+sw2, top+12, 6, 9, f ? '#ffe9a8' : '#ffd24a'); rect(lx+sw2, top+14, 10, 1, '#b8362a'); rect(lx+sw2, top+18, 10, 1, '#b8362a'); rect(lx+1+sw2, top+23, 8, 2, '#2a1f38'); rect(lx+4+sw2, top+25, 2, 3, '#f2bf3e'); }); } };
}
function sceneRoom(W, H, t){
  const gy = H-14;
  rect(0, 0, W, gy, '#e9d8b4'); rect(0, 0, W, 6, '#6e4630'); rect(0, gy-4, W, 4, '#5a3524');
  for (let x=8; x<W; x+=92) { rect(x, 10, 80, gy-18, '#fff8ea'); rect(x, 10, 80, 2, '#8a5a34'); rect(x, gy-10, 80, 2, '#8a5a34'); for (let i=0;i<=4;i++) rect(x+i*20-(i===4?1:0), 10, 1, gy-18, '#8a5a34'); for (let j=1;j<4;j++) rect(x, 10+j*(gy-18)/4, 80, 1, '#8a5a34'); }
  const mx = Math.round(W*0.78); cx.fillStyle = 'rgba(255,220,150,.18)'; cx.beginPath(); cx.arc(mx+6, gy-46, 30, 0, 7); cx.fill();
  rect(mx, gy-60, 12, 20, '#fff3d0'); rect(mx+2, gy-57, 8, 14, Math.floor(t*6)%7 ? '#ffd98a' : '#ffe9b8'); rect(mx-1, gy-62, 14, 2, '#2a1f38'); rect(mx-1, gy-40, 14, 2, '#2a1f38'); rect(mx+5, gy-38, 2, 34, '#5a3524');
  const tx = Math.round(W*0.08); rect(tx, gy-44, 44, 40, '#8a5a34'); rect(tx, gy-44, 44, 2, '#c99560'); for (let j=0;j<3;j++){ rect(tx+2, gy-40+j*12, 40, 10, '#a26f3d'); rect(tx+19, gy-36+j*12, 6, 2, '#2a1f38'); }
  rect(tx+8, gy-56, 10, 12, '#4f8fe0'); rect(tx+24, gy-52, 12, 8, '#e9503a');
  rect(0, gy, W, H-gy, '#b9c27a'); for (let x=0;x<W;x+=46) { rect(x, gy, 1, H-gy, '#7f8a4a'); } rect(0, gy, W, 1, '#d8e09a'); for (let x=0;x<W;x+=3) rect(x, gy+4+((x*7)%5), 2, 1, '#a9b46c');
  return { gy };
}
/* The painted stall (day or night by the clock): fit it to the strip, keep the roof and the paving in view, stand the hero on the stones. */
const shopNight = () => { const h = new Date().getHours(); return h < 6 || h >= 18; };
let fitKey = '';
function shopFit(w, h){ const iw = 2000, ih = 667, s = Math.max(w/iw, h/ih), dw = iw*s, dh = ih*s, ox = -Math.min(dw - w, 640*s), oy = -Math.min(dh - h, 108*s), key = w + 'x' + h;
  if (key !== fitKey) { fitKey = key; const sc = $('.hub-scene', root), fr = $('.shop-front', root); if (sc) { sc.style.backgroundSize = `${dw}px ${dh}px`; sc.style.backgroundPosition = `${ox}px ${oy}px`; }
    if (fr) { fr.style.left = (ox + 980*s) + 'px'; fr.style.top = (oy + 322*s) + 'px'; fr.style.width = (725*s) + 'px'; } }
  return { s, ox, oy, hx:Math.max(40, ox + 770*s), gy:Math.min(h - 6, oy + 582*s) }; }
/* ================= the shopkeeper: potters about behind the counter between customers =================
   The painting has an empty stall; the tanuki is drawn live on his own canvas, and the counter with the things
   standing on it is a cut-out laid over him, so he really walks behind it. Positions are in painting pixels. */
let kcv = null, kcx = null;
const KP = { x:1272, tx:1272, state:'idle', t0:0, flip:true, next:5, job:null, after:null, held:null, stock:[] };
const SPOTS = [1150, 1330, 1400, 1470, 1575], BOX = [['#e9c46a','#b8913c'],['#e76f51','#a8452f'],['#8ecf6a','#5a9a3f'],['#7fc4e8','#4f8fb8'],['#f3a9bb','#c7748a'],['#fff3d0','#c9b68d']];
function keeperSet(state, after){ KP.state = state; KP.t0 = T; KP.after = after || null; }
function keeperGo(x, then){ KP.tx = x; KP.state = 'walk'; KP.t0 = T; KP.after = then || null; }
function keeperLook(lo){ if (merchant) merchant.set('tanuki', Object.assign({ head:'kasa', top:'happi' }, lo || {})); }
function keeperRest(wait){ KP.job = null; KP.held = null; KP.flip = true; keeperLook(); keeperSet('idle'); KP.next = wait; }
function keeperReact(state){ KP.job = 1; KP.held = null; KP.flip = true; keeperLook(); keeperSet(state, () => state === 'bow' ? keeperSet('cheer', () => keeperRest(9)) : keeperRest(7)); }
function keeperPlan(){
  const r = Math.random(), home = () => keeperGo(1272, () => keeperRest(8 + Math.random()*10)); KP.job = 1;
  if (r < 0.45) { const b = rand(BOX), spot = rand(SPOTS); KP.held = { c:b[0], d:b[1] };                         /* carry a box over and put it on the shelf */
    keeperGo(spot, () => keeperSet('cheer', () => { KP.stock.push({ x:spot + (Math.random()-0.5)*30, c:b[0], d:b[1] }); if (KP.stock.length > 5) KP.stock.shift(); KP.held = null; keeperSet('idle', null); KP.t0 = T; KP.after = null; KP.pause = 0.7; KP.then = home; })); }
  else if (r < 0.7) { const spot = rand(SPOTS); keeperLook({ hand:'kozuchi' }); keeperGo(spot, () => keeperSet('slash', () => keeperSet('slash', home))); }   /* tap a loose board back into place */
  else if (r < 0.9) { keeperLook({ hand:'houki' }); keeperGo(1125, () => keeperGo(1590, home)); }                 /* sweep from one end to the other */
  else keeperSet('wave', () => keeperRest(6 + Math.random()*8));
}
function keeperStep(dt){
  if (KP.pause > 0) { KP.pause -= dt; if (KP.pause <= 0 && KP.then) { const f = KP.then; KP.then = null; f(); } return; }
  if (KP.state === 'walk') { const d = KP.tx - KP.x, sp = 44*dt; if (Math.abs(d) <= sp) { KP.x = KP.tx; const f = KP.after; KP.after = null; KP.state = 'idle'; KP.t0 = T; if (f) f(); } else { KP.flip = d < 0; KP.x += Math.sign(d)*sp; } return; }
  const dur = AN.DUR[KP.state], long = (KP.state === 'cheer' || KP.state === 'wave') ? 1.3 : 0;
  if ((dur && T - KP.t0 >= dur) || (long && T - KP.t0 > long)) { const f = KP.after; KP.after = null; if (f) f(); else { KP.state = 'idle'; KP.t0 = T; } }
  if (KP.state === 'idle' && !KP.job) { KP.next -= dt; if (KP.next <= 0) keeperPlan(); }
}
function keeperFrame(dt, m, px, W, H){
  if (!kcv || !kcv.isConnected || !merchant) return; if (kcv.width !== W || kcv.height !== H) { kcv.width = W; kcv.height = H; }
  kcx.imageSmoothingEnabled = false; kcx.setTransform(1,0,0,1,0,0); kcx.clearRect(0, 0, W, H); keeperStep(dt);
  const X = ix => (m.ox + ix*m.s)/px, Y = iy => (m.oy + iy*m.s)/px, ks = Math.max(0.42, Math.min(2.6, m.s*158/(44*px)));
  KP.stock.forEach(b => { const w = Math.ceil(24*m.s/px), h = Math.ceil(19*m.s/px), x = Math.round(X(b.x) - w/2), y = Math.round(Y(342)) - h; kcx.fillStyle = b.d; kcx.fillRect(x, y, w, h); kcx.fillStyle = b.c; kcx.fillRect(x+1, y+1, w-2, h-2); kcx.fillStyle = '#fff8e0'; kcx.fillRect(x + (w>>1) - 1, y + Math.round(h*0.35), 2, 2); });
  const P = AN.pose(KP.state, T - KP.t0, T, 3.1, merchant.def.move), img = merchant.draw(P);
  kcx.save(); kcx.translate(Math.round(X(KP.x)), Math.round(Y(428) + P.oy*ks)); kcx.scale(ks*(KP.flip ? -1 : 1), ks); kcx.drawImage(img, -PX.CX, -PX.GY);
  if (KP.held) { kcx.fillStyle = KP.held.d; kcx.fillRect(3, -29, 11, 9); kcx.fillStyle = KP.held.c; kcx.fillRect(4, -28, 9, 7); kcx.fillStyle = '#fff8e0'; kcx.fillRect(8, -26, 1, 1); }
  kcx.restore();
}
/* ---------- character levels: what this friend has learned, what comes next, and the glow they earn ---------- */
function levelHTML(id){
  const l = PR.charLevel(id), xp = PR.charXp(id), a = PR.XP_AT[l], b = PR.XP_AT[l+1], have = PR.TRAITS.filter(t => t && t.lv <= l), nx = PR.TRAITS[l+1], g = PR.glowPick(id);
  const glow = l >= 8 ? `<div class="glow-row"><span>かがやき · Glow</span>${[['red','あか'],['blue','あお'],['yellow','きいろ']].concat(l >= 10 ? [['rainbow','にじ']] : [], [['off','なし']]).map(([k, jp]) => `<button type="button" class="glow-chip g-${k}${g === k ? ' on' : ''}" data-glow="${k}" data-cid="${id}">${jp}</button>`).join('')}</div>` : '';
  return `<div class="lv-box"><div class="lv-top"><b>★ Lv ${l}</b><span>${l < 10 ? `${xp - a} / ${b - a} XP` : 'MAX'}</span></div><div class="bar"><i style="width:${l < 10 ? Math.round((xp - a)/(b - a)*100) : 100}%"></i></div>
    ${have.length ? `<p class="lv-have">${have.map(t => `<span title="${escHTML(t.text)}">✦ ${t.jp} <small>${t.en}</small></span>`).join('')}</p>` : ''}
    <p class="lv-next">${nx ? `Lv ${l+1} ▸ <b>${nx.jp}</b> ${nx.en} — ${escHTML(nx.text)}` : 'Every ability learned.'}</p>${glow}
    ${l < 10 ? '<p class="lv-how">XP: 3 for each first-try answer, 10 for each level cleared, 50 for a victory.</p>' : ''}</div>`;
}
/* ---------- achievements: one row at a time, with arrows either side (and ← → keys, or a swipe) ---------- */
let achPage = -1;
const achCard = a => { const have = Math.min(PR.stat(a.key), a.n), ok = PR.achDone(a.id); return `<div class="ach ${ok?'done':''} ${a.gift?'hard':''}"><div class="ach-top"><b>${escHTML(a.jp)}</b><span class="price"><i class="koban"></i>${fmt(a.reward)}</span></div><span class="ach-en">${escHTML(a.en)}</span><p>${escHTML(a.desc)}</p><div class="bar"><i style="width:${Math.round(have/a.n*100)}%"></i></div><small>${ok ? '✓ たっせい！ Complete' : fmt(have)+' / '+fmt(a.n)}</small>${a.gift ? `<small class="gift">${ok && IT.byId[a.gift] ? '🎁 '+escHTML(IT.byId[a.gift].name.jp)+' · '+escHTML(IT.byId[a.gift].name.en) : '🎁 ？？？ Hidden reward'}</small>` : ''}</div>`; };
function renderAch(){
  const row = $('#achRow', root); if (!row) return; const w = row.clientWidth || root.clientWidth || 900, per = w < 520 ? 1 : w < 820 ? 2 : w < 1080 ? 3 : 4, list = PR.ACHIEVEMENTS, pages = Math.ceil(list.length/per);
  if (achPage < 0) { const i = list.findIndex(a => !PR.achDone(a.id)); achPage = i < 0 ? 0 : Math.floor(i/per); }   /* open on the first one still to earn */
  achPage = Math.max(0, Math.min(achPage, pages - 1)); const shown = list.slice(achPage*per, achPage*per + per);
  const arrow = (dir, off) => `<button class="pg-arrow" type="button" data-ach="${dir}" aria-label="${dir < 0 ? 'Previous achievements' : 'More achievements'}" ${off ? 'disabled' : ''}>${dir < 0 ? '‹' : '›'}</button>`;
  row.style.gridTemplateColumns = `36px repeat(${per}, minmax(0,1fr)) 36px`;
  row.innerHTML = arrow(-1, achPage === 0) + shown.map(achCard).join('') + '<span class="pg-pad"></span>'.repeat(per - shown.length) + arrow(1, achPage >= pages - 1);
  const d = $('#achDots', root); if (d) d.innerHTML = `<span>${achPage + 1} / ${pages}</span>`;
  $$('[data-ach]', row).forEach(b => b.onclick = () => achTurn(+b.dataset.ach));
  let x0 = null; row.onpointerdown = e => { x0 = e.clientX; }; row.onpointerup = e => { if (x0 != null && Math.abs(e.clientX - x0) > 44) achTurn(e.clientX < x0 ? 1 : -1); x0 = null; };
}
function achTurn(dir){ const before = achPage; achPage = Math.max(0, achPage + dir); renderAch(); if (achPage !== before) sfx.tab(); }
/* ---------- trying things on: the look you have now stands beside the look you would have ---------- */
let base = null, cmpOn = false, tagKey = '', LX = 0, LY = 0, heroExt = 60;
/* how many sprite rows a look stands above the ground (tall hats, banners and mounts included) */
function extent(sp){ const P = AN.pose('idle', 0.2, 1.37, 0, sp.def.move), img = sp.draw(P), mt = sp.mount(P), d = img.getContext('2d').getImageData(0, 0, PX.FW, PX.FH).data;
  for (let y=0; y<PX.FH; y++) for (let x=0; x<PX.FW; x++) if (d[(y*PX.FW + x)*4 + 3] > 0) return PX.GY - y + (mt ? mt.lift : 0); return 48; }
function cmpRefresh(){
  const d = sel && sel.kind === 'item' ? IT.byId[sel.id] : null; cmpOn = !!d && tab === 'shop' && IT.compatible(d, curChar()) && PR.equipped(d.slot) !== d.id;
  if (cmpOn) { const id = PR.char(), lo = Object.assign({}, PR.loadout(id)); if (!base) base = new R.Sprite(id, lo); else base.set(id, lo); base.glow = PR.glowOf(id); }
  tagKey = ''; btnKey = ''; baseView = false; heroExt = Math.max(extent(hero), cmpOn ? extent(base) : 0);
}
/* on a narrow screen there is room for one figure only: a button flips between the look you have and the one you are trying */
let baseView = false, btnKey = '';
function cmpButton(show){ const key = (show ? 1 : 0) + ':' + (baseView ? 1 : 0); if (key === btnKey) return; btnKey = key; const b = $('.cmp-btn', root); if (!b) return; b.classList.toggle('hidden', !show);
  b.innerHTML = baseView ? 'いま <small>Now</small> ⇄' : 'しちゃく <small>Trying on</small> ⇄'; b.classList.toggle('now', baseView); b.onclick = () => { baseView = !baseView; sfx.tab(); }; }
function cmpTags(xb, xa, show, px){
  const key = show ? Math.round(xb) + ':' + Math.round(xa) + ':' + px : 'off'; if (key === tagKey) return; tagKey = key;
  const b = $('.cmp-tag.b', root), a = $('.cmp-tag.a', root); if (!a || !b) return; a.classList.toggle('hidden', !show); b.classList.toggle('hidden', !show);
  if (show) { b.style.left = Math.round(xb) + 'px'; a.style.left = Math.round(xa) + 'px'; [a, b].forEach(t => t.style.setProperty('--off', Math.round(17.5*px) + 'px')); }
}
function drawArrow(x, y, t){ for (let i=0;i<3;i++) { const on = Math.floor(t*4) % 3 === i; cx.fillStyle = on ? '#fff3a8' : 'rgba(233,196,106,.75)'; const ax = Math.round(x + (i-1)*7); for (let j=0;j<4;j++) { cx.fillRect(ax + j, y - 3 + j, 2, 1); cx.fillRect(ax + j, y + 3 - j, 2, 1); } } }
/* ---------- things that make buying feel like an occasion ---------- */
function goalHTML(){
  const left = IT.list.filter(i => i.shop && !PR.ownsItem(i.id) && PR.reqOK(i)), coins = PR.coins(), can = left.filter(i => IT.priceOf(i) <= coins), next = left.filter(i => IT.priceOf(i) > coins).sort((a,b) => IT.priceOf(a) - IT.priceOf(b))[0], st = (PR.S.stamps||0) % 5;
  const stamps = `<span class="stamps" title="Stamp card: every fifth purchase earns a free gift">${[0,1,2,3,4].map(i => `<i class="${i < st ? 'on' : ''}">${i === 4 ? '🎁' : '印'}</i>`).join('')}</span>`;
  const msg = !left.length ? 'ぜんぶ かいました！ You have bought everything on the shelves.' : can.length ? `✨ <b>${can.length}</b> ${can.length === 1 ? 'thing is' : 'things are'} within reach right now.` : `つぎは <b>${escHTML(next.name.jp)}</b> · あと ${fmt(IT.priceOf(next) - coins)} 小判`;
  return `<div class="goal-text"><span>${msg}</span>${next && !can.length ? `<div class="bar"><i style="width:${Math.round(coins/IT.priceOf(next)*100)}%"></i></div>` : ''}</div>${stamps}`;
}
function shopIntro(){ const sp = IT.special();
  return `${sp && !PR.ownsItem(sp.id) ? `<div class="feat special-line">ほんじつのおすすめ · Today’s special<br><b>${escHTML(sp.name.jp)}</b> ${escHTML(sp.name.en)} — <s>${fmt(sp.price)}</s> <b><i class="koban"></i>${fmt(IT.priceOf(sp))}</b></div>` : ''}<p class="hint">Tap something to try it on. Every fifth purchase fills your stamp card and earns a free gift from the shopkeeper.</p>`; }
function giftCheck(){ const n = PR.S.stamps||0; if (!n || n % 5) return null; const g = PR.rollLoot(['head','top','legs','hand','back','fx'], 1.3); PR.saveNow(); return g; }
function tickCoins(from, to){ const b = $('.hub-bar [data-coins] b', root); if (!b || from === to) return; const t0 = performance.now(), step = now => { const k = Math.min(1, (now - t0)/800); b.textContent = fmt(Math.round(from + (to - from)*k)); if (k < 1 && b.isConnected) requestAnimationFrame(step); }; b.textContent = fmt(from); requestAnimationFrame(step); }
function reveal(d, gift){
  const old = $('.reveal', root); if (old) old.remove();
  const card = (it, label) => `<div class="rv-card"><div class="rv-rays"></div><div class="rv-art"></div><small>${label}</small><b>${escHTML(it.name.jp)}</b><span>${escHTML(it.name.en)}</span>${IT.perkText(it) ? `<em>✦ ${escHTML(IT.perkText(it))}</em>` : ''}</div>`;
  const r = el('div', { class:'reveal' }, `<div class="rv-box"><div class="rv-cards">${card(d, 'あたらしい！ · New')}${gift ? card(gift, 'スタンプカード いっぱい！ · A gift from the shopkeeper') : ''}</div><button class="btn gold big" type="button" data-rv="ok">${bi('やったね！','Wonderful!')}</button></div>`);
  root.appendChild(r);
  [d, gift].filter(Boolean).forEach((it, i) => { const t = thumb({ kind:'item', id:it.id, def:it }), c = document.createElement('canvas'); c.width = c.height = 64; c.className = 'pixel'; c.getContext('2d').drawImage(t, 0, 0); $$('.rv-art', r)[i].appendChild(c); });
  if (gift) setTimeout(() => sfx.unlock(gift.rarity), 500);
  r.onclick = e => { if (e.target === r || e.target.closest('[data-rv]')) r.remove(); };
}

function drawActor(sp, state, t0, x, gy, flip, k=1, alpha=1){
  const P = AN.pose(state, T-t0, T, sp === merchant ? 3.1 : sp === base ? 2.3 : 0.7, sp.def.move), img = sp.draw(P), mt = sp.mount(P);
  cx.fillStyle = 'rgba(20,16,36,.3)'; cx.beginPath(); cx.ellipse(x, gy+1, 13*k, 2.4*k, 0, 0, 7); cx.fill();
  cx.save(); cx.translate(x, gy + Math.round(P.oy*k)); cx.rotate((P.rot||0)*(flip?-1:1)); cx.scale((P.sx||1)*(flip?-1:1)*k, (P.sy||1)*k); cx.globalAlpha = alpha; const put = () => { if (mt) cx.drawImage(mt.canvas, -PX.CX, -PX.GY); cx.drawImage(img, -PX.CX, -PX.GY - (mt ? mt.lift : 0)); }; if (sp.glow) FX.glow(cx, sp.glow, T, 6, put); put(); cx.restore();
  return P;
}
function frame(now){
  raf = requestAnimationFrame(frame); const tt = now/1000, dt = Math.max(0, Math.min(0.05, tt-last || 0.016)); last = tt; T += dt;
  if (!cv || !cv.isConnected) return;
  const cssW = cv.clientWidth, cssH = cv.clientHeight; if (cssW < 10) return;
  const fits = p => (heroExt + 2)*p <= cssH - 6, nat = Math.max(cssW/2000, cssH/667)*205/44, big = [6, 5, 4, 3].find(p => p <= Math.max(3, nat*1.15) && fits(p)) || ((window.devicePixelRatio||1) >= 2 && fits(2.5) ? 2.5 : 2);   /* shop: as large as the strip allows without cutting off a tall hat or banner */
  const px = tab === 'shop' ? big : (cssW < 1000 || !fits(3)) ? 2 : 3, W = Math.ceil(cssW/px), H = Math.ceil(cssH/px);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cx.imageSmoothingEnabled = false; cx.setTransform(1,0,0,1,0,0);
  const dur = AN.DUR[heroState]; if ((dur && T-heroT0 >= dur) || (heroState === 'cheer' && T-heroT0 > 1.5) || (heroState === 'wave' && T-heroT0 > 1.4)) setHero('idle');
  const md = AN.DUR[merchState]; if ((md && T-merchT0 >= md) || (merchState === 'wave' && T-merchT0 > 1.6) || (merchState === 'cheer' && T-merchT0 > 1.5)) { merchState = 'idle'; merchT0 = T; }
  let hx, gy, gFlip = false, gWalk = false;
  let hk = 1, bx = 0, cmp = false;
  if (tab === 'shop') { cx.clearRect(0, 0, W, H); const m = shopFit(cssW, cssH), stall = m.ox + 980*m.s, wide = cssW >= 700 && stall >= 400; gy = Math.round(m.gy/px);
    const xa = wide ? stall - Math.max(118, 40*px) : m.hx, xb = xa - Math.max(Math.min(180, Math.max(130, stall*0.3)), 62*px); hx = Math.round(xa/px); bx = Math.round(xb/px); cmp = cmpOn && wide && !!base;
    cmpTags(xb, xa, cmp, px); cmpButton(cmpOn && !wide && !!base); keeperFrame(dt, m, 2, Math.ceil(cssW/2), Math.ceil(cssH/2)); }   /* the painted stall is the backdrop; only the hero is drawn */
  else { const s = sceneRoom(W, H, T); gy = s.gy; hx = Math.round(W*0.5); }
  if (hero.aura && !PR.settings().reduceMotion) FX.aura(hero.aura, ps, hx*1, gy, dt*0.9, false, acc);
  LX = hx; LY = gy;
  if (cmp) { drawActor(base, 'idle', 0, bx, gy, false, 1, 0.92); drawArrow(Math.round((bx + hx)/2), gy - 24, T); }
  drawActor(baseView && cmpOn && !cmp && base ? base : hero, gWalk ? 'walk' : heroState, gWalk ? 0 : heroT0, hx, gy, gFlip, hk);
  ps.update(dt); cx.save(); cx.translate(hx*0, 0); /* particles use a 0.58 scale so auras fit the small scene */ cx.translate(hx, gy); cx.scale(0.58, 0.58); cx.translate(-hx, -gy); ps.draw(cx, 1.72); cx.restore();
}

/* ---------------- UI ---------------- */
function priceHTML(e){ const d = e.def;
  if (PR.owns(e.kind, e.id)) { const on = e.kind === 'char' ? PR.char() === e.id : PR.equipped(d.slot) === e.id; return on ? '<span class="tag on">つかってる</span>' : '<span class="tag own">✓</span>'; }
  if (e.kind === 'item' && !PR.reqOK(d)) return `<span class="tag lock" title="${escHTML(d.req.text)}">🔒 ${fmt(d.price)}</span>`;
  const p = e.kind === 'item' ? IT.priceOf(d) : d.price;
  return d.price ? `<span class="price ${PR.coins() >= p ? '' : 'short'}">${p < d.price ? `<s>${fmt(d.price)}</s> ` : ''}<i class="koban"></i>${fmt(p)}</span>` : '<span class="tag">—</span>'; }
function renderGrid(){
  const grid = $('.cat-grid', root); if (!grid) return; if (cat === 'pet') return petGrid(grid); const list = entries(); grid.innerHTML = '';
  if (cat !== 'char' && tab === 'wardrobe') { const none = el('button', { class:'item-card none' + (sel && sel.kind === 'none' ? ' sel' : ''), type:'button' }, `<span class="none-x">✕</span><span class="nm">きほん<small>Default</small></span>`); none.onclick = () => { PR.equip(cat, null); sfx.unequip(); sel = null; refreshHero(); render(); }; grid.appendChild(none); }
  if (!list.length && tab === 'wardrobe') grid.appendChild(el('p', { class:'hint empty' }, 'Nothing here yet. Adventure to discover!'));
  const fl = $('#foundLine', root); if (fl) fl.innerHTML = tab === 'wardrobe' ? `みつけた <b>${list.filter(e => !e.hidden).length}</b> / ${list.length} · found so far. ？？ are won at the end of a journey or found on the road.` : '🔒 pieces open up as you make progress — tap one to see what it needs. Everything else is won at the end of a journey or found on the road.';
  const sg = $('#shopGoal', root); if (sg) sg.innerHTML = goalHTML();
  list.forEach(e => { const d = e.def, owned = PR.owns(e.kind, e.id), ok = e.kind === 'char' || IT.compatible(d, curChar()), shopCard = tab === 'shop';
    if (e.hidden) { grid.appendChild(el('div', { class:'item-card locked', title:'Not found yet' }, `<span class="thumb ph">？</span><span class="nm">？？<small>Not found yet</small></span>${stars(1).replace('class="stars', 'class="stars ph')}<span class="foot"><span class="tag">—</span></span>`)); return; }
    const b = el('button', { class:`item-card r${shopCard ? 1 : d.rarity}${owned?' owned':''}${shopCard && !owned && PR.reqOK(d) && PR.coins() >= IT.priceOf(d) ? ' can' : ''}${shopCard && !owned && !PR.reqOK(d) ? ' reqlock' : ''}${shopCard && !owned && IT.special() === d ? ' special' : ''}${sel && sel.id === e.id && sel.kind === e.kind ? ' sel':''}${ok?'':' nofit'}`, type:'button', title:d.name.en });
    b.appendChild(thumb(e)); if (e.kind === 'char' && owned) b.insertAdjacentHTML('beforeend', `<i class="lv-badge">Lv ${PR.charLevel(e.id)}</i>`);
    b.insertAdjacentHTML('beforeend', `<span class="nm">${escHTML(d.name.jp)}<small>${escHTML(d.name.short || d.name.en)}</small></span>${shopCard ? '' : stars(d.rarity)}<span class="foot">${priceHTML(e)}</span>`);
    b.onclick = () => select(e); b.onmouseenter = () => sfx.hover(); grid.appendChild(b); });
  paginate(grid);
}
/* one row at a time, with arrows either side */
function paginate(grid){
  const cards = [...grid.children], per = grid.clientWidth && grid.clientWidth < 520 ? 3 : 5, pages = Math.max(1, Math.ceil(cards.length/per)); page = Math.max(0, Math.min(page, pages-1));
  grid.innerHTML = ''; grid.style.gridTemplateColumns = `36px repeat(${per}, minmax(0,1fr)) 36px`;
  const arrow = (dir, off) => { const b = el('button', { class:'pg-arrow', type:'button', 'aria-label': dir < 0 ? 'Previous items' : 'More items' }, dir < 0 ? '‹' : '›'); b.disabled = off; b.onclick = () => { page += dir; sfx.tab(); renderGrid(); }; return b; };
  grid.appendChild(arrow(-1, page === 0)); const shown = cards.slice(page*per, page*per+per); shown.forEach(c => grid.appendChild(c)); for (let i=shown.length; i<per; i++) grid.appendChild(el('span', { class:'pg-pad' })); grid.appendChild(arrow(1, page >= pages-1));
  const d = $('.pg-dots', root); if (d) d.innerHTML = pages > 1 ? Array.from({ length:pages }, (_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('') + `<span>${page+1} / ${pages}</span>` : '';
}
const rankHTML = () => { const r = PR.shopRank(); return `<div class="rank-line"><b>みせランク ${'◆'.repeat(r)}<i>${'◇'.repeat(5-r)}</i></b><span>${r < 5 ? 'Shop rank '+r+' — next: '+PR.RANK_TEXT[r+1].toLowerCase()+' to unlock '+stars(r+1)+' items.' : 'Shop rank 5 — everything is unlocked.'}</span></div>`; };
function petGrid(grid){
  const cur = PR.S.pet; grid.innerHTML = '';
  const none = el('button', { class:'item-card none' + (cur ? '' : ' sel'), type:'button' }, `<span class="none-x">✕</span><span class="nm">ひとりで<small>No companion</small></span>`);
  none.onclick = () => { PR.setPet(null); JV.game.refreshPet(); sfx.unequip(); render(); }; grid.appendChild(none);
  JV.game.PETS.forEach(p => {
    if (!PR.S.pets[p.id]) { grid.appendChild(el('div', { class:'item-card locked' }, `<span class="none-x">？</span><span class="nm">？？？<small>Not met yet</small></span>`)); return; }
    const k = JV.game.petLook(p.id), b = el('button', { class:`item-card owned r${k.stage+1}${cur === p.id ? ' sel' : ''}`, type:'button' });
    b.appendChild(thumb({ kind:'char', id:k.char, def:CH.byId[k.char] }));
    b.insertAdjacentHTML('beforeend', `<span class="nm">${p.jp[k.stage-1]}<small>${p.en[k.stage-1]}</small></span>${stars(k.stage)}<span class="foot">${cur === p.id ? '<span class="tag on">いっしょ</span>' : '<span class="tag own">✓</span>'}</span>`);
    b.onclick = () => { PR.setPet(p.id); JV.game.refreshPet(); sfx.equip(); setHero('cheer'); render(); }; grid.appendChild(b); });
  paginate(grid);
}
function petDetail(box){
  const id = PR.S.pet, met = Object.keys(PR.S.pets).length;
  if (!id) { box.innerHTML = `<div class="d-empty"><p class="d-name">おとも <small>Companions · ${met} / ${JV.game.PETS.length} met</small></p><p class="hint">Companions are met on the road — watch for mysterious travelers between levels. They follow you, grow as you answer, and each one helps in its own way: bumping words back up, mending hearts, finding koban.</p></div>`; return; }
  const p = JV.game.PETS.find(x => x.id === id), st = PR.petStage(id), xp = Math.floor(PR.S.pets[id].xp||0), need = [60,200][st-1];
  box.innerHTML = `<div class="d-head r${st+1}"><p class="d-name">${p.jp[st-1]} <small>${p.en[st-1]}</small></p><p class="d-rar">${stars(st)} <span>Stage ${st} of 3</span></p></div>
    <p class="d-desc">Traveling with you. Gains 1 bond for each first-try answer and 10 whenever a verb form reaches a new mastery rank.</p><p class="d-perk">✦ ${escHTML(p.skill.text)}</p>
    ${st < 3 ? `<div class="feat"><span>Grows into <b>${p.jp[st]}</b> ${p.en[st]}</span><div class="bar"><i style="width:${Math.min(100, Math.round(xp/need*100))}%"></i></div><small>${xp} / ${need} bond</small></div>` : '<div class="feat"><span>✨ Fully grown — a true guardian.</span></div>'}`;
}
function select(e){
  sel = { kind:e.kind, id:e.id }; armed = null; refreshHero(); const d = e.def; if (cmpOn) ps.burst(LX, LY - 44, 14, { cols:['#ffffff','#fff3a8','#ffd24a'], s0:40, s1:150, ttl:0.6, shape:'star' });
  if (e.kind === 'item' && d.slot === 'hand') setHero('slash'); else setHero(e.kind === 'char' ? 'appear' : 'wave');
  if (tab === 'shop' && !PR.owns(e.kind, e.id)) { const can = PR.reqOK(d) && PR.coins() >= IT.priceOf(d); say(can ? 'look' : 'poor'); if (can && !KP.job) keeperReact('wave'); }
  sfx.equip(); renderGrid(); renderDetail();
}
function renderDetail(){
  const box = $('.detail', root); if (!box) return; if (cat === 'pet') return petDetail(box); const d = defOf(sel);
  if (!d) { const c = curChar(); box.innerHTML = `<div class="d-empty"><p class="d-name">${escHTML(c.name.jp)} <small>${escHTML(c.name.en)}</small></p>${tab === 'shop' ? shopIntro() : levelHTML(c.id) + '<p class="hint">Pick a character or an item you own to wear it. Each character remembers their own outfit.</p>' + nextFriend()}</div>`; glowWire(box); return; }
  const kind = sel.kind, owned = PR.owns(kind, sel.id), feat = kind === 'char' ? PR.featProgress(d) : null, rar = PR.RARITY[d.rarity];
  const fit = kind === 'char' || IT.compatible(d, curChar()), inUse = kind === 'char' ? PR.char() === sel.id : PR.equipped(d.slot) === sel.id;
  let actions = '';
  if (owned) actions = kind === 'char' ? (inUse ? `<span class="tag on big">${bi('つかってるよ','In use')}</span>` : `<button class="btn gold big" data-act="use">${bi('えらぶ','Choose')}</button>`)
      : !fit ? '' : inUse ? `<button class="btn secondary big" data-act="off">${bi('はずす','Take off')}</button>` : `<button class="btn gold big" data-act="use">${bi('つける','Wear')}</button>`;
  else if (kind === 'item' && !PR.reqOK(d)) { const q = PR.reqProgress(d); actions = `<div class="feat req"><span>🔒 ${bi('まだ かえません','Locked')} — ${escHTML(d.req.text)}</span><div class="bar"><i style="width:${Math.round(q.have/q.need*100)}%"></i></div><small>${fmt(q.have)} / ${fmt(q.need)} · then ${fmt(IT.priceOf(d))} 小判</small></div>`; }
  else if (d.price) { const pr = kind === 'item' ? IT.priceOf(d) : d.price, short = pr - PR.coins();
    actions = short > 0 ? `<button class="btn big" disabled><i class="koban"></i>${fmt(pr)}</button><span class="hint need">あと <b>${fmt(short)}</b> 小判 · ${fmt(short)} more to go</span>`
      : armed === sel.id ? `<button class="btn gold big confirm" data-act="buy"><i class="koban"></i>${fmt(pr)} ${bi('かう！','Confirm')}</button><button class="btn secondary" data-act="cancel">やめる</button>`
      : `<button class="btn gold big" data-act="arm"><i class="koban"></i>${fmt(pr)} ${bi('かう','Buy')}</button>`; }
  const slots = kind === 'char' ? IT.SLOTS.filter(s => d.slots[s]).map(s => `<i title="${IT.SLOT_INFO[s].en}">${IT.SLOT_INFO[s].jp}</i>`).join('') : '';
  const plain = tab === 'shop', perk = kind === 'item' && (d.slot === 'hand' || d.perk) ? IT.perkText(d) : '';
  box.innerHTML = `<div class="d-head r${plain ? 1 : d.rarity}"><p class="d-name">${escHTML(d.name.jp)} <small>${escHTML(d.name.en)}</small></p>${plain ? '' : `<p class="d-rar">${stars(d.rarity)} <span>${rar.jp} · ${rar.en}</span></p>`}</div>
    <p class="d-desc">${escHTML(d.blurb || d.desc || '')}</p>${perk ? `<p class="d-perk">✦ ${escHTML(perk)}</p>` : kind === 'item' && d.slot === 'hand' ? (d.luxury ? '<p class="d-perk plain">A masterpiece for the eyes — pure luxury, no talent.</p>' : '<p class="d-perk plain">A plain, honest weapon — no special talent.</p>') : ''}
    ${kind === 'char' ? `<p class="d-slots"><span>Can wear:</span> ${slots}</p>${owned ? levelHTML(sel.id) : ''}` : (!fit ? `<p class="d-warn">${escHTML(curChar().name.short || curChar().name.en)} can't wear this — it is shown on a samurai. Choose another friend to use it.</p>` : '')}
    ${feat && !owned ? `<div class="feat"><span>🏅 ${d.price ? 'Or earn it free' : 'How to meet them'}: ${escHTML(d.unlock.text)}</span><div class="bar"><i style="width:${Math.round(feat.have/feat.need*100)}%"></i></div><small>${fmt(feat.have)} / ${fmt(feat.need)}</small></div>` : ''}
    <div class="d-actions">${actions}</div>`;
  $$('[data-act]', box).forEach(b => b.onclick = () => act(b.dataset.act)); glowWire(box);
}
function glowWire(box){ $$('[data-glow]', box).forEach(b => b.onclick = () => { PR.setGlow(b.dataset.glow, b.dataset.cid); sfx.equip(); refreshHero(); setHero('cheer'); renderDetail(); }); }
function rumor(){ const h = CH.byId.hayate; if (!h || PR.ownsChar('hayate')) return ''; const q = PR.featProgress(h); return `<div class="feat"><span>🌑 うわさ · A rumor: a legendary shadow ninja joins whoever defeats ${q.need} bosses.</span><div class="bar"><i style="width:${Math.round(q.have/q.need*100)}%"></i></div><small>${q.have} / ${q.need} bosses</small></div>`; }
function nextFriend(){ const nx = PR.nextChar(), have = PR.charsOwned(), all = CH.list.length; return rumor() + `<div class="feat"><span>キャラクター ${have} / ${all} · ${nx ? 'Beat Level 10 to unlock your next character: <b>'+stars(nx.rarity)+' ？？？</b>' : 'Every character has joined you!'}</span><div class="bar"><i style="width:${Math.round(have/all*100)}%"></i></div><small>Each victory also drops one weapon and one other piece of gear.</small></div>`; }
function act(a){
  const d = defOf(sel); if (!d) return;
  if (a === 'arm') { armed = sel.id; renderDetail(); return; }
  if (a === 'cancel') { armed = null; renderDetail(); return; }
  if (a === 'buy') { const before = PR.coins(), r = PR.buy(sel.kind, sel.id); armed = null;
    if (!r.ok) { sfx.deny(); say('poor'); renderDetail(); return; }
    sfx.purchase(); setTimeout(() => sfx.unlock(d.rarity), 350); keeperReact('bow'); say('thanks'); setHero('cheer');
    if (sel.kind === 'char') PR.setChar(sel.id); else if (IT.compatible(d, curChar())) PR.equip(d.slot, sel.id);
    thumbs.clear(); const w = cv.width; ps.confetti(w*0.3, cv.height-60, 30 + d.rarity*10); refreshHero(); render(); tickCoins(before, PR.coins()); reveal(d, giftCheck()); return; }
  if (a === 'use') { if (sel.kind === 'char') { PR.setChar(sel.id); thumbs.clear(); } else PR.equip(d.slot, sel.id); sfx.equip(); setHero('cheer'); refreshHero(); render(); return; }
  if (a === 'off') { PR.equip(d.slot, null); sfx.unequip(); sel = null; refreshHero(); render(); }
}
function celebrate(d){ const b = el('div', { class:`got r${d.rarity}` }, `<small>${d.rarity >= 4 ? 'すごい！' : 'やったね！'} New!</small><b>${escHTML(d.name.jp)}</b><span>${escHTML(d.name.en)}</span>`); $('.hub-scene', root).appendChild(b); setTimeout(() => b.remove(), 2600); }

function recordsHTML(){
  const S = PR.S.stats, done = PR.ACHIEVEMENTS.filter(a => PR.achDone(a.id)).length, tiers = [0,0,0,0];
  JV.VERBS.forEach(v => ['dict','masu','te'].forEach(f => tiers[PR.masteryTier(v, f)]++)); const forms = JV.VERBS.length*3;
  const stat = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  return `<div class="rec-stats">${stat(fmt(S.correct),'ことば Words answered')}${stat('×'+fmt(S.bestCombo),'Best combo')}${stat(fmt(S.bestScore),'Best score')}${stat(fmt(PR.S.lifetime),'小判 earned, all time')}${stat(PR.charsOwned()+' / '+CH.list.length,'キャラクター Characters')}${stat(PR.ownedCount()+' / '+PR.totalCount(),'Items collected')}${stat(fmt(S.wins),'Victories')}${stat(PR.mastered()+' / '+JV.VERBS.length,'Verbs mastered')}</div>
    <div class="mastery-bar" title="Mastery of every verb form"><i class="t3" style="flex:${tiers[3]}"></i><i class="t2" style="flex:${tiers[2]}"></i><i class="t1" style="flex:${tiers[1]}"></i><i class="t0" style="flex:${tiers[0]}"></i></div>
    <p class="hint">Mastery across ${forms} verb forms — <b class="c3">${tiers[3]} gold</b> · <b class="c2">${tiers[2]} silver</b> · <b class="c1">${tiers[1]} bronze</b> · ${tiers[0]} to learn. Answer a form correctly on the first try to raise it (3 → bronze, 7 → silver, 12 → gold).</p>
    <h4 class="rec-h">${bi('じっせき','Achievements')} <small>${done} / ${PR.ACHIEVEMENTS.length}</small></h4>
    <div class="ach-row" id="achRow"></div><div class="pg-dots" id="achDots"></div>`;
}
function render(){
  root.innerHTML = `<div class="hub-bar"><button class="btn secondary" id="hubBack">← ${bi('もどる','Back')}</button>
      <div class="hub-tabs">${[['shop','おみせ','Shop'],['wardrobe','キャラクター','Character'],['records','じっせき','Records']].map(([id,jp,en]) => `<button class="hub-tab ${tab===id?'on':''}" data-tab="${id}">${bi(jp,en)}</button>`).join('')}</div>${JV.game.coinPill()}</div>
    <div class="hub-scene ${tab}"${tab === 'shop' ? ` style="background-image:url(assets/scenes/shop-${shopNight() ? 'night' : 'day'}.jpg)"` : ''}>${tab === 'shop' ? `<canvas class="pixel keeper"></canvas><img class="shop-front" alt="" src="assets/scenes/shop-${shopNight() ? 'night' : 'day'}-front.png">` : ''}<canvas class="pixel hero"></canvas>${tab === 'shop' ? '<span class="cmp-tag b hidden">いま <small>Now</small></span><span class="cmp-tag a hidden">しちゃく <small>Trying on</small></span><button class="cmp-btn hidden" type="button"></button>' : ''}<div class="speech"></div><div class="scene-name">${tab === 'shop' ? 'よろずや <small>The General Store</small>' : tab === 'wardrobe' ? 'きがえのま <small>Dressing Room</small>' : 'きろく <small>Your Journey So Far</small>'}</div></div>
    ${tab === 'records' ? `<div class="hub-body records">${recordsHTML()}</div>` : `<div class="hub-body"><div class="cat-col"><div class="cat-tabs">${CATS.filter(c => tab !== 'shop' || !HIDE_IN_SHOP.includes(c[0])).map(([id,jp,en]) => `<button class="cat-tab ${cat===id?'on':''}" data-cat="${id}">${bi(jp,en)}</button>`).join('')}</div>
        ${tab === 'shop' ? '<div class="shop-goal" id="shopGoal"></div>' : '<p class="hint found-line" id="foundLine"></p>'}<div class="cat-grid"></div><div class="pg-dots"></div></div><aside class="detail"></aside></div>`}`;
  cv = $('canvas.hero', root); cx = cv.getContext('2d'); kcv = $('canvas.keeper', root); kcx = kcv ? kcv.getContext('2d') : null; fitKey = '';
  $('#hubBack').onclick = SH.close;
  $$('[data-tab]', root).forEach(b => b.onclick = () => { SH.open(b.dataset.tab); sfx.tab(); });
  $$('[data-cat]', root).forEach(b => b.onclick = () => { cat = b.dataset.cat; page = 0; sel = null; armed = null; refreshHero(); sfx.tab(); render(); });
  tagKey = ''; btnKey = ''; if (tab === 'records') { renderAch(); return; }
  renderGrid(); renderDetail();
}
SH.open = t => {
  const first = !root.isConnected || root.classList.contains('hidden'); tab = t || 'shop'; page = 0; achPage = -1; sel = null; armed = null; if (tab === 'shop' && HIDE_IN_SHOP.includes(cat)) cat = 'head';
  if (!merchant) merchant = new R.Sprite('tanuki', { head:'kasa', top:'happi' });
  JV.game.enterHub(); refreshHero(); thumbs.clear(); render(); setHero('wave');
  AU.context(tab === 'shop' ? 'shop' : 'adventure'); AU.ambience(tab === 'shop');
  if (tab === 'shop') keeperReact('wave');
  setTimeout(() => say(tab === 'shop' ? 'hello' : tab === 'wardrobe' ? 'room' : 'records'), 250);
  if (!raf) raf = requestAnimationFrame(frame);
  if (first) root.scrollIntoView({ block:'nearest' });
};
SH.cheer = () => setHero('cheer');
SH._keeper = KP;   // dev / test hook
SH.close = () => { cancelAnimationFrame(raf); raf = 0; ps.clear(); JV.game.leaveHub(); };
SH.init = () => { root = $('#hub');
  const live = () => root && !root.classList.contains('hidden') && tab === 'records';
  document.addEventListener('keydown', e => { if (!live() || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowLeft') { e.preventDefault(); achTurn(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); achTurn(1); } });
  window.addEventListener('resize', () => { if (live()) renderAch(); });
  JV.bus.on('loadout:changed', () => { if (root && !root.classList.contains('hidden') && hero) { hero.glow = PR.glowOf(hero.charId); } }); JV.bus.on('coins:changed', () => { if (root && !root.classList.contains('hidden') && tab !== 'records') { renderGrid(); renderDetail(); } }); };
})();
