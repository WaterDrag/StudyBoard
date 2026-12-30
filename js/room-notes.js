// ═══ room-notes.js — Poznámky: render, drag, add/edit, detail, komentáře, undo/redo, lightbox
// Rozděleno z room.js (v9.8). Klasické skripty sdílející globály;
// pořadí načítání určuje room.html (room-init.js jde poslední).


// ── Real-time notes ───────────────────────────────────────────
function setupNotes() {
  db.collection('rooms').doc(ROOM_ID).collection('notes')
    .orderBy('createdAt', 'asc')
    .onSnapshot(snap => {
      snap.docChanges().forEach(ch => {
        if (!sbSafeId(ch.doc.id)) return;
        // Vše dál pracuje jen s vyčištěnou kopií (safe-html.js)
        if (ch.type === 'added')    { const d = sbSafeNote(ch.doc.data()); renderNote(ch.doc.id, d); NOTES_MAP.set(ch.doc.id, { id: ch.doc.id, ...d }); }
        if (ch.type === 'modified') { const d = sbSafeNote(ch.doc.data()); patchNote(ch.doc.id, d);  NOTES_MAP.set(ch.doc.id, { id: ch.doc.id, ...d }); }
        if (ch.type === 'removed')  { document.getElementById('n-' + ch.doc.id)?.remove(); NOTES_MAP.delete(ch.doc.id); }
      });
      if (VIEW_MODE === 'list') renderNotesListView();
      loadCommentCounts();      // first snapshot only (guarded inside)
      applyCommentBadges();     // re-decorate re-rendered cards
      updateMinimap();
      if (EDIT_SESSION) renderEditBanner();
      if (!_boardViewReady) setTimeout(initialBoardView, 0);   // první načtení: pohled na obsah (room-board.js)
    });
}

// ── Kdo poznámku upravuje + ochrana proti přepsání ─────────────
// Při úpravě se do poznámky zapíše editing.{uid} = { name, at } a každých 25 s
// se obnovuje; starší než 90 s se nepočítá (zavřený prohlížeč). Při uložení se
// porovná uložený obsah s tím, co bylo při otevření — když ho mezitím změnil
// někdo jiný, nepřepíše se naslepo, ale nabídne se volba.
const EDIT_STALE_MS = 90e3;
let EDIT_SESSION = null;   // { id, pageId, base: { content, title }, timer }
const myEditName = () => ME.displayName || ME.email?.split('@')[0] || 'Někdo';
const noteRef = id => db.collection('rooms').doc(ROOM_ID).collection('notes').doc(id);
function editingOthers(note) {
  return Object.entries(note?.editing || {})
    .filter(([uid, v]) => uid !== ME.uid && v && Date.now() - (v.at?.toMillis?.() || 0) < EDIT_STALE_MS)
    .map(([, v]) => v.name || 'Někdo');
}
function editSnapshotOf(note, pageId) {
  if (pageId) { const p = pageById(note, pageId); return { content: p?.content || '', title: p?.title || '' }; }
  return { content: note?.content || '', title: note?.title || '' };
}
function startEditSession(id, pageId) {
  stopEditSession();
  EDIT_SESSION = { id, pageId: pageId || null, base: editSnapshotOf(NOTES_MAP.get(id), pageId) };
  const beat = () => noteRef(id).update({ [`editing.${ME.uid}`]: { name: myEditName(), at: firebase.firestore.FieldValue.serverTimestamp() } }).catch(() => {});
  beat();
  EDIT_SESSION.timer = setInterval(beat, 25e3);
  renderEditBanner();
}
function stopEditSession() {
  if (!EDIT_SESSION) return;
  clearInterval(EDIT_SESSION.timer);
  noteRef(EDIT_SESSION.id).update({ [`editing.${ME.uid}`]: firebase.firestore.FieldValue.delete() }).catch(() => {});
  EDIT_SESSION = null;
  renderEditBanner();
}
function renderEditBanner() {
  const el = document.getElementById('editWhoBanner'); if (!el) return;
  const names = EDIT_SESSION ? editingOthers(NOTES_MAP.get(EDIT_SESSION.id)) : [];
  el.hidden = !names.length;
  if (names.length) el.textContent = `✏️ ${names.join(', ')} ${names.length > 1 ? 'teď tuhle poznámku taky upravují' : 'teď tuhle poznámku taky upravuje'}. Když uloží dřív, při uložení dostaneš na výběr, co s tím.`;
}
// Na lístečku na nástěnce: kdo ho právě upravuje
function paintEditing(el, note) {
  const names = editingOthers(note);
  let b = el.querySelector('.note-editing');
  if (!names.length) { b?.remove(); return; }
  if (!b) { b = document.createElement('span'); b.className = 'note-editing'; el.querySelector('.note-header')?.appendChild(b); }
  b.textContent = '✏️ ' + names.join(', ');
  b.title = names.join(', ') + ' teď poznámku upravuje';
}
// Sloučení dvou verzí přes AI: tři verze (původní, uložená, moje) → jedna.
function mergePrompt(base, theirs, mine, who) {
  return `Dva lidé upravovali současně stejnou poznámku (HTML). Slouč jejich verze do jedné.

Pravidla:
- Zachovej VŠECHNY změny z obou verzí oproti původní: co kdo přidal, opravil nebo smazal.
- Když se změny týkají stejného místa a odporují si, dej obě znění za sebe a druhé uveď „(${who}:)“.
- Nic nového nevymýšlej a nic neshrnuj, jen slučuj. Neopakuj stejný text dvakrát.
- Zachovej HTML formátování (nadpisy, seznamy, tabulky, tučné písmo, barvy, obrázky, bloky kódu).
- Odpověz jen výsledným HTML v jednom bloku \`\`\`html … \`\`\`, bez dalšího textu.

=== PŮVODNÍ VERZE (když oba začali upravovat) ===
${base || '(prázdná)'}

=== VERZE, KTEROU MEZITÍM ULOŽIL(A) ${who.toUpperCase()} ===
${theirs || '(prázdná)'}

=== MOJE VERZE ===
${mine || '(prázdná)'}`;
}
// HTML z AI: jen obsah, žádné skripty, události ani javascript: odkazy
function sanitizeAiHtml(raw) {
  const m = String(raw || '').match(/\x60{3}(?:html)?\s*([\s\S]*?)\x60{3}/i);
  const doc = new DOMParser().parseFromString(m ? m[1] : raw, 'text/html');
  doc.body.querySelectorAll('script,style,iframe,object,embed,link,meta,form,input,button,textarea,select').forEach(x => x.remove());
  doc.body.querySelectorAll('*').forEach(x => [...x.attributes].forEach(a => {
    if (/^on/i.test(a.name) || (/^(href|src|xlink:href|action)$/i.test(a.name) && /^\s*(javascript|data:text)/i.test(a.value))) x.removeAttribute(a.name);
  }));
  return doc.body.innerHTML.trim();
}
// Okno „někdo mezitím uložil“ → 'overwrite' | 'copy' | 'back' | 'merged' (sloučená verze je v editoru)
function askEditConflict(fresh, pageId, mine, base) {
  return new Promise(resolve => {
    let ov = document.getElementById('editConflictModal');
    if (!ov) {
      ov = document.createElement('div');
      ov.className = 'modal-overlay'; ov.id = 'editConflictModal'; ov.setAttribute('data-persist', '');
      ov.innerHTML = `<div class="modal" style="max-width:560px;">
        <div class="modal-header"><h3 id="ecTitle"></h3></div>
        <p class="ec-text" id="ecText"></p>
        <details class="ec-prev"><summary>Zobrazit uloženou verzi</summary><div class="note-detail-content" id="ecPreview"></div></details>
        <div class="ec-btns">
          <button type="button" class="btn btn-primary" data-ec-open="ai">🤖 Sloučit obě verze přes AI</button>
          <button type="button" class="btn btn-secondary" data-ec="copy">Uložit moji verzi jako novou poznámku</button>
          <button type="button" class="btn btn-secondary" data-ec="overwrite">Přepsat uloženou verzi mou</button>
          <button type="button" class="btn btn-ghost" data-ec="back">Zpět k úpravám</button>
        </div>
        <div class="ec-ai" id="ecAi" hidden>
          <div class="ec-ai-row"><button type="button" class="btn btn-primary btn-sm" data-ec-ai="gemini">✨ Sloučit přes AI</button><span class="ec-ai-status" id="ecAiStatus"></span></div>
          <div class="ec-ai-h">nebo přes jinou AI (ChatGPT, Claude…)</div>
          <div class="ec-ai-row"><button type="button" class="btn btn-secondary btn-sm" data-ec-ai="copy">📋 Zkopírovat zadání</button><span class="ec-ai-status" id="ecAiCopyMsg"></span></div>
          <textarea class="input" id="ecAiPaste" rows="4" placeholder="Sem vlož odpověď z AI…"></textarea>
          <div class="ec-ai-row"><button type="button" class="btn btn-secondary btn-sm" data-ec-ai="paste">Použít vloženou odpověď</button></div>
          <p class="ec-ai-note">Sloučená verze se vloží do editoru — zkontroluj ji a teprve pak ulož.</p>
        </div></div>`;
      document.body.appendChild(ov);
    }
    const who = fresh.updatedBy?.name || 'Někdo jiný';
    document.getElementById('ecTitle').textContent = `⚠️ ${who} mezitím poznámku uložil(a)`;
    document.getElementById('ecText').textContent = `Od chvíle, kdy jsi začal(a) upravovat, se uložená verze změnila (${fmtTs(fresh.updatedAt)}). Kdybys ji teď přepsal(a), zmizelo by, co změnil(a) ${who === 'Někdo jiný' ? 'někdo jiný' : who}.`;
    const snap = editSnapshotOf(fresh, pageId);
    setNoteContent(document.getElementById('ecPreview'), { contentType: 'html', content: snap.content });
    ov.querySelector('.ec-prev').open = false;
    const aiBox = document.getElementById('ecAi'), aiStatus = document.getElementById('ecAiStatus'), copyMsg = document.getElementById('ecAiCopyMsg');
    aiBox.hidden = true; aiStatus.textContent = ''; copyMsg.textContent = ''; document.getElementById('ecAiPaste').value = '';
    const prompt = mergePrompt(base.content, snap.content, mine, who);
    const useMerged = raw => {
      const html = sanitizeAiHtml(raw);
      if (!html) { aiStatus.textContent = 'Odpověď AI je prázdná.'; return; }
      document.getElementById('noteEditorEdit').innerHTML = sbSafeHtml(html);
      closeModal('editConflictModal');
      resolve('merged');
    };
    ov.onclick = async e => {
      if (e.target.closest('[data-ec-open]')) { aiBox.hidden = !aiBox.hidden; return; }
      const ai = e.target.closest('[data-ec-ai]')?.dataset.ecAi;
      if (ai === 'gemini') {
        const b = e.target.closest('button'); b.disabled = true; aiStatus.textContent = 'Slučuji…';
        try { useMerged(await aiGenerate(prompt, { temperature: 0.2, maxOutputTokens: 8000, statusElementId: 'ecAiStatus' })); }
        catch (er) { aiStatus.innerHTML = aiErrorMessage(er); }
        finally { b.disabled = false; }
        return;
      }
      if (ai === 'copy') {
        try { await copyToClipboard(prompt); copyMsg.textContent = 'Zkopírováno — vlož to do chatu s AI a odpověď sem.'; }
        catch (_) { const ta = document.getElementById('ecAiPaste'); ta.value = prompt; ta.select(); copyMsg.textContent = 'Schránku prohlížeč nepustil — zadání je v poli níž, zkopíruj ho Ctrl+C a pak ho nahraď odpovědí.'; }
        return;
      }
      if (ai === 'paste') { useMerged(document.getElementById('ecAiPaste').value); return; }
      const b = e.target.closest('[data-ec]'); if (!b) return;
      closeModal('editConflictModal'); resolve(b.dataset.ec);
    };
    openModal('editConflictModal');
  });
}
function canEdit(note) {
  if (MY_ROLE === 'owner')  return true;
  if (MY_ROLE !== 'editor' || !note) return false;
  return note.authorId === ME.uid || note.shareEdit === true || (note.editorIds || []).includes(ME.uid);
}
// Posouvat smí každý, kdo v místnosti může psát — i cizí poznámky.
function canMove(note) {
  return !!note && (MY_ROLE === 'owner' || (MY_ROLE === 'editor' && !ME.isAnonymous));
}
// Kdo smí měnit, kdo poznámku upravuje: autor a vlastník.
function canManageNote(note) {
  return !!note && (MY_ROLE === 'owner' || (MY_ROLE === 'editor' && note.authorId === ME.uid));
}

function setNoteContent(contentEl, note) {
  if (note.contentType === 'html') {
    contentEl.innerHTML = sbSafeHtml(note.content);
  } else {
    contentEl.textContent = note.content || '';
  }
  SBSims.tag(contentEl);
  addImageClickHandlers(contentEl);
  wireWebLinks(contentEl);
  window.SBToc?.render(contentEl);   // vložený obsah: položky přeskočí na nadpis
}

// Compact board card: show ONLY the manually-entered title when set (long
// note bodies — e.g. reading-journal writeups — would otherwise dominate the
// board). Falls back to the full content when no title was given, same as
// before titles existed.
// ── Nadpisy na nastence ───────────────────────────────────────
// Popisek nad skupinou listecku ("Sitě", "Maturita – okruh 3"). Je to
// POZNAMKA s kind:'heading', ne vlastni kolekce: nova kolekce by narazila na
// publikovana pravidla (stejne jako log aktivity) a nefungovala by, kdezto
// notes se zapisovat da. Diky tomu ma zadarmo tazeni, prava i undo mazani.
const HEADING_SIZES = { s: 20, m: 30, l: 44, xl: 64 };

function isHeading(note) { return note?.kind === 'heading'; }
function headingSize(note) {
  const v = +note?.hsize;
  return v > 0 ? v : HEADING_SIZES.l;
}

async function createHeading(storeX, storeY) {
  const canWrite = MY_ROLE !== 'viewer' && !(ME.isAnonymous && MY_ROLE !== 'owner');
  if (!canWrite) { toast('Nadpis muze pridat jen editor.'); return; }
  const title = await sbPrompt('Text nadpisu', '', { ok: 'Přidat', placeholder: 'Nadpis' });
  if (title === null) return;
  const data = {
    kind: 'heading',
    title: (title || 'Nadpis').trim(),
    hsize: HEADING_SIZES.l,
    content: '', contentType: 'html',
    color: 'transparent',
    x: Math.round(storeX), y: Math.round(storeY),
    authorId: ME.uid, authorName: ME.displayName || ME.email,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  };
  try {
    const ref = await db.collection('rooms').doc(ROOM_ID).collection('notes').add(data);
    logActivity('note', `pridal nadpis „${data.title}"`);
    const now = new Date();
    NOTES_MAP.set(ref.id, { id: ref.id, ...data, createdAt: now, updatedAt: now });
  } catch (e) { toast('Chyba: ' + e.message); }
}

async function saveHeading(id, patch) {
  const n = NOTES_MAP.get(id);
  if (n) Object.assign(n, patch);              // hned, at UI necaka na snapshot
  const el = document.getElementById('n-' + id);
  if (el) paintHeading(el, NOTES_MAP.get(id));
  try {
    await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(id).update({
      ...patch, updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  } catch (e) { toast('Nepovedlo se ulozit: ' + e.message); }
}

function paintHeading(el, note) {
  el.classList.add('is-heading');
  el.style.background = 'transparent';
  const t = el.querySelector('.heading-text');
  if (!t) return;
  if (document.activeElement !== t) t.textContent = note.title || 'Nadpis';
  t.style.fontSize = headingSize(note) + 'px';
  t.style.color = note.hcolor || '';
}

// Lista nad nadpisem: velikost, barva, smazani.
function closeHeadingBar() { document.getElementById('headingBar')?.remove(); }

function openHeadingBar(el, id) {
  closeHeadingBar();
  const note = NOTES_MAP.get(id);
  if (!note || !canEdit(note)) return;
  const bar = document.createElement('div');
  bar.id = 'headingBar';
  bar.className = 'img-toolbar';             // stejny vzhled jako lista obrazku
  bar.innerHTML =
    `<span class="it-lbl">Velikost</span>` +
    Object.keys(HEADING_SIZES).map(k =>
      `<button data-size="${k}">${k.toUpperCase()}</button>`).join('') +
    `<span class="it-sep"></span>` +
    `<label class="it-lbl" style="cursor:pointer;">Barva
       <input type="color" id="headingColor" value="${esc(note.hcolor || '#e2e8f0')}"
              style="width:22px;height:18px;border:none;background:none;padding:0;vertical-align:middle;">
     </label>` +
    `<span class="it-sep"></span>` +
    `<button data-del="1" class="it-del" title="Smazat nadpis">🗑️</button>` +
    `<span class="it-lbl" style="opacity:.6;margin-left:6px;">dvojklik = psát</span>`;
  document.body.appendChild(bar);

  const place = () => {
    const r = el.getBoundingClientRect();
    bar.style.left = Math.max(8, Math.min(window.innerWidth - bar.offsetWidth - 8, r.left)) + 'px';
    bar.style.top  = Math.max(8, r.top - bar.offsetHeight - 8) + 'px';
  };
  place();
  const mark = () => bar.querySelectorAll('[data-size]').forEach(b =>
    b.classList.toggle('on', HEADING_SIZES[b.dataset.size] === headingSize(NOTES_MAP.get(id))));
  mark();

  bar.addEventListener('mousedown', e => e.stopPropagation());
  bar.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.del) {
      if (!await sbConfirm('Smazat nadpis?', { ok: 'Smazat', danger: true })) return;
      closeHeadingBar();
      await doDeleteNote(id, false);
      return;
    }
    if (b.dataset.size) { await saveHeading(id, { hsize: HEADING_SIZES[b.dataset.size] }); mark(); place(); }
  });
  bar.querySelector('#headingColor').addEventListener('input', e =>
    saveHeading(id, { hcolor: e.target.value }));

  setTimeout(() => document.addEventListener('click', function once(ev) {
    if (ev.target.closest('#headingBar') || ev.target.closest('#n-' + id)) {
      document.addEventListener('click', once, { once: true }); return;
    }
    closeHeadingBar();
  }, { once: true }), 0);
}

function setNoteCardContent(contentEl, note) {
  const n = pagesOf(note).length;
  if (n) {
    const wired = pagesOf(note).reduce((n, p) => n + outLinks(note, p).length, 0);
    contentEl.innerHTML =
      `<div class="note-guide-kind">📖 Návod</div>` +
      `<div class="note-card-title">${esc(note.title || pagesOf(note)[0].title || 'Návod')}</div>` +
      `<div class="note-guide-badge">${n} ${n === 1 ? 'kapitola' : n < 5 ? 'kapitoly' : 'kapitol'}` +
      `${wired ? ` · ${wired} propojení` : ''}</div>`;
    contentEl.closest('.note')?.classList.add('is-guide');
    return;
  }
  contentEl.closest('.note')?.classList.remove('is-guide');
  const sim = SBSims.card(note);
  contentEl.closest('.note')?.classList.toggle('is-sim', !!sim);
  if (sim) {
    contentEl.innerHTML = '<div class="note-sim-kind sim-play">' + (sim.own ? 'Vlastní simulace' : 'Simulace') + '</div>' +
      `<div class="note-card-title">${esc(note.title || sim.title)}</div>` + (sim.partName ? `<div class="note-sim-part">${esc(sim.partName)}</div>` : '');
    return;
  }
  if (note.title) {
    // Title only, on purpose: a preview line would make existing cards taller
    // and the notes people stacked tightly would start to overlap.
    contentEl.innerHTML = `<div class="note-card-title">${esc(note.title)}</div>`;
  } else {
    setNoteContent(contentEl, note);
  }
}

// Obrázky od AI agenta v otevřené poznámce: široký pod text, úzký nebo na výšku vedle něj (vzhled ve style.css)
function layoutPics(root) {
  root.querySelectorAll('div > img').forEach(img => {
    const wrap = img.parentElement;
    if (img.style.maxWidth !== '360px' || img.style.cssFloat || imgIsFree(img) || wrap.classList.contains('note-doc') || wrap === root) return;
    const set = () => {
      if (!img.naturalWidth) return;
      wrap.style.setProperty('--pic-w', img.naturalWidth + 'px');   // malý obrázek se nezvětšuje
      wrap.classList.add('pic');
      wrap.classList.toggle('pic-tall', img.naturalWidth / img.naturalHeight < 1.15);
    };
    if (img.complete) set(); else img.addEventListener('load', set, { once: true });
  });
}
function addImageClickHandlers(contentEl) {
  contentEl.querySelectorAll('img').forEach(img => {
    // An image wrapped in a chapter link is a BUTTON, not a picture to zoom —
    // leave the click to the link handler.
    if (img.closest('[data-page]') || img.hasAttribute('data-spots')) { img.style.cursor = 'pointer'; return; }
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', e => {
      e.stopPropagation();
      openLightbox(img.src);
    });
  });
}

function renderNote(id, note) {
  if (document.getElementById('n-' + id)) return;
  if (isHeading(note)) return renderHeadingNote(id, note);

  const el = document.createElement('div');
  el.className = 'note';
  el.id        = 'n-' + id;
  el.style.left       = toRenderX(note.x) + 'px';
  el.style.top        = toRenderY(note.y) + 'px';
  el.style.background = note.color || '#fef9c3';
  el.dataset.authorId = note.authorId;
  el.dataset.dragged  = 'false';

  el.innerHTML = `
    <div class="note-pin"><div class="pin-head"></div><div class="pin-needle"></div></div>
    <div class="note-header">
      <span class="note-author">${esc(note.authorName || 'Anon')}</span>
      <div class="note-btns">${editBtnsHTML(canEdit(note), note)}</div>
    </div>
    <div class="note-content"></div>
    <div class="note-time">${fmtTs(note.updatedAt || note.createdAt)}</div>`;

  setNoteCardContent(el.querySelector('.note-content'), note);
  wireNoteButtons(el, id, note);
  paintEditing(el, note);

  if (canMove(note)) makeDraggable(el, id);
  else el.style.cursor = 'pointer';

  el.addEventListener('click', e => {
    if (e.target.closest('[data-action]')) return;
    if (e.target.tagName === 'IMG') return;
    if (el.dataset.dragged === 'true') return;
    if (CONNECT_MODE) { handleNoteConnectClick(id, el); return; }
    // NOTES_MAP, never the `note` this closure captured: the card is drawn
    // once and patched in place afterwards, so the captured copy is whatever
    // the note looked like back then — and it comes from doc.data(), which
    // carries no id at all. Opening a guide that way gave GUIDE.noteId
    // undefined, so the chapter bar never appeared and only the right-click
    // "Otevřít" (which reads NOTES_MAP) worked.
    openNoteDetail(el, NOTES_MAP.get(id) || { id, ...note });
  });

  // Right-CLICK opens the note's context menu; a right-DRAG still pans the
  // board (setupBoardPan owns that), so only a stationary click counts.
  el.addEventListener('mousedown', e => { if (e.button === 2) { el._rcx = e.clientX; el._rcy = e.clientY; } });
  el.addEventListener('contextmenu', e => {
    e.preventDefault(); e.stopPropagation();
    if (Math.hypot(e.clientX - (el._rcx ?? e.clientX), e.clientY - (el._rcy ?? e.clientY)) > 6) return;
    openNoteMenu(e.clientX, e.clientY, id);
  });

  document.getElementById('board').appendChild(el);
  expandBoardIfNeeded(el);
}

// ── Note context menu (right-click on a note) ─────────────────
function closeNoteMenu() { document.getElementById('noteCtxMenu')?.remove(); }
function openNoteMenu(x, y, noteId) {
  closeNoteMenu(); closeBoardMenu();
  const note = NOTES_MAP.get(noteId);
  if (!note) return;
  const canWrite = MY_ROLE !== 'viewer' && !(ME.isAnonymous && MY_ROLE !== 'owner');
  const items = [];
  items.push(`<button class="context-menu-item" data-act="open"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>Otevřít</button>`);
  if (canEdit(note))  items.push(`<button class="context-menu-item" data-act="edit"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/><path d="m15 5 4 4"/></svg>Upravit</button>`);
  if (canWrite)       items.push(`<button class="context-menu-item" data-act="dup"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Duplikovat</button>`);
  if (canWrite)       items.push(`<button class="context-menu-item" data-act="move"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>Přesunout do složky</button>`);
  items.push(`<button class="context-menu-item" data-act="fact"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>Ověřit fakta</button>`);
  items.push(`<button class="context-menu-item" data-act="export"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Exportovat tuhle poznámku</button>`);
  if (canManageNote(note) && !isHeading(note)) items.push(`<button class="context-menu-item" data-act="perm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>Kdo může upravovat…${note.shareEdit || (note.editorIds || []).length ? ' <span class="perm-dot"></span>' : ''}</button>`);
  if (canManageNote(note))  items.push(`<button class="context-menu-item" data-act="del" style="color:#fca5a5;"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>Smazat</button>`);

  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.id = 'noteCtxMenu';
  menu.innerHTML = items.join('');
  document.body.appendChild(menu);
  menu.style.left = x + 'px'; menu.style.top = y + 'px';
  const r = menu.getBoundingClientRect();
  if (r.right > window.innerWidth)   menu.style.left = (window.innerWidth - r.width - 8) + 'px';
  if (r.bottom > window.innerHeight) menu.style.top  = (y - r.height) + 'px';

  menu.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    closeNoteMenu();
    if (act === 'open') openNoteDetail(document.getElementById('n-' + noteId), note);
    else if (act === 'edit') openEdit(noteId, note);
    else if (act === 'dup')  duplicateNote(noteId);
    else if (act === 'move') openMoveToFolderModal(noteId);
    else if (act === 'fact') factCheckNote(noteId);
    else if (act === 'export') openExportModal(new Set([noteId]));
    else if (act === 'perm') openNotePerms(noteId);
    else if (act === 'del')  deleteNote(noteId);
  });
  setTimeout(() => document.addEventListener('click', closeNoteMenu, { once: true }), 0);
}

// ── Oprávnění k jedné poznámce ────────────────────────────────
// Autor (nebo vlastník) rozhodne, kdo kromě něj smí poznámku upravovat:
// nikdo / všichni editoři / vybraní lidé. Posouvat po ploše smí každý
// editor vždycky, to žádné nastavení nepotřebuje.
function openNotePerms(noteId) {
  const note = NOTES_MAP.get(noteId);
  if (!note || !canManageNote(note)) return;
  document.getElementById('notePermModal')?.remove();
  const roles = ROOM.roles || {};
  const editors = (ROOM.memberIds || []).filter(uid => uid !== note.authorId && roles[uid] === 'editor');
  const picked = new Set(note.editorIds || []);
  const mode = note.shareEdit ? 'all' : (picked.size ? 'some' : 'me');
  const wrap = document.createElement('div');
  wrap.className = 'modal-overlay open';
  wrap.id = 'notePermModal';
  wrap.style.zIndex = '700';
  wrap.innerHTML = `
    <div class="modal" style="max-width:420px;">
      <div class="modal-header"><h3>🔑 Kdo může upravovat</h3><button class="modal-close" data-x>✕</button></div>
      <p class="perm-note">„${esc(note.title || noteToPlainText(note).slice(0, 50) || 'Poznámka')}“ · posouvat po ploše může každý editor vždycky.</p>
      <label class="perm-opt"><input type="radio" name="pm" value="me" ${mode === 'me' ? 'checked' : ''}><span><b>Jen autor${MY_ROLE === 'owner' ? ' a vlastník' : ' (a vlastník místnosti)'}</b></span></label>
      <label class="perm-opt"><input type="radio" name="pm" value="all" ${mode === 'all' ? 'checked' : ''}><span><b>Všichni editoři</b><small>každý, kdo má v místnosti roli editor</small></span></label>
      <label class="perm-opt"><input type="radio" name="pm" value="some" ${mode === 'some' ? 'checked' : ''}><span><b>Vybraní lidé</b></span></label>
      <div class="perm-people">${editors.length ? editors.map(uid => `
        <label class="perm-person"><input type="checkbox" value="${esc(uid)}" ${picked.has(uid) ? 'checked' : ''}><span>${esc(memberName(uid))}</span></label>`).join('')
        : '<div class="perm-empty">V místnosti zatím není žádný další editor. Roli editor nastavíš v panelu Členové.</div>'}</div>
      <div class="modal-footer"><button class="btn btn-secondary" data-x>Zrušit</button><button class="btn btn-primary" data-save>Uložit</button></div>
    </div>`;
  document.body.appendChild(wrap);
  const people = wrap.querySelector('.perm-people');
  const sync = () => {
    const m = wrap.querySelector('input[name=pm]:checked').value;
    people.classList.toggle('off', m !== 'some');
  };
  wrap.querySelectorAll('input[name=pm]').forEach(r => r.addEventListener('change', sync));
  people.addEventListener('change', () => { wrap.querySelector('input[value=some]').checked = true; sync(); });
  sync();
  const close = () => wrap.remove();
  wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-x]')) close(); });
  wrap.querySelector('[data-save]').addEventListener('click', async () => {
    const m = wrap.querySelector('input[name=pm]:checked').value;
    const ids = m === 'some' ? [...people.querySelectorAll('input:checked')].map(c => c.value) : [];
    try {
      await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(noteId).update({
        shareEdit: m === 'all',
        editorIds: ids,
      });
      toast(m === 'me' ? 'Upravovat může jen autor.' : m === 'all' ? 'Upravovat můžou všichni editoři.' : `Upravovat může ${ids.length} ${ids.length === 1 ? 'vybraný člověk' : 'vybraných lidí'}.`);
      close();
    } catch (e) { toast('Nepovedlo se: ' + e.message); }
  });
}

// Copy of a note placed slightly offset, authored by me (rules require
// authorId == me for non-owner creates anyway).
async function duplicateNote(noteId) {
  const note = NOTES_MAP.get(noteId);
  if (!note) return;
  try {
    const { id: _omit, ...data } = note;
    await db.collection('rooms').doc(ROOM_ID).collection('notes').add({
      ...data,
      x: (note.x || 60) + 26, y: (note.y || 60) + 26,
      authorId: ME.uid,
      authorName: ME.displayName || ME.email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    toast('Poznámka zduplikována.');
  } catch (e) { toast('Chyba: ' + e.message); }
}

function patchNote(id, note) {
  const el = document.getElementById('n-' + id);
  if (!el) { renderNote(id, note); return; }

  if (isHeading(note)) {
    if (!el.classList.contains('dragging')) {
      el.style.left = toRenderX(note.x) + 'px';
      el.style.top  = toRenderY(note.y) + 'px';
      expandBoardIfNeeded(el);
    }
    paintHeading(el, note);
    return;
  }

  if (!el.classList.contains('dragging')) {
    el.style.left = toRenderX(note.x) + 'px';
    el.style.top  = toRenderY(note.y) + 'px';
    expandBoardIfNeeded(el);
  }
  el.style.background = note.color || '#fef9c3';
  setNoteCardContent(el.querySelector('.note-content'), note);
  el.querySelector('.note-time').textContent = fmtTs(note.updatedAt || note.createdAt);
  paintEditing(el, note);

  const btns = el.querySelector('.note-btns');
  if (btns) {
    btns.innerHTML = editBtnsHTML(canEdit(note), note);
    wireNoteButtons(el, id, note);
  }
}

function editBtnsHTML(editable, note) {
  if (!editable) return '';
  // Smazat smí jen autor a vlastník — sdílené úpravy mazání nezahrnují.
  return `
    <button class="note-btn" data-action="edit"   title="Upravit">✏️</button>` +
    (canManageNote(note) ? `
    <button class="note-btn" data-action="delete" title="Smazat">🗑️</button>` : '');
}

function wireNoteButtons(el, id, note) {
  el.querySelectorAll('[data-action]').forEach(btn => {
    // Remove old listeners by cloning
    const fresh = btn.cloneNode(true);
    btn.replaceWith(fresh);
    fresh.addEventListener('mousedown', e => e.stopPropagation());
    fresh.addEventListener('click', e => {
      e.stopPropagation();
      if (fresh.dataset.action === 'edit')   openEdit(id, NOTES_MAP.get(id) || note);
      if (fresh.dataset.action === 'delete') deleteNote(id);
    });
  });
}

function renderHeadingNote(id, note) {
  const el = document.createElement('div');
  el.className = 'note is-heading';
  el.id = 'n-' + id;
  el.style.left = toRenderX(note.x) + 'px';
  el.style.top  = toRenderY(note.y) + 'px';
  el.dataset.authorId = note.authorId;
  el.dataset.dragged  = 'false';
  const editable = canEdit(note);
  el.innerHTML = `<div class="heading-text"></div>`;
  paintHeading(el, note);

  const t = el.querySelector('.heading-text');
  if (editable) {
    // Jako v tabulkovem editoru: TAZENI kdekoli, psani az na DVOJKLIK.
    // Kdyz byl text trvale contenteditable, zabiral cely nadpis a tahnout
    // slo jen za par pixelu okraje — prakticky vubec.
    t.addEventListener('mousedown', e => { if (t.isContentEditable) e.stopPropagation(); });
    el.addEventListener('dblclick', e => { e.preventDefault(); startHeadingEdit(id, e.clientX, e.clientY); });
    makeDraggable(el, id);
  }
  if (!editable && canMove(note)) makeDraggable(el, id);
  if (editable) {
    el.addEventListener('click', e => {
      if (el.dataset.dragged === 'true') return;
      if (t.isContentEditable) return;      // prave se pise, listu nevytahuj
      openHeadingBar(el, id);
    });
  } else {
    el.style.cursor = canMove(note) ? 'grab' : 'default';
  }

  document.getElementById('board').appendChild(el);
  expandBoardIfNeeded(el);
}

// Zapne psani v nadpisu a postavi kurzor tam, kam se kliklo.
function startHeadingEdit(id, clientX, clientY) {
  const el = document.getElementById('n-' + id);
  const t = el?.querySelector('.heading-text');
  if (!t || t.isContentEditable) return;
  closeHeadingBar();
  t.contentEditable = 'true';
  t.spellcheck = false;
  el.classList.add('editing');
  t.focus();

  const caret = (clientX != null && document.caretRangeFromPoint)
    ? document.caretRangeFromPoint(clientX, clientY) : null;
  const sel = window.getSelection();
  sel.removeAllRanges();
  if (caret) sel.addRange(caret);
  else { const rg = document.createRange(); rg.selectNodeContents(t); sel.addRange(rg); }

  // Konec psani se vola PRIMO (Enter/Esc), ne pres blur: blur nemusi prijit
  // — nezaostrene okno, prekresleni nastenky, prepnuti do seznamu — a nadpis
  // by zustal viset v rezimu psani a nesel by tahnout.
  const stop = () => {
    if (t.contentEditable !== 'true') return;      // idempotentni
    clearTimeout(t._save);
    flushHeading(id);
    t.contentEditable = 'false';
    el.classList.remove('editing');
    const cur = NOTES_MAP.get(id);
    if (!t.textContent.trim() && cur) t.textContent = cur.title || 'Nadpis';
    window.getSelection()?.removeAllRanges();
  };
  // Uklada se UZ PRI PSANI (s prodlevou), ne az na blur: blur nemusi prijit
  // vubec — prekresleni nastenky, zavreni karty, prepnuti do seznamu — a
  // napsany nadpis by se tise ztratil.
  t.oninput = () => { clearTimeout(t._save); t._save = setTimeout(() => flushHeading(id), 600); };
  t.onblur  = stop;
  // Zalozni cesta ven: klik kamkoli mimo tenhle nadpis psani ukonci.
  const outside = ev => {
    if (ev.target.closest('#n-' + id)) return;
    document.removeEventListener('mousedown', outside, true);
    stop();
  };
  setTimeout(() => document.addEventListener('mousedown', outside, true), 0);
  t.onkeydown = e => {
    if (e.key === 'Enter')  { e.preventDefault(); t.blur(); stop(); }
    if (e.key === 'Escape') {
      clearTimeout(t._save);
      t.textContent = NOTES_MAP.get(id)?.title || '';
      t.blur(); stop();
    }
  };
}

function flushHeading(id) {
  const t = document.getElementById('n-' + id)?.querySelector('.heading-text');
  const cur = NOTES_MAP.get(id);
  if (!t || !cur) return;
  const v = t.textContent.trim();
  if (!v || v === cur.title) return;
  saveHeading(id, { title: v });
}

// ── Board auto-expand ─────────────────────────────────────────
function expandBoardIfNeeded(noteEl) {
  const board = document.getElementById('board');
  // offsetWidth/offsetHeight (on the note AND the board) read 0 whenever an
  // ancestor is display:none — which #boardWrap is while the list view is
  // active. Adding a note from there silently under-grew the board, so
  // switching back to the board later showed that note sitting past the
  // grid-textured background in plain unstyled space. Fall back to the
  // note's known fixed CSS width/a reasonable height guess, and read the
  // board's own inline style (set here, always readable regardless of
  // visibility) instead of its live layout box.
  const noteW = noteEl.offsetWidth  || 220;
  const noteH = noteEl.offsetHeight || 160;
  const right  = parseInt(noteEl.style.left) + noteW + 400;
  const bottom = parseInt(noteEl.style.top)  + noteH + 400;
  const curW = parseInt(board.style.width)  || board.offsetWidth  || 3200;
  const curH = parseInt(board.style.height) || board.offsetHeight || 2200;
  if (right  > curW) board.style.width  = right  + 'px';
  if (bottom > curH) board.style.height = bottom + 'px';
}

// ── Drag & drop ───────────────────────────────────────────────
function makeDraggable(el, noteId) {
  // The board uses this marker to let viewers pan by swiping over a note,
  // while editable notes keep one-finger drag for repositioning.
  el.dataset.touchDraggable = 'true';
  el.addEventListener('mousedown', e => {
    if (e.target.closest('[data-action]')) return;
    if (e.button !== 0) return;

    const wrap     = document.getElementById('boardWrap');
    const startX   = e.clientX;
    const startY   = e.clientY;
    const startL   = parseInt(el.style.left)  || 0;
    const startT   = parseInt(el.style.top)   || 0;
    const startSL  = wrap.scrollLeft;
    const startST  = wrap.scrollTop;
    let moved      = false;
    el.dataset.dragged = 'false';

    // Group drag: when this note is part of a multi-selection, all selected
    // notes move together by the same delta.
    const group = (SELECTED.has(noteId) && SELECTED.size > 1)
      ? [...SELECTED]
          .map(gid => ({ gid, gel: document.getElementById('n-' + gid) }))
          .filter(g => g.gel)
          .map(g => ({ ...g, gl: parseInt(g.gel.style.left) || 0, gt: parseInt(g.gel.style.top) || 0 }))
      : null;

    el.classList.add('dragging');
    el.style.zIndex = 100;

    const onMove = mv => {
      moved = true;
      el.dataset.dragged = 'true';
      const dx = (mv.clientX - startX) / BOARD_ZOOM;   // deska je zvětšená přes CSS zoom
      const dy = (mv.clientY - startY) / BOARD_ZOOM;
      if (group) {
        group.forEach(g => {
          g.gel.style.left = Math.max(0, snapRX(g.gl + dx)) + 'px';
          g.gel.style.top  = Math.max(0, snapRY(g.gt + dy)) + 'px';
          expandBoardIfNeeded(g.gel);
        });
      } else {
        el.style.left = Math.max(0, snapRX(startL + dx)) + 'px';
        el.style.top  = Math.max(0, snapRY(startT + dy)) + 'px';
        expandBoardIfNeeded(el);
      }
      redrawConnections();
    };

    const onUp = async () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      el.classList.remove('dragging');
      el.style.zIndex = '';

      if (!moved) return;

      if (group) {
        // Persist every member; ones we can't edit just revert on snapshot.
        await Promise.all(group.map(g =>
          db.collection('rooms').doc(ROOM_ID).collection('notes').doc(g.gid).update({
            x: toStoreX(parseInt(g.gel.style.left)),
            y: toStoreY(parseInt(g.gel.style.top)),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
          }).catch(() => {})));
        return;
      }

      const x = toStoreX(parseInt(el.style.left));
      const y = toStoreY(parseInt(el.style.top));
      try {
        await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(noteId).update({
          x, y,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      } catch (_) { /* silent – position reverts on next snapshot */ }
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
    e.preventDefault();
  });

  // Touch drag: same as the mouse path, but with an 8px movement threshold
  // so a plain tap still opens the note detail (the synthesized click after
  // touchend is suppressed via dataset.dragged only when a real drag ran).
  el.addEventListener('touchstart', e => {
    if (e.target.closest('[data-action]')) return;
    if (e.touches.length !== 1) return;
    if (typeof BOARD_LOCKED !== 'undefined' && BOARD_LOCKED) return;   // zamčená nástěnka: prst posouvá plochu
    const t0 = e.touches[0];
    const startX = t0.clientX, startY = t0.clientY;
    const startL = parseInt(el.style.left) || 0;
    const startT = parseInt(el.style.top)  || 0;
    let moved = false, multiTouch = false;
    el.dataset.dragged = 'false';

    const onMove = mv => {
      // When a second finger lands, switch the gesture over to board pan/zoom
      // and keep this note from moving underneath the pinch.
      if (mv.touches.length > 1) {
        multiTouch = true;
        el.dataset.dragged = 'true';
        mv.preventDefault();
        return;
      }
      if (multiTouch) { mv.preventDefault(); return; }
      const t = mv.touches[0];
      const dx = (t.clientX - startX) / BOARD_ZOOM;
      const dy = (t.clientY - startY) / BOARD_ZOOM;
      if (!moved && Math.hypot(dx, dy) < 8) return; // still a tap
      if (!moved) { moved = true; el.classList.add('dragging'); el.style.zIndex = 100; el.dataset.dragged = 'true'; }
      mv.preventDefault(); // dragging — don't let the board pan/scroll under it
      el.style.left = Math.max(0, snapRX(startL + dx)) + 'px';
      el.style.top  = Math.max(0, snapRY(startT + dy)) + 'px';
      expandBoardIfNeeded(el);
      redrawConnections();
    };

    const onEnd = async () => {
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
      if (!moved) {
        if (multiTouch) setTimeout(() => { el.dataset.dragged = 'false'; }, 150);
        return;
      }
      el.classList.remove('dragging');
      el.style.zIndex = '';
      setTimeout(() => { el.dataset.dragged = 'false'; }, 150); // outlive the ghost click
      const x = toStoreX(parseInt(el.style.left));
      const y = toStoreY(parseInt(el.style.top));
      try {
        await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(noteId).update({
          x, y,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      } catch (_) { /* silent – position reverts on next snapshot */ }
    };

    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
  }, { passive: true });
}

// ── ImgBB upload ──────────────────────────────────────────────
async function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append('image', file);
  const res  = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_KEY}`, { method: 'POST', body: formData });
  const json = await res.json();
  if (!json.success) throw new Error(json.error?.message || 'Upload selhal');
  return json.data.url;
}

// ── Rich toolbar setup ────────────────────────────────────────
// ── Images inside the note editor ─────────────────────────────
// Defaults to a modest inline width instead of a full-width block, so a
// pasted screenshot doesn't swallow the note. Clicking one opens a small
// toolbar: size, how the text flows around it, and delete.
const IMG_SIZES = { s: '150px', m: '240px', l: '380px', full: '100%' };

function imgHtml(url, width) {
  return `<img src="${url}" alt="" style="width:${width || IMG_SIZES.m};max-width:100%;border-radius:6px;` +
         `float:left;margin:4px 12px 6px 0;">`;
}

// ── Uchopy na rozich: skutecne skalovani obrazku ──────────────
// Shift = drz pomer stran, Ctrl = roste ze STREDU (do vsech stran, ne jen
// tam, kam tahnu). Uchopy se kresli do <body>, ne do editoru — cokoli
// vlozeneho do contenteditable by skoncilo v ulozenem obsahu poznamky.
const IMG_MIN = 40;

function closeImgHandles() { document.getElementById('imgHandles')?.remove(); }

function showImgHandles(img, editor, onChange) {
  closeImgHandles();
  const box = document.createElement('div');
  box.id = 'imgHandles';
  box.className = 'img-handles';
  box.innerHTML = ['nw', 'ne', 'sw', 'se'].map(k =>
    `<i class="ih ih-${k}" data-h="${k}"></i>`).join('') +
    `<span class="ih-size" id="ihSize"></span>`;
  document.body.appendChild(box);

  const place = () => {
    const r = img.getBoundingClientRect();
    box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;`;
    const lbl = box.querySelector('#ihSize');
    if (lbl) lbl.textContent = Math.round(r.width) + ' × ' + Math.round(r.height);
  };
  place();
  box._place = place;

  box.addEventListener('mousedown', e => {
    const h = e.target.closest('[data-h]');
    if (!h) return;
    e.preventDefault(); e.stopPropagation();
    const k = h.dataset.h;
    const r = img.getBoundingClientRect();
    // Pomer ber z PRIROZENYCH rozmeru: vykreslena vyska je 0, dokud se
    // obrazek nenacte, a Shift by pak delal ctverec.
    const ratio = (img.naturalWidth && img.naturalHeight)
      ? img.naturalHeight / img.naturalWidth
      : (r.height / r.width || 1);
    const x0 = e.clientX, y0 = e.clientY;
    const w0 = r.width || img.naturalWidth || IMG_MIN;
    const h0 = r.height || Math.round(w0 * ratio);
    // Pri volnem umisteni se pri tahu za levy/horni roh musi posunout i
    // pozice, jinak by obrazek "utikal" misto aby se zmensoval.
    const free = img.style.position === 'absolute';
    const l0 = parseFloat(img.style.left) || 0, t0 = parseFloat(img.style.top) || 0;

    const move = mv => {
      const dirX = (k === 'ne' || k === 'se') ? 1 : -1;
      const dirY = (k === 'sw' || k === 'se') ? 1 : -1;
      let dw = (mv.clientX - x0) * dirX;
      let dh = (mv.clientY - y0) * dirY;
      if (mv.ctrlKey || mv.metaKey) { dw *= 2; dh *= 2; }   // roste ze stredu
      let w = w0 + dw, hgt = h0 + dh;
      if (mv.shiftKey) { hgt = w * ratio; }                  // drz pomer
      w = Math.max(IMG_MIN, w);
      hgt = Math.max(IMG_MIN, hgt);
      img.style.width = Math.round(w) + 'px';
      img.style.height = Math.round(hgt) + 'px';
      img.style.maxWidth = '100%';
      if (free) {
        // Ze stredu: uber pulku prirustku na obe strany. Jinak posouvej jen
        // tu hranu, za kterou se tahne.
        if (mv.ctrlKey || mv.metaKey) {
          img.style.left = Math.round(l0 - (w - w0) / 2) + 'px';
          img.style.top  = Math.round(t0 - (hgt - h0) / 2) + 'px';
        } else {
          if (dirX < 0) img.style.left = Math.round(l0 - (w - w0)) + 'px';
          if (dirY < 0) img.style.top  = Math.round(t0 - (hgt - h0)) + 'px';
        }
      }
      place();
      onChange?.();
    };
    const up = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      box.classList.remove('sizing');
    };
    box.classList.add('sizing');
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  });
  return box;
}

// ── Volne umisteni: obrazek kamkoli, pred text nebo pod nej ───
function imgIsFree(img) { return img.style.position === 'absolute'; }

function makeImgFree(img, editor) {
  const er = editor.getBoundingClientRect(), r = img.getBoundingClientRect();
  const w = Math.round(r.width), h = Math.round(r.height);
  img.style.cssFloat = 'none';
  img.style.display = 'block';
  img.style.margin = '0';
  img.style.position = 'absolute';
  img.style.left = Math.round(r.left - er.left + editor.scrollLeft) + 'px';
  img.style.top  = Math.round(r.top  - er.top  + editor.scrollTop)  + 'px';
  img.style.width = w + 'px';
  img.style.height = h + 'px';
  img.style.maxWidth = 'none';
  img.style.zIndex = '2';
}

function makeImgInline(img) {
  ['position', 'left', 'top', 'zIndex'].forEach(k => { img.style[k] = ''; });
  img.style.maxWidth = '100%';
  img.style.height = '';
  img.style.cssFloat = 'left';
  img.style.display = '';
  img.style.margin = '4px 12px 6px 0';
}

// Obtékání jako ve Wordu. Volné režimy (před/za textem) drží pozici v px
// vůči sloupci textu — editor i zobrazení poznámky mají stejně široký sloupec
// (viz --doc-w v CSS), takže obrázek sedí na stejném místě.
function imgWrapMode(img) {
  if (imgIsFree(img)) return img.style.zIndex === '0' ? 'behind' : 'front';
  const f = img.style.cssFloat || img.style.float;
  if (f === 'left' || f === 'right') return f;
  return img.style.display === 'inline' || img.style.display === 'inline-block' ? 'inline' : 'block';
}

function setImgWrap(img, mode, editor) {
  if (mode === 'front' || mode === 'behind') {
    if (!imgIsFree(img)) makeImgFree(img, editor);
    img.style.zIndex = mode === 'behind' ? '0' : '2';
    return;
  }
  if (imgIsFree(img)) makeImgInline(img);
  img.style.height = '';
  if (mode === 'left')   { img.style.cssFloat = 'left';  img.style.display = 'block'; img.style.margin = '4px 14px 8px 0'; img.style.verticalAlign = ''; }
  if (mode === 'right')  { img.style.cssFloat = 'right'; img.style.display = 'block'; img.style.margin = '4px 0 8px 14px'; img.style.verticalAlign = ''; }
  if (mode === 'block')  { img.style.cssFloat = 'none';  img.style.display = 'block'; img.style.margin = '10px auto'; img.style.verticalAlign = ''; }
  if (mode === 'inline') { img.style.cssFloat = 'none';  img.style.display = 'inline'; img.style.margin = '0 3px'; img.style.verticalAlign = 'bottom'; }
}

// Volný obrázek musí zůstat ve sloupci textu: jinak trčí z editoru ven a v
// detailu leží jinde. Starší poznámky vznikly v širším editoru, proto se to
// srovná i při otevření.
function clampFreeImages(editor) {
  const W = editor.clientWidth;
  // Na úzkém displeji (telefon) nic neměnit — jinak by se obrázek natrvalo
  // zmenšil i pro počítač.
  if (W < 600) return;
  editor.querySelectorAll('img').forEach(img => {
    if (!imgIsFree(img)) return;
    let w = img.offsetWidth;
    if (w > W) {
      const h = img.offsetHeight;
      img.style.width = W + 'px';
      if (h) img.style.height = Math.round(h * W / w) + 'px';
      w = W;
    }
    const l = parseFloat(img.style.left) || 0, t = parseFloat(img.style.top) || 0;
    const nl = Math.min(Math.max(0, l), Math.max(0, W - w));
    if (nl !== l) img.style.left = Math.round(nl) + 'px';
    if (t < 0) img.style.top = '0px';
  });
}

// Tazeni volne umisteneho obrazku po plose poznamky.
function dragFreeImg(img, editor, e, after) {
  if (!imgIsFree(img)) return;
  e.preventDefault();
  const l0 = parseFloat(img.style.left) || 0, t0 = parseFloat(img.style.top) || 0;
  const x0 = e.clientX, y0 = e.clientY;
  const move = mv => {
    img.style.left = Math.round(l0 + mv.clientX - x0) + 'px';
    img.style.top  = Math.round(Math.max(0, t0 + mv.clientY - y0)) + 'px';
    after?.();
  };
  const up = () => {
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    clampFreeImages(editor);
    after?.();
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
}

function setupEditorImages(editor) {
  if (!editor || editor._imgWired) return;
  editor._imgWired = true;

  // Ctrl+V of an image: the browser would otherwise inline a multi-megabyte
  // base64 data URL straight into the note — too big for a Firestore document
  // and impossible to resize sensibly. Upload it and insert a real <img>.
  editor.addEventListener('paste', async e => {
    const items = [...(e.clipboardData?.items || [])];
    const imgItem = items.find(i => i.type && i.type.startsWith('image/'));
    if (!imgItem) {
      // Pasted rich text can still carry oversized images — normalise them
      // after the browser has done its insertion.
      setTimeout(() => normalizeEditorImages(editor), 0);
      return;
    }
    e.preventDefault();
    const file = imgItem.getAsFile();
    if (!file) return;
    const sel = window.getSelection();
    const range = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    toast('Nahrávám obrázek…');
    try {
      const url = await uploadToImgBB(file);
      editor.focus();
      if (range) { sel.removeAllRanges(); sel.addRange(range); }
      document.execCommand('insertHTML', false, imgHtml(url));
      toast('Obrázek vložen ✓');
    } catch (err) { toast('Chyba uploadu: ' + err.message); }
  });

  // Drag & drop from the file system / another tab
  editor.addEventListener('drop', async e => {
    const file = [...(e.dataTransfer?.files || [])].find(f => f.type.startsWith('image/'));
    if (!file) return;
    e.preventDefault();
    toast('Nahrávám obrázek…');
    try {
      const url = await uploadToImgBB(file);
      editor.focus();
      document.execCommand('insertHTML', false, imgHtml(url));
    } catch (err) { toast('Chyba uploadu: ' + err.message); }
  });

  editor.addEventListener('click', e => {
    if (e.target.tagName === 'IMG') { e.stopPropagation(); openImgToolbar(e.target, editor); }
    else closeImgToolbar();
  });

  // Volne umisteny obrazek se tahne mysi po plose poznamky.
  editor.addEventListener('mousedown', e => {
    if (e.target.tagName !== 'IMG' || !imgIsFree(e.target)) return;
    dragFreeImg(e.target, editor, e, () => {
      document.getElementById('imgHandles')?._place?.();
      document.getElementById('imgZones')?._place?.();
    });
  });
}

// Anything that arrived by other means (old notes, pasted HTML) still gets a
// sane width so it can't blow the layout apart.
function normalizeEditorImages(editor) {
  editor.querySelectorAll('img').forEach(img => {
    if (/^data:/i.test(img.src) && img.src.length > 200000) { img.remove(); return; }
    if (!img.style.width) { img.style.width = IMG_SIZES.m; img.style.maxWidth = '100%'; }
  });
}

function closeImgToolbar() {
  document.getElementById('imgToolbar')?.remove();
  document.getElementById('imgZones')?.remove();
  closeImgHandles();
}

// Ukaz, KDE na obrazku jsou klikaci oblasti, uz pri psani kapitoly. Kresli se
// do <body> nad obrazek, ne do editoru — cokoli vlozeneho do contenteditable
// by se ulozilo do obsahu poznamky.
function showEditorZones(img) {
  document.getElementById('imgZones')?.remove();
  const spots = hotspotsOf(img);
  if (!spots.length) return;
  const wrap = document.createElement('div');
  wrap.id = 'imgZones';
  wrap.className = 'img-zones';
  document.body.appendChild(wrap);
  const place = () => {
    const r = img.getBoundingClientRect();
    wrap.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;`;
  };
  wrap.innerHTML = spots.map(sp => `<div class="img-zone" style="left:${sp.x}%;top:${sp.y}%;width:${sp.w}%;height:${sp.h}%;">
      <span>${esc(sp.label || 'Oblast')}</span></div>`).join('');
  place();
  wrap._place = place;
}

function openImgToolbar(img, editor) {
  closeImgToolbar();
  const bar = document.createElement('div');
  bar.id = 'imgToolbar';
  bar.className = 'img-toolbar';
  const I = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  bar.innerHTML = `
    <span class="it-lbl">Velikost</span>
    <button data-size="s" title="Malý">S</button>
    <button data-size="m" title="Střední">M</button>
    <button data-size="l" title="Velký">L</button>
    <button data-size="full" title="Přes celou šířku">${I('<path d="M3 9V5h4M21 9V5h-4M3 15v4h4M21 15v4h-4"/>')}</button>
    <span class="it-sep"></span>
    <span class="it-lbl">Obtékání</span>
    <button data-wrap="inline" title="V textu — obrázek je jako písmeno v řádku">${I('<path d="M3 10.5h3M17 10.5h4M3 18h18"/><rect x="7.5" y="6" width="8" height="8" rx="1" fill="currentColor" stroke="none" opacity=".55"/>')}</button>
    <button data-wrap="left" title="Obtékat zprava — obrázek vlevo, text vedle">${I('<path d="M15 6h6M15 10h6M15 14h6M3 18h18"/><rect x="3" y="5" width="9" height="9" rx="1" fill="currentColor" stroke="none" opacity=".55"/>')}</button>
    <button data-wrap="right" title="Obtékat zleva — obrázek vpravo, text vedle">${I('<path d="M3 6h6M3 10h6M3 14h6M3 18h18"/><rect x="12" y="5" width="9" height="9" rx="1" fill="currentColor" stroke="none" opacity=".55"/>')}</button>
    <button data-wrap="block" title="Nad a pod textem — obrázek na samostatném řádku">${I('<path d="M3 4h18M3 20h18"/><rect x="7" y="7.5" width="10" height="9" rx="1" fill="currentColor" stroke="none" opacity=".55"/>')}</button>
    <button data-wrap="front" title="Před textem — volně, táhni kamkoli">${I('<path d="M3 6h18M3 10h18M3 14h18M3 18h18" opacity=".45"/><rect x="8" y="7" width="9" height="9" rx="1" fill="currentColor" stroke="none"/>')}</button>
    <button data-wrap="behind" title="Za textem — volně, text je přes obrázek">${I('<rect x="8" y="7" width="9" height="9" rx="1" fill="currentColor" stroke="none" opacity=".3"/><path d="M3 6h18M3 10h18M3 14h18M3 18h18"/>')}</button>
    <span class="it-sep"></span>
    <button data-spots="1" title="Klikací oblasti — víc odkazů na jednom obrázku">${I('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>')}<span>Oblasti</span></button>
    <button data-zoom="1" title="Zvětšit na celou obrazovku — screenshot se dá přečíst">${I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>')}</button>
    <span class="it-sep"></span>
    <button data-del="1" class="it-del" title="Odstranit obrázek">🗑️</button>`;
  document.body.appendChild(bar);

  const place = () => {
    const r = img.getBoundingClientRect();
    bar.style.left = Math.max(8, Math.min(window.innerWidth - bar.offsetWidth - 8, r.left)) + 'px';
    bar.style.top  = Math.max(8, r.top - bar.offsetHeight - 8) + 'px';
    document.getElementById('imgZones')?._place?.();
    document.getElementById('imgHandles')?._place?.();
  };
  showEditorZones(img);
  place();
  // Editor scrolluje -> prekryv i listu drzet u obrazku.
  editor?.addEventListener('scroll', place);

  const mark = () => {
    const w = img.style.width || '';
    bar.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('on', IMG_SIZES[b.dataset.size] === w));
    const cur = imgWrapMode(img);
    bar.querySelectorAll('[data-wrap]').forEach(b => b.classList.toggle('on', b.dataset.wrap === cur));
  };
  mark();
  // Uchopy na rohy — tazenim se obrazek skutecne skaluje.
  showImgHandles(img, editor, () => { place(); mark(); });

  bar.addEventListener('mousedown', e => e.preventDefault()); // keep the caret
  bar.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.del) { img.remove(); closeImgToolbar(); editor.focus(); return; }
    if (b.dataset.spots) { closeImgToolbar(); openHotspotEditor(img); return; }
    if (b.dataset.zoom)  { openLightbox(img.currentSrc || img.src); return; }
    if (b.dataset.wrap) {
      setImgWrap(img, b.dataset.wrap, editor);
      mark(); place(); showImgHandles(img, editor, () => { place(); mark(); });
      return;
    }
    // Vyber velikosti zahodi rucne dotazenou vysku, at si obrazek vrati pomer.
    if (b.dataset.size) { img.style.width = IMG_SIZES[b.dataset.size]; img.style.height = ''; img.style.maxWidth = imgIsFree(img) ? 'none' : '100%'; }
    mark(); place();
    document.getElementById('imgHandles')?._place?.();
  });

  // Close when clicking elsewhere / scrolling away
  setTimeout(() => document.addEventListener('click', function once(ev) {
    if (ev.target.closest('#imgToolbar') || ev.target === img) { document.addEventListener('click', once, { once: true }); return; }
    closeImgToolbar();
  }, { once: true }), 0);
}




// ── Image hotspots: several clickable areas on ONE picture ────
// The areas live on the <img> itself as data-spots JSON, so they travel with
// the image through copy/paste, saving and export. Coordinates are PERCENT of
// the image box, which keeps them correct at any rendered size.
//   [{ x, y, w, h, page, label }]
let HS = null;   // { img, spots } while the editor modal is open

function hotspotsOf(img) {
  try {
    const raw = img.getAttribute('data-spots');
    const arr = raw ? JSON.parse(raw) : [];
    // A zone with no target yet is still a zone — you name it here and point
    // it at a chapter later, in the map.
    return Array.isArray(arr) ? arr.filter(s => s && (s.page || s.label)) : [];
  } catch (_) { return []; }
}

// ── Viewing: lay the areas over the picture ───────────────────
// The wrapper is built at render time, so the stored HTML stays a plain <img>.
function renderHotspots(root, note, onGo) {
  root.querySelectorAll('img[data-spots]').forEach(img => {
    if (img.parentElement?.classList.contains('hs-wrap')) return;   // already done
    const spots = hotspotsOf(img);
    if (!spots.length) return;

    const wrap = document.createElement('span');
    wrap.className = 'hs-wrap';
    img.replaceWith(wrap);
    wrap.appendChild(img);

    spots.forEach(sp => {
      const target = note ? pageById(note, sp.page) : null;
      const name = sp.label || target?.title || 'Oblast';
      const a = document.createElement('button');
      a.className = 'hs-area' + (target ? '' : ' unlinked');
      a.style.cssText = `left:${sp.x}%;top:${sp.y}%;width:${sp.w}%;height:${sp.h}%;`;
      a.title = target ? name : name + ' — zatím nikam nevede (propoj v mapě)';
      a.innerHTML = `<span class="hs-tip">${esc(name)}${target ? '' : ' · nepropojeno'}</span>`;
      if (target) a.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        onGo(sp.page);
      });
      wrap.appendChild(a);
    });
  });
}

// ── Editing ───────────────────────────────────────────────────
// Current on-screen scale of the stage image (1 = actual pixels).
function hsScale() {
  const im = document.getElementById('hsImg');
  if (!im || !im.naturalWidth) return 1;
  return im.getBoundingClientRect().width / im.naturalWidth;
}

// 'fit' = shrink to the visible area (never blow a small picture up);
// a number = that scale, clamped so you can still get back out.
function setHsZoom(z) {
  const im = document.getElementById('hsImg');
  const scroll = document.getElementById('hsScroll');
  if (!im || !scroll || !im.naturalWidth) return;
  let scale;
  if (z === 'fit') {
    const availW = scroll.clientWidth - 20, availH = scroll.clientHeight - 20;
    scale = Math.min(1, availW / im.naturalWidth, availH / im.naturalHeight);
    HS.zoom = 'fit';
  } else {
    scale = Math.max(0.05, Math.min(8, z));
    HS.zoom = scale;
  }
  im.style.width = Math.round(im.naturalWidth * scale) + 'px';
  const val = document.getElementById('hsZoomVal');
  if (val) val.textContent = Math.round(scale * 100) + ' %';
}

function openHotspotEditor(img) {
  const note = NOTES_MAP.get(EDIT_ID || GUIDE?.noteId);
  if (!note || !pagesOf(note).length) {
    toast('Nejdřív z poznámky udělej návod (📖 v detailu) — oblasti vedou na kapitoly.');
    return;
  }
  HS = { img, spots: hotspotsOf(img) };

  const stage = document.getElementById('hsStage');
  stage.innerHTML = `<img id="hsImg" src="${esc(img.getAttribute('src'))}" alt="" draggable="false">`;
  openModal('hotspotModal');
  drawHotspotBoxes();

  const stageImg = document.getElementById('hsImg');
  HS.zoom = 'fit';
  // The picture only becomes readable once it can be shown at its own size, so
  // it may be bigger than the modal and .hs-scroll pans over it.
  setHsZoom('fit');
  stageImg.addEventListener('load', () => setHsZoom(HS.zoom));
  if (stageImg.complete && stageImg.naturalWidth) setHsZoom('fit');

  document.getElementById('hsZoomIn').onclick  = () => setHsZoom(hsScale() * 1.25);
  document.getElementById('hsZoomOut').onclick = () => setHsZoom(hsScale() / 1.25);
  document.getElementById('hsZoomFit').onclick = () => setHsZoom('fit');
  document.getElementById('hsZoom1').onclick   = () => setHsZoom(1);

  const scroll = document.getElementById('hsScroll');
  scroll.onwheel = e => {
    if (!e.ctrlKey) return;              // plain wheel keeps scrolling the area
    e.preventDefault();
    setHsZoom(hsScale() * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
  };

  let box = null, start = null;

  stage.onmousedown = e => {
    if (e.target.closest('.hs-edit-del')) return;
    const r = stageImg.getBoundingClientRect();
    if (!r.width) return;
    start = { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
    box = document.createElement('div');
    box.className = 'hs-draw';
    stage.appendChild(box);
    e.preventDefault();
  };
  stage.onmousemove = e => {
    if (!box) return;
    const r = stageImg.getBoundingClientRect();
    const cur = { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
    const x = Math.max(0, Math.min(start.x, cur.x)), y = Math.max(0, Math.min(start.y, cur.y));
    const w = Math.min(100 - x, Math.abs(cur.x - start.x)), h = Math.min(100 - y, Math.abs(cur.y - start.y));
    box.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%;`;
    box._rect = { x, y, w, h };
  };
  stage.onmouseup = async e => {
    if (!box) return;
    const rect = box._rect;
    box.remove(); box = null;
    // A stray click shouldn't create an invisible area.
    if (!rect || rect.w < 2 || rect.h < 2) return;
    // Just a name here. Where it leads is drawn in the map, the same way
    // chapters are wired to each other — one place for all the connecting.
    const label = await sbPrompt('Jak se ta oblast jmenuje?', '', { ok: 'Přidat', placeholder: 'Oblast' });
    if (label === null || !HS) return;
    HS.spots.push({ ...rect, label: label.trim() || 'Oblast', page: null });
    drawHotspotBoxes();
  };
  stage.onmouseleave = () => { if (box) { box.remove(); box = null; } };

  document.getElementById('hsSave').onclick = saveHotspots;
}

// Flat list of every chapter, for the two "pick a chapter" menus. No
// indentation any more — chapters aren't nested, so there is nothing to indent.
function pageMenuList(note) {
  const main = mainPage(note);
  return pagesOf(note).map(p =>
    `<button class="context-menu-item" data-p="${esc(p.id)}">
       <span class="crumb-no">${p.id === main?.id ? '★' : esc(pageLabel(note, p.id))}</span> ${esc(p.title || 'Kapitola')}
     </button>`).join('');
}

function drawHotspotBoxes() {
  const stage = document.getElementById('hsStage');
  stage.querySelectorAll('.hs-edit').forEach(n => n.remove());
  HS.spots.forEach((sp, i) => {
    const b = document.createElement('div');
    b.className = 'hs-edit';
    b.style.cssText = `left:${sp.x}%;top:${sp.y}%;width:${sp.w}%;height:${sp.h}%;`;
    const note = NOTES_MAP.get(EDIT_ID || GUIDE?.noteId);
    const target = sp.page && note ? pageById(note, sp.page) : null;
    b.className = 'hs-edit' + (target ? '' : ' unlinked');
    b.innerHTML = `<span class="hs-edit-label">${esc(sp.label || 'Oblast')}` +
                  `${target ? ' → ' + esc(target.title || 'Kapitola') : ' · nepropojeno'}</span>` +
                  `<button class="hs-edit-del" data-i="${i}" title="Odebrat oblast">✕</button>`;
    b.querySelector('.hs-edit-del').addEventListener('click', e => {
      e.stopPropagation();
      HS.spots.splice(i, 1);
      drawHotspotBoxes();
    });
    stage.appendChild(b);
  });

  const list = document.getElementById('hsList');
  list.innerHTML = HS.spots.length
    ? `<div class="hs-list-h">${HS.spots.length} ${HS.spots.length === 1 ? 'oblast' : HS.spots.length < 5 ? 'oblasti' : 'oblastí'}</div>` +
      HS.spots.map((s, i) => `<div class="hs-row"><span>${esc(s.label || 'Kapitola')}</span>
        <button class="hs-row-del" data-i="${i}">Odebrat</button></div>`).join('')
    : '<div class="hs-list-h">Zatím žádná oblast — nakresli ji tažením přes obrázek.</div>';
  list.querySelectorAll('.hs-row-del').forEach(b => b.addEventListener('click', () => {
    HS.spots.splice(+b.dataset.i, 1);
    drawHotspotBoxes();
  }));
}

function saveHotspots() {
  if (!HS) return;
  if (HS.spots.length) {
    HS.img.setAttribute('data-spots', JSON.stringify(HS.spots.map(s => ({
      x: +s.x.toFixed(2), y: +s.y.toFixed(2), w: +s.w.toFixed(2), h: +s.h.toFixed(2),
      page: s.page || null, label: s.label || 'Oblast',
    }))));
  } else {
    HS.img.removeAttribute('data-spots');
  }
  closeModal('hotspotModal');
  const img = HS.img;
  const loose = HS.spots.filter(s => !s.page).length;
  toast(HS.spots.length
    ? `Uloženo ${HS.spots.length} oblastí — ulož kapitolu` +
      (loose ? `, pak je v 🗺️ mapě propoj (${loose} zatím nikam nevede).` : '.')
    : 'Oblasti odebrány.');
  HS = null;
  // Zpatky k obrazku i s prekryvem oblasti. Driv se nezobrazil nic: listu
  // obrazku zavira uz otevreni editoru oblasti, takze podminka na ni nikdy
  // neplatila a po ulozeni jsi videl jen holy obrazek.
  const editor = img?.closest('.rich-editor');
  if (editor && img.isConnected) { openImgToolbar(img, editor); }
}

// ── Guides: chapters wired up by hand ─────────────────────────
// A note may carry `pages: [{id, title, content, links, main}]`. Without that
// field it is an ordinary note and behaves exactly as before.
//
// Chapters are a FLAT set — they are not a tree and none of them owns
// another. What makes a guide is the arrows YOU draw between them in the map:
//   links: [{ to, label }]   ("z téhle kapitoly se pokračuje sem")
// and one chapter marked `main: true` as the place a reader starts. That's the
// whole model, so a chapter can branch into several directions, several
// chapters can lead into the same one, and a branch can rejoin the main line
// — none of which a parent/child tree could express.
//
// Before 9.35 the flow was implied by `parentId`, which forced every chapter
// to be a "sub-chapter" of exactly one other. Those guides still read
// correctly (see outLinks) and are converted to real arrows the first time an
// editor opens the map.
let GUIDE = null;   // { noteId, pageId, history: [] } while a guide is open

const pagesOf = note => (Array.isArray(note?.pages) ? note.pages : []);
const pageById = (note, id) => pagesOf(note).find(p => p.id === id) || null;
const childPages = (note, parentId) => pagesOf(note).filter(p => (p.parentId || null) === (parentId || null));

function newPageId() {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Where a reader starts. Falls back to the first chapter so a guide always
// has an entry point, even before anyone marks one.
function mainPage(note) {
  const pages = pagesOf(note);
  return pages.find(p => p.main) || pages[0] || null;
}

// Plain 1..n, by position in the array — a free graph has no "1.b.a" to
// compute, and a number is still handy for pointing at a card in the map.
// Cislo kapitoly. Poradi v poli je jen vychozi navrh — kdo si chce navod
// ocislovat po svem (1, 1a, 2.3, "A"), prepise si ho a drzi se ho.
function pageLabel(note, pageId) {
  const pages = pagesOf(note);
  const i = pages.findIndex(p => p.id === pageId);
  if (i < 0) return '';
  const own = pages[i].num;
  return own != null && String(own).trim() ? String(own).trim() : String(i + 1);
}

async function setPageNumber(pageId) {
  const note = NOTES_MAP.get(GUIDE.noteId);
  const page = pageById(note, pageId);
  if (!page) return;
  const cur = page.num != null ? String(page.num) : '';
  const v = await sbPrompt('Číslo kapitoly\nKdyž ho necháš prázdné, vrátí se číslo podle pořadí.', cur);
  if (v === null) return;
  await savePages(GUIDE.noteId, pagesOf(note).map(p =>
    p.id === pageId ? { ...p, num: v.trim() || null } : p));
  renderGuideMap();
  renderGuide();
}

// Everywhere this chapter leads. Legacy parentId children are reported as
// links too, so a guide made before 9.35 still works for a viewer who can't
// write the migration.
function outLinks(note, page) {
  if (!page) return [];
  const explicit = linksOf(page).filter(l => pageById(note, l.to));
  const seen = new Set(explicit.map(l => l.to));
  const legacy = pagesOf(note)
    .filter(p => p.parentId === page.id && !seen.has(p.id))
    .map(p => ({ to: p.id, label: p.title || 'Kapitola' }));
  return [...explicit, ...legacy];
}

// Chapters that lead HERE — shown so you can see what a chapter hangs off of.
// A clickable zone on a picture counts: it is a way in like any other, and
// leaving it out made a chapter that zones point at read "zatím nepropojená".
function inLinks(note, pageId) {
  return pagesOf(note).filter(p =>
    outLinks(note, p).some(l => l.to === pageId) ||
    zonesOfPage(p).some(z => z.to === pageId));
}

// One-shot conversion of the old parentId tree into real arrows.
function migrateGuideLinks(pages) {
  if (!pages.some(p => p.parentId)) return null;
  const byId = new Map(pages.map(p => [p.id, p]));
  const extra = new Map();          // parentId -> [{to,label}]
  pages.forEach(p => {
    if (!p.parentId || !byId.has(p.parentId)) return;
    const cur = extra.get(p.parentId) || [];
    cur.push({ to: p.id, label: p.title || 'Kapitola' });
    extra.set(p.parentId, cur);
  });
  return pages.map(p => {
    const add = (extra.get(p.id) || []).filter(l => !linksOf(p).some(x => x.to === l.to));
    const { parentId, ...rest } = p;
    return { ...rest, links: [...linksOf(p), ...add] };
  });
}

// Firestore odmitne CELY zapis, kdyz je kdekoliv `undefined`
// ("Unsupported field value: undefined") - a projevi se to jako "nejde smazat".
// Driv to zpusoboval `parentId: undefined` z mazani kapitoly; tenhle filtr je
// posledni pojistka, aby na tom nespadlo nic dalsiho.
function stripUndefined(v) {
  if (Array.isArray(v)) return v.map(stripUndefined);
  if (v && typeof v === 'object' && !(v instanceof Date) && typeof v.toDate !== 'function') {
    const out = {};
    Object.keys(v).forEach(k => { if (v[k] !== undefined) out[k] = stripUndefined(v[k]); });
    return out;
  }
  return v;
}

async function savePages(noteId, pages, extra) {
  pages = stripUndefined(pages);
  await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(noteId).update({
    pages,
    ...extra,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  });
  // Update the local copy straight away. Without this every caller renders
  // BEFORE the Firestore snapshot lands, finds no chapters and bails out —
  // which is exactly why "make this a guide" and "add a subchapter" looked
  // like they did nothing at all.
  const n = NOTES_MAP.get(noteId);
  if (n) n.pages = pages;
}

// Create a guide straight away — the board's own "add a guide" action, so
// you don't have to make a note first and convert it. It IS still a note
// document underneath (that's what keeps permissions, search, export, AI and
// comments working without a second implementation), it just starts life
// with chapters and shows up on the board as a guide.
async function createGuide(storeX, storeY) {
  const canWrite = MY_ROLE !== 'viewer' && !(ME.isAnonymous && MY_ROLE !== 'owner');
  if (!canWrite) { toast('Návod může přidat jen editor.'); return; }
  const title = await sbPrompt('Název návodu', 'Nový návod', { ok: 'Vytvořit' });
  if (title === null) return;
  const first = { id: newPageId(), title: 'Úvod', content: '', links: [], main: true };
  const data = {
    title: (title || 'Nový návod').trim(),
    content: '', contentType: 'html',
    color: '#ede9fe',                         // guides get their own colour
    pages: [first],
    x: Math.round(storeX), y: Math.round(storeY),
    authorId: ME.uid, authorName: ME.displayName || ME.email,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  };
  try {
    const ref = await db.collection('rooms').doc(ROOM_ID).collection('notes').add(data);
    logActivity('note', `vytvořil návod „${data.title}"`);
    // Seed the local map with what we just wrote instead of waiting on the
    // snapshot — otherwise opening it here races the round-trip and silently
    // does nothing (the same trap that broke "make this a guide").
    // serverTimestamp() is a sentinel with no value yet — swap in a local
    // date for the seeded copy, or the detail shows "Invalid Date" until the
    // snapshot arrives.
    const now = new Date();
    const note = { id: ref.id, ...data, createdAt: now, updatedAt: now };
    NOTES_MAP.set(ref.id, note);
    GUIDE = { noteId: ref.id, pageId: first.id, history: [] };
    openNoteDetail(document.getElementById('n-' + ref.id), note);
    openGuideMap();
  } catch (e) { toast('Chyba: ' + e.message); }
}

// Turn a plain note into a guide: its current content becomes chapter 1.
async function convertToGuide(noteId) {
  const note = NOTES_MAP.get(noteId);
  if (!note || pagesOf(note).length) return;
  const first = { id: newPageId(), title: note.title || 'Úvod', content: note.content || '', links: [], main: true };
  try {
    await savePages(noteId, [first]);
    toast('Z poznámky je návod — přidej podkapitoly ＋');
    GUIDE = { noteId, pageId: first.id, history: [] };
    renderGuide();
  } catch (e) { toast('Chyba: ' + e.message); }
}

// ── Rendering ─────────────────────────────────────────────────
function renderGuide() {
  if (!GUIDE) return;
  // The guide bar lives in the note-detail modal. If that isn't in the page,
  // bail out instead of throwing — a throw here used to abort whatever called
  // us (deleting a chapter, for one) half way through.
  const bar = document.getElementById('guideBar');
  const contentEl = document.getElementById('detailContent');
  if (!bar || !contentEl) return;
  const note = NOTES_MAP.get(GUIDE.noteId);
  const pages = pagesOf(note);
  if (!pages.length) return;
  if (!pageById(note, GUIDE.pageId)) GUIDE.pageId = pages[0].id;
  const page = pageById(note, GUIDE.pageId);

  bar.style.display = 'flex';
  document.getElementById('guideBack').style.visibility = GUIDE.history.length ? 'visible' : 'hidden';

  // The trail is where you actually WENT, not a position in a tree — with a
  // free graph there is no single path down to a chapter.
  const crumbs = document.getElementById('guideCrumbs');
  const trail = [...GUIDE.history, page.id]
    .filter((id, i, a) => a.indexOf(id) === i && pageById(note, id))
    .slice(-4);
  crumbs.innerHTML = trail.map(id => {
    const p = pageById(note, id);
    return `<button class="crumb${id === page.id ? ' on' : ''}" data-go="${esc(id)}">` +
      `<span class="crumb-no">${esc(pageLabel(note, id))}</span> ${esc(p.title || 'Kapitola')}</button>`;
  }).join('<span class="crumb-sep">›</span>');

  renderGuideTree(note);

  contentEl.innerHTML = sbSafeHtml(page.content) || '<p style="color:var(--text-muted);">Zatím prázdná kapitola.</p>';
  const h = document.createElement('h4');
  h.className = 'note-detail-title';
  const isMain = mainPage(note)?.id === page.id;
  h.textContent = ((isMain ? '★ ' : '') + pageLabel(note, page.id) + '  ' + (page.title || 'Kapitola')).trim();
  putDetailTitle(contentEl, h);
  // Návod se překresluje i po úpravě kapitoly z mapy, když detail otevřený není: tehdy se simulace nespouští
  if (GUIDE.opening || document.getElementById('noteDetailModal').classList.contains('open')) SBSims.mount(contentEl, note);
  layoutPics(contentEl);
  flowFreeImagesNarrow(contentEl);
  addImageClickHandlers(contentEl);
  wirePageLinks(contentEl);
  wireWebLinks(contentEl);
  window.SBToc?.render(contentEl);
  renderHotspots(contentEl, note, goToPage);
  if (FIND) setTimeout(refreshFind, 0);

  // Every arrow leaving this chapter, as a button. These are the branches you
  // drew in the map — one chapter can offer several, and they can lead
  // anywhere, including back into the main line.
  const out = outLinks(note, page);
  if (out.length) {
    const box = document.createElement('div');
    box.className = 'guide-kids';
    const cesty = out.length === 1 ? 'dál'
      : `${out.length} ${out.length < 5 ? 'cesty' : 'cest'}`;
    box.innerHTML = `<div class="guide-kids-h">Odsud vede ${cesty}</div>` +
      out.map(l => {
        const t = pageById(note, l.to);
        return `<button class="guide-kid" data-go="${esc(l.to)}">
          <span class="crumb-no">${esc(pageLabel(note, l.to))}</span>
          <span>${esc(l.label || t.title || 'Kapitola')}</span><span class="guide-kid-arrow">›</span>
        </button>`;
      }).join('');
    contentEl.appendChild(box);
  }

  // What leads here — the answer to "kde jsem a na co tohle navazuje", which
  // a tree used to give for free through the breadcrumb.
  const back = inLinks(note, page.id);
  if (back.length) {
    const box = document.createElement('div');
    box.className = 'guide-kids guide-kids-back';
    box.innerHTML = '<div class="guide-kids-h">Sem vede</div>' + back.map(p =>
      `<button class="guide-kid" data-go="${esc(p.id)}">
         <span class="crumb-no">${esc(pageLabel(note, p.id))}</span>
         <span>${esc(p.title || 'Kapitola')}</span><span class="guide-kid-arrow">↑</span>
       </button>`).join('');
    contentEl.appendChild(box);
  }
  contentEl.querySelectorAll('[data-go]').forEach(b =>
    b.addEventListener('click', () => goToPage(b.dataset.go)));
  crumbs.querySelectorAll('[data-go]').forEach(b =>
    b.addEventListener('click', () => goToPage(b.dataset.go, true)));
}

function renderGuideTree(note) {
  const tree = document.getElementById('guideTree');
  // A flat list — the chapters have no nesting to indent any more. The main
  // one is pulled to the top and starred so the entry point stays obvious.
  const main = mainPage(note);
  const ordered = pagesOf(note).slice().sort((a, b) =>
    (b.id === main?.id ? 1 : 0) - (a.id === main?.id ? 1 : 0));
  tree.innerHTML = ordered.map(p =>
    `<button class="gt-item${p.id === GUIDE.pageId ? ' on' : ''}" data-go="${esc(p.id)}" style="--d:0">
        <span class="crumb-no">${esc(pageLabel(note, p.id))}</span> ${p.id === main?.id ? '★ ' : ''}${esc(p.title || 'Kapitola')}
      </button>`).join('');
  tree.querySelectorAll('[data-go]').forEach(b =>
    b.addEventListener('click', () => goToPage(b.dataset.go)));
}

function goToPage(pageId, viaCrumb) {
  if (!GUIDE || pageId === GUIDE.pageId) return;
  if (viaCrumb) {
    // stepping back up the path — trim the trail instead of growing it
    const i = GUIDE.history.indexOf(pageId);
    GUIDE.history = i >= 0 ? GUIDE.history.slice(0, i) : [];
  } else {
    GUIDE.history.push(GUIDE.pageId);
  }
  GUIDE.pageId = pageId;
  renderGuide();
  document.getElementById('detailContent').scrollTop = 0;
}

// Telefon: volné obrázky mají px pozici z editoru na počítači (sloupec --doc-w = 800 px). Na úzkém displeji se
// text zalomí do víc řádků a obrázky by ho překrývaly nebo trčely ven. Jen pro zobrazení (uložená poznámka se
// nemění) je proto vložíme do textu: k odstavci, u kterého leží na počítači, obrázky blízko sebe do jedné
// řady, která se podle potřeby zalomí.
function flowFreeImagesNarrow(root) {
  const host = root.querySelector('.note-doc') || root;
  const W = host.clientWidth;
  // Vedle simulace je sloupec užší než --doc-w i na počítači
  if (!W || W >= (host.closest('.sim-on') ? 760 : 600)) return;
  const imgs = [...host.querySelectorAll('img')].filter(i => imgIsFree(i) && !i.closest('.free-row'));   // už vložené přeskočit
  if (!imgs.length) return;
  const top = i => parseFloat(i.style.top) || 0, left = i => parseFloat(i.style.left) || 0;
  imgs.sort((a, b) => top(a) - top(b) || left(a) - left(b));
  const rows = [];
  for (const img of imgs) { const last = rows[rows.length - 1]; if (last && top(img) - last.t < 90) last.imgs.push(img); else rows.push({ t: top(img), imgs: [img] }); }
  // Kde obrázek leží, se zjistí v neviditelné kopii textu široké jako na počítači (800 px): obrázek patří před
  // první odstavec, jehož střed je pod horním okrajem obrázku. Místa se spočítají dřív, než se cokoli přesune.
  const blocks = [...host.children].filter(el => !imgs.includes(el));
  const clone = host.cloneNode(true);
  clone.removeAttribute('id');
  clone.style.cssText += ';position:absolute;left:-99999px;top:0;width:800px;visibility:hidden;pointer-events:none;';
  host.parentNode.appendChild(clone);
  const cBlocks = [...clone.children].filter(el => !(el.tagName === 'IMG' && imgIsFree(el)));
  rows.forEach(r => { const i = cBlocks.findIndex(b => b.offsetTop + b.offsetHeight / 2 >= r.t); r.before = i >= 0 ? blocks[i] || null : null; });
  clone.remove();
  rows.forEach(r => {
    const row = document.createElement('div');
    row.className = 'free-row';
    r.imgs.forEach(i => row.appendChild(i));
    host.insertBefore(row, r.before);
  });
}

// Nadpis v detailu nesmí posunout text pod volně umístěnými obrázky: ty mají
// px souřadnice vůči začátku textu (jako v editoru, kde nadpis není). Text se
// proto zabalí do vlastního .note-doc a nadpis stojí nad ním.
function putDetailTitle(contentEl, h) {
  const doc = document.createElement('div');
  doc.className = 'note-doc';
  doc.append(...contentEl.childNodes);
  contentEl.append(h, doc);
}

// Links written into the text: <a data-page="ID">…</a>
function wirePageLinks(root) {
  root.querySelectorAll('[data-page]').forEach(a => {
    a.classList.add('page-link');
    a.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      goToPage(a.dataset.page);
    });
  });
}

// ── Editing ───────────────────────────────────────────────────
// Every chapter is created standalone. Pass `fromId` only when the gesture
// was "pokračuj odsud" — then it also gets an arrow from that chapter, which
// is the one thing that makes it part of a flow.
async function addChapter(title, fromId, at) {
  if (!GUIDE) return null;
  const note = NOTES_MAP.get(GUIDE.noteId);
  if (!canEdit(note)) { toast('Upravit může jen autor nebo vlastník.'); return null; }
  const page = { id: newPageId(), title: (title || 'Nová kapitola').trim(), content: '', links: [] };
  // Zalozeni pravym klikem v mape: kapitola vznikne rovnou pod kurzorem.
  if (at && at.mx != null) { page.mx = at.mx; page.my = at.my; }
  const pages = [...pagesOf(note), page];
  if (!pages.some(p => p.main)) page.main = true;   // the very first one starts the guide
  const withLink = fromId
    ? pages.map(p => p.id === fromId
        ? { ...p, links: [...linksOf(p), { to: page.id, label: page.title }] } : p)
    : pages;
  try {
    await savePages(GUIDE.noteId, withLink);
    return page;
  } catch (e) { toast('Chyba: ' + e.message); return null; }
}

// The "＋ Kapitola" button in the open guide: a new chapter this one leads to.
async function addSubChapter() {
  if (!GUIDE) return;
  const title = await sbPrompt('Název navazující kapitoly', '', { ok: 'Přidat' });
  if (title === null) return;
  const page = await addChapter(title, GUIDE.pageId);
  if (page) goToPage(page.id);
}

// Which chapter a reader starts at.
async function setMainChapter(id) {
  if (!GUIDE) return;
  const note = NOTES_MAP.get(GUIDE.noteId);
  if (!canEdit(note)) { toast('Upravit může jen autor nebo vlastník.'); return; }
  await savePages(GUIDE.noteId, pagesOf(note).map(p =>
    p.id === id ? { ...p, main: true } : (p.main ? { ...p, main: false } : p)));
  toast('Hlavní kapitola nastavena ★');
}

// Remove one arrow. Legacy parentId arrows are migrated away on map open, so
// by the time you can click one it is a real link.
async function removeGuideLink(fromId, toId) {
  const note = NOTES_MAP.get(GUIDE.noteId);
  if (!canEdit(note)) return;
  await savePages(GUIDE.noteId, pagesOf(note).map(p =>
    p.id === fromId ? { ...p, links: linksOf(p).filter(l => l.to !== toId) } : p));
}

function editCurrentChapter() {
  if (!GUIDE) return;
  const note = NOTES_MAP.get(GUIDE.noteId);
  if (!canEdit(note)) { toast('Upravit může jen autor nebo vlastník.'); return; }
  const page = pageById(note, GUIDE.pageId);
  if (!page) return;
  EDIT_ID = note.id;
  EDIT_PAGE_ID = page.id;                       // edit modal saves into this chapter
  document.getElementById('noteTitleInputEdit').value = page.title || '';
  document.getElementById('noteEditorEdit').innerHTML = sbSafeHtml(page.content);
  document.getElementById('editModalTitle').textContent = 'Upravit kapitolu';
  openModal('editModal');
  startEditSession(note.id, page.id);
}


// ── Guide map: the visual editor ──────────────────────────────
// The chapter tree drawn as cards with arrows, the way you'd sketch a manual
// on a whiteboard. Structure (parent → child) is drawn as a plain arrow;
// a NAMED cross-link gets its own labelled arrow, so "click this role → its
// setup steps" is visible at a glance instead of being buried in the text.
//
// Named links live on the page as `links: [{to, label}]`, which keeps them
// editable here without touching the chapter's HTML. Inline <a data-page>
// links written into the text keep working alongside them.
const GMAP_W = 210, GMAP_H = 102;         // card size (room for one row of chips)
const GMAP_ZONES_PER_ROW = 2, GMAP_ZONE_ROW_H = 22;

// Cards grow downwards so EVERY zone chip is visible. They used to be a fixed
// 102px with the chips in one scrolling row, so a chapter with three links
// showed two (clipped) and the third not at all.
function gmapCardH(page) {
  const rows = Math.ceil(zonesOfPage(page).length / GMAP_ZONES_PER_ROW);
  return GMAP_H + Math.max(0, rows - 1) * GMAP_ZONE_ROW_H;
}
const GMAP_GAP_X = 110, GMAP_GAP_Y = 26;  // spacing between columns / rows
let GMAP_LINK_FROM = null;                // id of the card a new link starts at
let GMAP_ZONE_FROM = null;                // {pageId, img, spot} of a zone being pointed somewhere

function linksOf(page) { return Array.isArray(page?.links) ? page.links : []; }

// ── Clickable zones on a chapter's pictures ───────────────────
// A zone is drawn and NAMED on the picture; where it leads is decided here in
// the map, like everything else. It lives in the chapter's HTML as
// img[data-spots], so these helpers read and write that attribute in place —
// the surrounding content is untouched.
function zonesOfPage(page) {
  const out = [];
  if (!page?.content) return out;
  const d = document.createElement('div');
  d.innerHTML = sbSafeHtml(page.content);
  d.querySelectorAll('img[data-spots]').forEach((img, ii) => {
    let arr = [];
    try { arr = JSON.parse(img.getAttribute('data-spots')) || []; } catch (_) { return; }
    arr.forEach((sp, si) => {
      if (sp && (sp.page || sp.label)) out.push({ img: ii, spot: si, label: sp.label || 'Oblast', to: sp.page || null });
    });
  });
  return out;
}

// Point one zone at a chapter (or, with targetId null, unhook it).
async function setZoneTarget(pageId, imgIndex, spotIndex, targetId) {
  const note = NOTES_MAP.get(GUIDE.noteId);
  const page = pageById(note, pageId);
  if (!page || !canEdit(note)) return;
  const d = document.createElement('div');
  d.innerHTML = sbSafeHtml(page.content);
  const img = d.querySelectorAll('img[data-spots]')[imgIndex];
  if (!img) return;
  let arr = [];
  try { arr = JSON.parse(img.getAttribute('data-spots')) || []; } catch (_) { return; }
  if (!arr[spotIndex]) return;
  arr[spotIndex] = { ...arr[spotIndex], page: targetId };
  img.setAttribute('data-spots', JSON.stringify(arr));
  await savePages(GUIDE.noteId, pagesOf(note).map(p =>
    p.id === pageId ? { ...p, content: d.innerHTML } : p));
}

// Auto-layout for a graph, not a tree: column = how many arrows away from the
// main chapter, so the flow reads left to right. Chapters nothing points at
// yet get their own column on the right instead of being hidden. A card
// dragged by hand keeps its own x/y and is left alone.
function gmapLayout(note) {
  const pages = pagesOf(note);
  const depth = new Map();
  const start = mainPage(note);
  if (start) {
    const q = [[start.id, 0]];
    while (q.length) {
      const [id, d] = q.shift();
      if (depth.has(id)) continue;
      depth.set(id, d);
      outLinks(note, pageById(note, id)).forEach(l => { if (!depth.has(l.to)) q.push([l.to, d + 1]); });
    }
  }
  // Unreachable chapters sit one column past everything else.
  const maxD = depth.size ? Math.max(...depth.values()) : 0;
  pages.forEach(p => { if (!depth.has(p.id)) depth.set(p.id, maxD + 1); });

  const byCol = new Map();
  pages.forEach(p => {
    const d = depth.get(p.id);
    byCol.set(d, [...(byCol.get(d) || []), p]);
  });

  const pos = new Map();
  byCol.forEach((col, d) => {
    let y = 0;
    col.forEach(p => {
      const h = gmapCardH(p);
      pos.set(p.id, {
        x: p.mx != null ? p.mx : d * (GMAP_W + GMAP_GAP_X),
        y: p.my != null ? p.my : y,
        h,
        auto: p.mx == null,
      });
      y += h + GMAP_GAP_Y;
    });
  });
  return pos;
}

async function openGuideMap() {
  if (!GUIDE) return;
  const note = NOTES_MAP.get(GUIDE.noteId);
  if (!note) return;
  GMAP_LINK_FROM = null;
  GMAP_ZONE_FROM = null;
  openModal('guideMapModal');
  // Turn an old parentId tree into real arrows once, so what you see in the
  // map is exactly what is stored — no invisible structure left over.
  if (canEdit(note)) {
    const migrated = migrateGuideLinks(pagesOf(note));
    if (migrated) {
      try {
        await savePages(GUIDE.noteId, migrated);
        toast('Návod převeden na volné propojení — šipky si teď řídíš sám.');
      } catch (e) { /* read-only or offline: outLinks still renders it right */ }
    }
  }
  renderGuideMap();
}

// Kontextove menu mapy (pravy klik). Vlevo nahore zustava "+ Kapitola",
// ale zaklada nakonec vzdycky do rohu — tady kapitola vznikne pod kurzorem.
function closeGmapMenu() { document.getElementById('gmapCtxMenu')?.remove(); }

function openGmapMenu(clientX, clientY, pageId, at) {
  closeGmapMenu();
  const note = NOTES_MAP.get(GUIDE.noteId);
  const page = pageId ? pageById(note, pageId) : null;
  const items = page
    ? [['open', '👁 Otevřít kapitolu'], ['sub', '＋ Navazující kapitola'],
       ['link', '🔗 Šipka odsud jinam'], ['main', '★ Označit jako hlavní'],
       ['num', '#️⃣ Vlastní číslo'], ['ren', '✏️ Přejmenovat'],
       ['del', '🗑️ Smazat kapitolu']]
    : [['add', '＋ Kapitola sem'], ['fit', '🔭 Srovnat rozložení']];

  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.id = 'gmapCtxMenu';
  menu.innerHTML = items.map(([a, t]) =>
    `<button class="context-menu-item" data-m="${a}"${a === 'del' ? ' style="color:#fca5a5;"' : ''}>${t}</button>`).join('');
  document.body.appendChild(menu);
  menu.style.left = Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, clientX)) + 'px';
  menu.style.top  = Math.max(8, Math.min(window.innerHeight - menu.offsetHeight - 8, clientY)) + 'px';

  menu.addEventListener('click', async e => {
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (!m) return;
    closeGmapMenu();
    try {
      if (m === 'add') {
        const t = await sbPrompt('Název kapitoly', '', { ok: 'Přidat' });
        if (t === null) return;
        await addChapter(t, null, { mx: Math.round(at.x), my: Math.round(at.y) });
        renderGuideMap();
      } else if (m === 'fit') {
        await clearGmapPositions();
      } else if (m === 'open') {
        goToPage(pageId); closeModal('guideMapModal');
      } else if (m === 'sub') {
        const t = await sbPrompt('Název navazující kapitoly', '', { ok: 'Přidat' });
        if (t === null) return;
        await addChapter(t, pageId);
        renderGuideMap();
      } else if (m === 'link') {
        GMAP_LINK_FROM = pageId; GMAP_ZONE_FROM = null; renderGuideMap();
      } else if (m === 'main') {
        await setMainChapter(pageId); renderGuideMap(); renderGuide();
      } else if (m === 'num') {
        await setPageNumber(pageId);
      } else if (m === 'ren') {
        const t = await sbPrompt('Název kapitoly', page?.title || '');
        if (t === null) return;
        await savePages(GUIDE.noteId, pagesOf(note).map(p =>
          p.id === pageId ? { ...p, title: t.trim() || p.title } : p));
        renderGuideMap();
      } else if (m === 'del') {
        await deleteChapter(pageId);
      }
    } catch (err) { toast('Nepovedlo se: ' + (err?.message || err)); }
  });
  setTimeout(() => document.addEventListener('click', closeGmapMenu, { once: true }), 0);
}

// Zahodi rucni pozice karet -> mapa se srovna sama podle sipek.
async function clearGmapPositions() {
  const note = NOTES_MAP.get(GUIDE.noteId);
  await savePages(GUIDE.noteId, pagesOf(note).map(p => {
    const { mx, my, ...rest } = p;
    return rest;
  }));
  renderGuideMap();
}

function renderGuideMap() {
  const note = NOTES_MAP.get(GUIDE.noteId);
  if (!note) return;
  const stage = document.getElementById('gmapStage');
  const pages = pagesOf(note);
  const pos = gmapLayout(note);
  const editable = canEdit(note);
  const main = mainPage(note);

  let maxX = 0, maxY = 0;
  pos.forEach(p => { maxX = Math.max(maxX, p.x + GMAP_W); maxY = Math.max(maxY, p.y + (p.h || GMAP_H)); });
  // Volna plocha za obsahem, aby slo karty tahat dal a stavet dolu/doprava.
  // Bez ni mapa "proste skoncila" na posledni karte.
  const wrap = document.getElementById('gmapWrap');
  maxX = Math.max(maxX + 700, (wrap?.clientWidth || 900) + 200);
  maxY = Math.max(maxY + 500, (wrap?.clientHeight || 600) + 200);

  // Arrows first, so cards sit on top of them.
  const arrows = [];
  pages.forEach(p => {
    const a = pos.get(p.id);
    if (!a) return;
    outLinks(note, p).forEach(l => {
      const b = pos.get(l.to);
      if (b) arrows.push(gmapArrow(a, b, l.label || '', 'link',
        ` data-from="${esc(p.id)}" data-to="${esc(l.to)}"`));
    });
    // A zone that points somewhere is a connection like any other, so it gets
    // its own arrow. Without this you clicked a chapter, the zone said it was
    // linked, and the map showed nothing at all.
    zonesOfPage(p).forEach(z => {
      const b = z.to && pos.get(z.to);
      if (b) arrows.push(gmapArrow(a, b, '🎯 ' + (z.label || 'Oblast'), 'zone',
        ` data-zfrom="${esc(p.id)}" data-zimg="${z.img}" data-zspot="${z.spot}"`));
    });
  });

  stage.style.width  = maxX + 'px';
  stage.style.height = maxY + 'px';
  stage.innerHTML =
    `<svg class="gmap-svg" width="${maxX}" height="${maxY}">
       <defs>
         <marker id="gmapHead" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
           <polygon points="0 0, 9 3.5, 0 7" fill="var(--accent)"></polygon>
         </marker>
         <marker id="gmapHeadZone" markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
           <polygon points="0 0, 9 3.5, 0 7" fill="#f59e0b"></polygon>
         </marker>
       </defs>${arrows.join('')}</svg>` +
    pages.map(p => {
      const a = pos.get(p.id);
      if (!a) return '';
      const zones = zonesOfPage(p);
      const zoneOuts = zones.filter(z => z.to).length;
      const outs = outLinks(note, p).length + zoneOuts, ins = inLinks(note, p.id).length;
      const isMain = main?.id === p.id;
      const meta = [outs ? `${outs}× ven` : '', ins ? `${ins}× sem` : '']
        .filter(Boolean).join(' · ') || 'zatím nepropojená';
      return `<div class="gmap-card${p.id === GUIDE.pageId ? ' on' : ''}${GMAP_LINK_FROM === p.id ? ' linking' : ''}${isMain ? ' main' : ''}"
            data-id="${esc(p.id)}" style="left:${a.x}px;top:${a.y}px;width:${GMAP_W}px;height:${a.h}px;">
          <div class="gmap-no" data-act="num" title="Klikni a napiš si vlastní číslo kapitoly">${isMain ? '★ ' : ''}${esc(pageLabel(note, p.id))}</div>
          <div class="gmap-title">${esc(p.title || 'Kapitola')}</div>
          <div class="gmap-meta">${esc(meta)}</div>
          <div class="gmap-zones">${zones.map(z => {
            const t = z.to ? pageById(note, z.to) : null;
            const picked = GMAP_ZONE_FROM && GMAP_ZONE_FROM.pageId === p.id &&
                           GMAP_ZONE_FROM.img === z.img && GMAP_ZONE_FROM.spot === z.spot;
            return `<button class="gmap-zone${t ? ' linked' : ''}${picked ? ' picking' : ''}"
              data-zone="${z.img}:${z.spot}"
              title="${t ? 'Vede na: ' + esc(t.title || 'Kapitola') + ' — klikni pro přepojení'
                        : 'Zatím nikam nevede — klikni a pak vyber kapitolu'}">
              🎯 ${esc(z.label)}${t ? ' → ' + esc(t.title || 'Kapitola') : ''}</button>`;
          }).join('')}</div>
          ${editable ? `<div class="gmap-tools">
            <button data-act="sub"  title="Nová kapitola, na kterou tahle povede">＋</button>
            <button data-act="link" title="Šipka odsud na jinou kapitolu">🔗</button>
            <button data-act="main" title="Označit jako hlavní kapitolu (odsud se začíná)">★</button>
            <button data-act="ren"  title="Přejmenovat">✏️</button>
            <button data-act="del"  title="Smazat kapitolu">🗑️</button>
          </div>` : ''}
        </div>`;
    }).join('');

  wireGuideMap(note, editable);
  document.getElementById('gmapHint').textContent = GMAP_ZONE_FROM
    ? 'Klikni na kapitolu, na kterou má ta oblast vést (Esc zruší).'
    : GMAP_LINK_FROM
    ? 'Klikni na kapitolu, kam má šipka vést (Esc zruší).'
    : (pages.length
        ? 'Karty jsou samostatné kapitoly — 🔗 mezi ně natáhne šipku, ★ určí, kde se začíná. Klik na popisek šipky ji smaže.'
        : 'Zatím žádná kapitola — přidej první tlačítkem vlevo nahoře.');
}

// One arrow between two cards, with an optional label in the middle.
// Sipka si sama vybere, kterou stranou z karty vyjde a kterou do druhe
// vejde — driv vzdycky vpravo -> vlevo, takze zpetne a svisle spoje se
// tahly pres pulku mapy a pres ostatni karty.
const GMAP_SIDES = [
  { k: 'r', dx: 1,   dy: 0.5, ox:  1, oy:  0 },
  { k: 'l', dx: 0,   dy: 0.5, ox: -1, oy:  0 },
  { k: 'b', dx: 0.5, dy: 1,   ox:  0, oy:  1 },
  { k: 't', dx: 0.5, dy: 0,   ox:  0, oy: -1 },
];

function gmapPort(box, side) {
  const h = box.h || GMAP_H;
  return { x: box.x + GMAP_W * side.dx, y: box.y + h * side.dy };
}

function gmapArrow(from, to, label, kind, tag) {
  // Vyber dvojici stran s nejkratsim spojenim, ale zvyhodni ty, ktere
  // smeruji "ven" ke druhe karte (jinak by sipka vystartovala dozadu).
  let best = null;
  for (const a of GMAP_SIDES) {
    for (const b of GMAP_SIDES) {
      const p1 = gmapPort(from, a), p2 = gmapPort(to, b);
      const dx = p2.x - p1.x, dy = p2.y - p1.y;
      const dist = Math.hypot(dx, dy);
      // penalizace, kdyz strana miri opacne, nez kam ve skutecnosti jdeme
      const away = (a.ox * dx + a.oy * dy) < 0 ? 260 : 0;
      const into = (b.ox * dx + b.oy * dy) > 0 ? 260 : 0;
      const score = dist + away + into;
      if (!best || score < best.score) best = { score, a, b, p1, p2 };
    }
  }
  const { a, b, p1, p2 } = best;
  // Ridici body vystrcene kolmo ze zvolenych stran -> plynula krivka.
  const pull = Math.max(45, Math.min(150, Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2));
  const c1x = p1.x + a.ox * pull, c1y = p1.y + a.oy * pull;
  const c2x = p2.x + b.ox * pull, c2y = p2.y + b.oy * pull;
  const d = `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  // Popisek na stred krivky (bezier v t=0.5), ne na spojnici stredu karet.
  const cx = (p1.x + 3 * c1x + 3 * c2x + p2.x) / 8;
  const cy = (p1.y + 3 * c1y + 3 * c2y + p2.y) / 8 - 6;
  const at = tag || '';
  const head = kind === 'zone' ? 'gmapHeadZone' : 'gmapHead';
  return `<path d="${d}" class="gmap-path ${kind}"${at} marker-end="url(#${head})" fill="none"></path>` +
    (label ? `<text x="${cx}" y="${cy}" class="gmap-label ${kind}"${at} text-anchor="middle">${esc(label)}</text>` : '');
}

function wireGuideMap(note, editable) {
  const stage = document.getElementById('gmapStage');

  // Pravy klik do volne plochy zaloz kapitolu PRESNE tam, kam se kliklo —
  // stejne jako na nastence. Klik na kartu nabidne jeji akce.
  if (editable) stage.oncontextmenu = e => {
    e.preventDefault();
    e.stopPropagation();
    const card = e.target.closest('.gmap-card');
    const r = stage.getBoundingClientRect();
    openGmapMenu(e.clientX, e.clientY, card ? card.dataset.id : null,
      { x: e.clientX - r.left, y: e.clientY - r.top });
  };

  // Click an arrow (or its label) to remove that connection — without this the
  // only way to unpick a wrong link would be to delete the whole chapter.
  if (editable) stage.querySelectorAll('[data-from]').forEach(el => {
    el.addEventListener('click', async e => {
      e.stopPropagation();
      const from = pageById(note, el.dataset.from), to = pageById(note, el.dataset.to);
      if (!from || !to) return;
      if (!await sbConfirm('Zrušit šipku „' + (from.title || 'Kapitola') + '" → „' + (to.title || 'Kapitola') + '"?', { ok: 'Zrušit šipku', cancel: 'Nechat', danger: true })) return;
      await removeGuideLink(el.dataset.from, el.dataset.to);
      renderGuideMap();
    });
  });

  if (editable) stage.querySelectorAll('[data-zfrom]').forEach(el => {
    el.addEventListener('click', async e => {
      e.stopPropagation();
      const from = pageById(note, el.dataset.zfrom);
      if (!from) return;
      if (!await sbConfirm('Odpojit tuhle klikací oblast?\nZůstane na obrázku, jen nikam nepovede.', { ok: 'Odpojit', danger: true })) return;
      await setZoneTarget(el.dataset.zfrom, +el.dataset.zimg, +el.dataset.zspot, null);
      renderGuideMap();
    });
  });

  stage.querySelectorAll('.gmap-card').forEach(card => {
    const id = card.dataset.id;

    card.addEventListener('click', e => {
      if (e.target.closest('[data-act]')) return;
      // A drag ends with mouseup AND a click on the same card; without this
      // the click opened the chapter and closed the map every time you moved
      // a card. (The flag was being set below but never read.)
      if (card._dragged) { card._dragged = false; return; }
      if (GMAP_ZONE_FROM) { finishZoneLink(id); return; }
      if (GMAP_LINK_FROM) { finishGuideLink(id); return; }
      goToPage(id);
      closeModal('guideMapModal');
    });

    card.querySelectorAll('[data-zone]').forEach(z => z.addEventListener('click', e => {
      e.stopPropagation();
      if (!editable) return;
      const [img, spot] = z.dataset.zone.split(':').map(Number);
      // Clicking the armed zone again disarms it.
      GMAP_ZONE_FROM = (GMAP_ZONE_FROM && GMAP_ZONE_FROM.pageId === id &&
                        GMAP_ZONE_FROM.img === img && GMAP_ZONE_FROM.spot === spot)
        ? null : { pageId: id, img, spot };
      GMAP_LINK_FROM = null;
      renderGuideMap();
    }));

    card.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', async e => {
      e.stopPropagation();
      const act = b.dataset.act;
      // Everything below writes and then re-renders. Without this catch a
      // failure anywhere in that chain was completely silent: the change was
      // saved, the map never refreshed, and it looked like nothing happened.
      try {
        if (act === 'sub') {
          const t = await sbPrompt('Název navazující kapitoly', '', { ok: 'Přidat' });
          if (t === null) return;
          await addChapter(t, id);
          renderGuideMap();
        } else if (act === 'main') {
          await setMainChapter(id);
          renderGuideMap();
          renderGuide();
        } else if (act === 'link') {
          GMAP_LINK_FROM = id;
          GMAP_ZONE_FROM = null;
          renderGuideMap();
        } else if (act === 'ren') {
          const page = pageById(note, id);
          const t = await sbPrompt('Název kapitoly', page?.title || '');
          if (t === null) return;
          await savePages(GUIDE.noteId, pagesOf(note).map(p => p.id === id ? { ...p, title: t.trim() || p.title } : p));
          renderGuideMap();
        } else if (act === 'num') {
          await setPageNumber(id);
        } else if (act === 'del') {
          await deleteChapter(id);      // refreshes the map itself
        }
      } catch (err) {
        toast('Nepovedlo se: ' + (err?.message || err));
        try { renderGuideMap(); } catch (_) { /* map DOM gone — nothing to redraw */ }
      }
    }));

    // Dragging a card fixes its position; the rest stays auto-arranged.
    if (!editable) return;
    card.addEventListener('mousedown', e => {
      if (e.target.closest('[data-act]') || e.target.closest('[data-zone]')) return;
      if (GMAP_LINK_FROM || GMAP_ZONE_FROM) return;
      const sx = e.clientX, sy = e.clientY;
      const x0 = parseInt(card.style.left), y0 = parseInt(card.style.top);
      let moved = false;
      const mv = ev => {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
        moved = true;
        card.style.left = Math.max(0, x0 + ev.clientX - sx) + 'px';
        card.style.top  = Math.max(0, y0 + ev.clientY - sy) + 'px';
      };
      const up = async () => {
        window.removeEventListener('mousemove', mv);
        window.removeEventListener('mouseup', up);
        if (!moved) return;
        card._dragged = true;   // cleared by the click handler that follows
        const mx = parseInt(card.style.left), my = parseInt(card.style.top);
        await savePages(GUIDE.noteId, pagesOf(note).map(p => p.id === id ? { ...p, mx, my } : p));
        renderGuideMap();
      };
      window.addEventListener('mousemove', mv);
      window.addEventListener('mouseup', up);
      e.preventDefault();
    });
  });
}

// Second half of pointing a zone: the chapter you clicked becomes its target.
async function finishZoneLink(toId) {
  const z = GMAP_ZONE_FROM;
  GMAP_ZONE_FROM = null;
  if (!z) { renderGuideMap(); return; }
  await setZoneTarget(z.pageId, z.img, z.spot, toId);
  const note = NOTES_MAP.get(GUIDE.noteId);
  const from = pageById(note, z.pageId), to = pageById(note, toId);
  toast('🎯 „' + (from?.title || 'Kapitola') + '" → „' + (to?.title || 'Kapitola') + '"');
  renderGuideMap();
  flashGmapLink(z.pageId, toId);
}

// Blink the fresh connection, so you can see WHAT got joined to WHAT — a new
// arrow among a dozen others is otherwise easy to miss.
function flashGmapLink(fromId, toId) {
  const stage = document.getElementById('gmapStage');
  if (!stage) return;
  [`.gmap-card[data-id="${CSS.escape(fromId)}"]`, `.gmap-card[data-id="${CSS.escape(toId)}"]`]
    .forEach(sel => stage.querySelector(sel)?.classList.add('gmap-flash'));
  stage.querySelectorAll(`[data-zfrom="${CSS.escape(fromId)}"], [data-from="${CSS.escape(fromId)}"][data-to="${CSS.escape(toId)}"]`)
    .forEach(el => el.classList.add('gmap-flash'));
  setTimeout(() => stage.querySelectorAll('.gmap-flash')
    .forEach(el => el.classList.remove('gmap-flash')), 1400);
}

// Second half of "make a link": pick the target, then name it.
async function finishGuideLink(toId) {
  const from = GMAP_LINK_FROM;
  GMAP_LINK_FROM = null;
  if (!from || from === toId) { renderGuideMap(); return; }
  const note = NOTES_MAP.get(GUIDE.noteId);
  const target = pageById(note, toId);
  const label = await sbPrompt('Jak se má odkaz jmenovat?', target?.title || 'Odkaz');
  if (label === null) { renderGuideMap(); return; }
  const pages = pagesOf(note).map(p => p.id === from
    ? { ...p, links: [...linksOf(p).filter(l => l.to !== toId), { to: toId, label: label.trim() || 'Odkaz' }] }
    : p);
  await savePages(GUIDE.noteId, pages);
  toast('„' + (pageById(note, from)?.title || 'Kapitola') + '" → „' + (target?.title || 'Kapitola') + '"');
  renderGuideMap();
  flashGmapLink(from, toId);
}

// Chapters don't own each other any more, so deleting one orphans nothing —
// it just removes the card and every arrow touching it.
async function deleteChapter(id) {
  const note = NOTES_MAP.get(GUIDE.noteId);
  const page = pageById(note, id);
  if (!page) return;
  const arrows = outLinks(note, page).length + inLinks(note, id).length;
  const msg = 'Smazat kapitolu „' + (page.title || 'Kapitola') + '"?' + '\n' + '\n' +
    (arrows ? 'Zruší se ' + arrows + ' šipek, které do ní vedou nebo z ní vychází. ' : '') +
    'Text kapitoly se ztratí.';
  if (!await sbConfirm(msg, { ok: 'Smazat', danger: true })) return;
  let pages = pagesOf(note)
    .filter(p => p.id !== id)
    .map(p => ({ ...p, links: linksOf(p).filter(l => l.to !== id) }));
  // A guide always needs somewhere to start.
  if (page.main && pages.length && !pages.some(p => p.main)) {
    pages = pages.map((p, i) => i === 0 ? { ...p, main: true } : p);
  }
  await savePages(GUIDE.noteId, pages);
  if (GUIDE.pageId === id) GUIDE.pageId = mainPage(NOTES_MAP.get(GUIDE.noteId))?.id || null;
  if (!pages.length) closeModal('guideMapModal');
  else renderGuideMap();          // refresh the map HERE, not in the caller —
  renderGuide();                  // so a hiccup below can't leave it stale
  toast('Kapitola „' + (page.title || 'Kapitola') + '" smazána.');
}

function setupGuideMap() {
  document.getElementById('gmapAddRoot')?.addEventListener('click', async () => {
    const t = await sbPrompt('Název nové kapitoly', '', { ok: 'Přidat' });
    if (t === null) return;
    await addChapter(t);            // standalone — you wire it up yourself
    renderGuideMap();
  });
  document.getElementById('gmapCancelLink')?.addEventListener('click', () => {
    GMAP_LINK_FROM = null; GMAP_ZONE_FROM = null;
    renderGuideMap();
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !(GMAP_LINK_FROM || GMAP_ZONE_FROM)) return;
    GMAP_LINK_FROM = null; GMAP_ZONE_FROM = null;
    renderGuideMap();
  });
}

// ── Chapter link picker (🔗📖 in the editor toolbar) ──────────
function setupPageLinkButton(editor, toolbar) {
  const btn = toolbar.querySelector('.rt-pagelink');
  if (!btn || btn._wired) return;
  btn._wired = true;
  let saved = null;
  btn.addEventListener('mousedown', () => {
    const sel = window.getSelection();
    saved = (sel && sel.rangeCount) ? sel.getRangeAt(0).cloneRange() : null;
  });
  btn.addEventListener('click', e => {
    e.preventDefault();
    const note = NOTES_MAP.get(EDIT_ID || GUIDE?.noteId);
    const pages = pagesOf(note);
    if (!pages.length) { toast('Nejdřív z poznámky udělej návod (📖 v detailu).'); return; }
    openPageLinkPicker(btn, note, editor, saved);
  });
}

function closePageLinkPicker() { document.getElementById('pageLinkMenu')?.remove(); }

function openPageLinkPicker(anchor, note, editor, savedRange) {
  closePageLinkPicker();
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.id = 'pageLinkMenu';
  menu.innerHTML = pageMenuList(note);
  document.body.appendChild(menu);
  const r = anchor.getBoundingClientRect();
  menu.style.left = r.left + 'px';
  menu.style.top  = (r.bottom + 4) + 'px';
  const m = menu.getBoundingClientRect();
  if (m.right > window.innerWidth)  menu.style.left = (window.innerWidth - m.width - 8) + 'px';
  if (m.bottom > window.innerHeight) menu.style.top = (r.top - m.height - 4) + 'px';

  menu.addEventListener('mousedown', e => e.preventDefault());
  menu.addEventListener('click', e => {
    const id = e.target.closest('[data-p]')?.dataset.p;
    if (!id) return;
    const page = pageById(note, id);
    closePageLinkPicker();
    editor.focus();
    if (savedRange) { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); }
    const sel = window.getSelection();
    // Take the selection's CONTENTS, not its text: sel.toString() is empty for
    // an image, which would have replaced the picture with a text link instead
    // of wrapping it. cloneContents keeps the <img> (and any formatting).
    let inner = '';
    if (sel && sel.rangeCount && !sel.isCollapsed) {
      const tmp = document.createElement('div');
      tmp.appendChild(sel.getRangeAt(0).cloneContents());
      inner = tmp.innerHTML;
    }
    if (!inner) inner = '📖 ' + esc(page.title || 'Kapitola');
    document.execCommand('insertHTML', false,
      `<a href="#" data-page="${esc(id)}" class="page-link">${inner}</a>`);
  });
  setTimeout(() => document.addEventListener('click', closePageLinkPicker, { once: true }), 0);
}

// ── Wiring ────────────────────────────────────────────────────
function setupGuide() {
  document.getElementById('guideToggle').addEventListener('click', () => {
    const t = document.getElementById('guideTree');
    t.style.display = t.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('guideBack').addEventListener('click', () => {
    if (!GUIDE?.history.length) return;
    GUIDE.pageId = GUIDE.history.pop();
    renderGuide();
  });
  document.getElementById('guideAddSub').addEventListener('click', addSubChapter);
  document.getElementById('guideMapBtn')?.addEventListener('click', openGuideMap);
  setupGuideMap();
  document.getElementById('guideEdit').addEventListener('click', editCurrentChapter);
}

// ── Rich-text: lists, nesting, checklists ─────────────────────
// execCommand is deprecated but it is what this editor is built on, so the
// additions below stay in the same idiom rather than half-migrating.

// Bullet/number styles offered by the ▾ picker. The value goes straight into
// list-style-type on the nearest <ul>/<ol>, so it survives in the saved HTML.
const LIST_STYLES = [
  { v: 'disc',                 label: '• Kolečko',      ol: false },
  { v: 'circle',               label: '◦ Kroužek',      ol: false },
  { v: 'square',               label: '▪ Čtvereček',    ol: false },
  { v: '"–  "',                label: '– Pomlčka',      ol: false },
  { v: '"✓  "',                label: '✓ Fajfka',       ol: false },
  { v: '"→  "',                label: '→ Šipka',        ol: false },
  { v: 'decimal',              label: '1. Čísla',       ol: true  },
  { v: 'lower-alpha',          label: 'a. Písmena',     ol: true  },
  { v: 'upper-alpha',          label: 'A. Velká písm.', ol: true  },
  { v: 'lower-roman',          label: 'i. Římské',      ol: true  },
];

// The <li> the caret currently sits in (if any).
function currentListItem(editor) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return null;
  let n = sel.getRangeAt(0).startContainer;
  if (n.nodeType === 3) n = n.parentNode;
  const li = n.closest ? n.closest('li') : null;
  return (li && editor.contains(li)) ? li : null;
}

function currentList(editor) {
  const li = currentListItem(editor);
  return li ? li.parentElement : null;
}

function setupListTools(editor, toolbar) {
  if (!editor || editor._listWired) return;
  editor._listWired = true;

  // ── Tab / Shift+Tab ──
  // Inside a list this nests and un-nests, which is the whole point. Outside
  // one, Tab used to jump out of the editor entirely — now it indents.
  editor.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const li = currentListItem(editor);
    if (li) {
      document.execCommand(e.shiftKey ? 'outdent' : 'indent');
      // A freshly nested level inherits its parent's style otherwise.
      applyNestedDefaults(editor);
    } else if (e.shiftKey) {
      document.execCommand('outdent');
    } else {
      document.execCommand('insertHTML', false, '&nbsp;&nbsp;&nbsp;&nbsp;');
    }
  });

  // Nested lists get the level-appropriate marker unless one was chosen by
  // hand (data-fixed marks a list the user styled deliberately).
  const applyNestedDefaults = () => {
    editor.querySelectorAll('ul').forEach(ul => {
      if (ul.dataset.fixed) return;
      const depth = depthOf(ul, editor);
      ul.style.listStyleType = ['disc', 'circle', 'square'][Math.min(depth, 2)];
    });
    editor.querySelectorAll('ol').forEach(ol => {
      if (ol.dataset.fixed) return;
      const depth = depthOf(ol, editor);
      ol.style.listStyleType = ['decimal', 'lower-alpha', 'lower-roman'][Math.min(depth, 2)];
    });
  };
  const depthOf = (el, root) => {
    let d = 0, p = el.parentElement;
    while (p && p !== root) { if (p.tagName === 'UL' || p.tagName === 'OL') d++; p = p.parentElement; }
    return d;
  };

  // ── ▾ bullet style picker ──
  const styleBtn = toolbar.querySelector('.rt-liststyle');
  if (styleBtn) {
    styleBtn.addEventListener('mousedown', e => e.preventDefault()); // keep the caret
    styleBtn.addEventListener('click', e => {
      e.preventDefault();
      const list = currentList(editor);
      if (!list) { toast('Nejdřív klikni do seznamu.'); return; }
      openListStylePicker(styleBtn, list, list.tagName === 'OL');
    });
  }

  // ── ☑ checklist ──
  const checkBtn = toolbar.querySelector('.rt-checklist');
  if (checkBtn) {
    checkBtn.addEventListener('mousedown', e => e.preventDefault());
    checkBtn.addEventListener('click', e => {
      e.preventDefault();
      editor.focus();
      const li = currentListItem(editor);
      if (li && li.parentElement.classList.contains('checklist')) {
        // already a checklist — turn it back into a plain one
        li.parentElement.classList.remove('checklist');
        li.parentElement.querySelectorAll('li').forEach(x => { delete x.dataset.done; });
        return;
      }
      if (!li) document.execCommand('insertUnorderedList');
      const list = currentList(editor);
      if (list) { list.classList.add('checklist'); list.dataset.fixed = '1'; list.style.listStyleType = 'none'; }
    });
  }

  // Clicking a checklist box toggles it while editing.
  editor.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li || !li.parentElement.classList.contains('checklist')) return;
    // only the marker area on the left, so text stays selectable
    if (e.clientX - li.getBoundingClientRect().left > 22) return;
    li.dataset.done = li.dataset.done ? '' : '1';
  });

  applyNestedDefaults();
}

function closeListStylePicker() { document.getElementById('listStyleMenu')?.remove(); }

function openListStylePicker(anchor, list, isOl) {
  closeListStylePicker();
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.id = 'listStyleMenu';
  menu.innerHTML = LIST_STYLES.filter(s => s.ol === isOl)
    .map(s => `<button class="context-menu-item" data-v='${esc(s.v)}'>${esc(s.label)}</button>`).join('');
  document.body.appendChild(menu);
  const r = anchor.getBoundingClientRect();
  menu.style.left = r.left + 'px';
  menu.style.top  = (r.bottom + 4) + 'px';
  const m = menu.getBoundingClientRect();
  if (m.right > window.innerWidth) menu.style.left = (window.innerWidth - m.width - 8) + 'px';
  if (m.bottom > window.innerHeight) menu.style.top = (r.top - m.height - 4) + 'px';

  menu.addEventListener('mousedown', e => e.preventDefault());
  menu.addEventListener('click', e => {
    const v = e.target.closest('[data-v]')?.dataset.v;
    if (!v) return;
    list.style.listStyleType = v;
    list.dataset.fixed = '1';        // hand-picked — nesting must not override
    list.classList.remove('checklist');
    closeListStylePicker();
  });
  setTimeout(() => document.addEventListener('click', closeListStylePicker, { once: true }), 0);
}

// ── Highlight pen ─────────────────────────────────────────────
function setupHighlighter(editor, toolbar) {
  const input = toolbar.querySelector('.rt-hilite');
  if (!input || input._wired) return;
  input._wired = true;
  let saved = null;
  const wrap = input.closest('.rt-hi-wrap');
  wrap?.addEventListener('mousedown', () => {
    const sel = window.getSelection();
    saved = (sel && sel.rangeCount) ? sel.getRangeAt(0).cloneRange() : null;
  });
  const apply = (c = input.value) => {
    editor.focus();
    if (window.TBL?.massFormat('hiliteColor', c)) return;
    if (saved) { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(saved); }
    // hiliteColor is the standard name; some engines only know backColor.
    if (!document.execCommand('hiliteColor', false, c)) {
      document.execCommand('backColor', false, c);
    }
    const a = wrap?.querySelector('.rt-hi-a');
    if (a && c !== 'transparent') a.style.borderBottomColor = c;
  };
  input.addEventListener('input', () => apply());
  input.addEventListener('change', () => rtRememberColor('hl', input.value));
  // Barevný výběr nic neohlásí, když se vybere stejná barva — proto tlačítko,
  // které zvýrazní naposledy zvolenou barvou (jako ve Wordu)
  const btn = wrap?.querySelector('.rt-hi-apply');
  btn?.addEventListener('mousedown', e => e.preventDefault());
  btn?.addEventListener('click', () => apply());
  const more = wrap?.querySelector('.rt-color-more');
  more?.addEventListener('mousedown', e => e.preventDefault());
  more?.addEventListener('click', () => openColorMenu(more, 'hl', input, c => {
    if (c) { input.value = c; rtRememberColor('hl', c); }
    apply(c || 'transparent');
  }));
  const a = wrap?.querySelector('.rt-hi-a');
  if (a) a.style.borderBottomColor = input.value;
}

// ── Paleta barev textu a zvýraznění (jako ve Wordu) ─────────────
// Barvy motivu s odstíny, standardní barvy, 5 posledních vlastních barev
// (barvy z palety se nepočítají) a oblíbené. Poslední a oblíbené si pamatuje
// prohlížeč (localStorage), zvlášť pro text a pro zvýraznění.
const RT_THEME = ['#ffffff', '#000000', '#e7e6e6', '#1f3864', '#2e75b6', '#ed7d31', '#548235', '#00b0f0', '#7030a0', '#70ad47'];
const RT_STD = ['#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050', '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0'];
const RT_HL = ['#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#0000ff', '#ff0000', '#000080', '#008080', '#008000', '#800080', '#800000', '#808000', '#808080', '#c0c0c0', '#000000'];
function rtMix(hex, k) {   // k > 0 zesvětlí k bílé, k < 0 ztmaví k černé
  const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + ch.map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0')).join('');
}
// pod každou barvou motivu 5 odstínů: u bílé tmavší, u černé světlejší, jinak světlejší i tmavší
const RT_SHADES = RT_THEME.map((c, i) => (i === 0 ? [-0.05, -0.15, -0.25, -0.35, -0.5] : i === 1 ? [0.5, 0.35, 0.25, 0.15, 0.05] : [0.8, 0.6, 0.4, -0.25, -0.5]).map(k => rtMix(c, k)));
const RT_PALETTE = { text: new Set([...RT_THEME, ...RT_SHADES.flat(), ...RT_STD]), hl: new Set(RT_HL) };
function rtColorStore(kind) { try { return JSON.parse(localStorage.getItem('rt_colors_' + kind) || '{}') || {}; } catch (_) { return {}; } }
function rtColorSave(kind, d) { try { localStorage.setItem('rt_colors_' + kind, JSON.stringify(d)); } catch (_) { /* jen pohodlí */ } }
function rtRememberColor(kind, c) {
  c = String(c || '').toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(c) || RT_PALETTE[kind].has(c)) return;
  const d = rtColorStore(kind);
  d.recent = [c, ...(d.recent || []).filter(x => x !== c)].slice(0, 5);
  rtColorSave(kind, d);
}
let rtMenu = null;
function closeColorMenu() {
  if (!rtMenu) return;
  rtMenu.el.remove(); document.removeEventListener('mousedown', rtMenu.outside, true); document.removeEventListener('keydown', rtMenu.esc, true);
  rtMenu = null;
}
// pick(barva) — null = Automatická / Bez barvy
function openColorMenu(btn, kind, input, pick) {
  if (rtMenu?.btn === btn) { closeColorMenu(); return; }
  closeColorMenu();
  const cur = String(input.value).toLowerCase();
  const render = () => {
    const d = rtColorStore(kind), fav = d.fav || [], recent = (d.recent || []).filter(c => !fav.includes(c));
    const sw = (c, extra = '') => `<button type="button" class="rt-sw${c === cur ? ' on' : ''}" data-c="${c}" style="--c:${c}" title="${c}" aria-label="Barva ${c}">${extra}</button>`;
    let h = kind === 'text'
      ? `<button type="button" class="rt-cm-auto" data-none><span style="background:currentColor"></span>Automatická</button>
         <div class="rt-cm-h">Barvy motivu</div><div class="rt-cm-grid">${RT_THEME.map(c => sw(c)).join('')}</div>
         <div class="rt-cm-grid rt-cm-shades">${[0, 1, 2, 3, 4].map(r => RT_SHADES.map(col => sw(col[r])).join('')).join('')}</div>
         <div class="rt-cm-h">Standardní barvy</div><div class="rt-cm-grid">${RT_STD.map(c => sw(c)).join('')}</div>`
      : `<div class="rt-cm-grid rt-cm-hl">${RT_HL.map(c => sw(c)).join('')}</div>
         <button type="button" class="rt-cm-auto" data-none><span class="rt-cm-nocol"></span>Bez barvy</button>`;
    h += `<div class="rt-cm-h">Poslední</div><div class="rt-cm-grid">${recent.length ? recent.map(c => sw(c, `<span class="rt-sw-act" data-fav="${c}" title="Přidat do oblíbených">☆</span>`)).join('') : '<span class="rt-cm-empty">Zatím žádné — vyber si v Další barvy…</span>'}</div>
      <div class="rt-cm-h">Oblíbené <button type="button" class="rt-cm-link" data-fav="${cur}" title="Uložit právě zvolenou barvu">☆ Přidat aktuální</button></div>
      <div class="rt-cm-grid">${fav.length ? fav.map(c => sw(c, `<span class="rt-sw-act" data-rm="${c}" title="Odebrat z oblíbených">×</span>`)).join('') : '<span class="rt-cm-empty">Hvězdičkou u poslední barvy si ji uložíš.</span>'}</div>
      <button type="button" class="rt-cm-more" data-custom>🎨 Další barvy…</button>`;
    el.innerHTML = h;
  };
  const el = document.createElement('div');
  el.className = 'rt-cmenu' + (kind === 'hl' ? ' rt-cmenu-hl' : '');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', kind === 'text' ? 'Barva textu' : 'Barva zvýraznění');
  render();
  document.body.appendChild(el);
  const r = btn.getBoundingClientRect(), w = el.offsetWidth, hgt = el.offsetHeight;
  el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left - 20)) + 'px';
  el.style.top = (r.bottom + hgt + 8 > window.innerHeight && r.top - hgt - 6 > 0 ? r.top - hgt - 6 : r.bottom + 6) + 'px';
  el.addEventListener('mousedown', e => e.preventDefault());   // výběr textu v editoru zůstane
  el.addEventListener('click', e => {
    const favB = e.target.closest('[data-fav]'), rmB = e.target.closest('[data-rm]');
    if (favB || rmB) {
      const d = rtColorStore(kind), c = (favB || rmB).dataset[favB ? 'fav' : 'rm'];
      d.fav = favB ? [c, ...(d.fav || []).filter(x => x !== c)].slice(0, 10) : (d.fav || []).filter(x => x !== c);
      rtColorSave(kind, d); render(); return;
    }
    if (e.target.closest('[data-custom]')) { closeColorMenu(); input.click(); return; }
    if (e.target.closest('[data-none]')) { closeColorMenu(); pick(null); return; }
    const s = e.target.closest('[data-c]');
    if (s) { closeColorMenu(); pick(s.dataset.c); }
  });
  const outside = e => { if (!el.contains(e.target) && !btn.contains(e.target)) closeColorMenu(); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); closeColorMenu(); } };
  document.addEventListener('mousedown', outside, true);
  document.addEventListener('keydown', esc, true);
  rtMenu = { el, btn, outside, esc };
}
// Automatická barva textu: obarví výběr pomocnou barvou a pak ji (i s původními barvami) odstraní
function rtClearTextColor(editor) {
  const MARK = '#010203';
  document.execCommand('foreColor', false, MARK);
  editor.querySelectorAll('font[color]').forEach(f => { if (f.getAttribute('color').toLowerCase() === MARK) f.replaceWith(...f.childNodes); });
  editor.querySelectorAll('[style*="color"]').forEach(x => {
    if (x.style.color !== 'rgb(1, 2, 3)') return;
    x.style.color = '';
    if (!x.getAttribute('style')) x.removeAttribute('style');
    if (x.tagName === 'SPAN' && !x.attributes.length) x.replaceWith(...x.childNodes);
  });
}

// ── Cleanup ───────────────────────────────────────────────────
// execCommand leaves <font> tags, empty spans and stray attributes behind.
// Left alone they pile up, bloat the stored HTML and look wrong in the
// export, so the content is tidied on the way OUT of the editor.
// A note holding only an image (or a table / divider / embed) has no text at
// all, so a textContent check called it empty and refused to save it.
function editorIsEmpty(editor) {
  if (!editor) return true;
  if (editor.textContent.trim()) return false;
  return !editor.querySelector('img, table, hr, iframe, video, canvas, .hs-wrap');
}

// Popisek pro poznámku bez názvu a bez textu. Od chvíle, kdy jde uložit
// poznámka jen s obrázkem, by se jinak v seznamu jmenovala "(prázdná poznámka)".
function noteBlankLabel(note) {
  const d = document.createElement('div');
  d.innerHTML = sbSafeHtml((note.content || '') +
    (Array.isArray(note.pages) ? note.pages.map(p => p.content || '').join('') : ''));
  if (d.querySelector('img')) return '🖼️ Obrázek';
  if (d.querySelector('table')) return '📊 Tabulka';
  return '';
}

function cleanEditorHtml(html) {
  // Ve vlastním dokumentu bez okna: obrázky se nenačítají a nic se nespustí
  const d = new DOMParser().parseFromString('<div></div>', 'text/html').body.firstChild;
  d.innerHTML = html || '';

  // <font color/size> -> inline styles on a span
  d.querySelectorAll('font').forEach(f => {
    const span = document.createElement('span');
    if (f.getAttribute('color')) span.style.color = f.getAttribute('color');
    const sz = f.getAttribute('size');
    if (sz) span.style.fontSize = ({ 1: '.75em', 2: '.85em', 3: '1em', 4: '1.1em', 5: '1.3em', 6: '1.5em', 7: '1.8em' })[sz] || '';
    span.innerHTML = f.innerHTML;
    f.replaceWith(span.getAttribute('style') ? span : document.createRange().createContextualFragment(f.innerHTML));
  });

  // spans that carry nothing
  d.querySelectorAll('span').forEach(sp => {
    if (!sp.getAttribute('style') && !sp.className) sp.replaceWith(...sp.childNodes);
  });

  // editing-only leftovers
  d.querySelectorAll('[contenteditable]').forEach(el => el.removeAttribute('contenteditable'));
  d.querySelectorAll('.tsel, .ink-auto').forEach(el => { el.classList.remove('tsel', 'ink-auto'); if (!el.className) el.removeAttribute('class'); });   // výběr buněk tabulky, automatická barva písma (room-paper.js)
  d.querySelectorAll('li').forEach(li => { if (li.dataset.done === '') delete li.dataset.done; });

  // empty paragraphs at the very end
  while (d.lastElementChild && /^(P|DIV)$/.test(d.lastElementChild.tagName) &&
         !d.lastElementChild.textContent.trim() && !d.lastElementChild.querySelector('img,hr,table')) {
    d.lastElementChild.remove();
  }
  return d.innerHTML;
}

// ── Rich-text: doplňky jako ve Wordu ──────────────────────────
// Odkazy na web v textu poznámky — vždy do nové karty (jinak by klik
// odvedl celou místnost pryč) a nic jiného než http(s)/mailto se nepustí.
function safeWebUrl(raw) {
  let v = String(raw || '').trim();
  if (!v) return '';
  if (/^www\./i.test(v) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(v)) v = 'https://' + v;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) v = 'mailto:' + v;
  return /^(https?:\/\/|mailto:)/i.test(v) ? v : '';
}

function wireWebLinks(root) {
  root.querySelectorAll('a[href]').forEach(a => {
    if (a.hasAttribute('data-page')) return;
    if (!safeWebUrl(a.getAttribute('href'))) { a.removeAttribute('href'); return; }
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
}

// Vložený obsah z webu / Wordu: nechá stavbu textu (nadpisy, seznamy, tučné,
// tabulky, odkazy, obrázky), ale zahodí cizí písma, barvy a pozadí — ty z
// tmavých webů dělaly bílý text na bílém papíře. Při kopírování uvnitř
// editoru se barvy a velikosti zachovají.
const PASTE_TAGS = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'SUB', 'SUP',
  'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'A', 'IMG', 'HR',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'SPAN', 'MARK', 'SUB', 'SUP']);
const PASTE_DROP = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'TITLE', 'IFRAME', 'OBJECT', 'EMBED',
  'svg', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO', 'NOSCRIPT', 'TEMPLATE', 'FORM', 'INPUT', 'BUTTON', 'SELECT', 'TEXTAREA']);

function cleanPastedHtml(html, keepLook) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const body = doc.body;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 8) { n.remove(); return; }                 // komentáře (Word)
      if (n.nodeType !== 1) return;
      if (PASTE_DROP.has(n.tagName)) { n.remove(); return; }
      if (n.classList.contains('sb-math')) {   // vzorec: uvnitř editoru zůstává, z cizí stránky jen text jeho zápisu
        if (keepLook && window.SBMath) SBMath.clean(n);
        else n.replaceWith(doc.createTextNode(n.getAttribute('data-tex') || n.textContent));
        return;
      }
      walk(n);
      if (!PASTE_TAGS.has(n.tagName)) { n.replaceWith(...n.childNodes); return; }
      const st = n.style;
      const keep = {};
      if (/^(bold|[6-9]00)$/.test(st.fontWeight)) keep.fontWeight = 'bold';
      if (st.fontStyle === 'italic') keep.fontStyle = 'italic';
      if (/underline|line-through/.test(st.textDecorationLine || st.textDecoration)) keep.textDecoration = st.textDecorationLine || st.textDecoration;
      if (/^(P|DIV|H[1-4]|LI|TD|TH)$/.test(n.tagName) && /^(center|right|justify)$/.test(st.textAlign)) keep.textAlign = st.textAlign;
      if (keepLook) ['color', 'backgroundColor', 'fontSize', 'cssFloat', 'display', 'margin', 'width', 'maxWidth', 'listStyleType']
        .forEach(k => { if (st[k]) keep[k] = st[k]; });
      if (n.tagName === 'IMG' && st.width) keep.width = st.width;
      const href = n.tagName === 'A' ? n.getAttribute('href') : null;
      const src = n.tagName === 'IMG' ? n.getAttribute('src') : null;
      const span = ['colspan', 'rowspan'].map(a => [a, n.getAttribute(a)]);
      const dataPage = keepLook ? n.getAttribute('data-page') : null;
      const cls = keepLook ? n.getAttribute('class') : null;
      [...n.attributes].forEach(a => n.removeAttribute(a.name));
      Object.assign(n.style, keep);
      if (n.tagName === 'A') {
        if (dataPage) { n.setAttribute('href', '#'); n.setAttribute('data-page', dataPage); n.className = 'page-link'; }
        else { const u = safeWebUrl(href); if (u) n.setAttribute('href', u); else { n.replaceWith(...n.childNodes); return; } }
      }
      if (n.tagName === 'IMG') {
        if (!src || !/^(https?:|data:image\/)/i.test(src)) { n.remove(); return; }
        n.setAttribute('src', src);
      }
      if (/^T[DH]$/.test(n.tagName)) span.forEach(([a, v]) => { if (v && /^\d+$/.test(v)) n.setAttribute(a, v); });
      if (cls && keepLook && /^(checklist|page-link)$/.test(cls)) n.className = cls;
      if (n.tagName === 'SPAN' && !n.getAttribute('style') && !n.className) n.replaceWith(...n.childNodes);
    });
  };
  walk(body);
  // Jeden odstavec = vložit jen jeho obsah do aktuálního řádku (jako Word).
  const only = body.children.length === 1 && ![...body.childNodes].some(n => n.nodeType === 3 && n.data.trim()) ? body.firstElementChild : null;
  if (only && /^(P|DIV)$/.test(only.tagName) && !only.getAttribute('style')) return only.innerHTML.trim();
  return body.innerHTML.trim();
}

// ── Bloky kódu v editoru ──────────────────────────────────────
// Ukládá se <pre class="code-block" data-lang="java"><code>čistý text</code></pre>,
// barvy přidá až zobrazení (codehl.js). Uvnitř bloku: Enter = nový řádek
// (odsazení se zachová), Tab / Shift+Tab = odsadit, Enter na prázdném
// posledním řádku nebo Ctrl+Enter = ven z bloku, vkládá se jen čistý text.
// ``` + mezerník (```java rovnou s jazykem) na začátku řádku blok vytvoří.
function setupCodeBlocks(editor, toolbar) {
  if (!editor || editor._codeWired) return;
  editor._codeWired = true;
  const sel = () => window.getSelection();
  const caretPre = () => {
    const s = sel();
    if (!s.rangeCount) return null;
    const n = s.anchorNode;
    const pre = (n?.nodeType === 1 ? n : n?.parentElement)?.closest?.('pre');
    return pre && editor.contains(pre) ? pre : null;
  };
  const codeOf = pre => {
    let c = pre.querySelector(':scope > code');
    if (!c) {   // starší / vložený <pre> bez <code>
      c = document.createElement('code');
      c.textContent = preText(pre);
      pre.textContent = '';
      pre.appendChild(c);
    }
    return c;
  };
  const caretOffset = code => {
    const r = sel().getRangeAt(0).cloneRange();
    r.setStart(code, 0);
    return r.toString().length;
  };
  const setCaret = (code, off) => {
    const w = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    let n, left = off;
    while ((n = w.nextNode())) {
      if (left <= n.data.length) { const r = document.createRange(); r.setStart(n, left); r.collapse(true); sel().removeAllRanges(); sel().addRange(r); return; }
      left -= n.data.length;
    }
    const r = document.createRange(); r.selectNodeContents(code); r.collapse(false);
    sel().removeAllRanges(); sel().addRange(r);
  };
  // Obsah bloku jako jeden textový uzel (žádné <br>/<div> od prohlížeče).
  const flatten = code => { const t = preText(code); if (code.childNodes.length !== 1 || code.firstChild.nodeType !== 3) code.textContent = t; return t; };
  const replaceText = (code, text, caret) => { code.textContent = text; setCaret(code, caret); editor.dispatchEvent(new Event('input', { bubbles: true })); };
  const paraAfter = pre => {
    let p = pre.nextElementSibling;
    if (!p || p.matches('pre, table, hr, img')) { p = document.createElement('p'); p.innerHTML = '<br>'; pre.after(p); }
    const r = document.createRange(); r.setStart(p, 0); r.collapse(true);
    sel().removeAllRanges(); sel().addRange(r);
  };

  // Rovnou do DOM: insertHTML v Chrome blok <pre> slije s okolním odstavcem.
  function insertCodeBlock(lang, text) {
    editor.focus();
    const s = sel();
    let r = s.rangeCount && editor.contains(s.anchorNode) ? s.getRangeAt(0) : null;
    if (!r) { r = document.createRange(); r.selectNodeContents(editor); r.collapse(false); }
    const body = (text || '').replace(/\r\n?/g, '\n').replace(/\n$/, '');
    const pre = document.createElement('pre');
    pre.className = 'code-block';
    if (lang) pre.dataset.lang = lang;
    const code = document.createElement('code');
    code.textContent = body + '\n';
    pre.appendChild(code);
    // Řádek pod kurzorem: odstavec / položka / nadpis… se rozdělí, prázdný se nahradí.
    let blk = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    blk = blk.closest('p, div, h1, h2, h3, h4, blockquote');
    if (blk && (blk === editor || !editor.contains(blk))) blk = null;
    if (blk && !blk.textContent.trim() && !blk.querySelector('img')) blk.replaceWith(pre);
    else if (blk) {
      const tail = document.createRange();
      tail.setStart(r.startContainer, r.startOffset);
      tail.setEnd(blk, blk.childNodes.length);
      const rest = tail.extractContents();
      blk.after(pre);
      if (rest.textContent.trim() || rest.querySelector?.('img')) { const b2 = blk.cloneNode(false); b2.appendChild(rest); pre.after(b2); }
    } else {
      r.insertNode(pre);
      // <br> těsně za blokem by dělal prázdný řádek navíc
      if (pre.nextSibling?.nodeName === 'BR') pre.nextSibling.remove();
    }
    if (!pre.nextSibling || (pre.nextSibling.nodeType === 3 && !pre.nextSibling.data.trim() && !pre.nextSibling.nextSibling)) {
      const p = document.createElement('p'); p.innerHTML = '<br>'; pre.after(p);
    }
    setCaret(code, body.length);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function unwrapCode(pre) {
    const lines = preText(codeOf(pre)).replace(/\n$/, '').split('\n');
    const frag = document.createDocumentFragment();
    lines.forEach(l => { const p = document.createElement('p'); if (l) p.textContent = l; else p.innerHTML = '<br>'; frag.appendChild(p); });
    const first = frag.firstChild;
    pre.replaceWith(frag);
    const r = document.createRange(); r.setStart(first, 0); r.collapse(true);
    sel().removeAllRanges(); sel().addRange(r);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Tlačítko </> v liště: vložit blok, nebo změnit jazyk bloku pod kurzorem.
  const btn = toolbar?.querySelector('.rt-code');
  let savedRange = null;
  if (btn) {
    btn.addEventListener('mousedown', e => {
      e.preventDefault();
      const s = sel();
      savedRange = s.rangeCount && editor.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
    });
    btn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      if (savedRange) { sel().removeAllRanges(); sel().addRange(savedRange); }
      const pre = caretPre();
      const selected = !pre && savedRange && !savedRange.collapsed ? savedRange.toString() : '';
      document.getElementById('codeLangMenu')?.remove();
      const m = document.createElement('div');
      m.className = 'context-menu code-lang-menu';
      m.id = 'codeLangMenu';
      const cur = pre ? (pre.dataset.lang || '') : null;
      m.innerHTML = `<div class="code-lang-h">${pre ? 'Jazyk tohoto bloku' : 'Vložit blok kódu'}</div>` +
        CODE_LANGS.map(([k, label]) => `<button type="button" class="context-menu-item${cur === k ? ' on' : ''}" data-lang="${k}">${label}</button>`).join('') +
        (pre ? '<button type="button" class="context-menu-item danger" data-unwrap="1">Zrušit blok kódu</button>' : '');
      document.body.appendChild(m);
      const r = btn.getBoundingClientRect();
      m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.left)) + 'px';
      m.style.top = (r.bottom + m.offsetHeight + 8 > window.innerHeight ? Math.max(8, r.top - m.offsetHeight - 4) : r.bottom + 4) + 'px';
      const close = () => { m.remove(); document.removeEventListener('mousedown', outside, true); };
      const outside = ev => { if (!m.contains(ev.target)) close(); };
      setTimeout(() => document.addEventListener('mousedown', outside, true), 0);
      m.addEventListener('mousedown', ev => ev.preventDefault());
      m.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        close();
        if (savedRange) { editor.focus(); sel().removeAllRanges(); sel().addRange(savedRange); }
        if (b.dataset.unwrap && pre) return unwrapCode(pre);
        const lang = b.dataset.lang;
        if (pre) {
          if (lang) pre.dataset.lang = lang; else pre.removeAttribute('data-lang');
          editor.dispatchEvent(new Event('input', { bubbles: true }));
          return;
        }
        if (selected) document.execCommand('delete');
        insertCodeBlock(lang, selected);
      });
    });
  }

  editor.addEventListener('keydown', e => {
    const pre = caretPre();
    if (!pre) {
      // ``` + mezerník / Enter na začátku řádku → blok kódu
      if ((e.key === ' ' || e.key === 'Enter') && !e.shiftKey && !e.ctrlKey && !e.metaKey && sel().isCollapsed) {
        const n = sel().anchorNode;
        if (n?.nodeType !== 3) return;
        const before = n.data.slice(0, sel().anchorOffset);
        const off = sel().anchorOffset;
        const m = before.match(/^\x60{3}([\w#+-]{0,12})$/);   // ``` (zapsané kódem, ať to neplete kontrolní skript)
        const prev = n.previousSibling;
        if (!m || n.data.slice(off).trim() || (prev && prev.nodeName !== 'BR')) return;
        e.preventDefault();
        const r = sel().getRangeAt(0);
        r.setStart(n, off - m[0].length);
        sel().removeAllRanges(); sel().addRange(r);
        document.execCommand('delete');
        insertCodeBlock(m[1].toLowerCase(), '');
      }
      return;
    }
    const code = codeOf(pre);
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); paraAfter(pre); return; }
    if (e.key === 'Enter') {
      e.preventDefault(); e.stopPropagation();
      if (!sel().isCollapsed) document.execCommand('delete');
      const text = flatten(code), off = caretOffset(code);
      const before = text.slice(0, off), after = text.slice(off);
      // Prázdný (i jen odsazený) poslední řádek + Enter = konec bloku
      const nl = before.lastIndexOf('\n');
      if (!after.replace(/\n/g, '') && !before.slice(nl + 1).trim() && (nl >= 0 || !before.trim())) {
        const kept = nl >= 0 ? before.slice(0, nl) : '';
        code.textContent = kept + '\n';
        if (!kept.trim()) { const p = document.createElement('p'); p.innerHTML = '<br>'; pre.replaceWith(p); const r = document.createRange(); r.setStart(p, 0); sel().removeAllRanges(); sel().addRange(r); }
        else paraAfter(pre);
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      const line = before.slice(before.lastIndexOf('\n') + 1);
      // odsazení jako na předchozím řádku, za { ( [ nebo : (Python) o úroveň víc
      const indent = (line.match(/^[ \t]*/) || [''])[0] + (/[{([:]\s*$/.test(line) ? '    ' : '');
      // Na úplném konci musí za kurzorem zůstat \n, jinak prohlížeč nový řádek nevykreslí.
      const tail = after ? after : '\n';
      replaceText(code, before + '\n' + indent + tail, off + 1 + indent.length);
      return;
    }
    // } na řádku jen s odsazením → o úroveň zpátky (jako v editoru kódu)
    if ((e.key === '}' || e.key === ']' || e.key === ')') && sel().isCollapsed) {
      const text = flatten(code), off = caretOffset(code);
      const ls = text.lastIndexOf('\n', off - 1) + 1, line = text.slice(ls, off);
      if (line.length >= 4 && !line.trim()) {
        e.preventDefault(); e.stopPropagation();
        replaceText(code, text.slice(0, off - 4) + e.key + text.slice(off), off - 3);
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      const text = flatten(code), off = caretOffset(code);
      const ls = text.lastIndexOf('\n', off - 1) + 1;
      if (e.shiftKey) {
        const n = (text.slice(ls).match(/^ {1,4}|^\t/) || [''])[0].length;
        if (n) replaceText(code, text.slice(0, ls) + text.slice(ls + n), Math.max(ls, off - n));
      } else {
        replaceText(code, text.slice(0, off) + '    ' + text.slice(off), off + 4);
      }
      return;
    }
    if (e.key === 'ArrowDown' && !pre.nextElementSibling && !flatten(code).slice(caretOffset(code)).replace(/\n/g, '')) { e.preventDefault(); paraAfter(pre); return; }
    if (e.key === 'ArrowUp' && !pre.previousElementSibling && !flatten(code).slice(0, caretOffset(code)).includes('\n')) {
      e.preventDefault();
      const p = document.createElement('p'); p.innerHTML = '<br>'; pre.before(p);
      const r = document.createRange(); r.setStart(p, 0); sel().removeAllRanges(); sel().addRange(r);
    }
  }, true);

  // Vložení do bloku = čistý text (bez formátování z webu / IDE).
  editor.addEventListener('paste', e => {
    const pre = caretPre();
    if (!pre) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const code = codeOf(pre);
    const add = (e.clipboardData?.getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    if (!sel().isCollapsed) document.execCommand('delete');
    const text = flatten(code), off = caretOffset(code);
    const after = text.slice(off);
    replaceText(code, text.slice(0, off) + add + (after || '\n'), off + add.length);
  }, true);
}

function setupEditorExtras(editor, toolbar) {
  if (!editor || editor._extrasWired) return;
  editor._extrasWired = true;

  // ── Odkaz na web (tlačítko + Ctrl+K) ──
  const linkBtn = toolbar.querySelector('.rt-weblink');
  let linkRange = null;
  const grabRange = () => {
    const sel = window.getSelection();
    linkRange = (sel && sel.rangeCount && editor.contains(sel.anchorNode)) ? sel.getRangeAt(0).cloneRange() : null;
  };
  if (linkBtn) {
    linkBtn.addEventListener('mousedown', e => { e.preventDefault(); grabRange(); });
    linkBtn.addEventListener('click', e => { e.preventDefault(); if (!linkRange) grabRange(); openWebLinkPop(editor, linkBtn, linkRange); });
  }
  editor.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      e.stopPropagation();                     // jinak se otevře i rychlé hledání místnosti
      grabRange();
      openWebLinkPop(editor, linkBtn?.offsetParent ? linkBtn : toolbar, linkRange);   // tlačítko může být na skryté kartě
    }
  });
  // V editoru se odkaz neotvírá (klik = psaní) — Ctrl+klik ho otevře jako ve Wordu.
  // Funguje i na adresu, která je zatím jen text (starší poznámky).
  editor.addEventListener('click', e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const a = e.target.closest?.('a[href]');
    if (a && a.hasAttribute('data-page')) return;
    const u = a ? safeWebUrl(a.getAttribute('href')) : urlAtPoint(e.clientX, e.clientY);
    if (u) { e.preventDefault(); window.open(u, '_blank', 'noopener'); }
  });
  // S drženým Ctrl ukáže kurzor ruku nad odkazem
  const ctrlCur = e => editor.classList.toggle('ctrl-links', e.ctrlKey || e.metaKey);
  editor.addEventListener('mousemove', ctrlCur);
  document.addEventListener('keydown', ctrlCur);
  document.addEventListener('keyup', ctrlCur);

  // ── Napsaná adresa se po mezeře / Enteru sama změní na odkaz ──
  editor.addEventListener('keydown', e => {
    if ((e.key !== ' ' && e.key !== 'Enter') || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const sel = window.getSelection();
    if (!sel || !sel.isCollapsed || !sel.rangeCount) return;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== 3 || !editor.contains(node)) return;
    if (node.parentElement.closest('a, pre, code')) return;
    const m = node.data.slice(0, sel.anchorOffset).match(/(?:https?:\/\/|www\.)[^\s<>"]+$/i);
    if (!m) return;
    const word = m[0].replace(/[.,;:!?)\]]+$/, '');   // tečka za větou do odkazu nepatří
    const url = safeWebUrl(word);
    if (!url) return;
    const start = sel.anchorOffset - m[0].length;
    const r = document.createRange();
    r.setStart(node, start); r.setEnd(node, start + word.length);
    const a = document.createElement('a'); a.href = url;
    r.surroundContents(a);
    // kurzor zpátky za odkaz (mimo něj), ať se dál píše obyčejný text
    let next = a.nextSibling;
    if (!next || next.nodeType !== 3) { next = document.createTextNode(''); a.after(next); }
    const after = document.createRange();
    after.setStart(next, Math.min(next.data.length, m[0].length - word.length));   // za případnou tečku / závorku
    after.collapse(true); sel.removeAllRanges(); sel.addRange(after);
  });

  // ── Vkládání: vyčistit cizí formátování ──
  let lastCopied = '';
  const remember = () => { lastCopied = (window.getSelection()?.toString() || '').trim(); };
  editor.addEventListener('copy', remember);
  editor.addEventListener('cut', remember);
  editor.addEventListener('paste', e => {
    const cd = e.clipboardData;
    if (!cd || [...cd.items].some(i => i.type?.startsWith('image/') && i.kind === 'file')) return; // obrázek řeší setupEditorImages
    // vložená samotná adresa = odkaz (s označeným textem: text se stane odkazem)
    const plain = (cd.getData('text/plain') || '').trim();
    if (/^(https?:\/\/|www\.)\S+$/i.test(plain) && !window.getSelection()?.anchorNode?.parentElement?.closest('a, pre, code')) {
      const url = safeWebUrl(plain);
      if (url) {
        e.preventDefault(); e.stopImmediatePropagation();
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed) document.execCommand('createLink', false, url);
        else document.execCommand('insertHTML', false, `<a href="${esc(url)}">${esc(plain)}</a>&nbsp;`);
        return;
      }
    }
    const html = cd.getData('text/html');
    if (!html) return;                                        // čistý text: prohlížeč to zvládne sám
    const internal = !!lastCopied && cd.getData('text/plain').trim() === lastCopied;
    const clean = cleanPastedHtml(html, internal);
    if (!clean) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    document.execCommand('insertHTML', false, clean);
    normalizeEditorImages(editor);
  });

  // ── Automatické formátování při psaní (mezera po značce na začátku řádku) ──
  const isBlock = n => n.nodeType === 1 && /^(P|DIV|LI|H[1-6]|BLOCKQUOTE|PRE|UL|OL|TABLE|TD|TH)$/.test(n.tagName);
  const lineStartsHere = (node) => {
    // Před textovým uzlem nesmí na stejném řádku nic být.
    let n = node;
    while (n && n !== editor && !isBlock(n)) {
      let p = n.previousSibling;
      while (p && p.nodeType === 3 && !p.data.length) p = p.previousSibling;
      if (p && !(isBlock(p) || p.nodeName === 'BR')) return false;
      n = n.parentNode;
    }
    return !!n;
  };
  const RULES = [
    { re: /^[-*•]$/,  run: () => !currentListItem(editor) && document.execCommand('insertUnorderedList') },
    { re: /^1[.)]$/,  run: () => !currentListItem(editor) && document.execCommand('insertOrderedList') },
    { re: /^\[ ?\]$/, run: () => toolbar.querySelector('.rt-checklist')?.click() },
    { re: /^#$/,      run: () => document.execCommand('formatBlock', false, '<h2>') },
    { re: /^##$/,     run: () => document.execCommand('formatBlock', false, '<h3>') },
    { re: /^>$/,      run: () => document.execCommand('formatBlock', false, '<blockquote>') },
  ];
  editor.addEventListener('keydown', e => {
    if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const sel = window.getSelection();
    if (!sel || !sel.isCollapsed || !sel.rangeCount) return;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== 3 || !editor.contains(node)) return;
    if (node.parentElement.closest('pre, code, td, th')) return;
    const before = node.data.slice(0, sel.anchorOffset);
    const rule = RULES.find(r => r.re.test(before));
    if (!rule || !lineStartsHere(node)) return;
    if (/^[-*•1]/.test(before) && currentListItem(editor)) return;   // už v seznamu
    e.preventDefault();
    const r = document.createRange();
    r.setStart(node, 0); r.setEnd(node, sel.anchorOffset);
    sel.removeAllRanges(); sel.addRange(r);
    document.execCommand('delete');
    rule.run();
  });

  // ── Počítadlo slov ──
  const status = document.createElement('div');
  status.className = 'rt-status';
  status.setAttribute('aria-live', 'off');
  editor.after(status);
  let pending = false;
  const count = () => {
    pending = false;
    const text = editor.innerText || '';
    const words = (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
    const chars = text.replace(/\s/g, '').length;
    const w = words === 1 ? 'slovo' : words >= 2 && words <= 4 ? 'slova' : 'slov';
    status.innerHTML = `<span>${words} ${w}</span><span>${chars} znaků</span>` +
      '<span class="rt-hint">Tip: <kbd>-</kbd> + mezera = odrážky · <kbd>#</kbd> = nadpis · <kbd>Ctrl+K</kbd> = odkaz · <kbd>Ctrl</kbd>+klik = otevřít odkaz</span>';
  };
  new MutationObserver(() => { if (!pending) { pending = true; requestAnimationFrame(() => { count(); clampFreeImages(editor); }); } })
    .observe(editor, { childList: true, characterData: true, subtree: true });
  count();
}

function closeWebLinkPop() { document.getElementById('webLinkPop')?.remove(); }

// Adresa (https://… / www.…) v obyčejném textu pod kurzorem myši, nebo ''
function urlAtPoint(x, y) {
  // nejdřív místo, kam prohlížeč klikem postavil kurzor, jinak výpočet z pozice myši
  const s = window.getSelection();
  const r = document.caretRangeFromPoint?.(x, y);
  const pos = s && s.isCollapsed && s.anchorNode?.nodeType === 3 ? { node: s.anchorNode, off: s.anchorOffset }
    : r ? { node: r.startContainer, off: r.startOffset }
    : (() => { const p = document.caretPositionFromPoint?.(x, y); return p ? { node: p.offsetNode, off: p.offset } : null; })();
  if (!pos || pos.node.nodeType !== 3) return '';
  const t = pos.node.data, re = /(?:https?:\/\/|www\.)[^\s<>"]+/gi;
  let m;
  while ((m = re.exec(t))) if (pos.off >= m.index && pos.off <= m.index + m[0].length) return safeWebUrl(m[0].replace(/[.,;:!?)\]]+$/, ''));
  return '';
}

function openWebLinkPop(editor, anchor, range) {
  closeWebLinkPop();
  const startEl = range ? (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement) : null;
  const existing = startEl?.closest('a[href]');
  const curLink = existing && editor.contains(existing) && !existing.hasAttribute('data-page') ? existing : null;

  const pop = document.createElement('div');
  pop.className = 'context-menu link-pop';
  pop.id = 'webLinkPop';
  pop.innerHTML = `
    <input type="text" class="input" placeholder="https://… nebo adresa stránky" spellcheck="false" aria-label="Adresa odkazu">
    <div class="link-pop-row">
      ${curLink ? '<button type="button" class="btn btn-ghost" data-act="open">Otevřít</button><button type="button" class="btn btn-ghost" data-act="remove">Odebrat</button>' : ''}
      <span style="flex:1"></span>
      <button type="button" class="btn btn-primary" data-act="ok">${curLink ? 'Uložit' : 'Vložit'}</button>
    </div>`;
  document.body.appendChild(pop);
  const input = pop.querySelector('input');
  input.value = curLink ? curLink.getAttribute('href') : '';

  const r = (range && !range.collapsed ? range : anchor).getBoundingClientRect();
  const a = (r.width || r.height) ? r : anchor.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(a.left, window.innerWidth - pop.offsetWidth - 8)) + 'px';
  pop.style.top  = (a.bottom + 6) + 'px';
  if (pop.getBoundingClientRect().bottom > window.innerHeight) pop.style.top = (a.top - pop.offsetHeight - 6) + 'px';
  setTimeout(() => { input.focus(); input.select(); }, 0);

  const restore = () => {
    editor.focus();
    if (range) { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range); }
  };
  const apply = () => {
    const url = safeWebUrl(input.value);
    if (!url) { input.classList.add('input-error'); input.focus(); return; }
    closeWebLinkPop();
    if (curLink) { curLink.setAttribute('href', url); editor.focus(); return; }
    restore();
    const sel = window.getSelection();
    if (sel.rangeCount && !sel.isCollapsed) document.execCommand('createLink', false, url);
    else document.execCommand('insertHTML', false, `<a href="${esc(url)}">${esc(url.replace(/^mailto:/, ''))}</a>&nbsp;`);
  };
  pop.addEventListener('mousedown', e => { if (e.target !== input) e.preventDefault(); });
  pop.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'ok') apply();
    if (act === 'open') { const u = safeWebUrl(curLink.getAttribute('href')); if (u) window.open(u, '_blank', 'noopener'); }
    if (act === 'remove') { curLink.replaceWith(...curLink.childNodes); closeWebLinkPop(); editor.focus(); }
  });
  input.addEventListener('input', () => input.classList.remove('input-error'));
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); apply(); }
    if (e.key === 'Escape') { e.preventDefault(); closeWebLinkPop(); restore(); }
  });
  setTimeout(() => {
    const away = e => { if (!pop.contains(e.target)) { closeWebLinkPop(); document.removeEventListener('mousedown', away, true); } };
    document.addEventListener('mousedown', away, true);
  }, 0);
}

let EDIT_PAGE_ID = null;   // when set, the edit modal writes into this chapter

function setupRichToolbar(editorId, toolbarId, colorInputId, colorAId) {
  const editor      = document.getElementById(editorId);
  const toolbar     = document.getElementById(toolbarId);
  const colorInput  = document.getElementById(colorInputId);
  const colorA      = document.getElementById(colorAId);
  let savedRange    = null;

  function saveRange() {
    const sel = window.getSelection();
    if (sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
      savedRange = sel.getRangeAt(0).cloneRange();
    }
  }

  function restoreRange() {
    if (!savedRange) return;
    editor.focus();
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
  }

  // Light up B / I / U / lists / alignment while the caret sits in such text,
  // and show the font size under the caret (in points, like Word).
  const STATEFUL = ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList',
                    'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull'];
  const sizeSel = toolbar.querySelector('.rt-fontsize');
  function syncActive() {
    const sel = window.getSelection();
    const inside = sel.rangeCount > 0 && editor.contains(sel.anchorNode);
    if (inside) saveRange();
    toolbar.querySelectorAll('[data-cmd]').forEach(btn => {
      if (!STATEFUL.includes(btn.dataset.cmd)) return;
      let on = false;
      try { on = inside && document.queryCommandState(btn.dataset.cmd); } catch (_) {}
      btn.classList.toggle('active', on);
    });
    if (sizeSel && inside && document.activeElement !== sizeSel) {
      const node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      const pt = Math.round(parseFloat(getComputedStyle(node).fontSize) * 0.75 * 2) / 2;
      const opt = [...sizeSel.options].find(o => +o.value === pt);
      if (opt) sizeSel.value = opt.value;
      else { sizeSel.options[0].textContent = String(pt); sizeSel.value = ''; }
    }
  }
  document.addEventListener('selectionchange', syncActive);

  // Font size in points. Stored RELATIVE to the 12 pt body (em), so a note
  // keeps its proportions on the small board card too. execCommand only
  // knows the 7 legacy sizes, so mark the selection with a throw-away font
  // face and turn exactly those marks into sized spans.
  if (sizeSel) {
    sizeSel.addEventListener('mousedown', saveRange);
    sizeSel.addEventListener('change', () => {
      const pt = parseFloat(sizeSel.value);
      if (!pt) return;
      if (window.TBL?.massFormat('fontSize', +(pt / 12).toFixed(3) + 'em')) { editor.focus(); return; }
      restoreRange();
      setSelectionSize(+(pt / 12).toFixed(3) + 'em');
      editor.focus();
      saveRange();
    });
  }
  function setSelectionSize(em) {
    document.execCommand('styleWithCSS', false, false);
    document.execCommand('fontName', false, '__sbsize__');
    editor.querySelectorAll('font[face="__sbsize__"]').forEach(f => {
      const span = document.createElement('span');
      span.style.fontSize = em;
      // Sizes set before on the same text would otherwise win from inside.
      f.querySelectorAll('[style*="font-size"]').forEach(x => { x.style.fontSize = ''; });
      f.querySelectorAll('font[size]').forEach(x => x.removeAttribute('size'));
      while (f.firstChild) span.appendChild(f.firstChild);
      f.replaceWith(span);
    });
    editor.querySelectorAll('span[style*="__sbsize__"]').forEach(sp => {
      sp.style.fontFamily = '';
      sp.style.fontSize = em;
    });
  }

  // ── Kopírovat formát (štětec jako ve Wordu): klik = jednou, dvojklik = vícekrát, Esc = konec ──
  const paintBtn = toolbar.querySelector('.rt-paint');
  let paint = null;   // { sticky, bold, italic, underline, strike, color, bg, em }
  const stopPaint = () => { paint = null; paintBtn?.classList.remove('active'); editor.classList.remove('rt-painting'); };
  function capturePaint() {
    const sel = window.getSelection();
    if (!sel.rangeCount || !editor.contains(sel.anchorNode)) return null;
    const node = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
    const st = getComputedStyle(node), base = getComputedStyle(editor);
    let bg = '';
    for (let n = node; n && n !== editor; n = n.parentElement) {
      const c = getComputedStyle(n).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(c)) { bg = c; break; }
    }
    const q = c => { try { return document.queryCommandState(c); } catch (_) { return false; } };
    return {
      sticky: false, bold: q('bold'), italic: q('italic'), underline: q('underline'), strike: q('strikeThrough'),
      color: st.color !== base.color ? st.color : '', bg,
      em: st.fontSize !== base.fontSize ? +(parseFloat(st.fontSize) / parseFloat(base.fontSize)).toFixed(3) + 'em' : '',
    };
  }
  function applyPaint() {
    const sel = window.getSelection();
    if (!paint || !sel.rangeCount || sel.isCollapsed || !editor.contains(sel.anchorNode)) return;
    const p = paint;
    document.execCommand('removeFormat');
    document.execCommand('styleWithCSS', false, false);
    if (p.bold) document.execCommand('bold');
    if (p.italic) document.execCommand('italic');
    if (p.underline) document.execCommand('underline');
    if (p.strike) document.execCommand('strikeThrough');
    document.execCommand('styleWithCSS', false, true);
    if (p.color) document.execCommand('foreColor', false, p.color);
    if (p.bg) document.execCommand('hiliteColor', false, p.bg);
    if (p.em) setSelectionSize(p.em);
    document.execCommand('styleWithCSS', false, false);
    saveRange();
    if (!p.sticky) stopPaint();
  }
  if (paintBtn) {
    paintBtn.addEventListener('mousedown', e => e.preventDefault());
    paintBtn.addEventListener('click', () => {
      if (paint) { stopPaint(); return; }
      paint = capturePaint();
      if (!paint) { toast('Nejdřív klikni do textu, jehož formát chceš zkopírovat.'); return; }
      paintBtn.classList.add('active');
      editor.classList.add('rt-painting');
    });
    paintBtn.addEventListener('dblclick', () => {
      paint = paint || capturePaint();
      if (!paint) return;
      paint.sticky = true;
      paintBtn.classList.add('active');
      editor.classList.add('rt-painting');
    });
    editor.addEventListener('mouseup', () => { if (paint) setTimeout(applyPaint); });
    // Na dotykovém displeji se výběr dělá táhly, žádné mouseup nepřijde
    if (matchMedia('(pointer: coarse)').matches) {
      let t = 0;
      document.addEventListener('selectionchange', () => { if (paint) { clearTimeout(t); t = setTimeout(applyPaint, 700); } });
    }
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && paint) { e.stopPropagation(); stopPaint(); } }, true);
  }

  // Karty lišty jako ve Wordu: přepnutí nesmí vzít editoru kurzor
  toolbar.querySelectorAll('.rtb-tab').forEach(tab => {
    tab.addEventListener('mousedown', e => e.preventDefault());
    tab.addEventListener('click', () => {
      toolbar.querySelectorAll('.rtb-tab').forEach(t => { const on = t === tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
      toolbar.querySelectorAll('.rtb-panel').forEach(p => { p.hidden = p.dataset.rtb !== tab.dataset.rtb; });
    });
  });

  // Format buttons: prevent blur, apply command
  toolbar.querySelectorAll('[data-cmd]').forEach(btn => {
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', () => {
      if (window.TBL?.massFormat(btn.dataset.cmd, btn.dataset.val || null)) { editor.focus(); return; }   // vybrané buňky tabulky
      restoreRange();
      document.execCommand(btn.dataset.cmd, false, btn.dataset.val || null);
      editor.focus();
      syncActive();
    });
  });

  // Table insert button — opens the shared #tableInsertModal instead of two
  // sequential native prompt()s (which forced a double-cancel: canceling the
  // rows prompt still popped up the cols prompt right after).
  const tableBtn = toolbar.querySelector('.rt-table-btn');
  if (tableBtn) {
    tableBtn.addEventListener('mousedown', e => e.preventDefault());
    tableBtn.addEventListener('click', () => {
      saveRange();
      openTableInsertModal(() => { restoreRange(); editor.focus(); });
    });
  }

  const simBtn = toolbar.querySelector('.rt-sim-btn');
  if (simBtn) {
    simBtn.addEventListener('mousedown', e => e.preventDefault());
    simBtn.addEventListener('click', () => {
      saveRange();
      SBSims.insert(() => { restoreRange(); editor.focus(); });
    });
  }

  // Color: save range on mousedown, apply after picker closes
  if (colorInput) {
    const applyColor = () => {
      if (window.TBL?.massFormat('foreColor', colorInput.value)) { if (colorA) colorA.style.borderBottomColor = colorInput.value; editor.focus(); return; }
      restoreRange();
      document.execCommand('foreColor', false, colorInput.value);
      if (colorA) colorA.style.borderBottomColor = colorInput.value;
      editor.focus();
    };
    colorInput.parentElement.addEventListener('mousedown', saveRange);
    colorInput.addEventListener('change', () => { applyColor(); rtRememberColor('text', colorInput.value); });
    // „A“ obarví znovu naposledy zvolenou barvou (výběr barvy stejnou barvu neohlásí)
    const applyBtn = colorA?.closest('.rt-color-apply');
    applyBtn?.addEventListener('mousedown', e => { e.preventDefault(); saveRange(); });
    applyBtn?.addEventListener('click', applyColor);
    // ▾ otevře paletu: barvy motivu, standardní, poslední, oblíbené
    const more = colorInput.parentElement.querySelector('.rt-color-more');
    more?.addEventListener('mousedown', e => { e.preventDefault(); saveRange(); });
    more?.addEventListener('click', () => openColorMenu(more, 'text', colorInput, c => {
      if (!c) { if (window.TBL?.massFormat('foreColor', '')) return; restoreRange(); rtClearTextColor(editor); editor.focus(); return; }
      colorInput.value = c; rtRememberColor('text', c); applyColor();
    }));
    if (colorA) colorA.style.borderBottomColor = colorInput.value;
  }

  setupEditorImages(editor);
  setupListTools(editor, toolbar);
  setupPageLinkButton(editor, toolbar);
  setupHighlighter(editor, toolbar);
  setupEditorExtras(editor, toolbar);
  setupCodeBlocks(editor, toolbar);

  // Image upload
  const imgLabel = toolbar.querySelector('.rt-img-label');
  const fileInput = toolbar.querySelector('.rt-img-input');
  if (imgLabel && fileInput) {
    imgLabel.addEventListener('mousedown', saveRange);
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      toast('Nahrávám obrázek…');
      try {
        const url = await uploadToImgBB(file);
        restoreRange();
        document.execCommand('insertHTML', false, imgHtml(url));
        editor.focus();
        toast('Obrázek vložen!');
      } catch (e) {
        toast('Chyba uploadu: ' + e.message);
      }
    });
  }
}

// Open the "add note" modal (shared by the toolbar + the board right-click
// menu; the caller sets PENDING_ADD_POS beforehand if it wants a pinned spot).
let ADD_SAVED_ID = null;   // nová poznámka už uložená přes Ctrl+S → další uložení ji jen přepíše
// folderId: poznámka ze Seznamu se rovnou uloží do otevřené složky
let ADD_INTO_FOLDER = null;
function openAddNote(folderId = null) {
  ADD_INTO_FOLDER = folderId;
  ADD_SAVED_ID = null;
  document.getElementById('noteEditor').innerHTML = '';
  document.getElementById('noteTitleInput').value = '';
  openModal('addModal');
  setTimeout(() => document.getElementById('noteEditor').focus(), 80);
}

// ── Add note ──────────────────────────────────────────────────
function setupAdd() {
  let color = '#fef9c3';
  const editor = document.getElementById('noteEditor');

  // Toolbar "+" = add with no pinned position (lands in the viewport).
  document.getElementById('addBtn').addEventListener('click', () => { PENDING_ADD_POS = null; openAddNote(); });
  document.getElementById('detailEditBtn').addEventListener('click', e => {
    const id = e.currentTarget.dataset.id, note = NOTES_MAP.get(id);
    if (!note) return;
    closeModal('noteDetailModal');
    openEdit(id, note);
  });
  // Ze Seznamu: nástěnka je schovaná, takže poznámka dostane místo pod vším ostatním
  document.getElementById('listAddNote').addEventListener('click', () => {
    const ns = [...NOTES_MAP.values()].filter(n => typeof n.x === 'number' && typeof n.y === 'number');
    PENDING_ADD_POS = ns.length
      ? { x: Math.min(...ns.map(n => n.x)), y: Math.max(...ns.map(n => n.y)) + 220 }
      : { x: 60, y: 60 };
    openAddNote(LIST_LAYOUT === 'grid' ? GRID_FOLDER : null);
  });

  const noteColorCustom      = document.getElementById('noteColorCustom');
  const noteColorCustomInput = document.getElementById('noteColorCustomInput');
  noteColorCustom.dataset.color = noteColorCustomInput.value;

  document.querySelectorAll('#noteColorPicker .color-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('#noteColorPicker .color-swatch').forEach(s => s.classList.remove('selected'));
      sw.classList.add('selected');
      color = sw.dataset.color;
    });
  });
  noteColorCustomInput.addEventListener('input', () => {
    noteColorCustom.dataset.color = noteColorCustomInput.value;
    noteColorCustom.style.background = noteColorCustomInput.value;
    document.querySelectorAll('#noteColorPicker .color-swatch').forEach(s => s.classList.remove('selected'));
    noteColorCustom.classList.add('selected');
    color = noteColorCustomInput.value;
  });

  setupRichToolbar('noteEditor', 'addToolbar', 'addTextColor', 'addColorA');

  document.getElementById('addSubmit').addEventListener('click', () => saveAddNote(false));
  // keepOpen = Ctrl+S: uložit a psát dál
  saveAddNote = async keepOpen => {
    const content = cleanEditorHtml(editor.innerHTML);
    const title   = document.getElementById('noteTitleInput').value.trim();
    if (editorIsEmpty(editor)) { toast('Poznámka nesmí být prázdná.'); return; }

    const btn = document.getElementById('addSubmit');
    if (btn.disabled) return;
    btn.disabled = true;

    try {
      if (ADD_SAVED_ID) {   // už vytvořená přes Ctrl+S — jen přepsat
        await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(ADD_SAVED_ID).update({
          content, contentType: 'html', title: title || null, color, updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        window.SBDraft?.saved();
        if (keepOpen) toast('Uloženo ✓');
        else { ADD_SAVED_ID = null; closeModal('addModal'); editor.innerHTML = ''; }
        btn.disabled = false;
        return;
      }
      const wrap = document.getElementById('boardWrap');
      // A right-click "Přidat poznámku zde" pins an exact spot; otherwise the
      // note lands somewhere in the current viewport. scrollLeft/Top are in
      // rendered coords; convert to stored coords (BOARD_PAD offset).
      let x, y;
      if (PENDING_ADD_POS) {
        x = Math.round(PENDING_ADD_POS.x); y = Math.round(PENDING_ADD_POS.y);
        PENDING_ADD_POS = null;
      } else {
        x = Math.round(toStoreX(wrap.scrollLeft + 60 + Math.random() * 240));
        y = Math.round(toStoreY(wrap.scrollTop  + 60 + Math.random() * 160));
      }

      const ref = await db.collection('rooms').doc(ROOM_ID).collection('notes').add({
        content,
        contentType: 'html',
        title: title || null,
        color,
        x, y,
        authorId:   ME.uid,
        authorName: ME.displayName || ME.email,
        createdAt:  firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt:  firebase.firestore.FieldValue.serverTimestamp(),
      });

      window.SBDraft?.saved();
      if (ADD_INTO_FOLDER && FOLDERS_MAP.has(ADD_INTO_FOLDER)) moveNoteToFolder(ref.id, ADD_INTO_FOLDER, true);
      ADD_INTO_FOLDER = null;
      if (keepOpen) { ADD_SAVED_ID = ref.id; toast('Uloženo ✓ — poznámka je na nástěnce, můžeš psát dál.'); }
      else { closeModal('addModal'); editor.innerHTML = ''; }
    } catch (e) {
      toast('Chyba: ' + e.message);
    }
    btn.disabled = false;
  };
}
let saveAddNote = async () => {}, saveEditNote = async () => {};

// Ctrl+S (⌘S) v místnosti: uloží otevřenou poznámku a okno nechá otevřené — nikdy neukládá stránku
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 's') return;
  e.preventDefault();
  const top = [...document.querySelectorAll('.modal-overlay.open')].sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0))[0];
  if (top?.id === 'editModal') saveEditNote(true);
  else if (top?.id === 'addModal') saveAddNote(true);
  else toast('Ctrl+S uloží poznámku, když ji máš otevřenou k úpravě.');
}, true);

// ── Edit note ─────────────────────────────────────────────────
function setupEdit() {
  const editModal = document.getElementById('editModal');
  new MutationObserver(() => { if (!editModal.classList.contains('open')) stopEditSession(); })
    .observe(editModal, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('pagehide', stopEditSession);
  const editColorCustom      = document.getElementById('editColorCustom');
  const editColorCustomInput = document.getElementById('editColorCustomInput');
  editColorCustom.dataset.color = editColorCustomInput.value;

  document.querySelectorAll('#editColorPicker .color-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('#editColorPicker .color-swatch').forEach(s => s.classList.remove('selected'));
      sw.classList.add('selected');
    });
  });
  editColorCustomInput.addEventListener('input', () => {
    editColorCustom.dataset.color = editColorCustomInput.value;
    editColorCustom.style.background = editColorCustomInput.value;
    document.querySelectorAll('#editColorPicker .color-swatch').forEach(s => s.classList.remove('selected'));
    editColorCustom.classList.add('selected');
  });

  setupRichToolbar('noteEditorEdit', 'editToolbar', 'editTextColor', 'editColorA');

  document.getElementById('editSubmit').addEventListener('click', () => saveEditNote(false));
  // keepOpen = Ctrl+S: uložit a upravovat dál
  saveEditNote = async keepOpen => {
    if (!EDIT_ID) return;
    const editor  = document.getElementById('noteEditorEdit');
    const content = cleanEditorHtml(editor.innerHTML);
    const title   = document.getElementById('noteTitleInputEdit').value.trim();
    const colorSw = document.querySelector('#editColorPicker .color-swatch.selected');
    const color   = colorSw ? colorSw.dataset.color : '#fef9c3';
    if (editorIsEmpty(editor)) { toast('Poznámka nesmí být prázdná.'); return; }

    const btn = document.getElementById('editSubmit');
    if (btn.disabled) return;
    btn.disabled = true;

    try {
      if (EDIT_SESSION && EDIT_SESSION.id === EDIT_ID) {
        const fresh = sbSafeNote((await noteRef(EDIT_ID).get()).data() || {});
        const now = editSnapshotOf({ id: EDIT_ID, ...fresh }, EDIT_PAGE_ID), base = EDIT_SESSION.base;
        if (now.content !== sbSafeHtml(base.content) || now.title !== base.title) {
          const choice = await askEditConflict({ id: EDIT_ID, ...fresh }, EDIT_PAGE_ID, content, base);
          if (choice === 'back') { btn.disabled = false; return; }
          if (choice === 'merged') {   // sloučená verze je v editoru; další uložení už počítá s tou uloženou
            EDIT_SESSION.base = now;
            toast('Sloučená verze je v editoru — zkontroluj ji a ulož.');
            btn.disabled = false;
            return;
          }
          if (choice === 'copy') {
            const orig = NOTES_MAP.get(EDIT_ID) || {};
            await db.collection('rooms').doc(ROOM_ID).collection('notes').add({
              content, contentType: 'html', title: (title || orig.title || '').slice(0, 64) + ' (moje verze)', color,
              x: (orig.x || 0) + 40, y: (orig.y || 0) + 40,
              authorId: ME.uid, authorName: ME.displayName || ME.email,
              createdAt: firebase.firestore.FieldValue.serverTimestamp(), updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            });
            window.SBDraft?.saved();
            closeModal('editModal');
            toast('Tvoje verze je uložená jako nová poznámka vedle původní.');
            btn.disabled = false;
            return;
          }
        }
      }
      let savedTitle = title;
      if (EDIT_PAGE_ID) {
        // Editing one chapter of a guide — the note's own content is left alone.
        const note = NOTES_MAP.get(EDIT_ID);
        const pages = pagesOf(note).map(p =>
          p.id === EDIT_PAGE_ID ? { ...p, title: title || p.title, content } : p);
        savedTitle = pages.find(p => p.id === EDIT_PAGE_ID)?.title || '';
        await savePages(EDIT_ID, pages, { updatedBy: { uid: ME.uid, name: myEditName() } });
        if (GUIDE && GUIDE.noteId === EDIT_ID) { NOTES_MAP.get(EDIT_ID).pages = pages; renderGuide(); }
      } else {
        await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(EDIT_ID).update({
          content,
          contentType: 'html',
          title: title || null,
          color,
          updatedBy: { uid: ME.uid, name: myEditName() },
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      }
      window.SBDraft?.saved();
      if (keepOpen) {
        // další uložení porovnává s tím, co jsem právě uložil já — moje vlastní uložení není konflikt
        if (EDIT_SESSION && EDIT_SESSION.id === EDIT_ID) EDIT_SESSION.base = { content, title: savedTitle };
        toast('Uloženo ✓');
      } else closeModal('editModal');
    } catch (e) {
      toast('Chyba: ' + e.message);
    }
    btn.disabled = false;
  };
}

function openEdit(id, note) {
  EDIT_ID = id;
  EDIT_PAGE_ID = null;          // plain note edit, not a chapter
  document.getElementById('editModalTitle').textContent = 'Upravit poznámku';
  document.getElementById('noteTitleInputEdit').value = note.title || '';
  const editor = document.getElementById('noteEditorEdit');
  if (note.contentType === 'html') {
    editor.innerHTML = sbSafeHtml(note.content);
  } else {
    editor.textContent = note.content || '';
  }

  const presetSwatches = [...document.querySelectorAll('#editColorPicker .color-swatch:not(.color-swatch-custom)')];
  const matchedPreset  = presetSwatches.find(sw => sw.dataset.color === note.color);
  presetSwatches.forEach(sw => sw.classList.remove('selected'));

  const editColorCustom      = document.getElementById('editColorCustom');
  const editColorCustomInput = document.getElementById('editColorCustomInput');
  if (matchedPreset) {
    matchedPreset.classList.add('selected');
    editColorCustom.classList.remove('selected');
  } else {
    // Note's color doesn't match any preset (e.g. picked via the custom
    // swatch before) — reflect its actual color there instead of silently
    // falling back to the first preset.
    const noteColor = note.color || '#fef9c3';
    editColorCustomInput.value = noteColor;
    editColorCustom.dataset.color = noteColor;
    editColorCustom.style.background = noteColor;
    editColorCustom.classList.add('selected');
  }

  openModal('editModal');
  startEditSession(id, null);
  setTimeout(() => editor.focus(), 80);
}

// ── Note detail ───────────────────────────────────────────────
function openNoteDetail(el, note) {
  if (!note) return;
  // The id is what everything below hangs off; recover it from the card when
  // the caller handed us a bare doc.data().
  if (!note.id && el?.id?.startsWith('n-')) note = { ...note, id: el.id.slice(2) };
  if (!note.id) { toast('Poznámku se nepodařilo otevřít.'); return; }
  // Hledání přežije jen přechod mezi poznámkami v otevřeném detailu nebo
  // otevření z okna hledání — jinak by se lišta objevila u běžného kliknutí.
  if (FIND && !FIND.fresh && !document.getElementById('noteDetailModal').classList.contains('open')) FIND = null;
  if (FIND) FIND.fresh = false;
  const contentEl = document.getElementById('detailContent');
  let page = contentEl;

  if (pagesOf(note).length) {
    // A guide — chapters, breadcrumbs and the tree take over the body.
    SBFlow.close();
    GUIDE = { noteId: note.id, pageId: pagesOf(note)[0].id, history: [], opening: true };
    renderGuide();
    GUIDE.opening = false;
    document.getElementById('noteToc').hidden = true;   // návod má vlastní strom kapitol
  } else {
    GUIDE = null;
    document.getElementById('guideBar').style.display = 'none';
    document.getElementById('guideTree').style.display = 'none';
    page = SBFlow.open(contentEl, note);   // navazují-li další poznámky, má každá svou stránku
    fillDetail(page, note);
    if (page !== contentEl) SBFlow.list(note);
    SBSims.mount(page, note);
    buildNoteToc(page, contentEl);
  }
  detailMeta(note);
  paintCommentButtons();

  openModal('noteDetailModal');
  flowFreeImagesNarrow(page);   // až je okno otevřené (měří se výška textu)
  contentEl.scrollTop = 0;
  DETAIL_NOTE_ID = note.id;
  // Rozbalené komentáře zůstanou, jen když jejich poznámka patří k téhle
  if (COMMENTS_ID && COMMENTS_ID !== note.id && !SBFlow.lists(COMMENTS_ID)) showComments(null);
  SBFlow.place();
  SBFlow.more();
  refreshFind();
}

// Text poznámky i s názvem do otevřeného detailu
function fillDetail(el, note) {
  setNoteContent(el, note);
  if (note.title) {
    const h = document.createElement('h4');
    h.className = 'note-detail-title';
    h.textContent = note.title;
    putDetailTitle(el, h);
  } else if (el.classList.contains('note-page')) {
    // List má okraje: volné obrázky se měří od začátku textu, ne od kraje listu
    const doc = document.createElement('div');
    doc.className = 'note-doc';
    doc.append(...el.childNodes);
    el.append(doc);
  }
  layoutPics(el);
  // Vložený obrázek s pevnou mezí v px by z úzkého listu vyčníval. 360px patří obrázkům od AI agenta,
  // ty mají pravidla ve style.css
  if (el.classList.contains('note-page')) el.querySelectorAll('img').forEach(i => { if (!imgIsFree(i) && i.style.maxWidth !== '360px' && /^[\d.]+px$/.test(i.style.maxWidth)) i.style.maxWidth = `min(100%, ${i.style.maxWidth})`; });
}
// Bublina s počtem komentářů u názvu v seznamu, a když seznam není vidět, v hlavičce
function paintCommentButton(b) {
  if (!b.dataset.id) return;
  const { count, unread } = commentBadgeInfo(b.dataset.id);
  const text = count ? String(count) : '';
  if (b.dataset.n !== text) {
    b.dataset.n = text;
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' + text;
  }
  b.classList.toggle('some', count > 0);
  b.classList.toggle('unread', unread > 0);
  const open = b.dataset.id === COMMENTS_ID;
  b.classList.toggle('on', open);
  b.setAttribute('aria-expanded', open);
  b.title = count ? `Komentáře (${count})` : 'Napsat komentář';
  b.setAttribute('aria-label', b.title);
}
const paintCommentButtons = () => document.querySelectorAll('#noteDetailBox .note-cbtn').forEach(paintCommentButton);

// Hlavička detailu a tlačítko Upravit (návod má vlastní u kapitoly). Když na sebe poznámky navazují,
// patří k té, kterou člověk právě čte, a proto je v hlavičce i její název.
function detailMeta(note) {
  document.getElementById('noteDetailBox').style.setProperty('--note-accent', note.color || '#fef9c3');
  document.getElementById('detailAuthor').textContent = note.authorName || 'Anon';
  document.getElementById('detailTime').textContent   = fmtTs(note.updatedAt || note.createdAt);
  const name = note.title || noteToPlainText(note).slice(0, 60) || 'Bez názvu';
  document.getElementById('detailNow').textContent = name;
  document.getElementById('detailComments').dataset.id = note.id;
  const editBtn = document.getElementById('detailEditBtn');
  editBtn.hidden = !canEdit(NOTES_MAP.get(note.id) || note) || !!pagesOf(note).length;
  editBtn.dataset.id = note.id;
}

// Obsah dlouhé poznámky: nadpisy po straně s proklikem, od tří nadpisů výš
// (root = poznámka, contentEl = co se posouvá)
function buildNoteToc(root, contentEl) {
  const toc = document.getElementById('noteToc');
  const heads = [...root.querySelectorAll('h1, h2, h3')].filter(h => h.textContent.trim());
  contentEl.onscroll = null;
  toc.hidden = heads.length < 3;
  if (toc.hidden) { toc.innerHTML = ''; return; }
  const items = heads.map((h, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'note-toc-item' + (h.tagName === 'H3' ? ' sub' : '');
    b.textContent = h.textContent.trim();
    b.title = b.textContent;
    b.addEventListener('click', () => {
      const top = h.getBoundingClientRect().top - contentEl.getBoundingClientRect().top + contentEl.scrollTop - 8;
      contentEl.scrollTo({ top, behavior: 'smooth' });
    });
    return b;
  });
  toc.innerHTML = '<div class="note-toc-h">Obsah</div>';
  toc.append(...items);
  const mark = () => {
    const y = contentEl.getBoundingClientRect().top + 24;
    let cur = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= y) cur = i; });
    items.forEach((b, i) => b.classList.toggle('on', i === cur));
  };
  contentEl.onscroll = mark;
  mark();
}

// ── Comments on notes ─────────────────────────────────────────
// A discussion thread per note, live via a subcollection. Anyone in the room
// (viewers included) can comment without touching the note's content. Only
// the comment's author or the room owner can delete a comment.
let COMMENTS_UNSUB = null;
let DETAIL_NOTE_ID = null;
let COMMENTS_ID = null;                // poznámka, jejíž komentáře jsou rozbalené; jiné se z databáze nečtou
const COMMENT_DRAFTS = new Map();      // rozepsaný komentář patří ke své poznámce, i když člověk odjede na jinou

// Comment counts per note → 💬 badges on board cards and list rows, marked
// "unread" when there are more comments than the user last saw (seen counts
// live in LIST_PREFS.commentSeen). Counts load once per room open; opening a
// note refreshes its count live.
const COMMENT_COUNTS = new Map();
let _commentBackfillDone = false;

// The count is denormalised onto the note itself (`commentCount`), so it
// arrives with the notes snapshot we already pay for — no extra reads. It's
// kept accurate by increment()/decrement() when commenting and reconciled
// exactly whenever someone opens the thread.
//
// Notes created before 9.10 have no counter yet. Backfilling costs one read
// per note, so it only runs in small rooms and only once; bigger rooms just
// light their badges up as threads get opened.
const COMMENT_BACKFILL_MAX_NOTES = 25;

function syncCommentCountsFromNotes() {
  NOTES_MAP.forEach((n, id) => {
    if (typeof n.commentCount === 'number') COMMENT_COUNTS.set(id, n.commentCount);
  });
}

async function loadCommentCounts() {
  syncCommentCountsFromNotes();
  applyCommentBadges();
  if (_commentBackfillDone) return;
  _commentBackfillDone = true;

  const missing = [...NOTES_MAP.values()].filter(n => !isHeading(n) && typeof n.commentCount !== 'number');
  if (!missing.length || NOTES_MAP.size > COMMENT_BACKFILL_MAX_NOTES) return;
  await Promise.all(missing.map(async n => {
    try {
      const snap = await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(n.id).collection('comments').get();
      COMMENT_COUNTS.set(n.id, snap.size);
      if (snap.size) await setNoteCommentCount(n.id, snap.size);
    } catch (_) { /* rules not published yet → no badges, no harm */ }
  }));
  applyCommentBadges();
  if (VIEW_MODE === 'list') renderNotesListView();
}

// Write the authoritative count back onto the note. Any member may do this
// (the rules allow a commentCount-only update), so viewers keep it honest too.
async function setNoteCommentCount(noteId, count) {
  try { await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(noteId).update({ commentCount: count }); }
  catch (_) { /* not permitted / offline — badge just stays stale */ }
}

async function bumpNoteCommentCount(noteId, delta) {
  COMMENT_COUNTS.set(noteId, Math.max(0, (COMMENT_COUNTS.get(noteId) || 0) + delta));
  try {
    await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(noteId)
      .update({ commentCount: firebase.firestore.FieldValue.increment(delta) });
  } catch (_) {}
}

// Escape, then highlight @mentions. A mention of MY name (diacritics- and
// case-insensitive prefix of my display name / email local part) gets an
// extra "to me" emphasis.
function formatCommentText(text) {
  const myNames = [ME.displayName, (ME.email || '').split('@')[0]]
    .filter(Boolean)
    .flatMap(n => n.split(/\s+/))
    .map(searchNormalize);
  return esc(text).replace(/@([\p{L}\p{N}_.-]+)/gu, (m, name) => {
    const me = myNames.some(n => n && searchNormalize(name).startsWith(n));
    return `<span class="mention${me ? ' mention-me' : ''}">${m}</span>`;
  });
}

function commentBadgeInfo(noteId) {
  const count = COMMENT_COUNTS.get(noteId) || 0;
  const seen = (LIST_PREFS.commentSeen || {})[noteId] || 0;
  return { count, unread: Math.max(0, count - seen) };
}

// Decorate the BOARD note cards (list rows bake the badge in at render time).
function applyCommentBadges() {
  paintCommentButtons();
  NOTES_MAP.forEach((_, id) => {
    const el = document.getElementById('n-' + id);
    if (!el) return;
    const { count, unread } = commentBadgeInfo(id);
    let b = el.querySelector('.note-cbadge');
    if (!count) { b?.remove(); return; }
    if (!b) { b = document.createElement('div'); b.className = 'note-cbadge'; el.appendChild(b); }
    b.textContent = '💬 ' + count;
    b.classList.toggle('unread', unread > 0);
    b.title = unread ? `${unread} nových komentářů` : `${count} komentářů`;
  });
}

function setupComments() {
  const input = document.getElementById('commentInput');
  const send = document.getElementById('commentSendBtn');
  const submit = async () => {
    const text = input.value.trim(), id = COMMENTS_ID;
    if (!text || !id) return;
    send.disabled = true;
    try {
      await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(id)
        .collection('comments').add({
          text,
          authorId: ME.uid,
          authorName: ME.isAnonymous ? 'Host' : (ME.displayName || ME.email || 'Uživatel'),
          authorPhoto: ME.photoURL || null,
          at: firebase.firestore.FieldValue.serverTimestamp(),
        });
      bumpNoteCommentCount(id, 1);
      COMMENT_DRAFTS.delete(id);
      if (COMMENTS_ID === id) input.value = '';
    } catch (e) { toast('Chyba: ' + e.message); }
    send.disabled = false;
    input.focus();
  };
  send.addEventListener('click', submit);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });

  document.getElementById('noteDetailBox').addEventListener('click', e => {
    const b = e.target.closest('.note-cbtn');
    if (b) showComments(COMMENTS_ID === b.dataset.id && SBFlow.commentsShown() ? null : b.dataset.id);
    else if (e.target.closest('.comments-back, .comments-x')) showComments(null);
  });
}

// Rozbalí komentáře jedné poznámky, null je zavře. Rozepsaný text zůstává u své poznámky.
function showComments(id) {
  const input = document.getElementById('commentInput'), listEl = document.getElementById('commentsList');
  if (id !== COMMENTS_ID) {
    if (COMMENTS_UNSUB) { COMMENTS_UNSUB(); COMMENTS_UNSUB = null; }
    if (COMMENTS_ID) { if (input.value.trim()) COMMENT_DRAFTS.set(COMMENTS_ID, input.value); else COMMENT_DRAFTS.delete(COMMENTS_ID); }
    COMMENTS_ID = id;
    if (id) {
      const note = NOTES_MAP.get(id);
      input.value = COMMENT_DRAFTS.get(id) || '';
      document.getElementById('commentsOf').textContent = 'Komentáře · ' + (note?.title || (note && noteToPlainText(note).slice(0, 60)) || 'Bez názvu');
      listEl.innerHTML = '<div class="comments-empty">Načítám…</div>';
      COMMENTS_UNSUB = db.collection('rooms').doc(ROOM_ID).collection('notes').doc(id)
        .collection('comments').orderBy('at', 'asc')
        .onSnapshot(snap => renderComments(snap.docs),
          () => { listEl.innerHTML = '<div class="comments-empty">Komentáře se nepodařilo načíst.</div>'; });
    }
  }
  SBFlow.placeComments(true);
  paintCommentButtons();
}

function renderComments(docs) {
  const listEl = document.getElementById('commentsList');
  if (!listEl) return;
  if (!docs.length) {
    listEl.innerHTML = '<div class="comments-empty">Zatím žádné komentáře. Buď první!</div>';
    reconcileCommentCount(0);                 // smazaný poslední komentář → odznak pryč
    return;
  }
  listEl.innerHTML = docs.map(d => {
    const c = d.data();
    const canDel = c.authorId === ME.uid || MY_ROLE === 'owner';
    const when = c.at?.toDate ? c.at.toDate().toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="comment-row">
      <div class="comment-av">${c.authorPhoto ? `<img src="${esc(c.authorPhoto)}" alt="">` : esc(initial(c.authorName || '?'))}</div>
      <div class="comment-body">
        <div class="comment-meta"><strong>${esc(c.authorName || 'Anon')}</strong><span>${esc(when)}</span></div>
        <div class="comment-text">${formatCommentText(c.text || '')}</div>
      </div>
      ${canDel ? `<button class="comment-del" data-cid="${esc(d.id)}" title="Smazat">✕</button>` : ''}
    </div>`;
  }).join('');
  listEl.querySelectorAll('.comment-del').forEach(b => b.addEventListener('click', async () => {
    if (!COMMENTS_ID) return;
    try { await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(COMMENTS_ID).collection('comments').doc(b.dataset.cid).delete(); }
    catch (e) { toast('Chyba: ' + e.message); }
  }));
  listEl.scrollTop = listEl.scrollHeight;

  reconcileCommentCount(docs.length);
}

// Viewing the thread marks it read, and is our chance to reconcile the
// denormalised counter against the real number of comments.
function reconcileCommentCount(n) {
  if (!COMMENTS_ID) return;
  const nid = COMMENTS_ID;
  COMMENT_COUNTS.set(nid, n);
  if (NOTES_MAP.get(nid)?.commentCount !== n) setNoteCommentCount(nid, n);
  LIST_PREFS.commentSeen = LIST_PREFS.commentSeen || {};
  if (LIST_PREFS.commentSeen[nid] !== n) {
    LIST_PREFS.commentSeen[nid] = n;
    persistListPrefs();
  }
  applyCommentBadges();
  if (VIEW_MODE === 'list') renderNotesListView();
}

// ── Export (document with functional flash cards) ─────────────
let LB_SCALE = 1;
let LB_X = 0, LB_Y = 0;
let LB_DRAGGING = false, LB_DRAG_MOVED = false;
let LB_OX = 0, LB_OY = 0; // drag origin

function applyLbTransform(img) {
  img.style.transform = `translate(${LB_X}px, ${LB_Y}px) scale(${LB_SCALE})`;
}

function updateLbCursor(img) {
  img.style.cursor = LB_DRAGGING ? 'grabbing' : (LB_SCALE > 1 ? 'grab' : 'default');
}

// CSS fits the picture into 92vw/90vh, so scale 1 is the SHRUNK size, not the
// picture's own pixels. That is why a screenshot stayed unreadable however
// much you zoomed by feel — this converts between the two so "100 %" really
// means one image pixel per screen pixel.
function lbFitScale(img) {
  if (!img.naturalWidth) return 1;
  const r = img.getBoundingClientRect();
  const shown = r.width / (LB_SCALE || 1);          // width at scale 1
  return shown / img.naturalWidth;                  // <1 when the image was shrunk
}

function lbShowPercent(img) {
  const el = document.getElementById('lbVal');
  if (el) el.textContent = Math.round(LB_SCALE * lbFitScale(img) * 100) + ' %';
}

// z = a real-pixel ratio (1 = 100 %), or 'fit'
function lbZoom(z) {
  const img = document.getElementById('lightboxImg');
  const fit = lbFitScale(img);
  LB_SCALE = z === 'fit' ? 1 : Math.min(8, Math.max(0.1, z / (fit || 1)));
  if (z === 'fit') { LB_X = 0; LB_Y = 0; }
  applyLbTransform(img);
  updateLbCursor(img);
  lbShowPercent(img);
}

function openLightbox(src) {
  LB_SCALE = 1; LB_X = 0; LB_Y = 0;
  const img = document.getElementById('lightboxImg');
  img.style.transform = '';
  img.style.cursor = 'default';
  const open = document.getElementById('lbOpen');
  if (open) open.href = src;
  img.src = src;
  document.getElementById('lightbox').classList.add('open');
  if (img.complete && img.naturalWidth) lbShowPercent(img);
}

function setupLightbox() {
  const lb  = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');

  function closeLb() {
    lb.classList.remove('open');
    LB_SCALE = 1; LB_X = 0; LB_Y = 0;
    img.style.transform = '';
  }

  // Background click closes (unless it was a drag)
  lb.addEventListener('click', e => {
    if (LB_DRAG_MOVED) { LB_DRAG_MOVED = false; return; }
    if (e.target !== img) closeLb();
  });
  document.getElementById('lightboxClose').addEventListener('click', closeLb);
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === '+' || e.key === '=') lbZoom(LB_SCALE * lbFitScale(img) * 1.25);
    else if (e.key === '-') lbZoom(LB_SCALE * lbFitScale(img) / 1.25);
    else if (e.key === '0') lbZoom('fit');
    else if (e.key === '1') lbZoom(1);
  });

  img.addEventListener('load', () => lbShowPercent(img));
  document.getElementById('lbIn') .addEventListener('click', e => { e.stopPropagation(); lbZoom(LB_SCALE * lbFitScale(img) * 1.25); });
  document.getElementById('lbOut').addEventListener('click', e => { e.stopPropagation(); lbZoom(LB_SCALE * lbFitScale(img) / 1.25); });
  document.getElementById('lbFit').addEventListener('click', e => { e.stopPropagation(); lbZoom('fit'); });
  document.getElementById('lb1')  .addEventListener('click', e => { e.stopPropagation(); lbZoom(1); });
  document.getElementById('lbOpen').addEventListener('click', e => e.stopPropagation());

  // Wheel zoom (centred on image)
  lb.addEventListener('wheel', e => {
    if (!lb.classList.contains('open')) return;
    e.preventDefault();
    LB_SCALE *= e.deltaY < 0 ? 1.12 : 0.9;
    LB_SCALE = Math.min(8, Math.max(0.25, LB_SCALE));
    applyLbTransform(img);
    updateLbCursor(img);
    lbShowPercent(img);
  }, { passive: false });

  // Pan drag
  img.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    LB_DRAGGING = true;
    LB_DRAG_MOVED = false;
    LB_OX = e.clientX - LB_X;
    LB_OY = e.clientY - LB_Y;
    updateLbCursor(img);
  });

  document.addEventListener('mousemove', e => {
    if (!LB_DRAGGING) return;
    LB_DRAG_MOVED = true;
    LB_X = e.clientX - LB_OX;
    LB_Y = e.clientY - LB_OY;
    applyLbTransform(img);
  });

  document.addEventListener('mouseup', () => {
    if (!LB_DRAGGING) return;
    LB_DRAGGING = false;
    updateLbCursor(img);
  });
}

// ── Delete note ───────────────────────────────────────────────
// Undo/redo for note deletion. A deletion is reversible: we snapshot the note
// doc, its connections, and which folders it was filed in, then can recreate
// all of it (same ids). Stacks are in-memory per session; the restore itself
// writes to Firestore so everyone sees it.
const NOTE_UNDO = []; // records of deleted notes (newest last)
const NOTE_REDO = []; // note ids that were undone and can be re-deleted

async function deleteNote(id) {
  if (!await sbConfirm('Opravdu chceš smazat tuto poznámku?', { ok: 'Smazat', danger: true })) return;
  await doDeleteNote(id, false);
}

async function doDeleteNote(id, fromRedo, quiet) {
  const note = NOTES_MAP.get(id);
  if (!note) return;
  const label = note.title || noteToPlainText(note).slice(0, 40) || 'poznámku';
  const roomRef = db.collection('rooms').doc(ROOM_ID);
  try {
    // Snapshot everything the delete touches, so it can be rebuilt.
    const [s1, s2] = await Promise.all([
      roomRef.collection('connections').where('fromId', '==', id).get(),
      roomRef.collection('connections').where('toId', '==', id).get(),
    ]);
    const conns = [...s1.docs, ...s2.docs].map(d => ({ id: d.id, data: d.data() }));
    const folderIds = [];
    FOLDERS_MAP.forEach(f => { if ((f.noteIds || []).includes(id)) folderIds.push(f.id); });
    const { id: _omit, ...noteData } = note;
    const record = { id, noteData, conns, folderIds, label };

    const batch = db.batch();
    batch.delete(roomRef.collection('notes').doc(id));
    conns.forEach(c => batch.delete(roomRef.collection('connections').doc(c.id)));
    folderIds.forEach(fid => batch.update(roomRef.collection('folders').doc(fid),
      { noteIds: firebase.firestore.FieldValue.arrayRemove(id) }));
    await batch.commit();

    NOTE_UNDO.push(record);
    if (!fromRedo) NOTE_REDO.length = 0; // a fresh delete invalidates redo
    logActivity('note', `smazal poznámku „${label}"`);
    if (!fromRedo && !quiet) toastAction('Poznámka smazána.', '↶ Vrátit', undoNoteDelete);
  } catch (e) {
    toast('Chyba: ' + e.message);
  }
}

async function undoNoteDelete(quiet) {
  const rec = NOTE_UNDO.pop();
  if (!rec) { toast('Není co vrátit.'); return; }
  const roomRef = db.collection('rooms').doc(ROOM_ID);
  try {
    const batch = db.batch();
    batch.set(roomRef.collection('notes').doc(rec.id), rec.noteData);
    rec.conns.forEach(c => batch.set(roomRef.collection('connections').doc(c.id), c.data));
    rec.folderIds.forEach(fid => {
      if (FOLDERS_MAP.has(fid)) batch.update(roomRef.collection('folders').doc(fid),
        { noteIds: firebase.firestore.FieldValue.arrayUnion(rec.id) });
    });
    await batch.commit();
    NOTE_REDO.push(rec.id);
    logActivity('note', `obnovil poznámku „${rec.label}"`);
    if (quiet !== true) toast('Poznámka obnovena.');
  } catch (e) { toast('Chyba: ' + e.message); NOTE_UNDO.push(rec); }
}

async function redoNoteDelete() {
  const id = NOTE_REDO.pop();
  if (!id) { toast('Není co zopakovat.'); return; }
  await doDeleteNote(id, true);
  toast('Poznámka opět smazána.');
}

// ── Connections ───────────────────────────────────────────────

// ── 11. Lišta formátování na úzkém displeji ───────────────────
// Skupiny tlačítek se nevejdou a lišta se posouvá do strany. Zeslabený okraj ukazuje, že tam něco ještě je.
function rtbHint(p) {
  p.classList.toggle('more-r', p.scrollLeft + p.clientWidth < p.scrollWidth - 4);
  p.classList.toggle('more-l', p.scrollLeft > 4);
}
document.addEventListener('scroll', e => { if (e.target.classList?.contains('rtb-panel')) rtbHint(e.target); }, true);
if (window.ResizeObserver) {
  const ro = new ResizeObserver(es => es.forEach(en => rtbHint(en.target)));
  document.querySelectorAll('.rtb-panel').forEach(p => ro.observe(p));
}
