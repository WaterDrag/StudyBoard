/* td-super-heroes-2.js — Super grafika (td_gfx '2'): Šermířka Johana, Sokolnice Běla, Obr Matouš a jejich doplňky.
 * Kresby jsou pro poloměr 20, předek = +x, vzhled roste po úrovních 1 / 5 / 10 / 15 / 20 (jako td-super-heroes.js, odkud jsou pomůcky).
 * TDSS.hrdinove2Extra(ctx, kind, x, y, ang, ts, s): sokol, orel, mece, sek, uder (volá XRH v td-heroes-2.js). */
(function () {
  'use strict';
  const TDS = window.TDSS, K = TDS && TDS.heroKit;
  if (!K) return;
  const { OUT, PI, TAU, SKIN, shade, circlePath, ellipsePath, polyPath, paint, fillA, strokeA, strokeOutlined, gloss, glow, starPath, gem, softShadow, tierOf, arm, cape, torso, roundRect } = K;

  function sword(ctx, len, w, blade, guard, fire) {   // od rukojeti doprava
    if (fire) { ellipsePath(ctx, len * 0.55, 0, len * 0.62, w * 1.7, 0); fillA(ctx, fire, 0.35); }
    polyPath(ctx, [[1, -w / 2], [len - 4, -w / 2], [len, 0], [len - 4, w / 2], [1, w / 2]]); paint(ctx, blade, 1.3);
    polyPath(ctx, [[1, -w / 2 + 0.5], [len - 4, -w / 2 + 0.5], [len - 1, 0], [1, 0]]); fillA(ctx, '#fff', 0.55);
    ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len - 4, 0); strokeA(ctx, '#334155', 0.6, 0.5);
    roundRect(ctx, -5, -1.1, 5, 2.2, 0.8); paint(ctx, '#4a2c17', 0.9);
    roundRect(ctx, -0.6, -w * 1.15, 2, w * 2.3, 0.9); paint(ctx, guard, 1);
    circlePath(ctx, -5.6, 0, 1.3); paint(ctx, guard, 0.8);
  }

  /* ---------- Johana: dva meče, rudý kabátec, černý cop ---------- */
  function johana(ctx, lvl, s) {
    const t = tierOf(lvl), cloth = t >= 4 ? '#1f1030' : '#be123c', trim = t >= 2 ? '#f5c518' : '#fda4af', blade = t >= 4 ? '#fde68a' : t >= 3 ? '#a5e8fb' : '#dbe4ee';
    softShadow(ctx, 0, 0, 10, 11);
    if (t >= 1) cape(ctx, t >= 4 ? '#9f1239' : '#4c0519', t >= 3 ? '#f5c518' : null, 13 + t * 1.6, 8.5, t >= 4 ? '#f5c518' : null);
    for (const sd of [-1, 1]) {
      const open = s.casting ? 0.95 : 0.3;
      ctx.save(); ctx.translate(7, sd * 7.2); ctx.rotate(-sd * open * (s.casting ? -1 : 1)); sword(ctx, 17 + t * 1.3, 3.4, blade, trim, t >= 3 ? (t >= 4 ? '#fbbf24' : '#38bdf8') : null); ctx.restore();
      arm(ctx, -0.5, sd * 6, 5.5, sd * 7.2, cloth, 3);
      if (t >= 2) { ctx.beginPath(); ctx.moveTo(2, sd * 6.5); ctx.lineTo(4, sd * 6.9); strokeOutlined(ctx, 3, '#cbd5e1'); }
    }
    torso(ctx, cloth, trim, 6.2, 8);
    ctx.beginPath(); ctx.moveTo(3.2, -5); ctx.lineTo(-4.5, 5.5); strokeOutlined(ctx, 1.4, '#4a2c17');
    if (t >= 2) for (const sd of [-1, 1]) { ellipsePath(ctx, -1, sd * 6.8, 3.3, 2.5); paint(ctx, t >= 4 ? '#f5c518' : '#cbd5e1', 1.2); gloss(ctx, -1.9, sd * 6.8 - 0.8, 1.4, 0.7, 0, 0.7); }
    // cop, hlava, vlasy, čelenka
    for (let i = 0; i < 4; i++) { ellipsePath(ctx, -6.2 - i * 2.9, Math.sin(i * 1.1) * 1.6, 2.3 - i * 0.25, 1.9 - i * 0.28, 0); paint(ctx, i % 2 ? '#2b2230' : '#17121c', 1); }
    circlePath(ctx, -16.5, 0.2, 1.3); paint(ctx, trim, 0.8);
    circlePath(ctx, 0.8, 0, 4.7); paint(ctx, SKIN, 1.4);
    for (const sd of [-1, 1]) { circlePath(ctx, 4, sd * 1.7, 0.75); ctx.fillStyle = OUT; ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, 5.1, 0.85, TAU - 0.85); ctx.quadraticCurveTo(1.2, 0, 3.4, 3.8); ctx.closePath(); paint(ctx, '#17121c', 1.4);
    for (const q of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(1, q * 4); ctx.quadraticCurveTo(-2, q * 5, -4.6, q * 2); strokeA(ctx, '#6b5b7a', 0.7, 0.7); }
    ctx.beginPath(); ctx.arc(0, 0, 5, -0.95, 0.95); strokeOutlined(ctx, 1.3, t >= 3 ? '#f5c518' : '#ef4444');
    if (t >= 3) gem(ctx, 5, 0, 1.6, '#ef4444');
    gloss(ctx, -1.8, -2.4, 1.8, 0.9, -0.5, 0.35);
  }

  /* ---------- Běla: sokolnická rukavice, čapka s pery, brašna ---------- */
  function bela(ctx, lvl, s) {
    const t = tierOf(lvl), coat = t >= 4 ? '#1e3a8a' : '#a8571a', cap = t >= 4 ? '#1d4ed8' : '#2f7a3d', glove = t >= 2 ? '#e0a81c' : '#7a4a26';
    softShadow(ctx, 0, 0, 10, 11);
    cape(ctx, t >= 4 ? '#172554' : '#245c32', t >= 2 ? '#f5c518' : null, 12 + t, 9, t >= 4 ? '#f5c518' : null);
    if (t >= 3) for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {   // ramena z per
      ctx.save(); ctx.translate(-2 - i * 1.6, sd * (7.6 + i * 0.7)); ctx.rotate(PI - sd * (0.35 + i * 0.22)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -2, 8, 0); ctx.quadraticCurveTo(4, 2, 0, 0); paint(ctx, i % 2 ? '#fff7ed' : '#b45309', 0.9); ctx.restore();
    }
    ctx.save(); ctx.translate(-4.5, -6.5); ctx.rotate(-0.35); roundRect(ctx, -4, -3, 7.5, 6, 1.6); paint(ctx, '#7a4a26', 1.3); roundRect(ctx, -4, -3, 7.5, 2.6, 1.2); paint(ctx, '#96602f', 0.9); circlePath(ctx, 0, -0.5, 0.8); paint(ctx, '#f5c518', 0.6); ctx.restore();   // brašna
    // pravá ruka s rukavicí vztyčená dopředu, levá s píšťalkou
    const gx = s.casting ? 14 : 11;
    ctx.beginPath(); ctx.moveTo(-0.5, 6); ctx.lineTo(gx - 4, 6.2); strokeOutlined(ctx, 3.2, coat);
    ctx.beginPath(); ctx.moveTo(gx - 5, 6.2); ctx.lineTo(gx, 5.8); strokeOutlined(ctx, 5, glove);
    ctx.beginPath(); ctx.moveTo(gx - 5.5, 3.8); ctx.lineTo(gx - 5.2, 8.6); strokeA(ctx, '#fff3c4', 1.2, 0.9);
    circlePath(ctx, gx + 1.6, 5.7, 2.5); paint(ctx, shade(glove, 0.12), 1.2); gloss(ctx, gx + 0.8, 4.8, 1, 0.6, 0, 0.5);
    if (s.casting) { glow(ctx, gx + 2, 5.7, 8, '#fde68a', 1); }
    arm(ctx, -0.5, -6, 5.2, -3.6, coat, 3); roundRect(ctx, 4.6, -4.4, 3.6, 1.6, 0.7); paint(ctx, '#e5e7eb', 0.7);
    torso(ctx, coat, t >= 2 ? '#f5c518' : '#5b3416', 6.3, 8.2);
    ctx.beginPath(); ctx.moveTo(3.4, -5.4); ctx.lineTo(-4.5, 5.5); strokeOutlined(ctx, 1.3, '#4a2c17');
    // vlasy, hlava, čapka
    ctx.beginPath(); ctx.moveTo(0, -4.6); ctx.quadraticCurveTo(-9, -6, -11.5, -1); ctx.quadraticCurveTo(-9, 6, 0, 4.6); ctx.closePath(); paint(ctx, '#b4451a', 1.4);
    for (const q of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(-3, q * 2.6); ctx.quadraticCurveTo(-7, q * 3.2, -10, q * 1.4 - 0.5); strokeA(ctx, '#7c2d12', 0.7, 0.7); }
    circlePath(ctx, 0.9, 0, 4.6); paint(ctx, SKIN, 1.4);
    for (const sd of [-1, 1]) { circlePath(ctx, 4.1, sd * 1.7, 0.75); ctx.fillStyle = OUT; ctx.fill(); }
    ellipsePath(ctx, -0.9, 0, 5, 5.3); paint(ctx, cap, 1.5); ellipsePath(ctx, 0.6, 1.8, 3, 2.6); fillA(ctx, '#000', 0.12);
    ctx.beginPath(); ctx.arc(-0.9, 0, 5, -1, 1); strokeOutlined(ctx, 1.2, t >= 2 ? '#f5c518' : '#5b3416');
    for (let i = 0; i <= Math.min(2, t); i++) { ctx.save(); ctx.translate(0, -3); ctx.rotate(-2.55 - i * 0.28); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(5, -2.3, 11 - i, 0); ctx.quadraticCurveTo(5, 2.3, 0, 0); paint(ctx, ['#fff7ed', '#f59e0b', '#ef4444'][i], 0.9); ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(9 - i, 0); strokeA(ctx, OUT, 0.5, 0.45); ctx.restore(); }
    gloss(ctx, -2.8, -2, 1.8, 0.9, -0.5, 0.4);
  }

  /* ---------- Matouš: obrovské pěsti, zelená halena, rezavé vousy ---------- */
  function matous(ctx, lvl, s) {
    const t = tierOf(lvl), shirt = t >= 4 ? '#14532d' : '#5d8a1f', fur = t >= 4 ? '#8a5a2b' : '#6b5a48', skin = '#e3ae82';
    softShadow(ctx, 0, 0, 12.5, 15);
    // kožešina přes ramena
    ctx.beginPath(); for (let i = 0; i <= 22; i++) { const a = PI * 0.42 + i / 22 * PI * 1.16, r = (i % 2 ? 15.5 : 13.2) + t * 0.5; const x = Math.cos(a) * r * 0.98 + 1, y = Math.sin(a) * r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); paint(ctx, fur, 1.7);
    ctx.beginPath(); ctx.arc(1, 0, 11, PI * 0.6, PI * 1.4); strokeA(ctx, '#fff', 1.4, 0.18);
    for (const sd of [-1, 1]) {
      const fx = s.casting ? 15 : 12.5, fy = sd * (s.casting ? 5.2 : 10.5);
      ctx.beginPath(); ctx.moveTo(-1, sd * 10.5); ctx.quadraticCurveTo(6, sd * 14, fx, fy); strokeOutlined(ctx, 6.8, skin);
      ctx.beginPath(); ctx.moveTo(0, sd * 9.3); ctx.quadraticCurveTo(6, sd * 12, fx - 2, fy - sd * 1.5); strokeA(ctx, '#fff', 1.3, 0.25);
      if (t >= 1) { ctx.beginPath(); ctx.moveTo(5.4, sd * 8.6); ctx.lineTo(6.6, sd * 15); strokeOutlined(ctx, 3.4, t >= 3 ? '#f5c518' : '#8d99a8'); circlePath(ctx, 6, sd * 11.8, 0.9); paint(ctx, t >= 3 ? '#ef4444' : '#e2e8f0', 0.6); }
      roundRect(ctx, fx - 4.3, fy - 4.9, 9.2, 9.8, 3.6); paint(ctx, t >= 2 ? (t >= 4 ? '#eab308' : '#94a3b8') : skin, 1.7);   // pěst
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(fx + 1.4, fy + i * 2.3); ctx.lineTo(fx + 4.5, fy + i * 2.3); strokeA(ctx, OUT, 0.9, 0.6); }
      if (t >= 2) for (let i = 0; i < 4; i++) { const y = fy - 3.5 + i * 2.33; polyPath(ctx, [[fx + 4.6, y - 1], [fx + 7.2, y], [fx + 4.6, y + 1]]); paint(ctx, t >= 4 ? '#fff7c2' : '#e2e8f0', 0.7); }
      gloss(ctx, fx - 1.4, fy - 2.8, 2, 1, -0.3, 0.45);
    }
    ellipsePath(ctx, -1.5, 0, 8.3, 12.2); paint(ctx, shirt, 2);
    ctx.save(); ellipsePath(ctx, -1.5, 0, 8.3, 12.2); ctx.clip(); ellipsePath(ctx, 1, 6, 9, 8); fillA(ctx, '#000', 0.16); ctx.restore();
    ctx.beginPath(); ctx.moveTo(4.6, -8); ctx.lineTo(-6.5, 8.5); strokeOutlined(ctx, 2.2, '#5b3416'); circlePath(ctx, -0.8, 0.2, 1.8); paint(ctx, '#f5c518', 0.9);
    if (t >= 2) for (const sd of [-1, 1]) { ellipsePath(ctx, -2, sd * 10.2, 4.3, 3.6); paint(ctx, t >= 4 ? '#f5c518' : '#7d8a99', 1.5); polyPath(ctx, [[-3.5, sd * 12.8], [-2, sd * 17], [-0.5, sd * 12.8]]); paint(ctx, '#f1f5f9', 1); gloss(ctx, -3, sd * 10.2 - 1, 1.8, 0.9, 0, 0.55); }
    // hlava s vousy a vlasy
    circlePath(ctx, 2, 0, 5.4); paint(ctx, skin, 1.5);
    ctx.beginPath(); ctx.moveTo(2.5, -5.4); ctx.quadraticCurveTo(9.5, -5.5, 10.5, -1.5); ctx.lineTo(11.6, 0); ctx.lineTo(10.5, 1.5); ctx.quadraticCurveTo(9.5, 5.5, 2.5, 5.4); ctx.quadraticCurveTo(5.5, 0, 2.5, -5.4); paint(ctx, '#b4451a', 1.4);
    for (const q of [-3, -1, 1, 3]) { ctx.beginPath(); ctx.moveTo(5.5, q); ctx.lineTo(9.4, q * 0.7); strokeA(ctx, '#7c2d12', 0.7, 0.75); }
    for (const sd of [-1, 1]) { circlePath(ctx, 4, sd * 2.3, 0.85); ctx.fillStyle = OUT; ctx.fill(); }
    ctx.beginPath(); ctx.arc(1, 0, 5.3, 1.05, TAU - 1.05); ctx.closePath(); paint(ctx, '#8f3513', 1.4);
    if (t >= 3) { ctx.beginPath(); ctx.arc(1, 0, 5.2, -1.15, 1.15); strokeOutlined(ctx, 1.6, '#f5c518'); gem(ctx, 6.2, 0, 1.7, t >= 4 ? '#22c55e' : '#ef4444'); }
    gloss(ctx, -1, -2.2, 1.9, 1, -0.4, 0.3);
  }
  TDS.heroDrawers.sermirka_johana = johana;
  TDS.heroDrawers.sokolnice_bela = bela;
  TDS.heroDrawers.obr_matous = matous;

  /* ---------- Doplňky ---------- */
  function bird(ctx, ang, ts, ph, k, c, crown) {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(10 * k, 19 * k, 10 * k, 6 * k, 0, 0, TAU); ctx.fill();
    const f = 0.84 + Math.sin(ts / (60 + k * 45) + ph) * 0.22; ctx.rotate(ang); ctx.scale(k, k);
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.scale(1, sd * f);
      for (let i = 4; i >= 0; i--) { ctx.save(); ctx.translate(2 - i * 2.1, 8); ctx.rotate(1.25 + i * 0.2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(7, -2.4, 14.5 - i * 1.5, 0); ctx.quadraticCurveTo(7, 2.4, 0, 0); paint(ctx, i % 2 ? c[0] : shade(c[0], 0.16), 1); ctx.restore(); }   // letky
      ctx.beginPath(); ctx.moveTo(6, 1); ctx.quadraticCurveTo(8.5, 8, 4, 14); ctx.quadraticCurveTo(-2, 13, -7, 9); ctx.quadraticCurveTo(-6, 4, -5, 1); ctx.closePath(); paint(ctx, c[1], 1.2);
      ctx.beginPath(); ctx.moveTo(5, 4); ctx.quadraticCurveTo(5, 9, 2, 12); strokeA(ctx, '#fff', 1, 0.35);
      ctx.restore();
    }
    for (const q of [-1, 0, 1]) { ctx.save(); ctx.translate(-5, q * 1.4); ctx.rotate(PI + q * -0.24); ctx.beginPath(); ctx.moveTo(0, -1.4); ctx.lineTo(10, -2); ctx.lineTo(11, 0); ctx.lineTo(10, 2); ctx.lineTo(0, 1.4); ctx.closePath(); paint(ctx, q ? c[0] : c[2], 1); ctx.restore(); }
    ellipsePath(ctx, 0, 0, 9, 4.1); paint(ctx, c[1], 1.3);
    for (let i = 0; i < 4; i++) { circlePath(ctx, -4 + i * 2.5, i % 2 ? 1 : -1, 0.7); fillA(ctx, c[0], 0.7); }
    circlePath(ctx, 8.2, 0, 3.5); paint(ctx, c[2], 1.1);
    polyPath(ctx, [[15, 0], [10.8, -1.9], [10.8, 1.9]]); paint(ctx, '#f59e0b', 0.9);
    for (const sd of [-1, 1]) { circlePath(ctx, 9.3, sd * 1.7, 0.7); ctx.fillStyle = OUT; ctx.fill(); }
    if (crown) { for (const q of [-1, 0, 1]) { polyPath(ctx, [[6.4, q * 1.8 - 1], [3.4, q * 2.1], [6.4, q * 1.8 + 1]]); paint(ctx, '#f5c518', 0.7); } }
    gloss(ctx, 0, -1.8, 4, 0.9, 0, 0.35);
  }
  const X = {
    sokol(ctx, ang, ts, s) { bird(ctx, ang, ts, s.i || 0, 0.92, s.swarm ? ['#57534e', '#a8a29e', '#f5f5f4'] : ['#7c3f12', '#c9802e', '#fff3df']); },
    orel(ctx, ang, ts, s) { if (s.on) glow(ctx, 0, 0, 46, '#fbbf24', 0.45); bird(ctx, ang, ts, 0, 2.5, s.on ? ['#3b1f0a', '#8a5a1e', '#fff8dc'] : ['#3f3a36', '#756d66', '#f5f5f4'], s.on); },
    mece(ctx, ang, ts, s) {
      ctx.globalAlpha = Math.min(1, s.left * 2);
      circlePath(ctx, 0, 0, 45); fillA(ctx, '#fb7185', 0.12); strokeA(ctx, '#fb7185', 2, 0.55);
      for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i / 6 * TAU + 0.3); ctx.translate(37, 0); ctx.rotate(PI + 0.3); sword(ctx, 21, 4, '#dbe4ee', '#be123c', null); ellipsePath(ctx, 20, 0, 4, 2.6); paint(ctx, '#6b4f35', 0.8); ctx.restore(); }
    },
    sek(ctx, ang, ts, s) {
      const a = 1 - s.k, o = s.side * (s.k * 1.3 - 0.65), R = s.r * 0.88; ctx.rotate(ang);
      for (const [w, c, q, d] of [[0.72, s.hot ? '#fb7185' : '#93c5fd', 0.45, 0.24], [0.6, '#ffffff', 0.85, 0.12]]) {
        ctx.beginPath(); ctx.arc(0, 0, R, o - w, o + w); ctx.arc(-R * d, 0, R, o + w * 0.92, o - w * 0.92, true); ctx.closePath(); fillA(ctx, c, a * q);
      }
    },
    uder(ctx, ang, ts, s) {
      const a = 1 - s.k, R = s.r * (0.4 + s.k * 0.6);
      circlePath(ctx, 0, 0, R); fillA(ctx, s.big ? '#fde68a' : '#d6c2a4', a * 0.35);
      circlePath(ctx, 0, 0, R); strokeA(ctx, s.big ? '#f5c518' : '#8b6f4e', s.big ? 6 : 4, a * 0.9); circlePath(ctx, 0, 0, R * 0.8); strokeA(ctx, '#fff', 1.5, a * 0.6);
      for (let i = 0; i < 8; i++) {
        const q = i / 8 * TAU + 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(q) * 4, Math.sin(q) * 4); ctx.lineTo(Math.cos(q + 0.14) * R * 0.45, Math.sin(q + 0.14) * R * 0.45); ctx.lineTo(Math.cos(q - 0.06) * R * 0.75, Math.sin(q - 0.06) * R * 0.75); strokeA(ctx, '#292018', 2, a * 0.8);
        const d = s.r * (0.3 + s.k * 0.85), z = Math.sin(s.k * PI) * 10; polyPath(ctx, [[Math.cos(q) * d - 3, Math.sin(q) * d - z], [Math.cos(q) * d, Math.sin(q) * d - 3 - z], [Math.cos(q) * d + 3, Math.sin(q) * d + 1 - z]]); ctx.save(); ctx.globalAlpha = a; paint(ctx, '#a08a6c', 0.9); ctx.restore();
      }
    },
  };
  TDS.hrdinove2Extra = function (ctx, kind, x, y, ang, ts, s) { const f = X[kind]; if (!f) return; ctx.save(); ctx.translate(x, y); f(ctx, ang || 0, ts || 0, s || {}); ctx.restore(); };
})();
