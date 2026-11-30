/* ことばの旅人 — equipment catalog.
   Slots: head (hats), top (robes / armor / shirts), legs (trousers + footwear),
          hand (swords, staffs, playful things), back (banners, bundles, wings), fx (auras + trails).
   To add an item: JV.items.add({ id, slot, name, rarity, price, ... }).
     head / hand / back items supply draw(g, anchor, …);  top items supply `outfit` data;
     legs items supply `legwear` data;  fx items name a particle recipe in fx.js. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, tone = PX.tone, sin = Math.sin;
const IT = JV.items = { list: [], byId: {}, SLOTS: ['head','top','legs','hand','back','fx'] };
IT.SLOT_INFO = {
  head: { jp:'ぼうし',   en:'Hats' },
  top:  { jp:'きもの',   en:'Outfits' },
  legs: { jp:'はきもの', en:'Legwear' },
  hand: { jp:'ぶき', en:'Weapons' },
  back: { jp:'せなか',   en:'Back' },
  fx:   { jp:'オーラ',   en:'Auras' }
};
IT.add = def => { IT.list.push(def); IT.byId[def.id] = def; return def; };
/* Can this character use this item? Round characters wear shoes but not trousers, etc. */
IT.compatible = (item, charDef) => {
  if (!item || !charDef) return false;
  const s = (charDef.slots || {})[item.slot];
  if (!s) return false;
  if (item.slot === 'legs' && s === 'shoes') return !!item.shoesOnly;
  return true;
};
/* loadout {slot: itemId|null} → {slot: itemDef|null}; undefined falls back to the character's signature item */
IT.resolve = (loadout, charDef) => {
  const out = {};
  for (const slot of IT.SLOTS) {
    let id = loadout ? loadout[slot] : undefined;
    if (id === undefined && charDef && charDef.defaults) id = charDef.defaults[slot];
    const item = id ? IT.byId[id] : null;
    out[slot] = item && IT.compatible(item, charDef) ? item : null;
  }
  return out;
};

const S = C.steel, W = C.wood, G = C.gold, WH = C.white, INK = hex('#2a1f38');
const rep = (row, n) => Array(n).fill(row);
/* held items are ASCII art drawn pointing up and rotated about the grip.
   up:true keeps playful things (fans, lanterns, umbrellas) upright instead of slung low like a sword. */
const held = (rows, legend, px, py, o={}) => (g, hand, ang, P) => g.part(() => {
  const a = o.up ? (ang-2.15)*(o.swing ?? 0.45) + 0.62 : ang;
  g.stampRot(hand.x, hand.y, typeof rows==='function' ? rows(P) : rows, typeof legend==='function' ? legend(P) : legend, px, py, a);
});
const blade = (edge, flat, guard, grip, gripD, n=19) => [['..'+flat+'..'], rep('.'+edge+flat+'..', n), [guard.repeat(5)], rep('.'+grip+gripD+'..', 5)].flat();
const add = (slot, id, rarity, price, jp, en, desc, extra) => IT.add(Object.assign({ id, slot, rarity, price, name:{ jp, en }, desc }, extra));
IT._h = { held, blade, add, rep };
/* which aura (if any) a resolved loadout gives off: an equipped aura wins, then any item that carries one */
IT.auraOf = (Lr, def) => (Lr.fx && Lr.fx.fx) || ['hand','back','head','top','legs'].map(s => Lr[s] && Lr[s].aura).find(Boolean) || (def && def.aura) || null;

/* ================= HAND ================= */
IT.add({ id:'katana', slot:'hand', rarity:1, free:true, name:{ jp:'かたな', en:'Katana' }, desc:'A trusty traveling blade. Every journey begins with one.',
  draw: held(blade('s','S','g','k','K'), { s:S.l, S:S.b, g:G.b, k:hex('#3a2c4a'), K:hex('#5a456e') }, 2, 22) });
add('hand','bokken',1,100,'ぼっけん','Wooden Sword','A practice sword of white oak. Safe for dojo floors and little brothers.',
  { draw: held(blade('w','W','W','d','d',20), { w:W.l, W:W.b, d:W.d }, 2, 23) });
add('hand','uchiwa',1,130,'うちわ','Festival Fan','A round paper fan with a rising sun. Essential summer-festival equipment.',
  { draw: held(['...wwwww...','..wwwwwww..','.wwwrrrwww.','.wwrrrrrww.','wwwrrrrrwww','wwwrrrrrwww','.wwrrrrrww.','.wwwrrrwww.','..wwwwwww..','...wwwww...'].concat(rep('.....b.....',7)), { w:hex('#fff8ea'), r:C.red.b, b:W.b }, 5, 14, { up:true, swing:0.7 }) });
add('hand','dangostick',1,110,'だんごぐし','Dango Skewer','Pink, white and green. A snack and a sword, in that order.',
  { draw: held(['.ppp.','ppppp','ppppp','.ppp.','.www.','wwwww','wwwww','.www.','.ggg.','ggggg','ggggg','.ggg.'].concat(rep('..b..',7)), { p:hex('#f79ab1'), w:hex('#fff8ea'), g:hex('#9fce62'), b:W.b }, 2, 16, { up:true, swing:0.8 }) });
add('hand','bo',2,260,'たけのぼう','Bamboo Staff','Light, springy and taller than you. Good for vaulting over tricky verbs.',
  { draw: held(Array.from({length:34}, (_,i) => i%7===3 ? 'ddd' : 'gGd'), { g:hex('#b6e07a'), G:hex('#7fb84a'), d:hex('#4f8a32') }, 1, 20) });
add('hand','kazaguruma',2,300,'かざぐるま','Pinwheel','Spins in the slightest breeze — and whenever you run.',
  { draw: held(P => (Math.floor(P.t*(P.air?16:6))%2 ?
      ['.....r.....','....rrr....','....rrr....','.....r.....','.bb..o..yy.','bbbboooyyyy','.bb..o..yy.','.....g.....','....ggg....','....ggg....','.....g.....'] :
      ['.rr.....yy.','rrrr...yyyy','.rrr...yyy.','...r...y...','....ooo....','....ooo....','....ooo....','...b...g...','.bbb...ggg.','bbbb...gggg','.bb.....gg.']).concat(rep('.....k.....',9)),
    { r:C.red.b, y:G.b, b:hex('#4f8fe0'), g:hex('#6cbf4b'), o:WH, k:W.b }, 5, 17, { up:true, swing:0.6 }) });
add('hand','chochin',2,420,'ちょうちん','Paper Lantern','A warm little light on a stick for walking home after the fireworks.',
  { draw: held(P => ['.kkkkkk..','.k....k..','.k...ddd.','.k..rryrr','.k..ryyyr','.k..r'+(Math.floor(P.t*6)%4?'yyy':'YYY')+'r','.k..ryyyr','.k..rryrr','.k...ddd.','.k....y..'].concat(rep('.k.......',12)), { k:W.b, d:INK, r:C.red.b, y:hex('#ffd24a'), Y:hex('#fff3a8') }, 1, 19, { up:true, swing:0.5 }) });
add('hand','tsurizao',2,380,'つりざお','Fishing Rod','Comes with one very patient koi who has clearly been caught before.',
  { draw: held(['..kllll......','..k....l.....','..k.....l....','..k.....l....','..k.....l....','..k.....l....','..k...rrwrr.w','..k..rwrrwrrw','..k...rrwrr.w'].concat(rep('..k..........',14)), { k:W.b, l:hex('#e8e8f0'), r:hex('#f0564e'), w:WH }, 2, 20, { up:true, swing:0.5 }) });
add('hand','kanabo',3,800,'かなぼう','Oni Club','A studded iron club. Mostly used for cracking walnuts.',
  { draw: held(['.kkkkk.','kksKkkk','kKkkksk','kskKkkk','kKkkskk','kksKkkk','kKkkksk','.ksKkk.','.kKkkk.','.kkksk.','..kKk..','..kKk..'].concat(rep('..wWw..',9)), { k:hex('#3d3a52'), K:hex('#5a5674'), s:hex('#c9cddc'), w:W.d, W:W.b }, 3, 18) });
add('hand','naginata',3,850,'なぎなた','Naginata','A long curved pole-blade with a scarlet tassel. Elegant and far-reaching.',
  { draw: held(['...s.','..sS.','..sS.','.sSS.','.sSS.','.sSS.','.sS..','.sS..','.gg..','.rk..','.rk..'].concat(rep('..k..',24)), { s:S.l, S:S.b, g:G.b, r:C.red.b, k:W.b }, 2, 24) });
add('hand','wagasa',3,900,'わがさ','Paper Umbrella','Oiled paper and bamboo. Makes the sound of rain feel like applause.',
  { draw: held(['.........rrrrr.........','......rrrRrrrRrrr......','....rrRrrrRrRrrrRrr....','..rrrRrrrrRrRrrrrRrrr..','.rrrRrrrrrRrRrrrrrRrrr.','rrrRrrrrrrRrRrrrrrrRrrr','c..c...c...k...c...c..c'].concat(rep('...........k...........',15)), { r:C.red.b, R:C.red.d, c:hex('#fff3d0'), k:W.b }, 11, 19, { up:true, swing:0.25 }) });
add('hand','kozuchi',4,2000,'うちでのこづち','Lucky Mallet','The magic mallet of legend. One tap is said to make koban rain.',
  { sheen:true, draw: held(['.ggggggggg.','gGGGGGGGGGg','gGGrGGGrGGg','gGGGGGGGGGg','gGGGGGGGGGg','.ggggggggg.'].concat(rep('.....k.....',11), ['....rkr....']), { g:G.d, G:G.b, r:C.red.b, k:W.b }, 5, 15, { up:true, swing:0.9 }) });
add('hand','raijin',4,2300,'らいじんとう','Thunder Blade','Forged in a summer storm. It hums when a streak is about to begin.',
  { draw(g, hand, ang, P){ const f = Math.floor(P.t*12)%3; held(blade('s','S','g','k','K',21), { s:f?hex('#fff7a8'):WH, S:f===1?hex('#ffe04a'):hex('#ffd000'), g:hex('#6fd0ff'), k:hex('#2b3350'), K:hex('#4a5680') }, 2, 24)(g, hand, ang, P);
      const k = Math.floor(P.t*9), d = 6+(k*7)%14, a = ang; g.p(Math.round(hand.x+sin(a)*d+((k*5)%5)-2), Math.round(hand.y-Math.cos(a)*d+((k*3)%5)-2), hex('#fff7a8')); } });
add('hand','sakurablade',5,5200,'せんぼんざくら','Thousand-Petal Blade','A blade of pressed blossoms that never wilts. Petals drift from every swing.',
  { aura:'petals', draw(g, hand, ang, P){ const f = Math.floor(P.t*5)%4; held(blade('s','S','g','k','K',21), { s:f===0?WH:hex('#ffe3ec'), S:hex(['#ffb3c8','#ff9fbb','#ffc6d6','#ff9fbb'][f]), g:G.b, k:hex('#7a2a4f'), K:hex('#a84a70') }, 2, 24)(g, hand, ang, P); } });

/* ================= HEAD ================= */
const hat = (id, rarity, price, jp, en, desc, draw, extra) => add('head', id, rarity, price, jp, en, desc, Object.assign({ draw }, extra));
hat('hachimaki',1,120,'はちまき','Headband','Tie it tight when it is time to get serious.',
  (g, a, P) => { const f = Math.floor(P.t*6)%2, hw = (a.w>>1)+2; g.part(() => { g.rect(a.x-hw, a.y+3, hw*2, 3, WH); g.hl(a.x-hw, a.y+5, hw*2, hex('#d9cdb6')); g.rect(a.x-1, a.y+3, 3, 3, C.red.b);
    g.line(a.x-hw, a.y+4, a.x-hw-6, a.y+2+f, WH, 2); g.line(a.x-hw, a.y+5, a.x-hw-6, a.y+8-f, hex('#d9cdb6'), 2); }); });
hat('tenugui',1,100,'てぬぐい','Onsen Towel','Folded just so. The proper way to relax in a hot spring.',
  (g, a) => g.part(() => { g.rrectS(a.x-7, a.y-2, 14, 5, 2, C.paper); g.hl(a.x-6, a.y, 12, hex('#6aa6e8')); g.rect(a.x+5, a.y+2, 3, 3, C.paper.b); }));
hat('kasa',1,150,'すげがさ','Straw Hat','A traveler\'s woven hat. Keeps off sun, rain, and falling verbs.',
  (g, a) => { const Sr = C.straw, hw = (a.w>>1)+8; g.part(() => { for (let j=0;j<9;j++){ const half = 2.5+j*(hw-2.5)/8; for (let i=Math.round(-half); i<Math.round(half); i++){ const u=i/half; g.p(a.x+i, a.y-5+j, j===8?Sr.k:u>0.45?Sr.d:(u<-0.3)?Sr.l:((i*3+j*5)&7)===0?Sr.d:Sr.b); } } g.hl(a.x-1, a.y-6, 3, Sr.d); }); });
hat('nekomimi',2,350,'ねこみみ','Cat Ears','Instantly 40% cuter. Scientifically unproven, universally agreed.',
  (g, a, P) => { const hw = (a.w>>1)-1; g.part(() => { [-1,1].forEach(s => { const x = a.x+s*hw; g.poly([[x-4,a.y+3],[x+s,a.y-6-(P.ear|0)],[x+s+1,a.y-6-(P.ear|0)],[x+4,a.y+3]], INK); g.poly([[x-2,a.y+3],[x+s,a.y-2],[x+2,a.y+3]], hex('#f7a8b8')); }); g.hl(a.x-hw, a.y+3, hw*2, INK); }); });
hat('kaerubou',2,420,'かえるぼうし','Frog Cap','A rainy-day cap with two watchful eyes. Ribbit optional.',
  (g, a) => { const F = ramp(['#a6e06a','#6cbf4b','#3f8f3a']), hw = (a.w>>1)+2; g.part(() => { g.ovalS(a.x-hw+1, a.y-7, 8, 8, F); g.ovalS(a.x+hw-9, a.y-7, 8, 8, F); g.dome(a.x-hw, a.y-3, hw*2, 8, F); g.rect(a.x-hw-1, a.y+4, hw*2+2, 2, F.d);
    g.rect(a.x-hw+3, a.y-5, 3, 3, WH); g.rect(a.x+hw-6, a.y-5, 3, 3, WH); g.p(a.x-hw+4, a.y-4, INK); g.p(a.x+hw-5, a.y-4, INK); }); });
hat('kanzashi',2,380,'はなかんざし','Blossom Hairpin','Silk sakura with trailing petals for festival days.',
  (g, a, P) => { const x = a.x-(a.w>>1)+1, y = a.y+2, pk = hex('#f79ab1'), sw = Math.round(sin(P.t*4)); g.part(() => { [[0,0],[5,-3],[4,3]].forEach(([dx,dy]) => g.stamp(x+dx-2, y+dy-2, ['.p.p.','ppppp','.pyp.','ppppp','.p.p.'], { p:pk, y:G.b })); });
    g.p(x-1+sw, y+5, pk); g.p(x-1, y+7, hex('#ffd6e2')); g.p(x+1-sw, y+6, pk); });
hat('kitsunemen',2,400,'きつねのおめん','Fox Mask','Worn on the side of the head, festival-style.',
  (g, a) => g.part(() => g.stamp(a.x+(a.w>>1)-7, a.y-5, ['w.......w','ww.....ww','wrw...wrw','wwwwwwwww','wkwwwwwkw','wwrwwwrww','.wwwkwww.','..wrwrw..','...www...'], { w:hex('#fffaf0'), r:C.red.b, k:INK })));
hat('jingasa',3,800,'じんがさ','Lacquered War Hat','Black lacquer with a golden crest. Worn by captains on the march.',
  (g, a) => { const K = C.black, hw = (a.w>>1)+7; g.part(() => { for (let j=0;j<6;j++){ const half = 3+j*(hw-3)/5; g.hl(Math.round(a.x-half), a.y-2+j, Math.round(half*2), j===5?G.b:j<2?K.l:K.b); } g.rect(a.x-2, a.y, 4, 3, G.b); g.p(a.x-2, a.y, G.l); g.hl(a.x-1, a.y-3, 2, G.d); }); });
hat('eboshi',3,750,'えぼし','Court Hat','A tall hat from the Heian court. Makes any sentence sound like poetry.',
  (g, a) => { const K = C.black; g.part(() => { g.rrectS(a.x-5, a.y-13, 10, 16, 4, K); g.rect(a.x-7, a.y+1, 14, 3, K.b); g.hl(a.x-7, a.y+3, 14, K.k); g.vl(a.x-2, a.y-11, 9, K.l); g.p(a.x-7, a.y+4, WH); g.p(a.x+6, a.y+4, WH); }); });
hat('kabuto',4,2200,'しょうぐんのかぶと','Shogun\'s Helm','Golden horns, lacquered plates. Reserved for those who lead from the front.',
  (g, a, P) => { const A1 = ramp(['#4a5069','#2b2e44','#1a1b2e','#0f0f1c']), hw = (a.w>>1)+3;
    g.part(() => { [a.x-hw-4, a.x+hw-3].forEach(fx => { g.rrectS(fx, a.y+4, 7, 10, 2, A1); g.hl(fx+1, a.y+7, 5, G.b); g.hl(fx+1, a.y+10, 5, G.b); }); });
    g.part(() => { g.dome(a.x-hw, a.y-4, hw*2, 10, A1); g.rect(a.x-hw, a.y+5, hw*2, 3, A1.k); g.hl(a.x-hw, a.y+5, hw*2, G.b); g.rect(a.x-2, a.y+2, 4, 4, G.b); });
    g.part(() => g.stamp(a.x-7, a.y-10, ['G.............G','GG...........GG','GG...........GG','.GGG.......GGG.','..GGGG...GGGG..','....GGGgGGG....','......GgG......'], { G:G.b, g:G.d }));
    R.sheen(g, a.x-10, a.y-12, 20, 10, P.t, G); }, { sheen:true });
hat('orizuru',4,2000,'おりづる','Paper Crane','An origami crane that has decided your head is its nest. It flaps when you jump.',
  (g, a, P) => { const up = P.air || Math.floor(P.t*3)%4===0, y = a.y-9+Math.round(sin(P.t*3)); g.part(() => g.stamp(a.x-7, y, up ?
      ['..w.......w..','..ww.....ww..','..www...www..','...wwwwwww...','r..sswwwss...','.wwwwwwwwwww.','....wwsww....','.....www.....'] :
      ['.............','.............','r............','.ww.wwwww....','..wwwwwwwwwww','.wwsswwwssw..','ww..wwsww....','.....www.....'], { w:WH, s:hex('#d6dcec'), r:C.red.b })); });
hat('tsukikanmuri',5,5000,'つきのかんむり','Moon Crown','A sliver of the harvest moon that follows you home. Stars gather around it.',
  (g, a, P) => { const y = a.y-12+Math.round(sin(P.t*2.4)*1.5), k = Math.floor(P.t*4); g.part(() => g.stamp(a.x-6, y, ['....yyyY.....','..yyY........','.yyY.........','.yyY.........','.yyyY........','..yyyyYY...Y.','....yyyyyyY..'], { y:hex('#fff3a8'), Y:G.b }));
    [[9,-2],[-9,3],[6,7],[-5,-4]].forEach(([dx,dy],i) => { if ((k+i)%4<2) { g.p(a.x+dx, y+dy, WH); if ((k+i)%4===0) { g.p(a.x+dx-1, y+dy, hex('#fff3a8')); g.p(a.x+dx+1, y+dy, hex('#fff3a8')); g.p(a.x+dx, y+dy-1, hex('#fff3a8')); g.p(a.x+dx, y+dy+1, hex('#fff3a8')); } } }); });

/* ================= TOP ================= */
const top = (id, rarity, price, jp, en, desc, outfit) => add('top', id, rarity, price, jp, en, desc, { outfit });
top('happi',1,160,'はっぴ','Festival Happi','The short coat of festival drummers and float-pullers.', { body:'#2b63c6', collar:'#ffffff', sleeve:'#2b63c6', belt:'#ffffff', under:'#f4f1ea' });
top('yukata_nami',1,180,'なみのゆかた','Wave Yukata','Cool cotton printed with endless waves — seigaiha, a wish for calm seas.', { body:'#2f4f9f', collar:'#ffffff', sleeve:'#2f4f9f', belt:'#e6b33c', wide:true, pattern:{ fn:'seigaiha', col:'#6f93dd' } });
top('dogi',2,300,'どうぎ','Dojo Uniform','Crisp white cotton and a black belt you definitely earned.', { body:'#f8f4ec', collar:'#d9cdb6', sleeve:'#f8f4ec', belt:'#2b2e44', knot:'#2b2e44' });
top('jinbei',2,320,'じんべい','Matcha Jinbei','Loose summer wear in tea-field green.', { body:'#6f9a45', collar:'#f3ecd0', sleeve:'#6f9a45', belt:'#4a6f2b', pattern:{ fn:'pinstripe', col:'#86b25a' } });
top('yukata_sakura',2,380,'さくらのゆかた','Sakura Yukata','Soft pink with scattered blossoms and a plum sash.', { body:'#f7a9c0', collar:'#ffffff', sleeve:'#f7a9c0', belt:'#7a4b9a', wide:true, pattern:{ fn:'sakura', col:'#ffffff' } });
top('haori_ichimatsu',2,400,'いちまつのはおり','Checkered Haori','Ichimatsu checks: an old pattern that means prosperity without end.', { body:'#1f8a84', collar:'#f3ecd0', sleeve:'#1f8a84', belt:'#f3ecd0', pattern:{ fn:'ichimatsu', col:'#f3ecd0' } });
top('yagasuri',3,800,'やがすり','Arrow-Feather Kimono','Arrow feathers fly straight and never return — a pattern for brave beginnings.', { body:'#7a4b9a', collar:'#ffffff', sleeve:'#7a4b9a', belt:'#f2bf3e', wide:true, pattern:{ fn:'yagasuri', col:'#f3e6ff' } });
top('miko',3,850,'みこしょうぞく','Shrine Robes','White above and scarlet below, as worn by shrine attendants.', { body:'#ffffff', collar:'#d83f2c', sleeve:'#ffffff', belt:'#d83f2c', skirt:'#d83f2c', wide:true, under:'#f4f1ea' });
top('yoroi',3,950,'うるしのよろい','Lacquered Armor','Scarlet plates laced with gold cord. Heavier than it looks, prouder than it sounds.', { kind:'armor', body:'#c2342f', trim:C.gold, sleeve:'#2c3350', shoulder:'#e2574a', belt:'#2c3350', skirt:'#c2342f' });
top('hoshi',4,2200,'ほしぞらのきもの','Starlight Kimono','Woven from a clear winter night. The stars are in slightly different places each time you look.', { body:'#1f2a5c', collar:'#bcd0ff', sleeve:'#1f2a5c', belt:'#bcd0ff', wide:true, sheen:true, pattern:{ fn:'stars', col:'#fff3a8' } });
top('shogun',4,2400,'こがねのよろい','Golden Armor','Mirror-bright armor fit for a shogun. Squints are a common side effect.', { kind:'armor', body:'#e2a92a', trim:'#fff0a0', sleeve:'#3a2c4a', shoulder:'#f2bf3e', belt:'#c8372f', skirt:'#e2a92a', sheen:true });
top('niji',5,5500,'にじのはごろも','Rainbow Robe','A celestial robe that drifted down after the rain. It cannot decide on a color and never will.', { body:'#ff8a8a', collar:'#ffffff', sleeve:'#ffffff', belt:'#ffffff', wide:true, rainbow:true });

/* ================= LEGS ================= */
const legs = (id, rarity, price, jp, en, desc, legwear, shoesOnly) => add('legs', id, rarity, price, jp, en, desc, { legwear, shoesOnly });
legs('zori',1,80,'ぞうり','Straw Sandals','Light woven sandals. Good for a thousand miles, or a quick trip to the shop.', { shoe:{ style:'zori', ramp:C.straw } }, true);
legs('tabi',1,100,'しろたび','White Tabi','Split-toe socks, soft and silent on tatami.', { shoe:{ style:'tabi', ramp:'#fbf8f0' } }, true);
legs('geta',1,120,'げた','Wooden Geta','Karan-koron, karan-koron — the sound of a summer evening.', { shoe:{ style:'geta', ramp:C.wood } }, true);
legs('nagagutsu',2,280,'ながぐつ','Rain Boots','Bright yellow and puddle-proof.', { shoe:{ style:'boot', ramp:'#f2c63e' } }, true);
legs('hakama_kon',2,350,'こんのはかま','Navy Hakama','Pleated trousers for archery, kendo and looking composed.', { hakama:'#27407d', leg:'#27407d', shoe:{ style:'zori', ramp:C.straw } });
legs('suneate',2,420,'すねあて','Iron Greaves','Shin guards for long marches and low tables.', { leg:'#2c3350', shoe:{ style:'boot', ramp:'#8b9db3' } });
legs('hakama_aka',3,700,'ひのはかま','Scarlet Hakama','Vivid red pleats with white tabi — shrine-day best.', { hakama:'#d83f2c', leg:'#d83f2c', shoe:{ style:'tabi', ramp:'#fbf8f0' } });
legs('torapants',3,780,'とらのパンツ','Tiger Pants','Famously sturdy. Oni wear them for a thousand years without a single tear.', { hakama:'#f2bf3e', leg:'#f2bf3e', shoe:{ style:'bare' } });
legs('kumo',4,2100,'くものくつ','Cloud Steps','Little clouds that carry you a finger-width above the ground.', { shoe:{ style:'cloud' } }, true);

/* ================= BACK ================= */
const back = (id, rarity, price, jp, en, desc, draw, extra) => add('back', id, rarity, price, jp, en, desc, Object.assign({ draw }, extra));
back('furoshiki',1,140,'ふろしき','Travel Bundle','Everything you own, tied up in one clever cloth.',
  (g, a) => { const F = ramp(['#8fce62','#5fa544','#3d7a33']); g.part(() => { g.ovalS(a.x-15, a.y-5, 14, 13, F); g.mark(a.x-15, a.y-5, 14, 13, F, ['#ffffff','#f3ecd0','#cfc7a8'], (i,j) => ((i*5+j*3)%7)===0); g.rect(a.x-6, a.y-2, 5, 3, F.d); }); });
back('koura',2,350,'かめのこうら','Turtle Shell','Borrowed from a kappa. Please return it by Friday.',
  (g, a) => { const Sh = ramp(['#b98f58','#8a6a3a','#5f4526']); g.part(() => { g.ovalS(a.x-14, a.y-4, 28, 20, Sh); [[-7,2],[3,2],[-2,8],[-10,9],[7,9]].forEach(([dx,dy]) => g.rect(a.x+dx, a.y+dy, 3, 2, Sh.d)); }); });
back('sashimono',2,380,'はたさしもの','Battle Banner','A tall banner so friends can always find you.',
  (g, a, P) => g.part(() => { const x = a.x-7, top = a.y-34; g.vl(x, top, 38, W.b); g.vl(x+1, top, 38, W.d);
    for (let j=0;j<18;j++){ const off = Math.round(sin(P.t*5 - j*0.45)*1.2*(j/18)); for (let i=0;i<11;i++) g.p(x-11+i+off, top+1+j, (j>5&&j<12&&i>2&&i<8&&Math.hypot(i-5,j-8.5)<3.2) ? C.red.b : (i===0||j===17) ? hex('#d9cdb6') : WH); } }));
back('taiko',3,780,'たいこ','Festival Drum','Don! Don! Don-don-don! It keeps time with your streak.',
  (g, a) => { const Wd = ramp(['#c97a4a','#a2562f','#743a1f']); g.part(() => { g.ovalS(a.x-15, a.y-6, 30, 26, Wd); g.oval(a.x-12, a.y-3, 24, 20, hex('#f8f0dc')); g.oval(a.x-4, a.y+3, 8, 8, C.red.b); g.p(a.x-1, a.y+6, WH); for (let k=0;k<8;k++){ const an = k*Math.PI/4; g.p(Math.round(a.x+Math.cos(an)*13.5), Math.round(a.y+7+Math.sin(an)*11.5), G.b); } }); });
back('koinobori',3,820,'こいのぼり','Carp Streamers','Carp that swim up waterfalls become dragons. These two are practicing.',
  (g, a, P) => g.part(() => { const x = a.x-6, top = a.y-36; g.vl(x, top, 40, W.b); g.p(x, top-1, G.b); g.p(x-1, top-2, G.b); g.p(x+1, top-2, G.b);
    [[0,C.red],[9,ramp(['#8fc2ff','#4f8fe0','#2f62b0'])]].forEach(([dy,K]) => { for (let i=0;i<15;i++){ const off = Math.round(sin(P.t*6 - i*0.5 + dy)*1.5*(i/15)), h = i<11 ? 5 : 5-(i-10); for (let j=0;j<h;j++) g.p(x-1-i, top+2+dy+j+off+(i>=11?(i-10)>>1:0), i===1&&j===1 ? INK : i<3 ? WH : (i%3===0 ? K.d : K.b)); } }); }));
back('tsubasa',4,2400,'つるのつばさ','Crane Wings','Feather-light wings that spread whenever you leap.',
  (g, a, P) => { const Wg = ramp(['#ffffff','#f6f7fb','#cdd3e2']), up = P.air ? 1 : (sin(P.t*2)>0.7 ? 0.5 : 0); g.part(() => { [-1,1].forEach(s => { const bx = a.x+s*4, tip = [bx+s*(15+up*3), a.y-3-up*12];
      g.poly([[bx,a.y-2],[tip[0],tip[1]],[bx+s*14,a.y+6-up*4],[bx+s*9,a.y+9-up*2],[bx,a.y+7]], Wg.b); }); g.rim(a.x-24, a.y-18, 48, 30, Wg);
      [-1,1].forEach(s => { g.p(a.x+s*(17+up*3), a.y-3-up*12, INK); g.p(a.x+s*(16+up*3), a.y-2-up*12, INK); }); }); });
back('raijindaiko',5,5000,'らいじんのたいこ','Thunder God\'s Drums','The ring of drums the thunder god plays across the sky. Lightning not included. (It is included.)',
  (g, a, P) => { const k = Math.floor(P.t*10); g.part(() => { for (let i=0;i<6;i++){ const an = Math.PI*(1.08+i*0.168), x = Math.round(a.x+Math.cos(an)*21), y = Math.round(a.y-3+Math.sin(an)*21);
      g.ovalS(x-3, y-3, 7, 7, ['#ffe08a','#f2bf3e','#b57e17']); g.p(x, y, (k+i)%6===0 ? WH : C.red.b); if (i<5) { const an2 = an+0.084; g.p(Math.round(a.x+Math.cos(an2)*21), Math.round(a.y-3+Math.sin(an2)*21), hex('#6a3f9a')); } } });
    if (k%5===0) { const i = (k*7)%6, an = Math.PI*(1.08+i*0.168), x = a.x+Math.cos(an)*26, y = a.y-3+Math.sin(an)*26; g.line(x, y, x+2, y-3, hex('#fff7a8')); g.line(x+2, y-3, x-1, y-5, hex('#fff7a8')); } }, { aura:'spark' });

/* ================= FX (particle recipes live in fx.js) ================= */
const fx = (id, rarity, price, jp, en, desc) => add('fx', id, rarity, price, jp, en, desc, { fx:id });
fx('shabon',1,160,'しゃぼんだま','Soap Bubbles','Wobbly rainbows that drift up and pop on the clouds.');
fx('onpu',2,350,'おんぷ','Festival Music','A little melody follows you everywhere. Mostly in tune.');
fx('petals',2,400,'はなふぶき','Sakura Breeze','A private blizzard of cherry petals, even in winter.');
fx('leaves',2,400,'おちば','Autumn Leaves','Crimson maple leaves that swirl around your heels.');
fx('snow',3,850,'こなゆき','Powder Snow','Soft flakes from a Hokkaido morning. Never melts, never piles up.');
fx('hotaru',3,900,'ほたる','Fireflies','Tiny lanterns that blink in a rhythm only they understand.');
fx('sparkle',3,950,'きらきら','Star Sparkles','The twinkle that follows a truly excellent answer.');
fx('inazuma',4,2200,'いなずま','Thunder Aura','Crackling static. Mind the doorknobs.');
fx('foxfire',4,2300,'きつねび','Spirit Flames','Cool blue flames that light the way without burning.');
fx('nijitrail',5,5500,'にじのみち','Rainbow Road','Every step leaves a ribbon of color hanging in the air.');
fx('koi',5,6000,'たましいのこい','Spirit Koi','Two ghostly koi, one red and one white, that swim in slow circles around you.');
})();
