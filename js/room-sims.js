// ═══ room-sims.js — simulace vedle otevřené poznámky
// Značka v textu poznámky (v databázi i v editoru zůstává obyčejným textem, nahradí ji až zobrazená poznámka):
//   [[sim:tiskarny]]                 odkaz, po kliknutí se simulace otevře vedle textu
//   [[sim:tiskarny#laserova]]        odkaz rovnou na jednu část
//   [[sim:tiskarny#laserova|auto]]   simulace se otevře spolu s poznámkou
// Poznámka, ve které nic jiného než značka není, je karta simulace: na nástěnce tak vypadá a otevře se rovnou simulace.
// Neznámý název zůstane tak, jak ho někdo napsal. Vlevo je v detailu seznam poznámek propojených provázkem.
//
// Bezpečnost: poznámka nikdy neurčuje adresu, jen název z pevného seznamu SIMS. Soubor běží v <iframe sandbox>
// bez allow-same-origin, takže se nedostane k přihlášení ani k datům místnosti. safe-html.js se kvůli tomu nemění.
//
// Nová simulace: jeden soubor bez závislostí do složky simulace/ a řádek v SIMS. Co má soubor umět:
//   #cast            otevřít danou část, a na událost hashchange na ni přepnout bez načtení stránky
//   ?embed=1         schovat vlastní nadpis a přepínač částí (lištu kreslí StudyBoard) a vypnout odkazy ven
//   &theme=dark      barevný režim podle motivu StudyBoardu (light / dark)
(function () {
  const SIMS = {
    tiskarny: {
      title: 'Jak tisknou tiskárny', file: 'simulace/tiskarny.html',
      parts: [['jehlickova', 'Jehličková'], ['inkoustova', 'Inkoustová'], ['laserova', 'Laserová'], ['termalni', 'Termální'], ['3d', '3D tisk']],
    },
  };
  const MARK = /\[\[sim:([a-z0-9-]+)(?:#([a-z0-9-]+))?(\|auto)?\]\]/gi;
  const SIDE = matchMedia('(min-width: 900px)');    // simulace se vejde vedle textu
  const COLS = matchMedia('(min-width: 1200px)');   // vejde se i sloupec se seznamem poznámek

  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // → { id, part } jen pro simulaci ze seznamu, jinak null. Neznámá část = simulace od začátku.
  function find(id, part) {
    id = String(id || '').toLowerCase(); part = String(part || '').toLowerCase();
    if (!own(SIMS, id)) return null;
    return { id, part: (SIMS[id].parts || []).some(p => p[0] === part) ? part : '' };
  }
  const label = s => SIMS[s.id].title + (s.part ? ' · ' + SIMS[s.id].parts.find(p => p[0] === s.part)[1] : '');
  // Hledání, seznam a AI: místo značky název simulace
  const plain = text => String(text || '').replace(MARK, (m, id, part) => { const s = find(id, part); return s ? label(s) : m; });
  // Export: v uloženém souboru simulace neběží, zůstane po ní odkaz
  const forExport = html => String(html || '').replace(MARK, (m, id, part) => {
    const s = find(id, part);
    return s ? `Simulace: <a href="${esc(new URL(SIMS[s.id].file, location.href).href + (s.part ? '#' + s.part : ''))}">${esc(label(s))}</a>` : m;
  });
  // Karta simulace: v poznámce není nic než jedna značka → { id, part, title }
  function card(note) {
    if (!note || (Array.isArray(note.pages) && note.pages.length)) return null;
    const raw = String(note.content || '');
    if (!raw.includes('[[sim:') || /<(img|table|hr)\b/i.test(raw)) return null;
    const text = raw.replace(/<[^>]*>|&nbsp;/g, ' ').trim();
    const m = [...text.matchAll(MARK)];
    const s = m.length === 1 && m[0][0] === text ? find(m[0][1], m[0][2]) : null;
    return s && { ...s, title: SIMS[s.id].title, partName: s.part ? label(s).slice(SIMS[s.id].title.length + 3) : '' };
  }
  function has(note) {
    const text = [note?.content, ...(Array.isArray(note?.pages) ? note.pages.map(p => p?.content) : [])].join('\n');
    return [...text.matchAll(MARK)].some(m => find(m[1]));
  }

  // Značky v zobrazeném textu → štítky. Ukázky kódu se nechávají být.
  function tag(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.data.includes('[[') && !walker.currentNode.parentElement.closest('pre, code')) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const parts = document.createDocumentFragment();
      let at = 0;
      for (const m of node.data.matchAll(MARK)) {
        const s = find(m[1], m[2]);
        if (!s) continue;
        parts.append(node.data.slice(at, m.index));
        const el = document.createElement('span');
        el.className = 'sim-tag';
        el.textContent = label(s);
        el._sim = s;
        el._auto = !!m[3];
        parts.append(el);
        at = m.index + m[0].length;
      }
      if (!at) return;
      parts.append(node.data.slice(at));
      node.replaceWith(parts);
    });
  }

  // ── Otevřený detail ─────────────────────────────────────────
  let CUR = null;        // { id, part } simulace patřící k otevřené poznámce
  let FRAME = null;      // běžící iframe
  let CLOSED = false;    // člověk ji zavřel křížkem: do zavření poznámky se sama neotevírá
  let IS_CARD = false;   // otevřená je karta simulace, text žádný nemá
  let FROM_LIST = false; // poznámka se otevírá ze seznamu propojených: rozložení zůstane
  const $ = id => document.getElementById(id);
  const box = () => $('noteDetailBox');

  function frameUrl() {
    const s = SIMS[CUR.id];
    const bg = getComputedStyle(box()).backgroundColor.match(/[\d.]+/g) || [0, 0, 0];
    const dark = bg[0] * .299 + bg[1] * .587 + bg[2] * .114 < 128;
    return new URL(`${s.file}?embed=1&theme=${dark ? 'dark' : 'light'}&v=${APP_VERSION}`, location.href).href;
  }
  function kill() { FRAME?.remove(); FRAME = null; }

  function open() {
    if (!CUR) return;
    const s = SIMS[CUR.id];
    box().classList.add('sim-open');
    if (FRAME && FRAME._id === CUR.id) {
      // Stejná simulace, jiná část: jen se změní část adresy za #, rozehraná stránka se nenačítá znovu
      if (CUR.part && FRAME._part !== CUR.part) FRAME.contentWindow.location.replace(FRAME._url + '#' + CUR.part);
      FRAME._part = CUR.part || FRAME._part;
    } else {
      kill();
      FRAME = document.createElement('iframe');
      FRAME.className = 'sim-frame';
      FRAME.setAttribute('sandbox', 'allow-scripts');
      FRAME.referrerPolicy = 'no-referrer';
      FRAME.title = 'Simulace: ' + s.title;
      FRAME._id = CUR.id;
      FRAME._url = frameUrl();
      FRAME._part = CUR.part || (s.parts?.[0]?.[0] ?? '');
      FRAME.src = FRAME._url + (FRAME._part ? '#' + FRAME._part : '');
      $('simBody').append(FRAME);
    }
    $('simPane').hidden = $('simSplit').hidden = false;
    $('simName').textContent = s.title;
    const tabs = $('simTabs');
    tabs.innerHTML = (s.parts || []).map(([k, n]) => `<button type="button" class="sim-tab" data-part="${k}" aria-pressed="${k === FRAME._part}">${esc(n)}</button>`).join('');
    const on = tabs.querySelector('[aria-pressed="true"]');
    if (on) tabs.scrollLeft = on.offsetLeft - tabs.clientWidth / 2 + on.offsetWidth / 2;
    $('simNewTab').href = s.file + (FRAME._part ? '#' + FRAME._part : '');
    paintRun();
  }
  function hide() {
    kill();
    if (document.fullscreenElement === $('simPane')) document.exitFullscreen().catch(() => {});
    box().classList.remove('sim-max');
    $('simPane').hidden = $('simSplit').hidden = true;
    box().classList.remove('sim-open');
    paintRun();
  }
  function paintRun() {
    const run = $('simRun');
    // Odkaz v textu stačí sám, tlačítko je pro simulaci, kterou v textu nic nepřipomíná
    run.hidden = !CUR || !!FRAME || !!$('detailContent').querySelector('.sim-tag');
    if (CUR) run.textContent = 'Spustit simulaci: ' + (label(CUR).split(' · ')[1] || SIMS[CUR.id].title);
  }

  // Poznámky spojené provázkem, i přes další poznámku nebo nadpis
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
  function placeList() {
    const list = $('simList'), wrap = box().querySelector('.guide-wrap');
    if (COLS.matches) { wrap.prepend(list); list.after($('sideSplit')); } else { wrap.before(list); $('detailContent').before($('sideSplit')); }
    list.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function renderList(noteId) {
    const notes = linked(noteId), items = $('simLinks');
    $('simList').classList.toggle('alone', notes.length < 2);
    items.innerHTML = notes.length < 2 ? '' : notes.map(n => `<button type="button" class="sim-link${n.id === noteId ? ' on' : ''}" data-id="${esc(n.id)}"` +
      `${n.id === noteId ? ' aria-current="true"' : ''} style="--row-color:${esc(n.color || '#fef9c3')}"><span>${esc(n.title || noteToPlainText(n).slice(0, 60) || 'Bez názvu')}</span>${has(n) ? '<i class="sim-play" title="Má simulaci"></i>' : ''}</button>`).join('');
  }

  // Volá openNoteDetail a renderGuide po vykreslení textu
  function mount(contentEl, note) {
    tag(contentEl);
    const tags = [...contentEl.querySelectorAll('.sim-tag')].filter(t => t._sim);
    const fromList = FROM_LIST; FROM_LIST = false;
    if (!tags.length && !(fromList && CUR)) { stop(); return; }
    const auto = tags.find(t => t._auto);
    if (tags.length) CUR = (auto || tags[0])._sim;
    IS_CARD = !!card(note);
    if (auto || IS_CARD) dropLine(auto || tags[0]);
    tags.forEach(t => {
      if (!t.isConnected) return;
      t.setAttribute('role', 'button'); t.tabIndex = 0;
      const go = e => { e.stopPropagation(); e.preventDefault(); CLOSED = false; CUR = t._sim; open(); };
      t.addEventListener('click', go);
      t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    });
    box().classList.add('sim-on');
    $('simList').hidden = false;
    renderList(note.id);
    placeList();
    // Sama se otevře karta a poznámka s volbou auto; při přechodu v seznamu zůstává otevřená ta, která běžela
    if (IS_CARD || (SIDE.matches && !CLOSED && (auto || (fromList && FRAME)))) open(); else hide();
    box().classList.toggle('sim-card', IS_CARD);
  }
  // Simulace, která se otevírá sama, v textu nic říkat nemusí: značka zmizí i s řádkem, na kterém stála
  function dropLine(t) {
    const p = t.parentElement, br = n => n?.nodeName === 'BR';
    const near = d => { let n = t[d]; while (n && n.nodeType === 3 && !n.data.trim()) n = n[d]; return n; };
    const prev = near('previousSibling'), next = near('nextSibling');
    if (br(next) && (!prev || br(prev))) next.remove();
    else if (!next && br(prev)) prev.remove();
    t.remove();
    if (/^(P|DIV|LI)$/.test(p.tagName) && !p.classList.contains('note-doc') && p.id !== 'detailContent' && !p.textContent.trim() && !p.querySelector('img, table, hr')) p.remove();
  }
  // Prezentace překryje celou stránku: simulace pod ní se zastaví a po skončení se zase otevře
  let PAUSED = false;
  function pause() { PAUSED = !!FRAME; if (PAUSED) hide(); }
  function resume() { if (PAUSED && CUR) open(); PAUSED = false; }

  // Hranice mezi textem a simulací: podíl simulace v procentech, pamatuje si ho prohlížeč
  const SHARE = 63;
  function setShare(v, save) {
    v = Math.round(Math.min(80, Math.max(25, v || SHARE)));
    box().style.setProperty('--sim-share', v);
    $('simSplit').setAttribute('aria-valuenow', v);
    if (save) try { localStorage.setItem('sb_sim_share', v); } catch (_) {}
    return v;
  }
  function setupSplit() {
    const sp = $('simSplit');
    let share = SHARE;
    try { share = +localStorage.getItem('sb_sim_share') || SHARE; } catch (_) {}
    share = setShare(share);
    sp.addEventListener('pointerdown', e => {
      e.preventDefault();
      sp.setPointerCapture(e.pointerId);
      box().classList.add('sim-drag');   // iframe by jinak spolkl pohyb myši
    });
    sp.addEventListener('pointermove', e => {
      if (!sp.hasPointerCapture(e.pointerId)) return;
      const l = $('detailContent').getBoundingClientRect().left, r = $('simPane').getBoundingClientRect().right;
      share = setShare((r - e.clientX) / (r - l) * 100);
    });
    sp.addEventListener('lostpointercapture', () => { box().classList.remove('sim-drag'); setShare(share, true); });
    sp.addEventListener('dblclick', () => { share = setShare(SHARE, true); });
    sp.addEventListener('keydown', e => {
      const d = { ArrowLeft: 4, ArrowRight: -4 }[e.key];
      if (d) { e.preventDefault(); share = setShare(share + d, true); }
    });
  }
  // Hranice mezi levým sloupcem a textem, i v poznámce bez simulace. Levý sloupec je seznam propojených
  // poznámek, jinak obsah poznámky nebo kapitoly návodu. Přitažením ke kraji se sbalí, zůstane po něm táhlo.
  const SIDE_W = 210, SIDE_MIN = 140, SIDE_MAX = 480;
  function setupSideSplit() {
    const sp = $('sideSplit');
    let w = 0, off = false, from = null;   // w = 0: výchozí šířka
    try { w = +localStorage.getItem('sb_side_w') || 0; off = localStorage.getItem('sb_side_off') === '1'; } catch (_) {}
    const set = (v, save) => {
      off = v !== 0 && v < SIDE_MIN / 2;
      if (off) w = from ? from.saved : w;   // po rozbalení se vrátí šířka, jakou měl před sbalením
      else w = v && Math.round(Math.min(SIDE_MAX, Math.max(SIDE_MIN, v)));
      paint();
      if (save) store();
    };
    const store = () => { try { localStorage.setItem('sb_side_w', w); localStorage.setItem('sb_side_off', off ? 1 : 0); } catch (_) {} };
    const paint = () => {
      if (w) box().style.setProperty('--side-w', w + 'px'); else box().style.removeProperty('--side-w');
      box().classList.toggle('side-off', off);
      sp.setAttribute('aria-valuenow', off ? 0 : w || SIDE_W);
      sp.title = off ? 'Kliknutím sloupec vrátíš' : 'Táhnutím změníš šířku, až ke kraji sloupec sbalíš, dvojklik ji vrátí';
    };
    const column = () => [$('simList'), $('noteToc'), $('guideTree')].find(el => el.parentElement === sp.parentElement && el.offsetWidth);
    const width = () => (off ? 0 : column()?.offsetWidth || w || SIDE_W);
    paint();
    sp.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      sp.setPointerCapture(e.pointerId);
      from = { x: e.clientX, w: width(), off, moved: false, saved: w };
      box().classList.add('sim-drag', 'side-drag');
    });
    sp.addEventListener('pointermove', e => {
      if (!from || !sp.hasPointerCapture(e.pointerId)) return;
      const d = e.clientX - from.x;
      if (!from.moved && Math.abs(d) < 4) return;
      from.moved = true;
      set(Math.max(1, from.w + d));
    });
    sp.addEventListener('lostpointercapture', () => {
      box().classList.remove('sim-drag', 'side-drag');
      if (from && !from.moved && from.off) { off = false; paint(); }   // klik na sbalený sloupec
      from = null;
      store();
    });
    sp.addEventListener('dblclick', () => set(0, true));
    sp.addEventListener('keydown', e => {
      const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
      if (d) { e.preventDefault(); set(off ? (d > 0 ? w || SIDE_W : 1) : width() + d < SIDE_MIN ? 1 : width() + d, true); }
      else if (e.key === 'Enter') { e.preventDefault(); off = !off; paint(); store(); }
    });
  }
  function toggleFull() {
    const pane = $('simPane');
    if (document.fullscreenElement === pane) document.exitFullscreen().catch(() => {});
    else if (pane.requestFullscreen) pane.requestFullscreen().catch(() => box().classList.toggle('sim-max'));
    else box().classList.toggle('sim-max');   // iPhone celou obrazovku pro část stránky neumí
  }

  // Zavření poznámky (closeModal) nebo poznámka bez simulace: iframe zmizí, takže nic neběží na pozadí
  function stop() {
    if (!$('simPane')) return;
    CUR = null; CLOSED = false; IS_CARD = false;
    hide();
    $('simList').hidden = true;
    $('detailContent').before($('sideSplit'));
    box().classList.remove('sim-on', 'sim-card');
  }

  // ── Vložení z editoru ───────────────────────────────────────
  let RESTORE = null;    // vrátí kurzor do editoru
  function insert(restoreFocusAndRange) {
    RESTORE = restoreFocusAndRange;
    $('simPick').innerHTML = Object.entries(SIMS).map(([k, s]) => `<option value="${k}">${esc(s.title)}</option>`).join('');
    $('simAuto').checked = false;
    fillParts();
    openModal('simInsertModal');
  }
  function fillParts() {
    const parts = SIMS[$('simPick').value].parts || [];
    $('simPart').innerHTML = '<option value="">Od začátku</option>' + parts.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('');
    $('simPartRow').hidden = !parts.length;
  }

  let ready = false;
  function setup() {
    if (ready || !$('simPane')) return;
    ready = true;
    setupSplit();
    setupSideSplit();
    $('simFull').addEventListener('click', toggleFull);
    $('simTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-part]');
      if (!b || !CUR) return;
      CUR = { id: CUR.id, part: b.dataset.part };
      open();
    });
    $('simRun').addEventListener('click', () => { CLOSED = false; open(); });
    $('simClose').addEventListener('click', () => { CLOSED = SIDE.matches; hide(); });
    $('simLinks').addEventListener('click', e => {
      const b = e.target.closest('[data-id]'), note = b && NOTES_MAP.get(b.dataset.id);
      if (!note || b.classList.contains('on')) return;
      FROM_LIST = true;
      openNoteDetail($('n-' + note.id), note);
      $('detailContent').scrollTop = 0;
    });
    SIDE.addEventListener('change', () => {
      if (!CUR) return;
      if (!SIDE.matches && !IS_CARD) hide();   // do úzkého okna se vedle textu nevejde
    });
    $('simPick').addEventListener('change', fillParts);
    $('simInsertOk').addEventListener('click', () => {
      const part = $('simPart').value;
      closeModal('simInsertModal');
      RESTORE?.();
      document.execCommand('insertText', false, `[[sim:${$('simPick').value}${part ? '#' + part : ''}${$('simAuto').checked ? '|auto' : ''}]]`);
    });
    COLS.addEventListener('change', () => { if (CUR) placeList(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();

  window.SBSims = { tag, mount, stop, pause, resume, plain, forExport, card, insert };
})();
