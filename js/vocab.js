/* ことばの旅人 — 単語 (Vocabulary) tab.
   Lets the player choose what the adventure covers (the built-in verbs or one of their own
   lists), edit the built-in verbs, and create / import / export custom vocabulary lists.
   Everything is stored in this browser only; nothing is uploaded anywhere.

   Public API: JV.vocab = { init, mount, refresh, source, selectedListId, listSummaries,
                            selectSource, gameSource }
   Emits:      JV.bus 'vocab:changed' {reason} after every change to lists, verbs or source.
   Listens:    JV.bus 'game:state' — re-renders the lock banner while a run is in progress. */
(function(){
'use strict';
const JV = window.JV = window.JV || {};
const esc = JV.escHTML, store = JV.store, bus = JV.bus;

/* ---------- constants ---------- */
/* Storage keys are unchanged from the original game so existing players keep their data. */
const KEYS = {
  lists:       'verbs58CustomCollectionsV2',
  source:      'verbs58PracticeSourceV2',
  selected:    'verbs58SelectedCustomCollectionV2',
  builtin:     'verbs58BuiltinVerbEditsV60',
  konbiniSeed: 'verbs58KonbiniSeedV64',
  editNotice:  'verbs58EditNoticeSeenV61',
  cleanup:     'verbs58DefaultListCleanupV66',
  legacyList:  'verbs58CustomVocabV1'          /* first-generation single list (migrated once) */
};
const MAX_LISTS = 20, MAX_ROWS = 3000, MAX_FILE = 5 * 1024 * 1024, MAX_CELL = 240, MAX_NAME = 60;
const HISTORY_LIMIT = 40, AUTOSAVE_MS = 650, STATUS_MS = 7000;
const BUILTIN = 'builtin', BUILTIN_NAME = 'Verb Practice';
const LOCK_MESSAGE = 'Finish or restart the current adventure before changing vocabulary.';
const SHEETJS_URL = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
const VERB_FIELDS = ['kana', 'kanji', 'meaning', 'masu', 'te', 'g'];
const KONBINI_ID = 'v61_konbini_example', KONBINI_NAME = 'Convenience store / konbini';
const KONBINI_NAMES = ['konbini example', 'convenience store / konbini'];
const KONBINI_EXAMPLE_ROWS = [
  ['convenience store','コンビニ','コンビニ'], ['store clerk','店員','てんいん'],
  ['register / checkout','レジ','レジ'], ['bill / checkout','会計','かいけい'],
  ['product / merchandise','商品','しょうひん'], ['price','値段','ねだん'],
  ['bag','袋','ふくろ'], ['receipt','レシート','レシート'], ['change','お釣り','おつり'],
  ['cash','現金','げんきん'], ['card','カード','カード'],
  ['electronic payment','電子マネー','でんしマネー'], ['rice ball','おにぎり','おにぎり'],
  ['boxed meal','弁当','べんとう'], ['bread','パン','パン'],
  ['sandwich','サンドイッチ','サンドイッチ'], ['snacks / sweets','お菓子','おかし'],
  ['drink','飲み物','のみもの'], ['water','水','みず'], ['tea','お茶','おちゃ'],
  ['milk','牛乳','ぎゅうにゅう'], ['coffee','コーヒー','コーヒー'], ['alcohol','お酒','おさけ'],
  ['ice cream','アイス','アイス'], ['cup noodles','カップ麺','カップめん'],
  ['steamed meat bun','肉まん','にくまん'], ['simmered ingredients','おでん','おでん'],
  ['chopsticks','箸','はし'], ['spoon','スプーン','スプーン'], ['fork','フォーク','フォーク'],
  ['straw','ストロー','ストロー'], ['wet hand towel','おしぼり','おしぼり'],
  ['to heat / warm','温める','あたためる'], ['warm','温かい','あたたかい'], ['cold','冷たい','つめたい']
];
const EN_HEADERS      = ['english','英語','meaning','translation','definition'];
const JP_HEADERS      = ['japanese','日本語','jp'];
const READING_HEADERS = ['reading','kana','hiragana','よみ','よみがな','読み','読み方'];

/* ---------- state ---------- */
let lists = [];               /* [{id, name, entries:[{id, en, jp, reading}]}] */
let selectedId = '';          /* custom list the game would use */
let source = BUILTIN;         /* 'builtin' | 'custom' */
let manageKey = BUILTIN;      /* list shown in the "Manage vocabulary" table */
let sortKey = 'en', sortDir = 1, searchTerm = '';
let root = null, inited = false, lastLocked = false;
let editNoticeVisible = false, storageFull = false;
let status = {message:'', type:''};
let pendingFiles = [];        /* chosen or dropped spreadsheets waiting for "Import" */
let sheetJsLoader = null, statusTimer = 0;
const boundRoots = new WeakSet();
const autosaveTimers = new Map();
const undoStack = [], redoStack = [];

/* ---------- small helpers ---------- */
const clean = s => String(s ?? '').trim();
const lower = s => clean(s).toLocaleLowerCase();
const uid = () => `vc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
const pairKey = (en, jp) => `${lower(en)}\u0000${clean(jp)}`;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const find = sel => root ? root.querySelector(sel) : null;
const findAll = sel => root ? [...root.querySelectorAll(sel)] : [];
const fieldValue = sel => clean(find(sel)?.value);
const activeList = () => lists.find(x => x.id === selectedId) || null;
const managedList = () => manageKey === BUILTIN ? null : (lists.find(x => x.id === manageKey) || null);
const pickVerb = v => ({kana:v.kana, kanji:v.kanji || '', meaning:v.meaning, masu:v.masu, te:v.te, g:v.g});
const compareText = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'ja', {numeric:true, sensitivity:'base'});
const isKonbiniList = d => d.id === KONBINI_ID || KONBINI_NAMES.includes(lower(d.name));
const locked = () => !!(JV.game && typeof JV.game.isRunning === 'function' && JV.game.isRunning());

function uniqueName(raw){
  const base = (clean(raw) || 'Custom').slice(0, MAX_NAME);
  let name = base, n = 2;
  while (lists.some(x => lower(x.name) === lower(name))) name = `${base} ${n++}`.slice(0, MAX_NAME);
  return name;
}
function makeKonbiniExample(){
  return {id:KONBINI_ID, name:KONBINI_NAME,
    entries:KONBINI_EXAMPLE_ROWS.map(([en, jp, reading], i) => ({id:`v61_konbini_${i + 1}`, en, jp, reading}))};
}
function emitChanged(reason){ bus.emit('vocab:changed', {reason}); }

/* ---------- normalizing stored / imported data ---------- */
function normEntry(e){
  const en = clean(e?.en).slice(0, MAX_CELL), jp = clean(e?.jp).slice(0, MAX_CELL), reading = clean(e?.reading).slice(0, MAX_CELL);
  return en && jp ? {id:clean(e?.id) || uid(), en, jp, reading} : null;
}
function normList(d){
  if (!d || !Array.isArray(d.entries)) return null;
  const seen = new Set(), entries = [];
  for (const raw of d.entries.slice(0, MAX_ROWS)) {
    const e = normEntry(raw);
    if (!e) continue;
    const key = pairKey(e.en, e.jp);
    if (seen.has(key)) continue;
    seen.add(key); entries.push(e);
  }
  return entries.length ? {id:clean(d.id) || uid(), name:(clean(d.name) || 'Custom').slice(0, MAX_NAME), entries} : null;
}
function normVerb(v){
  const meaning = clean(v?.meaning).slice(0, MAX_CELL), kana = clean(v?.kana).slice(0, MAX_CELL), kanji = clean(v?.kanji).slice(0, MAX_CELL),
        masu = clean(v?.masu).slice(0, MAX_CELL), te = clean(v?.te).slice(0, MAX_CELL),
        g = ['1', '2', 'irr'].includes(String(v?.g)) ? String(v.g) : '1';
  return meaning && kana && masu && te ? {kana, kanji, meaning, masu, te, g} : null;
}
/* Replace the contents of the live JV.VERBS array (always in place). */
function applyBuiltins(arr){
  const verbs = (arr || []).map(normVerb).filter(Boolean);
  if (!verbs.length) return false;
  JV.VERBS.splice(0, JV.VERBS.length, ...verbs);
  return true;
}
function restoreOriginalVerbs(){ JV.VERBS.splice(0, JV.VERBS.length, ...JV.ORIGINAL_VERBS.map(v => ({...v}))); }
function verbsMatchOriginal(){
  const a = JV.VERBS, b = JV.ORIGINAL_VERBS;
  return a.length === b.length && a.every((v, i) => VERB_FIELDS.every(f => (v[f] || '') === (b[i][f] || '')));
}

/* ---------- persistence ---------- */
function persistLists(){
  if (!store.setJSON(KEYS.lists, lists)) storageFull = true;
  store.set(KEYS.selected, selectedId);
  store.set(KEYS.source, source);
}
function persistBuiltins(){
  if (verbsMatchOriginal()) store.remove(KEYS.builtin);
  else if (!store.setJSON(KEYS.builtin, JV.VERBS.map(pickVerb))) storageFull = true;
}
function loadState(){
  const neverSaved = store.get(KEYS.lists, null) === null;
  const saved = store.getJSON(KEYS.lists, []);
  lists = Array.isArray(saved) ? saved.map(normList).filter(Boolean).slice(0, MAX_LISTS) : [];
  if (neverSaved) migrateLegacySingleList();
  removeLegacyStarterList();
  seedKonbiniExample();
  store.setJSON(KEYS.lists, lists);

  const fallback = (lists.find(x => x.id === KONBINI_ID) || lists[0] || {}).id || '';
  selectedId = store.get(KEYS.selected, '') || fallback;
  if (!lists.some(x => x.id === selectedId)) selectedId = fallback;
  source = store.get(KEYS.source, BUILTIN) === 'custom' && activeList() ? 'custom' : BUILTIN;

  const edits = store.getJSON(KEYS.builtin, null);
  if (Array.isArray(edits) && edits.length) applyBuiltins(edits);
}
/* The very first version kept one imported list in game-entry shape. Carry it over once,
   for browsers that never saved the multi-list format. */
function migrateLegacySingleList(){
  const old = store.getJSON(KEYS.legacyList, []);
  if (!Array.isArray(old) || !old.length) return;
  const list = normList({name:'Imported Vocabulary',
    entries:old.map(v => ({en:v?.meaning, jp:v?.kanji || v?.kana, reading:v?.kanji ? v?.kana : ''}))});
  if (!list) return;
  lists.push(list);
  if (!store.get(KEYS.selected, '')) store.set(KEYS.selected, list.id);
}
/* Early test builds could leave a one-word "My Vocabulary" starter list behind. Remove that
   exact shape once; real user-created lists are left alone thereafter. */
function removeLegacyStarterList(){
  if (store.get(KEYS.cleanup, '') === '1') return;
  lists = lists.filter(d => !(['my vocabulary', 'my vocabulary 1'].includes(lower(d.name)) && d.entries.length <= 1));
  store.set(KEYS.cleanup, '1');
}
/* Seed the example list once per browser. If the player deletes it, it stays deleted. */
function seedKonbiniExample(){
  const wasSeeded = store.get(KEYS.konbiniSeed, '') === '1';
  let existing = lists.find(isKonbiniList);
  if (existing) {
    if (existing.id === KONBINI_ID && lower(existing.name) === 'konbini example') existing.name = KONBINI_NAME;
  } else if (!wasSeeded && lists.length < MAX_LISTS) {
    existing = makeKonbiniExample();
    lists.unshift(existing);
  }
  if (existing) store.set(KEYS.konbiniSeed, '1');
}

/* ---------- undo / redo ---------- */
function snapshot(){
  return {lists:JSON.stringify(lists), verbs:JSON.stringify(JV.VERBS.map(pickVerb)), selectedId, manageKey, source};
}
const sameState = (a, b) => a.lists === b.lists && a.verbs === b.verbs && a.selectedId === b.selectedId && a.manageKey === b.manageKey && a.source === b.source;
function pushHistory(before, after, label, mergeKey){
  const top = undoStack[undoStack.length - 1];
  if (mergeKey && top && top.mergeKey === mergeKey) {
    /* Several autosaves of the same row collapse into one undo step. */
    top.after = after;
    if (sameState(top.before, after)) undoStack.pop();
  } else {
    undoStack.push({before, after, label, mergeKey});
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
  }
  redoStack.length = 0;
}
function applySnapshot(state){
  lists = JSON.parse(state.lists);
  JV.VERBS.splice(0, JV.VERBS.length, ...JSON.parse(state.verbs));
  selectedId = lists.some(x => x.id === state.selectedId) ? state.selectedId : ((lists[0] || {}).id || '');
  setManaged(state.manageKey === BUILTIN || lists.some(x => x.id === state.manageKey) ? state.manageKey : BUILTIN);
  source = state.source === 'custom' && activeList() ? 'custom' : BUILTIN;
  persistLists(); persistBuiltins();
}
function stepHistory(from, to, verb, reason){
  if (!guardEdit()) return;
  flushAutosaves();
  if (!from.length) return;
  const action = from.pop();
  to.push(action);
  applySnapshot(verb === 'Undid' ? action.before : action.after);
  render();
  setStatus(`${verb} ${action.label}.`, 'good');
  emitChanged(reason);
}
const undo = () => stepHistory(undoStack, redoStack, 'Undid', 'undo');
const redo = () => stepHistory(redoStack, undoStack, 'Redid', 'redo');

/* Every edit goes through here: persist, record history, re-render, announce. */
function finishChange(before, label, reason, opts = {}){
  const after = snapshot();
  persistLists();
  if (after.verbs !== before.verbs) persistBuiltins();
  if (!sameState(before, after)) pushHistory(before, after, label, opts.mergeKey);
  if (opts.render === false) updateHistoryButtons(); else render();
  if (after.lists !== before.lists || after.verbs !== before.verbs || after.selectedId !== before.selectedId || after.source !== before.source) emitChanged(reason);
}
/* Start an edit: refuses while a run is in progress, otherwise returns the "before" state. */
function beginChange(){
  if (!guardEdit()) return null;
  flushAutosaves();
  return snapshot();
}

/* ---------- status, lock, one-time edit notice ---------- */
function setStatus(message, type = ''){
  let text = message || '';
  if (storageFull && text) {
    text += ' Browser storage is full — this session still works, but the change may not survive a reload.';
    storageFull = false;
  }
  status = {message:text, type};
  paintStatus();
  /* The status bar floats over the page: confirmations fade by themselves, errors stay until dismissed. */
  clearTimeout(statusTimer);
  if (text && type !== 'error') statusTimer = setTimeout(() => setStatus(''), STATUS_MS);
}
function paintStatus(){
  const el = find('#vocabStatus');
  if (!el) return;
  el.textContent = status.message;
  el.className = `vocab-status ${status.type}`.trim();
  el.title = status.message ? 'Click to dismiss' : '';
}
function guardEdit(){
  if (!locked()) return true;
  setStatus(LOCK_MESSAGE, 'error');
  return false;
}
function showEditNoticeOnce(){
  if (store.get(KEYS.editNotice, '') === '1' && !editNoticeVisible) return;
  editNoticeVisible = true;
  store.set(KEYS.editNotice, '1');
  find('#vocabEditNotice')?.classList.remove('hidden');
}
function setManaged(key){
  if (key === manageKey) return;
  manageKey = key; searchTerm = ''; sortKey = 'en'; sortDir = 1;
}

/* ---------- spreadsheet parsing: CSV / TSV / TXT ---------- */
function csvRows(text){
  text = String(text || '').replace(/^﻿/, '');
  const first = text.split(/\r?\n/).find(line => line.trim()) || '';
  const counts = [['\t', (first.match(/\t/g) || []).length], [',', (first.match(/,/g) || []).length], [';', (first.match(/;/g) || []).length]];
  counts.sort((a, b) => b[1] - a[1]);
  const delimiter = counts[0][1] ? counts[0][0] : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;
  const endRow = () => { row.push(cell); if (row.some(x => String(x).trim())) rows.push(row); row = []; cell = ''; };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted;
    } else if (ch === delimiter && !quoted) { row.push(cell); cell = ''; }
    else if ((ch === '\n' || ch === '\r') && !quoted) { if (ch === '\r' && text[i + 1] === '\n') i++; endRow(); }
    else cell += ch;
  }
  endRow();
  return rows;
}

/* ---------- spreadsheet parsing: XLSX (a zip of XML files, read without any library) ---------- */
function columnNumber(ref){
  const m = String(ref || '').match(/^[A-Z]+/i);
  if (!m) return 0;
  let n = 0;
  for (const ch of m[0].toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
function zipEntries(buffer){
  const dv = new DataView(buffer);
  let eocd = -1;
  for (let i = dv.byteLength - 22; i >= Math.max(0, dv.byteLength - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Could not read this XLSX file.');
  const total = dv.getUint16(eocd + 10, true), dec = new TextDecoder('utf-8'), out = {};
  let p = dv.getUint32(eocd + 16, true);
  for (let i = 0; i < total; i++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true),
          nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), local = dv.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buffer, p + 46, nlen));
    out[name] = {name, method, csize, usize, local};
    p += 46 + nlen + elen + clen;
  }
  return out;
}
async function readZipEntry(buffer, entry){
  const dv = new DataView(buffer), p = entry.local;
  if (dv.getUint32(p, true) !== 0x04034b50) throw new Error('Invalid XLSX entry.');
  const start = p + 30 + dv.getUint16(p + 26, true) + dv.getUint16(p + 28, true);
  const bytes = new Uint8Array(buffer, start, entry.csize);
  if (entry.method === 0) return new Uint8Array(bytes);
  if (entry.method !== 8) throw new Error('Unsupported XLSX compression method.');
  if (!('DecompressionStream' in window)) throw new Error('This browser can import CSV/TSV, but XLSX import needs a newer browser.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function xlsxSheetPath(target){
  const raw = String(target || '').replace(/^\/+/, ''), out = [];
  for (const part of (raw.startsWith('xl/') ? raw : `xl/${raw}`).split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') out.pop(); else out.push(part);
  }
  return out.join('/');
}
function xlsxXmlRows(doc, shared){
  const rows = [];
  for (const row of [...doc.getElementsByTagName('row')]) {
    const vals = [];
    for (const c of [...row.getElementsByTagName('c')]) {
      const type = c.getAttribute('t') || '', v = c.getElementsByTagName('v')[0]?.textContent || '';
      let val = v;
      if (type === 's') val = shared[Number(v)] ?? '';
      else if (type === 'inlineStr') val = [...c.getElementsByTagName('t')].map(t => t.textContent || '').join('');
      vals[columnNumber(c.getAttribute('r'))] = val;
    }
    if (vals.some(x => String(x || '').trim())) rows.push(vals);
  }
  return rows;
}
/* → [{name, rows}] for every worksheet, in workbook order. */
async function xlsxWorkbookSheets(file){
  if (file.size > MAX_FILE) throw new Error(`${file.name}: file is larger than 5 MB.`);
  const buffer = await file.arrayBuffer(), entries = zipEntries(buffer), dec = new TextDecoder('utf-8');
  const xml = async path => new DOMParser().parseFromString(dec.decode(await readZipEntry(buffer, entries[path])), 'application/xml');
  let shared = [];
  if (entries['xl/sharedStrings.xml']) {
    shared = [...(await xml('xl/sharedStrings.xml')).getElementsByTagName('si')]
      .map(si => [...si.getElementsByTagName('t')].map(t => t.textContent || '').join(''));
  }
  const refs = [];
  if (entries['xl/workbook.xml']) {
    const relMap = {};
    if (entries['xl/_rels/workbook.xml.rels']) {
      for (const rel of [...(await xml('xl/_rels/workbook.xml.rels')).getElementsByTagName('Relationship')]) relMap[rel.getAttribute('Id') || ''] = rel.getAttribute('Target') || '';
    }
    const relNs = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    for (const sheet of [...(await xml('xl/workbook.xml')).getElementsByTagName('sheet')]) {
      const target = relMap[sheet.getAttributeNS(relNs, 'id') || sheet.getAttribute('r:id') || ''];
      if (target) refs.push({name:sheet.getAttribute('name') || `Sheet ${refs.length + 1}`, path:xlsxSheetPath(target)});
    }
  }
  if (!refs.length) {
    const sheetNumber = n => Number((n.match(/sheet(\d+)/i) || [])[1]) || 0;
    Object.keys(entries).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/i.test(n)).sort((a, b) => sheetNumber(a) - sheetNumber(b))
      .forEach((path, i) => refs.push({name:`Sheet ${i + 1}`, path}));
  }
  const sheets = [];
  for (const ref of refs) {
    if (entries[ref.path]) sheets.push({name:ref.name, rows:xlsxXmlRows(await xml(ref.path), shared)});
  }
  if (!sheets.length) throw new Error(`${file.name}: no worksheet was found.`);
  return sheets;
}

/* ---------- spreadsheet parsing: legacy .xls (optional, lazily loads SheetJS) ---------- */
/* Only requested when the player actually imports a .xls file. Offline (or from file://
   without a connection) it fails with a clear message and everything else keeps working. */
function loadSheetJs(){
  const ready = () => window.XLSX && window.XLSX.read && window.XLSX.utils && window.XLSX.utils.sheet_to_json;
  if (ready()) return Promise.resolve(window.XLSX);
  if (!sheetJsLoader) {
    const script = document.createElement('script');
    sheetJsLoader = new Promise((resolve, reject) => {
      script.src = SHEETJS_URL; script.async = true; script.dataset.vocabSheetjs = '1';
      script.onload = () => ready() ? resolve(window.XLSX) : reject(new Error('Legacy XLS support could not be loaded.'));
      script.onerror = () => reject(new Error('Legacy XLS support could not be loaded. Check your internet connection and try again, or save the file as .xlsx or .csv.'));
      document.head.appendChild(script);
    }).catch(err => { sheetJsLoader = null; script.remove(); throw err; });   /* allow a retry later */
  }
  return sheetJsLoader;
}
async function xlsWorkbookSheets(file){
  if (file.size > MAX_FILE) throw new Error(`${file.name}: file is larger than 5 MB.`);
  const lib = await loadSheetJs(), book = lib.read(await file.arrayBuffer(), {type:'array', cellText:true, cellDates:false});
  const sheets = (book.SheetNames || []).map(name => ({name, rows:lib.utils.sheet_to_json(book.Sheets[name], {header:1, raw:false, defval:'', blankrows:false})}));
  if (!sheets.length) throw new Error(`${file.name}: no worksheet was found.`);
  return sheets;
}

/* ---------- rows → vocabulary ---------- */
const fileExt = name => (String(name).split('.').pop() || '').toLocaleLowerCase();
const slugName = filename => clean(filename).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Custom';
const headerKey = s => lower(s).replace(/[\s_\-]+/g, '');
const nonEmptyRows = rows => (rows || []).filter(r => Array.isArray(r) && r.some(x => clean(x)));

/* Custom list: needs English + Japanese (optional Reading). Without recognizable headers the
   first three columns are used in that order. */
function rowsToEntries(rows){
  rows = nonEmptyRows(rows);
  if (!rows.length) throw new Error('The spreadsheet is empty.');
  const headers = rows[0].map(headerKey), col = names => headers.findIndex(x => names.includes(x));
  let ei = col(EN_HEADERS), ji = col(JP_HEADERS), ri = col(READING_HEADERS), start = 0;
  if (ei >= 0 && ji >= 0) start = 1; else { ei = 0; ji = 1; ri = headers.length > 2 ? 2 : -1; }
  const entries = [], seen = new Set();
  let skipped = 0, dupes = 0;
  for (const row of rows.slice(start, start + MAX_ROWS + 1)) {
    const en = clean(row[ei]).slice(0, MAX_CELL), jp = clean(row[ji]).slice(0, MAX_CELL), reading = ri >= 0 ? clean(row[ri]).slice(0, MAX_CELL) : '';
    if (!en || !jp) { skipped++; continue; }
    const key = pairKey(en, jp);
    if (seen.has(key)) { dupes++; continue; }
    seen.add(key);
    entries.push({id:uid(), en, jp, reading});
    if (entries.length >= MAX_ROWS) break;
  }
  if (!entries.length) throw new Error('No English + Japanese pairs were found. Use English and Japanese column headers.');
  return {entries, skipped, dupes};
}
/* Built-in verb sheet (as written by "Export lists"): all six headers must be present. */
function rowsToBuiltinVerbs(rows){
  rows = nonEmptyRows(rows);
  if (!rows.length) return null;
  const headers = rows[0].map(headerKey), col = names => headers.findIndex(x => names.includes(x));
  const ei = col(EN_HEADERS), ji = col(['dictionary', 'dictionaryform', ...JP_HEADERS]), ri = col(READING_HEADERS),
        mi = col(['ます', 'ますform', 'masu', 'masuform']), ti = col(['て', 'てform', 'te', 'teform']), gi = col(['group', 'verbgroup', 'conjugationgroup']);
  if ([ei, ji, ri, mi, ti, gi].some(i => i < 0)) return null;
  const out = [];
  for (const row of rows.slice(1, MAX_ROWS + 1)) {
    const cell = i => clean(row[i]).slice(0, MAX_CELL);
    const meaning = cell(ei), jp = cell(ji), reading = cell(ri) || jp, masu = cell(mi), te = cell(ti), group = lower(row[gi]);
    if (!meaning || !jp || !masu || !te) continue;
    out.push({meaning, kana:reading, kanji:jp === reading ? '' : jp, masu, te, g:group === '2' ? '2' : (['irr', 'irregular', '3'].includes(group) ? 'irr' : '1')});
  }
  return out.length ? out : null;
}

/* ---------- import ---------- */
async function importFiles(fileList){
  const chosen = [...(fileList || [])];
  if (!guardEdit()) return;
  if (!chosen.length) { setStatus('Choose one or more spreadsheet files first.', 'error'); return; }
  flushAutosaves();
  const before = snapshot(), warnings = [];
  let added = 0, updated = 0, total = 0, builtinRestored = 0;
  setStatus('Importing…');
  const noteRows = (label, r) => {
    if (r.skipped) warnings.push(`${label}: skipped ${plural(r.skipped, 'incomplete row')}.`);
    if (r.dupes) warnings.push(`${label}: removed ${plural(r.dupes, 'duplicate pair')}.`);
  };
  for (const file of chosen) {
    try {
      const ext = fileExt(file.name);
      if (ext === 'xlsx' || ext === 'xls') {
        /* Workbooks: every sheet becomes a list. A workbook that starts with a Verb Practice
           sheet is treated as a backup: it restores the verbs and updates lists of the same name. */
        const sheets = ext === 'xlsx' ? await xlsxWorkbookSheets(file) : await xlsWorkbookSheets(file);
        const backupStyle = !!rowsToBuiltinVerbs(sheets[0].rows);
        for (let i = 0; i < sheets.length; i++) {
          const sheet = sheets[i], verbs = i === 0 ? rowsToBuiltinVerbs(sheet.rows) : null;
          if (verbs) { applyBuiltins(verbs); builtinRestored = verbs.length; total += verbs.length; continue; }
          let parsed;
          try { parsed = rowsToEntries(sheet.rows); }
          catch (err) { warnings.push(`${file.name} · ${sheet.name}: ${err?.message || 'could not import.'}`); continue; }
          let list = backupStyle ? (lists.find(x => comparableSheetName(x.name) === lower(sheet.name)) || null) : null;
          if (list) { list.entries = parsed.entries; updated++; }
          else {
            if (lists.length >= MAX_LISTS) { warnings.push(`Stopped at ${MAX_LISTS} lists.`); break; }
            list = {id:uid(), name:uniqueName(clean(sheet.name) || slugName(file.name)), entries:parsed.entries};
            lists.push(list); added++;
          }
          selectedId = list.id; setManaged(list.id);
          total += list.entries.length;
          noteRows(`${file.name} · ${sheet.name}`, parsed);
        }
      } else if (['csv', 'tsv', 'txt'].includes(ext)) {
        if (file.size > MAX_FILE) throw new Error(`${file.name}: file is larger than 5 MB.`);
        if (lists.length >= MAX_LISTS) { warnings.push(`Stopped at ${MAX_LISTS} lists.`); continue; }
        const parsed = rowsToEntries(csvRows(await file.text()));
        const list = {id:uid(), name:uniqueName(slugName(file.name)), entries:parsed.entries};
        lists.push(list); added++;
        selectedId = list.id; setManaged(list.id);
        total += list.entries.length;
        noteRows(file.name, parsed);
      } else {
        throw new Error(`${file.name}: use .csv, .tsv, .txt, .xlsx, or .xls.`);
      }
    } catch (err) {
      const message = err?.message || 'could not import.';
      warnings.push(message.startsWith(file.name) ? message : `${file.name}: ${message}`);
    }
  }
  if ((added || updated) && activeList()) source = 'custom';
  finishChange(before, 'import vocabulary', 'import');
  const pieces = [];
  if (builtinRestored) pieces.push(`Restored ${BUILTIN_NAME} (${plural(builtinRestored, 'verb')}).`);
  if (added) pieces.push(`Imported ${added} new ${added === 1 ? 'list' : 'lists'}.`);
  if (updated) pieces.push(`Updated ${updated} existing ${updated === 1 ? 'list' : 'lists'}.`);
  if ((added || updated) && total) pieces.push(`${total} rows loaded.`);
  if (warnings.length) pieces.push(warnings.join(' '));
  setStatus(pieces.join(' ') || 'Nothing was imported.', (builtinRestored || added || updated) ? 'good' : 'error');
}

/* ---------- export (XLSX written by hand: uncompressed zip of XML parts) ---------- */
function exportSheetBaseName(raw){
  const cleaned = clean(raw).replace(/[\\\/?*\[\]:]/g, ' - ').replace(/\s+/g, ' ').replace(/^'+|'+$/g, '').trim() || 'List';
  return cleaned.slice(0, 31);
}
const comparableSheetName = raw => exportSheetBaseName(raw).toLocaleLowerCase();
function exportSheets(){
  const used = new Set();
  const sheetName = raw => {
    const base = exportSheetBaseName(raw);
    let name = base, n = 2;
    while (used.has(name.toLocaleLowerCase())) { const suffix = ` ${n++}`; name = base.slice(0, Math.max(1, 31 - suffix.length)) + suffix; }
    used.add(name.toLocaleLowerCase());
    return name;
  };
  const sheets = [];
  if (JV.VERBS.length) {
    sheets.push({name:sheetName('58 Verbs'), rows:[['English', 'Dictionary', 'Reading', 'ます', 'て', 'Group'],
      ...JV.VERBS.map(v => [v.meaning, v.kanji || v.kana, v.kana, v.masu, v.te, v.g === 'irr' ? 'Irregular' : v.g])]});
  }
  for (const list of lists) sheets.push({name:sheetName(list.name), rows:[['English', 'Japanese', 'Reading'], ...list.entries.map(e => [e.en, e.jp, e.reading || ''])]});
  return sheets;
}
const xmlSafe = value => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
function xlsxColName(n){
  let s = '';
  for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
function worksheetXml(rows){
  const cols = Math.max(1, ...rows.map(r => r.length));
  const widths = Array.from({length:cols}, (_, c) => Math.min(42, Math.max(12, ...rows.slice(0, 120).map(r => String(r[c] ?? '').length + 2))));
  const body = rows.map((row, ri) => `<row r="${ri + 1}">${row.map((v, ci) =>
    `<c r="${xlsxColName(ci)}${ri + 1}" t="inlineStr"${ri === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${xmlSafe(v)}</t></is></c>`).join('')}</row>`).join('');
  const last = `${xlsxColName(cols - 1)}${Math.max(1, rows.length)}`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
    + `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${body}</sheetData><autoFilter ref="A1:${last}"/></worksheet>`;
}
let crcTable = null;
function crc32(bytes){
  if (!crcTable) crcTable = Array.from({length:256}, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); return c >>> 0; });
  let c = 0xFFFFFFFF;
  for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function zipStore(files, type){
  const enc = new TextEncoder(), locals = [], centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
    const local = new Uint8Array(30 + name.length), lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true);
    local.set(name, 30); locals.push(local, data);
    const central = new Uint8Array(46 + name.length), cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
    central.set(name, 46); centrals.push(central);
    offset += local.length + data.length;
  }
  const end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, centrals.reduce((n, b) => n + b.length, 0), true); ev.setUint32(16, offset, true);
  return new Blob([...locals, ...centrals, end], {type});
}
function workbookBlob(sheets){
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ooxml = 'http://schemas.openxmlformats.org', type = 'application/vnd.openxmlformats-officedocument';
  const files = [
    {name:'[Content_Types].xml', data:`${head}<Types xmlns="${ooxml}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`},
    {name:'_rels/.rels', data:`${head}<Relationships xmlns="${ooxml}/package/2006/relationships"><Relationship Id="rId1" Type="${ooxml}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml', data:`${head}<workbook xmlns="${ooxml}/spreadsheetml/2006/main" xmlns:r="${ooxml}/officeDocument/2006/relationships"><sheets>${sheets.map((sh, i) => `<sheet name="${xmlSafe(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels', data:`${head}<Relationships xmlns="${ooxml}/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ooxml}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${ooxml}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml', data:`${head}<styleSheet xmlns="${ooxml}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`}
  ];
  sheets.forEach((sh, i) => files.push({name:`xl/worksheets/sheet${i + 1}.xml`, data:worksheetXml(sh.rows)}));
  return zipStore(files, `${type}.spreadsheetml.sheet`);
}
function downloadBlob(blob, filename){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
}
function exportLists(){
  flushAutosaves(true);
  const sheets = exportSheets();
  if (!sheets.length) { setStatus('There are no vocabulary lists to export.', 'error'); return; }
  downloadBlob(workbookBlob(sheets), 'japanese-vocabulary-lists.xlsx');
  setStatus(`Exported ${plural(sheets.length, 'list')} to japanese-vocabulary-lists.xlsx.`, 'good');
}
function downloadTemplate(){
  const rows = [['English', 'Japanese', 'Reading'], ...KONBINI_EXAMPLE_ROWS];
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  downloadBlob(new Blob([csv], {type:'text/csv;charset=utf-8'}), 'konbini-vocabulary-template.csv');
  setStatus('Downloaded konbini-vocabulary-template.csv.', 'good');
}

/* ---------- autosaving table rows ---------- */
function queueAutosave(kind, id){
  showEditNoticeOnce();
  const key = `${kind}:${id}`;
  clearTimeout(autosaveTimers.get(key));
  autosaveTimers.set(key, setTimeout(() => { autosaveTimers.delete(key); commitRow(kind, id); }, AUTOSAVE_MS));
}
/* Save every row that is still waiting for its autosave timer. `force` skips the run lock
   (used when edits typed before a run started must not be lost). */
function flushAutosaves(force){
  for (const [key, timer] of [...autosaveTimers]) {
    clearTimeout(timer); autosaveTimers.delete(key);
    const cut = key.indexOf(':');
    commitRow(key.slice(0, cut), key.slice(cut + 1), force);
  }
}
function commitRowNow(kind, id){
  const key = `${kind}:${id}`;
  clearTimeout(autosaveTimers.get(key)); autosaveTimers.delete(key);
  commitRow(kind, id);
}
function commitRow(kind, id, force){
  if (!force && !guardEdit()) return;
  const row = findAll('tr[data-kind]').find(tr => tr.dataset.kind === kind && tr.dataset.id === String(id));
  if (!row) return;
  const cell = field => clean(row.querySelector(`[data-field="${field}"]`)?.value).slice(0, MAX_CELL);
  if (kind === BUILTIN) commitVerbRow(Number(id), cell); else commitWordRow(id, cell);
}
function commitWordRow(id, cell){
  const list = managedList(), entry = list && list.entries.find(x => x.id === id);
  if (!entry) return;
  const en = cell('en'), jp = cell('jp'), reading = cell('reading');
  if (!en || !jp) { setStatus('English and Japanese are required. This row has not been saved yet.', 'error'); return; }
  if (list.entries.some(x => x.id !== id && pairKey(x.en, x.jp) === pairKey(en, jp))) { setStatus('That pair already exists in this list. This row has not been saved.', 'error'); return; }
  const before = snapshot();
  Object.assign(entry, {en, jp, reading});
  finishChange(before, 'edit word', 'edit-word', {render:false, mergeKey:`word:${id}`});
  setStatus('Saved automatically.', 'good');
}
function commitVerbRow(index, cell){
  if (!JV.VERBS[index]) return;
  const meaning = cell('meaning'), jp = cell('jp'), reading = cell('reading') || jp, masu = cell('masu'), te = cell('te');
  const g = ['1', '2', 'irr'].includes(cell('g')) ? cell('g') : '1';
  if (!meaning || !jp || !masu || !te) { setStatus('English, dictionary form, reading, ます-form, and て-form are required. This row has not been saved yet.', 'error'); return; }
  const before = snapshot();
  JV.VERBS[index] = {kana:reading, kanji:jp === reading ? '' : jp, meaning, masu, te, g};
  finishChange(before, 'edit verb', 'edit-verb', {render:false, mergeKey:`verb:${index}`});
  setStatus('Saved automatically.', 'good');
}

/* ---------- actions ---------- */
function chooseSource(type){
  if (!guardEdit()) return;
  const list = activeList();
  if (type === 'custom' && !list) return;
  flushAutosaves();
  source = type === 'custom' ? 'custom' : BUILTIN;
  persistLists(); render();
  setStatus(source === 'custom' ? `Custom is active: ${list.name}.` : `${BUILTIN_NAME} is active.`, 'good');
  emitChanged('source');
}
function chooseActiveList(id){
  if (!guardEdit()) { render(); return; }
  flushAutosaves();
  selectedId = lists.some(x => x.id === id) ? id : selectedId;
  const list = activeList();
  source = list ? 'custom' : BUILTIN;
  persistLists(); render();
  if (list) setStatus(`Custom is active: ${list.name}.`, 'good');
  emitChanged('source');
}
function addWord(){
  if (!guardEdit()) return;
  showEditNoticeOnce();
  const target = find('#vocabManualTarget')?.value || 'new';
  const name = fieldValue('#vocabManualName'), en = fieldValue('#vocabManualEn').slice(0, MAX_CELL), jp = fieldValue('#vocabManualJp').slice(0, MAX_CELL), reading = fieldValue('#vocabManualReading').slice(0, MAX_CELL);
  if (!en || !jp) { setStatus('English and Japanese are both required.', 'error'); return; }
  let list = target === 'new' ? null : lists.find(x => x.id === target);
  if (!list && lists.length >= MAX_LISTS) { setStatus(`You can keep up to ${MAX_LISTS} custom lists.`, 'error'); return; }
  if (list && list.entries.length >= MAX_ROWS) { setStatus(`This list already contains ${MAX_ROWS} words.`, 'error'); return; }
  if (list && list.entries.some(x => pairKey(x.en, x.jp) === pairKey(en, jp))) { setStatus('That English/Japanese pair is already in this list.', 'error'); return; }
  const before = beginChange();
  if (!list) { list = {id:uid(), name:uniqueName(name || 'Custom list'), entries:[]}; lists.push(list); }
  list.entries.push({id:uid(), en, jp, reading});
  selectedId = list.id; setManaged(list.id); source = 'custom';
  finishChange(before, 'add word', 'add-word');
  /* Keep adding to the same list; clear the word fields for the next entry. */
  const targetSelect = find('#vocabManualTarget');
  if (targetSelect) targetSelect.value = list.id;
  ['#vocabManualName', '#vocabManualEn', '#vocabManualJp', '#vocabManualReading'].forEach(sel => { const el = find(sel); if (el) el.value = ''; });
  syncManualNameField();
  find('#vocabManualEn')?.focus();
  setStatus(`Added “${en} / ${jp}” to ${list.name}.`, 'good');
}
function removeWord(id){
  const list = managedList();
  if (!list || !guardEdit()) return;
  showEditNoticeOnce();
  if (list.entries.length === 1) { setStatus('A list needs at least one word. Delete the list instead.', 'error'); return; }
  const before = beginChange();
  if (!list.entries.some(x => x.id === id)) return;
  list.entries = list.entries.filter(x => x.id !== id);
  finishChange(before, 'remove word', 'remove-word');
  setStatus('Word removed.', 'good');
}
function addVerb(){
  if (!guardEdit()) return;
  showEditNoticeOnce();
  const cell = sel => fieldValue(sel).slice(0, MAX_CELL);
  const meaning = cell('#vocabVerbMeaning'), jp = cell('#vocabVerbJp'), reading = cell('#vocabVerbReading') || jp, masu = cell('#vocabVerbMasu'), te = cell('#vocabVerbTe');
  const g = ['1', '2', 'irr'].includes(find('#vocabVerbGroup')?.value) ? find('#vocabVerbGroup').value : '1';
  if (!meaning || !jp || !masu || !te) { setStatus('Fill English, dictionary, reading, ます-form, and て-form before adding a verb.', 'error'); return; }
  const before = beginChange();
  JV.VERBS.push({kana:reading, kanji:jp === reading ? '' : jp, meaning, masu, te, g});
  ['#vocabVerbMeaning', '#vocabVerbJp', '#vocabVerbReading', '#vocabVerbMasu', '#vocabVerbTe'].forEach(sel => { const el = find(sel); if (el) el.value = ''; });
  finishChange(before, 'add verb', 'add-verb');
  setStatus(`Verb added to ${BUILTIN_NAME}.`, 'good');
}
function removeVerb(index){
  if (!guardEdit()) return;
  showEditNoticeOnce();
  if (JV.VERBS.length <= 1) { setStatus(`${BUILTIN_NAME} needs at least one verb.`, 'error'); return; }
  const before = beginChange();
  if (!JV.VERBS[index]) return;
  JV.VERBS.splice(index, 1);
  finishChange(before, 'remove verb', 'remove-verb');
  setStatus(`Verb removed from ${BUILTIN_NAME}.`, 'good');
}
function saveBuiltinAsCustom(){
  if (!guardEdit()) return;
  if (lists.length >= MAX_LISTS) { setStatus(`You can keep up to ${MAX_LISTS} custom lists.`, 'error'); return; }
  const before = beginChange();
  const copy = {id:uid(), name:uniqueName(`${BUILTIN_NAME} Copy`), entries:JV.VERBS.map(v => ({id:uid(), en:v.meaning, jp:v.kanji || v.kana, reading:v.kana}))};
  lists.push(copy); selectedId = copy.id; setManaged(copy.id);
  finishChange(before, 'save copy', 'copy-builtin');
  setStatus(`Saved “${copy.name}” as a Custom list using dictionary forms.`, 'good');
}
function duplicateList(){
  const list = managedList();
  if (!list || !guardEdit()) return;
  showEditNoticeOnce();
  if (lists.length >= MAX_LISTS) { setStatus(`You can keep up to ${MAX_LISTS} custom lists.`, 'error'); return; }
  const before = beginChange();
  const copy = {id:uid(), name:uniqueName(`${list.name} Copy`), entries:list.entries.map(e => ({id:uid(), en:e.en, jp:e.jp, reading:e.reading}))};
  lists.push(copy); selectedId = copy.id; setManaged(copy.id); source = 'custom';
  finishChange(before, 'duplicate list', 'duplicate-list');
  setStatus(`Duplicated as “${copy.name}”.`, 'good');
}
function renameList(){
  const list = managedList();
  if (!list || !guardEdit()) return;
  const raw = prompt('Rename this custom list:', list.name);
  if (raw === null) return;
  const name = clean(raw).slice(0, MAX_NAME);
  if (!name) { setStatus('List name cannot be blank.', 'error'); return; }
  const before = beginChange();
  if (!before) return;
  list.name = name;
  finishChange(before, 'rename list', 'rename-list');
  setStatus('List renamed.', 'good');
}
function deleteList(){
  const list = managedList();
  if (!list || !guardEdit()) return;
  if (!confirm(`Delete “${list.name}”?`)) return;
  const before = beginChange();
  if (!before) return;
  lists = lists.filter(x => x.id !== list.id);
  if (selectedId === list.id) selectedId = (lists[0] || {}).id || '';
  setManaged((lists[0] || {}).id || BUILTIN);
  if (!selectedId) source = BUILTIN;
  finishChange(before, 'delete list', 'delete-list');
  setStatus(`Deleted “${list.name}”.`, 'good');
}
function clearAllLists(){
  if (!guardEdit() || !lists.length) return;
  if (!confirm('Delete all custom vocabulary lists from this browser?')) return;
  const before = beginChange();
  if (!before) return;
  lists = []; selectedId = ''; setManaged(BUILTIN); source = BUILTIN;
  finishChange(before, 'clear all lists', 'clear-lists');
  setStatus(`All custom lists were cleared. ${BUILTIN_NAME} is active.`, 'good');
}
function restoreDefaultLists(){
  if (!guardEdit()) return;
  const existingIndex = lists.findIndex(isKonbiniList);
  if (existingIndex < 0 && lists.length >= MAX_LISTS) { setStatus(`Restore needs one free Custom-list slot. Delete a list first (maximum ${MAX_LISTS}).`, 'error'); return; }
  if (!confirm(`Restore the original ${BUILTIN_NAME} and ${KONBINI_NAME} lists? Other Custom lists will be kept.`)) return;
  const before = beginChange();
  if (!before) return;
  restoreOriginalVerbs();
  const fresh = makeKonbiniExample();
  if (existingIndex >= 0) lists[existingIndex] = {...fresh, id:lists[existingIndex].id || fresh.id};
  else lists.push(fresh);
  store.set(KEYS.konbiniSeed, '1');
  if (!activeList()) selectedId = (lists.find(x => x.id === KONBINI_ID) || lists[0]).id;
  if (manageKey !== BUILTIN && !managedList()) setManaged(BUILTIN);
  finishChange(before, 'restore default lists', 'restore-defaults');
  setStatus(`Default ${BUILTIN_NAME} and ${KONBINI_NAME} lists restored.`, 'good');
}
function importPending(){
  const files = pendingFiles;
  pendingFiles = [];
  const input = find('#vocabFiles');
  if (input) { try { input.value = ''; } catch (_) {} }
  paintFiles();
  return importFiles(files);
}
function sortBy(key){
  flushAutosaves(true);
  if (sortKey === key) sortDir *= -1; else { sortKey = key; sortDir = 1; }
  renderTable();
  find(`[data-act="sort"][data-key="${key}"]`)?.focus();
}

/* ---------- rendering ---------- */
const heading = (id, jpHTML, en, tag = 'h3') =>
  `<${tag} id="${id}" class="vocab-heading"><span class="jp" lang="ja">${jpHTML}</span><span class="vocab-heading-en">${en}</span></${tag}>`;
const listOptions = (current, withCount = true) => lists.map(x =>
  `<option value="${esc(x.id)}"${x.id === current ? ' selected' : ''}>${esc(x.name)}${withCount ? ` (${x.entries.length})` : ''}</option>`).join('');

function sourceCardHTML(isLocked){
  const list = activeList(), customActive = source === 'custom' && !!list, off = isLocked ? ' disabled' : '';
  const badge = '<span class="vocab-choice-badge">In use</span>';
  return `<section class="card vocab-source" aria-labelledby="vocabSourceHeading">
    ${heading('vocabSourceHeading', `ゲームの${JV.ruby('単語', 'たんご')}`, 'Game vocabulary')}
    <div class="vocab-choices">
      <button type="button" class="vocab-choice${customActive ? '' : ' active'}" data-act="use-builtin" aria-pressed="${!customActive}"${off}>
        ${customActive ? '' : badge}
        <span class="vocab-choice-jp jp" lang="ja">${JV.ruby('動詞', 'どうし')}の${JV.ruby('練習', 'れんしゅう')}</span>
        <span class="vocab-choice-title">${BUILTIN_NAME}</span>
        <small>${plural(JV.VERBS.length, 'verb')} with dictionary, ます, and て forms.</small>
      </button>
      <button type="button" class="vocab-choice${customActive ? ' active' : ''}" data-act="use-custom" aria-pressed="${customActive}"${!list || isLocked ? ' disabled' : ''}>
        ${customActive ? badge : ''}
        <span class="vocab-choice-jp jp" lang="ja">カスタム</span>
        <span class="vocab-choice-title">Custom</span>
        <small>${list ? `${esc(list.name)} · ${plural(list.entries.length, 'word')}.` : 'Upload or add words to create a list.'}</small>
      </button>
    </div>
    <label class="vocab-field vocab-source-select">Custom list
      <select id="vocabActiveList" data-change="active-list"${!lists.length || isLocked ? ' disabled' : ''}>${lists.length ? listOptions(selectedId) : '<option value="">No custom lists</option>'}</select>
    </label>
  </section>`;
}
function uploadCardHTML(isLocked){
  return `<section class="card vocab-upload" aria-labelledby="vocabUploadHeading">
    ${heading('vocabUploadHeading', 'アップロード', 'Upload spreadsheet')}
    <div id="vocabDrop" class="vocab-drop">
      <div class="vocab-drop-copy"><strong>Drop spreadsheet(s) here</strong><span>or browse from your computer</span></div>
      <input id="vocabFiles" class="visually-hidden" type="file" multiple accept=".csv,.xlsx,.xls,.tsv,.txt" data-change="files">
      <label for="vocabFiles" class="btn secondary sm vocab-browse">Browse files</label>
      <div id="vocabFileHelp" class="vocab-hint">Spreadsheets up to 5 MB each · .csv, .xlsx, .xls, .tsv or .txt</div>
      <div id="vocabFileNames" class="vocab-file-names" aria-live="polite"></div>
    </div>
    <div class="vocab-example">
      <div class="vocab-example-title">Use these column headers:</div>
      <div class="vocab-mini-table">
        <span class="head">English</span><span class="head">Japanese</span><span class="head">Reading</span>
        <span>convenience store</span><span lang="ja">コンビニ</span><span lang="ja">コンビニ</span>
        <span>checkout</span><span lang="ja">レジ</span><span lang="ja">レジ</span>
      </div>
      <p class="vocab-hint">Reading is optional. Kana readings enable furigana and romaji answers; direct romaji entries are also accepted where available. Each file (or workbook sheet) becomes its own Custom list.</p>
    </div>
    <div class="vocab-actions">
      <button id="vocabImport" class="btn" type="button" data-act="import"${isLocked ? ' disabled' : ''}>Import file(s)</button>
      <button class="btn secondary" type="button" data-act="template">Download template</button>
      <button class="btn secondary" type="button" data-act="export">Export lists</button>
    </div>
  </section>`;
}
function manualCardHTML(isLocked){
  return `<section class="card vocab-manual" aria-labelledby="vocabManualHeading">
    ${heading('vocabManualHeading', JV.ruby('手入力', 'てにゅうりょく'), 'Add manually')}
    <div class="vocab-form">
      <label class="vocab-field wide">Add to
        <select id="vocabManualTarget" data-draft data-change="manual-target"><option value="new">New list</option>${listOptions('', false)}</select>
      </label>
      <label class="vocab-field wide" id="vocabManualNameLabel">New list name
        <input type="text" id="vocabManualName" data-draft maxlength="${MAX_NAME}" placeholder="e.g., Travel vocabulary">
      </label>
      <label class="vocab-field">English
        <input type="text" id="vocabManualEn" data-draft data-enter="add-word" maxlength="${MAX_CELL}" placeholder="e.g., hand towel">
      </label>
      <label class="vocab-field">Japanese
        <input type="text" id="vocabManualJp" data-draft data-enter="add-word" lang="ja" maxlength="${MAX_CELL}" placeholder="e.g., おしぼり">
      </label>
      <label class="vocab-field wide"><span class="vocab-label-line">Reading <span class="vocab-hint">optional</span></span>
        <input type="text" id="vocabManualReading" data-draft data-enter="add-word" lang="ja" maxlength="${MAX_CELL}" placeholder="e.g., おしぼり">
      </label>
    </div>
    <div class="vocab-actions"><button class="btn" type="button" data-act="add-word"${isLocked ? ' disabled' : ''}>Add word</button></div>
  </section>`;
}
function manageCardHTML(isLocked){
  const off = isLocked ? ' disabled' : '';
  const builtinControls = `<div class="vocab-controls">
      <div class="vocab-buttons"><button class="btn secondary sm" type="button" data-act="copy-builtin"${off}>Save copy as Custom list</button></div>
      <p class="vocab-hint">${BUILTIN_NAME} edits save automatically in this browser and keep dictionary, ます, and て forms. A saved Custom copy uses dictionary-form vocabulary pairs.</p>
      <div class="vocab-verb-add">
        <label class="vocab-field">English<input type="text" id="vocabVerbMeaning" data-draft data-enter="add-verb" maxlength="${MAX_CELL}" placeholder="to call"></label>
        <label class="vocab-field">Dictionary<input type="text" id="vocabVerbJp" data-draft data-enter="add-verb" lang="ja" maxlength="${MAX_CELL}" placeholder="電話する"></label>
        <label class="vocab-field">Reading<input type="text" id="vocabVerbReading" data-draft data-enter="add-verb" lang="ja" maxlength="${MAX_CELL}" placeholder="でんわする"></label>
        <label class="vocab-field">ます-form<input type="text" id="vocabVerbMasu" data-draft data-enter="add-verb" lang="ja" maxlength="${MAX_CELL}" placeholder="でんわします"></label>
        <label class="vocab-field">て-form<input type="text" id="vocabVerbTe" data-draft data-enter="add-verb" lang="ja" maxlength="${MAX_CELL}" placeholder="でんわして"></label>
        <label class="vocab-field">Group<select id="vocabVerbGroup" data-draft><option value="1">1</option><option value="2">2</option><option value="irr">Irregular</option></select></label>
        <button class="btn" type="button" data-act="add-verb"${off}>Add verb</button>
      </div>
    </div>`;
  const customControls = `<div class="vocab-controls">
      <div class="vocab-buttons">
        <button class="btn secondary sm" type="button" data-act="duplicate"${off}>Duplicate list</button>
        <button class="btn secondary sm" type="button" data-act="rename"${off}>Rename</button>
        <button class="btn danger sm" type="button" data-act="delete-list"${off}>Delete list</button>
        <button class="btn danger sm" type="button" data-act="clear-all"${off}>Clear all Custom lists</button>
      </div>
    </div>`;
  return `<section class="card vocab-manage" aria-labelledby="vocabManageHeading">
    ${heading('vocabManageHeading', `${JV.ruby('単語', 'たんご')}の${JV.ruby('管理', 'かんり')}`, 'Manage vocabulary')}
    <div class="vocab-manager-bar">
      <select id="vocabManage" data-change="manage-list" aria-label="List to manage">
        <option value="${BUILTIN}"${manageKey === BUILTIN ? ' selected' : ''}>${BUILTIN_NAME} (${JV.VERBS.length})</option>${listOptions(manageKey)}
      </select>
      <input type="search" id="vocabSearch" placeholder="Search this list" aria-label="Search this list" value="${esc(searchTerm)}">
    </div>
    <div class="vocab-meta">
      <strong id="vocabCount"></strong>
      <span class="vocab-hint">Click a column heading to sort · edits autosave</span>
      <div class="vocab-history">
        <button id="vocabUndo" class="btn secondary sm" type="button" data-act="undo">↶ Undo</button>
        <button id="vocabRedo" class="btn secondary sm" type="button" data-act="redo">↷ Redo</button>
        <button class="btn secondary sm" type="button" data-act="restore-defaults"${off}>Restore default lists</button>
      </div>
    </div>
    ${manageKey === BUILTIN ? builtinControls : (managedList() ? customControls : '')}
    <div id="vocabTable" class="tablewrap vocab-tablewrap"></div>
  </section>`;
}
function viewHTML(isLocked){
  return `<div class="vocab-wrap">
    <header class="card vocab-head">
      <div class="eyebrow">Vocabulary</div>
      ${heading('vocabHeading', JV.ruby('単語', 'たんご'), 'Vocabulary', 'h2')}
      <div class="gold-rule"></div>
      <p>Choose what the adventure covers, add your own words, and manage saved lists in one place. Everything is saved in this browser only.</p>
    </header>
    ${isLocked ? '<div class="vocab-lock" role="alert"><b>A game is in progress.</b> Finish or restart it before changing vocabulary.</div>' : ''}
    <div id="vocabEditNotice" class="callout vocab-notice${editNoticeVisible ? '' : ' hidden'}">
      <p><b>Editing note:</b> changes save automatically after you stop typing. <b>Remove</b> deletes a word immediately — use Undo to bring it back, or duplicate a list first if you want a backup. Changes apply the next time you start an adventure.</p>
      <button class="btn ghost sm" type="button" data-act="dismiss-notice">Got it</button>
    </div>
    ${sourceCardHTML(isLocked)}
    <div class="vocab-add-grid">${uploadCardHTML(isLocked)}${manualCardHTML(isLocked)}</div>
    ${manageCardHTML(isLocked)}
    <div id="vocabStatus" class="vocab-status" role="status" aria-live="polite"></div>
  </div>`;
}

function sortHeader(label, key){
  const active = sortKey === key;
  return `<th scope="col"${active ? ` aria-sort="${sortDir > 0 ? 'ascending' : 'descending'}"` : ''}><button class="vocab-sort${active ? ' active' : ''}" type="button" data-act="sort" data-key="${key}">${label}<span aria-hidden="true">${active ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</span></button></th>`;
}
function cellInput(field, value, label, off, japanese){
  return `<td><input type="text" data-field="${field}" aria-label="${label}" maxlength="${MAX_CELL}"${japanese ? ' lang="ja"' : ''} value="${esc(value)}"${off}></td>`;
}
function renderTable(){
  const host = find('#vocabTable');
  if (!host) return;
  flushAutosaves(true);
  const isLocked = locked(), off = isLocked ? ' disabled' : '', term = searchTerm.trim().toLocaleLowerCase();
  const matches = fields => !term || fields.join('\n').toLocaleLowerCase().includes(term);
  const empty = text => { host.innerHTML = `<div class="vocab-empty">${text}</div>`; };
  const actionsHead = '<th scope="col"><span class="visually-hidden">Actions</span></th>';
  updateManagerMeta();

  if (manageKey === BUILTIN) {
    const value = ({v}) => ({en:v.meaning, jp:v.kanji || v.kana, reading:v.kana, masu:v.masu, te:v.te, g:v.g})[sortKey] ?? v.meaning;
    const rows = JV.VERBS.map((v, i) => ({v, i})).filter(({v}) => matches([v.meaning, v.kanji || v.kana, v.kana, v.masu, v.te, v.g]))
      .sort((a, b) => compareText(value(a), value(b)) * sortDir);
    if (!rows.length) return empty('No matching verbs.');
    const groupOption = (v, g, label) => `<option value="${g}"${v.g === g ? ' selected' : ''}>${label}</option>`;
    host.innerHTML = `<table class="vocab-table verbs"><thead><tr>${sortHeader('English', 'en')}${sortHeader('Dictionary', 'jp')}${sortHeader('Reading', 'reading')}${sortHeader('ます', 'masu')}${sortHeader('て', 'te')}${sortHeader('Group', 'g')}${actionsHead}</tr></thead><tbody>${rows.map(({v, i}) =>
      `<tr data-kind="${BUILTIN}" data-id="${i}">${cellInput('meaning', v.meaning, 'English', off)}${cellInput('jp', v.kanji || v.kana, 'Dictionary form', off, true)}${cellInput('reading', v.kana, 'Reading', off, true)}${cellInput('masu', v.masu, 'ます-form', off, true)}${cellInput('te', v.te, 'て-form', off, true)}<td><select data-field="g" aria-label="Group"${off}>${groupOption(v, '1', '1')}${groupOption(v, '2', '2')}${groupOption(v, 'irr', 'Irregular')}</select></td><td><button class="btn danger sm" type="button" data-act="remove-verb" data-id="${i}"${off}>Remove</button></td></tr>`).join('')}</tbody></table>`;
    return;
  }
  const list = managedList();
  if (!list) return empty('Create or import a Custom list to manage it here.');
  const value = e => ({en:e.en, jp:e.jp, reading:e.reading})[sortKey] ?? e.en;
  const rows = list.entries.filter(e => matches([e.en, e.jp, e.reading])).sort((a, b) => compareText(value(a), value(b)) * sortDir);
  if (!rows.length) return empty('No matching words.');
  host.innerHTML = `<table class="vocab-table"><thead><tr>${sortHeader('English', 'en')}${sortHeader('Japanese', 'jp')}${sortHeader('Reading', 'reading')}${actionsHead}</tr></thead><tbody>${rows.map(e =>
    `<tr data-kind="custom" data-id="${esc(e.id)}">${cellInput('en', e.en, 'English', off)}${cellInput('jp', e.jp, 'Japanese', off, true)}${cellInput('reading', e.reading, 'Reading', off, true)}<td><button class="btn danger sm" type="button" data-act="remove-word" data-id="${esc(e.id)}"${off}>Remove</button></td></tr>`).join('')}</tbody></table>`;
}
function updateManagerMeta(){
  const el = find('#vocabCount'), list = managedList();
  if (el) el.textContent = plural(manageKey === BUILTIN ? JV.VERBS.length : (list ? list.entries.length : 0), 'word');
}
function updateHistoryButtons(){
  const isLocked = locked(), paint = (sel, stack, verb) => {
    const button = find(sel);
    if (!button) return;
    button.disabled = !stack.length || isLocked;
    button.title = stack.length ? `${verb} ${stack[stack.length - 1].label}` : `Nothing to ${verb.toLowerCase()}`;
  };
  paint('#vocabUndo', undoStack, 'Undo');
  paint('#vocabRedo', redoStack, 'Redo');
}
function paintFiles(){
  const names = find('#vocabFileNames'), button = find('#vocabImport');
  if (names) names.textContent = pendingFiles.map(f => f.name).join(' · ');
  if (button) {
    button.classList.toggle('gold', pendingFiles.length > 0 && !button.disabled);
    button.setAttribute('aria-describedby', pendingFiles.length ? 'vocabFileNames' : 'vocabFileHelp');
  }
}
function syncManualNameField(){
  const label = find('#vocabManualNameLabel'), target = find('#vocabManualTarget');
  if (label && target) label.hidden = target.value !== 'new';
}
/* Re-rendering rebuilds the markup, so carry over anything the player has typed but not submitted. */
function captureDrafts(){
  const drafts = {};
  findAll('[data-draft]').forEach(el => { drafts[el.id] = el.value; });
  return drafts;
}
function restoreDrafts(drafts){
  findAll('[data-draft]').forEach(el => {
    const value = drafts[el.id];
    if (value == null) return;
    if (el.tagName === 'SELECT' && ![...el.options].some(o => o.value === value)) return;
    el.value = value;
  });
}
function render(){
  if (!root) return;
  flushAutosaves(true);
  const drafts = captureDrafts();
  const focusedId = root.contains(document.activeElement) ? document.activeElement.id : '';
  lastLocked = locked();
  root.innerHTML = viewHTML(lastLocked);
  restoreDrafts(drafts);
  syncManualNameField();
  renderTable();
  paintStatus(); paintFiles(); updateHistoryButtons();
  if (focusedId) document.getElementById(focusedId)?.focus();
}

/* ---------- events (delegated, bound once per mounted element) ---------- */
const CLICK_ACTIONS = {
  'use-builtin':      () => chooseSource(BUILTIN),
  'use-custom':       () => chooseSource('custom'),
  'import':           () => importPending(),
  'template':         () => downloadTemplate(),
  'export':           () => exportLists(),
  'add-word':         () => addWord(),
  'add-verb':         () => addVerb(),
  'copy-builtin':     () => saveBuiltinAsCustom(),
  'duplicate':        () => duplicateList(),
  'rename':           () => renameList(),
  'delete-list':      () => deleteList(),
  'clear-all':        () => clearAllLists(),
  'undo':             () => undo(),
  'redo':             () => redo(),
  'restore-defaults': () => restoreDefaultLists(),
  'sort':             b => sortBy(b.dataset.key),
  'remove-word':      b => removeWord(b.dataset.id),
  'remove-verb':      b => removeVerb(Number(b.dataset.id)),
  'dismiss-notice':   () => { editNoticeVisible = false; find('#vocabEditNotice')?.classList.add('hidden'); }
};
const CHANGE_ACTIONS = {
  'active-list':   el => chooseActiveList(el.value),
  'manual-target': () => syncManualNameField(),
  'manage-list':   el => { flushAutosaves(true); setManaged(el.value); render(); },
  'files':         el => { pendingFiles = [...(el.files || [])]; paintFiles(); }
};
function bindEvents(el){
  if (boundRoots.has(el)) return;
  boundRoots.add(el);
  const inside = (e, sel) => { const t = e.target instanceof Element ? e.target.closest(sel) : null; return t && el.contains(t) ? t : null; };

  el.addEventListener('click', e => {
    if (inside(e, '#vocabStatus')) { setStatus(''); return; }
    const button = inside(e, '[data-act]');
    if (button && !button.disabled && CLICK_ACTIONS[button.dataset.act]) CLICK_ACTIONS[button.dataset.act](button);
  });
  el.addEventListener('input', e => {
    if (e.target.id === 'vocabSearch') { flushAutosaves(true); searchTerm = e.target.value; renderTable(); return; }
    const row = inside(e, 'tr[data-kind]');
    if (row && e.target.tagName === 'INPUT') queueAutosave(row.dataset.kind, row.dataset.id);
  });
  el.addEventListener('change', e => {
    const control = inside(e, '[data-change]');
    if (control) { CHANGE_ACTIONS[control.dataset.change](control); return; }
    const row = inside(e, 'tr[data-kind]');
    if (!row) return;
    /* Leaving an edited cell (or picking a verb group) saves straight away. */
    if (e.target.tagName === 'SELECT') { showEditNoticeOnce(); commitRowNow(row.dataset.kind, row.dataset.id); }
    else if (autosaveTimers.has(`${row.dataset.kind}:${row.dataset.id}`)) commitRowNow(row.dataset.kind, row.dataset.id);
  });
  el.addEventListener('focusin', e => {
    if (e.target.matches('input,select') && inside(e, '.vocab-add-grid, .vocab-tablewrap, .vocab-verb-add')) showEditNoticeOnce();
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || !e.target.dataset || !e.target.dataset.enter) return;   /* isComposing: Enter confirms IME text */
    e.preventDefault();
    CLICK_ACTIONS[e.target.dataset.enter]();
  });
  ['dragenter', 'dragover'].forEach(type => el.addEventListener(type, e => {
    const drop = inside(e, '.vocab-drop');
    if (drop) { e.preventDefault(); drop.classList.add('drag'); }
  }));
  el.addEventListener('dragleave', e => {
    const drop = inside(e, '.vocab-drop');
    if (drop && !(e.relatedTarget instanceof Node && drop.contains(e.relatedTarget))) drop.classList.remove('drag');
  });
  el.addEventListener('drop', e => {
    const drop = inside(e, '.vocab-drop');
    if (!drop) return;
    e.preventDefault();
    drop.classList.remove('drag');
    const files = [...((e.dataTransfer && e.dataTransfer.files) || [])];
    if (!files.length) return;
    pendingFiles = files;
    const input = find('#vocabFiles');
    if (input) { try { input.value = ''; } catch (_) {} }
    paintFiles();
  });
}

/* ---------- public API ---------- */
function init(){
  if (inited) return;
  inited = true;
  loadState();
  bus.on('game:state', () => { if (root && locked() !== lastLocked) render(); });
}
function mount(el){
  init();
  if (!el) return;
  root = el;
  bindEvents(el);
  render();
}
function refresh(){
  if (!root) return;
  setStatus('');
  render();
}
function selectSource(type, listId){
  init();
  if (type === 'custom') {
    const id = listId || selectedId;
    if (!lists.some(x => x.id === id)) return false;
    selectedId = id; source = 'custom';
  } else if (type === BUILTIN) source = BUILTIN;
  else return false;
  persistLists();
  if (root) render();
  emitChanged('source');
  return true;
}
function toGameEntry(e){
  return {kana:e.reading || e.jp, kanji:(e.reading && e.reading !== e.jp) ? e.jp : '', meaning:e.en, masu:e.reading || e.jp, te:e.reading || e.jp,
          g:'custom', custom:true, _id:e.id, _jp:e.jp, _reading:e.reading};
}
function gameSource(){
  init();
  flushAutosaves(true);
  const list = activeList();
  if (source === 'custom' && list && list.entries.length) return {type:'custom', name:list.name, count:list.entries.length, entries:list.entries.map(toGameEntry)};
  return {type:BUILTIN, name:BUILTIN_NAME, count:JV.VERBS.length, entries:JV.VERBS};
}

JV.vocab = {
  init, mount, refresh, selectSource, gameSource,
  source(){ init(); return source === 'custom' && activeList() ? 'custom' : BUILTIN; },
  selectedListId(){ init(); return selectedId; },
  listSummaries(){ init(); return lists.map(d => ({id:d.id, name:d.name, count:d.entries.length})); },
  /* Development / test hooks only — not part of the public API. */
  _test: {csvRows, rowsToEntries, rowsToBuiltinVerbs, importFiles, exportSheets, workbookBlob, xlsxWorkbookSheets, KONBINI_EXAMPLE_ROWS}
};
})();
