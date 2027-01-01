/* td-super-g.js — Super grafika (td_gfx '2'): Korzárská loď, Dračí letec (hnízdo) a Sluneční rytíř a jejich střely. */
(function () {
  'use strict';
  const TDS = window.TDSS || (window.TDSS = {});
  const H = TDS._h; if (!H) return;
  const { OUT, PI, TAU, shade, lv, mainPath, circlePath, ellipsePath, polyPath, regPoly, starPath, roundRect, line, paint, fillA, strokeA, strokeOutlined, softShadow, glow, rivet, gem, lightning, buffAura, stoneRing, figure, arm } = H;
  const hullPath = (c, k) => { c.beginPath(); c.moveTo(24 * k, 0); c.quadraticCurveTo(15 * k, -9.5 * k, -3 * k, -9.5 * k); c.lineTo(-18 * k, -8 * k); c.quadraticCurveTo(-21 * k, 0, -18 * k, 8 * k); c.lineTo(-3 * k, 9.5 * k); c.quadraticCurveTo(15 * k, 9.5 * k, 24 * k, 0); c.closePath(); };

  /* ========================= KORZÁRSKÁ LOĎ ========================= */
  // P1 torpédoborec a sokolí paluba, P2 děla a harpuna, P3 obchod
  TDS.drawers.korzarska_lod = {
    base(ctx) { softShadow(ctx, 0, 0, 20, 12); for (let i = 0; i < 3; i++) for (const a of [0.15, 1.15]) { ctx.beginPath(); ctx.ellipse(0, 0, 26 + i * 3, 15 + i * 2.5, 0, PI * a, PI * (a + 0.7)); strokeA(ctx, '#e0f2fe', 1.5, 0.5 - i * 0.14); } },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), f = s.firing || 0, gold = m.t >= 5;
      if (s.buffed) buffAura(ctx, 22);
      const hull = a >= 3 ? '#64748b' : b >= 4 ? '#3b2417' : c >= 4 ? '#9a5b2a' : '#7c4a24', deck = a >= 3 ? '#94a3b8' : '#c08a52';
      if (gold) glow(ctx, 0, 0, 22, ['#fde047', '#f87171', '#fde68a'][m.p], 0.45);
      hullPath(ctx, 1); paint(ctx, hull, 2); hullPath(ctx, 0.8); paint(ctx, deck, 1.2);
      ctx.save(); ctx.clip(); for (let x = -17; x < 20; x += 3.2) { line(ctx, x, -9, x, 9); strokeA(ctx, shade(deck, -0.25), 0.7, 0.7); } ctx.restore();
      if (gold) { hullPath(ctx, 0.97); strokeA(ctx, '#facc15', 1.5, 1); }
      if (a >= 4) { roundRect(ctx, -17, -5, 33, 10, 1.5); paint(ctx, '#475569', 1.3); for (let i = 0; i < 5; i++) { line(ctx, -13 + i * 6, 0, -10 + i * 6, 0); strokeA(ctx, '#fef9c3', 1.3, 0.95); } for (const y of [-7, 7]) { circlePath(ctx, -9, y, 1.9); paint(ctx, '#a16207', 0.9); } }
      if (c >= 3) for (const [x, y, q] of [[-13, -3.5, '#a16207'], [-13, 2.5, '#b45309'], [-8, 4.5, '#a16207']]) { roundRect(ctx, x - 2.4, y - 2.4, 5, 5, 0.8); paint(ctx, q, 1); line(ctx, x - 2, y, x + 2, y); strokeA(ctx, '#fde68a', 0.9, 0.9); }
      if (c >= 4) { roundRect(ctx, -9, -7, 6, 4.6, 1); paint(ctx, '#7c2d12', 1); for (let i = 0; i < 3; i++) { circlePath(ctx, -7.6 + i * 1.6, -5, 1.1); paint(ctx, '#facc15', 0.5); } }
      if (b >= 3) for (const sd of [-1, 1]) for (let i = 0; i < (b >= 4 ? 3 : 1); i++) { ctx.save(); ctx.translate(b >= 4 ? -9 + i * 7 : 0, sd * 7); ctx.rotate(sd * PI / 2); roundRect(ctx, -2, -1.9, 7.5, 3.8, 1); paint(ctx, b >= 5 ? '#ca8a04' : '#27272a', 1.1); circlePath(ctx, 5.5, 0, 1); fillA(ctx, '#000', 1); ctx.restore(); }
      if (a < 4) {   // plachta shora: napjaté půlměsíce na ráhnech
        const sail = b >= 4 ? '#1c1917' : c >= 4 ? '#facc15' : a >= 3 ? '#e2e8f0' : '#f5f0e1';
        for (const [x, w] of a >= 3 ? [[-4, 8]] : [[-7, 10], [4, 11.5]]) { ctx.beginPath(); ctx.moveTo(x, -w); ctx.quadraticCurveTo(x + 8, 0, x, w); ctx.quadraticCurveTo(x + 2.5, 0, x, -w); ctx.closePath(); paint(ctx, sail, 1.3); line(ctx, x, -w - 1, x, w + 1); strokeOutlined(ctx, 1.1, '#5b3a1e'); }
        if (b >= 4) { const k = gold ? '#facc15' : '#f5f5f4'; circlePath(ctx, 6.4, 0, 2.3); paint(ctx, k, 0.7); for (const y of [-0.9, 0.9]) { circlePath(ctx, 6.9, y, 0.55); fillA(ctx, '#000', 1); } for (const q of [-1, 1]) { line(ctx, 4.5, q * 3.2, 8.3, -q * 3.2); strokeA(ctx, k, 0.8, 0.9); } }
      }
      const nb = a >= 2 ? [-2.6, 2.6] : [0];
      for (const y of nb) { roundRect(ctx, 11 - f * 2, y - 1.4, 10, 2.8, 0.8); paint(ctx, a >= 3 ? '#334155' : '#4b5563', 1.1); polyPath(ctx, [[24 - f * 3, y], [20.5, y - 1.8], [20.5, y + 1.8]]); paint(ctx, '#e2e8f0', 0.8); }
      if (b >= 1 && b < 3) { circlePath(ctx, 9, 0, 2.7); paint(ctx, b >= 2 ? '#ea580c' : '#27272a', 1.1); if (b >= 2) glow(ctx, 9, 0, 6, '#fb923c', 0.8); }
      if (b >= 4) { line(ctx, 14, 5, 27, 0); strokeOutlined(ctx, 1.5, '#cbd5e1'); polyPath(ctx, [[30, 0], [25, -3], [26.2, 0], [25, 3]]); paint(ctx, '#e2e8f0', 0.9); }
      if (c >= 2) { circlePath(ctx, -2, 0, 3.4); paint(ctx, '#a16207', 1.2); circlePath(ctx, -2, 0, 1.9); paint(ctx, '#f1c08f', 0.8); }
      if (c >= 5) { starPath(ctx, -15, 0, 4, 2, 5, 0); paint(ctx, '#facc15', 1); }
    },
  };

  /* ========================= DRAČÍ LETEC ========================= */
  // hnízdo na skále; samotný drak létá nad mapou (XR4), v náhledu sedí v hnízdě
  TDS.drawers.draci_letec = {
    base(ctx, up) {
      const m = mainPath(up), c = lv(up, 2);
      softShadow(ctx, 0, 0, 22, 22); stoneRing(ctx, 22, m.t >= 5 ? '#c9b26a' : '#8a8178', 14, 21);
      circlePath(ctx, 0, 0, 16.5); paint(ctx, '#57432f', 1.6);
      for (let i = 0; i < 26; i++) { const q = i * 0.73, r = 13 + (i % 3) * 1.6; line(ctx, Math.cos(q) * r, Math.sin(q) * r, Math.cos(q + 0.55) * (r - 1), Math.sin(q + 0.55) * (r - 1)); strokeOutlined(ctx, 1.1, i % 2 ? '#a9825a' : '#7c5a38'); }
      circlePath(ctx, 0, 0, 10.5); paint(ctx, m.t >= 4 && m.p === 0 ? '#7f1d1d' : '#3f2f20', 1.2);
      if (c >= 4) for (const [x, y] of [[-4, 3], [3, 4.5], [0.5, -3.5]]) { ellipsePath(ctx, x, y, 3, 3.9); paint(ctx, c >= 5 ? '#facc15' : '#60a5fa', 1.1); circlePath(ctx, x - 0.8, y - 1.2, 0.8); fillA(ctx, '#fff', 0.8); }
      for (let i = 0; i < 4; i++) { const q = i * PI / 2 + PI / 4; circlePath(ctx, Math.cos(q) * 21, Math.sin(q) * 21, 2.4); paint(ctx, '#7c2d12', 1); glow(ctx, Math.cos(q) * 21, Math.sin(q) * 21, 5, '#fb923c', 0.9); }
    },
    turret(ctx, up, s) { if (s.buffed) buffAura(ctx, 22); if (!s.away && typeof XR4 !== 'undefined') XR4.dragon(ctx, 0, 0, 0, 0.8 + Math.max(...up) * 0.03, XR4.colors(up), 0, { rider: '#1e3a8a', blades: up[0] >= 3, load: up[1] >= 4, gunner: up[1] >= 5, eye: up[1] >= 2 ? '#22d3ee' : up[0] >= 2 ? '#ef4444' : 0, fire: up[0] >= 4 }); },
  };

  /* ========================= SLUNEČNÍ RYTÍŘ ========================= */
  // P1 slunce a chrám, P2 runový golem, P3 temný rytíř
  const rays = (ctx, n, r0, r1, col, w) => { for (let i = 0; i < n; i++) { ctx.save(); ctx.rotate(i * TAU / n); polyPath(ctx, [[r1 - (i % 2) * 3, 0], [r0, -w], [r0, w]]); paint(ctx, col, 1); ctx.restore(); } };
  TDS.drawers.slunecni_rytir = {
    base(ctx, up) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2);
      softShadow(ctx, 0, 0, 20, 20);
      if (a >= 4) { rays(ctx, 16, 17, a >= 5 ? 26 : 23, a >= 5 ? '#fde047' : '#f59e0b', 2.6); regPoly(ctx, 0, 0, 19, 8, PI / 8); paint(ctx, '#f5d37a', 2); regPoly(ctx, 0, 0, 15, 8, PI / 8); paint(ctx, '#fff3c4', 1.3); for (let i = 0; i < 8; i++) { const q = i * TAU / 8; circlePath(ctx, Math.cos(q) * 16.5, Math.sin(q) * 16.5, 2.2); paint(ctx, '#fffbeb', 1); } return; }
      const col = c >= 3 ? '#3b3551' : b >= 3 ? '#52606d' : '#d6b46a';
      stoneRing(ctx, 19.5, col, 12, 33); circlePath(ctx, 0, 0, 14); paint(ctx, shade(col, -0.25), 1.4);
      if (c >= 3) { glow(ctx, 0, 0, 16, '#7c3aed', 0.6); for (let i = 0; i < 5; i++) gem(ctx, Math.cos(i * TAU / 5) * 17, Math.sin(i * TAU / 5) * 17, 2.2, '#a855f7'); }
      else if (b >= 3) for (let i = 0; i < 6; i++) rivet(ctx, Math.cos(i * TAU / 6) * 17, Math.sin(i * TAU / 6) * 17, 1.5, b >= 4 ? '#4ade80' : '#67e8f9');
      else rays(ctx, 8, 8, 13, '#fde68a', 2);
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), f = s.firing || 0;
      if (s.buffed) buffAura(ctx, 19);
      if (a >= 4) {   // chrám: slunce na vrcholu
        glow(ctx, 0, 0, a >= 5 ? 24 : 18, '#fde047', 0.9); rays(ctx, 12, 8, a >= 5 ? 17 : 14, '#fb923c', 2.4); circlePath(ctx, 0, 0, a >= 5 ? 10.5 : 8.5); paint(ctx, '#fde047', 1.6); circlePath(ctx, -2, -2.5, 3.4); fillA(ctx, '#fff', 0.5);
        if (a >= 5) { for (const y of [-3.4, 3.4]) { ellipsePath(ctx, 3, y, 1.6, 1.1); fillA(ctx, '#7c2d12', 1); } ctx.beginPath(); ctx.arc(-1.5, 0, 5, -0.8, 0.8); strokeA(ctx, '#7c2d12', 1.2, 1); }
        polyPath(ctx, [[19 + f * 4, 0], [11, -3], [11, 3]]); paint(ctx, '#fffbeb', 1.1); return;
      }
      ctx.scale(1.35, 1.35);
      const suit = c >= 5 ? '#1e1b4b' : c >= 3 ? '#27272a' : b >= 5 ? '#1f2937' : b >= 4 ? '#334155' : b >= 3 ? '#94a3b8' : a >= 3 ? '#facc15' : '#2563eb', cape = c >= 3 ? '#6d28d9' : b >= 3 ? 0 : a >= 3 ? '#fff7ed' : '#dc2626';
      if (a >= 3) { glow(ctx, 0, 0, 13, '#fde047', 0.7); rays(ctx, 10, 8.5, 12, '#fbbf24', 1.5); }
      if (cape) { ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.quadraticCurveTo(-9, -8, -13.5, -5 - f); ctx.lineTo(-11.5, 0); ctx.lineTo(-13.5, 5 + f); ctx.quadraticCurveTo(-9, 8, 0, 6.5); ctx.closePath(); paint(ctx, cape, 1.3); if (c >= 5) for (const [x, y] of [[-9, -3], [-10.5, 2.5], [-6.5, 4], [-6, -4.8]]) { circlePath(ctx, x, y, 0.7); fillA(ctx, '#fef9c3', 1); } }
      const hand = b >= 3 ? (b >= 5 ? '#ef4444' : b >= 4 ? '#4ade80' : '#67e8f9') : c >= 3 ? '#a855f7' : a >= 3 ? '#fde047' : a >= 2 ? '#c084fc' : a >= 1 ? '#f87171' : 0;
      for (const sd of [-1, 1]) {
        const x = 7.5 - (sd > 0 ? f * 2 : 0);
        if (b >= 3) { line(ctx, 0, sd * 6, 5, sd * 6); strokeOutlined(ctx, 4, shade(suit, 0.1)); roundRect(ctx, 4, sd * 6 - 2.3, 8, 4.6, 1); paint(ctx, shade(suit, -0.2), 1.1); circlePath(ctx, 12, sd * 6, 1.6 + f); paint(ctx, hand, 0.8); }
        else { arm(ctx, -0.5, sd * 5, x, sd * 4.4, suit); if (hand) { glow(ctx, x + 1, sd * 4.4, 4.5, hand, 0.9); circlePath(ctx, x + 1, sd * 4.4, 1.7); paint(ctx, hand, 0.8); } if (c >= 3) { ctx.beginPath(); ctx.moveTo(x, sd * 4); ctx.quadraticCurveTo(x + 6, sd * 7, x + 9, sd * 2.5); ctx.quadraticCurveTo(x + 5, sd * 4.5, x, sd * 4); ctx.closePath(); paint(ctx, '#c4b5fd', 1); } }
      }
      figure(ctx, suit, b >= 3 ? '#cbd5e1' : '#f1c08f', { rx: 5.4, ry: 7, hr: 3.9, trim: c >= 3 ? '#a855f7' : '#fde047' });
      if (b >= 3) { circlePath(ctx, 0, 0, 4.1); paint(ctx, shade(suit, 0.12), 1.2); for (const y of [-1.5, 1.5]) { circlePath(ctx, 2.4, y, 0.9); fillA(ctx, hand, 1); } if (b >= 4) { glow(ctx, 0, 0, 7, hand, 0.55); lightning(ctx, -5, -4, 5, 5, 40 + b, hand, 0.7); } }
      else { circlePath(ctx, -0.4, 0, 4); paint(ctx, c >= 3 ? '#18181b' : a >= 3 ? '#fde047' : '#1d4ed8', 1.2); if (c >= 3) for (const sd of [-1, 1]) { polyPath(ctx, [[-1, sd * 3], [-3.4, sd * 6], [1.2, sd * 3.6]]); paint(ctx, '#18181b', 0.9); } line(ctx, 2.2, -2, 2.2, 2); strokeA(ctx, c >= 2 ? '#4ade80' : '#fff7ed', 1.6, 1); }
      if (a < 3 && b < 3 && c < 3) { starPath(ctx, -4.5, 0, 2.6, 1.2, 5, 0); paint(ctx, '#fde047', 0.7); }
    },
  };

  /* ========================= STŘELY ========================= */
  const bolt = (ctx, col, L, w) => { glow(ctx, 0, 0, L, col, 0.7); line(ctx, -L, 0, L, 0); strokeA(ctx, col, w, 0.9); line(ctx, -L * 0.8, 0, L * 0.9, 0); strokeA(ctx, '#fff', w * 0.42, 1); };
  const ball = (ctx, r, col, hi) => { glow(ctx, 0, 0, r * 2, col, 0.8); circlePath(ctx, 0, 0, r); paint(ctx, col, 1); circlePath(ctx, r * 0.25, -r * 0.25, r * 0.45); fillA(ctx, hi, 0.9); };
  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {
    shipBolt(ctx) { line(ctx, -15, 0, -5, 0); strokeA(ctx, '#e0f2fe', 3, 0.4); line(ctx, -10, 0, 7, 0); strokeOutlined(ctx, 2.2, '#7c4a24'); polyPath(ctx, [[14, 0], [6, -4], [6, 4]]); paint(ctx, '#cbd5e1', 1.1); for (const sd of [-1, 1]) { polyPath(ctx, [[-11, 0], [-14, sd * 4], [-6, 0]]); paint(ctx, '#0f766e', 0.8); } },
    grape(ctx) { circlePath(ctx, 0, 0, 3.4); paint(ctx, '#44403c', 1); circlePath(ctx, 0.9, -1, 1); fillA(ctx, '#fff', 0.6); },
    grapeHot(ctx) { line(ctx, -9, 0, 0, 0); strokeA(ctx, '#fb923c', 3, 0.6); ball(ctx, 3.5, '#ea580c', '#fef08a'); },
    thornDart(ctx) { line(ctx, -12, 0, -3, 0); strokeA(ctx, '#fdba74', 2, 0.45); polyPath(ctx, [[11, 0], [-4, -3.2], [-7, 0], [-4, 3.2]]); paint(ctx, '#fef3c7', 1.1); line(ctx, -4, 0, 7, 0); strokeA(ctx, '#b45309', 0.9, 0.9); },
    sunDart(ctx) { line(ctx, -13, 0, -2, 0); strokeA(ctx, '#fef08a', 2.6, 0.6); polyPath(ctx, [[9, 0], [0, -2.8], [-4, 0], [0, 2.8]]); paint(ctx, '#e2e8f0', 1); },
    sunLaser(ctx) { bolt(ctx, '#ef4444', 11, 4); }, sunPlasma(ctx) { bolt(ctx, '#a855f7', 11, 4.8); },
    sunBlast(ctx) { line(ctx, -14, 0, 0, 0); strokeA(ctx, '#fde047', 5, 0.5); ball(ctx, 5.2, '#f59e0b', '#fffbeb'); },
    sunOrb(ctx) { ctx.save(); rays(ctx, 10, 9, 17, '#fb923c', 2.4); ctx.restore(); ball(ctx, 11, '#fde047', '#fff'); },
    sunCrit(ctx) { starPath(ctx, 0, 0, 11, 5, 8, 0); paint(ctx, '#f87171', 1.1); starPath(ctx, 0, 0, 6, 3, 8, 0.3); fillA(ctx, '#fff7ed', 1); },
    darkBlade(ctx) { glow(ctx, 0, 0, 12, '#7c3aed', 0.7); ctx.beginPath(); ctx.moveTo(-5, -10); ctx.quadraticCurveTo(13, 0, -5, 10); ctx.quadraticCurveTo(4, 0, -5, -10); ctx.closePath(); paint(ctx, '#1e1b2e', 1.3); ctx.beginPath(); ctx.moveTo(-4, -9); ctx.quadraticCurveTo(11.5, 0, -4, 9); strokeA(ctx, '#c4b5fd', 1.3, 1); },
  });
  void OUT;
})();
