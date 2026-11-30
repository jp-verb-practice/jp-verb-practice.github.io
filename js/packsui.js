/* ことばの旅人 — the built-in word packs on the Study and Words tabs.
   Study: a flash card for any pack (kana, Grade 1 words, kanji for grades 1–6) plus the full list.
   Words: the same packs as a searchable reference table, with a button to practice one in the game. */
(function(){
'use strict';
const JV = window.JV, { $, $$, escHTML } = JV, PK = JV.packs, PR = JV.progress;
const UI = JV.packsUI = {};
const SOURCES = {
  kana: 'Kana packs: the 46 basic sounds, or all 71 with ゛ and ゜.',
  g1: 'Grade 1 words come from NINJAL’s Textbook Vocabulary List (教科書語彙, CC BY 4.0): words found in first-grade Japanese-language textbooks.',
  kanji1: 'The 80 kanji of Grade 1 in Japan’s official 学年別漢字配当表, each inside a word a first grader meets.',
  kanji: 'Kanji follow Japan’s official 学年別漢字配当表 for this grade. Each kanji is practiced inside one common word, chosen with NINJAL’s Textbook Corpus Word List (教科書コーパス語彙表) as a guide to what appears in school textbooks.'
};
/* Native-speaker audio for the Grade 1 word packs, where the open Tofugu/WaniKani corpus has a recording.
   The corpus files are named by the usual written form, so each kana word is paired with that form here.
   A speaker button appears only after the clip has actually loaded; words without a recording show nothing. */
const AUDIO_ROOT = 'https://raw.githubusercontent.com/tofugu/japanese-vocabulary-pronunciation-audio/master/lib/mp3/';
const WRITTEN = {};
('みんな:皆 せんせい:先生 ひと:人 こども:子供 ともだち:友達 おかあさん:お母さん おとうさん:お父さん おにいさん:お兄さん いもうと:妹 おじいさん:お祖父さん おばあさん:お祖母さん おじさん:叔父さん まご:孫 あかちゃん:赤ちゃん おとこのこ:男の子 おんなのこ:女の子 なかま:仲間 なまえ:名前 ぼく:僕 わたし:私 ' +
 'どうぶつ:動物 いぬ:犬 ねこ:猫 とり:鳥 ことり:小鳥 はと:鳩 つる:鶴 うさぎ:兎 ねずみ:鼠 たぬき:狸 きつね:狐 くま:熊 さる:猿 うし:牛 うま:馬 ぞう:象 かめ:亀 かえる:蛙 さかな:魚 むし:虫 あり:蟻 ' +
 'そら:空 やま:山 うみ:海 かわ:川 いけ:池 もり:森 はやし:林 のはら:野原 つち:土 いし:石 いわ:岩 みず:水 あめ:雨 かぜ:風 ゆき:雪 ほし:星 かみなり:雷 ゆうやけ:夕焼け はる:春 あき:秋 ふゆ:冬 ' +
 'はな:花 き:木 くさ:草 たね:種 くき:茎 えだ:枝 あさがお:朝顔 たけ:竹 たんぼ:田んぼ ' +
 'からだ:体 あたま:頭 かお:顔 め:目 みみ:耳 くち:口 は:歯 むしば:虫歯 くび:首 て:手 ゆび:指 おなか:お腹 せなか:背中 あし:足 こえ:声 ちから:力 しっぽ:尻尾 はね:羽 ひげ:髭 ' +
 'がっこう:学校 きょうしつ:教室 こくばん:黒板 つくえ:机 ほん:本 じ:字 え:絵 さくぶん:作文 はなし:話 うた:歌 てがみ:手紙 はがき:葉書 へんじ:返事 かず:数 かたち:形 まる:丸 くみ:組 たいそう:体操 ' +
 'あそび:遊び きょうそう:競争 たこ:凧 ふうせん:風船 すもう:相撲 ひるね:昼寝 ゆめ:夢 たなばた:七夕 ' +
 'うち:家 いえ:家 にわ:庭 やね:屋根 まち:町 むら:村 みち:道 はし:橋 ふみきり:踏切 びょういん:病院 いしゃ:医者 のりもの:乗り物 じどうしゃ:自動車 ふね:船 とけい:時計 ' +
 'うえ:上 した:下 なか:中 そと:外 まえ:前 うしろ:後ろ ひだり:左 みぎ:右 よこ:横 まんなか:真ん中 あいだ:間 まわり:周り むこう:向こう ' +
 'あさ:朝 ゆうがた:夕方 よる:夜 きのう:昨日 きょう:今日 いま:今 まいにち:毎日 まいあさ:毎朝 むかし:昔 じかん:時間 つぎ:次 はじめ:始め こんど:今度 ' +
 'いち:一 に:二 さん:三 よん:四 ご:五 ろく:六 なな:七 はち:八 きゅう:九 じゅう:十 ひとつ:一つ ふたつ:二つ みっつ:三つ ひとり:一人 ふたり:二人 いくつ:幾つ ' +
 'いる:居る ある:有る いう:言う くる:来る いく:行く なる:成る みる:見る かく:書く よむ:読む つくる:作る おもう:思う たべる:食べる のむ:飲む あそぶ:遊ぶ はしる:走る あるく:歩く とぶ:飛ぶ およぐ:泳ぐ わらう:笑う なく:泣く きく:聞く はなす:話す うたう:歌う ねる:寝る おきる:起きる ' +
 'でる:出る はいる:入る たつ:立つ もつ:持つ よぶ:呼ぶ つかう:使う とる:取る のる:乗る おりる:降りる はこぶ:運ぶ ひっぱる:引っ張る にげる:逃げる さがす:探す みつける:見つける ひろう:拾う みせる:見せる たすける:助ける あける:開ける かう:買う まつ:待つ ならぶ:並ぶ わかる:分かる かんがえる:考える わすれる:忘れる さく:咲く ' +
 'よい:良い わるい:悪い おおきい:大きい ちいさい:小さい ながい:長い たかい:高い ふとい:太い ほそい:細い まるい:丸い ひろい:広い ふかい:深い とおい:遠い おもい:重い はやい:早い つよい:強い あかるい:明るい あかい:赤い あおい:青い しろい:白い きいろい:黄色い ' +
 'うれしい:嬉しい たのしい:楽しい おもしろい:面白い さびしい:寂しい くやしい:悔しい こわい:怖い やさしい:優しい かわいい:可愛い おいしい:美味しい あまい:甘い つめたい:冷たい さむい:寒い あたたかい:暖かい ただしい:正しい すごい:凄い きれい:綺麗 じょうず:上手 しずか:静か げんき:元気 だいすき:大好き ふしぎ:不思議 ' +
 'なに:何 だれ:誰 たくさん:沢山 いっぱい:一杯 すこし:少し いちばん:一番 はじめて:初めて いろいろ:色々').split(' ').forEach(p => { const i = p.indexOf(':'); WRITTEN[p.slice(0, i)] = p.slice(i + 1); });
const clips = new Map();
const audioUrl = (p, w) => (p.kana || p.label !== 'ことば' || !WRITTEN[w[1]]) ? null : AUDIO_ROOT + encodeURIComponent(`${WRITTEN[w[1]]}【${w[1]}】.mp3`);
function probe(url, done){
  if (clips.has(url)) { const c = clips.get(url); if (c === 0) return; if (c.ready !== undefined) return done(c.ready ? c.a : null); c.wait.push(done); return; }
  const a = new Audio(), c = { a, wait:[done] }; clips.set(url, c);
  const end = ok => { if (c.ready !== undefined) return; c.ready = ok; c.wait.forEach(f => f(ok ? a : null)); c.wait = []; };
  a.preload = 'auto'; a.addEventListener('canplaythrough', () => end(true), { once:true }); a.addEventListener('loadeddata', () => end(true), { once:true }); a.addEventListener('error', () => end(false), { once:true });
  try { a.src = url; a.load(); } catch (_) { end(false); }
}
const srcOf = p => p.kana ? SOURCES.kana : p.grade ? SOURCES.kanji : p.label === 'かんじ' ? SOURCES.kanji1 : SOURCES.g1;
const options = cur => [...new Set(PK.list.map(p => p.group))].map(g => `<optgroup label="${escHTML(g)}">${PK.list.filter(p => p.group === g).map(p => `<option value="${p.id}"${p.id === cur ? ' selected' : ''}>${escHTML(p.jp)} — ${escHTML(p.en)} (${p.rows.length})</option>`).join('')}</optgroup>`).join('');
const jpCell = r => r[2] && r[2] !== r[1] ? `<ruby>${escHTML(r[1])}<rt>${escHTML(r[2])}</rt></ruby>` : escHTML(r[1]);

UI.mount = (el, kind) => {
  if (!el) return;
  const st = { id:(PR.settings().pack && PK.byId[PR.settings().pack]) ? PR.settings().pack : PK.list[0].id, i:0, shown:false, q:'', order:null };
  const pack = () => PK.byId[st.id], rows = () => { const r = pack().rows; return st.order ? st.order.map(k => r[k]) : r; };
  const study = kind === 'study';
  el.innerHTML = `<div class="card packs-card">
    <h3 class="rule-head"><span class="rule-head-jp jp" lang="ja">ことばパック</span><span class="eyebrow">${study ? 'Study kana, words and kanji' : 'Built-in packs: kana, Grade 1 words, kanji for grades 1–6'}</span></h3>
    <p class="small pk-intro">${study ? 'Pick a pack, look at each card, say it aloud, then check the answer. When you are ready, practice the same pack in the game.' : 'These lists are built in and ready to play. Your own lists are managed below.'}</p>
    <div class="pk-bar"><label class="pk-pick"><span>Pack</span><select class="pk-sel" aria-label="Word pack">${options(st.id)}</select></label>
      <button class="btn gold sm" type="button" data-pk="play">▶ ゲームでれんしゅう <small>Practice in the game</small></button></div>
    ${study ? `<div class="pk-flash"><div class="pk-count"></div><div class="pk-big jp" lang="ja"></div><div class="pk-audio"></div><div class="pk-ans"></div>
      <div class="pk-nav"><button class="btn secondary sm" type="button" data-pk="prev" aria-label="Previous card">‹</button><button class="btn sm" type="button" data-pk="show">こたえ <small>Show answer</small></button><button class="btn secondary sm" type="button" data-pk="next" aria-label="Next card">›</button><button class="btn secondary sm" type="button" data-pk="shuffle" title="Shuffle">⤮ Shuffle</button></div></div>` : ''}
    <details class="pk-list"${study ? '' : ' open'}><summary></summary>
      <input type="search" class="pk-search" placeholder="Search this pack" aria-label="Search this pack">
      <div class="tablewrap pk-wrap"><table class="pk-table"><thead><tr><th>#</th><th>日本語</th><th>よみ · Reading</th><th>English</th></tr></thead><tbody></tbody></table></div></details>
    <p class="small pk-src"></p></div>`;
  const card = () => { if (!study) return; const r = rows(), n = r.length; st.i = (st.i % n + n) % n; const w = r[st.i], kana = pack().kana;
    $('.pk-count', el).textContent = `${st.i+1} / ${n}`; $('.pk-big', el).textContent = w[1];
    const sp = $('.pk-audio', el), url = audioUrl(pack(), w); sp.innerHTML = ''; st.audio = null;   /* a speaker button only when a native recording really loads */
    if (url) probe(url, a => { if (a && rows()[st.i] === w) { st.audio = a; sp.innerHTML = '<button class="btn secondary sm pk-say" type="button" data-pk="say" aria-label="Play native audio">🔊 <small>native audio</small></button>'; } });
    $('.pk-ans', el).innerHTML = st.shown ? `${w[2] && w[2] !== w[1] ? `<div class="pk-read jp" lang="ja">${escHTML(w[2])}</div>` : ''}<div class="pk-en">${escHTML(w[0])}</div>` : '<div class="pk-hide">？</div>';
    $('[data-pk="show"]', el).innerHTML = st.shown ? 'つぎ <small>Next card</small>' : 'こたえ <small>Show answer</small>'; };
  const table = () => { const p = pack(), q = st.q.trim().toLowerCase(), all = p.rows.map((r, i) => [r, i]).filter(([r]) => !q || r.join(' ').toLowerCase().includes(q));
    $('summary', el).textContent = `All ${p.rows.length} ${p.kana ? 'characters' : 'words'} in this pack`;
    $('tbody', el).innerHTML = all.map(([r, i]) => `<tr><td>${i+1}</td><td class="jp" lang="ja">${jpCell(r)}</td><td class="jp" lang="ja">${p.kana ? '—' : escHTML(r[2] || r[1])}</td><td>${escHTML(r[0])}</td></tr>`).join('') || '<tr><td colspan="4">No matches.</td></tr>';
    $('.pk-src', el).textContent = srcOf(p); };
  const all = () => { card(); table(); };
  $('.pk-sel', el).onchange = e => { st.id = e.target.value; st.i = 0; st.shown = false; st.order = null; st.q = ''; $('.pk-search', el).value = ''; all(); };
  $('.pk-search', el).oninput = e => { st.q = e.target.value; table(); };
  el.onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; const a = b.dataset.pk;
    if (a === 'play') { const p = pack(); PR.setSetting('wordsrc', 'pack'); PR.setSetting('pack', p.id); if (p.mode) PR.setSetting('mode', p.mode); const t = $('.tab[data-view="game"]'); if (t) t.click(); JV.toast(`<b>${escHTML(p.jp)}</b> is ready — press はじめる · Start.`); return; }
    if (a === 'say') { if (st.audio) { try { st.audio.currentTime = 0; st.audio.play(); } catch (_) {} } return; }
    if (a === 'show') { if (st.shown) { st.i++; st.shown = false; } else st.shown = true; }
    else if (a === 'next') { st.i++; st.shown = false; } else if (a === 'prev') { st.i--; st.shown = false; }
    else if (a === 'shuffle') { const n = pack().rows.length; st.order = Array.from({ length:n }, (_, k) => k); for (let k=n-1;k>0;k--){ const j = Math.floor(Math.random()*(k+1)); [st.order[k], st.order[j]] = [st.order[j], st.order[k]]; } st.i = 0; st.shown = false; }
    card(); };
  all();
};
})();
