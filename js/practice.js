// ═══ practice.js — sekce Simulace nad kartičkami (stránka Procvičování: záložka na hlavní stránce i v místnosti)
// SBPractice.mount(el, uid) vykreslí do el sekci, která jde skrýt (pamatuje se v localStorage sb_simsoff).
// Simulace běží v okně přes stránku v <iframe sandbox> bez allow-same-origin, takže se k účtu ani datům nedostane.
// Cvičení se dělají zvlášť na procvičování; simulace u poznámek (js/room-sims.js, složka simulace/) s nimi nesouvisí.
//
// Nové cvičení: soubor cviceni/<id>.html a řádek v LIST { id, title, kind: předmět nebo téma, task: co se má splnit }.
//   ?theme=dark|light   barevný režim podle StudyBoardu
//   parent.postMessage({ sbDone: 1 }, '*')   úkol je splněný; uloží se do users/{uid}.sims.{id} = { n, at }, jednou za otevření
//   parent.postMessage({ sbSave: 'text' }, '*')   rozepsaná práce; zůstane v tomhle prohlížeči (localStorage sb_simtext_<id>)
//   parent.postMessage({ sbLoad: 1 }, '*')   řekne si o ni, přijde zpátky jako { sbText: 'text' }
// Dokud je LIST prázdný, sekce se neukazuje.
(function () {
  'use strict';
  const LIST = [
    { id: 'sql', title: 'Databáze SQL', kind: 'Praktická maturita, okruh 6', task: 'Slož zkoušku nanečisto celou zpaměti' },
    { id: 'sql-editor', title: 'SQL editor s živými tabulkami', kind: 'Praktická maturita, okruh 6', task: 'Od prázdné databáze postav dvě propojené tabulky s daty, bez chyb' },
    { id: 'site', title: 'Síťová topologie', kind: 'Praktická maturita, okruh 1', task: 'Ve Zkoušce postav celou síť bez ukázaného řešení' },
  ];
  const OFF = 'sb_simsoff';
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let EL = null, UID = null, DONE = {}, OPEN = null;
  const off = () => { try { return localStorage.getItem(OFF) === '1'; } catch (_) { return false; } };

  function draw() {
    if (!EL) return;
    EL.hidden = !LIST.length;
    if (!LIST.length) return;
    const hid = off(), ok = LIST.filter(s => DONE[s.id]).length;
    EL.innerHTML = `<div class="section-head pr-head"><h2>Simulace</h2><span class="pr-sum">Splněno ${ok} z ${LIST.length}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-pr-toggle aria-expanded="${!hid}">${hid ? 'Zobrazit' : 'Skrýt'}</button></div>
      <div class="pr-grid"${hid ? ' hidden' : ''}>${LIST.map(s => `<button type="button" class="pr-card" data-sim="${s.id}">
        <span class="pr-kind">${esc(s.kind)}</span><b>${esc(s.title)}</b><span class="pr-task">${esc(s.task)}</span>
        <span class="pr-state${DONE[s.id] ? ' ok' : ''}">${DONE[s.id] ? '✓ Splněno' : 'Nesplněno'}</span></button>`).join('')}</div>`;
    EL.querySelector('[data-pr-toggle]').onclick = () => {
      try { localStorage.setItem(OFF, off() ? '0' : '1'); } catch (_) { /* nic */ }
      draw(); EL.querySelector('[data-pr-toggle]').focus();
    };
    EL.querySelectorAll('[data-sim]').forEach(b => { b.onclick = () => open(b.dataset.sim); });
  }

  function dark() {
    const m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [0, 0, 0];
    return m[0] * .299 + m[1] * .587 + m[2] * .114 < 128;
  }
  // Barvy motivu pro cvičení, pořadí čte každé cvičení v cviceni/ (parametr b)
  const barvy = () => encodeURIComponent(['bg', 'bg-2', 'bg-3', 'border-strong', 'text', 'text-muted', 'accent', 'on-accent', 'danger', 'success'].map(k => getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim()).join('|'));
  function open(id) {
    const s = LIST.find(x => x.id === id);
    if (!s || OPEN) return;
    const ov = document.createElement('div');
    ov.className = 'pr-over';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Simulace: ' + s.title);
    ov.innerHTML = `<div class="pr-box"><div class="pr-bar"><div><b>${esc(s.title)}</b><span class="pr-goal" role="status"></span></div>
      <button type="button" class="modal-close" aria-label="Zavřít simulaci">✕</button></div>${['left', 'right'].map((k, i) => `<div class="note-size" style="${k}:-14px" role="separator" aria-orientation="vertical" aria-label="Šířka okna simulace" title="Táhnutím změníš šířku okna, dvojklik ji vrátí"${i ? ' tabindex="0"' : ''}></div>`).join('')}</div>`;
    sizes(ov.firstElementChild);
    const f = document.createElement('iframe');
    f.className = 'pr-frame'; f.title = 'Simulace: ' + s.title; f.referrerPolicy = 'no-referrer';
    f.setAttribute('sandbox', 'allow-scripts' + (s.id === 'site' ? ' allow-downloads' : ''));   // topologie umí uložit projekt do souboru
    f.src = `cviceni/${s.id}.html?theme=${dark() ? 'dark' : 'light'}&b=${barvy()}&v=${APP_VERSION}`;
    ov.firstElementChild.append(f);
    OPEN = { s, ov, f, from: document.activeElement };
    goal(false);
    ov.querySelector('.modal-close').onclick = close;
    ov.onclick = e => { if (e.target === ov) close(); };
    document.body.append(ov);
    document.documentElement.classList.add('pr-lock');
    ov.querySelector('.modal-close').focus();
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
    g.textContent = now ? '✓ Úkol splněný!' : 'Úkol: ' + s.task + (DONE[s.id] ? ' (už splněno)' : '');
    g.classList.toggle('ok', now);
  }
  function close() {
    if (!OPEN) return;
    const { ov, s } = OPEN;
    ov.remove(); OPEN = null;
    document.documentElement.classList.remove('pr-lock');
    draw(); EL?.querySelector(`[data-sim="${s.id}"]`)?.focus();
  }
  addEventListener('keydown', e => { if (OPEN && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
  // Rozepsaná práce: cvičení v sandboxu si samo nic neuloží. Text se jen schová a vrátí, nikde se nevypisuje.
  addEventListener('message', e => {
    if (!OPEN || e.source !== OPEN.f.contentWindow || !e.data) return;
    const key = 'sb_simtext_' + OPEN.s.id;
    try {
      if (typeof e.data.sbSave === 'string' && e.data.sbSave.length < 100000) localStorage.setItem(key, e.data.sbSave);
      if (e.data.sbLoad === 1) e.source.postMessage({ sbText: localStorage.getItem(key) || '' }, '*');
    } catch (_) { /* bez localStorage se práce jen neuloží */ }
  });
  addEventListener('message', e => {
    if (!OPEN || e.source !== OPEN.f.contentWindow || e.data?.sbDone !== 1 || OPEN.hit) return;
    OPEN.hit = true;   // jednou za otevření
    const id = OPEN.s.id, n = (DONE[id]?.n || 0) + 1, FV = firebase.firestore.FieldValue;
    DONE[id] = { n };
    goal(true);
    firebase.firestore().collection('users').doc(UID).set({ sims: { [id]: { n: FV.increment(1), at: FV.serverTimestamp() } } }, { merge: true })
      .catch(err => { if (typeof toast === 'function') toast('Splnění se neuložilo: ' + err.message); });
  });

  function mount(el, uid) {
    if (!el) return;
    EL = el; UID = uid;
    draw();
    firebase.firestore().collection('users').doc(uid).get().then(s => { DONE = { ...((s.exists && s.data().sims) || {}), ...DONE }; draw(); }).catch(() => {});
  }
  window.SBPractice = { mount, LIST };
})();
