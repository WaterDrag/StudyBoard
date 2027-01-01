// ═══ td-learn.js — Obrana království a učení: odpovědi ze svitků a otázek po vlnách se počítají do krabiček
// (js/learn.js) stejně jako v kvízu, hra se ptá nejdřív na to, co hráč neumí, a po bitvě ukáže, co si spletl.
//  • Do učení jdou jen balíčky, ke kterým má hráč přístup. V bitvě s otázkami hostitele se cizí kartičky
//    jen ukážou v souhrnu.
//  • Nestihnutá nebo zavřená otázka se nepočítá jako špatná (kvíz i Studovat přeskočené karty taky nehodnotí),
//    v souhrnu ale je a hra se na ni zeptá znovu.
//  • Ukládá se najednou nejvýš jednou za 2 minuty, po bitvě a při odchodu ze stránky. Zapisují se jen změněné
//    karty a přírůstky statistik, takže se nepřepíše učení, které mezitím proběhlo jinde.
const TDL_SAVE_MS = 120e3, TDL_GAP = 6, TDL_RETRY = 4;
let TDL = null;

// Začátek bitvy. Vrací slib, že jsou krabičky načtené (bez nich se ptá náhodně).
function tdlStart() {
  tdlFlush();
  const t = TDL = { learn: {}, ok: false, mine: new Set(), seen: new Map(), n: 0, log: new Map(), dirty: new Map(), counted: new Set(), timer: null };
  const decks = DECKS.length ? Promise.resolve(DECKS) : mcLoadDecks().catch(() => []);   // kdo se připojil k bitvě, balíčky načtené nemá
  const learn = db.collection('users').doc(ME.uid).get().then(s => { t.learn = (s.exists && s.data().learn) || {}; t.ok = true; }).catch(() => {});
  return t.ready = Promise.all([decks.then(ds => ds.forEach(d => t.mine.add(d.id))), learn]);
}
const tdlKey = c => c.deckId + '/' + c.id;
const tdlBox = c => TDL?.learn[c.deckId]?.cards?.[c.id];
const tdlMine = c => !!c.deckId && (TDL.mine.has(c.deckId) || sbIsBuiltin(c.deckId));

// Další kartička: co jsem v téhle bitvě nedal (po pár jiných otázkách), pak karty k opakování z nízkých krabiček,
// nové, karty k opakování z vyšších krabiček a nakonec ty, které ještě opakovat netřeba. Trocha náhody, ať to není pořád stejné.
function tdlPick(pool) {
  const t = TDL; if (!t) return pool[Math.floor(Math.random() * pool.length)];
  const now = Date.now(), gap = Math.min(TDL_GAP, Math.floor(pool.length / 2));
  let best = null, bs = Infinity;
  for (const c of pool) {
    const k = tdlKey(c), at = t.seen.get(k), ago = at === undefined ? Infinity : t.n - at, miss = t.log.get(k), e = tdlBox(c);
    let s;
    if (miss && !miss.fixed && ago >= Math.min(TDL_RETRY, gap)) s = -10;
    else if (ago < gap) s = 1000 - ago;   // právě byla
    else {
      const box = e?.box || 0;
      s = [1.2, 0, 0.4, 2, 3, 4][box] + (e && e.due > now ? 20 : 0) + (at === undefined ? 0 : 40);
    }
    s += Math.random() * 1.2;
    if (s < bs) { bs = s; best = c; }
  }
  return best;
}
function tdlShown(c) { if (TDL) TDL.seen.set(tdlKey(c), TDL.n++); }

// ok: true / false, null = nestihl(a). picked = text vybrané odpovědi, right = správná.
function tdlAnswer(c, ok, picked, right) {
  const t = TDL; if (!t) return;
  const k = tdlKey(c), m = t.log.get(k);
  if (ok) { if (m) m.fixed = true; }
  else t.log.set(k, { card: c, right, picked: ok === null ? m?.picked ?? null : picked, n: (m?.n || 0) + 1, fixed: false });
  if (ok !== null) t.ready.then(() => tdlRecord(t, c, ok));
}
function tdlRecord(t, c, ok) {
  if (!c.deckId || !(t.mine.has(c.deckId) || sbIsBuiltin(c.deckId))) return;
  const L = t.learn[c.deckId] = learnNorm(t.learn[c.deckId]);
  const d = t.dirty.get(c.deckId) || { cards: new Set(), days: {} }; t.dirty.set(c.deckId, d);
  // V dlouhé bitvě se malý balíček točí pořád dokola: správná odpověď zvedne krabičku, jen když je karta na
  // řadě (jinak by za jednu hru byla „naučená“). Bez načtených krabiček se správná nezapisuje, mohla by je snížit.
  const first = !t.counted.has(tdlKey(c)), due = !(L.cards[c.id]?.due > Date.now());
  const noBox = ok && (!t.ok || !(first || due));
  t.counted.add(tdlKey(c));
  const day = learnApply(L, c.id, ok, noBox);
  if (!noBox) d.cards.add(c.id);
  const x = d.days[day] = d.days[day] || { a: 0, c: 0 };
  x.a++; if (ok) x.c++;
  if (!t.timer) t.timer = setTimeout(() => tdlFlush(t), TDL_SAVE_MS);
}
function tdlFlush(t = TDL) {
  if (!t) return;
  clearTimeout(t.timer); t.timer = null;
  if (!t.dirty.size) return;
  const FV = firebase.firestore.FieldValue, out = {};
  t.dirty.forEach((d, deck) => {
    const L = t.learn[deck], days = {};
    let a = 0, c = 0;
    Object.entries(d.days).forEach(([k, x]) => { a += x.a; c += x.c; days[k] = { a: FV.increment(x.a), c: FV.increment(x.c) }; });
    learnOldDays(L).forEach(k => { delete L.stats.days[k]; days[k] = FV.delete(); });
    const o = out[deck] = { stats: { answered: FV.increment(a), correct: FV.increment(c), days } };
    if (d.cards.size) o.cards = Object.fromEntries([...d.cards].map(id => [id, { ...L.cards[id] }]));
  });
  t.dirty.clear();
  db.collection('users').doc(ME.uid).set({ learn: out }, { merge: true }).catch(e => console.warn('Učení se neuložilo:', e));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) tdlFlush(); });
window.addEventListener('pagehide', () => tdlFlush());

// Souhrn po bitvě: co si hráč spletl nebo nestihl
function tdlSummary() {
  const el = $('tdEndMiss'), t = TDL; if (!el) return;
  const list = t ? [...t.log.values()].sort((a, b) => a.fixed - b.fixed || b.n - a.n) : [], asked = G.cardsOk + G.cardsBad;
  el.hidden = !asked && !list.length;
  if (el.hidden) { el.innerHTML = ''; return; }
  if (!list.length) { el.innerHTML = '<h2>📚 Žádná chyba</h2><p class="mc-muted">Na všechny otázky jsi odpověděl(a) správně.</p>'; return; }
  const foreign = list.some(m => !tdlMine(m.card));
  el.innerHTML = `<h2>📚 K zopakování (${list.length})</h2>
    <div class="td-miss-list">${list.map(m => `<div class="td-miss">
      <div class="td-miss-q">${mcQuestionHtml(m.card)}</div>
      <div class="td-miss-a"><b>✓ Správně:</b> ${mcOptionHtml(m.card, m.right)}</div>
      <div class="td-miss-a"><b>✗ ${m.picked === null ? 'Nestihl(a) jsi odpovědět' : 'Tvoje odpověď:'}</b> ${m.picked === null ? '' : mcOptionHtml(m.card, m.picked)}</div>
      ${m.n > 1 || m.fixed ? `<small>${[m.n > 1 ? `${m.n}× nezodpovězeno správně` : '', m.fixed ? '✓ potom už správně' : ''].filter(Boolean).join(' · ')}</small>` : ''}
    </div>`).join('')}</div>
    ${foreign ? '<p class="mc-muted">Kartičky z balíčků hostitele, které sám nemáš, se do tvého učení nepočítají.</p>' : ''}`;
  if (typeof enhanceCode === 'function') enhanceCode(el);
}
