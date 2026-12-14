/* ことばの旅人 — core: namespace, storage, event bus, verb data, Japanese helpers.
   Everything hangs off the single global `JV`. Classic scripts (no modules) so the
   game also runs when index.html is opened straight from disk. */
(function(){
'use strict';
const JV = window.JV = window.JV || {};

/* ---------- tiny DOM + utility helpers ---------- */
JV.$  = (s, r=document) => r.querySelector(s);
JV.$$ = (s, r=document) => [...r.querySelectorAll(s)];
JV.el = (tag, attrs={}, html) => {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'style') e.style.cssText = attrs[k];
    else if (k.startsWith('on') && typeof attrs[k] === 'function') e.addEventListener(k.slice(2), attrs[k]);
    else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
  }
  if (html != null) e.innerHTML = html;
  return e;
};
JV.rand = arr => arr[Math.floor(Math.random()*arr.length)];
JV.randInt = (min,max) => min + Math.floor(Math.random()*(max-min+1));
JV.clamp = (v,a,b) => Math.max(a, Math.min(b, v));
JV.lerp = (a,b,t) => a + (b-a)*t;
JV.fmt = n => Math.round(n).toLocaleString('en-US');
JV.escHTML = s => String(s ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

/* ---------- safe localStorage ---------- */
JV.store = {
  get(key, fallback=null){ try{ const v=localStorage.getItem(key); return v===null?fallback:v; }catch(_){ return fallback; } },
  set(key, value){ try{ localStorage.setItem(key, String(value)); return true; }catch(_){ return false; } },
  remove(key){ try{ localStorage.removeItem(key); return true; }catch(_){ return false; } },
  getJSON(key, fallback){ try{ const v=localStorage.getItem(key); return v===null?fallback:(JSON.parse(v) ?? fallback); }catch(_){ return fallback; } },
  setJSON(key, value){ try{ localStorage.setItem(key, JSON.stringify(value)); return true; }catch(_){ return false; } }
};

/* ---------- event bus ---------- */
const listeners = {};
JV.bus = {
  on(evt, fn){ (listeners[evt] = listeners[evt] || []).push(fn); return () => JV.bus.off(evt, fn); },
  off(evt, fn){ const l=listeners[evt]; if(!l) return; const i=l.indexOf(fn); if(i>=0) l.splice(i,1); },
  emit(evt, data){ (listeners[evt]||[]).slice().forEach(fn => { try{ fn(data); }catch(err){ console.error('[bus]', evt, err); } }); }
};

/* ---------- verb data: the "Basic 58 Verbs" sheet ---------- */
const V = (kana,kanji,meaning,masu,te,g) => ({kana,kanji,meaning,masu,te,g});
JV.ORIGINAL_VERBS = Object.freeze([
  V("あう","会う","to meet","あいます","あって","1"),
  V("わらう","笑う","to smile, laugh","わらいます","わらって","1"),
  V("いう","言う","to say","いいます","いって","1"),
  V("おもう","思う","to think","おもいます","おもって","1"),
  V("もらう","","to receive","もらいます","もらって","1"),
  V("まつ","待つ","to wait","まちます","まって","1"),
  V("もつ","持つ","to hold","もちます","もって","1"),
  V("たつ","立つ","to stand","たちます","たって","1"),
  V("ある","","to exist (inanimate)","あります","あって","1"),
  V("とる","取る","to take","とります","とって","1"),
  V("のる","乗る","to ride a vehicle","のります","のって","1"),
  V("のぼる","登る","to climb","のぼります","のぼって","1"),
  V("とまる","止まる","to stop","とまります","とまって","1"),
  V("かかる","","to take time / cost","かかります","かかって","1"),
  V("おわる","終わる","to end","おわります","おわって","1"),
  V("きる","切る","to cut","きります","きって","1"),
  V("はしる","走る","to run","はしります","はしって","1"),
  V("はいる","入る","to enter","はいります","はいって","1"),
  V("かえる","帰る","to return","かえります","かえって","1"),
  V("のむ","飲む","to drink","のみます","のんで","1"),
  V("よむ","読む","to read","よみます","よんで","1"),
  V("すむ","住む","to live","すみます","すんで","1"),
  V("あそぶ","遊ぶ","to play","あそびます","あそんで","1"),
  V("しぬ","死ぬ","to die","しにます","しんで","1"),
  V("きく","聞く","to listen","ききます","きいて","1"),
  V("かく","書く","to write","かきます","かいて","1"),
  V("あるく","歩く","to walk","あるきます","あるいて","1"),
  V("なく","泣く","to cry","なきます","ないて","1"),
  V("およぐ","泳ぐ","to swim","およぎます","およいで","1"),
  V("いそぐ","急ぐ","to hurry","いそぎます","いそいで","1"),
  V("いく","行く","to go","いきます","いって","1"),
  V("はなす","話す","to speak","はなします","はなして","1"),
  V("かす","貸す","to lend","かします","かして","1"),

  V("たべる","食べる","to eat","たべます","たべて","2"),
  V("ねる","寝る","to sleep","ねます","ねて","2"),
  V("はじめる","始める","to start","はじめます","はじめて","2"),
  V("つづける","続ける","to continue","つづけます","つづけて","2"),
  V("でる","出る","to leave","でます","でて","2"),
  V("わすれる","忘れる","to forget","わすれます","わすれて","2"),
  V("あげる","","to give","あげます","あげて","2"),
  V("くれる","","to give (to me/us)","くれます","くれて","2"),
  V("おぼえる","覚える","to memorize","おぼえます","おぼえて","2"),
  V("あきらめる","","to give up","あきらめます","あきらめて","2"),
  V("おくれる","遅れる","to be late","おくれます","おくれて","2"),
  V("あける","開ける","to open","あけます","あけて","2"),
  V("しめる","閉める","to close","しめます","しめて","2"),
  V("すてる","捨てる","to throw away","すてます","すてて","2"),
  V("たすける","助ける","to help","たすけます","たすけて","2"),
  V("かける","","to wear glasses","かけます","かけて","2"),
  V("みる","見る","to see","みます","みて","2"),
  V("きる","着る","to wear","きます","きて","2"),
  V("おきる","起きる","to wake up","おきます","おきて","2"),
  V("いる","","to be (animate)","います","いて","2"),
  V("おりる","降りる","to go down / get off","おります","おりて","2"),
  V("かりる","借りる","to borrow / rent","かります","かりて","2"),

  V("する","","to do","します","して","irr"),
  V("べんきょうする","勉強する","to study","べんきょうします","べんきょうして","irr"),
  V("くる","来る","to come","きます","きて","irr")
].map(Object.freeze));
/* Live, editable copy (the Vocabulary tab may edit / restore it). Always mutate in place. */
JV.VERBS = JV.ORIGINAL_VERBS.map(v => ({...v}));

/* ---------- the ten places of the journey ---------- */
JV.LEVELS = [null,
  {name:"温泉", reading:"おんせん", en:"Hot Spring", def:"A Japanese hot spring or hot-spring bath.", img:"assets/scenes/level-scene-01.webp"},
  {name:"国立大学通り", reading:"くにたちだいがくどおり", en:"Kunitachi University Avenue", def:"University Avenue in Kunitachi, Tokyo.", img:"assets/scenes/level-scene-02.webp"},
  {name:"嵐山竹林", reading:"あらしやまちくりん", en:"Arashiyama Bamboo Grove", def:"The Arashiyama Bamboo Grove in Kyoto.", img:"assets/scenes/level-scene-03.webp"},
  {name:"北海道花畑", reading:"ほっかいどうはなばたけ", en:"Hokkaido Flower Fields", def:"Flower fields in Hokkaido.", img:"assets/scenes/level-scene-04.webp"},
  {name:"新幹線", reading:"しんかんせん", en:"Shinkansen", def:"Japan's high-speed bullet train.", img:"assets/scenes/level-scene-05.webp"},
  {name:"沖縄", reading:"おきなわ", en:"Okinawa", def:"Okinawa, Japan's southern island prefecture.", img:"assets/scenes/level-scene-06.webp"},
  {name:"琵琶湖", reading:"びわこ", en:"Lake Biwa", def:"Lake Biwa, Japan's largest freshwater lake.", img:"assets/scenes/level-scene-07.webp"},
  {name:"桜夜景", reading:"さくらやけい", en:"Sakura Night View", def:"A cherry-blossom night view.", img:"assets/scenes/level-scene-08.webp"},
  {name:"横浜赤レンガ倉庫", reading:"よこはまあかれんがそうこ", en:"Yokohama Red Brick Warehouse", def:"Yokohama Red Brick Warehouse.", img:"assets/scenes/level-scene-09.webp"},
  {name:"ラーメン屋", reading:"らーめんや", en:"Ramen Shop", def:"A ramen shop.", img:"assets/scenes/level-scene-10.webp"},
  /* six more painted places */
  {name:"屋久島", reading:"やくしま", en:"Yakushima", def:"A southern island of ancient, moss-covered cedar forest.", img:"assets/scenes/level-scene-11.webp", bottom:18, amb:{type:"leaves", cols:["#9fce62","#c9e89a","#6f9f3e"], rate:0.5}},
  {name:"伊根の舟屋", reading:"いねのふなや", en:"Ine Boathouses", def:"A fishing village in Kyoto Prefecture where the houses sit right on the water.", img:"assets/scenes/level-scene-12.webp", bottom:18, amb:{type:"glint"}},
  {name:"伏見稲荷", reading:"ふしみいなり", en:"Fushimi Inari Shrine", def:"A Kyoto shrine famous for its thousands of red torii gates.", img:"assets/scenes/level-scene-13.webp", bottom:18, amb:{type:"leaves", cols:["#9fce62","#d8e78b","#6cbf4b"], rate:0.45}},
  {name:"高千穂峡", reading:"たかちほきょう", en:"Takachiho Gorge", def:"A narrow gorge in Miyazaki with sheer cliffs and a famous waterfall.", img:"assets/scenes/level-scene-14.webp", bottom:18, amb:{type:"motes"}},
  {name:"鳥取砂丘", reading:"とっとりさきゅう", en:"Tottori Sand Dunes", def:"Japan's largest sand dunes, beside the Sea of Japan.", img:"assets/scenes/level-scene-15.webp", bottom:18, amb:{type:"motes"}},
  {name:"白川郷", reading:"しらかわごう", en:"Shirakawa-go", def:"A mountain village of steep thatched farmhouses, deep in snow each winter.", img:"assets/scenes/level-scene-16.webp", bottom:18, amb:{type:"snow"}},
  {name:"奥入瀬渓流", reading:"おいらせけいりゅう", en:"Oirase Stream", def:"A mountain stream in Aomori, famous for its waterfalls and autumn leaves.", img:"assets/scenes/level-scene-17.webp", bottom:18, amb:{type:"leaves", cols:["#ee5a2e","#f79a3a","#ffd27a","#c93a2a"], rate:0.3}},
  {name:"姫路城", reading:"ひめじじょう", en:"Himeji Castle", def:"Japan's great white castle, also called the White Heron.", img:"assets/scenes/level-scene-18.webp", bottom:18, amb:{type:"petals", cols:["#ffd6e2","#f7a9c0","#ffc0d0","#ffffff"], rate:0.16}},
  {name:"倉敷美観地区", reading:"くらしきびかんちく", en:"Kurashiki Canal District", def:"An old merchant quarter in Okayama with white-walled storehouses and a willow-lined canal.", img:"assets/scenes/level-scene-19.webp", bottom:18, amb:{type:"glint"}},
  {name:"宮島", reading:"みやじま", en:"Miyajima", def:"An island near Hiroshima, known for the great torii gate that stands in the sea.", img:"assets/scenes/level-scene-20.webp", bottom:18, amb:{type:"leaves", cols:["#ee5a2e","#f79a3a","#ffd27a"], rate:0.6}}
];
[78,18,18,55,46,18,48,98,18,18].forEach((b, i) => { JV.LEVELS[i+1].bottom = b; });
JV.LEVELS.forEach(l => { if (l && l.proc) l.bottom = 62; });

/* ---------- language helpers (ported from the original game) ---------- */
const L = JV.lang = {};
L.normalize = s => String(s||"").normalize("NFKC").trim().replace(/\s+/g,"").replace(/[。．.、,]/g,"").toLowerCase();
L.gName  = g => g==="1" ? "Godan" : g==="2" ? "Ichidan" : g==="irr" ? "Irregular" : "Custom";
L.gClass = g => g==="1" ? "g1" : g==="2" ? "g2" : "irr";
L.formLabel = field => field==="dict" ? "dictionary form" : field==="masu" ? "ます-form" : "て-form";

const DIGRAPHS = {
  "きゃ":"kya","きゅ":"kyu","きょ":"kyo","しゃ":"sha","しゅ":"shu","しょ":"sho",
  "ちゃ":"cha","ちゅ":"chu","ちょ":"cho","にゃ":"nya","にゅ":"nyu","にょ":"nyo",
  "ひゃ":"hya","ひゅ":"hyu","ひょ":"hyo","みゃ":"mya","みゅ":"myu","みょ":"myo",
  "りゃ":"rya","りゅ":"ryu","りょ":"ryo","ぎゃ":"gya","ぎゅ":"gyu","ぎょ":"gyo",
  "じゃ":"ja","じゅ":"ju","じょ":"jo","びゃ":"bya","びゅ":"byu","びょ":"byo",
  "ぴゃ":"pya","ぴゅ":"pyu","ぴょ":"pyo"
};
const KANA = {
  "あ":"a","い":"i","う":"u","え":"e","お":"o","か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko",
  "が":"ga","ぎ":"gi","ぐ":"gu","げ":"ge","ご":"go","さ":"sa","し":"shi","す":"su","せ":"se","そ":"so",
  "ざ":"za","じ":"ji","ず":"zu","ぜ":"ze","ぞ":"zo","た":"ta","ち":"chi","つ":"tsu","て":"te","と":"to",
  "だ":"da","ぢ":"ji","づ":"zu","で":"de","ど":"do","な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no",
  "は":"ha","ひ":"hi","ふ":"fu","へ":"he","ほ":"ho","ば":"ba","び":"bi","ぶ":"bu","べ":"be","ぼ":"bo",
  "ぱ":"pa","ぴ":"pi","ぷ":"pu","ぺ":"pe","ぽ":"po","ま":"ma","み":"mi","む":"mu","め":"me","も":"mo",
  "や":"ya","ゆ":"yu","よ":"yo","ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro",
  "わ":"wa","を":"o","ん":"n","ゔ":"vu"
};
L.kataToHira = s => String(s||"").replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0)-0x60));
L.kanaToRomaji = kana => {
  let out="";
  for(let i=0;i<kana.length;i++){
    const ch=kana[i];
    if(ch==="っ"){
      const pair=kana.slice(i+1,i+3), next=DIGRAPHS[pair]||KANA[kana[i+1]]||"";
      if(next) out+=next[0];
      continue;
    }
    const pair=kana.slice(i,i+2);
    if(DIGRAPHS[pair]){ out+=DIGRAPHS[pair]; i++; continue; }
    out+=KANA[ch]||ch;
  }
  return out;
};
L.normalizeRomaji = s => String(s||"").trim().toLowerCase()
  .replace(/[ā]/g,"aa").replace(/[ī]/g,"ii").replace(/[ū]/g,"uu").replace(/[ē]/g,"ee").replace(/[ō]/g,"ou")
  .replace(/[^a-z]/g,"");
L.romajiAliases = kana => {
  const base=L.kanaToRomaji(kana), aliases=new Set([base]);
  aliases.add(base.replace(/shi/g,"si").replace(/chi/g,"ti").replace(/tsu/g,"tu").replace(/ji/g,"zi").replace(/fu/g,"hu"));
  aliases.add(base.replace(/ou/g,"o").replace(/uu/g,"u"));
  return [...aliases].map(L.normalizeRomaji);
};
L.isRomajiEntry = input => /^[A-Za-zāīūēō'’\-\s]+$/.test(String(input||"").trim());

L.mixedForm = (v, field) => {
  if(!v.kanji) return v[field];
  if(field==="dict") return v.kanji;
  if(v.custom) return v.kanji;
  if(v.g==="1"){
    const stem=v.kanji.slice(0,-1), last=v.kana.slice(-1);
    if(field==="masu"){
      const map={う:"います",つ:"ちます",る:"ります",む:"みます",ぶ:"びます",ぬ:"にます",く:"きます",ぐ:"ぎます",す:"します"};
      return stem+(map[last]||v.masu);
    }
    if(field==="te"){
      if(v.kana==="いく") return stem+"って";
      const map={う:"って",つ:"って",る:"って",む:"んで",ぶ:"んで",ぬ:"んで",く:"いて",ぐ:"いで",す:"して"};
      return stem+(map[last]||v.te);
    }
  }
  if(v.g==="2"){ const stem=v.kanji.slice(0,-1); return field==="masu" ? stem+"ます" : stem+"て"; }
  if(v.kana==="べんきょうする") return field==="masu" ? "勉強します" : "勉強して";
  if(v.kana==="くる") return field==="masu" ? "来ます" : "来て";
  return v[field];
};
L.rubyForSurface = (surface, kanaReading) => {
  if(!surface) return "";
  const m=String(surface).match(/^([々〇〆ヶ一-龯]+)(.*)$/);
  if(!m) return JV.escHTML(surface);
  const [,base,suffix]=m;
  let reading=String(kanaReading||"");
  if(suffix && reading.endsWith(suffix)) reading=reading.slice(0,-suffix.length);
  if(!reading) return JV.escHTML(surface);
  return `<ruby>${JV.escHTML(base)}<rt>${JV.escHTML(reading)}</rt></ruby>${JV.escHTML(suffix)}`;
};
L.verbFormHTML = (v, field="dict") => {
  const surface = field==="dict" ? (v.kanji||v.kana) : L.mixedForm(v,field);
  const kana = field==="dict" ? v.kana : v[field];
  return L.rubyForSurface(surface,kana);
};
L.dictHTML = v => L.verbFormHTML(v,"dict");
L.displayAnswerHTML = (v, field) => {
  if(field==="dict") return L.verbFormHTML(v,"dict");
  const mixed=L.mixedForm(v,field);
  return mixed!==v[field] ? L.verbFormHTML(v,field) : JV.escHTML(v[field]);
};
L.displayAnswer = (v, field) => {
  if(field==="dict") return v.kanji ? `${v.kanji}（${v.kana}）` : v.kana;
  const mixed=L.mixedForm(v,field);
  return mixed!==v[field] ? `${mixed}（${v[field]}）` : v[field];
};
L.stripRubyHTML = html => String(html).replace(/<rt>[\s\S]*?<\/rt>/g,"").replace(/<\/?ruby>/g,"");

/* answer checking */
L.accepted = (v, field) => {
  let a = field==="dict" ? [v.kana] : [v[field]];
  if(v.kanji) a.push(field==="dict" ? v.kanji : L.mixedForm(v,field));
  if(v._jp) a.push(v._jp);
  return [...new Set(a.map(L.normalize))];
};
L.isCorrect = (input, v, field) => { const n = L.normalize(input), acc = L.accepted(v,field); return acc.includes(n) || (!v.noRomaji && acc.map(a => L.kataToHira(a)).includes(L.kataToHira(n))); };
L.isRomajiCorrect = (input, v, field) => {
  if(!L.isRomajiEntry(input)) return false;
  const target=L.normalizeRomaji(input);
  if(v && v.custom){
    const reading=String(v._reading||"").trim(), jp=String(v._jp||"").trim();
    if(reading){
      if(/[A-Za-zāīūēōĀĪŪĒŌ]/.test(reading) && L.normalizeRomaji(reading)===target) return true;
      if(L.romajiAliases(L.kataToHira(reading)).includes(target)) return true;
    }
    if(jp && /^[぀-ヿー\s]+$/.test(jp) && L.romajiAliases(L.kataToHira(jp)).includes(target)) return true;
  }
  const kana = field==="dict" ? v.kana : v[field];
  return L.romajiAliases(L.kataToHira(kana)).includes(target);
};
L.normalizeEnglish = s => String(s||"").toLowerCase().trim().replace(/^to\s+/,"").replace(/[“”"'().,!?]/g,"").replace(/\s*\/\s*/g," ").replace(/\s+/g," ").trim();
L.englishAccepted = v => {
  const raw=String(v.meaning||"").toLowerCase();
  const out=new Set([raw, raw.replace(/^to\s+/,"")]);
  raw.replace(/[()]/g,",").split(/\s*\/\s*|\s*,\s*/).forEach(part => { const p=part.trim(); if(!p) return; out.add(p); out.add(p.replace(/^to\s+/,"")); });
  const norm=new Set([...out].map(L.normalizeEnglish).filter(Boolean));
  String(v.meaning||"").split(/\s*\/\s*/).forEach(part => { const n=L.normalizeEnglish(part); if(n) norm.add(n); });
  const jp=String(v._jp||v.kanji||v.kana||"");
  if(jp.includes("おしぼり") || L.normalizeEnglish(raw)==="wet hand towel") norm.add("hand towel");
  return [...norm];
};
L.isEnglishCorrect = (input, v) => L.englishAccepted(v).includes(L.normalizeEnglish(input));

/* Stable key for a verb form — used by the mastery system. */
L.verbKey = v => `${v.kana}|${v.kanji||""}`;

/* Small helper for bilingual UI labels: Japanese with furigana + small English gloss. */
JV.ruby = (base, reading) => `<ruby>${JV.escHTML(base)}<rt>${JV.escHTML(reading)}</rt></ruby>`;
})();
