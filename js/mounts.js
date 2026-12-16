/* ことばの旅人 — のりもの: creatures to ride.
   A mount is an item in the `mount` slot. It is drawn on its own small canvas underneath the rider,
   who is lifted by `lift` sprite pixels. Legs follow the rider's walk / leap pose, so mounts trot
   and gallop in step. Six are sold (at a princely price); four are rare victory drops (dropOnly). */
(function(){
'use strict';
const JV = window.JV, PX = JV.px, R = JV.rig, C = PX.C, ramp = PX.ramp, hex = PX.hex, sin = Math.sin, cos = Math.cos;
const IT = JV.items, CX = PX.CX, GY = PX.GY, INK = hex('#2a1f38'), WH = C.white, G = C.gold;
IT.SLOTS.push('mount');
IT.SLOT_INFO.mount = { jp:'のりもの', en:'Mounts' };
const baseCompat = IT.compatible;
IT.compatible = (item, charDef) => item && item.slot === 'mount' ? !!charDef && charDef.mount !== false : baseCompat(item, charDef);

/* four-legged body shared by most mounts. o: { body, len, h, legH, leg, saddle, head(g,x,y,P), tail(g,x,y,P), deco(g,bx,top,P) } */
function quad(g, P, o){
  const len = o.len || 36, h = o.h || 13, legH = o.legH || 10, B = ramp(o.body), Lg = ramp(o.leg || o.body);
  const bx = CX - (len>>1) - 2, top = GY - legH - h + 1 + ((P.by|0) ? 1 : 0), air = P.air;
  const off = air ? [-4,-3,4,5] : [P.lf[0], P.rf[0], P.rf[0], P.lf[0]], up = air ? [2,3,3,2] : [-P.lf[1], -P.rf[1], -P.rf[1], -P.lf[1]];
  if (o.tail) o.tail(g, bx+1, top+3, P);
  [bx+4, bx+9, bx+len-11, bx+len-6].forEach((lx, i) => g.part(() => { const x = lx + Math.round(off[i]*0.8), y1 = GY - up[i];
    g.line(lx+1, top+h-3, x+1, y1-2, i%2 ? Lg.d : Lg.b, 3); g.rect(x, y1-1, 3, 2, hex(o.hoof || '#2a1f38')); }));
  g.part(() => { g.ovalS(bx, top, len, h, B); if (o.belly) g.oval(bx+5, top+h-5, len-10, 4, ramp(o.belly).b); if (o.deco) o.deco(g, bx, top, P); });
  if (o.saddle !== false) g.part(() => { const S = ramp(o.saddle || '#c8372f'), sx = CX-8; g.rrect(sx, top-1, 16, 7, 2, S.b); g.hl(sx, top+5, 16, G.b); g.hl(sx+1, top-1, 14, S.l); g.rect(sx+6, top+5, 3, 4, S.d); g.rect(sx+6, top+9, 3, 2, G.b); });
  if (o.head) o.head(g, bx+len-3, top+2, P);
}
const eye = (g, x, y, P) => { if (P.eyes === 'blink' || P.eyes === 'happy') g.hl(x, y+1, 2, INK); else { g.rect(x, y, 2, 3, INK); g.p(x, y, WH); } };
const M = (id, rarity, price, jp, en, desc, lift, draw, extra) => IT.add(Object.assign({ id, slot:'mount', rarity, price, name:{ jp, en }, desc, lift, draw }, extra));

/* ---------- sold in the shop ---------- */
M('uma', 3, 9000, 'うま', 'Chestnut Horse', 'A steady mare who knows every road in the country. Trots when you walk, gallops when you leap.', 15, (g, P) => {
  const Br = ramp(['#c98a52','#a2663a','#744424','#4e2c16']), Mn = ramp('#3a2418');
  quad(g, P, { body:Br, leg:Br, belly:'#b87a48',
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*4)*2); g.line(x, y, x-7, y+6+s, Mn.b, 3); g.line(x-7, y+6+s, x-8, y+13, Mn.d, 2); }); },
    head(g, x, y, P){ g.part(() => { g.poly([[x-6,y+6],[x+2,y-10],[x+8,y-9],[x+3,y+7]], Br.b); g.rim(x-7, y-11, 17, 20, Br); });
      g.part(() => { g.rrectS(x+2, y-15, 13, 8, 3, Br); g.rect(x+12, y-11, 3, 3, hex('#e8cfa0')); g.p(x+14, y-10, INK); g.poly([[x+3,y-15],[x+4,y-19],[x+6,y-15]], Br.d); });
      g.part(() => { for (let i=0;i<5;i++) g.rect(x-3+i, y-11+i*3, 3, 4, Mn.b); }); eye(g, x+7, y-13, P); g.line(x+11, y-9, x-2, y+1, hex('#c8372f')); } });
});
M('inoshishi', 3, 8000, 'いのしし', 'Mountain Boar', 'Charges straight ahead and never, ever takes the scenic route.', 13, (g, P) => {
  const Br = ramp(['#a8805a','#7d5a3c','#553a26','#382416']);
  quad(g, P, { body:Br, len:34, h:15, legH:8, leg:'#553a26',
    deco(g, bx, top){ for (let i=4;i<28;i+=4) { g.p(bx+i, top-1, Br.k); g.p(bx+i+1, top-2, Br.k); } },
    tail(g, x, y, P){ g.part(() => g.line(x, y, x-4, y-3+Math.round(sin(P.t*8)), Br.d, 2)); },
    head(g, x, y, P){ g.part(() => { g.ovalS(x-3, y-6, 17, 15, Br); g.rrectS(x+10, y, 7, 7, 2, ['#e8b89a','#d49a7a','#a87058']); g.p(x+14, y+2, INK); g.p(x+14, y+4, INK);
        g.rect(x+8, y+6, 2, 4, WH); g.p(x+8, y+5, WH); g.poly([[x,y-5],[x+1,y-9],[x+4,y-5]], Br.d); }); eye(g, x+6, y-2, P); } });
});
M('shika', 3, 10000, 'しか', 'Nara Deer', 'Bows politely before every journey. Will accept crackers as payment.', 16, (g, P) => {
  const Tn = ramp(['#e8b878','#cf955a','#a06c3c','#6e4826']), An = ramp('#e8cfa0');
  quad(g, P, { body:Tn, len:32, h:11, legH:12, leg:Tn, belly:'#fff3e0',
    deco(g, bx, top){ [[6,3],[11,5],[16,3],[21,5],[9,7],[19,7]].forEach(([dx,dy]) => g.p(bx+dx, top+dy, WH)); },
    tail(g, x, y){ g.part(() => { g.rect(x-2, y-1, 4, 4, WH); g.p(x-2, y-1, Tn.b); }); },
    head(g, x, y, P){ g.part(() => { g.poly([[x-5,y+4],[x+1,y-9],[x+6,y-8],[x+2,y+5]], Tn.b); g.rim(x-6, y-10, 14, 17, Tn); });
      g.part(() => { [-1,1].forEach(s => { const ax = x+5+s*2; g.line(ax, y-13, ax+s*3, y-21, An.b); g.line(ax+s*2, y-18, ax+s*5, y-19, An.b); g.line(ax+s*1, y-16, ax-s*1, y-19, An.b); }); });
      g.part(() => { g.rrectS(x+1, y-14, 11, 8, 3, Tn); g.rect(x+10, y-10, 2, 2, INK); g.poly([[x+1,y-13],[x-2,y-16],[x+3,y-14]], Tn.d); }); eye(g, x+6, y-12, P); } });
});
M('kame', 3, 8500, 'おおがめ', 'Great Tortoise', 'Slow? Certainly. But it has never once been late, because it never stops.', 14, (g, P) => {
  const Sh = ramp(['#8fce8a','#4f9a5a','#2f6b3f','#1f4a2c']), Sk = ramp(['#f3e7a4','#d9c97a','#a89a50']);
  const st = P.air ? 2 : (P.lf[0]|0), by = (P.by|0) ? 1 : 0;
  [[CX-13,-st],[CX+9,st]].forEach(([x,o]) => g.part(() => g.rrectS(x+Math.round(o*0.6), GY-6, 6, 7, 2, Sk)));
  g.part(() => { g.line(CX-18, GY-6, CX-23, GY-4+Math.round(sin(P.t*3)), Sk.b, 2); });
  g.part(() => { const hx = CX+17+(P.air?2:0); g.rrectS(hx-3, GY-15+by, 10, 8, 3, Sk); eye(g, hx+3, GY-13+by, P); g.hl(hx+3, GY-9+by, 3, Sk.d); });
  g.part(() => { g.dome(CX-19, GY-19+by, 38, 15, Sh); g.rect(CX-19, GY-5+by, 38, 2, Sk.d);
    [[-10,-12],[0,-15],[10,-12],[-5,-8],[5,-8]].forEach(([dx,dy]) => { g.rect(CX+dx-2, GY+dy+by, 5, 3, Sh.l); g.hl(CX+dx-2, GY+dy+3+by, 5, Sh.d); }); });
});
M('gama', 4, 14000, 'おおがま', 'Giant Toad', 'The ninja\'s favorite ride. It does not walk anywhere: it arrives.', 15, (g, P) => {
  const Gn = ramp(['#b6dd7a','#7fae4a','#4f7f34','#2f5524']), Be = ramp('#f3e7a4'), by = (P.by|0) ? 2 : 0, air = P.air;
  g.part(() => { g.ovalS(CX-21, GY-(air?6:9), 13, air?6:9, Gn); g.rect(CX-23-(air?4:0), GY-2, 8, 2, Gn.d); });
  g.part(() => { g.ovalS(CX+9, GY-(air?5:7), 10, 7, Gn); g.rect(CX+13, GY-2, 8, 2, Gn.d); });
  g.part(() => { g.ovalS(CX-19, GY-21+by, 38, 20-by, Gn); g.oval(CX-12, GY-10, 26, 8, Be.b); [[-12,-17],[-4,-19],[5,-18],[-8,-13]].forEach(([dx,dy]) => g.rect(CX+dx, GY+dy+by, 2, 2, Gn.k)); });
  g.part(() => { g.ovalS(CX+6, GY-27+by, 9, 9, Gn); g.oval(CX+8, GY-26+by, 6, 6, hex('#ffe08a')); });
  if (P.eyes === 'blink') g.hl(CX+9, GY-23+by, 4, INK); else g.rect(CX+10, GY-25+by, 2, 4, INK);
  g.hl(CX+8, GY-14+by, 10, Gn.k); if (P.mouth === 'open') g.rect(CX+12, GY-13+by, 5, 3, hex('#f7828c'));
}, { style:'hop' });
M('kintoun', 4, 18000, 'きんとうん', 'Nimbus Cloud', 'A golden cloud that comes when called. Only the pure of heart — and the good at grammar — can ride it.', 12, (g, P) => {
  const Cl = ramp(['#ffffff','#fff3c2','#ffd98a','#e8a94a']), b = Math.round(sin(P.t*2.4)*1.5), st = P.air ? 4 : 0;
  g.part(() => { [[-22,-9,14,10],[-13,-13,16,13],[-1,-12,15,12],[9,-9,14,10],[-18,-5,36,7]].forEach(([x,y,w,h]) => g.ovalS(CX+x-st, GY+y+b-3, w+st*2/3|0, h, Cl)); });
  g.part(() => { g.ovalS(CX-30-st*2, GY-6+b, 10, 5, Cl); g.ovalS(CX-37-st*3, GY-4+b, 6, 3, Cl); }, false);
  [[-8,-12],[4,-10],[-14,-7]].forEach(([dx,dy], i) => { if (Math.floor(P.t*4+i)%3===0) g.p(CX+dx, GY+dy+b-3, WH); });
}, { float:true });

/* ---------- rare victory drops (never sold) ---------- */
const drop = { dropOnly:true };
M('tora', 4, 0, 'とら', 'Bamboo Tiger', 'Padded out of a painted screen one night and has followed brave travelers ever since.', 14, (g, P) => {
  const Or = ramp(['#ffc06a','#f0963a','#c2681f','#8a4416']), K = hex('#2a1f38');
  quad(g, P, { body:Or, len:36, h:13, legH:9, leg:Or, belly:'#fff3e0', hoof:'#fff3e0',
    deco(g, bx, top){ for (let i=5;i<32;i+=5) { g.vl(bx+i, top+1, 5, K); g.p(bx+i+1, top+6, K); } },
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*3)*2); g.line(x, y, x-6, y-6+s, Or.b, 3); g.line(x-6, y-6+s, x-5, y-12+s, Or.b, 3); g.rect(x-7, y-9+s, 3, 1, K); g.rect(x-6, y-13+s, 3, 2, K); }); },
    head(g, x, y, P){ g.part(() => { g.ovalS(x-4, y-12, 18, 16, Or); g.oval(x+4, y-3, 9, 6, hex('#fff3e0')); g.rect(x+8, y-3, 2, 2, hex('#f7828c'));
        [[-1,-13],[9,-13]].forEach(([dx,dy]) => { g.rect(x+dx, y+dy, 4, 3, Or.b); g.p(x+dx+1, y+dy+1, K); }); g.vl(x+4, y-11, 3, K); g.vl(x+7, y-11, 3, K); g.hl(x-3, y-5, 3, K); g.hl(x+11, y-6, 3, K); });
      eye(g, x+2, y-7, P); eye(g, x+9, y-7, P); } });
}, drop);
M('ookitsune', 4, 0, 'おおぎつね', 'Great Fox', 'A fox the size of a pony, sent by the harvest shrine to carry its favorite student.', 14, (g, P) => {
  const F = ramp(['#ffb866','#f28c3a','#c4611f','#8a3d16']), Wt = ramp(['#ffffff','#fff6ea','#e3d3c0']);
  quad(g, P, { body:F, len:34, h:12, legH:10, leg:'#5a3323', belly:'#fff6ea', saddle:'#2f58ad',
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*3.4)*2); g.ovalS(x-17, y-10+s, 20, 12, F); g.mark(x-18, y-11+s, 8, 14, F, Wt); }); },
    head(g, x, y, P){ g.part(() => { [0,7].forEach(d => { g.poly([[x-1+d,y-9],[x+2+d,y-18-(P.ear|0)],[x+5+d,y-9]], d ? F.d : F.b); g.p(x+2+d, y-17-(P.ear|0), hex('#5a3323')); }); });
      g.part(() => { g.ovalS(x-3, y-12, 17, 14, F); g.poly([[x+8,y-4],[x+19,y-1],[x+8,y+2]], Wt.b); g.mark(x-3, y-4, 17, 7, F, Wt); g.rect(x+17, y-2, 2, 2, INK); }); eye(g, x+7, y-8, P); } });
}, drop);
M('kirin', 5, 0, 'きりん', 'Kirin', 'The gentle beast of good omen. It appears only in the reign of a wise ruler — or beside a very diligent student.', 16, (g, P) => {
  const Sc = ramp(['#9ff0d0','#3fb89a','#278a78','#185f58']), Fl = ['#fff3a8','#ffb347','#f0564e'], f = Math.floor(P.t*8)%3;
  quad(g, P, { body:Sc, len:34, h:12, legH:12, leg:Sc, belly:'#fff6d0', hoof:'#f2bf3e', saddle:'#7a4b9a',
    deco(g, bx, top, P){ g.mark(bx, top, 34, 12, Sc, ['#c9ffe8','#6fd8b8','#3fae8a'], R.patterns.scales); for (let i=3;i<30;i+=4) g.p(bx+i, top-1-((i+f)%2), hex(Fl[(i+f)%3])); },
    tail(g, x, y, P){ g.part(() => { for (let i=0;i<4;i++) g.ovalS(x-5-i*3, y-3-i*2+Math.round(sin(P.t*5+i)*1.5), 6, 6, [Fl[0], Fl[(i+f)%3], Fl[2]]); }, false); },
    head(g, x, y, P){ g.part(() => { g.poly([[x-5,y+4],[x+1,y-9],[x+6,y-8],[x+2,y+5]], Sc.b); g.rim(x-6, y-10, 14, 17, Sc); });
      g.part(() => { g.line(x+5, y-14, x+7, y-22, G.b, 2); g.p(x+7, y-23, G.l); });
      g.part(() => { g.rrectS(x+1, y-15, 12, 8, 3, Sc); g.rect(x+11, y-11, 2, 2, INK); g.line(x+12, y-9, x+15, y-5+f, hex('#fff3a8')); });
      g.part(() => { for (let i=0;i<4;i++) g.rect(x-3+i, y-12+i*3, 3, 3, hex(Fl[(i+f)%3])); }, false); eye(g, x+7, y-13, P); } });
  R.sheen(g, CX-22, GY-30, 44, 20, P.t, Sc);
}, Object.assign({ aura:'sparkle' }, drop));
M('ryu_mount', 5, 0, 'そらのりゅう', 'Sky Dragon', 'A river dragon that rises on the clouds. It carries only those it has decided to be proud of.', 13, (g, P) => {
  const Gn = ramp(['#8fe6c2','#3fae8a','#27806c','#18574f']), Be = ramp(['#fff6d0','#f5e3a0','#d4b96a']), t = P.t, sp = P.air ? 9 : 3;
  const seg = i => [CX-34+i*5.2, GY-9+sin(t*sp - i*0.8)*3 - (i>9 ? (i-9)*2.2 : 0), 4.4+Math.min(i,6)*0.35];
  g.part(() => { const [x,y] = seg(0); g.poly([[x,y-2],[x-8,y-6],[x-5,y],[x-8,y+5],[x,y+2]], G.b); });
  for (let i=1;i<12;i+=2) { const [x,y,r] = seg(i); g.part(() => g.poly([[x-2,y-r+1],[x,y-r-3],[x+2,y-r+1]], G.b)); }
  g.part(() => { for (let i=0;i<13;i++){ const [x,y,r] = seg(i); g.ovalS(Math.round(x-r), Math.round(y-r), Math.round(r*2), Math.round(r*2), Gn); g.hl(Math.round(x-r*0.5), Math.round(y+r)-2, Math.max(2,Math.round(r)), Be.b); } });
  const [hx0, hy0] = seg(12), hx = Math.round(hx0)+3, hy = Math.round(hy0)-4;
  g.part(() => { [-1,1].forEach(s => { g.line(hx+s*3, hy-6, hx+s*5-2, hy-13, G.b, 2); g.line(hx+s*4-1, hy-10, hx+s*8-2, hy-11, G.b); }); });
  g.part(() => { g.ovalS(hx-8, hy-8, 16, 14, Gn); g.rrectS(hx+3, hy-2, 11, 7, 3, ['#b6f2d6','#6fd0aa','#3fae8a']); g.p(hx+11, hy, Gn.k); g.hl(hx-5, hy+4, 9, Be.b); });
  const wv = Math.round(sin(t*4)*1.5); g.line(hx+12, hy+2, hx+18, hy+5+wv, hex('#fff3a8')); g.line(hx+10, hy+4, hx+14, hy+9-wv, hex('#fff3a8')); eye(g, hx+3, hy-4, P);
  g.part(() => { g.ovalS(CX-34, GY-4, 22, 5, ['#ffffff','#f4f8ff','#cfdcf2']); g.ovalS(CX-6, GY-3, 20, 4, ['#ffffff','#f4f8ff','#cfdcf2']); }, false);
}, Object.assign({ aura:'sparkle', float:true }, drop));
/* ---------- five more rare drops ---------- */
const eyeOn = (g, x, y, P, col) => { if (P.eyes === 'blink' || P.eyes === 'happy') g.hl(x, y+1, 2, col); else { g.rect(x, y, 2, 3, col); g.p(x, y, WH); } };
M('raiba', 5, 0, 'らいば', 'Thunder Steed', 'A black stallion with a mane of gold lightning. The thunder follows one polite step behind.', 15, (g, P) => {
  const Bk = ramp(['#4a4660','#2c2a3c','#1a1826','#0e0d16']), Gd = ramp(['#fff6b0','#ffd24a','#d89a1c','#8a5a10']), f = Math.floor(P.t*10)%3;
  quad(g, P, { body:Bk, leg:Bk, hoof:'#ffd24a', saddle:'#ffd24a', belly:'#3a3650',
    deco(g, bx, top){ g.hl(bx+6, top+3, 20, Gd.d); if (f === 0) { g.p(bx+10, top+6, Gd.l); g.p(bx+18, top+5, Gd.l); } },
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*5)*2); g.line(x, y, x-5, y+3+s, Gd.b, 3); g.line(x-5, y+3+s, x-9, y+1+s, Gd.l, 2); g.line(x-9, y+1+s, x-10, y+8, Gd.b, 2); }); },
    head(g, x, y, P){ g.part(() => { g.poly([[x-6,y+6],[x+2,y-10],[x+8,y-9],[x+3,y+7]], Bk.b); g.rim(x-7, y-11, 17, 20, Bk); });
      g.part(() => { g.rrectS(x+2, y-15, 13, 8, 3, Bk); g.rect(x+12, y-11, 3, 3, hex('#5a5670')); g.poly([[x+3,y-15],[x+4,y-19],[x+6,y-15]], Bk.d); });
      g.part(() => { for (let i=0;i<5;i++) { g.rect(x-3+i, y-11+i*3, 3, 4, (i+f)%3 === 0 ? Gd.l : Gd.b); if ((i+f)%2) g.p(x-5+i, y-11+i*3, Gd.l); } });
      eyeOn(g, x+7, y-13, P, Gd.l); g.line(x+11, y-9, x-2, y+1, Gd.b); } });
  if (f === 0) { g.p(CX-22, GY-30, hex('#fff7a8')); g.p(CX-21, GY-29, hex('#fff7a8')); g.p(CX+24, GY-36, hex('#bff4ff')); g.p(CX+25, GY-35, hex('#bff4ff')); }
}, Object.assign({ aura:'inazuma' }, drop));
M('ooshiba', 4, 0, 'おおしば', 'Giant Shiba', 'A very good dog at a very good size. Smiles the whole way and stops for every interesting smell.', 15, (g, P) => {
  const Or = ramp(['#f6c07a','#e39a4a','#b8702c','#7c4818']), Wt = ramp(['#ffffff','#fff6ea','#e8d8c4']);
  quad(g, P, { body:Or, len:34, h:13, legH:10, leg:Or, belly:'#fff6ea', hoof:'#fff6ea', saddle:'#3f7fd0',
    tail(g, x, y, P){ g.part(() => { const s = Math.round(sin(P.t*7)); g.ovalS(x-6, y-10+s, 9, 9, Or); g.oval(x-4, y-8+s, 5, 5, Wt.b); g.p(x-2, y-6+s, Or.d); }); },
    head(g, x, y, P){ g.part(() => { [0,8].forEach(d => { g.poly([[x-2+d,y-9],[x+1+d,y-17-(P.ear|0)],[x+5+d,y-9]], d ? Or.d : Or.b); g.p(x+1+d, y-12, hex('#f7a8b8')); }); });
      g.part(() => { g.ovalS(x-4, y-12, 18, 15, Or); g.mark(x-4, y-5, 18, 8, Or, Wt); g.rrectS(x+8, y-5, 8, 6, 2, Wt); g.rect(x+14, y-5, 2, 2, INK); g.hl(x+9, y-1, 4, Or.d);
        if (P.mouth === 'open' || Math.floor(P.t*2)%3 === 0) g.rect(x+11, y, 3, 2, hex('#f7828c')); });
      eye(g, x+5, y-8, P); g.p(x+4, y-11, Wt.b); g.p(x+7, y-11, Wt.b); } });
}, drop);
M('kumogoi', 5, 0, 'くもごい', 'Cloud Koi', 'A koi that swam up the waterfall, kept going, and now swims through the sky.', 18, (g, P) => {
  const Wt = ramp(['#ffffff','#f6f2ee','#d8d2d6','#a8a0aa']), Rd = ramp(['#ff8a6a','#e84a2a','#b0301e','#7a1c14']), Gd = ramp(['#fff3a8','#ffd24a','#c8901c']), t = P.t, b = Math.round(sin(t*2.2)*1.5), sw = sin(t*(P.air ? 9 : 4)), y0 = GY-20+b, CL = ['#ffffff','#eef4ff','#c8d4ee'];
  g.part(() => { const tw = Math.round(sw*3); g.poly([[CX-17,y0+4],[CX-27,y0-3+tw],[CX-24,y0+5],[CX-27,y0+13-tw],[CX-17,y0+8]], Rd.b); g.p(CX-24, y0+5, Rd.d); });
  g.part(() => { g.ovalS(CX-19, y0-2, 38, 15, Wt); g.mark(CX-12, y0-2, 9, 8, Wt, Rd); g.mark(CX+2, y0-2, 10, 7, Wt, Rd); g.mark(CX-4, y0+6, 6, 5, Wt, Rd);
    for (let i=-14;i<14;i+=4) g.p(CX+i, y0+4+((i>>2)&1), Wt.d); });
  g.part(() => { const fw = Math.round(sw*2); g.poly([[CX-2,y0+11],[CX-8,y0+17+fw],[CX+3,y0+12]], Wt.b); g.poly([[CX-4,y0-1],[CX-9,y0-6-fw],[CX+2,y0-1]], Rd.b); });
  g.part(() => { g.ovalS(CX+12, y0, 12, 11, Wt); g.mark(CX+12, y0, 6, 5, Wt, Rd); g.p(CX+22, y0+7, INK); g.line(CX+22, y0+8, CX+28, y0+11+Math.round(sw), Gd.b); g.line(CX+21, y0+9, CX+25, y0+14, Gd.b); });
  eye(g, CX+18, y0+3, P);
  g.part(() => { g.ovalS(CX-24, GY-6+b, 18, 6, CL); g.ovalS(CX-2, GY-5+b, 22, 5, CL); g.ovalS(CX+14, GY-7+b, 12, 5, CL); }, false);
  if (Math.floor(t*4)%3 === 0) g.p(CX-30, y0+2, hex('#bfe6ff'));
}, Object.assign({ float:true, aura:'sparkle' }, drop));
M('tanchou', 4, 0, 'たんちょう', 'Red-Crowned Crane', 'A crane of a thousand years. It gives a lift to anyone who carries a folded paper crane — or looks like they might.', 18, (g, P) => {
  const Wt = ramp(['#ffffff','#f6f7fb','#cdd3e2','#9aa2b8']), Bk = hex('#1e1c2a'), t = P.t, fl = sin(t*(P.air ? 12 : 4)), b = Math.round(fl*1.5), y0 = GY-22-b;
  g.part(() => { const up = Math.round(fl*8); g.poly([[CX-6,y0+2],[CX-20,y0-8-up],[CX-30,y0-4-up],[CX-12,y0+6]], Wt.d); g.line(CX-30, y0-4-up, CX-20, y0-8-up, Bk, 2); });
  g.part(() => { g.line(CX-14, y0+8, CX-27, y0+12, hex('#3a3448')); g.line(CX-14, y0+9, CX-27, y0+14, hex('#3a3448')); });
  g.part(() => { g.ovalS(CX-16, y0-2, 30, 13, Wt); g.rect(CX-18, y0+3, 6, 5, Bk); g.p(CX-19, y0+7, Bk); });
  g.part(() => { g.line(CX+11, y0+2, CX+18, y0-10, Bk, 3); g.line(CX+12, y0+3, CX+18, y0-7, Wt.b); g.ovalS(CX+15, y0-16, 8, 7, Wt); g.rect(CX+17, y0-17, 3, 2, hex('#e8384a')); g.rect(CX+15, y0-12, 4, 2, Bk); g.line(CX+22, y0-13, CX+29, y0-12, hex('#c8b48a'), 2); });
  eye(g, CX+19, y0-15, P);
  g.part(() => { const up = Math.round(fl*10); g.poly([[CX-4,y0+1],[CX+6,y0-12-up],[CX-14,y0-16-up],[CX-26,y0-10-up],[CX-10,y0+5]], Wt.b); g.line(CX-26, y0-10-up, CX-14, y0-16-up, Bk, 2); g.p(CX-20, y0-12-up, Bk); });
}, Object.assign({ float:true }, drop));
M('chochinkikyu', 4, 0, 'ちょうちんききゅう', 'Lantern Balloon', 'A festival lantern full of warm air and good wishes. It drifts toward wherever the music is.', 27, (g, P) => {
  const Rd = ramp(['#ff8a6a','#e9503a','#b5302a','#7c1f24']), Gd = ramp(['#fff3a8','#f2bf3e','#b57e17']), t = P.t, b = Math.round(sin(t*1.8)*2), y0 = GY-31+b, fl = Math.floor(t*6)%3;
  g.part(() => { g.rrectS(CX-14, y0, 28, 26, 9, Rd);
    for (let j=4;j<24;j+=4) g.hl(CX-13, y0+j, 26, Rd.d);
    g.oval(CX-9, y0+4, 5, 15, hex(['#ffb08a','#ffc49a','#ffa47a'][fl]));
    g.stamp(CX-3, y0+8, ['wwwwwww','...w...','.wwwww.','...w...','.w.w.w.','w..w..w'], { w:hex('#fff3e0') });
    g.rect(CX-11, y0-2, 22, 3, Gd.b); g.hl(CX-11, y0-2, 22, Gd.l); g.rect(CX-11, y0+25, 22, 3, Gd.b); g.hl(CX-11, y0+27, 22, Gd.d); });
  g.part(() => { g.vl(CX, y0+28, 2, Gd.d); g.rect(CX-2, y0+30, 5, 2, Gd.b); for (let i=0;i<3;i++) g.vl(CX-1+i, y0+32, 2+((i+fl)%2), C.red.b); }, false);
}, Object.assign({ float:true, aura:'glow' }, drop));
/* mounts are never sold: each victory has a 12.5% chance of one turning up as a surprise */
IT.MOUNT_DROPS = IT.list.filter(i => i.slot === 'mount'); IT.MOUNT_DROPS.forEach(i => { i.dropOnly = true; delete i.price; });
/* drawing helpers for mounts defined in later files (items6.js) */
IT._mh = { quad, eye, M };
})();
