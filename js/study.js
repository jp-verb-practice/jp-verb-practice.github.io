/* ことばの旅人 — 勉強 (Study) tab: conjugation rules, flash card, searchable verb table,
   human-recorded pronunciation audio and the page-wide furigana preference.
   Public API: JV.study.mount(el), JV.study.refresh().  Requires core.js (JV, JV.lang). */
(function(){
'use strict';
const JV = window.JV = window.JV || {};
const esc = s => JV.escHTML(s);

/* ------------------------------------------------------------------ state */
let root = null;            // the mounted <section class="view view-study">
let studyVerb = null;       // verb shown on the flash card (object from JV.VERBS)
let studyKey = null;        // its stable key, used to re-find it after the list is rebuilt
let groupFilter = 'all';
let searchText = '';
let sortCol = -1;           // -1 = sheet order
let sortDir = 1;
let busBound = false;
let refreshTimer = 0;
const observers = {card:null, table:null};

const verbs = () => Array.isArray(JV.VERBS) ? JV.VERBS : [];

/* Verb identity for buttons: a content key resolved against the live list at click time,
   never an array index (the Vocabulary tab can edit, reorder or restore the list). */
const idOf = v => [v.kana, v.kanji || '', v.masu || '', v.te || '', v.g || ''].join('|');
const findVerb = id => verbs().find(v => v && idOf(v) === id) || null;

/* ------------------------------------------------------- pronunciation audio
   Human-recorded source: Tofugu/WaniKani vocabulary pronunciation corpus, CC BY-SA 4.0.
   Dictionary controls appear only where a verified native corpus clip is available.
   A conjugated-form control is revealed only after the exact corpus file has been
   verified with a HEAD probe; text-to-speech is never substituted for a missing clip. */
const AUDIO_ALIASES = {
  "ある":"有る",
  "かかる":"掛かる",
  "あげる":"上げる",
  "あきらめる":"諦める",
  "かける":"掛ける",
  "いる":"居る"
};
const NO_OPEN_CORPUS_AUDIO = new Set(["もらう","くれる","する"]); // no verified native clip: show no control
const AUDIO_ROOT = "https://raw.githubusercontent.com/tofugu/japanese-vocabulary-pronunciation-audio/master/lib/mp3/";
const AUDIO_DB = "basic58VerbNativeAudio";
const FORM_AUDIO_AVAIL_KEY = "verbs58ExactFormAudioAvailabilityV1";

let activeAudio = null, activeBtn = null, playToken = 0;
const failedAudioUrls = new Set();
let netDownUntil = 0;       // after a network failure, stop probing for a moment (quiet when offline)
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

function audioSurface(v){
  if(NO_OPEN_CORPUS_AUDIO.has(v.kana)) return null;
  return v.kanji || AUDIO_ALIASES[v.kana] || null;
}
function nativeAudioUrl(v){
  const surface = audioSurface(v);
  if(!surface || !v.kana) return null;
  return AUDIO_ROOT + encodeURIComponent(`${surface}【${v.kana}】.mp3`);
}
function exactFormAudioUrl(v, field){
  if(field === 'dict') return nativeAudioUrl(v);
  const surface = JV.lang.mixedForm(v, field);
  const reading = v[field];
  if(!surface || !reading) return null;
  return AUDIO_ROOT + encodeURIComponent(`${surface}【${reading}】.mp3`);
}
const hasDictionaryPlayback = v => !!nativeAudioUrl(v);

/* IndexedDB clip cache (same database as the original game, so cached clips carry over). */
let dbPromise = null;
function openAudioDB(){
  if(dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if(!('indexedDB' in window)) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(AUDIO_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if(!db.objectStoreNames.contains('clips')) db.createObjectStore('clips');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open audio cache'));
    req.onblocked = () => reject(new Error('Audio cache blocked'));
  });
  dbPromise.catch(() => { dbPromise = null; });
  return dbPromise;
}
async function cachedBlob(url){
  const db = await openAudioDB();
  return await new Promise((resolve, reject) => {
    const tx = db.transaction('clips', 'readonly');
    const req = tx.objectStore('clips').get(url);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}
async function cacheAudioUrl(url){
  try{
    const existing = await cachedBlob(url);
    if(existing) return {blob:existing, cached:true};
  }catch(_){}
  const response = await fetch(url, {mode:'cors', cache:'force-cache'});
  if(!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  try{
    const db = await openAudioDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('clips', 'readwrite');
      tx.objectStore('clips').put(blob, url);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }catch(_){}
  return {blob, cached:false};
}

function setPlaying(btn){
  if(activeBtn && activeBtn !== btn) activeBtn.classList.remove('is-playing');
  activeBtn = btn || null;
  if(activeBtn) activeBtn.classList.add('is-playing');
}
function nudgeUnavailable(btn){             // quiet visual "nothing to play" — never an alert
  if(!btn || !btn.isConnected) return;
  btn.classList.remove('is-unavailable');
  void btn.offsetWidth;
  btn.classList.add('is-unavailable');
  setTimeout(() => btn.classList.remove('is-unavailable'), 450);
}
async function playAudioUrl(url, btn){
  if(!url || failedAudioUrls.has(url)){ nudgeUnavailable(btn); return; }
  const token = ++playToken;
  try{
    if(activeAudio){ try{ activeAudio.pause(); }catch(_){} activeAudio = null; }
    setPlaying(null);
    let src = url, objectUrl = null;
    try{
      const blob = await cachedBlob(url);
      if(blob){ objectUrl = URL.createObjectURL(blob); src = objectUrl; }
    }catch(_){}
    if(token !== playToken){ if(objectUrl) URL.revokeObjectURL(objectUrl); return; }  // a newer tap won
    if(!objectUrl && offline()){ nudgeUnavailable(btn); return; }                      // nothing cached, no network
    const a = new Audio(src);
    activeAudio = a; a.preload = 'auto';
    let failed = false;
    const done = () => {
      if(objectUrl){ URL.revokeObjectURL(objectUrl); objectUrl = null; }
      if(activeAudio === a) activeAudio = null;
      if(btn) btn.classList.remove('is-playing');
      if(activeBtn === btn) activeBtn = null;
    };
    a.onended = done;
    a.onpause = () => { if(btn) btn.classList.remove('is-playing'); };
    a.onerror = () => {
      if(failed) return; failed = true;
      failedAudioUrls.add(url);
      done();
      nudgeUnavailable(btn);
    };
    setPlaying(btn);
    await a.play();
    if(!objectUrl) cacheAudioUrl(url).catch(() => {});
  }catch(err){
    if(btn) btn.classList.remove('is-playing');
    /* An interrupted play() (the learner tapped another clip) or a browser autoplay refusal
       is not a broken clip, so only real load/decode failures are remembered for the session. */
    const name = err && err.name;
    if(name === 'AbortError') return;
    if(name !== 'NotAllowedError') failedAudioUrls.add(url);
    nudgeUnavailable(btn);
  }
}
function removeAudioControlsFor(v, field){
  if(!root) return;
  const id = idOf(v);
  JV.$$('.audio-icon', root).forEach(b => { if(b.dataset.vid === id && b.dataset.form === field) b.remove(); });
  if(field === 'dict') JV.$$('.dict-audio-word', root).forEach(el => {
    if(el.dataset.vid !== id) return;
    el.classList.remove('dict-audio-word');
    el.removeAttribute('data-vid');
    el.removeAttribute('title');
  });
}
function playFormAudio(v, field, btn){
  const url = exactFormAudioUrl(v, field);
  if(url) playAudioUrl(url, btn || null);
  else removeAudioControlsFor(v, field);
}

/* Optional ます / て recordings: availability is probed lazily and remembered. */
let exactFormAvailability = JV.store.getJSON(FORM_AUDIO_AVAIL_KEY, {});
if(!exactFormAvailability || typeof exactFormAvailability !== 'object' || Array.isArray(exactFormAvailability)) exactFormAvailability = {};
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const formAudioCacheKey = (v, field) => `${v.kanji || v.kana}|${v[field]}|${field}`;
const probesInFlight = new Map();
function knownFormAvailability(v, field){   // true | false | undefined (not probed yet)
  if(field === 'dict') return true;
  if(!exactFormAudioUrl(v, field)) return false;
  const key = formAudioCacheKey(v, field);
  return hasOwn(exactFormAvailability, key) ? !!exactFormAvailability[key] : undefined;
}
function exactHumanFormExists(v, field){
  const known = knownFormAvailability(v, field);
  if(known !== undefined) return Promise.resolve(known);
  if(offline() || Date.now() < netDownUntil) return Promise.resolve(false);   // unknown: hide for now, ask again later
  const key = formAudioCacheKey(v, field);
  if(probesInFlight.has(key)) return probesInFlight.get(key);
  const url = exactFormAudioUrl(v, field);
  const p = fetch(url, {method:'HEAD', mode:'cors', cache:'force-cache'}).then(r => {
    /* Only a definite answer is remembered; a throttled or failing server is asked again another day. */
    if(r.ok || r.status === 404 || r.status === 410){
      exactFormAvailability[key] = r.ok;
      JV.store.setJSON(FORM_AUDIO_AVAIL_KEY, exactFormAvailability);
    }
    return r.ok;
  }).catch(() => { netDownUntil = Date.now() + 30000; return false; })
    .then(ok => { probesInFlight.delete(key); return ok; });
  probesInFlight.set(key, p);
  return p;
}
function setupOptionalAudioProbes(scope, slot){
  if(observers[slot]){ observers[slot].disconnect(); observers[slot] = null; }
  if(!scope) return;
  const buttons = JV.$$('.optional-form-audio.pending', scope);
  if(!buttons.length) return;
  const reveal = b => {
    if(b.dataset.checked === '1') return;
    b.dataset.checked = '1';
    const v = findVerb(b.dataset.vid), field = b.dataset.form;
    if(!v){ b.remove(); return; }
    exactHumanFormExists(v, field).then(ok => { if(ok) b.classList.remove('pending'); else b.remove(); });
  };
  if('IntersectionObserver' in window){
    const observer = new IntersectionObserver(entries => entries.forEach(e => {
      if(e.isIntersecting){ observer.unobserve(e.target); reveal(e.target); }
    }), {rootMargin:'180px'});
    buttons.forEach(b => observer.observe(b));
    observers[slot] = observer;
  }else buttons.forEach(reveal);
}

const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 9.5v5h3.8L12 19V5L6.8 9.5H3z"/><path class="wave" d="M15.2 9.2a4 4 0 0 1 0 5.6"/><path class="wave" d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>';
function audioButton(v, field, cls, label){
  return `<button class="audio-icon ${cls}" type="button" data-vid="${esc(idOf(v))}" data-form="${field}" aria-label="${esc(label)}">${SPEAKER}</button>`;
}
/* A ます / て control is rendered hidden ("pending") until its clip is verified; forms already
   known to be missing render no control at all, known-good ones render ready to use. */
function optionalAudioButton(v, field){
  const known = knownFormAvailability(v, field);
  if(known === false) return '';
  const label = field === 'masu' ? 'Play native masu-form recording' : 'Play native te-form recording';
  return audioButton(v, field, 'optional-form-audio' + (known ? '' : ' pending'), label);
}

/* ------------------------------------------------------------------ furigana
   Page-wide preference: saved as verbs58Furigana ('on' | 'off'), reflected as body.furigana-off. */
const FURIGANA_KEY = 'verbs58Furigana';
let furiganaOn = JV.store.get(FURIGANA_KEY, 'on') !== 'off';
function applyFuriganaSetting(){
  if(document.body) document.body.classList.toggle('furigana-off', !furiganaOn);
  const b = root && JV.$('.furigana-toggle', root);
  if(b){
    b.innerHTML = `<span class="furi-glyph jp" lang="ja">ふ</span><span class="furi-text"> Furigana: ${furiganaOn ? 'On' : 'Off'}</span>`;
    b.setAttribute('aria-pressed', String(furiganaOn));
  }
}
function toggleFurigana(){
  furiganaOn = !furiganaOn;
  JV.store.set(FURIGANA_KEY, furiganaOn ? 'on' : 'off');
  applyFuriganaSetting();
  JV.bus.emit('furigana:changed', {on:furiganaOn});
}

/* ------------------------------------------------------------------- mastery
   Optional hook supplied by the progress module; everything stays gray without it. */
const FIELDS = ['dict','masu','te'];
const PIP_LABEL = {dict:'辞', masu:'ます', te:'て'};
const PIP_TITLE = {dict:'Dictionary form', masu:'ます-form', te:'て-form'};
const TIER_NAME = ['not yet','bronze','silver','gold'];
function masteryTier(v, field){
  try{
    const p = JV.progress;
    if(!p || typeof p.masteryTier !== 'function') return 0;
    const t = Math.round(Number(p.masteryTier(v, field)));
    return Number.isFinite(t) ? Math.max(0, Math.min(3, t)) : 0;
  }catch(_){ return 0; }
}
function masteryHTML(v){
  const parts = FIELDS.map(f => {
    const t = masteryTier(v, f);
    return {t, text:`${PIP_TITLE[f]}: ${TIER_NAME[t]} (${t}/3)`, f};
  });
  return `<span class="mastery" role="img" aria-label="${esc('Mastery — ' + parts.map(p => p.text).join('; '))}">${
    parts.map(p => `<span class="pip t${p.t} jp" lang="ja" title="${esc(p.text)}">${PIP_LABEL[p.f]}</span>`).join('')
  }</span>`;
}

/* ---------------------------------------------------------------- flash card */
function currentStudyVerb(){
  const list = verbs(), L = JV.lang;
  let v = (studyVerb && list.includes(studyVerb)) ? studyVerb : null;
  if(!v && studyKey) v = list.find(x => x && L.verbKey(x) === studyKey) || null;
  if(!v && list.length) v = JV.rand(list);
  studyVerb = v || null;
  studyKey = v ? L.verbKey(v) : null;
  return studyVerb;
}
function pickAnotherVerb(){
  const list = verbs();
  if(!list.length){ studyVerb = null; studyKey = null; }
  else{
    const pool = list.length > 1 ? list.filter(v => v !== studyVerb) : list;
    studyVerb = JV.rand(pool);
    studyKey = JV.lang.verbKey(studyVerb);
  }
  renderStudy();
}
function renderStudy(){
  if(!root) return;
  const host = JV.$('.study-card-body', root);
  if(!host) return;
  const L = JV.lang, v = currentStudyVerb();
  if(!v){
    host.innerHTML = '<p class="study-empty">No verbs to study yet — add some in the Vocabulary tab.</p>';
    setupOptionalAudioProbes(null, 'card');
    return;
  }
  const id = esc(idOf(v)), canDict = hasDictionaryPlayback(v);
  const formPill = (field, label) => `<span class="form-audio-pill"><span class="form-label jp" lang="ja">${label}:</span> <span class="form-text jp" lang="ja">${L.displayAnswerHTML(v, field)}</span>${optionalAudioButton(v, field)}</span>`;
  host.innerHTML = `
    <div class="study-meaning">${esc(v.meaning)}</div>
    <div class="study-big jp" lang="ja"><span class="study-dict-line">${
      canDict ? `<span class="dict-audio-word" data-vid="${id}" title="Dictionary form">${L.dictHTML(v)}</span>${audioButton(v, 'dict', 'study-main-audio', 'Play dictionary form')}`
              : `<span title="Dictionary form">${L.dictHTML(v)}</span>`
    }</span></div>
    <div class="study-forms">
      <span class="pill group-form-pill ${L.gClass(v.g)}">${esc(L.gName(v.g))}</span>
      ${formPill('masu', 'ます')}
      ${formPill('te', 'て')}
    </div>
    <div class="study-mastery"><span class="study-mastery-label">Mastery</span>${masteryHTML(v)}</div>`;
  setupOptionalAudioProbes(host, 'card');
}

/* --------------------------------------------------------------- verb table */
const GROUP_CYCLE = [['all','Filter: All'],['1','Filter: Godan'],['2','Filter: Ichidan'],['irr','Filter: Irregular']];
const COLUMNS = [
  {label:'Group',      locale:'en', value:v => ({'1':'1','2':'2','irr':'3'}[v.g] || String(v.g || ''))},
  {label:'Meaning',    locale:'en', value:v => String(v.meaning || '').replace(/^to\s+/i, '').toLowerCase()},
  {label:'Dictionary', locale:'ja', value:v => v.kana || v.kanji || ''},
  {label:'ます-form',   locale:'ja', value:v => v.masu || ''},
  {label:'て-form',     locale:'ja', value:v => v.te || ''},
  {label:'Mastery',    locale:'en', value:v => String(FIELDS.reduce((n, f) => n + masteryTier(v, f), 0))}
];
function applyGroupFilter(value){
  let i = GROUP_CYCLE.findIndex(x => x[0] === value);
  if(i < 0) i = 0;
  groupFilter = GROUP_CYCLE[i][0];
  const b = root && JV.$('.group-filter', root);
  if(b){ b.value = groupFilter; b.textContent = GROUP_CYCLE[i][1]; b.dataset.cycleIndex = String(i); b.dataset.group = groupFilter; }
}
/* Search matches kana, kanji, meaning, every form (kana and kanji spellings) and romaji aliases. */
function searchHaystack(v){
  const L = JV.lang;
  let mixedMasu = '', mixedTe = '';
  try{ mixedMasu = L.mixedForm(v, 'masu'); mixedTe = L.mixedForm(v, 'te'); }catch(_){}
  const romaji = [v.kana, v.masu, v.te].flatMap(x => x ? L.romajiAliases(L.kataToHira(x)) : []);
  return [v.kana, v.kanji, v.meaning, v.masu, v.te, mixedMasu, mixedTe, ...romaji].map(L.normalize).filter(Boolean);
}
function rowHTML(v){
  const L = JV.lang, id = esc(idOf(v));
  const dict = hasDictionaryPlayback(v)
    ? `<span class="dict-audio-word" data-vid="${id}" title="Tap on a phone to hear the dictionary form">${L.dictHTML(v)}</span>${audioButton(v, 'dict', 'tableFormAudio', 'Play ' + (v.kana || ''))}`
    : `<span class="form-word">${L.dictHTML(v)}</span>`;
  return `<tr>
      <td><span class="pill ${L.gClass(v.g)}">${esc(L.gName(v.g))}</span></td>
      <td class="meaning-cell">${esc(v.meaning)}</td>
      <td class="jp" lang="ja"><div class="form-cell">${dict}</div></td>
      <td class="jp" lang="ja"><div class="form-cell"><span class="form-word">${L.displayAnswerHTML(v, 'masu')}</span>${optionalAudioButton(v, 'masu')}</div></td>
      <td class="jp" lang="ja"><div class="form-cell"><span class="form-word">${L.displayAnswerHTML(v, 'te')}</span>${optionalAudioButton(v, 'te')}</div></td>
      <td class="mastery-cell">${masteryHTML(v)}</td>
    </tr>`;
}
function renderTable(){
  if(!root) return;
  const tbody = JV.$('.study-tbody', root);
  if(!tbody) return;
  const L = JV.lang, all = verbs().filter(Boolean);
  const q = L.normalize(searchText);
  let list = all.filter(v => (groupFilter === 'all' || v.g === groupFilter) && (!q || searchHaystack(v).some(h => h.includes(q))));
  if(sortCol >= 0 && COLUMNS[sortCol]){
    const col = COLUMNS[sortCol];
    list = list.map((v, i) => ({v, i, k:String(col.value(v))}))
      .sort((a, b) => (a.k.localeCompare(b.k, col.locale, {sensitivity:'base', numeric:true}) * sortDir) || (a.i - b.i))
      .map(x => x.v);
  }
  tbody.innerHTML = list.length ? list.map(rowHTML).join('')
    : `<tr class="empty-row"><td colspan="${COLUMNS.length}">${all.length ? 'No verbs match this filter and search.' : 'No verbs yet.'}</td></tr>`;
  const count = JV.$('.study-count', root);
  if(count) count.textContent = list.length === all.length ? `${all.length} verbs` : `${list.length} of ${all.length} verbs`;
  JV.$$('.study-table thead th', root).forEach((th, i) => {
    if(i === sortCol) th.setAttribute('aria-sort', sortDir === 1 ? 'ascending' : 'descending');
    else th.removeAttribute('aria-sort');
  });
  setupOptionalAudioProbes(tbody, 'table');
}

/* --------------------------------------------------------------------- view */
const rb = (base, reading) => `<ruby>${base}<rt>${reading}</rt></ruby>`;
function viewHTML(){
  return `
  <div class="study-root">
    <div class="study-top">
      <h2 class="study-title" id="studyHeading"><span class="jp" lang="ja">${rb('動詞','どうし')}の${rb('勉強','べんきょう')}</span><span class="eyebrow">Study Japanese verbs</span></h2>
      <button class="furigana-toggle" type="button" aria-pressed="true"></button>
    </div>

    <aside class="group-intro">
      <b>Japanese verbs follow conjugation patterns.</b> Godan verbs change their final kana, Ichidan verbs usually drop る before adding an ending, and する・来る use irregular forms. Many textbooks also call these Group 1, Group 2, and Group 3. <a class="inline-learn" href="https://en.wikiversity.org/wiki/Beginner_Japanese/Godan_Verbs" target="_blank" rel="noopener">Learn more about Godan and Ichidan verbs ↗</a>
    </aside>

    <div class="grid three rule-grid">
      <div class="card rule-card g1">
        <h3 class="rule-head"><span class="rule-head-jp jp" lang="ja">${rb('五段','ごだん')}</span><span class="eyebrow">Godan</span></h3>
        <div class="rule"><b>ます:</b> shift the final う-row sound to its い-row partner + ます.<br><span class="jp" lang="ja"><ruby>書<rt>か</rt></ruby>く → <ruby>書<rt>か</rt></ruby>きます</span></div>
        <div class="rule"><b>て:</b> learn the sound families:<br><span class="jp" lang="ja">う・つ・る → って</span><br><span class="jp" lang="ja">む・ぶ・ぬ → んで</span><br><span class="jp" lang="ja">く → いて　ぐ → いで　す → して</span></div>
        <div class="callout"><b>Important exception:</b> <span class="jp" lang="ja"><ruby>行<rt>い</rt></ruby>く → <ruby>行<rt>い</rt></ruby>って</span>.</div>
      </div>
      <div class="card rule-card g2">
        <h3 class="rule-head"><span class="rule-head-jp jp" lang="ja">${rb('一段','いちだん')}</span><span class="eyebrow">Ichidan</span></h3>
        <div class="rule"><span class="jp" lang="ja"><ruby>食<rt>た</rt></ruby>べる → <ruby>食<rt>た</rt></ruby>べます → <ruby>食<rt>た</rt></ruby>べて</span></div>
        <div class="rule">Remove <span class="jp" lang="ja">る</span>, then add <span class="jp" lang="ja">ます</span> or <span class="jp" lang="ja">て</span>.</div>
        <div class="callout">Watch for Godan exceptions that end in いる or える, such as <span class="jp" lang="ja"><ruby>入<rt>はい</rt></ruby>る・<ruby>走<rt>はし</rt></ruby>る・<ruby>帰<rt>かえ</rt></ruby>る</span>.</div>
      </div>
      <div class="card rule-card irr">
        <h3 class="rule-head"><span class="rule-head-jp jp" lang="ja">${rb('不規則','ふきそく')}</span><span class="eyebrow">Irregular + Useful Contrast</span></h3>
        <div class="rule"><span class="jp" lang="ja">する → します → して</span><br><span class="jp" lang="ja"><ruby>来<rt>く</rt></ruby>る → <ruby>来<rt>き</rt></ruby>ます → <ruby>来<rt>き</rt></ruby>て</span></div>
        <div class="rule contrast-rule"><b>Same reading, different pattern:</b><br><span class="jp" lang="ja"><ruby>切<rt>き</rt></ruby>る</span> “cut” is Godan → <span class="jp" lang="ja"><ruby>切<rt>き</rt></ruby>って</span><br><span class="jp" lang="ja"><ruby>着<rt>き</rt></ruby>る</span> “wear” is Ichidan → <span class="jp" lang="ja"><ruby>着<rt>き</rt></ruby>て</span></div>
      </div>
    </div>

    <div class="card study-card">
      <h3 class="rule-head"><span class="rule-head-jp jp" lang="ja">${rb('勉強','べんきょう')}</span><span class="eyebrow">Study</span></h3>
      <div class="study-card-body" aria-live="polite"></div>
      <div class="study-card-actions">
        <button class="btn study-random" type="button">Another verb</button>
      </div>
    </div>

    <div class="card table-card">
      <div class="study-controls">
        <div class="study-controls-title">
          <h3 class="rule-head"><span class="rule-head-jp jp" lang="ja">${rb('動詞','どうし')}${rb('一覧','いちらん')}</span><span class="eyebrow">Verb list</span></h3>
          <span class="study-count small" aria-live="polite"></span>
        </div>
        <div class="study-controls-tools">
          <button class="cycle-control group-filter" type="button" value="all" aria-label="Filter verb group">Filter: All</button>
          <label class="visually-hidden" for="studyVerbSearch">Search verbs</label>
          <input id="studyVerbSearch" class="verb-search" type="search" placeholder="Search" autocomplete="off" autocapitalize="off" spellcheck="false" />
        </div>
      </div>
      <div class="tablewrap" tabindex="0" role="region" aria-label="Verb table">
        <table class="study-table">
          <thead><tr>${COLUMNS.map((c, i) => `<th scope="col"><button class="sort-btn" type="button" data-col="${i}" title="Sort by ${esc(c.label)}">${esc(c.label)}</button></th>`).join('')}</tr></thead>
          <tbody class="study-tbody"></tbody>
        </table>
      </div>
    </div>
  </div>`;
}

function onRootClick(e){
  const t = e.target;
  if(!t || !t.closest) return;
  const audio = t.closest('.audio-icon');
  if(audio){
    if(audio.classList.contains('pending')) return;
    const v = findVerb(audio.dataset.vid);            // looked up now, not at render time
    if(v) playFormAudio(v, audio.dataset.form || 'dict', audio);
    else audio.remove();
    return;
  }
  const sort = t.closest('.sort-btn');
  if(sort){
    const i = Number(sort.dataset.col);
    /* ascending → descending → back to the sheet's own order */
    if(sortCol !== i){ sortCol = i; sortDir = 1; }
    else if(sortDir === 1) sortDir = -1;
    else { sortCol = -1; sortDir = 1; }
    renderTable();
    return;
  }
  if(t.closest('.study-random')){ pickAnotherVerb(); return; }
  if(t.closest('.furigana-toggle')){ toggleFurigana(); return; }
  if(t.closest('.group-filter')){
    const i = (GROUP_CYCLE.findIndex(x => x[0] === groupFilter) + 1) % GROUP_CYCLE.length;
    applyGroupFilter(GROUP_CYCLE[i][0]);
    renderTable();
    return;
  }
  /* On touch devices the dictionary word itself is a tap target for its recording. */
  const word = t.closest('.dict-audio-word');
  if(word){
    const touchLike = !!(window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches);
    if(!touchLike) return;
    const v = findVerb(word.dataset.vid);
    if(v){
      const cell = word.parentElement;
      playFormAudio(v, 'dict', cell ? cell.querySelector('.audio-icon[data-form="dict"]') : null);
    }
  }
}

function scheduleRefresh(){
  if(!root || refreshTimer) return;
  refreshTimer = setTimeout(() => { refreshTimer = 0; refresh(); }, 30);
}
function bindGlobalOnce(){
  if(busBound) return;
  busBound = true;
  JV.bus.on('vocab:changed', scheduleRefresh);
  JV.bus.on('progress:changed', scheduleRefresh);
  /* Stay in step if another view flips the page-wide furigana preference. */
  JV.bus.on('furigana:changed', () => {
    const on = !document.body.classList.contains('furigana-off');
    if(on !== furiganaOn){ furiganaOn = on; applyFuriganaSetting(); }
  });
  window.addEventListener('online', () => { failedAudioUrls.clear(); netDownUntil = 0; scheduleRefresh(); });
}

function mount(el){
  if(!el) return;
  bindGlobalOnce();
  if(root === el && JV.$('.study-root', el)){        // already mounted here: just bring it up to date
    furiganaOn = JV.store.get(FURIGANA_KEY, furiganaOn ? 'on' : 'off') !== 'off';
    applyFuriganaSetting();
    refresh();
    return;
  }
  root = el;
  el.classList.add('view-study');
  if(!el.hasAttribute('aria-labelledby') && !el.hasAttribute('aria-label')) el.setAttribute('aria-labelledby', 'studyHeading');
  el.innerHTML = viewHTML();
  JV.$('.study-root', el).addEventListener('click', onRootClick);
  const search = JV.$('.verb-search', el);
  search.value = searchText;
  search.addEventListener('input', () => { searchText = search.value; renderTable(); });
  applyGroupFilter(groupFilter);
  furiganaOn = JV.store.get(FURIGANA_KEY, 'on') !== 'off';
  applyFuriganaSetting();
  refresh();
}
function refresh(){
  if(!root || !JV.$('.study-root', root)) return;
  renderStudy();
  renderTable();
}

JV.study = {mount, refresh};
})();
