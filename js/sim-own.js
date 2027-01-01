// ═══ sim-own.js — společný základ vlastních simulací: poznámky v místnosti (js/room-mysims.js) i Procvičování (js/practice.js)
// Simulace je jeden HTML soubor uložený v místnosti, na web se nenahrává a novou verzi StudyBoardu nepotřebuje:
//   rooms/{room}/sims/{id}            název, části, autor, vypnuto; cvičení má navíc practice: true, kind (předmět) a task (úkol)
//   rooms/{room}/sims/{id}/code/html  kód
// Vidí ji jen členové místnosti. Práva hlídá firestore.rules: uložit smí editor pod svým jménem, měnit a mazat autor
// a vlastník, vypnout jen vlastník.
//
// Bezpečnost: cizí kód se NIKDY nevkládá do stránky. Běží v simulace/vlastni.html uvnitř <iframe sandbox="allow-scripts">
// bez allow-same-origin a s CSP, která zakazuje síť. Kontrola při vkládání (check) jen pomáhá autorovi, obejít ji jde
// přímým zápisem do databáze, takže se na ni nic nespoléhá. Zprávy z rámu jsou cizí data: berou se jen jako text.
//
// Co simulace umí poslat přes parent.postMessage(…, '*'):
//   { sbDone: 1 }       úkol je splněný (ukládá Procvičování)
//   { sbSave: 'text' }  rozepsaná práce, zůstane v tomhle prohlížeči; { sbLoad: 1 } si o ni řekne a přijde { sbText: 'text' }
//   { sbOwnTabs: 1 }    části si v okně Procvičování přepíná sama, záložky se nekreslí
// Uložení souboru: obyčejný odkaz <a download> na blob. Rám sám stahovat nesmí, StudyBoard se člověka zeptá a uloží ho za něj.
(function () {
  'use strict';
  const PRE = 'vlastni-', MAX = 700000, MAX_PARTS = 20;
  // Cvičení, která bývala přímo ve webu. Soubor s <meta name="cviceni" content="sql"> se uloží pod pevným id, aby dál
  // platily odkazy [[sim:sql]] v poznámkách, splnění (users/{uid}.sims.sql) i rozepsaná práce.
  const OLD = { sql: 'cvicenisql', 'sql-editor': 'cvicenisqleditor', site: 'cvicenisite' };
  const oldId = key => (Object.prototype.hasOwnProperty.call(OLD, key) ? PRE + OLD[key] : '');
  const keyOf = id => Object.keys(OLD).find(k => PRE + OLD[k] === id) || id.slice(PRE.length);   // pod čím se ukládá splnění a práce
  const room = r => firebase.firestore().collection('rooms').doc(r);
  const ref = (r, id) => room(r).collection('sims').doc(id.slice(PRE.length));
  const codeRef = (r, id) => ref(r, id).collection('code').doc('html');
  const is = id => String(id).startsWith(PRE);
  const clean = t => String(t || '').replace(/&nbsp;|\u00a0/g, ' ').replace(/[[\]|<>&"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  const line = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const rev = m => m.updatedAt?.toMillis?.() || 0;

  // Co už si člověk v tomhle prohlížeči sám pustil: podruhé se nečeká na kliknutí. Po změně kódu se ptá znovu.
  function started() { try { return JSON.parse(localStorage.getItem('sb_sim_ok')) || {}; } catch (_) { return {}; } }
  const isOk = m => rev(m) > 0 && started()[m.id] === rev(m);
  function setOk(m) { const s = started(); s[m.id] = rev(m); try { localStorage.setItem('sb_sim_ok', JSON.stringify(s)); } catch (_) {} }

  // Data z databáze mohl zapsat kdokoli s právem úprav: vezme se jen to, co má správný tvar
  function tidy(id, d) {
    const parts = (Array.isArray(d.parts) ? d.parts : []).filter(p => p && /^[a-z0-9-]{1,30}$/.test(p.k)).slice(0, MAX_PARTS).map(p => [p.k, clean(p.n) || p.k]);
    return { id, title: clean(d.title) || 'Vlastní simulace', parts, authorId: String(d.authorId || ''), updatedBy: String(d.updatedBy || ''), off: d.off === true, updatedAt: d.updatedAt,
      practice: d.practice === true, kind: line(d.kind, 80), task: line(d.task, 200) };
  }
  async function code(r, id) {
    const s = await codeRef(r, id).get();
    return s.exists ? String(s.data().code || '') : '';
  }

  // ── Vzhled podle motivu ─────────────────────────────────────
  function theme(el) {
    const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g) || [0, 0, 0];
    return m[0] * .299 + m[1] * .587 + m[2] * .114 < 128 ? 'dark' : 'light';
  }
  // Simulace je dostane jako proměnné --sb-bg, --sb-text… (simulace/vlastni.html)
  const COLORS = ['bg', 'bg-2', 'bg-3', 'border-strong', 'text', 'text-muted', 'accent', 'on-accent', 'danger', 'success'];
  const colors = () => { const s = getComputedStyle(document.documentElement); return Object.fromEntries(COLORS.map(k => [k, s.getPropertyValue('--' + k).trim()])); };

  // ── Uložení souboru ze simulace ─────────────────────────────
  // Jen přípony, které se samy nespustí, a vždycky až po potvrzení
  const FILES = /\.(txt|csv|json|md|sql|png|jpe?g|pkt|pka|ntj)$/i;
  let asking = false;
  async function saveFile(name, data, title) {
    if (asking) return;
    name = name.replace(/[^\p{L}\p{N} ._()-]/gu, '_').replace(/^[. ]+/, '').slice(-80);
    if (!FILES.test(name)) { toast('Simulace chtěla uložit soubor, který StudyBoard nepovoluje.'); return; }
    asking = true;
    try {
      if (!await sbConfirm(`Uložit soubor ${name}?\nPosílá ho simulace „${title}“, velikost ${Math.max(1, Math.round(data.byteLength / 1000))} kB.`, { ok: 'Uložit' })) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/octet-stream' })); a.download = name;
      document.body.append(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } finally { asking = false; }
  }

  // ── Běžící rám ──────────────────────────────────────────────
  // on(zpráva): { loaded }, { err: text }, { done }, { part: klíč } nebo { ownTabs }. Zprávy bere jen z vlastního rámu.
  // key: pod čím se drží rozepsaná práce; bez něj (náhled při vkládání) se nic neukládá ani nestahuje.
  function frame(src, { part = '', theme = 'light', title = '', key = '', on } = {}) {
    const f = document.createElement('iframe');
    f.className = 'sim-frame';
    f.setAttribute('sandbox', 'allow-scripts');
    f.referrerPolicy = 'no-referrer';
    f.title = 'Simulace: ' + title;
    let sent = false;
    const text = 'sb_simtext_' + key;
    const listen = e => {
      const d = e.data;
      if (e.source !== f.contentWindow || !e.source || !d) return;
      if (d.sbReady && !sent) { sent = true; f.contentWindow.postMessage({ sbSim: src, part, theme, colors: colors() }, '*'); }
      else if (d.sbLoaded) on?.({ loaded: true, empty: d.sbEmpty === true });
      else if (typeof d.sbErr === 'string') on?.({ err: d.sbErr.slice(0, 200) });
      else if (d.sbDone === 1) on?.({ done: true });
      else if (d.sbOwnTabs === 1) on?.({ ownTabs: true });
      else if (typeof d.sbPart === 'string' && /^[a-z0-9-]{1,30}$/.test(d.sbPart)) on?.({ part: d.sbPart });
      else if (!key) { if (d.sbLoad === 1) f.contentWindow.postMessage({ sbText: '' }, '*'); }
      else if (typeof d.sbFile === 'string' && d.sbData instanceof ArrayBuffer && d.sbData.byteLength <= 5e6) saveFile(d.sbFile, d.sbData, title);
      else try {
        if (typeof d.sbSave === 'string' && d.sbSave.length < 100000) localStorage.setItem(text, d.sbSave);
        if (d.sbLoad === 1) f.contentWindow.postMessage({ sbText: localStorage.getItem(text) || '' }, '*');
      } catch (_) { /* bez localStorage se práce jen neuloží */ }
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
  // data: { title, parts, size } a u cvičení practice, kind, task. id jen při úpravě.
  async function save(r, id, uid, data, src) {
    const fs = firebase.firestore(), now = firebase.firestore.FieldValue.serverTimestamp();
    data = { ...data, updatedBy: uid, updatedAt: now };
    const isNew = !id;
    if (isNew) {
      const was = oldId(new DOMParser().parseFromString(src, 'text/html').querySelector('meta[name="cviceni"]')?.getAttribute('content') || '');
      id = was && !(await ref(r, was).get()).exists ? was : newId();
    }
    const b = fs.batch();
    if (isNew) b.set(ref(r, id), { ...data, authorId: uid, off: false, createdAt: now }); else b.update(ref(r, id), data);
    b.set(codeRef(r, id), { code: src });
    await b.commit();
    return id;
  }
  const setOff = (r, id, off) => ref(r, id).update({ off });
  async function remove(r, id) {
    const b = firebase.firestore().batch();
    b.delete(codeRef(r, id)); b.delete(ref(r, id));
    await b.commit();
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
- Tmavý režim: <html> dostane atribut data-theme="dark" nebo "light". Barvy motivu jsou v CSS proměnných --sb-bg, --sb-bg-2, --sb-bg-3, --sb-border-strong, --sb-text, --sb-text-muted, --sb-accent, --sb-on-accent, --sb-danger a --sb-success; ke každé dej i náhradní hodnotu.
- Když má simulace víc částí, vypiš je do <head>:
  <meta name="casti" content="prvni=První část; druha=Druhá část">
  Záložky nakreslí StudyBoard. Vybranou část čti z location.hash (třeba #druha) při startu a při události hashchange. Vlastní záložky nekresli.
- Příčina a následek musí sedět časem i místem. Fakta si ověř, u nejistých to napiš.`, END = '\n\nVrať jen celý HTML soubor.';
  const PROMPT_CV = `
- Je to cvičení k procvičování: student nejdřív vidí vzor, pak příklad doplňuje a nakonec ho zvládne bez nápovědy. Chyby vysvětli.
- Úkol na splnění: [SEM NAPIŠ ÚKOL]. Až ho student splní, zavolej jednou parent.postMessage({ sbDone: 1 }, '*').
- Rozepsanou práci ukládej přes parent.postMessage({ sbSave: text }, '*'), nejvýš 90 000 znaků. Při startu zavolej parent.postMessage({ sbLoad: 1 }, '*') a uložený text přijde zprávou, kde je v event.data.sbText.`;
  const prompt = cv => PROMPT + (cv ? PROMPT_CV : '') + END;

  window.SBOwn = { PRE, MAX, is, oldId, keyOf, ref, room, clean, line, tidy, code, theme, frame, check, trial, isOk, setOk, save, setOff, remove, prompt };
})();
