/* td-super-e.js — Super grafika (td_gfx '2'): Toulavý střelec, Strážce nebes a Trpasličí slizosav, jejich střely a doplňky.
 * Registruje do window.TDSS: drawers[id] = { base, turret } a <id>Extra(ctx, kind, x, y, ang, ts, s):
 *   toulavy_strelecExtra: mark · strazce_nebesExtra: rod, vortex, remains · trpaslici_slizosavExtra: vac (s.up), saw (s.r), suck (s.r, s.cone). */
(function () {
  'use strict';
  const TDS = window.TDSS || (window.TDSS = {});
  const H = TDS._h; if (!H) return;
  const { OUT, PI, TAU, shade, lv, mainPath, circlePath, ellipsePath, polyPath, regPoly, starPath, roundRect, line, paint, fillA, strokeA, strokeOutlined, softShadow, glow, rivet, gem, flame3, puff, lightning, buffAura, stoneRing, figure, arm } = H;

  /* ========================= TOULAVÝ STŘELEC ========================= */
  // P1 dva revolvery (až zlaté hlavně), P2 puška s dalekohledem (až věčný lovec s hvězdou), P3 brokovnice a oheň mstitele
  function revolver(ctx, y, len, col, f) {
    roundRect(ctx, 3, y - 1.9, 4.5, 3.8, 1); paint(ctx, '#6b4320', 1);
    roundRect(ctx, 6, y - 1.5, len, 3, 1); paint(ctx, col, 1.1);
    circlePath(ctx, 8, y, 2.2); paint(ctx, shade(col, -0.2), 0.9);
    if (f > 0) { glow(ctx, 8 + len, y, 6 * f + 2, '#fde047', 0.9); starPath(ctx, 8 + len, y, 4 * f + 1, 1.5, 5, 0.3); ctx.fillStyle = '#fff3b0'; ctx.fill(); }
  }
  TDS.drawers.toulavy_strelec = {
    base(ctx, up) {
      const m = mainPath(up), c = lv(up, 2);
      softShadow(ctx, 0, 0, 18, 18);
      regPoly(ctx, 0, 0, 18, 8, PI / 8); paint(ctx, '#8b5a2b', 2);
      ctx.save(); regPoly(ctx, 0, 0, 17, 8, PI / 8); ctx.clip();
      for (let x = -18; x < 18; x += 4.5) { line(ctx, x, -18, x, 18); strokeA(ctx, '#4b2e14', 1, 0.8); }
      ellipsePath(ctx, -4, -4, 15, 11, 0.5); fillA(ctx, '#fff', 0.1); ctx.restore();
      for (let i = 0; i < 8; i++) { const a = PI / 8 + i * TAU / 8; rivet(ctx, Math.cos(a) * 15.6, Math.sin(a) * 15.6, 1.1, m.t >= 5 ? '#facc15' : '#a8a29e'); }
      circlePath(ctx, -11, 11, 4); paint(ctx, '#7c4a21', 1.3); circlePath(ctx, -11, 11, 2.4); strokeA(ctx, '#d6b98c', 0.9, 1);   // soudek
      if (m.p === 1 && m.t >= 4) { ctx.save(); ctx.translate(11, 11); ctx.rotate(0.2); roundRect(ctx, -4, -5, 8, 10, 0.8); paint(ctx, '#f5e6c0', 1); line(ctx, -2.4, -3, 2.4, -3); strokeA(ctx, '#7f1d1d', 1, 1); circlePath(ctx, 0, 1, 1.8); ctx.fillStyle = '#65a30d'; ctx.fill(); ctx.restore(); }   // plakát odměny
      if (c >= 4) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; ctx.save(); ctx.translate(Math.cos(a) * 17, Math.sin(a) * 17); ctx.rotate(a); flame3(ctx, m.t >= 5 ? 9 : 6, 3); ctx.restore(); }
      if (m.p === 0 && m.t >= 4) for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(8 + (i % 3) * 3.5, 9 + (i % 2) * 4); ctx.rotate(i); roundRect(ctx, -2, -0.8, 4, 1.6, 0.6); paint(ctx, '#facc15', 0.6); ctx.restore(); }   // nábojnice
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), f = s.firing || 0;
      if (s.buffed) buffAura(ctx, 15);
      ctx.scale(1.25, 1.25);
      const coat = m.p === 2 && m.t >= 3 ? '#7f1d1d' : m.p === 1 && m.t >= 3 ? (m.t >= 5 ? '#312e81' : '#3f4a3c') : m.p === 0 && m.t >= 5 ? '#c2410c' : '#92400e';
      if (m.t >= 5) glow(ctx, 0, 0, 13, m.p === 1 ? '#a5b4fc' : m.p === 2 ? '#f87171' : '#fdba74', 0.55);
      ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.quadraticCurveTo(-9, -9, -12, -4); ctx.lineTo(-10, 0); ctx.lineTo(-12.5, 4); ctx.quadraticCurveTo(-9, 9, 0, 6.5); ctx.closePath(); paint(ctx, shade(coat, -0.15), 1.5);   // pončo
      for (const k of [-7, -4.4]) { ctx.beginPath(); ctx.moveTo(k, -7.4); ctx.quadraticCurveTo(k - 2, 0, k, 7.4); strokeA(ctx, m.t >= 4 ? '#facc15' : '#fde68a', 1.1, 0.9); }
      const gold = m.t >= 5;
      if (m.p === 1 && m.t >= 3) {   // dlouhá puška s dalekohledem
        arm(ctx, 0, -5, 7, -1, coat); arm(ctx, 0, 5, 5, 1.5, coat);
        roundRect(ctx, -3, -1.6, 9, 3.2, 1); paint(ctx, '#6b4320', 1.1); roundRect(ctx, 5, -1.1, 14 - f * 2, 2.2, 0.7); paint(ctx, gold ? '#facc15' : '#64748b', 1.1);
        roundRect(ctx, 5, -3.6, 6, 2, 0.9); paint(ctx, '#1e293b', 0.9); circlePath(ctx, 11, -2.6, 1.1); ctx.fillStyle = '#67e8f9'; ctx.fill();
        if (f > 0) glow(ctx, 19, 0, 7 * f + 2, gold ? '#fde047' : '#fdba74', 1);
      } else if (m.p === 2 && m.t >= 3) {   // brokovnice
        arm(ctx, 0, -5, 7, -1, coat); arm(ctx, 0, 5, 6, 1.5, coat);
        roundRect(ctx, 0, -2, 7, 4, 1); paint(ctx, '#6b4320', 1.1);
        for (const sd of [-1, 1]) { roundRect(ctx, 6, sd * 1.5 - 1.4, 10 - f * 2, 2.8, 0.6); paint(ctx, gold ? '#b91c1c' : '#57534e', 1); circlePath(ctx, 16 - f * 2, sd * 1.5, 0.9); ctx.fillStyle = OUT; ctx.fill(); }
        if (f > 0) { ctx.save(); ctx.translate(15, 0); flame3(ctx, 9 * f + 3, 6); ctx.restore(); }
      } else {
        arm(ctx, 0, -5.5, 5, -4.6, coat); arm(ctx, 0, 5.5, 5, 4.6, coat);
        const col = a >= 5 ? '#facc15' : a >= 3 ? '#cbd5e1' : '#78716c', L = a >= 4 ? 9.5 : a >= 1 ? 7.5 : 6.5;
        revolver(ctx, -4.6, L, col, f); revolver(ctx, 4.6, L, col, f);
      }
      figure(ctx, coat, '#f3d2b3', { rx: 4.4, ry: 6, hr: 3.3 });
      // klobouk shora: krempa a dýnko
      const hat = m.p === 1 && m.t >= 5 ? '#1e1b4b' : m.p === 2 && c >= 3 ? '#1c1917' : '#78350f';
      ellipsePath(ctx, 0.6, 0, 5.4, 6.8); paint(ctx, hat, 1.4);
      ellipsePath(ctx, 0.2, 0, 2.9, 3.4); paint(ctx, shade(hat, 0.14), 1);
      ellipsePath(ctx, 0.2, 0, 2.9, 3.4); strokeA(ctx, gold ? '#facc15' : b >= 2 ? '#67e8f9' : c >= 2 ? '#ef4444' : '#d6b98c', 1, 1);
      if (b >= 4 || gold) { starPath(ctx, 4, 0, 1.8, 0.8, 5, 0); ctx.fillStyle = '#fde047'; ctx.fill(); }
    },
  };
  TDS.toulavy_strelecExtra = function (ctx, kind, x, y, ang, ts) {
    if (kind !== 'mark') return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ts / 900);
    circlePath(ctx, 0, 0, 13); strokeA(ctx, OUT, 3.4, 0.55); circlePath(ctx, 0, 0, 13); strokeA(ctx, '#facc15', 1.8, 1);
    for (let i = 0; i < 4; i++) { ctx.rotate(PI / 2); polyPath(ctx, [[8, 0], [15, -2.6], [15, 2.6]]); paint(ctx, '#ef4444', 1); }
    ctx.restore();
  };

  /* ========================= STRÁŽCE NEBES ========================= */
  // P1 vítr (věštec dálek), P2 blesky (vládce bouře), P3 mráz (milost zimy)
  const SKY = [['#5eead4', '#0f766e', '#ecfeff'], ['#60a5fa', '#1e3a8a', '#fde047'], ['#bae6fd', '#0369a1', '#ffffff']];
  TDS.drawers.strazce_nebes = {
    base(ctx, up) {
      const m = mainPath(up), K = SKY[m.p], t = m.t;
      softShadow(ctx, 0, 0, 17, 17);
      stoneRing(ctx, 17, t >= 3 ? shade(K[0], -0.15) : '#9fb0c3', 12, 57);
      circlePath(ctx, 0, 0, 12.5); paint(ctx, t >= 3 ? ['#a7d8cf', '#a9bfe6', '#c9dcec'][m.p] : '#b9cde0', 1.5);
      circlePath(ctx, 0, 0, 10.6); strokeA(ctx, K[1], 1, 0.45);
      if (t >= 3) for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + PI / 4, x = Math.cos(a) * 16, y = Math.sin(a) * 16;
        if (m.p === 0) { ctx.beginPath(); ctx.arc(x, y, 4, a, a + 4.4); strokeOutlined(ctx, 1.4, K[2]); }
        else if (m.p === 1) { roundRect(ctx, x - 1.7, y - 1.7, 3.4, 3.4, 0.7); paint(ctx, '#facc15', 1); if (t >= 4) { const n = a + PI / 2; lightning(ctx, x, y, Math.cos(n) * 16, Math.sin(n) * 16, 40 + i, '#fde047', 0.7); } }
        else { polyPath(ctx, [[x - 2.2, y + 2.5], [x, y - 5 - t * 0.5], [x + 2.2, y + 2.5]]); paint(ctx, '#e0f2fe', 1.1); }
      }
      if (t >= 5) { circlePath(ctx, 0, 0, 20.5); strokeA(ctx, K[0], 2, 0.6); }
    },
    turret(ctx, up, s) {
      const a = lv(up, 0), b = lv(up, 1), c = lv(up, 2), m = mainPath(up), K = SKY[m.p], t = m.t, f = s.firing || 0;
      if (s.buffed) buffAura(ctx, 15);
      ctx.scale(1.25, 1.25);
      if (t >= 4) glow(ctx, 0, 0, t >= 5 ? 14 : 11, K[0], 0.55);
      const robe = t >= 3 ? K[1] : '#0284c7';
      // křídla pláště
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, sd * 3); ctx.quadraticCurveTo(-5, sd * (8 + t), -12 - (t >= 5 ? 3 : 0), sd * (7 + t * 0.5)); ctx.quadraticCurveTo(-8, sd * 3, -9, 0); ctx.lineTo(0, 0); ctx.closePath(); paint(ctx, t >= 3 ? shade(K[0], m.p === 2 ? 0.2 : 0) : '#7dd3fc', 1.4);
        line(ctx, -1, sd * 3, -10, sd * (6 + t * 0.4)); strokeA(ctx, '#fff', 0.9, 0.6);
      }
      if (a >= 2) { ctx.beginPath(); ctx.moveTo(-3, 2); ctx.quadraticCurveTo(-10, 5, -14, 1); strokeOutlined(ctx, 1.3, '#2dd4bf'); }   // šerpa
      arm(ctx, 0, -5, 7.5, -1.5, robe); arm(ctx, 0, 5, 2 - f * 1.5, 1.2, robe);
      // luk
      const R = 9 + (t >= 4 ? 1.5 : 0), bow = t >= 3 ? (m.p === 1 ? '#facc15' : m.p === 2 ? '#e0f2fe' : '#ccfbf1') : '#a16207', bx = 2.5;
      ctx.beginPath(); ctx.arc(bx, 0, R, -1.15, 1.15); strokeOutlined(ctx, 2, bow);
      const tx = bx + Math.cos(1.15) * R, ty = Math.sin(1.15) * R, pull = f > 0 ? tx : 1.5;
      ctx.beginPath(); ctx.moveTo(tx, -ty); ctx.lineTo(pull, 0); ctx.lineTo(tx, ty); strokeA(ctx, b >= 1 ? '#93c5fd' : '#f8fafc', 0.9, 1);
      if (!f) { line(ctx, 1.5, 0, bx + R + 2, 0); strokeOutlined(ctx, 0.9, K[0]); polyPath(ctx, [[bx + R + 5, 0], [bx + R + 1, -2], [bx + R + 1, 2]]); paint(ctx, c >= 1 ? '#e0f2fe' : b >= 2 ? '#fde047' : '#e2e8f0', 0.9); }
      if (m.p === 1 && t >= 3) { lightning(ctx, tx, -ty, bx + R, -2, 11, '#fde047', 0.7); lightning(ctx, tx, ty, bx + R, 2, 12, '#fde047', 0.7); }
      figure(ctx, robe, '#f3d2b3', { rx: 4.2, ry: 5.6, hr: 3.3, trim: t >= 5 ? '#fde047' : null });
      ctx.beginPath(); ctx.arc(-0.2, 0, 3.7, PI * 0.45, PI * 1.55); ctx.closePath(); paint(ctx, t >= 3 ? shade(K[0], -0.1) : '#38bdf8', 1.1);   // kapuce
      if (c >= 2) for (const sd of [-1, 1]) { circlePath(ctx, -1.5, sd * 5, 1.9); paint(ctx, '#e0f2fe', 0.8); }   // kožešina
      if (m.p === 1 && t >= 3) for (const sd of [-1, 1]) rivet(ctx, -1, sd * 5.2, 1.5, '#facc15');
      if (t >= 5) gem(ctx, 2.2, 0, 1.9, K[0]);
    },
  };
  TDS.strazce_nebesExtra = function (ctx, kind, x, y, ang, ts) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 'rod') {
      glow(ctx, 0, 0, 13, '#60a5fa', 0.5 + Math.sin(ts / 120) * 0.2);
      line(ctx, 0, 4, 4, -13); strokeOutlined(ctx, 1.4, '#facc15');
      polyPath(ctx, [[4, -13], [9, -14], [6, -9]]); paint(ctx, '#93c5fd', 0.9);
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + ts / 500; lightning(ctx, 0, 3, Math.cos(a) * 12, 3 + Math.sin(a) * 9, Math.floor(ts / 90) + i, '#bfdbfe', 0.7); }
    } else if (kind === 'vortex') {
      circlePath(ctx, 0, 0, 24); fillA(ctx, '#5eead4', 0.16);
      for (let i = 0; i < 4; i++) { const a = -ts / 140 + i * TAU / 4; ctx.beginPath(); for (let k = 0; k <= 10; k++) { const q = a + k * 0.24, r = 5 + k * 1.9; ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r); } strokeOutlined(ctx, 1.7, i % 2 ? '#ecfeff' : '#5eead4'); }
      circlePath(ctx, 0, 0, 4); paint(ctx, '#0f766e', 1);
    } else if (kind === 'remains') {
      ellipsePath(ctx, 0, 2, 15, 10); fillA(ctx, '#bae6fd', 0.45);
      for (const [px, py, h, r] of [[-7, 3, 9, -0.4], [0, 1, 13, 0.05], [6, 4, 9, 0.45]]) { ctx.save(); ctx.translate(px, py); ctx.rotate(r); polyPath(ctx, [[-3, 2], [0, -h], [3, 2]]); paint(ctx, '#7dd3fc', 1.1); polyPath(ctx, [[-3, 2], [0, -h], [0, 2]]); fillA(ctx, '#fff', 0.5); ctx.restore(); }
    }
    ctx.restore();
  };

  /* ========================= TRPASLIČÍ SLIZOSAV ========================= */
  // P1 trychtýř na obry (fialový), P2 šrotožrout se zubatou tlamou (zelený, pak rozžhavený), P3 létající stroj s vrtulemi (rudý)
  function slizosavStroj(ctx, up, f, ts) {
    const m = mainPath(up), t = m.t, b = lv(up, 1), c = lv(up, 2), fly = m.p === 2 && t >= 3;
    const body = m.p === 0 && t >= 3 ? '#6d28d9' : m.p === 1 && t >= 5 ? '#9a3412' : m.p === 1 && t >= 3 ? '#4d7c0f' : fly ? (t >= 5 ? '#1c1917' : t >= 4 ? '#b91c1c' : '#b45309') : '#0f766e';
    const metal = t >= 5 ? '#facc15' : '#c08a4a';
    if (t >= 5) glow(ctx, 0, 0, 19, m.p === 0 ? '#a78bfa' : m.p === 1 ? '#fb923c' : '#fde047', 0.5);
    if (fly) for (const [x, y] of [[-10, -12], [-10, 12], [8, -12], [8, 12]]) {   // vrtule
      line(ctx, 0, 0, x, y); strokeOutlined(ctx, 2, '#57534e'); circlePath(ctx, x, y, 6.5); fillA(ctx, '#e5e7eb', 0.4); circlePath(ctx, x, y, 6.5); strokeA(ctx, OUT, 1, 0.8);
      const a = ts / 45 + x; line(ctx, x - Math.cos(a) * 6, y - Math.sin(a) * 6, x + Math.cos(a) * 6, y + Math.sin(a) * 6); strokeA(ctx, '#f8fafc', 1.8, 0.9); rivet(ctx, x, y, 1.4, metal);
    }
    // nádrž se slizem
    const R = 7.5 + (c >= 2 ? 1.5 : 0);
    circlePath(ctx, -8, 0, R); paint(ctx, '#bbf7d0', 1.7); circlePath(ctx, -8, 0, R - 1.8); ctx.fillStyle = m.p === 1 && t >= 5 ? '#f97316' : '#4ade80'; ctx.fill();
    for (let i = 0; i < 4; i++) { circlePath(ctx, -8 + Math.cos(ts / 400 + i * 1.7) * 3.6, Math.sin(ts / 330 + i * 2.1) * 3.6, 1.3); fillA(ctx, '#fff', 0.55); }
    ellipsePath(ctx, -10.2, -2.6, 2, 3, 0.6); fillA(ctx, '#fff', 0.5);
    // trup a trpaslík
    roundRect(ctx, -3.5, -8, 11, 16, 3.5); paint(ctx, body, 1.7); roundRect(ctx, -2.5, -7, 9, 5, 2); fillA(ctx, '#fff', 0.16);
    for (const sd of [-1, 1]) rivet(ctx, 5, sd * 6, 1.1, metal);
    circlePath(ctx, 0.5, 0, 4); paint(ctx, metal, 1.3); circlePath(ctx, 1.9, 0, 2.5); ctx.fillStyle = '#f3d2b3'; ctx.fill();
    ctx.beginPath(); ctx.arc(2.2, 0, 2.8, -1.1, 1.1); ctx.closePath(); paint(ctx, '#ea580c', 0.7);   // vous
    // hubice
    const nozzle = (an, L, w) => {
      ctx.save(); ctx.translate(6, 0); ctx.rotate(an);
      roundRect(ctx, 0, -2.6, L, 5.2, 1.5); paint(ctx, '#57534e', 1.3); for (let i = 2; i < L; i += 2.6) { line(ctx, i, -2.4, i, 2.4); strokeA(ctx, '#a8a29e', 0.8, 1); }
      polyPath(ctx, [[L - 1, -3], [L + 6, -w], [L + 6, w], [L - 1, 3]]); paint(ctx, metal, 1.5);
      ellipsePath(ctx, L + 6, 0, 2, w); paint(ctx, m.p === 0 && t >= 3 ? '#2e1065' : m.p === 1 && t >= 5 ? '#7c2d12' : '#1c1917', 1.3);
      if (m.p === 0 && t >= 3) { ellipsePath(ctx, L + 6, 0, 1.1, w * 0.6); strokeA(ctx, '#c4b5fd', 1.1, 0.9); }
      if (b >= 2) for (let i = -2; i <= 2; i++) { const y = i * w * 0.4; polyPath(ctx, [[L + 6, y - 1.3], [L + 9.4, y], [L + 6, y + 1.3]]); paint(ctx, t >= 5 && m.p === 1 ? '#fde047' : '#e5e7eb', 0.7); }   // zuby
      ctx.restore();
    };
    const L = 6 + (c >= 1 ? 3 : 0) - f * 1.2, w = 6 + (b >= 1 ? 2 : 0) + (lv(up, 0) >= 1 ? 1 : 0);
    if (m.p === 0 && t >= 5) { nozzle(-0.75, L - 2, w * 0.65); nozzle(0.75, L - 2, w * 0.65); }
    nozzle(0, L, w);
    if (m.p === 1 && t >= 4) { roundRect(ctx, -6, -13.5, 9, 5, 1.2); paint(ctx, '#78716c', 1.2); roundRect(ctx, 2, -12.6, 6, 3.2, 0.8); paint(ctx, '#44403c', 1); }   // dělo na kostky
    if (m.p === 2 && t >= 4) for (const sd of [-1, 1]) { ctx.save(); ctx.translate(-14, sd * 5); ctx.rotate(PI); flame3(ctx, 6 + Math.sin(ts / 60) * 1.5, 2.6); ctx.restore(); }
  }
  TDS.drawers.trpaslici_slizosav = {
    base(ctx, up) {
      const m = mainPath(up), t = m.t;
      softShadow(ctx, 0, 0, 22, 22);
      regPoly(ctx, 0, 0, 22, 10, PI / 10); paint(ctx, '#7d8791', 2.1); regPoly(ctx, 0, 0, 17.5, 10, PI / 10); paint(ctx, '#565f69', 1.3);
      for (let i = 0; i < 10; i++) { const a = PI / 10 + i * TAU / 10; rivet(ctx, Math.cos(a) * 19.4, Math.sin(a) * 19.4, 1.2, t >= 5 ? '#facc15' : '#c08a4a'); }
      if (m.p === 1 && t >= 3) for (const [x, y] of [[-13, 12], [-8, 15], [-15, 7]]) { roundRect(ctx, x - 2, y - 2, 4.4, 4.4, 0.8); paint(ctx, '#94a3b8', 0.9); }   // šrot
      if (m.p === 2 && t >= 3) { circlePath(ctx, 0, 0, 13); strokeA(ctx, '#facc15', 1.8, 0.9); line(ctx, -5, -6, -5, 6); strokeA(ctx, '#facc15', 2, 0.9); line(ctx, 5, -6, 5, 6); strokeA(ctx, '#facc15', 2, 0.9); line(ctx, -5, 0, 5, 0); strokeA(ctx, '#facc15', 2, 0.9); }   // přistávací plocha
    },
    turret(ctx, up, s) {
      if (s.buffed) buffAura(ctx, 19);
      if (mainPath(up).p === 2 && lv(up, 2) >= 3 && s.away) return;   // stroj právě létá nad mapou
      ctx.scale(1.15, 1.15);
      slizosavStroj(ctx, up, s.firing || 0, 0);
    },
  };
  TDS.trpaslici_slizosavExtra = function (ctx, kind, x, y, ang, ts, s) {
    s = s || {}; ctx.save(); ctx.translate(x, y);
    if (kind === 'vac') { ctx.save(); ctx.globalAlpha = 0.2; ellipsePath(ctx, 8, 14, 19, 11); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); ctx.rotate(ang); slizosavStroj(ctx, s.up || [0, 0, 3], 0, ts); }
    else if (kind === 'saw') {
      const r = s.r || 62; ctx.rotate(ts / 110);
      circlePath(ctx, 0, 0, r); fillA(ctx, '#fde047', 0.1);
      starPath(ctx, 0, 0, r, r * 0.84, 16, 0); ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.globalAlpha = 0.5; ctx.stroke(); ctx.restore(); strokeA(ctx, '#fef9c3', 2.2, 0.9);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, r * (0.4 + i * 0.17), i * 2, i * 2 + 2.6); strokeA(ctx, '#e5e7eb', 2, 0.6); }
    } else if (kind === 'suck') {
      const r = s.r || 120, h = (s.cone || 1.2) / 2; ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, -h, h); ctx.closePath(); fillA(ctx, '#a7f3d0', 0.13);
      for (let i = 0; i < 4; i++) { const k = 1 - ((ts / 700 + i / 4) % 1), q = r * k; if (q < 14) continue; ctx.beginPath(); ctx.arc(0, 0, q, -h * 0.85, h * 0.85); strokeA(ctx, '#ecfdf5', 2, 0.5 * (1 - k) + 0.1); }
    }
    ctx.restore();
  };

  /* ========================= STŘELY ========================= */
  const arrow = (ctx, col, tip, trail) => {
    line(ctx, -16, 0, -6, 0); strokeA(ctx, trail, 4.5, 0.35); line(ctx, -9, 0, 6, 0); strokeOutlined(ctx, 1.5, col);
    for (const sd of [-1, 1]) { polyPath(ctx, [[-10, 0], [-13, sd * 3.4], [-6, 0]]); paint(ctx, trail, 0.8); }
    polyPath(ctx, [[12, 0], [4.5, -3.6], [6, 0], [4.5, 3.6]]); paint(ctx, tip, 1.1);
  };
  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {
    bullet(ctx) { line(ctx, -14, 0, -3, 0); strokeA(ctx, '#fde68a', 2.4, 0.5); ellipsePath(ctx, 0, 0, 4.6, 2); paint(ctx, '#d6a24a', 1.1); },
    bulletGold(ctx) { glow(ctx, 0, 0, 13, '#fde047', 0.9); line(ctx, -21, 0, -4, 0); strokeA(ctx, '#fef08a', 5, 0.6); ellipsePath(ctx, 1, 0, 9, 4); paint(ctx, '#facc15', 1.5); ellipsePath(ctx, 1, -1.3, 5, 1.2); fillA(ctx, '#fff', 0.75); },
    pellet(ctx) { line(ctx, -8, 0, 0, 0); strokeA(ctx, '#fb923c', 2, 0.5); circlePath(ctx, 0, 0, 2.3); paint(ctx, '#a8a29e', 1); },
    skyArrow(ctx) { arrow(ctx, '#38bdf8', '#e0f2fe', '#7dd3fc'); },
    skyBolt(ctx) { glow(ctx, 2, 0, 12, '#60a5fa', 0.8); arrow(ctx, '#3b82f6', '#fde047', '#93c5fd'); lightning(ctx, -12, 0, 8, 0, 77, '#fef08a', 0.8); },
    skyIce(ctx) { glow(ctx, 2, 0, 10, '#bae6fd', 0.7); arrow(ctx, '#bae6fd', '#ffffff', '#e0f2fe'); },
    scrapCube(ctx) { ctx.rotate(0.3); roundRect(ctx, -8, -8, 16, 16, 2); paint(ctx, '#64748b', 1.8); roundRect(ctx, -6, -6, 6, 5, 1); paint(ctx, '#4ade80', 0.9); roundRect(ctx, 1, 0, 5, 6, 1); paint(ctx, '#c08a4a', 0.9); line(ctx, -7, 2, 7, -3); strokeA(ctx, '#cbd5e1', 1.2, 0.9); rivet(ctx, 5, -5, 1.2, '#e5e7eb'); },
    moltenCube(ctx) { glow(ctx, 0, 0, 16, '#f97316', 0.9); ctx.rotate(0.3); roundRect(ctx, -8, -8, 16, 16, 2.5); paint(ctx, '#9a3412', 1.8); line(ctx, -7, -3, 0, 1); ctx.lineTo(3, -6); ctx.moveTo(0, 1); ctx.lineTo(2, 7); strokeA(ctx, '#fde047', 2, 1); },
  });
  void puff;
})();
