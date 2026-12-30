// ═══ room-flow.js — poznámky, které na sebe navazují
// V otevřené poznámce po posledním řádku pokračuje další poznámka v pořadí. Každá je samostatný list s okrajem
// a mezerou, jako stránky ve Wordu, jen vysoký podle textu. Vlevo je
// seznam a zvýrazňuje tu, kterou člověk právě čte. Té patří i Upravit a obsah. Komentáře se rozbalují v seznamu
// pod názvem své poznámky.
//
// Pořadí:
//   1. poznámky propojené provázkem, i přes další poznámku nebo nadpis
//   2. bez provázku sloupec nástěnky: stejné x, pod sebou podle y, končí nadpisem nebo větší mezerou
// Kreslí se jen stránky kousek před čteným místem. Text je v NOTES_MAP, takže nic dalšího se z databáze nečte;
// jen komentáře, a to až když je člověk rozbalí (showComments v room-notes.js).
// Karty simulací v pořadí nejsou, mají vlastní obsah vpravo (room-sims.js).
// Návod má vlastní kapitoly: v pořadí je po něm jen název s tlačítkem, otevřený sám nikam nepokračuje.
(function () {
  const COLS = matchMedia('(min-width: 1200px)');   // seznam je sloupec vlevo, jinak pruh nad textem
  const $ = id => document.getElementById(id);
  const scroller = () => $('detailContent');

  let CHAIN = [];      // id poznámek v pořadí
  let ON = false;      // text pokračuje další poznámkou (ne u návodu a karty simulace)
  let NOW = null;      // id právě čtené poznámky
  let PIN = false;     // vybraná kliknutím: změní ji až další posunutí rukou
  let LAST = 0;        // minulá poloha, kvůli směru posouvání

  // ── Pořadí ──────────────────────────────────────────────────
  function linked(noteId) {
    const seen = new Set([noteId]), queue = [noteId];
    while (queue.length) {
      const id = queue.shift();
      CONNS_MAP.forEach(c => {
        const other = c.fromId === id ? c.toId : c.toId === id ? c.fromId : null;
        if (other && !seen.has(other) && NOTES_MAP.has(other)) { seen.add(other); queue.push(other); }
      });
    }
    return presReadingOrder([...seen].map(id => NOTES_MAP.get(id)).filter(n => n && !isHeading(n)));
  }
  // Karty ležící náhodně pod sebou se spojit nesmí: x musí sedět přesně, krok být nejvýš dvojnásobek obvyklého
  // kroku ve sloupci (jedna smazaná karta nevadí) a bez nadpisu nahoře musí být ve sloupci aspoň tři.
  const CARD_W = 220, SAME_X = 10, MAX_STEP = 300;
  function column(note) {
    const at = n => typeof n?.x === 'number' && typeof n?.y === 'number';
    if (!at(note)) return [];
    const over = h => {   // nadpis nad sloupcem, šířka podle textu jako na nástěnce
      const w = Math.min(900, String(h.title || '').length * headingSize(h) * .55);
      return h.x < note.x + CARD_W && h.x + Math.max(w, 40) > note.x;
    };
    const items = [...NOTES_MAP.values()].filter(n => at(n) && (isHeading(n) ? over(n) : Math.abs(n.x - note.x) <= SAME_X))
      .sort((a, b) => a.y - b.y || isHeading(b) - isHeading(a));
    const i = items.findIndex(n => n.id === note.id);
    const steps = items.slice(1).map((n, k) => (isHeading(n) || isHeading(items[k]) ? Infinity : n.y - items[k].y)).filter(d => d <= MAX_STEP).sort((p, q) => p - q);
    const max = Math.min(MAX_STEP, 2 * (steps[steps.length >> 1] || 0));
    let a = i, b = i;
    while (a > 0 && !isHeading(items[a - 1]) && items[a].y - items[a - 1].y <= max) a--;
    while (b < items.length - 1 && !isHeading(items[b + 1]) && items[b + 1].y - items[b].y <= max) b++;
    const headed = a > 0 && isHeading(items[a - 1]) && items[a].y - items[a - 1].y <= MAX_STEP;
    return b - a + 1 >= (headed ? 2 : 3) ? items.slice(a, b + 1) : [];
  }
  // → { notes, sims }: karta simulace není stránka k čtení, patří do obsahu simulací vpravo. Provázek vedoucí
  // jen ke kartě proto poznámku z jejího sloupce nevytrhne.
  function group(note) {
    const text = n => !SBSims.card(n), byString = linked(note.id);
    const all = byString.some(n => n.id !== note.id && text(n)) ? byString : column(note);
    return { notes: all.filter(text), sims: [note, ...all, ...byString] };
  }
  const chain = note => group(note).notes;
  const nameOf = n => n.title || noteToPlainText(n).slice(0, 60) || 'Bez názvu';

  // ── Seznam vlevo ────────────────────────────────────────────
  function place() {
    const list = $('simList'), wrap = list.closest('.modal-detail').querySelector('.guide-wrap');
    const shown = !list.hidden;
    // Přesouvá se jen to, co na místě není: přesunuté táhlo by uprostřed tažení pustilo myš
    const split = $('sideSplit');
    if (COLS.matches && shown) { if (list.parentElement !== wrap) wrap.prepend(list); if (split.previousElementSibling !== list) list.after(split); }
    else { if (list.parentElement === wrap) wrap.before(list); if (split.nextElementSibling !== scroller()) scroller().before(split); }
    // Obsah čtené poznámky je v seznamu pod jejím názvem, v užším okně zůstává vedle textu
    const on = COLS.matches && ON && $('simLinks').querySelector('.sim-link.on');
    placeComments();
    if (on) {
      const row = on.parentElement, com = $('commentsPane');
      (com.previousElementSibling === row ? com : row).after($('noteToc'));
    } else $('guideTree').after($('noteToc'));
    if (shown) $('simLinks').querySelector('.sim-link.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  // ── Komentáře ───────────────────────────────────────────────
  // Rozbalí se v seznamu přímo pod názvem poznámky. Když seznam vlevo není (jedna poznámka, užší okno, hledání),
  // otevřou se vedle textu a na telefonu přes celou plochu; tam k nim vede tlačítko v hlavičce.
  const rowOf = id => [...$('simLinks').children].find(r => r.dataset.id === id);
  const listSeen = () => COLS.matches && !$('simList').hidden && $('simList').offsetWidth > 0 && $('simLinks').offsetWidth > 0 && CHAIN.length > 1;
  function placeComments(byHand) {
    const pane = $('commentsPane'), box = scroller().closest('.modal-detail');
    if (byHand && COMMENTS_ID && COLS.matches && rowOf(COMMENTS_ID)) SBSims.unfold();
    const seen = listSeen(), row = COMMENTS_ID && seen && rowOf(COMMENTS_ID);
    box.classList.toggle('com-list', seen && !!rowOf(DETAIL_NOTE_ID));   // počet je v seznamu, tlačítko v hlavičce není třeba (karta simulace v něm není)
    box.classList.toggle('com-side', !!COMMENTS_ID && !row);
    pane.hidden = !COMMENTS_ID;
    if (row) { if (pane.previousElementSibling !== row) row.after(pane); }
    else if (pane.parentElement !== scroller().parentElement || pane.nextElementSibling !== scroller() && pane.nextElementSibling !== $('sideSplit')) scroller().before(pane);
    if (byHand && row) pane.scrollIntoView({ block: 'nearest' });
  }
  const commentsShown = () => $('commentsPane').offsetWidth > 0;
  // Pravé tlačítko (na telefonu podržení) na názvu v seznamu
  function menu(x, y, id) {
    closeNoteMenu();
    const note = NOTES_MAP.get(id);
    if (!note) return;
    const n = commentBadgeInfo(id).count, m = document.createElement('div');
    m.className = 'context-menu';
    m.id = 'noteCtxMenu';
    m.innerHTML = `<button class="context-menu-item" data-act="com">Komentáře${n ? ` (${n})` : ''}</button>` + (canEdit(note) && !pagesOf(note).length ? '<button class="context-menu-item" data-act="edit">Upravit</button>' : '');
    document.body.append(m);
    m.style.left = Math.min(x, innerWidth - m.offsetWidth - 8) + 'px';
    m.style.top = Math.min(y, innerHeight - m.offsetHeight - 8) + 'px';
    m.addEventListener('click', e => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'com') showComments(id);
      else if (act === 'edit') { closeModal('noteDetailModal'); openEdit(id, note); }
    });
    setTimeout(() => document.addEventListener('click', closeNoteMenu, { once: true }), 0);
  }

  // Volá i room-sims.js: u poznámky se simulací je v seznamu i tlačítko Spustit simulaci
  function list(note) {
    if (!ON) CHAIN = chain(note).map(n => n.id);
    const items = $('simLinks'), many = CHAIN.length > 1;
    $('guideTree').after($('noteToc'));   // ať je přepsání seznamu nesmaže
    scroller().before($('commentsPane'));
    $('simList').hidden = false;
    $('simList').classList.toggle('alone', !many);
    items.innerHTML = !many ? '' : CHAIN.map(id => NOTES_MAP.get(id)).filter(Boolean).map(n =>
      `<div class="sim-row" data-id="${esc(n.id)}"><button type="button" class="sim-link" data-id="${esc(n.id)}" style="--row-color:${esc(n.color || '#fef9c3')}"><span>${esc(nameOf(n))}</span>${SBSims.has(n) ? '<i class="sim-play" title="Má simulaci"></i>' : ''}</button><button type="button" class="note-cbtn" data-id="${esc(n.id)}"></button></div>`).join('');
    paintCommentButtons();
    mark(NOW || note.id);
    place();
  }
  function hideList() {
    if (ON) return;
    $('simList').hidden = true;
    place();
  }
  function mark(id) {
    $('simLinks').querySelectorAll('.sim-link').forEach(b => {
      const on = b.dataset.id === id;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  // ── Stránky ─────────────────────────────────────────────────
  const pages = () => [...scroller().querySelectorAll(':scope > .note-page')];
  const pageOf = id => pages().find(p => p.dataset.id === id);
  function section(id) {
    const s = document.createElement('section');
    s.className = 'note-page';
    s.dataset.id = id;
    s.dataset.no = `${CHAIN.indexOf(id) + 1} / ${CHAIN.length}`;   // číslo stránky dole na listu kreslí CSS
    return s;
  }
  function fill(page, note) {
    if (pagesOf(note).length) {
      const n = pagesOf(note).length;
      page.innerHTML = `<h4 class="note-detail-title">${esc(note.title || 'Návod')}</h4><button type="button" class="btn btn-secondary btn-sm">Otevřít návod (${n} ${czN(n, 'kapitola', 'kapitoly', 'kapitol')})</button>`;
      page.querySelector('button').addEventListener('click', () => openNoteDetail($('n-' + note.id), note));
      return;
    }
    fillDetail(page, note);
    SBSims.wire(page);
    flowFreeImagesNarrow(page);
  }
  // Další existující poznámka od okraje vykreslených stránek (dir 1 dolů, -1 nahoru)
  function neighbour(dir) {
    const all = pages(), edge = all[dir > 0 ? all.length - 1 : 0];
    if (!edge) return null;
    for (let i = CHAIN.indexOf(edge.dataset.id) + dir; i >= 0 && i < CHAIN.length; i += dir) {
      const n = NOTES_MAP.get(CHAIN[i]);
      if (n) return n;
    }
    return null;
  }
  function more(top) {
    const el = scroller();
    if (!ON || FIND || !el.clientHeight) return;   // při hledání se text pod rukama nemění
    let next;
    while ((next = neighbour(1)) && el.scrollHeight - Math.max(el.scrollTop, top || 0) < el.clientHeight * 2.2) {
      const page = section(next.id);
      el.append(page);
      fill(page, next);
    }
    if (!next && !el.querySelector(':scope > .page-end')) {
      const end = document.createElement('div');
      end.className = 'page-end';
      end.textContent = 'Konec, další poznámka už nenavazuje';
      el.append(end);
    }
  }
  function previous() {
    const el = scroller(), prev = ON && !FIND && el.clientHeight && neighbour(-1);
    if (!prev) return;
    const h = el.scrollHeight, t = el.scrollTop;
    const page = section(prev.id);
    el.style.overflowAnchor = 'none';      // posun dorovnáme sami, Safari to neumí
    el.prepend(page);
    fill(page, prev);
    el.scrollTop = LAST = t + el.scrollHeight - h;
    requestAnimationFrame(() => { el.style.overflowAnchor = ''; });
  }

  // ── Právě čtená poznámka ────────────────────────────────────
  function setNow(id) {
    if (!ON || id === NOW) return;
    const note = NOTES_MAP.get(id), page = pageOf(id);
    if (!note || !page) return;
    NOW = id;
    pages().forEach(p => p.classList.toggle('now', p === page));
    mark(id);
    detailMeta(note);
    DETAIL_NOTE_ID = id;
    buildNoteToc(page, scroller());
    place();
  }
  // Čte se to, co je ve třetině výšky. Na úplném konci čára sjede dolů, aby se dostalo i na krátkou poslední poznámku.
  function track() {
    const el = scroller();
    if (!ON || PIN || !el.clientHeight) return;
    const H = el.clientHeight, rest = el.scrollHeight - el.scrollTop - H;
    const line = el.getBoundingClientRect().top + Math.min(Math.max(H * .33, H - rest), H * .33 + el.scrollTop);
    let cur = null;
    pages().forEach(p => { if (!cur || p.getBoundingClientRect().top <= line) cur = p; });
    if (cur) setNow(cur.dataset.id);
  }
  // Text se kolem simulace přeskládá, řádek ve třetině výšky ale zůstane tam, kde ho člověk čte
  function hold(change) {
    const el = scroller(), box = el.getBoundingClientRect();
    const y = box.top + el.clientHeight * .33, x = box.left + el.clientWidth * .3;
    let r = null;
    if (el.clientHeight && el.scrollTop > 0) {
      const p = document.caretPositionFromPoint?.(x, y);
      if (p) { r = document.createRange(); r.setStart(p.offsetNode, p.offset); } else r = document.caretRangeFromPoint?.(x, y);
      if (r && !el.contains(r.startContainer)) r = null;
    }
    const at = () => {
      const n = r.startContainer;
      if (n.nodeType !== 3 || !n.length) return (n.nodeType === 3 ? n.parentElement : n).getBoundingClientRect().top;
      const c = document.createRange(), i = Math.min(r.startOffset, n.length - 1);
      c.setStart(n, i); c.setEnd(n, i + 1);
      return c.getBoundingClientRect().top;
    };
    const before = r && at();
    change();
    if (!r || !el.clientHeight) return;
    if (ON) PIN = true;
    el.scrollTop += at() - before;
    LAST = el.scrollTop;
  }
  // Dojede-li člověk posouváním na poznámku s odkazem na simulaci a zastaví se na ní, simulace se spustí.
  // Pro každou poznámku jednou: co si pak v simulaci sám přepne, to mu další posunutí nevezme.
  let ARRIVED = null, wait = 0;
  function arrive() {
    clearTimeout(wait);
    if (PIN || FIND || NOW === ARRIVED) return;
    wait = setTimeout(() => {
      const page = ON && !PIN && !FIND && pageOf(NOW);
      if (!page || !scroller().clientHeight) return;
      ARRIVED = NOW;
      SBSims.follow(page);
    }, 600);
  }
  // Simulaci vybral sám
  function settle() { clearTimeout(wait); ARRIVED = NOW; }
  let queued = false;
  function onScroll() {
    if (!ON || queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const el = scroller(), up = el.scrollTop < LAST;
      LAST = el.scrollTop;
      if (up && !PIN && el.scrollTop < 200) previous();
      more();
      track();
      arrive();
    });
  }

  // Volá openNoteDetail: vrátí prvek, do kterého se má poznámka vykreslit
  function open(contentEl, note) {
    close();
    const g = group(note), ids = SBSims.card(note) ? [] : g.notes.map(n => n.id);
    SBSims.offer(g.sims);
    contentEl.replaceChildren();
    if (ids.length < 2) return contentEl;
    CHAIN = ids; ON = true; NOW = ARRIVED = note.id; PIN = true; LAST = 0;
    scroller().closest('.modal-detail').classList.add('flow-on');
    const page = section(note.id);
    page.classList.add('now');
    contentEl.append(page);
    return page;
  }
  function close() {
    if (!$('simList')) return;
    SBSims.offer([]);
    clearTimeout(wait);
    ON = false; CHAIN = []; NOW = null; PIN = false;
    scroller().closest('.modal-detail').classList.remove('flow-on');
    hideList();
  }

  function go(id) {
    const note = NOTES_MAP.get(id);
    if (!note) return;
    const page = ON && pageOf(id);
    if (!page) {   // ještě nevykreslená: otevře se od ní, nahoru i dolů se zase pokračuje
      SBSims.keep();
      openNoteDetail($('n-' + id), note);
      return;
    }
    setNow(id);
    PIN = true;
    settle();
    SBSims.follow(page);   // napřed: vedle simulace se text přeskládá
    const top = page.offsetTop - 14;
    more(top);
    scroller().scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  // ── Šířka okna ──────────────────────────────────────────────
  // Okno je uprostřed, táhnutí za okraj ho proto mění na obě strany. Pro čtení a pro text se simulací se pamatuje
  // každá šířka zvlášť; větší než monitor se nepoužije celá (style.css ji omezí), uložená ale zůstane.
  function setupSize() {
    const box = $('noteDetailBox'), W = {};
    const key = () => (box.classList.contains('sim-open') ? 'sim' : 'read');
    const css = { read: ['wide', '--note-w'], sim: ['wide-sim', '--note-w-sim'] };
    const set = (k, w) => {
      W[k] = w;
      box.classList.toggle(css[k][0], !!w);
      if (w) box.style.setProperty(css[k][1], w + 'px'); else box.style.removeProperty(css[k][1]);
    };
    const store = k => { try { if (W[k]) localStorage.setItem('sb_note_w_' + k, W[k]); else localStorage.removeItem('sb_note_w_' + k); } catch (_) {} };
    // Nejužší okno nechá textu vedle sloupců aspoň 420 px
    const least = () => (key() === 'sim' ? 1000 : box.offsetWidth - scroller().offsetWidth + 420);
    const size = w => { const min = least(); hold(() => set(key(), Math.round(Math.min(innerWidth, Math.max(min, w))))); };
    for (const k in css) try { set(k, +localStorage.getItem('sb_note_w_' + k) || 0); } catch (_) {}
    box.querySelectorAll('.note-size').forEach(h => {
      let grab = 0, moved = false;
      h.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        grab = box.offsetWidth / 2 - Math.abs(e.clientX - innerWidth / 2);
        moved = false;
        box.classList.add('size-drag');   // iframe by jinak spolkl pohyb myši
      });
      h.addEventListener('pointermove', e => {
        if (!h.hasPointerCapture(e.pointerId)) return;
        const w = 2 * (Math.abs(e.clientX - innerWidth / 2) + grab);
        if (!moved && Math.abs(w - box.offsetWidth) < 6) return;
        moved = true;
        size(w);
      });
      h.addEventListener('lostpointercapture', () => {
        box.classList.remove('size-drag');
        if (!moved) return;
        store(key());
        // Puštění myši vedle okna nesmí platit za kliknutí, které ho zavře
        const eat = e => { e.stopPropagation(); e.preventDefault(); };
        addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', eat, true), 50);
      });
      h.addEventListener('dblclick', () => { const k = key(); hold(() => set(k, 0)); store(k); });
      h.addEventListener('keydown', e => {
        const d = { ArrowLeft: -40, ArrowRight: 40 }[e.key];
        if (d) { e.preventDefault(); size(box.offsetWidth + d); store(key()); }
      });
    });
  }

  function setup() {
    const el = scroller();
    if (!el || !$('simLinks')) return;
    setupSize();
    $('simLinks').addEventListener('click', e => {
      const b = e.target.closest('.sim-link');
      if (b && (ON || !b.classList.contains('on'))) go(b.dataset.id);
    });
    $('simLinks').addEventListener('contextmenu', e => {
      const r = e.target.closest('.sim-row');
      if (!r) return;
      e.preventDefault();
      menu(e.clientX, e.clientY, r.dataset.id);
    });
    // iPhone událost contextmenu nemá, podržení se proto měří
    let hold = 0, held = false;
    const drop = () => clearTimeout(hold);
    $('simLinks').addEventListener('touchstart', e => {
      const r = e.target.closest('.sim-row'), t = e.touches[0];
      drop(); held = false;
      if (r) hold = setTimeout(() => { held = true; menu(t.clientX, t.clientY, r.dataset.id); }, 500);
    }, { passive: true });
    $('simLinks').addEventListener('touchmove', drop, { passive: true });
    $('simLinks').addEventListener('touchcancel', drop);
    $('simLinks').addEventListener('touchend', e => { drop(); if (held) e.preventDefault(); held = false; });   // puštění prstu už není kliknutí
    el.addEventListener('scroll', onScroll, { passive: true });
    const byHand = () => { PIN = false; };
    el.addEventListener('wheel', e => { byHand(); if (e.deltaY < 0 && el.scrollTop < 1) previous(); }, { passive: true });
    let y = 0;
    el.addEventListener('touchstart', e => { y = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchmove', e => {
      const d = e.touches[0].clientY - y;
      if (Math.abs(d) < 6) return;
      byHand();
      if (d > 0 && el.scrollTop < 1) previous();
    }, { passive: true });
    document.addEventListener('keydown', e => {
      if (!ON || !['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return;
      byHand();
      if (['PageUp', 'Home', 'ArrowUp'].includes(e.key) && el.scrollTop < 1) previous();
    });
    // Kliknutí do textu vybere poznámku pod kurzorem, u posuvníku se jen pustí výběr
    el.addEventListener('pointerdown', e => {
      const p = ON && e.target.closest('.note-page');
      if (p && e.pointerType === 'mouse') { setNow(p.dataset.id); PIN = true; } else byHand();
    });
    el.addEventListener('click', e => { const p = ON && e.target.closest('.note-page'); if (p) { setNow(p.dataset.id); PIN = true; } });
    COLS.addEventListener('change', place);
    new ResizeObserver(() => more()).observe(el);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();

  window.SBFlow = { open, close, list, hideList, more, chain, sims: n => group(n).sims, pages, place, placeComments, hold, settle, commentsShown, lists: id => CHAIN.includes(id) };
})();
