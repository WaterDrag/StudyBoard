/**
 * Obrana království - Kreslící knihovna (Část G: tři nové věže) — od Gemini
 * Toulavý střelec (toulavy_strelec), Strážce nebes (strazce_nebes), Trpasličí slizosav (trpaslici_slizosav),
 * jejich 8 střel (bullet, bulletGold, pellet, skyArrow, skyBolt, skyIce, scrapCube, moltenCube)
 * a doplňky (<id>Extra: mark, rod, vortex, remains, vac, saw, suck).
 */
(function () {
  'use strict';
  const TDS = window.TDS || (window.TDS = {});

  // Lokální konstanty kresleného fantasy stylu
  const OUTLINE = '#111111';
  const SHADOW_COL = 'rgba(10, 15, 8, 0.28)';
  const PI = Math.PI;
  const TAU = PI * 2;

  // Lokální mezipaměť pro statické podklady vybraných doplňků
  const localCache = new Map();

  // ============================================================================
  // LOKÁLNÍ POMOCNÉ FUNKCE (Seedovaná náhoda, Tvary, Stíny, Odlesky, Materiály)
  // ============================================================================

  let m_w = 123456789;
  let m_z = 987654321;
  const mask = 0xffffffff;

  function seed(i) {
    m_w = (123456789 + i) & mask;
    m_z = (987654321 - i) & mask;
  }

  function rand() {
    m_z = (36969 * (m_z & 65535) + (m_z >> 16)) & mask;
    m_w = (18000 * (m_w & 65535) + (m_w >> 16)) & mask;
    const result = ((m_z << 16) + (m_w & 65535)) >>> 0;
    return result / 4294967296;
  }

  function getCachedCanvas(key, w, h, drawFn) {
    let c = localCache.get(key);
    let lost = false;
    if (c) {
      try {
        const g = c.getContext('2d');
        lost = Boolean(g && g.isContextLost && g.isContextLost());
      } catch (_) {
        lost = true;
      }
    }
    if (!c || lost) {
      c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(w));
      c.height = Math.max(1, Math.ceil(h));
      const cctx = c.getContext('2d');
      cctx.translate(c.width * 0.5, c.height * 0.5);
      drawFn(cctx);
      localCache.set(key, c);
    }
    return c;
  }

  /**
   * Vlastní zaoblený obdélník pomocí kvadratických křivek
   */
  function rr(ctx, x, y, w, h, r) {
    if (w < 0) { x += w; w = -w; }
    if (h < 0) { y += h; h = -h; }
    const maxR = Math.min(w, h) * 0.5;
    const rad = Math.max(0, Math.min(r || 0, maxR));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function fillAndStroke(ctx, fillStyle, strokeStyle = OUTLINE, lineWidth = 2) {
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle && lineWidth > 0) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  function drawShape(ctx, pathFn, fillStyle, strokeStyle = OUTLINE, lineWidth = 2, hasShadow = true, shX = 2.5, shY = 3) {
    if (hasShadow) {
      ctx.save();
      ctx.translate(shX, shY);
      ctx.beginPath();
      pathFn(ctx);
      ctx.fillStyle = SHADOW_COL;
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    fillAndStroke(ctx, fillStyle, strokeStyle, lineWidth);
    ctx.restore();
  }

  function drawHighlight(ctx, pathFn, fillStyle) {
    ctx.save();
    ctx.beginPath();
    pathFn(ctx);
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }

  function drawDisk(ctx, x, y, r, fill, stroke = OUTLINE, lw = 2, hasShadow = true, hiFill = null) {
    drawShape(ctx, c => c.arc(x, y, r, 0, TAU), fill, stroke, lw, hasShadow);
    if (hiFill) {
      drawHighlight(ctx, c => c.arc(x - r * 0.22, y - r * 0.22, r * 0.58, 0, TAU), hiFill);
    }
  }

  function drawBox(ctx, x, y, w, h, r, fill, stroke = OUTLINE, lw = 2, hasShadow = true, hiFill = null) {
    drawShape(ctx, c => rr(c, x, y, w, h, r), fill, stroke, lw, hasShadow);
    if (hiFill) {
      drawHighlight(ctx, c => rr(c, x + 1.4, y + 1.4, Math.max(1, w - 2.8), Math.max(1, h * 0.38), r * 0.6), hiFill);
    }
  }

  function polyPath(ctx, x, y, r, sides, rotOffset = 0) {
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i * TAU) / sides;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawGem(ctx, x, y, r, baseCol, hiCol, sides = 6, rot = 0) {
    drawShape(ctx, c => polyPath(c, x, y, r, sides, rot), baseCol, OUTLINE, 1.5, false);
    drawHighlight(ctx, c => c.arc(x - r * 0.24, y - r * 0.24, r * 0.42, 0, TAU), hiCol);
  }

  function drawStar(ctx, x, y, rOuter, rInner, points, fill, stroke = OUTLINE, lw = 1.5, rot = 0) {
    drawShape(ctx, c => {
      for (let i = 0; i < points * 2; i++) {
        const a = rot + (i * PI) / points;
        const rad = i % 2 === 0 ? rOuter : rInner;
        const px = x + Math.cos(a) * rad;
        const py = y + Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    }, fill, stroke, lw, false);
  }

  function drawRivet(ctx, x, y, r = 1.3, col = '#cfd8dc') {
    drawDisk(ctx, x, y, r, col, OUTLINE, 1.0, false);
    drawHighlight(ctx, c => c.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU), '#ffffff');
  }

  /**
   * Kamenný kruhový podstavec s obrubníky, odleskem shora zleva a prasklinou
   */
  function drawStoneCircleBase(ctx, r, baseCol, blockCol, hiCol, crackSeed = 1) {
    drawDisk(ctx, 0, 0, r, baseCol, OUTLINE, 2.2, true);
    drawHighlight(ctx, c => c.arc(-r * 0.14, -r * 0.14, r * 0.76, 0, TAU), hiCol);

    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const a1 = (i / segs) * TAU + 0.05;
      const a2 = ((i + 1) / segs) * TAU - 0.05;
      const isLit = i >= 3 && i <= 6;
      drawShape(ctx, c => {
        c.arc(0, 0, r, a1, a2);
        c.arc(0, 0, r * 0.74, a2, a1, true);
        c.closePath();
      }, isLit ? hiCol : blockCol, OUTLINE, 1.5, false);
    }

    seed(crackSeed);
    ctx.save();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.38)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    const ox = (rand() - 0.5) * 3;
    const oy = (rand() - 0.5) * 3;
    ctx.moveTo(-r * 0.32 + ox, -r * 0.12 + oy);
    ctx.lineTo(ox, r * 0.08 + oy);
    ctx.lineTo(r * 0.26 + ox, -r * 0.18 + oy);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Dřevěná podlaha z prken s hřebíky
   */
  function drawWoodDeckBase(ctx, r, woodCol, woodHi, rimCol) {
    drawDisk(ctx, 0, 0, r, rimCol, OUTLINE, 2.2, true);
    drawDisk(ctx, 0, 0, r - 2.4, woodCol, OUTLINE, 1.6, false, woodHi);

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 2.5, 0, TAU);
    ctx.clip();

    ctx.strokeStyle = 'rgba(17, 17, 17, 0.38)';
    ctx.lineWidth = 1.3;
    for (let py = -r + 5.5; py <= r - 5.5; py += 6) {
      ctx.beginPath();
      ctx.moveTo(-r, py);
      ctx.lineTo(r, py);
      ctx.stroke();
    }
    ctx.restore();

    for (const nx of [-r * 0.52, r * 0.52]) {
      for (const ny of [-r * 0.42, r * 0.42]) {
        drawRivet(ctx, nx, ny, 1.1, '#b0bec5');
      }
    }
  }

  /**
   * Zjistí hlavní cestu vylepšení (cesta s úrovní >= 3, jinak nejvyšší)
   */
  function getMainPath(up) {
    const u0 = (up && up[0]) || 0;
    const u1 = (up && up[1]) || 0;
    const u2 = (up && up[2]) || 0;
    if (u0 >= 3) return { path: 1, level: u0, u0, u1, u2 };
    if (u1 >= 3) return { path: 2, level: u1, u0, u1, u2 };
    if (u2 >= 3) return { path: 3, level: u2, u0, u1, u2 };
    const maxL = Math.max(u0, u1, u2);
    const p = maxL === 0 ? 0 : (u0 === maxL ? 1 : (u1 === maxL ? 2 : 3));
    return { path: p, level: maxL, u0, u1, u2 };
  }

  /**
   * Nakreslí klikatý blesk mezi dvěma body
   */
  function drawLightningArc(ctx, x1, y1, x2, y2, jags, amp, col, lw = 1.8, seedVal = 1) {
    seed(seedVal);
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < jags; i++) {
      const t = i / jags;
      const off = (rand() - 0.5) * 2 * amp;
      ctx.lineTo(x1 + dx * t + nx * off, y1 + dy * t + ny * off);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  // ============================================================================
  // 1. STŘELY NOVÝCH VĚŽÍ (TDS.projectileDrawers)
  // Střela míří doprava (+X) kolem bodu 0,0 a vejde se do 48 × 48 px.
  // ============================================================================

  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {

    /**
     * 'bullet' — Olověná kulka s krátkou světlou stopou (Toulavý střelec)
     */
    bullet: function (ctx) {
      ctx.save();

      // Krátká světlá vzduchová stopa za kulkou (-X)
      drawHighlight(ctx, c => {
        c.moveTo(-19, 0);
        c.lineTo(-4, -3.4);
        c.lineTo(2, 0);
        c.lineTo(-4, 3.4);
        c.closePath();
      }, 'rgba(255, 248, 225, 0.55)');

      drawHighlight(ctx, c => {
        c.moveTo(-13, 0);
        c.lineTo(-4, -1.8);
        c.lineTo(-4, 1.8);
        c.closePath();
      }, 'rgba(255, 224, 130, 0.78)');

      // Měkký stín kulky
      ctx.fillStyle = SHADOW_COL;
      ctx.beginPath();
      ctx.ellipse(2.5, 2.8, 7.5, 3.2, 0, 0, TAU);
      ctx.fill();

      // Mosazný nákružek na patě kulky
      drawBox(ctx, -6.5, -3.4, 3.5, 6.8, 1, '#ffb300', OUTLINE, 1.5, false, '#fff59d');

      // Olověné ogivální tělo kulky (+X)
      drawShape(ctx, c => {
        c.moveTo(-3.5, -3.4);
        c.lineTo(3.5, -3.2);
        c.quadraticCurveTo(10.5, -2.4, 12.5, 0);
        c.quadraticCurveTo(10.5, 2.4, 3.5, 3.2);
        c.lineTo(-3.5, 3.4);
        c.closePath();
      }, '#546e7a', OUTLINE, 1.8, false);

      // Kovový odlesk shora zleva
      drawHighlight(ctx, c => {
        c.moveTo(-2.5, -2.3);
        c.lineTo(4.5, -2.1);
        c.quadraticCurveTo(9, -1.4, 10.5, -0.3);
        c.lineTo(-2.5, -0.6);
        c.closePath();
      }, '#cfd8dc');

      drawHighlight(ctx, c => c.ellipse(5, -1.3, 2.6, 0.8, 0.1, 0, TAU), '#ffffff');

      ctx.restore();
    },

    /**
     * 'bulletGold' — Obří zlatá zdobená střela z pušky (Zlatá spravedlnost)
     */
    bulletGold: function (ctx) {
      ctx.save();

      // Zářivá zlatá aura a rázová vlna kolem obří střely
      drawHighlight(ctx, c => c.ellipse(0, 0, 21, 9.5, 0, 0, TAU), 'rgba(255, 215, 64, 0.28)');

      // Zlatobílá průrazná stopa (-X)
      drawHighlight(ctx, c => {
        c.moveTo(-22, -5.5);
        c.lineTo(-9, -4.5);
        c.lineTo(-9, 4.5);
        c.lineTo(-22, 5.5);
        c.lineTo(-16, 0);
        c.closePath();
      }, 'rgba(255, 245, 157, 0.65)');

      // Zdobená patice s prstencem
      drawBox(ctx, -11.5, -5.6, 5.5, 11.2, 1.5, '#ff8f00', OUTLINE, 1.8, true, '#ffe082');

      // Hlavní masivní zlaté tělo střely
      drawShape(ctx, c => {
        c.moveTo(-6.5, -5.4);
        c.lineTo(6.5, -5.0);
        c.quadraticCurveTo(16.5, -3.8, 20.5, 0);
        c.quadraticCurveTo(16.5, 3.8, 6.5, 5.0);
        c.lineTo(-6.5, 5.4);
        c.closePath();
      }, '#ffd740', OUTLINE, 2.0, true, 2, 2.5);

      // Spodní jantarový stín na zlatě
      drawHighlight(ctx, c => {
        c.moveTo(-5.5, 1.5);
        c.lineTo(7, 1.5);
        c.quadraticCurveTo(15, 1.2, 18.5, 0.2);
        c.quadraticCurveTo(14.5, 3.4, 6.2, 4.2);
        c.lineTo(-5.5, 4.4);
        c.closePath();
      }, 'rgba(230, 81, 0, 0.35)');

      // Horní zrcadlový odlesk
      drawHighlight(ctx, c => {
        c.moveTo(-5.5, -4.2);
        c.lineTo(7, -3.8);
        c.quadraticCurveTo(14.5, -2.6, 18.2, -0.3);
        c.lineTo(-5.5, -1.2);
        c.closePath();
      }, '#ffff8d');

      // Rytý kroužek a hvězdička spravedlnosti na boku střely
      drawBox(ctx, -2.5, -5.3, 2.6, 10.6, 0.6, '#fff8e1', OUTLINE, 1.2, false);
      drawStar(ctx, 5, -0.4, 3.6, 1.5, 4, '#ffffff', '#ff6f00', 1.0);

      ctx.restore();
    },

    /**
     * 'pellet' — Těžký železný brok s kouřovo-ohnivým zábleskem (Vymahač / Mstitel / Přízrak)
     */
    pellet: function (ctx) {
      ctx.save();

      // Krátký ohnivě-kouřový chvost za brokem (-X)
      drawHighlight(ctx, c => {
        c.moveTo(-13, 0);
        c.lineTo(-1, -4);
        c.lineTo(2, 0);
        c.lineTo(-1, 4);
        c.closePath();
      }, 'rgba(255, 145, 0, 0.42)');

      drawHighlight(ctx, c => {
        c.moveTo(-8, 0);
        c.lineTo(-1, -2.2);
        c.lineTo(-1, 2.2);
        c.closePath();
      }, '#ffe082');

      // Kulička broku s fazetou a odleskem
      drawDisk(ctx, 2.5, 0, 4.6, '#455a64', OUTLINE, 1.8, true, '#b0bec5');
      drawHighlight(ctx, c => c.arc(1.0, -1.5, 1.5, 0, TAU), '#ffffff');

      ctx.restore();
    },

    /**
     * 'skyArrow' — Štíhlý modrobílý větrný šíp se zářivou vzdušnou stopou (Strážce nebes)
     */
    skyArrow: function (ctx) {
      ctx.save();

      // Vzdušná tyrkysovo-bílá stopa
      drawHighlight(ctx, c => c.ellipse(-1, 0, 18, 4.8, 0, 0, TAU), 'rgba(128, 222, 234, 0.30)');

      // Větrné spirálky kolem dříku
      ctx.strokeStyle = 'rgba(224, 247, 250, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14, -3.5);
      ctx.quadraticCurveTo(-5, 3.8, 4, -2.8);
      ctx.stroke();

      // Bílo-tyrkysové perutě letek (-X)
      for (const side of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-9, 0);
          c.lineTo(-14, side * 5.2);
          c.lineTo(-18.5, side * 4.2);
          c.lineTo(-14.5, 0);
          c.closePath();
        }, side < 0 ? '#e0f7fa' : '#4dd0e1', OUTLINE, 1.4, false);
      }

      // Štíhlé tělo šípu z bleskového dřeva
      drawBox(ctx, -14, -1.4, 22, 2.8, 1, '#b2ebf2', OUTLINE, 1.5, true, '#ffffff');

      // Ostrý listový větrný hrot (+X)
      drawShape(ctx, c => {
        c.moveTo(5, -4.8);
        c.quadraticCurveTo(11, -2.8, 18, 0);
        c.quadraticCurveTo(11, 2.8, 5, 4.8);
        c.lineTo(7.5, 0);
        c.closePath();
      }, '#00bcd4', OUTLINE, 1.7, false);

      drawHighlight(ctx, c => {
        c.moveTo(6.5, -3.0);
        c.lineTo(16, 0);
        c.lineTo(8, 0);
        c.closePath();
      }, '#ffffff');

      ctx.restore();
    },

    /**
     * 'skyBolt' — Šíp z blesku s elektrickými jiskrami (Strážce nebes Cesta 2)
     */
    skyBolt: function (ctx) {
      ctx.save();

      // Elektrická záře
      drawHighlight(ctx, c => c.ellipse(0, 0, 19, 6.5, 0, 0, TAU), 'rgba(0, 229, 255, 0.34)');

      // Ostrá bouřná křidélka (-X)
      for (const side of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-8, 0);
          c.lineTo(-14, side * 6);
          c.lineTo(-19, side * 3.2);
          c.lineTo(-14, 0);
          c.closePath();
        }, '#29b6f6', OUTLINE, 1.4, false);
      }

      // Klikaté bleskové tělo šípu
      drawShape(ctx, c => {
        c.moveTo(-15, -1.6);
        c.lineTo(-7, -3.2);
        c.lineTo(-2, -0.8);
        c.lineTo(5, -2.8);
        c.lineTo(8, -1.2);
        c.lineTo(8, 1.8);
        c.lineTo(3, 3.2);
        c.lineTo(-3, 1.0);
        c.lineTo(-9, 2.8);
        c.lineTo(-15, 1.4);
        c.closePath();
      }, '#ffea00', OUTLINE, 1.6, true, 1.5, 2);

      // Zářící žlutobílý hromový hrot (+X)
      drawShape(ctx, c => {
        c.moveTo(5, -6);
        c.lineTo(18.5, 0);
        c.lineTo(5, 6);
        c.lineTo(8.5, 0);
        c.closePath();
      }, '#ffd600', OUTLINE, 1.8, false);

      drawHighlight(ctx, c => {
        c.moveTo(7, -3.6);
        c.lineTo(16.5, 0);
        c.lineTo(9, 0);
        c.closePath();
      }, '#ffffff');

      // Modré elektrické výboje kolem dříku
      ctx.strokeStyle = '#80d8ff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-10, -4.5);
      ctx.lineTo(-4, 4.2);
      ctx.lineTo(2, -4.5);
      ctx.lineTo(7, 3.5);
      ctx.stroke();

      ctx.restore();
    },

    /**
     * 'skyIce' — Krystalický ledový šíp s jinovatkou (Strážce nebes Cesta 3)
     */
    skyIce: function (ctx) {
      ctx.save();

      // Mrazivý opar kolem šípu
      drawHighlight(ctx, c => c.ellipse(0, 0, 18, 6, 0, 0, TAU), 'rgba(129, 212, 250, 0.32)');

      // Krystalové ledové letky (-X)
      for (const side of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-8.5, 0);
          c.lineTo(-13.5, side * 5.6);
          c.lineTo(-18, side * 3.5);
          c.lineTo(-14.5, 0);
          c.closePath();
        }, '#81d4fa', OUTLINE, 1.4, false);
      }

      // Průzračný ledový dřík s drobnými ostny jinovatky
      drawBox(ctx, -14, -1.6, 21, 3.2, 1, '#4fc3f7', OUTLINE, 1.5, true, '#e1f5fe');
      for (const sx of [-5, 0]) {
        drawShape(ctx, c => {
          c.moveTo(sx, -1.6);
          c.lineTo(sx - 2.5, -4.6);
          c.lineTo(sx + 2, -1.6);
          c.closePath();
        }, '#e1f5fe', OUTLINE, 1.1, false);
        drawShape(ctx, c => {
          c.moveTo(sx, 1.6);
          c.lineTo(sx - 2.5, 4.6);
          c.lineTo(sx + 2, 1.6);
          c.closePath();
        }, '#81d4fa', OUTLINE, 1.1, false);
      }

      // Broušený diamantovo-ledový hrot (+X)
      drawShape(ctx, c => {
        c.moveTo(4.5, -5.8);
        c.lineTo(11, -3.6);
        c.lineTo(18.5, 0);
        c.lineTo(11, 3.6);
        c.lineTo(4.5, 5.8);
        c.lineTo(7, 0);
        c.closePath();
      }, '#29b6f6', OUTLINE, 1.8, false);

      drawHighlight(ctx, c => {
        c.moveTo(6.2, -3.8);
        c.lineTo(11, -2.2);
        c.lineTo(16.5, 0);
        c.lineTo(7.5, 0);
        c.closePath();
      }, '#ffffff');

      ctx.restore();
    },

    /**
     * 'scrapCube' — Slisovaná kostka kovového šrotu a zeleného slizu (Trpasličí slizosav C2 L4)
     */
    scrapCube: function (ctx) {
      ctx.save();

      // Základní těžká slisovaná kostka šrotu
      drawBox(ctx, -9.5, -9.5, 19, 19, 3, '#546e7a', OUTLINE, 2.1, true, '#90a4ae');

      // Slisovaný měděný plát a trčící zuby ozubeného kola uvnitř
      drawBox(ctx, -7, -6.5, 7.5, 6.5, 1.2, '#d84315', OUTLINE, 1.3, false, '#ff8a65');
      drawDisk(ctx, 3.5, 3, 4.2, '#ffb300', OUTLINE, 1.3, false, '#ffe082');
      drawDisk(ctx, 3.5, 3, 1.6, '#37474f', null, 0, false);

      // Zelený sliz prosakující ze spár slisované kostky
      drawShape(ctx, c => {
        c.moveTo(-7.5, 2.5);
        c.quadraticCurveTo(-3, 0.5, 0, 4.5);
        c.quadraticCurveTo(-3.5, 8, -7.5, 6.5);
        c.closePath();
      }, '#76ff03', OUTLINE, 1.3, false);
      drawHighlight(ctx, c => c.arc(-5, 4, 1.3, 0, TAU), '#ccff90');

      // Ocelové stahovací pásy s nýty do kříže
      drawBox(ctx, -10, -2, 20, 4, 1, '#37474f', OUTLINE, 1.4, false, '#78909c');
      drawBox(ctx, -2, -10, 4, 20, 1, '#37474f', OUTLINE, 1.4, false, '#78909c');
      for (const [rx, ry] of [[-6.5, 0], [6.5, 0], [0, -6.5], [0, 6.5]]) {
        drawRivet(ctx, rx, ry, 1.2, '#cfd8dc');
      }

      ctx.restore();
    },

    /**
     * 'moltenCube' — Rozžhavená lávová kostka šrotu ve zlatém okování (Tavicí tlama C2 L5)
     */
    moltenCube: function (ctx) {
      ctx.save();

      // Žhnoucí oranžovo-rudá záře a stopa jisker (-X)
      drawHighlight(ctx, c => c.arc(-1, 0, 15.5, 0, TAU), 'rgba(255, 61, 0, 0.32)');
      for (const [ex, ey, er] of [[-14, -4, 2.2], [-16, 2.5, 1.8], [-12, 6, 1.6]]) {
        drawDisk(ctx, ex, ey, er, '#ff9100', OUTLINE, 1.0, false, '#ffff8d');
      }

      // Tmavá strusková kostka s rozžhaveným lávovým jádrem
      drawBox(ctx, -10, -10, 20, 20, 3.2, '#263238', OUTLINE, 2.1, true);
      drawBox(ctx, -7.8, -7.8, 15.6, 15.6, 2, '#ff3d00', null, 0, false);
      drawHighlight(ctx, c => rr(c, -5.8, -5.8, 11.6, 11.6, 1.8), '#ffab00');
      drawHighlight(ctx, c => rr(c, -3.5, -3.5, 7, 7, 1.5), '#ffff8d');

      // Temné železné mřížování a zlaté rohové spony držící lávu
      drawBox(ctx, -10.2, -1.8, 20.4, 3.6, 0.8, '#37474f', OUTLINE, 1.3, false);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          drawBox(ctx, sx * 7.2 - 2.6, sy * 7.2 - 2.6, 5.2, 5.2, 1.2, '#ffd740', OUTLINE, 1.4, false, '#ffff8d');
        }
      }

      ctx.restore();
    }
  });

  // ============================================================================
  // 2. SDÍLENÁ KRESBA VZNÁŠEJÍCÍHO SE SLIZOSAVU (Cesta 3 Lvl 3–5 i Extra 'vac')
  // ============================================================================

  function drawHoverSlizosavUnit(ctx, up, ts, isLiveAir) {
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;
    const lvl = u2 >= 3 ? u2 : Math.max(3, mp.level);
    const time = ts || 0;
    const rotorSpin = isLiveAir ? time * 0.024 : 0.45;

    const isLvl5 = lvl >= 5;
    const isLvl4 = lvl === 4;

    // 1. Čtyři ramena s vrtulemi / turbínami po rozích vznášedla
    const armCol = isLvl5 ? '#ffb300' : (isLvl4 ? '#b71c1c' : '#00796b');
    const podCol = isLvl5 ? '#212121' : (isLvl4 ? '#37474f' : '#455a64');
    const bladeCol = isLvl5 ? '#ffd740' : (isLvl4 ? '#cfd8dc' : '#ffe082');
    const rotorCoords = [[-10.5, -12.5], [9.5, -12.5], [-10.5, 12.5], [9.5, 12.5]];

    for (let i = 0; i < rotorCoords.length; i++) {
      const [rx, ry] = rotorCoords[i];
      // Nosné rameno k rotoru
      drawShape(ctx, c => {
        c.moveTo(0, ry * 0.35);
        c.lineTo(rx, ry);
      }, null, OUTLINE, 5.2, false);
      drawShape(ctx, c => {
        c.moveTo(0, ry * 0.35);
        c.lineTo(rx, ry);
      }, null, armCol, 2.8, false);

      // Prstenec rotoru / turbíny
      drawDisk(ctx, rx, ry, 6.2, podCol, OUTLINE, 1.7, !isLiveAir);
      drawHighlight(ctx, c => c.arc(rx, ry, 4.7, 0, TAU), isLvl5 ? 'rgba(255, 215, 64, 0.28)' : 'rgba(224, 247, 250, 0.32)');

      // Otáčející se lopatky vrtule
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(rotorSpin * (i % 2 === 0 ? 1 : -1) + i * 0.7);
      for (let b = 0; b < 3; b++) {
        ctx.save();
        ctx.rotate((b * TAU) / 3);
        drawShape(ctx, c => c.ellipse(2.4, 0, 2.4, 1.0, 0, 0, TAU), bladeCol, OUTLINE, 1.0, false);
        ctx.restore();
      }
      drawDisk(ctx, 0, 0, 1.6, isLvl5 ? '#ff6d00' : '#ffb300', OUTLINE, 1.0, false);
      ctx.restore();
    }

    // 2. Zadní výfuky a šlehající plameny (Lvl 4 Rozběsněný drtič a Lvl 5 Bloudící zkáza)
    if (isLvl4 || isLvl5) {
      const flamePulse = isLiveAir ? (0.85 + 0.28 * Math.sin(time * 0.032)) : 1.0;
      for (const side of [-1, 1]) {
        const ey = side * 6.5;
        // Výfukové potrubí (-X)
        drawBox(ctx, -19.5, ey - 2.3, 7.5, 4.6, 1.2, isLvl5 ? '#ffb300' : '#455a64', OUTLINE, 1.6, false, isLvl5 ? '#fff59d' : '#90a4ae');
        // Plamen šlehající z výfuku
        const flLen = (isLvl5 ? 10.5 : 8.5) * flamePulse;
        drawShape(ctx, c => {
          c.moveTo(-19.5, ey - 2.2);
          c.quadraticCurveTo(-19.5 - flLen * 0.6, ey - 3.2, -19.5 - flLen, ey);
          c.quadraticCurveTo(-19.5 - flLen * 0.6, ey + 3.2, -19.5, ey + 2.2);
          c.closePath();
        }, isLvl5 ? '#ff6d00' : '#ff3d00', OUTLINE, 1.3, false);
        drawHighlight(ctx, c => {
          c.moveTo(-19.5, ey - 1.1);
          c.lineTo(-19.5 - flLen * 0.62, ey);
          c.lineTo(-19.5, ey + 1.1);
          c.closePath();
        }, '#ffff8d');
      }
    }

    // 3. Na Lvl 5 (Bloudící zkáza): Vnitřní ozubený prstenec pohonu pily kolem trupu
    // Při statickém náhledu (mimo živý let) vykreslíme i kompaktní zářící pilu kolem stroje
    if (isLvl5 && !isLiveAir) {
      const teeth = 14;
      for (let i = 0; i < teeth; i++) {
        const a = (i * TAU) / teeth;
        const aNext = a + 0.24;
        drawShape(ctx, c => {
          c.moveTo(Math.cos(a) * 18.5, Math.sin(a) * 18.5);
          c.lineTo(Math.cos(a + 0.1) * 25.5, Math.sin(a + 0.1) * 25.5);
          c.lineTo(Math.cos(aNext) * 18.5, Math.sin(aNext) * 18.5);
          c.closePath();
        }, '#ffd740', OUTLINE, 1.4, false);
      }
      drawShape(ctx, c => {
        c.arc(0, 0, 19.5, 0, TAU);
        c.arc(0, 0, 16.0, TAU, 0, true);
        c.closePath();
      }, '#ffb300', OUTLINE, 1.6, false);
    }

    // 4. Trup vznášejícího se stroje
    const hullCol = isLvl5 ? '#212121' : (isLvl4 ? '#c62828' : '#00897b');
    const hullHi = isLvl5 ? '#455a64' : (isLvl4 ? '#ef5350' : '#4db6ac');
    const trimCol = isLvl5 ? '#ffd740' : (isLvl4 ? '#ffb300' : '#d84315');

    drawBox(ctx, -13.5, -10.5, 26, 21, 6.5, hullCol, OUTLINE, 2.2, !isLiveAir, hullHi);

    // Pancéřový lem a nýty po obvodu trupu
    drawBox(ctx, -11, -8, 21, 16, 4.5, trimCol, OUTLINE, 1.5, false);
    drawBox(ctx, -9.2, -6.4, 17.4, 12.8, 3.5, hullCol, OUTLINE, 1.4, false, hullHi);
    for (const [nx, ny] of [[-9.8, -6.8], [8.6, -6.8], [-9.8, 6.8], [8.6, 6.8]]) {
      drawRivet(ctx, nx, ny, 1.1, isLvl5 ? '#fff59d' : '#eceff1');
    }

    // 5. Přední sací hubice (Lvl 3 a Lvl 4; Lvl 5 nemá hubici, drtí pilou, má zlatý hrot přídě)
    if (isLvl5) {
      // Černozlatý příďový klín a žhnoucí energetické jádro Bloudící zkázy
      drawShape(ctx, c => {
        c.moveTo(11, -6.5);
        c.lineTo(20, 0);
        c.lineTo(11, 6.5);
        c.closePath();
      }, '#ffd740', OUTLINE, 1.8, false);
      drawHighlight(ctx, c => {
        c.moveTo(12, -4);
        c.lineTo(18, 0);
        c.lineTo(12, 0);
        c.closePath();
      }, '#ffffff');

      // Zářící zlatooranžový reaktor uprostřed stroje
      drawDisk(ctx, -1, 0, 7.2, '#ffb300', OUTLINE, 1.8, false, '#fff59d');
      drawDisk(ctx, -1, 0, 4.4, '#ff6d00', OUTLINE, 1.3, false, '#ffff00');
    } else {
      // Prodloužená žebrovaná hadice a sací hubice (+X) s podporou vedlejších cest u0/u1
      const nozCol = u0 >= 1 ? '#d84315' : (isLvl4 ? '#37474f' : '#78909c');
      const nozHi = u0 >= 1 ? '#ff8a65' : '#cfd8dc';
      const mouthHalf = u1 >= 1 ? 7.8 : (u0 >= 1 ? 6.6 : 5.4);

      drawBox(ctx, 10, -3.2, 6.5, 6.4, 1.5, '#37474f', OUTLINE, 1.6, false, '#78909c');
      drawShape(ctx, c => {
        c.moveTo(15, -3.4);
        c.lineTo(23.5, -mouthHalf);
        c.lineTo(23.5, mouthHalf);
        c.lineTo(15, 3.4);
        c.closePath();
      }, nozCol, OUTLINE, 1.9, false);
      drawHighlight(ctx, c => {
        c.moveTo(16, -2.4);
        c.lineTo(22.5, -mouthHalf + 1.4);
        c.lineTo(22.5, -0.5);
        c.lineTo(16, -0.5);
        c.closePath();
      }, nozHi);

      // Ocelové zuby na hubici (vedlejší cesta 2 Lvl 2: Požírač kovu, nebo Lvl 4 Rozběsněný drtič)
      if (u1 >= 2 || isLvl4) {
        for (const zy of [-mouthHalf + 2.2, 0, mouthHalf - 2.2]) {
          drawShape(ctx, c => {
            c.moveTo(23.5, zy - 1.5);
            c.lineTo(20.2, zy);
            c.lineTo(23.5, zy + 1.5);
            c.closePath();
          }, '#eceff1', OUTLINE, 1.1, false);
        }
      }

      // Skleněná nádrž se zeleným slizem vzadu a pilotující trpaslík v kokpitu
      drawDisk(ctx, -6.5, 0, 5.2, '#e0f7fa', OUTLINE, 1.5, false);
      drawDisk(ctx, -6.5, 0.4, 3.7, '#76ff03', null, 0, false, '#ccff90');
      if (u0 >= 2) {
        // Malý tlakoměr z vedlejší cesty 1
        drawDisk(ctx, -6.5, -6.2, 2.2, '#fff8e1', OUTLINE, 1.1, false);
      }

      // Trpasličí pilot v brýlích a letecké přilbě
      drawShape(ctx, c => {
        c.moveTo(3.5, -4.6);
        c.quadraticCurveTo(9.5, -4.8, 10.5, 0);
        c.quadraticCurveTo(9.5, 4.8, 3.5, 4.6);
        c.closePath();
      }, '#d84315', OUTLINE, 1.4, false);
      drawDisk(ctx, 2.5, 0, 5.2, isLvl4 ? '#263238' : '#ffb300', OUTLINE, 1.7, false, isLvl4 ? '#78909c' : '#fff59d');
      drawBox(ctx, 5.0, -3.8, 2.4, 3.1, 0.8, '#29b6f6', OUTLINE, 1.1, false, '#e1f5fe');
      drawBox(ctx, 5.0, 0.7, 2.4, 3.1, 0.8, '#29b6f6', OUTLINE, 1.1, false, '#e1f5fe');
    }
  }

  // ============================================================================
  // 3. DOPLŇKY A EFEKTY NA MAPĚ (TDS.<id>Extra)
  // ============================================================================

  /**
   * TDS.toulavy_strelecExtra(ctx, kind, x, y, ang, ts, s)
   * - 'mark' : Znamení vypsané odměny nad označeným slizákem (zhruba 14 × 14 px).
   */
  TDS.toulavy_strelecExtra = function (ctx, kind, x, y, ang, ts, s) {
    ctx.save();
    ctx.translate(x, y);

    if (kind === 'mark') {
      const time = ts || 0;
      const pulse = 1 + 0.08 * Math.sin(time * 0.009);
      ctx.scale(pulse, pulse);

      // Jemná rudozlatá záře na pozadí znamení
      drawHighlight(ctx, c => c.arc(0, 0, 7.6, 0, TAU), 'rgba(255, 23, 68, 0.24)');

      // Vnější rudý zaměřovací prstenec (průměr ~12 px, s ryskami ~14×14 px)
      drawShape(ctx, c => {
        c.arc(0, 0, 5.8, 0, TAU);
        c.arc(0, 0, 3.6, TAU, 0, true);
        c.closePath();
      }, '#ff1744', OUTLINE, 1.4, false);

      // Čtyři zlaté střelecké hroty mířící do středu
      ctx.save();
      ctx.rotate((ang || 0) + time * 0.0016);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * PI) / 2);
        drawShape(ctx, c => {
          c.moveTo(7.3, -1.5);
          c.lineTo(3.8, 0);
          c.lineTo(7.3, 1.5);
          c.closePath();
        }, '#ffd740', OUTLINE, 1.2, false);
        ctx.restore();
      }
      ctx.restore();

      // Zlatý střed terče / hvězdička odměny
      drawDisk(ctx, 0, 0, 2.1, '#ffea00', OUTLINE, 1.1, false, '#ffffff');
    }

    ctx.restore();
  };

  /**
   * TDS.strazce_nebesExtra(ctx, kind, x, y, ang, ts, s)
   * - 'rod'     : Zabodnutý šíp jako hromosvod, jiskří podle ts.
   * - 'vortex'  : Vzdušný vír na cestě, s.r = poloměr kolem 28.
   * - 'remains' : Ledový zbytek na cestě, poloměr 14.
   */
  TDS.strazce_nebesExtra = function (ctx, kind, x, y, ang, ts, s) {
    ctx.save();
    ctx.translate(x, y);
    const state = s || {};
    const time = ts || 0;

    if (kind === 'rod') {
      ctx.rotate(ang || 0);
      const pulse = 0.7 + 0.3 * Math.sin(time * 0.016);

      // Pulzující elektrický kruh na zemi kolem zabodnutého hromosvodu
      drawHighlight(ctx, c => c.ellipse(0, 2, 12 * pulse, 7.5 * pulse, 0, 0, TAU), 'rgba(0, 229, 255, 0.25)');
      ctx.strokeStyle = 'rgba(128, 216, 255, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 10.5, 6.5, 0, 0, TAU);
      ctx.stroke();

      // Měkký stín zabodnutého šípu
      ctx.fillStyle = SHADOW_COL;
      ctx.beginPath();
      ctx.ellipse(4, 3.5, 8, 3, 0.2, 0, TAU);
      ctx.fill();

      // Prasklina a měděná objímka v místě vpichu (0, 2)
      drawDisk(ctx, 0, 2, 3.8, '#37474f', OUTLINE, 1.5, false, '#90a4ae');

      // Šikmo zabodnutý zlatomodrý hromový šíp trčící vzhůru doleva
      drawShape(ctx, c => {
        c.moveTo(0.8, 2.2);
        c.lineTo(-7.2, -12.5);
        c.lineTo(-4.6, -13.8);
        c.lineTo(2.4, 1.2);
        c.closePath();
      }, '#ffd740', OUTLINE, 1.6, false);

      // Měděné vodivé cívky na dříku šípu
      drawBox(ctx, -4.5, -6.5, 4.6, 2.4, 0.8, '#ff9100', OUTLINE, 1.2, false);
      drawBox(ctx, -6.2, -10.2, 4.6, 2.4, 0.8, '#00e5ff', OUTLINE, 1.2, false);

      // Zářící bouřné letky na vrcholu šípu
      drawShape(ctx, c => {
        c.moveTo(-6, -13);
        c.lineTo(-12, -14.5);
        c.lineTo(-9.5, -18.5);
        c.lineTo(-5.5, -15.5);
        c.closePath();
      }, '#00e5ff', OUTLINE, 1.3, false);
      drawShape(ctx, c => {
        c.moveTo(-5.5, -13.5);
        c.lineTo(-2, -18.5);
        c.lineTo(-5.8, -19.5);
        c.lineTo(-6.8, -15);
        c.closePath();
      }, '#fff59d', OUTLINE, 1.3, false);

      // Živé jiskření blesků kolem hromosvodu podle ts
      const phase = Math.floor(time / 70);
      for (let i = 0; i < 3; i++) {
        const a = (time * 0.006) + (i * TAU) / 3;
        const tx = Math.cos(a) * 11;
        const ty = 2 + Math.sin(a) * 7;
        drawLightningArc(ctx, -4.5, -8, tx, ty, 3, 3.2, i % 2 === 0 ? '#80d8ff' : '#ffea00', 1.6, phase * 7 + i);
      }
      drawStar(ctx, -5.8, -13.5, 4.8 * pulse + 1.5, 1.8, 4, '#ffffff', '#00e5ff', 1.0, time * 0.005);

    } else if (kind === 'vortex') {
      const rad = state.r || 28;
      const spin = time * 0.007;

      // Průsvitný vzdušný podklad víru na cestě
      drawHighlight(ctx, c => c.arc(0, 0, rad * 0.94, 0, TAU), 'rgba(178, 235, 242, 0.22)');

      // Tři rotující vrstvy větrných proudů
      const layers = [
        { r: rad * 0.88, lw: 2.6, col: 'rgba(77, 208, 225, 0.78)', speed: 1.0, arcs: 3 },
        { r: rad * 0.60, lw: 2.4, col: 'rgba(178, 235, 242, 0.88)', speed: -1.45, arcs: 3 },
        { r: rad * 0.33, lw: 2.2, col: '#ffffff', speed: 2.1, arcs: 2 }
      ];

      for (let li = 0; li < layers.length; li++) {
        const L = layers[li];
        ctx.save();
        ctx.rotate(spin * L.speed);
        for (let i = 0; i < L.arcs; i++) {
          const a0 = (i * TAU) / L.arcs;
          const a1 = a0 + 1.35;
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = L.lw + 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, L.r, a0, a1);
          ctx.stroke();

          ctx.strokeStyle = L.col;
          ctx.lineWidth = L.lw;
          ctx.beginPath();
          ctx.arc(0, 0, L.r, a0, a1);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Středové oko vichru
      drawDisk(ctx, 0, 0, rad * 0.16, '#e0f7fa', OUTLINE, 1.4, false, '#ffffff');

      // Kroužící tyrkysové lístky ve větrném víru
      for (let i = 0; i < 4; i++) {
        const la = spin * 1.6 + (i * TAU) / 4;
        const lr = rad * (0.48 + (i % 2) * 0.24);
        ctx.save();
        ctx.translate(Math.cos(la) * lr, Math.sin(la) * lr);
        ctx.rotate(la + PI * 0.5);
        drawShape(ctx, c => c.ellipse(0, 0, 3.6, 1.7, 0, 0, TAU), i % 2 === 0 ? '#26c6da' : '#80cbc4', OUTLINE, 1.1, false);
        ctx.restore();
      }

    } else if (kind === 'remains') {
      ctx.rotate(ang || 0);
      const rad = state.r || 14;
      const pulse = 0.88 + 0.12 * Math.sin(time * 0.012);

      // Statická koruna ledových střepů z mezipaměti + pulzující mrazivé jádro
      const remKey = 'extra_sn_rem_' + Math.round(rad);
      const remCvs = getCachedCanvas(remKey, rad * 2.6, rad * 2.6, c => {
        // Mrazivá jinovatka na zemi
        drawHighlight(c, c2 => c2.arc(0, 0, rad * 0.98, 0, TAU), 'rgba(129, 212, 250, 0.34)');
        c.strokeStyle = 'rgba(225, 245, 254, 0.85)';
        c.lineWidth = 1.4;
        c.setLineDash([4, 3]);
        c.beginPath();
        c.arc(0, 0, rad * 0.94, 0, TAU);
        c.stroke();
        c.setLineDash([]);

        // Stín pod krystaly
        c.fillStyle = SHADOW_COL;
        c.beginPath();
        c.ellipse(1.5, 2, rad * 0.78, rad * 0.65, 0, 0, TAU);
        c.fill();

        // 5 ostrých rozbitých ledových krystalů
        const shards = [
          { a: -0.3, len: rad * 0.96, w: 3.8, col: '#29b6f6' },
          { a: 0.95, len: rad * 0.86, w: 3.4, col: '#4fc3f7' },
          { a: 2.15, len: rad * 0.94, w: 3.8, col: '#039be5' },
          { a: 3.4, len: rad * 0.84, w: 3.3, col: '#4fc3f7' },
          { a: 4.75, len: rad * 0.92, w: 3.6, col: '#81d4fa' }
        ];
        for (const sh of shards) {
          c.save();
          c.rotate(sh.a);
          drawShape(c, c2 => {
            c2.moveTo(0, -sh.w);
            c2.lineTo(sh.len, 0);
            c2.lineTo(0, sh.w);
            c2.closePath();
          }, sh.col, OUTLINE, 1.5, false);
          drawHighlight(c, c2 => {
            c2.moveTo(1, -sh.w * 0.6);
            c2.lineTo(sh.len * 0.82, 0);
            c2.lineTo(1, 0);
            c2.closePath();
          }, '#e1f5fe');
          c.restore();
        }
      });
      ctx.drawImage(remCvs, -remCvs.width * 0.5, -remCvs.height * 0.5);

      // Pulzující mrazivé jádro těsně před výbuchem
      drawGem(ctx, 0, 0, 4.8 * pulse, '#e1f5fe', '#ffffff', 6, time * 0.002);
    }

    ctx.restore();
  };

  /**
   * TDS.trpaslici_slizosavExtra(ctx, kind, x, y, ang, ts, s)
   * - 'vac'  : Vznášející se slizosav shora (ang = směr, s.up = úrovně, 3. cesta od úrovně 3 výš).
   * - 'saw'  : Obří vzdušná pila kolem stroje (s.r = poloměr kolem 62, točí se podle ts).
   * - 'suck' : Kužel sání vycházející z bodu doprava (natočený o ang, s.r = délka, s.cone = šířka v rad, ts).
   */
  TDS.trpaslici_slizosavExtra = function (ctx, kind, x, y, ang, ts, s) {
    ctx.save();
    ctx.translate(x, y);
    const state = s || {};
    const time = ts || 0;

    if (kind === 'vac') {
      const up = state.up || [0, 0, 3];
      const bob = Math.sin(time * 0.007) * 1.8;

      // Stín hluboko na zemi pod vznášejícím se strojem (před natočením o ang)
      ctx.fillStyle = SHADOW_COL;
      ctx.beginPath();
      ctx.ellipse(6, 11, 18, 13, 0, 0, TAU);
      ctx.fill();

      ctx.translate(0, bob);
      ctx.rotate(ang || 0);
      drawHoverSlizosavUnit(ctx, up, time, true);

    } else if (kind === 'saw') {
      const rad = state.r || 62;
      const spin = time * 0.011;

      // Zářící kruhová stopa obří pily
      drawHighlight(ctx, c => {
        c.arc(0, 0, rad, 0, TAU);
        c.arc(0, 0, rad * 0.68, TAU, 0, true);
        c.closePath();
      }, 'rgba(255, 171, 0, 0.16)');

      ctx.save();
      ctx.rotate(spin);

      // 16 zahnutých žhnoucích zubů obří vzdušné pily
      const teeth = 16;
      const rInner = rad * 0.77;
      const rOuter = rad * 0.99;
      for (let i = 0; i < teeth; i++) {
        const a0 = (i * TAU) / teeth;
        const aTip = a0 + 0.14;
        const a1 = a0 + (TAU / teeth) * 0.86;
        drawShape(ctx, c => {
          c.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
          c.lineTo(Math.cos(aTip) * rOuter, Math.sin(aTip) * rOuter);
          c.quadraticCurveTo(
            Math.cos(a0 + 0.25) * (rInner * 1.07),
            Math.sin(a0 + 0.25) * (rInner * 1.07),
            Math.cos(a1) * rInner,
            Math.sin(a1) * rInner
          );
          c.closePath();
        }, i % 2 === 0 ? '#ffd740' : '#ffab00', OUTLINE, 1.8, false);

        // Žhavé ostří na špičce zubu
        drawHighlight(ctx, c => {
          c.moveTo(Math.cos(a0 + 0.03) * (rInner + 2), Math.sin(a0 + 0.03) * (rInner + 2));
          c.lineTo(Math.cos(aTip) * (rOuter - 1.2), Math.sin(aTip) * (rOuter - 1.2));
          c.lineTo(Math.cos(a0 + 0.18) * (rInner + 3), Math.sin(a0 + 0.18) * (rInner + 3));
          c.closePath();
        }, '#ffffff');
      }

      // Černozlatý nosný věnec pily s nýty
      drawShape(ctx, c => {
        c.arc(0, 0, rad * 0.79, 0, TAU);
        c.arc(0, 0, rad * 0.67, TAU, 0, true);
        c.closePath();
      }, '#212121', OUTLINE, 2.0, false);

      ctx.strokeStyle = '#ffb300';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.73, 0, TAU);
      ctx.stroke();

      // 4 vnitřní energetické paprsky spojující věnec pily se strojem
      for (let i = 0; i < 4; i++) {
        const sa = (i * PI) / 2;
        ctx.save();
        ctx.rotate(sa);
        drawBox(ctx, 20, -2.2, Math.max(4, rad * 0.67 - 20), 4.4, 1.2, '#ffb300', OUTLINE, 1.4, false, '#ffff8d');
        drawRivet(ctx, rad * 0.73, 0, 1.8, '#fff59d');
        ctx.restore();
      }

      // Rychlostní oblouky jisker po obvodu
      ctx.strokeStyle = 'rgba(255, 234, 0, 0.75)';
      ctx.lineWidth = 2.0;
      for (let i = 0; i < 3; i++) {
        const ga = (i * TAU) / 3 + 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, rad + 2.5, ga, ga + 0.75);
        ctx.stroke();
      }

      ctx.restore();

    } else if (kind === 'suck') {
      ctx.rotate(ang || 0);
      const len = Math.max(30, state.r || 120);
      const rawCone = state.cone || (70 * PI) / 180;
      const half = Math.max(0.18, Math.min(PI * 0.85, (rawCone > TAU ? (rawCone * PI) / 180 : rawCone) * 0.5));
      const startR = 14;

      // Jemný průsvitný kužel podtlaku (slizáci pod ním zůstávají jasně viditelní)
      drawHighlight(ctx, c => {
        c.arc(0, 0, len, -half, half);
        c.arc(0, 0, startR, half, -half, true);
        c.closePath();
      }, 'rgba(178, 235, 242, 0.13)');

      // Okrajové proudnice sání
      ctx.strokeStyle = 'rgba(128, 222, 234, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const ea = side * half;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ea) * (startR + 4), Math.sin(ea) * (startR + 4));
        ctx.lineTo(Math.cos(ea) * (len * 0.94), Math.sin(ea) * (len * 0.94));
        ctx.stroke();
      }

      // Pohyblivé obloukové vlny vzduchu vtahované dovnitř směrem k hubici (podle ts)
      const waves = 5;
      for (let i = 0; i < waves; i++) {
        const prog = 1 - (((time * 0.0020) + i / waves) % 1);
        const wr = startR + prog * (len - startR);
        const alpha = Math.sin(prog * PI) * 0.55;
        const arcSpan = half * (0.62 + 0.28 * prog);
        ctx.strokeStyle = `rgba(224, 247, 250, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.5 + (1 - prog) * 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, wr, -arcSpan, arcSpan);
        ctx.stroke();
      }

      // Drobné proužky nasávaného vzduchu letící do chřtánu
      const streaks = 6;
      for (let i = 0; i < streaks; i++) {
        const p = 1 - (((time * 0.0028) + i * 0.17) % 1);
        const lane = ((i % 3) - 1) * half * 0.58;
        const r1 = startR + 4 + p * (len - startR - 14);
        const r2 = Math.min(len, r1 + 11);
        const al = Math.sin(p * PI) * 0.62;
        ctx.strokeStyle = `rgba(255, 255, 255, ${al.toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(lane) * r2, Math.sin(lane) * r2);
        ctx.lineTo(Math.cos(lane) * r1, Math.sin(lane) * r1);
        ctx.stroke();
      }
    }

    ctx.restore();
  };

  // ============================================================================
  // 4. KRESLÍŘI VĚŽÍ (TDS.drawers.<id> = { base(ctx, up), turret(ctx, up, s) })
  // ============================================================================

  TDS.drawers = TDS.drawers || {};

  // ============================================================================
  // VĚŽ 1: TOULAVÝ STŘELEC (toulavy_strelec, poloměr 18 px, 2×r = 36 px)
  // ============================================================================
  TDS.drawers.toulavy_strelec = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);
      const { u0, u1, u2 } = mp;

      if (mp.path === 1 && mp.level >= 5) {
        // C1 Lvl 5: Žhnoucí slunce — Čedičovo-zlatý sluneční medailon se sálajícím žárem
        drawHighlight(ctx, c => c.arc(0, 0, 22, 0, TAU), 'rgba(255, 87, 34, 0.26)');
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8;
          ctx.save();
          ctx.rotate(a);
          drawShape(ctx, c => {
            c.moveTo(15, -3.2);
            c.lineTo(21.5, 0);
            c.lineTo(15, 3.2);
            c.closePath();
          }, '#ffb300', OUTLINE, 1.4, false);
          ctx.restore();
        }
        drawStoneCircleBase(ctx, 18.2, '#3e2723', '#212121', '#ff8a65', 105);
        ctx.strokeStyle = '#ff6d00';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 12.2, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 1 && mp.level === 4) {
        // C1 Lvl 4: Dvě šestirany — Tmavá střelecká plošina s muniční bedýnkou
        drawStoneCircleBase(ctx, 18, '#455a64', '#263238', '#78909c', 104);
        drawWoodDeckBase(ctx, 14.5, '#4e342e', '#6d4c41', '#212121');
        drawBox(ctx, -15, 9, 7.5, 5.5, 1.2, '#5d4037', OUTLINE, 1.4, true, '#8d6e63');

      } else if (mp.path === 2 && mp.level >= 5) {
        // C2 Lvl 5: Zlatá spravedlnost — Bílý mramor se zlatou hvězdou a zlatými pilíři
        drawStoneCircleBase(ctx, 18.5, '#fff8e1', '#ffd54f', '#ffffff', 125);
        drawStar(ctx, 0, 0, 13.5, 6.2, 6, 'rgba(255, 215, 64, 0.45)', '#ffb300', 1.4);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawDisk(ctx, 16.5, 0, 3.0, '#ffd740', OUTLINE, 1.4, false, '#ffff8d');
          ctx.restore();
        }

      } else if (mp.path === 2 && mp.level === 4) {
        // C2 Lvl 4: Lovec odměn — Tmavá břidlicová bašta se stříbrným kováním a svitkem
        drawStoneCircleBase(ctx, 18.2, '#37474f', '#1e293b', '#64748b', 124);
        drawBox(ctx, -14.5, -13, 7, 5, 1.2, '#fff8e1', OUTLINE, 1.3, true);
        drawDisk(ctx, -11, -10.5, 1.4, '#d50000', null, 0, false);

      } else if (mp.path === 3 && mp.level >= 5) {
        // C3 Lvl 5: Přízrak pouště — Písečná bouře s kostěnými hroty a tyrkysovým kruhem
        drawHighlight(ctx, c => c.arc(0, 0, 22, 0, TAU), 'rgba(215, 204, 200, 0.30)');
        drawDisk(ctx, 0, 0, 18.5, '#bcaaa4', OUTLINE, 2.2, true, '#EFEBE9');
        // Vířící písečné prstence
        ctx.strokeStyle = '#8d6e63';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const a = (i * TAU) / 3 + 0.3;
          ctx.beginPath();
          ctx.arc(0, 0, 14.5, a, a + 1.4);
          ctx.stroke();
        }
        // Kostěné hroty po obvodu a tyrkysová runová záře
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawShape(ctx, c => {
            c.moveTo(13.5, -2.5);
            c.lineTo(20.5, 0);
            c.lineTo(13.5, 2.5);
            c.closePath();
          }, '#fff8e1', OUTLINE, 1.4, false);
          ctx.restore();
        }
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 10.5, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 3 && mp.level >= 3) {
        // C3 Lvl 3–4: Vymahač / Mstitel — Pískovcovo-železná barikáda s patronami
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 18, isL4 ? '#4e342e' : '#a1887f', isL4 ? '#b71c1c' : '#6d4c41', isL4 ? '#ff8a80' : '#d7ccc8', 133);
        // Dvě červené brokové patrony na okraji
        drawBox(ctx, -14, 10, 4.5, 2.4, 0.6, '#d50000', OUTLINE, 1.1, false);
        drawBox(ctx, -12.5, 12.8, 4.5, 2.4, 0.6, '#d50000', OUTLINE, 1.1, false);

      } else {
        // Základní dřevěno-pískovcový hraniční podstavec
        const sand = u2 >= 1 ? '#bcaaa4' : '#8d6e63';
        const sandDark = u2 >= 1 ? '#8d6e63' : '#5d4037';
        const sandHi = u2 >= 1 ? '#efebe9' : '#bcaaa4';
        drawStoneCircleBase(ctx, 17.5, sand, sandDark, sandHi, 101);
        drawWoodDeckBase(ctx, 13.2, '#795548', '#a1887f', '#4e342e');
      }

      // Drobné mosazné nábojnice na zemi od C1 Lvl 1+
      if (u0 >= 1 && !(mp.path === 2 && mp.level >= 5)) {
        drawBox(ctx, 9, 10.5, 3.2, 1.6, 0.5, '#ffd740', OUTLINE, 0.9, false);
        drawBox(ctx, 11.5, 8.2, 3.2, 1.6, 0.5, '#ffd740', OUTLINE, 0.9, false);
      }

      ctx.restore();
    },

    turret: function (ctx, up, s) {
      ctx.save();
      const mp = getMainPath(up);
      const { u0, u1, u2 } = mp;
      const state = s || {};
      const firing = state.firing || 0;
      const buffed = Boolean(state.buffed);
      const recoil = firing * -2.2;

      if (buffed) {
        drawHighlight(ctx, c => c.arc(0, 0, 16.5, 0, TAU), 'rgba(244, 114, 182, 0.22)');
      }

      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC3L5 = mp.path === 3 && mp.level >= 5;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L3 = mp.path === 3 && mp.level === 3;

      // 1. Speciální aury na 5. úrovni
      if (isC1L5) {
        // Sálající sluneční žár kolem Žhnoucího slunce
        drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(255, 109, 0, 0.25)');
        ctx.strokeStyle = 'rgba(255, 234, 0, 0.72)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 4; i++) {
          const ha = (i * PI) / 2 + 0.3;
          ctx.beginPath();
          ctx.arc(0, 0, 16.5, ha, ha + 0.85);
          ctx.stroke();
        }
      } else if (isC3L5) {
        // Vířící písečná bouře a přízračný opar kolem Přízraku pouště
        drawHighlight(ctx, c => c.arc(0, 0, 19, 0, TAU), 'rgba(0, 229, 255, 0.16)');
        ctx.strokeStyle = 'rgba(239, 235, 233, 0.75)';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 3; i++) {
          const sa = (i * TAU) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, 16, sa, sa + 1.3);
          ctx.stroke();
        }
      }

      ctx.translate(recoil, 0);

      // 2. Plášť a ramena střelce
      let cloakCol = '#9a3412';
      let cloakHi = '#d84315';
      if (u2 >= 1) { cloakCol = '#c2a679'; cloakHi = '#e6d5b8'; }
      if (isC1L3) { cloakCol = '#6d4c41'; cloakHi = '#8d6e63'; }
      if (isC1L4) { cloakCol = '#263238'; cloakHi = '#455a64'; }
      if (isC1L5) { cloakCol = '#3e2723'; cloakHi = '#ff7043'; }
      if (isC2L3) { cloakCol = '#5d4037'; cloakHi = '#8d6e63'; }
      if (isC2L4) { cloakCol = '#1e293b'; cloakHi = '#475569'; }
      if (isC2L5) { cloakCol = '#fff8e1'; cloakHi = '#ffffff'; }
      if (isC3L3) { cloakCol = '#5d4037'; cloakHi = '#a1887f'; }
      if (isC3L4) { cloakCol = '#b71c1c'; cloakHi = '#ef5350'; }
      if (isC3L5) { cloakCol = '#37474f'; cloakHi = '#80cbc4'; }

      drawShape(ctx, c => {
        c.moveTo(3, -9.2);
        c.quadraticCurveTo(-7, -11.5, -13.5, -8.5);
        if (u2 >= 1 || isC3L5) {
          // Potrhaný pískový / přízračný lem pláště (Tulák / Přízrak pouště)
          c.lineTo(-10.5, -4.5);
          c.lineTo(-14.5, -1.5);
          c.lineTo(-10.2, 1.8);
          c.lineTo(-14.2, 5.2);
        } else {
          c.lineTo(-10.5, 0);
        }
        c.lineTo(-13.5, 8.5);
        c.quadraticCurveTo(-7, 11.5, 3, 9.2);
        c.closePath();
      }, cloakCol, OUTLINE, 2.0, true);

      drawHighlight(ctx, c => {
        c.moveTo(2, -7.2);
        c.quadraticCurveTo(-5, -9, -10.5, -6.2);
        c.lineTo(-8.5, -0.5);
        c.lineTo(1, -1.5);
        c.closePath();
      }, cloakHi);

      // Zlatý lem bílého pláště u Zlaté spravedlnosti
      if (isC2L5) {
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-12.5, -7.8);
        ctx.lineTo(-9.8, 0);
        ctx.lineTo(-12.5, 7.8);
        ctx.stroke();
      }

      // C3 Lvl 3+: Kožená / železná ramenní zbroj
      if (isC3L3 || isC3L4) {
        const padCol = isC3L4 ? '#455a64' : '#6d4c41';
        const padHi = isC3L4 ? '#90a4ae' : '#a1887f';
        drawDisk(ctx, 0.5, -8.2, 3.8, padCol, OUTLINE, 1.5, false, padHi);
        drawDisk(ctx, 0.5, 8.2, 3.8, padCol, OUTLINE, 1.5, false, padHi);
      }

      // 3. Doplňky na zádech a u pasu
      // C3 Lvl 2+: Srolovaná cestovní deka na zádech (Nomád)
      if (u2 >= 2 && !isC3L5) {
        drawBox(ctx, -11.5, -6.8, 4.4, 13.6, 2.0, '#8d6e63', OUTLINE, 1.5, true, '#bcaaa4');
        drawBox(ctx, -11.7, -4.2, 4.8, 1.6, 0.4, '#3e2723', OUTLINE, 1.0, false);
        drawBox(ctx, -11.7, 2.6, 4.8, 1.6, 0.4, '#3e2723', OUTLINE, 1.0, false);
      }

      // C1 Lvl 1+: Kožené pouzdro u pasu a mosazná přezka (Rychlé tasení)
      if (u0 >= 1) {
        drawBox(ctx, -3, 7.8, 6.2, 3.6, 1.0, '#4e342e', OUTLINE, 1.4, false, '#795548');
        drawBox(ctx, 1.8, 7.2, 2.5, 2.5, 0.5, '#ffd740', OUTLINE, 1.1, false, '#ffff8d');
      }

      // C2 Lvl 4+: Svitky s vypsanou odměnou u pasu a hvězda na plášti (Lovec odměn / Zlatá spravedlnost)
      if (isC2L4 || isC2L5) {
        drawBox(ctx, -5.5, 7.8, 6.2, 3.2, 1.2, '#fff8e1', OUTLINE, 1.3, false);
        drawDisk(ctx, -2.4, 9.4, 1.2, '#d50000', null, 0, false);
        drawStar(ctx, -3.5, -6.5, 4.2, 1.8, 5, isC2L5 ? '#ffd740' : '#eceff1', OUTLINE, 1.2);
      }

      // C1 Lvl 4+: Křížové nábojové pásy přes hruď (Dvě šestirany / Žhnoucí slunce)
      if (isC1L4 || isC1L5) {
        ctx.strokeStyle = isC1L5 ? '#ffd740' : '#ffb300';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-6, -6.5); ctx.lineTo(5, 6.5);
        ctx.moveTo(-6, 6.5); ctx.lineTo(5, -6.5);
        ctx.stroke();
      }

      // C1 Lvl 2+: Červený šátek kolem krku (Souboj)
      if (u0 >= 2) {
        drawShape(ctx, c => {
          c.moveTo(3, -5.5);
          c.lineTo(7.5, 0);
          c.lineTo(3, 5.5);
          c.lineTo(-2, 4);
          c.lineTo(-2, -4);
          c.closePath();
        }, '#e53935', OUTLINE, 1.4, false);
      }

      // 4. Zbraně podle hlavní cesty
      if (isC2L3 || isC2L4 || isC2L5) {
        // CESTA 2 (Lvl 3–5): Dlouhá puška s dalekohledem -> Lovec odměn -> Zlatá spravedlnost
        const stockCol = isC2L5 ? '#fff8e1' : '#5d4037';
        const barrelCol = isC2L5 ? '#ffd740' : (isC2L4 ? '#263238' : '#455a64');
        const barrelHi = isC2L5 ? '#ffff8d' : '#90a4ae';
        const rifleLen = isC2L5 ? 25 : (isC2L4 ? 22.5 : 20.5);
        const barrelH = isC2L5 ? 4.4 : 3.2;

        // Pažba a tělo dlouhé pušky (posunuté mírně na +Y k pravému rameni)
        drawBox(ctx, -1, 2.2, 9, 4.2, 1.2, stockCol, OUTLINE, 1.6, true);
        drawBox(ctx, 5, 4.3 - barrelH * 0.5, rifleLen, barrelH, 1.1, barrelCol, OUTLINE, 1.8, true, barrelHi);

        // Rozšířené zdobené ústí u Zlaté spravedlnosti
        if (isC2L5) {
          drawBox(ctx, 5 + rifleLen - 3, 1.2, 4.2, 6.2, 1.2, '#ffb300', OUTLINE, 1.6, false, '#ffff8d');
          drawGem(ctx, 12, 4.3, 2.4, '#00e5ff', '#ffffff', 6);
        }

        // Mosazný / zlatý dalekohled na pušce
        drawBox(ctx, 6.5, 0.2, 10.5, 2.8, 1.0, '#ffb300', OUTLINE, 1.4, false, '#fff59d');
        drawDisk(ctx, 17.2, 1.6, 1.6, u1 >= 2 ? '#ff1744' : '#29b6f6', OUTLINE, 1.0, false);

      } else if (isC3L3 || isC3L4 || isC3L5) {
        // CESTA 3 (Lvl 3–5): Vymahač -> Mstitel -> Přízrak pouště (Dvouhlavňová brokovnice)
        const sgLen = isC3L5 ? 18.5 : (isC3L4 ? 17 : 14.5);
        const sgCol = isC3L5 ? '#efebe9' : (isC3L4 ? '#263238' : '#455a64');
        const sgHi = isC3L5 ? '#ffffff' : '#90a4ae';
        const gripCol = isC3L5 ? '#8d6e63' : '#5d4037';

        // Spodní čepel / sekerové ostří pod hlavní u Mstitele (Lvl 4)
        if (isC3L4) {
          drawShape(ctx, c => {
            c.moveTo(11, 5.5);
            c.lineTo(23.5, 5.8);
            c.quadraticCurveTo(20, 10.8, 12.5, 9.2);
            c.closePath();
          }, '#cfd8dc', OUTLINE, 1.6, true);
          drawHighlight(ctx, c => {
            c.moveTo(13, 6.8);
            c.lineTo(21.5, 6.4);
            c.lineTo(17, 9.2);
            c.closePath();
          }, '#ffffff');
        }

        // Pažba a dvojitá hlaveň brokovnice
        drawBox(ctx, 0, 1.5, 7.5, 5.2, 1.4, gripCol, OUTLINE, 1.6, true);
        drawBox(ctx, 5.5, 0.8, sgLen, 3.3, 1.0, sgCol, OUTLINE, 1.6, true, sgHi);
        drawBox(ctx, 5.5, 3.8, sgLen, 3.3, 1.0, sgCol, OUTLINE, 1.6, true, sgHi);

        if (isC3L5) {
          // Kostěné žebrování a svítící tyrkysová ústí kostěné brokovnice
          for (const rx of [9.5, 13.5, 17.5]) {
            drawBox(ctx, rx, 0.3, 2.0, 7.4, 0.8, '#d7ccc8', OUTLINE, 1.2, false, '#ffffff');
          }
          drawDisk(ctx, 5.5 + sgLen, 2.4, 1.3, '#00e5ff', null, 0, false);
          drawDisk(ctx, 5.5 + sgLen, 5.4, 1.3, '#00e5ff', null, 0, false);
        } else {
          // Mosazná objímka hlavní
          drawBox(ctx, 11, 0.6, 2.4, 6.8, 0.6, '#ffb300', OUTLINE, 1.2, false);
        }

      } else if (isC1L3 || isC1L4 || isC1L5) {
        // CESTA 1 (Lvl 3–5): Železná šestirana -> Dvě šestirany -> Žhnoucí slunce
        const dual = isC1L4 || isC1L5;
        const revSides = dual ? [-1, 1] : [1];
        const barrelCol = isC1L5 ? '#ffd740' : '#607d8b';
        const barrelHi = isC1L5 ? '#ffff8d' : '#cfd8dc';
        const cylCol = isC1L5 ? '#ff6d00' : '#37474f';

        for (const sd of revSides) {
          const ry = dual ? sd * 6.8 : 5.4;
          // Dřevěná / zlatohnědá pažba revolveru
          drawBox(ctx, 2.5, ry - 1.9, 5.5, 3.8, 1.1, isC1L5 ? '#bf360c' : '#5d4037', OUTLINE, 1.5, false);
          // Šestiranný bubínek
          drawBox(ctx, 6.8, ry - 2.6, 5.2, 5.2, 1.4, cylCol, OUTLINE, 1.6, true, isC1L5 ? '#ffab40' : '#90a4ae');
          // Masivní hlaveň šestirany
          drawBox(ctx, 11.2, ry - 1.7, 10.5, 3.4, 1.0, barrelCol, OUTLINE, 1.7, true, barrelHi);
          if (isC1L5) {
            // Rudě rozžhavené ústí revolveru
            drawHighlight(ctx, c => rr(c, 16.5, ry - 1.2, 4.8, 2.4, 0.8), '#ff1744');
            drawDisk(ctx, 21.2, ry, 1.3, '#ffff00', null, 0, false);
          }
        }

      } else {
        // Základní trpasličí bambitky (pár krátkých křesadlových pistolí s rozšířeným mosazným ústím)
        for (const sd of [-1, 1]) {
          const py = sd * 6.4;
          drawBox(ctx, 2.5, py - 1.8, 6.5, 3.6, 1.0, '#6d4c41', OUTLINE, 1.5, true, '#a1887f');
          drawBox(ctx, 7.5, py - 1.5, 6.5, 3.0, 0.8, '#455a64', OUTLINE, 1.5, false, '#90a4ae');
          // Mosazné trychtýřové ústí bambitky
          drawShape(ctx, c => {
            c.moveTo(13, py - 1.6);
            c.lineTo(16.5, py - 2.6);
            c.lineTo(16.5, py + 2.6);
            c.lineTo(13, py + 1.6);
            c.closePath();
          }, '#ffb300', OUTLINE, 1.4, false);
        }
      }

      // 5. Hlava, maska/šátek, monokl a širák střelce
      if (isC3L5) {
        // Přízrak pouště: Temná kapuce se svítícíma tyrkysovýma očima
        drawDisk(ctx, 0.5, 0, 6.6, '#263238', OUTLINE, 1.9, true, '#546e7a');
        drawDisk(ctx, 3.2, 0, 4.2, '#111111', null, 0, false);
        for (const ey of [-2.0, 2.0]) {
          drawDisk(ctx, 4.6, ey, 1.5, '#00e5ff', null, 0, false, '#ffffff');
        }
      } else {
        // Tvář střelce
        drawDisk(ctx, 1.8, 0, 5.2, '#ffccbc', OUTLINE, 1.6, false);

        // C3 Lvl 4: Kovová maska Mstitele, jinak C3 Lvl 2+ šátek přes ústa (Nomád)
        if (isC3L4) {
          drawShape(ctx, c => {
            c.arc(2.4, 0, 5.3, -PI * 0.45, PI * 0.45);
            c.lineTo(1.5, 0);
            c.closePath();
          }, '#78909c', OUTLINE, 1.5, false);
          drawRivet(ctx, 5.5, -2.0, 0.9, '#eceff1');
          drawRivet(ctx, 5.5, 2.0, 0.9, '#eceff1');
        } else if (u2 >= 2) {
          drawShape(ctx, c => {
            c.arc(2.2, 0, 5.2, -PI * 0.42, PI * 0.42);
            c.lineTo(1.2, 0);
            c.closePath();
          }, '#d7ccc8', OUTLINE, 1.3, false);
        }

        // C2 Lvl 2+: Monokl s rudým sklem (Střed terče)
        if (u1 >= 2) {
          drawDisk(ctx, 5.8, 2.4, 2.1, '#ff1744', '#ffd740', 1.3, false, '#ff8a80');
        }

        // Široký klobouk střelce shora
        let hatBrim = '#5d4037';
        let hatCrown = '#3e2723';
        let hatBand = '#bf360c';
        if (isC1L4) { hatBrim = '#212121'; hatCrown = '#37474f'; hatBand = '#ffb300'; }
        if (isC1L5) { hatBrim = '#263238'; hatCrown = '#bf360c'; hatBand = '#ffd740'; }
        if (isC2L4) { hatBrim = '#1e293b'; hatCrown = '#0f172a'; hatBand = '#cfd8dc'; }
        if (isC2L5) { hatBrim = '#fff8e1'; hatCrown = '#ffffff'; hatBand = '#ffd740'; }
        if (isC3L4) { hatBrim = '#263238'; hatCrown = '#b71c1c'; hatBand = '#78909c'; }

        // Krempa klobouku
        drawShape(ctx, c => c.ellipse(0, 0, 7.6, 8.8, 0, 0, TAU), hatBrim, OUTLINE, 1.9, true);

        // C2 Lvl 1+: Orlí pero za stuhou klobouku (Orlí zrak)
        if (u1 >= 1) {
          drawShape(ctx, c => {
            c.moveTo(-1, -6.2);
            c.quadraticCurveTo(-8.5, -12.5, -13.5, -8.5);
            c.quadraticCurveTo(-8, -4.5, -1, -6.2);
            c.closePath();
          }, '#fff8e1', OUTLINE, 1.3, false);
          drawHighlight(ctx, c => {
            c.moveTo(-8, -9.8);
            c.lineTo(-13, -8.5);
            c.lineTo(-9, -7.2);
            c.closePath();
          }, isC2L5 ? '#ffd740' : '#6d4c41');
        }

        // Koruna klobouku se stuhou
        drawDisk(ctx, -0.4, 0, 5.2, hatBand, OUTLINE, 1.4, false);
        drawDisk(ctx, -0.4, 0, 4.1, hatCrown, OUTLINE, 1.3, false, 'rgba(255, 255, 255, 0.22)');

        // Znak slunce na klobouku (C1 Lvl 5: Žhnoucí slunce) nebo zlatá hvězda (C2 Lvl 5: Zlatá spravedlnost)
        if (isC1L5) {
          drawStar(ctx, 0.2, 0, 3.8, 1.8, 8, '#ffea00', '#ff3d00', 1.0);
        } else if (isC2L5) {
          drawStar(ctx, 0.2, 0, 3.5, 1.5, 5, '#ffd740', OUTLINE, 1.0);
        }
      }

      // 6. Záblesk výstřelu před hlavní při s.firing > 0
      if (firing > 0.05) {
        const fxX = (isC2L3 || isC2L4 || isC2L5) ? 28 : 22;
        const fxY = (isC2L3 || isC2L4 || isC2L5) ? 4.3 : ((isC3L3 || isC3L4 || isC3L5) ? 3.8 : 5.6);
        drawHighlight(ctx, c => c.arc(fxX, fxY, 3.2 * firing + 1.2, 0, TAU), isC3L5 ? 'rgba(0, 229, 255, 0.75)' : 'rgba(255, 234, 0, 0.82)');
      }

      ctx.restore();
    }
  };

  // ============================================================================
  // VĚŽ 2: STRÁŽCE NEBES (strazce_nebes, poloměr 17 px, 2×r = 34 px)
  // ============================================================================
  TDS.drawers.strazce_nebes = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);

      if (mp.path === 1 && mp.level >= 5) {
        // C1 Lvl 5: Věštec dálek — Nebeská oblačná svatyně se zlatým kruhem
        const puffs = [
          [0, -15, 6.8], [11, -11, 6.2], [15, 0, 6.8], [11, 11, 6.2],
          [0, 15, 6.8], [-11, 11, 6.2], [-15, 0, 6.8], [-11, -11, 6.2]
        ];
        ctx.fillStyle = SHADOW_COL;
        ctx.beginPath();
        ctx.arc(2.5, 3, 18.5, 0, TAU);
        ctx.fill();

        for (const [px, py, pr] of puffs) {
          drawDisk(ctx, px, py, pr, '#e1f5fe', OUTLINE, 1.7, false, '#ffffff');
        }
        drawDisk(ctx, 0, 0, 13.5, '#fff8e1', OUTLINE, 1.6, false, '#ffffff');
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 1 && mp.level >= 3) {
        // C1 Lvl 3–4: Tkadlec větru / Mudrc vichru — Světlá mramorová plošina s větrnými víry a lístky
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 17, '#e0f7fa', '#80deea', '#ffffff', 213);
        ctx.strokeStyle = '#00bcd4';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const a = (i * TAU) / 3;
          ctx.beginPath();
          ctx.arc(0, 0, 11.5, a, a + 1.3);
          ctx.stroke();
        }
        if (isL4) {
          for (let i = 0; i < 4; i++) {
            const la = (i * PI) / 2 + 0.4;
            ctx.save();
            ctx.translate(Math.cos(la) * 15, Math.sin(la) * 15);
            ctx.rotate(la + PI * 0.5);
            drawShape(ctx, c => c.ellipse(0, 0, 3.2, 1.5, 0, 0, TAU), '#26a69a', OUTLINE, 1.1, false);
            ctx.restore();
          }
        }

      } else if (mp.path === 2 && mp.level >= 5) {
        // C2 Lvl 5: Vládce bouřného hněvu — Bouřný oltář se zabodnutými zářícími šípy po obvodu
        drawStoneCircleBase(ctx, 17.8, '#1a237e', '#0d47a1', '#4fc3f7', 225);
        ctx.strokeStyle = '#ffea00';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, TAU);
        ctx.stroke();

        // 4 zabodnuté zářící hromové šípy kolem archonta
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2 + PI / 4;
          const ax = Math.cos(a) * 15.8;
          const ay = Math.sin(a) * 15.8;
          drawDisk(ctx, ax, ay, 3.2, '#00e5ff', OUTLINE, 1.3, true, '#ffffff');
          drawStar(ctx, ax, ay, 4.8, 1.8, 4, '#ffea00', OUTLINE, 1.0, a);
        }

      } else if (mp.path === 2 && mp.level >= 3) {
        // C2 Lvl 3–4: Bouřný vodič / Rozkaz hromu — Tmavomodrá kamenná základna se zlatými blesky
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 17.2, isL4 ? '#1e293b' : '#455a64', isL4 ? '#1e3a8a' : '#263238', '#81d4fa', 223);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2);
          drawBox(ctx, 12.5, -2, 5, 4, 1, isL4 ? '#ffd740' : '#ffb300', OUTLINE, 1.3, false, '#ffff8d');
          ctx.restore();
        }

      } else if (mp.path === 3 && mp.level >= 5) {
        // C3 Lvl 5: Milost zimy — Zasněžená krystalová svatyně zimní bohyně
        drawHighlight(ctx, c => c.arc(0, 0, 21, 0, TAU), 'rgba(225, 245, 254, 0.35)');
        drawStoneCircleBase(ctx, 17.8, '#b3e5fc', '#4fc3f7', '#ffffff', 235);
        drawStar(ctx, 0, 0, 14, 6, 6, '#e1f5fe', '#0288d1', 1.4);
        // Sněhové vločky / závěje kolem podstavce
        for (let i = 0; i < 6; i++) {
          const sa = (i * TAU) / 6 + 0.25;
          drawDisk(ctx, Math.cos(sa) * 17.2, Math.sin(sa) * 17.2, 2.4, '#ffffff', OUTLINE, 1.1, false);
        }

      } else if (mp.path === 3 && mp.level >= 3) {
        // C3 Lvl 3–4: Mrazivý řetěz / Zmrzlý rozsudek — Ledový kruh s krystaly
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 17.2, '#81d4fa', '#0288d1', '#e1f5fe', 233);
        if (isL4) {
          for (let i = 0; i < 4; i++) {
            const ca = (i * PI) / 2 + PI / 4;
            drawGem(ctx, Math.cos(ca) * 15.5, Math.sin(ca) * 15.5, 3.2, '#00e5ff', '#ffffff', 6);
          }
        }

      } else {
        // Základní nebeský kamenný podstavec s modrými žilkami
        drawStoneCircleBase(ctx, 16.5, '#78909c', '#546e7a', '#cfd8dc', 201);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, TAU);
        ctx.stroke();
      }

      ctx.restore();
    },

    turret: function (ctx, up, s) {
      ctx.save();
      const mp = getMainPath(up);
      const { u0, u1, u2 } = mp;
      const state = s || {};
      const firing = state.firing || 0;
      const buffed = Boolean(state.buffed);

      if (buffed) {
        drawHighlight(ctx, c => c.arc(0, 0, 15.8, 0, TAU), 'rgba(244, 114, 182, 0.22)');
      }

      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC3L5 = mp.path === 3 && mp.level >= 5;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L3 = mp.path === 3 && mp.level === 3;

      // 1. Aury 5. úrovní
      if (isC1L5) {
        drawHighlight(ctx, c => c.arc(0, 0, 19, 0, TAU), 'rgba(255, 245, 157, 0.25)');
      } else if (isC2L5) {
        drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(0, 229, 255, 0.28)');
      } else if (isC3L5) {
        drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(179, 229, 252, 0.30)');
        // Drobné poletující sněhové vločky kolem Zimní bohyně
        for (const [fx, fy] of [[-12, -12], [4, -15], [-13, 11], [5, 15]]) {
          drawStar(ctx, fx, fy, 2.5, 1.0, 6, '#ffffff', '#0288d1', 0.8);
        }
      }

      // 2. C1 Lvl 2+: Tyrkysová šerpa vlající vzadu ve větru (Cit vánku)
      if (u0 >= 2) {
        for (const side of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(-4, side * 3.5);
            c.quadraticCurveTo(-13, side * 9.5, -20, side * 6.5);
            c.quadraticCurveTo(-14, side * 4.5, -6, side * 1.5);
            c.closePath();
          }, '#26c6da', OUTLINE, 1.3, false);
        }
      }

      // 3. Plášť / roucho / zbroj lučištníka
      let robeCol = '#0284c7';
      let robeHi = '#38bdf8';
      if (isC1L3) { robeCol = '#e0f7fa'; robeHi = '#ffffff'; }
      if (isC1L4) { robeCol = '#00acc1'; robeHi = '#e0f7fa'; }
      if (isC1L5) { robeCol = '#fff8e1'; robeHi = '#ffffff'; }
      if (isC2L3) { robeCol = '#1565c0'; robeHi = '#42a5f5'; }
      if (isC2L4) { robeCol = '#1e3a8a'; robeHi = '#3b82f6'; }
      if (isC2L5) { robeCol = '#0d47a1'; robeHi = '#00e5ff'; }
      if (isC3L3) { robeCol = '#0288d1'; robeHi = '#81d4fa'; }
      if (isC3L4) { robeCol = '#29b6f6'; robeHi = '#e1f5fe'; }
      if (isC3L5) { robeCol = '#e1f5fe'; robeHi = '#ffffff'; }

      drawShape(ctx, c => {
        c.moveTo(2.5, -8.6);
        c.quadraticCurveTo(-7, -11, -13, -7.8);
        c.lineTo(-10, 0);
        c.lineTo(-13, 7.8);
        c.quadraticCurveTo(-7, 11, 2.5, 8.6);
        c.closePath();
      }, robeCol, OUTLINE, 1.9, true);

      drawHighlight(ctx, c => {
        c.moveTo(1.5, -6.8);
        c.quadraticCurveTo(-5.5, -8.5, -10.5, -5.5);
        c.lineTo(-8, 0);
        c.lineTo(0.5, -1.5);
        c.closePath();
      }, robeHi);

      // Toulec se zářícími šípy na zádech (pokud nemá oblačný plášť Věštce)
      if (!isC1L5) {
        drawBox(ctx, -8.5, -9.8, 5.8, 3.8, 1.0, '#4e342e', OUTLINE, 1.4, false);
        drawDisk(ctx, -10, -8.6, 1.3, u2 >= 1 ? '#80d8ff' : (u1 >= 2 ? '#ffea00' : '#e0f7fa'), OUTLINE, 0.9, false);
        drawDisk(ctx, -10, -7.0, 1.3, u2 >= 1 ? '#80d8ff' : (u1 >= 2 ? '#ffea00' : '#e0f7fa'), OUTLINE, 0.9, false);
      }

      // C3 Lvl 2+: Modrá kožešina na ramenou (Ledový vrták) nebo ledové krystaly (C3 Lvl 4+)
      if (isC3L4 || isC3L5) {
        for (const side of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(-2, side * 6.5);
            c.lineTo(1.5, side * 12.5);
            c.lineTo(4.5, side * 7.5);
            c.closePath();
          }, '#80d8ff', OUTLINE, 1.5, false);
          drawHighlight(ctx, c => {
            c.moveTo(-0.5, side * 7.2);
            c.lineTo(1.5, side * 11.2);
            c.lineTo(2.5, side * 7.5);
            c.closePath();
          }, '#ffffff');
        }
      } else if (u2 >= 2) {
        drawShape(ctx, c => c.ellipse(-1, -7.8, 4.8, 2.8, -0.2, 0, TAU), '#b3e5fc', OUTLINE, 1.4, false);
        drawShape(ctx, c => c.ellipse(-1, 7.8, 4.8, 2.8, 0.2, 0, TAU), '#b3e5fc', OUTLINE, 1.4, false);
      }

      // C2 Lvl 3+: Kovové bouřné vodiče na ramenou se skákajícími blesky (Bouřný vodič / Rozkaz hromu / Vládce)
      if (isC2L3 || isC2L4 || isC2L5) {
        const coilCol = isC2L4 || isC2L5 ? '#ffd740' : '#b0bec5';
        for (const side of [-1, 1]) {
          drawDisk(ctx, 0, side * 8.4, 3.5, coilCol, OUTLINE, 1.5, false, '#ffffff');
          drawDisk(ctx, 0, side * 8.4, 1.7, '#00e5ff', null, 0, false);
          drawLightningArc(ctx, 0, side * 8.4, 10, side * 10.5, 3, 2.2, isC2L4 || isC2L5 ? '#ffea00' : '#80d8ff', 1.5, side > 0 ? 31 : 37);
        }
      }

      // Zlaté bleskové zdobení na zbroji (C2 Lvl 4+)
      if (isC2L4 || isC2L5) {
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, -4); ctx.lineTo(-2, -1); ctx.lineTo(-5, 2); ctx.lineTo(1, 5);
        ctx.stroke();
      }

      // 4. Luk Strážce nebes podle hlavní cesty
      const stringPull = firing > 0 ? 5.5 : 2.5;

      if (isC1L5) {
        // Obří luk z oblaků (Věštec dálek)
        const cloudLimbs = [
          [9, -15.5, 4.2], [13.5, -11.5, 4.6], [16.5, -6, 4.4],
          [16.5, 6, 4.4], [13.5, 11.5, 4.6], [9, 15.5, 4.2]
        ];
        for (const [cx, cy, cr] of cloudLimbs) {
          drawDisk(ctx, cx, cy, cr, '#e1f5fe', OUTLINE, 1.6, false, '#ffffff');
        }
        drawBox(ctx, 13.5, -4, 4.2, 8, 1.5, '#ffd740', OUTLINE, 1.5, false, '#ffff8d');

      } else if (isC2L4 || isC2L5) {
        // Luk z čisté elektřiny (Rozkaz hromu / Vládce bouřného hněvu)
        drawShape(ctx, c => {
          c.moveTo(8, -16);
          c.lineTo(14, -11);
          c.lineTo(12.5, -6);
          c.lineTo(17.5, 0);
          c.lineTo(12.5, 6);
          c.lineTo(14, 11);
          c.lineTo(8, 16);
          c.lineTo(10.5, 9.5);
          c.lineTo(9.5, 4.5);
          c.lineTo(13.2, 0);
          c.lineTo(9.5, -4.5);
          c.lineTo(10.5, -9.5);
          c.closePath();
        }, isC2L5 ? '#ffea00' : '#00e5ff', OUTLINE, 1.7, true);
        drawHighlight(ctx, c => {
          c.moveTo(10, -13);
          c.lineTo(15.5, 0);
          c.lineTo(10, 13);
          c.lineTo(12.5, 0);
          c.closePath();
        }, '#ffffff');

      } else if (isC3L3 || isC3L4 || isC3L5) {
        // Luk z průzračného ledu / ledových krystalů (Mrazivý řetěz / Zmrzlý rozsudek / Milost zimy)
        const iceCol = isC3L5 ? '#80d8ff' : '#4fc3f7';
        drawShape(ctx, c => {
          c.moveTo(7.5, -15.5);
          c.lineTo(14.5, -9.5);
          c.lineTo(17.5, 0);
          c.lineTo(14.5, 9.5);
          c.lineTo(7.5, 15.5);
          c.lineTo(11, 8.5);
          c.lineTo(13.2, 0);
          c.lineTo(11, -8.5);
          c.closePath();
        }, iceCol, OUTLINE, 1.8, true);
        drawHighlight(ctx, c => {
          c.moveTo(9, -13.5);
          c.lineTo(16, 0);
          c.lineTo(13.5, 0);
          c.closePath();
        }, '#ffffff');

        if (isC3L5) {
          // Krystalové hroty na luku Zimní bohyně
          for (const side of [-1, 1]) {
            drawGem(ctx, 14.5, side * 9.5, 3.0, '#e1f5fe', '#ffffff', 6);
          }
        }
        // Řetěz z rampouchů (C3 Lvl 3+)
        for (const ry of [-11.5, -6.5, 6.5, 11.5]) {
          drawShape(ctx, c => {
            c.moveTo(13, ry - 1.3);
            c.lineTo(19, ry);
            c.lineTo(13, ry + 1.3);
            c.closePath();
          }, '#e1f5fe', OUTLINE, 1.1, false);
        }

      } else {
        // Základní luk ze dřeva zasaženého bleskem (+ pírko, jinovatka, bleskové zářezy nebo větrné proudy)
        drawShape(ctx, c => {
          c.moveTo(7.5, -14.5);
          c.quadraticCurveTo(18.5, 0, 7.5, 14.5);
          c.lineTo(5.2, 12.2);
          c.quadraticCurveTo(14.2, 0, 5.2, -12.2);
          c.closePath();
        }, '#5d4037', OUTLINE, 1.8, true);

        // Modré žilky blesku ve dřevě (nebo zlaté zářezy od C2 Lvl 2+, případně jinovatka od C3 Lvl 2+)
        ctx.strokeStyle = u1 >= 2 ? '#ffea00' : (u2 >= 2 ? '#e1f5fe' : '#38bdf8');
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(8, -11); ctx.lineTo(11.5, -5); ctx.lineTo(10.5, -2);
        ctx.moveTo(10.5, 2); ctx.lineTo(11.5, 5); ctx.lineTo(8, 11);
        ctx.stroke();

        // C1 Lvl 1+: Světlé větrné pírko na horním rameni luku (Souznění s větrem)
        if (u0 >= 1) {
          drawShape(ctx, c => {
            c.moveTo(7.5, -14);
            c.quadraticCurveTo(3, -19.5, -2.5, -16.5);
            c.quadraticCurveTo(2.5, -13.5, 7.5, -14);
            c.closePath();
          }, '#e0f7fa', OUTLINE, 1.2, false);
        }

        // C1 Lvl 3–4: Vzdušné proudy obtočené kolem luku (Tkadlec větru / Mudrc vichru)
        if (isC1L3 || isC1L4) {
          ctx.strokeStyle = '#80deea';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(6, -13);
          ctx.quadraticCurveTo(17, -6, 11, 0);
          ctx.quadraticCurveTo(17, 6, 6, 13);
          ctx.stroke();
        }
      }

      // 5. Tětiva (od C2 Lvl 1+ jiskří modrou elektřinou)
      if (u1 >= 1) {
        drawLightningArc(ctx, 8, -14, stringPull, 0, 3, 1.8, '#00e5ff', 1.6, 51);
        drawLightningArc(ctx, stringPull, 0, 8, 14, 3, 1.8, '#00e5ff', 1.6, 52);
      } else {
        ctx.strokeStyle = '#e0f7fa';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(8, -14);
        ctx.lineTo(stringPull, 0);
        ctx.lineTo(8, 14);
        ctx.stroke();
      }

      // 6. Založený šíp (nebo vějíř 3 šípů u Mudrce vichru C1 Lvl 4)
      const arrowAngles = isC1L4 ? [-0.22, 0, 0.22] : [0];
      const tipCol = u2 >= 1 ? '#80d8ff' : (u1 >= 2 ? '#ffea00' : (isC1L5 ? '#ffd740' : '#00e5ff'));
      for (const aa of arrowAngles) {
        ctx.save();
        ctx.rotate(aa);
        drawBox(ctx, stringPull, -1.0, 17, 2.0, 0.6, '#e0f7fa', OUTLINE, 1.2, false);
        drawShape(ctx, c => {
          c.moveTo(stringPull + 15, -3.4);
          c.lineTo(stringPull + 22, 0);
          c.lineTo(stringPull + 15, 3.4);
          c.lineTo(stringPull + 17, 0);
          c.closePath();
        }, tipCol, OUTLINE, 1.3, false);
        ctx.restore();
      }

      // 7. Hlava, kapuce, koruna z blesků, zlaté oko nebo diadém Zimní bohyně
      drawDisk(ctx, 1.2, 0, 5.2, '#ffccbc', OUTLINE, 1.6, false);

      if (isC1L5) {
        // Věštec dálek: Bílozlatá kápě a zářící zlaté oko na čele
        drawShape(ctx, c => {
          c.moveTo(3.5, -5.6);
          c.quadraticCurveTo(-5, -7.5, -9.5, 0);
          c.quadraticCurveTo(-5, 7.5, 3.5, 5.6);
          c.closePath();
        }, '#fff8e1', OUTLINE, 1.7, true);
        drawShape(ctx, c => c.ellipse(3.8, 0, 2.0, 3.2, 0, 0, TAU), '#ffd740', OUTLINE, 1.2, false);
        drawDisk(ctx, 4.2, 0, 1.1, '#ffffff', null, 0, false);

      } else if (isC2L5) {
        // Vládce bouřného hněvu: Koruna z blesků
        drawDisk(ctx, 0.5, 0, 5.4, '#1a237e', OUTLINE, 1.7, true, '#3949ab');
        drawShape(ctx, c => {
          c.moveTo(2, -5.8);
          c.lineTo(7.5, -7.2);
          c.lineTo(4.8, -2.5);
          c.lineTo(9.2, 0);
          c.lineTo(4.8, 2.5);
          c.lineTo(7.5, 7.2);
          c.lineTo(2, 5.8);
          c.closePath();
        }, '#ffea00', OUTLINE, 1.4, false);

      } else if (isC3L5) {
        // Milost zimy: Splývavé stříbrobílé vlasy a krystalová korunka Zimní bohyně
        drawShape(ctx, c => {
          c.moveTo(3, -5.5);
          c.quadraticCurveTo(-6, -8.5, -12.5, -5.2);
          c.lineTo(-9.5, 0);
          c.lineTo(-12.5, 5.2);
          c.quadraticCurveTo(-6, 8.5, 3, 5.5);
          c.closePath();
        }, '#f8fafc', OUTLINE, 1.6, true);
        drawGem(ctx, 4.8, 0, 2.6, '#00e5ff', '#ffffff', 6);

      } else if (isC3L4) {
        // Zmrzlý rozsudek: Ledová přilba a modře svítící oči
        drawDisk(ctx, 0.6, 0, 5.6, '#4fc3f7', OUTLINE, 1.7, true, '#e1f5fe');
        drawDisk(ctx, 4.6, -2.0, 1.3, '#00e5ff', null, 0, false, '#ffffff');
        drawDisk(ctx, 4.6, 2.0, 1.3, '#00e5ff', null, 0, false, '#ffffff');

      } else {
        // Kapuce / čelenka Strážce nebes
        const hoodCol = (isC1L3 || isC1L4) ? '#e0f7fa' : (isC2L4 ? '#1e3a8a' : '#0369a1');
        drawShape(ctx, c => {
          c.moveTo(3.8, -5.4);
          c.quadraticCurveTo(-4.5, -7.2, -9.2, 0);
          c.quadraticCurveTo(-4.5, 7.2, 3.8, 5.4);
          c.closePath();
        }, hoodCol, OUTLINE, 1.7, true);
      }

      ctx.restore();
    }
  };

  // ============================================================================
  // VĚŽ 3: TRPASLIČÍ SLIZOSAV (trpaslici_slizosav, poloměr 22 px, 2×r = 44 px)
  // ============================================================================
  TDS.drawers.trpaslici_slizosav = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);

      if (mp.path === 1 && mp.level >= 5) {
        // C1 Lvl 5: Všežravý slizosav — Kolosální zlatofialový osmiboký portálový podstavec
        drawShape(ctx, c => polyPath(c, 0, 0, 22.8, 8, PI / 8), '#ffb300', OUTLINE, 2.3, true);
        drawShape(ctx, c => polyPath(c, 0, 0, 18.5, 8, PI / 8), '#311b92', OUTLINE, 1.7, false);
        ctx.strokeStyle = '#ea80fc';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 13.5, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawGem(ctx, 19.5, 0, 3.0, '#aa00ff', '#f3e5f5', 6);
          ctx.restore();
        }

      } else if (mp.path === 1 && mp.level >= 3) {
        // C1 Lvl 3–4: Drtič obrů / Pohlcující trychtýř — Ocelová základna s fialovými runovými svorkami
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 21.8, '#455a64', '#263238', '#90a4ae', 313);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawBox(ctx, 15.5, -3.2, 6.2, 6.4, 1.2, isL4 ? '#7b1fa2' : '#5e35b1', OUTLINE, 1.5, false, '#ea80fc');
          ctx.restore();
        }

      } else if (mp.path === 2 && mp.level >= 5) {
        // C2 Lvl 5: Tavicí tlama — Čedičová slévárna s lávovými kanálky a zlatým okováním
        drawStoneCircleBase(ctx, 22.5, '#212121', '#3e2723', '#ff7043', 325);
        drawDisk(ctx, 0, 0, 16, '#ff3d00', OUTLINE, 1.6, false, '#ffab00');
        // Mříž nad lávou a zlaté patky po obvodu
        drawBox(ctx, -14, -2.2, 28, 4.4, 1, '#263238', OUTLINE, 1.4, false);
        drawBox(ctx, -2.2, -14, 4.4, 28, 1, '#263238', OUTLINE, 1.4, false);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawBox(ctx, 16.5, -4, 6, 8, 1.4, '#ffd740', OUTLINE, 1.5, false, '#ffff8d');
          ctx.restore();
        }

      } else if (mp.path === 2 && mp.level >= 3) {
        // C2 Lvl 3–4: Šrotožrout / Šrotomet — Průmyslová podlaha s košem na šrot
        drawStoneCircleBase(ctx, 21.8, '#546e7a', '#37474f', '#90a4ae', 323);
        // Koš na šrot u okraje základny
        drawDisk(ctx, -14.5, 12.5, 5.8, '#37474f', OUTLINE, 1.7, true, '#78909c');
        drawDisk(ctx, -15.2, 11.8, 2.4, '#ffb300', OUTLINE, 1.0, false);
        drawBox(ctx, -13.8, 12.2, 3.4, 2.4, 0.5, '#cfd8dc', OUTLINE, 1.0, false);

      } else if (mp.path === 3 && mp.level >= 3) {
        // C3 Lvl 3–5: Přistávací dokovací plošina pro vznášející se slizosav
        const isL5 = mp.level >= 5;
        const isL4 = mp.level === 4;
        drawShape(ctx, c => polyPath(c, 0, 0, 22.2, 8, PI / 8), isL5 ? '#212121' : (isL4 ? '#b71c1c' : '#00695c'), OUTLINE, 2.2, true);
        drawDisk(ctx, 0, 0, 17.5, '#37474f', OUTLINE, 1.7, false, '#607d8b');
        // Přistávací kruh uprostřed plošiny
        ctx.strokeStyle = isL5 ? '#ffd740' : (isL4 ? '#ffab00' : '#4db6ac');
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawBox(ctx, 16, -2.5, 5.5, 5, 1, isL5 ? '#ffd740' : '#ffb300', OUTLINE, 1.4, false, '#ffff8d');
          ctx.restore();
        }

      } else {
        // Základní trpasličí dílenský kruh s kovovým roštem a nýty
        drawStoneCircleBase(ctx, 21.2, '#607d8b', '#455a64', '#b0bec5', 301);
        drawDisk(ctx, 0, 0, 14.5, '#37474f', OUTLINE, 1.5, false, '#546e7a');
        for (let i = 0; i < 6; i++) {
          const ra = (i * TAU) / 6;
          drawRivet(ctx, Math.cos(ra) * 12, Math.sin(ra) * 12, 1.2, '#cfd8dc');
        }
      }

      ctx.restore();
    },

    turret: function (ctx, up, s) {
      ctx.save();
      const mp = getMainPath(up);
      const { u0, u1, u2 } = mp;
      const state = s || {};
      const firing = state.firing || 0;
      const buffed = Boolean(state.buffed);

      if (buffed) {
        drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(244, 114, 182, 0.22)');
      }

      // CESTA 3 (Lvl 3–5): Vznášející se Terénní slizosav / Rozběsněný drtič / Bloudící zkáza
      if (mp.path === 3 && mp.level >= 3) {
        drawHoverSlizosavUnit(ctx, up, 0, false);
        ctx.restore();
        return;
      }

      const pumpJitter = firing * -1.8;
      ctx.translate(pumpJitter, 0);

      // CESTA 1 Lvl 5: Všežravý slizosav — Kolosální zlatofialový stroj se třemi hubicemi a portálem uprostřed
      if (mp.path === 1 && mp.level >= 5) {
        // Zadní zlatofialová parní komora a trpasličí operátor
        drawBox(ctx, -19, -12.5, 16, 25, 5, '#4a148c', OUTLINE, 2.1, true, '#7b1fa2');
        drawBox(ctx, -16.5, -9.5, 11, 19, 3, '#ffb300', OUTLINE, 1.6, false, '#fff59d');

        // Tři zlatofialové sací hubice (střední + dvě boční)
        const nozAngles = [-0.46, 0, 0.46];
        for (const na of nozAngles) {
          ctx.save();
          ctx.rotate(na);
          const len = na === 0 ? 25 : 22.5;
          const mw = na === 0 ? 7.8 : 5.8;
          drawBox(ctx, 4, -3.5, 9, 7, 1.5, '#6a1b9a', OUTLINE, 1.6, false);
          drawShape(ctx, c => {
            c.moveTo(11, -3.6);
            c.lineTo(len, -mw);
            c.lineTo(len, mw);
            c.lineTo(11, 3.6);
            c.closePath();
          }, '#ffb300', OUTLINE, 1.9, true);
          drawHighlight(ctx, c => {
            c.moveTo(12, -2.5);
            c.lineTo(len - 1, -mw + 1.5);
            c.lineTo(len - 1, 0);
            c.lineTo(12, 0);
            c.closePath();
          }, '#ffff8d');
          // Fialový vír v ústí každé hubice
          drawShape(ctx, c => c.ellipse(len - 1.2, 0, 2.0, mw - 1.6, 0, 0, TAU), '#311b92', OUTLINE, 1.3, false);
          drawHighlight(ctx, c => c.ellipse(len - 1.2, 0, 1.0, (mw - 2) * 0.55, 0, 0, TAU), '#ea80fc');
          ctx.restore();
        }

        // Hlavní vířící dimenzionální portál uprostřed stroje
        drawDisk(ctx, -1, 0, 11.2, '#ffd740', OUTLINE, 2.1, true, '#ffff8d');
        drawDisk(ctx, -1, 0, 8.2, '#311b92', OUTLINE, 1.6, false);
        ctx.strokeStyle = '#ea80fc';
        ctx.lineWidth = 2.0;
        for (let i = 0; i < 3; i++) {
          const pa = (i * TAU) / 3 + 0.4;
          ctx.beginPath();
          ctx.arc(-1, 0, 5.4, pa, pa + 1.45);
          ctx.stroke();
        }
        drawDisk(ctx, -1, 0, 2.4, '#ffffff', null, 0, false);

        ctx.restore();
        return;
      }

      // CESTA 2 Lvl 5: Tavicí tlama — Rozžhavená pec s tlamou plnou lávy a zlatým okováním
      if (mp.path === 2 && mp.level >= 5) {
        // Zadní vysoká pec se zlatým okováním a komínem na lávové kostky
        drawBox(ctx, -19.5, -12, 20, 24, 5, '#263238', OUTLINE, 2.2, true, '#546e7a');
        drawBox(ctx, -17.5, -10, 16, 20, 3.5, '#ffb300', OUTLINE, 1.6, false, '#fff59d');
        drawBox(ctx, -15.5, -7.8, 12, 15.6, 2.5, '#ff3d00', OUTLINE, 1.4, false);
        drawHighlight(ctx, c => rr(c, -13.5, -5.5, 8, 11, 2), '#ffab00');
        // Horní tavicí moždíř na kostky
        drawDisk(ctx, -9.5, 0, 5.8, '#212121', OUTLINE, 1.8, false);
        drawDisk(ctx, -9.5, 0, 3.6, '#ffea00', null, 0, false, '#ffffff');

        // Obří dračí tavicí tlama vpředu (+X) plná bublající lávy a zlatých zubů
        drawShape(ctx, c => {
          c.moveTo(0, -10.5);
          c.lineTo(22.5, -13.5);
          c.lineTo(22.5, 13.5);
          c.lineTo(0, 10.5);
          c.closePath();
        }, '#37474f', OUTLINE, 2.2, true);

        // Zlaté okování čelistí
        drawBox(ctx, 0, -11.5, 22, 3.6, 1.2, '#ffd740', OUTLINE, 1.5, false, '#ffff8d');
        drawBox(ctx, 0, 7.9, 22, 3.6, 1.2, '#ffd740', OUTLINE, 1.5, false, '#ffff8d');

        // Žhnoucí láva uvnitř chřtánu
        drawShape(ctx, c => {
          c.moveTo(3, -7.5);
          c.lineTo(21, -9.5);
          c.lineTo(21, 9.5);
          c.lineTo(3, 7.5);
          c.closePath();
        }, '#ff3d00', OUTLINE, 1.5, false);
        drawHighlight(ctx, c => c.ellipse(12, 0, 7.5, 5.2, 0, 0, TAU), '#ffab00');
        drawHighlight(ctx, c => c.ellipse(13, -1, 4.2, 2.6, 0, 0, TAU), '#ffff8d');

        // Zlaté drtící tesáky v lávové tlamě
        for (const zy of [-6.5, -2.2, 2.2, 6.5]) {
          drawShape(ctx, c => {
            c.moveTo(22, zy - 1.8);
            c.lineTo(16.8, zy);
            c.lineTo(22, zy + 1.8);
            c.closePath();
          }, '#ffd740', OUTLINE, 1.3, false);
        }

        ctx.restore();
        return;
      }

      // OSTATNÍ STUPNĚ SLIZOSAVU (Základ + Cesta 1 Lvl 1–4 + Cesta 2 Lvl 1–4 + Cesta 3 Lvl 1–2)
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L3 = mp.path === 2 && mp.level === 3;

      // 1. Batoh na zádech trpaslíka (-X): Parní kotel / Dvojitý měch / Skleněná nádrž / Lis na kostky
      if (isC2L4) {
        // C2 Lvl 4 (Šrotomet): Hydraulický lis na kostky na zádech a krátké dělo přes rameno
        drawBox(ctx, -18.5, -9.5, 11.5, 19, 2.5, '#455a64', OUTLINE, 1.9, true, '#90a4ae');
        drawBox(ctx, -16, -5.5, 6.5, 11, 1.2, '#ffb300', OUTLINE, 1.4, false, '#ffe082');
        // Krátké moždířové dělo na vystřelování kostek na levém rameni (-Y)
        drawBox(ctx, -5, -14.5, 15.5, 6.5, 1.8, '#263238', OUTLINE, 1.8, true, '#607d8b');
        drawBox(ctx, 8, -15.2, 3.6, 7.9, 1.0, '#ffb300', OUTLINE, 1.4, false, '#ffff8d');
      } else if (u2 >= 2) {
        // C3 Lvl 2+: Velká skleněná nádrž s bublajícím zeleným slizem
        drawBox(ctx, -18.5, -8.8, 11, 17.6, 4.5, '#e0f7fa', OUTLINE, 1.8, true, '#ffffff');
        drawBox(ctx, -17, -7.2, 8, 14.4, 3.5, '#64dd17', null, 0, false);
        drawHighlight(ctx, c => c.arc(-14.5, -3.5, 2.0, 0, TAU), '#ccff90');
        drawHighlight(ctx, c => c.arc(-12.5, 2.5, 1.5, 0, TAU), '#ccff90');
        drawBox(ctx, -19, -2, 12, 4, 1, '#ffb300', OUTLINE, 1.3, false);
      } else {
        // Základní měděno-železný parní kotel vysavače
        drawBox(ctx, -16.5, -7.5, 9.5, 15, 3.2, '#bf360c', OUTLINE, 1.8, true, '#ff8a65');
        drawDisk(ctx, -12, -5.2, 2.2, '#37474f', OUTLINE, 1.2, false);
      }

      // C1 Lvl 2+: Dvojitý měch na zádech a kulatý tlakoměr (Zesílené sání)
      if (u0 >= 2) {
        drawBox(ctx, -19.5, -9.2, 4.5, 6.2, 1.2, '#6d4c41', OUTLINE, 1.4, false, '#a1887f');
        drawBox(ctx, -19.5, 3.0, 4.5, 6.2, 1.2, '#6d4c41', OUTLINE, 1.4, false, '#a1887f');
        drawDisk(ctx, -11.5, 6.5, 3.0, '#fff8e1', OUTLINE, 1.3, false);
        ctx.strokeStyle = '#d50000';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-11.5, 6.5);
        ctx.lineTo(-9.8, 5.2);
        ctx.stroke();
      }

      // 2. Tělo trpaslíka (C1 Lvl 4 v těžkém ocelovém obleku, C2 Lvl 3+ v zelené dílenské zbroji, jinak tyrkysový kabátec)
      const bodyCol = isC1L4 ? '#607d8b' : (isC1L3 ? '#5e35b1' : (isC2L3 || isC2L4 ? '#2e7d32' : '#0f766e'));
      const bodyHi = isC1L4 ? '#cfd8dc' : (isC1L3 ? '#9575cd' : (isC2L3 || isC2L4 ? '#66bb6a' : '#26a69a'));
      drawShape(ctx, c => {
        c.moveTo(3, -9.8);
        c.quadraticCurveTo(-7.5, -11.5, -10.5, -7.2);
        c.lineTo(-8.5, 0);
        c.lineTo(-10.5, 7.2);
        c.quadraticCurveTo(-7.5, 11.5, 3, 9.8);
        c.closePath();
      }, bodyCol, OUTLINE, 2.0, true);
      drawHighlight(ctx, c => {
        c.moveTo(2, -7.5);
        c.lineTo(-7.5, -5.8);
        c.lineTo(-6.5, 0);
        c.closePath();
      }, bodyHi);

      // 3. Hadice a sací hubice / trychtýř / šrotožroutí tlama vpředu (+X, mírně na +Y v rukou trpaslíka)
      const hoseExtra = u2 >= 1 ? 4.5 : 0;
      const ny = (isC1L4 || isC2L3 || isC2L4) ? 1.5 : 4.2;

      // Žebrovaná tlaková hadice
      drawBox(ctx, 2, ny - 3.0, 9 + hoseExtra, 6.0, 1.8, '#37474f', OUTLINE, 1.7, true, '#78909c');
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.2;
      for (let hx = 4.5; hx < 10 + hoseExtra; hx += 2.6) {
        ctx.beginPath();
        ctx.moveTo(hx, ny - 2.8);
        ctx.lineTo(hx, ny + 2.8);
        ctx.stroke();
      }

      const nx0 = 10 + hoseExtra;

      if (isC1L4) {
        // C1 Lvl 4 (Pohlcující trychtýř): Obří ocelovo-fialový trychtýř s vírem uvnitř
        drawShape(ctx, c => {
          c.moveTo(nx0, ny - 4.2);
          c.lineTo(nx0 + 14.5, ny - 12.5);
          c.lineTo(nx0 + 14.5, ny + 12.5);
          c.lineTo(nx0, ny + 4.2);
          c.closePath();
        }, '#5e35b1', OUTLINE, 2.1, true);
        drawHighlight(ctx, c => {
          c.moveTo(nx0 + 1, ny - 3.2);
          c.lineTo(nx0 + 13.5, ny - 10.8);
          c.lineTo(nx0 + 13.5, ny - 1);
          c.lineTo(nx0 + 1, ny - 0.5);
          c.closePath();
        }, '#b388ff');
        // Vír uvnitř ústí trychtýře
        drawShape(ctx, c => c.ellipse(nx0 + 13.5, ny, 3.2, 10.5, 0, 0, TAU), '#311b92', OUTLINE, 1.6, false);
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(nx0 + 13.5, ny, 1.8, 6.8, 0, 0, PI * 1.5);
        ctx.stroke();

      } else if (isC1L3) {
        // C1 Lvl 3 (Drtič obrů): Fialová runová hubice se svítícím prstencem
        drawShape(ctx, c => {
          c.moveTo(nx0, ny - 3.6);
          c.lineTo(nx0 + 11.5, ny - 8.2);
          c.lineTo(nx0 + 11.5, ny + 8.2);
          c.lineTo(nx0, ny + 3.6);
          c.closePath();
        }, '#6a1b9a', OUTLINE, 2.0, true);
        drawHighlight(ctx, c => {
          c.moveTo(nx0 + 1, ny - 2.6);
          c.lineTo(nx0 + 10.5, ny - 6.8);
          c.lineTo(nx0 + 10.5, ny);
          c.lineTo(nx0 + 1, ny);
          c.closePath();
        }, '#ce93d8');
        // Zářící magický prstenec kolem hubice
        drawBox(ctx, nx0 + 4.5, ny - 7.4, 3.0, 14.8, 1.2, '#ea80fc', OUTLINE, 1.4, false, '#ffffff');

      } else if (isC2L3 || isC2L4) {
        // C2 Lvl 3–4 (Šrotožrout / Šrotomet): Zelená drtící tlama s ozubenými koly a ocelovými zuby
        drawShape(ctx, c => {
          c.moveTo(nx0, ny - 4.8);
          c.lineTo(nx0 + 12.5, ny - 10.5);
          c.lineTo(nx0 + 12.5, ny + 10.5);
          c.lineTo(nx0, ny + 4.8);
          c.closePath();
        }, '#2e7d32', OUTLINE, 2.0, true);
        drawHighlight(ctx, c => {
          c.moveTo(nx0 + 1, ny - 3.8);
          c.lineTo(nx0 + 11.5, ny - 9);
          c.lineTo(nx0 + 11.5, ny - 1);
          c.lineTo(nx0 + 1, ny - 0.5);
          c.closePath();
        }, '#66bb6a');

        // Mosazná ozubená kola po stranách tlamy
        for (const gy of [ny - 7.5, ny + 7.5]) {
          drawStar(ctx, nx0 + 5.5, gy, 4.4, 2.8, 6, '#ffb300', OUTLINE, 1.2);
          drawDisk(ctx, nx0 + 5.5, gy, 1.5, '#37474f', null, 0, false);
        }

        // Ostré ocelové zuby v chřtánu
        for (const zy of [ny - 6.8, ny - 2.3, ny + 2.3, ny + 6.8]) {
          drawShape(ctx, c => {
            c.moveTo(nx0 + 12.5, zy - 1.7);
            c.lineTo(nx0 + 8.5, zy);
            c.lineTo(nx0 + 12.5, zy + 1.7);
            c.closePath();
          }, '#eceff1', OUTLINE, 1.2, false);
        }

      } else {
        // Základní hubice (+ C1 Lvl 1 širší měděná hubice / C2 Lvl 1 širší tlama / C2 Lvl 2 ocelové zuby)
        const nozCol = u0 >= 1 ? '#d84315' : '#78909c';
        const nozHi = u0 >= 1 ? '#ff8a65' : '#cfd8dc';
        const flare = (u1 >= 1 ? 8.6 : (u0 >= 1 ? 7.2 : 5.6));
        const nLen = u1 >= 1 ? 10.5 : 9.0;

        drawShape(ctx, c => {
          c.moveTo(nx0, ny - 3.2);
          c.lineTo(nx0 + nLen, ny - flare);
          c.lineTo(nx0 + nLen, ny + flare);
          c.lineTo(nx0, ny + 3.2);
          c.closePath();
        }, nozCol, OUTLINE, 1.9, true);

        drawHighlight(ctx, c => {
          c.moveTo(nx0 + 1, ny - 2.2);
          c.lineTo(nx0 + nLen - 1, ny - flare + 1.4);
          c.lineTo(nx0 + nLen - 1, ny - 0.4);
          c.lineTo(nx0 + 1, ny - 0.4);
          c.closePath();
        }, nozHi);

        // Ocelové zuby (C2 Lvl 2: Požírač kovu)
        if (u1 >= 2) {
          for (const zy of [ny - flare + 2.4, ny, ny + flare - 2.4]) {
            drawShape(ctx, c => {
              c.moveTo(nx0 + nLen, zy - 1.6);
              c.lineTo(nx0 + nLen - 3.6, zy);
              c.lineTo(nx0 + nLen, zy + 1.6);
              c.closePath();
            }, '#eceff1', OUTLINE, 1.1, false);
          }
        }
      }

      // 4. Hlava trpaslíka, plnovous a přilba s brýlemi
      if (isC1L4) {
        // C1 Lvl 4: Uzavřená ocelová přilba obleku s průzorem
        drawDisk(ctx, 0.5, -1.5, 6.8, '#90a4ae', OUTLINE, 1.9, true, '#eceff1');
        drawBox(ctx, 4.2, -5.0, 3.0, 7.0, 1.2, '#ea80fc', OUTLINE, 1.3, false, '#ffffff');
      } else {
        // Bujný trpasličí plnovous
        drawShape(ctx, c => {
          c.moveTo(1.5, -6.5);
          c.quadraticCurveTo(9, -6.8, 10.2, -1.5);
          c.quadraticCurveTo(9, 3.8, 1.5, 3.5);
          c.closePath();
        }, '#e65100', OUTLINE, 1.5, false);

        // Nýtovaná trpasličí přilba a ochranné brýle
        const helmCol = isC1L3 ? '#7e57c2' : (isC2L3 || isC2L4 ? '#ffb300' : '#00897b');
        const helmHi = isC1L3 ? '#d1c4e9' : (isC2L3 || isC2L4 ? '#fff59d' : '#80cbc4');
        drawDisk(ctx, 0, -1.5, 6.2, helmCol, OUTLINE, 1.8, true, helmHi);
        drawBox(ctx, 3.2, -5.6, 2.8, 3.5, 0.9, '#29b6f6', OUTLINE, 1.2, false, '#e1f5fe');
        drawBox(ctx, 3.2, -1.0, 2.8, 3.5, 0.9, '#29b6f6', OUTLINE, 1.2, false, '#e1f5fe');
      }

      ctx.restore();
    }
  };
})();
