// ═══ room-mysims.js — vlastní simulace vložené přímo do místnosti: okno Vložení → Simulace → Vlastní
// V poznámce je jen značka [[sim:vlastni-<id>|Název]] a kód leží mimo ni (nástěnka ho nestahuje, čte se až při spuštění).
// Uložení, kontrola, oddělený rám a bezpečnost jsou v js/sim-own.js, společné s Procvičováním.
(function () {
  const { PRE, MAX, is, clean, tidy, frame, check, trial, isOk, setOk, keyOf } = SBOwn;
  const $ = id => document.getElementById(id);
  const col = () => SBOwn.room(ROOM_ID).collection('sims');
  const canAdd = () => MY_ROLE === 'owner' || (MY_ROLE === 'editor' && !ME.isAnonymous);
  const canChange = m => MY_ROLE === 'owner' || (MY_ROLE === 'editor' && m.authorId === ME.uid);
  const mark = (id, title, part, auto) => `[[sim:${id}${part ? '#' + part : ''}${auto ? '|auto' : ''}|${clean(title)}]]`;
  async function meta(id) {
    const s = await SBOwn.ref(ROOM_ID, id).get();
    return s.exists ? tidy(id, s.data()) : null;
  }
  const code = id => SBOwn.code(ROOM_ID, id);
  async function setOff(m, off) { await SBOwn.setOff(ROOM_ID, m.id, off); m.off = off; }
  const remove = m => SBOwn.remove(ROOM_ID, m.id);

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
      const was = EDIT, id = await SBOwn.save(ROOM_ID, EDIT?.id, ME.uid, { title, parts: PASSED.parts, size: PASSED.bytes }, src);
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
      try { await navigator.clipboard.writeText(SBOwn.prompt()); toast('Zadání zkopírováno, vlož ho do AI a doplň téma.'); }
      catch (_) { $('mySimCode').value = SBOwn.prompt(); dirty(); msg('Zkopírovat se nepodařilo, zadání je v poli s kódem. Zkopíruj ho odtud.'); }
    });
    // Zavření okna křížkem nebo Zrušit: náhled nesmí běžet dál
    new MutationObserver(() => { if (!$('simInsertModal').classList.contains('open')) { RUN++; endTrial(); } }).observe($('simInsertModal'), { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup); else setup();

  window.SBMySims = { PRE, is, clean, mark, meta, code, frame, keyOf, isOk, setOk, setOff, remove, canAdd, canChange, open, edit };
})();