// ── Auth guard ─────────────────────────────────────────────────
auth.onAuthStateChanged(user => {
  if (!user) {
    // Preserve a friend-invite link (?addFriend=CODE) through the login
    // round-trip, same mechanism as room.js's invite-link redirect.
    if (window.location.search) localStorage.setItem('sb_pending_redirect', window.location.href);
    window.location.href = 'index.html';
    return;
  }
  init(user);
});

// ── Init ────────────────────────────────────────────────────────
async function init(user) {
  const avatar = document.getElementById('userAvatar');
  document.getElementById('userName').textContent = user.displayName || user.email;
  if (user.photoURL) avatar.innerHTML = `<img src="${esc(user.photoURL)}" alt="">`;
  else avatar.textContent = initial(user.displayName || user.email);

  document.getElementById('logoutBtn').addEventListener('click', () =>
    auth.signOut().then(() => (window.location.href = 'index.html'))
  );

  setupDashHero(user);
  SBPractice.mount(document.getElementById('simsWrap'), user);

  // Aktualizuj profil – vygeneruj friendCode pokud ještě nemá
  db.collection('users').doc(user.uid).get().then(async snap => {
    const existing = snap.exists ? snap.data().friendCode : null;
    // Spaced-repetition progress (quiz.js) feeds "K opakování dnes".
    USER_LEARN = (snap.exists && snap.data().learn) || {};
    renderReview();
    // AI klíče: users/{uid} je čitelný pro KAŽDÉHO přihlášeného (kvůli
    // profilům přátel a členů), takže klíče tam nesmí ležet — čtou se
    // a ukládají do soukromé podkolekce, kam smí jen vlastník účtu.
    await migrateAiKeys(user, snap);
    await loadAiKeys(user);
    // Téma uložené na účtu (localStorage je jen rychlá cache pro version.js)
    const savedTheme = snap.exists ? snap.data().theme : null;
    if (savedTheme != null && savedTheme !== (localStorage.getItem('sb_theme') || '')) {
      applyTheme(savedTheme);
    }
    db.collection('users').doc(user.uid).set({
      displayName: user.displayName || user.email,
      email:       (user.email || '').toLowerCase(),
      photoURL:    user.photoURL || null,
      friendCode:  existing || genCode(),
      updatedAt:   firebase.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  });

  setupSettings(user);

  setupTabs(user);
  initGarden(user);
  setupAllFiles();
  loadRooms(user);
  loadDecks(user);
  loadFriends(user);
  watchRoomInvites(user);
  setupCreate(user);
  setupJoin(user);
  setupNewDeck(user);
  setupAddFriend(user);
  setupEditRoom();
  setupEditDeck();
  setupModalClose();
}

// ── Pozvánky do místností od přátel (roomInvites, posílají se z okna Sdílet v místnosti) ──
// Přijetí otevře místnost přes jednorázový odkaz (tcode) — připojení řeší room-init.js stejně jako u odkazu.
function watchRoomInvites(user) {
  if (user.isAnonymous) return;
  const wrap = document.getElementById('roomInvWrap'), list = document.getElementById('roomInvList');
  if (!wrap) return;
  db.collection('roomInvites').where('toUid', '==', user.uid).where('status', '==', 'pending').onSnapshot(snap => {
    const now = Date.now();
    const invs = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(r => !r.exp || r.exp > now)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
    wrap.hidden = !invs.length;
    list.innerHTML = invs.map(r => `<div class="rinv" style="--rc:${esc(/^#[0-9a-f]{3,8}$/i.test(r.roomColor || '') ? r.roomColor : '#6366f1')}">
        <span class="rinv-text"><b>${esc(r.fromName || 'Přítel')}</b> tě zve do místnosti <b>${esc(r.roomName || 'Místnost')}</b>
          <small>jako ${r.role === 'editor' ? 'editor (můžeš upravovat)' : 'prohlížeč'}${r.exp ? ' · platí do ' + new Date(r.exp).toLocaleDateString('cs-CZ') : ''}</small></span>
        <span class="rinv-acts"><button type="button" class="btn btn-primary" data-rinv-ok="${esc(r.id)}">Připojit se</button>
          <button type="button" class="btn btn-ghost" data-rinv-no="${esc(r.id)}">Odmítnout</button></span></div>`).join('');
    list.querySelectorAll('[data-rinv-ok]').forEach(b => b.addEventListener('click', async () => {
      const r = invs.find(x => x.id === b.dataset.rinvOk); if (!r) return;
      b.disabled = true;
      await db.collection('roomInvites').doc(r.id).update({ status: 'accepted' }).catch(() => {});
      location.href = `room.html?id=${encodeURIComponent(r.roomId)}&tcode=${encodeURIComponent(r.tcode)}`;
    }));
    list.querySelectorAll('[data-rinv-no]').forEach(b => b.addEventListener('click', () =>
      db.collection('roomInvites').doc(b.dataset.rinvNo).update({ status: 'declined' }).then(() => toast('Pozvánka odmítnuta.')).catch(e => toast('Chyba: ' + e.message))));
  }, () => { wrap.hidden = true; });
}

// ── Tabs ────────────────────────────────────────────────────────
function setupTabs(user) {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
      if (btn.dataset.tab === 'flash') loadDecks(user);
      if (btn.dataset.tab === 'games') loadGames(user);
    });
  });
}

// ── Hry ─────────────────────────────────────────────────────────
// Dobyvatel: hry přátel (lobby nebo rozehraná, kde hraju). Zombie Survival:
// otevřené čekárny. Načítá se až při otevření záložky.
// Rozehrané hry přátel: opuštěné (3 h bez pohybu) se neukazují a vlastní se
// samy smažou. ✕ u řádku: zakladatel hru smaže, ostatní ji jen skryjí u sebe.
const GAME_STALE_MS = 3 * 3600e3;
const hiddenGames = () => { try { return new Set(JSON.parse(localStorage.getItem('hidden_games') || '[]')); } catch (_) { return new Set(); } };
function hideGame(key) {
  try { localStorage.setItem('hidden_games', JSON.stringify([...hiddenGames(), key].slice(-200))); } catch (_) { /* nic */ }
}
const lastActive = g => Math.max(g.st?.deadline || 0, g.turnAt || 0, g.startAt || 0, g.createdAt?.toMillis?.() || 0);
// Projde hry jedné kolekce: smaže vlastní opuštěné, vrátí ty, které ukázat.
function liveGames(coll, docs, uid) {
  const hidden = hiddenGames();
  return docs.map(d => ({ id: d.id, ...d.data() })).filter(g => {
    const stale = Date.now() - (lastActive(g) || Date.now()) > GAME_STALE_MS;
    if (stale && g.hostUid === uid && g.status !== 'end') db.collection(coll).doc(g.id).delete().catch(() => {});
    return !stale && !hidden.has(coll + '/' + g.id);
  });
}
function lobbyRow(coll, g, uid, href, title, sub) {
  const mine = (g.playerIds || []).includes(uid), host = g.hostUid === uid;
  return `<div class="game-lobby"><a class="game-lobby-main" href="${href}"><span><b>${esc(title)}</b><small>${sub}</small></span><span class="btn btn-secondary btn-sm">${mine ? 'Vrátit se' : 'Připojit'}</span></a>
    <button type="button" class="game-lobby-x" data-x="${coll}/${g.id}" data-host="${host ? 1 : ''}" title="${host ? 'Ukončit a smazat hru' : 'Skrýt ze seznamu'}" aria-label="${host ? 'Smazat hru' : 'Skrýt'}">✕</button></div>`;
}
function wireLobbyX(el) {
  if (el._xWired) return;
  el._xWired = true;
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    e.preventDefault();
    const [coll, id] = b.dataset.x.split('/');
    const row = b.closest('.game-lobby');
    if (b.dataset.host) {
      confirmDialog('Ukončit a smazat tuhle hru? Zmizí i ostatním hráčům.', () =>
        db.collection(coll).doc(id).delete().then(() => toast('Hra smazána.')).catch(er => toast('Nepodařilo se: ' + er.message)));
    } else { hideGame(coll + '/' + id); row?.remove(); }
  });
}

let _gamesLoaded = false;
function loadGames(user) {
  if (_gamesLoaded) return;
  _gamesLoaded = true;
  setupGameFilters();
  loadDailyCard(user);
  // Šibenice — závody přátel
  const hgl = document.getElementById('hgLobbies');
  db.collection('sibenice').where('allowedUids', 'array-contains', user.uid).onSnapshot(snap => {
    const games = liveGames('sibenice', snap.docs, user.uid)
      .filter(g => g.status === 'lobby' || (g.status === 'play' && (g.playerIds || []).includes(user.uid) && !g.players?.[user.uid]?.done))
      .sort((a, b) => lastActive(b) - lastActive(a)).slice(0, 5);
    wireLobbyX(hgl);
    hgl.innerHTML = games.length ? games.map(g => lobbyRow('sibenice', g, user.uid, `sibenice.html?g=${g.id}`, g.hostName || 'Závod',
      `${(g.words || []).length} slov · ${(g.playerIds || []).length} hráčů · ${g.status === 'play' ? 'běží' : 'čeká'}`)).join('')
      : '<div class="game-empty">Nikdo z přátel teď závod nezaložil.</div>';
  }, () => { hgl.innerHTML = '<div class="game-empty">Nepodařilo se načíst.</div>'; });
  // Pexeso s přáteli: čekárny a rozehrané hry, kam mě někdo pozval
  const pxl = document.getElementById('pxLobbies');
  db.collection('pexeso').where('allowedUids', 'array-contains', user.uid).onSnapshot(snap => {
    const games = liveGames('pexeso', snap.docs, user.uid)
      .filter(g => g.status === 'lobby' || (g.status === 'play' && (g.playerIds || []).includes(user.uid)))
      .sort((a, b) => lastActive(b) - lastActive(a)).slice(0, 5);
    wireLobbyX(pxl);
    pxl.innerHTML = games.length ? games.map(g => lobbyRow('pexeso', g, user.uid, `pexeso.html?g=${g.id}`, g.hostName || 'Hra',
      `${g.pairs || ''} dvojic · ${(g.playerIds || []).length} hráčů · ${g.status === 'play' ? 'hraje se' : 'čeká'}`)).join('')
      : '<div class="game-empty">Nikdo z přátel teď pexeso nezaložil.</div>';
  }, () => { pxl.innerHTML = '<div class="game-empty">Hry se nepodařilo načíst.</div>'; });
  // Blackjack: stoly přátel s volným místem a ty, u kterých sedím
  const bjl = document.getElementById('bjLobbies');
  db.collection('blackjack').where('allowedUids', 'array-contains', user.uid).onSnapshot(snap => {
    const games = liveGames('blackjack', snap.docs, user.uid)
      .filter(g => (g.seats || []).length < 5 || (g.seats || []).includes(user.uid))
      .sort((a, b) => lastActive(b) - lastActive(a)).slice(0, 5);
    wireLobbyX(bjl);
    bjl.innerHTML = games.length ? games.map(g => lobbyRow('blackjack', g, user.uid, `blackjack.html?g=${g.id}`, g.hostName || 'Stůl',
      `${(g.seats || []).length} z 5 míst obsazeno`)).join('')
      : '<div class="game-empty">Nikdo z přátel teď stůl neotevřel.</div>';
  }, () => { bjl.innerHTML = '<div class="game-empty">Stoly se nepodařilo načíst.</div>'; });
  // Obrana království — čekárny bitev přátel (rozehranou bitvu po odchodu vrátit nejde)
  const tdl = document.getElementById('tdLobbies');
  const TD_MAPS = { kralovske_predhradi: 'Královské předhradí', soutok_dvou_rek: 'Soutok dvou řek' };
  db.collection('tdGames').where('allowedUids', 'array-contains', user.uid).onSnapshot(snap => {
    const games = liveGames('tdGames', snap.docs, user.uid).filter(g => g.status === 'lobby')
      .sort((a, b) => lastActive(b) - lastActive(a)).slice(0, 5);
    wireLobbyX(tdl);
    tdl.innerHTML = games.length ? games.map(g => lobbyRow('tdGames', g, user.uid, `obrana.html?g=${g.id}`, g.hostName || 'Bitva',
      `${g.coop ? '🤝 spolu · ' : '⚔️ proti sobě · '}${esc(TD_MAPS[g.map] || '')} · ${(g.playerIds || []).length}/4 hráčů · čeká`)).join('')
      : '<div class="game-empty">Nikdo z přátel teď bitvu nezaložil.</div>';
  }, () => { tdl.innerHTML = '<div class="game-empty">Bitvy se nepodařilo načíst.</div>'; });
  const dob = document.getElementById('dobLobbies'), svl = document.getElementById('svLobbies');
  db.collection('conquest').where('allowedUids', 'array-contains', user.uid).onSnapshot(snap => {
    const all = liveGames('conquest', snap.docs, user.uid);
    // SV kvíz (js/pyramida.js) je ve stejné kolekci s kind: 'sv'
    const svs = all.filter(g => g.kind === 'sv' && g.status !== 'end' && ((g.playerIds || []).includes(user.uid) || (g.status === 'lobby' && (g.playerIds || []).length < 2)))
      .sort((a, b) => lastActive(b) - lastActive(a)).slice(0, 5);
    svl.innerHTML = svs.length ? svs.map(g => lobbyRow('conquest', g, user.uid, `pyramida.html?g=${g.id}`, g.hostName || 'Hra', g.status === 'play' ? 'hraje se' : 'čeká na soupeře')).join('')
      : '<div class="game-empty">Nikdo z přátel teď nečeká na soupeře.</div>';
    wireLobbyX(svl);
    const games = all.filter(g => g.kind !== 'sv')
      .filter(g => (g.status === 'lobby' && g.hostUid !== user.uid) || (g.status !== 'end' && (g.playerIds || []).includes(user.uid)))
      .sort((a, b) => lastActive(b) - lastActive(a)).slice(0, 6);
    const maps = { cesko: 'Česko', nemecko: 'Německo', evropa: 'Evropa', usa: 'USA', svet: 'Svět' };
    dob.innerHTML = games.length ? games.map(g => lobbyRow('conquest', g, user.uid, `dobyvatel.html?g=${g.id}`, g.hostName || 'Hra',
      `${esc(maps[g.settings?.map] || '')} · ${Object.keys(g.players || {}).length} hráčů · ${g.status === 'play' ? 'hraje se' : 'čeká'}`)).join('')
      : '<div class="game-empty">Teď nikdo z přátel nemá otevřenou hru.</div>';
    wireLobbyX(dob);
    updateGamesBadge();
  }, () => { dob.innerHTML = svl.innerHTML = '<div class="game-empty">Hry se nepodařilo načíst.</div>'; });

  const surv = document.getElementById('survivalLobbies');
  const STALE_MS = 3 * 60 * 60 * 1000;
  db.collection('survival_lobbies').where('status', '==', 'waiting').limit(8).onSnapshot(snap => {
    const rows = [];
    snap.forEach(doc => {
      const d = doc.data();
      const ageMs = d.createdAt?.toMillis ? Date.now() - d.createdAt.toMillis() : 0;
      if (d.hostId === user.uid && ageMs > STALE_MS) { doc.ref.delete().catch(() => {}); return; }
      const n = Object.keys(d.players || {}).length;
      rows.push(`<div class="game-lobby"><span><b>🧟 ${esc(d.hostName || 'Hráč')}</b><small>vlna ${d.wave || 0} · ${n}/4 hráčů</small></span>
        ${d.hostId === user.uid ? `<button type="button" class="btn btn-ghost btn-sm" data-cancel="${doc.id}" title="Zrušit">✕</button>` : ''}
        <a class="btn btn-secondary btn-sm" href="game.html?lobby=${doc.id}">Připojit</a></div>`);
    });
    surv.innerHTML = rows.length ? rows.join('') : '<div class="game-empty">Žádná otevřená hra — založ novou.</div>';
    surv.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', () =>
      db.collection('survival_lobbies').doc(b.dataset.cancel).delete().catch(e => toast('Nepodařilo se zrušit: ' + e.message))));
  }, () => { surv.innerHTML = '<div class="game-empty">Hry se nepodařilo načíst.</div>'; });

  const survCard = document.getElementById('survivalCard');
  // Z telefonu na jiné stránce: ?play=zombie rovnou založí hru (parametr pryč, ať ji obnovení stránky nezaloží znovu)
  setTimeout(() => {
    const u = new URL(location.href);
    if (u.searchParams.get('play') !== 'zombie') return;
    u.searchParams.delete('play'); history.replaceState(null, '', u.href);
    survCard.dispatchEvent(new CustomEvent('gameplay'));
  });
  survCard.addEventListener('gameplay', async () => {
    if (survCard.dataset.busy) return; survCard.dataset.busy = '1';
    try {
      const name = user.displayName || user.email?.split('@')[0] || 'Hráč';
      const ref = await db.collection('survival_lobbies').add({
        hostId: user.uid, hostName: name, status: 'waiting', wave: 0, mapId: 0,
        players: { [user.uid]: { uid: user.uid, name, ready: false } },
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      location.href = `game.html?lobby=${ref.id}`;
    } catch (err) { toast('Chyba: ' + err.message); delete survCard.dataset.busy; }
  });
}
// Denní výzva + rekord Milionáře na kartách v záložce Hry
async function loadDailyCard(user) {
  const day = new Date().toLocaleDateString('en-CA');
  try {
    const best = +localStorage.getItem('mil_best') || 0;
    document.getElementById('milStatus').innerHTML = best ? `🏆 Rekord: <b>${best.toLocaleString('cs-CZ')} Kč</b>` : '';
    try { const bj = JSON.parse(localStorage.getItem('sb_wallet') || localStorage.getItem('bj_state') || 'null'); document.getElementById('bjStatus').innerHTML = bj && bj.bal ? `${bj.bal < 0 ? 'Dluh' : 'Na účtu'}: <b>${Math.abs(bj.bal).toLocaleString('cs-CZ')} Kč</b>` : ''; } catch (_) { /* nic */ }
    const bestOf = (k, unit) => { const v = +localStorage.getItem(k) || 0; return v ? `🏆 Rekord: <b>${v.toLocaleString('cs-CZ')} ${unit}</b>` : ''; };
    document.getElementById('tfStatus').innerHTML = bestOf('tf_best', 'b');
    document.getElementById('wsStatus').innerHTML = bestOf('ws_best', 'b');
    document.getElementById('cwStatus').innerHTML = bestOf('cw_best', 'b');
    try { const px = JSON.parse(localStorage.getItem('px_best') || 'null'); document.getElementById('pxStatus').innerHTML = px ? `🏆 Sólo: <b>${px.moves} tahů</b> (${px.pairs} dvojic)` : ''; } catch (_) { /* nic */ }
    const hg = +localStorage.getItem('sib_best') || 0;
    document.getElementById('hgStatus').innerHTML = hg ? `🏆 Rekord: <b>${hg} b</b>` : '';
    const sp = +localStorage.getItem('spoj_best') || 0;
    document.getElementById('spStatus').innerHTML = sp ? `🏆 Rekord: <b>${sp.toLocaleString('cs-CZ')} b</b>` : '';
  } catch (_) { /* nic */ }
  const st = document.getElementById('dailyStatus'), fr = document.getElementById('dailyFriends');
  if (user.isAnonymous) { st.textContent = 'Jen pro přihlášené.'; fr.innerHTML = ''; return; }
  try {
    const me = (await db.collection('users').doc(user.uid).get()).data() || {};
    const daily = me.daily || {}, t = daily[day];
    let streak = 0;
    for (let i = t?.done ? 0 : 1; i < 400; i++) { if (!daily[new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA')]?.done) break; streak++; }
    st.innerHTML = (t?.done ? `✅ Dnes splněno: <b>${t.s} b</b> (${t.c}/${t.of || 10})` : t?.q ? `⏳ Rozehráno ${t.n || 0}/10` : '🔔 Dnešní výzva na tebe čeká')
      + (streak ? ` · 🔥 ${streak}` : '');
    const b = document.getElementById('gamesCountBadge');
    if (b && !t?.done && !b.textContent) b.textContent = '1';
    // Přátelé se načítají souběžně — při otevření přes ?tab=games ještě nemusí být.
    if (!Object.keys(FRIEND_MAP).length) await new Promise(r => setTimeout(r, 1500));
    const ids = Object.keys(FRIEND_MAP);
    const docs = await Promise.all(ids.map(uid => db.collection('users').doc(uid).get().catch(() => null)));
    const rows = docs.filter(d => d?.exists && d.data().daily?.[day]?.done)
      .map(d => ({ name: (FRIEND_NICKNAMES[d.id] || {}).nickname || d.data().displayName || 'Přítel', t: d.data().daily[day] }))
      .sort((a, b) => b.t.s - a.t.s).slice(0, 5);
    fr.innerHTML = rows.length ? rows.map(r => `<div class="game-lobby"><span><b>${esc(r.name)}</b><small>${r.t.c}/${r.t.of || 10} správně</small></span><b>${r.t.s} b</b></div>`).join('')
      : '<div class="game-empty">Dnes ještě nikdo z přátel nehrál.</div>';
  } catch (_) { st.textContent = ''; fr.innerHTML = '<div class="game-empty">Nepodařilo se načíst.</div>'; }
}

// Filtr her: pro jednoho / s přáteli (hra může patřit do obou). Volba se pamatuje.
function setupGameFilters() {
  const bar = document.getElementById('gameFilters');
  if (!bar || bar._wired) return;
  bar._wired = true;
  const cards = [...document.querySelectorAll('#tab-games .game-card')];
  // Celá karta je tlačítko: klik kamkoli (mimo odkazy/tlačítka a seznam her přátel) otevře hru (data-href);
  // Zombie Survival (bez data-href) zakládá hru sám v setupGamesTab
  cards.forEach(c => {
    const go = e => {
      if (e.target.closest('a, button, input, select, textarea, label, .game-lobbies')) return;
      if (!c.dataset.href) { c.dispatchEvent(new CustomEvent('gameplay')); return; }
      if (e.ctrlKey || e.metaKey) window.open(c.dataset.href, '_blank'); else location.href = c.dataset.href;
    };
    c.addEventListener('click', go);
    c.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); go(e); } });
  });
  bar.querySelectorAll('[data-gmode]').forEach(b => {
    const m = b.dataset.gmode;
    b.querySelector('span').textContent = m === 'all' ? cards.length : cards.filter(c => c.dataset.modes.split(' ').includes(m)).length;
  });
  const apply = mode => {
    bar.querySelectorAll('[data-gmode]').forEach(b => b.classList.toggle('on', b.dataset.gmode === mode));
    cards.forEach(c => { c.hidden = mode !== 'all' && !c.dataset.modes.split(' ').includes(mode); });
    try { localStorage.setItem('games_filter', mode); } catch (_) { /* nic */ }
  };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-gmode]'); if (b) apply(b.dataset.gmode); });
  let saved = 'all';
  try { saved = localStorage.getItem('games_filter') || 'all'; } catch (_) { /* nic */ }
  apply(['all', 'solo', 'multi'].includes(saved) ? saved : 'all');
}

function updateGamesBadge() {
  const n = document.querySelectorAll('#dobLobbies .game-lobby, #svLobbies .game-lobby').length;
  const b = document.getElementById('gamesCountBadge');
  if (b) b.textContent = n || '';
}

// ── Soubory ze všech místností ──────────────────────────────────
// Files live as a list on each room document (see room-files.js), and the
// room snapshot below already brings those documents — so this tab costs
// no extra reads. Read-only: uploading and removing stay inside the room.
let ALL_FILES_ROOMS = [];

const DASH_FILE_ICONS = [
  [/pdf/, '📕'], [/image|png|jpe?g|gif|webp|svg/, '🖼️'], [/zip|rar|7z|tar/, '🗜️'],
  [/word|document|[.]docx?$/, '📘'], [/sheet|excel|[.]xlsx?$/, '📗'],
  [/presentation|powerpoint|[.]pptx?$/, '📙'], [/audio|mp3|wav/, '🎵'],
  [/video|mp4|mkv|avi/, '🎬'], [/text|plain|[.]md$|[.]txt$/, '📄'],
];
function dashFileIcon(name, mime) {
  const hay = ((mime || '') + ' ' + (name || '')).toLowerCase();
  for (const [re, ico] of DASH_FILE_ICONS) if (re.test(hay)) return ico;
  return '📎';
}
function dashFileSize(bytes) {
  const n = +bytes;
  if (!n) return '';
  return n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' kB' : (n / 1048576).toFixed(1) + ' MB';
}
// Links come from other members' writes — only ever render real web links.
function safeFileLink(url) { return /^https:\/\//i.test(String(url || '')) ? url : '#'; }
// How many "things" a list holds: an uploaded folder counts as one, not as every file inside it.
// (Folder entries with kind:'folder' only carry the Drive link for downloading the whole folder.)
function dashItemCount(files) {
  return new Set(files.filter(f => f.kind !== 'folder').map(f => {
    const n = String(f.name || '');
    return n.includes('/') ? 'd:' + n.split('/')[0] : 'f:' + f.id;
  })).size;
}

function setupAllFiles() {
  ['allFilesSearch', 'allFilesRoom', 'allFilesMine'].forEach(id =>
    document.getElementById(id)?.addEventListener(id === 'allFilesSearch' ? 'input' : 'change', renderAllFiles));
}

function renderAllFiles() {
  const list = document.getElementById('allFilesList');
  if (!list) return;
  const total = ALL_FILES_ROOMS.reduce((n, r) => n + dashItemCount(r.files), 0);
  const badge = document.getElementById('filesCountBadge');
  if (badge) badge.textContent = total || '';

  // Room filter options (keep the current choice across re-renders)
  const sel = document.getElementById('allFilesRoom');
  const chosen = sel.value;
  sel.innerHTML = '<option value="">Všechny místnosti</option>' + ALL_FILES_ROOMS
    .filter(r => dashItemCount(r.files))
    .map(r => `<option value="${esc(r.id)}">${esc(r.name)} (${dashItemCount(r.files)})</option>`).join('');
  sel.value = ALL_FILES_ROOMS.some(r => r.id === chosen) ? chosen : '';

  const q = (document.getElementById('allFilesSearch').value || '').trim().toLowerCase();
  const mine = document.getElementById('allFilesMine').checked;
  const uid = auth.currentUser?.uid;
  const rooms = ALL_FILES_ROOMS
    .filter(r => !sel.value || r.id === sel.value)
    .map(r => ({ ...r, folders: r.files.filter(f => f.kind === 'folder'), files: r.files.filter(f => f.kind !== 'folder' &&
      (!mine || f.by === uid) && (!q || String(f.name || '').toLowerCase().includes(q))) }))
    .filter(r => r.files.length);

  if (!total) {
    list.innerHTML = '<div class="files-empty">V tvých místnostech zatím nikdo nic nenahrál. Soubory se nahrávají v místnosti přes 📎 Soubory.</div>';
    return;
  }
  if (!rooms.length) {
    list.innerHTML = '<div class="files-empty">Nic neodpovídá filtru.</div>';
    return;
  }

  // "Složka/Podsložka/soubor.pdf" → nested tree, folders before files, A–Z
  const tree = files => {
    const root = { dirs: {}, files: [] };
    files.forEach(f => {
      const parts = String(f.name || 'soubor').split('/').filter(Boolean);
      const leaf = parts.pop() || 'soubor';
      let node = root, path = '';
      parts.forEach(p => { path = path ? path + '/' + p : p; node = node.dirs[p] ||= { path, dirs: {}, files: [] }; });
      node.files.push({ ...f, leaf });
    });
    return root;
  };
  const count = node => node.files.length + Object.values(node.dirs).reduce((n, d) => n + count(d), 0);
  const fileRow = f => `
    <div class="files-row">
      <span class="files-ico">${dashFileIcon(f.leaf, f.mime)}</span>
      <span class="files-name" title="${esc(f.name)}">${esc(f.leaf)}</span>
      <span class="files-meta">${esc(f.byName || '')}${f.size ? ' · ' + esc(dashFileSize(f.size)) : ''}${f.at ? ' · ' + esc(new Date(f.at).toLocaleDateString('cs-CZ')) : ''}</span>
      <a class="files-open" href="${esc(safeFileLink(f.link))}" target="_blank" rel="noopener">otevřít ↗</a>
    </div>`;
  const renderNode = (node, depth, folders) =>
    Object.keys(node.dirs).sort((a, b) => a.localeCompare(b, 'cs', { numeric: true })).map(name => {
      const d = node.dirs[name], dl = folders.find(f => f.name === d.path);
      return `
      <details class="allfiles-dir" ${q ? 'open' : ''}>
        <summary><span class="allfiles-caret"></span>📁 ${esc(name)} <span class="allfiles-count">${count(d)}</span>
          ${dl ? `<a class="allfiles-dl" href="${esc(safeFileLink(dl.link))}" target="_blank" rel="noopener" title="Otevře složku na Google Disku, odkud se stáhne celá jako ZIP">stáhnout ⬇</a>` : ''}</summary>
        <div class="allfiles-children">${renderNode(d, depth + 1, folders)}</div>
      </details>`;
    }).join('') +
    node.files.slice().sort((a, b) => a.leaf.localeCompare(b.leaf, 'cs')).map(fileRow).join('');

  list.innerHTML = rooms.map(r => `
    <details class="allfiles-room" open style="--room-color:${esc(r.color || '#6366f1')}">
      <summary>
        <span class="allfiles-caret"></span>
        <span class="allfiles-dot"></span>
        <span class="allfiles-room-name">${esc(r.name)}</span>
        <span class="allfiles-count">${dashItemCount(r.files)}</span>
        <a class="allfiles-goto" href="room.html?id=${encodeURIComponent(r.id)}">otevřít místnost →</a>
      </summary>
      <div class="allfiles-children">${renderNode(tree(r.files), 0, r.folders)}</div>
    </details>`).join('');
}

// ── Místnosti ───────────────────────────────────────────────────
function loadRooms(user) {
  const grid = document.getElementById('roomsGrid');
  // Favourites are needed by the card menu (right click); pinned rooms come
  // from the user's own profile and re-sort the grid when they arrive.
  if (!user.isAnonymous) BgFav.load();
  db.collection('users').doc(user.uid).get().then(snap => {
    PINNED_ROOMS = new Set((snap.exists && snap.data().pinnedRooms) || []);
    FAV_DECKS = new Set((snap.exists && snap.data().favDecks) || []);
    renderRoomGrid();
    renderFavDecks();
    DASH_DECKS.forEach(d => syncDeckHearts(d.id));
  }).catch(() => {});
  db.collection('rooms')
    .where('memberIds', 'array-contains', user.uid)
    .onSnapshot(snap => {
      if (snap.empty) {
        grid.innerHTML = `
          <div class="empty-state">
            <svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
            <h3>Zatím žádné místnosti</h3>
            <p>Vytvoř novou nebo se připoj pomocí kódu.</p>
          </div>`;
        DASH_ROOMS = [];
        SBPractice.rooms([]);
        renderContinue();
        updateDashSummary();
        maybeWelcome(user);
        return;
      }
      const sorted = [...snap.docs].sort((a, b) => {
        const at = a.data().createdAt?.toMillis?.() || 0;
        const bt = b.data().createdAt?.toMillis?.() || 0;
        return bt - at;
      });
      DASH_ROOMS = sorted.map(doc => ({ id: doc.id, room: doc.data(), role: (doc.data().roles || {})[user.uid] || 'viewer' }));
      renderRoomGrid();
      renderContinue();
      SBPractice.rooms(DASH_ROOMS);
      ALL_FILES_ROOMS = sorted.map(d => ({ id: d.id, name: d.data().name || 'Místnost', color: d.data().color,
                                            files: Array.isArray(d.data().files) ? d.data().files : [] }));
      renderAllFiles();
      loadInbox(user, sorted.map(d => ({ id: d.id, name: d.data().name, color: d.data().color })));
    }, err => {
      if (err.code === 'permission-denied') {
        grid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-muted);padding:40px;text-align:center;">⏳ Firestore pravidla se aktivují… Obnovte stránku za chvíli.</div>`;
      } else {
        grid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-muted);padding:40px;text-align:center;">Chyba: ${err.message}</div>`;
      }
    });
}

// ── Inbox: unread comments across all rooms ───────────────────
// Cheap by design: notes carry a denormalised `commentCount`, and how many
// the user has already seen lives in their own roomPrefs. So "is there
// anything new" costs one filtered query per room (only notes that actually
// have comments come back) — no reading of comment threads. Only the few
// unread notes then fetch their newest comment, for the preview and to spot
// an @mention of you.
const INBOX_MAX_ROWS = 12;
let _inboxRan = false;

async function loadInbox(user, rooms) {
  if (_inboxRan || !rooms.length) return;
  _inboxRan = true;
  const wrap = document.getElementById('inboxWrap');
  if (!wrap) return;

  try {
    const prefsSnap = await db.collection('users').doc(user.uid).get();
    const roomPrefs = (prefsSnap.exists && prefsSnap.data().roomPrefs) || {};

    const perRoom = await Promise.all(rooms.map(async room => {
      const seen = (roomPrefs[room.id] || {}).commentSeen || {};
      try {
        const snap = await db.collection('rooms').doc(room.id).collection('notes')
          .where('commentCount', '>', 0).get();
        return snap.docs
          .map(d => ({ room, noteId: d.id, note: d.data() }))
          .filter(x => x.note.commentCount > (seen[x.noteId] || 0));
      } catch (_) { return []; }   // rules not published yet / no index
    }));

    const unread = perRoom.flat().slice(0, INBOX_MAX_ROWS);
    if (!unread.length) { wrap.style.display = 'none'; return; }

    // Newest comment of each unread note → preview + mention detection.
    const myNames = [user.displayName, (user.email || '').split('@')[0]]
      .filter(Boolean).flatMap(n => n.split(/\s+/)).map(inboxNorm).filter(Boolean);
    await Promise.all(unread.map(async x => {
      try {
        const c = await db.collection('rooms').doc(x.room.id).collection('notes').doc(x.noteId)
          .collection('comments').orderBy('at', 'desc').limit(1).get();
        if (!c.empty) {
          const d = c.docs[0].data();
          x.preview = d.text || '';
          x.author = d.authorName || 'Někdo';
          x.mentioned = /@([\p{L}\p{N}_.-]+)/gu.test(x.preview) &&
            (x.preview.match(/@([\p{L}\p{N}_.-]+)/gu) || [])
              .some(m => myNames.some(n => inboxNorm(m.slice(1)).startsWith(n)));
        }
      } catch (_) {}
    }));

    renderInbox(unread, user);
  } catch (_) { wrap.style.display = 'none'; }
}

function inboxNorm(s) {
  return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function renderInbox(items, user) {
  const wrap = document.getElementById('inboxWrap');
  const list = document.getElementById('inboxList');
  const count = document.getElementById('inboxCount');
  wrap.style.display = 'block';
  count.textContent = items.length;

  list.innerHTML = items.map(x => {
    const n = x.note;
    const title = n.title || stripHtml(n.content || '').slice(0, 60) || '(bez názvu)';
    const unread = n.commentCount - 0;
    return `<a class="inbox-row${x.mentioned ? ' mentioned' : ''}" href="room.html?id=${x.room.id}&note=${x.noteId}"
              style="--row-color:${esc(n.color || '#6366f1')}">
        <div class="inbox-main">
          <div class="inbox-title">${x.mentioned ? '<span class="inbox-at">@</span> ' : ''}${esc(title)}</div>
          <div class="inbox-sub">${esc(x.room.name || 'Místnost')}${x.preview ? ' · ' + esc(x.author) + ': ' + esc(x.preview.slice(0, 70)) : ''}</div>
        </div>
        <span class="inbox-badge">💬 ${unread}</span>
      </a>`;
  }).join('');

  document.getElementById('inboxMarkAll').onclick = async () => {
    // Mark everything shown as seen, in the user's own prefs.
    const updates = {};
    items.forEach(x => { updates[`roomPrefs.${x.room.id}.commentSeen.${x.noteId}`] = x.note.commentCount; });
    try { await db.collection('users').doc(user.uid).update(updates); } catch (_) {}
    wrap.style.display = 'none';
  };
}

function stripHtml(html) {
  return new DOMParser().parseFromString(html || '', 'text/html').body.textContent || '';   // v dokumentu bez okna se nic nespustí
}

// ── Hlavička nástěnky: pozdrav, hledání, řazení ─────────────────
let USER_LEARN = null;        // users/{uid}.learn — progress written by quiz.js
let DASH_ROOMS = [];          // [{ id, room, role }] in the current sort order
let ROOM_SORT = 'recent';
try { ROOM_SORT = localStorage.getItem('sb_room_sort') === 'az' ? 'az' : 'recent'; } catch (_) {}

const ICON_PENCIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>';

// Czech plural: 1 místnost · 2–4 místnosti · 5+ místností
function plural(n, one, few, many) { return n === 1 ? one : (n >= 2 && n <= 4 ? few : many); }

// Rooms opened from this browser: { roomId: ms }, written by room-init.js.
function roomOpenedMap() {
  try { return JSON.parse(localStorage.getItem('sb_room_opened') || '{}') || {}; } catch (_) { return {}; }
}

function setupDashHero(user) {
  const h = new Date().getHours();
  const hello = h < 5 ? 'Dobrou noc' : h < 10 ? 'Dobré ráno' : h < 18 ? 'Dobrý den' : 'Dobrý večer';
  const name = String(user.displayName || '').trim().split(/\s+/)[0];
  document.getElementById('dashGreeting').textContent = name ? `${hello}, ${name}` : hello;

  // Search filters the cards already on screen; Ctrl+K jumps into it.
  const search = document.getElementById('dashSearch');
  search.addEventListener('input', applyDashSearch);
  search.addEventListener('keydown', e => { if (e.key === 'Escape') { search.value = ''; applyDashSearch(); search.blur(); } });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); search.focus(); search.select(); }
  });

  document.querySelectorAll('[data-sort]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.sort === ROOM_SORT);
    btn.addEventListener('click', () => {
      ROOM_SORT = btn.dataset.sort;
      try { localStorage.setItem('sb_room_sort', ROOM_SORT); } catch (_) {}
      document.querySelectorAll('[data-sort]').forEach(b => b.classList.toggle('active', b === btn));
      renderRoomGrid();
    });
  });
}

function applyDashSearch() {
  const q = document.getElementById('dashSearch').value.trim().toLowerCase();
  const hit = card => !q || ((card.dataset.group || '') + ' ' + card.textContent).toLowerCase().includes(q);
  document.querySelectorAll('#roomsGrid .room-card, #favRoomsGrid .room-card, #decksGrid .deck-card, #favDecksGrid .deck-card').forEach(card => {
    card.style.display = hit(card) ? '' : 'none';
  });
  document.querySelectorAll('#decksGrid .deck-group').forEach(h => h._search?.(q, hit));
  const cont = document.getElementById('dashContinue');
  if (cont) cont.style.display = q ? 'none' : '';
}

// Oblíbené místnosti (pravé kliknutí na kartu) mají vlastní sekci nad
// „Všemi místnostmi“. Uložené jsou v users/{uid}.pinnedRooms.
let PINNED_ROOMS = new Set();

function sortDashRooms() {
  const opened = roomOpenedMap();
  const created = r => r.room.createdAt?.toMillis?.() || 0;
  DASH_ROOMS.sort(ROOM_SORT === 'az'
    ? (a, b) => String(a.room.name || '').localeCompare(String(b.room.name || ''), 'cs')
    : (a, b) => (opened[b.id] || 0) - (opened[a.id] || 0) || created(b) - created(a));
}

async function toggleRoomPin(id) {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const on = !PINNED_ROOMS.has(id);
  if (on) PINNED_ROOMS.add(id); else PINNED_ROOMS.delete(id);
  renderRoomGrid();
  try {
    await db.collection('users').doc(uid).set({
      pinnedRooms: on ? firebase.firestore.FieldValue.arrayUnion(id) : firebase.firestore.FieldValue.arrayRemove(id),
    }, { merge: true });
    toast(on ? 'Přidáno do oblíbených.' : 'Odebráno z oblíbených.');
  } catch (e) { toast('Nepovedlo se: ' + e.message); }
}

// Right click (long press on a phone) on a room card.
function openRoomCardMenu(x, y, id, room, role) {
  document.getElementById('roomCardMenu')?.remove();
  const art = BgGen.isRecipe(room.cardArt) ? room.cardArt : '';
  const anon = auth.currentUser?.isAnonymous;
  const fav = art && BgFav.has('karta', art);
  const items = [
    ['open', 'Otevřít'],
    ['tab', 'Otevřít v nové kartě'],
    ['pin', PINNED_ROOMS.has(id) ? '♥ Odebrat z oblíbených' : '♡ Přidat do oblíbených'],
    ...(art && !anon ? [['fav', fav ? '🖼 Odebrat obrázek pozadí z uložených' : '🖼 Uložit obrázek pozadí']] : []),
    ...(role === 'owner' ? [['edit', '✏️ Upravit kartu']] : []),
  ];
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.id = 'roomCardMenu';
  menu.innerHTML = items.map(([a, t]) => `<button type="button" class="context-menu-item" data-a="${a}">${esc(t)}</button>`).join('');
  document.body.appendChild(menu);
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top  = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px';
  menu.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    menu.remove();
    const href = 'room.html?id=' + encodeURIComponent(id);
    if (a === 'open') location.href = href;
    if (a === 'tab') window.open(href, '_blank', 'noopener');
    if (a === 'pin') toggleRoomPin(id);
    if (a === 'edit') openEditRoomModal(id, room);
    if (a === 'fav') {
      const msg = await BgFav.toggle('karta', art);
      if (msg) { toast(msg); return; }
      toast(BgFav.has('karta', art) ? 'Obrázek pozadí uložen — najdeš ho při úpravě karty.' : 'Obrázek pozadí odebrán z uložených.');
    }
  });
  setTimeout(() => {
    const away = ev => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('pointerdown', away, true); } };
    document.addEventListener('pointerdown', away, true);
  }, 0);
}

function renderRoomGrid() {
  const grid = document.getElementById('roomsGrid');
  if (!DASH_ROOMS.length) return;
  sortDashRooms();
  grid.innerHTML = '';
  const favWrap = document.getElementById('favRoomsWrap');
  const favGrid = document.getElementById('favRoomsGrid');
  const favs = DASH_ROOMS.filter(r => PINNED_ROOMS.has(r.id));
  if (favWrap && favGrid) {
    favWrap.hidden = !favs.length;
    favGrid.innerHTML = '';
    favs.forEach(r => favGrid.appendChild(buildRoomCard(r.id, r.room, r.role)));
  }
  // Oblíbené jsou jen zástupci — ve „Všech“ zůstávají taky.
  DASH_ROOMS.forEach(r => grid.appendChild(buildRoomCard(r.id, r.room, r.role)));
  applyDashSearch();
}

function updateDashSummary() {
  const n = DASH_ROOMS.length;
  const due = Object.values(dueByDeck()).reduce((a, b) => a + b, 0);
  const parts = [`${n} ${plural(n, 'místnost', 'místnosti', 'místností')}`];
  if (due) parts.push(`${due} ${plural(due, 'karta', 'karty', 'karet')} k opakování`);
  document.getElementById('dashSummary').textContent = parts.join(' · ');
  const badge = document.getElementById('roomsCountBadge');
  if (badge) badge.textContent = n || '';
}

// "Pokračovat": the room last opened from this browser, else the newest one.
function renderContinue() {
  const box = document.getElementById('dashContinue');
  if (!box) return;
  if (!DASH_ROOMS.length) { box.innerHTML = ''; return; }
  const opened = roomOpenedMap();
  const last = DASH_ROOMS.filter(r => opened[r.id]).sort((a, b) => opened[b.id] - opened[a.id])[0];
  const pick = last || DASH_ROOMS.slice().sort((a, b) => (b.room.createdAt?.toMillis?.() || 0) - (a.room.createdAt?.toMillis?.() || 0))[0];
  const room = pick.room;
  const members = (room.memberIds || []).length;
  const fileCount = Array.isArray(room.files) ? dashItemCount(room.files) : 0;
  const meta = [`${members} ${plural(members, 'člen', 'členové', 'členů')}`];
  if (fileCount) meta.push(`${fileCount} ${plural(fileCount, 'soubor', 'soubory', 'souborů')}`);
  box.innerHTML = `
    <a class="continue-card" href="room.html?id=${encodeURIComponent(pick.id)}" style="--card-color:${esc(room.color || '#6366f1')}">
      <div class="continue-art"></div>
      <div class="continue-body">
        <span class="eyebrow">${last ? 'Naposledy otevřené' : 'Nejnovější místnost'}</span>
        <span class="continue-name">${esc(room.name)}</span>
        <span class="continue-meta">${meta.join(' · ')}</span>
        <span class="continue-go">Pokračovat
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </span>
      </div>
    </a>
    <div class="review-panel" id="reviewPanel"></div>`;
  roomArtUrl(room).then(url => { if (url) box.querySelector('.continue-art')?.style.setProperty('--card-art', `url("${url}")`); });
  // čtvercová verze AI banneru pro velký box (na úzkém displeji, kde je box široký, zůstává široká)
  if (room.cardArt === 'ai' && room.cardSvgSq && window.SBAiBanner) box.querySelector('.continue-art')?.style.setProperty('--card-art-sq-v', `url("${SBAiBanner.toUrl(room.cardSvgSq)}")`);
  renderReview();
}

// deckId → number of cards due now (only cards already studied have a due date)
function dueByDeck() {
  const now = Date.now(), out = {};
  Object.entries(USER_LEARN || {}).forEach(([deckId, d]) => {
    const n = Object.values(d?.cards || {}).filter(c => c && c.due && c.due <= now).length;
    if (n) out[deckId] = n;
  });
  return out;
}

const DECK_NAME_CACHE = {};
// "K opakování dnes" — na kartě Místnosti (vedle „Naposledy otevřené“) i
// nahoře na kartě Flash Cards. V Místnostech jen 4 nejvíc zralé balíčky a
// tlačítko na všechny; ve Flash Cards celý seznam.
async function renderReview() {
  updateDashSummary();
  const panels = [
    { el: document.getElementById('reviewPanel'), max: 4, link: true },
    { el: document.getElementById('reviewPanelFlash'), max: 12, link: false },
  ].filter(p => p.el);
  if (!panels.length) return;
  const head = '<span class="eyebrow">K opakování dnes</span>';
  if (USER_LEARN === null) { panels.forEach(p => { p.el.innerHTML = head + '<div class="review-empty">Načítám…</div>'; }); return; }
  const allDue = Object.entries(dueByDeck()).sort((a, b) => b[1] - a[1]);
  await Promise.all(allDue.slice(0, 12).map(async ([id]) => {
    if (DECK_NAME_CACHE[id]) return;
    if (typeof sbIsBuiltin === 'function' && sbIsBuiltin(id)) { const d = sbDeckData(id); DECK_NAME_CACHE[id] = d ? { name: d.name, color: d.color } : { gone: true }; return; }
    try {
      const snap = await db.collection('decks').doc(id).get();
      DECK_NAME_CACHE[id] = snap.exists ? { name: sbDeckLabel(snap.data()), color: snap.data().color } : { gone: true };
    } catch (_) { DECK_NAME_CACHE[id] = { gone: true }; }
  }));
  const live = allDue.filter(([id]) => !DECK_NAME_CACHE[id]?.gone);
  panels.forEach(p => {
    const rows = live.slice(0, p.max);
    p.el.innerHTML = head + (rows.map(([id, n]) => `
        <a class="review-row" href="quiz.html?deck=${encodeURIComponent(id)}&smart=1">
          <span class="review-dot" style="background:${esc(DECK_NAME_CACHE[id]?.color || '#8B93FF')}"></span>
          <span class="review-name">${esc(DECK_NAME_CACHE[id]?.name || 'Balíček')}</span>
          <span class="review-count">${n} ${plural(n, 'karta', 'karty', 'karet')}</span>
        </a>`).join('') || '<div class="review-empty">Dnes nemáš nic k opakování.</div>') +
      (p.link ? `<button type="button" class="btn btn-secondary review-all" data-goto-tab="flash">${rows.length ? 'Všechny balíčky' : 'Otevřít kartičky'}</button>` : '');
    p.el.querySelector('[data-goto-tab]')?.addEventListener('click', () =>
      document.querySelector('.tab-btn[data-tab="flash"]')?.click());
  });
}

function buildRoomCard(id, room, role) {
  const labels = { owner: 'Vlastník', editor: 'Editor', viewer: 'Prohlížeč' };
  const a = document.createElement('a');
  a.href = `room.html?id=${id}`;
  a.className = 'room-card';
  a.style.setProperty('--card-color', room.color || '#6366f1');
  if (BgGen.isRecipe(room.cardArt) || (room.cardArt === 'ai' && room.cardSvg)) {
    // Only the recipe (or the AI banner's SVG) is stored on the room; the picture is drawn here.
    a.classList.add('has-art');
    roomArtUrl(room).then(url => { if (url) a.style.setProperty('--card-art', `url("${url}")`); });
  }
  const members = (room.memberIds || []).length;
  const meta = members > 1 ? `${members} ${plural(members, 'člen', 'členové', 'členů')}` : fmtDate(room.createdAt);
  a.innerHTML = `
    <div class="room-card-art"><span class="room-card-dot"></span></div>
    ${role === 'owner' ? `<button class="card-edit-btn" data-edit-room="${id}" title="Upravit kartu" aria-label="Upravit kartu">${ICON_PENCIL}</button>` : ''}
    <div class="room-card-body">
      <h3>${esc(room.name)}</h3>
      ${room.description ? `<p class="card-desc">${esc(room.description)}</p>` : ''}
      <div class="room-card-meta">
        <span class="role-badge role-${role}">${labels[role] || role}</span>
        <span class="meta-date">${esc(meta)}</span>
      </div>
    </div>`;
  wireCardMenu(a, (x, y) => openRoomCardMenu(x, y, id, room, role));
  const editBtn = a.querySelector('[data-edit-room]');
  if (editBtn) {
    editBtn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      openEditRoomModal(id, room);
    });
  }
  return a;
}

// ── Obrázek karty místnosti ─────────────────────────────────────
// room.cardArt holds a generator recipe (js/bggen.js), never the image —
// or 'ai': a banner drawn by an external AI, its sanitized SVG in room.cardSvg (js/aibanner.js).
let EDIT_ROOM_ART = '';
let EDIT_ROOM_ART_VARIANTS = [];
let EDIT_ROOM_SVG = '', EDIT_ROOM_SVG_SQ = '', EDIT_ROOM_DATA = null;
function roomArtUrl(room, scale = 1) {
  if (room.cardArt === 'ai' && room.cardSvg && window.SBAiBanner) return Promise.resolve(SBAiBanner.toUrl(room.cardSvg));
  return BgGen.isRecipe(room.cardArt) ? BgGen.toUrl(room.cardArt, 'karta', scale) : Promise.resolve('');
}

function setupEditRoom() {
  setupColorInput('editRoomColorInput', 'editRoomColorSwatch', 'editRoomColorHex');
  document.getElementById('editRoomArtReroll').addEventListener('click', () => {
    EDIT_ROOM_ART_VARIANTS = Array.from({ length: 6 }, () => BgGen.random());
    renderEditRoomArt();
  });
  // Vlastní banner přes externí AI: zkopírovat prompt → vložit vrácené SVG
  const aiStatus = (t, ok) => { const el = document.getElementById('editRoomAiStatus'); el.textContent = t; el.style.color = ok ? '#4ade80' : ok === false ? '#f87171' : 'var(--text-muted)'; };
  document.getElementById('editRoomAiCopy').addEventListener('click', async () => {
    const r = EDIT_ROOM_DATA || {};
    const text = SBAiBanner.prompt({ name: r.name || 'Místnost', desc: r.description || '', idea: document.getElementById('editRoomAiIdea').value.trim(), color: document.getElementById('editRoomColorInput').value });
    try { await navigator.clipboard.writeText(text); aiStatus('Prompt zkopírován — vlož ho do AI.', true); }
    catch (_) { const ta = document.getElementById('editRoomAiSvg'); ta.value = text; ta.select(); aiStatus('Kopírování nejde — prompt je v poli níž, zkopíruj ho ručně (Ctrl+C) a pole pak vymaž.'); }
  });
  document.getElementById('editRoomAiUse').addEventListener('click', () => {
    const msgs = { 'no-svg': 'V textu chybí kód <svg>…</svg>.', 'bad-svg': 'SVG je poškozené — zkopíruj celý kód znovu.', 'too-big': `Obrázek je moc velký (víc než ${Math.round(SBAiBanner.MAX / 1000)} kB) — požádej AI o jednodušší.`, 'too-simple': 'Obrázek je skoro prázdný — zkus to v AI znovu.' };
    try {
      const b = SBAiBanner.parseBoth(document.getElementById('editRoomAiSvg').value);
      EDIT_ROOM_SVG = b.wide; EDIT_ROOM_SVG_SQ = b.square;
      EDIT_ROOM_ART = 'ai';
      renderEditRoomArt();
      aiStatus(b.square ? 'Oba obrázky jsou připravené — ulož kartu.' : 'Banner je připravený (bez čtvercové verze, velký box ho ořízne) — ulož kartu.', true);
    } catch (e) { aiStatus(msgs[e.message] || 'Kód se nepodařilo načíst.', false); }
  });
  document.getElementById('editRoomSubmit').addEventListener('click', async () => {
    const id    = document.getElementById('editRoomSubmit').dataset.roomId;
    const color = document.getElementById('editRoomColorInput').value;
    try {
      await db.collection('rooms').doc(id).update({
        color,
        cardArt: EDIT_ROOM_ART || firebase.firestore.FieldValue.delete(),
        cardSvg: EDIT_ROOM_ART === 'ai' && EDIT_ROOM_SVG ? EDIT_ROOM_SVG : firebase.firestore.FieldValue.delete(),
        cardSvgSq: EDIT_ROOM_ART === 'ai' && EDIT_ROOM_SVG_SQ ? EDIT_ROOM_SVG_SQ : firebase.firestore.FieldValue.delete(),
      });
      closeModal('editRoomModal');
      toast('Karta uložena!');
    } catch (e) { toast('Chyba: ' + e.message); }
  });
}

function cardArtTile(recipe, label) {
  if (recipe === 'ai') label = EDIT_ROOM_SVG_SQ ? '✨ Od AI (+ čtverec)' : '✨ Banner od AI';
  const p = BgGen.parse(recipe);
  const name = label || (p ? `${p.style.name.replace(/ \(.*\)| –.*/, '')} · ${p.palette.name}` : '');
  const fav = recipe && BgFav.has('karta', recipe);
  return `
    <div class="card-art-opt${recipe === EDIT_ROOM_ART ? ' selected' : ''}" data-art="${esc(recipe)}" role="button" tabindex="0">
      <span class="card-art-img"></span>
      <span class="card-art-name">${esc(name)}</span>
      ${recipe && recipe !== 'ai' ? `<button type="button" class="room-bg-fav${fav ? ' on' : ''}" title="Oblíbené">${fav ? '♥' : '♡'}</button>` : ''}
    </div>`;
}

function renderEditRoomArt() {
  const box = document.getElementById('editRoomArt');
  const favs = (BgFav.items || []).filter(it => it.k === 'karta').map(it => it.r);
  const head = t => `<div class="card-art-head">${t}</div>`;
  box.innerHTML =
    (EDIT_ROOM_SVG ? head('Od AI') + cardArtTile('ai') : '') +
    head('Vygenerované') + cardArtTile('', 'Bez obrázku') + EDIT_ROOM_ART_VARIANTS.map(r => cardArtTile(r)).join('') +
    (EDIT_ROOM_ART && !EDIT_ROOM_ART_VARIANTS.includes(EDIT_ROOM_ART) && !favs.includes(EDIT_ROOM_ART)
      ? head('Aktuální') + cardArtTile(EDIT_ROOM_ART) : '') +
    head(`Oblíbené (${favs.length}/${BG_FAV_MAX})`) +
    (favs.length ? favs.map(r => cardArtTile(r)).join('')
      : '<p class="room-bg-empty">Srdíčkem ♡ si ulož obrázek, který se ti líbí — i z karty cizí místnosti.</p>');
  box.querySelectorAll('.card-art-opt').forEach(opt => {
    const recipe = opt.dataset.art;
    const img = opt.querySelector('.card-art-img');
    if (recipe === 'ai') img.style.backgroundImage = `url("${SBAiBanner.toUrl(EDIT_ROOM_SVG)}")`;
    else if (recipe) BgGen.toUrl(recipe, 'karta', 0.3).then(url => { if (url) img.style.backgroundImage = `url("${url}")`; });
    opt.addEventListener('click', () => {
      EDIT_ROOM_ART = recipe;
      box.querySelectorAll('.card-art-opt').forEach(o => o.classList.toggle('selected', o.dataset.art === recipe));
    });
    opt.querySelector('.room-bg-fav')?.addEventListener('click', async e => {
      e.stopPropagation();
      const msg = await BgFav.toggle('karta', recipe);
      if (msg) { toast(msg); return; }
      renderEditRoomArt();
    });
  });
}

async function openEditRoomModal(id, room) {
  document.getElementById('editRoomSubmit').dataset.roomId = id;
  const color = room.color || '#6366f1';
  document.getElementById('editRoomColorInput').value = color;
  document.getElementById('editRoomColorSwatch').style.background = color;
  document.getElementById('editRoomColorHex').textContent = color;
  EDIT_ROOM_DATA = room;
  EDIT_ROOM_SVG = room.cardArt === 'ai' && room.cardSvg ? room.cardSvg : '';
  EDIT_ROOM_SVG_SQ = EDIT_ROOM_SVG && room.cardSvgSq ? room.cardSvgSq : '';
  EDIT_ROOM_ART = BgGen.isRecipe(room.cardArt) || EDIT_ROOM_SVG ? room.cardArt : '';
  document.getElementById('editRoomAiSvg').value = '';
  document.getElementById('editRoomAiIdea').value = '';
  document.getElementById('editRoomAiStatus').textContent = '';
  if (!EDIT_ROOM_ART_VARIANTS.length) EDIT_ROOM_ART_VARIANTS = Array.from({ length: 6 }, () => BgGen.random());
  await BgFav.load();
  renderEditRoomArt();
  openModal('editRoomModal');
}

// ── Vytvořit místnost ───────────────────────────────────────────
function setupCreate(user) {
  document.getElementById('createBtn').addEventListener('click', () => openModal('createModal'));
  setupColorInput('roomColorInput', 'roomColorSwatch', 'roomColorHex');

  document.getElementById('createSubmit').addEventListener('click', async () => {
    const name  = document.getElementById('roomName').value.trim();
    const desc  = document.getElementById('roomDesc').value.trim();
    const color = document.getElementById('roomColorInput').value;
    if (!name) { toast('Zadej název místnosti.'); return; }
    const btn = document.getElementById('createSubmit');
    btn.disabled = true; btn.textContent = 'Vytváření...';
    try {
      const code = genCode();
      const ref  = await db.collection('rooms').add({
        name, color,
        description: desc || null,
        ownerId:    user.uid,
        inviteCode: code,
        memberIds:  [user.uid],
        roles:      { [user.uid]: 'owner' },
        members:    { [user.uid]: { displayName: user.displayName || user.email, email: user.email, photoURL: user.photoURL || null } },
        createdAt:  firebase.firestore.FieldValue.serverTimestamp(),
      });
      closeModal('createModal');
      document.getElementById('roomName').value = '';
      document.getElementById('roomDesc').value = '';
      window.location.href = `room.html?id=${ref.id}`;
    } catch (e) {
      toast('Chyba: ' + e.message);
      btn.disabled = false; btn.textContent = 'Vytvořit';
    }
  });
}

// ── Připojit se ─────────────────────────────────────────────────
function setupJoin(user) {
  document.getElementById('joinBtn').addEventListener('click', () => openModal('joinModal'));

  document.getElementById('joinSubmit').addEventListener('click', async () => {
    const code  = document.getElementById('joinCode').value.trim().toUpperCase();
    const errEl = document.getElementById('joinError');
    errEl.style.display = 'none';
    if (code.length !== 6) { errEl.textContent = 'Kód musí mít 6 znaků.'; errEl.style.display = 'block'; return; }

    const btn = document.getElementById('joinSubmit');
    btn.disabled = true; btn.textContent = 'Hledám...';
    try {
      const snap = await db.collection('rooms').where('inviteCode', '==', code).limit(1).get();
      if (snap.empty) {
        errEl.textContent = 'Místnost nenalezena.';
        errEl.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Připojit se'; return;
      }
      const roomDoc = snap.docs[0];
      const data    = roomDoc.data();
      if ((data.memberIds || []).includes(user.uid)) {
        closeModal('joinModal');
        window.location.href = `room.html?id=${roomDoc.id}`; return;
      }
      const joinUpdate = {
        memberIds:              firebase.firestore.FieldValue.arrayUnion(user.uid),
        [`roles.${user.uid}`]:  'viewer',
        [`members.${user.uid}`]: {
          displayName: user.isAnonymous ? 'Host' : (user.displayName || user.email),
          email: user.email || null, photoURL: user.photoURL || null,
          isAnon: !!user.isAnonymous,
        },
      };
      // Anonymous guests get at most 1 hour of membership (enforced on room load)
      if (user.isAnonymous) joinUpdate[`memberExpiry.${user.uid}`] = Date.now() + 3600000;
      await roomDoc.ref.update(joinUpdate);
      closeModal('joinModal');
      window.location.href = `room.html?id=${roomDoc.id}`;
    } catch (e) {
      errEl.textContent = 'Chyba: ' + e.message;
      errEl.style.display = 'block';
      btn.disabled = false; btn.textContent = 'Připojit se';
    }
  });
}

// ── Flash Cards – balíčky ───────────────────────────────────────
async function loadDecks(user) {
  const grid = document.getElementById('decksGrid');
  grid.innerHTML = `<div style="grid-column:1/-1;display:flex;align-items:center;justify-content:center;gap:12px;padding:60px;color:var(--text-muted);"><div class="spinner"></div> Načítám...</div>`;

  try {
    // Načti místnosti uživatele a osobní balíčky paralelně
    const [roomsSnap, personalSnap] = await Promise.all([
      db.collection('rooms').where('memberIds', 'array-contains', user.uid).get(),
      db.collection('decks').where('ownerUid', '==', user.uid).get(),
    ]);

    const roomMap = {};
    roomsSnap.docs.forEach(d => { roomMap[d.id] = d.data(); });
    const roomIds = Object.keys(roomMap);

    // Balíčky z místností (kde uživatel není vlastník balíčku)
    const roomDeckSnaps = await Promise.all(
      roomIds.map(rid => db.collection('decks').where('roomId', '==', rid).get())
    );

    // Slouč a odstraň duplikáty
    const allDocs = new Map();
    personalSnap.docs.forEach(d => allDocs.set(d.id, d));
    roomDeckSnaps.forEach(snap => snap.docs.forEach(d => allDocs.set(d.id, d)));

    const sorted = [...allDocs.values()].sort((a, b) =>
      (b.data().createdAt?.toMillis?.() || 0) - (a.data().createdAt?.toMillis?.() || 0)
    );

    const builtin = typeof sbDeckDocs === 'function' ? sbDeckDocs() : [];
    if (!sorted.length && !builtin.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
            <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
          </svg>
          <h3>Žádné balíčky</h3>
          <p>Vytvoř si první balíček flash cards nebo ho najdeš v místnosti.</p>
        </div>`;
      return;
    }

    grid.innerHTML = '';
    DASH_DECKS = [];
    const items = sorted.map(doc => {
      const deck      = doc.data();
      const room      = deck.roomId ? roomMap[deck.roomId] : null;
      const ownerName = room ? (room.members?.[deck.ownerUid]?.displayName || null) : null;
      DASH_DECKS.push({ id: doc.id, deck, roomName: room?.name || null, ownerName });
      return { deck, key: deck.roomId, sub: room?.name, el: () => buildDeckCard(doc.id, deck, room?.name || null, ownerName, user.uid) };
    });
    sbDeckSections(grid, items);
    if (document.getElementById('dashSearch')?.value) applyDashSearch();
    if (!sorted.length) grid.insertAdjacentHTML('beforeend', '<p class="decks-sb-empty">Zatím nemáš vlastní balíčky — vytvoř si je, nebo se uč z těch pro všechny ↓</p>');
    if (builtin.length) {
      grid.insertAdjacentHTML('beforeend', `<div class="decks-sb-head"><h3>📚 Pro všechny</h3><span>Hotové balíčky z různých předmětů — dají se učit i hrát ve všech hrách.</span></div>`);
      builtin.forEach(doc => {
        DASH_DECKS.push({ id: doc.id, deck: doc.data(), roomName: SB_LABEL, ownerName: null });
        grid.appendChild(buildDeckCard(doc.id, doc.data(), SB_LABEL, null, user.uid));
      });
    }
    renderFavDecks();
  } catch (e) {
    if (e.code !== 'permission-denied') {
      grid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-muted);padding:40px;text-align:center;">Chyba: ${e.message}</div>`;
    }
  }
}

// ── Oblíbené balíčky ──────────────────────────────────────────
// Pravé kliknutí (na telefonu podržení) na balíček → „Přidat do oblíbených“.
// Zástupce nahoře v sekci Oblíbené; balíček zůstává i ve Všech.
let FAV_DECKS = new Set();
let DASH_DECKS = [];

function renderFavDecks() {
  const wrap = document.getElementById('favDecksWrap');
  const grid = document.getElementById('favDecksGrid');
  if (!wrap || !grid) return;
  const favs = DASH_DECKS.filter(d => FAV_DECKS.has(d.id));
  wrap.hidden = !favs.length;
  grid.innerHTML = '';
  const uid = auth.currentUser?.uid;
  favs.forEach(d => grid.appendChild(buildDeckCard(d.id, d.deck, d.roomName, d.ownerName, uid, true)));
}

async function toggleDeckFav(id) {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const on = !FAV_DECKS.has(id);
  if (on) FAV_DECKS.add(id); else FAV_DECKS.delete(id);
  renderFavDecks();
  syncDeckHearts(id);
  try {
    await db.collection('users').doc(uid).set({
      favDecks: on ? firebase.firestore.FieldValue.arrayUnion(id) : firebase.firestore.FieldValue.arrayRemove(id),
    }, { merge: true });
    toast(on ? 'Balíček přidán do oblíbených.' : 'Balíček odebrán z oblíbených.');
  } catch (e) { toast('Nepovedlo se: ' + e.message); }
}

function openDeckCardMenu(x, y, id, deck, isOwner) {
  document.getElementById('roomCardMenu')?.remove();
  const items = [
    ['open', 'Otevřít'],
    ['tab', 'Otevřít v nové kartě'],
    ['fav', FAV_DECKS.has(id) ? '♥ Odebrat z oblíbených' : '♡ Přidat do oblíbených'],
    ...(isOwner ? [['edit', '✏️ Upravit balíček']] : []),
  ];
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.id = 'roomCardMenu';
  menu.innerHTML = items.map(([a, t]) => `<button type="button" class="context-menu-item" data-a="${a}">${esc(t)}</button>`).join('');
  document.body.appendChild(menu);
  menu.style.left = Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top  = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8)) + 'px';
  menu.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    menu.remove();
    const href = 'flashcards.html?deck=' + encodeURIComponent(id);
    if (a === 'open') location.href = href;
    if (a === 'tab') window.open(href, '_blank', 'noopener');
    if (a === 'fav') toggleDeckFav(id);
    if (a === 'edit') openEditDeckModal(id, deck);
  });
  setTimeout(() => {
    const away = ev => { if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('pointerdown', away, true); } };
    document.addEventListener('pointerdown', away, true);
  }, 0);
}

// Pravé kliknutí + podržení prstem na kartě (místnost i balíček).
function wireCardMenu(el, open) {
  el.addEventListener('contextmenu', e => { e.preventDefault(); open(e.clientX, e.clientY); });
  let pressT = null, pressed = false;
  el.addEventListener('touchstart', e => {
    pressed = false;
    const t = e.touches[0];
    pressT = setTimeout(() => { pressed = true; open(t.clientX, t.clientY); }, 550);
  }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach(ev => el.addEventListener(ev, () => clearTimeout(pressT), { passive: true }));
  el.addEventListener('click', e => { if (pressed) { e.preventDefault(); pressed = false; } });
}

const ICON_HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/></svg>';

function syncDeckHearts(id) {
  document.querySelectorAll(`[data-fav-deck="${id}"]`).forEach(b => {
    const on = FAV_DECKS.has(id);
    b.classList.toggle('on', on);
    b.title = on ? 'Odebrat z oblíbených' : 'Přidat do oblíbených';
  });
}

function buildDeckCard(id, deck, roomName, ownerName, myUid, withGroup) {   // withGroup = karta stojí mimo svou skupinu
  const a = document.createElement('a');
  a.href      = `flashcards.html?deck=${id}`;
  a.className = 'deck-card';
  a.style.setProperty('--card-color', deck.color || '#6366f1');

  const contextTag = roomName
    ? `<span class="deck-tag deck-tag-room">📂 ${esc(roomName)}</span>`
    : `<span class="deck-tag deck-tag-personal">Osobní</span>`;

  const ownerTag = ownerName && deck.ownerUid !== myUid
    ? `<span class="deck-tag deck-tag-owner">👤 ${esc(ownerName)}</span>`
    : '';

  const isOwner = deck.ownerUid === myUid;
  a.innerHTML = `
    ${isOwner ? `<button class="card-edit-btn" data-edit-deck="${id}" title="Upravit balíček" aria-label="Upravit balíček">${ICON_PENCIL}</button>` : ''}
    <button class="card-fav-btn${FAV_DECKS.has(id) ? ' on' : ''}" data-fav-deck="${id}" title="${FAV_DECKS.has(id) ? 'Odebrat z oblíbených' : 'Přidat do oblíbených'}" aria-label="Oblíbený balíček">${ICON_HEART}</button>
    <h3>${esc(withGroup ? sbDeckLabel(deck) : deck.name)}</h3>
    ${deck.description ? `<p class="card-desc">${esc(deck.description)}</p>` : ''}
    <p style="margin-bottom:8px;">${deck.cardCount || 0} ${czN(deck.cardCount || 0, 'karta', 'karty', 'karet')}</p>
    <div class="deck-tags">${contextTag}${ownerTag}</div>`;
  wireCardMenu(a, (x, y) => openDeckCardMenu(x, y, id, deck, isOwner));
  a.querySelector('[data-fav-deck]').addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    toggleDeckFav(id);
  });
  const editBtn = a.querySelector('[data-edit-deck]');
  if (editBtn) {
    editBtn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      openEditDeckModal(id, deck);
    });
  }
  return a;
}

function setupEditDeck() {
  setupColorInput('editDeckColorInput', 'editDeckColorSwatch', 'editDeckColorHex');
  document.getElementById('editDeckSubmit').addEventListener('click', async () => {
    const id    = document.getElementById('editDeckSubmit').dataset.deckId;
    const name  = document.getElementById('editDeckName').value.trim();
    const group = sbPickedGroup('editDeckGroup');
    if (group === undefined) return;
    const color = document.getElementById('editDeckColorInput').value;
    if (!name) { toast('Zadej název balíčku.'); return; }
    try {
      await db.collection('decks').doc(id).update({ name, color, group });
      closeModal('editDeckModal');
      toast('Balíček uložen!');
      if (auth.currentUser) loadDecks(auth.currentUser);   // přeřadí balíček do jeho skupiny
    } catch (e) { toast('Chyba: ' + e.message); }
  });
}

function openEditDeckModal(id, deck) {
  document.getElementById('editDeckSubmit').dataset.deckId = id;
  document.getElementById('editDeckName').value = deck.name || '';
  document.getElementById('editDeckGroup').value = sbDeckGroup(deck);
  sbFillDeckGroups(DASH_DECKS.map(x => x.deck));
  const color = deck.color || '#6366f1';
  document.getElementById('editDeckColorInput').value = color;
  document.getElementById('editDeckColorSwatch').style.background = color;
  document.getElementById('editDeckColorHex').textContent = color;
  openModal('editDeckModal');
}

function setupNewDeck(user) {
  document.getElementById('newDeckBtn').addEventListener('click', () => { sbFillDeckGroups(DASH_DECKS.map(x => x.deck)); openModal('newDeckModal'); });
  setupColorInput('deckColorInput', 'deckColorSwatch', 'deckColorHex');

  document.getElementById('deckSubmit').addEventListener('click', async () => {
    const name  = document.getElementById('deckName').value.trim();
    const desc  = document.getElementById('deckDesc').value.trim();
    const group = sbPickedGroup('deckGroup');
    if (group === undefined) return;
    const color = document.getElementById('deckColorInput').value;
    if (!name) { toast('Zadej název balíčku.'); return; }
    const btn = document.getElementById('deckSubmit');
    btn.disabled = true; btn.textContent = 'Vytváření...';
    try {
      const ref = await db.collection('decks').add({
        name, color, group,
        description: desc || null,
        ownerUid:  user.uid,
        roomId:    null,
        cardCount: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      closeModal('newDeckModal');
      document.getElementById('deckName').value = '';
      document.getElementById('deckDesc').value = '';
      document.getElementById('deckGroup').value = '';
      window.location.href = `flashcards.html?deck=${ref.id}`;
    } catch (e) {
      toast('Chyba: ' + e.message);
      btn.disabled = false; btn.textContent = 'Vytvořit balíček';
    }
  });
}

// ── Přátelé ─────────────────────────────────────────────────────
// Friendship membership is derived purely from *accepted* friendRequests
// docs (uid -> reqId), never mirrored onto the other user's doc — Firestore
// rules only allow a user to write their own /users/{uid} doc, so a batch
// that tried to also write `friends.*` onto the OTHER party's doc always
// failed the whole batch atomically ("Missing or insufficient permissions"),
// silently blocking every accept/remove. Nicknames still live on your own
// doc (that's a self-write, always fine).
let FRIEND_NICKNAMES = {};
let FRIEND_MAP = {}; // uid -> friendRequest doc id (the relation to delete on "remove")

function loadFriends(user) {
  let _lbT = null;
  const render = () => {
    renderFriendsList(user.uid, FRIEND_MAP, FRIEND_NICKNAMES);
    clearTimeout(_lbT); _lbT = setTimeout(() => renderLeaderboard(user.uid, Object.keys(FRIEND_MAP), FRIEND_NICKNAMES), 400);
  };

  db.collection('users').doc(user.uid).onSnapshot(snap => {
    if (!snap.exists) return;
    const data = snap.data();
    FRIEND_NICKNAMES = data.friends || {};

    const codeEl = document.getElementById('myFriendCode');
    if (codeEl && data.friendCode) codeEl.textContent = data.friendCode;

    render();
  });

  const watchAccepted = (field, otherField) =>
    db.collection('friendRequests')
      .where(field, '==', user.uid).where('status', '==', 'accepted')
      .onSnapshot(snap => {
        snap.docChanges().forEach(ch => {
          const otherUid = ch.doc.data()[otherField];
          if (ch.type === 'removed') delete FRIEND_MAP[otherUid];
          else FRIEND_MAP[otherUid] = ch.doc.id;
        });
        render();
      }, () => {});
  watchAccepted('fromUid', 'toUid');
  watchAccepted('toUid', 'fromUid');

  document.getElementById('copyFriendCode').addEventListener('click', () => {
    const code = document.getElementById('myFriendCode').textContent;
    if (code && code !== '------') {
      navigator.clipboard.writeText(code).then(() => toast('Kód zkopírován!'));
    }
  });

  document.getElementById('copyFriendLink').addEventListener('click', () => copyFriendInvite(user));

  // Otevřený přes starší odkaz (?addFriend=CODE) — přepni na záložku Přátelé a předvyplň kód.
  // Nový odkaz (?friendInvite=…) řeší handleFriendInvite níž.
  const wantTab = new URLSearchParams(window.location.search).get('tab');
  if (wantTab) document.querySelector(`.tab-btn[data-tab="${wantTab}"]`)?.click();
  const addFriendCode = new URLSearchParams(window.location.search).get('addFriend');
  if (addFriendCode) {
    document.querySelector('.tab-btn[data-tab="friends"]')?.click();
    document.getElementById('friendCodeInput').value = addFriendCode.toUpperCase();
    offerFriendCode(user, addFriendCode.toUpperCase());
  }
  const friendInviteId = new URLSearchParams(window.location.search).get('friendInvite');
  if (friendInviteId) { document.querySelector('.tab-btn[data-tab="friends"]')?.click(); handleFriendInvite(user, friendInviteId); }

  // Sleduj příchozí žádosti
  db.collection('friendRequests')
    .where('toUid', '==', user.uid)
    .onSnapshot(snap => {
      const pending = snap.docs.filter(d => d.data().status === 'pending');
      const badge   = document.getElementById('reqBadge');
      badge.textContent = pending.length;
      badge.classList.toggle('show', pending.length > 0);
      renderRequests(user, snap.docs);
    }, () => { /* pravidla ještě nejsou plně propagována – tiše ignoruj */ });
}

// ── Žebříček týdne ──────────────────────────────────────────────
// Ze sdílených profilů (users/{uid}): learn.{deck}.stats.days (kvízy) a
// play.{den}.p (body ze her). Dny jsou v UTC, stejně jako je zapisují hry.
function weekKeys(n = 7) {
  const out = []; for (let i = 0; i < n; i++) out.push(new Date(Date.now() - i * 86400e3).toISOString().slice(0, 10)); return out;
}
function weeklyScore(profile) {
  const days = weekKeys(), allDays = weekKeys(60);
  let answers = 0, correct = 0, games = 0;
  const active = new Set();
  Object.values(profile.learn || {}).forEach(d => {
    const st = (d && d.stats && d.stats.days) || {};
    Object.entries(st).forEach(([k, v]) => {
      if ((v.a || 0) > 0) active.add(k);
      if (days.includes(k)) { answers += v.a || 0; correct += v.c || 0; }
    });
  });
  Object.entries(profile.play || {}).forEach(([k, v]) => {
    if ((v.p || 0) > 0) active.add(k);
    if (days.includes(k)) games += v.p || 0;
  });
  // 🍅 pomodoro: sekundy učení za den (pomodoro.js)
  let focus = 0;
  Object.entries(profile.focus || {}).forEach(([k, v]) => {
    if ((v || 0) >= 300) active.add(k);
    if (days.includes(k)) focus += v || 0;
  });
  const focusMin = Math.floor(focus / 60);
  // dní v řadě (dnes, nebo když dnes ještě nic, tak od včerejška)
  let streak = 0, i = active.has(allDays[0]) ? 0 : 1;
  for (; i < allDays.length && active.has(allDays[i]); i++) streak++;
  return { points: answers + 2 * correct + games + Math.floor(focusMin / 5), answers, correct, games, focusMin, streak };
}
async function renderLeaderboard(myUid, friendIds, nicknames) {
  const el = document.getElementById('lbList');
  if (!el) return;
  try {
    const ids = [myUid, ...friendIds.filter(x => x !== myUid)];
    const docs = await Promise.all(ids.map(uid => db.collection('users').doc(uid).get()));
    const rows = docs.filter(d => d.exists).map(d => {
      const p = d.data();
      const name = (nicknames[d.id] || {}).nickname || p.displayName || 'Přítel';
      return { uid: d.id, name, photo: p.photoURL, tree: typeof gardenEmoji === 'function' ? gardenEmoji(p.garden) : '', ...weeklyScore(p) };
    }).sort((a, b) => b.points - a.points || b.streak - a.streak);
    if (rows.length < 2) {
      el.innerHTML = rows.map(r => lbRow(r, 0, myUid)).join('') + '<div class="lb-empty">Přidej si přátele a soutěžte, kdo se tento týden naučí víc.</div>';
      return;
    }
    el.innerHTML = rows.map((r, i) => lbRow(r, i, myUid)).join('');
  } catch (e) { el.innerHTML = '<div class="lb-empty">Žebříček se nepodařilo načíst.</div>'; }
}
function lbRow(r, i, myUid) {
  const medal = (r.points > 0 && ['🥇', '🥈', '🥉'][i]) || `<span class="lb-n">${i + 1}.</span>`;
  const acc = r.answers ? Math.round(r.correct / r.answers * 100) : null;
  return `<div class="lb-row${r.uid === myUid ? ' me' : ''}">
    <span class="lb-medal">${medal}</span>
    <span class="lb-av">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : esc((r.name || '?')[0].toUpperCase())}</span>
    <span class="lb-name"><b>${esc(r.name)}${r.uid === myUid ? ' <small>(ty)</small>' : ''}${r.tree ? ` <span class="lb-tree" title="Zahrada">${r.tree}</span>` : ''}</b>
      <small>${r.answers} odpovědí${acc !== null ? ` · ${acc} % správně` : ''}${r.games ? ` · ${r.games} b ze her` : ''}${r.focusMin ? ` · 🍅 ${r.focusMin >= 60 ? Math.floor(r.focusMin / 60) + ' h ' + (r.focusMin % 60) : r.focusMin} min` : ''}</small></span>
    ${r.streak ? `<span class="lb-streak" title="${r.streak} dní v řadě">🔥 ${r.streak}</span>` : ''}
    <span class="lb-points">${r.points}<small> b</small></span>
  </div>`;
}

function renderFriendsList(myUid, friendMap, nicknames) {
  const el  = document.getElementById('friendsList');
  const ids = Object.keys(friendMap);
  if (!ids.length) {
    el.innerHTML = `<div style="color:var(--text-muted);font-size:0.875rem;padding:8px 0;">Žádní přátelé zatím.</div>`;
    return;
  }
  // Načti profily přátel
  const promises = ids.map(uid => db.collection('users').doc(uid).get());
  Promise.all(promises).then(docs => {
    el.innerHTML = '';
    docs.forEach(doc => {
      if (!doc.exists) return;
      const p     = doc.data();
      const nick  = (nicknames[doc.id] || {}).nickname || '';
      const row   = document.createElement('div');
      row.className = 'friend-row';
      row.innerHTML = `
        <div class="f-av">${p.photoURL ? `<img src="${esc(p.photoURL)}" alt="">` : esc(initial(p.displayName || p.email))}</div>
        <div class="f-info">
          <div class="f-name">${esc(p.displayName || p.email)}</div>
          ${nick ? `<div class="f-nick">✦ ${esc(nick)}</div>` : ''}
          <div class="f-email">${esc(p.email || '')}</div>
          <div class="nick-row" id="nickRow-${doc.id}" style="display:none;">
            <input class="nick-input" id="nickInput-${doc.id}" type="text" placeholder="Přezdívka..." value="${esc(nick)}" maxlength="30">
            <button class="btn btn-primary" style="padding:3px 10px;font-size:0.75rem;" data-save-nick="${doc.id}">Uložit</button>
            <button class="btn btn-ghost"   style="padding:3px 8px;font-size:0.75rem;"  data-hide-nick="${doc.id}">✕</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;">
          <button class="btn btn-ghost" style="padding:3px 8px;font-size:0.72rem;" data-edit-nick="${doc.id}">✏️ Přezdívka</button>
          <button class="btn btn-ghost" style="padding:3px 8px;font-size:0.72rem;color:#fca5a5;" data-remove-friend="${doc.id}">Odebrat</button>
        </div>`;
      el.appendChild(row);
    });

    // Edit nickname
    el.querySelectorAll('[data-edit-nick]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('nickRow-' + btn.dataset.editNick).style.display = 'flex';
      });
    });
    el.querySelectorAll('[data-hide-nick]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('nickRow-' + btn.dataset.hideNick).style.display = 'none';
      });
    });
    el.querySelectorAll('[data-save-nick]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid  = btn.dataset.saveNick;
        const nick = document.getElementById('nickInput-' + uid).value.trim();
        try {
          await db.collection('users').doc(myUid).update({
            [`friends.${uid}.nickname`]: nick,
          });
          toast('Přezdívka uložena!');
          document.getElementById('nickRow-' + uid).style.display = 'none';
        } catch (e) { toast('Chyba: ' + e.message); }
      });
    });

    // Remove friend — delete the shared friendRequest doc. Either party is
    // allowed to delete it per firestore.rules, so this is a single legal
    // write (unlike the old batch that tried to touch both user docs).
    el.querySelectorAll('[data-remove-friend]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.removeFriend;
        confirmDialog('Odebrat přítele?', async () => {
          try {
            await db.collection('friendRequests').doc(friendMap[uid]).delete();
            delete FRIEND_MAP[uid];
            renderFriendsList(myUid, FRIEND_MAP, FRIEND_NICKNAMES);
            toast('Přítel odebrán.');
          } catch (e) { toast('Chyba: ' + e.message); }
        });
      });
    });
  });
}

function renderRequests(user, docs) {
  const el      = document.getElementById('requestsList');
  const pending = docs.filter(d => d.data().status === 'pending');
  if (!pending.length) {
    el.innerHTML = `<div style="color:var(--text-muted);font-size:0.875rem;padding:4px 0;">Žádné nové žádosti.</div>`;
    return;
  }
  el.innerHTML = '';
  pending.forEach(doc => {
    const r   = doc.data();
    const row = document.createElement('div');
    row.className = 'req-row';
    row.innerHTML = `
      <div class="f-av">${r.fromPhoto ? `<img src="${esc(r.fromPhoto)}" alt="">` : esc(initial(r.fromName || r.fromEmail))}</div>
      <div class="req-info">
        <div class="f-name">${esc(r.fromName || r.fromEmail)}</div>
        <div class="f-email">${esc(r.fromEmail || '')}</div>
      </div>
      <div class="req-actions">
        <button class="btn btn-primary"   style="padding:5px 12px;font-size:0.78rem;" data-accept="${doc.id}">✓</button>
        <button class="btn btn-secondary" style="padding:5px 10px;font-size:0.78rem;" data-decline="${doc.id}">✕</button>
      </div>`;
    el.appendChild(row);
  });

  el.querySelectorAll('[data-accept]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const reqId = btn.dataset.accept;
      try {
        // Just flip the shared request's status — both parties are allowed
        // to update it. loadFriends()'s accepted-status listeners pick this
        // up and derive the friendship from it; no cross-user doc write.
        await db.collection('friendRequests').doc(reqId).update({ status: 'accepted' });
        toast('Žádost přijata! 🎉');
      } catch (e) { toast('Chyba: ' + e.message); }
    });
  });

  el.querySelectorAll('[data-decline]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await db.collection('friendRequests').doc(btn.dataset.decline).update({ status: 'declined' });
        toast('Žádost odmítnuta.');
      } catch (e) { toast('Chyba: ' + e.message); }
    });
  });
}

// ── Pozvánka do přátel odkazem ─────────────────────────────────
// Odkaz nese náhodné id dokumentu friendInvites a platí 7 dní. Kdo ji přijme, je rovnou přítel autora:
// odkaz poslal autor sám. Pravidla ve firestore.rules to dovolí jen s platnou pozvánkou.
const FRIEND_INVITE_DAYS = 7;
function clearFriendParams() {
  const u = new URL(location.href);
  ['friendInvite', 'addFriend'].forEach(k => u.searchParams.delete(k));
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);   // po obnovení stránky se nesmí ptát znovu
}
async function copyFriendInvite(user) {
  if (user.isAnonymous) { toast('Pro přátele si nejdřív založ účet v Nastavení.'); return; }
  const btn = document.getElementById('copyFriendLink');
  btn.disabled = true;
  try {
    // Můj odkaz, který platí ještě aspoň den, se použije znovu; prošlé se uklidí
    const snap = await db.collection('friendInvites').where('fromUid', '==', user.uid).get();
    const now = Date.now();
    snap.docs.filter(d => d.data().exp <= now).forEach(d => d.ref.delete().catch(() => {}));
    let id = snap.docs.find(d => d.data().exp > now + 86400000)?.id;
    if (!id) {
      const ref = db.collection('friendInvites').doc();
      await ref.set({
        fromUid: user.uid, fromName: user.displayName || user.email || 'Uživatel', fromPhoto: user.photoURL || null,
        exp: now + FRIEND_INVITE_DAYS * 86400000,
      });
      id = ref.id;
    }
    const url = new URL('dashboard.html', location.href);
    url.searchParams.set('friendInvite', id);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'StudyBoard', text: 'Pozvánka do přátel na StudyBoardu', url: url.href }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(url.href); toast('Odkaz zkopírován! Platí 7 dní.'); }
    catch (_) { await sbPrompt('Zkopíruj odkaz', url.href, { ok: 'Hotovo', noCancel: true }); }
  } catch (e) { toast('Chyba: ' + e.message); }
  finally { btn.disabled = false; }
}
async function friendPairDocs(user, otherUid) {
  const [sent, recv] = await Promise.all([
    db.collection('friendRequests').where('fromUid', '==', user.uid).where('toUid', '==', otherUid).get(),
    db.collection('friendRequests').where('fromUid', '==', otherUid).where('toUid', '==', user.uid).get(),
  ]);
  return [...sent.docs, ...recv.docs];
}
async function handleFriendInvite(user, id) {
  try {
    const snap = await db.collection('friendInvites').doc(id).get();
    const inv = snap.exists ? snap.data() : null;
    clearFriendParams();
    if (!inv) { await sbAlert('Tahle pozvánka do přátel neexistuje.\nPožádej o nový odkaz.'); return; }
    if (inv.fromUid === user.uid) { toast('Tohle je tvůj vlastní odkaz. Pošli ho kamarádovi.'); return; }
    if (user.isAnonymous) { await sbAlert('Pro přátele potřebuješ účet.\nZaložíš si ho v Nastavení na záložce Účet.'); return; }
    if (inv.exp <= Date.now()) { await sbAlert(`Pozvánka od uživatele ${inv.fromName} vypršela.\nPožádej o nový odkaz.`); return; }
    const existing = await friendPairDocs(user, inv.fromUid);
    if (existing.some(d => d.data().status === 'accepted')) { toast(`S uživatelem ${inv.fromName} už jste přátelé.`); return; }
    const yes = await sbConfirm(`${inv.fromName} tě zve do přátel\nBudete se navzájem vidět v přátelích a můžete se zvát do místností a her.`,
      { ok: 'Přijmout', cancel: 'Teď ne', avatar: { url: inv.fromPhoto, letter: initial(inv.fromName) } });
    if (!yes) return;
    await Promise.all(existing.map(d => d.ref.delete().catch(() => {})));   // starší nevyřízená nebo odmítnutá žádost
    await db.collection('friendRequests').doc([user.uid, inv.fromUid].sort().join('_')).set({
      fromUid: user.uid, fromName: user.displayName || user.email, fromEmail: (user.email || '').toLowerCase(), fromPhoto: user.photoURL || null,
      toUid: inv.fromUid, toEmail: '', status: 'accepted', inviteId: id,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
    toast(`Ty a ${inv.fromName} jste teď přátelé!`);
  } catch (e) { toast('Pozvánku se nepodařilo přijmout: ' + e.message); }
}
// Starý odkaz s kódem: řekne, kdo zve, ale přátelství musí pořád potvrdit druhá strana (kód je trvalý)
async function offerFriendCode(user, code) {
  try {
    const snap = await db.collection('users').where('friendCode', '==', code).limit(1).get();
    clearFriendParams();
    if (snap.empty || snap.docs[0].id === user.uid) return;
    const p = snap.docs[0].data(), name = p.displayName || code;
    const yes = await sbConfirm(`${name} tě zve do přátel\nPošle se mu žádost, a až ji potvrdí, budete přátelé.`,
      { ok: 'Poslat žádost', cancel: 'Teď ne', avatar: { url: p.photoURL, letter: initial(name) } });
    if (yes) document.getElementById('sendReqBtn').click();
  } catch (_) { /* kód zůstává předvyplněný v políčku */ }
}

function setupAddFriend(user) {
  document.getElementById('sendReqBtn').addEventListener('click', async () => {
    const code  = document.getElementById('friendCodeInput').value.trim().toUpperCase();
    const errEl = document.getElementById('addFriendError');
    errEl.style.display = 'none';

    if (code.length !== 6) {
      errEl.textContent = 'Kód musí mít 6 znaků.'; errEl.style.display = 'block'; return;
    }

    const btn = document.getElementById('sendReqBtn');
    btn.disabled = true; btn.textContent = 'Hledám...';

    try {
      // Najdi uživatele podle friendCode
      const userSnap = await db.collection('users').where('friendCode', '==', code).limit(1).get();
      if (userSnap.empty) {
        errEl.textContent = 'Uživatel s tímto kódem nenalezen.';
        errEl.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Odeslat žádost'; return;
      }

      const targetDoc  = userSnap.docs[0];
      const targetUid  = targetDoc.id;
      const targetData = targetDoc.data();

      if (targetUid === user.uid) {
        errEl.textContent = 'Nemůžeš přidat sám sebe.';
        errEl.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Odeslat žádost'; return;
      }

      // Deterministic doc per pair (sorted "uidA_uidB") for the rules gate.
      // Don't .doc(pairId).get() to check existence — reading a NON-existent
      // doc is denied by the rules (resource is null) → "Missing or
      // insufficient permissions". Query both directions instead (the where
      // clauses guarantee only readable docs, so it works even with 0 hits).
      const pairId = [user.uid, targetUid].sort().join('_');
      const [sentSnap, recvSnap] = await Promise.all([
        db.collection('friendRequests').where('fromUid', '==', user.uid).where('toUid', '==', targetUid).get(),
        db.collection('friendRequests').where('fromUid', '==', targetUid).where('toUid', '==', user.uid).get(),
      ]);
      const existingDocs = [...sentSnap.docs, ...recvSnap.docs];
      if (existingDocs.some(d => d.data().status === 'accepted')) {
        errEl.textContent = 'Tento uživatel je již tvůj přítel.';
        errEl.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Odeslat žádost'; return;
      }
      if (existingDocs.some(d => d.data().status === 'pending')) {
        errEl.textContent = 'Žádost už byla odeslána.';
        errEl.style.display = 'block';
        btn.disabled = false; btn.textContent = 'Odeslat žádost'; return;
      }
      // Clear any leftover declined request(s) before re-sending.
      await Promise.all(existingDocs.map(d => d.ref.delete().catch(() => {})));

      await db.collection('friendRequests').doc(pairId).set({
        fromUid:   user.uid,
        fromName:  user.displayName || user.email,
        fromEmail: (user.email || '').toLowerCase(),
        fromPhoto: user.photoURL || null,
        toUid:     targetUid,
        toEmail:   (targetData.email || '').toLowerCase(),
        status:    'pending',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });

      document.getElementById('friendCodeInput').value = '';
      toast(`Žádost odeslána uživateli ${targetData.displayName || code}!`);
    } catch (e) {
      errEl.textContent = 'Chyba: ' + e.message;
      errEl.style.display = 'block';
    }
    btn.disabled = false; btn.textContent = 'Odeslat žádost';
  });
}

// ── Modal helpers ───────────────────────────────────────────────
// ── Téma / vzhled ────────────────────────────────────────────────
// Applies instantly and caches to localStorage — version.js reads that
// cache in <head> on every page, so the choice sticks across the whole app
// without a flash of the default theme.
function applyTheme(theme) {
  if (theme) document.documentElement.setAttribute('data-theme', theme);
  else document.documentElement.removeAttribute('data-theme');
  if (theme) localStorage.setItem('sb_theme', theme);
  else localStorage.removeItem('sb_theme');
  markSelectedTheme(theme);
}

function markSelectedTheme(theme) {
  // kočičí téma je easter egg: v nabídce je, až když si ho někdo odemkne (hlasitost 9 a 9)
  let cat = theme === 'kocka';
  try { cat = cat || localStorage.getItem('sb_cat') === '1'; } catch (_) { /* nic */ }
  document.querySelectorAll('#themePicker [data-theme="kocka"]').forEach(b => { b.hidden = !cat; });
  document.querySelectorAll('#themePicker .theme-opt').forEach(opt => {
    opt.classList.toggle('selected', (opt.dataset.theme || '') === (theme || ''));
  });
}

// ── Settings (vzhled + Gemini/Groq klíče) ───────────────────────
// ── AI keys live in a PRIVATE subcollection ───────────────────
// users/{uid} has `allow read: if isAuth()` so that friend and member
// profiles can be shown — which means anything stored there is visible to
// every signed-in user, guests included. API keys therefore live in
// users/{uid}/private/ai, readable only by their owner.
function aiKeyDoc(uid) { return db.collection('users').doc(uid).collection('private').doc('ai'); }

async function loadAiKeys(user) {
  try {
    const snap = await aiKeyDoc(user.uid).get();
    const d = snap.exists ? snap.data() : {};
    if (!snap.exists) return;
    // Podle účtu i mazání: klíč odebraný na jiném zařízení tady nesmí zůstat, jinak by přebil nově vybraného poskytovatele
    if (d.geminiKey) localStorage.setItem('sb_gemini_key', d.geminiKey); else localStorage.removeItem('sb_gemini_key');
    if (d.groqKey)   localStorage.setItem('sb_groq_key', d.groqKey);     else localStorage.removeItem('sb_groq_key');
  } catch (_) { /* offline or rules not published — localStorage still works */ }
}

// One-time move of keys that were stored on the public profile document,
// plus deletion of the exposed copies.
async function migrateAiKeys(user, snap) {
  if (!snap.exists) return;
  const d = snap.data();
  if (!d.geminiKey && !d.groqKey) return;
  try {
    await aiKeyDoc(user.uid).set({
      geminiKey: d.geminiKey || null,
      groqKey:   d.groqKey || null,
    }, { merge: true });
    await db.collection('users').doc(user.uid).update({
      geminiKey: firebase.firestore.FieldValue.delete(),
      groqKey:   firebase.firestore.FieldValue.delete(),
    });
  } catch (_) { /* retried on the next load */ }
}

function setupSettings(user) {
  const btn      = document.getElementById('settingsBtn');
  if (new URLSearchParams(location.search).get('open') === 'settings') setTimeout(() => { btn.click(); showSettingsTab(new URLSearchParams(location.search).get('tab')); });   // z telefonu
  const keyInput = document.getElementById('settingsAiKey');
  const keyStatus = document.getElementById('aiKeyStatus');
  const keyHint  = document.getElementById('aiKeyHint');
  const provBox  = document.getElementById('aiProvider');
  const PROV = {
    gemini: { store: 'sb_gemini_key', ph: 'AQ.Ab8R…', hint: 'Zdarma na <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener" style="color:var(--accent);">aistudio.google.com</a>. Umí všechno včetně kontroly faktů.' },
    groq:   { store: 'sb_groq_key',   ph: 'gsk_…',   hint: 'Zdarma na <a href="https://console.groq.com/keys" target="_blank" rel="noopener" style="color:var(--accent);">console.groq.com</a>. Kontrola faktů s ním nefunguje, ta potřebuje Gemini.' },
  };
  let prov = 'gemini';

  const updateStatus = (key, saved) => {
    if (key) { keyStatus.textContent = saved ? '✓ uloženo' : '✓ nastaven'; keyStatus.style.color = '#4ade80'; }
    else     { keyStatus.textContent = 'nenastaveno'; keyStatus.style.color = 'var(--text-muted)'; }
  };
  const showProv = p => {
    prov = p;
    provBox.querySelectorAll('[data-prov]').forEach(b => b.classList.toggle('selected', b.dataset.prov === p));
    keyInput.placeholder = PROV[p].ph;
    keyHint.innerHTML = PROV[p].hint;
    keyInput.value = localStorage.getItem(PROV[p].store) || '';
    updateStatus(keyInput.value);
  };
  // Přepnutí jen ukáže klíč daného poskytovatele. Uloží se až vložený klíč a teprve ten smaže klíč toho druhého.
  provBox.addEventListener('click', e => { const b = e.target.closest('[data-prov]'); if (b) showProv(b.dataset.prov); });

  // Vše v nastavení platí hned, tlačítko Uložit není. Klíč se ukládá po opuštění políčka nebo Enteru.
  const showSettingsTab = id => {
    const tab = document.querySelector(`#settingsModal .hp-tab[data-set="${CSS.escape(id || '')}"]`) ? id : 'look';
    document.querySelectorAll('#settingsModal .hp-tab').forEach(t => { const on = t.dataset.set === tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    document.querySelectorAll('#settingsModal .set-pane').forEach(p => { p.hidden = p.dataset.set !== tab; });
    document.querySelector('#settingsModal .hp-body').scrollTop = 0;
  };
  window.showSettingsTab = showSettingsTab;
  document.querySelector('#settingsModal .hp-tabs').addEventListener('click', e => { const t = e.target.closest('.hp-tab'); if (t) showSettingsTab(t.dataset.set); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !document.getElementById('settingsModal').classList.contains('open') || document.querySelector('.hp-wrap:not([hidden]), .sbd-wrap, .ph-wrap:not([hidden])')) return;
    document.activeElement?.blur?.();   // rozepsaný klíč se uloží
    closeModal('settingsModal');
  });

  // Pozadí poznámek
  const paperBox = document.getElementById('paperPicker');
  const showPaper = () => { let v = ''; try { v = localStorage.getItem('sb_note_paper') || ''; } catch (_) {} paperBox.querySelectorAll('[data-paper]').forEach(b => b.classList.toggle('selected', b.dataset.paper === v)); };
  paperBox.addEventListener('click', e => {
    const b = e.target.closest('[data-paper]'); if (!b) return;
    try { if (b.dataset.paper) localStorage.setItem('sb_note_paper', b.dataset.paper); else localStorage.removeItem('sb_note_paper'); } catch (_) {}
    showPaper();
  });

  // Zvuk (stejné nastavení jako ikona reproduktoru v liště)
  const soundPane = document.querySelector('#settingsModal .set-pane[data-set="sound"]');
  const showSound = () => {
    const S = window.SBSound?.get(); if (!S) return;
    soundPane.querySelectorAll('[data-snd]').forEach(c => { c.checked = !!S[c.dataset.snd]; });
    soundPane.querySelectorAll('[data-vol]').forEach(r => { r.value = Math.round(S[r.dataset.vol] * 100); });
  };
  soundPane.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.vol) window.SBSound?.set(t.dataset.vol, +t.value / 100);
    if (t.dataset.snd) window.SBSound?.set(t.dataset.snd, t.checked);
  });

  // Výběr tématu — aplikuje se okamžitě, uloží se i na účet
  document.querySelectorAll('#themePicker .theme-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      const theme = opt.dataset.theme || '';
      applyTheme(theme);
      db.collection('users').doc(user.uid)
        .update({ theme })
        .catch(() => { /* offline — localStorage stačí, doc se srovná příště */ });
    });
  });

  // Grafika her (Zombie Survival, Obrana) — uloží se na účet, hra si ji při dalším otevření vezme (js/gfxpref.js)
  const gfxPicker = document.getElementById('gfxPicker');
  const renderGfx = vals => {
    if (!gfxPicker || !window.SBGfx) return;
    gfxPicker.innerHTML = Object.entries(SBGfx.GAMES).map(([game, G]) => {
      const cur = (vals && vals[game]) || SBGfx.read(game);
      return `<div><div class="gfx-row-name">${G.icon} ${G.name}</div><div class="gfx-seg">${G.opts.map(([k, n, d]) =>
        `<button type="button" data-game="${game}" data-v="${k}" title="${d}" class="${k === cur ? 'selected' : ''}">${n}</button>`).join('')}</div></div>`;
    }).join('');
  };
  gfxPicker?.addEventListener('click', e => {
    const b = e.target.closest('[data-game]'); if (!b) return;
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('selected', x === b));
    SBGfx.save(user.uid, b.dataset.game, b.dataset.v);
  });

  document.getElementById('helpOpenBtn')?.addEventListener('click', () => window.SBHelp?.open());

  // Předvyplň aktuálně uloženými klíči
  btn.addEventListener('click', () => {
    showSettingsTab('look');
    showPaper();
    showSound();
    renderGfx(null);
    window.SBGfx?.load(user.uid).then(g => { if (g) renderGfx(g); });
    renderAccountMethods();
    showProv(!localStorage.getItem('sb_gemini_key') && localStorage.getItem('sb_groq_key') ? 'groq' : 'gemini');
    markSelectedTheme(localStorage.getItem('sb_theme') || '');
    openModal('settingsModal');
  });

  keyInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); keyInput.blur(); } });
  keyInput.addEventListener('change', async () => {
    const key = keyInput.value.trim();
    if (key === (localStorage.getItem(PROV[prov].store) || '')) return;
    // Klíč je jen jeden: uložením se ten od druhého poskytovatele smaže
    const gKey = prov === 'gemini' ? key : '';
    const qKey = prov === 'groq' ? key : '';
    try {
      if (gKey) localStorage.setItem('sb_gemini_key', gKey); else localStorage.removeItem('sb_gemini_key');
      if (qKey) localStorage.setItem('sb_groq_key', qKey);   else localStorage.removeItem('sb_groq_key');
      await aiKeyDoc(user.uid).set({
        geminiKey: gKey || null,
        groqKey:   qKey || null,
      }, { merge: true });
      updateStatus(key, true);
    } catch(e) { toast('Chyba: ' + e.message); }
  });
}

// ── Účet: víc způsobů přihlášení k jednomu účtu ─────────────────
// Firebase umí k jednomu účtu připojit Google i e-mail + heslo (linkWith…).
// Host (anonymní) si tím udělá trvalý účet a nepřijde o to, co vytvořil.
const ACCT_ERR = {
  'auth/credential-already-in-use': 'Tenhle Google účet už patří k jinému účtu StudyBoardu.',
  'auth/email-already-in-use': 'Tenhle e-mail už má jiný účet StudyBoardu.',
  'auth/provider-already-linked': 'Tenhle způsob přihlášení už máš připojený.',
  'auth/weak-password': 'Heslo musí mít aspoň 6 znaků.',
  'auth/invalid-email': 'Neplatná e-mailová adresa.',
  'auth/popup-closed-by-user': 'Okno s Googlem bylo zavřeno.',
  'auth/no-such-provider': 'Tenhle způsob přihlášení už připojený není.',
};
const acctMsg = e => ACCT_ERR[e.code] || e.message;
// Citlivé změny chtějí čerstvé přihlášení — s Googlem to jde rovnou oknem.
async function acctFresh(fn) {
  try { return await fn(); }
  catch (e) {
    if (e.code !== 'auth/requires-recent-login') throw e;
    const u = auth.currentUser;
    if ((u.providerData || []).some(p => p.providerId === 'google.com')) {
      await u.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
      return fn();
    }
    throw new Error('Z bezpečnostních důvodů se nejdřív odhlas a znovu přihlas, pak to zopakuj.');
  }
}
function renderAccountMethods() {
  const el = document.getElementById('acctMethods');
  const u = auth.currentUser;
  if (!el || !u) return;
  const has = id => (u.providerData || []).some(p => p.providerId === id);
  const google = (u.providerData || []).find(p => p.providerId === 'google.com');
  const guest = u.isAnonymous;
  const n = (u.providerData || []).length;
  const row = (ico, title, sub, action) => `<div class="acct-row"><span class="acct-ico">${ico}</span><span class="acct-txt"><b>${title}</b><small>${sub}</small></span>${action || ''}</div>`;
  let html = guest ? '<p class="acct-note">Jsi přihlášený jako <b>host</b>. Připoj Google nebo e-mail s heslem a z hosta se stane trvalý účet — všechno, co máš, zůstane.</p>' : '';
  html += has('google.com')
    ? row('🟢', 'Google', esc(google.email || ''), n > 1 ? '<button type="button" class="btn btn-ghost btn-sm" data-acct="unlink-google">Odebrat</button>' : '')
    : row('⚪', 'Google', 'nepřipojeno', '<button type="button" class="btn btn-secondary btn-sm" data-acct="link-google">Připojit Google</button>');
  html += has('password')
    ? row('🟢', 'E-mail a heslo', esc(u.email || ''), '<button type="button" class="btn btn-ghost btn-sm" data-acct="reset">Změnit heslo</button>' + (n > 1 ? '<button type="button" class="btn btn-ghost btn-sm" data-acct="unlink-password">Odebrat</button>' : ''))
    : row('⚪', 'E-mail a heslo', 'nepřipojeno', '<button type="button" class="btn btn-secondary btn-sm" data-acct="show-pw">Přidat heslo</button>');
  html += `<form class="acct-pw" id="acctPwForm" hidden>
      <input type="email" class="input" id="acctEmail" placeholder="E-mail" autocomplete="username" ${u.email ? `value="${esc(u.email)}" readonly` : ''}>
      <input type="password" class="input" id="acctPw" placeholder="Nové heslo (aspoň 6 znaků)" autocomplete="new-password" minlength="6">
      <input type="password" class="input" id="acctPw2" placeholder="Heslo znovu" autocomplete="new-password" minlength="6">
      <button type="submit" class="btn btn-primary btn-sm">Uložit heslo</button>
    </form>
    <p class="acct-note">Je to pořád jeden účet — místnosti, kartičky i přátelé jsou stejné, ať se přihlásíš kterýmkoli způsobem.</p>`;
  el.innerHTML = html;
  const done = msg => { toast(msg); auth.currentUser.reload().then(renderAccountMethods); };
  el.onclick = async e => {
    const a = e.target.closest('[data-acct]')?.dataset.acct;
    if (!a) return;
    const user = auth.currentUser;
    try {
      if (a === 'show-pw') { const f = document.getElementById('acctPwForm'); f.hidden = false; (user.email ? f.querySelector('#acctPw') : f.querySelector('#acctEmail')).focus(); }
      if (a === 'link-google') { await user.linkWithPopup(new firebase.auth.GoogleAuthProvider()); done('Google připojen ✓ — teď se můžeš přihlásit i přes Google.'); }
      if (a === 'unlink-google' || a === 'unlink-password') {
        const id = a === 'unlink-google' ? 'google.com' : 'password';
        confirmDialog(id === 'google.com' ? 'Odebrat přihlášení přes Google?' : 'Odebrat přihlášení e-mailem a heslem?', async () => {
          try { await acctFresh(() => auth.currentUser.unlink(id)); done('Odebráno.'); } catch (er) { toast(acctMsg(er)); }
        });
      }
      if (a === 'reset') { await auth.sendPasswordResetEmail(user.email); toast(`Poslal jsem e-mail na ${user.email} s odkazem pro změnu hesla.`); }
    } catch (er) { toast(acctMsg(er)); }
  };
  document.getElementById('acctPwForm').onsubmit = async e => {
    e.preventDefault();
    const email = document.getElementById('acctEmail').value.trim(), pw = document.getElementById('acctPw').value, pw2 = document.getElementById('acctPw2').value;
    if (pw !== pw2) { toast('Hesla se neshodují.'); return; }
    if (pw.length < 6) { toast('Heslo musí mít aspoň 6 znaků.'); return; }
    try {
      const cred = firebase.auth.EmailAuthProvider.credential(email, pw);
      await acctFresh(() => auth.currentUser.linkWithCredential(cred));
      done(`Heslo přidáno ✓ — teď se můžeš přihlásit i e-mailem ${email} a heslem.`);
    } catch (er) { toast(acctMsg(er)); }
  };
}

function setupModalClose() {
  document.querySelectorAll('.modal-overlay').forEach(ov => {
    ov.addEventListener('click', e => { if (e.target === ov) closeModal(ov.id); });
  });
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
}
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ── Generic confirm popup (replaces native confirm()) ───────────
function confirmDialog(message, onConfirm) {
  const overlay = document.getElementById('confirmModal');
  document.getElementById('confirmModalText').textContent = message;
  overlay.classList.add('open');

  // Clone-replace so stale listeners from a previous (possibly
  // backdrop-dismissed) call can't stack and fire more than once.
  const oldYes = document.getElementById('confirmModalYes');
  const oldNo  = document.getElementById('confirmModalNo');
  const yesBtn = oldYes.cloneNode(true);
  const noBtn  = oldNo.cloneNode(true);
  oldYes.replaceWith(yesBtn);
  oldNo.replaceWith(noBtn);

  yesBtn.addEventListener('click', () => { overlay.classList.remove('open'); onConfirm(); });
  noBtn.addEventListener('click',  () => overlay.classList.remove('open'));
}

function setupColorInput(inputId, swatchId, hexId) {
  const input  = document.getElementById(inputId);
  const swatch = document.getElementById(swatchId);
  const hex    = document.getElementById(hexId);
  if (!input) return;
  input.addEventListener('input', () => {
    swatch.style.background = input.value;
    hex.textContent = input.value;
  });
}

// ── Toast ───────────────────────────────────────────────────────
// ── Uvítání nového uživatele ─────────────────────────────────
// Jednou, když člověk ještě nemá žádnou místnost: tři první kroky a cesta k tutoriálu.
// Kdo uvítání zavřel, má ho poznamenané v prohlížeči i v profilu (welcomed), takže se nevrátí.
let WELCOME_SHOWN = false;
async function maybeWelcome(user) {
  if (WELCOME_SHOWN) return;
  try { if (localStorage.getItem('sb_welcomed')) return; } catch (_) {}
  try { if ((await db.collection('users').doc(user.uid).get()).data()?.welcomed) return; } catch (_) {}
  if (WELCOME_SHOWN || document.querySelector('.modal-overlay.open')) return;
  WELCOME_SHOWN = true;
  const step = (w, title, text) => `<li><button type="button" class="welcome-step" data-w="${w}"><b>${title}</b><small>${text}</small></button></li>`;
  const ov = document.createElement('div');
  ov.className = 'modal-overlay open'; ov.id = 'welcomeModal';
  ov.innerHTML = `<div class="modal welcome-modal" role="dialog" aria-labelledby="welcomeTitle">
      <div class="modal-header"><h3 id="welcomeTitle">Vítej ve StudyBoardu</h3><button class="modal-close" data-x aria-label="Zavřít">✕</button></div>
      <p class="welcome-sub">Tři kroky a můžeš se učit. Klikni na ten, kterým chceš začít.</p>
      <ol class="welcome-steps">
        ${step('room', 'Založ místnost', 'Nástěnka na poznámky a soubory. Můžeš do ní pozvat spolužáky.')}
        ${step('deck', 'Udělej si kartičky', 'Vlastní balíček, nebo hotový balíček z předmětu, který zrovna potřebuješ.')}
        ${step('games', 'Zahraj si', 'Hry berou otázky z tvých kartiček, takže se učíš i u hraní.')}
      </ol>
      <div class="modal-footer"><button type="button" class="btn btn-ghost" data-w="help">Projít tutoriál</button><button type="button" class="btn btn-primary" data-x>Rozumím</button></div>
    </div>`;
  document.body.appendChild(ov);
  const close = () => {
    ov.remove();
    document.removeEventListener('keydown', onKey);
    try { localStorage.setItem('sb_welcomed', '1'); } catch (_) {}
    db.collection('users').doc(user.uid).set({ welcomed: true }, { merge: true }).catch(() => {});
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  ov.addEventListener('click', e => {
    if (e.target === ov || e.target.closest('[data-x]')) { close(); return; }
    const w = e.target.closest('[data-w]')?.dataset.w;
    if (!w) return;
    close();
    if (w === 'room') document.getElementById('createBtn')?.click();
    else if (w === 'deck') document.querySelector('.tab-btn[data-tab="flash"]')?.click();
    else if (w === 'games') document.querySelector('.tab-btn[data-tab="games"]')?.click();
    else if (w === 'help') window.SBHelp?.open();
  });
}

function toast(msg) {
  if (typeof sbErr === 'function') msg = sbErr(msg);
  const wrap = document.getElementById('toastWrap');
  const el   = document.createElement('div');
  el.className = 'toast'; el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

// ── Helpers ─────────────────────────────────────────────────────
function genCode() { return Math.random().toString(36).substring(2, 8).toUpperCase(); }
function initial(s) { return (s || '?')[0].toUpperCase(); }
function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }   // uvozovky kvůli použití v atributech
function fmtDate(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'short', year: 'numeric' });
}
