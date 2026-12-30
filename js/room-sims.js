// ═══ room-sims.js — simulace vedle otevřené poznámky
// Značka v textu poznámky (v databázi i v editoru zůstává obyčejným textem, nahradí ji až zobrazená poznámka):
//   [[sim:tiskarny]]                 odkaz, po kliknutí se simulace otevře vedle textu
//   [[sim:tiskarny#laserova]]        odkaz rovnou na jednu část
//   [[sim:tiskarny#laserova|auto]]   simulace se otevře spolu s poznámkou
// Poznámka, ve které nic jiného než značka není, je karta simulace: na nástěnce tak vypadá a otevře se rovnou simulace.
// Neznámý název zůstane tak, jak ho někdo napsal. Seznam poznámek vlevo a navazování další poznámky řeší room-flow.js.
//
// Bezpečnost: poznámka nikdy neurčuje adresu, jen název z pevného seznamu SIMS. Soubor běží v <iframe sandbox>
// bez allow-same-origin, takže se nedostane k přihlášení ani k datům místnosti. safe-html.js se kvůli tomu nemění.
//
// Nová simulace: soubor ve složce simulace/ (kroky a ovládání má společné simulace/sim.js) a řádek v SIMS. Co má umět:
//   #cast            otevřít danou část, a na událost hashchange na ni přepnout bez načtení stránky
//   ?embed=1         schovat vlastní nadpis a přepínač částí (lištu kreslí StudyBoard) a vypnout odkazy ven
//   &theme=dark      barevný režim podle motivu StudyBoardu (light / dark)
(function () {
  const SIMS = {
    tiskarny: {
      title: 'Jak tisknou tiskárny', file: 'simulace/tiskarny.html',
      parts: [['jehlickova', 'Jehličková'], ['inkoustova', 'Inkoustová'], ['laserova', 'Laserová'], ['termalni', 'Termální'], ['3d', '3D tisk']],
    },
    podsite: {
      title: 'Maska a podsíť', file: 'simulace/podsite.html',
      parts: [['vypocet', 'Výpočet podsítě'], ['deleni', 'Dělení sítě']],
    },
    switch: {
      title: 'Switch a tabulka MAC adres', file: 'simulace/switch.html',
      parts: [['ukazka', 'Jak se učí'], ['vlastni', 'Pošli rámec']],
    },
    smerovani: {
      title: 'Směrování paketu', file: 'simulace/smerovani.html',
      parts: [['cesta', 'Cesta paketu'], ['tabulka', 'Výběr cesty']],
    },
    osi: {
      title: 'Cesta dat vrstvami', file: 'simulace/osi.html',
    },
    csmacd: {
      title: 'Kolize na síti (CSMA/CD)', file: 'simulace/csmacd.html',
    },
    cykly: {
      title: 'Cykly krok po kroku (C#)', file: 'simulace/cykly.html',
    },
    expozice: {
      title: 'Clona, čas a ISO', file: 'simulace/expozice.html',
      parts: [['foto', 'Vyfoť si'], ['vliv', 'Co dělá co']],
    },
    bezier: {
      title: 'Bézierovy křivky', file: 'simulace/bezier.html',
      parts: [['krivka', 'Jak vzniká'], ['uzly', 'Druhy uzlů']],
    },
  };
  const MARK = /\[\[sim:([a-z0-9-]+)(?:#([a-z0-9-]+))?(\|auto)?\]\]/gi;
  const SIDE = matchMedia('(min-width: 900px)');    // simulace se vejde vedle textu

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
  function idsIn(note) {
    const text = [note?.content, ...(Array.isArray(note?.pages) ? note.pages.map(p => p?.content) : [])].join('\n');
    return [...text.matchAll(MARK)].map(m => find(m[1])?.id).filter(Boolean);
  }
  const has = note => idsIn(note).length > 0;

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

  // ── Obsah simulací ──────────────────────────────────────────
  // Simulace patřící k otevřené poznámce a k těm, které s ní souvisí (karty i odkazy v textu). Dokud žádná neběží,
  // je jejich seznam vpravo vedle textu. Po spuštění ho nahradí řada záložek nad simulací, křížek ho zase vrátí.
  let SET = [];          // id simulací ze SIMS
  const MENU = matchMedia('(min-width: 1100px)');   // užší okno má místo sloupce tlačítko nad textem
  function offer(notes) {
    SET = Object.keys(SIMS).filter(id => notes.some(n => idsIn(n).includes(id)));
    if ($('simMenu')) paintRun();
  }
  function rows(id, cls) {
    const parts = SIMS[id].parts?.length ? SIMS[id].parts : [['', SIMS[id].title]];
    return parts.map(([k, n]) => `<button type="button" class="${cls}" data-sim="${id}" data-part="${k}"${cls === 'sim-tab' ? ` aria-pressed="${id === FRAME._id && k === FRAME._part}"` : ''}>${esc(n)}</button>`).join('');
  }
  function pick(e) {
    const b = e.target.closest('[data-sim]');
    if (!b) return;
    CLOSED = false;
    CUR = { id: b.dataset.sim, part: b.dataset.part };
    open();
    SBFlow.settle();
  }

  // Text se vedle simulace zúží, čtené místo přitom zůstane na očích
  function open() { if (CUR) SBFlow.hold(show); }
  function show() {
    const s = SIMS[CUR.id];
    box().classList.add('sim-on', 'sim-open');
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
    tabs.innerHTML = [CUR.id, ...SET.filter(id => id !== CUR.id)].map((id, i) => (i ? `<span class="sim-tabs-of">${esc(SIMS[id].title)}</span>` : '') + rows(id, 'sim-tab')).join('');
    const on = tabs.querySelector('[aria-pressed="true"]');
    if (on) tabs.scrollLeft = on.offsetLeft - tabs.clientWidth / 2 + on.offsetWidth / 2;
    $('simNewTab').href = s.file + (FRAME._part ? '#' + FRAME._part : '');
    paintRun();
    SBFlow.pages().forEach(flowFreeImagesNarrow);   // sloupec s textem se zúžil
  }
  function hide() {
    kill();
    if (document.fullscreenElement === $('simPane')) document.exitFullscreen().catch(() => {});
    box().classList.remove('sim-max');
    $('simPane').hidden = $('simSplit').hidden = true;
    box().classList.remove('sim-open', 'sim-on');
    paintRun();
  }
  function paintRun() {
    const idle = !FRAME && SET.length > 0, menu = $('simMenu');
    menu.hidden = !(idle && MENU.matches);
    $('simRun').hidden = !idle || MENU.matches;
    box().classList.toggle('sim-idle', !menu.hidden);
    menu.innerHTML = menu.hidden ? '' : '<div class="sim-menu-h">Simulace</div>' + SET.map(id => (SIMS[id].parts?.length ? `<div class="sim-menu-of">${esc(SIMS[id].title)}</div>` : '') + rows(id, 'sim-pick')).join('') + '<p class="sim-hint">Kliknutím se simulace spustí tady vedle textu.</p>';
  }

  // Odkazy v textu: jen kliknutí na ně přepne simulaci, posouvání textu ne
  function wire(root) {
    root.querySelectorAll('.sim-tag').forEach(t => {
      if (!t._sim || t._wired) return;
      t._wired = true;
      t.setAttribute('role', 'button'); t.tabIndex = 0;
      const go = e => { e.stopPropagation(); e.preventDefault(); CLOSED = false; CUR = t._sim; open(); SBFlow.settle(); };
      t.addEventListener('click', go);
      t.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    });
  }
  // Člověk přešel na jinou poznámku, posunutím nebo klikem v seznamu (room-flow.js). Má-li odkaz, spustí se její
  // simulace; bez odkazu běží dál ta poslední. Zavřená křížkem se sama neotevře a na telefonu by zakryla text.
  function follow(page) {
    const tags = [...page.querySelectorAll('.sim-tag')].filter(t => t._sim), auto = tags.find(t => t._auto);
    if (!tags.length && !page._sim) return;
    CUR = page._sim || (auto || tags[0])._sim;
    if (SIDE.matches && !CLOSED) open(); else paintRun();
  }

  // Volá openNoteDetail a renderGuide po vykreslení textu
  function mount(contentEl, note) {
    tag(contentEl);
    const tags = [...contentEl.querySelectorAll('.sim-tag')].filter(t => t._sim);
    const fromList = FROM_LIST; FROM_LIST = false;
    if (Array.isArray(note.pages) && note.pages.length) offer(SBFlow.sims(note));   // návod v pořadí nepokračuje, SBFlow.open se u něj nevolá
    if (!tags.length && !(fromList && CUR)) { stop(); if (SET.length) SBFlow.list(note); return; }
    const auto = tags.find(t => t._auto);
    if (tags.length) CUR = (auto || tags[0])._sim;
    IS_CARD = !!card(note);
    if (auto || IS_CARD) dropLine(auto || tags[0]);
    if (tags.length) { contentEl._sim = CUR; contentEl._auto = !!auto; }   // značka mohla z textu zmizet
    wire(contentEl);
    SBFlow.list(note);
    // Sama se otevře karta a poznámka s volbou auto; při přechodu v seznamu zůstává otevřená ta, která běžela
    if (IS_CARD || (SIDE.matches && !CLOSED && (auto || (fromList && (FRAME || tags.length))))) open(); else hide();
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
      const l = $('detailContent').getBoundingClientRect().left, r = $('simPane').parentElement.getBoundingClientRect().right;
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
  let unfold = () => {};   // rozbalí sbalený sloupec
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
      window.SBFlow?.placeComments();   // při startu ještě načtený není
      sp.setAttribute('aria-valuenow', off ? 0 : w || SIDE_W);
      sp.title = off ? 'Kliknutím sloupec vrátíš' : 'Táhnutím změníš šířku, až ke kraji sloupec sbalíš, dvojklik ji vrátí';
    };
    const column = () => [$('simList'), $('noteToc'), $('guideTree')].find(el => el.parentElement === sp.parentElement && el.offsetWidth);
    const width = () => (off ? 0 : column()?.offsetWidth || w || SIDE_W);
    unfold = () => { if (off) { off = false; paint(); store(); } };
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
    box().classList.remove('sim-on', 'sim-card');
    SBFlow.hideList();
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
    $('simTabs').addEventListener('click', pick);
    $('simMenu').addEventListener('click', pick);
    MENU.addEventListener('change', paintRun);
    $('simRun').addEventListener('click', () => { CLOSED = false; CUR = CUR || { id: SET[0], part: '' }; open(); SBFlow.settle(); });
    $('simClose').addEventListener('click', () => { CLOSED = SIDE.matches; SBFlow.hold(hide); });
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
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();

  // Přehled pro pokyny AI agentovi
  const list = () => Object.entries(SIMS).map(([id, s]) => id + (s.parts?.length ? ` (části ${s.parts.map(p => p[0]).join(', ')})` : '')).join(', ');

  window.SBSims = { list, tag, mount, wire, follow, offer, has, keep: () => { FROM_LIST = true; }, unfold: () => unfold(), stop, pause, resume, plain, forExport, card, insert };
})();
