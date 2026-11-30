/* ことばの旅人 — the built-in keyboard.
   On phones the system keyboard covers half the screen and needs a Japanese input method installed.
   This one lives inside the game: a hiragana grid (with ゛ ゜ and small-kana keys) and an ABC layout
   for English answers. It turns on automatically on touch devices; the ⌨ button toggles it anywhere. */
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
KB.show = on => { KB.on = !!on; if (!host) return; host.classList.toggle('hidden', !KB.on); document.body.classList.toggle('kb-on', KB.on);
  ['#answer','#encIn'].forEach(s => { const e = document.querySelector(s); if (e) { if (KB.on) e.setAttribute('inputmode','none'); else e.setAttribute('inputmode','text'); } });
  const b = $('#btnKb'); if (b) b.classList.toggle('on', KB.on); if (KB.on) render(); if (JV.game && JV.game.layout) JV.game.layout(); };
/* follow the game's direction: kana for English → 日本語, ABC for 日本語 → English */
KB.sync = gameMode => { if (gameMode === lastMode) return; lastMode = gameMode; KB.mode = gameMode === 'meaning' ? 'abc' : 'kana'; if (KB.on) render(); };
KB.touch = () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
KB.init = () => {
  host = $('#kb'); if (!host) return;
  host.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); press(b.dataset.k); });
  document.addEventListener('focusin', e => { if (KB.on && e.target.matches && e.target.matches('#answer,#encIn')) e.target.setAttribute('inputmode','none'); });
  $('#btnKb').onclick = () => { KB.show(!KB.on); JV.store.set('kotobaKb', KB.on ? 'on' : 'off'); };
  const saved = JV.store.get('kotobaKb', ''); KB.show(saved ? saved === 'on' : KB.touch());
};
})();
