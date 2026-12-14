/* ことばの旅人 — twenty more legendary pieces, each with a talent and a show to go with it.
   Ten weapons, five things for your back, three for your head and one robe. Like every legendary they are
   never sold: they turn up as victory loot, on the road, or as an arcade boss's prize.
   Every one of them acts on each third correct answer in a row (see weaponPerk in game.js for the shows). */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, sin = Math.sin, cos = Math.cos;
const IT = JV.items, { held, blade, rep } = IT._h, G = C.gold, W = C.wood;
const T = (jp, en, coins, fx, extra) => Object.assign({ every:3, jp, en, coins, fx }, extra || {});
let n = 0; const price = () => 15000 + (n++ % 7)*600;
const L5 = (slot, id, jp, en, desc, perk, extra) => IT.add(Object.assign({ id, slot, rarity:5, price:price(), name:{ jp, en }, desc, perk, legend3:true }, extra));
/* motes that dance along a held weapon */
function motes(g, hand, ang, P, len, cols, count=4, speed=11){ const k = Math.floor(P.t*speed);
  for (let i = 0; i < count; i++) { const d = 4 + ((k*7 + i*11) % Math.max(3, len - 2)), side = ((k + i*3) % 5) - 2;
    g.p(Math.round(hand.x + sin(ang)*d + cos(ang)*side), Math.round(hand.y - cos(ang)*d + sin(ang)*side), hex(cols[(k + i) % cols.length])); } }
/* a blade whose colors cycle through frames */
function bladeL(id, jp, en, desc, frames, o, perk){ const len = o.len || 22, rows = blade('s','S','g','k','K', len), speed = o.speed || 8;
  return L5('hand', id, jp, en, desc, perk, { aura:o.aura, draw(g, hand, ang, P){ const f = frames[Math.floor(P.t*speed) % frames.length];
    held(rows, { s:hex(f[0]), S:hex(f[1]), g:hex(o.guard || '#f2bf3e'), k:hex(o.grip || '#3a2c4a'), K:hex(o.grip2 || '#5a456e') }, 2, len + 3)(g, hand, ang, P);
    if (o.sparks) motes(g, hand, ang, P, len, o.sparks, o.count || 4); } }); }
/* a pole weapon: a head drawn from rows on a long shaft */
function poleL(id, jp, en, desc, head, legend, o, perk){ const shaft = o.shaft || 20, rows = head.concat(rep('.'.repeat((head[0].length - 1) >> 1) + 'w' + '.'.repeat((head[0].length - 1) >> 1), shaft)), px = (head[0].length - 1) >> 1;
  return L5('hand', id, jp, en, desc, perk, { aura:o.aura, draw(g, hand, ang, P){ const lg = typeof legend === 'function' ? legend(P) : legend, m = {}; Object.keys(lg).forEach(k => { m[k] = hex(lg[k]); }); m.w = m.w || W.b;
    held(rows, m, px, rows.length - 4)(g, hand, ang, P); if (o.sparks) motes(g, hand, ang, P, rows.length, o.sparks, o.count || 4); } }); }
const cyc = (P, list, sp=8) => list[Math.floor(P.t*sp) % list.length];

/* ================= weapons ================= */
bladeL('kokuu', 'こくうのたち', 'Void Edge', 'A blade of night with a hole where its edge should be. Light leans toward it and does not come back.',
  [['#2a1438','#8a5ad0'],['#14081e','#c49aff'],['#3a1a5a','#6a3aa8']], { sparks:['#c49aff','#ffffff','#6a3aa8','#14081e'], guard:'#6a3aa8', grip:'#14081e', grip2:'#2a1438', len:23, aura:'yami' },
  T('こくう', 'Black Hole', 6, 'void', { slow:1.5 }));
bladeL('houou', 'ほうおうけん', 'Phoenix Blade', 'Its fire goes out only to light again, brighter. The firebird it calls mends what it passes over.',
  [['#fff3a8','#ff7a3a'],['#ffd24a','#e0362e'],['#ffffff','#ff9a3a']], { sparks:['#ffd24a','#ff7a3a','#fff3a8','#e0362e'], count:6, guard:'#e0362e', grip:'#5a1408', grip2:'#8a2a10', len:23, aura:'hinoko' },
  T('ほうおう', 'Phoenix Flight', 5, 'phoenix', { heal:0.5 }));
poleL('seiryu', 'せいりゅうのやり', 'Azure Dragon Spear', 'The spear of the guardian of the east. When it is pleased, a dragon of blue and gold rides the sky.',
  ['..t..','.tTt.','.tTt.','tTTTt','.tTt.','..T..','.rrr.','rRRRr','.rrr.'], P => ({ t:cyc(P, ['#9ad6ff','#ffffff','#5ab0ff']), T:'#1f50b0', r:'#ffd24a', R:'#c88a1c', w:'#1f6a4a' }), { sparks:['#ffd24a','#9ad6ff','#ffffff'], shaft:20 },
  T('せいりゅう', 'Azure Dragon', 5, 'dragon', { ki:0.2 }));
bladeL('watatsumi', 'わだつみのつるぎ', 'Sea God’s Sword', 'Salt-white and deep blue. Hold it to your ear and you hear surf; swing it and the sea answers.',
  [['#ffffff','#3c86e0'],['#bfe6ff','#1f50b0'],['#ffffff','#5ab0ff']], { sparks:['#ffffff','#9ad6ff','#3c86e0'], guard:'#9ad6ff', grip:'#0e2a6a', grip2:'#1f50b0', len:22 },
  T('おおつなみ', 'Great Wave', 6, 'tsunami', { slow:2.5 }));
poleL('hyoga', 'ひょうがのやり', 'Glacier Lance', 'Carved from ice older than the mountains. Where it points, the cold rises out of the ground.',
  ['...i...','..iIi..','..iIi..','.iIIIi.','.iIIIi.','iIIWIIi','.iIIIi.','..iIi..','...I...'], P => ({ i:cyc(P, ['#bfe9ff','#ffffff','#9fd4f5'], 5), I:'#6fb8e8', W:'#ffffff', w:'#8ab0c8' }), { sparks:['#ffffff','#bfe9ff'], shaft:18 },
  T('ひょうが', 'Ice Spires', 5, 'icicle', { freeze:2 }));
bladeL('kumokiri', 'くもきり', 'Cloud Splitter', 'So long and so sharp it once cut a cloud in two. The two halves are still drifting apart.',
  [['#ffffff','#e8f0f8'],['#fffbe0','#ffffff']], { sparks:['#ffffff','#fff3a8'], count:6, guard:'#d9a441', len:27 },
  T('くもきり', 'Sky Split', 8, 'skysplit'));
bladeL('nanairo', 'なないろのやいば', 'Prism Blade', 'Clear as glass until the light hits it. Then it is every color at once and something besides.',
  [['#ff6a6a','#ffd24a'],['#ffd24a','#6cbf4b'],['#6cbf4b','#4f8fe0'],['#4f8fe0','#b06ae0'],['#b06ae0','#ff6a6a']], { sparks:['#ffffff','#ffd24a','#9ad6ff','#ffb3c8'], count:5, speed:12, guard:'#ffffff', len:23 },
  T('にじのひかり', 'Prism Beam', 6, 'prism', { ki:0.2 }));
poleL('hoshifuri', 'ほしふりのつえ', 'Starfall Staff', 'Topped with a star that never quite agreed to be caught. It goes off like one, too.',
  ['..s..','.sSs.','sSWSs','.sSs.','s.S.s','..g..','.ggg.'], P => ({ s:cyc(P, ['#fff3a8','#ffffff','#ffd24a']), S:'#ffd24a', W:'#ffffff', g:'#c88a1c', w:'#5a3a6a' }), { sparks:['#ffffff','#fff3a8','#c9a6ff'], count:5, shaft:19 },
  T('ちょうしんせい', 'Supernova', 8, 'supernova'));
poleL('inseki', 'いんせきのつち', 'Meteor Hammer', 'The head is a piece of a falling star that landed in a blacksmith’s garden. It would like to fall again.',
  ['rrrrrrr','rRRRRRr','rROORRr','rRRRORr','rrrrrrr','...g...'], P => ({ r:'#3a3448', R:'#5a5468', O:cyc(P, ['#ff8a3a','#ffd06a','#ff5a2a']), g:'#c88a1c', w:'#4a3428' }), { sparks:['#ff8a3a','#ffd06a'], count:3, shaft:16 },
  T('いんせき', 'Meteor Strike', 9, 'bigmeteor'));
poleL('toki', 'ときのつえ', 'Hourglass Staff', 'The sand runs up as often as down. When the hourglass turns, the world pauses to watch.',
  ['ggggg','.sss.','.SsS.','..S..','.sSs.','.SSS.','ggggg','..g..'], P => ({ g:'#d9a441', s:'#cfe8f4', S:cyc(P, ['#f2d07a','#ffe7a0'], 3), w:'#3a2c4a' }), { sparks:['#fff3a8','#cfe8f4'], count:3, shaft:18 },
  T('ときどめ', 'Stopped Clock', 5, 'timestop', { freeze:3 }));

/* ================= on your back ================= */
L5('back', 'raijindaiko', 'らいじんのたいこ', 'Thunder God’s Drums', 'A ring of drums like the ones the god of thunder beats. They rumble when you are on a roll.',
  T('らいじんのたいこ', 'Drum Thunder', 7, 'drums'),
  { aura:'inazuma', draw(g, a, P){ g.part(() => { for (let i = 0; i <= 12; i++) { const an = Math.PI*(1.1 + i*0.8/12), x = a.x - 4 + cos(an)*17, y = a.y - 8 + sin(an)*17; g.p(Math.round(x), Math.round(y), G.b); } });
    for (let i = 0; i < 5; i++) { const an = Math.PI*(1.1 + i*0.2), x = Math.round(a.x - 4 + cos(an)*17), y = Math.round(a.y - 8 + sin(an)*17), beat = (Math.floor(P.t*6) % 5) === i;
      g.part(() => { g.ovalS(x - 3, y - 3, 7, 7, ramp(beat ? '#ff5a4a' : '#c8372f')); g.p(x, y, hex('#ffd24a')); g.p(x - 1, y, hex('#ffd24a')); }); } } });
L5('back', 'yatanokagami', 'やたのかがみ', 'Sun Mirror', 'A bronze mirror polished until it holds a little of the sun. It warms you, and on a streak it shines.',
  T('ひかりのかがみ', 'Sunburst', 5, 'sunburst', { heal:0.5 }),
  { draw(g, a, P){ const cx = a.x - 4, cy = a.y - 12, k = Math.floor(P.t*6); g.part(() => { for (let i = 0; i < 8; i++) { const an = i*Math.PI/4 + (k % 2)*0.2, l = 13 + (i + k) % 3; g.line(cx + cos(an)*9, cy + sin(an)*9, cx + cos(an)*l, cy + sin(an)*l, hex(i % 2 ? '#ffd24a' : '#fff3a8')); } });
    g.part(() => { g.ovalS(cx - 8, cy - 8, 17, 17, ramp('#d9a441')); g.ovalS(cx - 5, cy - 5, 11, 11, ramp('#fff3c8')); g.p(cx - 2, cy - 3, hex('#ffffff')); g.p(cx - 1, cy - 3, hex('#ffffff')); }); } });
L5('back', 'tengunohane', 'てんぐのはね', 'Tengu Wings', 'Great dark wings from the mountain goblins. One beat of them and the wind goes wherever you say.',
  T('てんぐかぜ', 'Tengu Gale', 5, 'tornado', { slow:2 }),
  { draw(g, a, P){ const up = Math.round(sin(P.t*3)*2); [-1, 1].forEach(s => g.part(() => { for (let i = 0; i < 6; i++) { const an = -Math.PI/2 + s*(0.35 + i*0.22), l = 20 - i*1.5, x0 = a.x - 4 + s*3, y0 = a.y - 2, x1 = x0 + cos(an)*l*1.2, y1 = y0 + sin(an)*l + up*(i/3);
      g.line(x0, y0, x1, y1, hex(i % 2 ? '#2a2438' : '#3a3448'), 3); g.p(Math.round(x1), Math.round(y1), hex('#ffffff')); } })); } });
L5('back', 'ryunobori', 'りゅうののぼり', 'Dragon-Koi Streamer', 'A koi streamer that, they say, swam up a waterfall and came out the top a dragon.',
  T('とうりゅうもん', 'Dragon Gate', 6, 'koi', { ki:0.25 }),
  { draw(g, a, P){ const x = a.x - 7, top = a.y - 36; g.part(() => { g.vl(x, top, 42, W.b); g.vl(x + 1, top, 42, W.d); g.ovalS(x - 1, top - 3, 4, 4, ramp('#ffd24a')); });
    g.part(() => { for (let i = 0; i < 9; i++) { const sy = top + 2 + i*2, sx = x - 2 - i*2 + Math.round(sin(P.t*5 - i*0.7)*1.5); g.rect(sx - 4, sy, 5, 3, hex(i % 3 === 0 ? '#ffd24a' : i % 3 === 1 ? '#3c86e0' : '#1f50b0')); }
      g.rect(x - 4, top + 1, 4, 4, hex('#3c86e0')); g.p(x - 3, top + 2, hex('#ffffff')); g.p(x - 1, top, hex('#ffd24a')); }); } });
L5('back', 'oohanabi', 'おおはなびのつつ', 'Grand Fireworks Tube', 'A festival launcher as long as you are tall. It is always, always loaded.',
  T('おおはなび', 'Grand Finale', 8, 'grandfireworks'),
  { draw(g, a, P){ const x = a.x - 12, top = a.y - 26; g.part(() => { g.rrectS(x, top, 8, 30, 2, ramp('#c8372f')); g.rect(x, top + 6, 8, 2, G.b); g.rect(x, top + 18, 8, 2, G.b); g.rect(x + 1, top, 6, 2, hex('#2a1f38')); });
    const k = Math.floor(P.t*10); for (let i = 0; i < 3; i++) g.p(x + 2 + ((k + i*3) % 5), top - 2 - ((k + i) % 4), hex(['#ffd24a','#ff7aa0','#9ad6ff'][i])); } });

/* ================= on your head ================= */
L5('head', 'tsukuyomi', 'つくよみのかんむり', 'Moon Crown', 'A crown shaped like the new moon. When you are doing well, the full one comes up to see.',
  T('つきのでばん', 'Rising Moon', 5, 'bigmoon', { slow:3 }),
  { draw(g, a, P){ const hw = (a.w >> 1) + 1; g.part(() => { g.rect(a.x - hw, a.y, hw*2, 3, G.b); g.hl(a.x - hw, a.y + 2, hw*2, G.d); });
    g.part(() => { const cx = a.x, cy = a.y - 6; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const in1 = x*x + y*y <= 36, in2 = (x - 3)*(x - 3) + (y + 1)*(y + 1) <= 26; if (in1 && !in2) g.p(cx + x, cy + y, hex(y < -2 ? '#ffffff' : '#fff3c8')); } });
    const k = Math.floor(P.t*4) % 3; g.p(a.x + 6, a.y - 9 + k, hex('#ffffff')); } });
L5('head', 'kitsunebinomen', 'きつねびのめん', 'Foxfire Mask', 'A shrine fox mask worn to one side. Blue fire keeps it company and runs errands on a streak.',
  T('きつねびのわ', 'Foxfire Ring', 6, 'foxring', { ki:0.2 }),
  { draw(g, a, P){ const x = a.x + 2, y = a.y + 1; g.part(() => { g.ovalS(x - 1, y - 1, 11, 9, ramp('#ffffff')); g.rect(x, y - 4, 3, 3, hex('#ffffff')); g.rect(x + 6, y - 4, 3, 3, hex('#ffffff')); g.p(x + 1, y - 3, hex('#e0432e')); g.p(x + 7, y - 3, hex('#e0432e'));
      g.hl(x + 1, y + 2, 3, hex('#e0432e')); g.hl(x + 6, y + 2, 3, hex('#e0432e')); g.p(x + 4, y + 5, hex('#2a1f38')); });
    for (let i = 0; i < 3; i++) { const an = P.t*3 + i*2.09, fx = Math.round(a.x + cos(an)*12), fy = Math.round(a.y - 4 + sin(an)*5); g.part(() => { g.rect(fx, fy, 2, 3, hex('#3a8ae8')); g.p(fx, fy - 1, hex('#8ad8ff')); g.p(fx + 1, fy, hex('#e0ffff')); }, false); } } });
L5('head', 'tokohana', 'とこはなのかんざし', 'Ever-Blooming Hairpin', 'A hairpin with a flower that has not closed in three hundred years. On a streak it opens enormous.',
  T('まんかい', 'Full Bloom', 5, 'bigbloom', { heal:0.5 }),
  { draw(g, a, P){ const x = a.x + 6, y = a.y + 1, sw = Math.round(sin(P.t*2.5)*1); g.part(() => { g.line(x - 6, y + 4, x + 2, y - 2, hex('#d9a441')); });
    g.part(() => { [[0,-3],[3,0],[0,3],[-3,0]].forEach(([dx, dy]) => g.ovalS(x + dx - 2, y + dy - 2, 5, 5, ramp('#ffb3c8'))); g.rect(x - 1, y - 1, 2, 2, hex('#ffd24a')); });
    g.part(() => { for (let i = 0; i < 3; i++) g.p(x + 1 + sw, y + 5 + i*2, hex(i === 2 ? '#ff7aa0' : '#ffd24a')); }, false); } });

/* ================= a robe ================= */
L5('top', 'nanairohagoromo', 'なないろのはごろも', 'Robe of Seven Colors', 'The celestial robe from the old story, in every color of the rainbow. It flows even when the air is still.',
  T('にじのおび', 'Rainbow Ribbons', 7, 'rainbowwave'),
  { outfit:{ body:'#ffffff', collar:'#ffd24a', sleeve:'#ffffff', belt:'#ffd24a', wide:true, rainbow:true, sheen:true } });

/* ================= for your feet ================= */
L5('legs', 'aurorageta', 'オーロラのげた', 'Aurora Steps', 'Geta carved from the far north’s winter sky. Every step leaves a little green light behind; a streak lights the whole sky.',
  T('オーロラ', 'Aurora', 6, 'aurora', { slow:2 }),
  { legwear:{ leg:'#1f3a5a', shoe:{ style:'geta', ramp:'#3cc0b0' } }, shoesOnly:true });

/* talents for anything that carries one (not only weapons) */
IT.perkOfAny = it => it ? (it.perk || IT.perkOf(it)) : null;
IT.perksOf = L => ['hand','back','head','top','legs','fx'].map(s => IT.perkOfAny(L && L[s])).filter(Boolean);
const oldText = IT.perkText;
IT.perkText = it => { if (!it || !it.perk) return oldText(it); const p = it.perk, bits = [`+${p.coins} 小判`];
  if (p.heal) bits.push('restores half a heart'); if (p.freeze) bits.push(`stops the words for ${p.freeze}s`); if (p.slow) bits.push(`words slow for ${p.slow}s`); if (p.ki) bits.push(`ability +${Math.round(p.ki*100)}%`);
  return `${p.jp} · ${p.en} — every ${p.every} correct in a row: ${bits.join(', ')}.`; };
})();
