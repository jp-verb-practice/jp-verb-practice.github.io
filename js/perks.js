/* ことばの旅人 — what you start with, what the shop sells, and what each weapon can do.
   Loaded after the item catalog. Everything not listed here is hidden (shown as ？？) until it is
   won at the end of a journey or found on the road. */
(function(){
'use strict';
const JV = window.JV, IT = JV.items, CH = JV.characters;

/* everyone starts with a couple of choices for clothing, back and weapon */
const STARTERS = ['katana','bokken','happi','yukata_nami','furoshiki','kago'];
/* the shop keeps five simple things per slot, bought with koban (no rarity shown) */
const SHOP = IT.SHOP = {
  head: ['hachimaki','kasa','nekomimi','kitsunemen','jingasa'],
  top:  ['dogi','jinbei','yukata_sakura','haori_ichimatsu','yoroi'],
  legs: ['zori','tabi','geta','nagagutsu','hakama_kon'],
  hand: ['dangostick','uchiwa','bo','wakizashi','naginata'],
  back: ['randoseru_aka','fusen_aka','bonsai','sashimono','taiko']
};
STARTERS.forEach(id => { const i = IT.byId[id]; if (i) { i.free = true; i.starter = true; } });
Object.keys(SHOP).forEach(s => SHOP[s].forEach(id => { const i = IT.byId[id]; if (i && i.slot === s) i.shop = true; }));

/* every character can carry something on their back */
CH.list.forEach(c => { if (c.slots && !c.slots.back) c.slots = Object.assign({}, c.slots, { back:true }); });

/* ---------- weapon talents ----------
   Plain (common) weapons have none. Every other weapon does something each time you answer
   three words in a row correctly: at least a koban or two, and the finer blades put on a show. */
const T = (jp, en, coins, fx, extra) => Object.assign({ every:3, jp, en, coins, fx }, extra || {});
const PERKS = {
  /* uncommon */
  bo:         T('ひとつき', 'Steady Staff', 1, 'spark'),
  kazaguruma: T('おいかぜ', 'Tailwind', 1, 'gust'),
  chochin:    T('ともしび', 'Lantern Glow', 1, 'glow'),
  tsurizao:   T('おおあたり', 'Lucky Catch', [1,3], 'water'),
  wakizashi:  T('はやわざ', 'Quick Draw', 1, 'spark'),
  kuwa:       T('しゅうかく', 'Harvest', 1, 'leaf'),
  yari:       T('ひとつき', 'Spear Thrust', 1, 'spark'),
  tessen:     T('せんぷう', 'Fan Gust', 1, 'gust'),
  momijigari: T('もみじがり', 'Maple Flurry', 1, 'leaf'),
  /* rare */
  kanabo:     T('じならし', 'Ground Pound', 2, 'quake'),
  naginata:   T('なぎはらい', 'Wide Sweep', 2, 'spark'),
  wagasa:     T('あまやどり', 'Rain Shelter', 2, 'rain', { slow:1.5 }),
  nodachi:    T('おおなぎ', 'Great Sweep', 2, 'spark'),
  akatsuki:   T('あさやけ', 'Daybreak', 2, 'sun', { ki:0.1 }),
  hanabi:     T('はなび', 'Fireworks', 2, 'firework'),
  biwa:       T('しらべ', 'Melody', 2, 'note', { ki:0.1 }),
  hisui:      T('わかば', 'Fresh Leaves', 2, 'leaf'),
  sazanami:   T('さざなみ', 'Ripples', 2, 'water', { slow:1.5 }),
  /* epic */
  kozuchi:    T('うちでのこづち', 'Lucky Strike', [1,8], 'coin'),
  raijin:     T('らいげき', 'Thunderclap', 5, 'bolt'),
  koori:      T('こおりつく', 'Deep Freeze', 3, 'frost', { slow:2.5 }),
  homura:     T('ほのお', 'Blaze', 3, 'fire', { ki:0.15 }),
  yamikiri:   T('やみうち', 'Night Veil', 4, 'shadow'),
  kogarashi:  T('こがらし', 'Autumn Gale', 3, 'leaf', { slow:2 }),
  kaen:       T('かえんだん', 'Fireball', 2, 'fireball'),
  /* legendary */
  sakurablade:T('はなふぶき', 'Petal Storm', 6, 'petal'),
  tsukikage:  T('つきあかり', 'Moonlight', 5, 'moon', { slow:3 }),
  ryusei:     T('ながれぼし', 'Meteor Shower', 7, 'meteor'),
  amanogawa:  T('あまのがわ', 'River of Stars', 6, 'star', { ki:0.2 }),
  s_kusanagi: T('かみかぜ', 'Divine Wind', 8, 'bolt', { ki:0.25 })
};
IT.PERKS = PERKS;
/* today's special: one shelf item is 25% off, a different one each day */
IT.special = () => { const all = Object.keys(SHOP).reduce((a, s) => a.concat(SHOP[s]), []).filter(id => IT.byId[id] && !IT.byId[id].req), d = new Date(), n = d.getFullYear()*372 + d.getMonth()*31 + d.getDate(); return IT.byId[all[(n*7 + 3) % all.length]] || null; };
IT.priceOf = it => it && it.shop && IT.special() === it ? Math.max(10, Math.round(it.price*0.75/10)*10) : (it ? it.price : 0);
IT.perkOf = it => { if (!it || it.slot !== 'hand' || it.rarity < 2) return null; return PERKS[it.id] || T('れんげき', 'Flurry', it.rarity - 1, 'spark'); };
IT.perkText = it => { const p = IT.perkOf(it); if (!p) return '';
  const c = Array.isArray(p.coins) ? `${p.coins[0]}–${p.coins[1]}` : p.coins, bits = [`+${c} 小判`];
  if (p.fx === 'bolt') bits.unshift('lightning strikes'); if (p.fx === 'fireball') bits.unshift('a fireball burns the next word to a crisp'); if (p.slow) bits.push(`words slow for ${p.slow}s`); if (p.ki) bits.push(`ability +${Math.round(p.ki*100)}%`);
  return `${p.jp} · ${p.en} — every ${p.every} correct in a row: ${bits.join(', ')}.`; };
})();
