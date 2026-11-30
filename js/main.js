/* ことばの旅人 — boot: tabs, theme, toasts, and wiring the modules together. */
(function(){
'use strict';
const JV = window.JV, { $, $$, el, escHTML } = JV;
JV.toast = (html, ms=3800) => { const box = $('#toasts'), t = el('div', { class:'toast' }, html); while (box.children.length >= 3) box.firstChild.remove(); box.appendChild(t); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, ms); };

function showView(name){
  $$('.tab[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-'+name));
  if (name === 'game') { JV.audio.resume(); JV.game.layout(); }
  else { JV.game.pauseForTab(); JV.audio.pause(); JV.audio.ambience(false); if (name === 'study') JV.study.refresh(); if (name === 'vocab') JV.vocab.refresh(); }
}
function applyTheme(dark){ document.body.classList.toggle('dark', dark); const b = $('#themeToggle'); b.textContent = dark ? '☀' : '☾'; b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label'); }

/* ---------- export / import: everything this game keeps in the browser, as one small JSON file ---------- */
const DATA_KEYS = /^(kotobaTabibito|verbs58)[A-Za-z0-9]*$/, DATA_SKIP = /AudioAvailability/, NOT_OURS = 'That is not a ことばの旅人 save.';
function exportData(){
  JV.progress.saveNow(); const keys = {};
  try { for (let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); if (DATA_KEYS.test(k) && !DATA_SKIP.test(k)) keys[k] = localStorage.getItem(k); } } catch (_) {}
  return JSON.stringify({ app:'kotoba-no-tabibito', format:1, saved:new Date().toISOString(), keys });
}
/* returns the checked entries, or a message saying why the text was refused (imported text is treated as untrusted) */
function checkImport(text){
  if (typeof text !== 'string' || text.length > 6e6) return 'That file is too large to be a save.';
  let d; try { d = JSON.parse(text); } catch (_) { return NOT_OURS; }
  if (!d || d.app !== 'kotoba-no-tabibito' || !d.keys || typeof d.keys !== 'object') return NOT_OURS;
  const ok = Object.keys(d.keys).filter(k => DATA_KEYS.test(k) && !DATA_SKIP.test(k) && typeof d.keys[k] === 'string').map(k => [k, d.keys[k]]);
  const main = ok.find(([k]) => k === 'kotobaTabibitoSaveV1'); if (!main) return 'There is no game progress in that save.';
  try { const s = JSON.parse(main[1]); if (!s || typeof s !== 'object' || !s.v) throw 0; } catch (_) { return 'The game progress in that save is damaged.'; }
  return ok;
}
function applyImport(entries){
  JV.progress.saveNow = () => true; JV.progress.save = () => {};   /* keep this page from writing its old state back */
  try { Object.keys(localStorage).filter(k => DATA_KEYS.test(k) && !DATA_SKIP.test(k)).forEach(k => localStorage.removeItem(k)); entries.forEach(([k, v]) => localStorage.setItem(k, v)); } catch (_) { return false; }
  return true;
}
function initData(){
  const msg = t => { $('#dataMsg').textContent = t; }, imp = $('#importData'), file = $('#importFile'), paste = $('#pasteData');
  let pending = null, timer = 0;
  const arm = (btn, entries, label) => { pending = entries; btn.dataset.armed = '1'; btn.textContent = 'Tap again to replace the data on this device'; msg(`Ready: ${label}. This replaces the progress on this device.`);
    clearTimeout(timer); timer = setTimeout(() => disarm(), 12000); };
  const disarm = () => { pending = null; [imp, paste].forEach(b => { b.dataset.armed = ''; }); imp.textContent = '⬆ Import game data'; paste.textContent = 'Import pasted text'; };
  const go = () => { const e = pending; disarm(); if (!e) return; if (applyImport(e)) { msg('Imported. Reloading…'); setTimeout(() => location.reload(), 500); } else msg('This browser would not store the data (private mode or storage full).'); };
  const describe = entries => { try { const s = JSON.parse(entries.find(([k]) => k === 'kotobaTabibitoSaveV1')[1]); return `${(s.coins||0).toLocaleString()} 小判, ${(s.stats && s.stats.wins) || 0} wins, ${Object.keys(s.items||{}).length} items`; } catch (_) { return 'a saved game'; } };
  $('#exportData').onclick = () => { const text = exportData(), name = `kotoba-no-tabibito-${new Date().toISOString().slice(0,10)}.json`;
    try { const url = URL.createObjectURL(new Blob([text], { type:'application/json' })), a = el('a', { href:url, download:name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000);
      msg(`Saved as ${name}. If no file appeared, use “copy and paste as text” below.`); } catch (_) { msg('This window cannot save files. Use “copy and paste as text” below.'); } };
  imp.onclick = () => { if (imp.dataset.armed === '1') return go(); file.value = ''; file.click(); };
  file.onchange = () => { const f = file.files && file.files[0]; if (!f) return; if (f.size > 6e6) return msg('That file is too large to be a save.');
    const r = new FileReader(); r.onload = () => { const c = checkImport(String(r.result)); if (typeof c === 'string') return msg(c); arm(imp, c, describe(c)); }; r.onerror = () => msg('The file could not be read.'); r.readAsText(f); };
  $('#copyData').onclick = () => { const t = $('#dataText'); t.value = exportData(); t.focus(); t.select(); let done = false; try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t.value).then(() => msg('Copied. Paste it somewhere safe, or into this box on your other device.'), () => msg('Select the text in the box and copy it.')); done = true; } } catch (_) {}
    if (!done) { try { done = document.execCommand('copy'); } catch (_) {} msg(done ? 'Copied. Paste it somewhere safe, or into this box on your other device.' : 'Select the text in the box and copy it.'); } };
  paste.onclick = () => { if (paste.dataset.armed === '1') return go(); const c = checkImport($('#dataText').value.trim()); if (typeof c === 'string') return msg(c); arm(paste, c, describe(c)); };
}

window.addEventListener('DOMContentLoaded', () => {
  JV.progress.load(); JV.vocab.init();
  /* Study and Words each open with the built-in packs (kana, Grade 1 words, kanji), then the verb tools */
  $('#view-study').innerHTML = '<div id="studyPacks" class="packs-slot"></div><div id="studyMain"></div>'; $('#view-vocab').innerHTML = '<div id="vocabPacks" class="packs-slot"></div><div id="vocabMain"></div>';
  JV.study.mount($('#studyMain')); JV.vocab.mount($('#vocabMain')); JV.packsUI.mount($('#studyPacks'), 'study'); JV.packsUI.mount($('#vocabPacks'), 'words');
  let dark = JV.store.get('verbs58Theme', 'light') === 'dark'; applyTheme(dark);
  $('#themeToggle').onclick = () => { dark = !dark; JV.store.set('verbs58Theme', dark ? 'dark' : 'light'); applyTheme(dark); };
  $$('.tab[data-view]').forEach(b => b.onclick = () => showView(b.dataset.view));
  $('#resetData').onclick = e => { const b = e.currentTarget; if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Tap again to erase game progress'; setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Reset Game Data'; }, 4000); return; } b.dataset.armed = ''; b.textContent = 'Reset Game Data'; JV.progress.reset(); JV.game.showTitle(); JV.toast('Game data was reset.'); };
  JV.bus.on('achievement', a => { JV.audio.sfx.achievement(); JV.toast(`🏅 <b>${escHTML(a.jp)}</b> · ${escHTML(a.en)} <span class="t-coin">+${a.reward} 小判</span>`, 4600); });
  JV.bus.on('character:earned', c => { JV.audio.sfx.unlock(c.rarity); JV.toast(`🎉 <b>${escHTML(c.name.jp)}</b> ${escHTML(c.name.en)} joined you!`, 5200); });
  JV.shop.init(); JV.game.init(); JV.kb.init(); initData();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { JV.game.pauseForTab(); JV.audio.pause(); } else if ($('#view-game').classList.contains('active')) JV.audio.resume(); });
});
})();
