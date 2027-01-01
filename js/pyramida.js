'use strict';
// ═══ pyramida.js — SV kvíz: souboj dvou hráčů o pyramidu políček (název hry je SV_NAME v js/version.js)
// Hráč na tahu si vybere políčko a odpoví na otázku z kartiček. Správně = políčko je jeho. Špatně nebo pozdě =
// soupeř ho může ukrást (bez té vyloučené odpovědi). Když ho nezíská nikdo, je sporné: příště na něm
// odpovídají oba. Vyhrává, kdo svými políčky spojí všechny tři strany (pravidla v js/pyramida-board.js).
//
// Online jako Dobyvatel a ve stejné kolekci: dokument conquest/{id} s kind: 'sv' drží čekárnu i stav, takže
// stačí jeho pravidla Firestore a hra nepotřebuje sb-relay ani RTDB. Řídí ji hostitel: vybírá otázky, hodnotí
// odpovědi a hraje za bota. Druhý hráč zapisuje jen answers.{uid} a req.{uid}. Správná odpověď je do
// vyhodnocení jen v conquest/{id}/secret/q, kam vidí hostitel (a kdo po něm hru převezme).
// Časy se posílají jako délka (st.ms) a každý si je odpočítává od chvíle, kdy krok uviděl. Špatně
// nastavené hodiny v počítači tak nevadí.

const SV_COLORS = ['#14b8a6', '#f43f5e'], SV_SHAPES = ['M0-6A6 6 0 1 1 0 6A6 6 0 1 1 0-6z', 'M0-7.5 7 5H-7z'];   // tvar, ať se hráči dají rozeznat i bez barev
const SV_REVEAL = 4500, SV_PICK = 40e3, SV_GRACE = 1500, SV_MAX_CARDS = 300, SV_MIN_CARDS = 10;
const SV_BOTS = [[0.45, 'lehký'], [0.65, 'střední'], [0.85, 'těžký']];
let MY_NAME = '', GAME_ID = null, GAME = null, MY_DECKS = null, SEEN = { step: null, at: 0 };
let DECKS = [];                              // pro td-learn.js (balíčky, které se počítají do mého učení)
const G = { cardsOk: 0, cardsBad: 0 };       // pro souhrn chyb z td-learn.js
const FV = firebase.firestore.FieldValue;
const ref = () => db.collection('conquest').doc(GAME_ID);
const isHost = () => !!GAME && GAME.hostUid === ME.uid;
const pname = p => GAME.players?.[p]?.name || 'Hráč';
const pcol = p => GAME.players?.[p]?.color || '#888';
const pshape = p => SV_SHAPES[SV_COLORS.indexOf(pcol(p))] || SV_SHAPES[0];
const shapeHtml = p => `<svg class="sv-shape" viewBox="-8 -8 16 16" role="img" aria-label="${esc(pname(p))}"><title>${esc(pname(p))}</title><path d="${pshape(p)}" fill="${pcol(p)}"/></svg>`;
const other = (st, p) => st.order.find(x => x !== p);
const fail = e => toast('Nepovedlo se: ' + e.message);

function show(s) {
  ['screenHome', 'screenLobby', 'screenGame'].forEach(x => { $(x).hidden = x !== s; });
  $('quitBtn').hidden = !(s === 'screenGame' && GAME?.st && GAME.st.phase !== 'end' && GAME.st.order.includes(ME.uid));
}

/* ═══ Start ═══ */
auth.onAuthStateChanged(user => {
  if (!user) { location.href = 'index.html'; return; }
  if (ME) return;
  ME = user;
  MY_NAME = user.isAnonymous ? 'Host' : (user.displayName || (user.email || '').split('@')[0] || 'Hráč');
  wire();
  GAME_ID = new URLSearchParams(location.search).get('g');
  if (GAME_ID) openGame(); else showHome();
});

function wire() {
  $('createBtn').onclick = createGame;
  $('joinBtn').onclick = () => {
    const v = $('joinCode').value.trim(), id = v.match(/[?&]g=([A-Za-z0-9]+)/)?.[1] || v.replace(/[^A-Za-z0-9]/g, '');
    if (!id) { toast('Vlož odkaz nebo kód hry.'); return; }
    location.href = location.pathname + '?g=' + id;
  };
  $('copyInvite').onclick = async () => {
    try { await navigator.clipboard.writeText($('inviteLink').value); } catch (_) { $('inviteLink').select(); document.execCommand('copy'); }
    toast('Odkaz zkopírován ✓');
  };
  $('addBotBtn').onclick = () => {
    if (!isHost() || Object.keys(GAME.players).length > 1) return;
    const level = +$('botLevel').value;
    ref().update({ ['players.bot' + Date.now().toString(36)]: { name: 'Bot Karel', color: SV_COLORS[1], bot: true, level } }).catch(fail);
  };
  const set = (id, key, map) => { $(id).onchange = () => isHost() && ref().update({ ['settings.' + key]: map($(id).value) }).catch(fail); };
  set('setRows', 'rows', Number); set('setTimer', 'timer', Number);
  set('setHcp', 'hcp', v => { const [p, n] = v.split('|'); return n ? { p, n: +n } : null; });
  $('leaveBtn').onclick = leaveLobby;
  $('startBtn').onclick = () => hostStart();
  $('quitBtn').onclick = async () => {
    if (!await sbConfirm('Vzdát tuhle partii? Vyhraje soupeř.', { ok: 'Vzdát' })) return;
    const st = GAME?.st; if (!st || st.phase === 'end') return;
    if (isHost()) hostEnd(copy(st), other(st, ME.uid), ME.uid);
    else ref().update({ ['req.' + ME.uid]: { quit: GAME.startedAt } }).catch(fail);
  };
  setInterval(updateTimer, 200);
}

/* ═══ Úvod ═══ */
function showHome() {
  show('screenHome');
  if (ME.isAnonymous) { $('createBtn').disabled = true; $('createBtn').textContent = 'Hosté nemůžou zakládat hry'; }
  db.collection('conquest').where('allowedUids', 'array-contains', ME.uid).onSnapshot(snap => {
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(g => g.kind === 'sv' && g.status !== 'end'
      && ((g.playerIds || []).includes(ME.uid) || (g.status === 'lobby' && (g.playerIds || []).length < 2)))
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)).slice(0, 8);
    $('openGames').innerHTML = list.length ? list.map(g => `<a class="dob-open-row" href="?g=${g.id}"><span class="dob-open-name"><b>${esc(g.hostName || 'Hra')}</b>
      <small>${g.status === 'play' ? 'hraje se' : 'čeká na soupeře'}</small></span><span class="btn btn-secondary btn-sm">${(g.playerIds || []).includes(ME.uid) ? 'Vrátit se' : 'Připojit'}</span></a>`).join('')
      : '<div class="dob-muted">Nikdo z přátel teď nečeká na soupeře. Založ hru a pošli mu odkaz.</div>';
  }, () => { $('openGames').innerHTML = '<div class="dob-muted">Hry se nepodařilo načíst.</div>'; });
}
async function createGame() {
  const btn = $('createBtn'); btn.disabled = true;
  try {
    const friends = await mcFriends().catch(() => []);
    const d = db.collection('conquest').doc();
    await d.set({
      kind: 'sv', hostUid: ME.uid, hostName: MY_NAME, status: 'lobby', visibility: 'invite',   // přátelé hru vidí v seznamu, ostatní přes odkaz
      allowedUids: [ME.uid, ...friends], playerIds: [ME.uid], createdAt: FV.serverTimestamp(),
      settings: { rows: 6, timer: 30, hcp: null },
      players: { [ME.uid]: { name: MY_NAME, color: SV_COLORS[0] } },
      deckPerm: {}, decks: [], answers: {}, req: {},
    });
    location.href = location.pathname + '?g=' + d.id;
  } catch (e) { toast('Hru se nepodařilo založit: ' + e.message); btn.disabled = false; }
}

/* ═══ Otevření hry ═══ */
let JOINING = false;
function openGame() {
  const home = () => setTimeout(() => { location.href = location.pathname; }, 1500);
  ref().onSnapshot(snap => {
    if (!snap.exists) { afkStop(); toast('Hra už neexistuje.'); home(); return; }
    GAME = { id: snap.id, ...snap.data() };
    if (GAME.kind !== 'sv') { location.href = 'dobyvatel.html?g=' + GAME_ID; return; }
    const inGame = (GAME.playerIds || []).includes(ME.uid);
    if (!inGame && GAME.status !== 'lobby') { toast('Tahle partie už se hraje.'); home(); return; }
    if (!inGame) {
      if (JOINING) return;
      if ((GAME.playerIds || []).length >= 2) { toast('Hra je plná, hrají ji jen dva.'); home(); return; }
      JOINING = true;
      ref().update({ playerIds: FV.arrayUnion(ME.uid), ['players.' + ME.uid]: { name: MY_NAME, color: SV_COLORS[1] } })
        .catch(e => toast('Připojení se nepovedlo: ' + e.message)).finally(() => { JOINING = false; });
      return;
    }
    const st = GAME.st;
    if (st && SEEN.step !== st.step) SEEN = { step: st.step, at: Date.now() };
    if (GAME.status === 'lobby' || !st) renderLobby(); else { startLearn(); renderGame(st); }
    afk();
    if (isHost()) hostOnSnapshot();
  }, e => { toast('Hru se nepodařilo otevřít: ' + e.message); });
}

/* ═══ Čekárna ═══ */
async function leaveLobby() {
  try {
    if (isHost()) await ref().delete();
    else await ref().update({ playerIds: FV.arrayRemove(ME.uid), ['players.' + ME.uid]: FV.delete() });
  } catch (_) { /* hra už je pryč */ }
  location.href = location.pathname;
}
function renderLobby() {
  show('screenLobby');
  const host = isHost(), players = Object.entries(GAME.players || {}), s = GAME.settings || {};
  $('lobbyCount').textContent = players.length + '/2';
  $('lobbyPlayers').innerHTML = players.map(([id, p]) => `<div class="dob-player">${shapeHtml(id)}
      <span class="dob-pname">${esc(p.name)}<small>${p.bot ? ' · ' + (SV_BOTS.find(b => b[0] === p.level)?.[1] || 'bot') : ''}${id === GAME.hostUid ? ' · hostitel' : ''}${id === ME.uid ? ' (ty)' : ''}</small></span>
      ${host && id !== GAME.hostUid ? `<button type="button" class="icon-btn dob-kick" data-kick="${esc(id)}" title="Odebrat" aria-label="Odebrat">✕</button>` : ''}</div>`).join('')
    + (players.length < 2 ? '<div class="dob-player sv-empty">Čeká se na soupeře…</div>' : '');
  $('lobbyPlayers').querySelectorAll('[data-kick]').forEach(b => { b.onclick = () => dropPlayer(b.dataset.kick).catch(fail); });
  $('botRow').hidden = !host || players.length > 1;
  $('inviteLink').value = location.origin + location.pathname + '?g=' + GAME_ID;
  $('setRows').value = s.rows || 6; $('setTimer').value = s.timer || 30;
  $('setHcp').innerHTML = '<option value="">Nikdo</option>' + players.map(([id, p]) => [1, 2, 3, 4].map(n => `<option value="${esc(id)}|${n}">${esc(p.name)}: ${n} ${czN(n, 'políčko', 'políčka', 'políček')}</option>`).join('')).join('');
  $('setHcp').value = s.hcp && GAME.players[s.hcp.p] ? s.hcp.p + '|' + s.hcp.n : '';
  ['setRows', 'setTimer', 'setHcp'].forEach(x => { $(x).disabled = !host; });

  const decks = GAME.decks || [], total = decks.reduce((a, d) => a + (d.count || 0), 0), edit = host || !!GAME.deckPerm?.[ME.uid];
  $('poolCount').textContent = `${total} ${czN(total, 'kartička', 'kartičky', 'kartiček')}`;
  $('poolList').innerHTML = decks.length ? decks.map(d => `<div class="dob-pool-row"><span>🃏 <b>${esc(d.name)}</b> <small>${d.count} · přidal(a) ${esc(d.byName || '')}</small></span>${edit ? `<button type="button" class="icon-btn" data-rm="${esc(d.id)}" title="Odebrat" aria-label="Odebrat">✕</button>` : ''}</div>`).join('')
    : '<div class="dob-muted">Zatím žádné. Přidat je můžete oba.</div>';
  $('poolList').querySelectorAll('[data-rm]').forEach(b => { b.onclick = () => removeDeck(b.dataset.rm); });
  $('myDecksWrap').hidden = !edit;
  if (edit) renderMyDecks();
  $('startBtn').hidden = !host;
  $('startBtn').disabled = STARTING || players.length !== 2 || total < SV_MIN_CARDS;
  $('startHint').textContent = !host ? 'Čeká se, až hostitel spustí hru…' : players.length < 2 ? 'Pošli soupeři odkaz, nebo přidej bota.' : total < SV_MIN_CARDS ? `Přidejte kartičky, aspoň ${SV_MIN_CARDS}.` : '';
}
function dropPlayer(id) {
  return ref().update({ ['players.' + id]: FV.delete(), ...(GAME.players[id]?.bot ? {} : { playerIds: FV.arrayRemove(id) }) });
}
let DECKS_FOR = '';
async function renderMyDecks() {
  const el = $('myDecks');
  if (!MY_DECKS) {
    if (renderMyDecks.busy) return;
    renderMyDecks.busy = true;
    try { MY_DECKS = DECKS = await mcLoadDecks(); } catch (_) { el.innerHTML = '<div class="dob-muted">Balíčky se nepodařilo načíst.</div>'; return; } finally { renderMyDecks.busy = false; }
  }
  const inPool = new Set((GAME.decks || []).map(d => d.id)), key = [...inPool].sort().join();
  if (key === DECKS_FOR && el.querySelector('[data-add]')) return;   // beze změny: nezavírat rozepsané hledání
  DECKS_FOR = key;
  const btn = (d, inSub) => `<button type="button" class="dob-mydeck${inPool.has(d.id) ? ' on' : ''}" data-add="${esc(d.id)}" data-deck-id="${esc(d.id)}" ${inPool.has(d.id) ? 'disabled' : ''}>
      <span>${esc((inSub && d.short) || d.name)}</span><small>${d.cardCount || 0}${d.roomName && !inSub ? ' · ' + esc(d.roomName) : ''}</small><small class="dkf-st" data-dkst></small></button>`;
  el.innerHTML = MY_DECKS.length ? mcDeckGroupsHTML(MY_DECKS, btn, d => inPool.has(d.id), 'Přidat vše') : '<div class="dob-muted">Nemáš žádné balíčky.</div>';
  el.querySelectorAll('[data-add]').forEach(b => { b.onclick = () => addDeck(b); });
  mcWireGroups(el, async box => { for (const b of box.querySelectorAll('[data-add]:not(:disabled)')) if (!b.closest('[hidden]')) await addDeck(b); });
  if (MY_DECKS.length && window.SBDeckFilter) SBDeckFilter.mount(el, MY_DECKS, ME.uid);
}
// Kartičky se do hry zkopírují i s číslem karty, aby si odpověď mohl každý započítat do svého učení
async function addDeck(btn) {
  const deck = MY_DECKS.find(d => d.id === btn.dataset.add); if (!deck) return;
  btn.disabled = true;
  try {
    const cards = (await mcLoadCards([deck], SV_MAX_CARDS)).filter(c => c.f.length <= 1500 && c.b.length <= 500).map(c => ({
      i: c.id, f: c.f, b: c.b, fl: c.fl, cl: c.cl, fi: c.fi && String(c.fi).length < 1000 ? c.fi : null,
      w: c.w.filter(x => x.length <= 500).slice(0, 6), ok: [...c.ok].filter(x => x.length <= 500).slice(0, 6) }));
    if (!cards.length) { toast('V balíčku nejsou kartičky, ze kterých jde udělat otázka.'); btn.disabled = false; return; }
    await ref().collection('pool').doc(deck.id).set({ name: deck.name, by: ME.uid, cards });
    await ref().update({ decks: FV.arrayUnion({ id: deck.id, name: deck.name, count: cards.length, by: ME.uid, byName: MY_NAME }) });
  } catch (e) { fail(e); btn.disabled = false; }
}
async function removeDeck(id) {
  const d = (GAME.decks || []).find(x => x.id === id); if (!d) return;
  try { await ref().update({ decks: FV.arrayRemove(d) }); await ref().collection('pool').doc(id).delete(); } catch (e) { fail(e); }
}

/* ═══ Kdo odpadl (afk.js) ═══ */
function afk() {
  const st = GAME.st;
  if (GAME.status !== 'play' || !st || st.phase === 'end' || !st.order.includes(ME.uid)) { afkStop(); return; }
  afkStart(ref(), ME.uid);
  const people = st.order.map(p => ({ uid: p, name: pname(p), bot: !!GAME.players[p]?.bot }));
  afkRender({ data: GAME, players: people, startedAt: GAME.startedAt });
  const out = afkKickedList(GAME, people, GAME.startedAt)[0];
  if (isHost()) {
    const upd = {};
    if (out) { upd[`players.${out}.bot`] = true; upd[`players.${out}.level`] = 0.65; toast(`Za ${pname(out)} teď hraje bot.`); }
    // kdo se vrátil, hraje zase sám
    st.order.filter(p => p !== out && GAME.players[p]?.bot && GAME.playerIds.includes(p) && (p === ME.uid || !afkInactive(GAME, p, GAME.startedAt)))
      .forEach(p => { upd[`players.${p}.bot`] = false; upd['kick.' + p] = []; });
    if (Object.keys(upd).length) ref().update(upd).catch(() => {});
  } else if (out && out === GAME.hostUid && !afk.taking) {
    afk.taking = true;
    ref().update({ hostUid: ME.uid, [`players.${out}.bot`]: true, [`players.${out}.level`]: 0.65 })
      .then(() => toast('Soupeř odpadl, dohraje za něj bot.')).catch(fail).finally(() => { afk.taking = false; });
  }
}

/* ═══ HOSTITEL: řízení hry ═══ */
const H = { timer: null, busy: false, acted: null, pool: null, loading: null, used: new Set(), sec: null, bots: {} };
let STARTING = false;
const copy = st => JSON.parse(JSON.stringify(st));
const nextStep = (st, ms) => { st.step++; st.ms = ms; return st; };
const addLog = (st, t) => { st.log = [...(st.log || []), t].slice(-12); };

function hostOnSnapshot() {
  if (GAME.status !== 'play') {
    clearInterval(H.timer); H.timer = null;
    if (GAME.status === 'lobby') hostLobby();
    return;
  }
  if (!H.timer) H.timer = setInterval(hostTick, 300);
  hostTick();   // ve schované záložce prohlížeč časovač brzdí, zpráva od soupeře hru posune hned
}
// Nový soupeř smí přidávat kartičky, bot mu uvolní místo a třetí hráč se nevejde
function hostLobby() {
  const upd = {}, guest = GAME.playerIds.find(p => p !== ME.uid);
  GAME.playerIds.filter(p => p !== ME.uid && p !== guest).forEach(p => dropPlayer(p).catch(() => {}));
  if (!guest) return;
  if (GAME.deckPerm?.[guest] === undefined) upd['deckPerm.' + guest] = true;
  Object.keys(GAME.players).filter(p => p !== ME.uid && p !== guest && GAME.players[p].bot).forEach(p => { upd['players.' + p] = FV.delete(); });
  if (Object.keys(upd).length) ref().update(upd).catch(() => {});
}
function hostPool() {
  return H.loading ||= ref().collection('pool').get().then(s => {
    H.pool = s.docs.flatMap(d => (d.data().cards || []).map(c => ({ id: c.i, deckId: d.id, f: c.f, b: c.b, fl: c.fl || null, cl: c.cl || null, fi: c.fi || null, w: c.w || [], ok: new Set([c.b, ...(c.ok || [])]) })));
  }).catch(e => { H.loading = null; throw e; });
}
async function hostStart() {
  const ids = Object.keys(GAME.players);
  if (!isHost() || STARTING || ids.length !== 2) return;
  STARTING = true; $('startBtn').disabled = true;
  try {
    H.loading = null; await hostPool();
    if (H.pool.filter(c => mcOptions(c, H.pool)).length < SV_MIN_CARDS) { toast('Z těchhle kartiček nejde udělat dost otázek se čtyřmi možnostmi. Přidejte další balíček.'); return; }
    Object.assign(H, { used: new Set(), sec: null, bots: {}, acted: null });
    const prev = GAME.st?.first, first = ids.includes(prev) ? ids.find(p => p !== prev) : ids[Math.floor(Math.random() * 2)];   // v odvetě začíná ten druhý
    const hcp = GAME.settings.hcp, gift = hcp && ids.includes(hcp.p) ? { p: hcp.p, n: hcp.n } : null;
    // krok je i u další partie jiný než kterýkoli předchozí, staré odpovědi se do ní nedostanou
    const st = { step: (GAME.st?.step || 0) + 1, ms: SV_PICK, phase: gift ? 'gift' : 'pick', rows: GAME.settings.rows || 6, order: [first, ids.find(p => p !== first)], first, turn: gift ? gift.p : first, gift, own: {}, grey: {}, cell: null, q: null, wrong: null, reveal: null, log: [], n: 0 };
    addLog(st, gift ? `${pname(gift.p)} má náskok: ${gift.n} ${czN(gift.n, 'políčko', 'políčka', 'políček')} bez otázky.` : `Začíná ${pname(first)}.`);
    await ref().update({ status: 'play', st, answers: {}, req: {}, kick: {}, startedAt: Date.now() });
  } catch (e) { fail(e); } finally { STARTING = false; if (GAME.status === 'lobby') renderLobby(); }
}
// Každý krok se zpracuje jen jednou, i když nový stav ze serveru ještě nedorazil
async function hostWrite(st, extra, secret) {
  H.acted = GAME.st.step; H.busy = true;
  try {
    const b = db.batch();
    if (secret) b.set(ref().collection('secret').doc('q'), secret);
    b.update(ref(), { st, ...extra });
    await b.commit();
  } catch (e) { toast('Chyba hry: ' + e.message); H.acted = null; } finally { H.busy = false; }
}
function botReady(st, p, min, max) {
  const k = st.step + p;
  H.bots[k] ||= SEEN.at + min + Math.random() * (max - min);
  return Date.now() >= H.bots[k];
}
const late = st => Date.now() - SEEN.at > st.ms + SV_GRACE;
const reqOf = (st, p) => { const r = GAME.req?.[p]; return r && r.step === st.step ? r : null; };
const ansOf = (st, p) => { const a = GAME.answers?.[p]; return a && a.step === st.step ? a : null; };
const canPick = (st, c) => Number.isInteger(c) && c >= 0 && c < PYB.board(st.rows).cells.length && !st.own[c];

async function hostTick() {
  const st = GAME?.st;
  if (!st || !isHost() || H.busy || GAME.status !== 'play' || st.phase === 'end' || H.acted === st.step || SEEN.step !== st.step) return;
  const quit = st.order.find(p => GAME.req?.[p]?.quit === GAME.startedAt);
  if (quit) return hostEnd(copy(st), other(st, quit), quit);
  if (st.phase === 'gift' || st.phase === 'pick') return hostPick(st);
  if (st.phase === 'reveal') { if (Date.now() - SEEN.at > st.ms) hostAfter(copy(st)); return; }
  // otázka: po obnovení stránky nebo převzetí hry se správná odpověď načte ze secret
  if (!H.sec || H.sec.n !== st.n) {
    H.busy = true;
    try {
      const d = await ref().collection('secret').doc('q').get();
      if (d.exists) { H.sec = d.data(); H.used = new Set(H.sec.used || []); }
    } catch (_) { /* zkusí se znovu */ } finally { H.busy = false; }
    if (H.sec?.n !== st.n && late(st)) { const s = copy(st); s.phase = 'pick'; s.q = null; s.cell = null; hostWrite(nextStep(s, SV_PICK)); }   // otázka se ztratila, vybírá se znovu
    return;
  }
  hostJudge(st);
}
function hostPick(st) {
  const p = st.turn, r = reqOf(st, p), b = PYB.board(st.rows), auto = lvl => PYB.botPick(b, st.own, p, other(st, p), lvl);
  let c = null;
  if (r && canPick(st, r.c)) c = r.c;
  else if (GAME.players[p]?.bot ? botReady(st, p, 900, 2200) : late(st)) c = auto(GAME.players[p]?.level ?? 0.65);
  if (c === null) return;
  const s = copy(st);
  if (st.phase === 'gift') {
    s.own[c] = p; s.gift.n--;
    if (PYB.won(b, s.own, p)) return hostEnd(s, p);
    if (s.gift.n <= 0) { s.gift = null; s.phase = 'pick'; s.turn = s.first; addLog(s, `Teď už se hraje o otázky, začíná ${pname(s.first)}.`); }
    return hostWrite(nextStep(s, SV_PICK));
  }
  hostAsk(s, c);
}
async function hostAsk(s, c) {
  if (!H.pool) { H.busy = true; try { await hostPool(); } catch (_) { return; } finally { H.busy = false; } }
  const key = x => x.deckId + '/' + x.id;
  let card = null, o = null;
  for (let round = 0; round < 2 && !o; round++) {
    for (const x of shuffle(H.pool.filter(x => !H.used.has(key(x))))) { o = mcOptions(x, H.pool); if (o) { card = x; break; } }
    if (!o) H.used.clear();   // všechny už byly, jede se znovu
  }
  if (!o) { toast('Došly otázky.'); return; }
  H.used.add(key(card));
  s.n++; s.cell = c; s.wrong = null; s.reveal = null;
  s.phase = s.grey[c] ? 'both' : 'q';
  s.q = { f: card.f, fl: card.fl, fi: card.fi, cl: card.cl, opts: o.opts };
  H.sec = { n: s.n, correct: o.correct, d: card.deckId, i: card.id, used: [...H.used].slice(-400) };
  hostWrite(nextStep(s, (GAME.settings.timer || 30) * 1000), { answers: {}, req: {} }, H.sec);
}
function hostJudge(st) {
  const right = H.sec.correct, who = st.phase === 'both' ? st.order : [st.phase === 'steal' ? other(st, st.turn) : st.turn];
  const got = {};
  for (const p of who) {
    const a = ansOf(st, p);
    if (a) got[p] = a.v;
    else if (GAME.players[p]?.bot && botReady(st, p, st.phase === 'steal' ? 1500 : 3000, Math.min(st.ms - 1000, st.phase === 'steal' ? 4000 : 9000))) {
      const wrong = st.q.opts.map((_, i) => i).filter(i => i !== right && i !== st.wrong);
      got[p] = Math.random() < (GAME.players[p].level ?? 0.65) ? right : wrong[Math.floor(Math.random() * wrong.length)];
    }
  }
  if (!who.every(p => p in got) && !late(st)) return;
  who.forEach(p => { if (!(p in got)) got[p] = null; });
  const s = copy(st), me = pname(st.turn), opp = other(st, st.turn);
  if (st.phase === 'q' && got[st.turn] !== right) {   // šance pro soupeře, vyloučená odpověď je vidět
    s.phase = 'steal'; s.wrong = got[st.turn]; s.early = { [st.turn]: got[st.turn] };
    return hostWrite(nextStep(s, Math.max(10, Math.round((GAME.settings.timer || 30) / 2)) * 1000));
  }
  const picks = { ...(st.early || {}), ...got };
  // na sporném políčku má při shodě přednost hráč na tahu
  const win = [st.turn, opp].find(p => p in picks && picks[p] === right) || null;
  delete s.early;
  if (win) { s.own[s.cell] = win; delete s.grey[s.cell]; } else s.grey[s.cell] = 1;
  const no = `políčko ${s.cell + 1}`;
  addLog(s, !win ? `${no[0].toUpperCase() + no.slice(1)} nezískal nikdo, je sporné.` : win === st.turn ? `${me} získává ${no}.` : `${pname(win)} bere soupeři ${no}.`);
  s.reveal = { correct: right, picks, win, d: H.sec.d, i: H.sec.i };
  s.phase = 'reveal';
  hostWrite(nextStep(s, win === st.turn && st.phase === 'q' ? SV_REVEAL - 1500 : SV_REVEAL));
}
function hostAfter(s) {
  const w = s.reveal.win;
  if (w && PYB.won(PYB.board(s.rows), s.own, w)) return hostEnd(s, w);
  s.turn = other(s, s.turn); s.phase = 'pick'; s.q = null; s.reveal = null; s.cell = null; s.wrong = null;
  hostWrite(nextStep(s, SV_PICK));
}
function hostEnd(s, win, quit) {
  s.phase = 'end'; s.win = win; s.quit = quit || null; s.q = null; s.cell = null; delete s.early;
  addLog(s, quit ? `${pname(quit)} to vzdává.` : `${pname(win)} spojuje všechny tři strany.`);
  return hostWrite(nextStep(s, 0), { status: 'end' });
}

/* ═══ Učení: odpovědi se počítají do krabiček a po partii je souhrn chyb (td-learn.js) ═══ */
let LEARN_FOR = null;
function startLearn() {
  if (LEARN_FOR === GAME.startedAt) return;
  LEARN_FOR = GAME.startedAt; G.cardsOk = G.cardsBad = 0; DONE_STEP = null;
  tdlStart();
}
let DONE_STEP = null;
function learnReveal(st) {
  if (DONE_STEP === st.step) return;
  DONE_STEP = st.step;
  const r = st.reveal, v = r.picks[ME.uid];
  if (v === undefined || GAME.players[ME.uid]?.bot) return;
  const key = 'sv_q_' + GAME_ID + ME.uid, mark = GAME.startedAt + ':' + st.step;   // obnovení stránky odpověď nezapočítá dvakrát
  try { if (sessionStorage.getItem(key) === mark) return; sessionStorage.setItem(key, mark); } catch (_) { /* nic */ }
  const ok = v === r.correct;
  if (v !== null) G[ok ? 'cardsOk' : 'cardsBad']++;
  tdlAnswer({ id: r.i, deckId: r.d, ...st.q }, v === null ? null : ok, v === null ? null : st.q.opts[v], st.q.opts[r.correct]);
}
function recordResult(st) {
  const key = 'sv_rec_' + GAME_ID + ME.uid;
  try { if (localStorage.getItem(key) === String(GAME.startedAt)) return; localStorage.setItem(key, String(GAME.startedAt)); } catch (_) { /* nic */ }
  if (st.quit !== ME.uid) recordPlayPoints(10 + (st.win === ME.uid ? 30 : 0));
}

/* ═══ Vykreslení ═══ */
const X = (r, c) => 50 * (c - r / 2), Y = r => 44 * r;
let BOARD_ROWS = 0, LAST_Q = '', LAST_STEP = null, SENT = null;
function buildBoard(rows) {
  const b = PYB.board(rows), svg = $('svBoard'), w = 50 * rows + 30;
  svg.setAttribute('viewBox', `${-w / 2} -36 ${w} ${Y(rows - 1) + 72}`);
  const R = rows - 1, side = (x1, y1, x2, y2, i) => `<line class="sv-side" data-side="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const links = b.cells.flatMap(c => c.adj.filter(n => n > c.i).map(n => { const d = b.cells[n]; return `<line class="sv-link" data-l="${c.i}-${n}" x1="${X(c.r, c.c)}" y1="${Y(c.r)}" x2="${X(d.r, d.c)}" y2="${Y(d.r)}"/>`; }));
  svg.innerHTML = side(-27, -14, X(R, 0) - 27, Y(R) + 2, 0) + side(27, -14, X(R, R) + 27, Y(R) + 2, 1) + side(X(R, 0) - 8, Y(R) + 29, X(R, R) + 8, Y(R) + 29, 2)
    + links.join('') + b.cells.map(c => `<g class="sv-cell" data-c="${c.i}" transform="translate(${X(c.r, c.c)},${Y(c.r)})" role="button"><circle class="sv-ring" r="23"/><circle class="sv-dot" r="18"/><path class="sv-mark"/><text y="5"></text></g>`).join('');
  svg.querySelectorAll('[data-c]').forEach(g => {
    const go = () => pick(+g.dataset.c);
    g.onclick = go; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
  BOARD_ROWS = rows;
}
const myPick = st => st.turn === ME.uid && (st.phase === 'pick' || st.phase === 'gift') && SENT !== st.step;
function pick(c) {
  const st = GAME?.st; if (!st || !myPick(st) || !canPick(st, c)) return;
  SENT = st.step; window.sfx?.('click');
  ref().update({ ['req.' + ME.uid]: { step: st.step, c } }).catch(e => { SENT = null; fail(e); renderGame(GAME.st); });
  renderGame(st); $('svBoard').querySelector(`[data-c="${c}"]`).classList.add('target');
}
function answer(v) {
  const st = GAME?.st; if (!st || SENT === st.step) return;
  SENT = st.step; window.sfx?.('click');
  ref().update({ ['answers.' + ME.uid]: { step: st.step, v } }).catch(e => { SENT = null; LAST_Q = ''; fail(e); renderGame(GAME.st); });
  renderQuestion(st, v);
}
function renderGame(st) {
  show('screenGame');
  if (BOARD_ROWS !== st.rows) buildBoard(st.rows);
  const b = PYB.board(st.rows), svg = $('svBoard'), can = myPick(st), winCells = new Set(st.phase === 'end' && !st.quit ? PYB.won(b, st.own, st.win) || [] : []);
  svg.classList.toggle('picking', can);
  b.cells.forEach(({ i }) => {
    const g = svg.querySelector(`[data-c="${i}"]`), p = st.own[i], free = can && !p;
    g.setAttribute('class', 'sv-cell' + (p ? ' own' : '') + (st.grey[i] ? ' grey' : '') + (free ? ' free' : '') + (st.cell === i ? ' target' : '') + (winCells.has(i) ? ' win' : ''));
    g.style.setProperty('--c', p ? pcol(p) : '');
    g.querySelector('text').textContent = p ? '' : st.grey[i] ? '?' : i + 1;
    g.querySelector('path').setAttribute('d', p ? pshape(p) : '');
    g.setAttribute('aria-label', `Políčko ${i + 1}, ${p ? pname(p) : st.grey[i] ? 'sporné' : 'volné'}`);
    if (free) g.setAttribute('tabindex', '0'); else g.removeAttribute('tabindex');
  });
  svg.querySelectorAll('.sv-link').forEach(l => {
    const [x, y] = l.dataset.l.split('-'), p = st.own[x] && st.own[x] === st.own[y] ? st.own[x] : null;
    l.classList.toggle('on', !!p); l.style.stroke = p ? pcol(p) : '';
  });
  $('svScores').innerHTML = (st.order[1] === ME.uid ? [...st.order].reverse() : st.order).map(p => {
    const g = PYB.groups(b, st.own, p)[0], sides = g ? g.sides : [], n = Object.values(st.own).filter(x => x === p).length;
    return `<div class="sv-score${st.phase !== 'end' && activeOf(st).includes(p) ? ' on' : ''}" style="--c:${pcol(p)}">${shapeHtml(p)}
      <span class="sv-sname"><b>${esc(pname(p))}</b><small>${p === ME.uid ? 'ty · ' : GAME.players[p]?.bot ? 'bot · ' : ''}${n} ${czN(n, 'políčko', 'políčka', 'políček')}</small></span>
      <span class="sv-sides" title="Strany spojené jednou skupinou políček">${[0, 1, 2].map(s => `<i class="${s < sides.length ? 'on' : ''}"></i>`).join('')}<small>${sides.length}/3 stran</small></span></div>`;
  }).join('');
  $('svLog').innerHTML = (st.log || []).slice().reverse().map(l => `<div>${esc(l)}</div>`).join('');
  $('svPhase').innerHTML = phaseText(st);
  if (LAST_STEP !== st.step) {
    const was = LAST_STEP; LAST_STEP = st.step;
    if (st.phase === 'reveal') { learnReveal(st); window.sfx?.(ME.uid in st.reveal.picks ? (st.reveal.picks[ME.uid] === st.reveal.correct ? 'ok' : 'bad') : 'place'); }
    else if (st.phase === 'end') { recordResult(st); tdlFlush(); tdlSummary(); if (was !== null) window.sfx?.(st.win === ME.uid ? 'win' : 'lose'); }
    else if (activeOf(st).includes(ME.uid)) window.sfx?.('start');
  }
  renderQuestion(st);
  updateTimer();
}
// Kdo má teď něco udělat
const activeOf = st => (st.phase === 'both' ? st.order : st.phase === 'steal' ? [other(st, st.turn)] : st.phase === 'reveal' ? [] : [st.turn]);
function phaseText(st) {
  const me = st.turn === ME.uid, n = `<b>${esc(pname(st.turn))}</b>`, o = `<b>${esc(pname(other(st, st.turn)))}</b>`;
  switch (st.phase) {
    case 'gift': return me ? `<b>Náskok: vyber si ${st.gift.n} ${czN(st.gift.n, 'políčko', 'políčka', 'políček')}</b> bez otázky.` : `${n} si vybírá náskok (ještě ${st.gift.n}).`;
    case 'pick': return me ? '<b>Jsi na tahu.</b> Vyber si políčko.' : `Na tahu je ${n}, vybírá políčko.`;
    case 'q': return me ? '<b>Odpovídáš ty.</b>' : `Odpovídá ${n}. Mysli taky, při chybě jsi na řadě.`;
    case 'steal': return me ? `${st.wrong === null ? 'Čas vypršel' : 'Špatně'}. Políčko může ukrást ${o}.` : `<b>${st.wrong === null ? 'Soupeř to nestihl' : 'Soupeř chyboval'}. Ukradni políčko!</b>`;
    case 'both': return `<b>Sporné políčko, odpovídáte oba.</b> Při shodě ho bere ${n}.`;
    case 'reveal': { const w = st.reveal.win; return !w ? 'Políčko zůstává sporné.' : w === ME.uid ? '<b>Políčko je tvoje.</b>' : `Políčko získává <b>${esc(pname(w))}</b>.`; }
    default: return 'Konec partie';
  }
}
function renderQuestion(st, chosen) {
  const box = $('svQ'), end = st.phase === 'end';
  $('svEnd').hidden = !end;
  document.body.classList.toggle('sv-asking', !!st.q && !end);
  if (end) { box.innerHTML = ''; LAST_Q = ''; renderEnd(st); return; }
  if (!st.q) { box.innerHTML = ''; LAST_Q = ''; return; }
  const sent = SENT === st.step || !!ansOf(st, ME.uid), key = st.step + '|' + sent;
  if (key === LAST_Q) return;
  LAST_Q = key;
  const r = st.phase === 'reveal' ? st.reveal : null, mine = activeOf(st).includes(ME.uid) && !GAME.players[ME.uid]?.bot, v = chosen ?? ansOf(st, ME.uid)?.v;
  box.innerHTML = `<div class="sv-qtext">${mcQuestionHtml(st.q)}</div><div class="sv-opts">${st.q.opts.map((o, i) => {
    const who = r ? st.order.filter(p => r.picks[p] === i) : [], out = !r && st.wrong === i;
    const cls = r ? (i === r.correct ? ' ok' : who.length ? ' bad' : ' dim') : out ? ' bad' : sent && v === i ? ' chosen' : '';
    return `<button type="button" class="sv-opt${cls}" data-o="${i}"${mine && !sent && !r && !out ? '' : ' disabled'}><span class="sv-let">${'ABCD'[i]}</span><span class="sv-otext">${mcOptionHtml(st.q, o)}</span>${who.map(shapeHtml).join('')}</button>`;
  }).join('')}</div>${!r && mine && sent ? '<div class="dob-sent">Odesláno.</div>' : ''}`;
  box.querySelectorAll('button[data-o]:not(:disabled)').forEach(x => { x.onclick = () => answer(+x.dataset.o); });
  enhanceCode(box);
  if (window.matchMedia('(max-width: 860px)').matches && mine && !sent && !r) box.scrollIntoView({ block: 'nearest' });
}
function renderEnd(st) {
  const iWon = st.win === ME.uid;
  $('svEndTitle').textContent = iWon ? 'Vyhráváš!' : `Vyhrává ${pname(st.win)}`;
  $('svEndDesc').textContent = st.quit ? `${pname(st.quit)} partii vzdal(a).` : `${iWon ? 'Spojil(a) jsi' : 'Soupeř spojil'} všechny tři strany po ${st.n} ${czN(st.n, 'otázce', 'otázkách', 'otázkách')}.`;
  const host = isHost();
  $('svAgain').hidden = $('svLobby').hidden = !host;
  $('svWait').hidden = host;
  $('svAgain').onclick = () => hostStart();
  $('svLobby').onclick = () => ref().update({ status: 'lobby', answers: {}, req: {} }).catch(fail);
}
function updateTimer() {
  const st = GAME?.st, el = $('svTimer'), bar = $('svBar');
  if (!st || GAME.status === 'lobby' || st.phase === 'end' || st.phase === 'reveal') { el.textContent = ''; bar.style.width = '0'; return; }
  const left = Math.max(0, st.ms - (Date.now() - SEEN.at));
  el.textContent = Math.ceil(left / 1000) + ' s';
  bar.style.width = left / st.ms * 100 + '%';
  bar.classList.toggle('low', left < 6000);
}
