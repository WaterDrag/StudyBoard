// ═══ room-mysims.js — vlastní simulace vložené přímo do místnosti, bez nahrávání na web
// Kdo smí v místnosti psát, vloží jeden HTML soubor: Vložení → Simulace → Vlastní. V poznámce je jen značka
//   [[sim:vlastni-<id>|Název]]
// a kód leží mimo ni (nástěnka ho nestahuje, čte se až při spuštění):
//   rooms/{room}/sims/{id}            název, části, autor, vypnuto
//   rooms/{room}/sims/{id}/code/html  kód
// Práva hlídá firestore.rules: uložit smí editor pod svým jménem, měnit a mazat autor a vlastník, vypnout jen vlastník.
//
// Bezpečnost: cizí kód se NIKDY nevkládá do stránky. Běží v simulace/vlastni.html uvnitř <iframe sandbox="allow-scripts">
// bez allow-same-origin a s CSP, která zakazuje síť. Kontrola při vkládání (check) jen pomáhá autorovi, obejít ji jde
// přímým zápisem do databáze, takže se na ni nic nespoléhá. Zprávy z rámu jsou cizí data: berou se jen jako text.
(function () {
  const PRE = 'vlastni-', MAX = 700000, MAX_PARTS = 12;
  const $ = id => document.getElementById(id);
  const col = () => db.collection('rooms').doc(ROOM_ID).collection('sims');
  const ref = id => col().doc(id.slice(PRE.length));
  const codeRef = id => ref(id).collection('code').doc('html');
  const is = id => String(id).startsWith(PRE);
  const canAdd = () => MY_ROLE === 'owner' || (MY_ROLE === 'editor' && !ME.isAnonymous);
  const canChange = m => MY_ROLE === 'owner' || (MY_ROLE === 'editor' && m.authorId === ME.uid);
  const clean = t => String(t || '').replace(/&nbsp;|\u00a0/g, ' ').replace(/[[\]|<>&"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const mark = (id, title, part, auto) => `[[sim:${id}${part ? '#' + part : ''}${auto ? '|auto' : ''}|${clean(title)}]]`;
  const rev = m => m.updatedAt?.toMillis?.() || 0;

  // Co už si člověk v tomhle prohlížeči sám pustil: podruhé se nečeká na kliknutí. Po změně kódu se ptá znovu.
  function started() { try { return JSON.parse(localStorage.getItem('sb_sim_ok')) || {}; } catch (_) { return {}; } }
  const isOk = m => rev(m) > 0 && started()[m.id] === rev(m);
  function setOk(m) { const s = started(); s[m.id] = rev(m); try { localStorage.setItem('sb_sim_ok', JSON.stringify(s)); } catch (_) {} }

  // Data z databáze mohl zapsat kdokoli s právem úprav: vezme se jen to, co má správný tvar
  function tidy(id, d) {
    const parts = (Array.isArray(d.parts) ? d.parts : []).filter(p => p && /^[a-z0-9-]{1,30}$/.test(p.k)).slice(0, MAX_PARTS).map(p => [p.k, clean(p.n) || p.k]);
    return { id, title: clean(d.title) || 'Vlastní simulace', parts, authorId: String(d.authorId || ''), updatedBy: String(d.updatedBy || ''), off: d.off === true, updatedAt: d.updatedAt };
  }
  async function meta(id) {
    const s = await ref(id).get();
    return s.exists ? tidy(id, s.data()) : null;
  }
  async function code(id) {
    const s = await codeRef(id).get();
    return s.exists ? String(s.data().code || '') : '';
  }

  // ── Běžící rám ──────────────────────────────────────────────
  // on(zpráva): { loaded } nebo { err: text }. Zprávy bere jen z vlastního rámu.
  function frame(src, { part = '', theme = 'light', title = '', on } = {}) {
    const f = document.createElement('iframe');
    f.className = 'sim-frame';
    f.setAttribute('sandbox', 'allow-scripts');
    f.referrerPolicy = 'no-referrer';
    f.title = 'Simulace: ' + title;
    let sent = false;
    const listen = e => {
      if (e.source !== f.contentWindow || !e.source || !e.data) return;
      if (e.data.sbReady && !sent) { sent = true; f.contentWindow.postMessage({ sbSim: src, part, theme }, '*'); }
      else if (e.data.sbLoaded) on?.({ loaded: true, empty: e.data.sbEmpty === true });
      else if (typeof e.data.sbErr === 'string') on?.({ err: e.data.sbErr.slice(0, 200) });
    };
    addEventListener('message', listen);
    f._end = () => { removeEventListener('message', listen); f.remove(); };
    f._go = p => f.contentWindow.postMessage({ sbPart: p }, '*');
    f.src = new URL(`simulace/vlastni.html?v=${APP_VERSION}`, location.href).href;
    return f;
  }

  // ── Kontrola při vkládání ───────────────────────────────────
  function partsOf(doc) {
    const raw = doc.querySelector('meta[name="casti"]')?.getAttribute('content') || '';
    const list = raw.split(';').map(x => x.split('=')).filter(x => x[0].trim());
    return { list: list.map(([k, ...n]) => ({ k: k.trim().toLowerCase(), n: clean(n.join('=')) || k.trim() })), any: list.length > 0 };
  }
  const NET = [
    [/(^|[^.\w$])(window\.|self\.|globalThis\.)?fetch\s*\(/m, 'fetch'], [/\bXMLHttpRequest\b/, 'XMLHttpRequest'], [/\bWebSocket\b/, 'WebSocket'],
    [/\bEventSource\b/, 'EventSource'], [/\bsendBeacon\b/, 'sendBeacon'], [/RTCPeerConnection/, 'RTCPeerConnection'], [/\bWebTransport\b/, 'WebTransport'],
    [/\bimportScripts\b/, 'importScripts'], [/(^|[^.\w$])import\s*\(/m, 'import()'], [/^\s*import\s[^;\n]*['"]/m, 'import'],
    [/\bnew\s+(Shared)?Worker\b/, 'Worker'], [/\bserviceWorker\b/, 'serviceWorker'],
  ];
  const inside = u => /^\s*(data:|blob:|#|$)/i.test(u);
  // → { bad: [co opravit], parts, title }
  function check(src) {
    const bad = [], add = t => { if (!bad.includes(t)) bad.push(t); };
    const bytes = new Blob([src]).size;
    if (!src.trim()) return { bad: ['Chybí kód simulace.'], parts: [], title: '', bytes };
    if (bytes > MAX) add(`Soubor má ${Math.ceil(bytes / 1000)} kB, vejde se nejvýš ${MAX / 1000} kB. Zmenši hlavně vložené obrázky.`);
    const doc = new DOMParser().parseFromString(src, 'text/html');   // jen rozebere text, nic nespustí
    if (!/<[a-z][\s\S]*>/i.test(src)) add('Tohle není HTML. Vlož celý soubor, který začíná <!DOCTYPE html>.');
    const short = u => u.trim().slice(0, 70);
    doc.querySelectorAll('[src], [poster], [srcset], [background], object[data], link[href], image, use').forEach(el => {
      const urls = ['src', 'poster', 'background', 'data', ...(el.matches('link, image, use') ? ['href', 'xlink:href'] : [])].map(a => el.getAttribute(a)).filter(u => u && !inside(u));
      if (el.getAttribute('srcset') && !/^\s*data:/i.test(el.getAttribute('srcset'))) urls.push(el.getAttribute('srcset'));
      urls.forEach(u => add(`Načítá soubor zvenku: ${short(u)}. Všechno musí být přímo v tomhle jednom souboru.`));
    });
    if (doc.querySelector('iframe, frame, object, embed, portal, fencedframe')) add('Vkládá do sebe další stránku (iframe, object nebo embed).');
    if (doc.querySelector('meta[http-equiv="refresh" i], base')) add('Přesměrovává jinam (meta refresh nebo base).');
    if (doc.querySelector('input[type="password" i]')) add('Má pole na heslo. Simulace se na hesla ptát nesmí.');
    if ([...doc.querySelectorAll('form[action], [formaction]')].some(f => !inside(f.getAttribute('formaction') || f.getAttribute('action') || ''))) add('Odesílá formulář ven.');
    const css = [...doc.querySelectorAll('style')].map(s => s.textContent).join('\n') + [...doc.querySelectorAll('[style]')].map(e => e.getAttribute('style')).join('\n');
    for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)/gi)) if (!inside(m[1])) add(`Styl načítá soubor zvenku: ${short(m[1])}.`);
    if (/@import/i.test(css)) add('Styl používá @import, vlož ho přímo do souboru.');
    const js = [...doc.querySelectorAll('script')].map(s => s.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    NET.forEach(([re, n]) => { if (re.test(js)) add(`Používá síť nebo cizí kód (${n}). Simulace musí fungovat bez internetu.`); });
    if (/createElement\(\s*['"`](iframe|object|embed)/i.test(js)) add('Vkládá do sebe další stránku (iframe, object nebo embed).');
    const p = partsOf(doc);
    if (p.list.some(x => !/^[a-z0-9-]{1,30}$/.test(x.k))) add('Části v <meta name="casti"> musí mít klíč jen z malých písmen bez háčků, číslic a pomlček, třeba start=Začátek.');
    if (p.list.length > MAX_PARTS) add(`Částí může být nejvýš ${MAX_PARTS}.`);
    return { bad, parts: p.list, title: clean(doc.title), bytes };
  }
  // Zkušební spuštění v náhledu: projde všechny části a posbírá chyby
  function trial(src, parts, into) {
    return new Promise(done => {
      const errs = [], sleep = ms => new Promise(r => setTimeout(r, ms));
      let up; const loaded = new Promise(r => { up = r; });
      let empty = false;
      const f = frame(src, { title: 'náhled', part: parts[0]?.k, on: m => { if (m.err && !errs.includes(m.err)) errs.push(m.err); if (m.loaded) { empty = m.empty; up(true); } } });
      into.replaceChildren(f);
      into._frame = f;
      (async () => {
        const ok = await Promise.race([loaded, sleep(6000)]);
        if (!ok) errs.push('Simulace se do 6 sekund nespustila, nejspíš je v ní nekonečný cyklus. Oprav ho a obnov stránku, zaseknutá by zdržovala i další pokusy.');
        else {
          await sleep(700);
          for (const p of parts.slice(1)) { if (into._frame !== f) break; f._go(p.k); await sleep(400); }
          if (parts.length > 1 && into._frame === f) f._go(parts[0].k);
          if (empty && !errs.length) errs.push('Po spuštění se nic nezobrazilo.');
        }
        done({ errs: errs.slice(0, 6).map(e => 'Chyba při spuštění: ' + e), stale: into._frame !== f });
      })();
    });
  }

  // ── Uložení ─────────────────────────────────────────────────
  function newId() {
    const abc = 'abcdefghijklmnopqrstuvwxyz0123456789', a = crypto.getRandomValues(new Uint8Array(16));
    return PRE + [...a].map(x => abc[x % 36]).join('');
  }
  async function save(id, title, src, parts, bytes) {
    const now = firebase.firestore.FieldValue.serverTimestamp(), b = db.batch();
    const data = { title, parts, size: bytes, updatedBy: ME.uid, updatedAt: now };
    if (id) b.update(ref(id), data);
    else { id = newId(); b.set(ref(id), { ...data, authorId: ME.uid, off: false, createdAt: now }); }
    b.set(codeRef(id), { code: src });
    await b.commit();
    return id;
  }
  async function setOff(m, off) { await ref(m.id).update({ off }); m.off = off; }
  async function remove(m) {
    const b = db.batch();
    b.delete(codeRef(m.id)); b.delete(ref(m.id));
    await b.commit();
  }

  // ── Okno Vložit simulaci, záložka Vlastní ───────────────────
  let EDIT = null;      // upravovaná simulace, jinak nová
  let PASSED = null;    // { src, parts, bytes }: zkontrolovaný kód; po změně se kontroluje znovu
  let DONE = null;      // co s hotovou: (id, title) => vložit značku do editoru
  let ROOMS = [];       // simulace, které už v místnosti jsou
  let RUN = 0;
  const msg = (html, kind = '') => { $('mySimMsg').innerHTML = html; $('mySimMsg').className = 'my-sim-msg ' + kind; if (kind) $('mySimMsg').scrollIntoView({ block: 'nearest' }); };
  function endTrial() { $('mySimView')._frame?._end(); $('mySimView')._frame = null; $('mySimView').hidden = true; }
  function dirty() {
    RUN++; PASSED = null; endTrial(); msg('');
    $('mySimOk').textContent = 'Zkontrolovat'; $('mySimOk').disabled = false;
  }
  function form(m, src) {
    EDIT = m;
    $('mySimName').value = m?.title || ''; $('mySimCode').value = src || ''; $('mySimFile').value = '';
    $('mySimHave').hidden = !!m || !ROOMS.length;
    dirty();
  }
  async function open(done) {
    DONE = done; ROOMS = [];
    form(null);
    try {
      const s = await col().orderBy('createdAt', 'desc').limit(100).get();
      ROOMS = s.docs.map(d => tidy(PRE + d.id, d.data())).filter(m => !m.off);
    } catch (e) { console.warn('[sims]', e); }
    if (EDIT) return;
    $('mySimPick').innerHTML = '<option value="">Nová simulace</option>' + ROOMS.map(m => `<option value="${esc(m.id)}">${esc(m.title)} · ${esc(memberName(m.authorId))}</option>`).join('');
    $('mySimHave').hidden = !ROOMS.length;
    picked();
  }
  function picked() {
    const have = !EDIT && !!$('mySimPick').value && !$('mySimHave').hidden;
    $('mySimNew').hidden = have;
    if (have) { endTrial(); msg(''); $('mySimOk').textContent = 'Vložit'; $('mySimOk').disabled = false; } else dirty();
  }
  async function submit() {
    const pick = !EDIT && !$('mySimHave').hidden && $('mySimPick').value;
    if (pick) { const m = ROOMS.find(x => x.id === pick); close(); DONE?.(m.id, m.title); return; }
    const src = $('mySimCode').value, ok = $('mySimOk');
    if (!PASSED || PASSED.src !== src) {
      const run = ++RUN, c = check(src);
      if (!$('mySimName').value.trim()) $('mySimName').value = c.title;
      if (c.bad.length) { endTrial(); return fail(c.bad); }
      ok.disabled = true; msg('Zkouším ji spustit…');
      $('mySimView')._frame?._end(); $('mySimView').hidden = false;
      const t = await trial(src, c.parts, $('mySimView'));
      if (run !== RUN || t.stale) return;
      ok.disabled = false;
      if (t.errs.length) return fail(t.errs);
      PASSED = { src, parts: c.parts, bytes: c.bytes };
      msg('Kontrola prošla. Podívej se na náhled, jestli simulace dělá, co má, a ulož ji. Správnost látky kontrola nepozná.', 'ok');
      ok.textContent = EDIT ? 'Uložit' : 'Uložit a vložit';
      return;
    }
    const title = clean($('mySimName').value);
    if (!title) { msg('Napiš název simulace.', 'bad'); $('mySimName').focus(); return; }
    ok.disabled = true;
    try {
      const was = EDIT, id = await save(EDIT?.id, title, src, PASSED.parts, PASSED.bytes);
      logActivity('note', `${was ? 'upravil' : 'vložil'} simulaci „${title}"`);
      close();
      if (was) { toast('Simulace uložena ✓'); window.SBSims.reload(id); } else DONE?.(id, title);
    } catch (e) {
      ok.disabled = false;
      msg(e.code === 'permission-denied' ? 'Uložit se nepovedlo: v téhle místnosti nemáš právo simulace vkládat nebo měnit.' : 'Uložit se nepovedlo: ' + esc(e.message), 'bad');
    }
  }
  const fail = list => msg('<b>Simulace se neuložila, oprav:</b><ul>' + list.map(t => `<li>${esc(t)}</li>`).join('') + '</ul>', 'bad');
  function close() { RUN++; endTrial(); closeModal('simInsertModal'); }
  async function edit(m) {
    try {
      const src = await code(m.id);
      window.SBSims.openInsert(true);
      form(m, src);
      $('mySimNew').hidden = false;
    } catch (e) { toast('Kód se nepodařilo načíst: ' + e.message); }
  }

  // Zadání pro AI nebo spolužáka: přesně to, co kontrola vyžaduje
  const PROMPT = `Vytvoř interaktivní výukovou simulaci na téma: [SEM NAPIŠ TÉMA].

Pravidla:
- Jeden HTML soubor (začíná <!DOCTYPE html>), styly i JavaScript přímo v něm, nejvýš ${MAX / 1000} kB.
- Žádné knihovny, písma, obrázky ani data z internetu, žádné fetch, iframe ani Worker. Obrázky kresli přes canvas nebo SVG.
- Nepoužívej alert, confirm, prompt a neukládej nic do paměti prohlížeče.
- Do <head> dej <title> s krátkým názvem.
- Musí se vejít a dobře ovládat na šířku 320 px i 1200 px, myší i prstem. Text aspoň 14 px.
- Ovládání: tlačítka Zpět, Přehrát/Pauza, Další a posuvník kroků, u každého kroku krátké vysvětlení česky.
- Tmavý režim: <html> dostane atribut data-theme="dark" nebo "light".
- Když má simulace víc částí, vypiš je do <head>:
  <meta name="casti" content="prvni=První část; druha=Druhá část">
  Záložky nakreslí StudyBoard. Vybranou část čti z location.hash (třeba #druha) při startu a při události hashchange. Vlastní záložky nekresli.
- Příčina a následek musí sedět časem i místem. Fakta si ověř, u nejistých to napiš.

Vrať jen celý HTML soubor.`;

  function setup() {
    if (!$('mySimOk')) return;
    $('mySimCode').addEventListener('input', dirty);
    $('mySimPick').addEventListener('change', picked);
    $('mySimOk').addEventListener('click', submit);
    $('mySimFile').addEventListener('change', async e => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > MAX * 3) { dirty(); fail([`Soubor má ${Math.ceil(f.size / 1000)} kB, vejde se nejvýš ${MAX / 1000} kB.`]); return; }
      $('mySimCode').value = await f.text();
      dirty();
      submit();
    });
    $('mySimPrompt').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(PROMPT); toast('Zadání zkopírováno, vlož ho do AI a doplň téma.'); }
      catch (_) { $('mySimCode').value = PROMPT; dirty(); msg('Zkopírovat se nepodařilo, zadání je v poli s kódem. Zkopíruj ho odtud.'); }
    });
    // Zavření okna křížkem nebo Zrušit: náhled nesmí běžet dál
    new MutationObserver(() => { if (!$('simInsertModal').classList.contains('open')) { RUN++; endTrial(); } }).observe($('simInsertModal'), { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();

  window.SBMySims = { PRE, is, clean, mark, meta, code, frame, check, isOk, setOk, setOff, remove, canAdd, canChange, open, edit };
})();
