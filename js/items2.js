/* ことばの旅人 — catalog, part two: the big expansion (30+ pieces in every slot),
   the showier epic / legendary blades, and the secret rewards hidden behind the hardest challenges.
   Mostly small generators (a banner in any color, wings in any palette…) fed by tables. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, tone = PX.tone, sin = Math.sin, cos = Math.cos;
const IT = JV.items, { held, blade, add, rep } = IT._h;
const S = C.steel, W = C.wood, G = C.gold, WH = C.white, INK = hex('#2a1f38');
const BASE = [0, 110, 380, 900, 2200, 5000], STEP = [0, 12, 35, 60, 150, 500], n = {};
const price = r => { n[r] = (n[r]||0) + 1; return BASE[r] + STEP[r]*(n[r] % 9); };
const mk = (slot, id, r, jp, en, desc, extra) => add(slot, id, r, price(r), jp, en, desc, extra);

/* ================= BLADES ================= */
/* frames: palettes cycled over time. sparks: colors of little motes that dance along the edge. */
function fancy(id, r, jp, en, desc, frames, o={}){
  const len = o.len || 21, rows = blade('s','S','g','k','K', len), speed = o.speed || 7;
  return mk('hand', id, r, jp, en, desc, { aura:o.aura, draw(g, hand, ang, P){
    const f = frames[Math.floor(P.t*speed) % frames.length];
    held(rows, { s:hex(f[0]), S:hex(f[1]), g:hex(o.guard||'#f2bf3e'), k:hex(o.grip||'#3a2c4a'), K:hex(o.grip2||'#5a456e') }, 2, len+3)(g, hand, ang, P);
    if (o.sparks) { const k = Math.floor(P.t*11); for (let i=0;i<(o.count||3);i++){ const d = 5 + ((k*7+i*11) % (len-2)), side = ((k+i*3)%5)-2;
        g.p(Math.round(hand.x + sin(ang)*d + cos(ang)*side), Math.round(hand.y - cos(ang)*d + sin(ang)*side), hex(o.sparks[(k+i)%o.sparks.length])); } }
    if (o.bolt) { const k = Math.floor(P.t*14); for (let d=4; d<len+2; d+=2){ const side = (((k+d)*7)%5)-2; g.p(Math.round(hand.x + sin(ang)*d + cos(ang)*side), Math.round(hand.y - cos(ang)*d + sin(ang)*side), hex(d%4 ? '#fff7a8' : '#ffffff')); }
      if (k%3===0) { const tx = hand.x + sin(ang)*(len+4), ty = hand.y - cos(ang)*(len+4); g.line(tx, ty, tx+3, ty-4, hex('#fff7a8')); g.line(tx+3, ty-4, tx, ty-7, hex('#ffffff')); g.line(tx, ty, tx-4, ty-2, hex('#9fe4ff')); } }
  } });
}
/* the Thunder Blade, now properly stormy */
(() => { const old = IT.byId.raijin; const i = IT.list.indexOf(old); IT.list.splice(i, 1); delete IT.byId.raijin;
  const t = fancy('raijin', 4, 'らいじんとう', 'Thunder Blade', 'Forged in a summer storm. Lightning crawls up the edge and leaps from the tip.', [['#ffffff','#ffe04a'],['#fff7a8','#ffd000'],['#9fe4ff','#fff7a8']], { bolt:true, speed:12, guard:'#6fd0ff', grip:'#2b3350', grip2:'#4a5680', aura:'inazuma', len:22 });
  t.price = old.price; })();
fancy('tanto', 1, 'たんとう', 'Tantō', 'A short, honest dagger. Good for fruit and for emergencies.', [['#ffffff','#dfe7ee']], { len:10 });
fancy('wakizashi', 2, 'わきざし', 'Wakizashi', 'The companion sword — shorter, quicker, always at your side.', [['#ffffff','#dfe7ee']], { len:15, guard:'#c88a1c' });
fancy('nodachi', 3, 'のだち', 'Great Nodachi', 'A field sword as long as its owner is tall. Swing responsibly.', [['#ffffff','#cfd9e4']], { len:27, guard:'#2b2e44' });
fancy('akatsuki', 3, 'あかつきまる', 'Daybreak Edge', 'Tempered at sunrise; the steel never lost its blush.', [['#ffe3d6','#ff8a6a'],['#fff0e6','#ff9f7a']], { speed:3, guard:'#ffd24a' });
fancy('koori', 4, 'ひょうじん', 'Frost Fang', 'Cold enough to make your breath show. Snowflakes cling to the edge.', [['#ffffff','#9fe4ff'],['#e8fbff','#6fc8f5']], { speed:4, sparks:['#ffffff','#bfe9ff'], guard:'#bfe9ff', grip:'#27407d', grip2:'#4f8fe0', aura:'snow', len:22 });
fancy('homura', 4, 'ほむら', 'Blazing Homura', 'A blade that remembers the forge. Embers trail every swing.', [['#fff3a8','#ff9a3a'],['#ffd24a','#f0564e'],['#ffffff','#ffb347']], { speed:9, sparks:['#ffd24a','#ff7a3a','#fff3a8'], count:4, guard:'#7a1f24', grip:'#3a1a1a', grip2:'#7a2a2a', len:22 });
fancy('yamikiri', 4, 'やみきり', 'Night Cutter', 'Drinks the light around it. Stars appear where it passes.', [['#c9a6ff','#5a3fa0'],['#e6d6ff','#7a52c8']], { speed:3, sparks:['#ffffff','#c9a6ff'], guard:'#c9a6ff', grip:'#1b1830', grip2:'#3a2f5f', len:22 });
fancy('tsukikage', 5, 'つきかげ', 'Moonshadow', 'Polished with moonlight for a hundred nights. It glows softly and scatters stardust.', [['#ffffff','#fff3a8'],['#fffbe0','#ffe9a8'],['#ffffff','#e8f4ff']], { speed:4, sparks:['#ffffff','#fff3a8','#bfe9ff'], count:5, guard:'#ffffff', grip:'#27407d', grip2:'#7fa6ea', aura:'sparkle', len:24 });
fancy('ryusei', 5, 'りゅうせいけん', 'Meteor Blade', 'Hammered from a fallen star. Every color of the night sky runs along its edge.', [['#ffd6f2','#ff7ac8'],['#fff3a8','#ffb347'],['#d6ffd9','#5fd08a'],['#bfe9ff','#4f8fe0'],['#e6d6ff','#a45fd6']], { speed:6, sparks:['#ffffff','#fff3a8','#ffd6f2','#bfe9ff'], count:6, guard:'#ffffff', grip:'#1f2a5c', grip2:'#4f5fa8', aura:'nijitrail', len:24 });
mk('hand','kendama',1,'けんだま','Kendama','Cup, ball and string. Harder than any て-form.', { draw: held(['.rrr.','rrrrr','rrrrr','.rrr.','..w..','wwwww','.www.','..w..','.www.','..w..','..w..','..w..'], { r:C.red.b, w:W.b }, 2, 10, { up:true, swing:0.8 }) });
mk('hand','ringoame',1,'りんごあめ','Candy Apple','Festival-red and impossibly shiny. Do not swing near kimono.', { draw: held(['.rrrr.','rRrrrr','rrrrrr','rrrrrr','.rrrr.','..ww..'].concat(rep('..ww..',8)), { r:hex('#e0352e'), R:hex('#ffb0a0'), w:hex('#f3e2c2') }, 2, 11, { up:true, swing:0.7 }) });
mk('hand','shamoji',1,'しゃもじ','Rice Paddle','For serving rice — and, in a pinch, justice.', { draw: held(['.www.','wwwww','wwwww','wwwww','wwwww','.www.'].concat(rep('..w..',9)), { w:hex('#e8cfa0') }, 2, 12, { up:true, swing:0.8 }) });
mk('hand','houki',1,'たけぼうき','Bamboo Broom','Sweeps leaves, temple steps and wrong answers.', { draw: held(rep('...k...',16).concat(['..rrr..','.yyyyy.','yyyyyyy','yyyyyyy','y.y.y.y','y.y.y.y']), { k:W.b, r:C.red.b, y:C.straw.b }, 3, 9) });
mk('hand','daikonbo',1,'だいこん','Mighty Daikon','Freshly pulled. Surprisingly well balanced.', { draw: held(['.g.g.','ggggg','.ggg.','.www.','wwwww','wwwww','wwwww','wwwww','wwwww','.www.','.www.','..w..','..w..'], { g:hex('#6cbf4b'), w:hex('#fbf8f0') }, 2, 11, { up:true, swing:0.9 }) });
mk('hand','kuwa',2,'くわ','Garden Hoe','Every good harvest starts with one of these.', { draw: held(['sssss.','sssss.','.sk...'].concat(rep('..k...',22)), { s:S.b, k:W.b }, 2, 18) });
mk('hand','yari',2,'やり','Yari Spear','Straight, simple, and longer than any argument.', { draw: held(['..s..','.sSs.','.sSs.','.sSs.','..S..','.ggg.'].concat(rep('..k..',28)), { s:S.l, S:S.b, g:G.b, k:W.b }, 2, 24) });
mk('hand','tessen',2,'てっせん','Iron Fan','Looks like a fan. Is not only a fan.', { draw: held(['k...k...k','kk..k..kk','.kk.k.kk.','.kkrkrkk.','..kkkkk..','...kkk...','....k....','....k....','....g....'], { k:hex('#3d3a52'), r:C.red.b, g:G.b }, 4, 8, { up:true, swing:0.9 }) });
mk('hand','hanabi',3,'せんこうはなび','Sparkler','A tiny firework that crackles as long as your streak lasts.', { aura:'sparkle', draw(g, hand, ang, P){ held(rep('.k.',18), { k:hex('#8a5a34') }, 1, 14, { up:true, swing:0.6 })(g, hand, ang, P);
    const a = (ang-2.15)*0.6+0.62, tx = hand.x + sin(a)*15, ty = hand.y - cos(a)*15, k = Math.floor(P.t*14); for (let i=0;i<6;i++){ const an = (k*1.7+i*1.05), d = 2+((k+i*3)%4); g.p(Math.round(tx+cos(an)*d), Math.round(ty+sin(an)*d), hex(i%2 ? '#fff3a8' : '#ff9a3a')); } g.p(Math.round(tx), Math.round(ty), WH); } });
mk('hand','biwa',3,'びわ','Biwa Lute','Four strings and a thousand old stories.', { draw: held(['...kk...','...kk...','...kk...','...kk...','...kk...','..wwww..','.wwwwww.','wwwwwwww','wwwyywww','wwwyywww','wwwwwwww','.wwwwww.','..wwww..'], { k:hex('#5a3524'), w:hex('#b97a45'), y:hex('#fff3d0') }, 3, 5, { up:true, swing:0.4 }) });

/* ================= HATS ================= */
const band = (id, r, jp, en, desc, col, dot) => mk('head', id, r, jp, en, desc, { draw(g, a, P){ const K = ramp(col), f = Math.floor(P.t*6)%2, hw = (a.w>>1)+2; g.part(() => { g.rect(a.x-hw, a.y+3, hw*2, 3, K.b); g.hl(a.x-hw, a.y+5, hw*2, K.d); g.hl(a.x-hw, a.y+3, hw, K.l); if (dot) g.rect(a.x-1, a.y+3, 3, 3, hex(dot));
    g.line(a.x-hw, a.y+4, a.x-hw-6, a.y+2+f, K.b, 2); g.line(a.x-hw, a.y+5, a.x-hw-6, a.y+8-f, K.d, 2); }); } });
band('hachi_aka',1,'あかはちまき','Red Headband','For days that need extra courage.','#d83f2c');
band('hachi_ao',1,'あおはちまき','Blue Headband','Cool head, steady hands.','#2f58ad','#ffffff');
band('hachi_kuro',2,'くろはちまき','Black Headband','Worn by people who do not say much.','#2b2e44','#d83f2c');
band('hachi_kin',3,'きんのはちまき','Golden Headband','Awarded at the dojo for a hundred perfect answers.','#f2bf3e','#d83f2c');
const cone = (id, r, jp, en, desc, col, rim) => mk('head', id, r, jp, en, desc, { draw(g, a){ const K = ramp(col), hw = (a.w>>1)+8; g.part(() => { for (let j=0;j<9;j++){ const half = 2.5+j*(hw-2.5)/8; for (let i=Math.round(-half); i<Math.round(half); i++){ const u=i/half; g.p(a.x+i, a.y-5+j, j===8?hex(rim):u>0.45?K.d:(u<-0.3)?K.l:((i*3+j*5)&7)===0?K.d:K.b); } } g.hl(a.x-1, a.y-6, 3, hex(rim)); }); } });
cone('amigasa',2,'あみがさ','Monk\'s Hat','Deep and dark; hides the face of a wandering pilgrim.','#7a6a4a','#3a2f20');
cone('akagasa',3,'しゅぬりがさ','Vermilion Hat','Lacquered red with a golden rim. Not a hat for hiding in.','#d83f2c','#f2bf3e');
const earsHat = (id, r, jp, en, desc, col, inner, shape) => mk('head', id, r, jp, en, desc, { draw(g, a, P){ const K = ramp(col), hw = (a.w>>1)-1, up = P.ear|0; g.part(() => { [-1,1].forEach(s => { const x = a.x+s*hw;
      if (shape==='long') { g.rrectS(x-3, a.y-14-up, 6, 17, 3, K); g.rect(x-1, a.y-11-up, 2, 11, hex(inner)); }
      else if (shape==='round') { g.ovalS(x-4, a.y-5, 9, 9, K); g.oval(x-2, a.y-3, 5, 5, hex(inner)); }
      else { g.poly([[x-4,a.y+3],[x+s,a.y-8-up],[x+s+1,a.y-8-up],[x+4,a.y+3]], K.b); g.poly([[x-2,a.y+3],[x+s,a.y-3],[x+2,a.y+3]], hex(inner)); } }); g.hl(a.x-hw, a.y+3, hw*2, K.d); }); } });
earsHat('kumamimi',1,'くまみみ','Bear Ears','Round, soft, and good at listening.','#8a5a34','#e8cfa0','round');
earsHat('usamimi',2,'うさみみ','Bunny Ears','They flop when you land.','#fbf5f0','#f7a8b8','long');
earsHat('kitsunemimi',2,'きつねみみ','Fox Ears','Sharp ears for sharp listeners.','#f28c3a','#fff1e0','point');
mk('head','futaba',1,'ふたば','Little Sprout','A two-leaf sprout. Water it with correct answers.', { draw(g, a, P){ const s = Math.round(sin(P.t*3)); g.part(() => { g.vl(a.x, a.y-4, 5, hex('#3f8f3a')); g.ovalS(a.x-7+s, a.y-8, 7, 5, ['#c9e89a','#8fce62','#5f9f3e']); g.ovalS(a.x+1+s, a.y-9, 7, 5, ['#c9e89a','#8fce62','#5f9f3e']); }); } });
mk('head','itamae',1,'いたまえぼうし','Chef\'s Cap','The crisp white cap of a sushi chef.', { draw(g, a){ const hw = (a.w>>1)+1; g.part(() => { g.rrectS(a.x-hw, a.y-5, hw*2, 8, 2, C.paper); g.hl(a.x-hw, a.y+2, hw*2, hex('#2f58ad')); }); } });
const wreath = (id, r, jp, en, desc, petal, mid) => mk('head', id, r, jp, en, desc, { draw(g, a){ const hw = (a.w>>1)+1; g.part(() => { for (let x=-hw; x<=hw; x+=5) g.stamp(a.x+x-2, a.y+1-Math.round(Math.abs(x)*0.08), ['.p.','pyp','.p.'], { p:hex(petal), y:hex(mid) }); g.hl(a.x-hw, a.y+4, hw*2, hex('#5f9f3e')); }); } });
wreath('umekazari',2,'うめのかんむり','Plum Wreath','The first blossoms of the year, woven into a crown.','#e85a9a','#fff3a8');
wreath('himawari',2,'ひまわりのかんむり','Sunflower Wreath','A little sunshine to wear on cloudy days.','#ffd24a','#8a5a34');
mk('head','hyottoko',3,'ひょっとこ','Hyottoko Mask','The silly puckered face from festival dances. Guaranteed giggles.', { draw: (g, a) => g.part(() => g.stamp(a.x+(a.w>>1)-7, a.y-5, ['.wwwwwww.','wwwwwwwww','wkkwwwkkw','wwkwwwkww','wwwwwwwww','wrwwooowr','wwwwooww.','.wwwwww..','..wwww...'], { w:hex('#fff3df'), k:INK, r:hex('#f79aa0'), o:hex('#d83f2c') })) });
mk('head','onimen',3,'おにのめん','Oni Mask','Scary on the outside. Worn at Setsubun to chase bad luck away.', { draw: (g, a) => g.part(() => g.stamp(a.x+(a.w>>1)-7, a.y-7, ['y.......y','yy.....yy','.rrrrrrr.','rrrrrrrrr','rkkrrrkkr','rwkrrrwkr','rrrrrrrrr','rwkkkkkwr','.rrrrrrr.'], { r:hex('#d83f2c'), k:INK, w:WH, y:hex('#fff0a8') })) });
const helm = (id, r, jp, en, desc, body, horn) => mk('head', id, r, jp, en, desc, { draw(g, a, P){ const A1 = ramp(body), H = ramp(horn), hw = (a.w>>1)+3;
    g.part(() => { [a.x-hw-4, a.x+hw-3].forEach(fx => { g.rrectS(fx, a.y+4, 7, 10, 2, A1); g.hl(fx+1, a.y+7, 5, H.b); g.hl(fx+1, a.y+10, 5, H.b); }); });
    g.part(() => { g.dome(a.x-hw, a.y-4, hw*2, 10, A1); g.rect(a.x-hw, a.y+5, hw*2, 3, A1.k); g.hl(a.x-hw, a.y+5, hw*2, H.b); g.rect(a.x-2, a.y+2, 4, 4, H.b); });
    g.part(() => g.stamp(a.x-5, a.y-9, ['G.........G','GG.......GG','.GG.....GG.','..GG...GG..','...GGgGG...','....GgG....'], { G:H.b, g:H.d })); } });
helm('ginkabuto',3,'ぎんのかぶと','Silver Helm','Moon-bright steel with a quiet crest.','#8b9db3','#ffffff');
helm('akakabuto',4,'あかおにかぶと','Crimson Helm','The red helm of a famous cavalry charge.','#c2342f','#f2bf3e');
mk('head','oukan',4,'おうかん','Golden Crown','Five points, three jewels, one very proud wearer.', { sheen:true, draw(g, a, P){ const hw = (a.w>>1)+1; g.part(() => { g.rect(a.x-hw, a.y-1, hw*2, 5, G.b); g.hl(a.x-hw, a.y+3, hw*2, G.d); for (let i=0;i<5;i++){ const x = a.x-hw+Math.round(i*(hw*2-3)/4); g.rect(x, a.y-5+(i%2)*2, 3, 5, G.b); g.p(x+1, a.y-6+(i%2)*2, G.l); }
      [[-5,C.red.b],[0,hex('#4f8fe0')],[5,hex('#6cbf4b')]].forEach(([dx,c]) => g.rect(a.x+dx-1, a.y, 2, 2, c)); }); R.sheen(g, a.x-hw-1, a.y-7, hw*2+2, 12, P.t, G); } });
mk('head','tenshi',4,'てんしのわ','Halo','A ring of soft light that hovers just out of reach.', { draw(g, a, P){ const y = a.y-9+Math.round(sin(P.t*2.2)*1.2), f = Math.floor(P.t*5)%2; [[-7,1],[-6,0],[-5,-1],[-4,-1],[-3,-2],[3,-2],[4,-1],[5,-1],[6,0],[7,1],[-6,2],[-5,3],[5,3],[6,2]].forEach(([dx,dy]) => g.p(a.x+dx, y+dy, f ? hex('#fff3a8') : G.b)); for (let x=-2;x<=2;x++){ g.p(a.x+x, y-2, hex('#fffbe0')); g.p(a.x+x, y+3, G.b); } g.p(a.x-4, y+3, G.b); g.p(a.x+4, y+3, G.b); } });
mk('head','ryukan',5,'りゅうのかんむり','Dragon Crown','Antlers of gold with a tongue of flame between them. Dragons bow to it.', { aura:'sparkle', draw(g, a, P){ const f = Math.floor(P.t*9)%3; g.part(() => { [-1,1].forEach(s => { const x = a.x+s*5; g.line(x, a.y+2, x+s*4, a.y-9, G.b, 2); g.line(x+s*3, a.y-5, x+s*8, a.y-7, G.b); g.line(x+s*2, a.y-2, x+s*6, a.y-2, G.d); g.p(x+s*4, a.y-10, G.l); }); g.rect(a.x-5, a.y+1, 10, 3, G.b); g.hl(a.x-5, a.y+3, 10, G.d); });
    g.part(() => g.stamp(a.x-2, a.y-8-f, ['..y..','.yoy.','yorOy','yorOy','.ooy.'].slice(f?0:1), { y:hex('#fff3a8'), o:hex('#ff9a3a'), r:hex('#f0564e'), O:hex('#ffd24a') }), false); } });
mk('head','hoshikanmuri',5,'ほしのティアラ','Star Tiara','Seven stars borrowed from the Milky Way. They take turns twinkling.', { aura:'sparkle', draw(g, a, P){ const hw = (a.w>>1)+2, k = Math.floor(P.t*5); for (let i=0;i<7;i++){ const u = i/6, x = Math.round(a.x-hw+u*hw*2), y = a.y+2-Math.round(sin(u*Math.PI)*6), on = (k+i)%7<3, c = hex(on ? '#ffffff' : '#ffe08a'); g.p(x, y, c); if (on) { g.p(x-1, y, hex('#fff3a8')); g.p(x+1, y, hex('#fff3a8')); g.p(x, y-1, hex('#fff3a8')); g.p(x, y+1, hex('#fff3a8')); } } } });

/* ================= OUTFITS ================= */
const top = (id, r, jp, en, desc, outfit) => mk('top', id, r, jp, en, desc, { outfit });
top('momen',1,'もめんのきもの','Cotton Kimono','Plain, sturdy and soft from a hundred washes.',{ body:'#8a9a6a', collar:'#f3ecd0', sleeve:'#8a9a6a', belt:'#5a3524' });
top('samue',1,'さむえ','Work Robe','What monks wear to sweep the garden.',{ body:'#3d4a6a', collar:'#5a6a92', sleeve:'#3d4a6a', belt:'#2a3350' });
top('happi_aka',1,'あかいはっぴ','Red Happi','For the team that carries the loudest shrine.',{ body:'#d83f2c', collar:'#ffffff', sleeve:'#d83f2c', belt:'#ffffff', under:'#f4f1ea' });
top('shima',1,'しまのきもの','Striped Kimono','Vertical stripes: slimming, sensible, timeless.',{ body:'#3f6f8f', collar:'#f3ecd0', sleeve:'#3f6f8f', belt:'#c88a1c', pattern:{ fn:'pinstripe', col:'#6fa0c0' } });
top('yukata_kingyo',2,'きんぎょのゆかた','Goldfish Yukata','Little red fish swim across a pale-blue summer.',{ body:'#bfe3f5', collar:'#ffffff', sleeve:'#bfe3f5', belt:'#e0432e', wide:true, pattern:{ fn:'dots', col:'#f0564e' } });
top('yukata_asagao',2,'あさがおのゆかた','Morning-Glory Yukata','Indigo flowers that open at dawn.',{ body:'#f4f1ea', collar:'#4f5fc8', sleeve:'#f4f1ea', belt:'#4f5fc8', wide:true, pattern:{ fn:'sakura', col:'#6a5fd8' } });
top('asanoha',2,'あさのは','Hemp-Leaf Kimono','Asanoha: the pattern parents choose so children grow strong.',{ body:'#e8607a', collar:'#ffffff', sleeve:'#e8607a', belt:'#f2bf3e', pattern:{ fn:'asanoha', col:'#ffd6de' } });
top('uroko',2,'うろこもよう','Scale Kimono','Triangles like dragon scales, to keep trouble away.',{ body:'#2f8246', collar:'#f3ecd0', sleeve:'#2f8246', belt:'#f3ecd0', pattern:{ fn:'scales', col:'#84d197' } });
top('hanten',2,'はんてん','Padded Hanten','A winter jacket as warm as a kotatsu.',{ body:'#7a2f3a', collar:'#2b2e44', sleeve:'#7a2f3a', belt:'#2b2e44', pattern:{ fn:'dots', col:'#f3ecd0' } });
top('shinobi',3,'しのびしょうぞく','Shinobi Garb','Midnight blue, because true black shows up at night.',{ body:'#232a48', collar:'#3d4870', sleeve:'#232a48', belt:'#c8362e', knot:'#c8362e', under:'#1b2038' });
top('kannushi',3,'かりぎぬ','Priest\'s Robe','Pale silk for those who speak with the kami.',{ body:'#dfeee6', collar:'#3f9b6a', sleeve:'#dfeee6', belt:'#3f9b6a', wide:true, under:'#f4f1ea', pattern:{ fn:'hoops', col:'#c3ddd0' } });
top('yoroi_ao',3,'あいのよろい','Indigo Armor','Blue-laced plates that have seen a few adventures.',{ kind:'armor', body:'#2f58ad', trim:'#f4f1ea', sleeve:'#2c3350', shoulder:'#5f8fe0', belt:'#2c3350', skirt:'#2f58ad' });
top('yoroi_midori',3,'みどりのよろい','Forest Armor','Green lacing, for scouts who know every mountain path.',{ kind:'armor', body:'#2f8246', trim:C.gold, sleeve:'#2c3350', shoulder:'#5fb070', belt:'#5a3524', skirt:'#2f8246' });
top('uchikake',4,'うちかけ','Crane Uchikake','A formal over-robe embroidered with cranes in flight.',{ body:'#c2342f', collar:'#f2bf3e', sleeve:'#c2342f', belt:'#f2bf3e', wide:true, sheen:true, pattern:{ fn:'stars', col:'#ffffff' } });
top('yoroi_kuro',4,'くろうるしのよろい','Black-Lacquer Armor','Polished until it reflects the moon. Trimmed in scarlet.',{ kind:'armor', body:'#2b2e44', trim:'#e0432e', sleeve:'#1a1b2e', shoulder:'#4b5069', belt:'#e0432e', skirt:'#2b2e44', sheen:true });
top('sakurafubuki',4,'さくらふぶき','Blossom-Storm Kimono','A whole spring afternoon, stitched in silk.',{ body:'#ffd6e2', collar:'#e8607a', sleeve:'#ffd6e2', belt:'#e8607a', wide:true, sheen:true, pattern:{ fn:'sakura', col:'#f7799a' } });
top('ryujin',5,'りゅうじんのころも','Dragon-King\'s Robe','Sea-green scales that ripple like deep water. Said to be woven beneath the waves.',{ body:'#1f9a8a', collar:'#f2bf3e', sleeve:'#1f9a8a', belt:'#f2bf3e', wide:true, sheen:true, pattern:{ fn:'scales', col:'#7fe6c8' } });
top('amaterasu',5,'あまてらす','Robe of the Sun','White silk edged in dawn-gold. It is never quite the same shade twice.',{ kind:'armor', body:'#fff3c2', trim:'#ff9a3a', sleeve:'#ffffff', shoulder:'#ffd24a', belt:'#e0432e', skirt:'#fff3c2', sheen:true });

/* ================= LEGWEAR ================= */
const legs = (id, r, jp, en, desc, legwear, shoesOnly) => mk('legs', id, r, jp, en, desc, { legwear, shoesOnly });
legs('waraji',1,'わらじ','Waraji','Rope sandals that have walked the whole Tōkaidō.',{ shoe:{ style:'zori', ramp:'#b8913c' } }, true);
legs('zori_aka',1,'あかいぞうり','Red-Strap Zōri','A little color for your toes.',{ shoe:{ style:'zori', ramp:'#d83f2c' } }, true);
legs('tabi_kuro',1,'くろたび','Black Tabi','For quiet feet on wooden floors.',{ shoe:{ style:'tabi', ramp:'#2b2e44' } }, true);
legs('tabi_ao',1,'あいたび','Indigo Tabi','Dyed with real indigo. Smells faintly of rain.',{ shoe:{ style:'tabi', ramp:'#2f58ad' } }, true);
legs('kutsushita',1,'しましまくつした','Stripy Socks','Mismatched on purpose.',{ shoe:{ style:'sock', ramp:'#f4f1ea', band:'#d83f2c' } }, true);
legs('kyahan',1,'きゃはん','Travel Gaiters','Keeps the dust of the road off your shins.',{ leg:'#f4f1ea', shoe:{ style:'zori', ramp:C.straw } });
legs('geta_kuro',2,'くろぬりげた','Lacquered Geta','Black and glossy, for evenings out.',{ shoe:{ style:'geta', ramp:'#2b2e44' } }, true);
legs('boots_aka',2,'あかいながぐつ','Red Rain Boots','Puddles fear them.',{ shoe:{ style:'boot', ramp:'#d83f2c' } }, true);
legs('boots_ao',2,'あおいながぐつ','Blue Rain Boots','The color of the sky after the storm.',{ shoe:{ style:'boot', ramp:'#3f7fd0' } }, true);
legs('boots_midori',2,'かえるのながぐつ','Frog Boots','Green rain boots. Ribbit.',{ shoe:{ style:'boot', ramp:'#6cbf4b' } }, true);
legs('sneaker',2,'うんどうぐつ','School Sneakers','White canvas, slightly scuffed from running to class.',{ shoe:{ style:'skate', ramp:'#f4f1ea' } }, true);
legs('momohiki',2,'ももひき','Festival Leggings','Snug navy leggings for carrying a portable shrine.',{ leg:'#27407d', shoe:{ style:'tabi', ramp:'#27407d' } });
legs('hakama_midori',2,'まつばのはかま','Pine-Green Hakama','The color of old pines on a temple hill.',{ hakama:'#2f6b45', leg:'#2f6b45', shoe:{ style:'zori', ramp:C.straw } });
legs('tetsugeta',3,'てつげた','Iron Geta','Training sandals. Every step is a workout.',{ shoe:{ style:'geta', ramp:'#6f7d90' } }, true);
legs('suneate_aka',3,'あかのすねあて','Scarlet Greaves','Red-lacquered shin guards with brass rivets.',{ leg:'#2c3350', shoe:{ style:'boot', ramp:'#c2342f' } });
legs('hakama_murasaki',3,'ふじいろのはかま','Wisteria Hakama','A soft purple reserved for graduation day.',{ hakama:'#7a5fb0', leg:'#7a5fb0', shoe:{ style:'boot', ramp:'#5a3524' } });
legs('hakama_shiro',3,'しろはかま','White Hakama','Spotless. Avoid ramen.',{ hakama:'#f4f1ea', leg:'#f4f1ea', shoe:{ style:'tabi', ramp:'#fbf8f0' } });
legs('hakama_kuro',3,'くろはかま','Black Hakama','Formal, sharp, and very good at hiding ink stains.',{ hakama:'#2b2e44', leg:'#2b2e44', shoe:{ style:'zori', ramp:'#2b2e44' } });
legs('kingeta',4,'こがねのげた','Golden Geta','They ring like bells on stone steps.',{ shoe:{ style:'geta', ramp:C.gold } }, true);
legs('suneate_kin',4,'こがねのすねあて','Golden Greaves','Parade armor for the legs of a champion.',{ leg:'#3a2c4a', shoe:{ style:'boot', ramp:C.gold } });
legs('hakama_kin',4,'きんらんのはかま','Brocade Hakama','Gold thread on deep crimson, heavy as a curtain.',{ hakama:'#a8262a', leg:'#a8262a', shoe:{ style:'tabi', ramp:'#f2bf3e' } });
legs('ryujin_hakama',5,'りゅうじんのはかま','Dragon-King\'s Hakama','Tide-green pleats and boots of gold. Puddles part for them.',{ hakama:'#1f9a8a', leg:'#1f9a8a', shoe:{ style:'boot', ramp:C.gold } });
legs('raiun',5,'らいうんのくつ','Thundercloud Steps','A storm cloud for each foot. Walk softly; they rumble.',{ leg:'#3a2c4a', shoe:{ style:'cloud' } });

/* ================= BACK ================= */
const back = (id, r, jp, en, desc, draw, extra) => mk('back', id, r, jp, en, desc, Object.assign({ draw }, extra));
const banner = (id, r, jp, en, desc, col, mark) => back(id, r, jp, en, desc, (g, a, P) => g.part(() => { const K = ramp(col), x = a.x-7, top = a.y-34; g.vl(x, top, 38, W.b); g.vl(x+1, top, 38, W.d);
  for (let j=0;j<18;j++){ const off = Math.round(sin(P.t*5 - j*0.45)*1.2*(j/18)); for (let i=0;i<11;i++) g.p(x-11+i+off, top+1+j, (j>5&&j<12&&i>2&&i<8&&Math.hypot(i-5,j-8.5)<3.2) ? hex(mark) : (i===0||j===17) ? K.d : K.b); } }));
banner('hata_aka',2,'あかいのぼり','Crimson Banner','Flies above the bravest corner of the battlefield.','#d83f2c','#ffffff');
banner('hata_ao',2,'あおいのぼり','Azure Banner','A calm blue standard with a white moon.','#2f58ad','#ffffff');
banner('hata_kuro',3,'くろいのぼり','Midnight Banner','Black silk and a red sun. Seen only at dusk.','#2b2e44','#e0432e');
banner('hata_kin',4,'きんののぼり','Golden Banner','Cloth-of-gold with a scarlet crest. Impossible to miss.','#f2bf3e','#c2342f');
const bundle = (id, r, jp, en, desc, col) => back(id, r, jp, en, desc, (g, a) => { const F = ramp(col); g.part(() => { g.ovalS(a.x-15, a.y-5, 14, 13, F); g.mark(a.x-15, a.y-5, 14, 13, F, ['#ffffff','#f3ecd0','#cfc7a8'], (i,j) => ((i*5+j*3)%7)===0); g.rect(a.x-6, a.y-2, 5, 3, F.d); }); });
bundle('furoshiki_murasaki',1,'むらさきのふろしき','Purple Bundle','Wrapped in the good cloth, for visiting relatives.','#7a4b9a');
bundle('furoshiki_aka',1,'あかいふろしき','Red Bundle','Smells suspiciously of rice crackers.','#d83f2c');
const randoseru = (id, r, jp, en, desc, col) => back(id, r, jp, en, desc, (g, a) => { const K = ramp(col); g.part(() => { g.rrectS(a.x-15, a.y-3, 11, 15, 3, K); g.hl(a.x-14, a.y+2, 9, K.d); g.rect(a.x-11, a.y+6, 3, 3, G.b); g.rrectS(a.x+5, a.y-3, 9, 15, 3, K); }); });
randoseru('randoseru_aka',1,'あかいランドセル','Red Randoseru','The sturdy backpack every first-grader dreams of.','#d83f2c');
randoseru('randoseru_kuro',1,'くろいランドセル','Black Randoseru','Six years of homework fit inside. Somehow.','#2b2e44');
randoseru('randoseru_sora',2,'そらいろランドセル','Sky Randoseru','Pale blue, like the first day of spring term.','#7fc4e8');
const balloon = (id, r, jp, en, desc, cols) => back(id, r, jp, en, desc, (g, a, P) => { cols.forEach((c, i) => { const K = ramp(c), sw = Math.round(sin(P.t*1.6+i*2)*2), bx = a.x-14+i*7+sw, by = a.y-30-(i%2)*5+Math.round(sin(P.t*2+i)*1);
    g.line(a.x-6, a.y+2, bx+3, by+9, hex('#f4f1ea')); g.part(() => { g.ovalS(bx, by, 8, 10, K); g.p(bx+3, by+10, K.d); g.p(bx+2, by+2, WH); }); }); });
balloon('fusen_aka',1,'あかいふうせん','Red Balloon','Hold on tight.',['#e0432e']);
balloon('fusen_ki',1,'きいろいふうせん','Yellow Balloon','A little sun on a string.',['#ffd24a']);
balloon('fusen_niji',3,'ふうせんたば','Balloon Bunch','Three balloons. One more and you might take off.',['#e0432e','#4f8fe0','#6cbf4b']);
const wings = (id, r, jp, en, desc, pal, tip, kind, extra) => back(id, r, jp, en, desc, (g, a, P) => { const Wg = ramp(pal), up = P.air ? 1 : (sin(P.t*(kind==='fly'?6:2)) > (kind==='fly'?0:0.7) ? 0.6 : 0);
  g.part(() => { [-1,1].forEach(s => { const bx = a.x+s*4;
      if (kind==='fly') { g.poly([[bx,a.y],[bx+s*(14+up*2),a.y-12-up*3],[bx+s*16,a.y-1],[bx+s*4,a.y+3]], Wg.b); g.poly([[bx,a.y+3],[bx+s*13,a.y+5],[bx+s*10,a.y+13-up*2],[bx+s*3,a.y+8]], Wg.d); g.oval(Math.round(bx+s*9)-2, a.y-6-Math.round(up*2), 4, 4, hex(tip)); }
      else g.poly([[bx,a.y-2],[bx+s*(15+up*3),a.y-3-up*12],[bx+s*14,a.y+6-up*4],[bx+s*9,a.y+9-up*2],[bx,a.y+7]], Wg.b); });
    if (kind!=='fly') { g.rim(a.x-24, a.y-18, 48, 30, Wg); [-1,1].forEach(s => { g.p(a.x+s*(17+up*3), a.y-3-up*12, hex(tip)); g.p(a.x+s*(16+up*3), a.y-2-up*12, hex(tip)); g.p(a.x+s*13, a.y+6-up*4, hex(tip)); }); } });
  if (extra) extra(g, a, P); }, kind==='glow' ? { aura:'sparkle' } : {});
wings('chou_hane',3,'ちょうのはね','Butterfly Wings','Painted in the colors of a swallowtail.',['#ffd6f2','#f79ad0','#c85fa8'],'#fff3a8','fly');
wings('aoi_chou',3,'るりのはね','Lapis Wings','Blue morpho wings that flash when the light turns.',['#bfe9ff','#4f8fe0','#2f58ad'],'#ffffff','fly');
wings('koumori',3,'こうもりのはね','Bat Wings','Leathery, pointy, and only a little spooky.',['#7a5fb0','#4a3a78','#2a2148'],'#c9a6ff');
wings('tengu_hane',4,'てんぐのつばさ','Tengu Wings','Crow-black feathers from the mountain spirits.',['#4b5069','#2b2e44','#1a1b2e'],'#e0432e');
wings('tenshi_hane',5,'ひかりのつばさ','Wings of Light','Feathers of pale gold that leave sparkles hanging in the air.',['#ffffff','#fff3c2','#ffd98a'],'#f2bf3e','glow');
back('yazutsu',2,'やづつ','Quiver','Five arrows, fletched with hawk feathers.',(g, a) => g.part(() => { g.rrectS(a.x-14, a.y-4, 6, 16, 2, W); g.hl(a.x-14, a.y+2, 6, G.b); [[-13,-9],[-11,-11],[-9,-8]].forEach(([dx,dy]) => { g.vl(a.x+dx, a.y+dy, 6, hex('#e8cfa0')); g.p(a.x+dx, a.y+dy, C.red.b); g.p(a.x+dx, a.y+dy+1, WH); }); }));
back('seoigatana',2,'せおいがたな','Slung Sword','A spare blade across the back, just in case.',(g, a) => g.part(() => { g.line(a.x-15, a.y-10, a.x+13, a.y+12, hex('#2b2e44'), 2); g.line(a.x-15, a.y-10, a.x-11, a.y-7, hex('#5a456e'), 2); g.rect(a.x-11, a.y-8, 3, 3, G.b); }));
back('kago',1,'やさいかご','Harvest Basket','A woven basket with today\'s vegetables peeking out.',(g, a) => g.part(() => { const Sr = C.straw; g.rrectS(a.x-15, a.y-1, 12, 12, 2, Sr); for (let j=1;j<11;j+=3) g.hl(a.x-14, a.y+j, 10, Sr.d); g.rect(a.x-13, a.y-5, 3, 5, hex('#fbf8f0')); g.rect(a.x-13, a.y-7, 3, 2, hex('#6cbf4b')); g.rect(a.x-8, a.y-4, 4, 4, hex('#f0564e')); g.p(a.x-7, a.y-5, hex('#6cbf4b')); }));
back('bonsai',2,'ぼんさい','Traveling Bonsai','A hundred-year-old pine that insists on coming along.',(g, a, P) => g.part(() => { const s = Math.round(sin(P.t*2)*0.6); g.rrectS(a.x-15, a.y+3, 10, 6, 1, ['#8fb2ea','#5b7fc4','#3f5a98']); g.line(a.x-10, a.y+3, a.x-12, a.y-6, W.d, 2); g.ovalS(a.x-18+s, a.y-12, 11, 7, ['#8fce62','#4f9a3e','#2f6b2f']); g.ovalS(a.x-12+s, a.y-6, 8, 5, ['#8fce62','#4f9a3e','#2f6b2f']); }));
back('tako',3,'やっこだこ','Kite','A paper kite that tugs happily in the slightest breeze.',(g, a, P) => { const kx = a.x-20+Math.round(sin(P.t*1.3)*3), ky = a.y-34+Math.round(sin(P.t*1.9)*2); g.line(a.x-5, a.y+2, kx+4, ky+10, hex('#f4f1ea'));
  g.part(() => { g.poly([[kx+4,ky],[kx+10,ky+6],[kx+4,ky+13],[kx-2,ky+6]], hex('#fff3d0')); g.poly([[kx+4,ky+2],[kx+8,ky+6],[kx+4,ky+10],[kx,ky+6]], C.red.b); g.p(kx+4, ky+6, WH); }); g.p(kx+3, ky+14, C.red.b); g.p(kx+5, ky+16+Math.round(sin(P.t*6)), hex('#4f8fe0')); });
back('matsuri',3,'まつりちょうちん','Festival Lanterns','A pole of paper lanterns to light your own parade.',(g, a, P) => { g.part(() => { g.vl(a.x-8, a.y-34, 38, W.b); g.hl(a.x-16, a.y-33, 17, W.d); }); [[-17,0],[-11,1],[-3,0]].forEach(([dx,i2], i) => { const sw = Math.round(sin(P.t*2+i)*1), f = Math.floor(P.t*6+i)%5===0; g.part(() => { g.rect(a.x+dx+sw, a.y-31, 5, 7, C.red.b); g.rect(a.x+dx+1+sw, a.y-30, 3, 5, hex(f ? '#fff3a8' : '#ffd24a')); g.hl(a.x+dx+sw, a.y-32, 5, INK); g.hl(a.x+dx+sw, a.y-24, 5, INK); }); }); });
back('ouchiwa',3,'おおうちわ','Giant Fan','A festival fan the size of a door. Excellent in August.',(g, a, P) => g.part(() => { const s = Math.round(sin(P.t*2.4)*1); g.vl(a.x-8, a.y-8, 20, W.b); g.ovalS(a.x-21+s, a.y-34, 26, 26, ['#ffffff','#fff3d0','#d9cdb6']); g.oval(a.x-13+s, a.y-27, 10, 11, C.red.b); for (let i=-10;i<=10;i+=5) g.line(a.x-8, a.y-9, a.x-8+i+s, a.y-32, hex('#d9cdb6')); }));
back('hagoromo_obi',4,'あまのはごろも','Celestial Sash','A ribbon of sky-silk that never touches the ground.',(g, a, P) => { g.part(() => { for (let s=-1;s<=1;s+=2){ let px = a.x+s*6, py = a.y-2; for (let i=0;i<22;i++){ const nx = a.x+s*(8+i*0.9)+sin(P.t*3+i*0.5)*2.5, ny = a.y-4-sin(i/22*Math.PI)*18+i*0.9+cos(P.t*2+i*0.4)*1.5; g.line(px, py, nx, ny, hex(i%6<3 ? '#ffd6f2' : '#bfe9ff'), 2); px = nx; py = ny; } } }); }, { aura:'sparkle' });
back('nichirin',5,'にちりん','Sun Halo','A slowly turning wheel of sunlight. Mornings follow you around.',(g, a, P) => { const cx = a.x, cy = a.y-12, t = P.t*0.9; g.part(() => { for (let k=0;k<12;k++){ const an = t+k*Math.PI/6, r0 = 17, r1 = k%2 ? 23 : 27; g.line(cx+cos(an)*r0, cy+sin(an)*r0, cx+cos(an)*r1, cy+sin(an)*r1, hex(k%2 ? '#ffd24a' : '#fff3a8'), 2); }
    for (let k=0;k<40;k++){ const an = k*Math.PI/20; g.p(Math.round(cx+cos(an)*16), Math.round(cy+sin(an)*16), G.b); g.p(Math.round(cx+cos(an)*15), Math.round(cy+sin(an)*15), hex('#fff3a8')); } }); }, { aura:'glow' });

/* ================= AURAS (generic recipes: see FX.aura) ================= */
const fx = (id, r, jp, en, desc, rec) => mk('fx', id, r, jp, en, desc, { fx:id, rec });
fx('heart',1,'ハート','Little Hearts','Tiny hearts float up whenever you are pleased with yourself.',{ m:'rise', shape:'heart', cols:['#ff7a9a','#ffb3c8'], rate:0.3 });
fx('ame',1,'あめ','Gentle Rain','Your own small rain cloud. The frog approves.',{ m:'fall', cols:['#8fd3ff','#bfe9ff'], rate:0.05, vy:150, wob:0 });
fx('wakaba',1,'わかば','Fresh Leaves','Bright green leaves of early May.',{ m:'fall', shape:'leaf', cols:['#8fce62','#c9e89a','#5f9f3e'], rate:0.24 });
fx('kira_ao',1,'あおいきらきら','Blue Glitter','A cool shimmer, like light on a river.',{ m:'twinkle', shape:'star', cols:['#bfe9ff','#ffffff','#6fc8f5'], rate:0.2 });
fx('icho',2,'いちょう','Ginkgo Shower','Golden fans from the avenue outside the university.',{ m:'fall', shape:'leaf', cols:['#ffd24a','#ffe98a','#e8a92a'], rate:0.22 });
fx('ume',2,'うめのはな','Plum Blossoms','Deep pink petals that arrive before the snow has gone.',{ m:'fall', shape:'petal', cols:['#e85a9a','#ff9ac0','#ffffff'], rate:0.2 });
fx('kamifubuki',2,'かみふぶき','Confetti','Every step is a parade.',{ m:'fall', shape:'petal', cols:['#f0564e','#f2bf3e','#6cbf4b','#4f8fe0','#f79ab1'], rate:0.1 });
fx('hinoko',2,'ひのこ','Embers','Warm sparks drifting up from a campfire.',{ m:'rise', cols:['#ffd24a','#ff9a3a','#f0564e'], rate:0.1 });
fx('awa',2,'あわ','Sea Foam','Little bubbles, as if you were walking on the seabed.',{ m:'rise', shape:'bubble', cols:['#bfe9ff','#e8fbff'], rate:0.22, size:2 });
fx('koban_ame',3,'こばんのあめ','Koban Shower','It is raining money. (Decorative money.)',{ m:'fall', shape:'coin', cols:['#f2bf3e'], rate:0.3, vy:70 });
fx('chou',3,'ちょうちょ','Butterflies','A few butterflies that have decided you are a flower.',{ m:'wander', shape:'petal', cols:['#c9a6ff','#8fd3ff','#ffd6f2','#fff3a8'], rate:0.3 });
fx('yukihana',3,'ゆきのはな','Snow Crystals','Six-pointed flakes, each one different.',{ m:'fall', shape:'star', cols:['#ffffff','#e8fbff'], rate:0.2, vy:26 });
fx('hinotama',3,'ひのたま','Fire Wisps','Three little flames that circle you like curious cats.',{ m:'orbit', shape:'flame', cols:['#ff9a3a','#ffd24a','#f0564e'], rate:0.09 });
fx('koori_tama',3,'こおりのたま','Frost Motes','Ice crystals in slow orbit. Brrr.',{ m:'orbit', shape:'star', cols:['#bfe9ff','#ffffff'], rate:0.12 });
fx('niji_onpu',4,'にじいろおんぷ','Rainbow Melody','A song so cheerful the notes come out in color.',{ m:'rise', shape:'note', cols:['#f0564e','#f2bf3e','#6cbf4b','#4f8fe0','#a45fd6'], rate:0.22 });
fx('nagareboshi',4,'ながれぼし','Shooting Stars','Make a wish. Then another. They keep coming.',{ m:'streak', cols:['#ffffff','#fff3a8','#bfe9ff'], rate:0.16 });
fx('yami',4,'やみのほのお','Shadow Flame','Violet fire that gives off no heat at all.',{ m:'orbit', shape:'flame', cols:['#a45fd6','#c9a6ff','#5a3fa0'], rate:0.07 });
fx('ginga',5,'ぎんが','Milky Way','A whole galaxy turning slowly around you.',{ m:'galaxy', shape:'star', cols:['#ffffff','#fff3a8','#bfe9ff','#ffd6f2','#c9a6ff'], rate:0.035 });
fx('taiyo',5,'たいようのほのお','Solar Crown','Golden flares that flicker like the surface of the sun.',{ m:'orbit', shape:'flame', cols:['#fff3a8','#ffd24a','#ff9a3a'], rate:0.03, r:54 });

/* ================= SECRET REWARDS (never sold, never dropped: only earned) ================= */
const secret = (slot, id, jp, en, desc, extra) => IT.add(Object.assign({ id, slot, rarity:5, secret:true, name:{ jp, en }, desc }, extra));
secret('fx','s_aurora','オーロラ','Aurora','Curtains of green and violet light. A reward for gathering ten companions.',{ fx:'s_aurora', rec:{ m:'curtain', cols:['#7fffb0','#5fd0ff','#c9a6ff','#7fffd8'], rate:0.03 } });
secret('fx','s_kinryu','きんりゅう','Golden Dragons','Two tiny golden dragons that guard a traveler of twenty-five victories.',{ fx:'s_kinryu', rec:{ m:'dragons' } });
secret('top','s_hagoromo','ほしぞらのはごろも','Robe of Constellations','Night-blue silk with stars that actually move. A gift from twenty friends.',{ outfit:{ body:'#161d4a', collar:'#fff3a8', sleeve:'#161d4a', belt:'#fff3a8', wide:true, sheen:true, rainbow:false, pattern:{ fn:(x,y) => ((x*7+y*13+Math.floor(performance.now()/400))%19)===0, col:'#fff7c2' } } });
(() => { const len = 25, rows = blade('s','S','g','k','K', len);
  secret('hand','s_kusanagi','くさなぎのつるぎ','Kusanagi','The grass-cutting sword of legend. It answers only to a flawless journey.',{ aura:'leaves', draw(g, hand, ang, P){ const f = Math.floor(P.t*6)%3;
    held(rows, { s:hex(['#ffffff','#e8ffd6','#fff3a8'][f]), S:hex(['#8fe6a8','#5fd08a','#c9f58a'][f]), g:hex('#f2bf3e'), k:hex('#1f6b4a'), K:hex('#3fa06a') }, 2, len+3)(g, hand, ang, P);
    const k = Math.floor(P.t*10); for (let i=0;i<5;i++){ const d = 4+((k*5+i*9)%len), side = ((k+i*2)%7)-3; g.p(Math.round(hand.x+sin(ang)*d+cos(ang)*side), Math.round(hand.y-cos(ang)*d+sin(ang)*side), hex(i%2 ? '#c9f58a' : '#ffffff')); } } }); })();
secret('back','s_houou','ほうおうのつばさ','Phoenix Wings','Wings of living flame. They belong to someone who has finished the road ten times.',{ aura:'hinoko', draw(g, a, P){ const up = P.air ? 1 : 0.35+sin(P.t*3)*0.25, f = Math.floor(P.t*8)%2, Wg = ramp(['#fff3a8','#ff9a3a','#e0432e']);
    g.part(() => { [-1,1].forEach(s => { const bx = a.x+s*4; g.poly([[bx,a.y-2],[bx+s*(17+up*4),a.y-6-up*13],[bx+s*(13+f),a.y-1-up*5],[bx+s*19,a.y+3-up*4],[bx+s*12,a.y+6],[bx+s*14,a.y+12-up*2],[bx,a.y+8]], Wg.b); }); g.rim(a.x-28, a.y-22, 56, 38, Wg);
      [-1,1].forEach(s => { g.p(a.x+s*(20+up*4), a.y-7-up*13, hex('#fff3a8')); g.p(a.x+s*8, a.y+2, hex('#ffd24a')); g.p(a.x+s*11, a.y+4, hex('#ffd24a')); }); }); } });
secret('head','s_raikou','らいこうのかんむり','Stormcrown','A circlet of live lightning, won with seventy-five answers in a row.',{ aura:'inazuma', draw(g, a, P){ const hw = (a.w>>1)+2, k = Math.floor(P.t*12); g.part(() => { g.rect(a.x-hw, a.y+1, hw*2, 3, hex('#2b3350')); g.hl(a.x-hw, a.y+1, hw*2, hex('#6fd0ff')); });
    for (let i=0;i<5;i++){ const x = a.x-hw+2+Math.round(i*(hw*2-4)/4), h = 4+((k+i*3)%4); g.line(x, a.y, x+((k+i)%3)-1, a.y-h, hex(i%2 ? '#fff7a8' : '#ffffff')); g.p(x+((k+i*2)%3)-1, a.y-h-1, hex('#9fe4ff')); } } });
secret('head','s_akatsuki','あかつきのかんむり','Crown of Dawn','Sunrise in the shape of a crown, for a traveler of all four roads.',{ aura:'glow', draw(g, a, P){ const hw = (a.w>>1)+2, t = P.t; g.part(() => { for (let k=0;k<9;k++){ const an = Math.PI*(1+k/8), r1 = 9+(k%2 ? 3 : 6)+sin(t*3+k)*1; g.line(a.x+cos(an)*6, a.y+3+sin(an)*4, a.x+cos(an)*r1, a.y+3+sin(an)*r1, hex(k%2 ? '#ffd24a' : '#ff9a3a'), 2); } g.rect(a.x-hw, a.y+2, hw*2, 3, G.b); g.hl(a.x-hw, a.y+4, hw*2, G.d); g.rect(a.x-1, a.y+2, 3, 2, C.red.b); }); } });
secret('legs','s_suisei','すいせいのくつ','Comet Striders','Boots that leave a little trail of starlight. Earned with forty golden verbs.',{ aura:'nagareboshi', shoesOnly:true, legwear:{ shoe:{ style:'skate', ramp:['#ffffff','#bfe9ff','#4f8fe0'] } } });
secret('back','s_daikon','でんせつのだいこん','The Legendary Daikon','A radish so large it needs its own name. Awarded to the grandest collectors.',{ draw(g, a, P){ const s = Math.round(sin(P.t*2)); g.part(() => { g.ovalS(a.x-20, a.y-14, 14, 30, ['#ffffff','#fbf8f0','#d9d2c2']); [[-17,-2],[-13,5],[-16,10]].forEach(([dx,dy]) => g.hl(a.x+dx, a.y+dy, 3, hex('#d9d2c2'))); });
    g.part(() => { [[-18,-22],[-13,-25],[-9,-21]].forEach(([dx,dy], i) => g.ovalS(a.x+dx+(i===1?s:0), a.y+dy, 6, 10, ['#a6e06a','#6cbf4b','#3f8f3a'])); }); } });

/* ================= hidden finds: never sold, only won or found on the road ================= */
fancy('kaen', 4, 'かえんとう', 'Flame Sword', 'A living flame bound to steel. On a streak it hurls a fireball that burns the next word to a crisp.', [['#fff3a8','#ff7a3a'],['#ffd24a','#f0564e'],['#ffffff','#ff9a3a'],['#ffe08a','#e0432e']], { speed:11, sparks:['#ffd24a','#ff7a3a','#fff3a8','#f0564e'], count:5, guard:'#ffb347', grip:'#3a1408', grip2:'#7a2a10', len:23 });
fancy('momijigari', 2, 'もみじがり', 'Maple Cutter', 'Its edge is the orange of the first autumn leaf.', [['#ffffff','#f79a3a']], { len:17, guard:'#c93a2a' });
fancy('hisui', 3, 'ひすいまる', 'Jade Edge', 'Ground from a single green stone found in a mountain stream.', [['#e6ffe9','#5fd08a'],['#d6ffd9','#3fae6a']], { speed:3, guard:'#3fae6a' });
fancy('sazanami', 3, 'さざなみ', 'Ripple Blade', 'Light moves along it the way it moves across a quiet pond.', [['#e8fbff','#4f8fe0'],['#bfe9ff','#2f58ad'],['#ffffff','#6fc8f5']], { speed:5, sparks:['#bfe9ff','#ffffff'], guard:'#7fc4e8' });
fancy('kogarashi', 4, 'こがらし', 'Autumn Gale', 'The first cold wind of the year, caught and hammered flat.', [['#ffe08a','#ee5a2e'],['#ffd27a','#c93a2a']], { speed:5, sparks:['#ee5a2e','#ffd27a','#f79a3a'], guard:'#c93a2a', len:23 });
fancy('amanogawa', 5, 'あまのがわ', 'River of Stars', 'They say it was dipped in the Milky Way on the night of Tanabata.', [['#ffffff','#bfe9ff'],['#e6d6ff','#7a52c8'],['#fff3a8','#ffd6f2']], { speed:6, sparks:['#ffffff','#fff3a8','#c9a6ff'], count:6, guard:'#c9a6ff', grip:'#1b1830', grip2:'#3a2f5f', aura:'sparkle', len:25 });
band('hachi_midori',1,'みどりのはちまき','Green Headband','The color of new rice in June.','#3f9a4a','#ffffff');
band('hachi_murasaki',2,'むらさきのはちまき','Violet Headband','Dyed with roots that only grow on one hillside.','#7a4b9a','#ffd24a');
cone('aogasa',2,'あいぬりがさ','Indigo Hat','Deep blue lacquer that looks black until the sun finds it.','#27407d','#bfe9ff');
cone('kingasa',4,'こがねがさ','Golden Hat','A hat for parades, not for hiding.','#f2bf3e','#d83f2c');
banner('hata_midori',2,'みどりののぼり','Jade Banner','Green silk with a pale gold moon.','#3f9a4a','#fff3a8');
banner('hata_momo',3,'さくらののぼり','Blossom Banner','Pink as the riverbank in April.','#f79ab1','#ffffff');
bundle('furoshiki_midori',1,'みどりのふろしき','Green Bundle','Tied with the knot your grandmother taught you.','#3f9a4a');
randoseru('randoseru_midori',2,'みどりのランドセル','Green Randoseru','Rare in the schoolyard. Easy to find in a crowd.','#3f9a4a');
balloon('fusen_hoshi',2,'ほしのふうせん','Twilight Balloons','One gold, one violet: the evening star and the sky behind it.',['#ffd24a','#c9a6ff']);
wings('hisui_hane',4,'ひすいのつばさ','Jade Wings','Feathers the green of deep forest light.',['#d6ffd9','#5fd08a','#2f8a55'],'#fff3a8');
wings('akane_chou',4,'あかねのはね','Sunset Wings','Butterfly wings painted in the last light of the day.',['#ffe08a','#ff8a6a','#c93a2a'],'#ffffff','fly');
top('ai_zome',2,'あいぞめ','Indigo-Dyed Robe','Dipped twenty times. Your fingers will be blue for a week.',{ body:'#27407d', collar:'#bfe9ff', sleeve:'#27407d', belt:'#f3ecd0' });
top('hisui_kinu',3,'ひすいのきぬ','Jade Silk','Cool to the touch even in August.',{ body:'#3f9a4a', collar:'#fff3a8', sleeve:'#2f8a55', belt:'#f2bf3e', sheen:true });
top('yuuyake',4,'ゆうやけのはおり','Sunset Haori','Orange fading to violet, with the first stars stitched in.',{ body:'#ee5a2e', collar:'#ffd27a', sleeve:'#c93a2a', belt:'#7a4b9a', wide:true, sheen:true, pattern:{ fn:'stars', col:'#ffe08a' } });
top('yoroi_shiro',4,'しろがねのよろい','Silver-White Armor','Bright as a snowfield. Trimmed in the blue of a winter sky.',{ kind:'armor', body:'#dfe7ee', trim:'#4f8fe0', sleeve:'#b9c4d0', shoulder:'#ffffff', belt:'#4f8fe0', skirt:'#cfd9e4', sheen:true });

/* the finest things cost more: epic ×2, legendary ×3 */
IT.list.forEach(i => { if (i.price && !i._scaled) { i._scaled = 1; if (i.rarity === 4) i.price = Math.round(i.price*2/50)*50; else if (i.rarity === 5) i.price = Math.round(i.price*3/100)*100; } });
})();
