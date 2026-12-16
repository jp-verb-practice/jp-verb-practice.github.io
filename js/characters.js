/* ことばの旅人 — the cast.
   To add a character: JV.characters.add({ id, name, rarity, price / unlock, move, draw }).
   draw(g, P, L, def) uses the rigs in rig.js (R.biped / R.blob) or draws freely and publishes
   anchors (g.A.head / g.A.hand / g.A.back) so equipment can attach. Nothing else needs to
   change: shop, wardrobe, saves and the stage pick new entries up automatically. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, tone = PX.tone;
const CX = PX.CX, GY = PX.GY, sin = Math.sin, cos = Math.cos;
const INK = hex('#2a1f38'), WHITE = C.white;
const CH = JV.characters = { list: [], byId: {} };
const ALL   = { head:true, top:true, legs:true, hand:true, back:true, fx:true };
const ROUND = { head:true, top:true, legs:'shoes', hand:true, back:true, fx:true };   // round friends wear shoes, not trousers
const FLOATY = { head:true, fx:true, back:true };
CH.add = def => { def.slots = def.slots || ALL; def.move = def.move || 'walk'; def.defaults = def.defaults || {}; CH.list.push(def); CH.byId[def.id] = def; return def; };
const U = (key, n, text) => ({ key, n, text });

/* =====================================================================
   The nine samurai — one design language, nine color identities,
   each with their own helmet crest (maedate) and personality.
   ===================================================================== */
/* the default straw traveling hat of the wandering samurai */
function roninKasa(g, a, P, def){
  const Sr = C.straw, x = a.x, y = a.y+1, acc = ramp(def.pal.accent);
  g.part(() => {
    for (let j=0;j<11;j++){ const half = 2.5 + j*1.55; for (let i=Math.round(-half); i<Math.round(half); i++) { const u = i/half;
        g.p(x+i, y-6+j, j===10 ? Sr.k : u>0.45 ? Sr.d : (u<-0.3 && j<9) ? Sr.l : ((i*3+j*5)&7)===0 ? Sr.d : Sr.b); } }
    g.hl(x-1, y-7, 3, Sr.d); g.p(x, y-8, Sr.k);
  });
  g.p(x-7, y+5, acc.b); g.p(x-7, y+6, acc.d); g.p(x+6, y+5, acc.d);          // chin cord
  if (def.rainbow) R.rainbow(g, x-20, y-9, 40, 14, P.t, c => (c===Sr.b||c===Sr.l) ? 1 : c===Sr.d ? 2 : 0);
}
function samuraiDraw(g, P, L, def){
  const pal = def.pal;
  R.hero(g, P, L, { accent:pal.accent, hair:pal.hair, trim:pal.b,
    outfit:{ body:pal.a, collar:pal.b, belt:C.gold, sleeve:pal.a, rainbow:def.rainbow },
    legwear:{ leg:tone(hex(pal.a), -0.16), shoe:{ style:'boot', ramp:C.wood } },
    hat:(gg, a, PP) => roninKasa(gg, a, PP, def) });
}
[
  ['ai',    '空', 'そら',   'Sora',   '#33509f', '#7fa6ea', '#c8372f', 'Calm as a wide blue sky. Sora never rushes a kanji — and never misses one.'],
  ['beni',  '紅', 'べに',   'Beni',   '#b8322f', '#f08a72', '#f2bf3e', 'First to cheer, first to charge. Beni thinks every verb deserves a battle cry.'],
  ['sui',   '翠', 'すい',   'Sui',    '#17807c', '#6fd3c2', '#f4f1ea', 'Grew up by the sea and hums while studying. Says て-forms sound like waves.'],
  ['kin',   '金', 'きん',   'Kin',    '#c98a1c', '#ffdc7a', '#6a3f9a', 'Never met a puddle they did not check their reflection in. Shiny robe, shinier answers.'],
  ['yukari','紫', 'ゆかり', 'Yukari', '#6d48a8', '#bd9be6', '#e8a2c0', 'A quiet poet who writes haiku about irregular verbs. It is a very short book.'],
  ['midori','緑', 'みどり', 'Midori', '#2f8246', '#84d197', '#e2a23a', 'Talks to bamboo and insists it answers back. Unbeatable at Ichidan verbs.'],
  ['momo',  '桃', 'もも',   'Momo',   '#d9657a', '#ffc0cb', '#5a9bd8', 'Collects fallen petals in a little pouch and gives one to every new friend.'],
  ['gin',   '銀', 'ぎん',   'Gin',    '#7d8ea6', '#d3dde9', '#2f58ad', 'Cool, sharp, and secretly terrified of spelling mistakes. Practices twice as hard.'],
  ['sumi',  '墨', 'すみ',   'Sumi',   '#2e3548', '#7c8ba1', '#d83f2c', 'Named after ink. Moves like a shadow and has the neatest handwriting in the dojo.']
].forEach(([id, jp, read, en, a, b, accent, blurb], i) => CH.add({
  id:'samurai_'+id, legacyIndex:i, group:'samurai', name:{ jp:jp+'の侍', read:read+'のさむらい', en:en+' the Samurai', short:en },
  rarity:1, free:id==='ai'||id==='beni', blurb, pal:{ a, b, accent }, move:'walk', draw:samuraiDraw
}));
/* the tenth samurai is never sold and never handed out for a victory: Rai turns up only deep in the arcade */
CH.add({ id:'samurai_rai', group:'samurai', name:{ jp:'雷の侍', read:'らいのさむらい', en:'Rai the Storm Samurai', short:'Rai' }, rarity:5, arcadeOnly:true,
  unlock:U('arcadeBest', 15, 'Clear Arcade wave 15. From then on, every wave you clear has a chance to call Rai: 10% at wave 15, and 2% more for each wave after it.'),
  blurb:'Born in a summer thunderstorm. Their hair stands on end before every answer — and so does everyone else’s.',
  pal:{ a:'#e8b400', b:'#fff27a', accent:'#36d2ff' }, aura:'inazuma', move:'walk', draw:samuraiDraw });

/* =====================================================================
   Shared bits for furry two-legged friends
   ===================================================================== */
const ears = (g, hx, hy, fur, inner, o={}) => g.part(() => {
  const F = ramp(fur), h = o.h||9, w = o.w||5, dx = o.dx||9, up = o.up||0;
  [-1,1].forEach(s => { const ex = hx+s*dx, tipx = ex+s*(o.lean??2);
    g.poly([[ex-w,hy-6],[tipx,hy-6-h-up],[tipx+s,hy-6-h-up],[ex+w,hy-6]], s<0?F.b:F.d);
    if (inner) g.poly([[ex-w+2,hy-6],[tipx,hy-6-h+3-up],[ex+w-2,hy-6]], hex(inner));
    if (o.tip) g.repaint(ex-w-1, hy-6-h-up-1, w*2+3, o.tipH||3, () => hex(o.tip)); });
});
const belly = (g, A, col, w=9) => g.oval(CX-(w>>1)-1, A.body.y+2, w, A.body.h-3, ramp(col).b);
const nose = (g, x, y, c=INK) => { g.rect(x-1, y, 3, 2, c); g.p(x-1, y, tone(c,0.25)); };

/* ---------------- ★ COMMON ---------------- */
CH.add({ id:'onigiri', name:{ jp:'おにぎり', en:'Onigiri' }, rarity:1, price:150, legacy:'onigiri',
  unlock:U('maxLevel', 4, 'Reach Level 4 in any adventure'), move:'bounce', slots:ROUND,
  blurb:'A determined little rice ball with a salmon heart. Ties its headband extra tight before every verb.',
  draw(g, P, L){
    const rice = ramp(['#ffffff','#f6f3ee','#d5d2df','#aeabc0']), prof = [5,7,8,9,10,11,11,12,13,13,14,14,15,15,15,16,16,16,16,16,16,16,16,16,16,15,14,12];
    R.blob(g, P, L, { w:32, h:28, ramp:rice, limb:rice, shoe:{ style:'tabi', ramp:'#2f3350' }, faceY:11, armY:18, hatW:14, hatY:0, waist:0.7,
      face:{ gap:10, eye:'dot', shine:true, my:4 },
      body(gg, x0, top){ gg.rowsS(CX, top, prof, rice);
        [[-9,8],[8,5],[-12,16],[11,14],[3,3],[-4,5]].forEach(([dx,dy]) => gg.p(CX+dx, top+dy, rice.d));
        if (!L.top) { gg.rect(CX-7, top+17, 14, 11, hex('#33443f')); gg.hl(CX-7, top+17, 14, hex('#4f6660')); gg.vl(CX+6, top+17, 11, hex('#22302c')); } },
      front(gg, PP, A){ if (PP.eyes!=='sad' && PP.eyes!=='hurt') { const y = A.body.y+7, x = CX+(PP.hx|0); gg.hl(x-8, y, 3, INK); gg.p(x-5, y+1, INK); gg.hl(x+5, y, 3, INK); gg.p(x+4, y+1, INK); } },
      hat(gg, a, PP){ const r = C.red, f = Math.floor(PP.t*6)%2; gg.part(() => { gg.rect(a.x-9, a.y+3, 18, 3, r.b); gg.hl(a.x-9, a.y+5, 18, r.d); gg.hl(a.x-8, a.y+3, 8, r.l);
        gg.line(a.x-9, a.y+4, a.x-15, a.y+1+f, r.b, 2); gg.line(a.x-9, a.y+5, a.x-16, a.y+7-f, r.d, 2); }); }
    });
  } });

CH.add({ id:'dango', name:{ jp:'だんご', en:'Dango' }, rarity:1, price:180, move:'bounce', slots:{ head:true, legs:'shoes', hand:true, back:true, fx:true },
  blurb:'Three sweet siblings on one skewer. The pink one talks, the white one naps, the green one agrees with everything.',
  draw(g, P, L){
    const cols = [['#ffc4d2','#f79ab1','#d96f8d'], ['#ffffff','#f8f1e6','#d8cdbd'], ['#c9e89a','#9fce62','#6f9f3e']].map(ramp), wob = i => Math.round(sin(P.t*3+i*1.4)*0.9);
    R.blob(g, P, L, { w:16, h:34, ramp:cols[2], limb:cols[1], top:false, faceY:6, armY:18, armIn:0, hatW:12, hatY:0, face:{ gap:7, eye:'dot', shine:true, my:3 },
      behind(gg, PP, A){ gg.part(() => { gg.vl(CX, A.body.y-5, A.body.h+7, C.wood.b); gg.vl(CX+1, A.body.y-5, A.body.h+7, C.wood.d); }); },
      body(gg, x0, top, w, h, PP){ [2,1,0].forEach(i => gg.ovalS(CX-8+(i===0?(PP.hx|0):wob(i)), top+i*10+(i?1:0), 16, 13, cols[i])); },
      front(gg, PP, A){ [1,2].forEach(i => { const y = A.body.y+i*10+7, x = CX+wob(i); gg.hl(x-4, y, 2, INK); gg.hl(x+2, y, 2, INK); if (i===2) { gg.p(x-1, y+2, INK); gg.p(x, y+3, INK); gg.p(x+1, y+2, INK); } else gg.hl(x-1, y+2, 2, INK); }); }
    });
  } });

CH.add({ id:'kinoko', name:{ jp:'きのこ', en:'Kinoko' }, rarity:1, price:200, move:'bounce', slots:ROUND,
  blurb:'Pops up wherever it rains. Its spotted cap wobbles when it thinks hard — which is always.',
  draw(g, P, L){
    const cap = ramp(['#ff8a6a','#e9503a','#b5302a','#7c1f24']), stalk = ramp(['#fffaf0','#f6ead4','#d9c4a2','#a8906e']), lift = -(P.hat|0);
    R.blob(g, P, L, { w:16, h:16, ramp:stalk, limb:stalk, faceY:8, armY:10, hatW:20, hatY:-15, waist:0.62, face:{ gap:7, my:4 },
      body(gg, x0, top){ gg.rrectS(x0, top, 16, 16, 4, stalk); },
      over(gg, PP, A){ const y = A.body.y-14+ (PP.hat|0); gg.part(() => { gg.dome(CX-19, y, 38, 17, cap); gg.rect(CX-16, y+17, 32, 2, stalk.d); gg.hl(CX-15, y+17, 30, stalk.b);
        [[-12,8,5,4],[-3,3,6,5],[8,7,5,4],[2,11,4,3],[-8,13,3,2],[13,13,3,2]].forEach(([dx,dy,w,h]) => gg.oval(CX+dx, y+dy, w, h, WHITE)); }); },
      hat(){ }
    });
    if (L.head && L.head.draw) L.head.draw(g, g.A.head, P, L.head);
  } });

CH.add({ id:'kaeru', name:{ jp:'かえる', en:'Kaeru' }, rarity:1, price:220, legacy:'frog', unlock:U('hardLevel', 7, 'Reach Level 7 on Hard or Extreme'), move:'hop',
  blurb:'A traveling tree frog. かえる means "frog" and "to return" — so this one always finds the way home.',
  draw(g, P, L){
    const F = ramp(['#a6e06a','#6cbf4b','#3f8f3a','#255f2c']), B = ramp('#f5efc0');
    R.biped(g, P, L, { skin:F, headW:28, headH:24, hatW:22, hatDy:-6, bodyW:16, bodyH:11, shoe:{ style:'bare' },
      outfit:{ body:'#2f4f9f', collar:'#ffffff', belt:'#e6b33c', sleeve:'#2f4f9f', pattern:{ fn:'pinstripe', col:'#3d62b8' } },
      head(gg, hx, hy, PP){
        gg.part(() => { gg.ovalS(hx-12, hy-13, 10, 10, F); gg.ovalS(hx+2, hy-13, 10, 10, F); });
        gg.part(() => { gg.ovalS(hx-14, hy-7, 28, 18, F); if (PP.ear) gg.oval(hx-6, hy+7, 12, 5, B.b); else gg.oval(hx-5, hy+8, 10, 3, B.b);
          gg.oval(hx-11, hy-12, 8, 8, WHITE); gg.oval(hx+3, hy-12, 8, 8, WHITE); });
        R.face(gg, PP, hx, hy-8, { gap:14, eye:'big', mouth:'none', blush:false });
        gg.hl(hx-12, hy+1, 2, hex('#f79aa0')); gg.hl(hx+10, hy+1, 2, hex('#f79aa0'));
        const my = hy+3;
        if (PP.mouth==='open') { gg.rect(hx-3, my, 7, 3, hex('#7a2a35')); gg.hl(hx-1, my+2, 3, hex('#f7828c')); }
        else if (PP.mouth==='frown'||PP.mouth==='o') { gg.hl(hx-4, my, 9, INK); gg.p(hx-5, my+1, INK); gg.p(hx+5, my+1, INK); }
        else { gg.hl(hx-4, my+1, 9, INK); gg.p(hx-5, my, INK); gg.p(hx+5, my, INK); }
      } });
  } });

CH.add({ id:'takenoko', name:{ jp:'たけのこ', en:'Takenoko' }, rarity:1, price:240, move:'bounce', slots:ROUND,
  blurb:'A bamboo shoot who grows a little every time you answer. Dreams of being the tallest in Arashiyama.',
  draw(g, P, L){
    const T = ramp(['#f3dca4','#dcb974','#b08a4a','#7a5a2c']), prof = [2,3,3,4,5,5,6,7,7,8,8,9,9,10,10,11,11,11,12,12,12,12,13,13,13,13,13,13,12,11], br = hex('#8a5a34');
    R.blob(g, P, L, { w:26, h:30, ramp:T, limb:T, faceY:19, armY:21, hatW:8, hatY:0, waist:0.74, face:{ gap:8, my:4 },
      body(gg, x0, top){ gg.rowsS(CX, top, prof, T);
        [[6,5],[12,9],[18,12]].forEach(([y,hw]) => { for (let i=0;i<=hw;i++){ gg.p(CX-i, top+y+Math.round(i*0.55), br); gg.p(CX+i-1, top+y+Math.round(i*0.55), br); } });
        gg.p(CX-1, top-1, hex('#6fae4a')); gg.p(CX, top-2, hex('#8fce62')); gg.p(CX+1, top-1, hex('#4f8f3a')); gg.p(CX-2, top, hex('#6fae4a')); }
    });
  } });

/* ---------------- ★★ UNCOMMON ---------------- */
CH.add({ id:'shiba', name:{ jp:'しばいぬ', en:'Shiba' }, rarity:2, price:450,
  blurb:'Loyal, fluffy, and convinced every correct answer deserves a treat. The tail agrees.',
  draw(g, P, L){
    const F = ramp(['#f6c078','#e5a04c','#b97430','#7d4a1f']), Cr = ramp('#fff3e0');
    R.biped(g, P, L, { skin:F, headW:26, headH:21, shoe:{ style:'bare' }, outfit:{ body:F }, hand:Cr,
      behind(gg, PP, A){ const wx = Math.round(PP.tail*1.5); gg.part(() => { gg.ovalS(CX-19+wx, A.body.y-3, 11, 11, F); gg.oval(CX-17+wx, A.body.y-1, 6, 6, Cr.b); }); },
      between(gg, PP, A){ if (!L.top) { belly(gg, A, '#fff3e0'); gg.rect(A.body.x, A.body.y, A.body.w, 2, C.red.b); gg.rect(CX-1, A.body.y+1, 2, 2, C.gold.b); } },
      head(gg, hx, hy, PP){
        ears(gg, hx, hy, F, '#f7b9a3', { h:8, w:4, up:PP.ear });
        gg.part(() => { gg.ovalS(hx-13, hy-10, 26, 21, F); gg.oval(hx-12, hy+1, 10, 9, Cr.b); gg.oval(hx+2, hy+1, 10, 9, Cr.b); gg.oval(hx-6, hy+2, 12, 9, Cr.b);
          gg.hl(hx-7, hy-4, 2, Cr.b); gg.hl(hx+5, hy-4, 2, Cr.b); nose(gg, hx+(PP.look>0?1:0), hy+3); });
        R.face(gg, PP, hx, hy, { gap:10, eye:'dot', shine:true, mouth:PP.mouth==='open'?'tongue':'cat', my:7 });
        if (PP.mouth==='open') { gg.hl(hx-1, hy+7, 3, INK); gg.rect(hx, hy+8, 2, 3, hex('#f7828c')); }
      } });
  } });

CH.add({ id:'tanuki', name:{ jp:'たぬき', en:'Tanuki' }, rarity:2, price:500, legacy:'tanuki', unlock:U('winsNormalPlus', 1, 'Finish the adventure on Normal or harder'),
  blurb:'A cheerful trickster with a lucky leaf. Drums on its belly whenever you clear a level.',
  draw(g, P, L){
    const F = ramp(['#c09a6e','#9a7652','#6f5038','#4a3326']), D = ramp('#4d3a2c'), Cr = ramp('#f3e2c2');
    R.biped(g, P, L, { skin:F, headW:26, headH:21, bodyW:18, shoe:{ style:'bare' }, outfit:{ body:F }, hand:D,
      behind(gg, PP, A){ const wx = Math.round(PP.tail); gg.part(() => { gg.ovalS(CX-23+wx, A.body.y-2, 14, 14, F); gg.mark(CX-24+wx, A.body.y-2, 16, 14, F, D, (i,j) => (j-A.body.y+20)%5<2); }); },
      between(gg, PP, A){ if (!L.top) { belly(gg, A, '#f3e2c2', 12); gg.p(CX-1, A.body.y+6, D.b); gg.p(CX, A.body.y+7, D.b); gg.p(CX-1, A.body.y+7, D.b); gg.p(CX, A.body.y+6, D.b); } },
      head(gg, hx, hy, PP){
        gg.part(() => { [-1,1].forEach(s => { gg.ovalS(hx+s*10-4, hy-14-PP.ear, 8, 8, F); gg.oval(hx+s*10-2, hy-13-PP.ear, 4, 4, D.b); }); });
        gg.part(() => { gg.ovalS(hx-13, hy-10, 26, 21, F); gg.oval(hx-12, hy-4, 10, 9, D.b); gg.oval(hx+2, hy-4, 10, 9, D.b); gg.oval(hx-6, hy+2, 12, 9, Cr.b); gg.rect(hx-1, hy-9, 2, 6, Cr.b); nose(gg, hx+(PP.look>0?1:0), hy+3); });
        R.face(gg, PP, hx, hy, { gap:10, eye:'dot', shine:true, ink:WHITE, mouth:'cat', my:7, blush:false });
        if (PP.eyes==='open'||PP.eyes==='focus'||!PP.eyes) { gg.rect(hx-6, hy-1, 2, 3, WHITE); gg.rect(hx+5, hy-1, 2, 3, WHITE); gg.p(hx-5+(PP.look>0?0:-1)+1, hy, INK); gg.p(hx+5+(PP.look>0?1:0), hy, INK); }
      },
      hat(gg, a, PP){ const Lf = ramp(['#a6e06a','#6cbf4b','#3f8f3a']); gg.part(() => gg.stamp(a.x-4, a.y-5+(sin(PP.t*3)>0.6?-1:0), ['..ll....','.lbbl...','lbbbbb..','.bbdbbb.','..bbdbbs','...ddd..'], { l:Lf.l, b:Lf.b, d:Lf.d, s:C.wood.d })); } });
  } });

CH.add({ id:'taiyaki', name:{ jp:'たいやき', en:'Taiyaki' }, rarity:2, price:480, move:'bounce', slots:ROUND,
  blurb:'Fresh off the griddle and still warm. Swims through the air when nobody is looking.',
  draw(g, P, L){
    const T = ramp(['#ffd27a','#eaa648','#bd7626','#83501c']), tw = Math.round(P.tail*1.4);
    R.blob(g, P, L, { w:28, h:20, ramp:T, limb:T, faceY:10, faceDx:5, armY:13, armLen:4, hatW:14, hatY:-1, hatDx:3, waist:0.7, face:{ gap:8, my:4 },
      behind(gg, PP, A){ gg.part(() => { const y = A.body.y+10, x = A.body.x+3; gg.poly([[x+3,y-3],[x-9,y-9+tw],[x-6,y+tw*0.5],[x-9,y+9+tw],[x+3,y+3]], T.b); gg.rim(x-10, y-11, 14, 22, T); gg.line(x-6, y-5+tw, x-1, y-1, T.d); gg.line(x-6, y+5+tw, x-1, y+1, T.d); });
        gg.part(() => gg.poly([[CX-4,A.body.y+1],[CX+1,A.body.y-5],[CX+6,A.body.y+1]], T.d)); },
      body(gg, x0, top){ gg.ovalS(x0, top, 28, 20, T); gg.mark(x0, top+2, 15, 17, T, [T.b, T.d, T.k], R.patterns.scales);
        for (let j=4;j<16;j++) gg.p(x0+15+Math.round(sin((j-4)/12*Math.PI)*2), top+j, T.d); }
    });
  } });

CH.add({ id:'sushi', name:{ jp:'えびにぎり', en:'Ebi Nigiri' }, rarity:2, price:520, move:'bounce', slots:ROUND,
  blurb:'A shrimp nigiri who takes freshness very seriously. Wears its tail like a little flag.',
  draw(g, P, L){
    const rice = ramp(['#ffffff','#f6f3ee','#d5d2df','#aeabc0']), E = ramp(['#ffb48a','#f58a5a','#d05f38','#9a3f26']), lift = (P.hat|0);
    R.blob(g, P, L, { w:28, h:15, ramp:rice, limb:rice, faceY:7, armY:8, armLen:4, hatW:18, hatY:-8, waist:0.6, shoe:{ style:'zori', ramp:C.wood }, face:{ gap:9, my:4 },
      body(gg, x0, top){ gg.rrectS(x0, top, 28, 15, 5, rice); [[5,10],[20,11],[12,12],[24,5]].forEach(([dx,dy]) => gg.p(x0+dx, top+dy, rice.d)); },
      over(gg, PP, A){ const y = A.body.y-7+lift, x0 = A.body.x-2; gg.part(() => { gg.poly([[x0+4,y+3],[x0-5,y-6],[x0-1,y-8],[x0+2,y-4],[x0+4,y-9],[x0+8,y-6],[x0+8,y+2]], C.red.b); gg.rim(x0-6, y-10, 16, 14, C.red); });
        gg.part(() => { gg.rrectS(x0, y, 32, 9, 4, E); for (let i=5;i<30;i+=5) { gg.vl(x0+i, y+1, 6, WHITE); gg.p(x0+i+1, y+7, WHITE); } gg.hl(x0+3, y+1, 12, E.l); }); }
    });
  } });

CH.add({ id:'suika', name:{ jp:'すいか', en:'Suika' }, rarity:2, price:550, legacy:'suika', unlock:U('winsHardPlus', 1, 'Finish the adventure on Hard or Extreme'), move:'bounce', slots:ROUND,
  blurb:'The taste of summer festivals. Keeps count of its seeds and of your streak.',
  draw(g, P, L){
    const Fl = ramp(['#ff8f86','#f0564e','#c4353a','#8a2230']), prof = [1,2,3,4,5,5,6,7,8,8,9,10,11,11,12,13,13,14,15,15,16,16,17,17,17,17,16,14];
    R.blob(g, P, L, { w:34, h:28, ramp:Fl, limb:ramp('#3f9b4a'), faceY:15, armY:20, hatW:8, hatY:0, waist:0.82, face:{ gap:9, my:4 },
      body(gg, x0, top){ gg.rowsS(CX, top, prof, Fl);
        gg.repaint(CX-18, top+22, 36, 1, () => hex('#fdf3d0')); gg.repaint(CX-18, top+23, 36, 2, () => hex('#7fd06a')); gg.repaint(CX-18, top+25, 36, 3, (c,i,j) => (i%5===2 ? hex('#2f7b3a') : hex('#3f9b4a')));
        [[-2,5],[3,9],[-5,11],[9,17],[-11,18],[5,20],[-6,20]].forEach(([dx,dy]) => { gg.p(CX+dx, top+dy, INK); gg.p(CX+dx, top+dy+1, INK); }); }
    });
  } });

CH.add({ id:'usagi', name:{ jp:'うさぎ', en:'Usagi' }, rarity:2, price:600, move:'hop',
  blurb:'The rabbit who lives on the moon and pounds mochi all night. Came down to practice verbs.',
  draw(g, P, L){
    const F = ramp(['#ffffff','#fbf5f0','#dccfd6','#b3a3b3']), pink = '#f7a8b8';
    R.biped(g, P, L, { skin:F, headW:26, headH:21, shoe:{ style:'bare' }, outfit:{ body:F },
      behind(gg, PP, A){ gg.part(() => gg.ovalS(CX-13, A.body.y+4, 7, 7, F)); },
      head(gg, hx, hy, PP){
        const lag = -(PP.hat|0);
        gg.part(() => { gg.rrectS(hx-10, hy-27+lag, 7, 19, 3, F); gg.rect(hx-8, hy-24+lag, 3, 13, hex(pink));
          if (PP.ear) { gg.rrectS(hx+4, hy-17, 13, 7, 3, F); gg.rect(hx+7, hy-15, 8, 3, hex(pink)); } else { gg.rrectS(hx+3, hy-27+lag, 7, 19, 3, F); gg.rect(hx+5, hy-24+lag, 3, 13, hex(pink)); } });
        gg.part(() => { gg.ovalS(hx-13, hy-10, 26, 21, F); gg.hl(hx-1+(PP.look>0?1:0), hy+4, 2, hex('#f58a9a')); });
        R.face(gg, PP, hx, hy+1, { gap:11, ink:hex('#7a2a3f'), mouth:'cat', my:6 });
      } });
  } });

CH.add({ id:'saru', name:{ jp:'おさる', en:'Osaru' }, rarity:2, price:620,
  blurb:'A snow monkey straight from the hot spring. Never goes anywhere without the towel.',
  draw(g, P, L){
    const F = ramp(['#dccab0','#c0a98c','#927c64','#665443']), Fc = ramp(['#ffb5a3','#f29484','#d06a60']);
    R.biped(g, P, L, { skin:F, headW:26, headH:21, shoe:{ style:'bare' }, outfit:{ body:F }, hand:Fc, legSkin:F,
      behind(gg, PP, A){ gg.part(() => gg.line(CX-9, A.body.y+8, CX-14, A.body.y+3+Math.round(PP.tail), F.d, 2)); },
      between(gg, PP, A){ if (!L.top) belly(gg, A, '#e8dcc6', 9); },
      head(gg, hx, hy, PP){
        gg.part(() => { gg.ovalS(hx-16, hy-3, 6, 8, Fc); gg.ovalS(hx+10, hy-3, 6, 8, Fc); });
        gg.part(() => { gg.ovalS(hx-13, hy-10, 26, 21, F); gg.oval(hx-10, hy-6, 11, 11, Fc.b); gg.oval(hx-1, hy-6, 11, 11, Fc.b); gg.oval(hx-8, hy, 16, 10, Fc.b); gg.hl(hx-5, hy+9, 10, Fc.d);
          gg.p(hx-1, hy+3, Fc.d); gg.p(hx+1, hy+3, Fc.d); });
        R.face(gg, PP, hx, hy, { gap:8, eye:'dot', shine:true, my:6, blush:false });
      },
      hat(gg, a){ gg.part(() => { gg.rrectS(a.x-7, a.y-2, 14, 5, 2, C.paper); gg.hl(a.x-6, a.y, 12, hex('#6aa6e8')); gg.rect(a.x+5, a.y+2, 3, 3, C.paper.b); }); } });
  } });

/* ---------------- ★★★ RARE ---------------- */
function foxHead(F, W, o={}){
  return (gg, hx, hy, PP) => {
    ears(gg, hx, hy, F, o.inner || '#fff1e0', { h:12, w:5, dx:8, up:PP.ear, tip:o.tip, tipH:4, lean:3 });
    gg.part(() => { gg.ovalS(hx-13, hy-9, 26, 20, F); gg.mark(hx-14, hy-10, 28, 22, F, W, (i,j) => j >= hy+3-Math.abs(i-hx)*0.3);
      gg.oval(hx-4, hy+2, 8, 6, ramp(W).b); nose(gg, hx+(PP.look>0?1:0), hy+3);
      if (o.marks) { gg.p(hx, hy-7, o.marks); gg.p(hx-1, hy-6, o.marks); gg.p(hx+1, hy-6, o.marks); gg.p(hx, hy-5, o.marks); gg.hl(hx-12, hy+3, 3, o.marks); gg.hl(hx+10, hy+3, 3, o.marks); gg.p(hx-8, hy-2, o.marks); gg.p(hx+8, hy-2, o.marks); } });
    R.face(gg, PP, hx, hy, { gap:10, eye:'big', mouth:'cat', my:7, blush:!o.marks });
  };
}
CH.add({ id:'kitsune', name:{ jp:'きつね', en:'Kitsune' }, rarity:3, price:1100, legacy:'kitsune', unlock:U('bestScore', 250, 'Score 250 points in one adventure'),
  blurb:'A clever fox messenger with a red scarf. Quick on its feet and quicker with a て-form.',
  draw(g, P, L){
    const F = ramp(['#ffb866','#f28c3a','#c4611f','#8a3d16']), W = ramp(['#ffffff','#fff6ea','#e3d3c0']);
    R.biped(g, P, L, { skin:F, headW:26, headH:21, shoe:{ style:'bare' }, outfit:{ body:F }, hand:ramp('#5a3323'), legSkin:ramp('#5a3323'),
      behind(gg, PP, A){ const wx = Math.round(PP.tail*1.5); gg.part(() => { gg.ovalS(CX-25+wx, A.body.y-9, 15, 19, F); gg.mark(CX-26+wx, A.body.y-10, 17, 8, F, W); }); },
      between(gg, PP, A){ if (!L.top) belly(gg, A, '#fff6ea', 9); const f = Math.floor(PP.t*7)%2, r = C.red;
        gg.part(() => { gg.rect(A.body.x-1, A.body.y-1, A.body.w+2, 3, r.b); gg.hl(A.body.x-1, A.body.y+1, A.body.w+2, r.d); gg.line(A.body.x, A.body.y+1, A.body.x-6, A.body.y+4+f, r.b, 2); gg.line(A.body.x-6, A.body.y+4+f, A.body.x-9, A.body.y+3-f, r.d, 2); }); },
      head: foxHead(F, W, { tip:'#5a3323' }) });
  } });

CH.add({ id:'neko', name:{ jp:'まねきねこ', en:'Maneki-neko' }, rarity:3, price:1200, legacy:'neko', unlock:U('customWins', 1, 'Finish an adventure using a Custom word list'),
  blurb:'The beckoning lucky cat. Waves good fortune — and bonus koban — toward whoever is practicing.',
  draw(g, P, L){
    const F = ramp(['#ffffff','#fffaf0','#e2d7c6','#b8ab9a']), O = ramp('#f29a3e'), K = ramp('#3a3340');
    const Q = (P.aL > -0.5 && P.aL < 0.2 && !P.air) ? Object.assign({}, P, { aL: -2.55 + sin(P.t*5)*0.3 }) : P;
    R.biped(g, Q, L, { skin:F, headW:26, headH:21, shoe:{ style:'bare' }, outfit:{ body:F },
      behind(gg, PP, A){ gg.part(() => gg.line(CX-9, A.body.y+9, CX-15, A.body.y+2+Math.round(PP.tail), K.b, 3)); },
      between(gg, PP, A){ if (L.top) return; gg.part(() => { gg.rect(A.body.x, A.body.y, A.body.w, 2, C.red.b); gg.rect(CX-2, A.body.y+1, 4, 4, C.gold.b); gg.p(CX-2, A.body.y+1, C.gold.l); gg.hl(CX-2, A.body.y+4, 4, C.gold.d); gg.p(CX, A.body.y+3, INK); }); },
      head(gg, hx, hy, PP){
        ears(gg, hx, hy, F, '#f7a8b8', { h:8, w:5, up:PP.ear });
        gg.part(() => { gg.ovalS(hx-13, hy-10, 26, 21, F); gg.mark(hx-14, hy-11, 12, 8, F, O, (i,j) => (i-hx+13)+(j-hy+11) < 13); gg.mark(hx+5, hy-11, 10, 6, F, K, (i,j) => (hx+13-i)+(j-hy+11) < 9);
          gg.hl(hx-1+(PP.look>0?1:0), hy+3, 3, hex('#f58a9a')); });
        gg.hl(hx-16, hy+3, 4, K.b); gg.hl(hx-15, hy+5, 3, K.b); gg.hl(hx+13, hy+3, 4, K.b); gg.hl(hx+13, hy+5, 3, K.b);
        R.face(gg, PP, hx, hy, { gap:11, mouth:'cat', my:6 });
      } });
    if (P.aL > -0.5 && P.aL < 0.2 && !P.air) { const ea = g.get(CX-8, GY-28); if (!ea) { /* paw pad sparkle handled by fx */ } }
  } });

CH.add({ id:'matcha', name:{ jp:'まっちゃ', en:'Matcha' }, rarity:3, price:1000, move:'bounce', slots:ROUND,
  blurb:'A calm bowl of whisked green tea. Slightly bitter, deeply kind, always steaming with ideas.',
  draw(g, P, L){
    const Cm = ramp(['#fffaf0','#efe4d0','#cdbb9d','#9a8566']), tea = ramp(['#c2e07a','#8fbf4a','#5f8f2e']);
    R.blob(g, P, L, { w:30, h:20, ramp:Cm, limb:Cm, faceY:10, armY:11, armLen:4, hatW:18, hatY:-2, waist:0.72, face:{ gap:9, my:4 },
      body(gg, x0, top){ gg.bowl(x0, top+3, 30, 17, Cm); gg.rect(x0, top+1, 30, 3, Cm.b); gg.hl(x0, top+1, 30, Cm.l); gg.vl(x0+29, top+1, 3, Cm.d);
        gg.oval(x0+2, top-1, 26, 5, tea.b); gg.hl(x0+7, top, 8, tea.l); gg.hl(x0+17, top+2, 6, tea.d); gg.rect(CX-6, top+19, 12, 1, Cm.d);
        gg.mark(x0, top+4, 30, 4, Cm, ['#8fbf4a','#7fae42','#5f8f2e'], (i,j) => j-top-4 < 1+((i*7)%5<2?2:(i%3?1:0)));
        [[4,13],[5,12],[6,13],[5,14]].forEach(([dx,dy]) => gg.p(x0+dx, top+dy, hex('#f7a8b8'))); gg.p(x0+5, top+13, C.gold.b); },
      over(gg, PP, A){ const t = PP.t; for (let k=0;k<2;k++){ const ph = (t*0.7+k*0.5)%1, x = CX-5+k*9+Math.round(sin(ph*6+k)*1.5), y = A.body.y-3-Math.round(ph*9); if (ph<0.85) { gg.p(x, y, WHITE); gg.p(x+(ph>0.4?1:0), y-1, WHITE); } } }
    });
  } });

CH.add({ id:'momiji', name:{ jp:'もみじ', en:'Momiji' }, rarity:3, price:1150, move:'float', slots:{ head:true, legs:'shoes', hand:true, fx:true },
  blurb:'A maple leaf that let go of its branch to see the world. Twirls when it is happy.',
  draw(g, P, L){
    const M = ramp(['#ffb054','#ee5a2e','#bf3a22','#84261c']), pts = [[0,0],[3,7],[9,4],[8,11],[15,10],[11,16],[14,22],[6,20],[3,26],[0,22],[-3,26],[-6,20],[-14,22],[-11,16],[-15,10],[-8,11],[-9,4],[-3,7]];
    R.blob(g, P, L, { w:30, h:27, ramp:M, limb:ramp('#8a4a2a'), top:false, faceY:14, armY:16, armIn:5, armLen:5, hatW:8, hatY:0, legH:4, face:{ gap:8, my:4 },
      behind(gg, PP, A){ gg.part(() => gg.line(CX, A.body.y+25, CX-1, A.body.y+30, hex('#8a4a2a'), 2)); },
      body(gg, x0, top){ gg.poly(pts.map(([x,y]) => [CX+x+0.5, top+y]), M.b); gg.rim(CX-16, top-1, 32, 29, M);
        gg.mark(CX-16, top, 32, 27, M, ['#ffd27a','#f79a3a','#d9701f'], (i,j) => Math.hypot(i-CX, j-top-14) > 10.5);
        [[0,2],[9,6],[-9,6],[13,11],[-13,11],[12,20],[-12,20]].forEach(([dx,dy]) => gg.line(CX, top+15, CX+dx, top+dy, tone(M.b,0.1))); gg.oval(CX-8, top+8, 16, 13, M.b); }
    });
  } });

CH.add({ id:'kappa', name:{ jp:'かっぱ', en:'Kappa' }, rarity:3, price:1300,
  blurb:'A polite river sprite who loves cucumbers and bows to everyone. Careful — do not spill the dish!',
  draw(g, P, L){
    const F = ramp(['#a5dd7c','#74b85c','#4b8a44','#2f5f33']), Bk = ramp(['#ffd76a','#f2b23e','#c98422']), Sh = ramp(['#b98f58','#8a6a3a','#5f4526']);
    R.biped(g, P, L, { skin:F, headW:26, headH:21, hatDy:-2, shoe:{ style:'bare' }, outfit:{ body:F }, legSkin:Bk, hand:F,
      behind(gg, PP, A){ gg.part(() => { gg.ovalS(CX-13, A.body.y-2, 26, 17, Sh); [[-6,3],[2,3],[-2,8],[-9,8],[6,8]].forEach(([dx,dy]) => gg.rect(CX+dx, A.body.y+dy, 3, 2, Sh.d)); }); },
      between(gg, PP, A){ if (!L.top) { belly(gg, A, '#f3e7a4', 11); gg.hl(CX-4, A.body.y+5, 7, hex('#d9c97a')); gg.hl(CX-4, A.body.y+8, 7, hex('#d9c97a')); } },
      head(gg, hx, hy, PP){
        gg.part(() => { gg.ovalS(hx-13, hy-9, 26, 20, F);
          for (let i=-10;i<=10;i++) gg.vl(hx+i, hy-10+Math.round(Math.abs(i)*0.12), 3+((i+20)%3===0?2:(i+20)%3), hex('#2f6b3a'));
          gg.oval(hx-7, hy-13, 14, 5, hex('#9fdcf5')); gg.hl(hx-4, hy-12, 5, WHITE); gg.hl(hx-6, hy-9, 12, hex('#5fb0d8')); });
        R.face(gg, PP, hx, hy, { gap:11, mouth:'none', my:6 });
        gg.part(() => { const bx = hx-4+(PP.look>0?1:0); gg.rrectS(bx, hy+3, 9, PP.mouth==='open'?6:4, 2, Bk); gg.hl(bx+1, hy+5, 7, PP.mouth==='open'?hex('#7a2a35'):Bk.d); }, true);
      } });
  } });

CH.add({ id:'daruma', name:{ jp:'だるま', en:'Daruma' }, rarity:3, price:1400, unlock:U('correct', 300, 'Answer 300 words correctly (all time)'), move:'wobble', slots:{ head:true, back:true, fx:true },
  blurb:'Seven times down, eight times up. Daruma tips over, wobbles, and never, ever gives up.',
  draw(g, P, L){
    const Rd = ramp(['#ff6a52','#dd3a2c','#a92323','#721a20']), Fc = ramp(['#fff3df','#f7e3c8','#d9bf9c']);
    R.blob(g, P, L, { w:30, h:31, ramp:Rd, top:false, noLegs:true, noArms:true, faceY:12, hatW:18, hatY:0, face:{ gap:9, eye:'tall', my:5, blushCol:hex('#f58a8f') },
      body(gg, x0, top){ gg.ovalS(x0, top, 30, 31, Rd); gg.oval(CX-11, top+4, 22, 16, C.gold.b); gg.oval(CX-10, top+5, 20, 14, Fc.b);
        gg.hl(CX-9, top+7, 6, INK); gg.hl(CX-9, top+8, 4, INK); gg.hl(CX+3, top+7, 6, INK); gg.hl(CX+5, top+8, 4, INK);
        gg.stamp(CX-6, top+22, ['G.GGGGG.G.G','G...G...G.G','GGG.G.GGG.G','..G.G...G..','GGG.G.GGG.G'].map(r => r), { G:C.gold.b }); },
      front(gg, PP, A){ const y = A.body.y+15, x = CX+(PP.hx|0); gg.hl(x-6, y, 4, INK); gg.p(x-7, y+1, INK); gg.hl(x+2, y, 4, INK); gg.p(x+6, y+1, INK); }
    });
  } });

CH.add({ id:'ramen', name:{ jp:'ラーメン', en:'Ramen' }, rarity:3, price:1250, move:'bounce', slots:ROUND,
  blurb:'A steaming bowl from the shop at the end of the road. Slurps loudly — that is good manners here.',
  draw(g, P, L){
    const Bw = ramp(['#ff7a62','#d8402f','#a52824','#6f1a1f']), N = ramp(['#fff0a8','#f7d86a','#d9ad3a']);
    R.blob(g, P, L, { w:34, h:20, ramp:Bw, limb:Bw, faceY:11, armY:11, armLen:4, hatW:16, hatY:-5, waist:0.72, face:{ gap:10, my:4 },
      behind(gg, PP, A){ const top = A.body.y; gg.part(() => { gg.rect(CX+5, top-8, 8, 10, hex('#2f3f3a')); gg.vl(CX+12, top-8, 10, hex('#1f2b28')); });
        gg.part(() => { gg.line(CX+7, top+2, CX+19, top-10, C.wood.b); gg.line(CX+10, top+2, CX+22, top-9, C.wood.l); }); },
      body(gg, x0, top){ gg.bowl(x0, top+4, 34, 16, Bw); gg.rect(x0, top+2, 34, 3, hex('#fffaf0')); for (let i=1;i<33;i+=4) gg.rect(x0+i, top+3, 2, 1, Bw.d);
        gg.oval(x0+2, top-2, 30, 6, N.b); for (let i=4;i<30;i+=3) { gg.p(x0+i, top-1+(i%2), N.d); gg.p(x0+i+1, top+1-(i%2), N.l); }
        gg.oval(x0+4, top-3, 7, 5, WHITE); gg.p(x0+7, top-1, hex('#f58a9a')); gg.p(x0+6, top-2, hex('#f58a9a')); gg.p(x0+8, top-1, hex('#f58a9a'));
        gg.oval(x0+13, top-4, 7, 5, hex('#a86a3a')); gg.hl(x0+14, top-3, 4, hex('#d49a6a'));
        gg.rect(CX-7, top+19, 14, 1, Bw.k); },
      over(gg, PP, A){ const t = PP.t; for (let k=0;k<3;k++){ const ph = (t*0.6+k*0.33)%1, x = CX-9+k*7+Math.round(sin(ph*6+k*2)*1.5), y = A.body.y-7-Math.round(ph*10); if (ph<0.85) { gg.p(x, y, WHITE); gg.p(x+(ph>0.4?1:-1), y-1, WHITE); } } }
    });
  } });

CH.add({ id:'sakura', name:{ jp:'さくら', en:'Sakura' }, rarity:3, price:1500, move:'float', aura:'petals',
  blurb:'A blossom spirit who only visits in spring. Wherever it floats, petals follow.',
  draw(g, P, L){
    const Pk = ramp(['#ffd6e2','#f7a9c0','#dd7a9a','#a85070']), Fc = ramp(['#ffffff','#fff1f4','#f2cdd6']), sw = sin(P.t*1.6)*0.12;
    R.biped(g, P, L, { skin:Fc, headW:30, headH:26, hatW:16, bodyW:12, bodyH:9, legH:4, armLen:5, neck:5, shoe:{ style:'bare' },
      outfit:{ body:'#7fb069', belt:'#f7a9c0', sleeve:'#7fb069' }, legwear:{ leg:'#7fb069', shoe:{ style:'bare' } },
      head(gg, hx, hy, PP){
        gg.part(() => { for (let k=0;k<5;k++){ const a = -Math.PI/2 + k*Math.PI*2/5 + sw, px = hx+cos(a)*9, py = hy+sin(a)*9; gg.ovalS(Math.round(px-6.5), Math.round(py-6.5), 13, 13, Pk); gg.p(Math.round(hx+cos(a)*14.5), Math.round(hy+sin(a)*14.5), Pk.d); } });
        gg.part(() => { gg.ovalS(hx-8, hy-7, 16, 15, Fc, false, 0.8); }, false);
        gg.p(hx-2, hy-6, C.gold.b); gg.p(hx, hy-7, C.gold.b); gg.p(hx+2, hy-6, C.gold.b);
        R.face(gg, PP, hx, hy+1, { gap:8, ink:hex('#7a2a4f'), my:4 });
      } });
  } });

/* ---------------- ★★★★ EPIC ---------------- */
CH.add({ id:'oni', name:{ jp:'おに', en:'Oni' }, rarity:4, price:2600, move:'stomp', defaults:{ hand:'kanabo' },
  blurb:'A little ogre with a big heart. Looks fierce, cries at sad movies, shares all the beans.',
  draw(g, P, L){
    const S = ramp(['#ff9a84','#ee6b5b','#c0443f','#852a30']), H = ramp('#2f2c40'), Y = '#f2bf3e';
    R.biped(g, P, L, { skin:S, headW:28, headH:22, bodyW:18, shoe:{ style:'bare' }, outfit:{ body:S, skirt:Y, belt:Y }, legwear:{ leg:S, shoe:{ style:'bare' } },
      between(gg, PP, A){ if (L.top) return; const y = A.body.y+A.body.h-5; [[-7,0],[-2,1],[4,0],[7,2],[-5,3],[1,4]].forEach(([dx,dy]) => { gg.p(CX+dx, y+dy, INK); gg.p(CX+dx+1, y+dy+1, INK); }); },
      head(gg, hx, hy, PP){
        gg.part(() => { [-1,1].forEach(s => { gg.poly([[hx+s*7-2,hy-8],[hx+s*8,hy-17],[hx+s*8+1,hy-17],[hx+s*7+3,hy-8]], hex('#fff0a8')); gg.p(hx+s*8, hy-17, WHITE); }); });
        gg.part(() => { gg.ovalS(hx-14, hy-10, 28, 21, S); [-11,-6,-1,4,9].forEach((dx,i) => gg.ovalS(hx+dx-2, hy-12+(i%2), 7, 7, H)); gg.rect(hx-12, hy-7, 24, 2, H.b); });
        R.face(gg, PP, hx, hy+2, { gap:11, mouth:'none', my:5 });
        gg.hl(hx-9, hy-3, 5, H.b); gg.hl(hx+5, hy-3, 5, H.b);
        const my = hy+7, mx = hx+(PP.look>0?1:0);
        if (PP.mouth==='open') { gg.rect(mx-3, my-1, 7, 3, hex('#7a2a35')); gg.p(mx-3, my-1, WHITE); gg.p(mx+3, my-1, WHITE); }
        else { gg.hl(mx-3, my, 7, INK); gg.p(mx-3, my-1, WHITE); gg.p(mx+3, my-1, WHITE); if (PP.mouth==='frown') { gg.p(mx-4, my+1, INK); gg.p(mx+4, my+1, INK); } }
      } });
  } });

CH.add({ id:'fuji', name:{ jp:'ふじさん', en:'Fuji-san' }, rarity:4, price:2800, move:'stomp', slots:ROUND,
  blurb:'Japan\'s tallest mountain, pocket-sized. Wears a cloud for a scarf and takes very large steps.',
  draw(g, P, L){
    const M = ramp(['#8fb2ea','#5b7fc4','#3f5a98','#2a3d6e']), prof = [5,6,7,8,9,10,11,12,13,13,14,15,15,16,16,17,17,18,18,18,19,19,19,19,19,19,19,18];
    R.blob(g, P, L, { w:36, h:28, ramp:M, limb:M, faceY:16, armY:19, armIn:2, hatW:10, hatY:0, waist:0.8, face:{ gap:10, my:4 },
      body(gg, x0, top){ gg.rowsS(CX, top, prof, M);
        gg.mark(CX-20, top, 40, 10, M, ['#ffffff','#f4f8ff','#cfdcf2'], (i,j) => j-top < 6+((i+40)%5===0?3:(i+40)%5===1?2:(i+40)%5===3?1:0));
        gg.mark(CX-20, top+24, 40, 4, M, ['#6f9a8a','#4f7f6a','#35604f']); gg.hl(CX-3, top, 6, hex('#cfdcf2')); },
      over(gg, PP, A){ const y = A.body.y+9, dx = Math.round(sin(PP.t*0.9)*3); gg.part(() => { [[-17,0,9,5],[-10,-1,10,6],[-2,1,8,4],[9,0,10,5]].forEach(([x,yy,w,h]) => gg.ovalS(CX+x+dx, y+yy, w, h, ['#ffffff','#ffffff','#d6e4f7'])); }); }
    });
  } });

CH.add({ id:'chochin', name:{ jp:'ちょうちん', en:'Chōchin' }, rarity:4, price:3000, move:'float', slots:FLOATY, aura:'glow',
  blurb:'A friendly paper-lantern ghost. Lights the path at night and sticks its tongue out at wrong answers.',
  draw(g, P, L){
    const Lr = ramp(['#ff9a5a','#ef5a3a','#b8362a','#7a2020']), K = ramp('#2f2c40'), fl = Math.floor(P.t*8)%5===0 ? 1 : 0;
    R.blob(g, P, L, { w:24, h:33, ramp:Lr, top:false, noLegs:true, noArms:true, faceY:11, hatW:10, hatY:-3, face:{ gap:9, mouth:'none', blush:false },
      behind(gg, PP, A){ gg.part(() => { const t = A.body.y; gg.hl(CX-3, t-3, 6, K.b); gg.p(CX-4, t-2, K.b); gg.p(CX+3, t-2, K.b); gg.p(CX-4, t-1, K.b); gg.p(CX+3, t-1, K.b); }); },
      body(gg, x0, top){ gg.ovalS(x0, top+2, 24, 28, Lr); gg.mark(x0, top+2, 24, 28, Lr, ['#ffe08a','#ffb347','#e8802f'], (i,j) => Math.hypot((i-CX)*1.25, j-top-15) < 8+fl);
        for (let y=top+5; y<top+29; y+=4) gg.repaint(x0, y, 24, 1, c => tone(c,-0.1));
        gg.rect(CX-5, top, 10, 3, K.b); gg.hl(CX-5, top, 10, K.l); gg.rect(CX-5, top+29, 10, 3, K.b); gg.rect(CX-1, top+32, 2, 2, C.gold.b); },
      front(gg, PP, A){ const y = A.body.y+18; gg.rect(CX-7, y, 14, 3, hex('#5a1a22'));
        for (let i=-7;i<7;i+=2) gg.p(CX+i, y, WHITE); if (PP.mouth!=='flat') { gg.rect(CX-2, y+2, 5, PP.mouth==='open'?7:5, hex('#f7828c')); gg.vl(CX, y+3, 3, hex('#d9606c')); } }
    });
  } });

CH.add({ id:'tsuru', name:{ jp:'つる', en:'Tsuru' }, rarity:4, price:3200, unlock:U('correct', 1000, 'Answer 1,000 words correctly (all time)'), move:'flap', slots:{ head:true, fx:true },
  blurb:'The red-crowned crane, said to live a thousand years. Has all the time in the world for your answers.',
  draw(g, P, L){
    const W = ramp(['#ffffff','#f6f7fb','#cdd3e2','#9aa3bb']), K = ramp('#2f2c40'), by = P.by|0, bodyY = GY-22+by, hx = CX+10+(P.hx|0), hy = bodyY-22+(P.hy|0);
    [[CX-4+(P.lf[0]|0), GY+(P.lf[1]|0)], [CX+3+(P.rf[0]|0), GY+(P.rf[1]|0)]].forEach(([fx,fy]) => g.part(() => { g.line(fx, bodyY+6, fx, fy-1, K.b); g.hl(fx-1, fy, 4, K.b); }));
    g.part(() => { g.poly([[CX-8,bodyY-4],[CX-19,bodyY-2+Math.round(P.tail)],[CX-18,bodyY+4],[CX-8,bodyY+5]], K.b); g.rim(CX-20, bodyY-6, 14, 12, K); });
    g.part(() => { g.line(CX+7, bodyY-3, hx-1, hy+5, W.b, 4); g.line(CX+9, bodyY-3, hx+1, hy+6, K.b, 2); });
    g.part(() => { g.ovalS(CX-11, bodyY-8, 22, 16, W); });
    const up = P.wing > 0.5 || P.air;
    g.part(() => { if (up) { g.poly([[CX-7,bodyY-4],[CX-13,bodyY-19],[CX-3,bodyY-13],[CX+3,bodyY-17],[CX+6,bodyY-4]], W.b); g.rim(CX-14, bodyY-20, 22, 18, W); g.hl(CX-13, bodyY-19, 3, K.b); g.hl(CX+2, bodyY-17, 2, K.b); }
                   else { g.poly([[CX-9,bodyY-5],[CX+5,bodyY-6],[CX+2,bodyY+3],[CX-13,bodyY+4]], W.b); g.rim(CX-14, bodyY-7, 20, 12, W); g.hl(CX-12, bodyY+3, 5, K.b); } });
    g.part(() => { g.ovalS(hx-5, hy-4, 10, 9, W, false); g.rect(hx-2, hy-5, 5, 2, C.red.b); g.hl(hx+4, hy+1, 7, hex('#c9b46a')); g.hl(hx+4, hy+2, 5, hex('#8f7d44')); });
    if (P.eyes==='blink'||P.eyes==='happy') g.hl(hx, hy, 3, INK); else { g.rect(hx+1, hy-1, 2, 2, INK); if (P.eyes==='wide') g.p(hx+1, hy-2, INK); }
    g.A.head = { x:hx-1, y:hy-6+(P.hat|0), w:8, cy:hy }; g.A.back = { x:CX, y:bodyY-6 }; g.A.body = { x:CX-11, y:bodyY-8, w:22, h:16 }; g.A.hand = { x:CX+12, y:bodyY };
    if (L.head && L.head.draw) L.head.draw(g, g.A.head, P, L.head);
  } });

function ninjaDraw(g, P, L){
  const N = ramp(['#4a5680','#2b3350','#1b2038','#101426']), r = C.red;
  R.hero(g, P, L, { accent:'#c8362e', mon:false,
    outfit:{ body:N, collar:'#4a5680', belt:'#c8362e', knot:'#c8362e', sleeve:N, under:'#1b2038' }, legwear:{ leg:N, shoe:{ style:'tabi', ramp:'#3d4870' } },
    head(gg, hx, hy, PP){
      gg.part(() => { gg.ovalS(hx-8, hy-8, 16, 16, N); gg.rrect(hx-6, hy-2, 12, 6, 2, C.skin.b); gg.hl(hx-5, hy+3, 10, C.skin.d);
        gg.rect(hx-8, hy-5, 16, 2, r.b); gg.rect(hx-3, hy-7, 6, 4, C.steel.b); gg.hl(hx-3, hy-7, 6, C.steel.l); gg.hl(hx-3, hy-4, 6, C.steel.d); });
      R.face(gg, PP, hx, hy+1, { gap:6, eye:'dot', shine:true, mouth:'none', blush:false });
    } });
}
CH.add({ id:'ninja', name:{ jp:'にんじゃ', en:'Ninja' }, rarity:4, price:3500, legacy:'ninja', unlock:U('winsExtreme', 1, 'Finish the adventure on Extreme'), move:'blur',
  blurb:'Appears without a sound, answers without a pause, vanishes before you can say ありがとう.', draw:ninjaDraw });

/* ---------------- ★★★★★ LEGENDARY ---------------- */
/* Hayate (疾風, "gale"): the legendary shadow blade. Never sold and never handed out for a victory —
   joins whoever has beaten ten bosses. A blur on the road, a crescent cut at every stop, stars and kunai at every word. */
function hayateDraw(g, P, L){
  const N = ramp(['#3e3858','#252038','#161226','#0a0814']), Sv = ramp(['#ffffff','#dfe3ee','#a2aabf','#5e667c']), Rd = ramp(['#ff7a7a','#d8303a','#9a1a26','#560c16']), t = P.t;
  R.hero(g, P, L, { accent:'#d8303a', mon:false,
    outfit:{ body:N, collar:'#dfe3ee', belt:'#d8303a', knot:'#d8303a', sleeve:N, under:'#161226' }, legwear:{ leg:N, shoe:{ style:'tabi', ramp:'#3e3858' } },
    behind(gg, PP, A){ const x = A.back.x, y = A.back.y;   /* a ninjatō slung across the back, hilt over the shoulder */
      gg.part(() => { gg.line(x-7, y+15, x+6, y-4, hex('#120e1c'), 3); gg.line(x-6, y+14, x+5, y-3, hex('#3a3448'));
        gg.hl(x+4, y-3, 4, Sv.b); gg.line(x+7, y-5, x+11, y-11, Rd.b, 2); gg.p(x+9, y-8, Rd.d); gg.p(x+12, y-12, Sv.b); }); },
    head(gg, hx, hy, PP){ const fl = Math.round(sin(PP.t*10)), fl2 = Math.round(sin(PP.t*10 + 1.4));
      gg.part(() => { gg.line(hx-7, hy-4, hx-15, hy-3+fl, Rd.b, 2); gg.line(hx-7, hy-3, hx-14, hy+2+fl2, Rd.d, 2); gg.p(hx-16, hy-3+fl, Rd.l); });   /* hood ties streaming */
      gg.part(() => { gg.ovalS(hx-8, hy-8, 16, 16, N); gg.rrect(hx-6, hy-2, 12, 5, 2, C.skin.b); gg.hl(hx-5, hy+2, 10, C.skin.d);
        gg.rect(hx-7, hy+3, 14, 4, N.d); gg.hl(hx-6, hy+3, 12, Sv.d); gg.p(hx-3, hy+5, N.k); gg.p(hx+2, hy+5, N.k);   /* the half-mask */
        gg.rect(hx-8, hy-5, 16, 2, Rd.b); gg.rect(hx-4, hy-8, 8, 4, Sv.b); gg.hl(hx-4, hy-8, 8, Sv.l); gg.hl(hx-4, hy-5, 8, Sv.d); gg.p(hx-1, hy-7, Rd.b); gg.p(hx, hy-7, Rd.b); gg.p(hx-1, hy-6, Rd.d); });
      R.face(gg, PP, hx, hy+1, { gap:6, eye:'dot', shine:true, mouth:'none', blush:false });
      if (((t*0.7) % 4) < 0.12) { gg.p(hx-4, hy, hex('#fff7a8')); gg.p(hx+3, hy, hex('#fff7a8')); }   /* now and then the eyes catch the light */
    } });
}
CH.add({ id:'hayate', name:{ jp:'はやて', read:'はやて', en:'Hayate the Shadow Blade', short:'Hayate' }, rarity:5, featOnly:true, move:'blur',
  unlock:U('bossWins', 10, 'Defeat 10 bosses — journey finales and Arcade bosses both count'),
  blurb:'A gale with a sword. By the time you hear the scabbard click, the word has already been cut in two — and three stars are on their way to the next one.', draw:hayateDraw });

CH.add({ id:'niji', group:'samurai', name:{ jp:'にじの侍', read:'にじのさむらい', en:'Rainbow Samurai', short:'Niji' }, rarity:5, price:6000, legacy:'rainbow',
  unlock:U('wins', 1, 'Finish the whole adventure on any difficulty'), pal:{ a:'#ff6a6a', b:'#ffffff', accent:'#ffd86a' }, rainbow:true, aura:'sparkle',
  blurb:'Said to appear only after the rain of a hard-won journey. The armor shimmers with every color of every verb.', draw:samuraiDraw });

CH.add({ id:'kyubi', name:{ jp:'きゅうび', en:'Kyūbi' }, rarity:5, price:9000, unlock:U('bestCombo', 40, 'Reach a 40-answer combo'), aura:'foxfire',
  blurb:'The nine-tailed shrine fox. Each tail remembers a hundred words; together they light the night with foxfire.',
  draw(g, P, L){
    const F = ramp(['#ffffff','#f7f3ff','#d6cfe8','#a79fc4']), mk = hex('#e0432e');
    R.biped(g, P, L, { skin:F, headW:26, headH:21, shoe:{ style:'tabi', ramp:'#ffffff' },
      outfit:{ body:'#ffffff', collar:'#e0432e', sleeve:'#ffffff', belt:'#e0432e', wide:true, under:'#f7f3ff' }, legwear:{ hakama:'#d83f2c', shoe:{ style:'tabi', ramp:'#ffffff' } },
      behind(gg, PP, A){ gg.part(() => { for (let k=0;k<9;k++){ const a = -Math.PI*0.5 + (k-4)*0.36 + sin(PP.t*2+k*0.7)*0.09, len = 19+(k%2)*3, bx = CX, byy = A.body.y+8, tx = bx+cos(a)*len, ty = byy+sin(a)*len;
          gg.line(bx, byy, tx, ty, k%2 ? F.b : F.d, 4); gg.ovalS(Math.round(tx-3), Math.round(ty-3), 7, 7, ['#fff6c8','#ffd98a','#e8a94a']); } }); },
      between(gg, PP, A){ gg.rect(CX-1, A.body.y, 3, 3, C.gold.b); gg.p(CX-1, A.body.y, C.gold.l); },
      head: foxHead(F, F, { inner:'#f7a8b8', marks:mk }) });
  } });

CH.add({ id:'ryu', name:{ jp:'りゅう', en:'Ryū' }, rarity:5, price:9000, unlock:U('mastered', 30, 'Master 30 verbs (gold on all three forms)'), move:'float', slots:{ head:true, hand:true, fx:true }, aura:'sparkle',
  blurb:'A young dragon who guards a pearl of wisdom. Legends say it only befriends true masters of words.',
  draw(g, P, L){
    const Gn = ramp(['#8fe6c2','#3fae8a','#27806c','#18574f']), Be = ramp(['#fff6d0','#f5e3a0','#d4b96a']), Au = C.gold, t = P.t;
    const hx = CX+7+(P.hx|0), hy = GY-27+(P.hy|0)+Math.round(sin(t*2.2)*1), seg = i => [CX-21+i*3.6, GY-9 - i*1.5 + sin(t*3 - i*0.75)*2.6, 3.2+i*0.42];
    g.part(() => { const [tx,ty] = seg(0); g.poly([[tx,ty-1],[tx-7,ty-5],[tx-5,ty],[tx-8,ty+4],[tx,ty+2]], Au.b); g.rim(tx-9, ty-6, 10, 12, Au); });
    for (let i=0;i<9;i++) { const [x,y,r] = seg(i); if (i%2===0) g.part(() => { g.poly([[x-2,y-r+1],[x,y-r-3],[x+2,y-r+1]], Au.b); });
      if (i===2||i===6) g.part(() => { g.rect(Math.round(x)-1, Math.round(y+r)-1, 2, 4, Gn.d); g.hl(Math.round(x)-2, Math.round(y+r)+3, 4, Au.b); }); }
    g.part(() => { for (let i=0;i<9;i++){ const [x,y,r] = seg(i); g.ovalS(Math.round(x-r), Math.round(y-r), Math.round(r*2), Math.round(r*2), Gn); g.hl(Math.round(x-r*0.5), Math.round(y+r)-2, Math.max(2,Math.round(r)), Be.b); } });
    g.part(() => { [-1,1].forEach(s => { const ax = hx+s*5; g.line(ax, hy-8, ax+s*3, hy-15, Au.b, 2); g.line(ax+s*2, hy-12, ax+s*6, hy-13, Au.b); g.p(ax+s*3, hy-16, Au.l); }); });
    g.part(() => { g.ovalS(hx-14, hy-6, 9, 10, Be); g.ovalS(hx-12, hy+1, 8, 8, Be); });
    g.part(() => { g.ovalS(hx-11, hy-9, 22, 18, Gn); g.rrectS(hx+3, hy-1, 12, 8, 3, ['#b6f2d6','#6fd0aa','#3fae8a']); g.p(hx+12, hy+1, Gn.k); g.p(hx+10, hy+1, Gn.k); g.hl(hx-7, hy+7, 12, Be.b); });
    const wv = Math.round(sin(t*4)*1.5);
    g.line(hx+13, hy+3, hx+19, hy+6+wv, Au.l); g.line(hx+19, hy+6+wv, hx+21, hy+11-wv, Au.l); g.line(hx+11, hy+5, hx+15, hy+10-wv, Au.l);
    R.face(g, P, hx+1, hy-1, { gap:9, mouth:'none', blush:true });
    g.hl(hx-6, hy-5, 5, Gn.k); g.hl(hx+3, hy-5, 5, Gn.k);
    if (P.mouth==='open') g.rect(hx+6, hy+5, 5, 2, hex('#7a2a35'));
    const hand = { x:CX+17, y:GY-13+Math.round(sin(t*2.2+1)*1) };
    g.A.head = { x:hx, y:hy-10+(P.hat|0), w:14, cy:hy }; g.A.hand = hand; g.A.back = { x:CX-6, y:GY-18 }; g.A.body = { x:CX-18, y:GY-20, w:30, h:16 };
    if (L.hand && L.hand.draw) L.hand.draw(g, hand, P.item, P, L.hand);
    else g.part(() => { g.ovalS(hand.x-3, hand.y-3, 7, 7, ['#ffffff','#bfe9ff','#6fb6e8']); if (Math.floor(t*5)%3===0) { g.p(hand.x-4, hand.y-4, WHITE); g.p(hand.x+4, hand.y-1, WHITE); } });
    g.part(() => { g.rect(hand.x-4, hand.y+2, 4, 3, Gn.b); g.p(hand.x-4, hand.y+4, Au.b); g.p(hand.x-2, hand.y+4, Au.b); });
    if (L.head && L.head.draw) L.head.draw(g, g.A.head, P, L.head);
  } });

CH.samuraiDraw = samuraiDraw; CH.ALL = ALL; CH.ROUND = ROUND;
})();
