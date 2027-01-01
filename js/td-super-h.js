/* td-super-h.js — Super grafika (td_gfx '2'): Mořská víla a Krotitel šelem a jejich střely (šelmy kreslí XR5). */
(function () {
  'use strict';
  const TDS = window.TDSS || (window.TDSS = {});
  const H = TDS._h; if (!H) return;
  const { PI, TAU, shade, lv, mainPath, circlePath, ellipsePath, polyPath, starPath, roundRect, line, paint, fillA, strokeA, strokeOutlined, softShadow, glow, gem, buffAura, stoneRing, woodDisc, figure, arm } = H;
  const trident = (ctx, L, k, col, shaft) => { line(ctx, -L, 0, L - 4 * k, 0); strokeOutlined(ctx, 1.7 * k, shaft); ctx.beginPath(); ctx.moveTo(L - 1 * k, -4.5 * k); ctx.lineTo(L - 5 * k, -4.5 * k); ctx.lineTo(L - 5 * k, 4.5 * k); ctx.lineTo(L - 1 * k, 4.5 * k); strokeOutlined(ctx, 1.5 * k, col); for (const y of [-4.5, 0, 4.5]) { polyPath(ctx, [[L + (y ? 4 : 6) * k, y * k], [L - 2 * k, (y - 1.7) * k], [L - 2 * k, (y + 1.7) * k]]); paint(ctx, col, 0.9); } };
  const shell = (ctx, x, y, r, col, q = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(q); ctx.beginPath(); ctx.moveTo(0, r * 0.8); for (let i = 0; i <= 5; i++) { const a = PI + i * PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * (i % 2 ? 1.1 : 0.95)); } ctx.closePath(); paint(ctx, col, 1.2); for (let i = 1; i < 5; i++) { const a = PI + i * PI / 5; line(ctx, 0, r * 0.7, Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); strokeA(ctx, shade(col, -0.3), 0.8, 0.9); } ctx.restore(); };

  // P1 hlubina a chapadla (kreslí XR5), P2 led a potopa, P3 píseň
  TDS.drawers.morska_vila = {
    base(ctx, up) {
      const m = mainPath(up), c = lv(up, 2);
      softShadow(ctx, 0, 0, 19, 19); stoneRing(ctx, 18.5, m.t >= 5 ? '#d8b65a' : ['#6b5b95', '#9cc3d9', '#d9a5b3'][m.t >= 3 ? m.p : 1], 12, 51);
      circlePath(ctx, 0, 0, 14); paint(ctx, m.p === 0 && m.t >= 3 ? '#312e81' : '#0e7490', 1.5); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, 5 + i * 3.2, i, i + 2.4); strokeA(ctx, '#cffafe', 1.2, 0.6); }
      if (c >= 5) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; shell(ctx, Math.cos(a) * 18, Math.sin(a) * 18, 5, i % 2 ? '#fbcfe8' : '#fde68a', a + PI / 2); }
      else for (const [a, q] of [[0.7, '#fb7185'], [2.6, '#f59e0b'], [4.4, '#fb7185']]) { const x = Math.cos(a) * 17, y = Math.sin(a) * 17; for (let i = -1; i <= 1; i++) { line(ctx, x, y, x + Math.cos(a + i * 0.7) * 5, y + Math.sin(a + i * 0.7) * 5); strokeOutlined(ctx, 1.4, q); } }
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), f = s.firing || 0, gold = m.t >= 5;
      if (s.buffed) buffAura(ctx, 17);
      ctx.scale(1.25, 1.25); if (gold) glow(ctx, 0, 0, 14, ['#a78bfa', '#67e8f9', '#f9a8d4'][m.p], 0.7);
      const tail = a >= 4 ? '#4338ca' : b >= 4 ? '#7dd3fc' : c >= 3 ? '#db2777' : '#14b8a6', top = a >= 4 ? '#1e1b4b' : b >= 4 ? '#e0f2fe' : c >= 3 ? '#fbcfe8' : '#0f766e', hair = a >= 3 ? '#7c3aed' : b >= 3 ? '#e0f2fe' : c >= 3 ? '#f472b6' : '#ea580c';
      if (b >= 5) { ctx.beginPath(); ctx.moveTo(0, -7); ctx.quadraticCurveTo(-12, -12, -15, -3); ctx.quadraticCurveTo(-11, 0, -15, 4); ctx.quadraticCurveTo(-12, 12, 0, 7); ctx.closePath(); paint(ctx, '#2563eb', 1.3); }
      ctx.beginPath(); ctx.moveTo(-1, -4.2); ctx.quadraticCurveTo(-9, -4, -12, 2); ctx.quadraticCurveTo(-8, 5, -1, 4.2); ctx.closePath(); paint(ctx, tail, 1.3); polyPath(ctx, [[-11, 1.5], [-18, -3], [-15, 2], [-17, 8]]); paint(ctx, shade(tail, 0.2), 1.2); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-4 - i * 2.4, 0.5, 2, -1.2, 1.2); strokeA(ctx, shade(tail, 0.35), 0.8, 0.9); }
      arm(ctx, 0, 4.6, 6.5 - f * 2, 5, top); arm(ctx, 0, -4.6, 6, -3.4, top);
      if (c >= 3) { ctx.save(); ctx.translate(7.5, -2.5); ctx.beginPath(); ctx.moveTo(-3, 4); ctx.quadraticCurveTo(-5, -6, 4, -6); ctx.quadraticCurveTo(0, -2, 1, 4); ctx.closePath(); strokeOutlined(ctx, 1.8, c >= 4 ? '#facc15' : '#fb7185'); for (let i = 0; i < 3; i++) { line(ctx, -2.5 + i * 1.5, 3, -2 + i * 2, -5); strokeA(ctx, '#fff', 0.7, 0.95); } ctx.restore(); }
      if (f < 0.5) { ctx.save(); ctx.translate(7, 5.4); trident(ctx, b >= 3 ? 10 : 8.5, b >= 3 ? 1.05 : 0.8, b >= 5 ? '#facc15' : b >= 2 ? '#bae6fd' : a >= 4 ? '#a78bfa' : '#5eead4', b >= 5 ? '#b45309' : '#0f766e'); ctx.restore(); }
      figure(ctx, top, '#f1c9a5', { rx: 4.4, ry: 5.8, hr: 3.6, trim: gold ? '#fde047' : '#99f6e4' });
      ellipsePath(ctx, -1.4, 0, 3.9, 4.6); paint(ctx, hair, 1.1); for (const y of [-2.4, 0, 2.4]) { line(ctx, -4, y, -8, y * 1.5); strokeOutlined(ctx, 1.6, hair); }
      if (gold) { for (const y of [-3, 0, 3]) { polyPath(ctx, [[-0.4, y - 1.3], [3.2, y], [-0.4, y + 1.3]]); paint(ctx, '#facc15', 0.8); } } else if (c >= 1) { for (const y of c >= 2 ? [-3.6, 3.6] : [3.6]) shell(ctx, 0, y, 2.4, '#fde68a', 0); } else { starPath(ctx, 1.2, 2.2, 1.9, 0.9, 5, 0); paint(ctx, '#fb923c', 0.7); }
      if (a >= 4) for (const sd of [-1, 1]) gem(ctx, 0, sd * 6.2, 2, '#818cf8');
    },
  };

  TDS.drawers.krotitel_selem = {
    base(ctx, up) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2);
      softShadow(ctx, 0, 0, 18, 18); woodDisc(ctx, 17.5, '#a9763f');
      for (let i = 0; i < 10; i++) { const q = i * TAU / 10; circlePath(ctx, Math.cos(q) * 16.5, Math.sin(q) * 16.5, 2); paint(ctx, '#7c4a24', 1); }
      if (a >= 1) { circlePath(ctx, -10, 9, 4.2); paint(ctx, '#94a3b8', 1.2); circlePath(ctx, -10, 9, 3); paint(ctx, '#0ea5e9', 0.8); if (a >= 3) { ctx.beginPath(); ctx.arc(0, 0, 15.5, 2.9, 4.1); strokeA(ctx, '#fff', 3, 0.95); } }
      if (b >= 1) for (const [x, y] of b >= 3 ? [[9, 10], [12, 5], [5, 12.5]] : [[10, 9]]) { ellipsePath(ctx, x, y, 2.8, 3.6); paint(ctx, b >= 5 ? '#facc15' : '#d9f99d', 1); circlePath(ctx, x + 0.6, y + 0.5, 0.8); fillA(ctx, '#4d7c0f', 0.9); }
      if (c >= 1) { line(ctx, -13, -8, -5, -14); strokeOutlined(ctx, 2, '#5b3a1e'); if (c >= 3) for (let i = 0; i < 4; i++) { const q = -2.6 + i * 0.35; line(ctx, Math.cos(q) * 13, Math.sin(q) * 13, Math.cos(q) * 18, Math.sin(q) * 18); strokeOutlined(ctx, 1.4, c >= 5 ? '#facc15' : '#f5f5f4'); } }
    },
    turret(ctx, up, s) {
      const m = mainPath(up), t = m.t, p = m.p, f = s.firing || 0;
      if (s.buffed) buffAura(ctx, 15);
      ctx.scale(1.3, 1.3); if (t >= 5) glow(ctx, 0, 0, 13, '#fde047', 0.5);
      const coat = t < 3 ? '#8b5a2b' : p === 0 ? (t >= 4 ? '#18181b' : '#475569') : p === 1 ? (t >= 5 ? '#7f1d1d' : '#4d7c0f') : t >= 5 ? '#b45309' : t >= 4 ? '#1c1917' : '#92400e';
      if (t >= 3) { ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-10, -8); ctx.lineTo(-8, -3); ctx.lineTo(-11, 0); ctx.lineTo(-8, 3); ctx.lineTo(-10, 8); ctx.lineTo(0, 6); ctx.closePath(); paint(ctx, shade(coat, -0.2), 1.2); if (p === 0 && t === 4) for (const y of [-4, 4]) { ellipsePath(ctx, -6, y, 2, 1.2); fillA(ctx, '#fff', 0.95); } }
      arm(ctx, -0.5, 5, 7 + f * 3, 4.2, coat); arm(ctx, -0.5, -5, 5, -4.6, coat);
      line(ctx, 1 + f * 4, 5.2, 15 + f * 5, 3.4); strokeOutlined(ctx, 1.7, '#7c4a24'); if (t >= 1) { circlePath(ctx, 15.5 + f * 5, 3.3, 1.9); paint(ctx, ['#38bdf8', '#a3e635', '#fbbf24'][p], 0.9); }
      if (p === 2 && t >= 1) { circlePath(ctx, 6, -4.8, 2.5); paint(ctx, '#57341b', 1); }
      figure(ctx, coat, '#f1c08f', { rx: 5, ry: 6.5, hr: 3.5, trim: '#fde68a' });
      if (p === 1 && t >= 4) { polyPath(ctx, [[6, -2], [7.5, 0], [6, 2], [0, 4.6], [-4, 3.4], [-4, -3.4], [0, -4.6]]); paint(ctx, t >= 5 ? '#facc15' : '#f5f0e1', 1.2); for (const y of [-2, 2]) { circlePath(ctx, 1.6, y, 1.1); fillA(ctx, '#1c1917', 1); } }
      else { circlePath(ctx, -0.3, 0, 5); paint(ctx, '#a9763f', 1.2); circlePath(ctx, -0.3, 0, 2.9); paint(ctx, '#c08a52', 0.9); ctx.beginPath(); ctx.arc(-0.3, 0, 3, 0, TAU); strokeA(ctx, ['#0284c7', '#4d7c0f', '#b91c1c'][t ? p : 2], 1.1, 1); if ((p === 1 && t >= 3) || p === 2 && t >= 2) { line(ctx, -2, -2.6, -7, -6); strokeOutlined(ctx, 1.4, t >= 5 ? '#facc15' : '#f8fafc'); } }
    },
  };

  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {
    trident(ctx) { line(ctx, -15, 0, -6, 0); strokeA(ctx, '#99f6e4', 3, 0.4); trident(ctx, 9, 0.95, '#5eead4', '#0f766e'); },
    tridentIce(ctx) { glow(ctx, 0, 0, 16, '#7dd3fc', 0.8); trident(ctx, 12, 1.4, '#e0f2fe', '#0369a1'); },
    tridentKing(ctx) { glow(ctx, 0, 0, 20, '#38bdf8', 0.9); trident(ctx, 14, 1.7, '#facc15', '#b45309'); },
    iceBall(ctx) { glow(ctx, 0, 0, 13, '#bae6fd', 0.9); circlePath(ctx, 0, 0, 6.5); paint(ctx, '#e0f2fe', 1.2); circlePath(ctx, 1.6, -2, 2); fillA(ctx, '#fff', 1); for (let i = 0; i < 3; i++) { polyPath(ctx, [[-6, -3 + i * 3], [-14, -2 + i * 2], [-6, -1 + i * 3]]); fillA(ctx, '#bae6fd', 0.8); } },
  });
})();
