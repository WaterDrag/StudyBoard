// ═══ sbdecks.js — vestavěné balíčky „Pro všechny" (matematika, dějepis, čeština…)
// Nejsou ve Firestoru: kartičky leží v data/decks/<okruh>.json a vidí je každý.
// Jsou jen ke čtení (nikdo je nesmaže ani nepřepíše); pokrok v učení se ukládá
// stejně jako u ostatních balíčků (users/{uid}.learn[id]).
// Karta v souboru: [otázka, odpověď, [špatné odpovědi], [další správné odpovědi]?]
const SB_DECKS = [
  { id: 'sb-matematika', name: 'Matematika', color: '#2563eb', count: 89 },
  { id: 'sb-fyzika', name: 'Fyzika', color: '#7c3aed', count: 88 },
  { id: 'sb-chemie', name: 'Chemie', color: '#059669', count: 88 },
  { id: 'sb-biologie', name: 'Biologie', color: '#16a34a', count: 90 },
  { id: 'sb-dejepis', name: 'Dějepis', color: '#b45309', count: 87 },
  { id: 'sb-zemepis', name: 'Zeměpis', color: '#0891b2', count: 90 },
  { id: 'sb-obcanka', name: 'Občanka a společnost', color: '#9333ea', count: 89 },
  { id: 'sb-cestina', name: 'Čeština – mluvnice', color: '#dc2626', count: 87 },
  { id: 'sb-literatura', name: 'Literatura', color: '#c2410c', count: 88 },
  { id: 'sb-anglictina', name: 'Angličtina', color: '#1d4ed8', count: 90 },
  { id: 'sb-informatika', name: 'Informatika', color: '#0f766e', count: 89 },
  { id: 'sb-vseobecne', name: 'Všeobecné znalosti', color: '#db2777', count: 90 },
];
const SB_OWNER = 'studyboard', SB_LABEL = 'Pro všechny';

function sbIsBuiltin(id) { return /^sb-/.test(String(id || '')); }
// Data balíčku ve tvaru jako dokument z Firestoru (pro seznamy a stránku balíčku)
function sbDeckData(id) {
  const d = SB_DECKS.find(x => x.id === id);
  if (!d) return null;
  return { name: d.name, color: d.color, cardCount: d.count, kind: 'learn', kinds: { info: 0, learn: d.count, quiz: 0 },
           ownerUid: SB_OWNER, builtin: true, roomName: SB_LABEL };
}
// Balíčky jako objekty { id, ...data } (výběr balíčků ve hrách)
function sbDeckList() { return SB_DECKS.map(d => ({ id: d.id, ...sbDeckData(d.id) })); }
// Jako dokumenty Firestoru: { id, exists, data() } (nástěnka)
function sbDeckDocs() { return SB_DECKS.map(d => ({ id: d.id, exists: true, data: () => sbDeckData(d.id) })); }

const SB_CACHE = new Map();
// Kartičky balíčku ve tvaru jako z Firestoru: { id, front, back, distractors, corrects, order }
function sbDeckCards(id) {
  if (!sbIsBuiltin(id)) return Promise.resolve([]);
  if (!SB_CACHE.has(id)) {
    const v = typeof APP_VERSION === 'string' ? APP_VERSION : '';
    SB_CACHE.set(id, fetch('data/decks/' + id.slice(3) + '.json?v=' + v)
      .then(r => { if (!r.ok) throw new Error('Balíček se nepodařilo načíst (' + r.status + ')'); return r.json(); })
      .then(list => list.map(([front, back, wrong, also], i) => ({
        id: id + '-' + i, front: String(front), back: String(back),
        distractors: (wrong || []).map(String), corrects: (also || []).map(String), order: i,
      })))
      .catch(e => { SB_CACHE.delete(id); throw e; }));
  }
  return SB_CACHE.get(id);
}

// ── Výběr balíčků ve hrách: dvě sbalovací kategorie (Moje karty, Všeobecné karty) a v nich skupiny balíčků
// (pole group, stejné jako v Procvičování), každá s vlastním „Vybrat vše“. Skupiny jsou na začátku zabalené.
// Sbalení se pamatuje (localStorage sb_deckgrp, sdílené všemi hrami). Používá mcgame.js, Zombie Survival (game.js) i Dobyvatel.
const MC_GRP = [['own', '🗂️ Moje karty'], ['sb', '📚 Všeobecné karty']];
function mcGrpFolded() { try { return JSON.parse(localStorage.getItem('sb_deckgrp') || '{}') || {}; } catch (_) { return {}; } }
function mcGrpFold(k, v) { const f = mcGrpFolded(); f[k] = v; try { localStorage.setItem('sb_deckgrp', JSON.stringify(f)); } catch (_) { /* nic */ } }
// Zabalená? Dokud na ni nikdo neklikl, platí výchozí stav: skupina s názvem zabalená, kategorie a „Bez skupiny“ rozbalené
const mcIsFolded = (k, map = mcGrpFolded()) => map[k] ?? (k.startsWith('s:') && !k.endsWith('|'));
// decks = balíčky (vlastní i vestavěné), row(d, inSub) = HTML položky (ve skupině stačí samotný název),
// isSel(d) = je vybraný (počty v hlavičkách)
function mcDeckGroupsHTML(decks, row, isSel, allLabel = 'Vybrat vše') {
  const e = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const folds = mcGrpFolded();
  const box = (cls, k, attr, title, list, items) => {
    const c = list.filter(isSel).length, f = mcIsFolded(k, folds);
    return `<div class="${cls}${f ? ' folded' : ''}" data-fk="${e(k)}"${attr}><div class="mc-dgrp-h">
    <button type="button" class="mc-dgrp-t" data-fold aria-expanded="${!f}"><span class="mc-dgrp-arr" aria-hidden="true"></span>${title}<span class="mc-dgrp-n" data-grpn>${c ? `${c}/${list.length}` : list.length}</span></button>
    <button type="button" class="btn btn-ghost btn-sm" data-grpall>${allLabel}</button></div><div class="${cls}-list">${items}</div></div>`;
  };
  const inside = (g, list) => {
    const subs = new Map(), rest = [];
    list.forEach(d => {
      const name = sbDeckGroup(d);
      if (!name) { rest.push(d); return; }
      const k = `s:${g}:${d.roomId || 'me'}|${name.toLowerCase()}`;   // stejná skupina v jiné místnosti je zvlášť
      if (!subs.has(k)) subs.set(k, { k, name, room: d.roomId ? d.roomName || d._roomName || '' : '', list: [] });
      subs.get(k).list.push(d);
    });
    if (!subs.size) return list.map(d => row(d, false)).join('');
    return [...subs.values()].sort((a, b) => sbNameCmp(a.name, b.name) || sbNameCmp(a.room, b.room))
      .map(s => { s.list.sort((a, b) => sbNameCmp(a.name, b.name)); return box('mc-dsub', s.k, '', `<b>${e(s.name)}</b>${s.room ? `<small>${e(s.room)}</small>` : ''}`, s.list, s.list.map(d => row(d, true)).join('')); })
      .join('') + (rest.length ? box('mc-dsub', `s:${g}|`, ' data-rest', '<b>Bez skupiny</b>', rest, rest.map(d => row(d, false)).join('')) : '');
  };
  return MC_GRP.map(([g, t]) => {
    const list = decks.filter(d => sbIsBuiltin(d.id) === (g === 'sb'));
    return list.length ? box('mc-dgrp', g, ` data-grp="${g}"`, `<b>${t}</b>`, list, inside(g, list)) : '';
  }).join('');
}
function mcSetFold(box, f) { box.classList.toggle('folded', f); box.querySelector('[data-fold]').setAttribute('aria-expanded', !f); }
// Při hledání se všechno rozbalí, po smazání dotazu se vrátí uložený stav (js/deckfilter.js)
function mcSearchFolds(el, on) {
  const map = mcGrpFolded();
  el._mcSearch = on;
  el.querySelectorAll('.mc-dgrp, .mc-dsub').forEach(b => mcSetFold(b, !on && mcIsFolded(b.dataset.fk, map)));
}
// onAll(box) = „Vybrat vše“ v kategorii nebo skupině; balíčky jsou uvnitř prvku box
function mcWireGroups(el, onAll) {
  el.querySelectorAll('.mc-dgrp, .mc-dsub').forEach(box => {
    box.querySelector('[data-fold]').onclick = () => { const f = !box.classList.contains('folded'); mcSetFold(box, f); if (!el._mcSearch) mcGrpFold(box.dataset.fk, f); };
    box.querySelector('[data-grpall]').onclick = () => onAll(box);
  });
}

// ── Seznam balíčků rozdělený do skupin (hlavní stránka a kartičky místnosti)
// items: [{ deck, key, sub?, el() }] v pořadí, v jakém se mají ukázat balíčky bez skupiny; key odliší stejnou skupinu
// v různých místnostech. Skupiny jsou zabalené, rozbalení se pamatuje (localStorage sb_deckopen); all = ukázat vše (hledání).
function sbDeckOpenMap() { try { return JSON.parse(localStorage.getItem('sb_deckopen') || '{}') || {}; } catch (_) { return {}; } }
function sbDeckSections(grid, items, all) {
  const e = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const groups = new Map(), rest = [];
  items.forEach(it => {
    const g = sbDeckGroup(it.deck);
    if (!g) { rest.push(it); return; }
    const k = (it.key || 'me') + '|' + g.toLowerCase();
    if (!groups.has(k)) groups.set(k, { k, name: g, sub: it.sub || '', list: [] });
    groups.get(k).list.push(it);
  });
  [...groups.values()].sort((a, b) => sbNameCmp(a.name, b.name) || sbNameCmp(a.sub, b.sub)).forEach(g => {
    const cards = g.list.sort((a, b) => sbNameCmp(a.deck.name, b.deck.name)).map(it => it.el());
    const head = document.createElement('button');
    head.type = 'button'; head.className = 'deck-group';
    head.innerHTML = `<span class="mc-dgrp-arr" aria-hidden="true"></span><b>${e(g.name)}</b><span class="mc-dgrp-n">${cards.length}</span>${g.sub ? `<small>${e(g.sub)}</small>` : ''}`;
    const show = on => { head.classList.toggle('folded', !on); head.setAttribute('aria-expanded', on); cards.forEach(c => { c.hidden = !on; }); };
    head.onclick = () => {
      const on = head.classList.contains('folded'), m = sbDeckOpenMap();
      show(on);
      if (all) return;   // při hledání jen dočasně
      if (on) m[g.k] = 1; else delete m[g.k];
      try { localStorage.setItem('sb_deckopen', JSON.stringify(m)); } catch (_) { /* nic */ }
    };
    cards.forEach(c => { c.dataset.group = g.name; });
    // Hledání na hlavní stránce: s dotazem ukáže nalezené i ze zabalené skupiny, bez něj vrátí uložený stav
    head._search = (q, hit) => { const n = cards.filter(hit).length; head.hidden = !!q && !n; show(q ? n > 0 : !!all || !!sbDeckOpenMap()[g.k]); };
    show(!!all || !!sbDeckOpenMap()[g.k]);
    grid.append(head, ...cards);
  });
  if (groups.size && rest.length) grid.insertAdjacentHTML('beforeend', '<div class="deck-group-rest">Bez skupiny</div>');
  rest.forEach(it => grid.appendChild(it.el()));
}
// Výběr skupiny v oknech Nový / Upravit balíček: seznam (.deck-group-pick) nabídne použité skupiny,
// textové pole vedle něj (data-for) drží výslednou hodnotu a ukáže se jen při volbě Nová skupina.
// keep = doplnění nabídky do už otevřeného okna, nesmí zrušit rozepsanou novou skupinu.
function sbFillDeckGroups(decks, keep) {
  const names = [...new Set((decks || []).map(sbDeckGroup).filter(Boolean))];
  document.querySelectorAll('.deck-group-pick').forEach(sel => {
    const inp = document.getElementById(sel.dataset.for), isNew = !!keep && sel.value === '+';
    const cur = isNew ? '' : sbDeckGroup({ group: inp.value });
    const opt = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; };
    sel.replaceChildren(opt('', 'Bez skupiny'),
      ...[...new Set(cur ? [...names, cur] : names)].sort(sbNameCmp).map(g => opt('g:' + g, g)),
      opt('+', '+ Nová skupina…'));
    sel.value = isNew ? '+' : cur ? 'g:' + cur : '';
    inp.hidden = !isNew;
    sel.onchange = () => {
      inp.hidden = sel.value !== '+';
      inp.value = sel.value.startsWith('g:') ? sel.value.slice(2) : '';
      if (!inp.hidden) inp.focus();
    };
  });
}
// Vybraná skupina: název, null = bez skupiny, undefined = zvolená nová, ale bez názvu (rovnou upozorní).
// Nová se stejným názvem jako existující (i s jinou velikostí písmen) použije tu existující.
function sbPickedGroup(id) {
  const inp = document.getElementById(id), sel = document.getElementById(id + 'Pick'), g = sbDeckGroup({ group: inp.value });
  if (!g) {
    if (sel.value !== '+') return null;
    toast('Napiš název nové skupiny.'); inp.focus();
    return undefined;
  }
  const same = [...sel.options].find(o => o.value.startsWith('g:') && o.value.slice(2).toLocaleLowerCase('cs') === g.toLocaleLowerCase('cs'));
  return same ? same.value.slice(2) : g;
}

// ── Balíčky v čekárně: uloží se do dokumentu hry (pole decks), aby ostatní hráči viděli, z čeho se hraje
function sbLobbyDecks(ds) { return (ds || []).filter(Boolean).slice(0, 40).map(d => ({ n: String(d.name || 'Balíček').slice(0, 80), c: d.cardCount || 0 })); }
function sbLobbyDecksHTML(list, label = '🃏 Balíčky') {
  if (!list || !list.length) return '';
  const e = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  return `<div class="sb-ldecks"><span class="sb-ldecks-l">${label}</span>${list.map(d => `<span class="sb-ldeck">${e(d.n)}<small>${d.c}</small></span>`).join('')}</div>`;
}
