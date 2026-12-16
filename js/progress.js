/* ことばの旅人 — save file, koban economy, collection, mastery and achievements.
   One JSON blob in localStorage (kotobaTabibitoSaveV1). The first time it runs it imports
   progress from the original game's keys (unlocked characters, chosen samurai, settings). */
(function(){
'use strict';
const JV = window.JV, store = JV.store, L = JV.lang;
const KEY = 'kotobaTabibitoSaveV1';
const PR = JV.progress = {};
const fresh = () => ({
  v:4, coins:200, lifetime:200, char:'samurai_ai', pets:{}, pet:null, garden:{ plots:[null,null,null,null,null,null] },
  chars:{}, items:{ katana:1 }, loadouts:{}, clv:{}, mastery:{}, ach:{}, seen:{},
  stats:{ correct:0, firstTry:0, misses:0, wrong:0, runs:0, wins:0, winsNormalPlus:0, winsHardPlus:0, winsExtreme:0, customWins:0, customRuns:0,
          flawlessWins:0, harvests:0, maxLevel:0, hardLevel:0, bestScore:0, bestCombo:0, levelsCleared:0, flawlessLevels:0, fastAnswers:0, kanaAnswers:0, j2eCorrect:0, purchases:0, spent:0, bossWins:0 },
  best:{},
  settings:{ playlist:'calm', music:0.5, sfx:0.7, musicOn:true, sfxOn:true, reduceMotion:false, ability:'kiai', wordsrc:'vocab', pack:'hira46', mode:'recall', script:'furigana', difficulty:'medium', groups:['1','2','irr'], forms:['dict','masu','te'] }
});
let S = null, saveTimer = 0;

function migrateLegacy(s){
  const flag = (...keys) => keys.some(k => store.get(k,'0')==='1');
  const cap = k => k[0].toUpperCase()+k.slice(1);
  ['onigiri','kitsune','frog','neko','tanuki','suika'].forEach(k => { if (flag('verbs58V67Unlock'+cap(k))) s.chars[({frog:'kaeru'})[k]||k] = 1; });
  if (flag('verbs58UnlockRainbowV32','verbs58RainbowCodeUnlockedV32','verbs58RainbowUnlockedV13','verbs58RainbowCodeUnlockedV2')) s.chars.niji = 1;
  if (flag('verbs58UnlockNinjaV32','verbs58NinjaCodeUnlockedV32','verbs58NinjaUnlockedV13','verbs58NinjaUnlockedV1')) s.chars.ninja = 1;
  const pick = store.get('verbs58PlayableCharacterV14','') || store.get('verbs58SamuraiColor','0');
  const map = { rainbow:'niji', ninja:'ninja', frog:'kaeru', onigiri:'onigiri', kitsune:'kitsune', neko:'neko', tanuki:'tanuki', suika:'suika' };
  if (/^\d$/.test(pick)) { const c = JV.characters.list.find(x => x.legacyIndex === +pick); if (c) s.char = c.id; }
  else if (map[pick] && s.chars[map[pick]]) s.char = map[pick];
  s.chars[s.char] = 1;
  const st = s.settings;
  const m = store.get('verbs58GameMode',''); if (m==='recall'||m==='meaning') st.mode = m;
  const sc = store.get('verbs58GameScript',''); if (sc==='furigana'||sc==='kanji') st.script = sc;
  const d = store.get('verbs58Difficulty',''); if (['easy','medium','hard','extreme'].includes(d)) st.difficulty = d;
  const g = store.getJSON('verbs58GameGroups', null); if (Array.isArray(g) && g.length) st.groups = g.filter(x => ['1','2','irr'].includes(x));
  const f = store.getJSON('verbs58GameForms', null); if (Array.isArray(f) && f.length) st.forms = f.filter(x => ['dict','masu','te'].includes(x));
  if (store.get('verbs58MusicEnabled','on')==='off') st.musicOn = false;
  const scores = store.getJSON('verbs58FallingScoresV1', []);
  if (Array.isArray(scores) && scores.length) { s.stats.bestScore = Math.max(...scores.map(x => +x.score||0)); s.stats.maxLevel = Math.max(...scores.map(x => +x.level||0)); s.seen.migrated = 1; }
  if (Object.keys(s.chars).length) s.seen.migrated = 1;
}
PR.load = () => {
  const raw = store.getJSON(KEY, null), base = fresh();
  if (raw && typeof raw === 'object' && raw.v) {
    S = Object.assign(base, raw); S.stats = Object.assign(fresh().stats, raw.stats||{}); S.settings = Object.assign(fresh().settings, raw.settings||{});
    ['chars','items','loadouts','mastery','ach','seen','best','clv'].forEach(k => { if (!S[k] || typeof S[k] !== 'object') S[k] = {}; });
    S.items.katana = 1;
    if (!S.garden || !Array.isArray(S.garden.plots)) S.garden = { plots:[null,null,null,null,null,null] };
    if (!S.pets || typeof S.pets !== 'object') S.pets = {};
    if (S.v < 4) { S.chars.samurai_kin = 1; }   /* v4: Sora and Beni are the starters; earlier players keep Kin */
    if (S.v < 3) { S.chars.samurai_ai = 1; }   /* v3: Kin is the starter; earlier players keep Sora */
    if (S.v < 2) { /* v2: friends are earned by winning. Keep whoever was in use, and honor past wins. */ S.chars[S.char] = 1; for (let i=0;i<(S.stats.wins||0);i++) PR.S = S, PR.unlockNextChar(true); }
  } else { S = base; try { migrateLegacy(S); } catch (e) { console.warn('legacy import skipped', e); } PR.saveNow(); }
  S.v = 4;
  if (!JV.characters.byId[S.char] || !PR.ownsChar(S.char)) S.char = 'samurai_ai';
  PR.S = S; return S;
};
PR.saveNow = () => { clearTimeout(saveTimer); saveTimer = 0; return store.setJSON(KEY, S); };
PR.save = () => { if (!saveTimer) saveTimer = setTimeout(PR.saveNow, 250); };
window.addEventListener('pagehide', () => { if (S) PR.saveNow(); });
PR.reset = () => { store.remove(KEY);
  ['verbs58FallingScoresV1','verbs58SamuraiColor','verbs58PlayableCharacterV14','verbs58GameMode','verbs58GameScript','verbs58Difficulty','verbs58GameGroups','verbs58GameForms'].forEach(store.remove);
  Object.keys(localStorage).filter(k => /^verbs58.*(Unlock|Unlocked|Cleared|Clear)/.test(k)).forEach(store.remove);
  PR.load(); JV.bus.emit('progress:changed', { reset:true }); JV.bus.emit('coins:changed', { coins:S.coins, delta:0 }); };

/* ---------- currency ---------- */
PR.coins = () => S.coins;
PR.earn = (n, why) => { n = Math.max(0, Math.round(n)); if (!n) return 0; S.coins += n; S.lifetime += n; PR.save(); JV.bus.emit('coins:changed', { coins:S.coins, delta:n, why }); return n; };

/* ---------- collection ---------- */
PR.ownsChar = id => { const c = JV.characters.byId[id]; return !!c && (c.free || !!S.chars[id]); };
PR.ownsItem = id => { const it = JV.items.byId[id]; return !!it && (it.free || !!S.items[id]); };
PR.owns = (kind, id) => kind === 'char' ? PR.ownsChar(id) : PR.ownsItem(id);
PR.ownedCount = () => JV.items.list.filter(i => !i.free && S.items[i.id]).length;
PR.totalCount = () => JV.items.list.filter(i => !i.free && ((!i.secret && !i.dropOnly) || S.items[i.id])).length;
PR.charsOwned = () => JV.characters.list.filter(c => PR.ownsChar(c.id)).length;
/* friends join in a fixed order, one per victory */
PR.charOrder = () => JV.characters.list.filter(c => !c.arcadeOnly && !c.featOnly).map((c,i) => [c,i]).sort((a,b) => ((b[0].free?1:0)-(a[0].free?1:0)) || (a[0].rarity-b[0].rarity) || ((a[0].price||0)-(b[0].price||0)) || (a[1]-b[1])).map(x => x[0]);
PR.nextChar = () => PR.charOrder().find(c => !PR.ownsChar(c.id)) || null;
PR.unlockNextChar = quiet => { const c = PR.nextChar(); if (!c) return null; S.chars[c.id] = 1; if (!quiet) { PR.save(); JV.bus.emit('collection:changed', { kind:'char', id:c.id, how:'won' }); } return c; };
/* Victory loot. Cascading roll: legendary first, then epic, rare, uncommon; common if nothing else hits.
   The item is then drawn from that tier's table for the requested slots (nearest tier if that one is empty). */
PR.LOOT_ODDS = [[5,0.02],[4,0.10],[3,0.25],[2,0.50]];
PR.rollRarity = (m=1, add=0) => { for (const [r,p] of PR.LOOT_ODDS) if (Math.random() < Math.min(1, p*m + (r >= 3 ? add : 0))) return r; return 1; };   /* add: the arcade's growing bonus for rare or better */   /* m: the difficulty's loot bonus */
PR.spend = n => { if (S.coins < n) return false; S.coins -= n; S.stats.spent += n; PR.saveNow(); JV.bus.emit('coins:changed', { coins:S.coins, delta:-n }); return true; };
/* the four hidden mounts: an epic-odds (10%) roll on every victory */
PR.rollMount = () => { const pool = (JV.items.MOUNT_DROPS||[]).filter(i => !S.items[i.id]); if (!pool.length || Math.random() >= 0.125) return null; const it = JV.rand(pool); PR.grant('item', it.id, 'loot'); return it; };
/* a verb group counts as mastered when every form of every verb in it is silver or better */
PR.catMastered = g => { const vs = JV.VERBS.filter(v => v.g === g); return vs.length > 0 && vs.every(v => ['dict','masu','te'].every(f => PR.masteryTier(v, f) >= 2)); };
/* companions */
PR.addPet = id => { if (!S.pets[id]) S.pets[id] = { xp:0 }; if (!S.pet) S.pet = id; PR.saveNow(); };
PR.setPet = id => { S.pet = id && S.pets[id] ? id : null; PR.save(); };
PR.petStage = id => { const x = (S.pets[id]||{}).xp||0; return x >= 200 ? 3 : x >= 60 ? 2 : 1; };
PR.rollLoot = (slots, m, add) => { let pool = JV.items.list.filter(i => slots.includes(i.slot) && !i.secret && !i.dropOnly && !i.free && !S.items[i.id]); if (!pool.length) return null;
  const hidden = pool.filter(i => !i.shop); if (hidden.length) pool = hidden;   /* things the shop sells are left for the shop */
  const r = PR.rollRarity(m, add || 0); for (const d of [0,-1,1,-2,2,-3,3,-4,4]) { const tier = pool.filter(i => i.rarity === r+d); if (tier.length) { const it = JV.rand(tier); PR.grant('item', it.id, 'loot'); return it; } } return null; };
PR.grant = (kind, id, how) => { if (PR.owns(kind, id)) return false; (kind==='char' ? S.chars : S.items)[id] = 1; PR.save(); JV.bus.emit('collection:changed', { kind, id, how }); return true; };
/* Shop rank: every victory opens more of the shop. Higher ranks ask for harder wins. */
PR.RANK_TEXT = [null, '', 'Win the adventure once', 'Win twice, at least once on Normal or harder', 'Win 4 times, at least once on Hard or harder', 'Win 7 times, at least once on Extreme'];
PR.shopRank = () => { const s = S.stats; return s.wins >= 7 && s.winsExtreme >= 1 ? 5 : s.wins >= 4 && s.winsHardPlus >= 1 ? 4 : s.wins >= 2 && s.winsNormalPlus >= 1 ? 3 : s.wins >= 1 ? 2 : 1; };
PR.rankNeed = it => it.rank != null ? it.rank : it.slot === 'mount' ? Math.max(4, it.rarity) : it.rarity;
PR.rankOK = it => true;   /* the shop no longer has ranks: it sells a few simple things, the rest is found */
/* progress-locked shop pieces: it.req = { key, n, text } — for sale only once PR.stat(key) reaches n */
PR.reqOK = it => !it || !it.req || PR.stat(it.req.key) >= it.req.n;
PR.reqProgress = it => it && it.req ? { have: Math.min(PR.stat(it.req.key), it.req.n), need: it.req.n, done: PR.reqOK(it) } : null;
PR.buy = (kind, id) => {
  if (kind === 'char') return { ok:false, reason:'notforsale' };
  if (kind === 'item' && JV.items.byId[id] && !JV.items.byId[id].shop) return { ok:false, reason:'notforsale' };
  const def = (kind==='char' ? JV.characters : JV.items).byId[id];
  if (!def || PR.owns(kind, id)) return { ok:false, reason:'owned' };
  if (!def.price) return { ok:false, reason:'notforsale' };
  if (kind === 'item' && !PR.reqOK(def)) return { ok:false, reason:'locked' };
  const price = kind === 'item' ? JV.items.priceOf(def) : def.price;   /* today's special is cheaper */
  if (S.coins < price) return { ok:false, reason:'coins', short:price - S.coins };
  S.coins -= price; S.stats.purchases++; S.stats.spent += price; S.stamps = (S.stamps||0) + 1; PR.grant(kind, id, 'bought');
  JV.bus.emit('coins:changed', { coins:S.coins, delta:-price }); PR.checkAchievements(); PR.saveNow();
  return { ok:true };
};
PR.char = () => S.char;
PR.setChar = id => { if (!PR.ownsChar(id)) return false; S.char = id; PR.save(); JV.bus.emit('loadout:changed', {}); return true; };
PR.loadout = (charId = S.char) => S.loadouts[charId] || (S.loadouts[charId] = {});
/* equip an item on the current character; id=null takes the slot off */
PR.equip = (slot, id, charId = S.char) => {
  const lo = PR.loadout(charId), c = JV.characters.byId[charId];
  if (id) { const it = JV.items.byId[id]; if (!it || !PR.ownsItem(id) || !JV.items.compatible(it, c)) return false; lo[slot] = id; }
  else if (c.defaults && c.defaults[slot]) lo[slot] = null; else delete lo[slot];
  if (JV.items.SLOTS.filter(s => lo[s]).length >= 5) S.stats.fullOutfits = 1;
  PR.save(); JV.bus.emit('loadout:changed', { slot, id }); PR.checkAchievements(); return true;
};
PR.equipped = (slot, charId = S.char) => { const lo = PR.loadout(charId), c = JV.characters.byId[charId]; return lo[slot] === undefined ? (c.defaults && c.defaults[slot]) || null : lo[slot]; };

/* ---------- character levels: each friend earns experience from the words they answer, up to level 10 ---------- */
PR.XP_AT = [0, 0, 40, 100, 180, 290, 430, 600, 810, 1060, 1400];   /* total experience needed to be level i */
const TR = (lv, id, jp, en, text) => ({ lv, id, jp, en, text });
PR.TRAITS = [null, null,
  TR(2, 'coin',    'こばんひろい',   'Coin Sense',       '+1 小判 for every first-try answer.'),
  TR(3, 'ki',      'きあいだめ',     'Ready Spirit',     'Every level begins with the ability gauge 30% charged.'),
  TR(4, 'guard',   'ねばり',         'Second Wind',      'Once per journey, a missed word costs no heart (not on Extreme).'),
  TR(5, 'slow',    'みきり',         'Keen Eye',         'Words fall 6% slower.'),
  TR(6, 'keep',    'れんげき',       'Unbroken',         'Once per level, a wrong guess does not break your streak.'),
  TR(7, 'loot',    'たからのはな',   'Treasure Nose',    'Loot odds ×1.1, on victory and on the road.'),
  TR(8, 'glow',    'かがやき',       'Radiance',         'A glow in red, blue or yellow — choose it on the Character page.'),
  TR(9, 'charge',  'わざのきわみ',   'Swift Spirit',     'The ability gauge charges 25% faster.'),
  TR(10, 'rainbow', 'にじのかがやき', 'Rainbow Radiance', 'A shimmering rainbow glow.')
];
const clvOf = id => (S.clv && S.clv[id]) || null;
PR.charXp = (id = S.char) => (clvOf(id) || {}).xp || 0;
PR.charLevel = (id = S.char) => { const x = PR.charXp(id); let l = 1; while (l < 10 && x >= PR.XP_AT[l+1]) l++; return l; };
PR.hasTrait = (t, id = S.char) => { const tr = PR.TRAITS.find(x => x && x.id === t); return !!tr && PR.charLevel(id) >= tr.lv; };
/* returns the new level if this pushed the character over a threshold, else 0 */
PR.addXp = (n, id = S.char) => {
  if (!S.clv || typeof S.clv !== 'object') S.clv = {}; const c = S.clv[id] || (S.clv[id] = { xp:0 }), before = PR.charLevel(id);
  c.xp = Math.min(PR.XP_AT[10], (c.xp||0) + Math.max(0, n)); const now = PR.charLevel(id); if (now <= before) { PR.save(); return 0; }
  if (now >= 10) c.glow = 'rainbow'; else if (now >= 8 && !c.glow) c.glow = ['red','blue','yellow'][Math.max(0, JV.characters.list.findIndex(x => x.id === id)) % 3];
  PR.saveNow(); JV.bus.emit('char:levelup', { id, level:now }); return now;
};
PR.glowPick = (id = S.char) => (clvOf(id) || {}).glow || 'red';
PR.glowOf = (id = S.char) => { const l = PR.charLevel(id), g = PR.glowPick(id); return l < 8 || g === 'off' ? null : g === 'rainbow' && l < 10 ? 'red' : g; };
PR.setGlow = (g, id = S.char) => { if (PR.charLevel(id) < 8) return false; if (!S.clv[id]) S.clv[id] = { xp:0 }; S.clv[id].glow = g; PR.save(); JV.bus.emit('loadout:changed', {}); return true; };

/* ---------- mastery (per verb form) ---------- */
const TIERS = PR.TIERS = [3, 7, 12];
const mKey = (v, field) => L.verbKey(v) + '|' + field;
PR.masteryCount = (v, field) => (S.mastery[mKey(v, field)] || 0);
PR.masteryTier = (v, field) => { const c = PR.masteryCount(v, field); return c >= TIERS[2] ? 3 : c >= TIERS[1] ? 2 : c >= TIERS[0] ? 1 : 0; };
PR.mastered = () => JV.VERBS.filter(v => ['dict','masu','te'].every(f => PR.masteryTier(v, f) === 3)).length;
/* returns the new tier if this answer crossed a threshold, else 0 */
PR.recordMastery = (v, field, firstTry) => {
  if (v.custom) return 0; const k = mKey(v, field), before = PR.masteryTier(v, field);
  S.mastery[k] = Math.max(0, (S.mastery[k]||0) + (firstTry ? 1 : 0));
  const after = PR.masteryTier(v, field); PR.save(); return after > before ? after : 0;
};
PR.recordMiss = (v, field) => { if (v.custom) return; const k = mKey(v, field), c = S.mastery[k]||0, floor = c >= TIERS[2] ? TIERS[2] : c >= TIERS[1] ? TIERS[1] : c >= TIERS[0] ? TIERS[0] : 0; S.mastery[k] = Math.max(floor, c-1); S.seen['miss:'+k] = Date.now(); PR.save(); };
/* weight for picking the next prompt: less-mastered and recently-missed words come up a little more often */
PR.weight = (v, forms) => { if (v.custom) return 1; let w = 1; (forms||['dict']).forEach(f => { w += (3 - PR.masteryTier(v, f))*0.22; if (S.seen['miss:'+mKey(v, f)] > Date.now()-6e5) w += 0.8; }); return w; };

/* ---------- stats, unlock feats, achievements ---------- */
PR.stat = key => key === 'arcadeBest' ? Object.keys(S.best || {}).filter(k => /^arc\d+$/.test(k)).reduce((m, k) => Math.max(m, +S.best[k] || 0), 0) : key === 'mastered' ? PR.mastered() : key === 'owned' ? PR.ownedCount() : key === 'chars' ? PR.charsOwned() : key === 'diffWins' ? ['easy','medium','hard','extreme'].filter(d => S.stats['won_'+d]).length : (S.stats[key] || 0);
PR.bump = (key, n=1) => { S.stats[key] = (S.stats[key]||0) + n; PR.save(); };
PR.max = (key, v) => { if (v > (S.stats[key]||0)) { S.stats[key] = v; PR.save(); return true; } return false; };
PR.featProgress = def => def.unlock ? { have: Math.min(PR.stat(def.unlock.key), def.unlock.n), need: def.unlock.n, done: PR.stat(def.unlock.key) >= def.unlock.n } : null;
/* characters earned by feats are granted automatically */
PR.checkFeats = () => JV.characters.list.filter(c => c.featOnly && c.unlock && !PR.ownsChar(c.id) && PR.stat(c.unlock.key) >= c.unlock.n).map(c => { S.chars[c.id] = 1; return c; });   /* Hayate and any other friend who joins by a feat */

const A = (id, jp, en, desc, reward, key, n, gift) => ({ id, jp, en, desc, reward, key, n, gift });
PR.ACHIEVEMENTS = [
  A('first','はじめのいっぽ','First Step','Answer your first word.',30,'correct',1),
  A('c50','ごじゅうもん','Fifty Words','Answer 50 words correctly.',100,'correct',50),
  A('c300','さんびゃくもん','Three Hundred','Answer 300 words correctly.',300,'correct',300),
  A('c1000','せんもん','A Thousand Words','Answer 1,000 words correctly.',800,'correct',1000),
  A('c2500','ことばのたつじん','Word Master','Answer 2,500 words correctly.',1500,'correct',2500),
  A('combo5','れんぞくごかい','On a Roll','Reach a 5-answer combo.',50,'bestCombo',5),
  A('combo15','とまらない','Unstoppable','Reach a 15-answer combo.',150,'bestCombo',15),
  A('combo30','かみわざ','Divine Streak','Reach a 30-answer combo.',400,'bestCombo',30),
  A('combo50','でんせつ','The Stuff of Legend','Reach a 50-answer combo.',1000,'bestCombo',50),
  A('lv3','たびだち','Setting Out','Reach Level 3.',60,'maxLevel',3),
  A('lv6','みなみのしま','Island Hopper','Reach Level 6 of a journey.',150,'maxLevel',6),
  A('lv10','さいごのいっぱい','One Last Bowl','Reach the final level of a journey.',300,'maxLevel',10),
  A('win','おつかれさま','Journey\'s End','Finish the whole adventure.',500,'wins',1),
  A('winhard','けわしいみち','The Steep Road','Finish the adventure on Hard or Extreme.',800,'winsHardPlus',1),
  A('winex','かんぺき','Perfection','Finish the adventure on Extreme.',1500,'winsExtreme',1),
  A('flawless','むきず','Not a Scratch','Clear a level with no mistakes at all.',100,'flawlessLevels',1),
  A('flawless10','たつじんのみち','Way of the Master','Clear 10 levels with no mistakes.',500,'flawlessLevels',10),
  A('swift','いなずま','Lightning Reflexes','Answer 25 words in under two seconds each.',150,'fastAnswers',25),
  A('kana','かなのちから','Kana Power','Answer 50 words in kana or kanji (no romaji).',150,'kanaAnswers',50),
  A('kana500','かなマスター','Kana Master','Answer 500 words in kana or kanji.',600,'kanaAnswers',500),
  A('both','りょうほうこう','Both Directions','Answer 20 words in 日本語 → English mode.',120,'j2eCorrect',20),
  A('m5','いつつのほし','Five Gold Verbs','Master 5 verbs (gold on all three forms).',200,'mastered',5),
  A('m20','にじゅうのほし','Twenty Gold Verbs','Master 20 verbs.',800,'mastered',20),
  A('m58','ごじゅうはち','All Fifty-Eight','Master every verb on the sheet.',3000,'mastered',58),
  A('shop1','はじめてのおかいもの','First Purchase','Buy something from the shop.',50,'purchases',1),
  A('col10','コレクター','Collector','Own 10 characters and items.',300,'owned',10),
  A('col30','おおがねもち','Treasure Keeper','Own 30 characters and items.',1000,'owned',30),
  A('col60','はくぶつかん','A Museum of One\'s Own','Own 60 characters and items.',3000,'owned',60),
  A('style','おしゃれ','Dressed to Impress','Wear something in five slots at once.',100,'fullOutfits',1),
  A('custom','じぶんのことば','My Own Words','Play an adventure with a Custom word list.',150,'customRuns',1),
  A('s500','ごひゃくてん','High Scorer','Score 500 points in one adventure.',300,'bestScore',500),
  A('s900','きゅうひゃくてん','Score Legend','Score 900 points in one adventure.',800,'bestScore',900),
  /* the long road — the hardest ones hide a secret cosmetic */
  A('chars10','じゅうにんのなかま','Ten Companions','Unlock 10 characters.',1500,'chars',10,'s_aurora'),
  A('chars20','にじゅうにんのなかま','Twenty Companions','Unlock 20 characters.',3000,'chars',20,'s_hagoromo'),
  A('perfect','かんぜんしょうり','Flawless Journey','Win the adventure without missing or mistyping a single word.',2500,'flawlessWins',1,'s_kusanagi'),
  A('wins10','じゅっかいせいは','Ten Journeys','Win the adventure 10 times.',2000,'wins',10,'s_houou'),
  A('wins25','たびのたつじん','Legend of the Road','Win the adventure 25 times.',4000,'wins',25,'s_kinryu'),
  A('combo75','ななじゅうごれんさ','Seventy-Five in a Row','Reach a 75-answer combo.',2000,'bestCombo',75,'s_raikou'),
  A('alldiff','よっつのみち','All Four Roads','Win on Easy, Normal, Hard and Extreme.',2500,'diffWins',4,'s_akatsuki'),
  A('m40','よんじゅうのほし','Forty Gold Verbs','Master 40 verbs.',2500,'mastered',40,'s_suisei'),
  A('items100','だいコレクター','Grand Collector','Own 100 items.',3000,'owned',100,'s_daikon')
];
PR.achDone = id => !!S.ach[id];
/* grants newly completed achievements (paying their reward) and feat characters; returns what was newly earned */
PR.checkAchievements = () => {
  const out = { ach:[], chars:[] };
  PR.ACHIEVEMENTS.forEach(a => { if (!S.ach[a.id] && PR.stat(a.key) >= a.n) { S.ach[a.id] = Date.now(); PR.earn(a.reward, 'achievement'); if (a.gift && JV.items.byId[a.gift]) S.items[a.gift] = 1; out.ach.push(a); } });
  out.chars = PR.checkFeats();
  if (out.ach.length || out.chars.length) { PR.save(); out.ach.forEach(a => JV.bus.emit('achievement', a)); out.chars.forEach(c => JV.bus.emit('character:earned', c)); JV.bus.emit('progress:changed', {}); }
  return out;
};
/* secret words carried over from the original game */
PR.redeemCode = raw => {
  const code = String(raw||'').trim(); let ids = null, msg = '';
  if (code === 'カツ') { ids = ['onigiri','kitsune','kaeru','neko','tanuki','suika','niji','ninja']; msg = 'All eight classic characters unlocked!'; }
  else if (code.toLowerCase() === 'katsu') { ids = ['onigiri','kitsune','kaeru','neko','tanuki','suika']; msg = 'Six classic characters unlocked!'; }
  else if (code === 'かつ') { ids = ['niji']; msg = 'Rainbow Samurai unlocked!'; }
  if (!ids) return { ok:false, msg:'That secret word is not recognized.' };
  ids.forEach(id => PR.grant('char', id, 'code')); PR.saveNow(); JV.bus.emit('progress:changed', {}); return { ok:true, msg };
};
PR.settings = () => S.settings;
PR.setSetting = (k, v) => { S.settings[k] = v; PR.save(); JV.bus.emit('settings:changed', { key:k, value:v }); };
PR.RARITY = [null, { jp:'ふつう', en:'Common' }, { jp:'めずらしい', en:'Uncommon' }, { jp:'レア', en:'Rare' }, { jp:'エピック', en:'Epic' }, { jp:'でんせつ', en:'Legendary' }];
})();
