/**
 * Obrana království - Kreslící knihovna (Část H: předělaný lučištník a mrazivý mág) — od Gemini
 * Přepisuje TDS.drawers.kralovsky_lucistnik a TDS.drawers.mrazivy_mag (načítá se po td-sprites-b.js)
 * a přidává 3 nové střely do TDS.projectileDrawers (spikeBall, spikeBallBig, arrowLight).
 */
(function () {
  'use strict';
  const TDS = window.TDS || (window.TDS = {});

  // Lokální konstanty kresleného fantasy stylu
  const OUTLINE = '#111111';
  const SHADOW_COL = 'rgba(10, 15, 8, 0.28)';
  const PI = Math.PI;
  const TAU = PI * 2;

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
      drawHighlight(ctx, c => c.arc(x - r * 0.22, y - r * 0.22, r * 0.62, 0, TAU), hiFill);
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

  function drawStar(ctx, x, y, rOuter, rInner, points, fill, stroke = OUTLINE, lw = 1.4, rot = 0) {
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

  function drawRivet(ctx, x, y, r = 1.2, col = '#cfd8dc') {
    drawDisk(ctx, x, y, r, col, OUTLINE, 0.9, false);
    drawHighlight(ctx, c => c.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU), '#ffffff');
  }

  /**
   * Kamenný kruhový podstavec lučištníka (zachovává styl z td-sprites-b.js)
   */
  function drawStoneCircleBase(ctx, r, baseCol, blockCol, hiCol, crackSeed = 1) {
    drawDisk(ctx, 0, 0, r, baseCol, OUTLINE, 2.2, true);
    drawHighlight(ctx, c => c.arc(-r * 0.12, -r * 0.12, r * 0.78, 0, TAU), hiCol);

    const segs = 8;
    for (let i = 0; i < segs; i++) {
      const a1 = (i / segs) * TAU + 0.05;
      const a2 = ((i + 1) / segs) * TAU - 0.05;
      const isLit = i >= 3 && i <= 6;
      drawShape(ctx, c => {
        c.arc(0, 0, r, a1, a2);
        c.arc(0, 0, r * 0.72, a2, a1, true);
        c.closePath();
      }, isLit ? hiCol : blockCol, OUTLINE, 1.6, false);
    }

    seed(crackSeed);
    ctx.save();
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.42)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    const ox = (rand() - 0.5) * 1.5;
    const oy = (rand() - 0.5) * 1.5;
    ctx.moveTo(-r * 0.3 + ox, -r * 0.1 + oy);
    ctx.lineTo(ox, r * 0.05 + oy);
    ctx.lineTo(r * 0.25 + ox, -r * 0.2 + oy);
    ctx.moveTo(ox, r * 0.05 + oy);
    ctx.lineTo(-r * 0.1 + ox, r * 0.35 + oy);
    ctx.stroke();
    ctx.restore();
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
   * Vykreslí ostnatou kouli (použito v katapultech lučištníka i ve střelách)
   */
  function drawSpikedSphere(ctx, x, y, coreR, spikeR, spikeCount, ballCol, ballHi, bandCol, spikeCol, spikeHi, hasShadow) {
    ctx.save();
    ctx.translate(x, y);

    if (hasShadow) {
      ctx.fillStyle = SHADOW_COL;
      ctx.beginPath();
      ctx.arc(2, 2.5, spikeR * 0.92, 0, TAU);
      ctx.fill();
    }

    // Obvodové ostny kolem koule
    const halfBase = Math.max(1.8, coreR * 0.34);
    for (let i = 0; i < spikeCount; i++) {
      const a = (i * TAU) / spikeCount + PI / spikeCount;
      ctx.save();
      ctx.rotate(a);
      drawShape(ctx, c => {
        c.moveTo(coreR * 0.72, -halfBase);
        c.lineTo(spikeR, 0);
        c.lineTo(coreR * 0.72, halfBase);
        c.closePath();
      }, spikeCol, OUTLINE, 1.5, false);

      drawHighlight(ctx, c => {
        c.moveTo(coreR * 0.76, -halfBase * 0.65);
        c.lineTo(spikeR - 1.1, 0);
        c.lineTo(coreR * 0.80, 0);
        c.closePath();
      }, spikeHi);
      ctx.restore();
    }

    // Jádro koule
    drawDisk(ctx, 0, 0, coreR, ballCol, OUTLINE, 1.9, false, ballHi);

    // Spodní stín na kouli pro kulatý 3D objem
    drawHighlight(ctx, c => {
      c.arc(0, 0, coreR * 0.92, 0.15, PI * 0.92);
      c.quadraticCurveTo(coreR * 0.2, coreR * 0.35, Math.cos(0.15) * coreR * 0.92, Math.sin(0.15) * coreR * 0.92);
      c.closePath();
    }, 'rgba(0, 0, 0, 0.24)');

    // Kovová obruč přes kouli
    if (bandCol) {
      drawBox(ctx, -coreR * 0.95, -coreR * 0.22, coreR * 1.9, coreR * 0.44, 1.0, bandCol, OUTLINE, 1.2, false);
    }

    // Čelní ostny mířící k pozorovateli
    const frontPts = coreR >= 8 ? [[-coreR * 0.34, -coreR * 0.32], [coreR * 0.36, coreR * 0.24], [coreR * 0.12, -coreR * 0.42]] : [[-coreR * 0.28, -coreR * 0.24], [coreR * 0.30, coreR * 0.26]];
    for (const [fx, fy] of frontPts) {
      const fr = Math.max(1.7, coreR * 0.24);
      drawGem(ctx, fx, fy, fr, spikeCol, spikeHi, 5, 0.3);
    }

    ctx.restore();
  }

  /**
   * Vykreslí detailní šesticípou sněhovou vločku (Mrazivý mág Cesta 2)
   */
  function drawSnowflake(ctx, x, y, r, col, strokeCol, lw = 1.6, detailed = true) {
    ctx.save();
    ctx.translate(x, y);

    // Tmavý podkladový obrys pro čitelnost v kresleném stylu
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = lw + 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      ctx.moveTo(0, 0);
      ctx.lineTo(ca * r, sa * r);
      if (detailed) {
        const bx = ca * r * 0.56;
        const by = sa * r * 0.56;
        const bLen = r * 0.36;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.65) * bLen, by + Math.sin(a + 0.65) * bLen);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.65) * bLen, by + Math.sin(a - 0.65) * bLen);
      }
    }
    ctx.stroke();

    // Vnitřní světlá kresba vločky
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.stroke();

    // Středový ledový krystalek vločky
    drawDisk(ctx, 0, 0, Math.max(1.3, r * 0.22), '#ffffff', strokeCol, 1.0, false);

    ctx.restore();
  }

  /**
   * Vykreslí hrot šípu nebo šipky podle vylepšení Cesty 1 (0 = běžný, 1 = ocelový, 2+ = zpětné háčky)
   */
  function drawArrowTip(ctx, tipX, u0, overrideCol, overrideHi) {
    const isSteel = u0 >= 1;
    const isBarbed = u0 >= 2;
    const col = overrideCol || (isSteel ? '#cfd8dc' : '#90a4ae');
    const hi = overrideHi || (isSteel ? '#ffffff' : '#cfd8dc');

    if (isBarbed) {
      // Hrot s výraznými zpětnými háčky
      drawShape(ctx, c => {
        c.moveTo(tipX - 6.8, -4.6);
        c.lineTo(tipX + 1.2, 0);
        c.lineTo(tipX - 6.8, 4.6);
        c.lineTo(tipX - 4.2, 1.5);
        c.lineTo(tipX - 5.4, 0);
        c.lineTo(tipX - 4.2, -1.5);
        c.closePath();
      }, col, OUTLINE, 1.4, false);

      drawHighlight(ctx, c => {
        c.moveTo(tipX - 6.0, -3.3);
        c.lineTo(tipX - 0.2, 0);
        c.lineTo(tipX - 4.6, 0);
        c.closePath();
      }, hi);
    } else if (isSteel) {
      // Masivnější kovaný ocelový hrot s fazetou
      drawShape(ctx, c => {
        c.moveTo(tipX - 5.6, -3.3);
        c.lineTo(tipX + 1.0, 0);
        c.lineTo(tipX - 5.6, 3.3);
        c.lineTo(tipX - 4.2, 0);
        c.closePath();
      }, col, OUTLINE, 1.4, false);

      drawHighlight(ctx, c => {
        c.moveTo(tipX - 4.9, -2.2);
        c.lineTo(tipX - 0.3, 0);
        c.lineTo(tipX - 4.0, 0);
        c.closePath();
      }, hi);
    } else {
      // Základní drobný hrot šípu
      drawShape(ctx, c => {
        c.moveTo(tipX - 4.8, -2.4);
        c.lineTo(tipX, 0);
        c.lineTo(tipX - 4.8, 2.4);
        c.closePath();
      }, col, OUTLINE, 1.3, false);
    }
  }

  /**
   * Vykreslí soví pírko na kápi lučištníka (Cesta 3 Lvl 2+)
   */
  function drawOwlFeather(ctx, x, y, ang, isGolden) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);

    const baseCol = isGolden ? '#ffd54f' : '#a1887f';
    const tipCol = isGolden ? '#ffff8d' : '#efebe9';
    const stripeCol = isGolden ? '#ff6f00' : '#4e342e';

    drawShape(ctx, c => {
      c.moveTo(0, 0);
      c.quadraticCurveTo(-5, -3.2, -10.5, -1.2);
      c.quadraticCurveTo(-12.5, 0, -10.5, 1.4);
      c.quadraticCurveTo(-5, 3.0, 0, 0);
      c.closePath();
    }, baseCol, OUTLINE, 1.3, false);

    // Světlá špička sovího pera
    drawHighlight(ctx, c => {
      c.moveTo(-6, -1.8);
      c.quadraticCurveTo(-11.2, -1.0, -11.4, 0.1);
      c.quadraticCurveTo(-11.0, 1.2, -6, 1.6);
      c.closePath();
    }, tipCol);

    // Typické příčné kropenaté pruhy sovího peří
    ctx.strokeStyle = stripeCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-3.5, -1.4); ctx.lineTo(-3.2, 1.4);
    ctx.moveTo(-6.2, -1.6); ctx.lineTo(-5.9, 1.6);
    ctx.moveTo(-8.6, -1.2); ctx.lineTo(-8.3, 1.2);
    ctx.stroke();

    ctx.restore();
  }

  // ============================================================================
  // 1. NOVÉ STŘELY (TDS.projectileDrawers)
  // Střela míří doprava (+X) kolem bodu 0,0 a vejde se do 48 × 48 px.
  // ============================================================================

  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {

    /**
     * 'spikeBall' — Dřevěná koule s ocelovými ostny, průměr kolem 20 px
     */
    spikeBall: function (ctx) {
      ctx.save();
      // Jádro průměru ~13.6 px (r = 6.8), s ocelovými ostny průměr ~21 px (r = 10.5)
      drawSpikedSphere(
        ctx, 0, 0,
        6.8, 10.5, 8,
        '#8d6e63', '#bcaaa4', '#546e7a',
        '#cfd8dc', '#ffffff',
        true
      );
      // Jemná kresba dřevěných vláken a nýt na obruči
      ctx.strokeStyle = 'rgba(62, 39, 35, 0.55)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, -1.5, 4.6, 0.3, PI - 0.3);
      ctx.stroke();
      drawRivet(ctx, -3.5, 0, 1.0, '#eceff1');
      drawRivet(ctx, 3.5, 0, 1.0, '#eceff1');
      ctx.restore();
    },

    /**
     * 'spikeBallBig' — Železná koule s velkými ostny, průměr kolem 32 px
     */
    spikeBallBig: function (ctx) {
      ctx.save();
      // Těžké železné jádro průměru ~20.8 px (r = 10.4), s velkými ostny průměr ~32.6 px (r = 16.3)
      drawSpikedSphere(
        ctx, 0, 0,
        10.4, 16.3, 8,
        '#37474f', '#78909c', '#546e7a',
        '#cfd8dc', '#ffffff',
        true
      );
      // Kolmý ocelový pás a masivní nýty
      drawBox(ctx, -2.1, -9.8, 4.2, 19.6, 1.0, '#546e7a', OUTLINE, 1.2, false, '#90a4ae');
      for (const [rx, ry] of [[-6.5, 0], [6.5, 0], [0, -6.5], [0, 6.5], [0, 0]]) {
        drawRivet(ctx, rx, ry, 1.2, '#eceff1');
      }
      ctx.restore();
    },

    /**
     * 'arrowLight' — Zářivý fialovobílý šíp (Arcimistr zářivých šípů)
     */
    arrowLight: function (ctx) {
      ctx.save();

      // Vrstvená fialovobílá světelná záře kolem šípu
      drawHighlight(ctx, c => c.ellipse(-1, 0, 20.5, 7.2, 0, 0, TAU), 'rgba(213, 0, 249, 0.24)');
      drawHighlight(ctx, c => c.ellipse(0.5, 0, 16.5, 4.4, 0, 0, TAU), 'rgba(234, 128, 252, 0.44)');

      // Světelné paprsky stopy vzadu (-X)
      ctx.strokeStyle = 'rgba(243, 229, 245, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-20, -3.2); ctx.lineTo(-10, -2.0);
      ctx.moveTo(-20, 3.2); ctx.lineTo(-10, 2.0);
      ctx.stroke();

      // Zářivé fialovobílé letky (-X)
      for (const side of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-8.5, 0);
          c.lineTo(-13.8, side * 5.6);
          c.lineTo(-19.0, side * 4.2);
          c.lineTo(-14.8, 0);
          c.closePath();
        }, side < 0 ? '#f3e5f5' : '#e040fb', OUTLINE, 1.4, false);
      }

      // Jádro dříku z čistého fialovobílého světla
      drawBox(ctx, -14.5, -1.7, 22.5, 3.4, 1.2, '#ea80fc', '#4a148c', 1.5, false);
      drawHighlight(ctx, c => rr(c, -13.5, -0.9, 21.0, 1.8, 0.8), '#ffffff');

      // Zářivý krystalově-hvězdný hrot (+X)
      drawShape(ctx, c => {
        c.moveTo(4.5, -5.8);
        c.lineTo(19.0, 0);
        c.lineTo(4.5, 5.8);
        c.lineTo(7.6, 0);
        c.closePath();
      }, '#e040fb', OUTLINE, 1.7, false);

      drawHighlight(ctx, c => {
        c.moveTo(6.2, -3.6);
        c.lineTo(17.0, 0);
        c.lineTo(8.2, 0);
        c.closePath();
      }, '#ffffff');

      // Hvězdná jiskra na krčku hrotu
      drawStar(ctx, 8.2, 0, 4.2, 1.4, 4, '#ffffff', '#aa00ff', 0.9);

      ctx.restore();
    }
  });

  // ============================================================================
  // 2. PŘEPSANÍ KRESLÍŘI VĚŽÍ (TDS.drawers.<id> = { base, turret })
  // ============================================================================

  TDS.drawers = TDS.drawers || {};

  // ============================================================================
  // VĚŽ 1: KRÁLOVSKÝ LUČIŠTNÍK (kralovsky_lucistnik, poloměr 18 px)
  // ============================================================================
  TDS.drawers.kralovsky_lucistnik = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);

      if (mp.path === 1 && mp.level >= 5) {
        // Cesta 1 Lvl 5: Zlatá obléhací bašta pro Zlatý katapult s rudými drahokamy
        drawStoneCircleBase(ctx, 18.2, '#fff8e1', '#ffd54f', '#ffffff', 15);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawBox(ctx, 13.2, -3.5, 5.8, 7, 1.5, '#ffb300', OUTLINE, 1.6, false, '#fff59d');
          drawGem(ctx, 16.2, 0, 2.3, '#d50000', '#ff8a80', 6);
          ctx.restore();
        }
        ctx.strokeStyle = '#ffb300';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 11.2, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 1 && mp.level === 4) {
        // Cesta 1 Lvl 4: Železem okovaná kamenná bašta pro Železný katapult
        drawStoneCircleBase(ctx, 18, '#90a4ae', '#455a64', '#cfd8dc', 14);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawBox(ctx, 13, -3.2, 5.5, 6.4, 1.2, '#546e7a', OUTLINE, 1.5, false, '#b0bec5');
          drawRivet(ctx, 15.8, -1.6, 1.0, '#eceff1');
          drawRivet(ctx, 15.8, 1.6, 1.0, '#eceff1');
          ctx.restore();
        }

      } else if (mp.path === 1 && mp.level === 3) {
        // Cesta 1 Lvl 3: Kamenný podstavec s dřevěnými opěrnými trámy pro dřevěný katapult
        drawStoneCircleBase(ctx, 17.8, '#78909c', '#546e7a', '#b0bec5', 13);
        drawBox(ctx, -11.5, -10.5, 23, 4.2, 1.2, '#6d4c41', OUTLINE, 1.4, false, '#8d6e63');
        drawBox(ctx, -11.5, 6.3, 23, 4.2, 1.2, '#6d4c41', OUTLINE, 1.4, false, '#8d6e63');

      } else if (mp.path === 2 && mp.level >= 5) {
        // Cesta 2 Lvl 5: Světelná zlatomramorová svatyně Arcimistra zářivých šípů
        drawStoneCircleBase(ctx, 18.2, '#fff8e1', '#ffd54f', '#ffffff', 25);
        ctx.strokeStyle = '#e040fb';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(0, 0, 12.6, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2);
          drawGem(ctx, 16.2, 0, 2.8, '#e040fb', '#ffffff', 6);
          ctx.restore();
        }

      } else if (mp.path === 2 && mp.level === 4) {
        // Cesta 2 Lvl 4: Kamenný podstavec Bratrstva s purpurovým a zlatým kruhem
        drawStoneCircleBase(ctx, 18, '#607d8b', '#455a64', '#90a4ae', 24);
        ctx.strokeStyle = '#ab47bc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 12.8, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          const a = (i * PI) / 2 + PI / 4;
          drawDisk(ctx, Math.cos(a) * 14.5, Math.sin(a) * 14.5, 2.2, '#ffd740', OUTLINE, 1.2, false, '#ffff8d');
        }

      } else if (mp.path === 3 && mp.level >= 5) {
        // Cesta 3 Lvl 5: Královská rudozlatá pevnost Mistra dvojité kuše
        drawStoneCircleBase(ctx, 18.2, '#5d4037', '#3e2723', '#8d6e63', 35);
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 13.0, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2);
          drawBox(ctx, 13.2, -3.2, 5.5, 6.4, 1.2, '#ffb300', OUTLINE, 1.5, false, '#fff59d');
          drawDisk(ctx, 15.8, 0, 1.6, '#d50000', OUTLINE, 1.0, false);
          ctx.restore();
        }

      } else if (mp.path === 3 && mp.level === 4) {
        // Cesta 3 Lvl 4: Ocelovo-břidlicová střelecká plošina Ostrostřelce s arbalestem
        drawStoneCircleBase(ctx, 18, '#455a64', '#263238', '#78909c', 34);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2);
          drawBox(ctx, 13, -3, 5, 6, 1, '#90a4ae', OUTLINE, 1.5, false, '#eceff1');
          ctx.restore();
        }

      } else if (mp.path === 3 && mp.level === 3) {
        // Cesta 3 Lvl 3: Kamenný podstavec s dřevěným střeleckým stupínkem pro těžkou kuši
        drawStoneCircleBase(ctx, 17.8, '#78909c', '#546e7a', '#b0bec5', 33);
        drawDisk(ctx, 0, 0, 13.2, '#8d6e63', OUTLINE, 1.6, false, '#a1887f');
        ctx.strokeStyle = '#4e342e';
        ctx.lineWidth = 1.2;
        for (let py = -6; py <= 6; py += 6) {
          ctx.beginPath();
          ctx.moveTo(-11, py);
          ctx.lineTo(11, py);
          ctx.stroke();
        }

      } else {
        // Základní kamenný podstavec (stejný jako v td-sprites-b.js)
        drawStoneCircleBase(ctx, 17.5, '#78909c', '#546e7a', '#b0bec5', 1);
      }

      ctx.restore();
    },

    turret: function (ctx, up, s) {
      ctx.save();
      const mp = getMainPath(up);
      const { u0, u1, u2 } = mp;

      const isCatapult = mp.path === 1 && mp.level >= 3;
      const isCrossbow = mp.path === 3 && mp.level >= 3;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L5 = mp.path === 3 && mp.level >= 5;

      // ======================================================================
      // VARIANTA A: CESTA 1 ÚROVNĚ 3–5 (MALÝ KATAPULT S OSTNATOU KOULÍ, POSTAVA ZA NÍM)
      // ======================================================================
      if (isCatapult) {
        const archerX = isC1L5 ? -11.4 : (isC1L4 ? -10.7 : -10.0);

        // 1. Postava lučištníka stojící ZA katapultem (zachována zelená barva a kápě)
        const cloakCol = isC1L5 ? '#1b5e20' : '#2e7d32';
        const cloakHi = isC1L5 ? '#43a047' : '#4caf50';
        const hoodCol = isC1L5 ? '#2e7d32' : (u2 >= 2 ? '#1b5e20' : '#388e3c');

        // Vlající plášť lučištníka vzadu
        drawShape(ctx, c => {
          c.moveTo(archerX + 2, -7.6);
          c.quadraticCurveTo(archerX - 4.8, -9.0, archerX - 7.8, -6.6);
          c.lineTo(archerX - 6.2, 0);
          c.lineTo(archerX - 7.8, 6.6);
          c.quadraticCurveTo(archerX - 4.8, 9.0, archerX + 2, 7.6);
          c.closePath();
        }, cloakCol, OUTLINE, 1.9, true);

        drawHighlight(ctx, c => {
          c.moveTo(archerX + 1, -6.2);
          c.quadraticCurveTo(archerX - 3.8, -7.4, archerX - 6.4, -5.0);
          c.lineTo(archerX - 4.8, -0.8);
          c.lineTo(archerX, -1.5);
          c.closePath();
        }, cloakHi);

        if (isC1L5) {
          // Zlatý lem pláště velitele katapultu
          ctx.strokeStyle = '#ffd740';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(archerX - 7.4, -6.1);
          ctx.lineTo(archerX - 5.8, 0);
          ctx.lineTo(archerX - 7.4, 6.1);
          ctx.stroke();
        }

        // Trup a ramena lučištníka za katapultem
        drawDisk(ctx, archerX, 0, 6.2, cloakCol, OUTLINE, 1.8, false, cloakHi);
        if (isC1L4 || isC1L5) {
          const padCol = isC1L5 ? '#ffd740' : '#90a4ae';
          const padHi = isC1L5 ? '#ffff8d' : '#eceff1';
          drawDisk(ctx, archerX + 0.8, -6.2, 3.1, padCol, OUTLINE, 1.4, false, padHi);
          drawDisk(ctx, archerX + 0.8, 6.2, 3.1, padCol, OUTLINE, 1.4, false, padHi);
        }

        // Ruce obsluhující zadní páky katapultu (kožené rukavice při u1 >= 2)
        const handCol = u1 >= 2 ? '#5d4037' : '#ffccbc';
        drawDisk(ctx, archerX + 5.6, -6.0, 2.5, handCol, OUTLINE, 1.3, false, u1 >= 2 ? '#8d6e63' : null);
        drawDisk(ctx, archerX + 5.6, 6.0, 2.5, handCol, OUTLINE, 1.3, false, u1 >= 2 ? '#8d6e63' : null);

        // 2. Konstrukce katapultu před postavou (+X)
        const frameX = -2.0;
        const frameLen = (isC1L5 ? 21.6 : (isC1L4 ? 20.2 : 18.8)) + (u2 >= 1 ? 1.4 : 0);
        const railCol = isC1L5 ? '#ffb300' : (isC1L4 ? '#455a64' : '#6d4c41');
        const railHi = isC1L5 ? '#fff59d' : (isC1L4 ? '#90a4ae' : '#a1887f');
        const trimCol = isC1L5 ? '#ffd740' : (isC1L4 ? '#cfd8dc' : '#78909c');
        const wheelCol = isC1L5 ? '#ff8f00' : (isC1L4 ? '#263238' : '#4e342e');

        // Čtyři malá pojezdová kola po bocích rámu
        for (const wx of [frameX + 3.2, frameX + frameLen - 4.2]) {
          for (const wy of [-9.4, 9.4]) {
            drawBox(ctx, wx - 2.6, wy - 1.5, 5.2, 3.0, 1.0, wheelCol, OUTLINE, 1.4, false, trimCol);
          }
        }

        // Příčné nosníky podvozku
        drawBox(ctx, frameX + 1.2, -7.8, 3.6, 15.6, 1.0, trimCol, OUTLINE, 1.5, true);
        drawBox(ctx, frameX + frameLen - 5.2, -7.8, 4.0, 15.6, 1.0, trimCol, OUTLINE, 1.5, true);

        // Torzní svazek provazů / pružin vpředu (při u1 >= 1 nová zlatavá tětiva/provaz)
        const ropeCol = u1 >= 1 ? '#ffe082' : (isC1L5 ? '#ff6f00' : (isC1L4 ? '#b0bec5' : '#d7ccc8'));
        drawBox(ctx, frameX + frameLen - 8.4, -6.8, 3.2, 13.6, 1.2, ropeCol, OUTLINE, 1.4, false, '#ffffff');
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1.1;
        for (let ry = -4.5; ry <= 4.5; ry += 3) {
          ctx.beginPath();
          ctx.moveTo(frameX + frameLen - 8.4, ry - 0.8);
          ctx.lineTo(frameX + frameLen - 5.2, ry + 0.8);
          ctx.stroke();
        }

        // Boční podélné bočnice katapultu (dřevěné / železné / zlaté)
        for (const side of [-1, 1]) {
          const ry = side * 7.2 - 1.9;
          drawBox(ctx, frameX, ry, frameLen, 3.8, 1.3, railCol, OUTLINE, 1.8, true, railHi);
          drawRivet(ctx, frameX + 2.5, side * 7.2, 1.0, trimCol);
          drawRivet(ctx, frameX + frameLen - 2.6, side * 7.2, 1.0, trimCol);
          if (isC1L5) {
            // Rudý drahokam na zlatých bočnicích Lvl 5
            drawGem(ctx, frameX + frameLen * 0.54, side * 7.2, 1.8, '#d50000', '#ff8a80', 4);
          }
        }

        // Boční ozubený naviják u železného a zlatého katapultu
        if (isC1L4 || isC1L5) {
          drawDisk(ctx, frameX + 4.5, 9.8, 3.0, trimCol, OUTLINE, 1.3, false, '#ffffff');
        }

        // Vrhací rameno katapultu od předního torzního svazku k lžíci s koulí
        const armCol = isC1L5 ? '#ffd740' : (isC1L4 ? '#78909c' : '#8d6e63');
        const armHi = isC1L5 ? '#ffff8d' : (isC1L4 ? '#cfd8dc' : '#bcaaa4');
        const ballX = isC1L5 ? 7.8 : (isC1L4 ? 7.0 : 6.4);

        drawBox(ctx, ballX - 1.5, -2.2, frameX + frameLen - 5.2 - (ballX - 1.5), 4.4, 1.4, armCol, OUTLINE, 1.7, false, armHi);
        // Lžíce / miska katapultu pod koulí
        drawDisk(ctx, ballX, 0, isC1L5 ? 7.6 : (isC1L4 ? 6.3 : 5.3), railCol, OUTLINE, 1.8, false, trimCol);

        // 3. Ostnatá koule nabitá v katapultu podle úrovně 3 / 4 / 5
        if (isC1L5) {
          // Ohromná koule s rudými ostny (Koule osudu)
          drawSpikedSphere(ctx, ballX, 0, 7.5, 11.8, 10, '#263238', '#546e7a', '#ffd740', '#d50000', '#ff8a80', true);
        } else if (isC1L4) {
          // Velká železná ostnatá koule (Drtivý balvan)
          drawSpikedSphere(ctx, ballX, 0, 6.2, 9.8, 8, '#37474f', '#78909c', '#90a4ae', '#cfd8dc', '#ffffff', true);
        } else {
          // Dřevěná koule s ocelovými ostny (Ostnatá koule)
          drawSpikedSphere(ctx, ballX, 0, 5.0, 7.8, 8, '#8d6e63', '#bcaaa4', '#546e7a', '#cfd8dc', '#ffffff', true);
        }

        // 4. Hlava lučištníka za katapultem (s případným sovím peřím u2 >= 2 a korunkou Lvl 5)
        if (u2 >= 2) {
          drawOwlFeather(ctx, archerX - 2.4, -4.8, -0.35, false);
          drawOwlFeather(ctx, archerX - 2.4, 4.8, 0.35, false);
        }

        drawDisk(ctx, archerX + 0.5, 0, 5.6, '#ffccbc', OUTLINE, 1.7, true);
        drawShape(ctx, c => {
          c.arc(archerX + 0.5, 0, 6.1, PI * 0.35, PI * 1.65);
          c.quadraticCurveTo(archerX + 3.8, 0, archerX + 2.0, 5.2);
          c.closePath();
        }, hoodCol, OUTLINE, 1.7, false);
        drawHighlight(ctx, c => c.arc(archerX - 1.0, -1.8, 3.1, 0, TAU), cloakHi);

        if (isC1L5) {
          // Zlatá velitelova čelenka
          drawShape(ctx, c => {
            c.moveTo(archerX + 2.0, -4.8);
            c.lineTo(archerX + 5.4, -2.6);
            c.lineTo(archerX + 3.9, 0);
            c.lineTo(archerX + 5.4, 2.6);
            c.lineTo(archerX + 2.0, 4.8);
          }, '#ffd740', OUTLINE, 1.3, false);
        }

        ctx.fillStyle = u2 >= 2 ? '#ffab00' : '#111111';
        ctx.beginPath();
        ctx.arc(archerX + 4.0, -1.9, u2 >= 2 ? 1.4 : 1.0, 0, TAU);
        ctx.arc(archerX + 4.0, 1.9, u2 >= 2 ? 1.4 : 1.0, 0, TAU);
        ctx.fill();

        ctx.restore();
        return;
      }

      // ======================================================================
      // VARIANTA B: POSTAVA S LUKEM NEBO KUŠÍ (ZÁKLAD, CESTA 2, CESTA 3)
      // ======================================================================

      // Světelná aura pod Arcimistrem zářivých šípů (Cesta 2 Lvl 5)
      if (isC2L5) {
        drawHighlight(ctx, c => c.arc(0, 0, 17.5, 0, TAU), 'rgba(224, 64, 251, 0.22)');
      }

      // 1. Barvy pláště, kápě a zbroje (zachována původní zelená, mění se jen podle dané úrovně)
      let cloakCol = '#2e7d32';
      let cloakHi = '#4caf50';
      let hoodCol = '#388e3c';
      let armorCol = null;
      let armorHi = '#ffffff';

      if (u2 >= 2) {
        cloakCol = '#1b5e20';
        cloakHi = '#388e3c';
        hoodCol = '#1b5e20';
      }
      if (isC2L4) {
        // Purpurový plášť Bratrstva lučištníků
        cloakCol = '#6a1b9a';
        cloakHi = '#ab47bc';
        hoodCol = '#7b1fa2';
      } else if (isC2L5) {
        // Zlatá zbroj Arcimistra přes královský purpurový plášť
        cloakCol = '#4a148c';
        cloakHi = '#8e24aa';
        hoodCol = '#ffb300';
        armorCol = '#ffd740';
        armorHi = '#ffff8d';
      } else if (mp.path === 3 && mp.level === 3) {
        armorCol = '#78909c';
        armorHi = '#cfd8dc';
      } else if (isC3L4) {
        armorCol = '#546e7a';
        armorHi = '#b0bec5';
        cloakCol = '#1b5e20';
        cloakHi = '#2e7d32';
        hoodCol = '#263238';
      } else if (isC3L5) {
        // Rudý plášť mistra kuše a zlaté nárameníky
        cloakCol = '#b71c1c';
        cloakHi = '#ef5350';
        hoodCol = '#c62828';
        armorCol = '#ffd740';
        armorHi = '#ffff8d';
      }

      // 2. Vlající plášť vzadu (-X)
      const capeLen = (isC2L4 || isC2L5 || isC3L5) ? -14.5 : -11.2;
      drawShape(ctx, c => {
        c.moveTo(2, -9);
        c.quadraticCurveTo(-6, -11.2, capeLen, -8.2);
        c.lineTo(capeLen + 2.2, 0);
        c.lineTo(capeLen, 8.2);
        c.quadraticCurveTo(-6, 11.2, 2, 9);
        c.closePath();
      }, cloakCol, OUTLINE, 2.0, true);

      drawHighlight(ctx, c => {
        c.moveTo(1, -7.5);
        c.quadraticCurveTo(-5, -9, capeLen + 1.5, -6);
        c.lineTo(capeLen + 3, -1);
        c.lineTo(0, -2);
        c.closePath();
      }, cloakHi);

      // Zlatý lem pláště u Bratrstva, Arcimistra a Mistra kuše
      if (isC2L4 || isC2L5 || isC3L5) {
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(capeLen + 0.4, -7.6);
        ctx.lineTo(capeLen + 2.5, 0);
        ctx.lineTo(capeLen + 0.4, 7.6);
        ctx.stroke();
      }

      // Odznak bratrstva na purpurovém plášti (Cesta 2 Lvl 4 a Lvl 5)
      if (isC2L4 || isC2L5) {
        // Zlatý erbovní medailon s fialovým drahokamem bratrstva na zádech pláště
        drawDisk(ctx, -8.6, 0, 3.8, '#ffd740', OUTLINE, 1.4, false, '#ffff8d');
        drawStar(ctx, -8.6, 0, 3.0, 1.3, 4, '#e040fb', '#4a148c', 0.9);
      }

      // 3. Toulec se šípy / šipkami na zádech
      const drawQuiver = (qx, qy, rot) => {
        ctx.save();
        ctx.translate(qx, qy);
        ctx.rotate(rot);
        const qCol = isC2L5 ? '#ffb300' : (isC3L5 ? '#7f0000' : '#5d4037');
        const qHi = isC2L5 ? '#fff59d' : (isC3L5 ? '#c62828' : '#8d6e63');
        drawBox(ctx, -4, -2.5, 8, 5, 2, qCol, OUTLINE, 1.5, false, qHi);
        const fletchCol = isC2L5 ? '#ea80fc' : (isC2L4 ? '#ffd740' : (isC3L5 ? '#ffd740' : (u0 >= 1 ? '#cfd8dc' : '#ffffff')));
        ctx.fillStyle = fletchCol;
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1;
        for (let a = -1.5; a <= 1.5; a += 1.5) {
          ctx.beginPath();
          ctx.arc(-4.5, a, 1.5, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      };
      drawQuiver(-5, -6.2, -0.5);
      if (isC2L3 || isC2L4 || isC2L5) {
        drawQuiver(-3.5, 7.2, 0.5);
      }

      // 4. Trup a zbroj / nárameníky
      if (armorCol) {
        drawDisk(ctx, 0, 0, 8.4, armorCol, OUTLINE, 2.0, false, armorHi);
        drawDisk(ctx, 1.0, -7.6, 4.0, armorCol, OUTLINE, 1.6, false, armorHi);
        drawDisk(ctx, 1.0, 7.6, 4.0, armorCol, OUTLINE, 1.6, false, armorHi);
        if (isC2L5) {
          // Fialové světelné drahokamy na zlatých náramenících Arcimistra
          drawGem(ctx, 1.0, -7.6, 1.9, '#e040fb', '#ffffff', 4);
          drawGem(ctx, 1.0, 7.6, 1.9, '#e040fb', '#ffffff', 4);
        }
      } else {
        drawDisk(ctx, 0, 0, 7.5, cloakCol, OUTLINE, 1.8, false, cloakHi);
        // Zlatá spona odznaku bratrstva u ramene na Lvl 4
        if (isC2L4) {
          drawDisk(ctx, 2.2, -6.2, 2.5, '#ffd740', OUTLINE, 1.2, false, '#ffff8d');
          drawDisk(ctx, 2.2, -6.2, 1.1, '#e040fb', null, 0, false);
        }
      }

      // 5. ZBRAŇ: KUŠE / ARBALEST / ZLATÁ DVOJITÁ KUŠE (Cesta 3 Lvl 3+) NEBO LUK
      const handCol = isC2L5 ? '#ffd740' : (u1 >= 2 ? '#5d4037' : '#ffccbc');
      const handHi = isC2L5 ? '#ffff8d' : (u1 >= 2 ? '#8d6e63' : null);

      if (isCrossbow) {
        // --------------------------------------------------------------------
        // CESTA 3 ÚROVNĚ 3–5: Těžká kuše -> Ocelový arbalest s mířidly -> Zlatá dvojitá kuše
        // --------------------------------------------------------------------
        const stockCol = isC3L5 ? '#263238' : (isC3L4 ? '#37474f' : '#6d4c41');
        const stockHi = isC3L5 ? '#546e7a' : (isC3L4 ? '#78909c' : '#a1887f');
        const prodCol = isC3L5 ? '#ffd740' : (isC3L4 ? '#b0bec5' : '#78909c');
        const prodHi = isC3L5 ? '#ffff8d' : '#ffffff';
        const stringCol = u1 >= 1 ? '#ffe082' : '#eceff1';

        // Ruce držící sochu kuše (s koženými rukavicemi při u1 >= 2)
        drawDisk(ctx, 11.5, -4.2, 2.6, handCol, OUTLINE, 1.4, false, handHi);
        drawDisk(ctx, 6.2, 4.0, 2.6, handCol, OUTLINE, 1.4, false, handHi);
        if (u1 >= 2 && !isC2L5) {
          drawRivet(ctx, 11.5, -4.2, 0.8, '#ffb300');
          drawRivet(ctx, 6.2, 4.0, 0.8, '#ffb300');
        }

        // Napínací hever / rumpál vzadu na pažbě
        drawBox(ctx, 2.0, -4.6, 3.8, 9.2, 1.0, isC3L5 ? '#ffb300' : '#b0bec5', OUTLINE, 1.5, false, prodHi);

        // Přední našlapovací třmen na špici kuše (Lvl 3 a Lvl 4)
        if (!isC3L5) {
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.arc(21.5, 0, 3.2, -PI * 0.45, PI * 0.45);
          ctx.stroke();
          ctx.strokeStyle = isC3L4 ? '#cfd8dc' : '#78909c';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Masivní pažba (socha) kuše — na Lvl 5 rozšířená zlatě vykládaná pro 2 šipky
        const stockH = isC3L5 ? 8.8 : 6.0;
        drawBox(ctx, 3.8, -stockH * 0.5, 18.2, stockH, 2.0, stockCol, OUTLINE, 2.0, true, stockHi);
        if (isC3L5) {
          // Zlaté okování sochy dvojité kuše
          drawBox(ctx, 4.8, -4.2, 16.5, 1.8, 0.6, '#ffb300', OUTLINE, 1.1, false, '#ffff8d');
          drawBox(ctx, 4.8, 2.4, 16.5, 1.8, 0.6, '#ffb300', OUTLINE, 1.1, false, '#ffff8d');
        }

        // Lučiště kuše (dvojité zlaté na Lvl 5, ocelové s kladkami na Lvl 4, těžké kované na Lvl 3)
        const spanY = isC3L5 ? 16.2 : (isC3L4 ? 15.2 : 14.0);
        drawShape(ctx, c => {
          c.moveTo(17.5, -spanY);
          c.quadraticCurveTo(24.5, 0, 17.5, spanY);
          c.lineTo(14.5, spanY - 2.2);
          c.quadraticCurveTo(20.5, 0, 14.5, -spanY + 2.2);
          c.closePath();
        }, prodCol, OUTLINE, 2.0, true);

        drawHighlight(ctx, c => {
          c.moveTo(17.2, -spanY + 1.5);
          c.quadraticCurveTo(22.2, -3, 19.5, 0);
          c.lineTo(17.5, 0);
          c.quadraticCurveTo(19.5, -4, 15.5, -spanY + 2.8);
          c.closePath();
        }, prodHi);

        if (isC3L5) {
          // Druhé předsazené zlaté rameno dvojité kuše
          drawShape(ctx, c => {
            c.moveTo(20.8, -11.8);
            c.quadraticCurveTo(26.2, 0, 20.8, 11.8);
            c.lineTo(18.5, 9.8);
            c.quadraticCurveTo(23.0, 0, 18.5, -9.8);
            c.closePath();
          }, '#ffe082', OUTLINE, 1.6, false);
        }

        if (isC3L4) {
          // Ocelové napínací kladky na koncích arbalestu
          drawDisk(ctx, 17.2, -spanY + 0.8, 2.2, '#cfd8dc', OUTLINE, 1.3, false, '#ffffff');
          drawDisk(ctx, 17.2, spanY - 0.8, 2.2, '#cfd8dc', OUTLINE, 1.3, false, '#ffffff');
        }

        // Tětiva kuše
        ctx.strokeStyle = stringCol;
        ctx.lineWidth = u1 >= 1 ? 1.8 : 1.5;
        ctx.beginPath();
        ctx.moveTo(16.8, -spanY + 1.5);
        ctx.lineTo(7.5, isC3L5 ? -2.3 : 0);
        if (isC3L5) ctx.lineTo(7.5, 2.3);
        ctx.lineTo(16.8, spanY - 1.5);
        ctx.stroke();

        // Založené šipky: 2 šipky vedle sebe na Lvl 5 (Zlatá dvojitá kuše), jinak 1 šipka
        const boltOffsets = isC3L5 ? [-2.3, 2.3] : [0];
        for (const by of boltOffsets) {
          ctx.save();
          ctx.translate(0, by);
          // Dřík šipky
          drawBox(ctx, 7.5, -1.0, 14.5, 2.0, 0.5, isC3L5 ? '#fff59d' : '#cfd8dc', OUTLINE, 1.2, false);
          // Hrot šipky (respektuje u0 = ocelové hroty / zpětné háčky)
          drawArrowTip(
            ctx,
            26.2,
            Math.max(1, u0),
            isC3L5 ? '#ffd740' : '#eceff1',
            '#ffffff'
          );
          ctx.restore();
        }

        // Mířidla na ocelovém arbalestu (Cesta 3 Lvl 4) a rubínové hledí na Lvl 5
        if (isC3L4) {
          // Mosazný zaměřovací dalekohled a přední muška s křížem
          drawBox(ctx, 8.2, -1.6, 8.2, 3.2, 1.0, '#ffb300', OUTLINE, 1.4, false, '#fff59d');
          drawDisk(ctx, 16.5, 0, 1.7, '#00e5ff', OUTLINE, 1.0, false, '#ffffff');
          drawDisk(ctx, 21.0, 0, 2.1, 'rgba(0, 229, 255, 0.28)', '#ffb300', 1.3, false);
        } else if (isC3L5) {
          drawGem(ctx, 12.2, 0, 2.6, '#d50000', '#ff8a80', 6);
        }

      } else {
        // --------------------------------------------------------------------
        // LUK (Základ, Delší luk u2 >= 1, Trojitá salva, Bratrstvo, Luk ze světla C2 Lvl 5)
        // --------------------------------------------------------------------
        const bowHalfH = (u2 >= 1 || isC2L5) ? 15.8 : 11.8;

        // Ruce lučištníka (kožené rukavice s mosazným cvočkem při u1 >= 2, zlaté rukavice na C2 L5)
        drawDisk(ctx, 11.2, -3.0, 2.8, handCol, OUTLINE, 1.4, false, handHi);
        drawDisk(ctx, 4.8, 3.2, 2.8, handCol, OUTLINE, 1.4, false, handHi);
        if (u1 >= 2 && !isC2L5) {
          // Manžety kožených rukavic
          drawBox(ctx, 8.2, -5.2, 2.4, 4.2, 0.7, '#3e2723', OUTLINE, 1.1, false);
          drawBox(ctx, 2.2, 1.2, 2.4, 4.2, 0.7, '#3e2723', OUTLINE, 1.1, false);
          drawRivet(ctx, 9.4, -3.1, 0.8, '#ffb300');
        }

        // Tětiva luku (u1 >= 1: nová výrazná zlatavá pletená tětiva; C2 Lvl 5: tětiva z čistého světla)
        ctx.strokeStyle = isC2L5 ? '#ffffff' : (u1 >= 1 ? '#ffe082' : '#eceff1');
        ctx.lineWidth = isC2L5 ? 2.0 : (u1 >= 1 ? 1.9 : 1.4);
        ctx.beginPath();
        ctx.moveTo(9, -bowHalfH + 1.2);
        ctx.lineTo(4, 0);
        ctx.lineTo(9, bowHalfH - 1.2);
        ctx.stroke();

        // Omotávka a tlumiče nové tětivy při u1 >= 1
        if (u1 >= 1 && !isC2L5) {
          drawDisk(ctx, 4.2, 0, 1.5, '#ff6f00', OUTLINE, 0.9, false);
          drawDisk(ctx, 7.6, -bowHalfH * 0.65, 1.3, '#ffb300', OUTLINE, 0.8, false);
          drawDisk(ctx, 7.6, bowHalfH * 0.65, 1.3, '#ffb300', OUTLINE, 0.8, false);
        }

        // Tělo luku (dřevěné, purpurovo-zlaté u Bratrstva, nebo Luk ze světla u C2 Lvl 5)
        if (isC2L5) {
          // Zářivý obal luku ze světla
          drawHighlight(ctx, c => {
            c.moveTo(8, -bowHalfH - 1.5);
            c.quadraticCurveTo(22, 0, 8, bowHalfH + 1.5);
            c.quadraticCurveTo(15, 0, 8, -bowHalfH - 1.5);
            c.closePath();
          }, 'rgba(234, 128, 252, 0.45)');

          drawShape(ctx, c => {
            c.moveTo(9, -bowHalfH);
            c.quadraticCurveTo(19.5, -bowHalfH * 0.4, 15.5, 0);
            c.quadraticCurveTo(19.5, bowHalfH * 0.4, 9, bowHalfH);
            c.quadraticCurveTo(15, bowHalfH * 0.4, 12.2, 0);
            c.quadraticCurveTo(15, -bowHalfH * 0.4, 9, -bowHalfH);
            c.closePath();
          }, '#ea80fc', '#4a148c', 1.8, false);

          // Čistě bílé světelné jádro ramen luku a zlatý středový úchop
          drawHighlight(ctx, c => {
            c.moveTo(9.8, -bowHalfH + 1.5);
            c.quadraticCurveTo(17.8, -bowHalfH * 0.38, 14.2, 0);
            c.quadraticCurveTo(17.8, bowHalfH * 0.38, 9.8, bowHalfH - 1.5);
            c.quadraticCurveTo(15.2, bowHalfH * 0.38, 12.8, 0);
            c.quadraticCurveTo(15.2, -bowHalfH * 0.38, 9.8, -bowHalfH + 1.5);
            c.closePath();
          }, '#ffffff');

          drawBox(ctx, 11.5, -3.8, 4.4, 7.6, 1.4, '#ffd740', OUTLINE, 1.4, false, '#ffff8d');
          drawGem(ctx, 13.7, 0, 2.0, '#e040fb', '#ffffff', 4);
        } else {
          const bowWood = isC2L4 ? '#4a148c' : '#8d6e63';
          const bowHi = isC2L4 ? '#ab47bc' : '#bcaaa4';

          drawShape(ctx, c => {
            c.moveTo(9, -bowHalfH);
            c.quadraticCurveTo(19, -bowHalfH * 0.4, 15, 0);
            c.quadraticCurveTo(19, bowHalfH * 0.4, 9, bowHalfH);
            c.quadraticCurveTo(15, bowHalfH * 0.4, 12, 0);
            c.quadraticCurveTo(15, -bowHalfH * 0.4, 9, -bowHalfH);
            c.closePath();
          }, bowWood, OUTLINE, 2.0, true);

          drawHighlight(ctx, c => {
            c.moveTo(10, -bowHalfH * 0.82);
            c.quadraticCurveTo(16.2, -bowHalfH * 0.3, 14, 0);
            c.lineTo(12.5, 0);
            c.closePath();
          }, bowHi);

          if (isC2L4) {
            // Zlaté koncovky a střed luku Bratrstva
            drawBox(ctx, 11.6, -3.2, 3.8, 6.4, 1.0, '#ffd740', OUTLINE, 1.3, false, '#ffff8d');
          }
        }

        // Šípy založené v tětivě (3 šípy od Cesta 2 Lvl 3+, jinak 1 šíp)
        const arrowCount = (mp.path === 2 && mp.level >= 3) ? 3 : 1;
        const shaftLen = u2 >= 1 ? 18.2 : 16.0;

        for (let i = 0; i < arrowCount; i++) {
          const spread = (i - (arrowCount - 1) * 0.5) * 0.19;
          ctx.save();
          ctx.translate(4, 0);
          ctx.rotate(spread);

          // Drobné letky na konci šípu u tětivy
          const flCol = isC2L5 ? '#ea80fc' : (isC2L4 ? '#ce93d8' : '#eceff1');
          drawShape(ctx, c => {
            c.moveTo(0.5, 0);
            c.lineTo(-2.2, -2.0);
            c.lineTo(2.0, -1.5);
            c.lineTo(2.0, 1.5);
            c.lineTo(-2.2, 2.0);
            c.closePath();
          }, flCol, OUTLINE, 1.0, false);

          // Dřík šípu
          ctx.strokeStyle = isC2L5 ? '#4a148c' : OUTLINE;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(shaftLen, 0);
          ctx.stroke();

          ctx.strokeStyle = isC2L5 ? '#ffffff' : '#d7ccc8';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(shaftLen, 0);
          ctx.stroke();

          // Hrot šípu (u0 = 1 ocelový, u0 >= 2 zpětné háčky; u C2 Lvl 5 ze zářivého fialovobílého světla)
          drawArrowTip(
            ctx,
            shaftLen + 5.0,
            u0,
            isC2L5 ? '#e040fb' : null,
            isC2L5 ? '#ffffff' : null
          );

          ctx.restore();
        }
      }

      // 6. Hlava, kápě se sovím peřím (u2 >= 2) a zlatá přilba/korunka (C2 L5 / C3 L5)
      if (u2 >= 2) {
        // Kropenatá soví pera po stranách kápě
        drawOwlFeather(ctx, -2.2, -5.4, -0.38, isC2L5 || isC3L5);
        drawOwlFeather(ctx, -2.2, 5.4, 0.38, isC2L5 || isC3L5);
      }

      drawDisk(ctx, 0, 0, 6.5, '#ffccbc', OUTLINE, 1.8, true);

      // Kapuce nebo zlatá přilba kryjící hlavu
      drawShape(ctx, c => {
        c.arc(0, 0, 7.0, PI * 0.35, PI * 1.65);
        if (u2 >= 2) {
          // Špičatější soví obočí kápě
          c.quadraticCurveTo(4.8, 0, 2.2, 6.0);
        } else {
          c.quadraticCurveTo(4.0, 0, 2.0, 6.0);
        }
        c.closePath();
      }, hoodCol, OUTLINE, 1.8, false);

      drawHighlight(ctx, c => c.arc(-1.5, -2.0, 3.6, 0, TAU), isC2L5 ? '#ffff8d' : cloakHi);

      // Zlatá čelenka / křídlová korunka Arcimistra (C2 Lvl 5) nebo zlatý lem Mistra kuše (C3 Lvl 5)
      if (isC2L5) {
        drawShape(ctx, c => {
          c.moveTo(1.5, -6.2);
          c.lineTo(6.2, -3.5);
          c.lineTo(4.4, 0);
          c.lineTo(6.2, 3.5);
          c.lineTo(1.5, 6.2);
        }, '#ffd740', OUTLINE, 1.4, false);
        drawGem(ctx, 4.4, 0, 1.9, '#e040fb', '#ffffff', 4);
      } else if (isC3L5) {
        drawShape(ctx, c => {
          c.moveTo(1.8, -5.5);
          c.lineTo(5.4, -2.8);
          c.lineTo(3.8, 0);
          c.lineTo(5.4, 2.8);
          c.lineTo(1.8, 5.5);
        }, '#ffd740', OUTLINE, 1.3, false);
      }

      // Oči lučištníka (soví jantarové při u2 >= 2, zářivě fialovobílé u Arcimistra C2 L5)
      if (isC2L5) {
        drawDisk(ctx, 4.3, -2.2, 1.6, '#ea80fc', null, 0, false, '#ffffff');
        drawDisk(ctx, 4.3, 2.2, 1.6, '#ea80fc', null, 0, false, '#ffffff');
      } else {
        const owlEyes = u2 >= 2;
        ctx.fillStyle = owlEyes ? '#ffab00' : '#111111';
        ctx.beginPath();
        ctx.arc(4.2, -2.2, owlEyes ? 1.6 : 1.1, 0, TAU);
        ctx.arc(4.2, 2.2, owlEyes ? 1.6 : 1.1, 0, TAU);
        ctx.fill();
        if (owlEyes) {
          ctx.fillStyle = '#111111';
          ctx.beginPath();
          ctx.arc(4.5, -2.2, 0.65, 0, TAU);
          ctx.arc(4.5, 2.2, 0.65, 0, TAU);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  };

  // ============================================================================
  // VĚŽ 2: MRAZIVÝ MÁG (mrazivy_mag, poloměr 20 px podle td-data.js)
  // ============================================================================
  TDS.drawers.mrazivy_mag = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);
      const { u1 } = mp;

      // Cesta 2 Lvl 2+: Mrazivá mlha a sněhový opar u nohou pod podstavcem
      if (u1 >= 2) {
        drawHighlight(ctx, c => c.arc(0, 0, 23.5, 0, TAU), 'rgba(225, 245, 254, 0.45)');
        const mistPuffs = [
          [-15, -11, 7.2], [14, -12, 6.8], [17, 6, 7.4],
          [-14, 12, 7.0], [0, 17, 7.5], [0, -17, 6.8]
        ];
        for (const [mx, my, mr] of mistPuffs) {
          drawHighlight(ctx, c => c.arc(mx, my, mr, 0, TAU), 'rgba(255, 255, 255, 0.58)');
        }
        drawDisk(ctx, 0, 0, 21.6, '#e1f5fe', OUTLINE, 1.7, true, '#ffffff');
      }

      // Cesta 1 Lvl 5 nebo Cesta 3 Lvl 5: Ostré ledovcové hroty po obvodu podstavce
      if ((mp.path === 1 && mp.level >= 5) || (mp.path === 3 && mp.level >= 5)) {
        const spikeN = mp.path === 1 ? 8 : 6;
        const spikeCol = mp.path === 1 ? '#40c4ff' : '#29b6f6';
        for (let i = 0; i < spikeN; i++) {
          ctx.save();
          ctx.rotate((i * TAU) / spikeN + (mp.path === 1 ? 0.2 : PI / 6));
          drawShape(ctx, c => {
            c.moveTo(14, -4.0);
            c.lineTo(24.8, 0);
            c.lineTo(14, 4.0);
            c.closePath();
          }, spikeCol, OUTLINE, 1.6, false);
          drawHighlight(ctx, c => {
            c.moveTo(14.5, -2.5);
            c.lineTo(22.8, 0);
            c.lineTo(14.5, 0);
            c.closePath();
          }, '#e1f5fe');
          ctx.restore();
        }
      } else if (mp.path === 3 && mp.level === 4) {
        // Cesta 3 Lvl 4: Trsy rampouchů po rozích podstavce
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * TAU) / 6);
          drawShape(ctx, c => {
            c.moveTo(16, -2.6);
            c.lineTo(22.6, 0);
            c.lineTo(16, 2.6);
            c.closePath();
          }, '#81d4fa', OUTLINE, 1.4, false);
          ctx.restore();
        }
      }

      // Ikona podstavce: Ledový šestiúhelníkový podstavec s krystalickými fazetami (z td-sprites-b.js)
      const hexR = 19.5;
      const outerIce = (mp.path === 3 && mp.level >= 3) ? '#29b6f6' : '#4fc3f7';
      drawShape(ctx, c => polyPath(c, 0, 0, hexR, 6, 0), outerIce, OUTLINE, 2.2, true);

      // Světlejší horní levé fazety ledu
      drawHighlight(ctx, c => {
        c.moveTo(0, 0);
        c.lineTo(Math.cos(PI) * hexR, Math.sin(PI) * hexR);
        c.lineTo(Math.cos((4 * PI) / 3) * hexR, Math.sin((4 * PI) / 3) * hexR);
        c.lineTo(Math.cos((5 * PI) / 3) * hexR, Math.sin((5 * PI) / 3) * hexR);
        c.closePath();
      }, '#b3e5fc');

      // Vnitřní ledová plocha
      drawShape(ctx, c => polyPath(c, 0, 0, hexR * 0.72, 6, 0), '#81d4fa', OUTLINE, 1.5, false);

      // Cesta 1 Lvl 3+: Zářící runy křehkosti a praskliny v ledu (Lvl 4+)
      if (mp.path === 1 && mp.level >= 3) {
        ctx.strokeStyle = '#e0f7fa';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i * PI) / 3;
          ctx.moveTo(Math.cos(a) * -11, Math.sin(a) * -11);
          ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
        }
        ctx.stroke();

        if (mp.level >= 4) {
          ctx.strokeStyle = '#01579b';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-9, -4); ctx.lineTo(-2, -1); ctx.lineTo(6, -7);
          ctx.moveTo(2, 2); ctx.lineTo(9, 6);
          ctx.stroke();
        }
      }

      // Nadzemní obláčky mrazivé mlhy u nohou mága (Cesta 2 Lvl 2+)
      if (u1 >= 2) {
        for (const [fx, fy, fr] of [[-9, -7, 5.2], [8, -8, 4.8], [-7, 9, 5.4], [9, 7, 5.0]]) {
          drawHighlight(ctx, c => c.arc(fx, fy, fr, 0, TAU), 'rgba(255, 255, 255, 0.46)');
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

      // ======================================================================
      // SPECIÁLNÍ PŘÍPAD: CESTA 2 ÚROVEŇ 5 — Posel doby ledové
      // (Ponecháno beze změny z dosavadní kresby v td-sprites-b.js)
      // ======================================================================
      if (mp.path === 2 && mp.level >= 5) {
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * TAU) / 6);
          drawShape(ctx, c => {
            c.moveTo(11, -4);
            c.lineTo(21, 0);
            c.lineTo(11, 4);
            c.closePath();
          }, '#80d8ff', OUTLINE, 1.8, false);
          drawHighlight(ctx, c => {
            c.moveTo(11, -3);
            c.lineTo(19, 0);
            c.lineTo(11, 0);
            c.closePath();
          }, '#ffffff');
          ctx.restore();
        }
        drawShape(ctx, c => polyPath(c, 0, 0, 12, 8, 0), '#00b0ff', OUTLINE, 2.2, true);
        drawShape(ctx, c => polyPath(c, 0, 0, 7.5, 8, PI / 8), '#80d8ff', OUTLINE, 1.5, false);
        drawHighlight(ctx, c => c.arc(-2.5, -2.5, 4, 0, TAU), '#ffffff');
        ctx.restore();
        return;
      }

      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC3L3 = mp.path === 3 && mp.level === 3;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L5 = mp.path === 3 && mp.level >= 5;

      // 1. Spodní mrazivá mlha u nohou (Cesta 2 Lvl 2+) a polární vír (Cesta 2 Lvl 3)
      if (u1 >= 2) {
        drawHighlight(ctx, c => c.arc(-1, 0, 14.5, 0, TAU), 'rgba(225, 245, 254, 0.36)');
        for (const [mx, my, mr] of [[-11, -6, 4.6], [-12, 5, 4.8], [3, -10, 4.2], [4, 10, 4.4]]) {
          drawHighlight(ctx, c => c.arc(mx, my, mr, 0, TAU), 'rgba(255, 255, 255, 0.52)');
        }
      }

      if (isC2L3) {
        // Cesta 2 Lvl 3: Výrazný vír sněhu kolem mága
        drawHighlight(ctx, c => c.arc(0, 0, 18.2, 0, TAU), 'rgba(179, 229, 252, 0.28)');
        for (let w = 0; w < 3; w++) {
          const a0 = (w * TAU) / 3 + 0.2;
          ctx.strokeStyle = '#0288d1';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, 15.8, a0, a0 + 1.42);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 15.8, a0, a0 + 1.42);
          ctx.stroke();

          // Poletující vločky a sněhové kuličky ve víru
          const fa = a0 + 1.55;
          drawDisk(ctx, Math.cos(fa) * 16.0, Math.sin(fa) * 16.0, 2.0, '#ffffff', '#0288d1', 1.0, false);
          const fb = a0 + 0.72;
          drawSnowflake(ctx, Math.cos(fb) * 18.2, Math.sin(fb) * 18.2, 2.6, '#ffffff', '#01579b', 1.0, false);
        }
      }

      // 2. Plášť mága (zachována modrá barva postavy, obohacená podle úrovní)
      let robeCol = '#0288d1';
      let robeHi = '#81d4fa';
      if (isC1L3) { robeCol = '#0277bd'; robeHi = '#4fc3f7'; }
      if (isC1L4) { robeCol = '#b3e5fc'; robeHi = '#ffffff'; }
      if (isC1L5) { robeCol = '#00b0ff'; robeHi = '#e0f7fa'; }
      if (isC2L3) { robeCol = '#039be5'; robeHi = '#b3e5fc'; }
      if (isC3L3) { robeCol = '#01579b'; robeHi = '#0288d1'; }
      if (isC3L4) { robeCol = '#0277bd'; robeHi = '#4fc3f7'; }
      if (isC3L5) { robeCol = '#01579b'; robeHi = '#29b6f6'; }

      drawShape(ctx, c => {
        c.moveTo(3, -9.2);
        c.quadraticCurveTo(-7, -12.2, -13.2, -8.2);
        c.lineTo(-11.0, 0);
        c.lineTo(-13.2, 8.2);
        c.quadraticCurveTo(-7, 12.2, 3, 9.2);
        c.closePath();
      }, robeCol, OUTLINE, 2.0, true);

      drawHighlight(ctx, c => {
        c.moveTo(2, -7.5);
        c.quadraticCurveTo(-6, -9.2, -11.2, -6.0);
        c.lineTo(-9.0, 0);
        c.lineTo(1, -2);
        c.closePath();
      }, robeHi);

      // Cesta 1 Lvl 1+: Krystalická bílá jinovatka na lemu a ramenou pláště
      if (u0 >= 1) {
        drawShape(ctx, c => {
          c.moveTo(-13.0, -8.0);
          c.lineTo(-9.2, -5.6);
          c.lineTo(-11.4, -2.8);
          c.lineTo(-8.8, 0);
          c.lineTo(-11.4, 2.8);
          c.lineTo(-9.2, 5.6);
          c.lineTo(-13.0, 8.0);
          c.lineTo(-11.0, 0);
          c.closePath();
        }, '#e1f5fe', OUTLINE, 1.3, false);

        // Jinovatkový lem na ramenou a drobné krystalky mrazu na plášti
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(2.2, -8.8); ctx.lineTo(-4.5, -10.2);
        ctx.moveTo(2.2, 8.8); ctx.lineTo(-4.5, 10.2);
        ctx.stroke();

        for (const [fx, fy, fr] of [[-5.5, -7.2, 1.6], [-6.8, 5.8, 1.5], [-2.0, -8.0, 1.4], [-2.0, 8.0, 1.4]]) {
          drawHighlight(ctx, c => polyPath(c, fx, fy, fr, 4, 0.3), '#ffffff');
        }
      }

      // Ledové krystalové nárameníky na vyšších úrovních (C1 Lvl 5 a C3 Lvl 4–5)
      if (isC1L5 || isC3L4 || isC3L5) {
        for (const side of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(-1.5, side * 7.2);
            c.lineTo(4.8, side * 13.5);
            c.lineTo(5.2, side * 7.4);
            c.closePath();
          }, '#80d8ff', OUTLINE, 1.5, false);
          drawHighlight(ctx, c => {
            c.moveTo(-0.2, side * 7.8);
            c.lineTo(4.2, side * 12.2);
            c.lineTo(3.8, side * 7.8);
            c.closePath();
          }, '#ffffff');
        }
      }

      // 3. Levá ruka (-Y): Malá vločka v základu, Větší sněhová vločka při Cesta 2 Lvl 1+
      const leftHandX = 6.2;
      const leftHandY = -7.4;
      drawDisk(ctx, leftHandX - 1.2, leftHandY + 1.0, 2.5, '#81d4fa', OUTLINE, 1.3, false, '#e1f5fe');

      if (u1 >= 1) {
        // Výrazně větší členitá sněhová vločka (Cesta 2 Lvl 1+)
        drawHighlight(ctx, c => c.arc(leftHandX + 1.5, leftHandY - 1.2, 7.6, 0, TAU), 'rgba(128, 216, 255, 0.32)');
        drawSnowflake(ctx, leftHandX + 1.5, leftHandY - 1.2, 6.4, '#ffffff', '#01579b', 1.7, true);
      } else if (!isC3L3 && !isC3L4 && !isC3L5) {
        // Drobná základní vločka u levé ruky
        drawSnowflake(ctx, leftHandX + 0.8, leftHandY - 0.5, 3.0, '#e1f5fe', '#01579b', 1.2, false);
      }

      // 4. Pravá ruka (+Y): Hůl (Lvl 0–2, Cesta 1, Cesta 2) NEBO Ledové dělo (C3 L3–L4) NEBO Obří ledové kopí (C3 L5)
      if (isC3L3 || isC3L4) {
        // --------------------------------------------------------------------
        // CESTA 3 ÚROVNĚ 3–4: Ledové dělo místo hole -> Dělo obalené rampouchy
        // --------------------------------------------------------------------
        const canY = 5.6;
        const canX = -3.0;
        const canLen = isC3L4 ? 23.5 : 21.0;
        const canH = isC3L4 ? 8.2 : 7.0;

        // Rampouchy trčící z boků děla (Cesta 3 Lvl 4: Dělo obalené rampouchy)
        if (isC3L4) {
          const icicles = [
            [3.5, -1, 7.5, -3.5], [9.5, -1, 9.0, -4.2], [15.5, -1, 8.5, -3.8],
            [3.0, 1, 8.0, 3.8], [9.0, 1, 10.0, 4.5], [15.0, 1, 9.2, 4.0]
          ];
          for (const [ix, side, len, spreadY] of icicles) {
            const baseY = canY + side * (canH * 0.42);
            drawShape(ctx, c => {
              c.moveTo(ix - 2.0, baseY);
              c.lineTo(ix + len, baseY + spreadY);
              c.lineTo(ix + 2.2, baseY);
              c.closePath();
            }, '#80d8ff', OUTLINE, 1.4, false);
            drawHighlight(ctx, c => {
              c.moveTo(ix - 1.0, baseY);
              c.lineTo(ix + len * 0.85, baseY + spreadY * 0.85);
              c.lineTo(ix + 0.8, baseY);
              c.closePath();
            }, '#ffffff');
          }
        }

        // Zadní kovaná komora a ledový krystalický plášť hlavně děla
        drawDisk(ctx, canX, canY, canH * 0.48, '#37474f', OUTLINE, 1.6, false, '#90a4ae');
        drawBox(
          ctx,
          canX + 1.0,
          canY - canH * 0.5,
          canLen - 1.0,
          canH,
          2.2,
          isC3L4 ? '#0288d1' : '#29b6f6',
          OUTLINE,
          2.0,
          true,
          '#b3e5fc'
        );

        // Kované a ledové obruče svírající hlaveň děla
        drawBox(ctx, canX + 4.8, canY - canH * 0.56, 3.0, canH * 1.12, 0.9, '#455a64', OUTLINE, 1.4, false, '#b0bec5');
        drawBox(ctx, canX + 11.5, canY - canH * 0.56, 3.2, canH * 1.12, 1.0, '#80d8ff', OUTLINE, 1.4, false, '#ffffff');

        // Rozšířené krystalové ústí ledového děla (+X)
        const muzX = canX + canLen - 3.2;
        const muzH = canH + 2.8;
        drawBox(ctx, muzX, canY - muzH * 0.5, 5.4, muzH, 1.6, '#00e5ff', OUTLINE, 1.8, false, '#ffffff');
        drawShape(ctx, c => c.ellipse(muzX + 4.8, canY, 1.6, muzH * 0.34, 0, 0, TAU), '#01579b', OUTLINE, 1.2, false);

        if (isC3L4) {
          // Ledový hřebínek rampouchů přímo nad ústím děla
          drawShape(ctx, c => {
            c.moveTo(muzX + 1.5, canY - muzH * 0.5);
            c.lineTo(muzX + 8.5, canY - muzH * 0.5 - 2.2);
            c.lineTo(muzX + 4.8, canY - muzH * 0.2);
            c.closePath();
          }, '#e1f5fe', OUTLINE, 1.3, false);
          drawShape(ctx, c => {
            c.moveTo(muzX + 1.5, canY + muzH * 0.5);
            c.lineTo(muzX + 8.5, canY + muzH * 0.5 + 2.2);
            c.lineTo(muzX + 4.8, canY + muzH * 0.2);
            c.closePath();
          }, '#80d8ff', OUTLINE, 1.3, false);
        }

        if (firing > 0.05) {
          drawHighlight(ctx, c => c.arc(muzX + 6.5, canY, 4.2 * firing + 1.5, 0, TAU), 'rgba(224, 247, 250, 0.85)');
        }

      } else if (isC3L5) {
        // --------------------------------------------------------------------
        // CESTA 3 ÚROVEŇ 5: Obří ledové kopí (Kopí severu)
        // --------------------------------------------------------------------
        const spY = 6.0;

        // Patní ledový hrot ratiště vzadu (-X)
        drawShape(ctx, c => {
          c.moveTo(-11.5, spY - 2.2);
          c.lineTo(-17.5, spY);
          c.lineTo(-11.5, spY + 2.2);
          c.closePath();
        }, '#80d8ff', OUTLINE, 1.4, false);

        // Silné runové ratiště obřího kopí
        drawBox(ctx, -12.0, spY - 2.1, 22.5, 4.2, 1.4, '#0288d1', OUTLINE, 1.8, true, '#81d4fa');
        drawBox(ctx, -2.5, spY - 2.4, 3.5, 4.8, 0.8, '#ffd740', OUTLINE, 1.2, false, '#ffff8d');
        drawBox(ctx, 6.5, spY - 2.4, 3.5, 4.8, 0.8, '#ffd740', OUTLINE, 1.2, false, '#ffff8d');

        // Krystalová příčná záštita kopí
        drawShape(ctx, c => {
          c.moveTo(9.0, spY);
          c.lineTo(7.2, spY - 6.8);
          c.lineTo(13.2, spY - 2.5);
          c.lineTo(13.2, spY + 2.5);
          c.lineTo(7.2, spY + 6.8);
          c.closePath();
        }, '#40c4ff', OUTLINE, 1.6, false);

        // Kolosální broušená čepel obřího ledového kopí (+X)
        drawShape(ctx, c => {
          c.moveTo(10.5, spY - 5.4);
          c.lineTo(17.5, spY - 4.0);
          c.lineTo(28.5, spY);
          c.lineTo(17.5, spY + 4.0);
          c.lineTo(10.5, spY + 5.4);
          c.lineTo(12.8, spY);
          c.closePath();
        }, '#00b0ff', OUTLINE, 2.0, true);

        // Horní zrcadlová fazeta čepele kopí
        drawHighlight(ctx, c => {
          c.moveTo(12.0, spY - 3.8);
          c.lineTo(17.5, spY - 2.7);
          c.lineTo(26.6, spY);
          c.lineTo(13.2, spY);
          c.closePath();
        }, '#e1f5fe');

        drawHighlight(ctx, c => {
          c.moveTo(14.0, spY - 1.8);
          c.lineTo(24.5, spY - 0.3);
          c.lineTo(14.0, spY - 0.2);
          c.closePath();
        }, '#ffffff');

      } else {
        // --------------------------------------------------------------------
        // MAGICKÁ HŮL (Základ, Delší hůl u2 >= 1, Dva krystaly u2 >= 2, Popraskaný led C1 L4+)
        // --------------------------------------------------------------------
        const staffY = 6.8;
        const isLongStaff = u2 >= 1;
        const isTwoCrystals = u2 >= 2;
        const isCrackedStaff = mp.path === 1 && mp.level >= 4;

        const stX = isLongStaff ? -4.5 : 1.5;
        const stLen = isLongStaff ? 24.5 : 15.5;
        const tipX = stX + stLen;

        if (isCrackedStaff) {
          // Cesta 1 Lvl 4–5: Hůl obalená silným popraskaným ledem
          drawShape(ctx, c => {
            c.moveTo(stX, staffY - 2.6);
            c.lineTo(stX + stLen * 0.45, staffY - 3.3);
            c.lineTo(tipX, staffY - 2.5);
            c.lineTo(tipX, staffY + 2.5);
            c.lineTo(stX + stLen * 0.55, staffY + 3.3);
            c.lineTo(stX, staffY + 2.6);
            c.closePath();
          }, '#80d8ff', OUTLINE, 1.8, true);

          drawHighlight(ctx, c => rr(c, stX + 1.2, staffY - 2.0, stLen - 2.4, 1.8, 0.8), '#ffffff');

          // Tmavé praskliny v ledu podél celé hole
          ctx.strokeStyle = '#01579b';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(stX + 3, staffY - 2.4);
          ctx.lineTo(stX + 6.5, staffY + 1.8);
          ctx.lineTo(stX + 10, staffY - 1.6);
          ctx.moveTo(stX + 12.5, staffY + 2.2);
          ctx.lineTo(stX + 15.5, staffY - 2.0);
          ctx.stroke();
        } else {
          // Běžná dřevěná nebo prodloužená mrazivá hůl (u2 >= 1)
          const stCol = isLongStaff ? '#4fc3f7' : '#6d4c41';
          const stHi = isLongStaff ? '#e1f5fe' : '#a1887f';
          drawBox(ctx, stX, staffY - 1.6, stLen, 3.2, 1.2, stCol, OUTLINE, 1.6, true, stHi);
          if (isLongStaff) {
            // Tmavý úchop uprostřed delší hole
            drawBox(ctx, 4.5, staffY - 1.9, 5.0, 3.8, 0.8, '#4e342e', OUTLINE, 1.2, false, '#8d6e63');
          }
        }

        // Hlavice hole: Dva ledové krystaly (Cesta 3 Lvl 2) nebo jeden krystal (popraskaný u C1 Lvl 4+)
        const drawStaffCrystal = (cx, cy, r) => {
          drawGem(ctx, cx, cy, r, isCrackedStaff ? '#40c4ff' : '#00e5ff', '#ffffff', 6);
          if (isCrackedStaff) {
            // Výrazné praskliny přímo přes ledový krystal hole
            ctx.strokeStyle = '#0d47a1';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx - r * 0.75, cy - r * 0.45);
            ctx.lineTo(cx - r * 0.05, cy + r * 0.1);
            ctx.lineTo(cx + r * 0.75, cy - r * 0.55);
            ctx.moveTo(cx - r * 0.05, cy + r * 0.1);
            ctx.lineTo(cx + r * 0.35, cy + r * 0.82);
            ctx.stroke();
          }
        };

        if (isTwoCrystals) {
          // Vidlicová hlavice nesoucí dva zřetelně oddělené ledové krystaly
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.moveTo(tipX - 1.5, staffY);
          ctx.lineTo(tipX + 2.4, staffY - 4.3);
          ctx.moveTo(tipX - 1.5, staffY);
          ctx.lineTo(tipX + 2.4, staffY + 4.3);
          ctx.stroke();

          ctx.strokeStyle = '#b3e5fc';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const crR = isCrackedStaff ? 3.8 : 3.4;
          drawStaffCrystal(tipX + 3.6, staffY - 4.4, crR);
          drawStaffCrystal(tipX + 3.6, staffY + 4.4, crR);
        } else {
          const crR = isC1L5 ? 6.4 : (isCrackedStaff ? 5.8 : (firing > 0.05 ? 4.8 : 4.0));
          drawStaffCrystal(tipX + 2.2, staffY, crR);
        }
      }

      // 5. Cesta 1 Lvl 3+: Ostré ledové střepy vznášející se kolem obou rukou mága
      if (mp.path === 1 && mp.level >= 3) {
        const handCenters = [[6.5, -7.8], [7.2, 6.8]];
        for (let h = 0; h < handCenters.length; h++) {
          const [hx, hy] = handCenters[h];
          drawHighlight(ctx, c => c.arc(hx, hy, 6.8, 0, TAU), 'rgba(0, 229, 255, 0.28)');
          const angles = h === 0 ? [-2.3, -1.0, 0.3] : [-0.3, 1.0, 2.3];
          for (const a of angles) {
            ctx.save();
            ctx.translate(hx + Math.cos(a) * 6.0, hy + Math.sin(a) * 6.0);
            ctx.rotate(a);
            drawShape(ctx, c => {
              c.moveTo(-2.8, 0);
              c.lineTo(0, -2.1);
              c.lineTo(4.8, 0);
              c.lineTo(0, 2.1);
              c.closePath();
            }, '#00e5ff', OUTLINE, 1.3, false);
            drawHighlight(ctx, c => {
              c.moveTo(-1.4, 0);
              c.lineTo(0, -1.2);
              c.lineTo(3.6, 0);
              c.closePath();
            }, '#ffffff');
            ctx.restore();
          }
        }
      }

      // 6. Hlava, kapuce, modře svítící oči (C1 Lvl 2+) a královská koruna z ledu (C1 Lvl 5)
      drawDisk(ctx, 0, 0, 6.8, isC1L5 ? '#0288d1' : robeCol, OUTLINE, 1.8, true, robeHi);
      drawDisk(ctx, 2.2, 0, 4.5, isC1L5 ? '#e1f5fe' : '#ffccbc', OUTLINE, 1.4, false);

      if (u0 >= 2) {
        // Cesta 1 Lvl 2+: Výrazně modře svítící oči
        for (const ey of [-2.0, 2.0]) {
          drawHighlight(ctx, c => c.arc(4.2, ey, 2.8, 0, TAU), 'rgba(0, 229, 255, 0.55)');
          drawDisk(ctx, 4.2, ey, 1.65, '#00e5ff', OUTLINE, 0.9, false);
          drawHighlight(ctx, c => c.arc(4.4, ey - 0.3, 0.85, 0, TAU), '#ffffff');
        }
      } else {
        // Běžné tmavé oči mága
        ctx.fillStyle = '#111111';
        ctx.beginPath();
        ctx.arc(4.2, -1.9, 1.05, 0, TAU);
        ctx.arc(4.2, 1.9, 1.05, 0, TAU);
        ctx.fill();
      }

      if (isC1L5) {
        // Cesta 1 Lvl 5: Majestátní královská koruna z ledu s krystalovými hroty a drahokamy
        drawShape(ctx, c => {
          c.moveTo(-2.5, -6.8);
          c.lineTo(5.2, -9.6);
          c.lineTo(2.5, -4.6);
          c.lineTo(8.0, -3.8);
          c.lineTo(3.8, -1.5);
          c.lineTo(9.8, 0);
          c.lineTo(3.8, 1.5);
          c.lineTo(8.0, 3.8);
          c.lineTo(2.5, 4.6);
          c.lineTo(5.2, 9.6);
          c.lineTo(-2.5, 6.8);
          c.quadraticCurveTo(0.8, 0, -2.5, -6.8);
          c.closePath();
        }, '#b3e5fc', OUTLINE, 1.7, true);

        drawHighlight(ctx, c => {
          c.moveTo(-1.2, -5.4);
          c.lineTo(4.4, -8.2);
          c.lineTo(2.3, -3.6);
          c.lineTo(8.4, 0);
          c.lineTo(1.2, 0);
          c.closePath();
        }, '#ffffff');

        // Tři safírovo-ledové drahokamy v čelence koruny
        drawGem(ctx, 2.2, 0, 2.1, '#00b0ff', '#ffffff', 4);
        drawDisk(ctx, 1.0, -4.3, 1.35, '#00e5ff', OUTLINE, 0.9, false, '#ffffff');
        drawDisk(ctx, 1.0, 4.3, 1.35, '#00e5ff', OUTLINE, 0.9, false, '#ffffff');
      }

      // 7. Cesta 2 Lvl 4: Vznášející se sněhový mrak nad mágem (ponecháno z dosavadní kresby v td-sprites-b.js)
      if (isC2L4) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.strokeStyle = '#4fc3f7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(-2, -4, 6, 0, TAU);
        ctx.arc(4, -3, 5, 0, TAU);
        ctx.arc(1, 3, 5.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  };
})();
