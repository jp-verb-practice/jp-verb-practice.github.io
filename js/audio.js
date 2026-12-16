/* ことばの旅人 — audio.
   Music: two playlists (Calm: the three original tracks; Adventure: three livelier ones). Whatever is
   playing keeps playing when you change level or open a menu; only the Sound panel changes the song.
   Sound effects: synthesized with Web Audio (koto-like plucks on a Japanese pentatonic
   scale, taiko thumps, wooden clicks, wind chimes) so there are no extra files to load. */
(function(){
'use strict';
const JV = window.JV, AU = JV.audio = {};
const TRACKS = AU.TRACKS = [
  { id:'simple',   list:'calm',      title:'Simple Mornings',   artist:'lloom',            src:'assets/audio/simple-mornings.mp3' },
  { id:'living',   list:'calm',      title:'Living Horizons',   artist:'Ian Aisling',      src:'assets/audio/living-horizons.mp3' },
  { id:'kunisaki', list:'calm',      title:'Kunisaki',          artist:'Jonathan Doherty', src:'assets/audio/kunisaki.mp3' },
  { id:'ishikari', list:'adventure', title:'Ishikari Lore',     artist:'Kevin MacLeod',    src:'assets/audio/ishikari-lore.m4a' },
  { id:'calladv',  list:'adventure', title:'Call to Adventure', artist:'Kevin MacLeod',    src:'assets/audio/call-to-adventure.m4a' },
  { id:'dragon',   list:'adventure', title:'Dragon and Toast',  artist:'Kevin MacLeod',    src:'assets/audio/dragon-and-toast.m4a' }
];
/* playlists: the three original tracks are "Calm"; the livelier ones are "Adventure" */
AU.PLAYLISTS = [['calm','しずか','Calm'],['adventure','ぼうけん','Adventure'],['all','ぜんぶ','All']];
const els = [];
let cur = -1, started = false, paused = true, fadeRaf = 0;
const st = () => JV.progress.settings();
const musicVol = () => (st().musicOn ? st().music : 0) * 0.5;
const listName = () => { const p = st().playlist; return p === 'adventure' || p === 'all' ? p : 'calm'; };
const listOf = () => { const n = listName(); return TRACKS.map((t, i) => i).filter(i => n === 'all' || TRACKS[i].list === n); };

function el(i){ if (!els[i]) { const a = new Audio(); a.preload = 'auto'; a.src = TRACKS[i].src; a.volume = 0; a.addEventListener('ended', () => { if (i === cur) next(); }); els[i] = a; } return els[i]; }
function fadeAll(){
  cancelAnimationFrame(fadeRaf);
  const step = () => { let busy = false; const target = musicVol();
    els.forEach((a, i) => { if (!a) return; const want = (i === cur && !paused) ? target : 0, d = want - a.volume;
      if (Math.abs(d) > 0.004) { a.volume = Math.max(0, Math.min(1, a.volume + Math.sign(d)*Math.min(Math.abs(d), 0.018))); busy = true; }
      else { a.volume = want; if (want === 0 && !a.paused && (i !== cur || paused)) a.pause(); } });
    if (busy) fadeRaf = requestAnimationFrame(step); };
  fadeRaf = requestAnimationFrame(step);
}
function play(i){ cur = i; const a = el(i); if (!paused && st().musicOn) { const p = a.play(); if (p && p.catch) p.catch(() => {}); } fadeAll(); JV.bus.emit('music:track', TRACKS[i]); }
function next(){ const list = listOf(), i = list[(list.indexOf(cur) + 1) % list.length]; el(i).currentTime = 0; play(i); }
/* Opening the shop, the character page or the records no longer changes the song: once music is going it simply keeps going.
   (The name is kept because the rest of the game still calls it when you move about.) */
AU.context = () => { if (started && cur < 0) play(listOf()[0]); };
AU.start = () => { started = true; paused = false; AU.unlock(); play(cur < 0 ? listOf()[0] : cur); };
AU.pause = () => { paused = true; fadeAll(); };
AU.resume = () => { if (!started) return; paused = false; if (cur >= 0) play(cur); };
AU.refresh = () => { if (st().musicOn && started && !paused && cur >= 0) { const p = el(cur).play(); if (p && p.catch) p.catch(() => {}); } fadeAll(); if (master) master.gain.value = sfxGain(); };
AU.nowPlaying = () => cur >= 0 ? TRACKS[cur] : null;
AU.playlist = listName;
AU.skip = () => { if (!started) AU.start(); else next(); };
AU.setPlaylist = name => { JV.progress.setSetting('playlist', name); const list = listOf(); if (started && !list.includes(cur)) { el(list[0]).currentTime = 0; play(list[0]); } };
AU.playTrack = id => { const i = TRACKS.findIndex(t => t.id === id); if (i < 0) return; if (listName() !== 'all' && TRACKS[i].list !== listName()) JV.progress.setSetting('playlist', TRACKS[i].list);
  started = true; paused = false; AU.unlock(); if (i !== cur) el(i).currentTime = 0; play(i); };
/* animation sounds sit a little under the music: 10% quieter than the slider says */
const sfxGain = () => (st().sfxOn ? st().sfx : 0) * 0.9;

/* ---------------- synthesized sound effects ---------------- */
let ac = null, master = null, noiseBuf = null; const last = {};
AU.unlock = () => {
  if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ac = new AC(); } catch (_) { return; }
    master = ac.createGain(); master.gain.value = sfxGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate*1, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
};
const ok = (name, gap=0.05) => { if (!ac || !st().sfxOn || ac.state !== 'running') return false; const t = ac.currentTime; if (last[name] && t - last[name] < gap) return false; last[name] = t; return true; };
function tone(freq, t0, dur, { type='triangle', vol=0.2, attack=0.004, slide=0, vib=0 } = {}){
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0; o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq*slide), t+dur);
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t+dur); }
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+attack); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02);
}
/* koto-ish pluck: bright attack, quick decay, a quiet octave shimmer */
function pluck(freq, t0=0, vol=0.22, dur=0.5){ tone(freq, t0, dur, { type:'triangle', vol }); tone(freq*2, t0, dur*0.5, { type:'sine', vol:vol*0.35 }); tone(freq*3.01, t0, 0.06, { type:'square', vol:vol*0.12 }); }
function noise(t0, dur, { vol=0.2, type='bandpass', f0=1000, f1=0, q=1 } = {}){
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + t0; s.buffer = noiseBuf; s.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t+dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t+dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t+dur+0.02);
}
function taiko(t0=0, vol=0.5, f=95){ tone(f, t0, 0.32, { type:'sine', vol, slide:0.5 }); noise(t0, 0.06, { vol:vol*0.35, type:'lowpass', f0:900 }); }
const YO = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];   // D yo-scale (D E G A B), two octaves
const X = AU.sfx = {
  correct(combo=0){ if (!ok('correct', 0.04)) return; const i = Math.min(YO.length-2, combo); pluck(YO[i], 0, 0.24); pluck(YO[i+1], 0.07, 0.2); if (combo >= 10) tone(YO[Math.min(10,i+2)]*2, 0.13, 0.4, { type:'sine', vol:0.06 }); },
  dash(){ if (!ok('dash', 0.1)) return; noise(0, 0.22, { vol:0.16, f0:500, f1:3200, q:1.4 }); },
  slash(){ if (!ok('slash', 0.08)) return; noise(0.05, 0.12, { vol:0.2, f0:4200, f1:1200, q:3 }); tone(1800, 0.05, 0.08, { type:'sine', vol:0.04, slide:0.5 }); },
  land(){ if (!ok('land', 0.1)) return; noise(0, 0.07, { vol:0.14, type:'lowpass', f0:500 }); tone(140, 0, 0.09, { type:'sine', vol:0.12, slide:0.6 }); },
  coin(){ if (!ok('coin', 0.045)) return; tone(1568, 0, 0.09, { type:'square', vol:0.045 }); tone(2093, 0.045, 0.16, { type:'square', vol:0.045 }); },
  wrong(){ if (!ok('wrong', 0.15)) return; tone(220, 0, 0.09, { type:'square', vol:0.07, slide:0.85 }); tone(175, 0.1, 0.14, { type:'square', vol:0.07, slide:0.85 }); },
  miss(){ if (!ok('miss', 0.3)) return; tone(392, 0, 0.5, { type:'sine', vol:0.16, slide:0.5, vib:6 }); taiko(0.18, 0.4, 70); },
  heart(){ if (!ok('heart')) return; pluck(659.25, 0, 0.18); pluck(987.77, 0.09, 0.18); pluck(1318.5, 0.18, 0.18); },
  combo(tier=1){ if (!ok('combo', 0.3)) return; taiko(0, 0.5); [0,1,2,3].forEach(k => pluck(YO[2+tier+k], 0.06+k*0.055, 0.15, 0.35)); },
  mastery(){ if (!ok('mastery', 0.3)) return; [5,7,8,10].forEach((n,k) => { tone(YO[n], k*0.07, 0.5, { type:'sine', vol:0.12 }); tone(YO[n]*2, k*0.07, 0.3, { type:'sine', vol:0.05 }); }); },
  levelClear(){ if (!ok('levelClear', 1)) return; taiko(0, 0.55); taiko(0.16, 0.45); [0,2,3,5,7].forEach((n,k) => pluck(YO[n], 0.3+k*0.1, 0.22, 0.7)); taiko(0.82, 0.6, 80); tone(YO[7], 0.82, 0.9, { type:'sine', vol:0.1, vib:4 }); },
  victory(){ if (!ok('victory', 2)) return; [0,0.14,0.28].forEach(t => taiko(t, 0.55)); [0,2,3,5,7,8,10].forEach((n,k) => pluck(YO[n], 0.45+k*0.11, 0.24, 0.9)); taiko(1.3, 0.7, 75); [5,7,10].forEach(n => tone(YO[n], 1.3, 1.4, { type:'sine', vol:0.08, vib:4 })); },
  gameOver(){ if (!ok('gameOver', 1)) return; [7,5,3,2,0].forEach((n,k) => pluck(YO[n]*0.5, k*0.16, 0.2, 0.7)); taiko(0.85, 0.45, 60); },
  achievement(){ if (!ok('achievement', 0.5)) return; [3,5,7,8,10].forEach((n,k) => tone(YO[n]*2, k*0.06, 0.6, { type:'sine', vol:0.07 })); pluck(YO[5], 0, 0.2, 0.8); },
  click(){ if (!ok('click', 0.03)) return; noise(0, 0.03, { vol:0.12, f0:2400, q:4 }); tone(900, 0, 0.03, { type:'square', vol:0.03 }); },
  hover(){ if (!ok('hover', 0.05)) return; tone(1400, 0, 0.025, { type:'sine', vol:0.02 }); },
  tab(){ if (!ok('tab', 0.05)) return; noise(0, 0.12, { vol:0.1, f0:1200, f1:2600, q:1 }); },
  equip(){ if (!ok('equip', 0.08)) return; noise(0, 0.13, { vol:0.13, f0:2200, f1:700, q:1 }); tone(520, 0.08, 0.06, { type:'square', vol:0.05 }); },
  unequip(){ if (!ok('equip', 0.08)) return; noise(0, 0.1, { vol:0.1, f0:700, f1:1800, q:1 }); },
  deny(){ if (!ok('deny', 0.2)) return; tone(160, 0, 0.12, { type:'square', vol:0.07 }); tone(150, 0.13, 0.16, { type:'square', vol:0.07 }); },
  purchase(){ if (!ok('purchase', 0.4)) return; for (let k=0;k<6;k++) { tone(1800+((k*397)%900), k*0.045, 0.06, { type:'square', vol:0.035 }); } tone(2637, 0.3, 0.9, { type:'sine', vol:0.12 }); tone(3520, 0.36, 0.8, { type:'sine', vol:0.06 }); },
  unlock(rarity=1){ if (!ok('unlock', 0.6)) return; taiko(0, 0.5); const n = 3+rarity; for (let k=0;k<n;k++) pluck(YO[Math.min(10, k*2 - (k>3?k-3:0))], 0.12+k*0.09, 0.22, 0.8); if (rarity >= 4) { taiko(0.12+n*0.09, 0.65, 78); [5,7,10].forEach(q => tone(YO[q]*2, 0.12+n*0.09, 1.2, { type:'sine', vol:0.06, vib:5 })); } },
  furin(){ if (!ok('furin', 0.5)) return; const f = JV.rand([1760, 1975.5, 2349.3, 2637]); tone(f, 0, 1.6, { type:'sine', vol:0.05 }); tone(f*2.76, 0, 0.9, { type:'sine', vol:0.018 }); tone(f, 0.22, 1.2, { type:'sine', vol:0.025 }); },
  boss(){ if (!ok('boss', 0.3)) return; taiko(0, 0.6, 70); noise(0, 0.15, { vol:0.2, f0:3000, f1:600, q:2 }); },
  pause(){ if (!ok('pause', 0.1)) return; tone(660, 0, 0.07, { type:'triangle', vol:0.1 }); tone(495, 0.08, 0.1, { type:'triangle', vol:0.1 }); },
  /* a few softer extras */
  whoosh(){ if (!ok('whoosh', 0.25)) return; noise(0, 0.35, { vol:0.12, f0:300, f1:2400, q:0.8 }); },
  waveUp(){ if (!ok('waveUp', 0.8)) return; taiko(0, 0.35, 90); [2,4,5,7].forEach((n,k) => pluck(YO[n], 0.08+k*0.07, 0.16, 0.45)); },
  speedUp(){ if (!ok('speedUp', 0.8)) return; tone(440, 0, 0.32, { type:'triangle', vol:0.06, slide:2 }); noise(0.02, 0.28, { vol:0.06, f0:800, f1:4000, q:1.2 }); },
  ready(){ if (!ok('ready', 0.6)) return; tone(YO[7], 0, 0.5, { type:'sine', vol:0.08 }); tone(YO[9], 0.08, 0.6, { type:'sine', vol:0.07 }); tone(YO[10], 0.16, 0.7, { type:'sine', vol:0.05 }); },
  chestShake(){ if (!ok('chestShake', 0.15)) return; noise(0, 0.08, { vol:0.12, type:'lowpass', f0:700 }); tone(180, 0, 0.06, { type:'square', vol:0.04 }); },
  chestOpen(){ if (!ok('chestOpen', 0.6)) return; noise(0, 0.18, { vol:0.12, f0:1500, f1:5000, q:1 }); [3,5,7,8,10].forEach((n,k) => tone(YO[n]*2, 0.05+k*0.05, 0.5, { type:'sine', vol:0.07 })); tone(YO[10]*2, 0.32, 1.0, { type:'sine', vol:0.05, vib:3 }); },
  bossIn(){ if (!ok('bossIn', 1)) return; taiko(0, 0.5, 65); taiko(0.22, 0.5, 65); taiko(0.44, 0.6, 58); },
  flourish(){ if (!ok('flourish', 0.4)) return; pluck(YO[5], 0, 0.12, 0.3); pluck(YO[8], 0.06, 0.12, 0.35); },
  start(){ if (!ok('start', 0.5)) return; taiko(0, 0.55); pluck(YO[3], 0.1, 0.22); pluck(YO[5], 0.2, 0.22); pluck(YO[7], 0.3, 0.24, 0.9); }
};
/* gentle wind-chime ambience while the shop is open */
let furinTimer = 0;
AU.ambience = on => { clearTimeout(furinTimer); if (!on) return; const next = () => 10000 + Math.random()*15000, loop = () => { X.furin(); furinTimer = setTimeout(loop, next()); }; furinTimer = setTimeout(loop, next()); };
/* one delegated listener gives every button a soft wooden click */
document.addEventListener('pointerdown', e => { AU.unlock(); if (e.target.closest && e.target.closest('button, .tab, [role=button], select, summary')) X.click(); }, true);
})();
