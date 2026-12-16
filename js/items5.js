/* ことばの旅人 2.0 — the festival collection: twenty-three new things on the shop shelves
   (8 uncommon, 7 rare, 5 epic, 3 legendary), each with a little life of its own, plus four new auras.
   Shop pieces are sold for koban (rank 1–3 so the price is the real gate); the three legendaries carry a
   talent like the other legendaries. The auras are victory loot, boss prizes and stamp-card gifts. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, sin = Math.sin, cos = Math.cos;
const IT = JV.items, { held, add, rep } = IT._h, WH = C.white, W = C.wood, G = C.gold, INK = hex('#2a1f38');
const sell = (slot, id, rarity, price, rank, jp, en, desc, extra) => { const it = add(slot, id, rarity, price, jp, en, desc, Object.assign({ shop:true, rank, fest:true }, extra));
  if (IT.SHOP && IT.SHOP[slot] && !IT.SHOP[slot].includes(id)) IT.SHOP[slot].push(id); return it; };
const T = (jp, en, coins, fx, extra) => Object.assign({ every:3, jp, en, coins, fx }, extra || {});
const fr = (P, n, sp=6) => Math.floor(P.t*sp) % n;
const GOLD = ramp(['#fff6c0','#ffd24a','#c8901c','#7a5210']), LAQ = ramp(['#4a4458','#2a2630','#18161e','#0c0b10']);

/* ======================================================================
   HEAD
   ====================================================================== */
/* a glass goldfish bowl worn as a hat; the fish does laps and blows bubbles */
sell('head', 'kingyobachi', 2, 3200, 1, 'きんぎょばちのぼうし', 'Goldfish-Bowl Hat', 'A summer-festival goldfish who refused to go home in a bag. Now it lives on your head and judges your answers.',
  { draw(g, a, P){ const hw = (a.w>>1)+3, x = a.x, y = a.y, GL = ramp(['#f4fdff','#cdeefa','#9fd2ea','#6a9ab8']);
    g.part(() => { g.dome(x-hw, y-13, hw*2, 16, GL); g.rect(x-hw+1, y-5, hw*2-2, 7, hex('#7cc4f0')); g.hl(x-hw+1, y-5, hw*2-2, hex('#bfe9ff')); g.rect(x-hw, y+2, hw*2, 2, hex('#d6f0ff')); });
    const span = hw-5, fx = Math.round(x + sin(P.t*1.8)*span), dir = cos(P.t*1.8) > 0 ? 1 : -1, fy = y-3 + Math.round(sin(P.t*5));
    g.stamp(fx-3, fy-1, dir > 0 ? ['o.oo..','.oooOo','o.oo..'] : ['..oo.o','oOooo.','..oo.o'], { o:hex('#ff6a2a'), O:INK });
    const by = y-6 - (fr(P, 8, 7)); if (by > y-12) g.p(fx + dir*3, by, WH);
    g.vl(x-hw+2, y-10, 4, WH); g.p(x-hw+3, y-11, WH); } });
/* a red oni mask worn festival-style on the side of the head; it blinks */
sell('head', 'oninomen', 2, 2600, 1, 'おにのおめん', 'Oni Festival Mask', 'The red demon from the Setsubun bean-throwing. Worn at a jaunty angle, it scares off bad luck and wrong answers.',
  { draw(g, a, P){ const blink = fr(P, 40, 8) === 0;
    g.part(() => g.stamp(a.x+(a.w>>1)-8, a.y-7, ['.h.......h.','.hh.....hh.','..h.....h..','rrrrrrrrrrr','rbbrrrrrbbr', blink ? 'rrrrrrrrrrr' : 'rYkrrrrrkYr', 'rrrrrnrrrrr','rrwkkkkkwrr','.rrkkkkkrr.','..rrrrrrr..','....rrr....'],
      { h:hex('#f3ecd0'), r:hex('#d83f2c'), b:hex('#3a1a1a'), Y:hex('#ffd24a'), k:INK, n:hex('#a82a20'), w:WH })); } });
/* a paper lantern worn as a helmet: its light breathes */
sell('head', 'chochinkabuto', 3, 12000, 2, 'ちょうちんかぶと', 'Paper-Lantern Helm', 'A festival lantern with a candle that never goes out, reinforced for adventuring. It glows brighter as night falls.',
  { aura:'glow', draw(g, a, P){ const hw = (a.w>>1)+3, x = a.x, y = a.y, k = (sin(P.t*3) + sin(P.t*7.3)*0.5 + 1.5)/3,
      L = ramp(k > 0.66 ? ['#fffbea','#fff0b8','#f7c870','#c8843a'] : k > 0.33 ? ['#fff6d8','#ffe6a8','#f2b860','#b87430'] : ['#fff0c8','#f8d890','#e8a850','#a86428']);
    g.part(() => { g.ovalS(x-hw, y-12, hw*2, 15, L); for (let j=0;j<4;j++) g.hl(x-hw+2, y-9+j*3, hw*2-4, L.d);
      g.rect(x-4, y-15, 8, 3, LAQ.b); g.hl(x-4, y-15, 8, LAQ.l); g.rect(x-hw+1, y+2, hw*2-2, 2, LAQ.b); g.oval(x-3, y-8, 6, 6, hex('#d83f2c')); g.p(x-1, y-6, hex('#ffd24a')); }); } });
/* a white fox mask with eyes of blue fire, and a wisp of foxfire that keeps it company */
sell('head', 'kitsunebi_men', 3, 15000, 2, 'きつねびのめん', 'Foxfire Mask', 'Carved for the fox wedding procession. Its eyes burn with cold blue fire, and one little flame always tags along.',
  { aura:'foxfire', draw(g, a, P){ const f = fr(P, 3, 9), E = [hex('#4fb6ff'), hex('#b8f0ff'), hex('#7fd8ff')][f], x0 = a.x+(a.w>>1)-8, y0 = a.y-6;
    g.part(() => g.stamp(x0, y0, ['w.......w','ww.....ww','wrw...wrw','wwwwwwwww','wEwwwwwEw','wwrwwwrww','.wwwkwww.','..wrwrw..','...www...'], { w:hex('#fffaf0'), r:hex('#c8372f'), k:INK, E }));
    const fx = x0+11+Math.round(sin(P.t*2.2)*2), fy = y0-6+Math.round(sin(P.t*3.1)*2), fl = fr(P, 2, 10);
    g.stamp(fx-2, fy-3, fl ? ['..c..','.cBc.','cBWBc','.cBc.'] : ['.c...','..cc.','cBWBc','.cBc.'], { c:hex('#4fb6ff'), B:hex('#7fd8ff'), W:hex('#e0ffff') }); } });
/* black lacquer helm mended with gold: the seams glint as light runs along them */
sell('head', 'kintsugi_kabuto', 4, 32000, 3, 'きんつぎのかぶと', 'Kintsugi Helm', 'An old war-helm that was broken once and mended with gold. The cracks are the most beautiful part.',
  { sheen:true, draw(g, a, P){ const hw = (a.w>>1)+3, x = a.x, y = a.y;
    g.part(() => { [x-hw-4, x+hw-3].forEach(fx => { g.rrectS(fx, y+4, 7, 10, 2, LAQ); g.hl(fx+1, y+8, 5, GOLD.b); }); });
    g.part(() => { g.dome(x-hw, y-4, hw*2, 10, LAQ); g.rect(x-hw, y+5, hw*2, 3, LAQ.k); g.hl(x-hw, y+5, hw*2, GOLD.d); });
    const seams = [[x-hw+3, y-2, x-3, y+1], [x-3, y+1, x-1, y+5], [x+2, y-3, x+hw-3, y+2], [x+hw-3, y+2, x+hw-5, y+6]], k = fr(P, 24, 10);
    seams.forEach(([x0,y0,x1,y1], i) => { g.line(x0, y0, x1, y1, GOLD.b); if ((k + i*6) % 24 < 3) g.p(Math.round(x0 + (x1-x0)*((k%3)/3)), Math.round(y0 + (y1-y0)*((k%3)/3)), WH); });
    g.part(() => g.stamp(x-8, y-12, ['GG.............','.GG............','..GGG..........','...GGGGG.......','.....GGGGGGGGG.','........GGGGG..'], { G:GOLD.b }));
    R.sheen(g, x-9, y-13, 18, 8, P.t, GOLD); } });

/* ======================================================================
   TOP  (outfits are drawn by the rig from colors and a fabric pattern)
   ====================================================================== */
const fireworks = (x, y) => { const cx = (Math.floor(x/9))*9 + 4 + ((Math.floor(y/9))&1)*4, cy = Math.floor(y/9)*9 + 4, dx = x - cx, dy = y - cy;
  return (dx === 0 && Math.abs(dy) === 3) || (dy === 0 && Math.abs(dx) === 3) || (Math.abs(dx) === 2 && Math.abs(dy) === 2) || (dx === 0 && dy === 0); };
const bolts = (x, y) => { const xx = x % 11, yy = y % 12, path = [5,5,4,4,3,6,6,5,5,4,4,3]; return xx === path[yy] || (yy === 4 && xx >= 3 && xx <= 6); };
const kintsugi = (x, y) => (((x*5 + Math.floor(y/2)*3) % 13) === 0) || (((x + y*2) % 11) === 0 && (y % 3) !== 0);
const milkyway = (x, y) => { const band = Math.abs(((x + y) % 26) - 13) < 3; return band ? ((x*7 + y*5) % 3 === 0) : ((x*7 + y*13) % 29 === 0); };
sell('top', 'hanabi_yukata', 2, 3800, 1, 'はなびのゆかた', 'Fireworks Yukata', 'Navy cotton printed with bursting fireworks, for the summer night the whole town looks up.',
  { outfit:{ body:'#1c2a5a', collar:'#ffffff', sleeve:'#1c2a5a', belt:'#e8b236', wide:true, pattern:{ fn:fireworks, col:'#ff9ad0' } } });
sell('top', 'koiuroko', 3, 14000, 2, 'こいのうろこのはおり', 'Koi-Scale Haori', 'Scarlet and gold like a carp leaping the waterfall. The scales shimmer every time you move.',
  { outfit:{ body:'#e2572a', collar:'#ffffff', sleeve:'#e2572a', belt:'#1c2a5a', wide:true, sheen:true, pattern:{ fn:'scales', col:'#ffc07a' } } });
sell('top', 'raiun_jinbaori', 3, 17000, 2, 'らいうんのじんばおり', 'Thundercloud Jinbaori', 'A general’s battle surcoat in storm-violet, embroidered with golden lightning. It crackles faintly in dry weather.',
  { aura:'spark', outfit:{ body:'#3a2a5a', collar:'#ffd24a', sleeve:'#2a1f40', belt:'#ffd24a', shoulder:'#4a3a70', pattern:{ fn:bolts, col:'#fff06a' } } });
sell('top', 'kintsugi_yoroi', 4, 48000, 3, 'きんつぎのよろい', 'Kintsugi Armor', 'Black lacquer armor that has survived a hundred battles, every crack mended in gold. Stronger where it was broken.',
  { outfit:{ kind:'armor', body:'#2a2630', trim:'#ffd24a', sleeve:'#1a1820', shoulder:'#3a3440', belt:'#ffd24a', skirt:'#2a2630', sheen:true, pattern:{ fn:kintsugi, col:'#ffd24a' } } });
sell('top', 'ginga_kariginu', 5, 200000, 3, 'ぎんがのかりぎぬ', 'Milky Way Robe', 'A court robe woven on the night of Tanabata, when the river of stars is brightest. The stars drift across it as you walk.',
  { aura:'ginga', outfit:{ body:'#141a46', collar:'#e8e0ff', sleeve:'#141a46', belt:'#c9a6ff', wide:true, sheen:true, pattern:{ fn:milkyway, col:'#fff3c8' } },
    perk:T('あまのがわ', 'River of Stars', 10, 'aurora', { slow:2 }) });

/* ======================================================================
   LEGS
   ====================================================================== */
sell('legs', 'yukiboots', 2, 2400, 1, 'ゆきぐつ', 'Snow-Monkey Boots', 'Fluffy white boots from the hot-spring monkeys of the north. Warm toes, silent steps.',
  { legwear:{ leg:'#8a5a3a', shoe:{ style:'boot', ramp:'#f6f4ee' } }, shoesOnly:true });
sell('legs', 'tengugeta', 3, 9500, 2, 'てんぐのいっぽんば', 'Tengu One-Tooth Geta', 'Tall single-tooth sandals of the mountain tengu. Wear them long enough and you will learn to balance on a single word.',
  { legwear:{ leg:'#e8e0cc', shoe:{ style:'geta', ramp:'#9a2a20' } }, shoesOnly:true });
sell('legs', 'tsukiyo_hakama', 4, 38000, 3, 'つきよのはかま', 'Moonlit Hakama', 'Hakama the color of a midnight sky, with little clouds for shoes. You walk a finger-width above the ground, quietly.',
  { aura:'sparkle', legwear:{ hakama:'#1a2050', leg:'#1a2050', shoe:{ style:'cloud' } } });

/* ======================================================================
   HAND
   ====================================================================== */
/* a staff with a glass wind-bell and a paper wish that swing in the breeze */
const FURIN_L = ['..s...','.ggg..','gGGGg.','gGcGg.','ggggg.','..r...','..p...','..p...','..P...'];
const furinRows = o => ['..bbbbbb.'].concat(FURIN_L.map(l => (o > 0 ? '.' + l.slice(0, 5) : o < 0 ? l.slice(1) + '.' : l) + '.b.'), rep('.......b.', 9), rep('.......d.', 5));
sell('hand', 'furinjou', 2, 4200, 1, 'ふうりんのつえ', 'Wind-Bell Staff', 'A walking staff hung with a glass wind-bell. Chirin, chirin — it rings out a little cool breeze on the hottest day.',
  { draw: held(P => furinRows(Math.round(sin(P.t*2.6)*1.2)), { b:W.b, d:W.d, s:hex('#c8c8d8'), g:hex('#bfe9ff'), G:hex('#e8fbff'), c:hex('#e8384a'), r:hex('#e8384a'), p:hex('#fff3a8'), P:hex('#ffd24a') }, 7, 22, { up:true, swing:0.5 }) });
/* a bamboo flute; little notes float off the end */
const fluteRows = ['.n.'].concat(rep('bBb', 3), ['nnn','bBb','bkb','bBb','bkb','bBb','nnn','bBb','bkb','bBb','bkb','bBb','nnn'], rep('bBb', 4), ['nnn']);
sell('hand', 'shakuhachi', 2, 3000, 1, 'しゃくはち', 'Bamboo Flute', 'A shakuhachi cut from mountain bamboo. Its breathy song makes even a wrong answer sound thoughtful.',
  { draw(g, hand, ang, P){ held(fluteRows, { n:hex('#8a6a3a'), b:hex('#c9a25a'), B:hex('#e8c97a'), k:hex('#3a2a1a') }, 1, 19)(g, hand, ang, P);
    const k = (P.t*0.9) % 1, d = 20 + k*10, side = sin(P.t*5)*3, nx = Math.round(hand.x + sin(ang)*d + cos(ang)*side), ny = Math.round(hand.y - cos(ang)*d + sin(ang)*side - k*6);
    if (k < 0.85) g.stamp(nx-1, ny-3, ['.nn','.n.','.n.','nn.','nn.'], { n:hex(fr(P, 2, 2) ? '#fff3a8' : '#bfe9ff') }); } });
/* a red-and-white bull's-eye umbrella whose ribs turn as it spins */
const janomeRows = f => { const x = f ? 'r' : 'x', y = f ? 'x' : 'r';
  return ['........RRRRR........', '.....RRR'+x+'rrr'+y+'RRR.....', '...RR'+y+'rrrrrrrrr'+x+'RR...', '..R'+x+'rrrwwwwwwwrrr'+y+'R..', '.Rr'+y+'rwwwcccccwwwr'+x+'rR.', 'R'+x+'rrwwwcccccccwwwrr'+y+'R', 'kkkkkkkkkkkkkkkkkkkkk',
    '..........h..........'].concat(rep('..........h..........', 13), rep('..........d..........', 4)); };
sell('hand', 'janome', 3, 11000, 2, 'じゃのめがさ', 'Bull’s-Eye Parasol', 'A janome umbrella, red with a white ring like a snake’s eye. Twirl it and the rain decides to go somewhere else.',
  { draw: held(P => janomeRows(fr(P, 2, 5)), { R:hex('#a81c26'), r:hex('#d8303a'), x:hex('#7a1018'), w:hex('#fff6ea'), c:hex('#d8303a'), k:hex('#5a1018'), h:W.b, d:W.d }, 10, 24, { up:true, swing:0.55 }) });
/* a crescent-moon bow with a string of starlight */
const bowRows = (() => { const n = 25, out = []; for (let j=0;j<n;j++){ const bulge = Math.round(5*sin(Math.PI*j/(n-1))), row = Array(10).fill('.');
  const c = 5-bulge; row[c] = (j < 2 || j > n-3) ? 'Y' : 'y'; row[c+1] = j > 1 && j < n-2 ? 'Y' : '.'; if (j > 0 && j < n-1) row[7] = 's'; if (j >= 11 && j <= 13) { row[c] = 'g'; row[c+1] = 'g'; }
  if (j === 12) { for (let k = c+2; k < 10; k++) row[k] = k === 9 ? 'A' : 'a'; } out.push(row.join('')); } return out; })();
sell('hand', 'tsukiyumi', 4, 55000, 3, 'つきのゆみ', 'Crescent-Moon Bow', 'A bow bent from the new moon’s crescent, strung with a thread of starlight. Its arrows always find the right answer.',
  { aura:'sparkle', draw(g, hand, ang, P){ held(bowRows, { y:hex('#fff3a8'), Y:hex('#ffd24a'), s:hex(fr(P, 2, 4) ? '#e8f4ff' : '#bfe0ff'), g:hex('#8a5a2a'), a:hex('#bfe0ff'), A:hex(fr(P, 2, 6) ? '#ffffff' : '#9fe4ff') }, 0, 12)(g, hand, ang, P);
    const k = fr(P, 12, 8); for (let i=0;i<3;i++){ const d = 4 + ((k*3 + i*7) % 20), side = 6; g.p(Math.round(hand.x + sin(ang)*d + cos(ang)*side), Math.round(hand.y - cos(ang)*d + sin(ang)*side), hex(['#ffffff','#fff3a8','#bfe0ff'][(k+i)%3])); } } });
/* a legendary blade with a tiny dragon coiled around it, forever climbing */
const dragonBlade = ['..sS...'].concat(rep('.sSSs..', 21), ['ggggggg'], rep('..kK...', 5));
sell('hand', 'ryuugatana', 5, 180000, 3, 'りゅうのたち', 'Dragon-Spirit Blade', 'A river dragon fell asleep wrapped around this sword three hundred years ago. It still climbs the blade when you answer well.',
  { aura:'sparkle', perk:T('りゅうじん', 'Dragon Spirit', 10, 'dragon', { ki:0.2 }),
    draw(g, hand, ang, P){ const f = fr(P, 4, 6); held(dragonBlade, { s:hex(['#e8f4ff','#ffffff','#d8ecff','#e8f4ff'][f]), S:hex('#8fb8e8'), g:hex('#ffd24a'), k:hex('#1c3a2a'), K:hex('#2f6a4a') }, 2, 24)(g, hand, ang, P);
      const step = P.t*5, pt = i => { const d = 2 + i*1.05, side = sin(step - i*0.55)*4; return [hand.x + sin(ang)*d + cos(ang)*side, hand.y - cos(ang)*d + sin(ang)*side]; }, N = 22;
      for (let i=0;i<N-1;i++){ const [x0,y0] = pt(i), [x1,y1] = pt(i+1); g.line(Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), hex(i % 4 === 0 ? '#ffd24a' : i % 2 ? '#2f9a5a' : '#3cc07a'), 2); }
      const [hx, hy] = pt(N-1); g.part(() => { g.rect(Math.round(hx)-1, Math.round(hy)-1, 3, 3, hex('#3cc07a')); g.p(Math.round(hx), Math.round(hy)-1, hex('#e8384a')); g.p(Math.round(hx)+2, Math.round(hy)-2, hex('#ffd24a')); g.p(Math.round(hx)-2, Math.round(hy)-2, hex('#ffd24a')); }); } });

/* ======================================================================
   BACK
   ====================================================================== */
/* a tiny festival food stall, steam and all */
sell('back', 'yatai', 2, 5200, 1, 'やたいのせなか', 'Festival-Stall Pack', 'A whole yakisoba stand folded onto your back: striped awning, noren, a bubbling pot and a lantern. Business is always open.',
  { draw(g, a, P){ const x0 = a.x-17, y0 = a.y-24, Rd = hex('#d8303a');
    g.part(() => { g.vl(x0+1, y0+4, 26, W.d); g.vl(x0+24, y0+4, 26, W.d); for (let i=0;i<28;i++) g.vl(x0-1+i, y0, 5, ((i>>2)&1) ? Rd : WH); for (let i=0;i<28;i+=4) g.p(x0+1+i, y0+5, (i>>2)&1 ? WH : Rd);
      for (let i=0;i<3;i++) { g.rect(x0+3+i*7, y0+6, 6, 7, hex('#2a3a6a')); g.p(x0+5+i*7, y0+8, WH); g.p(x0+6+i*7, y0+8, WH); }
      g.rect(x0, y0+20, 26, 6, W.b); g.hl(x0, y0+20, 26, W.l); g.ovalS(x0+8, y0+15, 10, 6, ['#b4bccc','#7a8498','#4a5468']); });
    const lk = fr(P, 2, 4); g.part(() => { g.ovalS(x0+24, y0+8, 6, 8, lk ? ['#ffd0a0','#ff8a5a','#d8303a'] : ['#ffc090','#f87a4a','#c8282a']); g.hl(x0+24, y0+8, 6, INK); g.hl(x0+24, y0+15, 6, INK); });
    for (let i=0;i<3;i++) { const k = (P.t*0.8 + i/3) % 1, sx = x0+12+Math.round(sin(P.t*3+i*2)*1.5), sy = Math.round(y0+13 - k*14); if (k < 0.9) { g.p(sx, sy, WH); if (k < 0.5) g.p(sx+1, sy, hex('#e8eef6')); } } } });
/* a Tanabata bamboo branch hung with paper wishes */
sell('back', 'tanabata', 2, 4400, 1, 'たなばたのささ', 'Tanabata Bamboo', 'A leafy bamboo branch hung with paper wishes. Every one of them says the same thing: “I want to pass the kanji test.”',
  { draw(g, a, P){ const x = a.x-6, top = a.y-38, Bm = ramp(['#9ad06a','#5aa040','#3a7a2a']), cols = ['#e8384a','#ffd24a','#4f8fe0','#ff9ad0','#ffffff'];
    g.part(() => { g.vl(x, top, 42, Bm.b); g.vl(x+1, top, 42, Bm.d); [8, 18, 28].forEach(j => g.hl(x-1, top+j, 3, Bm.d)); });
    [[2,-1],[7,1],[13,-1],[20,1],[26,-1]].forEach(([j, s], i) => { const sway = Math.round(sin(P.t*2.4 + i)*1.4); g.line(x, top+j, x+s*7, top+j-3, Bm.b); g.line(x+s*7, top+j-3, x+s*10, top+j-2, Bm.l);
      const tx = x + s*(4 + (i%2)*2) + sway, ty = top + j + 1; g.part(() => { g.rect(tx, ty, 2, 6, hex(cols[i % cols.length])); }); g.p(tx, ty-1, hex('#d8d0c0')); }); } });
/* a picture-story theater: the picture changes as the story goes on */
sell('back', 'kamishibai', 3, 16000, 2, 'かみしばい', 'Picture-Story Theater', 'The street storyteller’s wooden stage, with three pictures that change by themselves: the mountain, the sea and the moon. Free show, every day.',
  { draw(g, a, P){ const x0 = a.x-23, y0 = a.y-22, pic = Math.floor(P.t/2.2) % 3;
    g.part(() => { g.rect(x0, y0, 24, 19, W.b); g.hl(x0, y0, 24, W.l); g.rect(x0-4, y0+2, 4, 15, W.d); g.rect(x0+24, y0+2, 4, 15, W.d); g.rect(x0+8, y0+19, 8, 4, W.d); });
    const ix = x0+3, iy = y0+3, iw = 18, ih = 13;
    if (pic === 0) { g.rect(ix, iy, iw, ih, hex('#8fd0ff')); g.poly([[ix+2,iy+ih],[ix+9,iy+3],[ix+16,iy+ih]], hex('#4a8a4a')); g.poly([[ix+7,iy+5],[ix+9,iy+3],[ix+11,iy+5]], WH); g.oval(ix+13, iy+1, 4, 4, hex('#e8384a')); }
    else if (pic === 1) { g.rect(ix, iy, iw, ih, hex('#1c3a7a')); for (let i=0;i<iw;i++) g.p(ix+i, iy+6+Math.round(sin(i*0.9 + P.t*3)*1.5), WH); g.rect(ix, iy+9, iw, 4, hex('#2f62b0')); }
    else { g.rect(ix, iy, iw, ih, hex('#14123a')); g.oval(ix+10, iy+2, 6, 6, hex('#fff3a8')); g.oval(ix+12, iy+2, 5, 5, hex('#14123a')); [[3,3],[6,8],[15,10],[2,10]].forEach(([dx,dy]) => g.p(ix+dx, iy+dy, WH)); } } });
/* a golden portable shrine with a phoenix on the roof and little bells */
sell('back', 'mikoshi', 4, 60000, 3, 'おみこし', 'Portable Shrine', 'A festival mikoshi in black lacquer and gold, crowned by a phoenix. Usually it takes forty people to carry. You manage alone.',
  { aura:'sparkle', sheen:true, draw(g, a, P){ const x0 = a.x-25, y0 = a.y-26;
    g.part(() => { g.rect(x0-4, y0+24, 34, 2, W.b); g.rect(x0+2, y0+11, 22, 13, LAQ.b); g.rect(x0+2, y0+21, 22, 3, GOLD.b); g.vl(x0+2, y0+11, 13, GOLD.b); g.vl(x0+23, y0+11, 13, GOLD.b);
      g.rect(x0+9, y0+14, 8, 7, hex('#c8372f')); g.vl(x0+12, y0+14, 7, GOLD.b);
      g.poly([[x0-2,y0+12],[x0+13,y0+3],[x0+28,y0+12],[x0+24,y0+10],[x0+13,y0+5],[x0+2,y0+10]], GOLD.b); g.hl(x0-2, y0+12, 31, GOLD.d); });
    g.part(() => g.stamp(x0+9, y0-3, ['..Y.....','.YYY..Y.','YYRYYYY.','..YYYY..','...YY...','..Y..Y..'], { Y:GOLD.l, R:hex('#e8384a') }));
    [x0+1, x0+25].forEach((bx, i) => { const sw = Math.round(sin(P.t*5 + i*2)*1.2); g.line(bx, y0+12, bx+sw, y0+16, GOLD.d); g.oval(bx+sw-1, y0+16, 3, 3, GOLD.b); });
    R.sheen(g, x0-2, y0+2, 31, 23, P.t, GOLD); } });
/* the wind god's bag: a green sack whose mouth breathes out ribbons of wind */
sell('back', 'fujinbukuro', 5, 140000, 3, 'ふうじんのかぜぶくろ', 'Wind God’s Bag', 'The great wind-sack of Fūjin himself, borrowed indefinitely. Open the drawstring a little and the whole sky leans your way.',
  { aura:'kazekiri', perk:T('ふうじん', 'Wind God’s Gale', 10, 'tornado', { slow:2 }),
    draw(g, a, P){ const x = a.x-7, y = a.y-6, Bg = ramp(['#9ae0a0','#5ab070','#2f7a46','#1f5232']);
      g.part(() => { g.ovalS(x-15, y-4, 22, 20, Bg); g.rect(x-9, y-9, 10, 6, Bg.b); g.hl(x-10, y-4, 12, hex('#e8b236')); g.hl(x-10, y-3, 12, hex('#c8901c')); });
      for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const k = i/10, an = P.t*3 + r*2.1 - k*2.4, rad = 4 + k*14, px = Math.round(x-4 + cos(an)*rad*0.9 - k*4), py = Math.round(y-12 - k*16 + sin(an)*rad*0.35);
        g.rect(px, py, 2, 1, i < 4 ? WH : i < 7 ? hex('#cfeeff') : hex('#8fc8f0')); } } });

/* ======================================================================
   AURAS (particle recipes live in fx.js) — not on the shop shelves, so they come as loot
   ====================================================================== */
const aura = (id, rarity, price, jp, en, desc) => add('fx', id, rarity, price, jp, en, desc, { fx:id });
aura('yoihanabi', 4, 2600, 'よいはなび', 'Evening Fireworks', 'Tiny fireworks that bloom over your head — red, gold, blue and pink — like the last night of the summer festival.');
aura('rasen', 3, 1200, 'さくららせん', 'Sakura Spiral', 'Two ribbons of cherry petals that wind upward around you, like spring climbing a staircase.');
aura('kazekiri', 4, 2400, 'かぜきり', 'Wind Ribbons', 'Swift white ribbons of wind that circle you, tugging the odd leaf along for the ride.');
aura('sumie', 3, 1300, 'すみえ', 'Ink Brushwork', 'Drops of sumi ink swirl around you like a calligrapher’s brush mid-stroke, now and then stamped with a red seal.');
})();
