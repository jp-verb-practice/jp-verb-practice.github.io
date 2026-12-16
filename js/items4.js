/* ことばの旅人 — the shopkeeper's back room: twelve luxury pieces at luxury prices.
   Gold leaf, platinum, crystal and phoenix feathers. No talents (those belong to legendaries) — just the
   satisfaction of finally affording them. They are sold, never dropped, and appear from shop rank 2 or 3. */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, sin = Math.sin, cos = Math.cos;
const IT = JV.items, { held, blade, add, rep } = IT._h, WH = C.white;
const lux = (slot, id, rarity, price, rank, jp, en, desc, extra) => { const it = add(slot, id, rarity, price, jp, en, desc, Object.assign({ shop:true, rank, luxury:true }, extra));
  if (IT.SHOP && IT.SHOP[slot] && !IT.SHOP[slot].includes(id)) IT.SHOP[slot].push(id); return it; };
const GOLD = ramp(['#fff6c0','#ffd24a','#c8901c','#7a5210']), RUBY = '#e0303a';

/* ================= head ================= */
lux('head', 'kinkasa', 4, 35000, 2, 'きんぱくのかさ', 'Gold-Leaf Kasa', 'A traveler’s straw hat, except every strand has been wrapped in gold leaf. Shades the sun and outshines it.',
  { draw(g, a, P){ const hw = (a.w>>1)+8; g.part(() => { for (let j=0;j<9;j++){ const half = 2.5+j*(hw-2.5)/8; for (let i=Math.round(-half); i<Math.round(half); i++){ const u = i/half;
      g.p(a.x+i, a.y-5+j, j===8 ? GOLD.k : u>0.45 ? GOLD.d : u<-0.3 ? GOLD.l : ((i*3+j*5)&7)===0 ? GOLD.d : GOLD.b); } } g.hl(a.x-1, a.y-6, 3, GOLD.d); });
    g.p(a.x-hw+2, a.y+5, hex(RUBY)); g.p(a.x-hw+2, a.y+6, hex('#8a1c2a')); R.sheen(g, a.x-hw, a.y-7, hw*2, 10, P.t, GOLD); }, sheen:true });
lux('head', 'hougyoku', 4, 28000, 2, 'ほうぎょくのかんざし', 'Jeweled Hairpin', 'Ruby, sapphire and jade on a golden pin. Catches the light every time you nod at a correct answer.',
  { draw(g, a, P){ const x = a.x-(a.w>>1)+2, y = a.y+1, k = Math.floor(P.t*5)%5;
    g.part(() => { g.line(x+7, y+6, x-3, y-4, hex('#f2bf3e'), 2);
      g.stamp(x-6, y-7, ['..r..','.rRr.','rRWRr','.rRr.','..r..'], { r:hex('#b0103a'), R:hex('#ff4a6a'), W:WH });
      g.stamp(x, y-10, ['.b.','bBb','.b.'], { b:hex('#1a5ad0'), B:hex('#7ac0ff') }); g.stamp(x-9, y-2, ['.e.','eEe','.e.'], { e:hex('#1a8a4a'), E:hex('#8af0a8') }); });
    g.line(x-5, y-2, x-7, y+6, hex('#fff3a8')); g.p(x-7, y+7, hex('#ff4a6a'));
    if (k === 0) { g.p(x-4, y-8, WH); g.p(x-3, y-9, WH); } else if (k === 2) g.p(x+1, y-10, WH); }, aura:'sparkle' });
lux('head', 'kinkabuto', 5, 60000, 3, 'おうごんのかぶと', 'Gilded Dragon Helm', 'Solid gold plates, a ruby brow and a crest shaped like a dragon’s whiskers. Generals bow first.',
  { draw(g, a, P){ const A1 = GOLD, hw = (a.w>>1)+3, Rb = hex(RUBY);
    g.part(() => { [a.x-hw-4, a.x+hw-3].forEach(fx => { g.rrectS(fx, a.y+4, 7, 10, 2, A1); g.hl(fx+1, a.y+7, 5, Rb); g.hl(fx+1, a.y+10, 5, Rb); }); });
    g.part(() => { g.dome(a.x-hw, a.y-4, hw*2, 10, A1); g.rect(a.x-hw, a.y+5, hw*2, 3, A1.k); g.hl(a.x-hw, a.y+5, hw*2, A1.l); g.rect(a.x-2, a.y+1, 4, 4, Rb); g.p(a.x-1, a.y+1, WH); });
    g.part(() => g.stamp(a.x-8, a.y-12, ['G...............G','GG.............GG','.GG...........GG.','..GGG.......GGG..','....GGGrrrGGG....','......GrWrG......','.......GGG.......'], { G:A1.b, r:Rb, W:WH }));
    R.sheen(g, a.x-10, a.y-13, 20, 12, P.t, A1); }, sheen:true, aura:'sparkle' });

/* ================= top ================= */
lux('top', 'kinran', 5, 90000, 3, 'きんらんのうちかけ', 'Gold Brocade Uchikake', 'A wedding-robe of crimson silk woven through with real gold thread. It takes two attendants to carry the hem.',
  { outfit:{ body:'#8a1c2a', collar:'#ffd24a', sleeve:'#8a1c2a', belt:'#ffd24a', wide:true, sheen:true, pattern:{ fn:'asanoha', col:'#ffd24a' } } });
lux('top', 'hakkinyoroi', 5, 120000, 3, 'はっきんのよろい', 'Platinum Armor', 'Mirror-polished platinum laced with gold cord. Arrows, rain and bad grammar slide right off.',
  { outfit:{ kind:'armor', body:'#d8dee8', trim:'#ffd24a', sleeve:'#3a4a6a', shoulder:'#eef2f8', belt:'#ffd24a', skirt:'#c4ccd8', sheen:true } });

/* ================= legs ================= */
lux('legs', 'kinpakugeta', 4, 25000, 2, 'きんぱくのげた', 'Gold-Leaf Geta', 'Karan-koron, but expensive. Every step sounds like a coin landing in a temple box.',
  { legwear:{ shoe:{ style:'geta', ramp:'#f2bf3e' } }, shoesOnly:true });
lux('legs', 'nishikihakama', 4, 45000, 2, 'にしきのはかま', 'Brocade Hakama', 'Heavy silk in midnight violet with white tabi. Pleats so sharp they could correct your stroke order.',
  { legwear:{ hakama:'#3a1c5a', leg:'#3a1c5a', shoe:{ style:'tabi', ramp:'#fff6d0' } } });

/* ================= hand ================= */
const goldRows = blade('s','S','g','k','K', 22), crystalRows = blade('s','S','g','k','K', 23);
lux('hand', 'koganetachi', 5, 80000, 3, 'こがねのたち', 'Golden Tachi', 'A ceremonial blade of gold with a ruby guard. Too beautiful for battle; perfect for pointing at the right answer.',
  { aura:'sparkle', draw(g, hand, ang, P){ const f = Math.floor(P.t*6)%4;
    held(goldRows, { s:f === 0 ? WH : hex('#fff6c0'), S:hex(['#f2bf3e','#ffd24a','#f2bf3e','#e8b236'][f]), g:hex(RUBY), k:hex('#7a1c2a'), K:hex('#a8303e') }, 2, 25)(g, hand, ang, P); } });
lux('hand', 'suishouken', 5, 110000, 3, 'すいしょうのつるぎ', 'Crystal Sword', 'Carved from a single mountain crystal. It hums faintly, and the light inside never quite stands still.',
  { aura:'sparkle', draw(g, hand, ang, P){ const f = Math.floor(P.t*5)%4, fr = [['#e8fbff','#bff0ff'],['#ffffff','#d0e8ff'],['#d8f4ff','#a8d8ff'],['#f0e8ff','#c8b8ff']][f];
    held(crystalRows, { s:hex(fr[0]), S:hex(fr[1]), g:hex('#d8dee8'), k:hex('#3a4a6a'), K:hex('#5a6a8a') }, 2, 26)(g, hand, ang, P); } });
lux('hand', 'kinsen', 4, 30000, 2, 'きんのせんす', 'Golden Folding Fan', 'A dancer’s fan of beaten gold with a single red sun. Snaps open with the sound of applause.',
  { draw: held(['gGgGgGgGgGg','.gGgGgGgGg.','.gGgGrGgGg.','..gGrrrGg..','..gGgrgGg..','...gGgGg...','...gGgGg...','....ggg....','....kkk....'].concat(rep('.....k.....', 5)),
    { g:hex('#f2bf3e'), G:hex('#fff3a8'), r:hex('#c8372f'), k:hex('#3a2c4a') }, 5, 12, { up:true, swing:0.7 }) });

/* ================= back ================= */
lux('back', 'kinbyoubu', 4, 50000, 2, 'きんびょうぶ', 'Gold Folding Screen', 'A four-panel screen of gold leaf painted with a pine and a cloud. Carried on the back, as the old masters surely intended.',
  { draw(g, a, P){ const x0 = a.x-16, y0 = a.y-14, ln = hex('#7a1c2a');
    g.part(() => { for (let i=0;i<4;i++) { const x = x0+i*7, yy = y0+(i%2), h = 22; g.rect(x, yy, 7, h, i%2 ? GOLD.d : GOLD.b); g.vl(x, yy, h, ln); g.hl(x, yy, 7, ln); g.hl(x, yy+h-1, 7, ln); }
      g.vl(x0+28, y0+1, 22, ln); g.hl(x0+3, y0+7, 9, hex('#fff6d0')); g.hl(x0+15, y0+5, 8, hex('#fff6d0'));
      g.rect(x0+18, y0+12, 2, 8, hex('#5a3a22')); g.ovalS(x0+13, y0+8, 12, 6, ['#5ab070','#2f7a46','#1f5232']); });
    R.sheen(g, x0, y0, 29, 24, P.t, GOLD); }, sheen:true });
lux('back', 'hououhane', 5, 150000, 3, 'ほうおうのはね', 'Phoenix Plumes', 'Five tail feathers shed by the phoenix itself. They never stop changing color — and never stop being worth it.',
  { aura:'glow', draw(g, a, P){ const k = Math.floor(P.t*6), cols = ['#ff4a3a','#ff9a2a','#ffd24a','#3ac08a','#4a8af0'];
    g.part(() => { for (let i=0;i<5;i++) { const an = -Math.PI/2 + (i-2)*0.34 + sin(P.t*2+i)*0.04, len = 26 - Math.abs(i-2)*3, x1 = Math.round(a.x-4+cos(an)*len), y1 = Math.round(a.y+2+sin(an)*len), c = cols[(i+k)%5];
      g.line(a.x-4, a.y+2, x1, y1, hex(c), 3); g.ovalS(x1-3, y1-3, 7, 7, [cols[(i+k+2)%5], c, cols[(i+k+1)%5]]); g.p(x1, y1, WH); } }); } });
})();
