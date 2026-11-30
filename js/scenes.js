/* ことばの旅人 — ten more places, painted in code.
   Each scene is drawn once onto a 590×250 pixel canvas (the stage shows it at 2×) and cached as an
   image. The ground the traveler walks on is always the band below y = 205.
   To add a place: add a painter here and a matching entry in JV.LEVELS (core.js) with proc:'<id>'. */
(function(){
'use strict';
const JV = window.JV, SC = JV.scenes = {}, W = 590, H = 250, GR = 205, cache = {};
let c;
const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rng = seed => () => (seed = (seed*1664525 + 1013904223) >>> 0) / 4294967296;
const sky = (cols, h=GR) => cols.forEach((col, i) => r(0, i*h/cols.length, W, h/cols.length + 1, col));
const hills = (base, amp, col, f=0.02, ph=0) => { for (let x=0; x<W; x++) { const y = base - amp*(0.55 + 0.45*Math.sin(x*f+ph)) - amp*0.25*Math.sin(x*f*2.7+ph*2); r(x, y, 1, GR-y, col); } };
const stars = (n, rnd, maxY=110) => { for (let i=0;i<n;i++) r(rnd()*W, rnd()*maxY, 1, 1, i%4 ? '#ffffff' : '#ffe9a8'); };
const cloud = (x, y, s=1, col='#ffffff') => { r(x, y, 30*s, 6*s, col); r(x+5*s, y-4*s, 16*s, 5*s, col); r(x+14*s, y-6*s, 9*s, 4*s, col); };
const ground = (top, mid, dark, speck) => { r(0, GR, W, H-GR, mid); r(0, GR, W, 2, top); r(0, GR+26, W, H-GR-26, dark); const rnd = rng(7); for (let i=0;i<160;i++) r(rnd()*W, GR+4+rnd()*40, 2+rnd()*3, 1, speck); };
const pine = (x, y, h, col, snow) => { r(x-1, y-3, 3, 4, '#5a3a22'); for (let i=0;i<4;i++){ const w = 6+i*5, yy = y-h+i*h/4.4; r(x-w/2, yy, w, h/4, col); if (snow) r(x-w/2, yy, w, 2, '#ffffff'); } };
const tree = (x, y, rad, col, col2) => { r(x-2, y-rad, 4, rad, '#5a3a22'); r(x-rad, y-rad*2.2, rad*2, rad*1.5, col); r(x-rad*0.7, y-rad*2.6, rad*1.4, rad*0.6, col); r(x-rad, y-rad*1.2, rad*2, 3, col2); r(x-rad*0.6, y-rad*2.4, rad*0.6, 2, '#ffffff33'); };
const lantern = (x, y, col='#e9503a') => { r(x, y, 6, 8, col); r(x+1, y+1, 4, 6, '#ffd24a'); r(x, y-1, 6, 1, '#2a1f38'); r(x, y+8, 6, 1, '#2a1f38'); };
const torii = (x, y, s=1) => { r(x, y, 3*s, 30*s, '#c8372f'); r(x+22*s, y, 3*s, 30*s, '#c8372f'); r(x-4*s, y-2*s, 33*s, 4*s, '#d83f2c'); r(x-6*s, y-6*s, 37*s, 3*s, '#b8362a'); r(x, y+7*s, 25*s, 3*s, '#c8372f'); };

const PAINT = {
  akihabara(){ const rnd = rng(11); sky(['#12122e','#1b1840','#2a2058','#3a2a6a']); stars(40, rnd, 60);
    for (let i=0;i<9;i++){ const x = i*68-10, h = 90+rnd()*70, w = 60, col = ['#2a2f52','#343a66','#262a48'][i%3]; r(x, GR-h, w, h, col); r(x, GR-h, w, 2, '#4a5288');
      for (let yy=GR-h+8; yy<GR-22; yy+=9) for (let xx=x+5; xx<x+w-6; xx+=8) if (rnd()<0.6) r(xx, yy, 5, 5, rnd()<0.3 ? '#8fd3ff' : '#ffe08a');
      const sc = ['#ff4d8d','#4fd0ff','#ffd24a','#7dff8a','#c98aff'][i%5]; r(x+6, GR-h+14+((i*17)%40), w-12, 14, sc); r(x+9, GR-h+18+((i*17)%40), w-18, 2, '#ffffff'); r(x+9, GR-h+22+((i*17)%40), (w-18)*0.6, 2, '#ffffffaa');
      r(x+w-10, GR-h+40, 7, 44, ['#ffd24a','#ff4d8d','#4fd0ff'][i%3]); for (let k=0;k<5;k++) r(x+w-8, GR-h+43+k*8, 3, 4, '#1b1840'); }
    r(0, GR-20, W, 20, '#1a1c36'); for (let x=8;x<W;x+=46){ r(x, GR-18, 30, 12, ['#ff4d8d','#4fd0ff','#ffd24a'][(x/46|0)%3]); r(x+3, GR-15, 24, 2, '#ffffff'); r(x+2, GR-5, 34, 5, '#3a3f6a'); }
    ground('#5a5f8a','#3a3f62','#2a2e4c','#4a5080'); for (let x=0;x<W;x+=40) r(x+6, GR+16, 22, 3, '#f4f1ea'); },
  kiyomizu(){ sky(['#f7c68a','#f9d6a0','#fbe6bd','#fdf2d8']); cloud(60, 34); cloud(420, 22, 1.2); hills(150, 60, '#c8683a', 0.012, 1); hills(170, 50, '#e08a3a', 0.02, 3); hills(190, 34, '#b8452e', 0.03, 5);
    const rnd = rng(5); for (let i=0;i<70;i++){ const x = rnd()*W, y = 120+rnd()*70; r(x, y, 5+rnd()*6, 4, ['#f2a03a','#e0562e','#ffd27a','#c93a2a'][i%4]); }
    const px = 430; for (let i=0;i<3;i++){ const w = 44-i*10, y = 112-i*26; r(px-w/2, y, w, 18, '#c8372f'); r(px-w/2-6, y-4, w+12, 5, '#3a3048'); r(px-w/2-9, y-1, w+18, 2, '#4a4060'); r(px-3, y+5, 6, 9, '#fff3d0'); } r(px-1, 44, 2, 16, '#f2bf3e');
    r(130, 128, 230, 10, '#8a5a34'); r(126, 124, 238, 5, '#a26f3d'); for (let x=134;x<360;x+=12) r(x, 138, 4, GR-138, '#6e4428'); for (let y=152;y<GR;y+=16) r(130, y, 230, 3, '#5a3a22');
    r(160, 92, 170, 34, '#d9c8a4'); r(150, 80, 190, 14, '#4a4060'); r(142, 90, 206, 4, '#5a5078'); for (let x=170;x<320;x+=22) r(x, 100, 12, 26, '#8a5a34');
    for (let x=20;x<110;x+=40) tree(x, GR, 16, '#e0562e', '#a8342a'); tree(560, GR, 18, '#f2a03a', '#c8683a');
    ground('#e8d0a0','#c9a878','#a88858','#b89868'); },
  fishing(){ sky(['#5fb0e8','#7cc4f0','#9dd6f5','#c2e8f8','#e4f5f8'], 120); cloud(40, 30); cloud(300, 18, 1.3); cloud(480, 44, 0.9); r(470, 28, 22, 22, '#fff3a8'); r(466, 32, 30, 14, '#fff3a8');
    for (let y=120; y<GR; y+=3) r(0, y, W, 3, ['#2f7fc0','#3a8fd0','#2a72b2','#3f98d8'][(y/3|0)%4]); const rnd = rng(3); for (let i=0;i<120;i++) r(rnd()*W, 122+rnd()*80, 6+rnd()*10, 1, '#bfe6ff');
    hills(124, 14, '#4f8a6a', 0.02, 2); r(0, 120, W, 2, '#8fd0f0'); r(60, 108, 3, 12, '#f4f1ea'); r(56, 100, 11, 9, '#ffffff'); r(55, 97, 13, 4, '#c8372f');
    [[150,150],[380,138]].forEach(([x,y]) => { r(x, y, 26, 6, '#f4f1ea'); r(x+3, y+6, 20, 3, '#c8372f'); r(x+11, y-16, 2, 16, '#5a3a22'); r(x+13, y-15, 10, 11, '#ffffff'); });
    [[230,60],[250,52],[520,70]].forEach(([x,y]) => { r(x, y, 4, 1, '#3a4a5a'); r(x+4, y-1, 2, 1, '#3a4a5a'); r(x-2, y-1, 2, 1, '#3a4a5a'); });
    r(0, GR-10, W, 4, '#8a5a34'); for (let x=0;x<W;x+=30) r(x, GR-22, 3, 22, '#6e4428'); r(0, GR-22, W, 3, '#a26f3d');
    r(500, GR-60, 3, 60, '#5a3a22'); r(503, GR-60, 40, 2, '#3a2c2c'); r(542, GR-60, 1, 40, '#e8e8f0'); r(40, GR-16, 26, 16, '#4f8fe0'); r(40, GR-16, 26, 3, '#8fc2ff');
    r(0, GR, W, H-GR, '#b8834e'); r(0, GR, W, 2, '#d8a36e'); for (let x=0;x<W;x+=34) r(x, GR, 2, H-GR, '#8a5a34'); r(0, GR+24, W, 2, '#8a5a34'); },
  niseko(){ sky(['#9fc8ee','#b6d6f2','#cfe4f6','#e6f1fa']); hills(140, 96, '#dfeaf5', 0.011, 0.5); hills(150, 70, '#c9d9ea', 0.017, 2.5);
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(330, 150); c.lineTo(410, 40); c.lineTo(440, 62); c.lineTo(470, 48); c.lineTo(560, 150); c.fill(); c.fillStyle = '#b9cbe0'; c.beginPath(); c.moveTo(410, 40); c.lineTo(430, 150); c.lineTo(330, 150); c.fill();
    hills(184, 40, '#f4f8fc', 0.02, 4); const rnd = rng(9); for (let i=0;i<26;i++){ const x = rnd()*W, y = 150+rnd()*50; pine(x, y, 16+rnd()*14, '#2f6b4a', true); }
    for (let x=40; x<420; x+=70) { const y = 150-(x-40)*0.2; r(x, y-34, 3, 34, '#6f7d90'); r(x-6, y-34, 15, 2, '#6f7d90'); } c.strokeStyle = '#4a5069'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 124); c.lineTo(440, 38); c.stroke();
    [[90,0],[200,1],[310,2]].forEach(([x,i]) => { const y = 124-x*0.195; r(x, y, 1, 10, '#4a5069'); r(x-5, y+10, 11, 7, ['#e0432e','#f2bf3e','#4f8fe0'][i]); });
    r(470, GR-34, 60, 34, '#8a5a34'); r(462, GR-44, 76, 12, '#ffffff'); r(466, GR-46, 68, 4, '#c8372f'); r(490, GR-22, 12, 22, '#5a3a22'); r(510, GR-24, 12, 10, '#ffe08a');
    r(0, GR, W, H-GR, '#f4f8fc'); r(0, GR, W, 2, '#ffffff'); r(0, GR+28, W, H-GR-28, '#dbe6f2'); for (let i=0;i<90;i++) r(rnd()*W, GR+4+rnd()*40, 4+rnd()*8, 1, '#c9d9ea');
    for (let x=20;x<W;x+=90) { r(x, GR+10, 50, 1, '#b9cbe0'); r(x+8, GR+14, 50, 1, '#b9cbe0'); } },
  nara(){ sky(['#8fcdf0','#a8daf4','#c4e7f7','#def2f8']); cloud(90, 36, 1.2); cloud(380, 26); hills(150, 50, '#6fa66a', 0.014, 1); hills(176, 34, '#5a965a', 0.022, 3);
    r(0, 170, W, 40, '#8fce62'); const rnd = rng(13); for (let i=0;i<120;i++) r(rnd()*W, 172+rnd()*32, 3, 1, '#a9de7a');
    for (let x=30;x<W;x+=120) tree(x+rnd()*30, 186, 20, '#3f8f4a', '#2f6b3a'); torii(250, 150, 1.4);
    [[70,186],[160,192],[420,190],[520,184]].forEach(([x,y]) => { r(x, y-6, 16, 7, '#cf955a'); r(x+13, y-12, 6, 7, '#cf955a'); r(x+1, y+1, 2, 7, '#a06c3c'); r(x+12, y+1, 2, 7, '#a06c3c'); r(x+4, y-4, 2, 2, '#fff'); r(x+9, y-3, 2, 2, '#fff'); r(x-2, y-5, 3, 3, '#fff'); r(x+17, y-11, 1, 1, '#2a1f38'); r(x+14, y-16, 1, 4, '#e8cfa0'); r(x+17, y-16, 1, 4, '#e8cfa0'); });
    [[340,GR],[380,GR],[130,GR]].forEach(([x,y]) => { r(x, y-22, 8, 22, '#8a8a96'); r(x-3, y-26, 14, 5, '#6a6a78'); r(x-1, y-34, 10, 8, '#9a9aa6'); r(x+2, y-32, 4, 4, '#ffe08a'); r(x-4, y-37, 16, 3, '#6a6a78'); });
    ground('#e8dcb4','#cdbb8a','#a8966a','#b8a67a'); },
  dotonbori(){ const rnd = rng(21); sky(['#10102a','#18163a','#241c4c','#33255c']); stars(30, rnd, 50);
    for (let i=0;i<8;i++){ const x = i*76-8, h = 70+rnd()*60; r(x, 150-h, 70, h, ['#262a48','#2f3458','#22263f'][i%3]); const sc = ['#ff4d6d','#ffd24a','#4fd0ff','#7dff8a','#ff8a3a'][i%5]; r(x+6, 150-h+8, 58, 26, sc); r(x+10, 150-h+13, 50, 3, '#ffffff'); r(x+10, 150-h+19, 30, 3, '#ffffffaa'); r(x+10, 150-h+25, 40, 3, '#1b1840');
      for (let yy=150-h+40; yy<144; yy+=9) for (let xx=x+6; xx<x+64; xx+=9) if (rnd()<0.55) r(xx, yy, 5, 5, '#ffe08a'); }
    r(250, 60, 44, 54, '#fff3d0'); r(262, 68, 20, 14, '#f6c49d'); r(258, 84, 28, 26, '#4f8fe0'); r(254, 64, 8, 20, '#f6c49d'); r(282, 64, 8, 20, '#f6c49d'); r(250, 58, 44, 3, '#ff4d6d');
    r(0, 150, W, 6, '#3a3f6a'); for (let y=156; y<GR; y+=3) r(0, y, W, 3, ['#14183a','#1b2048','#161a40'][(y/3|0)%3]);
    for (let i=0;i<110;i++) r(rnd()*W, 158+rnd()*44, 4+rnd()*10, 1, ['#ff4d6d','#ffd24a','#4fd0ff','#7dff8a'][i%4]);
    r(160, 142, 270, 6, '#5a4a6a'); r(160, 138, 270, 3, '#7a6a8a'); for (let x=170;x<430;x+=40) r(x, 148, 6, 30, '#4a3a5a'); r(40, 176, 60, 7, '#8a5a34'); r(48, 168, 40, 9, '#e9503a'); for (let x=50;x<86;x+=10) lantern(x, 158);
    ground('#6a6f9a','#454a72','#30345a','#585d88'); },
  kawaguchiko(){ sky(['#7fb8ea','#98c8f0','#b4d8f5','#d2e8f8','#f0f4f8']); cloud(40, 40, 1.2); cloud(470, 30);
    c.fillStyle = '#6f8fc8'; c.beginPath(); c.moveTo(130, 150); c.lineTo(265, 30); c.lineTo(325, 30); c.lineTo(460, 150); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(265, 30); c.lineTo(325, 30); c.lineTo(360, 62); c.lineTo(340, 54); c.lineTo(318, 70); c.lineTo(295, 54); c.lineTo(272, 68); c.lineTo(252, 54); c.lineTo(232, 62); c.fill();
    c.fillStyle = '#5a7ab4'; c.beginPath(); c.moveTo(325, 30); c.lineTo(460, 150); c.lineTo(340, 150); c.fill(); hills(152, 22, '#4f8a6a', 0.02, 1);
    for (let y=150; y<GR; y+=3) r(0, y, W, 3, ['#4f98d0','#5aa6dc','#4688c0'][(y/3|0)%3]); c.globalAlpha = 0.28; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(232, 196); c.lineTo(295, 152); c.lineTo(358, 196); c.fill(); c.globalAlpha = 1;
    const rnd = rng(17); for (let i=0;i<80;i++) r(rnd()*W, 152+rnd()*50, 6+rnd()*10, 1, '#bfe6ff');
    [[40,22],[110,18],[500,24],[560,20]].forEach(([x,rad]) => { tree(x, GR, rad, '#f7a9c0', '#dd7a9a'); for (let i=0;i<10;i++) r(x-rad+rnd()*rad*2, GR-rad*2.4+rnd()*rad*1.4, 2, 2, '#ffd6e2'); });
    r(200, 170, 34, 5, '#8a5a34'); r(204, 164, 2, 7, '#5a3a22'); ground('#b8dc8a','#8fc06a','#6f9f4f','#a4d07a'); },
  matsuri(){ const rnd = rng(29); sky(['#0e0e26','#16143a','#22194a','#30205a']); stars(60, rnd, 100);
    [[120,50,'#ff4d6d'],[300,34,'#ffd24a'],[470,58,'#4fd0ff']].forEach(([x,y,col]) => { for (let k=0;k<16;k++){ const a = k*Math.PI/8; for (let d=6; d<26; d+=5) r(x+Math.cos(a)*d, y+Math.sin(a)*d, 2, 2, d>18 ? '#ffffff' : col); } r(x-1, y-1, 3, 3, '#fff'); });
    hills(170, 30, '#1a1838', 0.02, 2); c.strokeStyle = '#3a3048'; c.beginPath(); c.moveTo(0, 96); c.quadraticCurveTo(W/2, 130, W, 96); c.stroke(); for (let x=14; x<W; x+=30) lantern(x, 100+Math.sin(x/W*Math.PI)*17, x%60<30 ? '#e9503a' : '#f2bf3e');
    for (let i=0;i<5;i++){ const x = 12+i*118, col = ['#e9503a','#2f58ad','#f2bf3e','#3f9b57','#a45fd6'][i]; r(x, GR-56, 96, 56, '#2b2140'); r(x-4, GR-70, 104, 16, col); for (let k=0;k<8;k++) r(x-4+k*13, GR-56, 7, 6, k%2 ? '#ffffff' : col); r(x+6, GR-22, 84, 22, '#774c27'); r(x+6, GR-24, 84, 3, '#a26f3d');
      r(x+34, GR-66, 28, 9, '#fff3d0'); for (let k=0;k<4;k++) r(x+14+k*20, GR-34, 8, 8, ['#ffd24a','#ff8a8a','#8fd3ff','#b6f28a'][(k+i)%4]); r(x+2, GR-50, 5, 8, '#ffd24a'); }
    ground('#6a5a7a','#4a3f5c','#342c44','#5a4f6c'); },
  chabatake(){ sky(['#8fd0f2','#a8dcf5','#c4e9f8','#e0f4fa']); cloud(70, 30, 1.3); cloud(330, 44); cloud(500, 24, 1.1); hills(120, 40, '#7fb8a0', 0.012, 2);
    for (let k=0;k<5;k++){ const base = 120+k*20; for (let x=0;x<W;x++){ const y = base - 16*Math.sin(x*0.012+k*1.3) - 6*Math.sin(x*0.04+k); r(x, y, 1, GR-y, k%2 ? '#4f9a4a' : '#62ad55'); if (((x + k*9) % 14) < 8) r(x, y, 1, 3, '#8fd06a'); if ((x+k*5)%14===0) r(x, y+3, 1, 14, '#3f8040'); } }
    r(430, 104, 40, 26, '#e8d8b4'); r(424, 94, 52, 12, '#5a4a3a'); r(444, 114, 10, 16, '#774c27'); [[150,150],[190,160],[330,170]].forEach(([x,y]) => { r(x, y-8, 6, 8, '#2f58ad'); r(x+1, y-12, 4, 4, '#f6c49d'); r(x-2, y-14, 10, 2, '#dfbd62'); });
    ground('#d8c89a','#b8a474','#96845a','#a89468'); },
  himeji(){ sky(['#7fc0ee','#98cef2','#b6dcf6','#d6ecf9','#f2f6f8']); cloud(30, 34, 1.2); cloud(440, 22, 1.2); hills(170, 26, '#6fa66a', 0.02, 1);
    r(170, 150, 250, 55, '#9a9aa6'); for (let y=154; y<GR; y+=7) for (let x=172+((y/7|0)%2)*6; x<416; x+=13) r(x, y, 11, 5, '#8a8a96'); c.fillStyle = '#9a9aa6'; c.beginPath(); c.moveTo(150, GR); c.lineTo(170, 150); c.lineTo(170, GR); c.fill(); c.beginPath(); c.moveTo(440, GR); c.lineTo(420, 150); c.lineTo(420, GR); c.fill();
    [[190,210,34,126],[212,166,30,96],[232,126,26,70],[250,90,22,48]].forEach(([x,w,h,y]) => { r(x, y, w, h, '#f8f6f0'); r(x-10, y-6, w+20, 7, '#5a6078'); r(x-14, y-2, w+28, 3, '#6a7090'); r(x, y+h-3, w, 3, '#d8d4c8'); for (let xx=x+8; xx<x+w-8; xx+=18) r(xx, y+8, 7, 9, '#3a4058'); });
    c.fillStyle = '#5a6078'; c.beginPath(); c.moveTo(262, 84); c.lineTo(295, 56); c.lineTo(328, 84); c.fill(); r(293, 48, 4, 8, '#f2bf3e'); r(110, 138, 44, 67, '#f8f6f0'); r(102, 130, 60, 9, '#5a6078'); r(124, 150, 8, 10, '#3a4058'); r(440, 146, 40, 59, '#f8f6f0'); r(432, 138, 56, 9, '#5a6078'); r(456, 158, 8, 10, '#3a4058');
    const rnd = rng(31); [[30,24],[80,18],[520,22],[568,18]].forEach(([x,rad]) => { tree(x, GR, rad, '#f7a9c0', '#dd7a9a'); for (let i=0;i<10;i++) r(x-rad+rnd()*rad*2, GR-rad*2.4+rnd()*rad*1.4, 2, 2, '#ffd6e2'); });
    ground('#e6dcc0','#cbbf9a','#a89c78','#b8ac88'); }
};
/* returns an image URL for a painted scene (cached) */
SC.url = id => { if (cache[id]) return cache[id]; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; c = cv.getContext('2d'); c.imageSmoothingEnabled = false; (PAINT[id] || PAINT.nara)(); return cache[id] = cv.toDataURL('image/png'); };
})();
