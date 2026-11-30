/* ことばの旅人 — built-in word packs for beginners and first graders.
   Kana packs: read the character and type its sound (or the other way round).
   Grade 1 packs: the 80 kanji taught in the first year of Japanese elementary school
   (the official 学年別漢字配当表 list), plus first-grade textbook vocabulary by theme, drawn from
   the NINJAL Textbook Vocabulary List (CC BY 4.0).
   To add a pack: JV.packs.add({ id, group, jp, en, label, rows:[[English, Japanese, reading?], …] }). */
(function(){
'use strict';
const JV = window.JV, PK = JV.packs = { list: [], byId: {} };
PK.add = p => { PK.list.push(p); PK.byId[p.id] = p; return p; };
/* pack rows → the verb-like objects the game uses */
PK.entries = p => p.rows.map(([en, jp, reading, alt], i) => ({
  kana: reading || jp, kanji: reading && reading !== jp ? jp : '', meaning: en, masu: reading || jp, te: reading || jp,
  g: 'custom', custom: true, _id: p.id + i, _jp: alt || JV.lang.kataToHira(jp), _reading: reading || '', noRomaji: !!p.kana }));

/* ---------- kana ---------- */
const BASE = [['あ','a'],['い','i'],['う','u'],['え','e'],['お','o'],['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko'],
  ['さ','sa'],['し','shi / si'],['す','su'],['せ','se'],['そ','so'],['た','ta'],['ち','chi / ti'],['つ','tsu / tu'],['て','te'],['と','to'],
  ['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no'],['は','ha'],['ひ','hi'],['ふ','fu / hu'],['へ','he'],['ほ','ho'],
  ['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo'],['や','ya'],['ゆ','yu'],['よ','yo'],
  ['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro'],['わ','wa'],['を','o / wo'],['ん','n / nn']];
const VOICED = [['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go'],['ざ','za'],['じ','ji / zi'],['ず','zu'],['ぜ','ze'],['ぞ','zo'],
  ['だ','da'],['ぢ','ji / di'],['づ','zu / du'],['で','de'],['ど','do'],['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo'],
  ['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po']];
const kata = s => s.replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 0x60));
const hira = set => set.map(([k, r]) => [r, k]);
const kat = set => set.map(([k, r]) => [r, kata(k), '', k]);          // typing the hiragana is also accepted
PK.add({ id:'hira46', group:'かな Kana', jp:'ひらがな 46', en:'Hiragana — the basic 46', label:'ひらがな', kana:true, mode:'meaning', rows:hira(BASE) });
PK.add({ id:'hiraAll', group:'かな Kana', jp:'ひらがな ぜんぶ', en:'Hiragana — all 71, with ゛ and ゜', label:'ひらがな', kana:true, mode:'meaning', rows:hira(BASE.concat(VOICED)) });
PK.add({ id:'kata46', group:'かな Kana', jp:'カタカナ 46', en:'Katakana — the basic 46', label:'カタカナ', kana:true, mode:'meaning', rows:kat(BASE) });
PK.add({ id:'kataAll', group:'かな Kana', jp:'カタカナ ぜんぶ', en:'Katakana — all 71, with ゛ and ゜', label:'カタカナ', kana:true, mode:'meaning', rows:kat(BASE.concat(VOICED)) });

/* ---------- grade 1 kanji (all 80), each as a word a first grader meets ---------- */
const K1 = [['one','一','いち'],['two','二','に'],['three','三','さん'],['four','四','よん'],['five','五','ご'],['six','六','ろく'],['seven','七','なな'],['eight','八','はち'],['nine','九','きゅう'],['ten','十','じゅう'],
  ['hundred','百','ひゃく'],['thousand','千','せん'],['yen / circle','円','えん'],['year','年','とし'],['sun / day','日','ひ'],['moon / month','月','つき'],['fire','火','ひ'],['water','水','みず'],['tree','木','き'],['gold / money','金','かね'],
  ['soil / earth','土','つち'],['mountain','山','やま'],['river','川','かわ'],['rice field','田','た'],['forest','森','もり'],['woods / grove','林','はやし'],['bamboo','竹','たけ'],['grass','草','くさ'],['flower','花','はな'],['stone','石','いし'],
  ['sky','空','そら'],['rain','雨','あめ'],['heaven / sky','天','てん'],['evening','夕','ゆう'],['spirit / air','気','き'],['sound','音','おと'],['person','人','ひと'],['child','子','こ'],['woman','女','おんな'],['man','男','おとこ'],
  ['king','王','おう'],['eye','目','め'],['ear','耳','みみ'],['mouth','口','くち'],['hand','手','て'],['foot / leg','足','あし'],['power / strength','力','ちから'],['name','名','な'],['dog','犬','いぬ'],['insect / bug','虫','むし'],
  ['shellfish / shell','貝','かい'],['thread','糸','いと'],['ball / jewel','玉','たま'],['car','車','くるま'],['book','本','ほん'],['letter / character','字','じ'],['sentence / writing','文','ぶん'],['school','学校','がっこう'],['teacher','先生','せんせい'],['town','町','まち'],
  ['village','村','むら'],['up / above','上','うえ'],['down / below','下','した'],['left','左','ひだり'],['right','右','みぎ'],['middle / inside','中','なか'],['big','大きい','おおきい'],['small','小さい','ちいさい'],['white','白','しろ'],['red','赤','あか'],
  ['blue','青','あお'],['early','早い','はやい'],['correct','正しい','ただしい'],['to rest','休む','やすむ'],['to see','見る','みる'],['to go out','出る','でる'],['to enter','入る','はいる'],['to stand','立つ','たつ'],['to live','生きる','いきる'],['to learn','学ぶ','まなぶ']];
PK.add({ id:'kanji1a', group:'一年生 Grade 1', jp:'一年生のかんじ ①', en:'Grade 1 kanji — numbers, days, nature (1–40)', label:'かんじ', rows:K1.slice(0, 40) });
PK.add({ id:'kanji1b', group:'一年生 Grade 1', jp:'一年生のかんじ ②', en:'Grade 1 kanji — people, school, words (41–80)', label:'かんじ', rows:K1.slice(40) });
PK.add({ id:'kanji1', group:'一年生 Grade 1', jp:'一年生のかんじ ぜんぶ', en:'Grade 1 kanji — all 80', label:'かんじ', rows:K1 });

/* ---------- grade 1 words, by theme ----------
   Every word below is a headword of the NINJAL "Textbook Vocabulary List" (教科書語彙) — Shimamura Naomi,
   「小学校低学年用国語教科書の用語」, 国立国語研究所報告74 (1983), https://doi.org/10.15084/00001080, published as
   data by the National Institute for Japanese Language and Linguistics under CC BY 4.0
   (https://mmsrv.ninjal.ac.jp/bev/). Words were chosen from those that appear in the first-grade volumes of the
   Japanese-language textbooks it counts; grouping by theme and the English meanings were added for this game. */
const W = (id, jp, en, rows) => PK.add({ id, group:'一年生 Grade 1', jp, en, label:'ことば', rows });
W('g1people', 'ひと・かぞく', 'Grade 1 words — people and family', [['everyone','みんな'],['teacher','せんせい'],['person','ひと'],['child','こども'],['friend','ともだち'],['mother','おかあさん'],['father','おとうさん'],['older brother','おにいさん'],['younger sister','いもうと'],['grandfather','おじいさん'],['grandmother','おばあさん'],['uncle','おじさん'],['grandchild','まご'],['baby','あかちゃん'],['boy','おとこのこ'],['girl','おんなのこ'],['companion / mate','なかま'],['name','なまえ'],['I (boy) / me','ぼく'],['I / me','わたし'],['you','あなた']]);
W('g1animals', 'いきもの', 'Grade 1 words — animals', [['animal','どうぶつ'],['dog','いぬ'],['cat','ねこ'],['bird','とり'],['little bird','ことり'],['sparrow','すずめ'],['pigeon / dove','はと'],['crane','つる'],['chick','ひよこ'],['rabbit','うさぎ'],['mouse','ねずみ'],['squirrel','りす'],['raccoon dog / tanuki','たぬき'],['fox','きつね'],['bear','くま'],['monkey','さる'],['cow','うし'],['horse','うま'],['elephant','ぞう'],['giraffe','きりん'],['penguin','ペンギン'],['turtle','かめ'],['frog','かえる'],['fish','さかな'],['insect / bug','むし'],['ant','あり'],['honeybee','みつばち']]);
W('g1nature', 'しぜん・てんき', 'Grade 1 words — nature and weather', [['sky','そら'],['mountain','やま'],['sea / ocean','うみ'],['river','かわ'],['pond','いけ'],['forest','もり'],['woods / grove','はやし'],['field / meadow','のはら'],['soil / earth','つち'],['stone','いし'],['rock','いわ'],['water','みず'],['rain','あめ'],['wind','かぜ'],['snow','ゆき'],['star','ほし'],['thunder','かみなり'],['sunset glow / sunset','ゆうやけ'],['spring','はる'],['autumn / fall','あき'],['winter','ふゆ']]);
W('g1plants', 'くさばな', 'Grade 1 words — plants', [['flower','はな'],['tree','き'],['grass','くさ'],['seed','たね'],['stem','くき'],['branch','えだ'],['root','ねっこ'],['tree leaf / leaf','きのは'],['nut / berry','きのみ'],['sunflower','ひまわり'],['morning glory','あさがお'],['azalea','つつじ'],['bamboo','たけ'],['turnip','かぶ'],['rice paddy / rice field','たんぼ']]);
W('g1body', 'からだ', 'Grade 1 words — body', [['body','からだ'],['head','あたま'],['face','かお'],['eye','め'],['ear','みみ'],['mouth','くち'],['tooth','は'],['cavity / bad tooth','むしば'],['neck','くび'],['hand','て'],['finger','ゆび'],['stomach / belly','おなか'],['back','せなか'],['foot / leg','あし'],['voice','こえ'],['strength / power','ちから'],['tail','しっぽ'],['wing / feather','はね'],['whiskers / beard','ひげ']]);
W('g1school', 'がっこう', 'Grade 1 words — school', [['school','がっこう'],['classroom','きょうしつ'],['blackboard','こくばん'],['desk','つくえ'],['book','ほん'],['letter / character','じ'],['picture','え'],['composition / essay','さくぶん'],['story / talk','はなし'],['song','うた'],['letter (mail)','てがみ'],['postcard','はがき'],['colored paper','いろがみ'],['reply / answer','へんじ'],['number','かず'],['shape','かたち'],['circle','まる'],['chime / bell','チャイム'],['class / group','くみ'],['pool','プール'],['exercises / gymnastics','たいそう']]);
W('g1play', 'あそび', 'Grade 1 words — play', [['play / game','あそび'],['jump rope','なわとび'],['hide-and-seek','かくれんぼ'],['footrace / race','かけっこ'],['race / competition','きょうそう'],['swing','ブランコ'],['kite','たこ'],['kite flying','たこあげ'],['balloon','ふうせん'],['snowman','ゆきだるま'],['sumo','すもう'],['dance','ダンス'],['handstand','さかだち'],['nap','ひるね'],['dream','ゆめ'],['Star Festival / Tanabata','たなばた']]);
W('g1town', 'まち・のりもの', 'Grade 1 words — town and vehicles', [['home','うち'],['house','いえ'],['garden / yard','にわ'],['roof','やね'],['hedge / fence','かきね'],['town','まち'],['village','むら'],['road / path','みち'],['bridge','はし'],['railroad crossing','ふみきり'],['hospital','びょういん'],['doctor','いしゃ'],['vehicle','のりもの'],['car','じどうしゃ'],['truck','トラック'],['fire engine / fire truck','ポンプしゃ'],['boat / ship','ふね'],['clock / watch','とけい'],['cup / glass','コップ']]);
W('g1where', 'どこ？', 'Grade 1 words — where things are', [['up / above / top','うえ'],['down / below / under','した'],['inside / middle','なか'],['outside','そと'],['front / before','まえ'],['behind / back','うしろ'],['left','ひだり'],['right','みぎ'],['side / beside','よこ'],['center / middle','まんなか'],['between','あいだ'],['around / surroundings','まわり'],['over there / other side','むこう'],['here','ここ'],['there','そこ'],['where','どこ']]);
W('g1time', 'とき', 'Grade 1 words — time', [['morning','あさ'],['evening','ゆうがた'],['night','よる'],['yesterday','きのう'],['today','きょう'],['now','いま'],['every day','まいにち'],['every morning','まいあさ'],['long ago / old days','むかし'],['time / hour','じかん'],['next','つぎ'],['beginning / start','はじめ'],['next time / this time','こんど'],['getting up early / early rising','はやおき']]);
W('g1numbers', 'かず', 'Grade 1 words — numbers', [['one / 1','いち'],['two / 2','に'],['three / 3','さん'],['four / 4','よん'],['five / 5','ご'],['six / 6','ろく'],['seven / 7','なな'],['eight / 8','はち'],['nine / 9','きゅう'],['ten / 10','じゅう'],['one thing','ひとつ'],['two things','ふたつ'],['three things','みっつ'],['one person / alone','ひとり'],['two people','ふたり'],['how many / how old','いくつ']]);
W('g1verbs1', 'うごき ①', 'Grade 1 words — action words 1', [['to be (people and animals)','いる'],['to be (things) / to have','ある'],['to do','する'],['to say','いう'],['to come','くる'],['to go','いく'],['to become','なる'],['to see / look / watch','みる'],['to write / draw','かく'],['to read','よむ'],['to make','つくる'],['to think / feel','おもう'],['to eat','たべる'],['to drink','のむ'],['to play','あそぶ'],['to run','はしる'],['to walk','あるく'],['to fly / jump','とぶ'],['to swim','およぐ'],['to laugh / smile','わらう'],['to cry','なく'],['to listen / hear / ask','きく'],['to talk / speak','はなす'],['to sing','うたう'],['to sleep / go to bed','ねる'],['to get up / wake up','おきる']]);
W('g1verbs2', 'うごき ②', 'Grade 1 words — action words 2', [['to go home / return','かえる'],['to go out / leave','でる'],['to enter / go in','はいる'],['to stand','たつ'],['to hold / carry','もつ'],['to call','よぶ'],['to use','つかう'],['to take','とる'],['to ride / get on','のる'],['to get off / go down','おりる'],['to carry / transport','はこぶ'],['to pull','ひっぱる'],['to run away / escape','にげる'],['to look for / search','さがす'],['to find','みつける'],['to pick up','ひろう'],['to show','みせる'],['to help / save','たすける'],['to open','あける'],['to buy','かう'],['to wait','まつ'],['to line up','ならぶ'],['to understand','わかる'],['to think about / consider','かんがえる'],['to forget','わすれる'],['to bloom','さく']]);
W('g1adj1', 'ようす ①', 'Grade 1 words — describing words 1', [['good','よい'],['bad','わるい'],['big / large','おおきい'],['small / little','ちいさい'],['long','ながい'],['tall / high','たかい'],['thick / fat','ふとい'],['thin / slender','ほそい'],['round','まるい'],['wide / spacious','ひろい'],['deep','ふかい'],['far','とおい'],['heavy','おもい'],['fast / early','はやい'],['strong','つよい'],['bright','あかるい'],['red','あかい'],['blue','あおい'],['white','しろい'],['yellow','きいろい']]);
W('g1adj2', 'ようす ②', 'Grade 1 words — describing words 2', [['happy / glad','うれしい'],['fun / enjoyable','たのしい'],['interesting / funny','おもしろい'],['lonely','さびしい'],['frustrated / frustrating','くやしい'],['scary / afraid','こわい'],['kind / gentle','やさしい'],['cute','かわいい'],['delicious / tasty','おいしい'],['sweet','あまい'],['cold (to touch)','つめたい'],['cold (weather)','さむい'],['warm','あたたかい'],['correct / right','ただしい'],['amazing / great','すごい'],['pretty / clean','きれい'],['good at / skillful','じょうず'],['quiet','しずか'],['lively / healthy','げんき'],['love / like very much','だいすき'],['mysterious / strange','ふしぎ']]);
W('g1little', 'ちいさなことば', 'Grade 1 words — greetings and little words', [['yes','はい'],['thank you / thanks','ありがとう'],['good morning','おはよう'],['goodbye','さようなら'],['good night','おやすみ'],['this','これ'],['that','それ'],['what','なに'],['who','だれ'],['why','なぜ'],['and then / and','そして'],['after that / and then','それから'],['but','でも'],['so / therefore','だから'],['many / a lot','たくさん'],['lots / full','いっぱい'],['a little','すこし'],['very','とても'],['more','もっと'],['the most / number one','いちばん'],['right away / soon','すぐ'],['slowly','ゆっくり'],['surely / certainly','きっと'],['still / not yet','まだ'],['already','もう'],['again','また'],['all the time / the whole time','ずっと'],['for the first time','はじめて'],['various / all sorts','いろいろ']]);
})();
