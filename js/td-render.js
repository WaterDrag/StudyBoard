// ═══ td-render.js — vykreslení hry Obrana království na canvas
// Pozadí mapy se předkreslí jednou, slizáci a věže se kreslí z jednoduchých tvarů
// (procedurální grafika; časem ji nahradí sprity). Kreslí se ve světových
// souřadnicích 1040×720, škálování řeší td.js.

const TR = (() => {
  const TAU = Math.PI * 2;
  const bgCache = new Map();
  const spriteCache = new Map();
  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function off(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // Styl grafiky (localStorage td_gfx): '1' Detailní (Gemini, js/td-sprites-*.js), '0' Kreslená (tady),
  // '2' Super (js/td-super-*.js do window.TDSS; co ještě nemá, kreslí Detailní)
  const gfx = () => { try { const v = localStorage.getItem('td_gfx'); return v === '0' || v === '2' ? v : '1'; } catch (_) { return '1'; } };
  const useTDS = () => !!window.TDS?.background && gfx() !== '0';
  const sup = () => (gfx() === '2' && window.TDSS) || null;

  /* ── Super grafika: věže a střely z registru TDSS (vlastní mezipaměť, ať se nepere s Detailní) ── */
  const supCache = new Map();
  function supCached(key, size, draw) {
    let c = supCache.get(key);
    if (!c) { c = off(size, size); const g = c.getContext('2d'); g.translate(size / 2, size / 2); try { draw(g); } catch (_) { /* nic */ } supCache.set(key, c); }
    return c;
  }
  function supTower(g, t, x, y, ang, s) {
    const d = TDSS.drawers[t.type], size = Math.ceil(Math.max(24, t.r) * 4), up = t.up.join();
    g.drawImage(supCached(['b', t.type, up, size].join('|'), size, c => d.base(c, t.up)), x - size / 2, y - size / 2);
    g.save(); g.translate(x, y); g.rotate(ang);
    if (s.firing > 0) d.turret(g, t.up, s);   // zákluz a záblesk se kreslí živě, jinak z mezipaměti
    else g.drawImage(supCached(['t', t.type, up, s.buffed ? 1 : 0, s.cock == null ? '' : Math.round(s.cock * 6), s.beast ? 1 : 0, s.away ? 1 : 0, s.mode || '', size].join('|'), size, c => d.turret(c, t.up, s)), -size / 2, -size / 2);
    g.restore();
  }
  function supProj(g, kind, x, y, ang) {
    const d = TDSS.projectileDrawers[kind];
    const spin = TDSS.projectileSpin?.[kind];   // čepele, sudy a lahvičky se za letu točí
    g.save(); g.translate(x, y); g.rotate(ang + (spin ? performance.now() / 1000 * spin : 0)); g.drawImage(supCached('p|' + kind, 48, d), -24, -24); g.restore();
  }
  function hasSup(id) { return !!sup()?.drawers?.[id]; }
  function supTowerIcon(id, size) {   // stejné měřítko jako ikony Detailní grafiky (plocha 60×60)
    const d = window.TDSS?.drawers?.[id]; if (!d) return null;
    const c = off(size, size), g = c.getContext('2d'); g.scale(size / 60, size / 60); g.translate(30, 30);
    try { d.base(g, [0, 0, 0]); d.turret(g, [0, 0, 0], {}); } catch (_) { /* nic */ }
    return c;
  }

  /* ── Pozadí mapy ───────────────────────────────────────────── */
  const shownObst = map => (map.obstacles || []).filter(o => !o.hidden && !artOf(map).obstacles?.[o.name]);   // skryté jen brání stavění (pod hradem)
  function rawBackground(map, paths) {
    const S = sup();
    if (S?.background) return S.background(bgMap(map));
    if (useTDS()) return TDS.background(bgMap(map));
    if (bgCache.has(bgId(map))) return bgCache.get(bgId(map));
    const c = off(TW, TH), g = c.getContext('2d'), r = rng(map.id.length * 977 + 13);
    // tráva
    const grd = g.createLinearGradient(0, 0, TW, TH);
    grd.addColorStop(0, '#4d8a3f'); grd.addColorStop(1, '#3f7a35');
    g.fillStyle = grd; g.fillRect(0, 0, TW, TH);
    for (let i = 0; i < 2600; i++) {
      const x = r() * TW, y = r() * TH;
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
      g.fillRect(x, y, 2 + r() * 3, 2 + r() * 3);
    }
    const bare = artOf(map).bare;   // jeskyně, sopka…: bez trávy, kvítek a stromů
    for (let i = 0; i < 380 && !bare; i++) {   // trsy trávy
      const x = r() * TW, y = r() * TH;
      g.strokeStyle = r() < 0.5 ? '#5fa34c' : '#356b2c'; g.lineWidth = 1.4;
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * 3 + (r() - 0.5) * 2, y - 5 - r() * 4); g.stroke(); }
    }
    for (let i = 0; i < 90 && !bare; i++) {   // kvítka
      const x = r() * TW, y = r() * TH;
      g.fillStyle = ['#fde68a', '#fca5a5', '#f9a8d4', '#ffffff', '#c4b5fd'][Math.floor(r() * 5)];
      g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill();
    }
    // stromy na okrajích (nezasahují do cesty)
    for (let i = 0; i < 46 && !bare; i++) {
      const edge = r() < 0.5, x = edge ? (r() < 0.5 ? r() * 40 : TW - r() * 40) : r() * TW, y = edge ? r() * TH : (r() < 0.5 ? r() * 34 : TH - r() * 34);
      if (distToTrackOn(paths, x, y) < 60) continue;
      tree(g, x, y, 14 + r() * 10, r);
    }
    // voda
    if (!artOf(map).water) (map.water_zones || []).forEach(z => {
      g.save();
      rrect(g, z.x - 6, z.y - 6, z.width + 12, z.height + 12, 26); g.fillStyle = '#8b6b3e'; g.fill();
      rrect(g, z.x, z.y, z.width, z.height, 22);
      const wg = g.createLinearGradient(z.x, z.y, z.x, z.y + z.height); wg.addColorStop(0, '#3b82c4'); wg.addColorStop(1, '#1e5a96');
      g.fillStyle = wg; g.fill();
      g.strokeStyle = 'rgba(191,219,254,.6)'; g.lineWidth = 2; g.stroke();
      g.restore();
    });
    // cesta
    paths.forEach(p => {
      g.lineJoin = 'round'; g.lineCap = 'round';
      const line = () => { g.beginPath(); p.pts.forEach((q, i) => i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)); };
      line(); g.strokeStyle = '#6b4a24'; g.lineWidth = TRACK_HALF * 2 + 10; g.stroke();
      line(); g.strokeStyle = '#b98b52'; g.lineWidth = TRACK_HALF * 2; g.stroke();
      line(); g.strokeStyle = 'rgba(255,240,200,.18)'; g.lineWidth = TRACK_HALF; g.stroke();
    });
    // kamínky na cestě
    paths.forEach(p => {
      for (let d = 0; d < p.len; d += 9) {
        const q = posAtOn(p, d), o = (r() - 0.5) * TRACK_HALF * 1.6;
        g.fillStyle = r() < 0.5 ? 'rgba(90,60,30,.35)' : 'rgba(255,235,200,.25)';
        g.beginPath(); g.arc(q.x + Math.cos(q.ang + 1.57) * o, q.y + Math.sin(q.ang + 1.57) * o, 1 + r() * 2, 0, TAU); g.fill();
      }
    });
    // překážky
    shownObst(map).forEach(o => obstacle(g, o, r));
    // jeskyně na začátku, hrad na konci
    const starts = new Map(), ends = new Map();
    paths.forEach(p => { const a = p.pts[0], b = p.pts[p.pts.length - 1]; starts.set(a.x + ',' + a.y, a); ends.set(b.x + ',' + b.y, b); });
    starts.forEach(a => cave(g, a));
    ends.forEach(b => castle(g, b));
    bgCache.set(bgId(map), c);
    return c;
  }
  /* Prostředí mapy (map.theme): přebarví zeleň a cestu v hotovém pozadí, takže platí pro všechny tři styly.
     Barva = [odstín 0–1, sytost, světlost] → nová; grass = trávník, wood = stromy a stíny, n = pomalý šum 0–1, road = cesta a hlína. */
  const THEMES = {
    autumn: { grass: (h, s, l, n, wood) => wood ? [0.025 + n * 0.065, 0.78, l * 1.12] : [0.115 + n * 0.03, 0.56, l * 0.72 + 0.2], road: (h, s, l) => [0.07, s * 0.6, l * 0.72] },
    winter: { grass: (h, s, l, n, wood) => l < 0.2 ? [0.42, s * 0.5, l] : wood ? [0.47, 0.16, 0.32 + l * 0.8] : [0.58, 0.3, Math.min(0.97, 0.68 + l * 0.45)], road: (h, s, l) => [0.07, s * 0.35, l * 0.9] },
    desert: { grass: (h, s, l, n, wood) => wood ? [0.2, s * 0.6, l * 1.05] : [0.115, 0.55, Math.min(0.86, l * 0.8 + 0.34)], road: (h, s, l) => [0.05, s * 0.75, l * 0.74] },
    swamp: { grass: (h, s, l, n, wood) => wood ? [0.3, s * 0.6, l * 0.8] : [0.36 + n * 0.07, s * 0.62, l * 0.6 + 0.08], road: (h, s, l) => [0.1, s * 0.6, l * 0.78] },
  };
  /* Vlastní výtvarno mapy: TD.mapArt[id] = { colors: {grass, wood, road}, decor(ctx, H), live(ctx, H, t), obstacles: { 'Jméno': (ctx, H, w, h) } }.
     bare: true = hra nepřidá trsy trávy, kytky, keře ani stromy. water(ctx, H, z, t) = vlastní voda: t == null předkreslí břeh a hladinu do pozadí,
     jinak živá vrstva každý snímek (nejsnáz přes H.pool); led kreslí hra přes ni.
     decor se předkreslí jednou do hotového pozadí, live běží každý snímek pod slizáky, obstacles nahradí kresbu překážky. */
  const artOf = map => TD.mapArt?.[map.id] || {};
  const hsl = hex => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 510;
    return [d ? ((mx === r ? (g - b) / d + 6 : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6) % 1 : 0, d ? d / 255 / (1 - Math.abs(2 * l - 1)) : 0, l]; };
  const colorTheme = cs => { const G0 = hsl(cs.grass), W0 = hsl(cs.wood), R0 = hsl(cs.road), lim = v => Math.max(0.03, Math.min(0.97, v));
    return { grass: (h, s, l, n, wood) => wood ? [W0[0], W0[1], lim(W0[2] + (l - 0.36) * 0.6)] : [G0[0], G0[1], lim(G0[2] + (l - 0.45) * 0.6)], road: (h, s, l) => [R0[0], R0[1], lim(R0[2] + (l - 0.5) * 0.7)] }; };
  const ofPhase = (v, map) => Array.isArray(v) ? v[Math.min(map.phase || 0, v.length - 1)] : v;   // hodnota pro každou fázi zvlášť, nebo jedna pro všechny
  const themeOf = map => { const c = ofPhase(artOf(map).colors, map); return c ? colorTheme(c) : THEMES[map.theme]; };
  const bgId = map => map.id + (map.phase ? '@' + map.phase : '');
  const bgMap = map => ({ id: bgId(map), paths: map.paths, track_width_px: TRACK_HALF * 2, water_zones: artOf(map).water ? [] : map.water_zones || [], obstacles: shownObst(map), bare: !!artOf(map).bare });
  // Cesta, po které v téhle fázi nikdo nejde, zaroste (kde se nekryje s otevřenou)
  function closedPaths(g, map, paths) {
    const open = map.phases?.[map.phase || 0].open_paths; if (!open) return;
    const on = open.map(i => paths[i]), c = off(TW, TH), q = c.getContext('2d'); q.fillStyle = '#4d8a3f';   // barvu prostředí dá až tint
    paths.forEach((p, i) => { if (!open.includes(i)) for (let d = 0; d < p.len; d += 5) { const s = posAtOn(p, d); if (d < 88 || d > p.len - 90 || distToTrackOn(on, s.x, s.y) < TRACK_HALF * 2) continue; q.beginPath(); q.arc(s.x, s.y, TRACK_HALF + 4, 0, TAU); q.fill(); } });
    g.save(); g.globalAlpha = 0.62; g.drawImage(c, 0, 0); g.restore();
  }
  // Pomocník H pro kresby map: náhoda ze semínka, volné místo a základní tvary s obrysem
  function artHelper(map, paths) {
    const r = rng([...map.id].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7)), ends = map.paths.flatMap(p => [p[0], p[p.length - 1]]);
    const fin = (g, fill, line, lw = 2) => { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); } };
    const H = {
      W: TW, H: TH, phase: map.phase || 0, rnd: (a = 0, b = 1) => a + r() * (b - a), pick: l => l[Math.floor(r() * l.length)],
      free: (x, y, m = 0) => x >= m && y >= m && x <= TW - m && y <= TH - m && distToTrackOn(paths, x, y) > TRACK_HALF + 6 + m && !ends.some(e => Math.hypot(e.x - x, e.y - y) < 95 + m)
        && ![...(map.water_zones || []), ...(map.obstacles || [])].some(z => x > z.x - 8 - m && x < z.x + z.width + 8 + m && y > z.y - 8 - m && y < z.y + z.height + 8 + m),
      scatter: (n, m, draw) => { for (let i = 0, k = 0; i < n && k < n * 30; k++) { const x = r() * TW, y = r() * TH; if (H.free(x, y, m)) { draw(x, y, i); i++; } } },
      shadow: (g, x, y, rx, ry = rx) => { g.fillStyle = 'rgba(10,15,8,.26)'; g.beginPath(); g.ellipse(x + rx * 0.14 + 2, y + ry * 0.18 + 3, rx, ry, 0, 0, TAU); g.fill(); },
      ellipse: (g, x, y, rx, ry, fill, line, lw, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); fin(g, fill, line, lw); },
      box: (g, x, y, w, h, rad, fill, line, lw) => { rrect(g, x, y, w, h, Math.min(rad, w / 2, h / 2)); fin(g, fill, line, lw); },
      poly: (g, pts, fill, line, lw) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); fin(g, fill, line, lw); },
      line: (g, pts, color, lw) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); fin(g, null, color, lw); },
      blob: (g, x, y, rx, ry, fill, line, lw, rough = 0.15) => {   // oblý nepravidelný tvar
        const q = []; for (let i = 0; i < 10; i++) { const k = 1 - rough + r() * rough * 2; q.push([x + Math.cos(i / 10 * TAU) * rx * k, y + Math.sin(i / 10 * TAU) * ry * k]); }
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(q[9], q[0]);
        g.beginPath(); g.moveTo(s[0], s[1]); q.forEach((p, i) => { const m = mid(p, q[(i + 1) % 10]); g.quadraticCurveTo(p[0], p[1], m[0], m[1]); }); g.closePath(); fin(g, fill, line, lw);
      },
    };
    H.pool = (g, z, t, o) => pool(g, H, z, t, o);
    return H;
  }
  /* Vodní plocha s vlastním vzhledem. o = { bank, line, deep, mid, edge, wave, kind }, barvy hex kromě wave ('r,g,b').
     kind: 'sea' pěna u břehu, 'spring' bubliny a pára, 'flow' proud doprava, 'glow' pomalé záření; všude běží vlnky. */
  function pool(g, H, z, t, o) {
    const cx = z.x + z.width / 2, cy = z.y + z.height / 2, sd = (z.x * 7 + z.y * 3) % 6;
    const ring = pad => { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, c = Math.cos(a), s = Math.sin(a), k = 1 + Math.sin(a * 5 + sd) * 0.022 + Math.sin(a * 3 - sd) * 0.016;
      q.push([cx + (z.width / 2 + pad) * k * Math.sign(c) * Math.abs(c) ** 0.45, cy + (z.height / 2 + pad) * k * Math.sign(s) * Math.abs(s) ** 0.45]); } return q; };
    if (t == null) {
      g.save(); g.translate(3, 5); H.poly(g, ring(9), 'rgba(0,0,0,.22)'); g.restore();
      H.poly(g, ring(8), o.bank, o.line, 2.4); H.poly(g, ring(0), o.edge, o.line, 1.6); H.poly(g, ring(-7), o.mid);
      const gr = g.createRadialGradient(cx, cy, 4, cx, cy, Math.max(z.width, z.height) * 0.55); gr.addColorStop(0, o.deep); gr.addColorStop(1, o.mid); H.poly(g, ring(-13), gr);
      return;
    }
    const col = a => 'rgba(' + o.wave + ',' + Math.max(0, a).toFixed(2) + ')', flow = o.kind === 'flow';
    if (o.kind === 'sea') for (const k of [0, 0.5]) { const p = (t * 0.16 + k) % 1; H.poly(g, ring(-3 - (1 - p) * 20), null, col(Math.sin(p * Math.PI) * 0.6), 2); }
    if (o.kind === 'glow') H.ellipse(g, cx, cy, z.width * 0.34, z.height * 0.32, col(0.1 + 0.08 * Math.sin(t * 1.3 + sd)));
    const n = flow ? 9 : 6, wd = z.width - 56;
    for (let i = 0; i < n; i++) {
      const p = (t * (flow ? 0.42 : 0.07) + i * 0.381) % 1, x = z.x + 28 + p * wd, y = z.y + 20 + (i + 0.5) * (z.height - 40) / n, w = flow ? 13 : 9;
      H.line(g, [[x - w, y], [x, y - (flow ? 1 : 3)], [x + w, y]], col(Math.sin(p * Math.PI) * 0.7), 2);
    }
    if (o.kind === 'spring') for (let i = 0; i < 7; i++) {
      const p = (t * 0.45 + i * 0.29) % 1, x = z.x + 30 + (i * 0.381 % 1) * (z.width - 60), y = z.y + 26 + (i * 0.618 % 1) * (z.height - 52);
      H.ellipse(g, x, y, 2 + p * 6, 1.6 + p * 5, null, col((1 - p) * 0.9), 1.6);
      if (i < 4) H.ellipse(g, x + Math.sin(t + i) * 6, y - p * 30, 9 + p * 10, 7 + p * 8, 'rgba(255,255,255,' + (Math.sin(p * Math.PI) * 0.16).toFixed(2) + ')');
    }
  }
  let liveH = null;
  const safeArt = (g, draw) => { g.save(); try { draw(); } catch (e) { console.warn('Kresba mapy:', e); } g.restore(); };
  function obstacleArt(g, o, draw) {
    const crack = o.break_hits ? Math.min(3, Math.floor((o.hits || 0) / o.break_hits * 4)) : 0;   // vlastní kresba překážky, předkreslená s okrajem 20 px
    const key = bgId(G.map) + '|' + o.name + o.x + ',' + o.y + '|' + crack; let c = themeCache.get(key);
    if (!c) { c = off(o.width + 40, o.height + 40); const q = c.getContext('2d'); q.translate(20, 20); safeArt(q, () => draw(q, artHelper(G.map, G.paths), o.width, o.height, crack)); themeCache.set(key, c); }
    g.drawImage(c, o.x - 20, o.y - 20);
  }
  function helperArt(g, o) {   // uvolněný pomocník, živě; počátek je jeho střed
    const k = o.hitAt == null ? 1 : Math.min(1, (G.time - o.hitAt) / 0.4), x = o.x + o.width / 2, y = o.y + o.height / 2, s = { ang: o.ang || 0, k, dist: o.tx == null ? 0 : Math.hypot(o.tx - x, o.ty - y), t: G.time };
    const own = artOf(G.map).helpers?.[o.name];
    safeArt(g, () => {
      g.translate(x, y); if (own) return own(g, artHelper(G.map, G.paths), s);
      g.rotate(s.ang); g.fillStyle = '#d9a066'; g.strokeStyle = '#111'; g.lineWidth = 2; for (const [cx, cy, r] of [[14 + (1 - k) * 8, 10, 6], [14 + (1 - k) * 8, -10, 6], [0, 0, 16]]) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.stroke(); }
    });
  }
  // Obrys vody a překážek, které přibudou příští vlnou
  function phaseAhead(g, ts) {
    if (!G.map.phases) return;
    const i = phaseAt(G.map, G.wave + (G.waveActive ? 1 : 2)); if (i === G.map.phase) return;
    const on = (z, p) => (!z.in || z.in.includes(p)) && !z.frozen_in?.includes(p);
    g.save(); g.lineWidth = 3; g.setLineDash([10, 7]); g.lineDashOffset = -ts / 60;
    for (const [l, col] of [[G.map.allWater, '#7dd3fc'], [G.map.allObst.filter(o => !o.removed), '#fdba74']]) for (const z of l) if (on(z, i) && !on(z, G.map.phase)) { g.strokeStyle = col; rrect(g, z.x, z.y, z.width, z.height, 18); g.stroke(); }
    g.strokeStyle = '#ef4444'; for (const t of [...G.towers, ...allHeroes()]) if (inNewWater(t, i)) { g.beginPath(); g.arc(t.x, t.y, t.r + 9, 0, TAU); g.stroke(); }   // tyhle se potopí
    g.restore();
  }
  function tint(c, T, paths) {
    if (!T) return c;
    const W = c.width, H = c.height, o = off(W, H), g = o.getContext('2d'); g.drawImage(c, 0, 0);
    const im = g.getImageData(0, 0, W, H), a = im.data, memo = new Map(), caves = (paths || []).map(p => (p.pts || p)[0]);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const r = a[i], gr = a[i + 1], b = a[i + 2], mx = Math.max(r, gr, b), mn = Math.min(r, gr, b);
      if (!a[i + 3] || mx - mn < 14) continue;   // šedá (kámen, obrysy) zůstává
      const green = gr === mx && gr > b + 12, road = !green && r === mx && gr > b && gr - b > (r - b) * 0.3 && mx - mn < 130;
      if (!green && !road) continue;
      if (green && caves.some(p => Math.abs(x - p.x) < 60 && Math.abs(y - p.y) < 21)) continue;   // sliz u jeskyně
      const n = (Math.sin(x * 0.021 + y * 0.013) + Math.sin(y * 0.027 - x * 0.009) + 2) / 4, q = (n * 7) | 0, key = ((r << 16 | gr << 8 | b) * 8) + q;
      let v = memo.get(key);
      if (v === undefined) {
        const l = (mx + mn) / 510, d = (mx - mn) / 255, s = d / (1 - Math.abs(2 * l - 1) || 1), h = (green ? 2 + (b - r) / (mx - mn) : (gr - b) / (mx - mn)) / 6;
        const wood = h > 0.3125; let [h2, s2, l2] = (green ? T.grass : T.road)(h, Math.min(1, s), l, q / 7, wood); if (green && !wood) l2 *= 0.5 + 0.5 * Math.min(1, l / 0.38);   // stíny v trávě zůstanou tmavší
        const C = (1 - Math.abs(2 * l2 - 1)) * Math.min(1, s2), f = k => { const t = (k + h2 * 12) % 12; return Math.round(255 * (l2 - C / 2 * Math.max(-1, Math.min(t - 3, 9 - t, 1)))); };
        v = f(0) << 16 | f(8) << 8 | f(4); memo.set(key, v);
      }
      a[i] = v >> 16; a[i + 1] = v >> 8 & 255; a[i + 2] = v & 255;
    }
    g.putImageData(im, 0, 0);
    return o;
  }
  const themeCache = new Map();
  function background(map, paths) {
    const raw = rawBackground(map, paths); const art = artOf(map), T = themeOf(map); if (!T && !art.decor && !art.water && !map.phases) return raw;
    const key = gfx() + bgId(map); let e = themeCache.get(key);
    if (!e || e.raw !== raw) {
      let c = off(TW, TH), g = c.getContext('2d'); g.drawImage(raw, 0, 0); closedPaths(g, map, paths);
      c = tint(c, T, map.paths); g = c.getContext('2d');
      if (art.water) for (const z of map.water_zones || []) safeArt(g, () => art.water(g, artHelper(map, paths), z, null));
      if (art.decor) { safeArt(g, () => art.decor(g, artHelper(map, paths))); }
      themeCache.set(key, e = { raw, c });
    }
    return e.c;
  }
  // Místo po odstraněné překážce v barvách prostředí
  function clearedThemed(g, o, draw) {
    const key = gfx() + bgId(G.map) + '|' + o.x + ',' + o.y; let e = themeCache.get(key);
    if (!e) { const c = off(o.width + 24, o.height + 24), q = c.getContext('2d'); q.translate(12 - o.x, 12 - o.y); draw(q); themeCache.set(key, e = { c: tint(c, themeOf(G.map)) }); }
    g.drawImage(e.c, o.x - 12, o.y - 12);
  }
  // Padající sníh a listí
  function weather(g, ts) {
    const th = ofPhase(artOf(G.map).weather, G.map) || G.map.theme; if (th !== 'winter' && th !== 'autumn') return;
    const n = th === 'winter' ? 60 : 16, t = ts / 1000;
    g.save();
    for (let i = 0; i < n; i++) {
      const sp = 22 + i * 7 % 26, y = (i * 137 + t * sp) % (TH + 20) - 10, x = (i * 211 + Math.sin(t * 0.7 + i) * 26 + t * 8) % (TW + 20) - 10;
      if (th === 'winter') { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, 1.3 + i % 3 * 0.7, 0, TAU); g.fill(); }
      else { g.save(); g.translate(x, y); g.rotate(t * 1.3 + i); g.fillStyle = ['#d9601a', '#e8a31e', '#b8361c'][i % 3]; g.beginPath(); g.ellipse(0, 0, 5, 2.4, 0, 0, TAU); g.fill(); g.restore(); }
    }
    g.restore();
  }
  function posAtOn(p, d) {
    for (const s of p.segs) if (d <= s.from + s.l) { const k = (d - s.from) / s.l; return { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k, ang: s.ang }; }
    const s = p.segs[p.segs.length - 1]; return { x: s.b.x, y: s.b.y, ang: s.ang };
  }
  function distToTrackOn(paths, x, y) { let m = Infinity; for (const p of paths) for (const s of p.segs) m = Math.min(m, distToSeg(x, y, s.a, s.b)); return m; }
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function tree(g, x, y, s, r) {
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x + 4, y + 5, s, s * 0.7, 0, 0, TAU); g.fill();
    const cols = ['#2f6b2a', '#3a7d32', '#255a22'];
    for (let i = 0; i < 4; i++) { g.fillStyle = cols[i % 3]; g.beginPath(); g.arc(x + (r() - 0.5) * s * 0.7, y + (r() - 0.5) * s * 0.7, s * (0.55 + r() * 0.3), 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x - s * 0.25, y - s * 0.3, s * 0.35, 0, TAU); g.fill();
  }
  function obstacle(g, o, r) {
    const cx = o.x + o.width / 2, cy = o.y + o.height / 2, n = o.name.toLowerCase();
    g.save();
    if (n.includes('věž')) {   // rozbořená strážní věž
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx + 6, cy + 8, o.width * 0.48, o.height * 0.42, 0, 0, TAU); g.fill();
      g.fillStyle = '#78716c'; g.beginPath(); g.arc(cx, cy, Math.min(o.width, o.height) * 0.42, 0, TAU); g.fill();
      g.fillStyle = '#a8a29e';
      for (let a = 0; a < TAU; a += TAU / 12) { if (r() < 0.25) continue; g.save(); g.translate(cx + Math.cos(a) * o.width * 0.36, cy + Math.sin(a) * o.height * 0.36); g.rotate(a); rrect(g, -9, -6, 18, 12, 3); g.fill(); g.restore(); }
      g.fillStyle = '#57534e'; g.beginPath(); g.arc(cx, cy, o.width * 0.22, 0, TAU); g.fill();
      for (let i = 0; i < 8; i++) { g.fillStyle = '#a8a29e'; g.beginPath(); g.arc(cx + (r() - 0.5) * o.width, cy + (r() - 0.5) * o.height, 3 + r() * 5, 0, TAU); g.fill(); }
    } else {   // balvan / skalní útes
      const k = n.includes('útes') ? 6 : 3;
      for (let i = 0; i < k; i++) {
        const rx = cx + (r() - 0.5) * o.width * 0.5, ry = cy + (r() - 0.5) * o.height * 0.5, rr = Math.min(o.width, o.height) * (0.25 + r() * 0.2);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(rx + 5, ry + 6, rr, rr * 0.8, 0, 0, TAU); g.fill();
        g.fillStyle = '#6b7280'; g.beginPath();
        for (let a = 0; a < TAU; a += TAU / 9) { const q = rr * (0.8 + r() * 0.3); a ? g.lineTo(rx + Math.cos(a) * q, ry + Math.sin(a) * q) : g.moveTo(rx + q, ry); }
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.arc(rx - rr * 0.3, ry - rr * 0.3, rr * 0.4, 0, TAU); g.fill();
        if (n.includes('mech') || r() < 0.4) { g.fillStyle = '#4d7c0f'; g.beginPath(); g.arc(rx + rr * 0.2, ry - rr * 0.45, rr * 0.35, 0, TAU); g.fill(); }
      }
    }
    g.restore();
  }
  function cave(g, a) {
    const x = Math.max(18, Math.min(TW - 18, a.x)), y = a.y;
    g.save(); g.translate(x, y);
    g.fillStyle = '#57534e'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill();
    g.fillStyle = '#44403c'; g.beginPath(); g.arc(4, 0, 30, 0, TAU); g.fill();
    g.fillStyle = '#0c0a09'; g.beginPath(); g.ellipse(6, 0, 18, 24, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(132,204,22,.35)'; g.beginPath(); g.ellipse(8, 10, 12, 6, 0, 0, TAU); g.fill();
    g.restore();
  }
  function castle(g, b) {
    const x = Math.max(30, Math.min(TW - 30, b.x)), y = b.y;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-26, -54, 60, 112);
    g.fillStyle = '#9ca3af'; g.fillRect(-30, -58, 60, 116);
    g.fillStyle = '#6b7280';
    for (let i = -58; i < 58; i += 14) { g.fillRect(-30, i, 60, 2); }
    for (let i = 0; i < 5; i++) { g.fillStyle = '#9ca3af'; g.fillRect(-34, -64 + i * 28, 10, 12); }
    g.fillStyle = '#4b2e14'; rrect(g, -20, -18, 26, 36, 10); g.fill();
    g.strokeStyle = '#1f1308'; g.lineWidth = 2; for (let i = -14; i < 6; i += 6) { g.beginPath(); g.moveTo(i, -16); g.lineTo(i, 16); g.stroke(); }
    g.fillStyle = '#2563eb'; g.beginPath(); g.moveTo(0, -58); g.lineTo(0, -84); g.lineTo(18, -77); g.lineTo(0, -70); g.fill();
    g.strokeStyle = '#3f3f46'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -58); g.lineTo(0, -86); g.stroke();
    g.restore();
  }

  /* ── Slizáci ───────────────────────────────────────────────── */
  function slimeSprite(e) {
    const key = e.t + (e.fort ? 'F' : '') + (e.armored ? 'A' : '');
    if (spriteCache.has(key)) return spriteCache.get(key);
    const r = e.def.r, S = Math.ceil(r * (e.def.isNew ? 3.4 : 2.8)), c = off(S, S), g = c.getContext('2d');
    g.translate(S / 2, S / 2 + r * 0.1);
    const col = e.def.col === 'rainbow' ? '#f472b6' : e.def.col;
    newDeco(g, e.t, r, 'back');
    // tělo (kapka u Kapičky, jinak rosol)
    const body = () => {
      g.beginPath();
      if (e.t === 'kapicka_slizu') { g.moveTo(0, -r * 1.25); g.bezierCurveTo(r * 0.9, -r * 0.2, r, r * 0.9, 0, r * 0.9); g.bezierCurveTo(-r, r * 0.9, -r * 0.9, -r * 0.2, 0, -r * 1.25); }
      else { g.moveTo(-r, r * 0.75); g.bezierCurveTo(-r * 1.15, -r * 0.3, -r * 0.55, -r * 1.05, 0, -r * 1.05); g.bezierCurveTo(r * 0.55, -r * 1.05, r * 1.15, -r * 0.3, r, r * 0.75); g.quadraticCurveTo(0, r * 1.05, -r, r * 0.75); }
      g.closePath();
    };
    body();
    if (e.def.col === 'rainbow') {
      const lg = g.createLinearGradient(-r, -r, r, r);
      ['#ef4444', '#f59e0b', '#eab308', '#22c55e', '#3b82f6', '#a855f7'].forEach((cc, i) => lg.addColorStop(i / 5, cc));
      g.fillStyle = lg;
    } else {
      const rg = g.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.2);
      rg.addColorStop(0, lighten(col, 0.35)); rg.addColorStop(1, col);
      g.fillStyle = rg;
    }
    g.fill();
    g.lineWidth = Math.max(1.5, r * 0.12); g.strokeStyle = darken(col === '#f1f5f9' ? '#93c5fd' : col, 0.45); g.stroke();
    if (e.fort) { g.save(); g.clip(); g.fillStyle = 'rgba(120,113,108,.55)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i % 3 - 1) * r * 0.7, (i > 2 ? 0.4 : -0.3) * r, r * 0.35, 0, TAU); g.fill(); } g.restore(); g.strokeStyle = '#57534e'; g.lineWidth = r * 0.18; g.stroke(); }
    // odlesk
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-r * 0.38, -r * 0.5, r * 0.22, r * 0.14, -0.6, 0, TAU); g.fill();
    // zvláštnosti
    if (e.t === 'zlaty_sliz') { g.strokeStyle = 'rgba(120,80,0,.6)'; g.lineWidth = 1.5; [[-0.5, -0.2, -0.1, 0.3], [0.2, -0.6, 0.5, 0], [0.1, 0.2, 0.5, 0.5]].forEach(([a, b, c2, d]) => { g.beginPath(); g.moveTo(a * r, b * r); g.lineTo((a + c2) / 2 * r + 3, (b + d) / 2 * r); g.lineTo(c2 * r, d * r); g.stroke(); }); }
    if (e.t === 'runovy_sliz') { g.strokeStyle = '#f5d0fe'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -r * 0.55); g.lineTo(r * 0.3, 0); g.lineTo(0, r * 0.45); g.lineTo(-r * 0.3, 0); g.closePath(); g.stroke(); }
    if (e.t === 'cerny_sliz') { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(r * 0.3, -r * 0.2, r * 0.18, 0, TAU); g.fill(); }
    if (e.t === 'snezny_sliz') { g.strokeStyle = '#bae6fd'; g.lineWidth = 1.2; for (let a = 0; a < 3; a++) { g.save(); g.rotate(a * Math.PI / 3); g.beginPath(); g.moveTo(-r * 0.3, r * 0.25); g.lineTo(r * 0.3, r * 0.25); g.stroke(); g.restore(); } }
    if (e.t === 'stinosliz_prizrak') { g.fillStyle = 'rgba(167,139,250,.35)'; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fill(); }
    if (e.def.isNew) { g.save(); body(); g.clip(); newDeco(g, e.t, r, 'body'); g.restore(); }
    // oči
    const eo = r * 0.32, ey = -r * 0.15, es = Math.max(2.2, r * 0.22);
    [-1, 1].forEach(s => {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * eo, ey, es, es * 1.15, 0, 0, TAU); g.fill();
      g.fillStyle = e.def.boss ? '#dc2626' : '#111'; g.beginPath(); g.arc(s * eo + es * 0.3, ey + es * 0.15, es * 0.55, 0, TAU); g.fill();
    });
    if (e.def.boss) {   // zamračené obočí a koruna
      g.strokeStyle = '#111'; g.lineWidth = Math.max(2, r * 0.07);
      [-1, 1].forEach(s => { g.beginPath(); g.moveTo(s * eo * 1.7, ey - es * 1.6); g.lineTo(s * eo * 0.4, ey - es * 1.0); g.stroke(); });
      g.fillStyle = '#facc15'; g.strokeStyle = '#a16207'; g.lineWidth = 2;
      const cw = r * 0.9, ch = r * 0.45, cy = -r * 1.02;
      g.beginPath(); g.moveTo(-cw / 2, cy); g.lineTo(-cw / 2, cy - ch); g.lineTo(-cw / 4, cy - ch * 0.55); g.lineTo(0, cy - ch * 1.1); g.lineTo(cw / 4, cy - ch * 0.55); g.lineTo(cw / 2, cy - ch); g.lineTo(cw / 2, cy); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ef4444'; g.beginPath(); g.arc(0, cy - ch * 0.4, r * 0.08, 0, TAU); g.fill();
    }
    if (e.armored) {   // železná helma
      g.fillStyle = '#9ca3af'; g.strokeStyle = '#374151'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(0, -r * 0.35, r * 0.82, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(r * 0.82, -r * 0.2); g.lineTo(-r * 0.82, -r * 0.2); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#4b5563'; g.fillRect(-r * 0.55, -r * 0.3, r * 1.1, r * 0.16);
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(-r * 0.35, -r * 0.75, r * 0.12, 0, TAU); g.fill();
    }
    newDeco(g, e.t, r, 'front');
    spriteCache.set(key, c);
    return c;
  }
  // Kreslené znaky nových slizáků: 'back' za tělem, 'body' na těle (ořezané tvarem), 'front' přes oči
  function newDeco(g, id, r, layer) {
    const L = (w) => { g.lineWidth = Math.max(1.2, r * w); };
    const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * r, y * r) : g.moveTo(x * r, y * r)); g.closePath(); };
    switch (id) {
      case 'bublinkovy_sliz':   // vznáší se v bublině
        if (layer === 'front') {
          g.fillStyle = 'rgba(165,243,252,.16)'; g.strokeStyle = 'rgba(207,250,254,.9)'; L(0.09);
          g.beginPath(); g.arc(0, -r * 0.1, r * 1.3, 0, TAU); g.fill(); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.85)'; L(0.1); g.beginPath(); g.arc(0, -r * 0.1, r * 1.08, -2.6, -1.9); g.stroke();
          g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(r * 0.75, -r * 0.85, r * 0.12, 0, TAU); g.fill();
          g.fillStyle = 'rgba(207,250,254,.8)'; g.beginPath(); g.arc(-r * 1.05, r * 0.65, r * 0.1, 0, TAU); g.arc(r * 1.1, r * 0.45, r * 0.07, 0, TAU); g.fill();
        }
        break;
      case 'zuivy_sliz':   // zamračené obočí, růžky a vztekající se pára
        if (layer === 'back') { g.fillStyle = '#7f1d1d'; poly([[-0.55, -0.8], [-0.75, -1.3], [-0.25, -0.95]]); g.fill(); poly([[0.55, -0.8], [0.75, -1.3], [0.25, -0.95]]); g.fill(); }
        if (layer === 'front') {
          g.strokeStyle = '#111'; L(0.13); g.lineCap = 'round';
          for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.62, -r * 0.6); g.lineTo(s * r * 0.12, -r * 0.36); g.stroke(); }
          g.beginPath(); g.moveTo(-r * 0.3, r * 0.42); g.quadraticCurveTo(0, r * 0.22, r * 0.3, r * 0.42); g.stroke();
          g.strokeStyle = '#fecaca'; L(0.1);   // značka vzteku
          const vx = r * 0.62, vy = -r * 0.95, k = r * 0.16;
          for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.beginPath(); g.moveTo(vx + a * k * 0.4, vy + b * k * 1.3); g.quadraticCurveTo(vx + a * k * 0.4, vy + b * k * 0.4, vx + a * k * 1.3, vy + b * k * 0.4); g.stroke(); }
          g.lineCap = 'butt';
        }
        break;
      case 'delivy_sliz':   // šev uprostřed a pupen, ze kterého se oddělí dvojčata
        if (layer === 'back') { g.fillStyle = '#65a30d'; g.strokeStyle = '#365314'; L(0.1); g.beginPath(); g.arc(-r * 0.95, r * 0.35, r * 0.38, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(-r * 0.98, r * 0.28, r * 0.07, 0, TAU); g.fill(); }
        if (layer === 'body') { g.strokeStyle = 'rgba(54,83,20,.75)'; L(0.09); g.setLineDash([r * 0.16, r * 0.12]); g.beginPath(); g.moveTo(0, -r * 1.1); g.quadraticCurveTo(r * 0.12, 0, 0, r * 1); g.stroke(); g.setLineDash([]); }
        break;
      case 'stitonos_sliz':   // přilba a kulatý štít vpředu
        if (layer === 'front') {
          g.fillStyle = '#94a3b8'; g.strokeStyle = '#1e293b'; L(0.08);
          g.beginPath(); g.arc(0, -r * 0.5, r * 0.62, Math.PI, TAU); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(-r * 0.08, -r * 1.12); g.lineTo(r * 0.08, -r * 1.12); g.lineTo(r * 0.05, -r * 1.42); g.lineTo(-r * 0.05, -r * 1.42); g.closePath(); g.fill();
          const sx = r * 0.78, sy = r * 0.3, sr = r * 0.58;
          g.fillStyle = '#92400e'; g.strokeStyle = '#cbd5e1'; L(0.13); g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); g.stroke();
          g.strokeStyle = 'rgba(69,26,3,.6)'; L(0.06); g.beginPath(); g.moveTo(sx - sr * 0.85, sy); g.lineTo(sx + sr * 0.85, sy); g.moveTo(sx, sy - sr * 0.85); g.lineTo(sx, sy + sr * 0.85); g.stroke();
          g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(sx, sy, sr * 0.28, 0, TAU); g.fill();
        }
        break;
      case 'samansky_sliz':   // čelenka s pery, válečné barvy a hůl se zelenou koulí
        if (layer === 'back') {
          g.strokeStyle = '#78350f'; L(0.14); g.beginPath(); g.moveTo(-r * 0.95, r * 0.95); g.lineTo(-r * 0.75, -r * 1.05); g.stroke();
          g.fillStyle = '#4ade80'; g.strokeStyle = '#14532d'; L(0.07); g.beginPath(); g.arc(-r * 0.74, -r * 1.12, r * 0.24, 0, TAU); g.fill(); g.stroke();
          g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-r * 0.8, -r * 1.18, r * 0.07, 0, TAU); g.fill();
        }
        if (layer === 'body') { g.fillStyle = 'rgba(254,240,138,.85)'; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.fillRect(s * r * 0.32 - r * 0.2, r * (0.18 + i * 0.16), r * 0.4, r * 0.07); }
        if (layer === 'front') {
          g.fillStyle = '#b45309'; g.fillRect(-r * 0.72, -r * 0.78, r * 1.44, r * 0.18);
          [['#ef4444', -0.38, -0.25], ['#facc15', 0, 0], ['#3b82f6', 0.38, 0.25]].forEach(([c, x, a]) => {
            g.save(); g.translate(x * r, -r * 0.8); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, -r * 0.3, r * 0.11, r * 0.32, 0, 0, TAU); g.fill();
            g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.55); g.stroke(); g.restore();
          });
        }
        break;
      case 'krtci_sliz':   // hrabáky, růžový čumáček a hlína na zádech
        if (layer === 'back') { g.fillStyle = '#fbcfe8'; g.strokeStyle = '#831843'; L(0.06); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.85, r * 0.72, r * 0.3, r * 0.2, s * 0.4, 0, TAU); g.fill(); g.stroke(); } }
        if (layer === 'body') { g.fillStyle = 'rgba(69,26,3,.5)'; for (const [x, y, q] of [[-0.5, -0.75, 0.16], [0.1, -0.95, 0.12], [0.55, -0.7, 0.1], [-0.15, -0.6, 0.08]]) { g.beginPath(); g.arc(x * r, y * r, q * r, 0, TAU); g.fill(); } }
        if (layer === 'front') {
          g.fillStyle = '#f9a8d4'; g.strokeStyle = '#9d174d'; L(0.05); g.beginPath(); g.ellipse(0, r * 0.2, r * 0.22, r * 0.16, 0, 0, TAU); g.fill(); g.stroke();
          g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.95, r * 0.6); g.lineTo(s * r * 1.15, r * 0.82); g.lineTo(s * r * 0.98, r * 0.85); g.closePath(); g.fill(); }
        }
        break;
      case 'magneticky_sliz':   // podkovový magnet na hlavě a nýty
        if (layer === 'body') { g.fillStyle = '#64748b'; for (const [x, y] of [[-0.6, 0.35], [0.6, 0.35], [-0.2, 0.62], [0.2, 0.62]]) { g.beginPath(); g.arc(x * r, y * r, r * 0.07, 0, TAU); g.fill(); } }
        if (layer === 'front') {
          g.lineCap = 'butt'; g.strokeStyle = '#dc2626'; L(0.26); g.beginPath(); g.arc(0, -r * 1.0, r * 0.36, Math.PI, TAU); g.stroke();
          g.beginPath(); g.moveTo(-r * 0.36, -r * 1.0); g.lineTo(-r * 0.36, -r * 0.84); g.moveTo(r * 0.36, -r * 1.0); g.lineTo(r * 0.36, -r * 0.84); g.stroke();
          g.strokeStyle = '#f1f5f9'; g.beginPath(); g.moveTo(-r * 0.36, -r * 0.84); g.lineTo(-r * 0.36, -r * 0.68); g.moveTo(r * 0.36, -r * 0.84); g.lineTo(r * 0.36, -r * 0.68); g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.5)'; L(0.06); g.beginPath(); g.arc(0, -r * 1.0, r * 0.4, 3.6, 4.4); g.stroke();
        }
        break;
      case 'mrazivy_plazivec':   // rampouchy na zádech a mrazivé vločky na těle
        if (layer === 'back') { g.fillStyle = '#e0f2fe'; g.strokeStyle = '#0369a1'; L(0.06); for (const [x, h] of [[-0.6, 0.45], [-0.2, 0.65], [0.2, 0.55], [0.55, 0.4]]) { poly([[x - 0.15, -0.8], [x, -0.8 - h], [x + 0.15, -0.8]]); g.fill(); g.stroke(); } }
        if (layer === 'body') {
          g.strokeStyle = 'rgba(255,255,255,.75)'; L(0.06);
          for (const [x, y] of [[-0.45, 0.4], [0.5, 0.45]]) for (let a = 0; a < 3; a++) { g.beginPath(); g.moveTo(x * r + Math.cos(a * 1.05) * r * 0.16, y * r + Math.sin(a * 1.05) * r * 0.16); g.lineTo(x * r - Math.cos(a * 1.05) * r * 0.16, y * r - Math.sin(a * 1.05) * r * 0.16); g.stroke(); }
        }
        if (layer === 'front') { g.fillStyle = '#f0f9ff'; poly([[-0.2, 0.32], [-0.12, 0.55], [-0.04, 0.32]]); g.fill(); poly([[0.04, 0.32], [0.12, 0.5], [0.2, 0.32]]); g.fill(); }
        break;
      case 'kralovna_roje':   // průsvitná křídla, pruhy a tykadla
        if (layer === 'back') {
          g.fillStyle = 'rgba(224,242,254,.7)'; g.strokeStyle = 'rgba(71,85,105,.7)'; L(0.03);
          for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.75, -r * 0.6, r * 0.5, r * 0.26, s * -0.7, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(s * r * 0.95, -r * 0.2, r * 0.4, r * 0.2, s * -0.3, 0, TAU); g.fill(); g.stroke(); }
        }
        if (layer === 'body') { g.fillStyle = 'rgba(41,24,0,.55)'; for (const y of [0.25, 0.55, 0.85]) g.fillRect(-r * 1.2, y * r, r * 2.4, r * 0.13); }
        if (layer === 'front') {
          g.strokeStyle = '#292524'; L(0.04);
          for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.3, -r * 0.95); g.quadraticCurveTo(s * r * 0.55, -r * 1.35, s * r * 0.78, -r * 1.28); g.stroke(); g.fillStyle = '#292524'; g.beginPath(); g.arc(s * r * 0.78, -r * 1.28, r * 0.05, 0, TAU); g.fill(); }
        }
        break;
      case 'krystalovy_behemot':   // krystaly prorůstající hřbetem, plošky na těle
        if (layer === 'back') {
          for (const [x, h, w, a] of [[-0.6, 0.45, 0.16, -0.35], [-0.2, 0.6, 0.2, -0.1], [0.25, 0.5, 0.18, 0.15], [0.65, 0.35, 0.14, 0.45]]) {
            g.save(); g.translate(x * r, -r * 0.82); g.rotate(a);
            g.fillStyle = '#a5b4fc'; g.strokeStyle = '#312e81'; L(0.035); poly([[-w, 0], [-w * 0.6, -h], [0, -h - 0.12], [w * 0.6, -h], [w, 0]]); g.fill(); g.stroke();
            g.fillStyle = 'rgba(255,255,255,.45)'; poly([[-w * 0.5, -0.02], [-w * 0.3, -h], [0, -h - 0.1], [0, -0.02]]); g.fill();
            g.restore();
          }
        }
        if (layer === 'body') {
          g.strokeStyle = 'rgba(199,210,254,.45)'; L(0.03);
          g.beginPath(); g.moveTo(-r, r * 0.1); g.lineTo(-r * 0.4, r * 0.35); g.lineTo(r * 0.2, r * 0.15); g.lineTo(r, r * 0.4); g.moveTo(-r * 0.4, r * 0.35); g.lineTo(-r * 0.3, r); g.moveTo(r * 0.2, r * 0.15); g.lineTo(r * 0.35, r); g.stroke();
        }
        break;
    }
  }
  function lighten(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; return `rgb(${r | 0},${g | 0},${b | 0})`; }
  function darken(hex, k) { const n = parseInt(hex.slice(1), 16); return `rgb(${(n >> 16) * (1 - k) | 0},${(n >> 8 & 255) * (1 - k) | 0},${(n & 255) * (1 - k) | 0})`; }

  // Super grafika: slizák z TDSS.slime, stavy a značky jako u ostatních stylů, lišta životů a pečeť ve stylu Super
  function superSlime(g, e, t, S) {
    const tp = e.def.tp || {};
    const s = { camo: e.camo, revealed: e.revealed || G.revealUntil > t, fort: e.fort, frozen: e.frozenUntil > t, stunned: e.stunUntil > t,
      hit: t - e.lastHit < 0.06 && e.lastHit > 0, seed: e.id || 0, flying: !!e.flying, burrowed: e.burrowUntil > t, enraged: e.rageUntil > t,
      healing: tp.pulse_interval_s ? (e.healAt || 0) - tp.pulse_interval_s > t - 0.6 : false,
      spawning: tp.spawn_interval_s ? (e.broodAt || 0) - tp.spawn_interval_s > t - 0.7 : false,
      shellActive: e.prismUntil > t, magnetActive: !!tp.magnet_radius_px, chilling: !!tp.tower_attack_speed_slow_pct };
    S.slime(g, e.t, e.x, e.y, e.def.r, e.ang || 0, performance.now(), s);
    if (s.burrowed) return;
    stateMarks(g, e, t);
    if (e.regrow) regrowMark(g, e, t);
    traitMarks(g, e, t);
    if (S.slimeBars && (e.def.boss || e.def.hp > 1)) S.slimeBars(g, e.x, e.y, e.def.r, e.hp / e.maxHp, !!e.def.boss, null, performance.now());
    if (e.immuneFlash && t - e.immuneFlash < 0.25) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, e.def.r + 5, -0.6, 0.6); g.stroke(); }
  }
  function drawEnemy(g, e, t) {
    const S = sup();
    if (S?.slime) { superSlime(g, e, t, S); return; }
    const tex = useTDS() && window.TDS?.slimeDrawers?.[e.t];
    if (e.burrowUntil > t && !tex) { burrowMark(g, e, t); return; }   // pod zemí je vidět jen hromádka hlíny (textura si zahrabání kreslí sama)
    if (e.flying) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(e.x + 6, e.y + e.def.r + 8, e.def.r * 0.85, e.def.r * 0.3, 0, 0, TAU); g.fill(); }
    // noví slizáci (part5): vlastní textura přes TDS.slimeDrawers, jinak náhradní grafika s jejich barvou
    if (useTDS() && TDS.slime && (!e.def.isNew || window.TDS?.slimeDrawers?.[e.t])) {
      const s = { camo: e.camo, revealed: e.revealed || G.revealUntil > t, regrow: e.regrow, fort: e.fort, armored: e.armored,
        frozen: e.frozenUntil > t, stunned: e.stunUntil > t, burn: !!(e.burn && e.burn.until > t), acid: !!(e.acid && e.acid.until > t),
        gold: e.goldMul > 1, hit: t - e.lastHit < 0.06 && e.lastHit > 0 };
      if (e.def.boss) s.hpPct = Math.max(0, e.hp / e.maxHp);
      if (e.def.isNew) { newSlime(g, e, t, s); stateMarks(g, e, t); } else TDS.slime(g, e.t, e.x, e.y, e.def.r, e.ang || 0, performance.now(), s);
      if (e.regrow) regrowMark(g, e, t);
      traitMarks(g, e, t);
      if (!e.def.boss && e.def.hp > 1) {   // životy Zlatého slizu
        const w = e.def.r * 1.8, y = e.y - e.def.r * 1.5;
        g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6);
        g.fillStyle = '#facc15'; g.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
      }
      if (e.immuneFlash && t - e.immuneFlash < 0.25) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, e.def.r + 5, -0.6, 0.6); g.stroke(); }
      return;
    }
    const r = e.def.r, spr = slimeSprite(e);
    const moving = !(e.frozenUntil > t || e.stunUntil > t);
    const sq = moving ? Math.sin(t * (e.def.speed / 9) + e.wob) * 0.08 : 0;
    // stín
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(e.x + 2, e.y + r * 0.8, r * 0.9, r * 0.32, 0, 0, TAU); g.fill();
    g.save();
    g.translate(e.x, e.y);
    if (e.camo && !e.revealed && !(G.revealUntil > t)) g.globalAlpha = 0.42;
    if (e.t === 'bleskovy_sliz' && moving) { g.fillStyle = 'rgba(253,224,71,.7)'; for (let i = 1; i < 4; i++) { g.beginPath(); g.arc(-Math.cos(e.ang || 0) * i * 7, -Math.sin(e.ang || 0) * i * 7 + Math.sin(t * 20 + i) * 3, 2, 0, TAU); g.fill(); } }
    g.scale(1 + sq, 1 - sq);
    if ((e.ang || 0) > Math.PI / 2 || (e.ang || 0) < -Math.PI / 2) g.scale(-1, 1);
    g.drawImage(spr, -spr.width / 2, -spr.height / 2 - r * 0.1);
    g.restore();
    // stavy
    if (e.regrow) { g.fillStyle = '#22c55e'; g.beginPath(); g.ellipse(e.x + 2, e.y - r * 1.1, 3, 5.5, 0.6, 0, TAU); g.fill(); g.strokeStyle = '#166534'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(e.x, e.y - r * 0.85); g.lineTo(e.x + 2, e.y - r * 1.3); g.stroke(); }
    if (e.camo && !e.revealed) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.setLineDash([3, 4]); g.lineWidth = 1.2; g.beginPath(); g.arc(e.x, e.y, r + 3, 0, TAU); g.stroke(); g.setLineDash([]); }
    if (e.frozenUntil > t) { g.fillStyle = 'rgba(186,230,253,.55)'; g.beginPath(); g.arc(e.x, e.y, r * 1.08, 0, TAU); g.fill(); g.strokeStyle = '#e0f2fe'; g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const a = i * 2.1; g.beginPath(); g.moveTo(e.x + Math.cos(a) * r * 0.3, e.y + Math.sin(a) * r * 0.3); g.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); g.stroke(); } }
    if (e.stunUntil > t) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; g.fillStyle = '#fde047'; star(g, e.x + Math.cos(a) * r * 0.9, e.y - r * 1.1 + Math.sin(a) * 3, 3.5); } }
    if (e.burn && e.burn.until > t) { g.fillStyle = `rgba(249,115,22,${0.6 + Math.sin(t * 20) * 0.2})`; g.beginPath(); g.ellipse(e.x + Math.sin(t * 9) * 2, e.y - r * 0.6, 3.5, 6, 0, 0, TAU); g.fill(); }
    if (e.acid && e.acid.until > t) { g.fillStyle = 'rgba(163,230,53,.75)'; g.beginPath(); g.arc(e.x + Math.sin(t * 7 + e.id) * r * 0.5, e.y - r * 0.3 - ((t * 20 + e.id) % 10), 2, 0, TAU); g.fill(); }
    if (e.goldMul > 1) { g.strokeStyle = 'rgba(250,204,21,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, r + 2, 0, TAU); g.stroke(); }
    if (e.immuneFlash && t - e.immuneFlash < 0.25) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, r + 5, -0.6, 0.6); g.stroke(); }
    if (e.regrow) regrowMark(g, e, t);
    traitMarks(g, e, t);
    // bossové: životy
    if (e.def.boss || e.def.hp > 1) {
      const w = e.def.boss ? r * 2 : r * 1.8, y = e.y - r * (e.def.boss ? 1.75 : 1.4);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6);
      g.fillStyle = e.def.boss ? '#ef4444' : '#facc15'; g.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }
  // Textura nového slizáka od Gemini (TDS.slimeDrawers[id](ctx, r, ts, s)): natočená po směru pohybu
  function newSlime(g, e, t, s) {
    g.save(); g.translate(e.x, e.y);
    if (e.camo && !s.revealed) g.globalAlpha = 0.42;
    if (!e.def.boss) g.rotate(e.ang || 0);   // bossové se netočí (lišta životů zůstane vodorovně)
    const tp = e.def.tp || {};
    const st = { ...s, shield: e.shieldUntil > t, enraged: e.rageUntil > t, bubble: e.bubble > 0, flying: !!e.flying,
      shieldAura: !!tp.ally_damage_reduction_pct, healing: tp.pulse_interval_s ? (e.healAt || 0) - tp.pulse_interval_s > t - 0.6 : false,
      burrowed: e.burrowUntil > t, magnetActive: !!tp.magnet_radius_px, chilling: !!tp.tower_attack_speed_slow_pct,
      spawning: tp.spawn_interval_s ? (e.broodAt || 0) - tp.spawn_interval_s > t - 0.7 : false, shellActive: e.prismUntil > t, prism: e.prismUntil > t };
    try { TDS.slimeDrawers[e.t](g, e.def.r, performance.now(), st); } catch (_) { /* nic */ }
    g.restore();
  }
  // Stavy pro textury nových slizáků (ty kreslí jen tělo)
  function stateMarks(g, e, t) {
    const r = e.def.r;
    if (e.frozenUntil > t) { g.fillStyle = 'rgba(186,230,253,.55)'; g.beginPath(); g.arc(e.x, e.y, r * 1.08, 0, TAU); g.fill(); g.strokeStyle = '#e0f2fe'; g.lineWidth = 1.5; g.stroke(); }
    if (e.stunUntil > t) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; g.fillStyle = '#fde047'; star(g, e.x + Math.cos(a) * r * 0.9, e.y - r * 1.1 + Math.sin(a) * 3, 3.5); }
    if (e.burn && e.burn.until > t) { g.fillStyle = `rgba(249,115,22,${0.6 + Math.sin(t * 20) * 0.2})`; g.beginPath(); g.ellipse(e.x + Math.sin(t * 9) * 2, e.y - r * 0.6, 3.5, 6, 0, 0, TAU); g.fill(); }
    if (e.acid && e.acid.until > t) { g.fillStyle = 'rgba(163,230,53,.75)'; g.beginPath(); g.arc(e.x + Math.sin(t * 7 + e.id) * r * 0.5, e.y - r * 0.3 - ((t * 20 + e.id) % 10), 2, 0, TAU); g.fill(); }
    if (e.goldMul > 1) { g.strokeStyle = 'rgba(250,204,21,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, r + 2, 0, TAU); g.stroke(); }
    if (e.camo && !e.revealed && !(G.revealUntil > t)) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.setLineDash([3, 4]); g.lineWidth = 1.2; g.beginPath(); g.arc(e.x, e.y, r + 3, 0, TAU); g.stroke(); g.setLineDash([]); }
  }
  // Značky schopností nových slizáků (aby šly poznat i bez textur)
  function traitMarks(g, e, t) {
    const r = e.def.r, tp = e.def.tp;
    if (e.shieldUntil > t) { g.strokeStyle = 'rgba(96,165,250,.75)'; g.lineWidth = 1.6; g.beginPath(); g.arc(e.x, e.y, r + 2.5, -2.4, -0.7); g.stroke(); }
    if (tp?.ally_damage_reduction_pct) { g.fillStyle = 'rgba(96,165,250,.08)'; g.strokeStyle = 'rgba(96,165,250,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(e.x, e.y, tp.aura_radius_px || 75, 0, TAU); g.fill(); g.stroke(); }
    if (e.rageUntil > t) { g.strokeStyle = `rgba(239,68,68,${0.5 + Math.sin(t * 14) * 0.3})`; g.lineWidth = 2.5; g.beginPath(); g.arc(e.x, e.y, r + 3, 0, TAU); g.stroke(); }
    if (e.bubble > 0) { g.strokeStyle = 'rgba(165,243,252,.9)'; g.fillStyle = 'rgba(165,243,252,.15)'; g.lineWidth = 1.5; g.beginPath(); g.arc(e.x, e.y, r + 5, 0, TAU); g.fill(); g.stroke(); }
    if (e.haste) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; const a = (e.ang || 0) + Math.PI; for (let i = -1; i <= 1; i++) { const ox = e.x + Math.cos(a) * (r + 3) + Math.cos(a + 1.57) * i * r * 0.45, oy = e.y + Math.sin(a) * (r + 3) + Math.sin(a + 1.57) * i * r * 0.45; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * 7, oy + Math.sin(a) * 7); g.stroke(); } }
    if (e.prismUntil > t) { g.strokeStyle = 'rgba(196,181,253,.95)'; g.fillStyle = 'rgba(167,139,250,.22)'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t; i ? g.lineTo(e.x + Math.cos(a) * (r + 8), e.y + Math.sin(a) * (r + 8)) : g.moveTo(e.x + Math.cos(a) * (r + 8), e.y + Math.sin(a) * (r + 8)); } g.closePath(); g.fill(); g.stroke(); }
    if (tp?.magnet_radius_px) { g.strokeStyle = 'rgba(59,130,246,.45)'; g.lineWidth = 1.2; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(e.x, e.y, r + 6 + i * 6, t * 3 + i, t * 3 + i + 2.2); g.stroke(); } }
    if (e.flying && e.t !== 'bublinkovy_sliz' && (!useTDS() || !window.TDS?.slimeDrawers?.[e.t])) { g.fillStyle = 'rgba(255,255,255,.85)'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(e.x + sd * r * 0.95, e.y - r * 0.2, r * 0.45, r * 0.22, sd * (0.5 + Math.sin(t * 18) * 0.3), 0, TAU); g.fill(); } }
  }
  function burrowMark(g, e, t) {
    const r = e.def.r;
    g.fillStyle = '#78350f'; g.beginPath(); g.ellipse(e.x, e.y + 2, r * 0.95, r * 0.55, 0, 0, TAU); g.fill();
    g.fillStyle = '#a16207'; for (let i = 0; i < 4; i++) { const a = i * 1.6 + t * 6; g.beginPath(); g.arc(e.x + Math.cos(a) * r * 0.7, e.y + Math.sin(a) * r * 0.35, 2, 0, TAU); g.fill(); }
  }
  // Dorůstající slizák: pulzující zelený kruh a odznak se šipkou dokola (lísteček na hlavě byl moc nenápadný)
  function regrowMark(g, e, t) {
    const r = e.def.r, a = 0.45 + Math.sin(t * 5 + e.wob) * 0.25;
    g.strokeStyle = `rgba(74,222,128,${a})`; g.lineWidth = 2;
    g.beginPath(); g.arc(e.x, e.y, r + 3.5, 0, TAU); g.stroke();
    const br = Math.max(4.5, Math.min(8, r * 0.45)), bx = e.x + r * 0.8, by = e.y - r * 0.8;
    g.fillStyle = '#16a34a'; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
    g.strokeStyle = '#052e16'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(1.2, br * 0.28);
    g.beginPath(); g.arc(bx, by, br * 0.52, -0.2, 4.6); g.stroke();
    const ex = bx + Math.cos(-0.2) * br * 0.52, ey = by + Math.sin(-0.2) * br * 0.52;
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(ex + br * 0.32, ey - br * 0.05); g.lineTo(ex - br * 0.28, ey - br * 0.1); g.lineTo(ex + br * 0.02, ey + br * 0.42); g.closePath(); g.fill();
  }
  function star(g, x, y, s) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? s * 0.45 : s; i ? g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

  /* ── Věže ──────────────────────────────────────────────────── */
  const PATH_COL = ['#f97316', '#38bdf8', '#a3e635'];
  function drawTower(g, t, time, sel) {
    const def = TDEF[t.type], r = t.r, tier = Math.max(...t.up);
    if (hasSup(t.type)) {   // Super grafika (js/td-super-*.js)
      const firing = t.firedAt != null && G ? Math.max(0, 1 - (G.time - t.firedAt) / 0.12) : 0;
      const cock = t.type === 'oblehaci_katapult' ? Math.max(0, Math.min(1, 1 - Math.max(0, t.cd || 0) / (t.st?.interval || 1))) : null;
      // Hnízdo gryfa stojí: t.ang je směr, kterým letí gryf nad mapou, a otáčel by s ním i gryfem na hnízdě
      const ang = t.type === 'strazni_hlaska' || t.type === 'zlaty_dul' || t.type === 'gryfi_jezdec' ? 0 : t.type === 'cepova_vez' ? (t.ang || 0) + performance.now() * ((t.up[1] >= 4 || t.up[2] >= 4) ? 0.005 : 0.002) : t.ang || 0;
      if (t.beastUntil > (G?.time || 0)) { g.fillStyle = `rgba(232,121,249,${0.28 + Math.sin(time * 12) * 0.14})`; g.beginPath(); g.arc(t.x, t.y, r * 1.35, 0, TAU); g.fill(); }   // lektvar běsnění
      supTower(g, t, t.x, t.y, ang, { firing: t.type === 'cepova_vez' ? 0 : firing, buffed: !!(t.buff && t.buff.until > G?.time), away: !!((t.fx?.hover && t.vac) || t.dragon), cock, beast: t.beastUntil > (G?.time || 0), mode: t.mode });
      if (tier >= 5) { g.strokeStyle = `rgba(250,204,21,${0.4 + Math.sin(time * 3) * 0.25})`; g.lineWidth = 3; g.beginPath(); g.arc(t.x, t.y, r + 6, 0, TAU); g.stroke(); }
    } else if (useTDS() && window.TDS?.drawers?.[t.type]) {   // nová grafika (js/td-sprites-b/c.js)
      const fired = t.firedAt != null ? Math.max(0, 1 - (G.time - t.firedAt) / 0.1) : 0;
      const cock = Math.max(0, Math.min(1, 1 - Math.max(0, t.cd || 0) / (t.st?.interval || 1)));
      const still = t.type === 'strazni_hlaska' || t.type === 'zlaty_dul' || t.type === 'draci_letec';   // budovy se neotáčí za cílem
      TDS.tower(g, t.type, t.x, t.y, t.r, still ? 0 : (t.ang || 0), performance.now(), t.up, { cock, mode: t.mode, beast: t.beastUntil > G.time, buffed: !!(t.buff && t.buff.until > G.time), firing: fired, away: !!t.dragon });
      if (tier >= 5) { g.strokeStyle = `rgba(250,204,21,${0.4 + Math.sin(time * 3) * 0.25})`; g.lineWidth = 3; g.beginPath(); g.arc(t.x, t.y, r + 6, 0, TAU); g.stroke(); }
    } else {
    g.save(); g.translate(t.x, t.y);
    // stín a podstavec
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(3, r * 0.55, r * 1.05, r * 0.5, 0, 0, TAU); g.fill();
    if (t.type !== 'ricni_galera' && t.type !== 'korzarska_lod') {
      g.fillStyle = tier >= 5 ? '#fde68a' : tier >= 4 ? '#d6d3d1' : '#a8a29e';
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
      g.strokeStyle = tier >= 5 ? '#ca8a04' : '#57534e'; g.lineWidth = tier >= 4 ? 3 : 2; g.stroke();
      g.fillStyle = 'rgba(0,0,0,.12)'; for (let a = 0; a < TAU; a += TAU / 8) { g.beginPath(); g.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, 1.4, 0, TAU); g.fill(); }
    }
    if (tier >= 5) { g.strokeStyle = `rgba(250,204,21,${0.4 + Math.sin(time * 3) * 0.25})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r + 5, 0, TAU); g.stroke(); }
    const col = def.col, ang = t.ang || 0;
    switch (t.type) {
      case 'kralovsky_lucistnik': { const b = t.up[1]; figure(g, r, b >= 5 ? '#eab308' : b >= 4 ? '#7e22ce' : col, ang, b >= 5 ? '#fef9c3' : b >= 4 ? '#581c87' : '#14532d', () => {
        const u = t.up;
        if (b >= 3) {   // trojitá salva, od 5. úrovně luk ze světla
          g.save(); g.rotate(ang); g.lineCap = 'round';
          if (b >= 5) { g.strokeStyle = 'rgba(216,180,254,.6)'; g.lineWidth = 8; g.beginPath(); g.arc(r * 0.35, 0, r * 0.66, -1.25, 1.25); g.stroke(); }
          g.strokeStyle = b >= 5 ? '#faf5ff' : '#7c2d12'; g.lineWidth = 3; g.beginPath(); g.arc(r * 0.35, 0, r * 0.66, -1.25, 1.25); g.stroke();
          for (const q of [-0.34, 0, 0.34]) { g.save(); g.rotate(q); g.strokeStyle = b >= 5 ? '#c084fc' : '#f5f5f4'; g.lineWidth = 2; g.beginPath(); g.moveTo(r * 0.3, 0); g.lineTo(r * 1.1, 0); g.stroke(); g.fillStyle = b >= 5 ? '#fff' : '#44403c'; g.beginPath(); g.moveTo(r * 1.3, 0); g.lineTo(r * 1.05, -3); g.lineTo(r * 1.05, 3); g.fill(); g.restore(); }
          g.lineCap = 'butt'; g.restore(); return;
        }
        if (u[0] < 3) { bow(g, r, ang, u[2] >= 3); return; }
        g.save(); g.rotate(ang);   // katapult s ostnatou koulí
        g.fillStyle = u[0] >= 5 ? '#d4a017' : u[0] >= 4 ? '#6b7280' : '#92400e'; g.strokeStyle = '#292524'; g.lineWidth = 1.5;
        for (const s of [-1, 1]) { g.fillRect(r * 0.1, s * r * 0.45 - 2, r * 0.95, 4); g.strokeRect(r * 0.1, s * r * 0.45 - 2, r * 0.95, 4); }
        g.fillRect(r * 0.2, -2, r * 0.7, 4);
        g.translate(r * 0.95, 0); spikeBall(g, r * (0.24 + u[0] * 0.04), u[0]); g.restore();
      });
        if (b >= 4) { g.fillStyle = b >= 5 ? '#7e22ce' : '#facc15'; star(g, -Math.cos(ang) * r * 0.5, -Math.sin(ang) * r * 0.5, 4); }   // odznak bratrstva
        break;
      }
      case 'cepova_vez': {
        const spin = t.fx?.strip_regrow ? time * 4 : 0;
        g.save(); g.rotate(spin);
        const n = Math.max(8, Math.round(t.st?.projectiles || 8));
        g.fillStyle = t.fx?.burn_dps || t.fx?.continuous_aura ? '#f97316' : '#d6d3d1';
        for (let i = 0; i < n; i++) { const a = i / n * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); g.lineTo(Math.cos(a + 0.12) * r * 0.95, Math.sin(a + 0.12) * r * 0.95); g.lineTo(Math.cos(a - 0.12) * r * 0.95, Math.sin(a - 0.12) * r * 0.95); g.fill(); }
        g.restore();
        g.fillStyle = '#78350f'; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fill();
        g.strokeStyle = '#a16207'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r * 0.45, 0, TAU); g.stroke();
        if (t.fx?.continuous_aura) { g.fillStyle = `rgba(253,186,116,${0.5 + Math.sin(time * 9) * 0.3})`; g.beginPath(); g.arc(0, 0, r * 0.3, 0, TAU); g.fill(); }
        break;
      }
      case 'mrazivy_mag': {
        const u = t.up, tri = (a, d, l, w) => { g.save(); g.rotate(a); g.beginPath(); g.moveTo(d + l, 0); g.lineTo(d, -w); g.lineTo(d, w); g.closePath(); g.fill(); g.stroke(); g.restore(); };
        g.strokeStyle = '#0c4a6e'; g.lineWidth = 1.2;
        if (u[1] >= 5) {   // ledová svatyně s krystalem
          g.fillStyle = '#e0f2fe'; for (let i = 0; i < 8; i++) tri(i * TAU / 8 + time * 0.3, r * 0.6, r * 0.5, r * 0.2);
          g.fillStyle = '#0284c7'; g.beginPath(); g.arc(0, 0, r * 0.66, 0, TAU); g.fill(); g.stroke();
          g.fillStyle = '#67e8f9'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * TAU / 6) * r * 0.46, Math.sin(i * TAU / 6) * r * 0.46); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * 0.46, 0); g.lineTo(-r * 0.23, -r * 0.4); g.closePath(); g.fill();
          break;
        }
        if (u[0] >= 3) { g.fillStyle = u[0] >= 5 ? '#e0f2fe' : '#7dd3fc'; const n = u[0] >= 4 ? 9 : 5; for (let i = 0; i < n; i++) tri(i * TAU / n + 0.3, r * 0.66, r * (u[0] >= 4 ? 0.4 : 0.3), r * 0.13); }   // ledové střepy
        figure(g, r, u[0] >= 5 ? '#1e3a8a' : '#0ea5e9', ang, '#e0f2fe', () => {
        if (t.up[2] >= 3) {   // ledové dělo
          g.save(); g.rotate(ang); g.fillStyle = '#38bdf8'; g.strokeStyle = '#0c4a6e'; g.lineWidth = 1.5; g.fillRect(0, -5, r * 1.05, 10); g.strokeRect(0, -5, r * 1.05, 10);
          g.fillStyle = '#e0f2fe'; g.fillRect(r * 0.95, -6.5, 5, 13); g.strokeRect(r * 0.95, -6.5, 5, 13);
          if (t.up[2] >= 4) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(r * (0.35 + i * 0.3), s * 5); g.lineTo(r * (0.55 + i * 0.3), s * 5); g.lineTo(r * (0.5 + i * 0.3), s * 11); g.closePath(); g.fill(); g.stroke(); }
          g.restore(); return;
        }
        g.fillStyle = '#bae6fd'; star(g, Math.cos(ang) * r * 0.85, Math.sin(ang) * r * 0.85, u[1] >= 1 || u[0] >= 4 ? 8 : 6); });
        if (u[1] >= 3) {   // vír sněhu, od 4. úrovně mrak nad mágem
          g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * 0.9, i * 2.1 + time * 2, i * 2.1 + 1.2 + time * 2); g.stroke(); }
          if (u[1] >= 4) { g.fillStyle = '#f8fafc'; g.strokeStyle = '#64748b'; g.lineWidth = 1.5; for (const k of [0, 1]) for (const [x, y, q] of [[-0.36, 0.05, 0.27], [0.36, 0.05, 0.27], [0, -0.1, 0.36], [0, 0.14, 0.27]]) { g.beginPath(); g.arc(x * r, y * r, q * r, 0, TAU); k ? g.fill() : g.stroke(); } }
        }
        if (u[0] >= 5) { g.fillStyle = '#a5f3fc'; g.strokeStyle = '#0c4a6e'; g.lineWidth = 1.2; for (let i = 0; i < 6; i++) tri(i * TAU / 6, r * 0.24, r * 0.26, r * 0.12); }   // ledová koruna
        break;
      }
      case 'orli_ostrostrelec': {
        g.fillStyle = '#92400e'; g.fillRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5);
        g.strokeStyle = '#451a03'; g.lineWidth = 2; g.strokeRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5);
        g.rotate(ang); g.fillStyle = '#1f2937'; g.fillRect(0, -2.5, r * 1.35, 5); g.fillStyle = '#a16207'; g.fillRect(-r * 0.3, -4, r * 0.6, 8);
        g.rotate(-ang); g.fillStyle = '#fde68a'; g.beginPath(); g.arc(0, 0, r * 0.32, 0, TAU); g.fill();
        break;
      }
      case 'oblehaci_katapult': {
        g.rotate(ang);
        g.fillStyle = '#92400e'; g.fillRect(-r * 0.7, -r * 0.55, r * 1.4, r * 1.1);
        g.strokeStyle = '#451a03'; g.lineWidth = 2; g.strokeRect(-r * 0.7, -r * 0.55, r * 1.4, r * 1.1);
        g.fillStyle = '#57534e'; [-1, 1].forEach(s => { g.beginPath(); g.arc(-r * 0.5, s * r * 0.62, r * 0.2, 0, TAU); g.fill(); g.beginPath(); g.arc(r * 0.5, s * r * 0.62, r * 0.2, 0, TAU); g.fill(); });
        const cock = Math.max(0, Math.min(1, 1 - Math.max(0, t.cd || 0) / (t.st?.interval || 1)));
        g.strokeStyle = '#78350f'; g.lineWidth = 4; g.beginPath(); g.moveTo(-r * 0.2, 0); g.lineTo(r * (0.2 + 0.6 * cock), 0); g.stroke();
        g.fillStyle = '#3f3f46'; g.beginPath(); g.arc(r * (0.2 + 0.6 * cock), 0, r * 0.25, 0, TAU); g.fill();
        break;
      }
      case 'morska_vila': {
        const u = t.up, top = u[0] >= 4 ? '#312e81' : u[1] >= 4 ? '#7dd3fc' : u[2] >= 3 ? '#f472b6' : '#14b8a6', hair = u[0] >= 3 ? '#7c3aed' : u[1] >= 3 ? '#e0f2fe' : u[2] >= 3 ? '#be185d' : '#ea580c', tri = u[1] >= 5 ? '#facc15' : u[1] >= 2 ? '#e0f2fe' : '#5eead4';
        g.fillStyle = '#0e7490'; g.beginPath(); g.arc(0, 0, r * 0.84, 0, TAU); g.fill(); g.strokeStyle = 'rgba(207,250,254,.7)'; g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(0, 0, r * (0.62 + i * 0.14), i + time, i + 2 + time); g.stroke(); }
        g.save(); g.rotate(ang); g.strokeStyle = '#1c1917'; g.lineWidth = 1.4; g.fillStyle = top;
        g.beginPath(); g.moveTo(0, -r * 0.3); g.quadraticCurveTo(-r * 0.6, -r * 0.3, -r * 0.75, 0); g.lineTo(-r * 1.1, -r * 0.3); g.lineTo(-r * 0.98, r * 0.05); g.lineTo(-r * 1.1, r * 0.4); g.lineTo(-r * 0.7, r * 0.12); g.quadraticCurveTo(-r * 0.5, r * 0.32, 0, r * 0.3); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(0, 0, r * 0.32, r * 0.46, 0, 0, TAU); g.fill(); g.stroke();
        const L = r * (u[1] >= 3 ? 1.3 : 1.1), w = u[1] >= 3 ? 6 : 4.5; g.strokeStyle = tri; g.lineWidth = u[1] >= 3 ? 3.2 : 2.4; g.beginPath(); g.moveTo(0, r * 0.42); g.lineTo(L, r * 0.42); g.moveTo(L - 1, r * 0.42 - w); g.lineTo(L - 6, r * 0.42 - w); g.lineTo(L - 6, r * 0.42 + w); g.lineTo(L - 1, r * 0.42 + w); g.stroke();
        if (u[2] >= 3) { g.strokeStyle = u[2] >= 4 ? '#facc15' : '#fb7185'; g.lineWidth = 2.5; g.beginPath(); g.arc(r * 0.55, -r * 0.35, r * 0.26, 0.6, 5); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); for (const k of [-3, 0, 3]) { g.moveTo(r * 0.55 + k, -r * 0.55); g.lineTo(r * 0.55 + k, -r * 0.15); } g.stroke(); }
        g.fillStyle = '#f3d2b3'; g.beginPath(); g.arc(3, 0, r * 0.28, 0, TAU); g.fill(); g.fillStyle = hair; g.beginPath(); g.arc(0, 0, r * 0.32, 0.9, TAU - 0.9); g.closePath(); g.fill();
        if (tier >= 5) { g.fillStyle = '#facc15'; for (const k of [-4, 0, 4]) { g.beginPath(); g.moveTo(-1, k - 2); g.lineTo(4, k); g.lineTo(-1, k + 2); g.fill(); } } else if (u[2] >= 1) { g.fillStyle = '#fde68a'; g.beginPath(); g.arc(1, 5, 2.6, 0, TAU); g.fill(); }
        g.restore(); break;
      }
      case 'krotitel_selem': {
        const u = t.up, p = u[0] >= u[1] && u[0] >= u[2] ? 0 : u[1] >= u[2] ? 1 : 2, pc = tier ? ['#0284c7', '#65a30d', '#d97706'][p] : '#b91c1c';
        figure(g, r, tier >= 3 ? pc : '#8b5a2b', ang, tier >= 3 ? '#451a03' : '#fde68a', () => { g.save(); g.rotate(ang); g.strokeStyle = '#5b3a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, r * 0.45); g.lineTo(r * 1.1, r * 0.3); g.stroke(); g.fillStyle = pc; g.beginPath(); g.arc(r * 1.1, r * 0.3, 3.4, 0, TAU); g.fill(); if (p === 2 && tier) { g.fillStyle = '#57341b'; g.beginPath(); g.arc(r * 0.6, -r * 0.45, 4, 0, TAU); g.fill(); } g.restore(); });
        g.fillStyle = tier >= 5 ? '#facc15' : tier >= 4 ? '#f5f0e1' : '#a9763f'; g.strokeStyle = '#451a03'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r * 0.44, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = pc; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.25, 0, TAU); g.stroke();   // klobouk
        break;
      }
      case 'korzarska_lod': {
        const u = t.up, main = tier < 3 ? -1 : u[0] >= 3 ? 0 : u[1] >= 3 ? 1 : 2, gold = tier >= 5; g.rotate(ang);
        const hull = k => { g.beginPath(); g.moveTo(r * 1.15 * k, 0); g.quadraticCurveTo(r * 0.6 * k, -r * 0.55 * k, -r * 0.9 * k, -r * 0.46 * k); g.lineTo(-r * 0.9 * k, r * 0.46 * k); g.quadraticCurveTo(r * 0.6 * k, r * 0.55 * k, r * 1.15 * k, 0); g.closePath(); };
        hull(1); g.fillStyle = gold ? '#ca8a04' : main === 0 ? '#64748b' : main === 1 ? '#3b2417' : '#7c4a24'; g.fill(); g.strokeStyle = '#1c1917'; g.lineWidth = 2; g.stroke(); hull(0.78); g.fillStyle = main === 0 ? '#94a3b8' : '#c08a52'; g.fill();
        g.lineWidth = 1.3;
        if (u[0] >= 4) { g.fillStyle = '#475569'; g.fillRect(-r * 0.8, -r * 0.24, r * 1.5, r * 0.48); g.strokeRect(-r * 0.8, -r * 0.24, r * 1.5, r * 0.48); g.fillStyle = '#fef9c3'; for (let i = 0; i < 4; i++) g.fillRect(-r * 0.6 + i * r * 0.34, -1, r * 0.16, 2); }
        if (u[1] >= 3) { g.fillStyle = '#1c1917'; for (const s of [-1, 1]) for (let i = 0; i < (u[1] >= 4 ? 3 : 1); i++) g.fillRect((u[1] >= 4 ? -r * 0.5 + i * r * 0.34 : -2), s > 0 ? r * 0.3 : -r * 0.58, 4, r * 0.28); }
        if (u[2] >= 3) for (const [x, y] of [[-0.66, -0.2], [-0.66, 0.16], ...(u[2] >= 4 ? [[-0.42, 0.2], [-0.42, -0.2]] : [])]) { g.fillStyle = u[2] >= 4 ? '#facc15' : '#a16207'; g.fillRect(x * r - 3, y * r - 3, 6, 6); g.strokeRect(x * r - 3, y * r - 3, 6, 6); }
        if (u[0] < 4) for (const x of main === 0 ? [-0.1] : [-0.3, 0.2]) { g.fillStyle = main === 1 && u[1] >= 4 ? '#1c1917' : u[2] >= 4 ? '#fde047' : '#f5f0e1'; g.beginPath(); g.moveTo(x * r, -r * 0.6); g.quadraticCurveTo((x + 0.4) * r, 0, x * r, r * 0.6); g.quadraticCurveTo((x + 0.12) * r, 0, x * r, -r * 0.6); g.fill(); g.stroke(); }
        if (u[1] >= 4) { g.fillStyle = '#f5f5f4'; g.beginPath(); g.arc(r * 0.34, 0, 2.6, 0, TAU); g.fill(); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(r * 0.8, 0); g.lineTo(r * 1.4, 0); g.stroke(); }
        else if (u[1] >= 1) { g.fillStyle = u[1] >= 2 ? '#ea580c' : '#292524'; g.beginPath(); g.arc(r * 0.55, 0, 3.5, 0, TAU); g.fill(); }
        g.strokeStyle = '#334155'; g.lineWidth = 2.5; for (const y of u[0] >= 2 ? [-3, 3] : [0]) { g.beginPath(); g.moveTo(r * 0.7, y); g.lineTo(r * 1.2, y); g.stroke(); }
        if (u[2] >= 2) { g.fillStyle = '#a16207'; g.beginPath(); g.arc(-r * 0.05, 0, 3.6, 0, TAU); g.fill(); g.fillStyle = '#f3d2b3'; g.beginPath(); g.arc(-r * 0.05, 0, 2, 0, TAU); g.fill(); }
        break;
      }
      case 'draci_letec': {   // hnízdo; drak sám létá nad mapou
        g.fillStyle = '#78350f'; g.beginPath(); g.arc(0, 0, r * 0.74, 0, TAU); g.fill(); g.strokeStyle = '#b45309'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(0, 0, r * (0.58 + (i % 3) * 0.07), i * 0.7, i * 0.7 + 0.5); g.stroke(); }
        g.fillStyle = '#451a03'; g.beginPath(); g.arc(0, 0, r * 0.5, 0, TAU); g.fill();
        if (t.up[2] >= 4) for (const [x, y] of [[-5, 2], [4, 4], [0, -5]]) { g.fillStyle = t.up[2] >= 5 ? '#facc15' : '#60a5fa'; g.beginPath(); g.ellipse(x, y, 3.2, 4.2, 0, 0, TAU); g.fill(); }
        if (!t.dragon && typeof XR4 !== 'undefined') XR4.dragon(g, 0, 0, ang, r / 30, XR4.colors(t.up), 0, { rider: '#1e3a8a', blades: t.up[0] >= 3, load: t.up[1] >= 4, gunner: t.up[1] >= 5, fire: t.up[0] >= 4 });
        break;
      }
      case 'slunecni_rytir': {
        const u = t.up;
        if (u[0] >= 4) { g.fillStyle = '#f59e0b'; g.strokeStyle = '#92400e'; g.lineWidth = 1.2; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12 + time * 0.4); g.beginPath(); g.moveTo(r * (u[0] >= 5 ? 1.15 : 0.98), 0); g.lineTo(r * 0.55, -3.5); g.lineTo(r * 0.55, 3.5); g.closePath(); g.fill(); g.stroke(); g.restore(); }
          g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, r * 0.6, 0, TAU); g.fill(); g.stroke(); if (u[0] >= 5) { g.fillStyle = '#7c2d12'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * r * 0.2, -r * 0.1, 2, 0, TAU); g.fill(); } g.strokeStyle = '#7c2d12'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, r * 0.05, r * 0.25, 0.4, 2.7); g.stroke(); } break; }
        const suit = u[2] >= 5 ? '#312e81' : u[2] >= 3 ? '#27272a' : u[1] >= 4 ? '#334155' : u[1] >= 3 ? '#94a3b8' : u[0] >= 3 ? '#facc15' : '#2563eb', trim = u[2] >= 3 ? '#7c3aed' : u[1] >= 3 ? '#64748b' : u[0] >= 3 ? '#fff7ed' : '#dc2626', hand = u[2] >= 3 ? '#a855f7' : u[1] >= 5 ? '#ef4444' : u[1] >= 4 ? '#4ade80' : u[1] >= 3 ? '#67e8f9' : u[0] >= 3 ? '#fff' : u[0] >= 2 ? '#c084fc' : u[0] >= 1 ? '#f87171' : '#f3d2b3';
        figure(g, r, suit, ang, trim, () => { g.save(); g.rotate(ang); g.strokeStyle = '#1c1917'; g.lineWidth = 1.3; for (const s of [-1, 1]) {
          if (u[1] >= 3) { g.fillStyle = suit; g.fillRect(r * 0.15, s * r * 0.45 - 4, r * 0.8, 8); g.strokeRect(r * 0.15, s * r * 0.45 - 4, r * 0.8, 8); }
          if (u[2] >= 3) { g.fillStyle = '#c4b5fd'; g.beginPath(); g.moveTo(r * 0.6, s * r * 0.35); g.quadraticCurveTo(r * 1.1, s * r * 0.75, r * 1.3, s * r * 0.15); g.quadraticCurveTo(r, s * r * 0.45, r * 0.6, s * r * 0.35); g.fill(); g.stroke(); }
          g.fillStyle = hand; g.beginPath(); g.arc(r * (u[1] >= 3 ? 0.98 : 0.72), s * r * 0.45, 4, 0, TAU); g.fill(); g.stroke(); } g.restore(); });
        g.strokeStyle = u[2] >= 2 ? '#4ade80' : u[1] >= 3 ? hand : '#fde047'; g.lineWidth = 3; g.beginPath(); g.arc(Math.cos(ang) * 2, Math.sin(ang) * 2, r * 0.32, ang - 0.9, ang + 0.9); g.stroke();
        break;
      }
      case 'ricni_galera': {
        g.rotate(ang);
        g.fillStyle = '#7c2d12'; g.beginPath(); g.moveTo(r * 1.2, 0); g.quadraticCurveTo(r * 0.4, r * 0.75, -r, r * 0.55); g.lineTo(-r, -r * 0.55); g.quadraticCurveTo(r * 0.4, -r * 0.75, r * 1.2, 0); g.fill();
        g.strokeStyle = '#431407'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#a16207'; g.fillRect(-r * 0.7, -r * 0.3, r * 1.3, r * 0.6);
        g.fillStyle = t.mode === 'lighthouse' ? '#fde047' : '#f5f5f4'; g.beginPath(); g.moveTo(-r * 0.1, -r * 0.9); g.lineTo(r * 0.5, 0); g.lineTo(-r * 0.1, r * 0.9); g.closePath(); g.fill();
        g.fillStyle = '#44403c'; g.beginPath(); g.arc(-r * 0.1, 0, 2.5, 0, TAU); g.fill();
        if (t.mode === 'lighthouse') { g.rotate(-ang); g.fillStyle = `rgba(253,224,71,${0.25 + Math.sin(time * 4) * 0.15})`; g.beginPath(); g.arc(0, 0, r * 1.5, 0, TAU); g.fill(); }
        break;
      }
      case 'arkanni_carodej': figure(g, r, '#6d28d9', ang, '#4c1d95', () => {
        g.strokeStyle = '#a16207'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(Math.cos(ang) * r * 0.2, Math.sin(ang) * r * 0.2); g.lineTo(Math.cos(ang) * r * 0.95, Math.sin(ang) * r * 0.95); g.stroke();
        g.fillStyle = t.st?.type === 'true' ? '#f5d0fe' : '#c084fc'; g.beginPath(); g.arc(Math.cos(ang) * r, Math.sin(ang) * r, 4.5 + Math.sin(time * 6) * 0.8, 0, TAU); g.fill();
      }, true); break;
      case 'kralovsky_alchymista': figure(g, r, '#4d7c0f', ang, '#d9f99d', () => {
        g.fillStyle = '#a3e635'; g.beginPath(); g.arc(Math.cos(ang) * r * 0.8, Math.sin(ang) * r * 0.8, 5, 0, TAU); g.fill();
        g.fillStyle = '#e7e5e4'; g.fillRect(Math.cos(ang) * r * 0.8 - 1.5, Math.sin(ang) * r * 0.8 - 9, 3, 5);
      }); if (t.beastUntil > G.time) { g.fillStyle = `rgba(232,121,249,${0.3 + Math.sin(time * 12) * 0.2})`; g.beginPath(); g.arc(0, 0, r * 1.3, 0, TAU); g.fill(); } break;
      case 'strazni_hlaska': {
        g.fillStyle = '#6b7280'; g.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        g.fillStyle = '#9ca3af'; for (let i = 0; i < 4; i++) { g.fillRect(-r * 0.7 + i * r * 0.42, -r * 0.88, r * 0.26, r * 0.22); }
        g.strokeStyle = '#374151'; g.lineWidth = 2; g.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
        g.strokeStyle = '#3f3f46'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -r * 0.2); g.lineTo(0, -r * 1.35); g.stroke();
        g.fillStyle = '#2563eb'; g.beginPath(); g.moveTo(0, -r * 1.35); g.quadraticCurveTo(r * 0.5, -r * 1.25 + Math.sin(time * 5) * 2, r * 0.8, -r * 1.15); g.lineTo(0, -r * 0.85); g.fill();
        break;
      }
      case 'zlaty_dul': {
        g.fillStyle = '#78716c'; g.beginPath(); g.arc(0, 0, r * 0.95, Math.PI, 0); g.lineTo(r * 0.95, r * 0.5); g.lineTo(-r * 0.95, r * 0.5); g.closePath(); g.fill();
        g.fillStyle = '#1c1917'; g.beginPath(); g.arc(0, r * 0.2, r * 0.5, Math.PI, 0); g.lineTo(r * 0.5, r * 0.5); g.lineTo(-r * 0.5, r * 0.5); g.closePath(); g.fill();
        g.strokeStyle = '#92400e'; g.lineWidth = 3; g.beginPath(); g.arc(0, r * 0.2, r * 0.55, Math.PI, 0); g.stroke();
        g.fillStyle = '#facc15'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-r * 0.35 + i * r * 0.22, r * 0.72, r * 0.12, 0, TAU); g.fill(); }
        if (t.bank) { g.fillStyle = '#fde68a'; g.font = 'bold 10px Geist, sans-serif'; g.textAlign = 'center'; g.fillText(Math.round(t.bank), 0, -r * 1.05); }
        break;
      }
      // ── nové věže v kresleném stylu (podle úrovní cest) ──
      case 'kladec_pasti': {   // dřevěná dílna s házecím ramenem a bednou ježků
        const u = t.up, crystal = u[2] >= 3, mine = u[0] >= 4;
        g.fillStyle = crystal ? '#64748b' : '#8b5a2b'; g.fillRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24);
        g.strokeStyle = '#3f2a14'; g.lineWidth = 2; g.strokeRect(-r * 0.62, -r * 0.62, r * 1.24, r * 1.24);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-r * 0.62, -r * 0.62 + i * r * 0.31); g.lineTo(r * 0.62, -r * 0.62 + i * r * 0.31); g.stroke(); }
        g.fillStyle = crystal ? '#38bdf8' : u[0] >= 2 ? '#f97316' : '#a8a29e';   // bedna s hroty (rozžhavené / krystalové)
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; g.beginPath(); g.moveTo(-r * 0.32 + Math.cos(a) * 5, r * 0.3 + Math.sin(a) * 5); g.lineTo(-r * 0.32 + Math.cos(a + 1.2) * 1.5, r * 0.3 + Math.sin(a + 1.2) * 1.5); g.lineTo(-r * 0.32 + Math.cos(a - 1.2) * 1.5, r * 0.3 + Math.sin(a - 1.2) * 1.5); g.fill(); }
        if (u[0] >= 3) { g.strokeStyle = '#d6d3d1'; g.lineWidth = 2; g.beginPath(); g.arc(r * 0.32, r * 0.32, r * 0.2, Math.PI, 0); g.stroke(); }   // ocelové čelisti
        if (mine) { g.fillStyle = '#b91c1c'; [[-0.45, -0.45], [0.45, -0.45]].forEach(([x, y]) => { g.beginPath(); g.arc(x * r, y * r, r * 0.14, 0, TAU); g.fill(); }); }   // výbušné soudky
        g.save(); g.rotate(ang); g.strokeStyle = '#5b3a1e'; g.lineWidth = 3.5; g.lineCap = 'round';   // házecí rameno
        g.beginPath(); g.moveTo(-r * 0.1, 0); g.lineTo(r * 0.75, 0); g.stroke(); g.fillStyle = '#44403c'; g.beginPath(); g.arc(r * 0.75, 0, r * 0.16, 0, TAU); g.fill();
        if (u[1] >= 1) { g.lineWidth = 2.5; g.beginPath(); g.moveTo(-r * 0.1, r * 0.25); g.lineTo(r * 0.55, r * 0.25); g.stroke(); }
        g.restore(); g.lineCap = 'butt';
        break;
      }
      case 'vrhac_bumerangu': {
        const u = t.up, main = tier < 3 ? -1 : u[0] >= 3 ? 0 : u[1] >= 3 ? 1 : 2;
        figure(g, r, main < 0 ? '#c2703a' : ['#1d4ed8', '#334155', '#b91c1c'][main], ang, '#fde68a', () => {
          g.save(); g.rotate(ang);
          if (u[1] >= 3) { g.strokeStyle = u[1] >= 5 ? '#facc15' : u[1] >= 4 ? '#ef4444' : '#cbd5e1'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, r * 0.55); g.lineTo(r * 0.8, r * 0.35); g.stroke(); }   // runová paže
          g.translate(r * 0.95, r * 0.25); g.rotate(-0.4); if (u[0] >= 3) glaive(g, r * 0.42, tier >= 5); else rangShape(g, r * (u[2] >= 5 ? 0.62 : u[2] >= 3 ? 0.54 : 0.42), u[2] >= 5 ? '#facc15' : u[2] >= 3 ? '#78716c' : '#c2703a', u[2] >= 2 ? '#ef4444' : '#fde68a');
          g.restore();
        });
        g.strokeStyle = '#ef4444'; g.lineWidth = 2.5; g.beginPath(); g.arc(Math.cos(ang) * 2, Math.sin(ang) * 2, r * 0.32, ang - 1.4, ang + 1.4); g.stroke();   // čelenka
        break;
      }
      case 'kralovsky_medar': {
        const u = t.up, hon = u[0] >= 5 ? '#c084fc' : u[0] >= 2 ? '#a3e635' : '#fbbf24', big = u[1] >= 4 || u[2] >= 3;
        figure(g, r, '#fef3c7', ang, '#f59e0b', () => {
          g.save(); g.rotate(ang); g.strokeStyle = '#292524'; g.lineWidth = 1.5;
          g.fillStyle = '#8b5a2b'; g.beginPath(); g.arc(-r * 0.62, 0, r * (u[0] >= 1 ? 0.36 : 0.3), 0, TAU); g.fill(); g.stroke(); g.fillStyle = hon; g.beginPath(); g.arc(-r * 0.62, 0, r * 0.19, 0, TAU); g.fill();
          const w = big ? 9 : 6; g.fillStyle = u[1] >= 5 ? '#facc15' : u[2] >= 3 ? '#94a3b8' : '#b87333'; g.fillRect(r * 0.2, -w / 2, r * 0.85, w); g.strokeRect(r * 0.2, -w / 2, r * 0.85, w); g.fillStyle = hon; g.fillRect(r * 0.35, -w / 2 + 2, r * 0.5, w - 4);
          g.beginPath(); g.arc(r * 1.1, 0, u[1] >= 2 ? 5 : 3.5, 0, TAU); g.fill(); g.stroke(); g.restore();
        });
        g.fillStyle = '#e7c27a'; g.strokeStyle = '#a16207'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r * 0.45, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#f3d9a0'; g.beginPath(); g.arc(0, 0, r * 0.22, 0, TAU); g.fill(); g.stroke();   // včelařský klobouk
        break;
      }
      case 'trpaslici_sipomet': {
        const u = t.up, gold = tier >= 5; g.save(); g.rotate(ang); g.strokeStyle = '#1c1917'; g.lineWidth = 1.4;
        const tube = (y, w, L, c) => { g.fillStyle = c; g.fillRect(r * 0.15, y - w / 2, L, w); g.strokeRect(r * 0.15, y - w / 2, L, w); }, met = gold ? '#facc15' : '#94a3b8';
        if (u[0] >= 3) { tube(-5, 3, r * 0.9, met); tube(5, 3, r * 0.9, met); g.fillStyle = u[0] >= 5 ? '#ef4444' : u[0] >= 4 ? '#a855f7' : '#38bdf8'; g.beginPath(); g.moveTo(r * 1.3, 0); g.lineTo(r * 0.9, -4); g.lineTo(r * 0.2, -3); g.lineTo(r * 0.2, 3); g.lineTo(r * 0.9, 4); g.closePath(); g.fill(); g.stroke(); }
        else if (u[1] >= 3) for (const y of u[1] >= 5 ? [-5, 5] : u[1] >= 4 ? [-7.5, -2.5, 2.5, 7.5] : [-5, 0, 5]) { const w = u[1] >= 5 ? 8 : 4; tube(y, w, r * 0.75, u[1] === 4 ? '#b91c1c' : met); g.fillStyle = gold ? '#facc15' : '#ef4444'; g.beginPath(); g.moveTo(r * 1.15, y); g.lineTo(r * 0.9, y - w / 2); g.lineTo(r * 0.9, y + w / 2); g.closePath(); g.fill(); g.stroke(); }
        else if (u[2] >= 3) for (const y of u[2] >= 5 ? [-9, -5.4, -1.8, 1.8, 5.4, 9] : u[2] >= 4 ? [-7, -2.4, 2.4, 7] : [0]) tube(y, u[2] >= 5 ? 3 : u[2] >= 4 ? 4 : 9, r * 0.8, met);
        else for (const y of [-3, 0, 3]) tube(y, 2.8, r * (u[0] >= 1 ? 1.05 : 0.9), met);
        g.fillStyle = gold ? '#92400e' : '#475569'; g.fillRect(-r * 0.5, -r * 0.42, r * 0.75, r * 0.84); g.strokeRect(-r * 0.5, -r * 0.42, r * 0.75, r * 0.84);
        g.fillStyle = u[2] >= 4 ? '#ef4444' : '#f3d2b3'; g.beginPath(); g.arc(-r * 0.1, 0, r * 0.2, 0, TAU); g.fill(); g.stroke();
        if (u[2] < 4) { g.fillStyle = met; g.beginPath(); g.arc(-r * 0.15, 0, r * 0.22, 0.9, TAU - 0.9); g.fill(); g.stroke(); }
        g.restore(); break;
      }
      case 'lesni_druid': {
        const u = t.up, bear = u[2] >= 3;
        if (u[1] >= 3) { g.strokeStyle = '#15803d'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * 0.86, i * 2.1 + time * 0.4, i * 2.1 + 1.2 + time * 0.4); g.stroke(); } g.fillStyle = '#f43f5e'; for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.6 + time * 0.4; g.beginPath(); g.arc(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 2.2, 0, TAU); g.fill(); } }
        if (u[0] >= 3) { g.strokeStyle = 'rgba(226,232,240,.6)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r * 0.95, time * 3, time * 3 + 4); g.stroke(); }
        figure(g, r, bear ? '#78350f' : u[0] >= 3 ? '#e2e8f0' : '#166534', ang, bear ? '#451a03' : '#4d7c0f', () => {
          g.save(); g.rotate(ang); g.strokeStyle = '#78350f'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, r * 0.35); g.lineTo(r * 0.95, r * 0.35); g.stroke();   // hůl
          g.lineWidth = 1.6; g.beginPath(); g.moveTo(r * 0.95, r * 0.35); g.lineTo(r * 1.12, r * 0.18); g.moveTo(r * 0.95, r * 0.35); g.lineTo(r * 1.12, r * 0.52); g.stroke();   // paroží
          if (u[0] >= 2) { g.fillStyle = `rgba(96,165,250,${0.7 + Math.sin(time * 9) * 0.3})`; g.beginPath(); g.arc(r * 0.95, r * 0.35, 3, 0, TAU); g.fill(); }
          g.restore();
        });
        if (bear) { g.fillStyle = '#78350f'; [-1, 1].forEach(s => { g.beginPath(); g.arc(Math.cos(ang + s * 0.9) * r * 0.32, Math.sin(ang + s * 0.9) * r * 0.32, r * 0.12, 0, TAU); g.fill(); }); }   // medvědí uši
        break;
      }
      case 'stinovy_zved': {
        const u = t.up;
        if (u[1] >= 2) { g.fillStyle = `rgba(147,51,234,${0.18 + Math.sin(time * 3) * 0.06})`; g.beginPath(); g.arc(0, 0, r * 1.05, 0, TAU); g.fill(); }
        figure(g, r, '#1e293b', ang, u[0] >= 4 ? '#e2e8f0' : '#b91c1c', () => {
          const n = u[0] >= 4 ? 3 : u[0] >= 3 ? 2 : 1;
          for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * 0.7; g.fillStyle = u[0] >= 5 ? '#facc15' : '#cbd5e1'; star(g, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 4.5); }
          if (u[2] >= 3) { g.fillStyle = '#111'; g.beginPath(); g.arc(Math.cos(ang - 1.6) * r * 0.6, Math.sin(ang - 1.6) * r * 0.6, 3.6, 0, TAU); g.fill(); g.fillStyle = '#f97316'; g.beginPath(); g.arc(Math.cos(ang - 1.6) * r * 0.6 + 2.5, Math.sin(ang - 1.6) * r * 0.6 - 2.5, 1.5, 0, TAU); g.fill(); }
        });
        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(Math.cos(ang) * 1, Math.sin(ang) * 1, r * 0.34, ang - 2.4, ang + 2.4, true); g.fill();   // kukla
        break;
      }
      case 'gryfi_jezdec': {   // proutěné hnízdo, gryf sám létá nad mapou
        g.fillStyle = '#a16207'; g.beginPath(); g.arc(0, 0, r * 0.8, 0, TAU); g.fill();
        g.strokeStyle = '#713f12'; g.lineWidth = 1.5; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.beginPath(); g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.32, a + 1, a + 2.4); g.stroke(); }
        g.fillStyle = '#fef3c7'; [[-0.2, 0.05], [0.18, -0.1], [0.05, 0.25]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x * r, y * r, r * 0.13, r * 0.17, 0.4, 0, TAU); g.fill(); });
        g.strokeStyle = '#44403c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(r * 0.55, -r * 0.2); g.lineTo(r * 0.55, -r * 1.05); g.stroke();
        g.fillStyle = t.up[1] >= 3 ? '#b91c1c' : '#2563eb'; g.beginPath(); g.moveTo(r * 0.55, -r * 1.05); g.lineTo(r * 1.05, -r * 0.92 + Math.sin(time * 5) * 2); g.lineTo(r * 0.55, -r * 0.78); g.fill();
        break;
      }
      case 'oblehaci_mozdir': {
        const u = t.up, two = u[1] >= 3, rich = u[2] >= 4 || u[0] >= 5;
        g.fillStyle = '#78716c'; g.beginPath(); g.arc(0, 0, r * 0.82, 0, TAU); g.fill();
        g.fillStyle = '#57534e'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.fillRect(Math.cos(a) * r * 0.7 - 2.5, Math.sin(a) * r * 0.7 - 2.5, 5, 5); }
        g.save(); g.rotate(ang);
        const tube = (dy, w) => { g.fillStyle = rich ? '#7f1d1d' : '#292524'; g.beginPath(); g.ellipse(r * 0.2, dy, r * 0.55, w, 0, 0, TAU); g.fill();
          g.fillStyle = rich ? '#facc15' : '#a8a29e'; g.beginPath(); g.arc(r * 0.62, dy, w * 0.95, 0, TAU); g.fill(); g.fillStyle = '#0c0a09'; g.beginPath(); g.arc(r * 0.62, dy, w * 0.62, 0, TAU); g.fill(); };
        const w = r * (u[0] >= 1 ? 0.32 : 0.27);
        if (two) { tube(-w * 0.9, w * 0.8); tube(w * 0.9, w * 0.8); } else tube(0, w);
        if (u[2] >= 2) { g.fillStyle = `rgba(249,115,22,${0.5 + Math.sin(time * 10) * 0.3})`; g.beginPath(); g.arc(r * 0.62, 0, w * 0.4, 0, TAU); g.fill(); }
        g.restore();
        break;
      }
      case 'trpaslici_inzenyr': {
        const u = t.up;
        if (u[0] >= 2) { g.fillStyle = '#b45309'; g.beginPath(); g.arc(Math.cos(ang + Math.PI) * r * 0.55, Math.sin(ang + Math.PI) * r * 0.55, r * 0.3, 0, TAU); g.fill(); g.strokeStyle = '#78350f'; g.lineWidth = 1.5; g.stroke(); }   // parní kotel na zádech
        figure(g, r, '#c2410c', ang, '#7c2d12', () => {
          const gun = off => { g.save(); g.rotate(ang + off); g.fillStyle = '#57534e'; g.fillRect(r * 0.2, -2.5, r * 0.75, 5); g.fillStyle = '#d97706'; g.fillRect(r * 0.15, -3.5, r * 0.3, 7); g.restore(); };
          gun(u[2] >= 3 ? -0.35 : 0); if (u[2] >= 3) gun(0.35);
          if (u[1] >= 3) { g.strokeStyle = '#e5e7eb'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(Math.cos(ang - 1.4) * r * 0.5, Math.sin(ang - 1.4) * r * 0.5); g.quadraticCurveTo(Math.cos(ang - 0.8) * r, Math.sin(ang - 0.8) * r, Math.cos(ang - 0.3) * r * 0.95, Math.sin(ang - 0.3) * r * 0.95); g.stroke(); }   // hadice s pěnou
        });
        g.fillStyle = '#facc15'; g.beginPath(); g.arc(Math.cos(ang) * 1, Math.sin(ang) * 1, r * 0.36, 0, TAU); g.fill();   // hornická přilba
        g.fillStyle = '#fef9c3'; g.beginPath(); g.arc(Math.cos(ang) * r * 0.3, Math.sin(ang) * r * 0.3, 2.4, 0, TAU); g.fill();
        break;
      }
      case 'toulavy_strelec': {   // pončo, klobouk a dva revolvery / puška / brokovnice
        const u = t.up, rifle = u[1] >= 3, shot = u[2] >= 3, gold = tier >= 5;
        if (u[2] >= 4) { g.fillStyle = `rgba(239,68,68,${0.2 + Math.sin(time * 6) * 0.08})`; g.beginPath(); g.arc(0, 0, r * 1.05, 0, TAU); g.fill(); }
        figure(g, r, shot ? '#7f1d1d' : rifle ? '#3f4a3c' : '#92400e', ang, '#fde68a', () => {
          g.save(); g.rotate(ang);
          if (rifle) { g.fillStyle = '#6b4320'; g.fillRect(0, r * 0.1, r * 0.5, 5); g.fillStyle = gold ? '#facc15' : '#64748b'; g.fillRect(r * 0.4, r * 0.1 + 1, r * 1.0, 3); g.fillStyle = '#1e293b'; g.fillRect(r * 0.4, r * 0.1 - 2.5, r * 0.35, 3); }
          else if (shot) { g.fillStyle = '#6b4320'; g.fillRect(0, -3, r * 0.5, 6); g.fillStyle = gold ? '#b91c1c' : '#57534e'; g.fillRect(r * 0.45, -4, r * 0.65, 3.4); g.fillRect(r * 0.45, 0.6, r * 0.65, 3.4); }
          else [-1, 1].forEach(s => { g.fillStyle = '#6b4320'; g.fillRect(r * 0.35, s * r * 0.38 - 2.5, 5, 5); g.fillStyle = gold ? '#facc15' : u[0] >= 3 ? '#cbd5e1' : '#57534e'; g.fillRect(r * 0.5, s * r * 0.38 - 1.5, r * (u[0] >= 4 ? 0.65 : 0.45), 3); });
          g.restore();
        });
        const hx = Math.cos(ang), hy = Math.sin(ang), hat = rifle && gold ? '#312e81' : shot ? '#1c1917' : '#78350f';
        g.fillStyle = hat; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(hx, hy, r * 0.4, r * 0.5, ang, 0, TAU); g.fill(); g.stroke();
        g.strokeStyle = u[2] >= 2 ? '#ef4444' : u[1] >= 2 ? '#67e8f9' : '#fde68a'; g.lineWidth = 1.6; g.beginPath(); g.arc(hx, hy, r * 0.23, 0, TAU); g.stroke();
        if (gold || u[1] >= 4) { g.fillStyle = '#facc15'; star(g, hx * r * 0.34, hy * r * 0.34, 3); }
        break;
      }
      case 'strazce_nebes': {   // lučištník v plášti: vítr, blesky nebo mráz
        const u = t.up, p = u[0] >= u[1] && u[0] >= u[2] ? 0 : u[1] >= u[2] ? 1 : 2, glowC = ['#5eead4', '#fde047', '#e0f2fe'][p];
        if (tier >= 3) { g.strokeStyle = glowC; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * 0.9, i * 2.1 + time * (p === 1 ? 3 : 0.8), i * 2.1 + 1.1 + time * (p === 1 ? 3 : 0.8)); g.stroke(); } }
        figure(g, r, tier >= 3 ? ['#0f766e', '#1e3a8a', '#0369a1'][p] : '#0284c7', ang, u[0] >= 2 ? '#2dd4bf' : '#7dd3fc', () => {
          bow(g, r, ang);
          g.save(); g.rotate(ang); g.strokeStyle = glowC; g.lineWidth = 2; g.beginPath(); g.moveTo(r * 0.3, 0); g.lineTo(r * 1.05, 0); g.stroke();
          g.fillStyle = tier ? glowC : '#e0f2fe'; g.beginPath(); g.moveTo(r * 1.25, 0); g.lineTo(r * 0.98, -3.2); g.lineTo(r * 0.98, 3.2); g.fill(); g.restore();
        });
        g.fillStyle = tier >= 3 ? glowC : '#38bdf8'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(-Math.cos(ang), -Math.sin(ang), r * 0.36, ang + 1.3, ang + TAU - 1.3); g.fill(); g.stroke();   // kapuce
        break;
      }
      case 'trpaslici_slizosav': {
        if (t.fx?.hover && t.vac) {   // stroj létá nad mapou, na místě zůstává přistávací plocha
          g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * 0.62, 0, TAU); g.stroke();
          g.beginPath(); g.moveTo(-5, -7); g.lineTo(-5, 7); g.moveTo(5, -7); g.lineTo(5, 7); g.moveTo(-5, 0); g.lineTo(5, 0); g.stroke();
        } else { g.save(); g.rotate(ang); slizosav(g, r, t.up, time); g.restore(); }
        break;
      }
      default: {   // nové věže, dokud nemají textury: barevný kruh se znakem, který se natáčí za cílem
        g.fillStyle = col; g.beginPath(); g.arc(0, 0, r * 0.72, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.stroke();
        if (t.type !== 'kladec_pasti' && t.type !== 'gryfi_jezdec') { g.save(); g.rotate(ang); g.fillStyle = '#292524'; g.fillRect(r * 0.35, -2.5, r * 0.6, 5); g.restore(); }
        if (typeof XR !== 'undefined') XR.emoji(g, def.ico, 0, 1, r * 1.05);
      }
    }
    g.restore();
    }
    if (t.stunUntil > G.time) { g.fillStyle = 'rgba(186,230,253,.45)'; g.strokeStyle = '#e0f2fe'; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, r + 4, 0, TAU); g.fill(); g.stroke(); }
    else if (t.chillUntil > G.time) { g.strokeStyle = 'rgba(125,211,252,.7)'; g.lineWidth = 2; g.setLineDash([3, 4]); g.beginPath(); g.arc(t.x, t.y, r + 4, 0, TAU); g.stroke(); g.setLineDash([]); }
    // vyznačení úrovní cest (tečky pod věží)
    let py = t.y + r + 5;
    if (!t.preview) t.up.forEach((n, i) => {
      if (!n) return;
      for (let k = 0; k < n; k++) { g.fillStyle = PATH_COL[i]; g.beginPath(); g.arc(t.x - (n - 1) * 3.5 + k * 7, py, 2.6, 0, TAU); g.fill(); }
      py += 6;
    });
    if (t.buff && t.buff.until > G.time) { g.fillStyle = '#f472b6'; g.beginPath(); g.arc(t.x + r * 0.8, t.y - r * 0.8, 4, 0, TAU); g.fill(); }
    if (t.hornUntil > G.time || G.hornAll > G.time) { g.strokeStyle = 'rgba(250,204,21,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(t.x, t.y, r + 3, 0, TAU); g.stroke(); }
    if (t.phoenix && t.phoenix.x) drawPhoenix(g, t.phoenix, time);
  }
  // Ikony do obchodu v kreslené grafice: stejná kresba jako na mapě (bez vylepšení), vystředěná na plátně
  function iconCanvas(size, r, draw) {
    const c = off(size, size), g = c.getContext('2d'), k = size / 2 / (r + 6);
    g.translate(size / 2 - 1.5 * k, size / 2 - 2 * k); g.scale(k, k);
    const own = !G; if (own) G = { time: 0, hornAll: 0 };   // mimo hru (úvodní obrazovka) stačí prázdný stav
    try { draw(g); } catch (_) { /* nic */ }
    if (own) G = null;
    return c;
  }
  function towerIcon(type, size) {
    const r = TDEF[type]?.base.radius_px || 20;
    return iconCanvas(size, r, g => drawTower(g, { type, x: 0, y: 0, r, up: [0, 0, 0], ang: -0.6, fx: {}, st: {} }, 0, false));
  }
  // Náhled věže na dané úrovni (prohlížeč vylepšení) ve zvoleném stylu grafiky
  function towerPreview(g, type, x, y, k, up) {
    const r = TDEF[type]?.base.radius_px || 20, own = !G;
    if (own) G = { time: 0, hornAll: 0 };
    g.save(); g.translate(x, y); g.scale(k, k);
    try { drawTower(g, { type, x: 0, y: 0, r, up, ang: -Math.PI / 4, fx: {}, st: {}, preview: true }, 0, false); } catch (_) { /* náhled není nutný */ }
    g.restore();
    if (own) G = null;
  }
  function heroIcon(id, size) {
    const r = HDEF[id]?.base.radius_px || 20;
    return iconCanvas(size, r, g => drawHero(g, { hero: true, icon: true, id, type: id, x: 0, y: 0, r, level: 1, ang: -0.6, fx: {}, st: {} }, 0));
  }
  // postavička shora: plášť, hlava s kápí, ruka se zbraní
  function spikeBall(g, r, big) {   // ostnatá koule; big = úroveň (4 železná, 5 s rudými ostny)
    g.fillStyle = big >= 5 ? '#dc2626' : '#e5e7eb'; g.strokeStyle = '#1c1917'; g.lineWidth = 1;
    g.beginPath(); for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, q = r * (i % 2 ? 0.9 : 1.45); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke();
    g.fillStyle = big >= 4 ? '#4b5563' : '#92400e'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(-r * 0.3, -r * 0.35, r * 0.28, 0, TAU); g.fill();
  }
  function figure(g, r, col, ang, trim, weapon, hat) {
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, r * 0.72, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = trim; g.beginPath(); g.arc(0, 0, r * 0.72, ang + 2.2, ang + 4.1); g.lineTo(0, 0); g.fill();
    weapon && weapon();
    g.fillStyle = '#f3d2b3'; g.beginPath(); g.arc(Math.cos(ang) * 2, Math.sin(ang) * 2, r * 0.32, 0, TAU); g.fill();
    if (hat) { g.fillStyle = col; g.beginPath(); g.arc(Math.cos(ang) * 1, Math.sin(ang) * 1, r * 0.36, 0, TAU); g.fill(); g.fillStyle = '#facc15'; star(g, Math.cos(ang) * 1, Math.sin(ang) * 1, 3); }
  }
  // Slizosav míří k +x: nádrž se slizem vzadu, trpaslík a hubice vpředu (od 3. úrovně 3. cesty s vrtulemi)
  function slizosav(g, r, u, time) {
    const hover = u[2] >= 3, mouth = u[1] >= 3, rune = u[0] >= 3, top = Math.max(...u) >= 5;
    if (hover) for (const [x, y] of [[-0.45, -0.6], [-0.45, 0.6], [0.4, -0.6], [0.4, 0.6]]) {
      g.fillStyle = 'rgba(226,232,240,.5)'; g.strokeStyle = '#44403c'; g.lineWidth = 1; g.beginPath(); g.arc(x * r, y * r, r * 0.3, 0, TAU); g.fill(); g.stroke();
      const a = time * 25 + x; g.strokeStyle = '#f8fafc'; g.lineWidth = 2; g.beginPath(); g.moveTo(x * r - Math.cos(a) * r * 0.28, y * r - Math.sin(a) * r * 0.28); g.lineTo(x * r + Math.cos(a) * r * 0.28, y * r + Math.sin(a) * r * 0.28); g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 1.6;
    g.fillStyle = mouth && top ? '#f97316' : '#4ade80'; g.beginPath(); g.arc(-r * 0.4, 0, r * (u[2] >= 2 ? 0.42 : 0.34), 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-r * 0.4 + Math.cos(time * 2 + i * 2) * r * 0.18, Math.sin(time * 2.6 + i * 2) * r * 0.18, 1.8, 0, TAU); g.fill(); }
    g.fillStyle = rune ? '#6d28d9' : mouth ? (top ? '#9a3412' : '#4d7c0f') : hover ? (top ? '#1c1917' : u[2] >= 4 ? '#b91c1c' : '#b45309') : '#0f766e'; rrect(g, -r * 0.18, -r * 0.38, r * 0.5, r * 0.76, 4); g.fill(); g.stroke();
    const w = r * (u[1] >= 1 ? 0.42 : 0.3), L = r * (u[2] >= 1 ? 0.95 : 0.82);
    const noz = a => { g.save(); g.rotate(a); g.fillStyle = '#57534e'; g.fillRect(r * 0.28, -3, L - r * 0.35, 6); g.fillStyle = top ? '#facc15' : '#c08a4a'; g.beginPath(); g.moveTo(L - r * 0.15, -3.5); g.lineTo(L + r * 0.15, -w); g.lineTo(L + r * 0.15, w); g.lineTo(L - r * 0.15, 3.5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = rune ? '#4c1d95' : '#1c1917'; g.beginPath(); g.ellipse(L + r * 0.15, 0, 2.5, w, 0, 0, TAU); g.fill();
      if (u[1] >= 2) { g.fillStyle = '#e5e7eb'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(L + r * 0.15, i * w * 0.6 - 2); g.lineTo(L + r * 0.32, i * w * 0.6); g.lineTo(L + r * 0.15, i * w * 0.6 + 2); g.fill(); } } g.restore(); };
    if (rune && top) { noz(-0.7); noz(0.7); }
    noz(0);
    if (u[1] >= 4) { g.fillStyle = '#44403c'; g.fillRect(-r * 0.1, -r * 0.62, r * 0.55, r * 0.2); }   // dělo na kostky
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, 0, r * 0.22, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ea580c'; g.beginPath(); g.arc(2, 0, r * 0.15, -1.3, 1.3); g.fill();
  }
  function bow(g, r, ang, xbow) {
    g.save(); g.rotate(ang);
    g.strokeStyle = '#78350f'; g.lineWidth = xbow ? 4 : 2.5;
    g.beginPath(); g.arc(r * 0.35, 0, r * 0.62, -1.1, 1.1); g.stroke();
    g.strokeStyle = '#e7e5e4'; g.lineWidth = 1; g.beginPath(); g.moveTo(r * 0.35 + Math.cos(-1.1) * r * 0.62, Math.sin(-1.1) * r * 0.62); g.lineTo(r * 0.35 + Math.cos(1.1) * r * 0.62, Math.sin(1.1) * r * 0.62); g.stroke();
    if (xbow) { g.fillStyle = '#57534e'; g.fillRect(0, -2, r * 1.05, 4); }
    g.restore();
  }
  function drawPhoenix(g, ph, time) {
    if (sup()?.phoenix || (useTDS() && window.TDS?.phoenix)) {   // směr letu = derivace kroužení z td-engine.js
      const a = ph.ang || 0, P = sup()?.phoenix ? sup() : TDS;
      P.phoenix(g, ph.x, ph.y, performance.now(), Math.atan2(1.3 * Math.cos(a * 1.3) * 220, -Math.sin(a) * 320));
      return;
    }
    g.save(); g.translate(ph.x, ph.y);
    const glow = g.createRadialGradient(0, 0, 2, 0, 0, 34); glow.addColorStop(0, 'rgba(254,215,170,.9)'); glow.addColorStop(1, 'rgba(249,115,22,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill();
    const f = Math.sin(time * 14) * 0.5;
    g.fillStyle = '#f97316';
    [-1, 1].forEach(s => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * 22, -14 - f * 8, s * 30, 4); g.quadraticCurveTo(s * 14, 0, 0, 6); g.fill(); });
    g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
    g.restore();
  }
  function drawHero(g, h, time) {
    if (h.pos) h = { ...h, x: h.pos.x, y: h.pos.y, ang: h.pos.ang };   // Johana při skoku a běhu
    const r = h.r, S = sup();
    if (S?.hero && S.heroDrawers?.[h.id]) {   // Super grafika (js/td-super-heroes.js)
      S.hero(g, h.id, h.x, h.y, r, h.ang || 0, performance.now(), h.level, { crit: h.critShots > 0, casting: G.time - (h.castAt ?? -9) < 0.6, icon: !!h.icon });
      return;
    }
    if (useTDS() && window.TDS?.heroDrawers?.[h.id]) {
      g.fillStyle = 'rgba(250,204,21,.18)'; g.beginPath(); g.arc(h.x, h.y, r + 6 + Math.sin(time * 2.5) * 1.5, 0, TAU); g.fill();
      TDS.hero(g, h.id, h.x, h.y, r, h.ang || 0, performance.now(), h.level, { crit: h.critShots > 0, casting: G.time - (h.castAt ?? -9) < 0.6 });
      g.fillStyle = '#1e1b4b'; g.beginPath(); g.arc(h.x + r * 0.85, h.y - r * 0.85, 8, 0, TAU); g.fill();
      g.fillStyle = '#fde68a'; g.font = 'bold 10px Geist, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(h.level, h.x + r * 0.85, h.y - r * 0.85 + 0.5);
      g.textBaseline = 'alphabetic';
      return;
    }
    g.save(); g.translate(h.x, h.y);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(3, r * 0.55, r * 1.05, r * 0.5, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(250,204,21,.18)'; g.beginPath(); g.arc(0, 0, r + 6 + Math.sin(time * 2.5) * 1.5, 0, TAU); g.fill();
    g.strokeStyle = '#facc15'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, r + 1, 0, TAU); g.stroke();
    const def = HDEF[h.id], ang = h.ang || 0;
    if (H2[h.id]) XRH.figure(g, h.id, r, h.level, ang, h);   // td-heroes-2.js
    else if (h.id === 'lovec_bedrich') figure(g, r, def.col, ang, '#7f1d1d', () => bow(g, r, ang, true));
    else if (h.id === 'carodejka_radka') figure(g, r, def.col, ang, '#a78bfa', () => {
      g.strokeStyle = '#fde68a'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(ang) * r * 0.2, Math.sin(ang) * r * 0.2); g.lineTo(Math.cos(ang) * r * 1.0, Math.sin(ang) * r * 1.0); g.stroke();
      g.fillStyle = '#e9d5ff'; star(g, Math.cos(ang) * r * 1.05, Math.sin(ang) * r * 1.05, 5 + Math.sin(time * 8));
    }, true);
    else figure(g, r, def.col, ang, '#99f6e4', () => { g.save(); g.rotate(ang); g.fillStyle = '#fef3c7'; g.fillRect(r * 0.4, -r * 0.35, r * 0.4, r * 0.7); g.fillStyle = '#92400e'; g.fillRect(r * 0.38, -r * 0.4, r * 0.08, r * 0.8); g.fillRect(r * 0.78, -r * 0.4, r * 0.08, r * 0.8); g.restore(); });
    g.restore();
    if (h.icon) return;   // ikona do obchodu bez odznaku úrovně
    g.fillStyle = '#1e1b4b'; g.beginPath(); g.arc(h.x + r * 0.85, h.y - r * 0.85, 8, 0, TAU); g.fill();
    g.fillStyle = '#fde68a'; g.font = 'bold 10px Geist, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(h.level, h.x + r * 0.85, h.y - r * 0.85 + 0.5);
    g.textBaseline = 'alphabetic';
  }

  /* ── Střely ────────────────────────────────────────────────── */
  // Střely nových věží, dokud nemají vlastní texturu, vypadají jako podobné stávající
  const PROJ_ALIAS = { thorn: 'spike', shuriken: 'blade', dagger: 'boltTrue', nail: 'spike', plasma: 'bolt', gryfDart: 'dart', rocket: 'harpoonBolt', shell: 'cannon', mortarShell: 'cannon', flashBomb: 'cannon' };
  // Střely nových věží v kreslené grafice (souřadnice natočené po směru letu, +x dopředu)
  const SPIN = new Set(['rang', 'rangHot', 'rangHeavy', 'rangKing', 'glaive']);
  function rangShape(g, r, col, edge) {
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [c, w] of [['#1c1917', r * 0.72], [col, r * 0.48]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.8); g.lineTo(r * 0.55, 0); g.lineTo(-r * 0.5, r * 0.8); g.stroke(); }
    g.fillStyle = edge; for (const s of [-1, 1]) { g.beginPath(); g.arc(-r * 0.45, s * r * 0.76, r * 0.2, 0, TAU); g.fill(); }
    g.lineCap = 'butt'; g.lineJoin = 'miter';
  }
  function glaive(g, r, gold) {
    g.fillStyle = gold ? '#fde047' : '#e2e8f0'; g.strokeStyle = '#1c1917'; g.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(r * 0.2, -r * 0.35); g.quadraticCurveTo(r * 1.05, -r * 0.75, r * 1.1, r * 0.25); g.quadraticCurveTo(r * 0.7, 0, r * 0.2, r * 0.35); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = gold ? '#b45309' : '#475569'; g.beginPath(); g.arc(0, 0, r * 0.36, 0, TAU); g.fill(); g.stroke();
  }
  function newProj(g, p, time) {
    switch (p.kind) {
      case 'rang': case 'rangHot': g.rotate(time * 16); rangShape(g, 9, p.kind === 'rang' ? '#c2703a' : '#9a3412', p.kind === 'rang' ? '#fde68a' : '#fb923c'); return true;
      case 'rangHeavy': g.rotate(time * 16); rangShape(g, 13, '#78716c', '#f97316'); return true;
      case 'rangKing': g.rotate(time * 16); g.fillStyle = 'rgba(251,146,60,.35)'; g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.fill(); rangShape(g, 16, '#facc15', '#dc2626'); return true;
      case 'glaive': g.rotate(time * 16); glaive(g, 9); return true;
      case 'medGlob': case 'medAcid': g.fillStyle = p.kind === 'medGlob' ? '#fbbf24' : '#a3e635'; g.strokeStyle = p.kind === 'medGlob' ? '#92400e' : '#3f6212'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-11, 0); g.quadraticCurveTo(-2, -6, 3, -4.5); g.arc(3, 0, 4.5, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(-2, 6, -11, 0); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(3.5, -1.6, 1.3, 0, TAU); g.fill(); return true;
      case 'trident': case 'tridentIce': case 'tridentKing': { const q = p.kind === 'trident' ? 1 : p.kind === 'tridentIce' ? 1.5 : 1.9; g.scale(q, q); if (q > 1) { g.fillStyle = 'rgba(125,211,252,.35)'; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill(); } g.strokeStyle = q > 1.6 ? '#facc15' : q > 1 ? '#e0f2fe' : '#5eead4'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 0); g.lineTo(11, 0); g.moveTo(9, -4); g.lineTo(4, -4); g.lineTo(4, 4); g.lineTo(9, 4); g.stroke(); return true; }
      case 'iceBall': g.fillStyle = '#e0f2fe'; g.strokeStyle = '#38bdf8'; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); g.fill(); g.stroke(); return true;
      case 'shipBolt': g.strokeStyle = '#7c4a24'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 0); g.lineTo(7, 0); g.stroke(); g.fillStyle = '#cbd5e1'; g.strokeStyle = '#1c1917'; g.lineWidth = 1; g.beginPath(); g.moveTo(13, 0); g.lineTo(6, -4); g.lineTo(6, 4); g.closePath(); g.fill(); g.stroke(); return true;
      case 'grape': case 'grapeHot': g.fillStyle = p.kind === 'grape' ? '#44403c' : '#ea580c'; g.strokeStyle = p.kind === 'grape' ? '#1c1917' : '#fde047'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 3.5, 0, TAU); g.fill(); g.stroke(); return true;
      case 'thornDart': g.fillStyle = '#fef3c7'; g.strokeStyle = '#92400e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(10, 0); g.lineTo(-5, -3.2); g.lineTo(-5, 3.2); g.closePath(); g.fill(); g.stroke(); return true;
      case 'sunDart': g.strokeStyle = 'rgba(254,240,138,.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, 0); g.lineTo(0, 0); g.stroke(); g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-2, -3); g.lineTo(-2, 3); g.fill(); return true;
      case 'sunLaser': case 'sunPlasma': g.strokeStyle = p.kind === 'sunLaser' ? '#ef4444' : '#a855f7'; g.lineWidth = 5; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke(); return true;
      case 'sunBlast': case 'sunOrb': { const q = p.kind === 'sunOrb' ? 13 : 6; g.fillStyle = 'rgba(251,191,36,.4)'; g.beginPath(); g.arc(0, 0, q * 1.5, 0, TAU); g.fill(); g.fillStyle = '#fde047'; g.strokeStyle = '#d97706'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.fill(); g.stroke(); return true; }
      case 'sunCrit': g.fillStyle = '#f87171'; star(g, 0, 0, 9); return true;
      case 'darkBlade': g.fillStyle = '#27272a'; g.strokeStyle = '#a78bfa'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-5, -10); g.quadraticCurveTo(13, 0, -5, 10); g.quadraticCurveTo(4, 0, -5, -10); g.fill(); g.stroke(); return true;
      case 'miniDart': g.strokeStyle = '#334155'; g.lineWidth = 2; g.beginPath(); g.moveTo(-7, 0); g.lineTo(4, 0); g.stroke(); g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(8, 0); g.lineTo(2, -2.8); g.lineTo(2, 2.8); g.fill(); return true;
      case 'laserBolt': g.strokeStyle = 'rgba(56,189,248,.6)'; g.lineWidth = 6; g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); g.strokeStyle = '#f0f9ff'; g.lineWidth = 2.2; g.stroke(); return true;
      case 'hydra': case 'madRocket': {
        const q = p.kind === 'hydra' ? 1 : 1.7; g.scale(q, q); g.fillStyle = '#fb923c'; g.beginPath(); g.moveTo(-7, -2.4); g.lineTo(-13 - Math.sin(time * 40) * 2, 0); g.lineTo(-7, 2.4); g.fill();
        g.fillStyle = q > 1 ? '#475569' : '#e2e8f0'; g.strokeStyle = '#1c1917'; g.lineWidth = 1; g.fillRect(-7, -3, 12, 6); g.strokeRect(-7, -3, 12, 6); g.fillStyle = q > 1 ? '#facc15' : '#ef4444'; g.beginPath(); g.moveTo(10, 0); g.lineTo(5, -3); g.lineTo(5, 3); g.closePath(); g.fill(); g.stroke(); return true;
      }
      case 'spikeBall': case 'spikeBallBig': g.rotate(time * 9); spikeBall(g, p.kind === 'spikeBall' ? 7 : 12, p.kind === 'spikeBall' ? 3 : p.src?.up[0] || 4); return true;
      case 'arrowLight': g.fillStyle = 'rgba(192,132,252,.45)'; g.beginPath(); g.ellipse(0, 0, 14, 4, 0, 0, TAU); g.fill(); g.strokeStyle = '#f3e8ff'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-10, 0); g.lineTo(9, 0); g.stroke(); return true;
      case 'bullet': case 'pellet': g.fillStyle = 'rgba(253,230,138,.5)'; g.fillRect(-10, -1, 9, 2); g.fillStyle = p.kind === 'pellet' ? '#a8a29e' : '#d6a24a'; g.strokeStyle = '#1c1917'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 0, p.kind === 'pellet' ? 2.4 : 4.2, p.kind === 'pellet' ? 2.4 : 2, 0, 0, TAU); g.fill(); g.stroke(); return true;
      case 'bulletGold': g.fillStyle = 'rgba(253,224,71,.35)'; g.beginPath(); g.ellipse(-6, 0, 17, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#facc15'; g.strokeStyle = '#713f12'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, 0, 9, 4.2, 0, 0, TAU); g.fill(); g.stroke(); return true;
      case 'skyArrow': case 'skyBolt': case 'skyIce': {
        const c = p.kind === 'skyIce' ? '#e0f2fe' : p.kind === 'skyBolt' ? '#fde047' : '#38bdf8';
        g.fillStyle = p.kind === 'skyBolt' ? 'rgba(96,165,250,.4)' : 'rgba(186,230,253,.4)'; g.fillRect(-15, -2, 14, 4);
        g.strokeStyle = '#0c4a6e'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-9, 0); g.lineTo(6, 0); g.stroke(); g.strokeStyle = c; g.lineWidth = 1.8; g.stroke();
        g.fillStyle = c; g.strokeStyle = '#0c4a6e'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(11, 0); g.lineTo(4, -3.6); g.lineTo(4, 3.6); g.closePath(); g.fill(); g.stroke(); return true;
      }
      case 'scrapCube': case 'moltenCube': {
        const hot = p.kind === 'moltenCube'; g.rotate(time * 5);
        if (hot) { g.fillStyle = 'rgba(249,115,22,.4)'; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); }
        g.fillStyle = hot ? '#c2410c' : '#64748b'; g.strokeStyle = '#1c1917'; g.lineWidth = 1.5; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14);
        g.fillStyle = hot ? '#fde047' : '#4ade80'; g.fillRect(-5, -5, 5, 4); g.fillStyle = hot ? '#fb923c' : '#c08a4a'; g.fillRect(1, 1, 4, 4); return true;
      }
      case 'thorn':
        g.fillStyle = '#166534'; g.strokeStyle = '#052e16'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(0, -1, -5, -3.5); g.lineTo(-4, 3); g.quadraticCurveTo(1, 1.5, 8, 0); g.fill(); g.stroke();
        g.fillStyle = '#86efac'; g.beginPath(); g.moveTo(6, -0.3); g.lineTo(-3, -2); g.lineTo(-2.5, -0.6); g.closePath(); g.fill(); return true;
      case 'shuriken':
        g.rotate(time * 22); g.fillStyle = '#475569'; g.strokeStyle = '#0f172a'; g.lineWidth = 1;
        g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? 2.4 : 8; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke();
        g.strokeStyle = '#e2e8f0'; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(Math.cos(a) * 2.5, Math.sin(a) * 2.5); g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); } g.stroke();
        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(0, 0, 1.4, 0, TAU); g.fill(); return true;
      case 'dagger':
        g.fillStyle = 'rgba(167,139,250,.3)'; g.beginPath(); g.ellipse(-3, 0, 11, 4.5, 0, 0, TAU); g.fill();   // stínový závoj
        g.fillStyle = '#e2e8f0'; g.strokeStyle = '#475569'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(10, 0); g.lineTo(0, -2.4); g.lineTo(0, 2.4); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#a16207'; g.fillRect(-1.2, -4, 2.2, 8);
        g.fillStyle = '#3f2a14'; g.fillRect(-6.5, -1.4, 5.4, 2.8); g.fillStyle = '#7c3aed'; g.beginPath(); g.arc(-7.4, 0, 1.8, 0, TAU); g.fill(); return true;
      case 'nail':
        g.fillStyle = '#9ca3af'; g.fillRect(-6, -1.1, 11, 2.2); g.beginPath(); g.moveTo(9, 0); g.lineTo(5, -1.1); g.lineTo(5, 1.1); g.fill();
        g.fillStyle = '#4b5563'; g.fillRect(-7.5, -3, 2, 6); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-5, -1.1, 9, 0.7); return true;
      case 'plasma': {
        const pulse = 1 + Math.sin(time * 30) * 0.12;
        g.fillStyle = 'rgba(168,85,247,.25)'; g.beginPath(); g.ellipse(-6, 0, 12, 5, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(192,132,252,.55)'; g.beginPath(); g.arc(0, 0, 7 * pulse, 0, TAU); g.fill();
        g.fillStyle = '#67e8f9'; g.beginPath(); g.arc(0, 0, 4 * pulse, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(0.8, -0.8, 1.8, 0, TAU); g.fill(); return true;
      }
      case 'gryfDart':   // zlaté pero
        g.strokeStyle = '#78350f'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-9, 0); g.lineTo(8, 0); g.stroke();
        g.fillStyle = '#facc15'; g.strokeStyle = '#a16207'; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(7, 0); g.quadraticCurveTo(0, -5, -9, -3); g.lineTo(-7, 0); g.lineTo(-9, 3); g.quadraticCurveTo(0, 5, 7, 0); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(161,98,7,.6)'; for (let i = -6; i < 4; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - 2, -2.6); g.moveTo(i, 0); g.lineTo(i - 2, 2.6); g.stroke(); }
        return true;
      case 'rocket': {
        const fl = 5 + Math.sin(time * 40) * 2;
        g.fillStyle = '#fb923c'; g.beginPath(); g.moveTo(-6, -2.2); g.lineTo(-6 - fl, 0); g.lineTo(-6, 2.2); g.fill();
        g.fillStyle = '#fde047'; g.beginPath(); g.moveTo(-6, -1.2); g.lineTo(-6 - fl * 0.55, 0); g.lineTo(-6, 1.2); g.fill();
        g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(-6, -4.5); g.lineTo(-3, -2.5); g.lineTo(-3, 2.5); g.lineTo(-6, 4.5); g.closePath(); g.fill();
        g.fillStyle = '#e5e7eb'; g.strokeStyle = '#374151'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, -2.5); g.lineTo(4, -2.5); g.quadraticCurveTo(9, 0, 4, 2.5); g.lineTo(-6, 2.5); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#dc2626'; g.fillRect(-1, -2.5, 2, 5); return true;
      }
      case 'shell': case 'mortarShell': case 'flashBomb': {
        const flash = p.kind === 'flashBomb', big = p.kind === 'mortarShell', R = big ? 7.5 : 6;
        g.rotate(-p.ang + time * (big ? 4 : 8));
        g.fillStyle = flash ? '#f8fafc' : '#1f2937'; g.strokeStyle = flash ? '#94a3b8' : '#030712'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.stroke();
        if (big) { g.strokeStyle = '#78716c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke(); }
        if (flash) { g.fillStyle = '#facc15'; star(g, 0, 0, R * 0.55); }
        g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(-R * 0.35, -R * 0.35, R * 0.28, 0, TAU); g.fill();
        g.fillStyle = '#78716c'; g.fillRect(-1, -R - 3, 2, 3);   // zápalnice s jiskrou
        g.fillStyle = Math.sin(time * 50) > 0 ? '#fde047' : '#f97316'; star(g, 0, -R - 4, 2.6);
        return true;
      }
    }
    return false;
  }
  function drawProj(g, p, time) {
    // granát moždíře letí obloukem: stín na zemi, střela nad ním
    let lift = 0;
    if (p.arc && p.dist > 0) {
      const k = Math.min(1, p.trav / p.dist); lift = Math.sin(Math.PI * k) * Math.min(90, p.dist * 0.3);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(p.x, p.y + 3, 6 - lift / 30, 3 - lift / 60, 0, 0, TAU); g.fill();
    }
    const py = p.y - lift, pa = SPIN.has(p.kind) ? p.ang + time * 16 : p.ang;   // bumerangy a čepele se točí
    if (sup()?.projectileDrawers?.[p.kind]) { supProj(g, p.kind, p.x, py, pa); return; }
    if (useTDS() && window.TDS?.projectileDrawers?.[p.kind]) { TDS.projectile(g, p.kind, p.x, py, pa, performance.now()); return; }
    const kind = PROJ_ALIAS[p.kind];
    if (kind && useTDS() && window.TDS?.projectileDrawers?.[kind]) { TDS.projectile(g, kind, p.x, py, p.ang, performance.now()); return; }
    g.save(); g.translate(p.x, py); g.rotate(p.ang);
    if (newProj(g, p, time)) { g.restore(); return; }
    switch (kind || p.kind) {
      case 'arrow': case 'arrowCrit': case 'ballista':
        g.strokeStyle = p.kind === 'arrowCrit' ? '#f472b6' : '#78350f'; g.lineWidth = p.kind === 'ballista' ? 3.5 : 2;
        g.beginPath(); g.moveTo(-10, 0); g.lineTo(6, 0); g.stroke();
        g.fillStyle = '#d6d3d1'; g.beginPath(); g.moveTo(9, 0); g.lineTo(4, -3); g.lineTo(4, 3); g.fill();
        g.fillStyle = '#fef3c7'; g.fillRect(-11, -2, 3, 4); break;
      case 'spike': case 'shard': case 'icicle':
        g.fillStyle = p.kind === 'icicle' ? '#bae6fd' : '#e7e5e4'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, -2.5); g.lineTo(-4, 2.5); g.fill(); break;
      case 'blade': g.rotate(time * 18); g.fillStyle = '#e5e7eb'; star(g, 0, 0, 7); break;
      case 'flame': g.fillStyle = 'rgba(249,115,22,.9)'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.fillStyle = '#fde047'; g.beginPath(); g.arc(1, 0, 2.5, 0, TAU); g.fill(); break;
      case 'iceball': g.fillStyle = '#e0f2fe'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.stroke(); break;
      case 'barrel': g.rotate(time * 6); g.fillStyle = '#92400e'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.strokeStyle = '#451a03'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fde047'; g.beginPath(); g.arc(5, -5, 2.5, 0, TAU); g.fill(); break;
      case 'harpoonBolt': g.fillStyle = '#374151'; g.fillRect(-12, -2, 22, 4); g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(14, 0); g.lineTo(8, -5); g.lineTo(8, 5); g.fill(); break;
      case 'cannon': g.fillStyle = '#18181b'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); break;
      case 'dart': case 'dartSmall': g.fillStyle = '#e5e7eb'; g.fillRect(-7, -1.5, 12, 3); g.fillStyle = '#0e7490'; g.beginPath(); g.moveTo(-7, 0); g.lineTo(-11, -4); g.lineTo(-11, 4); g.fill(); break;
      case 'bolt': case 'boltTrue': case 'phoenixFire': {
        const c = p.kind === 'phoenixFire' ? '249,115,22' : p.kind === 'boltTrue' ? '245,208,254' : '192,132,252';
        g.fillStyle = `rgba(${c},.35)`; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
        g.fillStyle = `rgb(${c})`; g.beginPath(); g.ellipse(0, 0, 6, 3.5, 0, 0, TAU); g.fill(); break;
      }
      case 'fireball': g.fillStyle = 'rgba(249,115,22,.4)'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); g.fillStyle = '#fb923c'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.fillStyle = '#fef08a'; g.beginPath(); g.arc(1, 0, 3.5, 0, TAU); g.fill(); break;
      case 'flask': g.rotate(time * 8); g.fillStyle = '#a3e635'; g.beginPath(); g.arc(0, 2, 5, 0, TAU); g.fill(); g.fillStyle = '#e7e5e4'; g.fillRect(-1.5, -6, 3, 5); break;
      case 'scroll': g.fillStyle = '#fef3c7'; g.fillRect(-6, -4, 12, 8); g.fillStyle = '#92400e'; g.fillRect(-7, -5, 2, 10); g.fillRect(5, -5, 2, 10); break;
      default: g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
    }
    g.restore();
  }

  /* ── Efekty ────────────────────────────────────────────────── */
  // Efekty z části D (leak a missile zůstávají vlastní, celoplošné kreslí overlay)
  const TDS_FX = new Set(['boom', 'boomFire', 'boomGold', 'boomSmall', 'frost', 'frostRing', 'acid', 'ring', 'reveal', 'horn', 'rune', 'tracer', 'zap', 'beam', 'meteor',
    'splat', 'bossdie', 'sealbreak', 'upgrade', 'levelup', 'place', 'sell', 'gold', 'goldSplash', 'trap', 'shrink', 'potion', 'regrow', 'flame', 'blade']);
  function drawFx(g, f, time) {
    const k = Math.min(1, (time - f.t0) / f.dur), a = 1 - k;
    if (sup()?.fx?.(g, f, k, performance.now())) return;   // Super grafika (js/td-super-fx.js)
    if (useTDS() && window.TDS?.fx && TDS_FX.has(f.kind)) {
      const now = performance.now(), col = f.col === 'rainbow' ? '#f472b6' : f.col;
      if (f.kind === 'meteor') TDS.fx(g, 'meteor', f.x + 60, f.y, 9, k, now, { tx: f.x, ty: f.y });
      else TDS.fx(g, f.kind, f.x, f.y, f.r || (f.kind === 'tracer' ? 2 : f.kind === 'beam' ? 5 : 26), k, now, { tx: f.tx, ty: f.ty, ang: f.ang, col });
      return;
    }
    switch (f.kind) {
      case 'boom': case 'boomFire': case 'boomGold': case 'boomSmall': {
        const c = f.kind === 'boomGold' ? '250,204,21' : f.kind === 'boomFire' ? '239,68,68' : '249,115,22';
        g.fillStyle = `rgba(${c},${a * 0.55})`; g.beginPath(); g.arc(f.x, f.y, f.r * (0.4 + k * 0.7), 0, TAU); g.fill();
        g.fillStyle = `rgba(254,240,138,${a * 0.8})`; g.beginPath(); g.arc(f.x, f.y, f.r * 0.35 * (1 - k), 0, TAU); g.fill();
        g.strokeStyle = `rgba(120,113,108,${a * 0.5})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, f.r * (0.6 + k * 0.6), 0, TAU); g.stroke();
        break;
      }
      case 'frost': case 'frostRing':
        g.strokeStyle = `rgba(186,230,253,${a * 0.9})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, f.r * (f.kind === 'frostRing' ? 0.3 + k * 0.7 : 0.5 + k * 0.5), 0, TAU); g.stroke();
        g.fillStyle = `rgba(224,242,254,${a * 0.18})`; g.fill(); break;
      case 'acid': g.fillStyle = `rgba(163,230,53,${a * 0.5})`; g.beginPath(); g.arc(f.x, f.y, f.r * (0.5 + k * 0.5), 0, TAU); g.fill(); break;
      case 'ring': case 'reveal': case 'horn': case 'rune': {
        const c = f.kind === 'reveal' ? '255,255,255' : f.kind === 'horn' ? '250,204,21' : f.kind === 'rune' ? '196,181,253' : '249,115,22';
        g.strokeStyle = `rgba(${c},${a * 0.6})`; g.lineWidth = f.kind === 'ring' ? 4 : 2.5;
        if (f.kind === 'reveal') g.setLineDash([6, 6]);
        g.beginPath(); g.arc(f.x, f.y, f.r * (f.kind === 'ring' ? 1 : 0.3 + k * 0.7), 0, TAU); g.stroke(); g.setLineDash([]); break;
      }
      case 'tracer': g.strokeStyle = f.col || `rgba(254,240,138,${a})`; g.globalAlpha = a; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.tx, f.ty); g.stroke(); g.globalAlpha = 1; break;
      case 'beam': g.strokeStyle = f.col; g.globalAlpha = 0.85; g.lineWidth = 5; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.tx, f.ty); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1; break;
      case 'zap': {
        g.strokeStyle = f.col || '#c4b5fd'; g.globalAlpha = a; g.lineWidth = 2.2; g.beginPath(); g.moveTo(f.x, f.y);
        const n = 5; for (let i = 1; i < n; i++) { const q = i / n; g.lineTo(f.x + (f.tx - f.x) * q + (Math.random() - 0.5) * 10, f.y + (f.ty - f.y) * q + (Math.random() - 0.5) * 10); }
        g.lineTo(f.tx, f.ty); g.stroke(); g.globalAlpha = 1; break;
      }
      case 'missile': {
        const x = f.x + (f.tx - f.x) * k, y = f.y + (f.ty - f.y) * k;
        g.strokeStyle = `rgba(255,255,255,${a * 0.6})`; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(x, y); g.stroke();
        g.fillStyle = '#ef4444'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); break;
      }
      case 'meteor': { const y = f.y - 200 * (1 - k); g.fillStyle = `rgba(249,115,22,${0.8})`; g.beginPath(); g.arc(f.x + (1 - k) * 60, y, 9, 0, TAU); g.fill(); g.strokeStyle = 'rgba(254,215,170,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(f.x + (1 - k) * 60, y); g.lineTo(f.x + (1 - k) * 60 + 30, y - 60); g.stroke(); break; }
      case 'splat': case 'bossdie': {
        const n = f.kind === 'bossdie' ? 14 : 6;
        g.fillStyle = f.col === 'rainbow' ? `hsla(${(f.x * 7) % 360},80%,60%,${a})` : hexA(f.col, a);
        for (let i = 0; i < n; i++) { const an = i / n * TAU + f.x, d = f.r * (0.5 + k * 1.6); g.beginPath(); g.arc(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, (f.kind === 'bossdie' ? 5 : 2.5) * a + 1, 0, TAU); g.fill(); }
        break;
      }
      case 'sealbreak': g.fillStyle = `rgba(237,233,254,${a})`; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, d = (f.r + 8) * (1 + k); star(g, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 4); } break;
      case 'upgrade': case 'levelup': g.fillStyle = `rgba(250,204,21,${a})`; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + k * 2, d = 10 + k * 26; star(g, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d - k * 10, 4); } break;
      case 'place': g.strokeStyle = `rgba(214,211,209,${a})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, f.r * (1 + k), 0, TAU); g.stroke(); break;
      case 'sell': case 'gold': g.fillStyle = `rgba(250,204,21,${a})`; for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, d = k * 30; g.beginPath(); g.arc(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d - k * 14, 3.5, 0, TAU); g.fill(); } break;
      case 'goldSplash': g.fillStyle = `rgba(250,204,21,${a * 0.4})`; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fill(); break;
      case 'blade': g.save(); g.translate(f.x, f.y); g.rotate(k * 12); g.fillStyle = `rgba(229,231,235,${a})`; star(g, 0, 0, 9); g.restore(); break;
      case 'trap': g.strokeStyle = `rgba(55,65,81,${a})`; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, f.r + 4, 0, TAU); g.stroke(); break;
      case 'shrink': g.fillStyle = `rgba(244,114,182,${a})`; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, d = f.r * (1 - k); star(g, f.x + Math.cos(an) * d, f.y + Math.sin(an) * d, 4); } break;
      case 'potion': { const x = f.x + (f.tx - f.x) * k, y = f.y + (f.ty - f.y) * k - Math.sin(k * Math.PI) * 30; g.fillStyle = '#f472b6'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); break; }
      case 'drop': g.fillStyle = '#1c1917'; g.beginPath(); g.arc(f.x, f.y - 40 * (1 - k), 3 + 3 * (1 - k), 0, TAU); g.fill(); break;   // puma padající z gryfa
      case 'regrow': g.strokeStyle = `rgba(34,197,94,${a})`; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, f.r + 8 * k, 0, TAU); g.stroke(); break;
      case 'flame': { g.save(); g.translate(f.x, f.y); g.rotate(f.ang); const lg = g.createLinearGradient(0, 0, f.r, 0); lg.addColorStop(0, 'rgba(254,240,138,.8)'); lg.addColorStop(1, 'rgba(249,115,22,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, f.r, -0.35, 0.35); g.closePath(); g.fill(); g.restore(); break; }
      case 'leak': g.fillStyle = `rgba(239,68,68,${a * 0.6})`; g.beginPath(); g.arc(f.x, f.y, 30 * (1 + k), 0, TAU); g.fill(); break;
      case 'bossin': case 'carpet': case 'blizzard': break;   // celoplošné efekty kreslí overlay()
    }
  }
  function hexA(hex, a) { if (!hex || hex[0] !== '#') return `rgba(255,255,255,${a})`; const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }

  function drawZone(g, z, time) {
    const left = Math.min(1, (z.until - G.time) / 1);
    if (sup()?.zone) { sup().zone(g, z.kind, z.x, z.y, z.r, performance.now(), Math.max(0.2, left)); return; }
    if (useTDS() && window.TDS?.zone) { TDS.zone(g, z.kind, z.x, z.y, z.r, performance.now(), Math.max(0.2, left)); return; }
    g.save(); g.globalAlpha = Math.max(0.2, left);
    if (z.kind === 'fire') { for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + time, d = z.r * 0.55; g.fillStyle = i % 2 ? 'rgba(249,115,22,.75)' : 'rgba(253,224,71,.75)'; g.beginPath(); g.ellipse(z.x + Math.cos(an) * d, z.y + Math.sin(an) * d * 0.6, 6, 10 + Math.sin(time * 12 + i) * 3, 0, 0, TAU); g.fill(); } }
    else if (z.kind === 'acid') { g.fillStyle = 'rgba(132,204,22,.45)'; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * 0.7, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(217,249,157,.7)'; g.beginPath(); g.arc(z.x + Math.sin(time * 3) * 8, z.y, 3, 0, TAU); g.fill(); }
    else if (z.kind === 'storm') { g.strokeStyle = 'rgba(167,139,250,.5)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(z.x, z.y, z.r * (0.4 + i * 0.25), time * (1 + i) , time * (1 + i) + 2); g.stroke(); } g.fillStyle = 'rgba(139,92,246,.12)'; g.beginPath(); g.arc(z.x, z.y, z.r, 0, TAU); g.fill(); }
    g.restore();
  }
  function drawAlly(g, a) {
    if (sup()?.ally) { sup().ally(g, a.big, a.x, a.y, a.ang || 0, performance.now()); return; }
    if (useTDS() && window.TDS?.ally) { TDS.ally(g, a.big, a.x, a.y, a.ang || 0, performance.now()); return; }
    g.save(); g.translate(a.x, a.y);
    g.fillStyle = a.big ? '#e7e5e4' : '#f5f5f4';
    if (a.big) { g.beginPath(); g.moveTo(-14, 0); g.lineTo(0, -8); g.lineTo(14, 0); g.lineTo(0, 8); g.closePath(); g.fill(); g.fillStyle = '#16a34a'; g.beginPath(); g.arc(0, -2, 3, 0, TAU); g.fill(); }
    else { g.beginPath(); g.arc(0, -4, 4, 0, TAU); g.fill(); g.fillRect(-1.5, 0, 3, 7); g.fillStyle = '#16a34a'; g.fillRect(-2, -5, 1.5, 1.5); g.fillRect(0.5, -5, 1.5, 1.5); }
    g.restore();
  }

  // Celoplošné efekty (vánice, nálet, příchod bosse)
  function overlay(g, time) {
    for (const f of G.fx) {
      const k = Math.min(1, (time - f.t0) / f.dur), a = 1 - k;
      if (f.kind === 'blizzard') { g.fillStyle = `rgba(224,242,254,${a * 0.35})`; g.fillRect(0, 0, TW, TH); }
      if (f.kind === 'carpet') { g.fillStyle = `rgba(249,115,22,${a * 0.18})`; g.fillRect(0, 0, TW, TH); }
      if (f.kind === 'bossin') { g.strokeStyle = `rgba(167,139,250,${a * 0.85})`; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, 30 + k * 110, 0, TAU); g.stroke(); }   // příchod krále: jen kruh na místě, ne celá obrazovka
    }
    if (G.revealUntil > time) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(0, 0, TW, TH); }
    if (G.slowmo) { g.fillStyle = 'rgba(30,27,75,.18)'; g.fillRect(0, 0, TW, TH); }
  }

  // Šipky po cestě, kudy půjde příští vlna (mapy se střídavými cestami)
  function laneArrows(g, p, ts) {
    g.save(); g.lineCap = g.lineJoin = 'round';
    for (let d = 30 + (ts * 0.04) % 60; d < p.len - 60; d += 60) {
      const q = posAt(p, d); g.save(); g.translate(q.x, q.y); g.rotate(q.ang);
      g.beginPath(); g.moveTo(-5, -9); g.lineTo(5, 0); g.lineTo(-5, 9);
      g.strokeStyle = 'rgba(60,30,0,.55)'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#fde047'; g.lineWidth = 4; g.stroke(); g.restore();
    }
    g.restore();
  }

  /* ── Hlavní vykreslení ─────────────────────────────────────── */
  function render(g, view) {
    const time = G.time;
    g.drawImage(background(G.map, G.paths), 0, 0);
    if (G.map.path_mode === 'alternate' && !G.waveActive && !G.over) laneArrows(g, G.paths[lanePath(0, G.wave + 1)], performance.now());
    // odstraněné překážky
    const nova = useTDS();
    const S = sup();
    const clear = (g, o) => { if (S?.clearedObstacle) { S.clearedObstacle(g, o); return; } g.fillStyle = nova ? '#5ec447' : '#4a8a3d'; rrect(g, o.x - 5, o.y - 5, o.width + 10, o.height + 10, 20); g.fill(); };
    (G.map.obstacles || []).forEach(o => { 
      const own = artOf(G.map).obstacles?.[o.name]; if (own) { if (!o.removed) obstacleArt(g, o, own); else if (o.helper) helperArt(g, o); return; }   // vlastní kresba, pod ní je holé pozadí
      if (o.removed) themeOf(G.map) ? clearedThemed(g, o, q => clear(q, o)) : clear(g, o); if (o.removed && o.helper) helperArt(g, o); });
    const mapH = () => liveH?.map === G.map && liveH.H.phase === G.map.phase ? liveH.H : (liveH = { map: G.map, H: artHelper(G.map, G.paths) }).H, ownWater = artOf(G.map).water;
    if (ownWater) (G.map.water_zones || []).forEach(z => {
      if (!waterFrozenAt(z.x + z.width / 2, z.y + z.height / 2)) return safeArt(g, () => ownWater(g, mapH(), z, performance.now() / 1000));
      if (S?.frozenWater) S.frozenWater(g, z); else if (nova) TDS.frozenWater(g, z); else { g.fillStyle = 'rgba(224,242,254,.75)'; rrect(g, z.x, z.y, z.width, z.height, 22); g.fill(); }
    });
    else if (S?.water) (G.map.water_zones || []).forEach(z => waterFrozenAt(z.x + z.width / 2, z.y + z.height / 2) ? S.frozenWater(g, z) : S.water(g, z, performance.now()));
    else if (nova) (G.map.water_zones || []).forEach(z => waterFrozenAt(z.x + z.width / 2, z.y + z.height / 2) ? TDS.frozenWater(g, z) : TDS.water(g, z, performance.now()));
    else
    // voda se třpytí
    (G.map.water_zones || []).forEach(z => {
      g.strokeStyle = 'rgba(219,234,254,.35)'; g.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { const yy = z.y + 20 + i * (z.height - 40) / 4, xx = z.x + 20 + ((time * 14 + i * 37) % (z.width - 50)); g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 8, yy - 3, xx + 16, yy); g.stroke(); }
      if (waterFrozenAt(z.x + z.width / 2, z.y + z.height / 2)) { g.fillStyle = 'rgba(224,242,254,.35)'; rrect(g, z.x, z.y, z.width, z.height, 22); g.fill(); }
    });
    const live = artOf(G.map).live; if (live) safeArt(g, () => live(g, mapH(), performance.now() / 1000));
    phaseAhead(g, performance.now());
    G.zones.forEach(z => drawZone(g, z, time));
    if (typeof XR !== 'undefined') XR2.ground(g, performance.now()), XR3.ground(g, performance.now(), view), XR4.ground(g, performance.now(), view), XR5.ground(g, performance.now(), { sel: view?.sel, detail: useTDS() && !hasSup('morska_vila') && !!window.TDS?.drawers?.morska_vila }), XRH.ground(g, performance.now()), XR.ground(g, performance.now(), view);   // pasti, terč moždíře, tornáda (td-xtowers.js)
    // dosah vybrané věže (výběr může být i boss nebo překážka — ty nemají dosah)
    const pick = view.sel, sel = pick && (pick.hero || pick.st) ? pick : null;
    if (pick?.obst) { const o = pick.obst; g.strokeStyle = '#facc15'; g.lineWidth = 2.5; g.setLineDash([6, 4]); rrect(g, o.x - 4, o.y - 4, o.width + 8, o.height + 8, 18); g.stroke(); g.setLineDash([]); }
    if (sel) {
      const r = sel.hero ? sel.st.range : effRange(sel);
      if (r < 1900) { g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(sel.x, sel.y, r, 0, TAU); g.fill(); g.stroke(); }
    }
    G.allies.forEach(a => drawAlly(g, a));
    // slizáci (bossové navrch)
    const list = G.enemies.slice().sort((a, b) => (a.def.boss - b.def.boss) || (a.y - b.y));
    for (const e of list) if (!e.held) drawEnemy(g, e, time);
    if (pick?.boss && !pick.boss.dead) { const e = pick.boss; g.strokeStyle = '#facc15'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.beginPath(); g.arc(e.x, e.y, e.def.r + 8, 0, TAU); g.stroke(); g.setLineDash([]); }
    // věže a hrdina (podle y, ať se překrývají přirozeně)
    const tw = [...G.towers, ...allHeroes()].sort((a, b) => a.y - b.y);
    for (const t of tw) t.hero ? drawHero(g, t, time) : drawTower(g, t, time, t === sel);
    if (sel) { g.strokeStyle = '#facc15'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.arc(sel.x, sel.y, sel.r + 4, 0, TAU); g.stroke(); g.setLineDash([]); }
    if (typeof XR !== 'undefined') XR.air(g, performance.now()), XR2.air(g, performance.now()), XR3.air(g, performance.now()), XR4.air(g, performance.now(), useTDS() && !hasSup('draci_letec')), XR5.air(g, performance.now()), XRH.air(g, performance.now(), (q, e) => drawEnemy(q, e, time));   // střílny inženýra, gryf
    for (const p of G.projs) drawProj(g, p, time);
    for (const f of G.fx) drawFx(g, f, time);
    // plovoucí čísla (zlato)
    g.textAlign = 'center'; g.font = 'bold 13px Geist, sans-serif';
    for (const f of G.floats) { const k = (time - f.t0) / 1.2; g.globalAlpha = 1 - k; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillText(f.txt, f.x + 1, f.y - k * 24 + 1); g.fillStyle = f.col; g.fillText(f.txt, f.x, f.y - k * 24); }
    g.globalAlpha = 1;
    // náhled stavby
    const gh = view.ghost;
    if (gh) {
      const def = TDEF[gh.type] || HDEF[gh.type];
      const range = TDEF[gh.type] ? def.base.range_px : def.base.range_px;
      g.fillStyle = gh.bad ? 'rgba(239,68,68,.16)' : 'rgba(255,255,255,.14)'; g.strokeStyle = gh.bad ? 'rgba(239,68,68,.7)' : 'rgba(255,255,255,.6)';
      if (range < 1900) { g.beginPath(); g.arc(gh.x, gh.y, range, 0, TAU); g.fill(); g.stroke(); }
      g.globalAlpha = 0.75;
      const fake = TDEF[gh.type] ? { type: gh.type, x: gh.x, y: gh.y, r: def.base.radius_px, up: [0, 0, 0], ang: -Math.PI / 2, st: {}, fx: {} } : { hero: true, id: gh.type, x: gh.x, y: gh.y, r: def.base.radius_px, level: 1, ang: -Math.PI / 2 };
      fake.hero ? drawHero(g, fake, time) : drawTower(g, fake, time);
      g.globalAlpha = 1;
      if (gh.bad) { g.fillStyle = '#fecaca'; g.font = 'bold 12px Geist, sans-serif'; g.fillText(gh.bad, gh.x, gh.y - def.base.radius_px - 10); }
    }
    S?.ambient?.(g, performance.now(), G.map.theme === 'winter');
    weather(g, performance.now());   // stíny mraků, motýli (Super)
    overlay(g, time);
  }

  // Malý náhled mapy pro výběr na úvodní obrazovce
  function mapPreview(map, w, h) {
    if (!map.allWater) applyPhase(map = { ...map }, 0);
    const paths = map.paths.map(p => { const segs = []; let len = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b.x - a.x, b.y - a.y); segs.push({ a, b, l, from: len, ang: Math.atan2(b.y - a.y, b.x - a.x) }); len += l; } return { pts: p, segs, len }; });
    const bg = background(map, paths), c = off(w, h);
    c.getContext('2d').drawImage(bg, 0, 0, w, h);
    return c;
  }

  // Prohlížeč může při nedostatku grafické paměti zahodit obsah canvasů (i předkreslených).
  // Pak se všechny předkreslené obrázky smažou a vykreslí znovu.
  function clearCaches() {
    bgCache.clear(); themeCache.clear(); spriteCache.clear(); supCache.clear(); window.TDSS?.clearCacheMap?.(); window.TDSS?.clearCacheSlimes?.(); window.TDSS?.clearCacheHeroes?.();
    if (window.TDS) { TDS.clearCacheA?.(); TDS.clearCacheD?.(); TDS.cache = {}; TDS._iconCache = {}; }
  }
  function cachesLost() {
    const mo = bgMap(G.map);
    const bg = sup()?.background ? sup().background(mo) : useTDS() ? TDS.background(mo) : bgCache.get(bgId(G.map));
    try { return !!bg?.getContext('2d').isContextLost?.(); } catch (_) { return false; }
  }
  return { slizosav, glaive, hero: drawHero, render, mapPreview, slimeSprite, clearCaches, cachesLost, towerIcon, heroIcon, towerPreview, hasSup, supTowerIcon, gfx };
})();
