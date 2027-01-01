/* td-super-f.js — Super grafika (td_gfx '2'): Vrhač bumerangů, Královský medař a Trpasličí šípomet a jejich střely.
 * Registruje do window.TDSS: drawers[id] = { base, turret } a projectileDrawers. */
(function () {
  'use strict';
  const TDS = window.TDSS || (window.TDSS = {});
  const H = TDS._h; if (!H) return;
  const { OUT, PI, TAU, shade, lv, mainPath, circlePath, ellipsePath, polyPath, regPoly, starPath, roundRect, line, paint, fillA, strokeA, strokeOutlined, softShadow, glow, rivet, gem, lightning, buffAura, stoneRing, woodDisc, figure, arm } = H;

  /* ── Tvary střel (používá je i věž v ruce) ── */
  function rang(ctx, r, col, edge) {   // bumerang: dvě ramena v lomeném oblouku
    ctx.beginPath(); ctx.moveTo(-r * 0.75, -r); ctx.quadraticCurveTo(r * 1.25, -r * 0.55, r * 0.95, 0); ctx.quadraticCurveTo(r * 1.25, r * 0.55, -r * 0.75, r);
    ctx.quadraticCurveTo(-r * 0.95, r * 0.55, -r * 0.45, r * 0.5); ctx.quadraticCurveTo(r * 0.3, r * 0.3, r * 0.3, 0); ctx.quadraticCurveTo(r * 0.3, -r * 0.3, -r * 0.45, -r * 0.5); ctx.quadraticCurveTo(-r * 0.95, -r * 0.55, -r * 0.75, -r); ctx.closePath();
    paint(ctx, col, Math.max(1, r * 0.15));
    for (const sd of [-1, 1]) { line(ctx, -r * 0.42, sd * r * 0.92, -r * 0.3, sd * r * 0.5); strokeA(ctx, edge, r * 0.16, 1); }
    line(ctx, r * 0.35, 0, r * 0.95, 0); strokeA(ctx, edge, r * 0.16, 1);
  }
  function glaive(ctx, r, gold) {   // kulatá čepel se třemi břity
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(i * TAU / 3); ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.35); ctx.quadraticCurveTo(r * 1.05, -r * 0.75, r * 1.1, r * 0.25); ctx.quadraticCurveTo(r * 0.7, -r * 0.05, r * 0.2, r * 0.35); ctx.closePath(); paint(ctx, gold ? '#fde047' : '#e2e8f0', Math.max(1, r * 0.13)); ctx.restore(); }
    circlePath(ctx, 0, 0, r * 0.4); paint(ctx, gold ? '#b45309' : '#64748b', Math.max(0.9, r * 0.12)); circlePath(ctx, 0, 0, r * 0.15); fillA(ctx, gold ? '#fff7ed' : '#38bdf8', 1);
  }

  /* ========================= VRHAČ BUMERANGŮ ========================= */
  // P1 čepele (až pán čepelí), P2 runová paže, P3 žhavé a těžké bumerangy
  TDS.drawers.vrhac_bumerangu = {
    base(ctx, up) {
      const m = mainPath(up), a = lv(up, 0);
      softShadow(ctx, 0, 0, 18, 18); stoneRing(ctx, 18, m.t >= 5 ? '#c9b26a' : '#a08a6a', 13, 12); woodDisc(ctx, 13, '#b7824a');
      if (a >= 2) for (const [x, y, q] of [[-11, 10, 0.4], [-13, 4, 1.2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(q); glaive(ctx, 3.6, m.t >= 5); ctx.restore(); }
      if (m.p === 2 && m.t >= 3) { ctx.save(); ctx.translate(10, 11); ctx.rotate(0.8); rang(ctx, 4.4, '#57534e', '#f97316'); ctx.restore(); }
      if (m.p === 1 && m.t >= 3) for (let i = 0; i < 3; i++) gem(ctx, Math.cos(i * 2.1 + 0.5) * 15.5, Math.sin(i * 2.1 + 0.5) * 15.5, 2.2, m.t >= 4 ? '#ef4444' : '#38bdf8');
      for (let i = 0; i < 6; i++) rivet(ctx, Math.cos(i * TAU / 6) * 15.6, Math.sin(i * TAU / 6) * 15.6, 1, '#fde68a');
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), f = s.firing || 0;
      if (s.buffed) buffAura(ctx, 15);
      ctx.scale(1.3, 1.3);
      const coat = m.t >= 3 ? ['#1d4ed8', '#334155', '#b91c1c'][m.p] : '#c2703a', gold = m.t >= 5;
      if (gold) glow(ctx, 0, 0, 13, ['#fde047', '#f87171', '#fb923c'][m.p], 0.55);
      ctx.beginPath(); ctx.moveTo(-1, -6); ctx.quadraticCurveTo(-10, -7, -10.5, 0); ctx.quadraticCurveTo(-10, 7, -1, 6); ctx.closePath(); paint(ctx, shade(coat, -0.2), 1.3);   // krátký plášť
      if (a >= 4) for (const sd of [-1, 1]) { ctx.save(); ctx.translate(-7, sd * 3.4); ctx.rotate(sd * 0.6); glaive(ctx, 3.6, gold); ctx.restore(); }
      const hx = 7.5 - f * 3, hy = 5.5 + f * 2;
      if (b >= 3) {   // runová kovová paže
        const col = b >= 5 ? '#facc15' : b >= 4 ? '#ef4444' : '#94a3b8';
        line(ctx, -0.5, 5.2, 3.6, 7); ctx.lineTo(hx, hy); strokeOutlined(ctx, 3.4, col); circlePath(ctx, 3.6, 7, 2); paint(ctx, shade(col, -0.25), 0.9); circlePath(ctx, 3.6, 7, 0.9); fillA(ctx, b >= 4 ? '#fff7ed' : '#67e8f9', 1);
        if (b >= 4) { glow(ctx, hx, hy, 6, col, 0.8); lightning(ctx, 0, 6, hx + 4, hy + 1, 31 + b, '#fef08a', 0.7); }
      } else arm(ctx, -0.5, 5.2, hx, hy, coat);
      if (b >= 5) { line(ctx, -0.5, -5.2, 6, -5.5); strokeOutlined(ctx, 3.2, '#facc15'); } else arm(ctx, -0.5, -5.2, 5, -4.8, coat);
      ctx.save(); ctx.translate(hx + 3, hy); ctx.rotate(-0.5 - f);
      if (f < 0.55) { if (a >= 3) glaive(ctx, 5, gold); else rang(ctx, c >= 5 ? 9 : c >= 3 ? 7.4 : c >= 1 ? 6 : 5.2, c >= 5 ? '#facc15' : c >= 3 ? '#57534e' : '#b45309', c >= 2 ? '#ef4444' : a >= 1 ? '#e5e7eb' : '#fde68a'); if (c >= 5) glow(ctx, 0, 0, 9, '#fb923c', 0.7); }
      ctx.restore();
      figure(ctx, coat, '#f1c08f', { rx: 5, ry: 6.8, hr: 3.8, trim: gold ? '#fde047' : '#fde68a' });
      ellipsePath(ctx, -1, 0, 3.6, 4); paint(ctx, '#5b3a1e', 1);   // vlasy a čelenka s perem
      ctx.beginPath(); ctx.arc(0, 0, 3.9, -1.5, 1.5); strokeA(ctx, gold ? '#fde047' : '#ef4444', 1.5, 1);
      line(ctx, -3, -2, -8, -4.6); strokeOutlined(ctx, 1.2, '#f8fafc');
    },
  };

  /* ========================= KRÁLOVSKÝ MEDAŘ ========================= */
  // P1 kyselý med, P2 hadice a medové dělo, P3 jantar
  TDS.drawers.kralovsky_medar = {
    base(ctx, up) {
      const m = mainPath(up), a = lv(up, 0), ac = a >= 2, hon = a >= 5 ? '#c084fc' : ac ? '#a3e635' : '#fbbf24';
      softShadow(ctx, 0, 0, 18, 18);
      regPoly(ctx, 0, 0, 19, 6, 0); paint(ctx, m.t >= 5 ? '#f5c518' : '#d99a3a', 2);
      ctx.save(); regPoly(ctx, 0, 0, 17.5, 6, 0); ctx.clip();
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { regPoly(ctx, x * 9 + (y % 2 ? 4.5 : 0), y * 7.8, 4.7, 6, PI / 6); paint(ctx, (x * 3 + y * 5) % 4 ? '#f2b84b' : hon, 1); }   // plástev
      ctx.restore();
      for (let i = 0; i < 6; i++) rivet(ctx, Math.cos(i * TAU / 6) * 16.4, Math.sin(i * TAU / 6) * 16.4, 1.2, '#7c4a1e');
      if (m.p === 1 && m.t >= 3) { circlePath(ctx, -11, 11, 5.6); paint(ctx, '#8b5a2b', 1.5); circlePath(ctx, -11, 11, 3.9); paint(ctx, hon, 1); circlePath(ctx, -12, 10, 1.1); fillA(ctx, '#fff', 0.7); }   // sud
      if (m.p === 2 && m.t >= 4) for (let i = 0; i < 5; i++) { const q = i * TAU / 5 + 0.4; gem(ctx, Math.cos(q) * 16, Math.sin(q) * 16, m.t >= 5 ? 3.4 : 2.4, '#f59e0b'); }
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), f = s.firing || 0, gold = m.t >= 5;
      const hon = a >= 5 ? '#c084fc' : a >= 2 ? '#a3e635' : '#fbbf24', suit = c >= 5 ? '#d97706' : a >= 4 ? '#3f6212' : '#fef3c7';
      if (s.buffed) buffAura(ctx, 15);
      ctx.scale(1.3, 1.3);
      if (gold) glow(ctx, 0, 0, 13, hon, 0.55);
      const R = a >= 1 || b >= 3 ? 5 : 4.2;   // soudek na zádech
      circlePath(ctx, -7, 0, R); paint(ctx, b >= 5 ? '#facc15' : a >= 4 ? '#b87333' : '#8b5a2b', 1.4); circlePath(ctx, -7, 0, R * 0.66); paint(ctx, hon, 0.9); circlePath(ctx, -8.2, -1.2, 0.9); fillA(ctx, '#fff', 0.8);
      if (a >= 4) for (const sd of [-1, 1]) { circlePath(ctx, -4, sd * 6.4, 2.2); paint(ctx, '#ecfccb', 0.9); circlePath(ctx, -4, sd * 6.4, 1.3); fillA(ctx, hon, 1); }
      const L = b >= 4 ? 14 : c >= 3 ? 13 : 11, W = b >= 4 ? 6.6 : c >= 3 ? 5.4 : b >= 1 ? 4.6 : 3.8, x1 = 2 - f * 1.5;
      if (b >= 3) { ctx.beginPath(); ctx.moveTo(-7, 3); ctx.quadraticCurveTo(-2, 10, 4, 4); strokeOutlined(ctx, 1.8, '#57534e'); }   // hadice
      arm(ctx, -0.5, -5, 5, -1.6, suit); arm(ctx, -0.5, 5, 4, 1.8, suit);
      roundRect(ctx, x1, -W / 2, L - 3, W, 1.4); paint(ctx, b >= 5 ? '#facc15' : c >= 3 ? '#94a3b8' : '#b87333', 1.3); roundRect(ctx, x1 + 2, -W / 2 + 1, L - 7, W - 2, 0.9); fillA(ctx, hon, 0.95);
      polyPath(ctx, [[x1 + L - 3, -W / 2], [x1 + L + (b >= 2 ? 2 : 1), -W * (b >= 2 ? 0.75 : 0.35)], [x1 + L + (b >= 2 ? 2 : 1), W * (b >= 2 ? 0.75 : 0.35)], [x1 + L - 3, W / 2]]); paint(ctx, '#78716c', 1.1);
      circlePath(ctx, x1 + L + 2.5, 0, 1.6 + f * 2); paint(ctx, hon, 0.8);
      if (c >= 2) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x1 + 3, sd * W / 2); ctx.quadraticCurveTo(x1 + 5, sd * (W / 2 + 3.5), x1 + 8, sd * W / 2); strokeA(ctx, hon, 1.5, 0.95); }
      figure(ctx, suit, '#f1c08f', { rx: 5, ry: 6.6, hr: 3.4, trim: '#f59e0b' });
      if (c >= 5) for (const sd of [-1, 1]) gem(ctx, -0.5, sd * 5.6, 2.4, '#f59e0b');
      circlePath(ctx, 0.3, 0, 5.4); paint(ctx, '#e7c27a', 1.3); circlePath(ctx, 0.3, 0, 5.4); ctx.save(); ctx.clip(); for (let i = -2; i <= 2; i++) { line(ctx, -6, i * 2.2, 7, i * 2.2); strokeA(ctx, '#a16207', 0.5, 0.6); } ctx.restore();   // včelařský klobouk
      circlePath(ctx, 0, 0, 2.7); paint(ctx, gold ? '#facc15' : '#f3d9a0', 1); ctx.beginPath(); ctx.arc(0, 0, 2.7, 0, TAU); strokeA(ctx, gold ? '#7c2d12' : '#78350f', 1, 1);
    },
  };

  /* ========================= TRPASLIČÍ ŠÍPOMET ========================= */
  // P1 krystal a paprsek, P2 rakety, P3 brokové hlavně
  TDS.drawers.trpaslici_sipomet = {
    base(ctx, up) {
      const m = mainPath(up), c = lv(up, 2);
      softShadow(ctx, 0, 0, 21, 21);
      for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * PI / 2 + PI / 4); roundRect(ctx, 10, -3.6, 12, 7.2, 2); paint(ctx, '#57534e', 1.5); rivet(ctx, 19, 0, 1.3, '#d6d3d1'); ctx.restore(); }
      regPoly(ctx, 0, 0, 17, 8, PI / 8); paint(ctx, m.t >= 5 ? '#b8860b' : '#64748b', 2); regPoly(ctx, 0, 0, 13, 8, PI / 8); paint(ctx, '#334155', 1.4);
      for (let i = 0; i < 12; i++) { const q = i * TAU / 12; line(ctx, Math.cos(q) * 10.5, Math.sin(q) * 10.5, Math.cos(q) * 12.5, Math.sin(q) * 12.5); strokeA(ctx, '#94a3b8', 1.6, 1); }   // ozubený věnec
      if (c >= 1) { circlePath(ctx, -13.5, 9.5, 2.8); paint(ctx, '#b45309', 1); }
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), f = s.firing || 0, gold = m.t >= 5, met = gold ? '#facc15' : '#94a3b8', k = -f * 2;
      if (s.buffed) buffAura(ctx, 17);
      const tube = (y, len, w, col) => { roundRect(ctx, 4 + k, y - w / 2, len, w, 1); paint(ctx, col, 1.3); roundRect(ctx, 3 + k + len - 2, y - w / 2 - 0.8, 3, w + 1.6, 0.8); paint(ctx, shade(col, -0.2), 1); circlePath(ctx, 5 + k + len, y, w * 0.28); fillA(ctx, OUT, 1); };
      if (a >= 3) {   // krystalový paprskomet
        const col = a >= 5 ? '#ef4444' : a >= 4 ? '#a855f7' : '#38bdf8', L = a >= 5 ? 20 : a >= 4 ? 18 : 16;
        for (const sd of [-1, 1]) { roundRect(ctx, 2, sd * 5 - 1.6, L, 3.2, 1); paint(ctx, met, 1.3); for (let i = 0; i < 3; i++) { line(ctx, 6 + i * 4, sd * 3.4, 6 + i * 4, sd * 6.6); strokeA(ctx, '#b87333', 1.5, 1); } }
        glow(ctx, L - 3, 0, 8 + f * 4, col, 0.9); polyPath(ctx, [[L + 6, 0], [L - 2, -3.6], [4, -2.6], [4, 2.6], [L - 2, 3.6]]); paint(ctx, col, 1.4); polyPath(ctx, [[L + 6, 0], [L - 2, -3.6], [4, -2.6], [4, 0]]); fillA(ctx, '#fff', 0.45);
      } else if (b >= 3) {   // raketové trubky
        const big = b >= 5, ys = big ? [-5, 5] : b >= 4 ? [-7.5, -2.5, 2.5, 7.5] : [-5, 0, 5], w = big ? 7.5 : 4;
        for (const y of ys) { tube(y, big ? 14 : 12, w, b >= 4 && !big ? '#b91c1c' : met); ctx.save(); ctx.translate(17 + k + (big ? 3 : 0), y); polyPath(ctx, [[big ? 7 : 4, 0], [0, -w * 0.42], [0, w * 0.42]]); paint(ctx, big ? '#facc15' : '#ef4444', 1); ctx.restore(); }
      } else if (c >= 3) {   // krátké brokové hlavně
        const ys = c >= 5 ? [-9, -5.4, -1.8, 1.8, 5.4, 9] : c >= 4 ? [-7, -2.4, 2.4, 7] : [0];
        for (const y of ys) tube(y, c >= 4 ? 13 : 12, c >= 5 ? 3 : c >= 4 ? 3.8 : 8, met);
      } else { const L = a >= 1 ? 17 : 14; for (const y of [-2.6, 2.6]) tube(y, L, 2.6, met); tube(0, L + 1.5, 2.8, shade(met, 0.15)); if (a >= 2) lightning(ctx, 6, 0, L + 6, 0, 12, '#67e8f9', 0.9); }
      if (f > 0.1 && a < 3) { glow(ctx, 21, 0, 5 + f * 6, '#fdba74', 0.9); starPath(ctx, 21, 0, 2 + f * 4, 1.5, 6, 0.2); fillA(ctx, '#fff3b0', 0.9); }
      roundRect(ctx, -9, -7.5, 14, 15, 3); paint(ctx, gold ? '#92400e' : '#475569', 1.8); roundRect(ctx, -7.5, -6, 11, 4, 1.4); fillA(ctx, '#fff', 0.16);
      for (const [x, y] of [[3, -5.8], [3, 5.8], [-7, -5.8], [-7, 5.8]]) rivet(ctx, x, y, 1.1, '#e2e8f0');
      roundRect(ctx, -5, 7, 8, 4.6, 1); paint(ctx, '#7c4a1e', 1.2); for (let i = 0; i < 3; i++) { line(ctx, -3.5 + i * 2.5, 7.6, -3.5 + i * 2.5, 11); strokeA(ctx, c >= 2 ? '#fde047' : '#d6d3d1', 1.2, 1); }   // zásobník
      if (b >= 1) { roundRect(ctx, -1, -11, 8, 3.2, 1.3); paint(ctx, '#b87333', 1.1); circlePath(ctx, 7, -9.4, 1.4); paint(ctx, '#67e8f9', 0.8); }   // zaměřovač
      if (b >= 2) { regPoly(ctx, -9, -6, 3.4, 8, 0); paint(ctx, '#b87333', 1); circlePath(ctx, -9, -6, 1.2); fillA(ctx, OUT, 1); }
      if (c < 4) {   // trpaslík za zbraní
        figure(ctx, '#9a3412', '#f1c08f', { rx: 4.2, ry: 5.6, hr: 3 }); ellipsePath(ctx, 3, 0, 2.4, 3); paint(ctx, '#d97706', 0.9); circlePath(ctx, -0.5, 0, 3.5); paint(ctx, met, 1.1); line(ctx, -3.6, 0, 2.6, 0); strokeA(ctx, shade(met, -0.3), 1, 1);
      } else { circlePath(ctx, -2, 0, 4); paint(ctx, met, 1.3); circlePath(ctx, -0.5, 0, 1.9); paint(ctx, '#ef4444', 0.9); glow(ctx, -0.5, 0, 5, '#ef4444', 0.6); }
    },
  };

  /* ========================= STŘELY ========================= */
  const drop = (ctx, col, hi) => { glow(ctx, 0, 0, 9, col, 0.5); ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-3, -5.5, 2, -4.6); ctx.arc(2, 0, 4.6, -PI / 2, PI / 2); ctx.quadraticCurveTo(-3, 5.5, -12, 0); ctx.closePath(); paint(ctx, col, 1.3); ellipsePath(ctx, 2.5, -1.8, 1.7, 1); fillA(ctx, hi, 0.85); };
  const rocket = (ctx, r, body, nose) => { glow(ctx, -r * 2, 0, r * 1.5, '#fb923c', 0.9); polyPath(ctx, [[-r * 1.5, -r * 0.5], [-r * 3.1, 0], [-r * 1.5, r * 0.5]]); fillA(ctx, '#fde047', 0.95); for (const sd of [-1, 1]) { polyPath(ctx, [[-r * 1.5, sd * r * 0.5], [-r * 2, sd * r * 1.3], [-r * 0.5, sd * r * 0.6]]); paint(ctx, nose, 1); } roundRect(ctx, -r * 1.6, -r * 0.65, r * 2.6, r * 1.3, r * 0.2); paint(ctx, body, 1.3); polyPath(ctx, [[r * 2, 0], [r, -r * 0.65], [r, r * 0.65]]); paint(ctx, nose, 1.1); };
  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {
    rang(ctx) { rang(ctx, 8.5, '#b45309', '#fde68a'); },
    rangHot(ctx) { glow(ctx, 0, 0, 13, '#fb923c', 0.6); rang(ctx, 8.5, '#9a3412', '#fbbf24'); },
    rangHeavy(ctx) { rang(ctx, 12, '#57534e', '#f97316'); },
    rangKing(ctx) { glow(ctx, 0, 0, 20, '#fb923c', 0.7); rang(ctx, 15, '#facc15', '#dc2626'); },
    glaive(ctx) { glaive(ctx, 9, false); },
    medGlob(ctx) { drop(ctx, '#fbbf24', '#fffbeb'); },
    medAcid(ctx) { drop(ctx, '#a3e635', '#f7fee7'); },
    miniDart(ctx) { line(ctx, -14, 0, -4, 0); strokeA(ctx, '#e2e8f0', 1.6, 0.4); line(ctx, -5, 0, 4, 0); strokeOutlined(ctx, 1.4, '#94a3b8'); polyPath(ctx, [[9, 0], [2.5, -2.6], [2.5, 2.6]]); paint(ctx, '#e2e8f0', 0.9); },
    laserBolt(ctx) { glow(ctx, 0, 0, 13, '#38bdf8', 0.8); line(ctx, -12, 0, 11, 0); strokeA(ctx, '#0ea5e9', 5, 0.8); line(ctx, -10, 0, 10, 0); strokeA(ctx, '#f0f9ff', 2.2, 1); },
    hydra(ctx) { rocket(ctx, 4.6, '#e2e8f0', '#ef4444'); },
    madRocket(ctx) { rocket(ctx, 7.4, '#475569', '#facc15'); },
  });
})();
