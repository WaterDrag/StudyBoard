// ═══ practice.js — sekce Simulace nad kartičkami (stránka Procvičování: záložka na hlavní stránce i v místnosti)
// Cvičení přidávají lidé v místnosti tlačítkem Přidat cvičení, novou verzi webu k tomu nikdo nepotřebuje. Vidí je jen
// členové té místnosti. Uložení, kontrola, oddělený rám a zprávy, které cvičení posílá, jsou v js/sim-own.js.
//   SBPractice.mount(el, user)   vykreslí do el sekci, která jde skrýt (pamatuje se v localStorage sb_simsoff)
//   SBPractice.rooms(list)       místnosti člověka [{ id, room: data z databáze }]; jejich cvičení se načtou, až když je sekce vidět
// Splnění se ukládá do users/{uid}.sims.{klíč} = { n, at }, jednou za otevření; klíč viz SBOwn.keyOf.
(function () {
  'use strict';
  const O = window.SBOwn, OFF = 'sb_simsoff';
  // PŘECHOD: cvičení z webu se ukazují, dokud je nemá některá z místností
  const WEB = [
    { id: 'sql', web: true, title: 'Databáze SQL', kind: 'Praktická maturita, okruh 6', task: 'Slož zkoušku nanečisto celou zpaměti' },
    { id: 'sql-editor', web: true, title: 'SQL editor s živými tabulkami', kind: 'Praktická maturita, okruh 6', task: 'Od prázdné databáze postav dvě propojené tabulky s daty, bez chyb' },
    { id: 'site', web: true, title: 'Síťová topologie', kind: 'Praktická maturita, okruh 1', task: 'Ve Zkoušce postav celou síť bez ukázaného řešení' },
  ];
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let EL = null, ME = null, DONE = {}, OPEN = null;
  let ROOMS = [], HAVE = {};       // HAVE: id místnosti → její cvičení (null = načítá se)
  let SEEN = false;                // sekce už byla vidět
  const off = () => { try { return localStorage.getItem(OFF) === '1'; } catch (_) { return false; } };
  const key = s => (s.web ? s.id : O.keyOf(s.id));
  const roomOf = s => ROOMS.find(r => r.id === s.roomId);
  const role = r => (r?.room.roles || {})[ME.uid];
  const canAdd = r => role(r) === 'owner' || (role(r) === 'editor' && !ME.isAnonymous);
  const canChange = s => !s.web && (role(roomOf(s)) === 'owner' || (role(roomOf(s)) === 'editor' && s.authorId === ME.uid));
  const author = s => { const m = (roomOf(s)?.room.members || {})[s.authorId] || {}; return s.authorId === ME.uid ? 'Tvoje cvičení' : 'Přidal(a) ' + (m.displayName || 'další člen'); };
  const say = t => { if (typeof toast === 'function') toast(t); };
  const errText = e => (e.code === 'permission-denied' ? 'na tohle nemáš v téhle místnosti právo.' : e.message);

  function list() {
    const mine = ROOMS.flatMap(r => HAVE[r.id] || []).filter(s => !s.off || canChange(s));
    return [...mine, ...WEB.filter(w => !mine.some(s => key(s) === w.id))];
  }
  function draw() {
    if (!EL) return;
    const hid = off(), L = list(), goals = L.filter(s => s.task), ok = goals.filter(s => DONE[key(s)]).length, many = ROOMS.length > 1;
    const wait = !L.length && (!SEEN || ROOMS.some(r => HAVE[r.id] === null));
    EL.innerHTML = `<div class="section-head pr-head"><h2>Simulace</h2><span class="pr-sum">${goals.length ? `Splněno ${ok} z ${goals.length}` : ''}</span>
        ${ROOMS.some(canAdd) ? '<button type="button" class="btn btn-secondary btn-sm" data-pr-add>Přidat cvičení</button>' : ''}
        ${L.length ? `<button type="button" class="btn btn-ghost btn-sm" data-pr-toggle aria-expanded="${!hid}">${hid ? 'Zobrazit' : 'Skrýt'}</button>` : ''}</div>
      ${L.length ? '' : `<p class="pr-none">${wait ? 'Načítám…' : 'Zatím tu žádné cvičení není. Přidat ho může každý, kdo smí v místnosti psát, a uvidí ho její členové.'}</p>`}
      <div class="pr-grid"${hid || !L.length ? ' hidden' : ''}>${L.map(s => {
        const done = DONE[key(s)], where = many && !s.web ? roomOf(s)?.room.name : '';
        return `<button type="button" class="pr-card" data-sim="${esc(s.id)}" data-room="${esc(s.roomId || '')}">
        <span class="pr-kind">${esc([s.kind, where].filter(Boolean).join(' · '))}</span><b>${esc(s.title)}</b><span class="pr-task">${esc(s.task)}</span>
        ${s.off ? '<span class="pr-state">Vypnuté</span>' : s.task || done ? `<span class="pr-state${done ? ' ok' : ''}">${done ? '✓ Splněno' : 'Nesplněno'}</span>` : ''}</button>`;
      }).join('')}</div>`;
    EL.querySelector('[data-pr-toggle]')?.addEventListener('click', () => {
      try { localStorage.setItem(OFF, off() ? '0' : '1'); } catch (_) { /* nic */ }
      draw(); EL.querySelector('[data-pr-toggle]').focus();
    });
    EL.querySelector('[data-pr-add]')?.addEventListener('click', () => form());
    EL.querySelectorAll('[data-sim]').forEach(b => { b.onclick = () => open(list().find(s => s.id === b.dataset.sim && (s.roomId || '') === b.dataset.room)); });
  }

  // ── Cvičení z místností ─────────────────────────────────────
  async function load(r, again) {
    if (!again && r.id in HAVE) return;
    HAVE[r.id] ||= null;
    try {
      const s = await O.room(r.id).collection('sims').where('practice', '==', true).get();
      HAVE[r.id] = s.docs.map(d => ({ ...O.tidy(O.PRE + d.id, d.data()), roomId: r.id })).sort((a, b) => sbNameCmp(a.kind + a.title, b.kind + b.title));
    } catch (e) { console.warn('[practice]', e); HAVE[r.id] ||= []; }
    draw();
  }
  function rooms(l) {
    ROOMS = l;
    draw();
    if (SEEN) ROOMS.forEach(r => load(r));
  }

  // ── Okno s cvičením ─────────────────────────────────────────
  // Barvy motivu pro cvičení z webu, pořadí čte každé cvičení v cviceni/ (parametr b)
  const barvy = () => encodeURIComponent(['bg', 'bg-2', 'bg-3', 'border-strong', 'text', 'text-muted', 'accent', 'on-accent', 'danger', 'success'].map(k => getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim()).join('|'));
  function open(s) {
    if (!s || OPEN) return;
    const ov = document.createElement('div');
    ov.className = 'pr-over';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Simulace: ' + s.title);
    const act = (k, t) => `<button type="button" data-act="${k}">${t}</button>`;
    ov.innerHTML = `<div class="pr-box"><div class="pr-bar"><div><b>${esc(s.title)}</b><span class="pr-goal" role="status"></span></div>
      ${s.web ? '' : `<div class="sim-by"><span>${esc(author(s))}${s.authorId === ME.uid ? '' : ' · nepiš do něj hesla'}</span>${canChange(s) ? act('edit', 'Upravit') + (role(roomOf(s)) === 'owner' ? act('off', s.off ? 'Zapnout' : 'Vypnout') : '') + act('del', 'Smazat') : ''}</div>`}
      <button type="button" class="modal-close" aria-label="Zavřít simulaci">✕</button></div><div class="sim-tabs" hidden></div><div class="pr-body"></div>${['left', 'right'].map((k, i) => `<div class="note-size" style="${k}:-14px" role="separator" aria-orientation="vertical" aria-label="Šířka okna simulace" title="Táhnutím změníš šířku okna, dvojklik ji vrátí"${i ? ' tabindex="0"' : ''}></div>`).join('')}</div>`;
    sizes(ov.firstElementChild);
    OPEN = { s, ov, f: null, from: document.activeElement, part: '' };   // bez části si cvičení otevře tu, kde člověk skončil
    goal(false);
    ov.querySelector('.modal-close').onclick = close;
    ov.onclick = e => { if (e.target === ov) close(); };
    ov.querySelector('.sim-by')?.addEventListener('click', e => { const a = e.target.closest('[data-act]')?.dataset.act; if (a) change(s, a); });
    ov.querySelector('.sim-tabs').addEventListener('click', e => { const p = e.target.closest('[data-part]')?.dataset.part; if (p) { OPEN.part = p; OPEN.f?._go(p); tabs(); } });
    document.body.append(ov);
    document.documentElement.classList.add('pr-lock');
    ov.querySelector('.modal-close').focus();
    if (s.web) return webFrame();
    if (O.isOk(s)) return run();
    // Poprvé je nejdřív vidět, kdo cvičení přidal; kód se stáhne a spustí až kliknutím
    const b = ov.querySelector('.pr-body');
    b.innerHTML = `<div class="sim-start"><h3>${esc(s.title)}</h3><p>${esc(author(s))}</p><button type="button" class="btn btn-primary">Spustit</button><p class="sim-hint">Běží odděleně, k tvému účtu ani k poznámkám se nedostane. Nepiš do něj hesla ani osobní údaje.</p></div>`;
    b.querySelector('button').onclick = run;
  }
  function webFrame() {
    const { s, ov } = OPEN, f = document.createElement('iframe');
    f.className = 'sim-frame'; f.title = 'Simulace: ' + s.title; f.referrerPolicy = 'no-referrer';
    f.setAttribute('sandbox', 'allow-scripts' + (s.id === 'site' ? ' allow-downloads' : ''));
    f.src = `cviceni/${s.id}.html?theme=${O.theme(document.body)}&b=${barvy()}&v=${APP_VERSION}`;
    ov.querySelector('.pr-body').append(f);
    const text = 'sb_simtext_' + s.id;
    const listen = e => {
      if (e.source !== f.contentWindow || !e.source || !e.data) return;
      if (e.data.sbDone === 1) return done();
      try {
        if (typeof e.data.sbSave === 'string' && e.data.sbSave.length < 100000) localStorage.setItem(text, e.data.sbSave);
        if (e.data.sbLoad === 1) e.source.postMessage({ sbText: localStorage.getItem(text) || '' }, '*');
      } catch (_) { /* bez localStorage se práce jen neuloží */ }
    };
    addEventListener('message', listen);
    f._end = () => { removeEventListener('message', listen); f.remove(); };
    OPEN.f = f;
  }
  async function run() {
    const me = OPEN, { s, ov } = me, b = ov.querySelector('.pr-body');
    b.innerHTML = '<div class="sim-start">Spouštím…</div>';
    try {
      const src = await O.code(s.roomId, s.id);
      if (OPEN !== me) return;
      if (!src) { b.firstChild.textContent = 'Cvičení nemá žádný kód.'; return; }
      O.setOk(s);
      me.f = O.frame(src, { part: me.part, theme: O.theme(document.body), title: s.title, key: key(s), on: m => {
        if (OPEN !== me) return;
        if (m.done) done();
        else if (m.ownTabs) { me.ownTabs = true; tabs(); }
        else if (m.part && s.parts.some(p => p[0] === m.part)) { me.part = m.part; tabs(); }
      } });
      b.replaceChildren(me.f);
      tabs();
    } catch (e) { if (OPEN === me) b.firstChild.textContent = 'Cvičení se nepodařilo načíst: ' + (navigator.onLine ? errText(e) : 'jsi bez internetu.'); }
  }
  function tabs() {
    const t = OPEN.ov.querySelector('.sim-tabs'), p = OPEN.s.parts;
    t.hidden = p.length < 2 || !!OPEN.ownTabs;
    t.innerHTML = p.map(([k, n]) => `<button type="button" class="sim-tab" data-part="${k}" aria-pressed="${k === (OPEN.part || p[0][0])}">${esc(n)}</button>`).join('');
  }
  // Šířka okna: táhnutí za okraj jako u otevřené poznámky (setupSize v js/room-flow.js). Jedna pro všechna cvičení.
  function sizes(box) {
    const KEY = 'sb_sim_w';
    const set = w => { if (w) box.style.setProperty('--pr-w', w + 'px'); else box.style.removeProperty('--pr-w'); };
    const store = w => { try { if (w) localStorage.setItem(KEY, w); else localStorage.removeItem(KEY); } catch (_) { /* nic */ } };
    const size = w => { w = Math.round(Math.min(innerWidth - 32, Math.max(700, w))); set(w); return w; };
    try { set(+localStorage.getItem(KEY) || 0); } catch (_) { /* nic */ }
    box.querySelectorAll('.note-size').forEach(h => {
      let grab = 0, w = 0;
      h.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault(); h.setPointerCapture(e.pointerId);
        grab = box.offsetWidth / 2 - Math.abs(e.clientX - innerWidth / 2); w = 0;
        box.classList.add('size-drag');   // iframe by jinak spolkl pohyb myši
      });
      h.addEventListener('pointermove', e => {
        if (!h.hasPointerCapture(e.pointerId)) return;
        const n = 2 * (Math.abs(e.clientX - innerWidth / 2) + grab);
        if (w || Math.abs(n - box.offsetWidth) >= 6) w = size(n);
      });
      h.addEventListener('lostpointercapture', () => {
        box.classList.remove('size-drag');
        if (!w) return;
        store(w);
        // Puštění myši vedle okna nesmí platit za kliknutí, které ho zavře
        const eat = e => { e.stopPropagation(); e.preventDefault(); };
        addEventListener('click', eat, { capture: true, once: true });
        setTimeout(() => removeEventListener('click', eat, true), 50);
      });
      h.addEventListener('dblclick', () => { set(0); store(0); });
      h.addEventListener('keydown', e => {
        const d = { ArrowLeft: -40, ArrowRight: 40 }[e.key];
        if (d) { e.preventDefault(); store(size(box.offsetWidth + d)); }
      });
    });
  }
  function goal(now) {
    const { s, ov } = OPEN, g = ov.querySelector('.pr-goal');
    g.textContent = now ? '✓ Úkol splněný!' : s.task ? 'Úkol: ' + s.task + (DONE[key(s)] ? ' (už splněno)' : '') : '';
    g.classList.toggle('ok', now);
  }
  function done() {
    if (OPEN.hit) return;
    OPEN.hit = true;   // jednou za otevření
    const id = key(OPEN.s), FV = firebase.firestore.FieldValue;
    DONE[id] = { n: (DONE[id]?.n || 0) + 1 };
    goal(true);
    firebase.firestore().collection('users').doc(ME.uid).set({ sims: { [id]: { n: FV.increment(1), at: FV.serverTimestamp() } } }, { merge: true })
      .catch(err => say('Splnění se neuložilo: ' + err.message));
  }
  function close() {
    if (!OPEN) return;
    const { ov, s, f } = OPEN;
    f?._end(); ov.remove(); OPEN = null;
    document.documentElement.classList.remove('pr-lock');
    draw(); [...EL.querySelectorAll('[data-sim]')].find(b => b.dataset.sim === s.id && b.dataset.room === (s.roomId || ''))?.focus();
  }
  // Escape nejdřív patří potvrzovacímu oknu (js/dialogs.js), když je nad cvičením otevřené
  addEventListener('keydown', e => { if (OPEN && e.key === 'Escape' && !document.querySelector('.sbd-wrap')) { e.stopPropagation(); close(); } }, true);

  // ── Úprava, vypnutí a smazání ───────────────────────────────
  function log(roomId, text) {
    if (ME.isAnonymous) return;
    O.room(roomId).collection('activity').add({ type: 'note', text, byUid: ME.uid, byName: ME.displayName || ME.email || 'Někdo', at: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => {});
  }
  async function change(s, act) {
    const r = roomOf(s);
    try {
      if (act === 'edit') { const src = await O.code(s.roomId, s.id); close(); return form(s, src); }
      if (act === 'off') {
        await O.setOff(s.roomId, s.id, !s.off);
        log(s.roomId, `${s.off ? 'zapnul' : 'vypnul'} cvičení „${s.title}"`);
        say(s.off ? 'Zapnuté pro všechny v místnosti.' : 'Vypnuté, ostatní ho neuvidí.');
      } else {
        if (!await sbConfirm(`Smazat cvičení „${s.title}“ pro všechny v místnosti?\nVrátit to nejde. Kdo ho má splněné, tomu splnění zůstane. Odkazy na něj v poznámkách přestanou fungovat.`, { ok: 'Smazat', danger: true })) return;
        await O.remove(s.roomId, s.id);
        log(s.roomId, `smazal cvičení „${s.title}"`);
      }
      close(); load(r, true);
    } catch (e) { say('Nepovedlo se: ' + errText(e)); }
  }

  // ── Přidat nebo upravit cvičení ─────────────────────────────
  function form(s, code) {
    const can = ROOMS.filter(canAdd), ov = document.createElement('div');
    ov.className = 'modal-overlay pr-form';
    const field = (id, label, html, note = '') => `<div class="form-group"><label class="label" for="${id}">${label}</label>${html}${note && `<p class="sim-hint">${note}</p>`}</div>`;
    const input = (id, max, v, ph = '') => `<input type="text" id="${id}" class="input" maxlength="${max}" autocomplete="off" value="${esc(v || '')}" placeholder="${ph}">`;
    ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="prfTitle"><div class="modal-header"><h3 id="prfTitle">${s ? 'Upravit cvičení' : 'Přidat cvičení'}</h3><button type="button" class="modal-close" data-x aria-label="Zavřít">✕</button></div>
      ${!s && can.length > 1 ? field('prfRoom', 'Místnost', `<select id="prfRoom" class="input"><option value="">Vyber místnost</option>${can.map(r => `<option value="${esc(r.id)}">${esc(r.room.name || 'Místnost')}</option>`).join('')}</select>`, 'Cvičení uvidí jen členové téhle místnosti.') : `<p class="sim-hint">Cvičení uvidí jen členové místnosti ${esc((s ? roomOf(s) : can[0]).room.name || '')}.</p>`}
      ${field('prfFile', 'HTML soubor s cvičením', '<input type="file" id="prfFile" class="input" accept=".html,.htm,text/html">')}
      ${field('prfCode', 'Nebo sem vlož kód', '<textarea id="prfCode" class="input my-sim-code" rows="5" spellcheck="false" autocomplete="off" placeholder="&lt;!DOCTYPE html&gt; …"></textarea>')}
      ${field('prfName', 'Název', input('prfName', 80, s?.title))}
      ${field('prfKind', 'Předmět nebo téma', input('prfKind', 80, s?.kind, 'třeba Praktická maturita, okruh 6'))}
      ${field('prfTask', 'Úkol na splnění (nepovinný)', input('prfTask', 200, s?.task), 'Cvičení samo ohlásí, když ho student splní. Jak na to, je v zadání pro AI.')}
      <details class="my-sim-how"><summary>Jak takové cvičení vyrobit</summary><p>Cvičení je jeden HTML soubor do ${O.MAX / 1000} kB, který nic nestahuje z internetu. Nejrychlejší je nechat si ho napsat od AI: zkopíruj zadání, doplň téma a úkol a hotový kód vlož sem.</p><button type="button" class="btn btn-secondary" data-prompt>Zkopírovat zadání pro AI</button></details>
      <div class="my-sim-msg" role="status"></div><div class="my-sim-view" hidden></div>
      <div class="modal-footer"><button type="button" class="btn btn-secondary" data-x>Zrušit</button><button type="button" class="btn btn-primary" data-ok>Zkontrolovat</button></div></div>`;
    const $ = q => ov.querySelector(q), view = $('.my-sim-view'), ok = $('[data-ok]'), from = document.activeElement;
    let passed = null, turn = 0;   // passed: zkontrolovaný kód; po změně se kontroluje znovu
    const msg = (html, kind = '') => { const m = $('.my-sim-msg'); m.innerHTML = html; m.className = 'my-sim-msg ' + kind; if (kind) m.scrollIntoView({ block: 'nearest' }); };
    const fail = l => msg('<b>Cvičení se neuložilo, oprav:</b><ul>' + l.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>', 'bad');
    const endTrial = () => { view._frame?._end(); view._frame = null; view.hidden = true; };
    const dirty = () => { turn++; passed = null; endTrial(); msg(''); ok.textContent = 'Zkontrolovat'; ok.disabled = false; };
    const shut = () => { turn++; endTrial(); removeEventListener('keydown', onKey, true); ov.remove(); from?.focus?.(); };
    const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.sbd-wrap')) { e.stopPropagation(); shut(); } };
    async function submit() {
      const src = $('#prfCode').value;
      if (!passed || passed.src !== src) {
        const t = ++turn, c = O.check(src);
        if (!$('#prfName').value.trim()) $('#prfName').value = c.title;
        if (c.bad.length) { endTrial(); return fail(c.bad); }
        ok.disabled = true; msg('Zkouším ho spustit…');
        view._frame?._end(); view.hidden = false;
        const r = await O.trial(src, c.parts, view);
        if (t !== turn || r.stale) return;
        ok.disabled = false;
        if (r.errs.length) return fail(r.errs);
        passed = { src, parts: c.parts, size: c.bytes };
        msg('Kontrola prošla. Podívej se na náhled, jestli cvičení dělá, co má, a ulož ho. Správnost látky kontrola nepozná.', 'ok');
        ok.textContent = 'Uložit';
        return;
      }
      const title = O.clean($('#prfName').value), kind = O.line($('#prfKind').value, 80), task = O.line($('#prfTask').value, 200), roomId = s?.roomId || $('#prfRoom')?.value || (can.length === 1 ? can[0].id : '');
      if (!roomId) { msg('Vyber místnost, do které cvičení patří.', 'bad'); $('#prfRoom').focus(); return; }
      if (!title) { msg('Napiš název cvičení.', 'bad'); $('#prfName').focus(); return; }
      if (task && !src.includes('sbDone')) { msg('Cvičení má úkol, ale v kódu chybí zpráva o splnění (sbDone), takže by zůstalo pořád nesplněné. Doplň ji podle zadání pro AI, nebo nech úkol prázdný.', 'bad'); return; }
      ok.disabled = true;
      try {
        await O.save(roomId, s?.id, ME.uid, { title, parts: passed.parts, size: passed.size, practice: true, kind, task }, src);
        log(roomId, `${s ? 'upravil' : 'přidal'} cvičení „${title}"`);
        shut(); say(s ? 'Cvičení uložené ✓' : 'Cvičení přidané, vidí ho členové místnosti ✓');
        load(ROOMS.find(r => r.id === roomId), true);
      } catch (e) { ok.disabled = false; msg('Uložit se nepovedlo: ' + esc(errText(e)), 'bad'); }
    }
    $('#prfCode').value = code || '';
    $('#prfCode').addEventListener('input', dirty);
    $('#prfFile').addEventListener('change', async e => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > O.MAX * 3) { dirty(); return fail([`Soubor má ${Math.ceil(f.size / 1000)} kB, vejde se nejvýš ${O.MAX / 1000} kB.`]); }
      $('#prfCode').value = await f.text();
      dirty(); submit();
    });
    $('[data-prompt]').onclick = async () => {
      try { await navigator.clipboard.writeText(O.prompt(true)); say('Zadání zkopírováno, vlož ho do AI a doplň téma a úkol.'); }
      catch (_) { $('#prfCode').value = O.prompt(true); dirty(); msg('Zkopírovat se nepodařilo, zadání je v poli s kódem. Zkopíruj ho odtud.'); }
    };
    ok.onclick = submit;
    ov.querySelectorAll('[data-x]').forEach(b => { b.onclick = shut; });
    addEventListener('keydown', onKey, true);
    document.body.append(ov);
    void ov.offsetWidth; ov.classList.add('open');   // přechod jako u ostatních oken
    ($('#prfRoom') || $('#prfFile')).focus();
  }

  function mount(el, user) {
    if (!el) return;
    EL = el; ME = user;
    draw();
    new IntersectionObserver((en, io) => {
      if (!en.some(x => x.isIntersecting)) return;
      io.disconnect(); SEEN = true; draw(); ROOMS.forEach(r => load(r));
    }).observe(el);
    firebase.firestore().collection('users').doc(user.uid).get().then(s => { DONE = { ...((s.exists && s.data().sims) || {}), ...DONE }; draw(); }).catch(() => {});
  }
  window.SBPractice = { mount, rooms };
})();
