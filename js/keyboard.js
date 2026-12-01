/* ことばの旅人 — the built-in keyboard.
   On phones the system keyboard covers half the screen and needs a Japanese input method installed.
   This one lives inside the game: a hiragana grid (with ゛ ゜ and small-kana keys) and an ABC layout
   for English answers. It turns on automatically on touch devices; the ⌨ button offers it, romaji-to-kana typing,
   or your own keyboard. */
(function(){
'use strict';
const JV = window.JV, { $, el } = JV, KB = JV.kb = { on:false, mode:'kana' };
const COLS = ['あいうえお','かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や ゆ よ','らりるれろ','わをんー '];
const DAKU = { か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'ぢ',つ:'づ',て:'で',と:'ど',は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ',う:'ゔ' };
const HAN = { は:'ぱ',ひ:'ぴ',ふ:'ぷ',へ:'ぺ',ほ:'ぽ' };
const SMALL = { つ:'っ',や:'ゃ',ゆ:'ゅ',よ:'ょ',あ:'ぁ',い:'ぃ',う:'ぅ',え:'ぇ',お:'ぉ' };
const inv = o => Object.fromEntries(Object.entries(o).map(([a,b]) => [b,a]));
const UNDAKU = inv(DAKU), UNHAN = inv(HAN), UNSMALL = inv(SMALL);
const base = ch => UNDAKU[ch] || UNHAN[ch] || ch;
let host, lastMode = null;
const target = () => { const e = document.querySelector('#encIn'); return e && e.isConnected ? e : $('#answer'); };
function put(fn){ const t = target(); if (!t || t.disabled) return; t.value = fn(t.value); t.dispatchEvent(new Event('input', { bubbles:true })); }
function press(k){
  JV.audio.sfx.hover();
  if (k === 'ok') { const t = target(); if (t && t.id === 'encIn') { const b = $('#encGo'); if (b) b.click(); } else $('#btnSubmit').click(); return; }
  if (k === 'del') return put(v => v.slice(0, -1));
  if (k === 'mode') { KB.mode = KB.mode === 'kana' ? 'abc' : 'kana'; return render(); }
  if (k === 'daku') return put(v => { const c = v.slice(-1), b = base(c), n = DAKU[c] ? DAKU[c] : UNDAKU[c] ? b : DAKU[b]; return n ? v.slice(0,-1) + n : v; });
  if (k === 'han')  return put(v => { const c = v.slice(-1), b = base(c), n = HAN[c] ? HAN[c] : UNHAN[c] ? b : HAN[b]; return n ? v.slice(0,-1) + n : v; });
  if (k === 'small') return put(v => { const c = v.slice(-1), n = SMALL[c] || UNSMALL[c]; return n ? v.slice(0,-1) + n : v; });
  put(v => v + k);
}
function render(){
  if (!host) return; const key = (label, k, cls='') => `<button type="button" class="k ${cls}" data-k="${k}">${label}</button>`;
  if (KB.mode === 'kana') { let h = '<div class="kb-grid">';
    for (let row=0; row<5; row++) for (let col=0; col<10; col++) { const ch = COLS[col][row]; h += ch === ' ' ? '<span class="k gap"></span>' : key(ch, ch); }
    h += `</div><div class="kb-row">${key('゛','daku','fn')}${key('゜','han','fn')}${key('小','small','fn')}${key('ABC','mode','fn')}${key('⌫','del','fn wide')}${key('決定','ok','ok wide')}</div>`; host.innerHTML = h; }
  else host.innerHTML = ['qwertyuiop','asdfghjkl','zxcvbnm'].map((r,i) => `<div class="kb-row abc r${i}">${[...r].map(ch => key(ch, ch)).join('')}</div>`).join('') + `<div class="kb-row">${key('かな','mode','fn')}${key('space',' ','wide2')}${key('⌫','del','fn wide')}${key('OK','ok','ok wide')}</div>`;
}
/* ---------- three ways to type an answer ----------
   pad:    the kana pad above (no phone keyboard at all)
   romaji: any Latin keyboard; what you type turns into hiragana as you go (ka → か, kyo → きょ, hon → ほん)
   system: your own keyboard, untouched — Japanese flick, kana, a romaji IME, a hardware keyboard */
const KINDS = [['pad','かなパッド','Kana pad','Tap hiragana on the built-in pad. No phone keyboard needed.'],
               ['romaji','ローマ字 → かな','Romaji to kana','Type romaji on any keyboard; it becomes hiragana as you type.'],
               ['system','じぶんのキーボード','My own keyboard','Use your phone or computer keyboard as it is: Japanese flick, kana or an IME.']];
KB.kind = 'system';
const R2K = {}; (function(){
  const rows = { '':'あいうえお', k:'かきくけこ', s:'さしすせそ', t:'たちつてと', n:'なにぬねの', h:'はひふへほ', m:'まみむめも', r:'らりるれろ', g:'がぎぐげご', z:'ざじずぜぞ', d:'だぢづでど', b:'ばびぶべぼ', p:'ぱぴぷぺぽ' };
  Object.entries(rows).forEach(([c, ks]) => [...'aiueo'].forEach((v, i) => { R2K[c + v] = ks[i]; }));
  Object.assign(R2K, { ya:'や', yu:'ゆ', yo:'よ', wa:'わ', wo:'を', wi:'うぃ', we:'うぇ', shi:'し', chi:'ち', tsu:'つ', fu:'ふ', ji:'じ', ja:'じゃ', ju:'じゅ', jo:'じょ', je:'じぇ',
    fa:'ふぁ', fi:'ふぃ', fe:'ふぇ', fo:'ふぉ', va:'ゔぁ', vi:'ゔぃ', vu:'ゔ', ve:'ゔぇ', vo:'ゔぉ', thi:'てぃ', dhi:'でぃ', she:'しぇ', che:'ちぇ',
    xa:'ぁ', xi:'ぃ', xu:'ぅ', xe:'ぇ', xo:'ぉ', la:'ぁ', li:'ぃ', lu:'ぅ', le:'ぇ', lo:'ぉ', xtsu:'っ', xtu:'っ', ltsu:'っ', ltu:'っ', xya:'ゃ', xyu:'ゅ', xyo:'ょ', lya:'ゃ', lyu:'ゅ', lyo:'ょ' });
  const yoon = { ky:'き', gy:'ぎ', sh:'し', sy:'し', ch:'ち', ty:'ち', cy:'ち', ny:'に', hy:'ひ', by:'び', py:'ぴ', my:'み', ry:'り', jy:'じ', zy:'じ', dy:'ぢ' };
  Object.entries(yoon).forEach(([c, k]) => { [['a','ゃ'],['u','ゅ'],['o','ょ']].forEach(([v, s]) => { R2K[c + v] = k + s; }); });
})();
const VOW = 'aiueo', isL = c => c >= 'a' && c <= 'z';
/* romaji → hiragana, the way an input method does it. Unfinished syllables (k, ky, a lone n) are left alone until they are complete;
   `final` closes a trailing n when the answer is sent. */
KB.toKana = (str, final) => {
  const s = String(str).replace(/[A-Z]/g, c => c.toLowerCase()); let out = '';
  for (let i = 0; i < s.length; ) { const c = s[i], d = s[i+1];
    if (c === '-' && out && /[ぁ-ゖー]$/.test(out)) { out += 'ー'; i++; continue; }
    if (!isL(c)) { out += c; i++; continue; }
    if (c === 'n') {
      if (d === undefined) { out += final ? 'ん' : 'n'; i++; continue; }
      if (d === "'" ) { out += 'ん'; i += 2; continue; }
      if (d === 'n') { const e = s[i+2];   /* nn: ん before a consonant or at the end; before a vowel the second n starts the next syllable (konnichiwa, onna) */
        if (e === undefined) { out += final ? 'ん' : 'nn'; i += 2; } else if (VOW.includes(e) || e === 'y') { out += 'ん'; i++; } else { out += 'ん'; i += 2; } continue; }
      if (!VOW.includes(d) && d !== 'y') { out += 'ん'; i++; continue; }
    }
    if (isL(d) && !VOW.includes(c) && c !== 'n' && (c === d || (c === 't' && d === 'c'))) { out += 'っ'; i++; continue; }
    let hit = 0; for (let len = 4; len >= 1; len--) { const k = R2K[s.substr(i, len)]; if (k) { out += k; i += len; hit = 1; break; } }
    if (!hit) { out += c; i++; }
  }
  return out;
};
/* does this box want Japanese right now? (the placeholder says "Type the English meaning…" when it does not) */
const wantsJP = t => !!t && !/English/.test(t.placeholder || '');
KB.romaji = () => KB.kind === 'romaji';
KB.finalize = t => { if (KB.kind === 'romaji' && wantsJP(t)) { const v = KB.toKana(t.value, true); if (v !== t.value) t.value = v; } };
KB.setKind = (kind, keep) => { KB.kind = KINDS.some(k => k[0] === kind) ? kind : 'system'; if (!keep) JV.store.set('kotobaKb', KB.kind); KB.show(KB.kind === 'pad');
  const b = $('#btnKb'); if (b) { b.textContent = KB.kind === 'pad' ? '⌨ かな' : KB.kind === 'romaji' ? 'A→あ' : '⌨'; b.classList.toggle('on', KB.kind !== 'system'); b.title = 'Keyboard: ' + KINDS.find(k => k[0] === KB.kind)[2]; } };
function kbMenu(open){
  let m = $('#kbMenu'); if (!m) { m = el('div', { id:'kbMenu', class:'kb-menu hidden', role:'menu' }); $('#deck').appendChild(m);
    m.addEventListener('click', e => { const b = e.target.closest('[data-kb]'); if (!b) return; KB.setKind(b.dataset.kb); kbMenu(false); const t = target(); if (t && !t.disabled && KB.kind !== 'pad') t.focus(); }); }
  if (open) m.innerHTML = `<p>こたえの入力 · How to type answers</p>` + KINDS.map(([id, jp, en, tip]) => `<button type="button" role="menuitemradio" aria-checked="${KB.kind === id}" class="${KB.kind === id ? 'on' : ''}" data-kb="${id}"><b>${jp}</b><i>${en}</i><small>${tip}</small></button>`).join('');
  m.classList.toggle('hidden', !open);
}
KB.show = on => { KB.on = !!on; if (!host) return; host.classList.toggle('hidden', !KB.on); document.body.classList.toggle('kb-on', KB.on);
  ['#answer','#encIn'].forEach(s => { const e = document.querySelector(s); if (e) { if (KB.on) e.setAttribute('inputmode','none'); else e.setAttribute('inputmode','text'); } });
  if (KB.on) render(); if (JV.game && JV.game.layout) JV.game.layout(); };
/* follow the game's direction: kana for English → 日本語, ABC for 日本語 → English */
KB.sync = gameMode => { if (gameMode === lastMode) return; lastMode = gameMode; KB.mode = gameMode === 'meaning' ? 'abc' : 'kana'; if (KB.on) render(); };
KB.touch = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
KB.init = () => {
  host = $('#kb'); if (!host) return;
  host.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); press(b.dataset.k); });
  document.addEventListener('focusin', e => { if (KB.on && e.target.matches && e.target.matches('#answer,#encIn')) e.target.setAttribute('inputmode','none'); });
  $('#btnKb').onclick = () => { const m = $('#kbMenu'); kbMenu(m ? m.classList.contains('hidden') : true); };
  document.addEventListener('pointerdown', e => { const m = $('#kbMenu'); if (m && !m.classList.contains('hidden') && !e.target.closest('#kbMenu,#btnKb')) kbMenu(false); });
  let comp = false; document.addEventListener('compositionstart', () => { comp = true; }); document.addEventListener('compositionend', () => { comp = false; });
  /* romaji mode: turn what was just typed into hiragana (never while the phone's own Japanese input is composing) */
  document.addEventListener('input', e => { const t = e.target; if (KB.kind !== 'romaji' || comp || e.isComposing || !t.matches || !t.matches('#answer,#encIn') || !wantsJP(t)) return; const v = KB.toKana(t.value); if (v !== t.value) t.value = v; });
  const saved = JV.store.get('kotobaKb', ''); KB.setKind(saved === 'on' ? 'pad' : saved === 'off' ? 'system' : saved || (KB.touch() ? 'pad' : 'system'), true);
};
})();
