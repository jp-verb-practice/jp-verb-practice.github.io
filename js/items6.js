/* ことばの旅人 — the trophy shelf: five auras the shop sells from day one, and three pieces in every category
   (hats, outfits, legwear, weapons, back, auras, mounts) that stay locked until you have earned them.
   A locked piece carries req:{ key, n, text } — it can be bought once PR.stat(key) reaches n (see progress.js).
   The aura particle recipes live in fx.js; the mount helpers come from mounts.js (IT._mh). */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, sin = Math.sin, cos = Math.cos;
const IT = JV.items, { held, blade, add, rep } = IT._h, { quad, eye, M } = IT._mh, CX = PX.CX, GY = PX.GY;
const WH = C.white, W = C.wood, INK = hex('#2a1f38');
const GOLD = ramp(['#fff6c0','#ffd24a','#c8901c','#7a5210']);
const shelf = (slot, id) => { IT.SHOP[slot] = IT.SHOP[slot] || []; if (!IT.SHOP[slot].includes(id)) IT.SHOP[slot].push(id); };
const Q = (key, n, text) => ({ key, n, text });
/* a progress-locked shop piece */
const earn = (slot, id, rarity, price, req, jp, en, desc, extra) => { const it = add(slot, id, rarity, price, jp, en, desc, Object.assign({ shop:true, req, trophy:true }, extra)); shelf(slot, id); return it; };
const T = (jp, en, coins, fx, extra) => Object.assign({ every:3, jp, en, coins, fx }, extra || {});
const fr = (P, n, sp=6) => Math.floor(P.t*sp) % n;

/* ======================================================================
   AURAS on the shelf from the very first day (no lock)
   ====================================================================== */
const aura = (id, rarity, price, icon, jp, en, desc) => { const it = add('fx', id, rarity, price, jp, en, desc, { fx:id, shop:true, icon }); shelf('fx', id); return it; };
aura('chanoyu', 2, 1800, '🍵', 'ちゃのゆげ', 'Tea-Ceremony Steam', 'Soft curls of steam from a freshly whisked bowl of matcha, with a tea leaf or two spinning past. Very calming. Slightly grassy.');
aura('senbazuru', 2, 2600, '🕊', 'せんばづるのたび', 'Paper-Crane Flight', 'Three folded paper cranes — white, pink and blue — that circle you, flapping hard. Fold a thousand and make a wish; three will do for now.');
aura('suisei', 3, 4200, '☄', 'ちいさなすいせい', 'Pocket Comet', 'A tiny comet on a tight orbit around you, trailing ice-blue sparkle. Astronomers are furious.');
aura('tsukimi', 3, 5400, '🌕', 'つきみのよる', 'Moon-Viewing Night', 'Your own little harvest moon, a wisp of cloud sliding across it, and lucky bats fluttering out into the dark.');
aura('kane', 4, 8800, '🔔', 'かねのひびき', 'Temple-Bell Echo', 'Every so often a deep bell sounds somewhere and golden ripples spread out from your feet. Gooon.');

/* ======================================================================
   HEAD
   ====================================================================== */
/* a laurel of bamboo leaves with a gold kana tag at the front and two paper slips fluttering */
earn('head', 'hyakugo', 3, 6000, Q('correct', 150, 'Answer 150 words correctly'), 'ひゃくごのかんむり', 'Hundred-Word Laurel',
  'A ring of bamboo leaves, one for every ten words you have learned. The little gold tag says あ, because everyone starts there.',
  { draw(g, a, P){ const hw = (a.w>>1)+2, x = a.x, y = a.y+2, L = ramp(['#c8f08a','#7fc04a','#4f8a32','#2f5a22']);
    g.part(() => { g.hl(x-hw, y+2, hw*2, L.k); for (let i = -hw; i < hw-1; i += 3) { const up = Math.abs(i) > hw-4 ? 1 : 0; g.stamp(x+i, y-1+up, ['.l','lL','L.'], { l:L.l, L:L.b }); } });
    [-1, 1].forEach(s => { const sw = Math.round(sin(P.t*3 + s)*1.3); g.part(() => { g.vl(x+s*(hw+1)+sw, y+3, 6, hex('#fff8e8')); g.p(x+s*(hw+1)+sw, y+3, hex('#d8303a')); }); });
    g.part(() => { g.rect(x-2, y-4, 5, 6, GOLD.b); g.hl(x-2, y-4, 5, GOLD.l); g.stamp(x-1, y-3, ['.k.','kkk','.kk'], { k:INK }); });
    if (fr(P, 16, 6) === 0) g.p(x+2, y-5, WH); } });
/* an iron helm crowned with the horns of the oni you have beaten; the horn tips glow ember-red */
earn('head', 'onigoroshi', 4, 24000, Q('bossWins', 5, 'Defeat 5 bosses'), 'おにごろしのかぶと', 'Oni-Slayer Helm',
  'An iron war-helm wearing two trophy horns from the oni you have beaten. They still grumble when you get an answer right.',
  { draw(g, a, P){ const hw = (a.w>>1)+3, x = a.x, y = a.y, IR = ramp(['#8a90a8','#4a5068','#2a2e40','#161824']), HN = ramp(['#fff0d8','#e8c8a0','#b8906a','#7a5a40']), glow = (sin(P.t*3)+1)/2;
    g.part(() => { [x-hw-4, x+hw-3].forEach(fx => { g.rrectS(fx, y+4, 7, 10, 2, IR); g.hl(fx+1, y+7, 5, hex('#c8372f')); g.hl(fx+1, y+10, 5, hex('#c8372f')); }); });
    g.part(() => { g.dome(x-hw, y-4, hw*2, 10, IR); g.rect(x-hw, y+5, hw*2, 3, IR.k); g.hl(x-hw, y+5, hw*2, hex('#c8372f')); g.rect(x-2, y, 4, 4, hex('#ffd24a')); g.p(x-1, y, WH); });
    [-1, 1].forEach(s => g.part(() => { const bx = x + s*(hw-4); g.line(bx, y-3, bx + s*3, y-9, HN.b, 3); g.line(bx + s*3, y-9, bx + s*2, y-15, HN.b, 2); g.line(bx + s*2, y-15, bx, y-18, HN.l);
      g.p(bx, y-18, hex(glow > 0.5 ? '#ff6a3a' : '#d8303a')); g.p(bx + s, y-17, hex(glow > 0.7 ? '#ffd24a' : '#ff6a3a')); }));
    if (glow > 0.92) { g.p(x-hw+3, y-20, hex('#ffd24a')); g.p(x+hw-3, y-21, hex('#ff8a3a')); } } });
/* a golden crown with three gems, a halo of stars turning above it and one jewel bobbing on top */
earn('head', 'tenkamusou', 5, 120000, Q('mastered', 40, 'Master 40 verbs (gold on all three forms)'), 'てんかむそうのかんむり', 'Crown of the Word-Sage',
  'Forged for whoever masters forty verbs. The stars that circle it are said to be the forty verbs themselves, showing off.',
  { aura:'sparkle', sheen:true, draw(g, a, P){ const hw = (a.w>>1)+1, x = a.x, y = a.y+1;
    g.part(() => { g.rect(x-hw, y-3, hw*2, 5, GOLD.b); g.hl(x-hw, y-3, hw*2, GOLD.l); g.hl(x-hw, y+1, hw*2, GOLD.d);
      [[-hw, 5], [-(hw>>1), 7], [0, 9], [hw>>1, 7], [hw-1, 5]].forEach(([dx, h]) => { g.poly([[x+dx-2, y-3], [x+dx, y-3-h], [x+dx+2, y-3]], GOLD.b); g.p(x+dx, y-3-h, GOLD.l); });
      [[-(hw>>1), '#e8384a'], [0, '#3a8ae8'], [hw>>1, '#3cc07a']].forEach(([dx, c]) => { g.rect(x+dx-1, y-2, 3, 3, hex(c)); g.p(x+dx-1, y-2, WH); }); });
    const by = y - 16 + Math.round(sin(P.t*2.4)*1.5); g.part(() => g.stamp(x-2, by, ['..p..','.pPp.','pPWPp','.pPp.','..p..'], { p:hex('#8a5ad8'), P:hex('#c9a6ff'), W:WH }));
    for (let k = 0; k < 6; k++) { const an = P.t*1.6 + k*1.047, sx = Math.round(x + cos(an)*(hw+5)), sy = Math.round(y - 12 + sin(an)*3); if (sin(an) > -0.2 || k % 2) g.p(sx, sy, hex(k % 2 ? '#fff3a8' : '#ffffff')); }
    R.sheen(g, x-hw, y-12, hw*2, 15, P.t, GOLD); } });

/* ======================================================================
   TOP
   ====================================================================== */
const pixelGrid = (x, y) => { const xx = x % 6, yy = y % 6; return (xx === 0 && yy < 4) || (yy === 0 && xx >= 2) || (xx === 3 && yy === 3); };   /* a neon circuit board */
const crests = (x, y) => { const cx = (Math.floor(x/9))*9 + 4 + ((Math.floor(y/9))&1)*4, cy = Math.floor(y/9)*9 + 4, dx = x - cx, dy = y - cy, d = dx*dx + dy*dy; return d === 4 || d === 5 || (dx === 0 && dy === 0); };
earn('top', 'arcade_happi', 3, 8500, Q('arcadeBest', 8, 'Reach Arcade wave 8'), 'アーケードはっぴ', 'Arcade Champion Happi',
  'A festival coat in midnight black with a neon-grid print, issued to anyone who survives eight waves. The pink glows under black light.',
  { outfit:{ body:'#1a1a3a', collar:'#4fd0ff', sleeve:'#1a1a3a', belt:'#ff4d8d', pattern:{ fn:pixelGrid, col:'#ff4d8d' } } });
earn('top', 'gaisen_haori', 4, 32000, Q('wins', 3, 'Win 3 journeys'), 'がいせんのはおり', 'Triumphal Haori',
  'Black silk with golden family crests, worn for the parade home after your third victory. People line the streets. (They are mostly cats.)',
  { outfit:{ body:'#1c1a24', collar:'#ffd24a', sleeve:'#1c1a24', belt:'#c8372f', wide:true, sheen:true, pattern:{ fn:crests, col:'#ffd24a' } } });
earn('top', 'shogun_yoroi', 5, 150000, Q('winsExtreme', 1, 'Win a journey on Extreme'), 'しょうぐんのおおよろい', 'Shogun’s Grand Armor',
  'Crimson lacquer and gold scales, made for one who has walked the Extreme road to its end. Even the armor stands up straighter.',
  { aura:'glow', outfit:{ kind:'armor', body:'#9a1c22', trim:'#ffd24a', sleeve:'#2a1f2a', shoulder:'#c8282e', belt:'#ffd24a', skirt:'#7a1418', sheen:true, pattern:{ fn:'scales', col:'#e8b236' } } });

/* ======================================================================
   LEGS
   ====================================================================== */
earn('legs', 'hayate_tabi', 3, 7000, Q('fastAnswers', 50, 'Answer 50 words in under two seconds each'), 'はやてのたび', 'Gale-Runner Tabi',
  'Split-toe boots in sea-green, stitched with wind. Fifty lightning-fast answers wore the first pair out.',
  { legwear:{ leg:'#1f3a5a', shoe:{ style:'tabi', ramp:'#3cc0b0' } }, shoesOnly:true });
earn('legs', 'kana_hakama', 4, 26000, Q('kanaAnswers', 300, 'Answer 300 words in kana or kanji'), 'かなもじのはかま', 'Calligrapher’s Hakama',
  'Deep plum hakama with ink-white tabi, for those who type in real kana. Faintly smells of sumi ink and confidence.',
  { legwear:{ hakama:'#4a2a6a', leg:'#4a2a6a', shoe:{ style:'tabi', ramp:'#fff8e8' } } });
earn('legs', 'raijin_hakama', 5, 95000, Q('flawlessLevels', 15, 'Clear 15 levels without a single mistake'), 'らいじんのはかま', 'Thunder-Step Hakama',
  'Storm-blue hakama and golden boots. Fifteen flawless levels taught them to strike exactly where they mean to — sparks and all.',
  { aura:'spark', legwear:{ hakama:'#1a2a5a', leg:'#1a2a5a', shoe:{ style:'boot', ramp:'#ffd24a' } } });

/* ======================================================================
   HAND
   ====================================================================== */
/* a giant calligraphy brush; ink drips from the tip */
const fudeRows = ['..k..','.kkk.','.kKk.','.wkw.','wwwww','wwWww','wwWww','.www.','.rrr.'].concat(rep('.bBd.', 17), ['.rrr.'], rep('.bBd.', 4), ['..d..']);
earn('hand', 'oofude', 3, 9000, Q('maxLevel', 5, 'Reach Level 5 of a journey'), 'しょどうのおおふで', 'Great Calligraphy Brush',
  'A brush as tall as a spear. One stroke of it and the kanji writes itself — or at least looks very sure of itself.',
  { perk:T('ひとふで', 'Single Stroke', 2, 'shadow'),
    draw(g, hand, ang, P){ held(fudeRows, { k:hex('#1a1424'), K:hex('#3a3448'), w:hex('#f6efe0'), W:hex('#d8cfb8'), r:hex('#c8372f'), b:hex('#c9a25a'), B:hex('#e8c97a'), d:hex('#8a6a3a') }, 2, 27)(g, hand, ang, P);
      const k = (P.t*0.7) % 1, d = 27 + 3, tx = hand.x + sin(ang)*d, ty = hand.y - cos(ang)*d; if (k < 0.6) g.p(Math.round(tx), Math.round(ty + k*10), hex('#1a1424')); } });
/* a blade with a swallow darting around it */
const swallowRows = ['..sS...'].concat(rep('.sSSs..', 20), ['GGGGGGG'], rep('..kK...', 5));
earn('hand', 'tsubamegaeshi', 4, 42000, Q('bestCombo', 25, 'Reach a 25-answer combo'), 'つばめがえしのたち', 'Swallow-Return Blade',
  'A sword so quick a swallow lives on it and has never once been cut. Twenty-five answers in a row, and it is yours.',
  { perk:T('つばめがえし', 'Swallow Return', 3, 'gust', { ki:0.15 }),
    draw(g, hand, ang, P){ const f = fr(P, 4, 7); held(swallowRows, { s:hex(['#e8f4ff','#ffffff','#d8ecff','#c8e0ff'][f]), S:hex('#7aa0d0'), G:hex('#3a6ad0'), k:hex('#1a2040'), K:hex('#3a4a80') }, 2, 21)(g, hand, ang, P);
      const ph = P.t*3.2, d = 12 + sin(ph)*9, side = cos(ph)*7, bx = Math.round(hand.x + sin(ang)*d + cos(ang)*side), by = Math.round(hand.y - cos(ang)*d + sin(ang)*side), dir = -sin(ph) > 0 ? 1 : -1, up = fr(P, 2, 10);
      g.part(() => g.stamp(bx - 3, by - 2, dir > 0 ? (up ? ['k.....','kk..k.','.kkkkw','..kk..'] : ['......','k...k.','kkkkkw','.kk...']) : (up ? ['.....k','.k..kk','wkkkk.','..kk..'] : ['......','.k...k','wkkkkk','...kk.']), { k:hex('#1a2040'), w:hex('#ffffff') })); } });
/* the legendary sword of word-spirits: its blade shifts through dawn colors and little kana float off it */
const kotoRows = ['...W...','..WsW..'].concat(rep('..sSs..', 22), ['GGGGGGG','.GgggG.'], rep('..kK...', 5), ['..GG...']);
const KANA = [['k.k','kkk','k.k'], ['kkk','.k.','kk.'], ['.k.','kkk','.kk'], ['kk.','.kk','kk.']];
earn('hand', 'kotodama', 5, 150000, Q('mastered', 40, 'Master 40 verbs (gold on all three forms)'), 'ことだまのつるぎ', 'Sword of Word-Spirits',
  'In the old belief, words have spirits of their own. Master forty verbs and theirs gather in this blade — and they light up the whole sky.',
  { aura:'sparkle', perk:T('ことだま', 'Word Spirits', 10, 'prism', { ki:0.25 }),
    draw(g, hand, ang, P){ const k = fr(P, 6, 5), pal = ['#fff6d8','#ffe0f0','#e8e0ff','#d8f4ff','#e0ffe8','#fff0c8'];
      held(kotoRows, { W:WH, s:hex(pal[k]), S:hex(pal[(k+2) % 6]), G:GOLD.b, g:hex('#e8384a'), k:hex('#2a1f38'), K:hex('#4a3a5a') }, 3, 25)(g, hand, ang, P);
      for (let i = 0; i < 3; i++) { const u = (P.t*0.5 + i/3) % 1, d = 6 + u*26, side = 7 + Math.round(sin(P.t*2 + i*2)*2), gx = Math.round(hand.x + sin(ang)*d + cos(ang)*side), gy = Math.round(hand.y - cos(ang)*d + sin(ang)*side - u*4);
        if (u < 0.85) g.stamp(gx - 1, gy - 1, KANA[(i + Math.floor(P.t*0.5)) % 4], { k:hex(['#ffd24a','#9fe4ff','#ff9ad0'][i]) }); } } });

/* ======================================================================
   BACK
   ====================================================================== */
/* a quiver of scrolls; the scrolls bob as you walk and a tassel swings */
earn('back', 'makimono', 3, 7500, Q('levelsCleared', 20, 'Clear 20 levels'), 'まきもののえびら', 'Scroll Quiver',
  'A lacquered quiver holding the scrolls of twenty finished levels. Ask nicely and it will recite one.',
  { draw(g, a, P){ const x = a.x-18, y = a.y-24, b = fr(P, 2, 3), LQ = ramp(['#a04a3a','#7a2a22','#5a1a16','#3a100e']);
    [[3, '#d8303a', 0], [7, '#3a8ae8', 1], [11, '#3cc07a', 0]].forEach(([dx, cap, o]) => { const up = (b + o) % 2; g.part(() => { g.rect(x+dx, y-7+up, 3, 9, hex('#fff6e0')); g.hl(x+dx, y-7+up, 3, hex(cap)); g.hl(x+dx, y+1+up, 3, hex('#d8c8a0')); }); });
    g.part(() => { g.rrectS(x+1, y, 15, 22, 3, LQ); g.hl(x+1, y+4, 15, GOLD.b); g.hl(x+1, y+16, 15, GOLD.b); g.rect(x+7, y+8, 3, 4, GOLD.l); });
    const sw = Math.round(sin(P.t*3)*1.5); g.line(x+15, y+5, x+18+sw, y+11, hex('#d8303a')); g.rect(x+17+sw, y+11, 2, 4, hex('#d8303a')); } });
/* a tall victory banner (nobori) that ripples in the wind */
earn('back', 'gaisen_nobori', 4, 30000, Q('wins', 2, 'Win 2 journeys'), 'がいせんののぼり', 'Victory Banner',
  'A tall festival banner with a red sun and a golden border, raised after your second victory so the whole road knows.',
  { draw(g, a, P){ const px = a.x-8, top = a.y-44, bw = 11, bh = 30;
    g.part(() => { g.vl(px, top-2, 52, W.d); g.vl(px+1, top-2, 52, W.b); g.p(px, top-3, GOLD.b); g.p(px+1, top-3, GOLD.b); g.hl(px+1, top, bw+2, W.b); });
    g.part(() => { for (let j = 0; j < bh; j++) { const dx = Math.round(sin(P.t*3.4 - j*0.28)*1.2*(j/bh)); for (let i = 0; i < bw; i++) {
        const edge = i === 0 || i === bw-1 || j === bh-1, cx = i - 5, cy = j - 11, sun = cx*cx + cy*cy <= 10;
        g.p(px+2+i+dx, top+1+j, edge ? GOLD.b : sun ? hex('#d8303a') : (i + j) % 7 === 0 ? hex('#f0e8d8') : hex('#fff8ea')); } }
      for (let j = 18; j < 26; j += 3) { const dx = Math.round(sin(P.t*3.4 - j*0.28)*1.2*(j/bh)); g.hl(px+4+dx, top+1+j, 7, INK); } }); } });
/* great tengu wings: black feathers that fan and beat slowly */
earn('back', 'daitengu', 5, 125000, Q('arcadeBest', 20, 'Reach Arcade wave 20'), 'だいてんぐのはね', 'Great Tengu Wings',
  'The wings of the mountain tengu, lent only to those who have weathered twenty arcade waves. They beat slowly, and the wind takes notice.',
  { aura:'kazekiri', draw(g, a, P){ const sx = a.x-2, sy = a.y-6, beat = sin(P.t*2.4)*0.22, F = ramp(['#5a5a78','#2a2a3e','#18182a','#0c0c16']);
    [[0, F.d, 0.85], [3, F.b, 1]].forEach(([off, col, sc]) => g.part(() => { for (let k = 0; k < 7; k++) { const an = -2.95 + k*0.28 + beat*(1 - k/7), len = (20 + k*2.6)*sc, ex = sx - off + cos(an)*len, ey = sy + sin(an)*len*0.9;
        g.line(sx - off, sy, Math.round(ex), Math.round(ey), col, 2); g.p(Math.round(ex), Math.round(ey), k % 2 ? F.l : hex('#8a8aa8')); } }));
    g.part(() => { g.rect(sx-3, sy-2, 5, 4, hex('#c8372f')); g.p(sx-2, sy-2, hex('#ff8a6a')); }); } });

/* ======================================================================
   AURAS earned by progress (recipes in fx.js)
   ====================================================================== */
const prize = (id, rarity, price, req, icon, jp, en, desc) => earn('fx', id, rarity, price, req, jp, en, desc, { fx:id, icon });
prize('enso', 3, 7500, Q('correct', 400, 'Answer 400 words correctly'), '◯', 'えんそう', 'Ensō Circle',
  'A Zen circle painted around you in gold ink, in one breath, finished with a red seal. Four hundred words make a steady hand.');
prize('homurabane', 4, 28000, Q('bestCombo', 30, 'Reach a 30-answer combo'), '🔥', 'ほむらのつばさ', 'Wings of Flame',
  'Thirty right answers in a row and something catches fire: two wings of gold and crimson flame that beat behind you.');
prize('ofuda_wa', 5, 90000, Q('bossWins', 15, 'Defeat 15 bosses'), '📜', 'ふだのわ', 'Talisman Ring',
  'Eight shrine talismans orbiting you in two rings, sealed against every boss you have beaten. Bosses find it upsetting.');

/* ======================================================================
   MOUNTS (the shelf's trophy rides)
   ====================================================================== */
const ride = (id, rarity, price, req, jp, en, desc, lift, draw, extra) => { const it = M(id, rarity, price, jp, en, desc, lift, draw, Object.assign({ shop:true, req, trophy:true }, extra)); shelf('mount', id); return it; };
/* a guardian lion-dog from a shrine gate, with a curly green mane and a flame-curl tail */
ride('komainu', 3, 16000, Q('bossWins', 3, 'Defeat 3 bosses'), 'こまいぬ', 'Shrine Lion-Dog',
  'One of the two stone guardians from the shrine gate, come to life to see who keeps beating all the bosses. The other one is jealous.', 15, (g, P) => {
  const St = ramp(['#f6e8b8','#e0c47a','#a8873a','#6a5420']), Mn = ramp(['#7ad09a','#3a8a5a','#22603a','#123a22']);
  quad(g, P, { body:St, len:32, h:14, legH:9, leg:St, belly:'#f6e8b8', saddle:'#3a6ad0',
    deco(g, bx, top){ [[5, 4], [10, 7], [24, 5]].forEach(([dx, dy]) => g.stamp(bx+dx, top+dy, ['mm','m.'], { m:Mn.d })); },
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*4)*1.5); g.stamp(x-8, y-9+s, ['.mmm.','mMMmm','mm.Mm','...mm','..mm.'], { m:Mn.b, M:Mn.l }); }); },
    head(g, x, y, P){ g.part(() => { g.ovalS(x-6, y-14, 19, 18, Mn); for (let i = 0; i < 5; i++) g.p(x-5 + i*3, y-14 + (i % 2), Mn.l); });
      g.part(() => { g.rrectS(x-1, y-11, 15, 13, 4, St); g.rect(x+9, y-5, 5, 4, St.l); g.p(x+13, y-5, INK); g.hl(x+6, y-1, 7, INK); if (P.mouth === 'open' || fr(P, 8, 2) === 0) g.rect(x+8, y, 5, 2, hex('#c8372f')); g.p(x+11, y-1, WH); });
      eye(g, x+6, y-9, P); g.hl(x+5, y-11, 4, St.k); } });
});
/* a silver wolf with a blue scarf streaming behind */
ride('ginrou', 4, 48000, Q('arcadeBest', 12, 'Reach Arcade wave 12'), 'ぎんろう', 'Silver Wolf',
  'A silver mountain wolf who only runs with travelers that have lasted twelve arcade waves. Its scarf was a gift. It will not say from whom.', 16, (g, P) => {
  const Sv = ramp(['#f4f7fc','#c8d2e0','#8a98b0','#4a5670']), Sc = ramp('#3a6ad0');
  quad(g, P, { body:Sv, len:36, h:12, legH:12, leg:Sv, belly:'#ffffff', saddle:'#2a3a6a', hoof:'#4a5670',
    deco(g, bx, top){ for (let i = 6; i < 28; i += 5) g.p(bx+i, top+1, Sv.d); },
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*5)*2); g.ovalS(x-11, y-4+s, 12, 6, Sv); g.p(x-11, y-2+s, WH); }); },
    head(g, x, y, P){ g.part(() => { g.poly([[x-5, y+5], [x+1, y-8], [x+7, y-7], [x+3, y+6]], Sv.b); g.rim(x-6, y-9, 14, 16, Sv); });
      g.part(() => { g.rrectS(x, y-14, 11, 9, 3, Sv); g.poly([[x+9, y-11], [x+16, y-8], [x+9, y-6]], Sv.b); g.p(x+16, y-8, INK); g.hl(x+10, y-6, 5, Sv.d);
        g.poly([[x+1, y-14], [x+2, y-20], [x+5, y-14]], Sv.b); g.p(x+2, y-17, hex('#f7a8b8')); g.poly([[x+5, y-14], [x+7, y-19], [x+9, y-14]], Sv.d); });
      eye(g, x+6, y-12, P);
      g.part(() => { const fl = Math.round(sin(P.t*7)*1.5); g.rect(x-3, y-3, 9, 3, Sc.b); g.hl(x-3, y-3, 9, Sc.l); g.line(x-3, y-2, x-11, y-4 + fl, Sc.b, 2); g.line(x-11, y-4 + fl, x-16, y-2 - fl, Sc.d, 2); }); } });
}, { aura:'snow' });
/* the storm kirin: golden scales, a single horn, a mane of blue fire and little clouds under its hooves */
ride('raikirin', 5, 150000, Q('winsHardPlus', 3, 'Win 3 journeys on Hard or Extreme'), 'らいきりん', 'Storm Kirin',
  'A kirin appears only in times of great wisdom — or three hard-won journeys, whichever comes first. Thunder follows it like a puppy.', 18, (g, P) => {
  const Sc = ramp(['#fff3b0','#f2c83a','#c8901c','#7a5210']), Fi = ['#e0ffff','#7fd8ff','#3a8ae8'], fl = fr(P, 3, 9);
  quad(g, P, { body:Sc, len:34, h:12, legH:12, leg:Sc, belly:'#fff6d8', saddle:'#2a3a8a', hoof:'#ffffff',
    deco(g, bx, top){ for (let i = 3; i < 30; i += 4) for (let j = 2; j < 9; j += 3) g.p(bx+i + (j % 2), top+j, Sc.d); },
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*5)*2); g.line(x, y, x-6, y+3+s, Sc.b, 2); g.stamp(x-11, y+1+s, ['.cc.','cCCc','.cCc','..c.'], { c:hex(Fi[2]), C:hex(Fi[fl % 2]) }); }); },
    head(g, x, y, P){ g.part(() => { g.poly([[x-5, y+5], [x+1, y-9], [x+7, y-8], [x+3, y+6]], Sc.b); g.rim(x-6, y-10, 14, 17, Sc); });
      g.part(() => { for (let i = 0; i < 6; i++) { const mx = x-3 + i, my = y-10 + i*2.4, h = 3 + ((i + fl) % 3); g.vl(mx-1, Math.round(my) - h, h, hex(Fi[(i + fl) % 3])); } });   /* the mane is blue fire */
      g.part(() => { g.rrectS(x+1, y-16, 12, 8, 3, Sc); g.rect(x+11, y-12, 3, 3, hex('#fff6d8')); g.p(x+13, y-11, INK); g.line(x+4, y-16, x+3, y-23, hex('#fff3a8'), 2); g.p(x+3, y-24, WH);
        g.line(x+12, y-10, x+17, y-8 + (fl - 1), hex('#ffd24a')); });   /* one horn and a long whisker */
      eye(g, x+7, y-14, P); } });
  [CX-14, CX-9, CX+6, CX+11].forEach((fx, i) => { const b = (fl + i) % 3 === 0 ? 1 : 0; g.part(() => { g.oval(fx-2, GY-1-b, 7, 3, hex('#ffffff')); g.p(fx-2, GY, hex('#cfe6ff')); g.p(fx+4, GY, hex('#cfe6ff')); }, false); });
}, { aura:'inazuma' });
})();
