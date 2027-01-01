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
// Simulace vložené lidmi z místnosti mají název vlastni-<id> a značka nese i jejich titulek: [[sim:vlastni-abc|Titulek]].
// Kód, práva a kontrolu řeší sim-own.js a room-mysims.js; tady se jen ukážou. Nejdřív je vidět, kdo ji vložil, a spustí se až kliknutím.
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
      parts: [['ukazka', 'Jak se učí'], ['vlastni', 'Pošli rámec'], ['hub', 'Hub místo switche']],
    },
    smerovani: {
      title: 'Směrování paketu', file: 'simulace/smerovani.html',
      parts: [['cesta', 'Cesta paketu'], ['tabulka', 'Výběr cesty'], ['zavady', 'Co se pokazí']],
    },
    osi: {
      title: 'Cesta dat vrstvami', file: 'simulace/osi.html',
    },
    csmacd: {
      title: 'Kolize na síti (CSMA/CD)', file: 'simulace/csmacd.html',
      parts: [['kolize', 'Jak vznikne kolize'], ['kratky', 'Moc krátký rámec'], ['full', 'Proč to dnes nehrozí']],
    },
    cykly: {
      title: 'Cykly krok po kroku (C#)', file: 'simulace/cykly.html',
      parts: [['cykly', 'Jak cyklus běží'], ['uprava', 'break a continue']],
    },
    expozice: {
      title: 'Clona, čas a ISO', file: 'simulace/expozice.html',
      parts: [['vliv', 'Co dělá co'], ['foto', 'Vyfoť si']],
    },
    bezier: {
      title: 'Bézierovy křivky', file: 'simulace/bezier.html',
      parts: [['krivka', 'Jak vzniká'], ['ukol', 'Obkresli tvar'], ['uzly', 'Druhy uzlů']],
    },
  };
  // Cvičení, která bývala přímo ve webu a teď je má místnost u sebe (js/sim-own.js). Odkazy [[sim:sql]] vedou na ně.
  const OLD = {
    'sql': { title: 'Databáze SQL',
      parts: [['normalizace', 'Normalizace'], ['tabulky', 'Tabulky'], ['data', 'Data'], ['dotazy', 'Dotazy'], ['spojeni', 'Spojení'], ['pokrocile', 'Pohledy a procedury'], ['zkouska', 'Zkouška']] },
    'sql-editor': { title: 'SQL editor s živými tabulkami' },
    'site': { title: 'Síťová topologie',
      parts: [['zaklad', 'Základ'], ['podsite', 'Podsítě'], ['vlan', 'VLAN'], ['trunk', 'Trunk'], ['router', 'Mezi VLAN'], ['staticke', 'Statické cesty'], ['dynamicke', 'OSPF a RIP'], ['stp', 'STP'], ['etherchannel', 'EtherChannel'], ['zabezpeceni', 'Zabezpečení'], ['wifi', 'Wi-Fi'], ['zkouska', 'Zkouška'], ['nuly', 'Od nuly: dvě oddělení'], ['nuly2', 'Od nuly: dvě pobočky'], ['nuly3', 'Od nuly: škola se zálohou']] },
  };
  for (const k in OLD) SIMS[k] = { ...OLD[k], file: `cviceni/${k}.html` };   // PŘECHOD: než budou v místnosti
  const OWN = {};        // vlastní simulace, na které se narazilo ve značkách: id → { title, parts, own, meta }
  const MARK = /\[\[sim:([a-z0-9-]+)(?:#([a-z0-9-]+))?(\|auto)?(?:\|([^\]|<]{1,200}))?\]\]/gi;
  const info = id => (own(SIMS, id) ? SIMS[id] : OWN[id]);
  const SIDE = matchMedia('(min-width: 900px)');    // simulace se vejde vedle textu

  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // → { id, part } jen pro simulaci ze seznamu, jinak null. Neznámá část = simulace od začátku.
  function find(id, part, title) {
    id = String(id || '').toLowerCase(); part = String(part || '').toLowerCase();
    if (/^vlastni-[a-z0-9]{8,40}$/.test(id)) {
      OWN[id] ||= { title: SBMySims.clean(title) || 'Vlastní simulace', parts: [], own: true };
      return { id, part };
    }
    if (!own(SIMS, id)) {
      if (!own(OLD, id)) return null;
      const now = SBOwn.oldId(id);
      OWN[now] ||= { title: OLD[id].title, parts: OLD[id].parts || [], own: true };
      return { id: now, part: (OLD[id].parts || []).some(p => p[0] === part) ? part : '' };
    }
    return { id, part: (SIMS[id].parts || []).some(p => p[0] === part) ? part : '' };
  }
  const partName = s => (info(s.id).parts || []).find(p => p[0] === s.part)?.[1] || '';
  const label = s => info(s.id).title + (partName(s) ? ' · ' + partName(s) : '');
  // Hledání, seznam a AI: místo značky název simulace
  const plain = text => String(text || '').replace(MARK, (m, id, part, auto, title) => { const s = find(id, part, title); return s ? label(s) : m; });
  // Export: v uloženém souboru simulace neběží, zůstane po ní odkaz
  const forExport = html => String(html || '').replace(MARK, (m, id, part, auto, title) => {
    const s = find(id, part, title);
    if (s && info(s.id).own) return `Simulace: ${esc(label(s))} (spustíš ji ve StudyBoardu)`;
    return s ? `Simulace: <a href="${esc(new URL(SIMS[s.id].file, location.href).href + (s.part ? '#' + s.part : ''))}">${esc(label(s))}</a>` : m;
  });
  // Karta simulace: v poznámce není nic než jedna značka → { id, part, title }
  function card(note) {
    if (!note || (Array.isArray(note.pages) && note.pages.length)) return null;
    const raw = String(note.content || '');
    if (!raw.includes('[[sim:') || /<(img|table|hr)\b/i.test(raw)) return null;
    const text = raw.replace(/<[^>]*>|&nbsp;/g, ' ').trim();
    const m = [...text.matchAll(MARK)];
    const s = m.length === 1 && m[0][0] === text ? find(m[0][1], m[0][2], m[0][4]) : null;
    return s && { ...s, title: info(s.id).title, partName: partName(s), own: !!info(s.id).own };
  }
  function idsIn(note) {
    const text = [note?.content, ...(Array.isArray(note?.pages) ? note.pages.map(p => p?.content) : [])].join('\n');
    return [...text.matchAll(MARK)].map(m => find(m[1], '', m[4])?.id).filter(Boolean);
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
        const s = find(m[1], m[2], m[4]);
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

  function theme() {
    const bg = getComputedStyle(box()).backgroundColor.match(/[\d.]+/g) || [0, 0, 0];
    return bg[0] * .299 + bg[1] * .587 + bg[2] * .114 < 128 ? 'dark' : 'light';
  }
  // Barvy motivu StudyBoardu, stejné pořadí jako v js/practice.js
  const barvy = () => encodeURIComponent(['bg', 'bg-2', 'bg-3', 'border-strong', 'text', 'text-muted', 'accent', 'on-accent', 'danger', 'success'].map(k => getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim()).join('|'));
  const frameUrl = () => new URL(`${SIMS[CUR.id].file}?embed=1&theme=${theme()}&b=${barvy()}&v=${APP_VERSION}`, location.href).href;
  function kill() { if (FRAME) (FRAME._end || (() => FRAME.remove()))(); FRAME = null; }

  // ── Vlastní simulace ────────────────────────────────────────
  // Místo rámu je nejdřív úvodní obrazovka se jménem autora. Kód se čte z databáze až po kliknutí na Spustit;
  // kdo si stejnou verzi už jednou pustil, tomu se spustí rovnou.
  function ownStart(id, part) {
    const el = document.createElement('div'), s = OWN[id];
    el.className = 'sim-start';
    el._id = id; el._part = part;
    el.textContent = 'Načítám…';
    FRAME = el;
    $('simBody').append(el);
    SBMySims.meta(id).then(m => {
      if (FRAME !== el) return;
      s.meta = m;
      if (!m) { el.innerHTML = '<p>Tahle simulace v místnosti není. Buď ji někdo smazal, nebo je poznámka z jiné místnosti.</p>'; return; }
      s.title = m.title; s.parts = m.parts;
      if (!el._part || !m.parts.some(p => p[0] === el._part)) el._part = m.parts[0]?.[0] || '';
      heads();
      if (m.off && !SBMySims.canChange(m)) { el.innerHTML = '<p>Vlastník místnosti tuhle simulaci vypnul.</p>'; return; }
      if (SBMySims.isOk(m)) { ownRun(el, m); return; }
      el.innerHTML = `<h3>${esc(m.title)}</h3><p>${m.authorId === ME.uid ? 'Tvoje simulace' : 'Vložil(a) ' + esc(memberName(m.authorId))}${m.updatedBy && m.updatedBy !== m.authorId ? ', naposledy upravil(a) ' + esc(memberName(m.updatedBy)) : ''}</p><button type="button" class="btn btn-primary">Spustit</button><p class="sim-hint">Běží odděleně, k tvému účtu ani k poznámkám se nedostane. Nepiš do ní hesla ani osobní údaje.</p>`;
      el.querySelector('button').addEventListener('click', () => ownRun(el, m));
    }).catch(e => { if (FRAME === el) el.textContent = 'Simulaci se nepodařilo načíst: ' + (navigator.onLine ? e.message : 'jsi bez internetu.'); });
  }
  async function ownRun(el, m) {
    el.textContent = 'Spouštím…';
    try {
      const src = await SBMySims.code(m.id);
      if (FRAME !== el) return;
      if (!src) { el.textContent = 'Simulace nemá žádný kód.'; return; }
      SBMySims.setOk(m);
      const f = SBMySims.frame(src, { part: el._part, theme: theme(), title: m.title, key: SBMySims.keyOf(m.id), on: x => {
        if (!x.part || FRAME !== f || x.part === f._part || !m.parts.some(p => p[0] === x.part)) return;
        f._part = x.part; CUR = { id: m.id, part: x.part }; heads();   // část přepnula simulace sama
      } });
      f._id = m.id; f._part = el._part;
      el.replaceWith(f);
      FRAME = f;
    } catch (e) { if (FRAME === el) el.textContent = e.code === 'permission-denied' ? 'Vlastník místnosti tuhle simulaci vypnul.' : 'Simulaci se nepodařilo načíst: ' + e.message; }
  }
  // Řádek pod nadpisem: kdo ji vložil a co s ní smím udělat
  function ownBar() {
    const m = CUR && OWN[CUR.id]?.meta, bar = $('simBy');
    bar.hidden = !m;
    if (!m) return;
    const b = (act, t) => `<button type="button" data-own="${act}">${t}</button>`;
    bar.innerHTML = `<span>${m.off ? '<b>Vypnutá.</b> ' : ''}${m.authorId === ME.uid ? 'Tvoje vlastní simulace' : 'Vložil(a) ' + esc(memberName(m.authorId)) + ' · nepiš do ní hesla'}</span>`
      + (SBMySims.canChange(m) ? b('edit', 'Upravit') + (MY_ROLE === 'owner' ? b('off', m.off ? 'Zapnout' : 'Vypnout') : '') + b('del', 'Smazat') : '');
  }
  async function ownAct(e) {
    const act = e.target.closest('[data-own]')?.dataset.own, m = CUR && OWN[CUR.id]?.meta;
    if (!act || !m) return;
    try {
      if (act === 'edit') return void SBMySims.edit(m);
      if (act === 'off') {
        await SBMySims.setOff(m, !m.off);
        logActivity('note', `${m.off ? 'vypnul' : 'zapnul'} simulaci „${m.title}"`);
        toast(m.off ? 'Vypnutá, ostatní ji nespustí.' : 'Zapnutá pro všechny v místnosti.');
        return ownBar();
      }
      if (!await sbConfirm(`Smazat simulaci „${m.title}“ pro všechny? Vrátit to nejde. V poznámkách po ní zůstane odkaz, který nic nespustí.`, { ok: 'Smazat', danger: true })) return;
      await SBMySims.remove(m);
      logActivity('note', `smazal simulaci „${m.title}"`);
      reload(m.id);
    } catch (err) { toast('Nepovedlo se: ' + (err.code === 'permission-denied' ? 'na tohle nemáš právo.' : err.message)); }
  }
  function reload(id) {
    if (OWN[id]) OWN[id].meta = null;
    if (FRAME?._id === id) { const part = FRAME._part; kill(); CUR = { id, part }; show(); }
  }

  // ── Obsah simulací ──────────────────────────────────────────
  // Simulace patřící k otevřené poznámce a k těm, které s ní souvisí (karty i odkazy v textu). Dokud žádná neběží,
  // je jejich seznam vpravo vedle textu. Po spuštění ho nahradí řada záložek nad simulací, křížek ho zase vrátí.
  let SET = [];          // id simulací ze SIMS
  const MENU = matchMedia('(min-width: 1100px)');   // užší okno má místo sloupce tlačítko nad textem
  function offer(notes) {
    const used = new Set(notes.flatMap(idsIn));
    SET = [...Object.keys(SIMS).filter(id => used.has(id)), ...[...used].filter(id => !own(SIMS, id))];
    if ($('simMenu')) paintRun();
  }
  function rows(id, cls) {
    const parts = info(id).parts?.length ? info(id).parts : [['', info(id).title]];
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
    const s = info(CUR.id);
    box().classList.add('sim-on', 'sim-open');
    if (FRAME && FRAME._id === CUR.id) {
      // Stejná simulace, jiná část: jen se změní část adresy za #, rozehraná stránka se nenačítá znovu
      if (CUR.part && FRAME._part !== CUR.part) {
        if (!s.own) FRAME.contentWindow.location.replace(FRAME._url + '#' + CUR.part);
        else FRAME._go?.(CUR.part);
      }
      FRAME._part = CUR.part || FRAME._part;
    } else if (s.own) {
      kill();
      ownStart(CUR.id, CUR.part);
    } else {
      kill();
      FRAME = document.createElement('iframe');
      FRAME.className = 'sim-frame';
      FRAME.setAttribute('sandbox', 'allow-scripts' + (/^cviceni\/site\./.test(s.file) ? ' allow-downloads' : ''));
      FRAME.referrerPolicy = 'no-referrer';
      FRAME.title = 'Simulace: ' + s.title;
      FRAME._id = CUR.id;
      FRAME._url = frameUrl();
      FRAME._part = CUR.part || (s.parts?.[0]?.[0] ?? '');
      FRAME.src = FRAME._url + (FRAME._part ? '#' + FRAME._part : '');
      $('simBody').append(FRAME);
    }
    $('simPane').hidden = $('simSplit').hidden = false;
    heads();
    paintRun();
    SBFlow.pages().forEach(flowFreeImagesNarrow);   // sloupec s textem se zúžil
  }
  function heads() {
    const s = info(CUR.id);
    $('simName').textContent = s.title;
    ownBar();
    const tabs = $('simTabs');
    tabs.innerHTML = [CUR.id, ...SET.filter(id => id !== CUR.id)].map((id, i) => (i ? `<span class="sim-tabs-of">${esc(info(id).title)}</span>` : '') + rows(id, 'sim-tab')).join('');
    const on = tabs.querySelector('[aria-pressed="true"]');
    if (on) tabs.scrollLeft = on.offsetLeft - tabs.clientWidth / 2 + on.offsetWidth / 2;
    $('simNewTab').hidden = !!s.own;   // mimo oddělený rám se vlastní simulace nespouští
    if (!s.own) $('simNewTab').href = s.file + (FRAME._part ? '#' + FRAME._part : '');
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
    menu.innerHTML = menu.hidden ? '' : '<div class="sim-menu-h">Simulace</div>' + SET.map(id => (info(id).parts?.length ? `<div class="sim-menu-of">${esc(info(id).title)}</div>` : '') + rows(id, 'sim-pick')).join('') + '<p class="sim-hint">Kliknutím se simulace spustí tady vedle textu.</p>';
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
    openInsert(false);
    if (SBMySims.canAdd()) SBMySims.open((id, title) => put(SBMySims.mark(id, title, '', $('simAuto').checked)));
  }
  function openInsert(mine) {
    $('simKind').hidden = mine || !SBMySims.canAdd();   // při úpravě vlastní simulace není co přepínat
    $('simInsertTitle').textContent = mine ? 'Upravit simulaci' : 'Přidat simulaci';
    $('simAutoRow').hidden = mine;
    kind(mine);
    openModal('simInsertModal');
  }
  function kind(mine) {
    $('simInsertModal').classList.toggle('mine', mine);
    $('simKind').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.kind === 'mine') === mine)));
  }
  function put(text) { RESTORE?.(); document.execCommand('insertText', false, text); }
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
    $('simBy').addEventListener('click', ownAct);
    $('simKind').addEventListener('click', e => { const b = e.target.closest('[data-kind]'); if (b) kind(b.dataset.kind === 'mine'); });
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
      put(`[[sim:${$('simPick').value}${part ? '#' + part : ''}${$('simAuto').checked ? '|auto' : ''}]]`);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup);
  else setup();

  // Přehled pro pokyny AI agentovi
  const list = () => Object.entries(SIMS).map(([id, s]) => id + (s.parts?.length ? ` (části ${s.parts.map(p => p[0]).join(', ')})` : '')).join(', ');

  window.SBSims = { list, tag, mount, wire, follow, offer, has, keep: () => { FROM_LIST = true; }, unfold: () => unfold(), stop, pause, resume, plain, forExport, card, insert, openInsert, reload };
})();
