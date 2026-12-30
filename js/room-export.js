// ═══ room-export.js — „Ultimátní" offline studijní stránka
// Jeden soubor, který funguje bez internetu: poznámky ve stromu složek,
// vykreslené tabule, kartičky se čtyřmi režimy učení, zkouškový režim
// a statistiky s opakováním (Leitner) uloženými v prohlížeči.
//
// POZOR: vložený <script> v buildExportHtml nesmí obsahovat zpětný apostrof
// ani ${} — žije uvnitř vnějšího template literálu.

function exportNoteTitle(n) { return n.title || noteToPlainText(n).slice(0, 60) || '(bez názvu)'; }
function exportNoteConns(noteId) {
  const names = [];
  CONNS_MAP.forEach(c => {
    let other = null;
    if (c.fromId === noteId) other = NOTES_MAP.get(c.toId);
    else if (c.toId === noteId) other = NOTES_MAP.get(c.fromId);
    if (other) names.push(exportNoteTitle(other));
  });
  return names;
}


// ── Export scope: everything, the current selection, or a hand-picked set ──
// EXPORT_ONLY is set when the export is opened from a note's context menu or
// from the multi-select bar; otherwise the dropdown decides.
let EXPORT_ONLY = null;

function exportScopeSet() {
  const scope = document.getElementById('exportScope')?.value || 'all';
  if (scope === 'all') return null;
  if (scope === 'selected') return new Set(EXPORT_ONLY || SELECTED);
  return new Set([...document.querySelectorAll('.export-pick:checked')].map(c => c.dataset.id));
}

function renderExportPicker(preselect) {
  const list = document.getElementById('exportPickList');
  if (!list) return;
  const pre = preselect instanceof Set ? preselect : null;
  const folderOf = id => {
    const f = [...FOLDERS_MAP.values()].find(x => (x.noteIds || []).includes(id));
    return f ? f.name : '';
  };
  const notes = [...NOTES_MAP.values()].filter(n => !isHeading(n))
    .sort((a, b) => noteRecency(b) - noteRecency(a));
  list.innerHTML = notes.map(n => `
    <label class="ai-note-row">
      <input type="checkbox" class="export-pick" data-id="${esc(n.id)}"${pre && pre.has(n.id) ? ' checked' : ''}>
      <span>${esc(n.title || noteToPlainText(n).slice(0, 70) || '(bez názvu)')}${
        folderOf(n.id) ? ` <i style="color:var(--text-muted);">· ${esc(folderOf(n.id))}</i>` : ''}</span>
    </label>`).join('') || '<div style="color:var(--text-muted);font-size:0.82rem;padding:8px;">Žádné poznámky.</div>';
  list.querySelectorAll('.export-pick').forEach(c => c.addEventListener('change', updateExportPickCount));
  const search = document.getElementById('exportPickSearch');
  if (search) search.value = '';
  updateExportPickCount();
}

function filterExportPicks(q) {
  const nq = searchNormalize(q.trim());
  document.querySelectorAll('#exportPickList .ai-note-row').forEach(row => {
    const note = NOTES_MAP.get(row.querySelector('.export-pick').dataset.id);
    const text = row.textContent + ' ' + (note ? noteToPlainText(note) : '');
    row.hidden = !!nq && !searchNormalize(text).includes(nq);
  });
}

function updateExportPickCount() {
  const n = document.querySelectorAll('.export-pick:checked').length;
  const el = document.getElementById('exportPickCount');
  if (el) el.textContent = n ? `vybráno ${n}` : 'nic nevybráno';
}

function applyExportScopeUi() {
  const scope = document.getElementById('exportScope');
  const wrap  = document.getElementById('exportPickWrap');
  if (!scope || !wrap) return;
  wrap.style.display = scope.value === 'pick' ? 'block' : 'none';
  const hint = document.getElementById('exportHint');
  if (scope.value === 'selected') {
    const n = (EXPORT_ONLY || SELECTED).size;
    hint.textContent = n
      ? (n === 1 ? 'Vyexportuje se 1 poznámka.' : `Vyexportují se ${n} ${n < 5 ? 'poznámky' : 'poznámek'}.`)
      : 'Nemáš nic vybrané.';
  } else hint.textContent = '';
}

// Export vybraných poznámek = jen poznámky; kartičky a tabule z celé místnosti se dají zapnout ručně
function exportScopeDefaults() {
  const all = document.getElementById('exportScope')?.value === 'all';
  ['exportCards', 'exportBoards'].forEach(id => { const c = document.getElementById(id); if (c) c.checked = all; });
}

// Opened from the ⬇️ Export button — whole room unless something is selected.
function openExportModal(only) {
  EXPORT_ONLY = only instanceof Set ? new Set(only) : null;
  const scope = document.getElementById('exportScope');
  const hasSel = (EXPORT_ONLY || SELECTED).size > 0;
  if (scope) scope.value = EXPORT_ONLY ? 'selected' : (hasSel ? 'selected' : 'all');
  renderExportPicker(EXPORT_ONLY || SELECTED);
  applyExportScopeUi();
  exportScopeDefaults();
  document.getElementById('exportHint').textContent =
    EXPORT_ONLY && EXPORT_ONLY.size === 1 ? 'Vyexportuje se jen tato poznámka.' : document.getElementById('exportHint').textContent;
  openModal('exportModal');
}

function setupExport() {
  document.getElementById('exportBtn').addEventListener('click', () => {
    document.getElementById('exportHint').textContent = '';
    openExportModal(null);
  });
  document.getElementById('exportRunBtn').addEventListener('click', runExport);
  document.getElementById('exportDriveBtn')?.addEventListener('click', runExportToDrive);
  document.getElementById('exportScope')?.addEventListener('change', () => {
    exportScopeDefaults();
    EXPORT_ONLY = null;                 // the dropdown takes over from here
    applyExportScopeUi();
  });
  // Hledání ve výběru: vybrat a zrušit se týká jen toho, co je právě vidět
  const shownPicks = () => [...document.querySelectorAll('.ai-note-row:not([hidden]) .export-pick')];
  document.getElementById('exportPickAll')?.addEventListener('click', () => {
    shownPicks().forEach(c => { c.checked = true; });
    updateExportPickCount();
  });
  document.getElementById('exportPickNone')?.addEventListener('click', () => {
    shownPicks().forEach(c => { c.checked = false; });
    updateExportPickCount();
  });
  document.getElementById('exportPickSearch')?.addEventListener('input', e => filterExportPicks(e.target.value));
}

// ── Embedding images ──────────────────────────────────────────
// A page is only really offline once its pictures travel with it. imgBB
// serves without CORS headers, so a direct fetch fails; images.weserv.nl is
// a public image proxy that does send them, and is used as the fallback.
// If both fail the original URL stays, so the export never breaks — it just
// needs a connection for that one picture.
const IMG_CACHE = new Map();

async function toDataUri(url) {
  if (!url || url.startsWith('data:')) return url;
  if (IMG_CACHE.has(url)) return IMG_CACHE.get(url);
  const proxied = 'https://images.weserv.nl/?url=' + encodeURIComponent(url.replace(/^https?:\/\//, ''));
  for (const candidate of [url, proxied]) {
    try {
      const res = await fetch(candidate);
      if (!res.ok) continue;
      const blob = await res.blob();
      if (!blob.type.startsWith('image/')) continue;
      const data = await new Promise((ok, no) => {
        const fr = new FileReader();
        fr.onload = () => ok(fr.result);
        fr.onerror = no;
        fr.readAsDataURL(blob);
      });
      IMG_CACHE.set(url, data);
      return data;
    } catch (_) { /* try the next candidate */ }
  }
  IMG_CACHE.set(url, url);
  return url;
}

// Rewrite every <img src> in a note's HTML to an embedded copy.
async function inlineNoteImages(html, onProgress) {
  if (!html || !html.includes('<img')) return html;
  const box = document.createElement('div');
  box.innerHTML = html;
  const imgs = [...box.querySelectorAll('img')];
  for (const img of imgs) {
    const src = img.getAttribute('src');
    if (src) img.setAttribute('src', await toDataUri(src));
    if (onProgress) onProgress();
  }
  return box.innerHTML;
}

// ── Whiteboards ───────────────────────────────────────────────
// Strokes are replayed onto an offscreen canvas with the SAME drawing code
// the board uses, then flattened to a PNG. Text boxes stay real HTML in the
// export, so they remain selectable and searchable.
async function renderWhiteboardExport(wb, onProgress) {
  const w = Math.max(1, Math.round(wb.w || 460));
  const h = Math.max(1, Math.round(wb.h || 320));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // Pictures sit behind the strokes on the board — same order here.
  const images = [];
  for (const im of (wb.images || [])) {
    const data = await toDataUri(im.url);
    images.push({ ...im, url: data });
    if (onProgress) onProgress();
  }
  for (const im of images) {
    try {
      const el = await new Promise((ok, no) => {
        const i = new Image();
        i.onload = () => ok(i); i.onerror = no;
        i.src = im.url;
      });
      // Otočení, zrcadlení a průhlednost stejně jako na tabuli
      const rot = im.rot || 0, side = rot % 180 !== 0;
      const dw = side ? im.h : im.w, dh = side ? im.w : im.h;
      ctx.save();
      ctx.globalAlpha = im.op ?? 1;
      ctx.translate(im.x + im.w / 2, im.y + im.h / 2);
      ctx.rotate(rot * Math.PI / 180);
      if (im.flip) ctx.scale(-1, 1);
      ctx.drawImage(el, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } catch (_) { /* unreachable picture — skip it */ }
  }
  (wb.strokes || []).forEach(s => { try { drawOneStroke(ctx, s); } catch (_) {} });

  let png = '';
  try { png = canvas.toDataURL('image/png'); } catch (_) { png = ''; }
  return {
    id: wb.id, x: wb.x || 0, y: wb.y || 0, w, h,
    png,
    texts: (wb.texts || []).map(t => ({ x: t.x, y: t.y, w: t.w, h: t.h, txt: t.txt || '', fs: t.fs || 18, c: t.c || '#111827' })),
    author: wb.authorName || '',
  };
}

// ── Gather everything ─────────────────────────────────────────
// Flatten the folder TREE into an ordered list of sections carrying their
// depth, so the export can render real nesting. Depth-first, siblings sorted
// by name, so a parent always precedes its children.
// Image hotspots become plain positioned anchors in the export, so several
// clickable areas on one picture keep working with no JavaScript at all.
function hotspotsToHtml(html, noteId) {
  if (!html || !html.includes('data-spots')) return html;
  const box = document.createElement('div');
  box.innerHTML = html;
  box.querySelectorAll('img[data-spots]').forEach(img => {
    let spots = [];
    try { spots = JSON.parse(img.getAttribute('data-spots')) || []; } catch (_) {}
    img.removeAttribute('data-spots');
    if (!spots.length) return;
    const wrap = document.createElement('span');
    wrap.className = 'hs-wrap';
    img.replaceWith(wrap);
    wrap.appendChild(img);
    spots.forEach(sp => {
      const a = document.createElement('a');
      // Nepropojena zona na nic nevede — nedelej z ni odkaz, at nekliknes
      // do prazdna (v aplikaci se chova stejne).
      a.className = 'hs-area' + (sp.page ? '' : ' unlinked');
      a.setAttribute('href', '#');
      // data-goto je to, na co reaguje ctecka navodu v exportu; puvodni
      // kotva #pg-… uz neexistuje, kapitoly se prepinaji skriptem.
      if (sp.page) a.setAttribute('data-goto', noteId + '|' + sp.page);
      a.setAttribute('style', `left:${sp.x}%;top:${sp.y}%;width:${sp.w}%;height:${sp.h}%;`);
      a.setAttribute('title', sp.label || 'Oblast');
      wrap.appendChild(a);
    });
  });
  return box.innerHTML;
}

function buildFolderSections() {
  const byParent = new Map();
  FOLDERS_MAP.forEach(f => {
    const p = (f.parentId && FOLDERS_MAP.has(f.parentId)) ? f.parentId : null;
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(f);
  });
  byParent.forEach(arr => arr.sort((a, b) => nameCmp(a.name, b.name)));

  const sections = [];
  const seen = new Set();               // guards a malformed parent cycle
  const walk = (parentId, depth) => {
    (byParent.get(parentId) || []).forEach(f => {
      if (seen.has(f.id)) return;
      seen.add(f.id);
      const notes = (f.noteIds || []).map(id => NOTES_MAP.get(id)).filter(n => n && !isHeading(n));
      const before = sections.length;
      sections.push({ id: f.id, title: f.name || 'Složka', color: f.color || '#6366f1', depth, notes });
      walk(f.id, depth + 1);
      // A branch with no notes anywhere beneath it isn't worth a heading.
      if (!notes.length && sections.length === before + 1) sections.pop();
    });
  };
  walk(null, 0);
  return sections;
}

async function gatherExportData(opts, onStep) {
  const step = onStep || (() => {});
  const only = opts.only instanceof Set ? opts.only : null;   // null = the whole room
  const filedIds = new Set();
  FOLDERS_MAP.forEach(f => (f.noteIds || []).forEach(id => filedIds.add(id)));
  let sections = buildFolderSections();
  // Nadpisy jsou popisky plochy, ne poznámky — do dokumentové části nepatří
  // (na ploše se vykreslí zvlášť, jako nadpis).
  const unfiled = [...NOTES_MAP.values()].filter(n => !filedIds.has(n.id) && !isHeading(n))
    .sort((a, b) => noteRecency(b) - noteRecency(a));
  if (unfiled.length) sections.push({ id: '_unfiled', title: 'Nezařazené poznámky', color: '#94a3b8', depth: 0, notes: unfiled });

  // Exporting a selection: keep the folder structure, drop everything that
  // wasn't picked, then drop the folders left with nothing under them.
  if (only) {
    sections = sections.map(sec => ({ ...sec, notes: sec.notes.filter(n => only.has(n.id)) }));
    for (let i = sections.length - 1; i >= 0; i--) {
      const hasDeeper = sections.slice(i + 1)
        .some(s => s.depth > sections[i].depth && s.notes.length);
      if (!sections[i].notes.length && !hasDeeper) sections.splice(i, 1);
    }
  }

  // Bake every picture into the file (notes first, whiteboards below).
  if (opts.embed) {
    for (const sec of sections) {
      sec.notes = await Promise.all(sec.notes.map(async n => (
        n.contentType === 'html' ? { ...n, content: await inlineNoteImages(n.content, step) } : n
      )));
      step();
    }
  }

  // Whiteboards — flattened to a picture plus their (still searchable) text.
  let whiteboards = [];
  if (opts.boards) {
    for (const wb of WHITEBOARDS_MAP.values()) {
      try { whiteboards.push(await renderWhiteboardExport(wb, step)); } catch (_) {}
      step();
    }
    whiteboards.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  }

  // Comments (optional; one read per note in parallel).
  const commentsByNote = {};
  if (opts.comments) {
    await Promise.all([...NOTES_MAP.values()].map(async n => {
      try {
        const snap = await db.collection('rooms').doc(ROOM_ID).collection('notes').doc(n.id).collection('comments').orderBy('at', 'asc').get();
        if (!snap.empty) commentsByNote[n.id] = snap.docs.map(d => d.data());
      } catch (_) {}
    }));
    step();
  }

  // Room flash-card decks + their cards.
  let decks = [];
  if (opts.cards) {
    try {
      const deckSnap = await db.collection('decks').where('roomId', '==', ROOM_ID).get();
      decks = (await Promise.all(deckSnap.docs.map(async d => {
        const cardsSnap = await db.collection('decks').doc(d.id).collection('cards').get();
        return {
          id: d.id,
          name: sbDeckLabel(d.data()),
          color: d.data().color || '#6366f1',
          cards: cardsSnap.docs.map(c => ({ id: c.id, ...c.data() })).filter(c => c.front || c.back)
            .map(c => ({
              id: c.id,
              front: c.front || '', back: c.back || '',
              corrects: c.corrects || [],
              distractors: c.distractors || [],
              frontLang: c.frontLang || null, codeLang: c.codeLang || null,
            })),
        };
      }))).filter(dk => dk.cards.length).sort((a, b) => sbNameCmp(a.name, b.name));
      step();
    } catch (_) {}
  }
  // Rozmisteni po nastence, aby si export mohl nakreslit i pohled "Nastenka"
  // (ne jen dokument pod sebou). Bere se ze STEJNE mnoziny poznamek, jaka
  // prosla filtrem vyberu — jinak by se na plose objevilo, co uzivatel
  // z exportu vyradil.
  const picked = new Set();
  sections.forEach(sec => sec.notes.forEach(n => picked.add(n.id)));
  const contentById = new Map();
  sections.forEach(sec => sec.notes.forEach(n => contentById.set(n.id, n)));

  const boardNotes = [];
  NOTES_MAP.forEach(n => {
    const inc = only ? only.has(n.id) : true;
    if (!inc) return;
    if (isHeading(n)) {
      boardNotes.push({ id: n.id, kind: 'heading', title: n.title || '',
        x: n.x || 0, y: n.y || 0, hsize: n.hsize || 44, hcolor: n.hcolor || '' });
      return;
    }
    if (!picked.has(n.id)) return;      // nezarazena/odfiltrovana poznamka
    const full = contentById.get(n.id) || n;
    boardNotes.push({
      id: n.id, kind: 'note',
      title: exportNoteTitle(full),
      color: n.color || '#fef9c3',
      x: n.x || 0, y: n.y || 0,
      chapters: pagesOf(n).length,
      author: n.authorName || '',
    });
  });

  const boardConns = [];
  CONNS_MAP.forEach(c => {
    if (!opts.conns) return;
    if (!picked.has(c.fromId) || !picked.has(c.toId)) return;
    boardConns.push({ from: c.fromId, to: c.toId, color: c.color || '#c0392b', label: c.name || '' });
  });

  const boardBoards = whiteboards.map(wb => ({
    id: wb.id, x: wb.x || 0, y: wb.y || 0, w: wb.w, h: wb.h,
  }));

  return { sections, commentsByNote, decks, whiteboards,
           board: { notes: boardNotes, conns: boardConns, boards: boardBoards } };
}

// Sestaveni exportu je spolecne pro stazeni i pro odeslani na Disk — at se
// ty dve cesty nemuzou rozejit.
async function buildExport(hint) {
  const only = exportScopeSet();
  const opts = {
    conns:    document.getElementById('exportConns').checked,
    comments: document.getElementById('exportComments').checked,
    cards:    document.getElementById('exportCards').checked,
    boards:   (document.getElementById('exportBoards') || {}).checked !== false,
    embed:    (document.getElementById('exportEmbed')  || {}).checked !== false,
    only,
  };
  if (only && !only.size) throw new Error('Nevybral jsi žádnou poznámku.');
  let done = 0;
  const step = () => { done++; if (hint) hint.textContent = 'Připravuji… (' + done + ' hotovo)'; };
  if (hint) hint.textContent = 'Připravuji…';
  const data = await gatherExportData(opts, step);
  if (hint) hint.textContent = 'Sestavuji stránku…';
  const html = buildExportHtml(data, opts);
  // One note → name the file after it; a selection → say how many.
  let base = ROOM.name || 'mistnost';
  if (only && only.size === 1) base = exportNoteTitle(NOTES_MAP.get([...only][0]) || {});
  else if (only) base = (ROOM.name || 'vyber') + '_' + only.size + '_poznamek';
  const safe = base.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 60) || 'export';
  return { filename: safe + '.html', html };
}

async function runExport() {
  const btn  = document.getElementById('exportRunBtn');
  const hint = document.getElementById('exportHint');
  btn.disabled = true;
  try {
    const { filename, html } = await buildExport(hint);
    downloadFile(filename, html, 'text/html;charset=utf-8');
    hint.textContent = 'Hotovo ✓ (' + Math.round(html.length / 1024) + ' kB)';
    setTimeout(() => closeModal('exportModal'), 1400);
  } catch (e) { hint.textContent = 'Chyba: ' + e.message; }
  btn.disabled = false;
}

// Tentyz export rovnou do složky StudyBoard na Google Disku.
async function runExportToDrive() {
  const btn  = document.getElementById('exportDriveBtn');
  const hint = document.getElementById('exportHint');
  if (!driveConfigured()) { hint.textContent = driveSetupHint(); return; }
  btn.disabled = true;
  try {
    const { filename, html } = await buildExport(hint);
    hint.textContent = driveSignedIn() ? 'Nahrávám na Disk…' : 'Přihlas se k Disku v okně Googlu…';
    const file = await driveUpload(filename, html, 'text/html;charset=utf-8');
    hint.innerHTML = 'Uloženo na Disk ✓ — ' + esc(DRIVE_FOLDER_NAME) + '/' + esc(file.name || filename) +
      (file.webViewLink ? ' · <a href="' + esc(file.webViewLink) + '" target="_blank" rel="noopener">otevřít</a>' : '');
  } catch (e) { hint.textContent = 'Disk: ' + e.message; }
  btn.disabled = false;
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// ── The page itself ───────────────────────────────────────────
// Self-contained study tool: notes in a folder tree, whiteboards, four study
// modes over the flash cards, an exam that mixes every deck, and progress
// (Leitner boxes + accuracy + streak) kept in the browser's localStorage.
function buildExportHtml(data, opts) {
  const noteCount  = data.sections.reduce((s, sec) => s + sec.notes.length, 0);
  const cardCount  = data.decks.reduce((s, dk) => s + dk.cards.length, 0);
  const study = cardCount > 0;   // bez kartiček nedávají smysl statistiky, zkouška ani „naučené“
  const boardCount = data.whiteboards.length;
  const when = new Date().toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' });
  const roomName = ROOM.name || 'Místnost';

  const tocHtml =
    data.sections.map((sec, si) =>
      `<a href="#sec-${si}" class="toc-d${Math.min(sec.depth, 4)}" style="--fc:${esc(sec.color || '#6366f1')}">${esc(sec.title)} <span>${sec.notes.length || ''}</span></a>`).join('') +
    (boardCount ? `<div class="toc-sep"></div><a href="#boards" style="--fc:#f59e0b">Tabule <span>${boardCount}</span></a>` : '') +
    (data.decks.length ? `<div class="toc-sep"></div>` + data.decks.map((dk, di) => `<a href="#deck-${di}" style="--fc:${esc(dk.color || '#6366f1')}">${esc(dk.name)} <span>${dk.cards.length}</span></a>`).join('') : '');

  const notesHtml = data.sections.map((sec, si) => `
    <section class="folder" id="sec-${si}" data-depth="${sec.depth}" style="--d:${sec.depth};--fc:${esc(sec.color || '#6366f1')}">
      <h2 class="fh" onclick="toggleFolder(this)"><span class="tw">▾</span><span class="fdot"></span>${esc(sec.title)}<span class="fcount">${sec.notes.length || ''}</span></h2>
      <div class="fbody">
      ${sec.notes.map(n => {
        const title = esc(n.title || exportNoteTitle(n));
        // A guide is a graph of chapters, not a tree: they are written out in
        // reading order (main chapter first, then whatever it leads to) and
        // every arrow becomes an in-page anchor, so the offline copy walks the
        // same way the app does.
        const guidePages = Array.isArray(n.pages) ? n.pages : [];
        const linksOfPg = pg => {
          const explicit = (Array.isArray(pg.links) ? pg.links : [])
            .filter(l => guidePages.some(x => x.id === l.to));
          const seen = new Set(explicit.map(l => l.to));
          // Guides saved before 9.35 still carry parentId — read it as a link.
          const legacy = guidePages.filter(x => x.parentId === pg.id && !seen.has(x.id))
            .map(x => ({ to: x.id, label: x.title || 'Kapitola' }));
          return [...explicit, ...legacy];
        };
        const order = [];
        const seenPg = new Set();
        const walk = (pg, depth) => {
          if (!pg || seenPg.has(pg.id)) return;
          seenPg.add(pg.id);
          order.push([pg, depth]);
          linksOfPg(pg).forEach(l => walk(guidePages.find(x => x.id === l.to), depth + 1));
        };
        walk(guidePages.find(pg => pg.main) || guidePages[0], 0);
        guidePages.forEach(pg => walk(pg, 0));      // nothing links to these yet
        // Cislo kapitoly: vlastni (pg.num) ma prednost pred poradim.
        const pgNo = pg => {
          const own = pg.num != null && String(pg.num).trim();
          return own ? String(pg.num).trim() : String(guidePages.indexOf(pg) + 1);
        };

        const chapterHtml = order.map(([pg]) => {
            const body = hotspotsToHtml(
              SBSims.forExport(pg.content).replace(/data-page="([^"]+)"/g,
                (m, id) => `href="#" data-goto="${esc(n.id)}|${esc(id)}"`),
              n.id);
            const named = linksOfPg(pg).map(l => {
                const t = guidePages.find(x => x.id === l.to);
                return `<button class="gpage-link" data-goto="${esc(n.id)}|${esc(l.to)}">${esc(l.label || (t && t.title) || 'Kapitola')} →</button>`;
              }).join('');
            const ins = guidePages.filter(x => linksOfPg(x).some(l => l.to === pg.id));
            return `<div class="gpage${pg.main ? ' is-main' : ''}" data-gid="${esc(n.id)}" data-pid="${esc(pg.id)}">
                <div class="gpage-h"><span class="gpage-no">${pg.main ? '★ ' : ''}${esc(pgNo(pg))}</span> ${esc(pg.title || 'Kapitola')}</div>
                <div class="gpage-b">${body}</div>
                ${named ? `<div class="gpage-links"><span class="gpage-lh">Odsud vede dál</span>${named}</div>` : ''}
                ${ins.length ? `<div class="gpage-in">Sem vede: ${ins.map(x => `<button class="gpage-back" data-goto="${esc(n.id)}|${esc(x.id)}">${esc(x.title || 'Kapitola')}</button>`).join('')}</div>` : ''}
              </div>`;
          }).join('');

        // ── Mapa kapitol: stejne rozlozeni jako v aplikaci, jen staticke ──
        const GW = 150, GH = 54, GGX = 76, GGY = 18;
        const depthOf = new Map();
        const startPg = guidePages.find(pg => pg.main) || guidePages[0];
        if (startPg) {
          const q = [[startPg.id, 0]];
          while (q.length) {
            const [id, d] = q.shift();
            if (depthOf.has(id)) continue;
            depthOf.set(id, d);
            const cur = guidePages.find(x => x.id === id);
            linksOfPg(cur || {}).forEach(l => { if (!depthOf.has(l.to)) q.push([l.to, d + 1]); });
          }
        }
        const maxD = depthOf.size ? Math.max(...depthOf.values()) : 0;
        guidePages.forEach(pg => { if (!depthOf.has(pg.id)) depthOf.set(pg.id, maxD + 1); });
        const colY = new Map();
        const gpos = new Map();
        guidePages.forEach(pg => {
          const d = depthOf.get(pg.id) || 0;
          const y = colY.get(d) || 0;
          gpos.set(pg.id, { x: d * (GW + GGX), y });
          colY.set(d, y + GH + GGY);
        });
        let gW = 0, gH = 0;
        gpos.forEach(p => { gW = Math.max(gW, p.x + GW); gH = Math.max(gH, p.y + GH); });
        const gArrows = guidePages.map(pg => linksOfPg(pg).map(l => {
            const p1 = gpos.get(pg.id), p2 = gpos.get(l.to);
            if (!p1 || !p2) return '';
            const back = p2.x < p1.x;
            const x1 = back ? p1.x : p1.x + GW, y1 = p1.y + GH / 2;
            const x2 = back ? p2.x + GW : p2.x,  y2 = p2.y + GH / 2;
            const mx = (x1 + x2) / 2;
            return `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" class="gm-path"></path>`;
          }).join('')).join('');
        const gCards = guidePages.map(pg => {
            const p = gpos.get(pg.id);
            return `<button class="gm-card${pg.main ? ' is-main' : ''}" data-goto="${esc(n.id)}|${esc(pg.id)}"
                style="left:${p.x}px;top:${p.y}px;width:${GW}px;height:${GH}px;">
                <span class="gm-no">${pg.main ? '★' : esc(pgNo(pg))}</span>
                <span class="gm-t">${esc(pg.title || 'Kapitola')}</span>
              </button>`;
          }).join('');
        const gmapHtml = guidePages.length > 1 ? `
          <div class="gmap" data-gid="${esc(n.id)}" hidden>
            <div class="gmap-in" style="width:${gW + 8}px;height:${gH + 8}px;">
              <svg class="gm-svg" width="${gW + 8}" height="${gH + 8}">
                <defs><marker id="gmH-${esc(n.id)}" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0, 8 3, 0 6"></polygon></marker></defs>
                ${gArrows}
              </svg>${gCards}
            </div>
          </div>` : '';

        const guideBar = guidePages.length ? `
          <div class="gbar" data-gid="${esc(n.id)}">
            <button class="gbtn gback" data-gback="${esc(n.id)}" title="Zpět na předchozí kapitolu">←</button>
            <span class="gcrumbs" data-crumbs="${esc(n.id)}"></span>
            ${guidePages.length > 1 ? `<button class="gbtn" data-gmap="${esc(n.id)}">🗺️ Mapa</button>` : ''}
            <button class="gbtn" data-gall="${esc(n.id)}" title="Vypsat všechny kapitoly pod sebou">📖 Vše</button>
            <span class="gcount">${guidePages.length} kapitol</span>
          </div>` : '';

        const content = guidePages.length
          ? (n.content ? `<div>${SBSims.forExport(n.content)}</div>` : '') + guideBar + gmapHtml +
            `<div class="gpages" data-gid="${esc(n.id)}">${chapterHtml}</div>`
          : (n.contentType === 'html' ? SBSims.forExport(n.content) : `<p>${SBSims.forExport(esc(n.content || ''))}</p>`);
        const conns = opts.conns ? exportNoteConns(n.id) : [];
        const connsHtml = conns.length ? `<div class="meta">🔗 ${conns.map(esc).join(' · ')}</div>` : '';
        const cmts = data.commentsByNote[n.id] || [];
        const cmtsHtml = (opts.comments && cmts.length)
          ? `<div class="cmts"><div class="cmts-h">💬 Komentáře (${cmts.length})</div>${cmts.map(c => `<div class="cmt"><b>${esc(c.authorName || 'Anon')}</b> ${esc(c.text || '')}</div>`).join('')}</div>` : '';
        return `<article class="note" id="note-${esc(n.id)}" data-nid="${esc(n.id)}" style="--nc:${esc(n.color || '#94a3b8')}">
            <div class="nhead">
              <h3>${title}</h3>
              <div class="ntools">
                <button class="ntool star" data-star="${esc(n.id)}" title="Označit hvězdičkou (opakovat)">☆</button>
                <button class="ntool done study" data-done="${esc(n.id)}" title="Označit jako naučené">✓</button>
              </div>
            </div>
            <div class="nmeta">${esc(n.authorName || '')}</div>
            <div class="ncontent">${content}</div>${connsHtml}${cmtsHtml}
          </article>`;
      }).join('') || '<p class="hint sub-only">Poznámky jsou v podsložkách ↓</p>'}
      </div>
    </section>`).join('');

  // ── Pohled "Nastenka": listecky presne tam, kde jsou na webu ──
  const bd = data.board || { notes: [], conns: [], boards: [] };
  const bNotes = bd.notes || [];
  const NOTE_W = 220, NOTE_H = 150;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const seen = (x, y, w, h) => {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
  };
  bNotes.forEach(n => seen(n.x, n.y, n.kind === 'heading' ? 320 : NOTE_W,
                                    n.kind === 'heading' ? (n.hsize + 10) : NOTE_H));
  (bd.boards || []).forEach(b => seen(b.x, b.y, b.w, b.h));
  if (!isFinite(minX)) { minX = 0; minY = 0; maxX = 800; maxY = 600; }
  const PAD = 60;
  const offX = PAD - minX, offY = PAD - minY;
  const canvasW = Math.round(maxX - minX + PAD * 2), canvasH = Math.round(maxY - minY + PAD * 2);
  const cx = n => Math.round(n.x + offX), cy = n => Math.round(n.y + offY);

  const byId = new Map(bNotes.map(n => [n.id, n]));
  // Cara se orizne na OKRAJ karty, ne na jeji stred — jinak ji listecek
  // prekryje a popisek propojeni je schovany pod nim.
  const edge = (ox, oy, tx, ty) => {
    const dx = tx - ox, dy = ty - oy;
    if (!dx && !dy) return { x: ox, y: oy };
    const hw = NOTE_W / 2, hh = NOTE_H / 2;
    const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    return { x: ox + dx * t, y: oy + dy * t };
  };
  // Cary jdou POD listecky, popisky NAD ne. Jinak popisek zmizi pod kartou,
  // kdykoli je mezera mezi nimi uzsi nez text.
  const connLines = [], connLabels = [];
  (bd.conns || []).forEach(c => {
    const a = byId.get(c.from), b = byId.get(c.to);
    if (!a || !b) return;
    const ax = cx(a) + NOTE_W / 2, ay = cy(a) + NOTE_H / 2;
    const bx = cx(b) + NOTE_W / 2, by = cy(b) + NOTE_H / 2;
    const p1 = edge(ax, ay, bx, by), p2 = edge(bx, by, ax, ay);
    connLines.push(`<line x1="${Math.round(p1.x)}" y1="${Math.round(p1.y)}" x2="${Math.round(p2.x)}" y2="${Math.round(p2.y)}" stroke="${esc(c.color)}" stroke-width="2.5" opacity=".85"></line>`);
    if (!c.label) return;
    const mx = Math.round((p1.x + p2.x) / 2), my = Math.round((p1.y + p2.y) / 2);
    connLabels.push(`<div class="bconn-l" style="left:${mx}px;top:${my}px;">${esc(c.label)}</div>`);
  });

  const wbById = new Map((data.whiteboards || []).map(wb => [wb.id, wb]));
  const boardSurfaces = (bd.boards || []).map(b => {
    const wb = wbById.get(b.id);
    return `<div class="bwb" style="left:${Math.round(b.x + offX)}px;top:${Math.round(b.y + offY)}px;width:${b.w}px;height:${b.h}px;">` +
      (wb && wb.png ? `<img src="${wb.png}" width="${b.w}" height="${b.h}" alt="Tabule">` : '') + `</div>`;
  }).join('');

  const boardCards = bNotes.map(n => {
    if (n.kind === 'heading') {
      return `<div class="bhead" style="left:${cx(n)}px;top:${cy(n)}px;font-size:${n.hsize}px;` +
        (n.hcolor ? `color:${esc(n.hcolor)};` : '') + `">${esc(n.title)}</div>`;
    }
    return `<button class="bnote" data-go="note-${esc(n.id)}" style="left:${cx(n)}px;top:${cy(n)}px;--nc:${esc(n.color)}" title="Otevřít poznámku">
        <span class="bnote-pin"></span>
        <span class="bnote-t">${esc(n.title)}</span>
        ${n.chapters ? `<span class="bnote-g">📖 ${n.chapters} kap.</span>` : ''}
        ${n.author ? `<span class="bnote-a">${esc(n.author)}</span>` : ''}
      </button>`;
  }).join('');

  const boardViewHtml = bNotes.length ? `
    <div id="boardView" hidden>
      <div class="bcanvas-wrap">
        <div class="bcanvas" style="width:${canvasW}px;height:${canvasH}px;">
          ${boardSurfaces}
          <svg class="bconns" width="${canvasW}" height="${canvasH}">${connLines.join('')}</svg>
          ${boardCards}
          ${connLabels.join('')}
        </div>
      </div>
    </div>` : '';

  const boardsHtml = boardCount ? `
    <section class="folder" id="boards" data-depth="0" style="--d:0;--fc:#f59e0b">
      <h2 class="fh" onclick="toggleFolder(this)"><span class="tw">▾</span><span class="fdot"></span>Tabule<span class="fcount">${boardCount}</span></h2>
      <div class="fbody">
        ${data.whiteboards.map(wb => `
          <article class="note board-note" style="--nc:#f59e0b">
            <div class="wbwrap" style="width:${wb.w}px;height:${wb.h}px;">
              ${wb.png ? `<img class="wbimg" src="${wb.png}" alt="Tabule" width="${wb.w}" height="${wb.h}">` : ''}
              ${wb.texts.map(t => `<div class="wbtext" style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px;font-size:${t.fs}px;color:${esc(t.c)}">${esc(t.txt)}</div>`).join('')}
            </div>
            ${wb.author ? `<div class="nmeta">${esc(wb.author)}</div>` : ''}
          </article>`).join('')}
      </div>
    </section>` : '';

  const decksHtml = data.decks.length ? `
    <section class="decks" id="decks">
      <h2>Kartičky</h2>
      <p class="hint">Klikni na kartičku pro otočení, nebo si vyber režim učení.</p>
      ${data.decks.map((dk, di) => `
        <div class="deck" id="deck-${di}">
          <div class="deck-hd">
            <h3 style="--dk:${esc(dk.color)}">${esc(dk.name)} <span class="dc">${dk.cards.length} ${czN(dk.cards.length, 'kartička', 'kartičky', 'kartiček')}</span></h3>
            <div class="deck-btns">
              <button class="ghostbtn" onclick="flipAll(this)">Otočit vše</button>
              <button class="quizbtn primary" onclick="startMode('learn',${di})">Učit se</button>
              <button class="quizbtn" onclick="startMode('quiz',${di})">Kvíz</button>
              <button class="quizbtn" onclick="startMode('write',${di})">Psaní</button>
              <button class="quizbtn" onclick="startMode('match',${di})">Párování</button>
            </div>
          </div>
          <div class="deck-bar"><div class="deck-bar-fill" id="dbar-${di}"></div><span class="deck-bar-txt" id="dtxt-${di}"></span></div>
          <div class="cards">
            ${dk.cards.map(c => {
              const face = (t, l) => l ? `<pre class="code-block"><code>${esc(t)}</code></pre>` : esc(t);
              return `<div class="fc${c.frontLang || c.codeLang ? ' fc-code' : ''}" onclick="this.classList.toggle('flip')"><div class="fc-in"><div class="fc-face fc-front">${face(c.front, c.frontLang)}</div><div class="fc-face fc-back">${face(c.back, c.codeLang)}</div></div></div>`;
            }).join('')}
          </div>
        </div>`).join('')}
    </section>` : '';

  const decksJson = JSON.stringify(data.decks).replace(/</g, '\u003c');
  const roomKey = 'sbx_' + (ROOM_ID || 'x');

  return `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(roomName)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  /* Design v10 — same look as the app. Geist when online, system font offline. */
  :root {
    --bg:#F6F7F9; --panel:#FFFFFF; --card:#FFFFFF; --text:#15171C; --muted:#5F6672;
    --bd:#E3E6EB; --ac:#5B5BD6; --on-ac:#FFFFFF; --ok:#15803D; --okbg:#DCFCE7; --bad:#DC2626; --badbg:#FEE2E2;
    --warn:#D97706;
    --shadow:0 1px 2px rgba(16,24,40,.05);
    --font:'Geist', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    --mono:'Geist Mono', 'SF Mono', Consolas, 'Courier New', monospace;
  }
  [data-theme="dark"] {
    --bg:#0D0E12; --panel:#15171C; --card:#15171C; --text:#ECEDEF; --muted:#A0A6B0;
    --bd:#2A2E37; --ac:#8B93FF; --on-ac:#0D0E12; --ok:#4ADE80; --okbg:#12301F; --bad:#FF8A8F; --badbg:#3A1518;
    --warn:#FBBF24;
    --shadow:none;
  }
  * { box-sizing:border-box; }
  html { scroll-behavior:smooth; scroll-padding-top:72px; }
  body { margin:0; font-family:var(--font); background:var(--bg); color:var(--text); line-height:1.55; -webkit-font-smoothing:antialiased; }
  button { font-family:inherit; }
  button:focus-visible, a:focus-visible, input:focus-visible { outline:2px solid var(--ac); outline-offset:2px; }
  /* ── Top bar ── */
  .topbar { position:sticky; top:0; z-index:50; background:color-mix(in srgb, var(--panel) 90%, transparent); backdrop-filter:blur(10px); border-bottom:1px solid var(--bd); }
  .tb-in { max-width:1200px; margin:0 auto; padding:10px 20px; display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
  .tb-title { display:flex; align-items:center; gap:10px; font-weight:600; font-size:.98rem; letter-spacing:-.01em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .tb-mark { width:26px; height:26px; border-radius:7px; background:var(--ac); flex-shrink:0;
    background-image:linear-gradient(var(--on-ac),var(--on-ac)),linear-gradient(var(--on-ac),var(--on-ac)),linear-gradient(var(--on-ac),var(--on-ac));
    background-size:6px 9px,6px 5px,6px 9px; background-position:6px 6px,14px 6px,14px 13px; background-repeat:no-repeat; }
  #q { flex:1; min-width:140px; height:36px; padding:0 12px; border:1px solid var(--bd); border-radius:8px; background:var(--bg); color:var(--text); font:inherit; font-size:.9rem; }
  #q:focus { outline:none; border-color:var(--ac); box-shadow:0 0 0 3px color-mix(in srgb, var(--ac) 22%, transparent); }
  #qPanel { position:absolute; top:100%; left:0; right:0; margin:6px auto 0; width:min(680px, calc(100% - 24px)); max-height:62vh; overflow-y:auto; padding:8px; background:var(--panel); border:1px solid var(--bd); border-radius:12px; box-shadow:0 12px 36px rgba(0,0,0,.3); }
  #qPanel[hidden], #findBar[hidden], #findSide[hidden] { display:none; }
  .qh { display:block; width:100%; text-align:left; padding:9px 10px; margin-bottom:6px; background:none; color:var(--text); border:1px solid var(--bd); border-left:3px solid var(--nc, var(--ac)); border-radius:8px; cursor:pointer; font:inherit; }
  .qh:hover, .qh.on { background:var(--bg); }
  .qh.on { border-color:var(--ac); border-left-color:var(--nc, var(--ac)); }
  .qh-t { display:flex; gap:8px; font-weight:600; font-size:.88rem; }
  .qh-t span { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .qh-t b { flex-shrink:0; font:600 .68rem var(--mono); color:var(--ac); }
  .qh-s { display:block; margin-top:2px; font-size:.78rem; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .qh-s mark { background:color-mix(in srgb, var(--ac) 30%, transparent); color:var(--text); border-radius:3px; padding:0 1px; }
  .qh-note { padding:8px 4px; font-size:.85rem; color:var(--muted); }
  .qh-group { padding:8px 4px 5px; font-size:.7rem; font-weight:600; letter-spacing:.04em; text-transform:uppercase; color:var(--muted); }
  #findBar { display:flex; align-items:center; gap:6px; max-width:1200px; margin:0 auto; padding:0 20px 8px; font-size:.85rem; }
  #fbTitle { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--muted); }
  #fbCount { font:600 .8rem var(--mono); white-space:nowrap; }
  #findBar button { width:30px; height:28px; background:var(--panel); color:var(--text); border:1px solid var(--bd); border-radius:7px; cursor:pointer; font-size:.72rem; }
  #findBar button:hover { background:var(--bg); }
  mark.find-hit { background:color-mix(in srgb, #FACC15 45%, transparent); color:inherit; border-radius:3px; padding:0 1px; }
  mark.find-hit.find-cur { background:#FACC15; color:#111; box-shadow:0 0 0 2px #FACC15; }
  .fc.flash { outline:2px solid var(--ac); outline-offset:3px; }
  @media (min-width:861px){ .toc.finding { top:112px; max-height:calc(100vh - 128px); } .toc.finding > :not(#findSide) { display:none; } }
  @media (max-width:860px){ #findSide { display:none; } }
  .tb-btn { height:36px; background:var(--panel); border:1px solid var(--bd); border-radius:8px; padding:0 12px; cursor:pointer; font-size:.85rem; font-weight:500; color:var(--text); }
  .tb-btn:hover { background:var(--bg); border-color:color-mix(in srgb, var(--ac) 50%, var(--bd)); }
  .ring { --p:0; width:34px; height:34px; border-radius:50%; flex-shrink:0;
          background:conic-gradient(var(--ok) calc(var(--p)*1%), var(--bd) 0);
          display:flex; align-items:center; justify-content:center; }
  .ring i { width:27px; height:27px; border-radius:50%; background:var(--panel);
            display:flex; align-items:center; justify-content:center; font-style:normal; font-size:.6rem; font-weight:600; font-family:var(--mono); }
  /* ── Layout ── */
  .wrap { max-width:1200px; margin:0 auto; padding:28px 20px 96px; display:grid; grid-template-columns:248px minmax(0,1fr); gap:32px; align-items:start; }
  .toc { position:sticky; top:76px; background:var(--panel); border:1px solid var(--bd); border-radius:12px; padding:10px; max-height:calc(100vh - 100px); overflow-y:auto; }
  .toc-h { font-size:.7rem; font-weight:500; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); margin:4px 8px 8px; }
  .toc a { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:7px; color:var(--text); text-decoration:none; font-size:.86rem; }
  .toc a::before { content:''; width:7px; height:7px; border-radius:2px; background:var(--fc,var(--muted)); flex-shrink:0; }
  .toc a span { margin-left:auto; color:var(--muted); font-size:.74rem; font-family:var(--mono); }
  .toc a:hover { background:var(--bg); }
  .toc-sep { height:1px; background:var(--bd); margin:8px 6px; }
  .toc a.toc-d1 { padding-left:20px; } .toc a.toc-d2 { padding-left:32px; }
  .toc a.toc-d3 { padding-left:44px; } .toc a.toc-d4 { padding-left:56px; }
  .toc-tools { display:flex; flex-direction:column; gap:4px; margin-top:10px; padding-top:10px; border-top:1px solid var(--bd); }
  .toc-tools button { width:100%; text-align:left; background:none; border:none; border-radius:7px;
                      padding:8px 9px; cursor:pointer; font-size:.85rem; color:var(--text); }
  .toc-tools button:hover { background:var(--bg); }
  @media (max-width:860px){ .wrap { grid-template-columns:minmax(0,1fr); gap:20px; } .toc { position:static; max-height:none; } }
  /* ── Content ── */
  h1 { font-size:1.9rem; font-weight:600; letter-spacing:-.02em; line-height:1.2; margin:0 0 6px; }
  .sub { color:var(--muted); font-size:.9rem; margin-bottom:24px; }
  h2 { font-size:1.2rem; font-weight:600; letter-spacing:-.01em; margin:40px 0 8px; padding-bottom:10px; border-bottom:1px solid var(--bd); }
  .hint { color:var(--muted); font-size:.85rem; }
  /* Folder tree: depth drives indent, size and the guide line */
  section.folder { margin-left:calc(var(--d,0) * 20px); position:relative; }
  section.folder[data-depth="0"] { margin-top:32px; }
  section.folder:not([data-depth="0"]) { border-left:1px solid var(--bd); padding-left:16px; margin-top:16px; }
  .fh { cursor:pointer; user-select:none; display:flex; align-items:center; gap:9px;
        font-size:calc(1.2rem - var(--d,0) * 0.1rem); font-weight:600; margin:0 0 8px; padding-bottom:9px;
        border-bottom:1px solid var(--bd); }
  section.folder:not([data-depth="0"]) .fh { font-weight:600; }
  .fdot { width:10px; height:10px; border-radius:3px; background:var(--fc,#6366f1); flex-shrink:0; }
  .tw { color:var(--muted); font-size:.7rem; transition:transform .18s; }
  .folder.collapsed .tw { transform:rotate(-90deg); }
  .folder.collapsed .fbody { display:none; }
  .fcount { margin-left:auto; font-size:.74rem; font-weight:500; color:var(--muted); font-family:var(--mono);
            background:var(--bg); border:1px solid var(--bd); border-radius:9px; padding:1px 8px; }
  .fcount:empty { display:none; }
  .sub-only { font-size:.8rem; margin:6px 0 0; opacity:.75; }
  .note { background:var(--card); border:1px solid var(--bd); border-radius:12px; padding:16px 20px; margin:12px 0; box-shadow:var(--shadow); page-break-inside:avoid; }
  .note.is-done { opacity:.55; }
  .note.is-done .ntool.done { background:var(--ok); border-color:var(--ok); color:#fff; }
  .note.is-star { border-color:color-mix(in srgb, var(--warn) 60%, var(--bd)); }
  .note.is-star .ntool.star { background:var(--warn); border-color:var(--warn); color:#fff; }
  .nhead { display:flex; align-items:flex-start; gap:10px; }
  .nhead h3 { margin:0 0 2px; font-size:1.05rem; font-weight:600; letter-spacing:-.01em; flex:1; display:flex; align-items:baseline; gap:9px; }
  .nhead h3::before { content:''; width:9px; height:9px; border-radius:50%; background:var(--nc,#94a3b8); flex-shrink:0; transform:translateY(-1px); box-shadow:0 0 0 1px rgba(0,0,0,.22); }
  .ntools { display:flex; gap:4px; flex-shrink:0; }
  .ntool { width:28px; height:28px; border-radius:7px; border:1px solid var(--bd); background:var(--panel);
           color:var(--muted); cursor:pointer; font-size:.8rem; line-height:1; }
  .ntool:hover { background:var(--bg); color:var(--text); }
  .nmeta { font-size:.76rem; color:var(--muted); margin-bottom:10px; }
  .ncontent { font-size:.95rem; overflow-wrap:break-word; }
  .ncontent::after { content:''; display:table; clear:both; }
  .ncontent img { max-width:100%; height:auto; border-radius:8px; }
  .ncontent table { border-collapse:collapse; max-width:100%; }
  .ncontent td, .ncontent th { border:1px solid var(--bd); padding:5px 9px; }
  .meta { font-size:.8rem; color:var(--muted); margin-top:10px; }
  /* ── Navod jako ctecka: jedna kapitola, sipky dal, mapa ── */
  .gbar { display:flex; align-items:center; gap:6px; flex-wrap:wrap;
    margin:12px 0 10px; padding-bottom:10px; border-bottom:1px solid var(--bd); }
  .gbtn { font-size:.8rem; font-family:inherit; cursor:pointer; color:var(--text);
    background:var(--panel); border:1px solid var(--bd); border-radius:7px; padding:5px 10px; }
  .gbtn:hover { background:var(--bg); }
  .gbtn.on { background:var(--ac); color:var(--on-ac); border-color:var(--ac); }
  .gback[disabled] { opacity:.35; cursor:default; }
  .gcrumbs { font-size:.8rem; color:var(--muted); flex:1; min-width:80px; }
  .gcrumbs b { color:var(--text); font-weight:600; }
  .gcount { font-size:.74rem; color:var(--muted); font-family:var(--mono); }
  /* Jen aktivni kapitola je videt. Trida, ne [hidden] — na tom uz to jednou
     spadlo: #id pravidlo s display prebije prohlizecove [hidden]. */
  .gpage { display:none; margin-top:4px; }
  .gpage.on { display:block; }
  .gpages.all .gpage { display:block; margin-top:18px; padding-top:14px; border-top:1px solid var(--bd); }
  .gpages.all .gpage:first-child { border-top:none; padding-top:0; }
  .gpage-h { font-weight:600; font-size:1.02rem; margin-bottom:6px; display:flex; align-items:baseline; gap:8px; }
  .gpage-no { font-size:.72rem; color:var(--muted); background:var(--bg); font-family:var(--mono);
    border:1px solid var(--bd); border-radius:6px; padding:1px 6px; white-space:nowrap; }
  .gpage.is-main .gpage-no { color:var(--warn); border-color:var(--warn); }
  .gpage-b { font-size:.95rem; }
  .gpage-b a[data-goto] { color:var(--ac); font-weight:600; text-decoration:none; border-bottom:1px dashed var(--ac); }
  .gpage-links { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:14px; }
  .gpage-lh { font-size:.7rem; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
  .gpage-link { font-size:.85rem; font-family:inherit; cursor:pointer; color:var(--ac);
    background:var(--panel); border:1px solid var(--bd); border-radius:8px; padding:5px 11px; font-weight:500; }
  .gpage-link:hover { border-color:var(--ac); }
  .gpage-in { margin-top:10px; font-size:.74rem; color:var(--muted); }
  .gpage-back { font-size:.74rem; font-family:inherit; cursor:pointer; color:var(--muted);
    background:none; border:1px solid var(--bd); border-radius:6px; padding:1px 7px; margin-left:4px; }
  .gpage-back:hover { color:var(--text); border-color:var(--ac); }
  /* Mapa kapitol */
  .gmap { overflow:auto; border:1px solid var(--bd); border-radius:10px;
    background:var(--bg); padding:8px; margin-bottom:10px; max-height:52vh; }
  .gmap[hidden] { display:none; }
  .gmap-in { position:relative; }
  .gm-svg { position:absolute; left:0; top:0; }
  .gm-path { fill:none; stroke:var(--ac); stroke-width:1.8; opacity:.6; }
  .gm-card { position:absolute; display:flex; flex-direction:column; gap:3px;
    align-items:flex-start; text-align:left; cursor:pointer; font-family:inherit;
    background:var(--panel); border:1px solid var(--bd); border-radius:8px;
    padding:6px 9px; color:var(--text); overflow:hidden; }
  .gm-card:hover { border-color:var(--ac); }
  .gm-card.on { border-color:var(--ac); box-shadow:0 0 0 2px var(--ac) inset; }
  .gm-card.is-main { border-color:var(--warn); }
  .gm-no { font-size:.62rem; color:var(--muted); font-family:var(--mono); }
  .gm-t { font-size:.8rem; font-weight:600; line-height:1.2; }
  /* Na tisk se vypise cely navod pod sebou, mapa se vynecha. */
  @media print {
    .gpage { display:block !important; margin-top:14px; }
    .gbar, .gmap, .gpage-links, .gpage-in { display:none !important; }
  }
  /* Clickable areas drawn over a picture */
  .hs-wrap { position:relative; display:inline-block; max-width:100%; line-height:0; }
  .hs-wrap img { display:block; max-width:100%; height:auto; margin:0 !important; float:none !important; }
  .hs-area { position:absolute; border:1.5px solid color-mix(in srgb, var(--ac) 60%, transparent); background:color-mix(in srgb, var(--ac) 15%, transparent);
             border-radius:4px; border-bottom-style:solid !important; }
  .hs-area:hover { background:color-mix(in srgb, var(--ac) 32%, transparent); border-color:var(--ac); }
  .hs-area.unlinked { border-style:dashed; border-color:rgba(148,163,184,.6);
    background:rgba(148,163,184,.1); cursor:default; pointer-events:none; }
  @media print { .hs-area { border-style:dashed; background:none; } }
  .cmts { margin-top:12px; padding-top:10px; border-top:1px dashed var(--bd); }
  .cmts-h { font-size:.76rem; font-weight:500; color:var(--muted); margin-bottom:6px; text-transform:uppercase; letter-spacing:.05em; }
  .cmt { font-size:.86rem; margin:4px 0; } .cmt b { margin-right:6px; font-weight:600; }
  .nosearch { text-align:center; color:var(--muted); padding:32px 0; display:none; }
  /* ── Pohled Nastenka: listecky presne tam, kde jsou na webu ── */
  #boardView[hidden] { display:none; }
  .bcanvas-wrap { overflow:auto; border:1px solid var(--bd); border-radius:12px;
    background:var(--panel); max-height:calc(100vh - 150px); }
  .bcanvas { position:relative;
    background-image:radial-gradient(circle, color-mix(in srgb, var(--muted) 30%, transparent) 1px, transparent 1.4px);
    background-size:24px 24px; }
  .bconns { position:absolute; left:0; top:0; pointer-events:none; }
  .bconn-l { position:absolute; z-index:3; transform:translate(-50%,-50%);
    font-size:11px; font-weight:600; color:var(--text); background:var(--panel);
    border:1px solid var(--bd); border-radius:5px; padding:1px 6px;
    white-space:nowrap; pointer-events:none; }
  .bwb { position:absolute; background:#fff; border:1px solid var(--bd);
    border-radius:8px; overflow:hidden; z-index:0; }
  .bwb img { display:block; width:100%; height:100%; }
  .bnote { position:absolute; width:220px; min-height:120px; z-index:1;
    background:var(--nc); color:#1B1D22; border:none; text-align:left;
    border-radius:10px; padding:12px 14px 10px; cursor:pointer;
    box-shadow:0 1px 0 rgba(0,0,0,.18), 0 10px 24px -10px rgba(0,0,0,.45);
    font-family:inherit; display:flex; flex-direction:column; gap:5px;
    transition:transform .12s, box-shadow .12s; }
  .bnote:hover { transform:translateY(-2px); box-shadow:0 1px 0 rgba(0,0,0,.18), 0 16px 30px -12px rgba(0,0,0,.55); }
  .bnote-pin { display:none; }
  .bnote-t { font-weight:600; font-size:.92rem; line-height:1.35; }
  .bnote-g { font-size:.72rem; opacity:.7; }
  .bnote-a { margin-top:auto; font-size:.68rem; opacity:.55; }
  .bhead { position:absolute; z-index:2; font-weight:700; letter-spacing:-.02em; line-height:1.15;
    color:var(--text); white-space:pre-wrap; max-width:900px; }
  .note.flash { outline:2px solid var(--ac); outline-offset:3px; }
  @media print { #boardView { display:none !important; } #docView { display:block !important; } }
  .board-note { overflow-x:auto; }
  .wbwrap { position:relative; background:#fff; border:1px solid var(--bd); border-radius:8px; overflow:hidden; }
  .wbimg { display:block; }
  .wbtext { position:absolute; white-space:pre-wrap; overflow:hidden; line-height:1.3; }
  /* Code blocks */
  .code-block { margin:0; width:100%; overflow-x:auto; background:var(--bg); border:1px solid var(--bd);
                border-radius:8px; padding:10px 12px; text-align:left; }
  .code-block code { font-family:var(--mono); font-size:.82rem;
                     line-height:1.5; white-space:pre; color:var(--text); }
  .fc-back .code-block code { color:var(--ok); font-weight:500; }
  /* Obsah vložený do poznámky (seznam nadpisů je v uloženém HTML už vyplněný) */
  .sb-toc { margin:8px 0 14px; padding:10px 14px; border:1px solid var(--bd); border-left:3px solid var(--accent, #6366f1); border-radius:8px; }
  .sb-toc .sb-toc-h { margin:0 0 6px; font-weight:700; }
  .sb-toc ol { margin:0; padding:0; list-style:none; counter-reset:toc1; }
  .sb-toc li::before { display:inline-block; min-width:2.2em; opacity:.7; }
  .sb-toc .sb-toc-lv1 { counter-increment:toc1; counter-reset:toc2; }
  .sb-toc .sb-toc-lv1::before { content:counter(toc1) "."; }
  .sb-toc .sb-toc-lv2 { counter-increment:toc2; counter-reset:toc3; padding-left:2.2em; }
  .sb-toc .sb-toc-lv2::before { content:counter(toc1) "." counter(toc2); min-width:2.8em; }
  .sb-toc .sb-toc-lv3 { counter-increment:toc3; padding-left:5em; }
  .sb-toc .sb-toc-lv3::before { content:counter(toc1) "." counter(toc2) "." counter(toc3); min-width:3.4em; }
  .sb-toc .sb-toc-empty { opacity:.65; font-style:italic; }
  /* ── Decks / flip cards ── */
  .deck { margin:20px 0 32px; }
  .deck-hd { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px; }
  .deck-hd h3 { margin:0; font-size:1.05rem; font-weight:600; display:flex; align-items:center; gap:9px; }
  .deck-hd h3::before { content:''; width:10px; height:10px; border-radius:3px; background:var(--dk,#6366f1); flex-shrink:0; }
  .dc { font-size:.8rem; color:var(--muted); font-weight:400; font-family:var(--mono); }
  .deck-btns { display:flex; gap:6px; flex-wrap:wrap; }
  .quizbtn { height:34px; background:var(--panel); color:var(--text); border:1px solid var(--bd); padding:0 13px; border-radius:8px; cursor:pointer; font-size:.84rem; font-weight:500; }
  .quizbtn:hover { background:var(--bg); border-color:color-mix(in srgb, var(--ac) 50%, var(--bd)); }
  .quizbtn.primary { background:var(--ac); color:var(--on-ac); border-color:var(--ac); }
  .quizbtn.primary:hover { filter:brightness(1.06); }
  .ghostbtn { height:34px; background:none; color:var(--muted); border:1px solid transparent; padding:0 10px; border-radius:8px; cursor:pointer; font-size:.84rem; }
  .ghostbtn:hover { color:var(--text); background:var(--panel); border-color:var(--bd); }
  .deck-bar { position:relative; height:6px; background:var(--bd); border-radius:3px; margin-bottom:22px; }
  .deck-bar-fill { height:100%; width:0%; background:var(--ok); border-radius:3px; transition:width .4s; }
  .deck-bar-txt { position:absolute; right:0; top:9px; font-size:.72rem; color:var(--muted); font-family:var(--mono); }
  .cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:12px; }
  .fc { height:140px; perspective:900px; cursor:pointer; }
  .fc-code { height:200px; }
  .fc-in { position:relative; width:100%; height:100%; transform-style:preserve-3d; transition:transform .45s cubic-bezier(.4,0,.2,1); }
  .fc.flip .fc-in { transform:rotateY(180deg); }
  .fc-face { position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; display:flex; align-items:center; justify-content:center; text-align:center; padding:14px; overflow:auto; background:var(--card); border:1px solid var(--bd); border-radius:12px; box-shadow:var(--shadow); font-size:.92rem; font-weight:500; }
  .fc-code .fc-face { align-items:flex-start; text-align:left; }
  .fc-back { transform:rotateY(180deg); color:var(--ok); font-weight:600; border-color:color-mix(in srgb, var(--ok) 50%, var(--bd)); }
  /* ── Overlay (all study modes live here) ── */
  #ov { position:fixed; inset:0; background:rgba(5,6,9,.6); backdrop-filter:blur(4px); display:none; align-items:center; justify-content:center; padding:16px; z-index:99; overflow-y:auto; }
  #ovBox { background:var(--panel); color:var(--text); border:1px solid var(--bd); border-radius:16px; padding:24px; max-width:680px; width:100%; box-shadow:0 24px 60px -20px rgba(0,0,0,.6); margin:auto; }
  @media (max-width:520px){ #ov { padding:8px; } #ovBox { padding:18px 16px; border-radius:14px; } .qopt { padding:13px 14px; } #ovActions .mainbtn, #cfm { min-height:44px; } }
  #ovTop { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; }
  #ovTitle { font-weight:600; font-size:1rem; letter-spacing:-.01em; }
  #ovClose { background:none; border:1px solid var(--bd); border-radius:8px; color:var(--muted); cursor:pointer; padding:5px 11px; font-size:.82rem; }
  #ovClose:hover { color:var(--text); background:var(--bg); }
  #barWrap { height:6px; background:var(--bd); border-radius:3px; overflow:hidden; margin-bottom:18px; }
  #bar { height:100%; width:0%; background:var(--ac); transition:width .25s; }
  .code-q { font-size:1.1rem; font-weight:600; line-height:1.4; margin:0 0 12px; }
  #qText { font-size:1.2rem; font-weight:600; letter-spacing:-.01em; margin-bottom:16px; min-height:40px; }
  .qopt { display:block; width:100%; text-align:left; padding:12px 16px; margin:8px 0; border:1px solid var(--bd); border-radius:10px; background:var(--panel); color:var(--text); cursor:pointer; font-size:.93rem; }
  .qopt:hover:not(:disabled) { border-color:var(--ac); background:color-mix(in srgb, var(--ac) 6%, var(--panel)); }
  .qopt.sel { border-color:var(--ac); background:color-mix(in srgb, var(--ac) 12%, var(--panel)); }
  .qopt.ok { background:var(--okbg); border-color:var(--ok); }
  .qopt.bad { background:var(--badbg); border-color:var(--bad); }
  .qopt.is-code { font-family:var(--mono); font-size:.84rem; white-space:pre-wrap; }
  #ovFoot { display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:16px; flex-wrap:wrap; }
  #ovScore { color:var(--muted); font-size:.85rem; font-family:var(--mono); }
  .mainbtn { height:38px; background:var(--ac); color:var(--on-ac); border:none; padding:0 18px; border-radius:8px; cursor:pointer; font-weight:600; font-size:.88rem; }
  .mainbtn:disabled { opacity:.45; cursor:not-allowed; }
  .subbtn { height:38px; background:var(--panel); color:var(--text); border:1px solid var(--bd); padding:0 14px; border-radius:8px; cursor:pointer; font-size:.88rem; }
  .subbtn:hover { background:var(--bg); }
  .hintline { font-size:.8rem; color:var(--muted); margin-bottom:12px; }
  /* Learn mode */
  .learn-card { background:var(--bg); border:1px solid var(--bd); border-radius:14px; padding:32px 22px; text-align:center; font-size:1.15rem; font-weight:600; min-height:160px; display:flex; align-items:center; justify-content:center; cursor:pointer; }
  .learn-card.rev { border-color:var(--ok); }
  .learn-btns { display:flex; gap:10px; justify-content:center; margin-top:16px; }
  .learn-btns button { flex:1; max-width:200px; }
  .btn-bad { background:var(--panel); color:var(--bad); border:1px solid color-mix(in srgb, var(--bad) 45%, var(--bd)); padding:12px; border-radius:10px; cursor:pointer; font-weight:600; }
  .btn-bad:hover { background:var(--badbg); }
  .btn-ok  { background:var(--panel); color:var(--ok); border:1px solid color-mix(in srgb, var(--ok) 45%, var(--bd)); padding:12px; border-radius:10px; cursor:pointer; font-weight:600; }
  .btn-ok:hover { background:var(--okbg); }
  /* Write mode */
  #wIn { width:100%; height:44px; padding:0 14px; border:1px solid var(--bd); border-radius:10px; background:var(--bg); color:var(--text); font:inherit; font-size:.95rem; }
  #wIn:focus { outline:none; border-color:var(--ac); box-shadow:0 0 0 3px color-mix(in srgb, var(--ac) 22%, transparent); }
  .verdict { margin-top:12px; padding:11px 14px; border-radius:10px; font-size:.9rem; }
  .verdict.ok { background:var(--okbg); border:1px solid var(--ok); }
  .verdict.bad { background:var(--badbg); border:1px solid var(--bad); }
  /* Match mode */
  .match-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  .mitem { padding:11px 13px; border:1px solid var(--bd); border-radius:10px; background:var(--panel); cursor:pointer; font-size:.88rem; text-align:left; color:var(--text); }
  .mitem:hover { background:var(--bg); }
  .mitem.sel { border-color:var(--ac); background:color-mix(in srgb, var(--ac) 14%, var(--panel)); }
  .mitem.gone { opacity:.25; pointer-events:none; }
  .mitem.wrong { border-color:var(--bad); animation:shake .3s; }
  @keyframes shake { 25%{transform:translateX(-4px)} 75%{transform:translateX(4px)} }
  /* Stats */
  .stat-row { display:flex; gap:10px; margin-bottom:18px; flex-wrap:wrap; }
  .stat { flex:1; min-width:110px; background:var(--bg); border:1px solid var(--bd); border-radius:12px; padding:14px; text-align:center; }
  .stat b { display:block; font-size:1.45rem; font-weight:600; letter-spacing:-.02em; }
  .stat span { font-size:.7rem; color:var(--muted); text-transform:uppercase; letter-spacing:.05em; }
  .boxes { display:flex; gap:6px; align-items:flex-end; height:70px; margin:8px 0 18px; }
  .boxes div { flex:1; border-radius:4px 4px 0 0; position:relative; }
  .boxes small { position:absolute; bottom:-16px; left:0; right:0; text-align:center; font-size:.62rem; color:var(--muted); }
  footer { margin-top:56px; color:var(--muted); font-size:.8rem; text-align:center; }
  kbd { background:var(--panel); border:1px solid var(--bd); border-bottom-width:2px; border-radius:5px; padding:1px 6px; font-size:.72rem; font-family:var(--mono); }
  /* ── Print ── */
  @media print {
    .topbar, .toc, .deck-btns, #ov, .tw, .fcount, .ntools, .deck-bar { display:none !important; }
    .folder.collapsed .fbody { display:block !important; }
    .wrap { grid-template-columns:1fr; max-width:none; padding:0; }
    body { background:#fff; color:#000; }
    .note, .fc-face { box-shadow:none; }
    .note.is-done { opacity:1; }
    .fc { height:auto; perspective:none; break-inside:avoid; }
    .fc-in { transform:none !important; }
    .fc-face { position:static; }
    .fc-back { transform:none; }
  }
  body.notes-only .study { display:none !important; }
</style></head><body${study ? '' : ' class="notes-only"'}>
<div class="topbar"><div class="tb-in">
  <div class="tb-title"><span class="tb-mark" aria-hidden="true"></span>${esc(roomName)}</div>
  <input id="q" type="search" placeholder="Hledat v poznámkách i kartičkách…  ( / )" autocomplete="off" aria-label="Hledat">
  <div class="ring study" id="ring" title="Naučeno"><i id="ringTxt">0%</i></div>
  <button class="tb-btn study" onclick="openStats()">Statistiky</button>
  <button class="tb-btn study" onclick="openExam()">Zkouška</button>
  ${bNotes.length ? `<button class="tb-btn" id="viewBtn" onclick="toggleView()" title="Přepnout dokument / nástěnku">Nástěnka</button>` : ''}
  <button class="tb-btn" id="themeBtn" title="Přepnout vzhled">🌙</button>
</div>
  <div id="qPanel" hidden></div>
  <div id="findBar" hidden><span id="fbTitle"></span><b id="fbCount"></b>
    <button type="button" id="fbPrev" title="Předchozí (Shift+Enter)" aria-label="Předchozí výskyt">▲</button>
    <button type="button" id="fbNext" title="Další (Enter)" aria-label="Další výskyt">▼</button>
    <button type="button" id="fbClose" title="Zavřít (Esc)" aria-label="Zavřít hledání">✕</button>
  </div>
</div>
<div class="wrap">
  <nav class="toc">
    <div id="findSide" hidden></div>
    <div class="toc-h">Obsah</div>
    ${tocHtml || '<div class="hint" style="padding:4px 6px;">Prázdné</div>'}
    <div class="toc-tools">
      <button class="study" onclick="openExam()">Zkouškový režim</button>
      <button class="study" onclick="openStats()">Můj pokrok</button>
      <button class="study" onclick="toggleUnlearned()" id="filtBtn">Jen nenaučené</button>
      <button onclick="window.print()">Tisk / PDF</button>
    </div>
  </nav>
  <main>
    ${boardViewHtml}
    <div id="docView">
    <h1>${esc(roomName)}</h1>
    <div class="sub">Exportováno ${esc(when)} · ${noteCount} ${czN(noteCount, 'poznámka', 'poznámky', 'poznámek')}${boardCount ? ` · ${boardCount} ${czN(boardCount, 'tabule', 'tabule', 'tabulí')}` : ''}${cardCount ? ` · ${cardCount} ${czN(cardCount, 'kartička', 'kartičky', 'kartiček')}` : ''} · funguje offline</div>
    ${notesHtml || '<p class="hint">Žádné poznámky.</p>'}
    ${boardsHtml}
    <div class="nosearch" id="noHits">Nic nenalezeno.</div>
    ${decksHtml}
    </div>
    <footer>Vytvořeno ve StudyBoard · <kbd>/</kbd> hledat · <kbd>Esc</kbd> zavřít</footer>
  </main>
</div>
<div id="ov"><div id="ovBox">
  <div id="ovTop"><span id="ovTitle"></span><button id="ovClose" onclick="closeOv()">Zavřít</button></div>
  <div id="barWrap"><div id="bar"></div></div>
  <div id="ovBody"></div>
  <div id="ovFoot"><span id="ovScore"></span><span id="ovActions"></span></div>
</div></div>
<script>
var DECKS = ${decksJson};
var STORE_KEY = '${roomKey}';

/* ── Persistence: Leitner boxes + note flags + daily activity ── */
var DB = { cards:{}, notes:{}, days:{}, answered:0, correct:0 };
try { var raw = localStorage.getItem(STORE_KEY); if (raw) DB = Object.assign(DB, JSON.parse(raw)); } catch(e){}
function save(){ try { localStorage.setItem(STORE_KEY, JSON.stringify(DB)); } catch(e){} }
var BOX_MS = { 1: 600000, 2: 86400000, 3: 259200000, 4: 604800000, 5: 1382400000 };
function cardKey(di, ci){ return di + ':' + ci; }
function grade(di, ci, ok){
  var k = cardKey(di, ci), e = DB.cards[k] || { box:0, due:0 };
  e.box = ok ? Math.min(5, (e.box||0) + 1) : 1;
  e.due = Date.now() + BOX_MS[e.box];
  DB.cards[k] = e;
  DB.answered++; if (ok) DB.correct++;
  var day = new Date().toISOString().slice(0,10);
  var d = DB.days[day] || { a:0, c:0 };
  d.a++; if (ok) d.c++;
  DB.days[day] = d;
  save(); refreshProgress();
}
function boxOf(di, ci){ var e = DB.cards[cardKey(di,ci)]; return e ? e.box : 0; }
function isDue(di, ci){ var e = DB.cards[cardKey(di,ci)]; return !e || e.due <= Date.now(); }

/* Mastery = share of cards sitting in box 4 or 5 */
function deckMastery(di){
  var dk = DECKS[di]; if (!dk || !dk.cards.length) return 0;
  var good = 0;
  for (var i = 0; i < dk.cards.length; i++) if (boxOf(di, i) >= 4) good++;
  return Math.round(good / dk.cards.length * 100);
}
function overallProgress(){
  var tot = 0, good = 0;
  for (var di = 0; di < DECKS.length; di++){
    for (var ci = 0; ci < DECKS[di].cards.length; ci++){ tot++; if (boxOf(di,ci) >= 4) good++; }
  }
  var notes = document.querySelectorAll('article.note[data-nid]');
  var doneN = 0;
  notes.forEach(function(n){ if (DB.notes[n.dataset.nid] && DB.notes[n.dataset.nid].done) doneN++; });
  tot += notes.length; good += doneN;
  return tot ? Math.round(good / tot * 100) : 0;
}
function refreshProgress(){
  var p = overallProgress();
  var r = document.getElementById('ring');
  r.style.setProperty('--p', p);
  document.getElementById('ringTxt').textContent = p + '%';
  for (var di = 0; di < DECKS.length; di++){
    var m = deckMastery(di);
    var bar = document.getElementById('dbar-' + di), txt = document.getElementById('dtxt-' + di);
    if (bar) bar.style.width = m + '%';
    if (txt) txt.textContent = 'zvládnuto ' + m + '%';
  }
}

/* ── Theme ── */
var themeBtn = document.getElementById('themeBtn');
function setTheme(t){ document.documentElement.dataset.theme = t; themeBtn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('sbx_theme', t); } catch(e){} }
setTheme((function(){
  var sys = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try { return localStorage.getItem('sbx_theme') || sys; } catch(e){ return sys; }
})());
themeBtn.onclick = function(){ setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); };

// Prepinac Dokument / Nastenka. Bez sablonovych retezcu: cely tenhle <script>
// je uvnitr template literalu, backtick i dolar-slozena zavorka by ho rozbily.
var boardView = document.getElementById('boardView');
var docView   = document.getElementById('docView');
var viewBtn   = document.getElementById('viewBtn');
function setView(v){
  if (!boardView || !docView) return;
  var board = v === 'board';
  boardView.hidden = !board;
  docView.style.display = board ? 'none' : '';
  if (viewBtn) viewBtn.textContent = board ? 'Dokument' : 'Nástěnka';
  try { localStorage.setItem(STORE_KEY + ':view', v); } catch(e){}
}
function toggleView(){ setView(boardView && boardView.hidden ? 'board' : 'doc'); }

// ── Ctecka navodu: jedna kapitola, sipky dal, zpet, mapa ──────
// Bez sablonovych retezcu (backtick ani dolar-slozena) — cely tenhle <script>
// je uvnitr template literalu v room-export.js.
var GHIST = {};                       // gid -> zasobnik predchozich kapitol

function gPages(gid){ return document.querySelector('.gpages[data-gid="' + gid + '"]'); }

function gShow(gid, pid, push){
  var wrap = gPages(gid);
  if (!wrap) return;
  var pages = wrap.querySelectorAll('.gpage');
  var cur = wrap.querySelector('.gpage.on');
  if (push && cur && cur.getAttribute('data-pid') !== pid) {
    (GHIST[gid] = GHIST[gid] || []).push(cur.getAttribute('data-pid'));
  }
  var found = null;
  for (var i = 0; i < pages.length; i++) {
    var on = pages[i].getAttribute('data-pid') === pid;
    pages[i].classList.toggle('on', on);
    if (on) found = pages[i];
  }
  if (!found && pages.length) { pages[0].classList.add('on'); found = pages[0]; }
  wrap.classList.remove('all');
  var allBtn = document.querySelector('[data-gall="' + gid + '"]');
  if (allBtn) allBtn.classList.remove('on');

  var map = document.querySelector('.gmap[data-gid="' + gid + '"]');
  if (map) {
    var cards = map.querySelectorAll('.gm-card');
    for (var j = 0; j < cards.length; j++) {
      cards[j].classList.toggle('on', cards[j].getAttribute('data-goto') === gid + '|' + pid);
    }
  }
  var back = document.querySelector('[data-gback="' + gid + '"]');
  if (back) back.disabled = !(GHIST[gid] && GHIST[gid].length);
  var crumbs = document.querySelector('[data-crumbs="' + gid + '"]');
  if (crumbs && found) {
    var hist = (GHIST[gid] || []).slice();
    // Kdyz posledni krok vedl zpatky na tu kapitolu, na ktere prave jsem,
    // nevypisuj ji v drobeckach dvakrat za sebou.
    while (hist.length && hist[hist.length - 1] === pid) hist.pop();
    var trail = hist.slice(-2).map(function(id){
      var el = wrap.querySelector('.gpage[data-pid="' + id + '"]');
      return el ? el.querySelector('.gpage-h').textContent.trim() : '';
    }).filter(Boolean);
    var here = found.querySelector('.gpage-h').textContent.trim();
    crumbs.innerHTML = '';
    trail.forEach(function(t){ crumbs.appendChild(document.createTextNode(t + '  ›  ')); });
    var b = document.createElement('b'); b.textContent = here; crumbs.appendChild(b);
  }
  return found;
}

document.addEventListener('click', function(e){
  var go = e.target.closest ? e.target.closest('[data-goto]') : null;
  if (go) {
    e.preventDefault();
    var parts = go.getAttribute('data-goto').split('|');
    var el = gShow(parts[0], parts[1], true);
    var map = document.querySelector('.gmap[data-gid="' + parts[0] + '"]');
    if (map && go.classList.contains('gm-card')) map.hidden = true;
    if (el) el.scrollIntoView({ block: 'nearest' });
    return;
  }
  var bk = e.target.closest ? e.target.closest('[data-gback]') : null;
  if (bk) {
    var gid = bk.getAttribute('data-gback');
    var prev = (GHIST[gid] || []).pop();
    if (prev) gShow(gid, prev, false);
    return;
  }
  var mp = e.target.closest ? e.target.closest('[data-gmap]') : null;
  if (mp) {
    var g2 = mp.getAttribute('data-gmap');
    var m2 = document.querySelector('.gmap[data-gid="' + g2 + '"]');
    if (m2) { m2.hidden = !m2.hidden; mp.classList.toggle('on', !m2.hidden); }
    return;
  }
  var al = e.target.closest ? e.target.closest('[data-gall]') : null;
  if (al) {
    var g3 = al.getAttribute('data-gall');
    var w3 = gPages(g3);
    if (w3) { var on = w3.classList.toggle('all'); al.classList.toggle('on', on); }
    return;
  }
});

// Prvni kapitola kazdeho navodu (hlavni, jinak prvni v poradi).
(function(){
  var wraps = document.querySelectorAll('.gpages');
  for (var i = 0; i < wraps.length; i++) {
    var gid = wraps[i].getAttribute('data-gid');
    var main = wraps[i].querySelector('.gpage.is-main') || wraps[i].querySelector('.gpage');
    if (main) gShow(gid, main.getAttribute('data-pid'), false);
  }
})();
if (boardView) {
  try { if (localStorage.getItem(STORE_KEY + ':view') === 'board') setView('board'); } catch(e){}
  // Klik na listecek na plose skoci na poznamku v dokumentu a zvyrazni ji.
  boardView.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('[data-go]') : null;
    if (!b) return;
    var el = document.getElementById(b.getAttribute('data-go'));
    setView('doc');
    if (!el) return;
    var fold = el.closest('.folder');
    if (fold && fold.classList.contains('collapsed')) fold.classList.remove('collapsed');
    el.scrollIntoView({ block: 'center' });
    el.classList.add('flash');
    setTimeout(function(){ el.classList.remove('flash'); }, 1600);
  });
}

/* ── Note flags: learned / starred ── */
function applyNoteFlags(){
  document.querySelectorAll('article.note[data-nid]').forEach(function(n){
    var f = DB.notes[n.dataset.nid] || {};
    n.classList.toggle('is-done', !!f.done);
    n.classList.toggle('is-star', !!f.star);
  });
  refreshProgress();
}
document.addEventListener('click', function(e){
  var d = e.target.closest ? e.target.closest('[data-done]') : null;
  var s = e.target.closest ? e.target.closest('[data-star]') : null;
  if (d){ var id = d.getAttribute('data-done'); DB.notes[id] = DB.notes[id] || {}; DB.notes[id].done = !DB.notes[id].done; save(); applyNoteFlags(); }
  if (s){ var i2 = s.getAttribute('data-star'); DB.notes[i2] = DB.notes[i2] || {}; DB.notes[i2].star = !DB.notes[i2].star; save(); applyNoteFlags(); }
});
var ONLY_UNLEARNED = false;
function toggleUnlearned(){
  ONLY_UNLEARNED = !ONLY_UNLEARNED;
  document.getElementById('filtBtn').textContent = ONLY_UNLEARNED ? 'Zobrazit vše' : 'Jen nenaučené';
  applyFilter();
}

/* ── Fold a folder — subfolders are following siblings with a bigger depth ── */
function folderDepth(sec){ return parseInt(sec.getAttribute('data-depth'), 10) || 0; }
function toggleFolder(h){
  var sec = h.parentNode, close = !sec.classList.contains('collapsed');
  sec.classList.toggle('collapsed', close);
  var d = folderDepth(sec), n = sec.nextElementSibling;
  while (n && n.classList.contains('folder') && folderDepth(n) > d){
    n.style.display = close ? 'none' : '';
    n.classList.remove('collapsed');
    n = n.nextElementSibling;
  }
}

/* ── Filtr Jen nenaučené ── */
function applyFilter(){
  var any = false;
  document.querySelectorAll('article.note').forEach(function(n){
    var hit = true;
    if (ONLY_UNLEARNED && n.dataset.nid){
      var f = DB.notes[n.dataset.nid] || {};
      if (f.done) hit = false;
    }
    n.style.display = hit ? '' : 'none';
    if (hit) any = true;
  });
  var secs = [].slice.call(document.querySelectorAll('section.folder'));
  var keep = secs.map(function(s){
    var vis = false;
    s.querySelectorAll('article.note').forEach(function(n){ if (n.style.display !== 'none') vis = true; });
    return vis;
  });
  /* walk backwards so a parent inherits visibility from its descendants */
  for (var i = secs.length - 1; i >= 0; i--){
    if (!keep[i]) continue;
    var d = folderDepth(secs[i]);
    for (var j = i - 1; j >= 0 && d > 0; j--){
      if (folderDepth(secs[j]) < d){ keep[j] = true; d = folderDepth(secs[j]); }
    }
  }
  secs.forEach(function(s, i){ s.style.display = keep[i] ? '' : 'none'; });
  document.getElementById('noHits').style.display = (any || document.querySelector('.fc')) ? 'none' : 'block';
}

/* ── Hledání jako v místnosti: seznam výsledků s úryvkem, po kliknutí zvýrazněné výskyty a 1 / 5 ▲▼.
   Výskyty se počítají po textových uzlech, stejně jako je pak označí qMark. ── */
function norm(s){ return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function qEsc(s){ var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
var qInput = document.getElementById('q'), qPanel = document.getElementById('qPanel');
var findBar = document.getElementById('findBar'), findSide = document.getElementById('findSide');
var QI = null, QHITS = [], FINDX = null;   // FINDX: { q, hit, idx, marks }
var Q_SKIP = '.ntools, .nmeta, .gbar, .gmap, .gpage-links, .gpage-in, script, style';

function qNodes(root){
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function(n){
    return n.parentElement.closest(Q_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
  } }), out = [];
  while (w.nextNode()) out.push(w.currentNode);
  return out;
}
function qIndex(){
  if (QI) return QI;
  QI = [];
  var add = function(el, title, card){
    var parts = qNodes(el).map(function(n){ return n.data; });
    var text = parts.join(' ').replace(/\\s+/g, ' ').trim();
    QI.push({ el: el, title: title, card: card, nparts: parts.map(norm), parts: parts, text: text, ntext: norm(text), njoin: norm(parts.join('')) });
  };
  document.querySelectorAll('article.note').forEach(function(n){
    var h = n.querySelector('h3');
    add(n, (h && h.textContent.trim()) || '(bez názvu)', false);
  });
  document.querySelectorAll('.fc').forEach(function(c){
    var front = c.querySelector('.fc-front'), dk = c.closest('.deck'), dh = dk && dk.querySelector('h3');
    add(c, ((dh && dh.firstChild && dh.firstChild.data.trim()) || 'Kartička') + ' · ' + ((front && front.textContent.trim().slice(0, 50)) || ''), true);
  });
  return QI;
}
function qHits(q){
  var nq = norm(q.trim());
  if (!nq) return [];
  var hits = [];
  qIndex().forEach(function(it){
    var count = 0;
    it.nparts.forEach(function(p, i){
      if (p.length !== it.parts[i].length) return;
      for (var at = p.indexOf(nq); at !== -1; at = p.indexOf(nq, at + nq.length)) count++;
    });
    if (!count && it.njoin.indexOf(nq) === -1) return;
    var pos = Math.max(0, it.ntext.indexOf(nq)), start = Math.max(0, pos - 32), end = Math.min(it.text.length, pos + 80);
    var snip = it.ntext.indexOf(nq) === -1 ? qEsc(it.text.slice(0, 110))
      : (start > 0 ? '…' : '') + qEsc(it.text.slice(start, pos)) + '<mark>' + qEsc(it.text.slice(pos, pos + nq.length)) + '</mark>' + qEsc(it.text.slice(pos + nq.length, end)) + (end < it.text.length ? '…' : '');
    hits.push({ it: it, count: count, snip: snip });
  });
  return hits;
}
function qRow(h, i, on){
  var c = h.it.el.style.getPropertyValue('--nc');
  return '<button type="button" class="qh' + (on ? ' on' : '') + '" data-qi="' + i + '"' + (c ? ' style="--nc:' + qEsc(c) + '"' : '') + '>' +
    '<span class="qh-t"><span>' + qEsc(h.it.title) + '</span>' + (h.count > 1 ? '<b>' + h.count + '×</b>' : '') + '</span>' +
    '<span class="qh-s">' + h.snip + '</span></button>';
}
function qRenderPanel(){
  var q = qInput.value;
  if (!q.trim()){ qPanel.hidden = true; return; }
  QHITS = qHits(q);
  var html = '', firstCard = true;
  if (!QHITS.length) html = '<div class="qh-note">Nic nenalezeno.</div>';
  QHITS.slice(0, 40).forEach(function(h, i){
    if (h.it.card && firstCard){ html += '<div class="qh-group">Kartičky</div>'; firstCard = false; }
    html += qRow(h, i);
  });
  if (QHITS.length > 40) html += '<div class="qh-note">…a další (' + (QHITS.length - 40) + ')</div>';
  qPanel.innerHTML = html;
  qPanel.hidden = false;
}
function qMark(root, q){
  var nq = norm(q.trim()), out = [];
  if (!nq) return out;
  qNodes(root).forEach(function(node){
    var n = norm(node.data);
    if (n.length !== node.data.length) return;
    var at = n.indexOf(nq), cur = node, base = 0;
    while (at !== -1){
      var hit = cur.splitText(at - base), rest = hit.splitText(nq.length), m = document.createElement('mark');
      m.className = 'find-hit';
      hit.parentNode.replaceChild(m, hit);
      m.appendChild(hit);
      out.push(m);
      base = at + nq.length;
      cur = rest;
      at = n.indexOf(nq, base);
    }
  });
  return out;
}
function qUnmark(){
  if (!FINDX) return;
  var el = FINDX.hit.it.el;
  el.querySelectorAll('mark.find-hit').forEach(function(m){ m.parentNode.replaceChild(m.firstChild, m); });
  el.normalize();
}
/* Poznámka může být ve sbalené složce, skrytá filtrem nebo v jiné kapitole návodu */
function qReveal(el){
  setView('doc');
  if (ONLY_UNLEARNED && el.style.display === 'none') toggleUnlearned();
  var sec = el.closest('section.folder');
  if (!sec) return;
  var d = folderDepth(sec), chain = [sec];
  for (var p = sec.previousElementSibling; p && p.classList.contains('folder') && d > 0; p = p.previousElementSibling){
    if (folderDepth(p) < d){ chain.unshift(p); d = folderDepth(p); }
  }
  chain.forEach(function(s){ if (s.classList.contains('collapsed')) toggleFolder({ parentNode: s }); });
}
function qShowCurrent(){
  var F = FINDX, el = F.hit.it.el, cnt = document.getElementById('fbCount');
  if (!F.marks.length){
    cnt.textContent = '';
    el.scrollIntoView({ block: 'center' });
    el.classList.add('flash');
    setTimeout(function(){ el.classList.remove('flash'); }, 1600);
    return;
  }
  F.idx = (F.idx + F.marks.length) % F.marks.length;
  F.marks.forEach(function(m, i){ m.classList.toggle('find-cur', i === F.idx); });
  var cur = F.marks[F.idx];
  cnt.textContent = (F.idx + 1) + ' / ' + F.marks.length;
  var pg = cur.closest('.gpage'), wrap = pg && pg.closest('.gpages');
  if (pg && !pg.classList.contains('on') && !wrap.classList.contains('all')) gShow(wrap.getAttribute('data-gid'), pg.getAttribute('data-pid'), false);
  if (F.hit.it.card) el.classList.toggle('flip', !!cur.closest('.fc-back'));
  cur.scrollIntoView({ block: 'center' });
}
function qRenderSide(){
  var head = '<div class="toc-h">Nalezeno: ' + QHITS.length + '</div>';
  findSide.innerHTML = head + QHITS.slice(0, 60).map(function(h, i){ return qRow(h, i, h === FINDX.hit); }).join('');
  findSide.hidden = false;
  findSide.parentNode.classList.add('finding');
  // Jen uvnitř postranního panelu: scrollIntoView by zrušil posun stránky na výskyt
  var on = findSide.querySelector('.on'), toc = findSide.parentNode;
  if (on) toc.scrollTop += on.getBoundingClientRect().top - toc.getBoundingClientRect().top - 60;
}
function qOpen(hit){
  qUnmark();
  qPanel.hidden = true;
  FINDX = { q: qInput.value, hit: hit, idx: 0, marks: [] };
  qReveal(hit.it.el);
  FINDX.marks = qMark(hit.it.el, FINDX.q);
  document.getElementById('fbTitle').textContent = hit.it.title;
  findBar.hidden = false;
  qShowCurrent();
  qRenderSide();
}
function qStep(d){
  if (!FINDX || !FINDX.marks.length) return;
  FINDX.idx += d;
  qShowCurrent();
}
function qCloseFind(){
  qUnmark();
  FINDX = null;
  findBar.hidden = true;
  findSide.hidden = true;
  findSide.parentNode.classList.remove('finding');
}
qInput.addEventListener('input', function(){
  if (FINDX) qCloseFind();
  qRenderPanel();
});
qInput.addEventListener('focus', function(){ if (!FINDX) qRenderPanel(); });
qInput.addEventListener('keydown', function(e){
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (FINDX && qPanel.hidden) qStep(e.shiftKey ? -1 : 1);
  else if (QHITS.length && !qPanel.hidden) qOpen(QHITS[0]);
});
document.getElementById('fbPrev').addEventListener('click', function(){ qStep(-1); });
document.getElementById('fbNext').addEventListener('click', function(){ qStep(1); });
document.getElementById('fbClose').addEventListener('click', function(){ qCloseFind(); qInput.value = ''; });
document.addEventListener('click', function(e){
  var row = e.target.closest ? e.target.closest('[data-qi]') : null;
  if (row){ qOpen(QHITS[+row.getAttribute('data-qi')]); return; }
  if (e.target !== qInput && !(e.target.closest && e.target.closest('#qPanel'))) qPanel.hidden = true;
});

/* ── Flip all cards in a deck ── */
function flipAll(btn){
  var deck = btn.closest('.deck'), cards = deck.querySelectorAll('.fc');
  var anyUnflipped = false;
  cards.forEach(function(c){ if (!c.classList.contains('flip')) anyUnflipped = true; });
  cards.forEach(function(c){ c.classList.toggle('flip', anyUnflipped); });
}

/* ── Shared overlay plumbing ── */
var S = null;   /* current session */
function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
function openOv(title){
  document.getElementById('ovTitle').textContent = title;
  document.getElementById('ov').style.display = 'flex';
}
function closeOv(){ document.getElementById('ov').style.display = 'none'; S = null; }
function setBar(p){ document.getElementById('bar').style.width = Math.max(0, Math.min(100, p)) + '%'; }
function ovBody(html){ document.getElementById('ovBody').innerHTML = html; }
function ovActions(html){ document.getElementById('ovActions').innerHTML = html; }
function ovScore(txt){ document.getElementById('ovScore').textContent = txt; }
function pre(txt){ var p = document.createElement('pre'); p.className = 'code-block'; var c = document.createElement('code'); c.textContent = txt; p.appendChild(c); return p; }
/* Otázka napsaná jako komentář pod kódem („// Co vypíše …?“) jde nad kód */
function splitCodeQ(code){
  var lines = String(code || '').replace(/\\s+$/, '').split('\\n'), q = [];
  function take(i){ var m = lines[i].trim().match(/^(?:\\/\\/+|#|--)\\s*(.*)$/); return m && m[1] ? m[1] : null; }
  while (lines.length && take(lines.length - 1) !== null){ q.unshift(take(lines.length - 1)); lines.pop(); }
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  var question = q.join(' ').trim();
  if (question.indexOf('?') === -1 || !lines.length) return { code: String(code || ''), q: '' };
  return { code: lines.join('\\n'), q: question };
}
function setQ(card){
  var box = document.createElement('div');
  box.id = 'qText';
  if (card.frontLang){
    var sp = splitCodeQ(card.front);
    if (sp.q){ var h = document.createElement('div'); h.className = 'code-q'; h.textContent = sp.q; box.appendChild(h); }
    box.appendChild(pre(sp.code));
  }
  else box.textContent = card.front;
  var body = document.getElementById('ovBody');
  body.innerHTML = '';
  body.appendChild(box);
  return body;
}

/* Pools in, random subset out — option count moves per attempt */
function optionsFor(card, allCards){
  var corr = [card.back].concat(card.corrects || []).filter(function(v,i,a){ return v && a.indexOf(v) === i; });
  var pool = (card.distractors || []).slice();
  if (pool.length < 3 && allCards){
    pool = pool.concat(allCards.filter(function(c){ return c !== card && c.back; }).map(function(c){ return c.back; }));
  }
  pool = pool.filter(function(v,i,a){ return v && a.indexOf(v) === i && corr.indexOf(v) === -1; });
  var nC = corr.length > 1 ? rnd(2, Math.min(corr.length, 3)) : 1;
  var want = corr.length > 1 ? rnd(2, 5) : (pool.length >= 4 ? rnd(3, Math.min(5, pool.length)) : 3);
  var nW = Math.max(1, Math.min(want, pool.length));
  return shuffle(
    shuffle(corr).slice(0, nC).map(function(t){ return { text:t, correct:true }; })
      .concat(shuffle(pool).slice(0, nW).map(function(t){ return { text:t, correct:false }; })));
}

/* ── Mode launcher ── */
function startMode(mode, di, pool){
  var dk = DECKS[di];
  var cards = pool || (dk ? dk.cards.map(function(c, i){ return { c:c, di:di, ci:i }; }) : []);
  if (!cards.length){ alert('Žádné kartičky.'); return; }
  if (mode === 'learn'){
    /* Spaced repetition: what is due, weakest first — everything if none is */
    var due = cards.filter(function(x){ return isDue(x.di, x.ci); });
    if (!due.length) due = cards;
    due.sort(function(a,b){ return boxOf(a.di,a.ci) - boxOf(b.di,b.ci); });
    S = { mode:mode, list:due, i:-1, score:0, di:di };
  } else {
    S = { mode:mode, list:shuffle(cards).slice(0, 20), i:-1, score:0, di:di };
  }
  var names = { learn:'Učení', quiz:'Kvíz', write:'Psaní', match:'Párování', exam:'Zkouška' };
  openOv((dk ? dk.name + ' — ' : '') + names[mode]);
  if (mode === 'match') return renderMatch();
  next();
}

function next(){
  if (!S) return;
  S.goNext = null;
  S.i++;
  setBar(S.i / S.list.length * 100);
  ovScore(S.i > 0 ? ('Skóre ' + S.score + ' / ' + S.i) : '');
  if (S.i >= S.list.length) return finish();
  if (S.mode === 'learn') return renderLearn();
  if (S.mode === 'write') return renderWrite();
  return renderQuiz();
}

function finish(){
  var pct = S.list.length ? Math.round(S.score / S.list.length * 100) : 0;
  var mode = S.mode, di = S.di;
  setBar(100);
  ovBody('<div style="text-align:center;padding:18px 0;">' +
    '<div style="font-size:2.2rem;">' + (pct >= 80 ? '🎉' : pct >= 50 ? '👍' : '📖') + '</div>' +
    '<div style="font-weight:700;font-size:1.15rem;margin:8px 0;">' + S.score + ' / ' + S.list.length + ' (' + pct + ' %)</div>' +
    '<div class="hintline">' + (pct >= 80 ? 'Skvělé, tohle už umíš.' : pct >= 50 ? 'Slušné — projdi si, co nesedělo.' : 'Zkus to znovu, ještě to potřebuje čas.') + '</div>' +
    '</div>');
  ovScore('');
  var again = document.createElement('button');
  again.className = 'mainbtn';
  again.textContent = '↻ Znovu';
  again.onclick = function(){ if (mode === 'exam') openExam(); else startMode(mode, di); };
  var close = document.createElement('button');
  close.className = 'subbtn';
  close.textContent = 'Hotovo';
  close.style.marginRight = '8px';
  close.onclick = closeOv;
  var host = document.getElementById('ovActions');
  host.innerHTML = '';
  host.appendChild(close);
  host.appendChild(again);
}

/* ── 1) Learn: flip, then say whether you knew it → Leitner ── */
function renderLearn(){
  var x = S.list[S.i], card = x.c;
  var body = setQ(card);
  var b = document.createElement('div');
  b.className = 'learn-card';
  b.textContent = 'Klikni pro odpověď';
  b.onclick = function(){
    if (b.classList.contains('rev')) return;
    b.innerHTML = '';
    b.classList.add('rev');
    if (card.codeLang) b.appendChild(pre(card.back)); else b.textContent = card.back;
    document.getElementById('learnBtns').style.display = 'flex';
  };
  body.appendChild(b);
  var btns = document.createElement('div');
  btns.className = 'learn-btns';
  btns.id = 'learnBtns';
  btns.style.display = 'none';
  var no = document.createElement('button'); no.className = 'btn-bad'; no.textContent = '✕ Ještě ne';
  var yes = document.createElement('button'); yes.className = 'btn-ok'; yes.textContent = '✓ Umím';
  no.onclick = function(){ grade(x.di, x.ci, false); next(); };
  yes.onclick = function(){ grade(x.di, x.ci, true); S.score++; next(); };
  btns.appendChild(no); btns.appendChild(yes);
  body.appendChild(btns);
  S.flip = function(){ b.onclick(); };
  S.no = no; S.yes = yes;
  ovActions('<span class="hintline"><kbd>Mezerník</kbd> otočit · <kbd>1</kbd> neumím · <kbd>2</kbd> umím</span>');
}

/* ── 2) Quiz: multiple choice, several correct answers possible ── */
function renderQuiz(){
  var x = S.list[S.i], card = x.c;
  var all = DECKS[x.di] ? DECKS[x.di].cards : [];
  var opts = optionsFor(card, all);
  var multi = opts.filter(function(o){ return o.correct; }).length > 1;
  var body = setQ(card);
  if (multi){
    var h = document.createElement('div');
    h.className = 'hintline';
    h.innerHTML = '☑️ Zaškrtni <b>všechny</b> správné — může jich být i víc.';
    body.appendChild(h);
  }
  var box = document.createElement('div');
  body.appendChild(box);
  var done = false;
  function reveal(ok){
    done = true;
    [].forEach.call(box.children, function(el, i){
      el.disabled = true;
      if (opts[i].correct) el.classList.add('ok');
      else if (el.dataset.sel) el.classList.add('bad');
    });
    if (ok) S.score++;
    grade(x.di, x.ci, ok);
    if (ok){ setTimeout(next, 900); return; }
    /* Spatne: nech cas si v klidu precist spravnou odpoved — dal az na klik */
    var v = document.createElement('div');
    v.className = 'verdict bad';
    v.textContent = '✕ Špatně — správná odpověď je zeleně.';
    body.appendChild(v);
    ovActions('<button class="mainbtn" id="cfm">Další →</button>');
    var go = document.getElementById('cfm');
    go.onclick = next;
    S.pickN = null;
    S.goNext = next;                         /* Enter / mezerník = Další */
    /* Na telefonu muze byt Dalsi pod okrajem — dojet k nemu */
    setTimeout(function(){ go.scrollIntoView({ block:'nearest', behavior:'smooth' }); }, 60);
  }
  opts.forEach(function(o, i){
    var b = document.createElement('button');
    b.className = 'qopt' + (card.codeLang ? ' is-code' : '');
    b.textContent = (multi ? '☐  ' : '') + o.text;
    b.onclick = function(){
      if (done) return;
      if (!multi){ b.dataset.sel = '1'; return reveal(o.correct); }
      b.dataset.sel = b.dataset.sel ? '' : '1';
      b.classList.toggle('sel', !!b.dataset.sel);
      b.textContent = (b.dataset.sel ? '☑  ' : '☐  ') + o.text;
      document.getElementById('cfm').disabled = ![].some.call(box.children, function(e){ return e.dataset.sel; });
    };
    box.appendChild(b);
  });
  S.pickN = function(n){ if (!done && box.children[n]) box.children[n].onclick(); };
  if (multi){
    ovActions('<button class="mainbtn" id="cfm" disabled>Potvrdit</button>');
    document.getElementById('cfm').onclick = function(){
      if (done) return;
      reveal(opts.every(function(o, i){ return !!box.children[i].dataset.sel === !!o.correct; }));
    };
  } else ovActions('');
}

/* ── 3) Write: type the answer (diacritics/case/spacing forgiven) ── */
function wnorm(s){ return norm(s).replace(/[^a-z0-9]+/g, ' ').trim(); }
/* Levenshtein: kolik písmen je potřeba změnit/přidat/ubrat */
function editDist(a, b){
  if (Math.abs(a.length - b.length) > 6) return 99;
  var prev = [], cur, i, j;
  for (j = 0; j <= b.length; j++) prev[j] = j;
  for (i = 1; i <= a.length; i++){
    cur = [i];
    for (j = 1; j <= b.length; j++){
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}
/* Krátká slova musí sedět přesně, delší snesou ~1 chybu na 7 písmen (max 4) */
function typoOk(right, mine){
  var n = right.length;
  var tol = n <= 3 ? 0 : n <= 7 ? 1 : Math.min(4, Math.floor(n / 7));
  return tol > 0 && editDist(right, mine) <= tol;
}
function renderWrite(){
  var x = S.list[S.i], card = x.c;
  var body = setQ(card);
  var inp = document.createElement('input');
  inp.id = 'wIn'; inp.placeholder = 'Napiš odpověď…'; inp.autocomplete = 'off';
  body.appendChild(inp);
  var v = document.createElement('div');
  body.appendChild(v);
  var done = false;
  function check(){
    if (done) return;
    done = true;
    var accept = [card.back].concat(card.corrects || []);
    var mine = wnorm(inp.value);
    var exact = mine.length > 0 && accept.some(function(a){ return wnorm(a) === mine; });
    /* Překlep (vedlejší písmeno, chybějící/navíc písmeno) se počítá jako správně */
    var near = !exact && mine.length > 0 && accept.filter(function(a){ return typoOk(wnorm(a), mine); })[0];
    var ok = exact || !!near;
    v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    if (exact) v.textContent = '✓ Správně!';
    else if (near) {
      v.textContent = '✓ Správně, jen malý překlep — přesně: ';
      var sb = document.createElement('b');
      sb.textContent = near;
      v.appendChild(sb);
    }
    else {
      v.textContent = '✕ Správná odpověď: ';
      var strong = document.createElement('b');
      strong.textContent = card.back;
      v.appendChild(strong);
    }
    inp.disabled = true;
    if (ok) S.score++;
    grade(x.di, x.ci, ok);
    ovActions('<button class="mainbtn" id="cfm">Další →</button>');
    document.getElementById('cfm').onclick = next;
  }
  inp.addEventListener('keydown', function(e){
    if (e.key === 'Enter'){ e.preventDefault(); if (done) next(); else check(); }
  });
  ovActions('<button class="mainbtn" id="cfm">Zkontrolovat</button>');
  document.getElementById('cfm').onclick = check;
  setTimeout(function(){ inp.focus(); }, 30);
}

/* ── 4) Match: pair questions with answers ── */
function renderMatch(){
  var pairs = shuffle(S.list).slice(0, 6);
  S.pairs = pairs; S.left = null; S.matched = 0;
  setBar(0);
  var L = shuffle(pairs.map(function(p){ return { t:p.c.front, i:pairs.indexOf(p) }; }));
  var R = shuffle(pairs.map(function(p){ return { t:p.c.back,  i:pairs.indexOf(p) }; }));
  ovBody('<div class="hintline">Spoj otázku se správnou odpovědí.</div>' +
         '<div class="match-grid"><div id="mL"></div><div id="mR"></div></div>');
  function fill(id, arr, side){
    var host = document.getElementById(id);
    arr.forEach(function(o){
      var b = document.createElement('button');
      b.className = 'mitem';
      b.textContent = o.t;
      b.dataset.i = o.i;
      b.dataset.side = side;
      b.style.marginBottom = '8px';
      b.style.width = '100%';
      b.onclick = function(){ pickMatch(b); };
      host.appendChild(b);
    });
  }
  fill('mL', L, 'l'); fill('mR', R, 'r');
  ovActions('');
  ovScore('0 / ' + pairs.length + ' spojeno');
}
function pickMatch(b){
  if (b.classList.contains('gone')) return;
  if (!S.left){ S.left = b; b.classList.add('sel'); return; }
  if (S.left === b){ b.classList.remove('sel'); S.left = null; return; }
  if (S.left.dataset.side === b.dataset.side){ S.left.classList.remove('sel'); S.left = b; b.classList.add('sel'); return; }
  var a = S.left; S.left = null; a.classList.remove('sel');
  if (a.dataset.i === b.dataset.i){
    a.classList.add('gone'); b.classList.add('gone');
    S.matched++; S.score++;
    var p = S.pairs[+a.dataset.i];
    grade(p.di, p.ci, true);
    setBar(S.matched / S.pairs.length * 100);
    ovScore(S.matched + ' / ' + S.pairs.length + ' spojeno');
    if (S.matched === S.pairs.length){ S.list = S.pairs; S.i = S.pairs.length; finish(); }
  } else {
    b.classList.add('wrong'); a.classList.add('wrong');
    setTimeout(function(){ b.classList.remove('wrong'); a.classList.remove('wrong'); }, 320);
  }
}

/* ── Exam: mixed questions from every deck ── */
function openExam(){
  var all = [];
  DECKS.forEach(function(dk, di){ dk.cards.forEach(function(c, ci){ all.push({ c:c, di:di, ci:ci }); }); });
  if (!all.length){ alert('Nejsou žádné kartičky ke zkoušení.'); return; }
  var n = Math.min(20, all.length);
  /* Weakest cards first, then fill up randomly — an exam should hurt where it should */
  var weak = all.slice().sort(function(a,b){ return boxOf(a.di,a.ci) - boxOf(b.di,b.ci); }).slice(0, n);
  S = { mode:'exam', list:shuffle(weak), i:-1, score:0, di:0 };
  openOv('Zkouška — ' + n + ' otázek ze všech balíčků');
  next();
}

/* ── Stats ── */
function openStats(){
  var boxes = [0,0,0,0,0], total = 0;
  DECKS.forEach(function(dk, di){
    dk.cards.forEach(function(c, ci){
      total++;
      var b = boxOf(di, ci);
      if (b >= 1) boxes[Math.min(5,b) - 1]++;
    });
  });
  var acc = DB.answered ? Math.round(DB.correct / DB.answered * 100) : 0;
  var dueNow = 0;
  DECKS.forEach(function(dk, di){ dk.cards.forEach(function(c, ci){ if (isDue(di, ci)) dueNow++; }); });

  /* day streak, counting back from today */
  var streak = 0;
  for (var i = 0; i < 400; i++){
    var d = new Date(Date.now() - i * 86400000).toISOString().slice(0,10);
    if (DB.days[d] && DB.days[d].a) streak++;
    else if (i > 0) break;
  }
  var maxBox = Math.max(1, Math.max.apply(null, boxes));
  var colors = ['#ef4444','#f59e0b','#eab308','#84cc16','#22c55e'];
  var boxHtml = '<div class="boxes">';
  for (var b2 = 0; b2 < 5; b2++){
    boxHtml += '<div style="height:' + Math.round(boxes[b2] / maxBox * 100) + '%;min-height:' + (boxes[b2] ? 5 : 0) + 'px;background:' + colors[b2] + ';">' +
               '<small>' + (b2+1) + ' · ' + boxes[b2] + '</small></div>';
  }
  boxHtml += '</div>';

  var days = '';
  var maxA = 1;
  for (var k = 6; k >= 0; k--){
    var key = new Date(Date.now() - k * 86400000).toISOString().slice(0,10);
    maxA = Math.max(maxA, (DB.days[key] || {a:0}).a);
  }
  days += '<div class="boxes">';
  for (var k2 = 6; k2 >= 0; k2--){
    var dt = new Date(Date.now() - k2 * 86400000);
    var key2 = dt.toISOString().slice(0,10);
    var a = (DB.days[key2] || {a:0}).a;
    days += '<div style="height:' + Math.round(a / maxA * 100) + '%;min-height:' + (a ? 5 : 2) + 'px;background:var(--ac);opacity:' + (a ? 1 : .2) + ';">' +
            '<small>' + ['ne','po','út','st','čt','pá','so'][dt.getDay()] + '</small></div>';
  }
  days += '</div>';

  var deckRows = DECKS.map(function(dk, di){
    var m = deckMastery(di);
    return '<div style="margin:8px 0;"><div style="display:flex;justify-content:space-between;font-size:.82rem;">' +
      '<span>' + dk.name.replace(/&/g,'&amp;').replace(/</g,'&lt;') + '</span><span style="color:var(--muted)">' + m + ' %</span></div>' +
      '<div class="deck-bar" style="margin:4px 0 0;"><div class="deck-bar-fill" style="width:' + m + '%"></div></div></div>';
  }).join('');

  openOv('Můj pokrok');
  setBar(overallProgress());
  ovBody(
    '<div class="stat-row">' +
      '<div class="stat"><b>' + overallProgress() + ' %</b><span>celkem zvládnuto</span></div>' +
      '<div class="stat"><b>' + acc + ' %</b><span>úspěšnost</span></div>' +
      '<div class="stat"><b>' + dueNow + '</b><span>k opakování</span></div>' +
      '<div class="stat"><b>' + streak + '</b><span>dní v řadě</span></div>' +
    '</div>' +
    '<div class="hintline">Krabičky opakování (1 = neumím · 5 = umím jistě)</div>' + boxHtml +
    '<div class="hintline" style="margin-top:22px;">Posledních 7 dní</div>' + days +
    (deckRows ? '<div class="hintline" style="margin-top:22px;">Balíčky</div>' + deckRows : '') +
    '<div class="hintline" style="margin-top:18px;">Pokrok se ukládá v tomto prohlížeči.</div>'
  );
  ovScore(DB.answered + ' odpovědí celkem');
  ovActions('<button class="subbtn" id="rst">Vynulovat pokrok</button>');
  document.getElementById('rst').onclick = function(){
    if (!confirm('Opravdu smazat veškerý postup učení?')) return;
    DB = { cards:{}, notes:{}, days:{}, answered:0, correct:0 };
    save(); applyNoteFlags(); closeOv();
  };
}

/* ── Keyboard ── */
document.addEventListener('keydown', function(e){
  var ovOpen = document.getElementById('ov').style.display === 'flex';
  if (e.key === 'Escape'){
    if (ovOpen) closeOv();
    else if (!qPanel.hidden) qPanel.hidden = true;
    else if (FINDX){ qCloseFind(); qInput.value = ''; }
    return;
  }
  if (!ovOpen){
    if (e.key === '/' && document.activeElement !== document.getElementById('q')){
      e.preventDefault(); document.getElementById('q').focus();
    }
    return;
  }
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  if (!S) return;
  if (S.mode === 'learn'){
    if (e.key === ' '){ e.preventDefault(); if (S.flip) S.flip(); }
    if (e.key === '1' && S.no  && S.no.offsetParent)  S.no.click();
    if (e.key === '2' && S.yes && S.yes.offsetParent) S.yes.click();
    return;
  }
  if ((S.mode === 'quiz' || S.mode === 'exam') && S.goNext && (e.key === 'Enter' || e.key === ' ')){
    e.preventDefault(); var g = S.goNext; S.goNext = null; g(); return;
  }
  if ((S.mode === 'quiz' || S.mode === 'exam') && S.pickN){
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9) S.pickN(n - 1);
  }
});

applyNoteFlags();
refreshProgress();
applyFilter();
</script></body></html>`;
}
