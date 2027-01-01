/**
 * Obrana království - Detailní grafika posledních pěti věží podle BTD6 a jejich střel, od Gemini.
 * Skládá _dev/td/sestav-j.js, věže: korzarska_lod, draci_letec, slunecni_rytir, morska_vila, krotitel_selem
 */
(function () {
'use strict';
const TDS = window.TDS || (window.TDS = {});
TDS.drawers = TDS.drawers || {};
TDS.projectileDrawers = TDS.projectileDrawers || {};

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
   * Vlastní zaoblený obdélník pomocí kvadratických křivek (bez zakázaného ctx.roundRect)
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
      drawHighlight(ctx, c => rr(c, x + 1.3, y + 1.3, Math.max(1, w - 2.6), Math.max(1, h * 0.38), r * 0.6), hiFill);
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

  function drawRivet(ctx, x, y, r = 1.25, col = '#cfd8dc') {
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
    const ox = (rand() - 0.5) * 2.5;
    const oy = (rand() - 0.5) * 2.5;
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

    ctx.strokeStyle = 'rgba(17, 17, 17, 0.36)';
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
   * Nakreslí klikatý elektrický výboj / blesk mezi dvěma body
   */
  function drawLightningArc(ctx, x1, y1, x2, y2, jags, amp, col, lw = 1.7, seedVal = 1) {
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

  /**
   * Nakreslí ozubené kolo s otvorem uprostřed
   */
  function drawGear(ctx, x, y, rOuter, rInner, teeth, col, hiCol, lw = 1.5, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    drawShape(ctx, c => {
      const step = TAU / teeth;
      for (let i = 0; i < teeth; i++) {
        const a0 = i * step;
        const a1 = a0 + step * 0.22;
        const a2 = a0 + step * 0.52;
        const a3 = a0 + step * 0.74;
        if (i === 0) c.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
        else c.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
        c.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
        c.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
        c.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
      }
      c.closePath();
    }, col, OUTLINE, lw, false);
    if (hiCol) {
      drawHighlight(ctx, c => c.arc(-rInner * 0.18, -rInner * 0.18, rInner * 0.68, 0, TAU), hiCol);
    }
    drawDisk(ctx, 0, 0, rInner * 0.42, '#263238', OUTLINE, 1.1, false);
    ctx.restore();
  }

  /**
   * Sdílená kresba zahnutého bumerangu vystředěného kolem (0, 0), koleno míří k +X.
   * Parametr rad určuje poloměr (průměr = 2 * rad).
   */

// ============================================================================
// POMOCNÉ FUNKCE PRO VĚŽ KORZÁRSKÁ LOĎ (korzarska_lod, poloměr 23 px)
// ============================================================================

/**
 * Nakreslí stylizovanou vodní vlnku (pěnový oblouček) na hladině
 */
function korzarska_drawWaveArc(ctx, r, a1, a2, col, lw) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r, a1, a2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Nakreslí malou plovoucí kotevní bóji na hladině
 */
function korzarska_drawBuoy(ctx, x, y, r, bodyCol, hiCol, gemCol) {
  ctx.save();
  // Kruhová vlnka kolem bóje
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r + 2.4, 0, TAU);
  ctx.stroke();
  // Tělo bóje s odleskem
  drawDisk(ctx, x, y, r, bodyCol, OUTLINE, 1.5, true, hiCol);
  // Horní kroužek nebo drahokam bóje
  if (gemCol) {
    drawGem(ctx, x, y, r * 0.52, gemCol, '#ffffff', 6, 0);
  } else {
    drawDisk(ctx, x, y, r * 0.42, '#cfd8dc', OUTLINE, 1.0, false, '#ffffff');
  }
  ctx.restore();
}

/**
 * Nakreslí cestu obrysu lodního trupu (příď míří k +X, záď k -X)
 */
function korzarska_hullPath(ctx, backX, frontX, halfW, sternHalfW, style) {
  if (style === 'carrier') {
    // Dlouhá plochá sokolí paluba s mírně zúženou ocelovou přídí
    ctx.moveTo(backX + 3, -sternHalfW);
    ctx.lineTo(frontX - 11, -halfW);
    ctx.quadraticCurveTo(frontX - 2, -halfW * 0.72, frontX, 0);
    ctx.quadraticCurveTo(frontX - 2, halfW * 0.72, frontX - 11, halfW);
    ctx.lineTo(backX + 3, sternHalfW);
    ctx.quadraticCurveTo(backX, sternHalfW, backX, sternHalfW - 3);
    ctx.lineTo(backX, -sternHalfW + 3);
    ctx.quadraticCurveTo(backX, -sternHalfW, backX + 3, -sternHalfW);
    ctx.closePath();
    return;
  }

  if (style === 'destroyer') {
    // Štíhlý, ostrý ocelový trup torpédoborce
    ctx.moveTo(backX + 2, -sternHalfW);
    ctx.quadraticCurveTo(0, -halfW * 1.12, frontX - 9, -halfW * 0.62);
    ctx.lineTo(frontX, 0);
    ctx.lineTo(frontX - 9, halfW * 0.62);
    ctx.quadraticCurveTo(0, halfW * 1.12, backX + 2, sternHalfW);
    ctx.quadraticCurveTo(backX - 1.5, 0, backX + 2, -sternHalfW);
    ctx.closePath();
    return;
  }

  // Klasická, dělová, korzárská, kupecká nebo vlajková loď
  const midX = (backX + frontX) * 0.14;
  ctx.moveTo(backX + 2.5, -sternHalfW);
  ctx.quadraticCurveTo(midX, -halfW * 1.18, frontX - 10, -halfW * 0.72);
  ctx.quadraticCurveTo(frontX - 2.5, -halfW * 0.34, frontX, 0);
  ctx.quadraticCurveTo(frontX - 2.5, halfW * 0.34, frontX - 10, halfW * 0.72);
  ctx.quadraticCurveTo(midX, halfW * 1.18, backX + 2.5, sternHalfW);
  ctx.quadraticCurveTo(backX - 1.2, sternHalfW * 0.55, backX - 1.2, 0);
  ctx.quadraticCurveTo(backX - 1.2, -sternHalfW * 0.55, backX + 2.5, -sternHalfW);
  ctx.closePath();
}

/**
 * Nakreslí kompletní trup lodě včetně zábradlí, prken/plátů, nýtů a čelenu
 */
function korzarska_drawHull(ctx, cfg) {
  ctx.save();
  const {
    backX, frontX, halfW, sternW, style,
    rimCol, rimHi, deckCol, deckHi,
    isSteel, hasSpikes, hasGoldTrim, bowspritLen, bowspritCol
  } = cfg;

  // Boční železné nebo zlaté ostny u pirátských lodí (C2 L4–5)
  if (hasSpikes) {
    const spikeCol = hasGoldTrim ? '#ffd740' : '#78909c';
    const spikePositions = [-14, -4, 6, 15];
    for (const sx of spikePositions) {
      for (const sd of [-1, 1]) {
        const sy = sd * (halfW - 1.4);
        drawShape(ctx, c => {
          c.moveTo(sx - 2.3, sy);
          c.lineTo(sx + 1.0, sy + sd * 4.4);
          c.lineTo(sx + 2.6, sy);
          c.closePath();
        }, spikeCol, OUTLINE, 1.4, false);
      }
    }
  }

  // Příďový čelen (bowsprit) nebo ocelový kloun
  if (bowspritLen > 0) {
    drawShape(ctx, c => {
      c.moveTo(frontX - 5, -2.2);
      c.lineTo(frontX + bowspritLen, 0);
      c.lineTo(frontX - 5, 2.2);
      c.closePath();
    }, bowspritCol || '#8d5524', OUTLINE, 1.7, true, 2, 2.4);
    drawHighlight(ctx, c => {
      c.moveTo(frontX - 4, -1.3);
      c.lineTo(frontX + bowspritLen - 2, -0.2);
      c.lineTo(frontX - 4, 0);
      c.closePath();
    }, hasGoldTrim ? '#ffff8d' : (isSteel ? '#eceff1' : '#d7a86e'));
  }

  // Hlavní obrys trupu (boky / zábradlí) se stínem do vody
  drawShape(
    ctx,
    c => korzarska_hullPath(c, backX, frontX, halfW, sternW, style),
    rimCol, OUTLINE, 2.2, true, 2.8, 3.4
  );

  // Odlesk horní (levobokové) hrany zábradlí ze světla shora zleva
  ctx.save();
  ctx.beginPath();
  korzarska_hullPath(ctx, backX + 0.8, frontX - 0.8, halfW - 0.8, sternW - 0.8, style);
  ctx.clip();
  drawHighlight(ctx, c => {
    c.rect(backX - 2, -halfW - 2, frontX - backX + 4, halfW * 0.72);
  }, rimHi);
  ctx.restore();

  // Vnitřní zapuštěná paluba
  const inset = isSteel ? 2.6 : 3.0;
  drawShape(
    ctx,
    c => korzarska_hullPath(c, backX + inset, frontX - inset - 1.2, halfW - inset, sternW - inset * 0.85, style),
    deckCol, OUTLINE, 1.5, false
  );

  // Vnitřní textura paluby (prkna nebo ocelové pláty) oříznutá na tvar paluby
  ctx.save();
  ctx.beginPath();
  korzarska_hullPath(ctx, backX + inset + 0.5, frontX - inset - 1.6, halfW - inset - 0.4, sternW - inset * 0.85 - 0.4, style);
  ctx.clip();

  // Světlo shora zleva na horní polovině paluby
  drawHighlight(ctx, c => {
    c.rect(backX, -halfW, frontX - backX, halfW * 0.92);
  }, deckHi);

  if (isSteel) {
    // Ocelové plátování a příčné sváry
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.34)';
    ctx.lineWidth = 1.2;
    for (let px = backX + 6; px < frontX - 5; px += 8) {
      ctx.beginPath();
      ctx.moveTo(px, -halfW);
      ctx.lineTo(px, halfW);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(backX, 0);
    ctx.lineTo(frontX, 0);
    ctx.stroke();
  } else {
    // Dřevěná podélná prkna paluby a příčné spoje
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.32)';
    ctx.lineWidth = 1.1;
    for (let py = -halfW + 4; py <= halfW - 4; py += 3.8) {
      ctx.beginPath();
      ctx.moveTo(backX, py);
      ctx.lineTo(frontX, py);
      ctx.stroke();
    }
    // Spoje prken (deterministické)
    seed(404);
    for (let py = -halfW + 4; py <= halfW - 4; py += 3.8) {
      const jx = backX + 8 + rand() * (frontX - backX - 18);
      ctx.beginPath();
      ctx.moveTo(jx, py);
      ctx.lineTo(jx, py + 3.8);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Zlaté nebo ocelové nýty podél obruby zábradlí
  if (isSteel || hasGoldTrim) {
    const rCol = hasGoldTrim ? '#fff59d' : '#cfd8dc';
    const xs = [backX + 5, backX * 0.45, 2, frontX - 12];
    for (const rx of xs) {
      const t = (rx - backX) / Math.max(1, frontX - backX);
      const wy = (halfW - 1.5) * (t > 0.72 ? 0.74 : 0.94);
      drawRivet(ctx, rx, -wy, 1.1, rCol);
      drawRivet(ctx, rx, wy, 1.1, rCol);
    }
  }

  ctx.restore();
}

/**
 * Nakreslí roztomilou postavu posádky (kormidelníka/kapitána) v pohledu shora
 */
function korzarska_drawCrewman(ctx, x, y, role) {
  ctx.save();
  ctx.translate(x, y);

  // Paleta podle role (základní námořník, admirál, korzár, kupec, hlídka)
  let coatCol = '#1d4ed8';
  let coatHi = '#60a5fa';
  let hatCol = '#f8fafc';
  let hatTrim = '#1e3a8a';

  if (role === 'admiral') {
    coatCol = '#1e3a8a'; coatHi = '#3b82f6'; hatCol = '#ffd740'; hatTrim = '#ffffff';
  } else if (role === 'pirate') {
    coatCol = '#7f1d1d'; coatHi = '#dc2626'; hatCol = '#1f2937'; hatTrim = '#ef4444';
  } else if (role === 'pirateLord') {
    coatCol = '#111827'; coatHi = '#374151'; hatCol = '#111827'; hatTrim = '#ffd740';
  } else if (role === 'merchant') {
    coatCol = '#047857'; coatHi = '#34d399'; hatCol = '#b45309'; hatTrim = '#fbbf24';
  } else if (role === 'emperor') {
    coatCol = '#7e22ce'; coatHi = '#c084fc'; hatCol = '#ffd740'; hatTrim = '#ef4444';
  } else if (role === 'lookout') {
    coatCol = '#0369a1'; coatHi = '#38bdf8'; hatCol = '#dc2626'; hatTrim = '#fef08a';
  }

  // Ramena a kabátek
  drawBox(ctx, -3.0, -4.6, 5.4, 9.2, 2.5, coatCol, OUTLINE, 1.4, true, coatHi);
  // Ručky vpředu
  drawDisk(ctx, 2.4, -2.9, 1.4, '#fcd34d', OUTLINE, 1.0, false);
  drawDisk(ctx, 2.4, 2.9, 1.4, '#fcd34d', OUTLINE, 1.0, false);

  // Pokrývka hlavy podle role
  if (role === 'pirate' || role === 'pirateLord') {
    // Třírohý korzárský klobouk
    drawShape(ctx, c => {
      c.moveTo(4.0, 0);
      c.lineTo(-2.6, -4.8);
      c.lineTo(-3.4, 0);
      c.lineTo(-2.6, 4.8);
      c.closePath();
    }, hatCol, OUTLINE, 1.5, true);
    drawHighlight(ctx, c => c.arc(-0.6, -1.2, 1.6, 0, TAU), '#4b5563');
    // Zlatý či rudý znak na klobouku
    drawDisk(ctx, 0.8, 0, 1.3, hatTrim, OUTLINE, 0.8, false, '#ffffff');
  } else if (role === 'emperor') {
    // Hlava s královskou korunou
    drawDisk(ctx, 0, 0, 3.3, '#fde68a', OUTLINE, 1.4, true);
    drawStar(ctx, 0, 0, 4.1, 2.3, 6, '#ffd740', OUTLINE, 1.1, 0);
    drawGem(ctx, 0, 0, 1.5, '#dc2626', '#ffffff', 6, 0);
  } else {
    // Kulatá čepice / admirálská čapka
    drawDisk(ctx, 0, 0, 3.2, hatCol, OUTLINE, 1.5, true, '#ffffff');
    drawDisk(ctx, 0.4, 0, 1.7, hatTrim, OUTLINE, 1.0, false);
  }

  ctx.restore();
}

/**
 * Nakreslí kormidelní kolo na zádi lodi
 */
function korzarska_drawHelm(ctx, x, y, col) {
  ctx.save();
  ctx.translate(x, y);
  drawBox(ctx, -1.4, -4.2, 2.8, 8.4, 1.0, col || '#8d5524', OUTLINE, 1.3, false);
  // Madla kola
  for (const hy of [-4.6, -2.1, 0, 2.1, 4.6]) {
    drawDisk(ctx, 0, hy, 0.95, '#d97706', OUTLINE, 0.8, false);
  }
  ctx.restore();
}

/**
 * Nakreslí lodní balistu (včetně tětivy, šípu, navíječe a volitelného druhého navíječe)
 */
function korzarska_drawBallista(ctx, x, y, scale, style, firing, hasSecondWinder) {
  ctx.save();
  ctx.translate(x - firing * 1.8, y);
  ctx.scale(scale, scale);

  const isSteel = style === 'steel';
  const isGold = style === 'gold';
  const bodyCol = isGold ? '#ffb300' : (isSteel ? '#607d8b' : '#8d5524');
  const bodyHi = isGold ? '#ffff8d' : (isSteel ? '#cfd8dc' : '#c68642');
  const armCol = isGold ? '#ffd740' : (isSteel ? '#90a4ae' : '#5d4037');
  const gearCol = isGold ? '#ffd740' : '#b0bec5';

  // Podstavec balisty
  drawDisk(ctx, 0, 0, 4.2, isGold ? '#b45309' : '#455a64', OUTLINE, 1.5, true);

  // Ramena luku balisty (pruží při výstřelu)
  const flex = firing * 2.4;
  drawShape(ctx, c => {
    c.moveTo(4.2, -2.0);
    c.quadraticCurveTo(2.0 - flex * 0.4, -9.0, -2.2 - flex, -10.8);
    c.lineTo(-4.0 - flex, -9.0);
    c.quadraticCurveTo(-0.4 - flex * 0.4, -7.0, 1.6, -1.6);
    c.closePath();
  }, armCol, OUTLINE, 1.5, false);

  drawShape(ctx, c => {
    c.moveTo(4.2, 2.0);
    c.quadraticCurveTo(2.0 - flex * 0.4, 9.0, -2.2 - flex, 10.8);
    c.lineTo(-4.0 - flex, 9.0);
    c.quadraticCurveTo(-0.4 - flex * 0.4, 7.0, 1.6, 1.6);
    c.closePath();
  }, armCol, OUTLINE, 1.5, false);

  // Napnutá tětiva
  const stringX = -5.6 + firing * 5.2;
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-3.0 - flex, -9.8);
  ctx.lineTo(stringX, 0);
  ctx.lineTo(-3.0 - flex, 9.8);
  ctx.stroke();

  // Hlavní kolejnice balisty
  drawBox(ctx, -7.5, -2.2, 16.5, 4.4, 1.2, bodyCol, OUTLINE, 1.5, false, bodyHi);

  // První navíječ vzadu (ozubené kolečko)
  drawGear(ctx, -6.5, -2.8, 2.9, 1.9, 6, gearCol, '#ffffff', 1.1, firing * 1.4);

  // C1 Lvl 1+: Druhý navíječ s ozubeným kolem a klikou na druhé straně balisty
  if (hasSecondWinder) {
    drawGear(ctx, -6.5, 2.8, 2.9, 1.9, 6, '#ffd740', '#ffffff', 1.1, -firing * 1.4);
    drawBox(ctx, -8.5, 2.0, 2.4, 1.6, 0.5, '#d97706', OUTLINE, 1.0, false);
  }

  // Nabitý těžký lodní šíp (mírně vysunutý při výstřelu)
  if (firing < 0.65) {
    const bx = firing * 6.0;
    drawBox(ctx, -5.2 + bx, -0.9, 13.5, 1.8, 0.6, '#a16207', OUTLINE, 1.0, false);
    drawShape(ctx, c => {
      c.moveTo(7.4 + bx, -2.4);
      c.lineTo(12.2 + bx, 0);
      c.lineTo(7.4 + bx, 2.4);
      c.closePath();
    }, isGold ? '#ffd740' : '#cfd8dc', OUTLINE, 1.2, false);
  }

  ctx.restore();
}

/**
 * Nakreslí malé kartáčové dělo na přídi (C2 Lvl 1–2 i jako vedlejší cesta)
 */
function korzarska_drawBowCannon(ctx, x, y, isHot, firing, scale) {
  ctx.save();
  ctx.translate(x - firing * 2.0, y);
  ctx.scale(scale, scale);

  // Hromádka olověných nebo žhavých kuliček vedle děla
  const ballCol = isHot ? '#ff5722' : '#546e7a';
  const ballHi = isHot ? '#ffea00' : '#cfd8dc';
  if (isHot) {
    drawHighlight(ctx, c => c.arc(-5.2, 4.6, 4.4, 0, TAU), 'rgba(255, 87, 34, 0.30)');
  }
  drawDisk(ctx, -6.2, 4.2, 1.7, ballCol, OUTLINE, 1.0, false, ballHi);
  drawDisk(ctx, -4.0, 5.1, 1.7, ballCol, OUTLINE, 1.0, false, ballHi);
  drawDisk(ctx, -4.6, 3.0, 1.6, ballCol, OUTLINE, 1.0, false, ballHi);

  // Lafeta malého děla
  drawBox(ctx, -5.5, -3.8, 8.8, 7.6, 1.6, '#6d4c41', OUTLINE, 1.5, true, '#a1887f');

  // Hlaveň kartáčového děla (rozšiřující se trychtýř)
  const gunCol = isHot ? '#b71c1c' : '#37474f';
  const gunHi = isHot ? '#ff5722' : '#78909c';
  const rimCol = isHot ? '#ffab00' : '#546e7a';

  if (isHot) {
    // Žhavá záře kolem rudého děla
    drawHighlight(ctx, c => rr(c, -4.5, -4.8, 14.5, 9.6, 4.0), 'rgba(255, 61, 0, 0.32)');
  }

  drawShape(ctx, c => {
    c.moveTo(-4.6, -2.5);
    c.lineTo(5.8, -3.3);
    c.lineTo(7.8, -4.3);
    c.lineTo(7.8, 4.3);
    c.lineTo(5.8, 3.3);
    c.lineTo(-4.6, 2.5);
    c.closePath();
  }, gunCol, OUTLINE, 1.7, true, 1.8, 2.2);

  // Odlesk horní hrany hlavně
  drawHighlight(ctx, c => {
    c.moveTo(-3.6, -1.7);
    c.lineTo(6.6, -2.8);
    c.lineTo(6.6, -0.5);
    c.lineTo(-3.6, -0.2);
    c.closePath();
  }, gunHi);

  // Obruč hlavně a rozžhavené ústí
  drawBox(ctx, 1.0, -3.2, 2.0, 6.4, 0.6, rimCol, OUTLINE, 1.1, false, isHot ? '#ffff8d' : '#b0bec5');
  drawDisk(ctx, -5.2, 0, 1.6, gunCol, OUTLINE, 1.2, false, gunHi);

  if (isHot) {
    drawHighlight(ctx, c => rr(c, 5.4, -3.4, 2.2, 6.8, 0.8), '#ffea00');
  }

  // Záblesk při výstřelu
  if (firing > 0.25) {
    drawStar(ctx, 10.5, 0, 5.8 * firing, 2.4 * firing, 6, '#ff6d00', OUTLINE, 1.1, 0.3);
    drawStar(ctx, 9.8, 0, 3.2 * firing, 1.4 * firing, 6, '#fff59d', null, 0, 0);
  }

  ctx.restore();
}

/**
 * Nakreslí velké hlavní dělo uprostřed paluby (C2 Lvl 3–5)
 */
function korzarska_drawBigCannon(ctx, x, y, isHot, firing, isGold) {
  ctx.save();
  ctx.translate(x - firing * 2.8, y);

  // Kruhová otočná lafeta s dřevěným rámem a koly
  drawDisk(ctx, -1.5, 0, 9.0, '#4e342e', OUTLINE, 1.9, true, '#8d6e63');
  drawBox(ctx, -9.5, -7.2, 16.0, 14.4, 2.6, '#6d4c41', OUTLINE, 1.7, false, '#a1887f');

  // Žhavá aura při rozžhavení
  if (isHot) {
    drawHighlight(ctx, c => rr(c, -8.5, -7.5, 29.0, 15.0, 6.0), 'rgba(255, 61, 0, 0.28)');
  }

  // Masivní dělová hlaveň
  const barrelCol = isHot ? '#991b1b' : '#263238';
  const barrelHi = isHot ? '#ff5722' : '#607d8b';
  const bandCol = isGold ? '#ffd740' : (isHot ? '#ff9100' : '#b0bec5');

  drawShape(ctx, c => {
    c.moveTo(-9.0, -4.6);
    c.lineTo(13.5, -3.6);
    c.lineTo(17.2, -5.4);
    c.lineTo(17.2, 5.4);
    c.lineTo(13.5, 3.6);
    c.lineTo(-9.0, 4.6);
    c.closePath();
  }, barrelCol, OUTLINE, 2.1, true, 2.2, 2.8);

  // Světlo shora zleva podél hlavně
  drawHighlight(ctx, c => {
    c.moveTo(-7.6, -3.3);
    c.lineTo(15.5, -3.6);
    c.lineTo(15.5, -0.6);
    c.lineTo(-7.6, -0.6);
    c.closePath();
  }, barrelHi);

  // Zesílené prstence kolem hlavně
  drawBox(ctx, -3.2, -4.9, 3.2, 9.8, 0.9, bandCol, OUTLINE, 1.4, false, '#ffff8d');
  drawBox(ctx, 6.8, -4.4, 2.8, 8.8, 0.8, bandCol, OUTLINE, 1.4, false, '#ffff8d');
  drawDisk(ctx, -10.2, 0, 2.8, bandCol, OUTLINE, 1.5, false, '#ffffff');

  // Žhavé ústí děla
  if (isHot) {
    drawHighlight(ctx, c => rr(c, 13.8, -4.0, 3.0, 8.0, 1.0), '#ffea00');
  }

  // Záblesk výstřelu
  if (firing > 0.2) {
    drawStar(ctx, 21.0, 0, 8.5 * firing, 3.8 * firing, 7, '#ff6d00', OUTLINE, 1.3, 0.2);
    drawStar(ctx, 19.6, 0, 4.8 * firing, 2.2 * firing, 7, '#fff9c4', null, 0, 0);
  }

  ctx.restore();
}

/**
 * Nakreslí těžkou pirátskou harpunu na přídi (C2 Lvl 4–5)
 */
function korzarska_drawHarpoon(ctx, x, y, isLord, firing) {
  ctx.save();
  ctx.translate(x, y);

  const metalCol = isLord ? '#ffd740' : '#90a4ae';
  const metalHi = isLord ? '#ffffff' : '#eceff1';
  const frameCol = isLord ? '#b45309' : '#37474f';

  // Naviják s namotaným lanem za harpunou
  drawBox(ctx, -6.5, -5.2, 6.2, 10.4, 1.8, frameCol, OUTLINE, 1.6, true, isLord ? '#fbbf24' : '#607d8b');
  drawBox(ctx, -5.0, -3.6, 3.2, 7.2, 0.8, '#d4a373', OUTLINE, 1.1, false, '#faedcd');

  // Samotný odpalovaný hrot harpuny se zpětnými ostny
  const shootOff = firing * 4.5;
  drawBox(ctx, -2.5 + shootOff, -1.5, 13.0, 3.0, 0.8, '#455a64', OUTLINE, 1.4, false, '#cfd8dc');

  // Hrot harpuny se dvěma ostrými zpětnými háky
  drawShape(ctx, c => {
    c.moveTo(16.8 + shootOff, 0);
    c.lineTo(7.4 + shootOff, -5.8);
    c.lineTo(9.8 + shootOff, -1.8);
    c.lineTo(5.8 + shootOff, -3.4);
    c.lineTo(7.2 + shootOff, 0);
    c.lineTo(5.8 + shootOff, 3.4);
    c.lineTo(9.8 + shootOff, 1.8);
    c.lineTo(7.4 + shootOff, 5.8);
    c.closePath();
  }, metalCol, OUTLINE, 1.7, true, 1.6, 2.0);

  // Odlesk horního ostří harpuny
  drawHighlight(ctx, c => {
    c.moveTo(15.2 + shootOff, 0);
    c.lineTo(8.8 + shootOff, -4.2);
    c.lineTo(10.4 + shootOff, -0.5);
    c.closePath();
  }, metalHi);

  // Drahokam na hrotu u Pána korzárů (C2 L5)
  if (isLord) {
    drawGem(ctx, 9.6 + shootOff, 0, 1.8, '#dc2626', '#ffffff', 6, 0);
  }

  ctx.restore();
}

/**
 * Nakreslí vydutou plachtu viděnou shora s ráhnem a znakem (lebka nebo královský erb)
 */
function korzarska_drawSail(ctx, x, y, halfSpan, bulge, style) {
  ctx.save();
  ctx.translate(x, y);

  const isPirate = style === 'pirate' || style === 'pirateLord';
  const isLord = style === 'pirateLord';
  const isEmpire = style === 'empire';

  let sailCol = '#fbbf24';
  let sailHi = '#fef08a';
  let borderCol = '#b45309';

  if (isPirate) {
    sailCol = '#18181b';
    sailHi = '#3f3f46';
    borderCol = isLord ? '#ffd740' : '#dc2626';
  } else if (isEmpire) {
    sailCol = '#7e22ce';
    sailHi = '#a855f7';
    borderCol = '#ffd740';
  }

  // Příčné ráhno pod plachtou
  drawBox(ctx, -2.2, -halfSpan - 2.0, 4.4, (halfSpan + 2.0) * 2, 1.8, isLord || isEmpire ? '#b45309' : '#5d4037', OUTLINE, 1.6, true);

  // Vydutá plachta natažená větrem směrem k +X
  drawShape(ctx, c => {
    c.moveTo(0, -halfSpan);
    c.quadraticCurveTo(bulge * 1.15, -halfSpan * 0.5, bulge, 0);
    c.quadraticCurveTo(bulge * 1.15, halfSpan * 0.5, 0, halfSpan);
    c.quadraticCurveTo(bulge * 0.32, 0, 0, -halfSpan);
    c.closePath();
  }, sailCol, OUTLINE, 2.0, true, 3.0, 3.6);

  // Odlesk horního vypouklého dílu plachty
  drawHighlight(ctx, c => {
    c.moveTo(1.2, -halfSpan + 2.2);
    c.quadraticCurveTo(bulge * 0.96, -halfSpan * 0.45, bulge * 0.86, -1.0);
    c.quadraticCurveTo(bulge * 0.42, -halfSpan * 0.3, 1.2, -halfSpan + 2.2);
    c.closePath();
  }, sailHi);

  // Ozdobný okrajový lem na plachtě
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = isLord || isEmpire ? 2.1 : 1.5;
  ctx.beginPath();
  ctx.moveTo(1.5, -halfSpan + 1.8);
  ctx.quadraticCurveTo(bulge * 1.0, 0, 1.5, halfSpan - 1.8);
  ctx.stroke();

  // Znak uprostřed plachty
  const cx = bulge * 0.58;
  if (isPirate) {
    // Zkřížené hnáty pod lebkou
    const boneCol = isLord ? '#ffd740' : '#f1f5f9';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 4.0, -5.2); ctx.lineTo(cx + 4.0, 5.2);
    ctx.moveTo(cx - 4.0, 5.2); ctx.lineTo(cx + 4.0, -5.2);
    ctx.stroke();
    ctx.strokeStyle = boneCol;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Kreslená lebka (bílá u Korzárů, zářivě zlatá u Pána korzárů)
    const skullCol = isLord ? '#ffd740' : '#f8fafc';
    const skullHi = isLord ? '#ffff8d' : '#ffffff';
    drawDisk(ctx, cx + 0.5, 0, isLord ? 4.4 : 3.7, skullCol, OUTLINE, 1.4, false, skullHi);
    // Čelist lebky
    drawBox(ctx, cx - 3.6, -2.0, 3.0, 4.0, 0.8, skullCol, OUTLINE, 1.2, false);
    // Oční důlky (u Pána korzárů rudě zářící)
    const eyeCol = isLord ? '#ef4444' : '#111111';
    drawDisk(ctx, cx + 1.4, -1.5, isLord ? 1.15 : 1.0, eyeCol, null, 0, false);
    drawDisk(ctx, cx + 1.4, 1.5, isLord ? 1.15 : 1.0, eyeCol, null, 0, false);
    if (isLord) {
      // Zlatá korunka nad lebkou a červený lesk v očích
      drawHighlight(ctx, c => c.arc(cx + 1.1, -1.7, 0.45, 0, TAU), '#ffffff');
      drawHighlight(ctx, c => c.arc(cx + 1.1, 1.3, 0.45, 0, TAU), '#ffffff');
      drawStar(ctx, cx + 5.2, 0, 2.7, 1.3, 5, '#ffd740', OUTLINE, 0.9, 0);
    }
  } else if (isEmpire) {
    // Královský znak: zlatá koruna a rubín na purpurové plachtě
    drawStar(ctx, cx + 0.5, 0, 5.2, 2.7, 6, '#ffd740', OUTLINE, 1.3, 0);
    drawGem(ctx, cx + 0.5, 0, 2.1, '#ef4444', '#ffffff', 6, 0);
  } else {
    // Zlatá kupecká plachta (C3 L4) se zlatým emblémem mince a safíru
    drawDisk(ctx, cx + 0.2, 0, 3.6, '#f59e0b', OUTLINE, 1.3, false, '#fef08a');
    drawGem(ctx, cx + 0.2, 0, 1.7, '#2563eb', '#ffffff', 4, 0);
  }

  ctx.restore();
}

/**
 * Nakreslí stěžeň (C3 Lvl 1+) a strážní koš s hlídkou a dalekohledem (C3 Lvl 2+)
 */
function korzarska_drawMast(ctx, x, y, tall, hasNest, style) {
  ctx.save();
  ctx.translate(x, y);

  const isPirate = style === 'pirate' || style === 'pirateLord';
  const isGold = style === 'gold' || style === 'empire';
  const isSteel = style === 'steel';

  const poleCol = isGold ? '#d97706' : (isSteel ? '#607d8b' : '#78350f');
  const poleHi = isGold ? '#fde68a' : (isSteel ? '#cfd8dc' : '#b45309');

  // Dlouhý vržený stín doprava dolů naznačující výšku stěžně
  const shLen = tall ? 13.5 : 7.5;
  ctx.strokeStyle = SHADOW_COL;
  ctx.lineWidth = hasNest ? 4.8 : 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(shLen * 0.72, shLen * 0.82);
  ctx.stroke();

  // Kotvicí lana (vanty) od paty stěžně k bokům
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.65)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-4.5, -8.5);
  ctx.moveTo(0, 0); ctx.lineTo(-4.5, 8.5);
  ctx.stroke();

  // Perspektivní posun vrcholku vysokého stěžně nahoru-doleva
  const topX = tall ? -2.2 : 0;
  const topY = tall ? -2.2 : 0;

  // Tělo stěžně (kónický kmen od paty k vrcholku)
  if (tall) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(topX, topY);
    ctx.stroke();

    ctx.strokeStyle = poleCol;
    ctx.lineWidth = 3.6;
    ctx.stroke();
  }

  // Příčné horní ráhno / vlajková tyč
  const flagCol = isPirate ? '#dc2626' : (isGold ? '#ffd740' : '#2563eb');
  const flagHi = isPirate ? '#fca5a5' : (isGold ? '#ffff8d' : '#93c5fd');

  // Vlající praporek z vrcholku stěžně dozadu k -X
  drawShape(ctx, c => {
    c.moveTo(topX, topY - 1.4);
    c.quadraticCurveTo(topX - 5.5, topY - 3.6, topX - 11.5, topY - 1.5);
    c.lineTo(topX - 8.8, topY);
    c.lineTo(topX - 11.5, topY + 2.2);
    c.quadraticCurveTo(topX - 5.5, topY + 0.6, topX, topY + 1.4);
    c.closePath();
  }, flagCol, OUTLINE, 1.3, true, 2.0, 2.6);
  drawHighlight(ctx, c => {
    c.moveTo(topX - 1.0, topY - 0.8);
    c.lineTo(topX - 8.0, topY - 1.2);
    c.lineTo(topX - 6.5, topY - 0.1);
    c.closePath();
  }, flagHi);

  if (hasNest) {
    // C3 Lvl 2+: Strážní koš na vrcholku stěžně s malou hlídkou a dalekohledem
    const nestRim = isGold ? '#ffb300' : (isSteel ? '#546e7a' : '#8d5524');
    const nestInner = isGold ? '#78350f' : (isSteel ? '#263238' : '#4e342e');
    drawDisk(ctx, topX, topY, 6.4, nestRim, OUTLINE, 1.8, true, isGold ? '#ffff8d' : '#c68642');
    drawDisk(ctx, topX, topY, 4.4, nestInner, OUTLINE, 1.1, false);

    // Malá hlídka v koši s mosazným dalekohledem mířícím doprava (+X)
    drawBox(ctx, topX + 1.4, topY - 1.2, 5.4, 2.4, 0.8, '#f59e0b', OUTLINE, 1.1, false, '#fef08a');
    drawDisk(ctx, topX + 6.8, topY, 1.0, '#bae6fd', OUTLINE, 0.9, false, '#ffffff');
    // Hlava hlídky s čepičkou / šátkem
    const hatCol = isPirate ? '#dc2626' : (isGold ? '#7e22ce' : '#1d4ed8');
    drawDisk(ctx, topX - 0.4, topY, 2.7, hatCol, OUTLINE, 1.3, false, '#ffffff');
    drawDisk(ctx, topX - 0.6, topY - 0.5, 1.1, '#fde68a', null, 0, false);
  } else {
    // Vrcholová hlavice stěžně bez koše
    drawDisk(ctx, topX, topY, tall ? 3.5 : 2.8, poleCol, OUTLINE, 1.6, true, poleHi);
    drawDisk(ctx, topX, topY, 1.5, isGold ? '#ffff8d' : '#fbbf24', OUTLINE, 1.0, false);
  }

  ctx.restore();
}

/**
 * Nakreslí obchodní náklad pro Cestu 3 (bedny a sudy L3, truhly L4, zlatý náklad a koruna L5)
 */
function korzarska_drawCargo(ctx, level) {
  ctx.save();

  if (level === 3) {
    // C3 Lvl 3: Bedny a sudy s obchodním zbožím po obou stranách paluby
    for (const sd of [-1, 1]) {
      // Dřevěná bedna s křížovým ztužením
      const bx = -13.5;
      const by = sd * 6.5 - 3.4;
      drawBox(ctx, bx, by, 7.6, 6.8, 1.2, '#b45309', OUTLINE, 1.5, true, '#f59e0b');
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx + 1.2, by + 1.2); ctx.lineTo(bx + 6.4, by + 5.6);
      ctx.moveTo(bx + 6.4, by + 1.2); ctx.lineTo(bx + 1.2, by + 5.6);
      ctx.stroke();

      // Dřevěný sud s kovovou obručí vedle bedny
      drawDisk(ctx, -2.5, sd * 8.2, 3.5, '#8d5524', OUTLINE, 1.5, true, '#c68642');
      drawDisk(ctx, -2.5, sd * 8.2, 2.3, '#a16207', OUTLINE, 0.9, false);
      drawDisk(ctx, 4.5, sd * 7.8, 3.0, '#78350f', OUTLINE, 1.4, true, '#b45309');
    }
    // Pytle s kořením na zádi
    drawDisk(ctx, -18.5, -3.2, 2.9, '#e7e5e4', OUTLINE, 1.3, false, '#ffffff');
    drawDisk(ctx, -18.2, 3.2, 2.9, '#d6d3d1', OUTLINE, 1.3, false, '#f5f5f4');
  } else if (level === 4) {
    // C3 Lvl 4: Okované pokladnice (truhly) přetékající zlatými mincemi
    for (const sd of [-1, 1]) {
      const ty = sd * 7.6 - 3.2;
      // Truhla
      drawBox(ctx, -16.5, ty, 9.2, 6.4, 1.6, '#78350f', OUTLINE, 1.6, true, '#b45309');
      // Zlaté kování truhly
      drawBox(ctx, -14.8, ty - 0.2, 1.6, 6.8, 0.4, '#ffd740', OUTLINE, 1.0, false);
      drawBox(ctx, -10.4, ty - 0.2, 1.6, 6.8, 0.4, '#ffd740', OUTLINE, 1.0, false);
      // Hromádka zlatých mincí a drahokamů vykukujících vedle truhly
      drawDisk(ctx, -5.2, sd * 8.4, 2.5, '#ffd740', OUTLINE, 1.1, false, '#ffff8d');
      drawGem(ctx, -4.4, sd * 7.4, 1.5, sd < 0 ? '#2563eb' : '#10b981', '#ffffff', 6, 0);
    }
  } else if (level >= 5) {
    // C3 Lvl 5: Přepychová obchodní říše — hromady zlatých pokladů, krystalů a královská koruna
    for (const sd of [-1, 1]) {
      // Otevřené zlaté pokladnice podél boků
      drawBox(ctx, -18.0, sd * 8.6 - 3.4, 10.2, 6.8, 1.8, '#ffb300', OUTLINE, 1.6, true, '#ffff8d');
      drawBox(ctx, -16.8, sd * 8.6 - 2.2, 7.8, 4.4, 1.0, '#ffd740', OUTLINE, 1.0, false);
      // Zářící drahokamy uvnitř nákladu
      drawGem(ctx, -14.6, sd * 8.6, 1.9, '#dc2626', '#ffffff', 6, 0);
      drawGem(ctx, -11.0, sd * 8.6, 1.9, '#2563eb', '#ffffff', 6, 0);
      // Zlaté cihly vpředu po bocích
      drawBox(ctx, -5.8, sd * 9.5 - 2.0, 5.4, 4.0, 0.9, '#ffd740', OUTLINE, 1.2, false, '#ffffff');
    }

    // Přepychová purpurová záďová královská nástavba s velkou ZLATOU KORUNOU
    drawBox(ctx, -26.8, -8.5, 10.5, 17.0, 3.2, '#6b21a8', OUTLINE, 1.8, true, '#a855f7');
    drawBox(ctx, -25.4, -7.0, 7.7, 14.0, 2.2, '#ffb300', OUTLINE, 1.4, false, '#ffff8d');
    // Velká královská koruna shora na střeše nástavby
    drawDisk(ctx, -21.5, 0, 5.6, '#7e22ce', OUTLINE, 1.5, true);
    drawStar(ctx, -21.5, 0, 6.8, 4.0, 8, '#ffd740', OUTLINE, 1.5, PI / 8);
    drawDisk(ctx, -21.5, 0, 3.2, '#9333ea', OUTLINE, 1.2, false, '#c084fc');
    drawGem(ctx, -21.5, 0, 2.1, '#ef4444', '#ffffff', 6, 0);
  }

  ctx.restore();
}

/**
 * Nakreslí kroužícího sokola (C1 Lvl 4 Sokolí paluba a C1 Lvl 5 Vlajková loď)
 */
function korzarska_drawFalcon(ctx, x, y, rot, scale, isGolden) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  const wingCol = isGolden ? '#f59e0b' : '#78350f';
  const wingHi = isGolden ? '#fef08a' : '#d97706';
  const bodyCol = isGolden ? '#fffbeb' : '#fef3c7';
  const beakCol = '#facc15';

  // Měkký stín sokola pod ním na hladině (mírně odsazený pro pocit letu ve výšce)
  ctx.save();
  ctx.translate(3.0, 3.6);
  ctx.beginPath();
  ctx.moveTo(4.5, 0);
  ctx.quadraticCurveTo(1.5, -7.5, -3.5, -8.5);
  ctx.quadraticCurveTo(-1.0, -3.0, -5.0, 0);
  ctx.quadraticCurveTo(-1.0, 3.0, -3.5, 8.5);
  ctx.quadraticCurveTo(1.5, 7.5, 4.5, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10, 15, 8, 0.22)';
  ctx.fill();
  ctx.restore();

  // Ocasní pera
  drawShape(ctx, c => {
    c.moveTo(-2.5, -1.6);
    c.lineTo(-7.2, -2.8);
    c.lineTo(-6.2, 0);
    c.lineTo(-7.2, 2.8);
    c.lineTo(-2.5, 1.6);
    c.closePath();
  }, wingCol, OUTLINE, 1.2, false);

  // Roztažená křídla sokola
  drawShape(ctx, c => {
    c.moveTo(3.2, -1.0);
    c.quadraticCurveTo(1.8, -7.6, -2.6, -9.2);
    c.lineTo(-3.8, -6.5);
    c.lineTo(-2.2, -2.4);
    c.lineTo(-2.2, 2.4);
    c.lineTo(-3.8, 6.5);
    c.lineTo(-2.6, 9.2);
    c.quadraticCurveTo(1.8, 7.6, 3.2, 1.0);
    c.closePath();
  }, wingCol, OUTLINE, 1.4, false);

  // Světlé letky a odlesk na křídlech
  drawHighlight(ctx, c => {
    c.moveTo(2.0, -1.4);
    c.quadraticCurveTo(1.0, -5.6, -1.8, -7.0);
    c.lineTo(-1.4, -2.0);
    c.closePath();
  }, wingHi);

  // Tělo, hlavička a zobáček sokola
  drawShape(ctx, c => c.ellipse(0.4, 0, 4.0, 2.1, 0, 0, TAU), bodyCol, OUTLINE, 1.3, false);
  drawShape(ctx, c => {
    c.moveTo(3.8, -1.2);
    c.lineTo(6.4, 0);
    c.lineTo(3.8, 1.2);
    c.closePath();
  }, beakCol, OUTLINE, 1.1, false);
  drawDisk(ctx, 2.6, -0.7, 0.55, '#111111', null, 0, false);
  drawDisk(ctx, 2.6, 0.7, 0.55, '#111111', null, 0, false);

  ctx.restore();
}

/**
 * Nakreslí boční zlatý ponton spojený můstky s Vlajkovou lodí (C1 Lvl 5)
 */
function korzarska_drawPontoon(ctx, ySign, firing) {
  ctx.save();
  const py = ySign * 21.0;

  // Dva pevné zlaté spojovací můstky mezi hlavním trupem a pontonem
  for (const mx of [-8.5, 6.5]) {
    const bridgeY = ySign < 0 ? py + 2.2 : 11.2;
    drawBox(ctx, mx - 2.4, bridgeY, 4.8, 7.6, 1.0, '#d97706', OUTLINE, 1.6, true, '#fde68a');
    drawRivet(ctx, mx, bridgeY + 3.8, 1.1, '#ffffff');
  }

  // Štíhlý zlatý trup pontonu
  drawShape(ctx, c => {
    c.moveTo(-15.5, py - 2.8);
    c.lineTo(10.5, py - 3.6);
    c.lineTo(18.5, py);
    c.lineTo(10.5, py + 3.6);
    c.lineTo(-15.5, py + 2.8);
    c.quadraticCurveTo(-18.0, py, -15.5, py - 2.8);
    c.closePath();
  }, '#ffb300', OUTLINE, 1.9, true, 2.2, 2.8);

  // Odlesk horní plochy pontonu a královský modrý středový pás
  drawHighlight(ctx, c => {
    c.moveTo(-14.0, py - 2.0);
    c.lineTo(11.0, py - 2.4);
    c.lineTo(15.2, py - 0.3);
    c.lineTo(-14.0, py - 0.2);
    c.closePath();
  }, '#ffff8d');

  drawBox(ctx, -11.5, py - 1.4, 21.0, 2.8, 0.9, '#1d4ed8', OUTLINE, 1.1, false, '#60a5fa');

  // Malá pomocná zlatá věžička/balista na pontonu
  const recoil = firing * 1.4;
  drawDisk(ctx, 1.0 - recoil, py, 3.2, '#ffd740', OUTLINE, 1.4, false, '#ffffff');
  drawBox(ctx, 2.5 - recoil, py - 1.1, 6.2, 2.2, 0.6, '#fef08a', OUTLINE, 1.1, false);
  drawGem(ctx, 1.0 - recoil, py, 1.3, '#38bdf8', '#ffffff', 6, 0);

  ctx.restore();
}

// ============================================================================
// HLAVNÍ DEFINICE VĚŽE: KORZÁRSKÁ LOĎ (korzarska_lod, poloměr 23 px)
// ============================================================================

TDS.drawers.korzarska_lod = {
  /**
   * Neotáčivý podstavec na hladině vody (podvodní stín, pěnové vlnky a kotevní bóje)
   */
  base: function (ctx, up) {
    ctx.save();
    const mp = getMainPath(up);
    const { u1, u2 } = mp;

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // 1. Měkký podvodní stín a případná magická/královská aura hladiny
    const waterRad = (isC1L5 || isC2L5 || isC3L5) ? 34.0 : (mp.level >= 4 ? 30.5 : 25.5);
    let underCol = 'rgba(7, 36, 62, 0.24)';
    if (isC2L4 || isC2L5) underCol = 'rgba(30, 12, 24, 0.32)';
    if (isC1L5) {
      drawHighlight(ctx, c => c.arc(0, 0, 39.0, 0, TAU), 'rgba(255, 215, 64, 0.18)');
    } else if (isC2L5) {
      drawHighlight(ctx, c => c.arc(0, 0, 39.0, 0, TAU), 'rgba(220, 38, 38, 0.18)');
    } else if (isC3L5) {
      drawHighlight(ctx, c => c.arc(0, 0, 39.0, 0, TAU), 'rgba(251, 191, 36, 0.22)');
    }

    drawHighlight(ctx, c => c.arc(1.5, 2.0, waterRad, 0, TAU), underCol);

    // 2. Stylizované kruhové vlnky a bílá pěna na hladině kolem lodi
    const foamMain = (isC2L5) ? 'rgba(254, 202, 202, 0.65)' : 'rgba(224, 242, 254, 0.72)';
    const foamSoft = (isC1L5 || isC3L5) ? 'rgba(254, 240, 138, 0.48)' : 'rgba(125, 211, 252, 0.42)';

    korzarska_drawWaveArc(ctx, waterRad - 2.0, -2.6, -1.3, foamMain, 2.2);
    korzarska_drawWaveArc(ctx, waterRad - 1.2, -0.4, 0.9, foamSoft, 2.0);
    korzarska_drawWaveArc(ctx, waterRad - 2.2, 1.5, 2.8, foamMain, 2.2);

    korzarska_drawWaveArc(ctx, waterRad + 3.4, -1.9, -0.8, foamSoft, 1.6);
    korzarska_drawWaveArc(ctx, waterRad + 3.8, 0.6, 1.8, foamSoft, 1.6);
    korzarska_drawWaveArc(ctx, waterRad + 3.2, 2.4, 3.4, foamMain, 1.5);

    // 3. Charakteristické plovoucí bóje / vodní detaily podle cesty
    if (isC1L5) {
      // Čtyři královské zlaté navigační bóje kolem Vlajkové lodi
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        korzarska_drawBuoy(ctx, Math.cos(a) * 35.5, Math.sin(a) * 35.5, 3.2, '#ffb300', '#ffff8d', '#38bdf8');
      }
    } else if (isC1L4) {
      // Navigační světelné bóje u Sokolí paluby
      korzarska_drawBuoy(ctx, -26.0, -22.0, 2.8, '#455a64', '#b0bec5', '#38bdf8');
      korzarska_drawBuoy(ctx, 25.0, 22.0, 2.8, '#455a64', '#b0bec5', '#38bdf8');
    } else if (isC1L3) {
      // Ocelová kotevní bóje torpédoborce
      korzarska_drawBuoy(ctx, -23.0, 21.0, 2.7, '#546e7a', '#cfd8dc', null);
    } else if (isC2L5) {
      // Pirátské temné bóje s rudými drahokamy a pěnovým vírem
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + 0.35;
        korzarska_drawWaveArc(ctx, 31.0, a, a + 0.85, 'rgba(248, 113, 113, 0.45)', 1.8);
      }
      korzarska_drawBuoy(ctx, -27.5, -21.5, 3.2, '#1f2937', '#6b7280', '#ef4444');
      korzarska_drawBuoy(ctx, 26.5, 22.5, 3.2, '#1f2937', '#6b7280', '#ffd740');
    } else if (isC2L4) {
      // Korzárská černo-červená bóje
      korzarska_drawBuoy(ctx, -24.5, -20.5, 2.9, '#27272a', '#71717a', '#dc2626');
    } else if (isC2L3) {
      // Železná dělová bóje
      korzarska_drawBuoy(ctx, -23.5, 20.5, 2.8, '#37474f', '#90a4ae', '#ff6d00');
    } else if (isC3L5) {
      // Přepychové zlaté královské bóje Obchodní říše s rubíny a safíry
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        const gem = i % 2 === 0 ? '#ef4444' : '#2563eb';
        korzarska_drawBuoy(ctx, Math.cos(a) * 35.0, Math.sin(a) * 35.0, 3.3, '#ffd740', '#ffffff', gem);
      }
    } else if (isC3L4) {
      // Zlaté obchodní bóje
      korzarska_drawBuoy(ctx, -25.0, -21.0, 2.9, '#f59e0b', '#fef08a', '#2563eb');
      korzarska_drawBuoy(ctx, 24.0, 20.0, 2.9, '#f59e0b', '#fef08a', '#10b981');
    } else if (isC3L3) {
      // Plovoucí kupecký sud na hladině vedle lodi
      korzarska_drawBuoy(ctx, -23.0, -19.5, 2.9, '#a16207', '#f59e0b', null);
    } else {
      // Základní úroveň + drobné doplňky cest 1–2 na vodní hladině
      if (u2 >= 1) {
        korzarska_drawBuoy(ctx, -22.5, -18.5, 2.5, '#d97706', '#fde68a', null);
      }
      if (u1 >= 1) {
        korzarska_drawBuoy(ctx, 21.5, 19.0, 2.4, u1 >= 2 ? '#b91c1c' : '#455a64', u1 >= 2 ? '#fb923c' : '#90a4ae', null);
      }
    }

    ctx.restore();
  },

  /**
   * Celá otáčivá loď (příď míří doprava k +X, záď k -X)
   */
  turret: function (ctx, up, s) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;
    const state = s || {};
    const firing = state.firing || 0;
    const buffed = Boolean(state.buffed);

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // Aura posílení (buffed)
    if (buffed) {
      drawHighlight(ctx, c => c.arc(0, 0, 26.5, 0, TAU), 'rgba(244, 114, 182, 0.22)');
    }

    // Zpětný ráz celé lodě při výstřelu
    ctx.translate(-firing * 1.9, 0);

    // ========================================================================
    // CESTA 1, ÚROVEŇ 5: VLAJKOVÁ LOĎ (Zlatá vlajková loď s pontony kolem)
    // ========================================================================
    if (isC1L5) {
      // Boční zlaté pontony spojené můstky s hlavním trupem
      korzarska_drawPontoon(ctx, -1, firing);
      korzarska_drawPontoon(ctx, 1, firing);

      // Hlavní zlatý královský trup
      korzarska_drawHull(ctx, {
        backX: -29, frontX: 33, halfW: 13.5, sternW: 10.5, style: 'classic',
        rimCol: '#ffb300', rimHi: '#ffff8d', deckCol: '#1e3a8a', deckHi: '#2563eb',
        isSteel: true, hasSpikes: false, hasGoldTrim: true, bowspritLen: 7.5, bowspritCol: '#ffd740'
      });

      // Zlatý středový královský pás a runový krystal na palubě
      drawBox(ctx, -20, -4.0, 42, 8.0, 2.2, '#f59e0b', OUTLINE, 1.4, false, '#fef08a');
      drawGem(ctx, 20.5, 0, 3.0, '#38bdf8', '#ffffff', 6, 0);

      // Dvě královské zlaté balisty (C1 L2+) s dvojitými navíječi
      korzarska_drawBallista(ctx, 4.0, -7.2, 0.78, 'gold', firing, true);
      korzarska_drawBallista(ctx, 4.0, 7.2, 0.78, 'gold', firing, true);

      // Vedlejší cesta C2: kartáčové / rozžhavené dělo na přídi
      if (u1 >= 1) {
        korzarska_drawBowCannon(ctx, 23.5, 0, u1 >= 2, firing, 0.78);
      }

      // Královská zadní paluba, kormidlo a admirál
      drawBox(ctx, -26.5, -8.2, 9.5, 16.4, 2.6, '#d97706', OUTLINE, 1.6, true, '#fde68a');
      korzarska_drawHelm(ctx, -16.5, 0, '#ffd740');
      korzarska_drawCrewman(ctx, -21.8, 0, 'admiral');

      // Vedlejší cesta C3: zlatý stěžeň / strážní koš
      if (u2 >= 1) {
        korzarska_drawMast(ctx, -9.5, 0, true, u2 >= 2, 'gold');
      }
      // Kroužící sokoly kreslí hra (flock v td-xtowers-4.js)

      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 1, ÚROVEŇ 4: SOKOLÍ PALUBA (Dlouhá plochá paluba, kolem krouží sokoli)
    // ========================================================================
    if (isC1L4) {
      korzarska_drawHull(ctx, {
        backX: -29, frontX: 31, halfW: 14.0, sternW: 12.2, style: 'carrier',
        rimCol: '#455a64', rimHi: '#b0bec5', deckCol: '#607d8b', deckHi: '#90a4ae',
        isSteel: true, hasSpikes: false, hasGoldTrim: false, bowspritLen: 4.5, bowspritCol: '#cfd8dc'
      });

      // Vzletová dráha pro sokoly na ploché palubě (bílo-zlaté vodicí pruhy)
      drawBox(ctx, -24.5, -4.5, 48.0, 9.0, 1.4, '#37474f', OUTLINE, 1.3, false, '#546e7a');
      for (let rx = -21; rx <= 18; rx += 8) {
        drawBox(ctx, rx, -1.0, 4.6, 2.0, 0.5, '#fef08a', null, 0, false);
      }
      // Zlatá sokolí runa u vzletové špičky
      drawStar(ctx, 23.0, 0, 3.4, 1.6, 4, '#ffd740', OUTLINE, 1.0, 0);

      // Velitelský můstek („ostrov“) na levoboku paluby, aby nepřekážel letové dráze
      drawBox(ctx, -12.0, -13.5, 13.5, 6.8, 2.0, '#455a64', OUTLINE, 1.7, true, '#cfd8dc');
      korzarska_drawCrewman(ctx, -6.0, -10.2, 'admiral');

      // Dvě ocelové lodní balisty po stranách paluby (C1 L2+)
      korzarska_drawBallista(ctx, 9.0, -8.5, 0.68, 'steel', firing, true);
      korzarska_drawBallista(ctx, 9.0, 8.5, 0.68, 'steel', firing, true);

      // Sokol připravený ke startu přímo na ranveji
      korzarska_drawFalcon(ctx, -10.0, 1.5, 0, 0.72, false);

      // Vedlejší cesta C2: kartáčové / rozžhavené dělo na přídi
      if (u1 >= 1) {
        korzarska_drawBowCannon(ctx, 22.0, 7.6, u1 >= 2, firing, 0.72);
      }

      // Vedlejší cesta C3: stěžeň / strážní koš na velitelském ostrově
      if (u2 >= 1) {
        korzarska_drawMast(ctx, -2.0, -10.2, true, u2 >= 2, 'steel');
      }
      // Kroužící sokoly kreslí hra (flock v td-xtowers-4.js)

      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 1, ÚROVEŇ 3: TORPÉDOBOREC (Štíhlá ocelová loď)
    // ========================================================================
    if (isC1L3) {
      korzarska_drawHull(ctx, {
        backX: -28, frontX: 32, halfW: 10.6, sternW: 7.4, style: 'destroyer',
        rimCol: '#37474f', rimHi: '#b0bec5', deckCol: '#546e7a', deckHi: '#90a4ae',
        isSteel: true, hasSpikes: false, hasGoldTrim: false, bowspritLen: 5.5, bowspritCol: '#cfd8dc'
      });

      // Ocelová pancéřovaná kormidelna vzadu a válečný modrý pruh na přídi
      drawBox(ctx, -21.5, -5.6, 9.0, 11.2, 2.2, '#263238', OUTLINE, 1.6, true, '#607d8b');
      korzarska_drawCrewman(ctx, -17.0, 0, 'admiral');
      drawBox(ctx, 13.0, -2.6, 10.0, 5.2, 1.0, '#1d4ed8', OUTLINE, 1.2, false, '#60a5fa');

      // Dvě rychlopalné ocelové balisty za sebou / vedle sebe (C1 L2+)
      korzarska_drawBallista(ctx, 2.5, -5.2, 0.72, 'steel', firing, true);
      korzarska_drawBallista(ctx, 2.5, 5.2, 0.72, 'steel', firing, true);

      // Vedlejší cesta C2: malé kartáčové / rozžhavené dělo na ostré přídi
      if (u1 >= 1) {
        korzarska_drawBowCannon(ctx, 19.5, 0, u1 >= 2, firing, 0.72);
      }

      // Vedlejší cesta C3: ocelový stěžeň / strážní koš
      if (u2 >= 1) {
        korzarska_drawMast(ctx, -9.0, 0, true, u2 >= 2, 'steel');
      }

      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 2, ÚROVEŇ 5: PÁN KORZÁRŮ (Obří pirátská loď se zlatou lebkou)
    // ========================================================================
    if (isC2L5) {
      korzarska_drawHull(ctx, {
        backX: -30, frontX: 31, halfW: 16.5, sternW: 12.8, style: 'classic',
        rimCol: '#18181b', rimHi: '#52525b', deckCol: '#3f1d1d', deckHi: '#5c2b2b',
        isSteel: false, hasSpikes: true, hasGoldTrim: true, bowspritLen: 0, bowspritCol: '#ffd740'
      });

      // Zlaté záďové lucerny a kapitánská nástavba se dvěma bočními děly
      drawBox(ctx, -28.0, -10.5, 11.2, 21.0, 2.8, '#27272a', OUTLINE, 1.8, true, '#52525b');
      drawBox(ctx, -26.8, -9.0, 8.8, 18.0, 2.0, '#7f1d1d', OUTLINE, 1.3, false, '#b91c1c');
      drawDisk(ctx, -28.8, -7.8, 2.1, '#ffd740', OUTLINE, 1.1, false, '#ffffff');
      drawDisk(ctx, -28.8, 7.8, 2.1, '#ffd740', OUTLINE, 1.1, false, '#ffffff');

      // Kormidlo a Pán korzárů na zádi
      korzarska_drawHelm(ctx, -16.5, 0, '#ffd740');
      korzarska_drawCrewman(ctx, -22.2, 0, 'pirateLord');

      // Masivní zlatě okované hlavní dělo (rozžhavené) + zlatá harpuna na přídi
      korzarska_drawBigCannon(ctx, 2.5, 0, true, firing, true);
      korzarska_drawHarpoon(ctx, 23.0, 0, true, firing);

      // Vedlejší cesta C1: boční navíječ (u0 >= 1) a dvě boční balisty (u0 >= 2)
      if (u0 >= 2) {
        korzarska_drawBallista(ctx, -6.0, -13.5, 0.58, 'gold', firing, true);
        korzarska_drawBallista(ctx, -6.0, 13.5, 0.58, 'gold', firing, true);
      } else if (u0 >= 1) {
        drawGear(ctx, -12.5, -10.5, 3.2, 2.1, 6, '#ffd740', '#ffffff', 1.2, firing * 1.6);
        drawGear(ctx, -12.5, 10.5, 3.2, 2.1, 6, '#ffd740', '#ffffff', 1.2, -firing * 1.6);
      }

      // Obrovská černá plachta se ZLATOU LEBKOU a korunkou
      korzarska_drawSail(ctx, -6.5, 0, 21.5, 13.5, 'pirateLord');

      // Vedlejší cesta C3: stěžeň / pirátský strážní koš nad plachtou
      korzarska_drawMast(ctx, -6.5, 0, u2 >= 1, u2 >= 2, 'pirateLord');

      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 2, ÚROVEŇ 4: KORZÁŘI (Černé plachty s lebkou, harpuna na přídi)
    // ========================================================================
    if (isC2L4) {
      korzarska_drawHull(ctx, {
        backX: -27, frontX: 28, halfW: 14.8, sternW: 11.2, style: 'classic',
        rimCol: '#292524', rimHi: '#57534e', deckCol: '#44281d', deckHi: '#6b4231',
        isSteel: false, hasSpikes: true, hasGoldTrim: false, bowspritLen: 0, bowspritCol: '#455a64'
      });

      // Kormidlo a korzárský kapitán na zádi
      korzarska_drawHelm(ctx, -16.5, 0, '#5d4037');
      korzarska_drawCrewman(ctx, -21.5, 0, 'pirate');

      // Rozžhavené středové dělo pod plachtou a ocelová harpuna na přídi
      korzarska_drawBigCannon(ctx, 2.0, 0, true, firing, false);
      korzarska_drawHarpoon(ctx, 21.5, 0, false, firing);

      // Vedlejší cesta C1: boční navíječe / dvojité boční balisty
      if (u0 >= 2) {
        korzarska_drawBallista(ctx, -5.0, -12.4, 0.56, 'steel', firing, true);
        korzarska_drawBallista(ctx, -5.0, 12.4, 0.56, 'steel', firing, true);
      } else if (u0 >= 1) {
        drawGear(ctx, -11.5, -9.2, 3.0, 2.0, 6, '#cfd8dc', '#ffffff', 1.1, firing * 1.6);
        drawGear(ctx, -11.5, 9.2, 3.0, 2.0, 6, '#cfd8dc', '#ffffff', 1.1, -firing * 1.6);
      }

      // Černá pirátská plachta s bílou lebkou a zkříženými hnáty
      korzarska_drawSail(ctx, -5.5, 0, 18.8, 12.0, 'pirate');

      // Stěžeň (při vedlejší cestě C3 vyšší + strážní koš)
      korzarska_drawMast(ctx, -5.5, 0, u2 >= 1, u2 >= 2, 'pirate');

      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 2, ÚROVEŇ 3: DĚLOVÁ LOĎ (Velké dělo uprostřed lodi)
    // ========================================================================
    if (isC2L3) {
      korzarska_drawHull(ctx, {
        backX: -25, frontX: 26, halfW: 15.2, sternW: 11.4, style: 'classic',
        rimCol: '#4e342e', rimHi: '#8d6e63', deckCol: '#795548', deckHi: '#a1887f',
        isSteel: false, hasSpikes: false, hasGoldTrim: false, bowspritLen: 5.5, bowspritCol: '#5d4037'
      });

      // Železné výztužné pásy po bocích trupu
      for (const bx of [-12, 0, 10]) {
        drawBox(ctx, bx - 1.5, -14.8, 3.0, 3.2, 0.6, '#455a64', OUTLINE, 1.1, false, '#90a4ae');
        drawBox(ctx, bx - 1.5, 11.6, 3.0, 3.2, 0.6, '#455a64', OUTLINE, 1.1, false, '#90a4ae');
      }

      // Hromádky žhavých dělových koulí na palubě
      drawDisk(ctx, -11.5, -8.5, 2.2, '#ff5722', OUTLINE, 1.1, false, '#ffea00');
      drawDisk(ctx, -8.8, -9.8, 2.0, '#ff5722', OUTLINE, 1.1, false, '#ffea00');
      drawDisk(ctx, -11.5, 8.5, 2.2, '#ff5722', OUTLINE, 1.1, false, '#ffea00');
      drawDisk(ctx, -8.8, 9.8, 2.0, '#ff5722', OUTLINE, 1.1, false, '#ffea00');

      // Kormidlo a kapitán na zádi
      korzarska_drawHelm(ctx, -15.5, 0, '#5d4037');
      korzarska_drawCrewman(ctx, -20.2, 0, 'pirate');

      // Velké rozžhavené hlavní dělo uprostřed paluby
      korzarska_drawBigCannon(ctx, 2.0, 0, true, firing, false);

      // Vedlejší cesta C1: boční balisty / druhý navíječ
      if (u0 >= 2) {
        korzarska_drawBallista(ctx, 11.5, -9.5, 0.56, 'wood', firing, true);
        korzarska_drawBallista(ctx, 11.5, 9.5, 0.56, 'wood', firing, true);
      } else if (u0 >= 1) {
        drawGear(ctx, -10.5, 0, 3.2, 2.1, 6, '#ffd740', '#ffffff', 1.2, firing * 1.5);
      }

      // Vedlejší cesta C3: vyšší stěžeň / strážní koš za dělem
      if (u2 >= 1) {
        korzarska_drawMast(ctx, -13.0, -5.5, true, u2 >= 2, 'wood');
      }

      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 3, ÚROVNĚ 3–5: KUPECKÁ LOĎ / VÝHODNÉ OBCHODY / OBCHODNÍ ŘÍŠE
    // ========================================================================
    if (isC3L3 || isC3L4 || isC3L5) {
      const lenB = isC3L5 ? -29 : (isC3L4 ? -26 : -24);
      const lenF = isC3L5 ? 31 : (isC3L4 ? 27 : 25);
      const halfW = isC3L5 ? 16.4 : 15.4;
      const sternW = isC3L5 ? 12.6 : 11.5;

      korzarska_drawHull(ctx, {
        backX: lenB, frontX: lenF, halfW: halfW, sternW: sternW, style: 'classic',
        rimCol: isC3L5 ? '#ffb300' : (isC3L4 ? '#92400e' : '#854d0e'),
        rimHi: isC3L5 ? '#ffff8d' : (isC3L4 ? '#fbbf24' : '#d97706'),
        deckCol: isC3L5 ? '#fef3c7' : '#b45309',
        deckHi: isC3L5 ? '#ffffff' : '#f59e0b',
        isSteel: false,
        hasSpikes: false,
        hasGoldTrim: isC3L4 || isC3L5,
        bowspritLen: isC3L5 ? 7.2 : 5.5,
        bowspritCol: isC3L5 ? '#ffd740' : '#a16207'
      });

      // Náklad na palubě (bedny a sudy L3, truhly L4, zlatý poklad a královská koruna L5)
      korzarska_drawCargo(ctx, mp.level);

      // Posádka na zádi (u L5 sedí na královské palubě za nákladem)
      if (!isC3L5) {
        korzarska_drawHelm(ctx, lenB + 8.5, 0, isC3L4 ? '#ffd740' : '#78350f');
        korzarska_drawCrewman(ctx, lenB + 4.0, 0, 'merchant');
      } else {
        korzarska_drawCrewman(ctx, -13.5, 0, 'emperor');
      }

      // Balista / dvojité balisty (respektuje vedlejší cestu C1 u0 >= 1 a u0 >= 2)
      const bStyle = isC3L5 ? 'gold' : 'wood';
      if (u0 >= 2) {
        korzarska_drawBallista(ctx, 11.0, -6.5, 0.72, bStyle, firing, true);
        korzarska_drawBallista(ctx, 11.0, 6.5, 0.72, bStyle, firing, true);
      } else {
        korzarska_drawBallista(ctx, 11.5, 0, 0.82, bStyle, firing, u0 >= 1);
      }

      // Vedlejší cesta C2: kartáčové / rozžhavené dělo na přídi
      if (u1 >= 1) {
        korzarska_drawBowCannon(ctx, lenF - 6.5, 0, u1 >= 2, firing, 0.74);
      }

      // Plachty u C3 L4 (Zlaté plachty) a C3 L5 (Přepychové purpurovo-zlaté plachty)
      if (isC3L4) {
        korzarska_drawSail(ctx, -3.5, 0, 17.5, 11.2, 'gold');
      } else if (isC3L5) {
        korzarska_drawSail(ctx, -3.0, 0, 20.0, 12.6, 'empire');
      }

      // Vyšší stěžeň se strážním košem a hlídkou (C3 má vždy u2 >= 3)
      korzarska_drawMast(ctx, -3.2, 0, true, true, isC3L5 ? 'empire' : (isC3L4 ? 'gold' : 'wood'));

      ctx.restore();
      return;
    }

    // ========================================================================
    // ZÁKLADNÍ LOĎ A DROBNÉ DOPLŇKY ÚROVNÍ 1–2 VŠECH CEST
    // ========================================================================
    korzarska_drawHull(ctx, {
      backX: -22.5, frontX: 23.0, halfW: 12.6, sternW: 9.2, style: 'classic',
      rimCol: '#6d4c41', rimHi: '#a1887f', deckCol: '#b07846', deckHi: '#d4a373',
      isSteel: false, hasSpikes: false, hasGoldTrim: false, bowspritLen: 5.5, bowspritCol: '#8d5524'
    });

    // Kormidelní kolo a námořník-kormidelník na zádi
    korzarska_drawHelm(ctx, -14.2, 0, '#5d4037');
    korzarska_drawCrewman(ctx, -18.2, 0, 'sailor');

    // Zbraně na palubě: jedna balista (u0 <= 1) nebo dvě balisty (u0 >= 2)
    // U0 >= 1 přidává jasně viditelný druhý mosazný navíječ s ozubeným kolem
    if (u0 >= 2) {
      korzarska_drawBallista(ctx, 3.5, -5.8, 0.72, 'wood', firing, true);
      korzarska_drawBallista(ctx, 3.5, 5.8, 0.72, 'wood', firing, true);
    } else {
      korzarska_drawBallista(ctx, 3.0, 0, 0.86, 'wood', firing, u0 >= 1);
    }

    // C2 Lvl 1–2: Malé kartáčové dělo na přídi (na Lvl 2 rudě rozžhavené se žhavými kuličkami)
    if (u1 >= 1) {
      korzarska_drawBowCannon(ctx, 15.5, 0, u1 >= 2, firing, 0.78);
    }

    // C3 Lvl 1–2: Vyšší stěžeň (u2 >= 1) a strážní koš s hlídkou (u2 >= 2)
    if (u2 >= 1) {
      korzarska_drawMast(ctx, -7.8, 0, true, u2 >= 2, 'wood');
    } else {
      // Základní nízký pahýl stěžně / praporek uprostřed-vzadu
      korzarska_drawMast(ctx, -8.2, 0, false, false, 'wood');
    }

    ctx.restore();
  }
};

// ============================================================================
// STŘELY KORZÁRSKÉ LODI (míří doprava kolem 0,0, do 48×48 px, bez přechodů)
// ============================================================================

Object.assign(TDS.projectileDrawers, {
  /**
   * Těžký lodní šíp (délka 30 px: od x = -15 po x = +15)
   */
  shipBolt: function (ctx) {
    ctx.save();

    // Měkký stín šípu mírně posunutý vpravo dolů
    ctx.save();
    ctx.translate(1.4, 2.0);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.moveTo(15.0, 0);
    ctx.lineTo(4.2, -4.8);
    ctx.lineTo(6.0, -1.8);
    ctx.lineTo(-9.0, -1.8);
    ctx.lineTo(-14.8, -4.4);
    ctx.lineTo(-12.6, 0);
    ctx.lineTo(-14.8, 4.4);
    ctx.lineTo(-9.0, 1.8);
    ctx.lineTo(6.0, 1.8);
    ctx.lineTo(4.2, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Stabilizační opeření vzadu (královská modrá a světlý odlesk)
    drawShape(ctx, c => {
      c.moveTo(-7.2, -1.6);
      c.lineTo(-14.8, -4.6);
      c.lineTo(-13.0, -1.4);
      c.lineTo(-13.0, 1.4);
      c.lineTo(-14.8, 4.6);
      c.lineTo(-7.2, 1.6);
      c.closePath();
    }, '#1d4ed8', OUTLINE, 1.5, false);

    drawHighlight(ctx, c => {
      c.moveTo(-8.2, -1.6);
      c.lineTo(-13.4, -3.5);
      c.lineTo(-12.2, -1.5);
      c.closePath();
    }, '#93c5fd');

    // Masivní dřevěný dřík šípu
    drawBox(ctx, -12.8, -1.9, 19.6, 3.8, 1.0, '#8d5524', OUTLINE, 1.6, false, '#d4a373');

    // Kovové výztužné objímky na dříku
    drawBox(ctx, -6.4, -2.1, 2.2, 4.2, 0.5, '#90a4ae', OUTLINE, 1.0, false, '#ffffff');
    drawBox(ctx, 2.0, -2.1, 2.4, 4.2, 0.5, '#90a4ae', OUTLINE, 1.0, false, '#ffffff');

    // Těžký kovaný ocelový hrot se zpětnými křidélky
    drawShape(ctx, c => {
      c.moveTo(15.0, 0);
      c.lineTo(4.2, -4.9);
      c.lineTo(6.2, 0);
      c.lineTo(4.2, 4.9);
      c.closePath();
    }, '#607d8b', OUTLINE, 1.7, false);

    // Horní fazeta hrotu s vrstveným odleskem světla shora zleva
    drawHighlight(ctx, c => {
      c.moveTo(13.6, 0);
      c.lineTo(5.6, -3.6);
      c.lineTo(7.0, -0.3);
      c.closePath();
    }, '#cfd8dc');

    drawHighlight(ctx, c => {
      c.moveTo(11.6, -0.5);
      c.lineTo(6.8, -2.4);
      c.lineTo(7.6, -0.7);
      c.closePath();
    }, '#ffffff');

    ctx.restore();
  },

  /**
   * Olověná kartáčová kulička (průměr 7 px kolem 0,0)
   */
  grape: function (ctx) {
    ctx.save();

    // Tělo těžké olověné kuličky se stínem a tmavým obrysem
    drawShape(ctx, c => c.arc(0, 0, 3.5, 0, TAU), '#37474f', OUTLINE, 1.5, true, 1.1, 1.5);

    // Střední kovová plocha a vrstvený odlesk shora zleva
    drawHighlight(ctx, c => c.arc(-0.5, -0.5, 2.3, 0, TAU), '#607d8b');
    drawHighlight(ctx, c => c.arc(-1.0, -1.0, 1.3, 0, TAU), '#b0bec5');
    drawHighlight(ctx, c => c.arc(-1.3, -1.3, 0.55, 0, TAU), '#ffffff');

    ctx.restore();
  },

  /**
   * Rozžhavená kulička s krátkou ohnivou stopou doleva (bez přechodů)
   */
  grapeHot: function (ctx) {
    ctx.save();

    // Průsvitná rudooranžová žhavá záře kolem kuličky (plochá barva, žádný přechod)
    drawHighlight(ctx, c => c.arc(0, 0, 6.2, 0, TAU), 'rgba(255, 87, 34, 0.34)');

    // Kreslený ohnivý ocásek táhnoucí se doleva (-X)
    drawShape(ctx, c => {
      c.moveTo(0, -3.5);
      c.quadraticCurveTo(-5.8, -4.0, -11.5, 0);
      c.quadraticCurveTo(-5.8, 4.0, 0, 3.5);
      c.closePath();
    }, '#ff5722', OUTLINE, 1.3, false);

    drawHighlight(ctx, c => {
      c.moveTo(-0.5, -2.0);
      c.quadraticCurveTo(-4.8, -2.1, -8.2, 0);
      c.quadraticCurveTo(-4.8, 2.1, -0.5, 2.0);
      c.closePath();
    }, '#ffca28');

    // Drobné odlétající jiskry za kuličkou
    drawDisk(ctx, -12.8, -2.4, 1.0, '#ffea00', OUTLINE, 0.8, false);
    drawDisk(ctx, -10.5, 3.2, 0.9, '#ffab00', OUTLINE, 0.8, false);

    // Samotná rozžhavená kulička (rudý okraj, oranžové tělo, bíložluté žhavé jádro)
    drawShape(ctx, c => c.arc(0, 0, 3.8, 0, TAU), '#b71c1c', OUTLINE, 1.5, true, 1.1, 1.5);
    drawHighlight(ctx, c => c.arc(-0.3, -0.3, 2.7, 0, TAU), '#ff6d00');
    drawHighlight(ctx, c => c.arc(-0.8, -0.8, 1.7, 0, TAU), '#ffea00');
    drawHighlight(ctx, c => c.arc(-1.1, -1.1, 0.85, 0, TAU), '#fffde7');

    ctx.restore();
  }
});

// ============================================================================
// POMOCNÉ FUNKCE PRO VĚŽ DRAČÍ LETEC (draci_letec, poloměr 24 px)
// ============================================================================

/**
 * Vytvoří deterministický rozeklaný obrys skalního útesu kolem (0, 0)
 */
function draci_rockPath(ctx, r, seedVal, jagged) {
  seed(seedVal);
  const pts = 11;
  for (let i = 0; i < pts; i++) {
    const a = (i * TAU) / pts + (rand() - 0.5) * 0.14;
    const rad = r * (0.88 + rand() * (jagged || 0.22));
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/**
 * Nakreslí skalní podstavec s vrstvenými plochami, stínem a případnými puklinami
 */
function draci_drawRockCrag(ctx, r, baseCol, midCol, hiCol, seedVal, fissureCol) {
  ctx.save();
  // Spodní široká základna skály se stínem vpravo dole
  drawShape(
    ctx,
    c => draci_rockPath(c, r, seedVal, 0.22),
    baseCol, OUTLINE, 2.2, true, 3.0, 3.6
  );

  // Střední terasa skály (mírně posunutá k světlu shora zleva)
  drawShape(
    ctx,
    c => {
      c.save();
      c.translate(-1.2, -1.3);
      draci_rockPath(c, r * 0.80, seedVal + 17, 0.18);
      c.restore();
    },
    midCol, OUTLINE, 1.4, false
  );

  // Světlý horní odlesk skály shora zleva
  drawHighlight(ctx, c => {
    c.save();
    c.translate(-3.4, -3.6);
    draci_rockPath(c, r * 0.52, seedVal + 31, 0.14);
    c.restore();
  }, hiCol);

  // Skalní pukliny (tmavé nebo žhavě magické)
  seed(seedVal + 55);
  ctx.strokeStyle = fissureCol || 'rgba(17, 17, 17, 0.42)';
  ctx.lineWidth = fissureCol ? 2.1 : 1.3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3 + 0.45 + (rand() - 0.5) * 0.3;
    const x1 = Math.cos(a) * (r * 0.55);
    const y1 = Math.sin(a) * (r * 0.55);
    const x2 = Math.cos(a + 0.14) * (r * 0.78);
    const y2 = Math.sin(a + 0.14) * (r * 0.78);
    const x3 = Math.cos(a - 0.06) * (r * 0.94);
    const y3 = Math.sin(a - 0.06) * (r * 0.94);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
    if (fissureCol) {
      // Jasné vnitřní jádro žhavé praskliny
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Nakreslí dračí hnízdo spletené z větví a prutů s teplou výstelkou uvnitř
 */
function draci_drawNest(ctx, r, twigCol, twigHi, innerCol, liningCol, seedVal) {
  ctx.save();
  // Základní věnec hnízda
  drawDisk(ctx, 0, 0, r, twigCol, OUTLINE, 2.0, true, twigHi);

  // Věnec propletených větví kolem okraje hnízda
  seed(seedVal);
  const sticks = 12;
  for (let i = 0; i < sticks; i++) {
    const a = (i * TAU) / sticks + (rand() - 0.5) * 0.18;
    const sx = Math.cos(a) * (r * 0.80);
    const sy = Math.sin(a) * (r * 0.80);
    const len = 7.5 + rand() * 3.8;
    const isLit = a > PI * 0.7 || a < -PI * 0.2;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a + PI * 0.5 + (rand() - 0.5) * 0.35);
    drawBox(ctx, -len * 0.5, -1.5, len, 3.0, 1.2, isLit ? twigHi : twigCol, OUTLINE, 1.25, false);
    ctx.restore();
  }

  // Vnitřní měkká prohlubeň hnízda
  drawDisk(ctx, 0, 0, r * 0.64, innerCol, OUTLINE, 1.5, false);
  // Stín horního vnitřního okraje a světlo na spodní vnitřní stěně
  drawHighlight(ctx, c => c.arc(1.2, 1.2, r * 0.44, 0, TAU), liningCol);

  // Jemná stébla / výstelka uvnitř misky hnízda
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.28)';
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, a, a + 0.65);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Nakreslí zdobené dračí vejce (C3 Lvl 4–5)
 */
function draci_drawEgg(ctx, x, y, rx, ry, rot, baseCol, hiCol, spotCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Tělo vejce se stínem
  drawShape(ctx, c => {
    c.moveTo(rx, 0);
    c.quadraticCurveTo(rx * 0.65, -ry, -rx * 0.25, -ry);
    c.quadraticCurveTo(-rx, -ry * 0.85, -rx, 0);
    c.quadraticCurveTo(-rx, ry * 0.85, -rx * 0.25, ry);
    c.quadraticCurveTo(rx * 0.65, ry, rx, 0);
    c.closePath();
  }, baseCol, OUTLINE, 1.5, true, 1.5, 2.0);

  // Skvrnky na skořápce
  drawDisk(ctx, -rx * 0.25, -ry * 0.22, ry * 0.34, spotCol, null, 0, false);
  drawDisk(ctx, rx * 0.25, ry * 0.26, ry * 0.26, spotCol, null, 0, false);
  drawDisk(ctx, -rx * 0.48, ry * 0.34, ry * 0.20, spotCol, null, 0, false);

  // Vrstvený odlesk shora zleva
  drawHighlight(ctx, c => c.ellipse(-rx * 0.15, -ry * 0.38, rx * 0.42, ry * 0.26, -0.2, 0, TAU), hiCol);
  drawHighlight(ctx, c => c.arc(-rx * 0.22, -ry * 0.42, ry * 0.16, 0, TAU), '#ffffff');

  ctx.restore();
}

/**
 * Nakreslí hořící ohnivý koš (brazier) na okraji obsidiánové skály (C1 Lvl 5)
 */
function draci_drawBrazier(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  drawHighlight(ctx, c => c.arc(0, 0, r * 1.8, 0, TAU), 'rgba(255, 109, 0, 0.28)');
  drawDisk(ctx, 0, 0, r, '#27272a', OUTLINE, 1.5, true, '#52525b');
  drawDisk(ctx, 0, 0, r * 0.72, '#ff6d00', OUTLINE, 1.0, false);
  drawStar(ctx, 0, 0, r * 0.92, r * 0.42, 5, '#ffab00', OUTLINE, 0.9, 0.2);
  drawDisk(ctx, -0.4, -0.4, r * 0.38, '#fffde7', null, 0, false);
  ctx.restore();
}

/**
 * Nakreslí stylizovaný větrný vír (C2 Lvl 3 Závan křídel i na podstavci)
 */
function draci_drawWindSwirl(ctx, x, y, r, rot, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = col || 'rgba(224, 242, 254, 0.85)';
  ctx.lineCap = 'round';

  // Vnější vzdušný oblouk
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.2, PI * 1.35);
  ctx.stroke();

  // Vnitřní stočený vír
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0.8, 0, r * 0.56, 0.9, PI * 2.15);
  ctx.stroke();

  // Středová jiskřička proudu
  drawDisk(ctx, 0.4, 0, 1.2, '#ffffff', null, 0, false);
  ctx.restore();
}

/**
 * Nakreslí roztomilého dračího jezdce / střelce v pohledu shora
 */
function draci_drawRider(ctx, x, y, style, hasCrossbow, firing) {
  ctx.save();
  ctx.translate(x, y);

  let cloakCol = '#1d4ed8';
  let cloakHi = '#60a5fa';
  let helmCol = '#78350f';
  let helmHi = '#d97706';
  let lensCol = '#38bdf8';

  if (style === 'war') {
    cloakCol = '#991b1b'; cloakHi = '#ef4444';
    helmCol = '#455a64'; helmHi = '#cfd8dc'; lensCol = '#ff5252';
  } else if (style === 'ancient') {
    cloakCol = '#18181b'; cloakHi = '#52525b';
    helmCol = '#ffb300'; helmHi = '#ffff8d'; lensCol = '#ff6d00';
  } else if (style === 'cargo') {
    cloakCol = '#0f766e'; cloakHi = '#2dd4bf';
    helmCol = '#92400e'; helmHi = '#f59e0b'; lensCol = '#fef08a';
  } else if (style === 'specops') {
    cloakCol = '#365314'; cloakHi = '#84cc16';
    helmCol = '#37474f'; helmHi = '#90a4ae'; lensCol = '#4ade80';
  } else if (style === 'royal') {
    cloakCol = '#1e40af'; cloakHi = '#60a5fa';
    helmCol = '#ffd740'; helmHi = '#ffffff'; lensCol = '#38bdf8';
  }

  // Vlající šála / pláštík dozadu k -X
  drawShape(ctx, c => {
    c.moveTo(-1.0, -2.5);
    c.quadraticCurveTo(-5.2, -4.0, -8.5, -1.6);
    c.lineTo(-6.8, 0.2);
    c.lineTo(-8.6, 2.2);
    c.quadraticCurveTo(-5.0, 3.6, -1.0, 2.5);
    c.closePath();
  }, cloakCol, OUTLINE, 1.2, false);

  // Ramena jezdce
  drawBox(ctx, -2.6, -4.4, 5.2, 8.8, 2.3, cloakCol, OUTLINE, 1.4, true, cloakHi);

  // Volitelná kuše v rukou speciální jednotky (C2 Lvl 5)
  if (hasCrossbow) {
    const rec = (firing || 0) * -1.4;
    drawBox(ctx, 1.8 + rec, -1.1, 6.2, 2.2, 0.6, '#5d4037', OUTLINE, 1.1, false, '#a1887f');
    drawShape(ctx, c => {
      c.moveTo(6.2 + rec, -4.4);
      c.quadraticCurveTo(8.2 + rec, 0, 6.2 + rec, 4.4);
      c.lineTo(5.0 + rec, 3.8);
      c.quadraticCurveTo(6.5 + rec, 0, 5.0 + rec, -3.8);
      c.closePath();
    }, '#cfd8dc', OUTLINE, 1.1, false);
    if ((firing || 0) > 0.25) {
      drawStar(ctx, 9.6, 0, 3.4 * firing, 1.5 * firing, 5, '#fef08a', OUTLINE, 0.8, 0);
    }
  } else {
    // Ruce držící otěže
    drawDisk(ctx, 2.4, -2.8, 1.3, '#fcd34d', OUTLINE, 0.9, false);
    drawDisk(ctx, 2.4, 2.8, 1.3, '#fcd34d', OUTLINE, 0.9, false);
  }

  // Letecká přilba / kukla s ochrannými brýlemi
  drawDisk(ctx, 0.2, 0, 3.2, helmCol, OUTLINE, 1.4, true, helmHi);
  drawDisk(ctx, 2.5, -1.4, 1.15, lensCol, OUTLINE, 0.9, false, '#ffffff');
  drawDisk(ctx, 2.5, 1.4, 1.15, lensCol, OUTLINE, 0.9, false, '#ffffff');

  // Korunka pro královského nebo prastarého jezdce
  if (style === 'ancient' || style === 'royal') {
    drawStar(ctx, -0.4, 0, 2.2, 1.0, 5, '#ffd740', OUTLINE, 0.8, 0);
  }

  ctx.restore();
}

/**
 * Nakreslí dračí křídlo (levé ySign = -1, pravé ySign = 1) včetně případných ocelových břitů a vírů
 */
function draci_drawWing(ctx, ySign, cfg) {
  ctx.save();
  const {
    scaleY, scaleX, memCol, memHi, armCol, armHi,
    hasBlades, bladeCol, bladeHi, hasWind, isGoldTrim, isArmored
  } = cfg;

  // C2 Lvl 3+: Vzdušné víry pod křídly
  if (hasWind) {
    draci_drawWindSwirl(ctx, -5.0, ySign * (20.5 * scaleY), 6.2, ySign * 0.4, 'rgba(224, 242, 254, 0.88)');
    draci_drawWindSwirl(ctx, 6.5, ySign * (15.5 * scaleY), 4.4, -ySign * 0.7, 'rgba(186, 230, 253, 0.78)');
  }

  ctx.scale(scaleX, ySign * scaleY);

  // Blána dračího křídla se zvlněnou zadní hranou
  drawShape(ctx, c => {
    c.moveTo(4.5, 4.5);
    c.quadraticCurveTo(10.5, 12.0, 6.2, 23.5);
    c.quadraticCurveTo(-2.5, 25.5, -11.5, 21.8);
    c.quadraticCurveTo(-8.5, 15.8, -12.8, 12.5);
    c.quadraticCurveTo(-8.2, 8.8, -8.8, 4.5);
    c.closePath();
  }, memCol, OUTLINE, 1.9, true, 2.4, 3.0 * ySign);

  // Světlý horní odlesk na bláně křídla
  drawHighlight(ctx, c => {
    c.moveTo(3.8, 6.2);
    c.quadraticCurveTo(8.4, 12.2, 4.8, 20.5);
    c.quadraticCurveTo(-1.0, 17.5, -4.5, 12.5);
    c.quadraticCurveTo(-1.2, 8.5, 3.8, 6.2);
    c.closePath();
  }, memHi);

  // Žebra (prsty) blány křídla
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6.2, 13.5); ctx.lineTo(-10.8, 21.0);
  ctx.moveTo(4.2, 11.2); ctx.lineTo(-11.6, 12.6);
  ctx.stroke();

  // C1 Lvl 3–5: Ostré ocelové (nebo žhavě zlaté) břity podél náběžné hrany křídla
  if (hasBlades) {
    drawShape(ctx, c => {
      c.moveTo(5.6, 6.2);
      c.lineTo(13.6, 14.2);
      c.lineTo(9.2, 24.8);
      c.lineTo(5.5, 22.8);
      c.lineTo(8.2, 14.8);
      c.lineTo(3.4, 7.6);
      c.closePath();
    }, bladeCol || '#b0bec5', OUTLINE, 1.6, false);

    drawHighlight(ctx, c => {
      c.moveTo(6.2, 7.4);
      c.lineTo(12.2, 14.2);
      c.lineTo(8.8, 22.6);
      c.lineTo(7.4, 21.6);
      c.lineTo(10.0, 14.5);
      c.closePath();
    }, bladeHi || '#ffffff');

    drawRivet(ctx, 8.2, 12.2, 1.0, '#ffffff');
    drawRivet(ctx, 8.5, 18.0, 1.0, '#ffffff');
  }

  // Hlavní kostěné / šupinaté rameno křídla vpředu
  drawShape(ctx, c => {
    c.moveTo(2.0, 4.0);
    c.quadraticCurveTo(8.8, 10.5, 7.2, 22.6);
    c.lineTo(4.6, 22.2);
    c.quadraticCurveTo(5.6, 12.0, -0.4, 5.2);
    c.closePath();
  }, armCol, OUTLINE, 1.7, false);

  drawHighlight(ctx, c => {
    c.moveTo(1.8, 5.2);
    c.quadraticCurveTo(7.2, 11.2, 6.2, 19.6);
    c.lineTo(5.0, 19.4);
    c.quadraticCurveTo(5.6, 11.8, 0.8, 5.8);
    c.closePath();
  }, armHi);

  // Drápek nebo zlatý trn v ohybu křídla
  drawShape(ctx, c => {
    c.moveTo(7.0, 13.0);
    c.lineTo(11.4, 15.2);
    c.lineTo(6.5, 16.0);
    c.closePath();
  }, isGoldTrim ? '#ffd740' : '#fef3c7', OUTLINE, 1.2, false);

  // Pancéřový nárameník křídla (Válečný drak C1 L4)
  if (isArmored) {
    drawBox(ctx, -1.2, 4.2, 6.2, 5.2, 1.6, '#455a64', OUTLINE, 1.4, false, '#b0bec5');
    drawRivet(ctx, 1.8, 6.8, 1.0, '#ffffff');
  }

  ctx.restore();
}

/**
 * Nakreslí dračí ocas mířící doleva (-X) včetně ostnů (C1 L1+) a delších/dvojitých trnů (C3 L1–2+)
 */
function draci_drawTail(ctx, cfg) {
  ctx.save();
  const {
    len, bodyCol, bodyHi, ridgeCol, spineCol,
    hasTailSpikes, longThorns, doubleRow, isAncient
  } = cfg;

  // Zakřivený svalnatý ocas draka
  drawShape(ctx, c => {
    c.moveTo(-6.0, -5.2);
    c.quadraticCurveTo(-len * 0.55, -5.0, -len, -1.2);
    c.lineTo(-len - 2.2, 0);
    c.lineTo(-len, 1.2);
    c.quadraticCurveTo(-len * 0.55, 5.0, -6.0, 5.2);
    c.closePath();
  }, bodyCol, OUTLINE, 1.9, true, 2.2, 2.8);

  // Odlesk horního boku ocasu
  drawHighlight(ctx, c => {
    c.moveTo(-6.5, -3.6);
    c.quadraticCurveTo(-len * 0.55, -3.4, -len + 2.0, -0.8);
    c.lineTo(-len + 2.0, 0.2);
    c.quadraticCurveTo(-len * 0.55, -1.0, -6.5, -1.0);
    c.closePath();
  }, bodyHi);

  // C1 Lvl 1+: Čtyři trny — nápadné boční ostny na ocase + špičatý trnový konec
  if (hasTailSpikes) {
    const spLen = longThorns ? 6.2 : 4.4;
    const spPos = [-len * 0.48, -len * 0.72, -len * 0.90];
    for (const sx of spPos) {
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(sx + 1.8, sd * 2.2);
          c.lineTo(sx - 2.6, sd * (2.6 + spLen));
          c.lineTo(sx - 2.2, sd * 1.4);
          c.closePath();
        }, spineCol, OUTLINE, 1.2, false);
      }
    }
  }

  // Špička ocasu (plamenná šípová u Prastarého, trnová u ostatních)
  drawShape(ctx, c => {
    c.moveTo(-len + 1.2, -3.2);
    c.lineTo(-len - (longThorns ? 7.8 : 5.4), 0);
    c.lineTo(-len + 1.2, 3.2);
    c.lineTo(-len - 1.2, 0);
    c.closePath();
  }, isAncient ? '#ff6d00' : spineCol, OUTLINE, 1.4, false);

  if (isAncient) {
    drawHighlight(ctx, c => {
      c.moveTo(-len, -1.6);
      c.lineTo(-len - 5.2, 0);
      c.lineTo(-len, 1.6);
      c.closePath();
    }, '#ffea00');
  }

  // Hřbetní trny na ocase (C3 L1 delší trny, C3 L2 druhá řada trnů)
  const thornLen = longThorns ? 4.8 : 2.8;
  const xs = [-10.0, -14.5, -19.0];
  for (const tx of xs) {
    if (doubleRow) {
      // Dvě rovnoběžné řady ostrých trnů podél hřbetu ocasu
      for (const ty of [-2.1, 2.1]) {
        drawShape(ctx, c => {
          c.moveTo(tx + 2.0, ty);
          c.lineTo(tx - thornLen, ty + (ty < 0 ? -1.4 : 1.4));
          c.lineTo(tx - 0.5, ty + (ty < 0 ? 1.1 : -1.1));
          c.closePath();
        }, ridgeCol, OUTLINE, 1.1, false);
      }
    } else {
      // Jedna středová řada trnů
      drawShape(ctx, c => {
        c.moveTo(tx + 2.2, 0);
        c.lineTo(tx - thornLen, -1.4);
        c.lineTo(tx - thornLen, 1.4);
        c.closePath();
      }, ridgeCol, OUTLINE, 1.1, false);
    }
  }

  ctx.restore();
}

/**
 * Nakreslí dračí hlavu s rohy, očima, plamennou hřívou či zbrojí (míří doprava k +X)
 */
function draci_drawHead(ctx, x, cfg) {
  ctx.save();
  ctx.translate(x, 0);

  const {
    scale, headCol, headHi, hornCol, hornHi,
    redEyes, glowEyes, bigHorns, isArmored, isAncient, firing
  } = cfg;
  ctx.scale(scale, scale);

  // C1 Lvl 5: Plamenná hříva kolem krku a šíje Prastarého draka
  if (isAncient) {
    for (let i = 0; i < 7; i++) {
      const fy = -9.0 + i * 3.0;
      const fx = -5.5 - Math.abs(i - 3) * 0.6;
      drawShape(ctx, c => {
        c.moveTo(fx + 3.2, fy - 1.8);
        c.lineTo(fx - 5.2, fy);
        c.lineTo(fx + 3.2, fy + 1.8);
        c.closePath();
      }, i % 2 === 0 ? '#ff6d00' : '#ffab00', OUTLINE, 1.2, false);
      drawHighlight(ctx, c => {
        c.moveTo(fx + 1.6, fy - 0.8);
        c.lineTo(fx - 2.6, fy);
        c.lineTo(fx + 1.6, fy + 0.8);
        c.closePath();
      }, '#fff59d');
    }
  }

  // Záblesk dračího výstřelu z tlamy
  if (firing > 0.2) {
    drawStar(ctx, 13.5, 0, 5.2 * firing, 2.2 * firing, 6, isAncient ? '#ff6d00' : '#fef08a', OUTLINE, 1.0, 0.2);
    drawDisk(ctx, 12.6, 0, 2.0 * firing, '#ffffff', null, 0, false);
  }

  // Rohy draka (běžné, mohutné dopředu zahnuté C3 L3+, nebo královské zlaté)
  for (const sd of [-1, 1]) {
    if (bigHorns) {
      // C3 Lvl 3–5: Mohutné rohy k odstrkování králů (široké, dlouhé a zakřivené)
      drawShape(ctx, c => {
        c.moveTo(-2.5, sd * 3.6);
        c.quadraticCurveTo(-7.5, sd * 10.2, 4.5, sd * 13.5);
        c.quadraticCurveTo(9.2, sd * 13.0, 12.2, sd * 8.6);
        c.quadraticCurveTo(6.2, sd * 9.8, 1.5, sd * 7.8);
        c.quadraticCurveTo(-1.2, sd * 6.0, 1.2, sd * 3.2);
        c.closePath();
      }, hornCol, OUTLINE, 1.6, true, 1.6, 2.0);
      drawHighlight(ctx, c => {
        c.moveTo(-1.0, sd * 5.0);
        c.quadraticCurveTo(-2.2, sd * 9.2, 8.8, sd * 10.6);
        c.quadraticCurveTo(3.5, sd * 8.8, -1.0, sd * 5.0);
        c.closePath();
      }, hornHi);
    } else {
      // Klasické dračí rohy zahnuté mírně dozadu
      const hLen = isAncient ? 11.2 : 8.2;
      drawShape(ctx, c => {
        c.moveTo(-0.5, sd * 3.2);
        c.quadraticCurveTo(-hLen * 0.6, sd * 7.2, -hLen, sd * 6.4);
        c.quadraticCurveTo(-hLen * 0.45, sd * 4.4, -2.8, sd * 2.2);
        c.closePath();
      }, hornCol, OUTLINE, 1.4, false);
      drawHighlight(ctx, c => {
        c.moveTo(-1.2, sd * 3.5);
        c.lineTo(-hLen * 0.78, sd * 5.8);
        c.lineTo(-2.5, sd * 3.0);
        c.closePath();
      }, hornHi);
    }
  }

  // Tvar dračí hlavy a čenichu (pohled shora)
  drawShape(ctx, c => {
    c.moveTo(-4.5, -4.6);
    c.quadraticCurveTo(2.0, -5.8, 7.6, -3.5);
    c.quadraticCurveTo(12.2, -2.2, 12.2, 0);
    c.quadraticCurveTo(12.2, 2.2, 7.6, 3.5);
    c.quadraticCurveTo(2.0, 5.8, -4.5, 4.6);
    c.quadraticCurveTo(-6.2, 0, -4.5, -4.6);
    c.closePath();
  }, headCol, OUTLINE, 1.8, true, 2.0, 2.4);

  // Odlesk na temeni a horní části čenichu
  drawHighlight(ctx, c => {
    c.moveTo(-2.8, -3.4);
    c.quadraticCurveTo(3.2, -4.2, 9.5, -1.6);
    c.lineTo(8.8, -0.2);
    c.quadraticCurveTo(2.5, -1.4, -2.8, -1.2);
    c.closePath();
  }, headHi);

  // Ocelová pancéřová čelenka u Válečného draka (C1 L4) nebo zlatý hřeben u Prastarého (C1 L5)
  if (isArmored) {
    drawShape(ctx, c => {
      c.moveTo(-3.6, -3.8);
      c.lineTo(5.8, -2.4);
      c.lineTo(7.4, 0);
      c.lineTo(5.8, 2.4);
      c.lineTo(-3.6, 3.8);
      c.closePath();
    }, '#546e7a', OUTLINE, 1.4, false);
    drawHighlight(ctx, c => rr(c, -2.2, -2.4, 6.2, 2.0, 0.8), '#cfd8dc');
    drawRivet(ctx, 1.2, 0, 0.9, '#ffffff');
  } else if (isAncient) {
    drawShape(ctx, c => {
      c.moveTo(-3.5, -2.4);
      c.lineTo(7.8, 0);
      c.lineTo(-3.5, 2.4);
      c.closePath();
    }, '#ffd740', OUTLINE, 1.2, false);
    drawGem(ctx, 0.4, 0, 1.4, '#ef4444', '#ffffff', 6, 0);
  }

  // Roztomilé dračí nozdry u špičky čenichu
  drawDisk(ctx, 9.4, -1.4, 0.8, '#111111', null, 0, false);
  drawDisk(ctx, 9.4, 1.4, 0.8, '#111111', null, 0, false);

  // Oči draka: základní zlaté, C1 L2+ rudé oči, C2 L2+ zářivé oči se svatozáří
  const eyeCol = redEyes ? '#ff1744' : (glowEyes ? '#00e5ff' : '#fef08a');
  const haloCol = redEyes
    ? 'rgba(255, 23, 68, 0.46)'
    : 'rgba(0, 229, 255, 0.48)';

  for (const sd of [-1, 1]) {
    const ex = 3.2;
    const ey = sd * 3.5;
    if (glowEyes) {
      // C2 Lvl 2+: Zářivé oči (výrazná světelná aura kolem očí)
      drawHighlight(ctx, c => c.arc(ex, ey, 3.6, 0, TAU), haloCol);
      drawHighlight(ctx, c => c.arc(ex, ey, 2.4, 0, TAU), 'rgba(255, 255, 255, 0.55)');
    } else if (redEyes) {
      // Jemná rudá záře u pronásledujících očí
      drawHighlight(ctx, c => c.arc(ex, ey, 2.4, 0, TAU), 'rgba(255, 23, 68, 0.34)');
    }
    drawDisk(ctx, ex, ey, 1.65, eyeCol, OUTLINE, 1.1, false);
    if (!glowEyes) {
      // Svislá zornička u běžných či rudých očí
      drawDisk(ctx, ex + 0.35, ey, 0.65, '#111111', null, 0, false);
    }
    drawHighlight(ctx, c => c.arc(ex - 0.4, ey - 0.45, 0.55, 0, TAU), '#ffffff');
  }

  ctx.restore();
}

/**
 * Nakreslí roztomilé modrozlaté dračí mládě do Dračí letky (C3 Lvl 5)
 */
function draci_drawHatchling(ctx, x, y, rot, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Měkký stín pod mládětem
  ctx.save();
  ctx.translate(1.8, 2.2);
  ctx.fillStyle = SHADOW_COL;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.2, 6.5, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Malý ocásek se zlatou špičkou
  drawShape(ctx, c => {
    c.moveTo(-3.5, -1.6);
    c.lineTo(-9.8, 0);
    c.lineTo(-3.5, 1.6);
    c.closePath();
  }, '#1d4ed8', OUTLINE, 1.2, false);
  drawDisk(ctx, -9.2, 0, 1.1, '#ffd740', OUTLINE, 0.8, false);

  // Křidélka modrozlatého mláděte
  for (const sd of [-1, 1]) {
    drawShape(ctx, c => {
      c.moveTo(2.0, sd * 2.2);
      c.quadraticCurveTo(4.2, sd * 8.2, -1.8, sd * 9.6);
      c.quadraticCurveTo(-4.8, sd * 6.4, -3.2, sd * 2.0);
      c.closePath();
    }, '#38bdf8', OUTLINE, 1.3, false);
    drawHighlight(ctx, c => {
      c.moveTo(1.2, sd * 3.0);
      c.quadraticCurveTo(2.4, sd * 6.5, -1.2, sd * 7.2);
      c.closePath();
    }, '#bae6fd');
  }

  // Baculaté tělíčko a zlaté rožky mláděte
  drawShape(ctx, c => c.ellipse(0.5, 0, 5.2, 3.3, 0, 0, TAU), '#2563eb', OUTLINE, 1.4, false);
  drawHighlight(ctx, c => c.ellipse(0.0, -0.9, 3.2, 1.4, 0, 0, TAU), '#60a5fa');

  // Zlaté malé rožky a očka
  drawShape(ctx, c => { c.moveTo(2.5, -2.0); c.lineTo(0.4, -4.4); c.lineTo(1.2, -1.6); c.closePath(); }, '#ffd740', OUTLINE, 0.9, false);
  drawShape(ctx, c => { c.moveTo(2.5, 2.0); c.lineTo(0.4, 4.4); c.lineTo(1.2, 1.6); c.closePath(); }, '#ffd740', OUTLINE, 0.9, false);
  drawDisk(ctx, 4.2, -1.4, 1.0, '#fef08a', OUTLINE, 0.8, false);
  drawDisk(ctx, 4.2, 1.4, 1.0, '#fef08a', OUTLINE, 0.8, false);
  drawDisk(ctx, 4.4, -1.4, 0.4, '#111111', null, 0, false);
  drawDisk(ctx, 4.4, 1.4, 0.4, '#111111', null, 0, false);

  ctx.restore();
}

// ============================================================================
// HLAVNÍ DEFINICE VĚŽE: DRAČÍ LETEC (draci_letec, poloměr 24 px)
// ============================================================================

TDS.drawers.draci_letec = {
  /**
   * Neotáčivý podstavec: Hnízdo na skále (viditelné neustále i když drak odletí)
   */
  base: function (ctx, up) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // ------------------------------------------------------------------------
    // 1. SKALNÍ ÚTES A HLAVNÍ VZHLED HNÍZDA PODLE NEJVYŠŠÍ CESTY
    // ------------------------------------------------------------------------
    if (isC1L5) {
      // C1 Lvl 5: Prastarý drak — Obsidiánová sopka se žhavými puklinami, zlatým lemem a ohništi
      drawHighlight(ctx, c => c.arc(0, 0, 34.0, 0, TAU), 'rgba(255, 109, 0, 0.24)');
      draci_drawRockCrag(ctx, 27.5, '#18181b', '#27272a', '#52525b', 515, '#ff6d00');

      // Zlatý runový kruh vsazený do obsidiánu kolem hnízda
      drawDisk(ctx, 0, 0, 19.6, '#b45309', OUTLINE, 1.8, false, '#ffd740');
      draci_drawNest(ctx, 17.6, '#3f1d1d', '#7f1d1d', '#1c1917', '#ff6d00', 150);

      // Čtyři planoucí zlaté ohňové koše na výběžcích skály
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        draci_drawBrazier(ctx, Math.cos(a) * 23.0, Math.sin(a) * 23.0, 4.2);
      }
    } else if (isC1L4) {
      // C1 Lvl 4: Válečný drak — Tmavá čedičová skála s ocelovými hroty a ohořelým hnízdem
      draci_drawRockCrag(ctx, 26.5, '#292524', '#44403c', '#78716c', 414, '#dc2626');

      // Ocelové pancéřové štíty přinýtované kolem okraje skály
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + 0.35;
        ctx.save();
        ctx.rotate(a);
        drawBox(ctx, 17.2, -5.2, 6.2, 10.4, 1.8, '#455a64', OUTLINE, 1.6, true, '#90a4ae');
        drawRivet(ctx, 20.2, -2.5, 1.0, '#cfd8dc');
        drawRivet(ctx, 20.2, 2.5, 1.0, '#cfd8dc');
        ctx.restore();
      }
      draci_drawNest(ctx, 17.2, '#4e342e', '#795548', '#292524', '#991b1b', 140);
    } else if (isC1L3) {
      // C1 Lvl 3: Břitvová křídla — Skála s kovanými ocelovými břity po okraji hnízda
      draci_drawRockCrag(ctx, 25.5, '#4b5563', '#6b7280', '#9ca3af', 313, null);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        ctx.save();
        ctx.rotate(a);
        drawShape(ctx, c => {
          c.moveTo(16.0, -2.8);
          c.lineTo(25.2, 0);
          c.lineTo(16.0, 2.8);
          c.closePath();
        }, '#90a4ae', OUTLINE, 1.4, false);
        drawHighlight(ctx, c => {
          c.moveTo(17.0, -1.6);
          c.lineTo(23.2, 0);
          c.lineTo(17.0, 0);
          c.closePath();
        }, '#ffffff');
        ctx.restore();
      }
      draci_drawNest(ctx, 16.8, '#6d4c41', '#a1887f', '#3e2723', '#5d4037', 130);
    } else if (isC2L5) {
      // C2 Lvl 5: Zvláštní jednotky — Ocelová taktická přistávací plošina na skále s majáky a bednami
      draci_drawRockCrag(ctx, 27.5, '#37474f', '#546e7a', '#90a4ae', 525, null);

      // Kruhová nýtovaná ocelová přistávací deska
      drawDisk(ctx, 0, 0, 21.8, '#455a64', OUTLINE, 2.0, true, '#78909c');
      drawDisk(ctx, 0, 0, 17.5, '#37474f', OUTLINE, 1.4, false);

      // Žluto-černé přistávací značení a přistávací kříž na desce
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        ctx.save();
        ctx.rotate(a);
        drawBox(ctx, 11.5, -2.0, 7.2, 4.0, 0.8, '#facc15', OUTLINE, 1.1, false);
        ctx.restore();
      }

      // Hnízdo vsazené do pancéřové přistávací misky
      draci_drawNest(ctx, 14.2, '#5d4037', '#8d6e63', '#263238', '#4e342e', 250);

      // Světelné přistávací majáky a bedna s municí na okraji skály
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        drawDisk(ctx, Math.cos(a) * 20.6, Math.sin(a) * 20.6, 2.6, '#263238', OUTLINE, 1.2, false);
        drawDisk(ctx, Math.cos(a) * 20.6, Math.sin(a) * 20.6, 1.5, '#4ade80', null, 0, false, '#ffffff');
      }
      drawBox(ctx, -24.0, -14.5, 8.2, 6.4, 1.3, '#365314', OUTLINE, 1.4, true, '#84cc16');
      drawBox(ctx, 16.5, 9.5, 7.8, 6.0, 1.3, '#365314', OUTLINE, 1.4, true, '#84cc16');
    } else if (isC2L4) {
      // C2 Lvl 4: Nákladní drak — Skalní plošina s dřevěným molem, bednami a sudy
      draci_drawRockCrag(ctx, 26.5, '#57534e', '#78716c', '#a8a29e', 424, null);

      // Dřevěná nákladová podlážka přišroubovaná ke skále
      drawBox(ctx, -20.5, -18.5, 41.0, 37.0, 7.5, '#8d5524', OUTLINE, 1.9, true, '#c68642');
      ctx.save();
      rr(ctx, -19.5, -17.5, 39.0, 35.0, 6.8);
      ctx.clip();
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.34)';
      ctx.lineWidth = 1.2;
      for (let py = -12; py <= 12; py += 6) {
        ctx.beginPath();
        ctx.moveTo(-20, py); ctx.lineTo(20, py);
        ctx.stroke();
      }
      ctx.restore();

      // Hnízdo uprostřed nákladové plošiny
      draci_drawNest(ctx, 15.2, '#78350f', '#b45309', '#451a03', '#92400e', 240);

      // Zásobovací bedny a sud v rozích plošiny
      drawBox(ctx, -22.2, -16.8, 8.0, 7.4, 1.2, '#b45309', OUTLINE, 1.4, true, '#f59e0b');
      drawDisk(ctx, 18.2, -14.2, 3.8, '#78350f', OUTLINE, 1.4, true, '#b45309');
      drawBox(ctx, -21.5, 10.5, 7.4, 6.8, 1.2, '#a16207', OUTLINE, 1.4, true, '#fbbf24');
    } else if (isC2L3) {
      // C2 Lvl 3: Závan křídel — Horská skála se vzdušnými runami a větrnými víry
      draci_drawRockCrag(ctx, 25.5, '#475569', '#64748b', '#cbd5e1', 323, null);
      draci_drawNest(ctx, 16.5, '#78350f', '#b45309', '#334155', '#64748b', 230);
      // Tři vzdušné krystaly a jemné víry kolem skály
      for (let i = 0; i < 3; i++) {
        const a = (i * TAU) / 3 + 0.5;
        drawGem(ctx, Math.cos(a) * 21.5, Math.sin(a) * 21.5, 3.0, '#38bdf8', '#ffffff', 6, a);
        draci_drawWindSwirl(ctx, Math.cos(a + 1.0) * 25.0, Math.sin(a + 1.0) * 25.0, 4.8, a, 'rgba(186, 230, 253, 0.78)');
      }
    } else if (isC3L5) {
      // C3 Lvl 5: Dračí letka — Královské modrozlaté krystalové hnízdo s dračími vejci
      drawHighlight(ctx, c => c.arc(0, 0, 34.5, 0, TAU), 'rgba(56, 189, 248, 0.24)');

      // Vyčnívající safírové krystaly z okraje útesu
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 6 + 0.2);
        drawShape(ctx, c => {
          c.moveTo(20.0, -3.4);
          c.lineTo(29.8, 0);
          c.lineTo(20.0, 3.4);
          c.closePath();
        }, '#2563eb', OUTLINE, 1.5, false);
        drawHighlight(ctx, c => {
          c.moveTo(20.8, -1.8);
          c.lineTo(27.8, 0);
          c.lineTo(20.8, 0);
          c.closePath();
        }, '#93c5fd');
        ctx.restore();
      }

      draci_drawRockCrag(ctx, 26.2, '#1e3a8a', '#1d4ed8', '#60a5fa', 535, null);
      // Zlatě vykládané hnízdo
      draci_drawNest(ctx, 18.0, '#b45309', '#ffd740', '#1e3a8a', '#3b82f6', 350);

      // Královská modrozlatá dračí vejce kolem hnízda
      draci_drawEgg(ctx, -15.5, -13.5, 4.8, 3.5, -0.5, '#2563eb', '#93c5fd', '#ffd740');
      draci_drawEgg(ctx, 16.0, -12.5, 4.6, 3.4, 0.4, '#ffd740', '#ffff8d', '#1d4ed8');
      draci_drawEgg(ctx, -13.0, 15.5, 4.8, 3.5, 0.7, '#38bdf8', '#e0f2fe', '#ffd740');
      draci_drawEgg(ctx, 14.5, 14.5, 4.5, 3.3, -0.6, '#1d4ed8', '#60a5fa', '#fef08a');
    } else if (isC3L4) {
      // C3 Lvl 4: Dračí mláďata — Skalní hnízdo obklopené roztomilými skvrnitými dračími vejci
      draci_drawRockCrag(ctx, 26.2, '#57534e', '#78716c', '#a8a29e', 434, null);
      draci_drawNest(ctx, 18.2, '#78350f', '#b45309', '#451a03', '#d97706', 340);

      // Výrazná barevná dračí vejce uložená v teple u hnízda
      draci_drawEgg(ctx, -15.5, -12.0, 5.2, 3.8, -0.45, '#10b981', '#a7f3d0', '#fef08a');
      draci_drawEgg(ctx, 15.2, -11.5, 5.0, 3.6, 0.55, '#3b82f6', '#bfdbfe', '#fde047');
      draci_drawEgg(ctx, -11.5, 15.2, 5.1, 3.7, 0.65, '#f59e0b', '#fef08a', '#dc2626');
      draci_drawEgg(ctx, 13.8, 14.0, 4.6, 3.4, -0.7, '#8b5cf6', '#ddd6fe', '#fef08a');
    } else if (isC3L3) {
      // C3 Lvl 3: Odstrčení králů — Skalní hnízdo zdobené mohutnými rohy po stranách
      draci_drawRockCrag(ctx, 25.5, '#475569', '#64748b', '#94a3b8', 333, null);
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-6.0, sd * 17.5);
          c.quadraticCurveTo(6.0, sd * 28.5, 22.0, sd * 19.5);
          c.quadraticCurveTo(10.0, sd * 22.5, -2.0, sd * 14.5);
          c.closePath();
        }, '#e7e5e4', OUTLINE, 1.6, true, 1.8, 2.2);
        drawHighlight(ctx, c => {
          c.moveTo(-3.5, sd * 17.2);
          c.quadraticCurveTo(7.0, sd * 25.0, 17.5, sd * 19.8);
          c.quadraticCurveTo(8.0, sd * 22.0, -3.5, sd * 17.2);
          c.closePath();
        }, '#ffffff');
      }
      draci_drawNest(ctx, 16.8, '#6d4c41', '#a1887f', '#3e2723', '#8d6e63', 330);
    } else {
      // Základní úroveň + drobné doplňky cest 1–2 na skalním hnízdě
      draci_drawRockCrag(ctx, 24.5, '#57534e', '#78716c', '#a8a29e', 101, null);
      // Trsy horského mechu na skále
      drawDisk(ctx, -18.0, -9.5, 3.6, '#4d7c0f', OUTLINE, 1.2, false, '#84cc16');
      drawDisk(ctx, 16.5, 11.5, 3.2, '#4d7c0f', OUTLINE, 1.2, false, '#84cc16');

      draci_drawNest(ctx, 16.6, '#78350f', '#b45309', '#451a03', '#a16207', 105);
    }

    // ------------------------------------------------------------------------
    // 2. DROBNÉ DOPLŇKY VEDLEJŠÍCH CEST (ÚROVNĚ 1–2) NA SKALNÍM HNÍZDĚ
    // ------------------------------------------------------------------------
    // C1 Lvl 1+: Dva ostré vypadlé ocasní ostny zapíchnuté u okraje hnízda
    if (u0 >= 1 && !isC1L3 && !isC1L4 && !isC1L5) {
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-16.5, sd * 6.0);
          c.lineTo(-24.8, sd * 9.5);
          c.lineTo(-15.5, sd * 10.2);
          c.closePath();
        }, u0 >= 2 ? '#ef4444' : '#e7e5e4', OUTLINE, 1.2, false);
      }
    }

    // C2 Lvl 2+: Drobné zářivé runy zraku na okraji hnízda
    if (u1 >= 2 && !isC2L4 && !isC2L5) {
      drawGem(ctx, 19.5, 0, 2.4, '#00e5ff', '#ffffff', 6, 0);
    }

    // C3 Lvl 1+: Delší trny odložené na okraji hnízda
    if (u2 >= 1 && !isC3L3 && !isC3L4 && !isC3L5) {
      const count = u2 >= 2 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const ty = -17.5 - i * 3.0;
        drawShape(ctx, c => {
          c.moveTo(-5.0, ty);
          c.lineTo(6.5, ty - 1.2);
          c.lineTo(-3.5, ty + 2.2);
          c.closePath();
        }, '#fef3c7', OUTLINE, 1.1, false);
      }
    }

    ctx.restore();
  },

  /**
   * Drak s jezdcem sedící v hnízdě pro náhled; když je opts.away pravda, nekreslí nic!
   */
  turret: function (ctx, up, s) {
    const state = s || {};
    // Když je drak na misi nad mapou (away === true), v hnízdě se nekreslí nic
    if (state.away) return;

    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;
    const firing = state.firing || 0;
    const buffed = Boolean(state.buffed);

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // Aura posílení (buffed)
    if (buffed) {
      drawHighlight(ctx, c => c.arc(0, 0, 26.0, 0, TAU), 'rgba(244, 114, 182, 0.22)');
    }

    // Mírný záškub dopředu při výstřelu trnu
    ctx.translate(firing * 1.4, 0);

    // ------------------------------------------------------------------------
    // 1. VÝBĚR PALETY, VELIKOSTI A VLASTNOSTÍ DRAKA PODLE VYLEPŠENÍ
    // ------------------------------------------------------------------------
    let bodyCol = '#16a34a';
    let bodyHi = '#4ade80';
    let memCol = '#22c55e';
    let memHi = '#86efac';
    let hornCol = '#fef3c7';
    let hornHi = '#ffffff';
    let ridgeCol = '#fde047';
    let spineCol = '#fef3c7';
    let riderStyle = 'base';

    let bodyScale = 1.0;
    let wingScaleY = u1 >= 1 ? 1.18 : 0.96;
    let wingScaleX = u1 >= 1 ? 1.12 : 0.96;

    if (isC1L3) {
      // Břitvová křídla — temnější bojový smaragd + ocelové břity
      bodyCol = '#15803d'; bodyHi = '#4ade80';
      memCol = '#166534'; memHi = '#22c55e';
      ridgeCol = '#cbd5e1'; spineCol = '#cbd5e1';
      riderStyle = 'war';
    } else if (isC1L4) {
      // Válečný drak — obrněný rudý drak
      bodyCol = '#b91c1c'; bodyHi = '#ef4444';
      memCol = '#7f1d1d'; memHi = '#dc2626';
      hornCol = '#e2e8f0'; hornHi = '#ffffff';
      ridgeCol = '#94a3b8'; spineCol = '#cbd5e1';
      riderStyle = 'war';
      bodyScale = 1.08;
    } else if (isC1L5) {
      // Prastarý drak — obří černozlatý drak s plamennou hřívou
      bodyCol = '#18181b'; bodyHi = '#3f3f46';
      memCol = '#27272a'; memHi = '#71717a';
      hornCol = '#ffd740'; hornHi = '#ffffff';
      ridgeCol = '#ffd740'; spineCol = '#ffab00';
      riderStyle = 'ancient';
      bodyScale = 1.20;
      wingScaleY = u1 >= 1 ? 1.32 : 1.22;
      wingScaleX = u1 >= 1 ? 1.24 : 1.15;
    } else if (isC2L3) {
      // Závan křídel — svěží nebesky tyrkysový drak s velkými křídly a víry
      bodyCol = '#0d9488'; bodyHi = '#2dd4bf';
      memCol = '#0284c7'; memHi = '#7dd3fc';
      ridgeCol = '#e0f2fe'; spineCol = '#bae6fd';
      riderStyle = 'cargo';
      wingScaleY = 1.24;
      wingScaleX = 1.18;
    } else if (isC2L4) {
      // Nákladní drak — mohutný bronzovo-hnědý silák s postrojem a nákladem
      bodyCol = '#92400e'; bodyHi = '#d97706';
      memCol = '#78350f'; memHi = '#b45309';
      hornCol = '#fde68a'; hornHi = '#ffffff';
      ridgeCol = '#fbbf24'; spineCol = '#fde68a';
      riderStyle = 'cargo';
      bodyScale = 1.15;
      wingScaleY = 1.24;
      wingScaleX = 1.16;
    } else if (isC2L5) {
      // Zvláštní jednotky — obrněný taktický drak s pancéřovým košem a 2 střelci
      bodyCol = '#3f6212'; bodyHi = '#65a30d';
      memCol = '#365314'; memHi = '#84cc16';
      hornCol = '#cbd5e1'; hornHi = '#ffffff';
      ridgeCol = '#94a3b8'; spineCol = '#e2e8f0';
      riderStyle = 'specops';
      bodyScale = 1.18;
      wingScaleY = 1.26;
      wingScaleX = 1.18;
    } else if (isC3L3) {
      // Odstrčení králů — modrozelený rohatý drak
      bodyCol = '#0369a1'; bodyHi = '#38bdf8';
      memCol = '#0284c7'; memHi = '#7dd3fc';
      hornCol = '#fef3c7'; hornHi = '#ffffff';
      ridgeCol = '#fde047'; spineCol = '#fef3c7';
      bodyScale = 1.06;
    } else if (isC3L4) {
      // Dračí mláďata — smaragdovo-safírový strážce hnízda
      bodyCol = '#0f766e'; bodyHi = '#2dd4bf';
      memCol = '#1d4ed8'; memHi = '#60a5fa';
      hornCol = '#fde047'; hornHi = '#ffffff';
      ridgeCol = '#facc15'; spineCol = '#fef08a';
      riderStyle = 'royal';
      bodyScale = 1.08;
    } else if (isC3L5) {
      // Dračí letka — královský modrozlatý drak
      bodyCol = '#1d4ed8'; bodyHi = '#60a5fa';
      memCol = '#0284c7'; memHi = '#7dd3fc';
      hornCol = '#ffd740'; hornHi = '#ffffff';
      ridgeCol = '#ffd740'; spineCol = '#ffff8d';
      riderStyle = 'royal';
      bodyScale = 1.14;
      wingScaleY = u1 >= 1 ? 1.26 : 1.14;
      wingScaleX = u1 >= 1 ? 1.18 : 1.08;
    }

    const hasTailSpikes = u0 >= 1;
    const redEyes = u0 >= 2;
    const hasBlades = isC1L3 || isC1L4 || isC1L5;
    const glowEyes = u1 >= 2;
    const hasWind = isC2L3 || isC2L4 || isC2L5;
    const longThorns = u2 >= 1;
    const doubleRow = u2 >= 2;
    const bigHorns = isC3L3 || isC3L4 || isC3L5;

    // ------------------------------------------------------------------------
    // 2. ZÁŘE PRASTARÉHO NEBO KRÁLOVSKÉHO DRAKA
    // ------------------------------------------------------------------------
    if (isC1L5) {
      drawHighlight(ctx, c => c.arc(0, 0, 29.0, 0, TAU), 'rgba(255, 109, 0, 0.22)');
    } else if (isC3L5) {
      drawHighlight(ctx, c => c.arc(0, 0, 28.0, 0, TAU), 'rgba(56, 189, 248, 0.20)');
    }

    // ------------------------------------------------------------------------
    // 3. DRAČÍ OCAS (-X)
    // ------------------------------------------------------------------------
    draci_drawTail(ctx, {
      len: 21.5 * bodyScale,
      bodyCol: bodyCol,
      bodyHi: bodyHi,
      ridgeCol: ridgeCol,
      spineCol: spineCol,
      hasTailSpikes: hasTailSpikes,
      longThorns: longThorns,
      doubleRow: doubleRow,
      isAncient: isC1L5
    });

    // ------------------------------------------------------------------------
    // 4. OBĚ KŘÍDLA DRAKA (L + P)
    // ------------------------------------------------------------------------
    const wingCfg = {
      scaleY: wingScaleY,
      scaleX: wingScaleX,
      memCol: memCol,
      memHi: memHi,
      armCol: bodyCol,
      armHi: bodyHi,
      hasBlades: hasBlades,
      bladeCol: isC1L5 ? '#ffb300' : '#b0bec5',
      bladeHi: isC1L5 ? '#ffff8d' : '#ffffff',
      hasWind: hasWind,
      isGoldTrim: isC1L5 || isC3L5,
      isArmored: isC1L4 || isC2L5
    };
    draci_drawWing(ctx, -1, wingCfg);
    draci_drawWing(ctx, 1, wingCfg);

    // ------------------------------------------------------------------------
    // 5. TRUP DRAKA, HŘBETNÍ TRNY A VÝBAVA NA ZÁDECH
    // ------------------------------------------------------------------------
    const torsoRx = 11.8 * bodyScale;
    const torsoRy = (isC2L4 || isC2L5 ? 8.6 : 7.0) * bodyScale;

    // Trup draka
    drawShape(
      ctx,
      c => c.ellipse(0, 0, torsoRx, torsoRy, 0, 0, TAU),
      bodyCol, OUTLINE, 2.0, true, 2.4, 3.0
    );
    drawHighlight(ctx, c => c.ellipse(-1.2, -torsoRy * 0.34, torsoRx * 0.68, torsoRy * 0.42, 0, 0, TAU), bodyHi);

    // Hřbetní trny na trupu (respektuje C3 L1 delší trny a C3 L2 druhou řadu trnů)
    if (!isC2L4 && !isC2L5) {
      const spW = longThorns ? 4.4 : 2.8;
      for (const bx of [-6.0, -1.5, 3.0]) {
        if (doubleRow) {
          for (const by of [-3.4, 3.4]) {
            drawShape(ctx, c => {
              c.moveTo(bx + 2.0, by);
              c.lineTo(bx - spW, by + (by < 0 ? -2.2 : 2.2));
              c.lineTo(bx - 0.8, by + (by < 0 ? 1.2 : -1.2));
              c.closePath();
            }, ridgeCol, OUTLINE, 1.1, false);
          }
        } else {
          drawShape(ctx, c => {
            c.moveTo(bx + 2.2, 0);
            c.lineTo(bx - spW, -1.8);
            c.lineTo(bx - spW, 1.8);
            c.closePath();
          }, ridgeCol, OUTLINE, 1.1, false);
        }
      }
    }

    // Pancéřové pláty na zádech u Válečného draka (C1 L4) a zlatá zbroj u Prastarého (C1 L5)
    if (isC1L4) {
      drawBox(ctx, -8.2, -6.2, 16.0, 12.4, 4.2, '#455a64', OUTLINE, 1.7, false, '#90a4ae');
      drawRivet(ctx, -5.2, -4.0, 1.0, '#ffffff');
      drawRivet(ctx, -5.2, 4.0, 1.0, '#ffffff');
      drawRivet(ctx, 4.6, -4.0, 1.0, '#ffffff');
      drawRivet(ctx, 4.6, 4.0, 1.0, '#ffffff');
    } else if (isC1L5) {
      drawBox(ctx, -9.2, -6.8, 17.8, 13.6, 4.8, '#ffb300', OUTLINE, 1.8, false, '#ffff8d');
      drawBox(ctx, -6.6, -4.4, 12.6, 8.8, 3.0, '#18181b', OUTLINE, 1.3, false);
      drawGem(ctx, 5.2, 0, 2.0, '#ef4444', '#ffffff', 6, 0);
    }

    // ------------------------------------------------------------------------
    // 6. JEZDEC / POSTROJ S NÁKLADEM (C2 L4) / PANCÉŘOVÝ KOŠ SE 2 STŘELCI (C2 L5)
    // ------------------------------------------------------------------------
    if (isC2L5) {
      // C2 Lvl 5: Pancéřový koš připevněný popruhy na zádech draka + dvojice střelců
      drawBox(ctx, -10.5, -10.8, 19.2, 21.6, 4.2, '#37474f', OUTLINE, 1.9, true, '#78909c');
      drawBox(ctx, -8.6, -8.8, 15.2, 17.6, 2.8, '#263238', OUTLINE, 1.3, false);

      // Nýty kolem okraje pancéřového koše
      for (const rx of [-8.8, 6.8]) {
        for (const ry of [-8.8, 8.8]) {
          drawRivet(ctx, rx, ry, 1.15, '#cfd8dc');
        }
      }

      // Dvojice elitních střelců v pancéřovém koši mířících doprava (+X)
      draci_drawRider(ctx, -1.5, -4.6, 'specops', true, firing);
      draci_drawRider(ctx, -1.5, 4.6, 'specops', true, firing);

      // Vedlejší cesta C3: trny vykukující za košem
      if (longThorns) {
        for (const sy of doubleRow ? [-4.8, 4.8] : [0]) {
          drawShape(ctx, c => {
            c.moveTo(-10.0, sy - 1.5);
            c.lineTo(-15.5, sy);
            c.lineTo(-10.0, sy + 1.5);
            c.closePath();
          }, ridgeCol, OUTLINE, 1.1, false);
        }
      }
    } else if (isC2L4) {
      // C2 Lvl 4: Nákladní drak — mohutný kožený a mosazný postroj s bednami a sudy po bocích
      drawBox(ctx, -9.8, -10.4, 17.6, 20.8, 3.8, '#5d4037', OUTLINE, 1.8, true, '#8d6e63');
      // Mosazné přezky postroje
      drawBox(ctx, -2.5, -10.8, 3.4, 21.6, 0.8, '#f59e0b', OUTLINE, 1.2, false, '#fef08a');
      // Naložené bedny a sudy přivázané po bocích draka
      drawBox(ctx, -8.4, -13.6, 9.2, 5.8, 1.3, '#b45309', OUTLINE, 1.4, true, '#f59e0b');
      drawBox(ctx, -8.4, 7.8, 9.2, 5.8, 1.3, '#b45309', OUTLINE, 1.4, true, '#f59e0b');
      drawDisk(ctx, 3.6, -10.6, 3.1, '#78350f', OUTLINE, 1.3, false, '#d97706');
      drawDisk(ctx, 3.6, 10.6, 3.1, '#78350f', OUTLINE, 1.3, false, '#d97706');
      // Jezdec-velitel nákladu uprostřed postroje
      draci_drawRider(ctx, -1.5, 0, 'cargo', false, firing);
    } else {
      // Klasické sedlo a roztomilý jezdec na hřbetě draka
      drawBox(ctx, -5.8, -4.6, 9.6, 9.2, 2.8, isC3L5 ? '#ffb300' : '#78350f', OUTLINE, 1.4, false, isC3L5 ? '#ffff8d' : '#b45309');
      draci_drawRider(ctx, -1.4, 0, riderStyle, false, firing);
    }

    // ------------------------------------------------------------------------
    // 7. KRK A HLAVA DRAKA (+X)
    // ------------------------------------------------------------------------
    const headX = (11.5 * bodyScale) + (isC2L4 || isC2L5 ? 1.5 : 0);
    draci_drawHead(ctx, headX, {
      scale: bodyScale,
      headCol: bodyCol,
      headHi: bodyHi,
      hornCol: hornCol,
      hornHi: hornHi,
      redEyes: redEyes,
      glowEyes: glowEyes,
      bigHorns: bigHorns,
      isArmored: isC1L4,
      isAncient: isC1L5,
      firing: firing
    });

    // ------------------------------------------------------------------------
    // 8. CESTA 3, ÚROVEŇ 5: LETKA MODROZLATÝCH DRAČÍCH MLÁĎAT KOLEM DRAKA
    // ------------------------------------------------------------------------
    if (state.flying) { /* mláďata v letu kreslí hra */ } else if (isC3L5) {
      // Čtyři malá modrozlatá dračí mláďata ve formaci kolem vůdce letky (v poloměru do ~43 px)
      draci_drawHatchling(ctx, 18.0, -25.0, 0.25, 0.92);
      draci_drawHatchling(ctx, 18.0, 25.0, -0.25, 0.92);
      draci_drawHatchling(ctx, -20.5, -24.5, 0.15, 0.88);
      draci_drawHatchling(ctx, -20.5, 24.5, -0.15, 0.88);
    } else if (isC3L4) {
      // Jedno zvědavé malé mládě vylíhlé vedle rodiče na okraji hnízda
      draci_drawHatchling(ctx, 17.5, -21.0, 0.35, 0.78);
    }

    ctx.restore();
  }
};

// ============================================================================
// STŘELA DRAČÍHO LETCE (míří doprava kolem 0,0, do 48×48 px, bez přechodů)
// ============================================================================

Object.assign(TDS.projectileDrawers, {
  /**
   * Dračí trn (délka 20 px: od x = -10 po x = +10, bez přechodů)
   */
  thornDart: function (ctx) {
    ctx.save();

    // Měkký vržený stín vpravo dole
    ctx.save();
    ctx.translate(1.3, 1.8);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.moveTo(10.0, 0);
    ctx.quadraticCurveTo(3.2, -3.4, -4.5, -4.6);
    ctx.lineTo(-9.8, -5.0);
    ctx.lineTo(-6.8, 0);
    ctx.lineTo(-9.8, 5.0);
    ctx.lineTo(-4.5, 4.6);
    ctx.quadraticCurveTo(3.2, 3.4, 10.0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Kořenová šupinatá základna trnu se dvěma zpětnými ostny vzadu (-X)
    drawShape(ctx, c => {
      c.moveTo(-2.0, -3.6);
      c.lineTo(-9.8, -5.2);
      c.lineTo(-6.6, -1.6);
      c.lineTo(-9.0, 0);
      c.lineTo(-6.6, 1.6);
      c.lineTo(-9.8, 5.2);
      c.lineTo(-2.0, 3.6);
      c.closePath();
    }, '#15803d', OUTLINE, 1.4, false);

    // Světlý odlesk na horním zpětném ostnu
    drawHighlight(ctx, c => {
      c.moveTo(-2.6, -2.8);
      c.lineTo(-8.2, -4.0);
      c.lineTo(-5.8, -1.4);
      c.closePath();
    }, '#4ade80');

    // Hlavní ostré kostěné / rohovinové ostří dračího trnu
    drawShape(ctx, c => {
      c.moveTo(10.0, 0);
      c.quadraticCurveTo(3.0, -3.8, -4.2, -3.5);
      c.lineTo(-2.4, 0);
      c.lineTo(-4.2, 3.5);
      c.quadraticCurveTo(3.0, 3.8, 10.0, 0);
      c.closePath();
    }, '#d97706', OUTLINE, 1.5, false);

    // Vrstvené odlesky na horní fazetě trnu (světlo shora zleva)
    drawHighlight(ctx, c => {
      c.moveTo(8.8, 0);
      c.quadraticCurveTo(2.4, -2.8, -3.0, -2.4);
      c.lineTo(-1.6, -0.3);
      c.closePath();
    }, '#fde047');

    drawHighlight(ctx, c => {
      c.moveTo(7.4, -0.3);
      c.quadraticCurveTo(2.2, -1.8, -1.4, -1.5);
      c.lineTo(-0.8, -0.6);
      c.closePath();
    }, '#fffbeb');

    // Středová runová tečka na kořeni trnu
    drawDisk(ctx, -3.2, 0, 1.1, '#fef08a', OUTLINE, 0.9, false);

    ctx.restore();
  }
});

// ============================================================================
// POMOCNÉ FUNKCE PRO VĚŽ SLUNEČNÍ RYTÍŘ (slunecni_rytir, poloměr 21 px)
// ============================================================================

/**
 * Nakreslí stylizovaný kreslený plamen (pro ramena Temného šampiona a ohniště chrámu)
 */
function slunecni_drawFlame(ctx, x, y, r, rot, outerCol, midCol, coreCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Vnější tvar plamene se třemi jazyky
  drawShape(ctx, c => {
    c.moveTo(0, -r * 0.85);
    c.quadraticCurveTo(r * 0.55, -r * 0.95, r * 0.95, -r * 0.35);
    c.lineTo(r * 0.62, -r * 0.15);
    c.quadraticCurveTo(r * 1.15, 0, r * 1.38, 0);
    c.quadraticCurveTo(r * 1.15, 0, r * 0.62, r * 0.15);
    c.lineTo(r * 0.95, r * 0.35);
    c.quadraticCurveTo(r * 0.55, r * 0.95, 0, r * 0.85);
    c.quadraticCurveTo(-r * 0.85, r * 0.72, -r * 0.85, 0);
    c.quadraticCurveTo(-r * 0.85, -r * 0.72, 0, -r * 0.85);
    c.closePath();
  }, outerCol, OUTLINE, 1.3, false);

  // Střední jasná vrstva plamene
  drawHighlight(ctx, c => {
    c.moveTo(-r * 0.45, 0);
    c.quadraticCurveTo(-r * 0.35, -r * 0.52, r * 0.25, -r * 0.42);
    c.lineTo(r * 0.88, 0);
    c.lineTo(r * 0.25, r * 0.42);
    c.quadraticCurveTo(-r * 0.35, r * 0.52, -r * 0.45, 0);
    c.closePath();
  }, midCol);

  // Bíložhavé jádro plamene
  drawDisk(ctx, -r * 0.12, 0, r * 0.28, coreCol, null, 0, false);

  ctx.restore();
}

/**
 * Nakreslí stupňovitý zlatý chrám Slunce na podstavci (Cesta 1, úroveň 4 a 5)
 */
function slunecni_drawTempleBase(ctx, isGod, u1, u2) {
  ctx.save();
  const s1 = isGod ? 24.5 : 21.5; // Polovina šířky spodního stupně
  const s2 = isGod ? 17.8 : 15.2; // Polovina šířky středního stupně
  const s3 = isGod ? 11.4 : 9.6;  // Polovina šířky horní plošiny

  // Zářivá sluneční aura pod chrámem
  drawHighlight(
    ctx,
    c => c.arc(0, 0, isGod ? 38.5 : 33.0, 0, TAU),
    isGod ? 'rgba(255, 215, 64, 0.30)' : 'rgba(251, 191, 36, 0.22)'
  );
  if (isGod) {
    drawHighlight(ctx, c => c.arc(0, 0, 32.5, 0, TAU), 'rgba(255, 245, 157, 0.24)');
  }

  // Spodní kamenně-zlatý stupeň pyramidy
  drawBox(
    ctx, -s1, -s1, s1 * 2, s1 * 2, 4.2,
    isGod ? '#d97706' : '#b45309', OUTLINE, 2.2, true,
    isGod ? '#fde047' : '#f59e0b'
  );

  // Schodiště na všech čtyřech světových stranách pyramidy
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 4);
    drawBox(ctx, s2 - 1.5, -5.2, s1 - s2 + 2.8, 10.4, 1.0, '#fef3c7', OUTLINE, 1.5, false, '#ffffff');
    // Jednotlivé schůdky
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
    ctx.lineWidth = 1.2;
    for (let sx = s2 + 1.0; sx < s1; sx += 2.6) {
      ctx.beginPath();
      ctx.moveTo(sx, -4.6);
      ctx.lineTo(sx, 4.6);
      ctx.stroke();
    }
    // Zlaté zábradlí schodiště
    drawBox(ctx, s2 - 1.0, -6.2, s1 - s2 + 2.2, 1.8, 0.5, '#ffd740', OUTLINE, 1.0, false);
    drawBox(ctx, s2 - 1.0, 4.4, s1 - s2 + 2.2, 1.8, 0.5, '#ffd740', OUTLINE, 1.0, false);
    ctx.restore();
  }

  // Střední zlatý stupeň chrámu
  drawBox(
    ctx, -s2, -s2, s2 * 2, s2 * 2, 3.2,
    isGod ? '#f59e0b' : '#d97706', OUTLINE, 2.0, true,
    isGod ? '#ffff8d' : '#fde047'
  );

  // Vedlejší cesta C3 u2 >= 1: Těžké pancéřové výztuhy v rozích středního stupně
  if (u2 >= 1) {
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        drawBox(ctx, sx * (s2 - 3.6) - 2.6, sy * (s2 - 3.6) - 2.6, 5.2, 5.2, 1.0, '#455a64', OUTLINE, 1.3, false, '#cfd8dc');
        drawRivet(ctx, sx * (s2 - 3.6), sy * (s2 - 3.6), 1.0, '#ffffff');
      }
    }
  }

  // Horní obětní plošina chrámu se zlatou sluneční mozaikou
  drawBox(ctx, -s3, -s3, s3 * 2, s3 * 2, 2.4, '#ffd740', OUTLINE, 1.8, true, '#ffffff');
  drawDisk(ctx, 0, 0, s3 * 0.72, '#fff8e1', OUTLINE, 1.3, false);

  // Rohová ohniště u Pravého boha slunce (L5) nebo zlaté pilíře u Chrámu (L4)
  const cornerDist = s1 - 3.8;
  for (const cx of [-cornerDist, cornerDist]) {
    for (const cy of [-cornerDist, cornerDist]) {
      if (isGod) {
        drawHighlight(ctx, c => c.arc(cx, cy, 6.2, 0, TAU), 'rgba(255, 143, 0, 0.34)');
        drawDisk(ctx, cx, cy, 3.6, '#b45309', OUTLINE, 1.4, false, '#ffd740');
        drawStar(ctx, cx, cy, 4.2, 1.9, 5, '#ff6d00', OUTLINE, 0.9, 0.3);
        drawDisk(ctx, cx, cy, 1.6, '#fffde7', null, 0, false);
      } else {
        drawDisk(ctx, cx, cy, 3.0, '#ffd740', OUTLINE, 1.4, false, '#ffffff');
        drawGem(ctx, cx, cy, 1.4, u1 >= 2 ? '#2563eb' : '#f97316', '#ffffff', 6, 0);
      }
    }
  }

  // Vedlejší cesta C2 u1 >= 2: Modré magické drahokamy vsazené do rohů horního stupně
  if (u1 >= 2) {
    for (const gx of [-s3 + 1.5, s3 - 1.5]) {
      for (const gy of [-s3 + 1.5, s3 - 1.5]) {
        drawGem(ctx, gx, gy, 2.3, '#2563eb', '#bae6fd', 6, 0);
      }
    }
  }

  ctx.restore();
}

/**
 * Nakreslí vlající plášť hrdiny dozadu k -X (včetně delšího pláště C2 L1 a hvězdného pláště C3 L5)
 */
function slunecni_drawCape(ctx, cfg) {
  ctx.save();
  const { len, halfW, col, hiCol, trimCol, isStarry, isTattered } = cfg;

  // Tvar vlajícího pláště
  drawShape(ctx, c => {
    c.moveTo(-2.5, -halfW * 0.78);
    c.quadraticCurveTo(-len * 0.55, -halfW * 1.08, -len, -halfW * 0.76);
    if (isTattered) {
      // Cípovitý noční plášť pro Temného rytíře / Šampiona / Legendu noci
      c.lineTo(-len + 3.8, -halfW * 0.34);
      c.lineTo(-len - 2.4, 0);
      c.lineTo(-len + 3.8, halfW * 0.34);
      c.lineTo(-len, halfW * 0.76);
    } else {
      c.quadraticCurveTo(-len - 2.6, 0, -len, halfW * 0.76);
    }
    c.quadraticCurveTo(-len * 0.55, halfW * 1.08, -2.5, halfW * 0.78);
    c.closePath();
  }, col, OUTLINE, 1.9, true, 2.4, 3.0);

  // Odlesk horního záhybu pláště (světlo shora zleva)
  drawHighlight(ctx, c => {
    c.moveTo(-3.5, -halfW * 0.62);
    c.quadraticCurveTo(-len * 0.52, -halfW * 0.88, -len + 2.8, -halfW * 0.58);
    c.quadraticCurveTo(-len * 0.52, -halfW * 0.22, -3.5, -halfW * 0.16);
    c.closePath();
  }, hiCol);

  // Ozdobný okrajový lem na konci pláště
  if (trimCol) {
    ctx.strokeStyle = trimCol;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    
    ctx.moveTo(-len + 2.2, -halfW * 0.66);
    ctx.quadraticCurveTo(-len - 0.5, 0, -len + 2.2, halfW * 0.66);
    ctx.stroke();
  }

  // C3 Lvl 5: Hvězdná obloha a mlhovina na černofialovém plášti Legendy noci
  if (isStarry) {
    drawHighlight(ctx, c => c.ellipse(-len * 0.58, 1.8, len * 0.28, halfW * 0.36, -0.25, 0, TAU), 'rgba(192, 132, 252, 0.32)');
    drawHighlight(ctx, c => c.ellipse(-len * 0.42, -2.5, len * 0.22, halfW * 0.25, 0.3, 0, TAU), 'rgba(96, 165, 250, 0.28)');

    // Čtyřcípé zářící hvězdičky a prachové hvězdy na plášti
    drawStar(ctx, -len * 0.56, -halfW * 0.32, 2.8, 0.9, 4, '#fef08a', null, 0, 0);
    drawStar(ctx, -len * 0.74, halfW * 0.26, 2.4, 0.8, 4, '#ffffff', null, 0, 0.4);
    drawStar(ctx, -len * 0.38, halfW * 0.38, 2.0, 0.7, 4, '#e0f2fe', null, 0, 0.2);

    seed(905);
    for (let i = 0; i < 8; i++) {
      const sx = -5.5 - rand() * (len - 8.5);
      const sy = (rand() - 0.5) * halfW * 1.3;
      const sr = 0.65 + rand() * 0.65;
      drawDisk(ctx, sx, sy, sr, i % 2 === 0 ? '#ffffff' : '#fde047', null, 0, false);
    }
  }

  ctx.restore();
}

/**
 * Nakreslí paži hrdiny s rukavicí, volitelným těžším plátováním (C3 L1),
 * modrým drahokamem na náramku (C2 L2), energetickou září (C1 L1–2) a zbraní v ruce
 */
function slunecni_drawArm(ctx, ySign, cfg) {
  ctx.save();
  const {
    armCol, armHi, gloveCol, gloveHi, heavyGlove, blueGem,
    glowMode, weapon, firing, isSunAvatar
  } = cfg;

  const swing = ySign < 0 ? firing * 3.2 : -firing * 1.6;
  const ax = 4.5 + swing;
  const ay = ySign * 8.4;

  // Předloktí / rukáv
  drawBox(ctx, -1.0, ay - 2.6, 8.2 + swing * 0.5, 5.2, 2.0, armCol, OUTLINE, 1.5, true, armHi);

  // C2 Lvl 2+: Náramek s výrazným modrým kamenem na obou pažích
  if (blueGem) {
    drawBox(ctx, 2.2 + swing * 0.3, ay - 3.0, 3.0, 6.0, 0.8, '#fbbf24', OUTLINE, 1.1, false, '#fef08a');
    drawGem(ctx, 3.7 + swing * 0.3, ay, 2.0, '#2563eb', '#e0f2fe', 6, 0);
  }

  // Energetická záře rukavice (C1 L1 rudá, C1 L2 fialová, C1 L3 sluneční zlatá)
  const gx = ax + 3.8;
  if (glowMode === 'red') {
    drawHighlight(ctx, c => c.arc(gx, ay, 6.2, 0, TAU), 'rgba(239, 68, 68, 0.38)');
    drawHighlight(ctx, c => c.arc(gx, ay, 4.2, 0, TAU), 'rgba(254, 202, 202, 0.45)');
  } else if (glowMode === 'plasma') {
    drawHighlight(ctx, c => c.arc(gx, ay, 6.5, 0, TAU), 'rgba(168, 85, 247, 0.42)');
    drawHighlight(ctx, c => c.arc(gx, ay, 4.4, 0, TAU), 'rgba(233, 213, 255, 0.50)');
  } else if (glowMode === 'sun') {
    drawHighlight(ctx, c => c.arc(gx, ay, 6.8, 0, TAU), 'rgba(255, 215, 64, 0.46)');
    drawHighlight(ctx, c => c.arc(gx, ay, 4.5, 0, TAU), 'rgba(255, 255, 255, 0.50)');
  }

  // Samotná rukavice (C3 L1+ těžší obrněná rukavice s kloubovými ostny)
  const gRad = heavyGlove ? 3.8 : 2.9;
  const gFill = glowMode === 'red' ? '#ef4444'
    : (glowMode === 'plasma' ? '#a855f7'
      : (isSunAvatar ? '#ffd740' : gloveCol));
  const gHi = glowMode === 'red' ? '#fca5a5'
    : (glowMode === 'plasma' ? '#f3e8ff'
      : (isSunAvatar ? '#ffffff' : gloveHi));

  if (heavyGlove) {
    // Těžká plátová pěst s ocelovým hřebenem a nýty
    drawBox(ctx, gx - 3.6, ay - 3.8, 7.6, 7.6, 2.2, gFill, OUTLINE, 1.7, true, gHi);
    drawRivet(ctx, gx - 1.2, ay - 1.6, 0.9, '#ffffff');
    drawRivet(ctx, gx - 1.2, ay + 1.6, 0.9, '#ffffff');
    // Hroty na kloubech těžké rukavice
    for (const ky of [-2.0, 0, 2.0]) {
      drawShape(ctx, c => {
        c.moveTo(gx + 3.4, ay + ky - 1.0);
        c.lineTo(gx + 5.8, ay + ky);
        c.lineTo(gx + 3.4, ay + ky + 1.0);
        c.closePath();
      }, '#cfd8dc', OUTLINE, 1.0, false);
    }
  } else {
    drawDisk(ctx, gx, ay, gRad, gFill, OUTLINE, 1.6, true, gHi);
  }

  // Zbraň držená v ruce (šipka, energetická jiskra, temný srp)
  if (weapon === 'dart' && ySign > 0) {
    // Sluneční šipka připravená k rychlému hodu
    drawShape(ctx, c => {
      c.moveTo(gx + 10.5, ay);
      c.lineTo(gx + 2.5, ay - 2.6);
      c.lineTo(gx + 4.2, ay);
      c.lineTo(gx + 2.5, ay + 2.6);
      c.closePath();
    }, '#ffd740', OUTLINE, 1.3, false);
  } else if (weapon === 'darkBlade' || weapon === 'legendBlade') {
    // Temný srp / hvězdná čepel držená vpřed v ruce (C3 L3–5)
    const isLeg = weapon === 'legendBlade';
    const edgeCol = isLeg ? '#e879f9' : '#a855f7';
    ctx.save();
    ctx.translate(gx + 4.0, ay);
    ctx.rotate(ySign * 0.25);

    // Záře kolem temné čepele
    drawHighlight(ctx, c => c.arc(3.0, 0, isLeg ? 7.4 : 6.0, 0, TAU), 'rgba(168, 85, 247, 0.26)');

    // Zakřivená srpovitá čepel
    drawShape(ctx, c => {
      c.moveTo(-2.5, -ySign * 2.5);
      c.quadraticCurveTo(6.5, -ySign * 8.5, 11.5, ySign * 2.5);
      c.quadraticCurveTo(5.8, -ySign * 2.0, -2.0, ySign * 1.6);
      c.closePath();
    }, '#18181b', OUTLINE, 1.6, true, 1.6, 2.0);

    // Zářící fialové ostří na vnější hraně srpu
    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-0.5, -ySign * 2.8);
    ctx.quadraticCurveTo(6.2, -ySign * 7.2, 10.6, ySign * 1.8);
    ctx.stroke();

    if (isLeg) {
      drawStar(ctx, 5.2, -ySign * 3.0, 2.4, 0.9, 4, '#fef08a', null, 0, 0);
    }
    ctx.restore();
  }

  // Záblesk při střelbě z rukavic
  if (firing > 0.25 && (glowMode === 'red' || glowMode === 'plasma' || glowMode === 'sun')) {
    const fCol = glowMode === 'red' ? '#ff1744' : (glowMode === 'plasma' ? '#d946ef' : '#ffea00');
    drawStar(ctx, gx + 6.5, ay, 4.6 * firing, 1.8 * firing, 5, fCol, OUTLINE, 0.9, firing);
  }

  ctx.restore();
}

/**
 * Nakreslí hlavu/přilbu hrdiny shora (včetně zelených brýlí C3 L2 a svatozáře C1 L3)
 */
function slunecni_drawHeroHead(ctx, x, y, cfg) {
  ctx.save();
  ctx.translate(x, y);
  const { helmCol, helmHi, crestCol, hasHalo, greenGoggles, isNightLegend, isDark } = cfg;

  // C1 Lvl 3: Zářivá zlatá svatozář za hlavou Slunečního avatara
  if (hasHalo) {
    drawHighlight(ctx, c => c.arc(-2.2, 0, 12.2, 0, TAU), 'rgba(255, 215, 64, 0.34)');
    // Prstenec svatozáře s paprsky
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      ctx.save();
      ctx.translate(-2.2, 0);
      ctx.rotate(a);
      drawShape(ctx, c => {
        c.moveTo(8.2, -1.6);
        c.lineTo(13.0, 0);
        c.lineTo(8.2, 1.6);
        c.closePath();
      }, '#ffd740', OUTLINE, 1.1, false);
      ctx.restore();
    }
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(-2.2, 0, 8.8, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#ffea00';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Samotná přilba / kápě hrdiny
  if (isNightLegend) {
    // Kápě a královský noční helm Legendy noci se zahnutými hvězdnými křidélky
    for (const sd of [-1, 1]) {
      drawShape(ctx, c => {
        c.moveTo(0.5, sd * 4.8);
        c.lineTo(-4.8, sd * 9.2);
        c.lineTo(-3.2, sd * 4.0);
        c.closePath();
      }, '#581c87', OUTLINE, 1.4, false);
    }
    drawDisk(ctx, 0, 0, 6.2, '#1e1b4b', OUTLINE, 1.9, true, '#4c1d95');
    // Stříbrný srpek měsíce na čele přilby
    drawShape(ctx, c => {
      c.arc(2.4, 0, 2.6, -PI * 0.6, PI * 0.6);
      c.arc(1.2, 0, 2.0, PI * 0.52, -PI * 0.52, true);
      c.closePath();
    }, '#fef08a', OUTLINE, 1.0, false);
  } else {
    // Rytířská přilba s hřebenem / ozdobným chocholem
    drawDisk(ctx, 0, 0, 6.0, helmCol, OUTLINE, 1.9, true, helmHi);

    // Křidélka na stranách helmy pro ušlechtilý fantasy vzhled
    for (const sd of [-1, 1]) {
      drawShape(ctx, c => {
        c.moveTo(0.5, sd * 4.6);
        c.lineTo(-4.2, sd * 7.8);
        c.lineTo(-2.6, sd * 4.0);
        c.closePath();
      }, crestCol, OUTLINE, 1.3, false);
    }

    // Středový hřeben přilby
    drawBox(ctx, -6.2, -1.6, 10.6, 3.2, 1.3, crestCol, OUTLINE, 1.3, false, '#ffffff');
  }

  // C3 Lvl 2+: Zelené brýle (Nadzrak) výrazně na čele přilby
  if (greenGoggles) {
    // Kovová obroučka brýlí
    drawBox(ctx, 2.4, -4.6, 3.8, 9.2, 1.4, '#263238', OUTLINE, 1.2, false);
    // Dvě zářivě zelené čočky
    drawHighlight(ctx, c => c.arc(4.8, -2.1, 3.0, 0, TAU), 'rgba(74, 222, 128, 0.36)');
    drawHighlight(ctx, c => c.arc(4.8, 2.1, 3.0, 0, TAU), 'rgba(74, 222, 128, 0.36)');
    drawDisk(ctx, 4.6, -2.1, 1.85, '#22c55e', OUTLINE, 1.1, false, '#bbf7d0');
    drawDisk(ctx, 4.6, 2.1, 1.85, '#22c55e', OUTLINE, 1.1, false, '#bbf7d0');
    drawHighlight(ctx, c => c.arc(4.1, -2.5, 0.65, 0, TAU), '#ffffff');
    drawHighlight(ctx, c => c.arc(4.1, 1.7, 0.65, 0, TAU), '#ffffff');
  } else if (isDark || isNightLegend) {
    // Tajemné svítící oči pod hledím temného rytíře
    const eCol = isNightLegend ? '#f0abfc' : '#c084fc';
    drawDisk(ctx, 4.4, -1.9, 1.1, eCol, null, 0, false);
    drawDisk(ctx, 4.4, 1.9, 1.1, eCol, null, 0, false);
  } else if (hasHalo) {
    // Zářivé sluneční hledí Avatara
    drawBox(ctx, 3.4, -3.4, 2.2, 6.8, 0.9, '#fffde7', OUTLINE, 1.0, false);
  } else {
    // Zlatý štítek hledí základního rytíře
    drawBox(ctx, 3.6, -3.2, 2.0, 6.4, 0.8, '#38bdf8', OUTLINE, 1.0, false, '#e0f2fe');
  }

  ctx.restore();
}

/**
 * Nakreslí boční runové/plazmové dělo Runového golema (Cesta 2, úroveň 3–5)
 */
function slunecni_drawGolemCannon(ctx, ySign, cfg) {
  ctx.save();
  const {
    tier, metalCol, metalHi, glowCol, glowHi,
    u0, u2, firing
  } = cfg;

  const isDoom = tier >= 5;
  const isTerror = tier === 4;
  const rec = firing * -2.8;
  const cy = ySign * (isDoom ? 13.8 : 11.4);

  // Ramenní kloub a pancéřový nárameník golema
  drawBox(
    ctx, -7.0, cy - (isDoom ? 5.6 : 4.6),
    isDoom ? 12.2 : 10.5, isDoom ? 11.2 : 9.2, 2.8,
    metalCol, OUTLINE, 1.8, true, metalHi
  );
  drawRivet(ctx, -4.4, cy - 2.4, 1.0, '#cfd8dc');
  drawRivet(ctx, -4.4, cy + 2.4, 1.0, '#cfd8dc');

  // C2 Lvl 4 (Runová hrůza): Zelené plazmové trubky vedoucí ze zad do děla
  if (isTerror) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10.5, ySign * 6.0);
    ctx.quadraticCurveTo(-8.5, ySign * 14.5, 4.5, cy);
    ctx.stroke();

    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.strokeStyle = '#bbf7d0';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Hlaveň děla
  const bLen = isDoom ? 19.5 : 15.8;
  const bH = isDoom ? 8.2 : 6.4;
  drawBox(ctx, 2.0 + rec, cy - bH * 0.5, bLen, bH, 1.8, metalCol, OUTLINE, 1.9, true, metalHi);

  // Zářivá runová/plazmová drážka po délce hlavně
  drawBox(ctx, 5.2 + rec, cy - 1.6, bLen - 6.8, 3.2, 1.0, glowCol, OUTLINE, 1.1, false, glowHi);

  // Vedlejší cesta C1 u0 >= 1 (rudá) nebo u0 >= 2 (fialová): energetický prstenec na děle
  if (u0 >= 1) {
    const c1Col = u0 >= 2 ? '#a855f7' : '#ef4444';
    const c1Hi = u0 >= 2 ? '#f3e8ff' : '#fecaca';
    drawBox(ctx, 11.2 + rec, cy - bH * 0.5 - 0.8, 3.2, bH + 1.6, 0.8, c1Col, OUTLINE, 1.2, false, c1Hi);
  }

  // Zesílené ústí děla (při u2 >= 1 těžké okované ostny kolem ústí)
  const ux = 2.0 + bLen + rec;
  drawBox(ctx, ux - 2.2, cy - bH * 0.56, 3.6, bH * 1.12, 0.9, isDoom ? '#b45309' : '#37474f', OUTLINE, 1.5, false, isDoom ? '#fde047' : '#90a4ae');

  if (u2 >= 1) {
    for (const sy of [-bH * 0.42, bH * 0.42]) {
      drawShape(ctx, c => {
        c.moveTo(ux + 0.8, cy + sy - 1.2);
        c.lineTo(ux + 4.4, cy + sy);
        c.lineTo(ux + 0.8, cy + sy + 1.2);
        c.closePath();
      }, '#cfd8dc', OUTLINE, 1.1, false);
    }
  }

  // Záblesk výstřelu z hlavně
  if (firing > 0.2) {
    drawStar(ctx, ux + 4.2, cy, (isDoom ? 7.2 : 5.4) * firing, 2.4 * firing, 6, glowCol, OUTLINE, 1.0, ySign * 0.3);
    drawDisk(ctx, ux + 3.2, cy, 2.2 * firing, '#ffffff', null, 0, false);
  }

  ctx.restore();
}

/**
 * Nakreslí vrchol Slunečního chrámu (L4) nebo obří zářící slunce s tváří Pravého boha slunce (L5)
 */
function slunecni_drawSunDeity(ctx, isGod, firing, u1, u2) {
  ctx.save();

  // Vedlejší cesta C2 u1 >= 1: Královské vlající praporce/plášť slunce směrem k -X
  if (u1 >= 1) {
    slunecni_drawCape(ctx, {
      len: isGod ? 33.0 : 28.0,
      halfW: isGod ? 14.5 : 11.5,
      col: isGod ? '#dc2626' : '#f59e0b',
      hiCol: isGod ? '#f87171' : '#fef08a',
      trimCol: '#ffd740',
      isStarry: false,
      isTattered: false
    });
  }

  const orbR = isGod ? 15.2 : 10.6;
  const rayCount = isGod ? 12 : 8;
  const rayOuter = (isGod ? 27.5 : 19.2) + firing * 2.4;

  // Vícevrstvá záře slunce (bez zakázaného shadowBlur)
  drawHighlight(ctx, c => c.arc(0, 0, rayOuter + 4.0, 0, TAU), isGod ? 'rgba(255, 215, 64, 0.26)' : 'rgba(251, 191, 36, 0.24)');
  drawHighlight(ctx, c => c.arc(0, 0, orbR + 5.5, 0, TAU), 'rgba(255, 245, 157, 0.36)');

  // Otáčivé sluneční paprsky kolem koule (delší přední paprsek míří k +X)
  for (let i = 0; i < rayCount; i++) {
    const a = (i * TAU) / rayCount;
    const isFront = i === 0;
    const rOut = isFront ? rayOuter + 3.2 : (i % 2 === 0 ? rayOuter : rayOuter - 3.6);
    const halfAng = isGod ? 0.16 : 0.22;

    drawShape(ctx, c => {
      c.moveTo(Math.cos(a - halfAng) * (orbR - 1.5), Math.sin(a - halfAng) * (orbR - 1.5));
      c.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      c.lineTo(Math.cos(a + halfAng) * (orbR - 1.5), Math.sin(a + halfAng) * (orbR - 1.5));
      c.closePath();
    }, i % 2 === 0 ? '#ffd740' : '#ff9100', OUTLINE, 1.6, true, 1.8, 2.2);

    drawHighlight(ctx, c => {
      c.moveTo(Math.cos(a - halfAng * 0.5) * orbR, Math.sin(a - halfAng * 0.5) * orbR);
      c.lineTo(Math.cos(a) * (rOut - 2.6), Math.sin(a) * (rOut - 2.6));
      c.lineTo(Math.cos(a) * orbR, Math.sin(a) * orbR);
      c.closePath();
    }, '#fffde7');
  }

  // Vedlejší cesta C2 u1 >= 2: Modré safíry obíhající v prstenci slunce
  if (u1 >= 2) {
    for (const sa of [-1.25, 1.25, PI]) {
      drawGem(ctx, Math.cos(sa) * (orbR + 4.0), Math.sin(sa) * (orbR + 4.0), 2.5, '#2563eb', '#e0f2fe', 6, sa);
    }
  }

  // Hlavní zářící sluneční kotouč
  drawDisk(ctx, 0, 0, orbR, '#f59e0b', OUTLINE, 2.1, true, '#ffea00');
  drawHighlight(ctx, c => c.arc(-orbR * 0.16, -orbR * 0.16, orbR * 0.72, 0, TAU), '#fef08a');
  drawHighlight(ctx, c => c.arc(-orbR * 0.28, -orbR * 0.28, orbR * 0.36, 0, TAU), '#ffffff');

  if (isGod) {
    // C1 Lvl 5: Pravý bůh slunce — majestátní božská tvář na obřím slunci hledící doprava (+X)
    // Ozdobná zlatá korunka / čelenka nad tváří (na straně -X)
    drawShape(ctx, c => {
      c.moveTo(-4.0, -9.8);
      c.lineTo(-10.5, -7.2);
      c.lineTo(-7.8, -3.5);
      c.lineTo(-12.2, 0);
      c.lineTo(-7.8, 3.5);
      c.lineTo(-10.5, 7.2);
      c.lineTo(-4.0, 9.8);
      c.quadraticCurveTo(-6.2, 0, -4.0, -9.8);
      c.closePath();
    }, '#ffd740', OUTLINE, 1.5, false);
    drawGem(ctx, -7.5, 0, 2.2, '#ef4444', '#ffffff', 6, 0);

    // Kreslené obočí a zářící oči boha slunce (při u2 >= 2 smaragdově zelené oči Nadzraku)
    const eyeCol = u2 >= 2 ? '#22c55e' : '#ffffff';
    const eyeGlow = u2 >= 2 ? 'rgba(34, 197, 94, 0.50)' : 'rgba(255, 255, 255, 0.65)';
    for (const sd of [-1, 1]) {
      // Hrdé zlaté obočí
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0.2, sd * 2.4);
      ctx.lineTo(3.4, sd * 7.2);
      ctx.stroke();

      // Zářící mandlové oko
      drawHighlight(ctx, c => c.arc(3.8, sd * 4.8, 3.6, 0, TAU), eyeGlow);
      drawShape(ctx, c => {
        c.moveTo(2.0, sd * 2.8);
        c.quadraticCurveTo(6.2, sd * 4.2, 5.4, sd * 7.0);
        c.quadraticCurveTo(1.8, sd * 6.0, 2.0, sd * 2.8);
        c.closePath();
      }, eyeCol, OUTLINE, 1.3, false);
    }

    // Stylizovaný zlatý nos a klidný hrdinský výraz tváře
    drawShape(ctx, c => {
      c.moveTo(2.2, -1.3);
      c.lineTo(7.4, 0);
      c.lineTo(2.2, 1.3);
      c.closePath();
    }, '#f59e0b', OUTLINE, 1.1, false);

    // Ústa / zářící úsměv síly
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(7.0, 0, 4.4, -0.78, 0.78);
    ctx.stroke();

    // Dvě levitující zlaté sféry energie před tváří (při u2 >= 1 obrněné)
    for (const sd of [-1, 1]) {
      const ox = 16.5 + firing * 3.0;
      const oy = sd * 11.5;
      drawHighlight(ctx, c => c.arc(ox, oy, 5.2, 0, TAU), 'rgba(255, 215, 64, 0.42)');
      drawDisk(ctx, ox, oy, u2 >= 1 ? 3.5 : 2.8, '#ffea00', OUTLINE, 1.3, false, '#ffffff');
    }
  } else {
    // C1 Lvl 4: Sluneční chrám — zářící sluneční krystal a ohnivé runy na vrcholu chrámu
    drawStar(ctx, 0, 0, 6.8, 3.4, 6, '#ff6d00', OUTLINE, 1.3, 0);
    drawGem(ctx, 0, 0, 3.8, u2 >= 2 ? '#22c55e' : '#fffde7', '#ffffff', 6, 0);
    // Přední fokusovací prstenec paprsku směrem k +X
    drawDisk(ctx, 13.5 + firing * 2.5, 0, 3.2, '#ffd740', OUTLINE, 1.4, false, '#ffffff');
  }

  // Výstřelová koróna vpředu při palbě
  if (firing > 0.2) {
    drawStar(ctx, rayOuter + 2.5, 0, 6.5 * firing, 2.8 * firing, 6, '#fff59d', OUTLINE, 1.0, firing);
  }

  ctx.restore();
}

// ============================================================================
// HLAVNÍ DEFINICE VĚŽE: SLUNEČNÍ RYTÍŘ (slunecni_rytir, poloměr 21 px)
// ============================================================================

TDS.drawers.slunecni_rytir = {
  /**
   * Neotáčivý podstavec (od C1 L4 se mění na celý zlatý chrám Slunce)
   */
  base: function (ctx, up) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    if (isC1L5 || isC1L4) {
      // C1 Lvl 4–5: Celá věž se mění ve stupňovitý zlatý Sluneční chrám
      slunecni_drawTempleBase(ctx, isC1L5, u1, u2);
    } else if (isC1L3) {
      // C1 Lvl 3: Sluneční avatar — Zářivý zlatomramorový kruhový oltář se slunečními paprsky
      drawHighlight(ctx, c => c.arc(0, 0, 26.5, 0, TAU), 'rgba(255, 215, 64, 0.28)');
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 8);
        drawShape(ctx, c => {
          c.moveTo(17.5, -2.8);
          c.lineTo(24.0, 0);
          c.lineTo(17.5, 2.8);
          c.closePath();
        }, '#ffd740', OUTLINE, 1.4, false);
        ctx.restore();
      }
      drawStoneCircleBase(ctx, 20.5, '#d97706', '#f59e0b', '#fef08a', 13);
      drawStar(ctx, 0, 0, 10.5, 5.2, 8, '#ffd740', OUTLINE, 1.2, 0);
    } else if (isC2L5) {
      // C2 Lvl 5: Zhouba slizů — Masivní temně železná pevnostní deska s rudým žhavým jádrem
      drawHighlight(ctx, c => c.arc(0, 0, 29.0, 0, TAU), 'rgba(239, 68, 68, 0.26)');
      drawShape(ctx, c => polyPath(c, 0, 0, 24.0, 8, PI / 8), '#1f2937', OUTLINE, 2.2, true, 2.8, 3.4);
      drawShape(ctx, c => polyPath(c, 0, 0, 19.2, 8, PI / 8), '#374151', OUTLINE, 1.6, false);
      // Rudé žhavé kanálky kolem středu
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        ctx.save();
        ctx.rotate(a);
        drawBox(ctx, 8.0, -2.0, 12.2, 4.0, 1.0, '#dc2626', OUTLINE, 1.1, false, '#fca5a5');
        ctx.restore();
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        drawRivet(ctx, Math.cos(a) * 20.6, Math.sin(a) * 20.6, 1.3, '#ffd740');
      }
    } else if (isC2L4) {
      // C2 Lvl 4: Runová hrůza — Černá ocelová plošina se zelenými plazmovými trubkami
      drawHighlight(ctx, c => c.arc(0, 0, 26.5, 0, TAU), 'rgba(34, 197, 94, 0.24)');
      drawShape(ctx, c => polyPath(c, 0, 0, 22.8, 8, PI / 8), '#18181b', OUTLINE, 2.2, true);
      drawShape(ctx, c => polyPath(c, 0, 0, 18.0, 8, PI / 8), '#27272a', OUTLINE, 1.5, false);
      // Zelený plazmový prstenec a svorky
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 15.6, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        drawDisk(ctx, Math.cos(a) * 15.6, Math.sin(a) * 15.6, 2.4, '#4ade80', OUTLINE, 1.2, false, '#ffffff');
      }
    } else if (isC2L3) {
      // C2 Lvl 3: Runový golem — Ocelová nýtovaná kruhová deska s modrým runovým kruhem
      drawDisk(ctx, 0, 0, 21.8, '#455a64', OUTLINE, 2.2, true, '#90a4ae');
      drawDisk(ctx, 0, 0, 17.6, '#37474f', OUTLINE, 1.5, false);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        drawRivet(ctx, Math.cos(a) * 19.2, Math.sin(a) * 19.2, 1.25, '#cfd8dc');
      }
    } else if (isC3L5) {
      // C3 Lvl 5: Legenda noci — Půlnoční černofialový hvězdný podstavec s půlměsíci a hvězdami
      drawHighlight(ctx, c => c.arc(0, 0, 28.5, 0, TAU), 'rgba(147, 51, 234, 0.28)');
      drawDisk(ctx, 0, 0, 23.0, '#1e1b4b', OUTLINE, 2.2, true, '#4c1d95');
      drawDisk(ctx, 0, 0, 18.8, '#0f172a', OUTLINE, 1.5, false);

      // Zlatý nebeský prstenec a drobné hvězdy
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 16.2, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        drawStar(ctx, Math.cos(a) * 19.6, Math.sin(a) * 19.6, 2.8, 1.1, 4, '#fef08a', OUTLINE, 0.9, a);
      }
    } else if (isC3L4) {
      // C3 Lvl 4: Temný šampion — Obsidiánový kámen obklopený fialovými plameny
      drawHighlight(ctx, c => c.arc(0, 0, 26.5, 0, TAU), 'rgba(168, 85, 247, 0.26)');
      drawStoneCircleBase(ctx, 21.5, '#1f2937', '#312e81', '#6b21a8', 34);
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        slunecni_drawFlame(ctx, Math.cos(a) * 19.5, Math.sin(a) * 19.5, 4.0, a, '#7e22ce', '#d946ef', '#fae8ff');
      }
    } else if (isC3L3) {
      // C3 Lvl 3: Temný rytíř — Tmavý břidlicový podstavec s fialovými runovými kameny
      drawStoneCircleBase(ctx, 21.0, '#1f2937', '#374151', '#6b7280', 33);
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        drawGem(ctx, Math.cos(a) * 17.5, Math.sin(a) * 17.5, 2.1, '#9333ea', '#f3e8ff', 4, a);
      }
    } else {
      // Základní sluneční mramorový podstavec rytíře (úrovně 0–2)
      drawStoneCircleBase(ctx, 20.0, '#b45309', '#d97706', '#fde68a', 11);
      // Zlatý erb slunce uprostřed podstavce
      drawDisk(ctx, 0, 0, 12.2, '#fef3c7', OUTLINE, 1.3, false, '#ffffff');
      drawStar(ctx, 0, 0, 8.8, 4.4, 8, '#fbbf24', OUTLINE, 1.1, 0);

      // Drobné znaky cest 1–2 na okraji podstavce
      if (u0 >= 1) {
        drawGem(ctx, 17.2, 0, 2.0, u0 >= 2 ? '#a855f7' : '#ef4444', '#ffffff', 6, 0);
      }
      if (u1 >= 2) {
        drawGem(ctx, -17.2, 0, 2.0, '#2563eb', '#e0f2fe', 6, 0);
      }
    }

    ctx.restore();
  },

  /**
   * Otáčivá postava hrdiny / boha slunce / runového golema (úhel 0 míří doprava k +X)
   */
  turret: function (ctx, up, s) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;
    const state = s || {};
    const firing = state.firing || 0;
    const buffed = Boolean(state.buffed);

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // Aura posílení (buffed)
    if (buffed) {
      drawHighlight(ctx, c => c.arc(0, 0, 23.0, 0, TAU), 'rgba(244, 114, 182, 0.24)');
    }

    // ========================================================================
    // CESTA 1, ÚROVEŇ 4–5: SLUNEČNÍ CHRÁM A PRAVÝ BŮH SLUNCE
    // ========================================================================
    if (isC1L4 || isC1L5) {
      slunecni_drawSunDeity(ctx, isC1L5, firing, u1, u2);
      ctx.restore();
      return;
    }

    // ========================================================================
    // CESTA 2, ÚROVEŇ 3–5: RUNOVÝ GOLEM / RUNOVÁ HRŮZA / ZHOUBA SLIZŮ
    // ========================================================================
    if (isC2L3 || isC2L4 || isC2L5) {
      const isDoom = isC2L5;
      const isTerror = isC2L4;

      const metalCol = isDoom ? '#1f2937' : (isTerror ? '#18181b' : '#546e7a');
      const metalHi = isDoom ? '#4b5563' : (isTerror ? '#3f3f46' : '#b0bec5');
      const glowCol = isDoom ? '#ef4444' : (isTerror ? '#22c55e' : '#38bdf8');
      const glowHi = isDoom ? '#fef08a' : (isTerror ? '#bbf7d0' : '#e0f2fe');
      const trimCol = isDoom ? '#ffb300' : (isTerror ? '#3f3f46' : '#78909c');

      ctx.translate(-firing * 1.6, 0);

      // Zadní reaktor / runové válce na zádech golema (-X)
      if (isDoom) {
        // Obří pancéřový plášť a energetické chladiče Zhouby slizů
        drawHighlight(ctx, c => c.arc(0, 0, 24.5, 0, TAU), 'rgba(239, 68, 68, 0.24)');
        drawBox(ctx, -17.5, -13.5, 13.0, 27.0, 4.5, '#111827', OUTLINE, 2.0, true, '#374151');
        // Zlaté ostnaté hřebeny na zádech
        for (const ry of [-9.5, 0, 9.5]) {
          drawBox(ctx, -19.5, ry - 2.0, 6.2, 4.0, 1.0, '#b45309', OUTLINE, 1.3, false, '#fde047');
        }
      } else if (isTerror) {
        // Dvě velké zářící zelené plazmové nádoby na zádech Runové hrůzy
        for (const sd of [-1, 1]) {
          drawBox(ctx, -16.0, sd * 6.2 - 3.6, 10.5, 7.2, 2.8, '#27272a', OUTLINE, 1.7, true, '#52525b');
          drawBox(ctx, -14.2, sd * 6.2 - 2.0, 6.8, 4.0, 1.4, '#22c55e', OUTLINE, 1.1, false, '#bbf7d0');
        }
      } else {
        // Runový krystalový batoh Runového golema
        drawBox(ctx, -14.0, -8.5, 9.0, 17.0, 3.0, '#37474f', OUTLINE, 1.7, true, '#78909c');
        drawGem(ctx, -9.8, 0, 3.2, '#38bdf8', '#ffffff', 6, 0);
      }

      // Obě boční děla golema (respektuje vedlejší cestu C1 u0 a C3 u2)
      const cannonCfg = {
        tier: mp.level, metalCol, metalHi, glowCol, glowHi, u0, u2, firing
      };
      slunecni_drawGolemCannon(ctx, -1, cannonCfg);
      slunecni_drawGolemCannon(ctx, 1, cannonCfg);

      // Mohutný ocelový trup golema
      const bw = isDoom ? 19.5 : 15.8;
      const bh = isDoom ? 23.0 : 18.6;
      drawBox(ctx, -bw * 0.55, -bh * 0.5, bw, bh, 4.8, metalCol, OUTLINE, 2.1, true, metalHi);

      // Ozdobné obrubové pláty a nýty na trupu
      drawBox(ctx, -bw * 0.42, -bh * 0.36, bw * 0.82, bh * 0.72, 3.2, trimCol, OUTLINE, 1.4, false);
      drawBox(ctx, -bw * 0.34, -bh * 0.28, bw * 0.66, bh * 0.56, 2.4, metalCol, OUTLINE, 1.2, false);

      // Modré kamení z C2 L2 (vždy u1 >= 3) vsazené po stranách hrudi golema
      drawGem(ctx, 3.5, -bh * 0.36, 2.1, '#2563eb', '#e0f2fe', 6, 0);
      drawGem(ctx, 3.5, bh * 0.36, 2.1, '#2563eb', '#e0f2fe', 6, 0);

      // Středové energetické jádro golema (u Zhouby slizů obří zářící rudé jádro!)
      if (isDoom) {
        drawHighlight(ctx, c => c.arc(-2.5, 0, 8.8, 0, TAU), 'rgba(239, 68, 68, 0.48)');
        drawDisk(ctx, -2.5, 0, 6.2, '#b91c1c', OUTLINE, 1.8, false, '#ff5252');
        drawStar(ctx, -2.5, 0, 4.8, 2.4, 6, '#ff9100', OUTLINE, 1.0, 0.2);
        drawDisk(ctx, -3.2, -0.8, 2.2, '#fffde7', null, 0, false);
      } else {
        drawHighlight(ctx, c => c.arc(-2.2, 0, 5.6, 0, TAU), isTerror ? 'rgba(34, 197, 94, 0.42)' : 'rgba(56, 189, 248, 0.38)');
        drawGem(ctx, -2.2, 0, 3.8, glowCol, '#ffffff', 6, 0);
      }

      // Hlava golema vpředu (+X) s hledím (při vedlejší cestě u2 >= 2 jasně zelené brýle Nadzraku)
      const hx = isDoom ? 6.2 : 4.8;
      drawBox(ctx, hx - 4.4, -5.2, 9.2, 10.4, 3.0, metalCol, OUTLINE, 1.9, true, metalHi);
      if (isDoom) {
        // Zlaté rohy na přilbě Zhouby slizů
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(hx - 1.5, sd * 4.6);
            c.lineTo(hx + 4.8, sd * 8.6);
            c.lineTo(hx + 2.2, sd * 3.8);
            c.closePath();
          }, '#ffd740', OUTLINE, 1.3, false);
        }
      }
      if (u2 >= 2) {
        // Vedlejší cesta C3 L2: Zelené brýle Nadzraku na hlavě golema
        drawDisk(ctx, hx + 3.2, -2.2, 1.9, '#22c55e', OUTLINE, 1.1, false, '#ffffff');
        drawDisk(ctx, hx + 3.2, 2.2, 1.9, '#22c55e', OUTLINE, 1.1, false, '#ffffff');
      } else {
        // Svítící runové hledí golema
        drawBox(ctx, hx + 2.0, -3.4, 2.4, 6.8, 0.9, glowCol, OUTLINE, 1.1, false, '#ffffff');
      }

      ctx.restore();
      return;
    }

    // ========================================================================
    // POSTAVA HRDINY: ZÁKLAD, C1 L1–3 (AVATAR), C3 L1–5 (TEMNÝ RYTÍŘ / LEGENDA)
    // ========================================================================
    const isDarkTier = isC3L3 || isC3L4 || isC3L5;

    // 1. Paleta barev zbroje, pláště a zbraní podle stupně vylepšení
    let armorCol = '#2563eb';
    let armorHi = '#60a5fa';
    let pauldronCol = '#fbbf24';
    let pauldronHi = '#fef08a';
    let capeCol = '#dc2626';
    let capeHi = '#f87171';
    let capeTrim = '#ffd740';
    let helmCol = '#f59e0b';
    let helmHi = '#fef08a';
    let crestCol = '#dc2626';
    let gloveCol = '#f59e0b';
    let gloveHi = '#fde68a';

    if (isC1L3) {
      // C1 Lvl 3: Sluneční avatar — celozlatá zářivá zbroj a bílý/zlatý plášť
      armorCol = '#f59e0b'; armorHi = '#ffff8d';
      pauldronCol = '#ffd740'; pauldronHi = '#ffffff';
      capeCol = '#fffbeb'; capeHi = '#ffffff'; capeTrim = '#ffd740';
      helmCol = '#ffd740'; helmHi = '#ffffff'; crestCol = '#ff6d00';
      gloveCol = '#ffd740'; gloveHi = '#ffffff';
    } else if (isC3L3) {
      // C3 Lvl 3: Temný rytíř — černá ocelová zbroj a temně purpurový plášť
      armorCol = '#1f2937'; armorHi = '#4b5563';
      pauldronCol = '#111827'; pauldronHi = '#374151';
      capeCol = '#3b0764'; capeHi = '#6b21a8'; capeTrim = '#9333ea';
      helmCol = '#111827'; helmHi = '#4b5563'; crestCol = '#9333ea';
      gloveCol = '#1f2937'; gloveHi = '#6b7280';
    } else if (isC3L4) {
      // C3 Lvl 4: Temný šampion — obsidiánová zbroj a planoucí fialová ramena
      armorCol = '#18181b'; armorHi = '#3f3f46';
      pauldronCol = '#3b0764'; pauldronHi = '#7e22ce';
      capeCol = '#1e1b4b'; capeHi = '#581c87'; capeTrim = '#d946ef';
      helmCol = '#18181b'; helmHi = '#52525b'; crestCol = '#d946ef';
      gloveCol = '#27272a'; gloveHi = '#71717a';
    } else if (isC3L5) {
      // C3 Lvl 5: Legenda noci — černofialová hvězdná zbroj a kosmický plášť
      armorCol = '#0f172a'; armorHi = '#312e81';
      pauldronCol = '#4c1d95'; pauldronHi = '#a855f7';
      capeCol = '#1e1b4b'; capeHi = '#4c1d95'; capeTrim = '#fde047';
      helmCol = '#1e1b4b'; helmHi = '#6d28d9'; crestCol = '#fef08a';
      gloveCol = '#312e81'; gloveHi = '#818cf8';
    }

    // Aura u vyšších stupňů postavy
    if (isC1L3) {
      drawHighlight(ctx, c => c.arc(0, 0, 22.0, 0, TAU), 'rgba(255, 215, 64, 0.25)');
    } else if (isC3L5) {
      drawHighlight(ctx, c => c.arc(0, 0, 24.0, 0, TAU), 'rgba(147, 51, 234, 0.24)');
    }

    // 2. Plášť hrdiny (C2 L1+ výrazně delší plášť; C3 L5 široký hvězdný plášť)
    const capeLen = isC3L5 ? (u1 >= 1 ? 30.0 : 26.0) : (u1 >= 1 ? 24.5 : 15.8);
    const capeHalfW = isC3L5 ? 14.5 : (u1 >= 1 ? 10.6 : 8.6);
    slunecni_drawCape(ctx, {
      len: capeLen,
      halfW: capeHalfW,
      col: capeCol,
      hiCol: capeHi,
      trimCol: capeTrim,
      isStarry: isC3L5,
      isTattered: isDarkTier
    });

    // 3. Paže, rukavice a zbraně hrdiny (L + P)
    const glowMode = isC1L3 ? 'sun' : (u0 >= 2 ? 'plasma' : (u0 >= 1 ? 'red' : 'none'));
    const weaponType = isC3L5 ? 'legendBlade'
      : ((isC3L3 || isC3L4) ? 'darkBlade'
        : (glowMode === 'none' ? 'dart' : 'none'));

    const armCfg = {
      armCol: armorCol,
      armHi: armorHi,
      gloveCol: gloveCol,
      gloveHi: gloveHi,
      heavyGlove: u2 >= 1,
      blueGem: u1 >= 2,
      glowMode: glowMode,
      weapon: weaponType,
      firing: firing,
      isSunAvatar: isC1L3
    };
    slunecni_drawArm(ctx, -1, armCfg);
    slunecni_drawArm(ctx, 1, armCfg);

    // 4. Hrdinský trup a rytířské nárameníky
    drawShape(ctx, c => {
      c.moveTo(4.2, -9.2);
      c.quadraticCurveTo(-5.8, -10.8, -8.2, -6.2);
      c.lineTo(-7.2, 0);
      c.lineTo(-8.2, 6.2);
      c.quadraticCurveTo(-5.8, 10.8, 4.2, 9.2);
      c.quadraticCurveTo(6.6, 0, 4.2, -9.2);
      c.closePath();
    }, armorCol, OUTLINE, 2.0, true);

    drawHighlight(ctx, c => {
      c.moveTo(3.2, -7.2);
      c.quadraticCurveTo(-4.2, -8.2, -6.2, -4.4);
      c.lineTo(-5.0, -0.4);
      c.lineTo(2.4, -0.8);
      c.closePath();
    }, armorHi);

    // Nárameníky po stranách ramen
    for (const sd of [-1, 1]) {
      drawShape(ctx, c => {
        c.ellipse(-0.6, sd * 8.6, 5.2, 3.8, sd * 0.2, 0, TAU);
      }, pauldronCol, OUTLINE, 1.7, true, 1.5, 2.0);
      drawHighlight(ctx, c => c.ellipse(-1.4, sd * 8.6 - 0.8, 2.8, 1.7, sd * 0.2, 0, TAU), pauldronHi);

      // C3 Lvl 4–5: Fialové plameny šlehající z ramen Temného šampiona (a hvězdné plameny u Legendy noci)
      if (isC3L4 || isC3L5) {
        slunecni_drawFlame(
          ctx, -1.8, sd * 10.4, isC3L5 ? 5.2 : 4.8,
          sd * 1.95 + PI * 0.5,
          isC3L5 ? '#581c87' : '#7e22ce',
          isC3L5 ? '#c084fc' : '#d946ef',
          '#ffffff'
        );
      }
    }

    // Zlatý znak slunce nebo hvězdy na hrudi
    if (isC3L5) {
      drawStar(ctx, 2.2, 0, 3.0, 1.3, 4, '#fef08a', OUTLINE, 0.9, 0);
    } else if (!isDarkTier) {
      drawStar(ctx, 2.2, 0, 3.2, 1.5, 6, '#ffd740', OUTLINE, 0.9, 0);
    }

    // 5. Hlava hrdiny s přilbou, svatozáří (C1 L3) nebo zelenými brýlemi (C3 L2+)
    slunecni_drawHeroHead(ctx, 0.6, 0, {
      helmCol: helmCol,
      helmHi: helmHi,
      crestCol: crestCol,
      hasHalo: isC1L3,
      greenGoggles: u2 >= 2,
      isNightLegend: isC3L5,
      isDark: isC3L3 || isC3L4
    });

    ctx.restore();
  }
};

// ============================================================================
// STŘELY SLUNEČNÍHO RYTÍŘE (míří doprava kolem 0,0, do 48×48 px, bez přechodů)
// ============================================================================

Object.assign(TDS.projectileDrawers, {
  /**
   * Sluneční šipka (rychlá rytířská vrhací šipka, délka ~22 px)
   */
  sunDart: function (ctx) {
    ctx.save();

    // Měkký stín šipky vpravo dole
    ctx.save();
    ctx.translate(1.2, 1.6);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.moveTo(11.0, 0);
    ctx.lineTo(2.0, -4.0);
    ctx.lineTo(3.2, -1.5);
    ctx.lineTo(-10.5, -3.8);
    ctx.lineTo(-8.2, 0);
    ctx.lineTo(-10.5, 3.8);
    ctx.lineTo(3.2, 1.5);
    ctx.lineTo(2.0, 4.0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Modrozlaté letky vzadu (-X)
    drawShape(ctx, c => {
      c.moveTo(-2.5, -1.4);
      c.lineTo(-10.5, -4.0);
      c.lineTo(-8.2, 0);
      c.lineTo(-10.5, 4.0);
      c.lineTo(-2.5, 1.4);
      c.closePath();
    }, '#2563eb', OUTLINE, 1.4, false);
    drawHighlight(ctx, c => {
      c.moveTo(-3.2, -1.2);
      c.lineTo(-9.0, -3.0);
      c.lineTo(-7.6, -0.5);
      c.closePath();
    }, '#93c5fd');

    // Zlatý dřík šipky
    drawBox(ctx, -7.8, -1.6, 12.2, 3.2, 1.0, '#f59e0b', OUTLINE, 1.3, false, '#fef08a');

    // Ostrá lesklá špička šipky (+X)
    drawShape(ctx, c => {
      c.moveTo(11.0, 0);
      c.lineTo(2.2, -4.0);
      c.lineTo(4.0, 0);
      c.lineTo(2.2, 4.0);
      c.closePath();
    }, '#fbbf24', OUTLINE, 1.5, false);
    drawHighlight(ctx, c => {
      c.moveTo(9.8, 0);
      c.lineTo(3.4, -2.8);
      c.lineTo(4.6, -0.3);
      c.closePath();
    }, '#ffffff');

    ctx.restore();
  },

  /**
   * Rudý světelný paprsek (C1 Lvl 1, délka ~28 px, bez přechodů)
   */
  sunLaser: function (ctx) {
    ctx.save();

    // Vnější průsvitná rudá aura paprsku
    drawHighlight(ctx, c => rr(c, -14.5, -5.2, 29.5, 10.4, 5.2), 'rgba(239, 68, 68, 0.34)');

    // Hlavní rudý energetický paprsek se špičkou doprava (+X)
    drawShape(ctx, c => {
      c.moveTo(-13.5, -2.2);
      c.lineTo(7.5, -3.4);
      c.lineTo(14.5, 0);
      c.lineTo(7.5, 3.4);
      c.lineTo(-13.5, 2.2);
      c.quadraticCurveTo(-15.0, 0, -13.5, -2.2);
      c.closePath();
    }, '#dc2626', OUTLINE, 1.5, false);

    // Jasně korálová střední vrstva
    drawHighlight(ctx, c => {
      c.moveTo(-11.5, -1.5);
      c.lineTo(7.8, -2.1);
      c.lineTo(12.2, 0);
      c.lineTo(7.8, 2.1);
      c.lineTo(-11.5, 1.5);
      c.closePath();
    }, '#ff5252');

    // Žhavé bíložluté jádro laseru
    drawHighlight(ctx, c => rr(c, -10.0, -1.0, 20.0, 2.0, 1.0), '#fffde7');

    // Jiskřící hrot paprsku
    drawStar(ctx, 11.5, 0, 4.4, 1.6, 4, '#fef08a', null, 0, 0);

    ctx.restore();
  },

  /**
   * Fialová plazmová střela (C1 Lvl 2, délka ~26 px, bez přechodů)
   */
  sunPlasma: function (ctx) {
    ctx.save();

    // Fialová plazmová aura
    drawHighlight(ctx, c => c.ellipse(0, 0, 14.5, 6.8, 0, 0, TAU), 'rgba(168, 85, 247, 0.34)');

    // Tvar pulzujícího plazmového výboje
    drawShape(ctx, c => {
      c.moveTo(13.0, 0);
      c.quadraticCurveTo(6.5, -5.6, -2.5, -4.6);
      c.lineTo(-13.0, -2.2);
      c.lineTo(-9.2, 0);
      c.lineTo(-13.0, 2.2);
      c.lineTo(-2.5, 4.6);
      c.quadraticCurveTo(6.5, 5.6, 13.0, 0);
      c.closePath();
    }, '#7e22ce', OUTLINE, 1.5, false);

    // Jasná purpurová vnitřní vrstva
    drawHighlight(ctx, c => {
      c.moveTo(10.8, 0);
      c.quadraticCurveTo(5.2, -3.8, -2.2, -3.0);
      c.lineTo(-9.2, 0);
      c.lineTo(-2.2, 3.0);
      c.quadraticCurveTo(5.2, 3.8, 10.8, 0);
      c.closePath();
    }, '#d946ef');

    // Elektrický plazmový výboj uvnitř střely a bílé jádro
    drawLightningArc(ctx, -8.5, 0, 9.5, 0, 5, 1.8, '#fae8ff', 1.5, 707);
    drawDisk(ctx, 4.0, 0, 2.4, '#ffffff', null, 0, false);

    ctx.restore();
  },

  /**
   * Sluneční koule (průměr 12 px + jemné plaménky, bez přechodů)
   */
  sunBlast: function (ctx) {
    ctx.save();

    // Zářivý plochý světelný prstenec kolem koule
    drawHighlight(ctx, c => c.arc(0, 0, 8.6, 0, TAU), 'rgba(255, 193, 7, 0.34)');

    // Krátká ohnivá koróna (8 hrotů kolem 12px koule)
    drawStar(ctx, 0, 0, 8.2, 5.4, 8, '#ff9100', OUTLINE, 1.2, 0);

    // Samotná sluneční koule o průměru 12 px (poloměr 6 px)
    drawShape(ctx, c => c.arc(0, 0, 6.0, 0, TAU), '#f59e0b', OUTLINE, 1.6, true, 1.3, 1.6);

    // Vrstvené odlesky shora zleva
    drawHighlight(ctx, c => c.arc(-0.7, -0.7, 4.4, 0, TAU), '#ffea00');
    drawHighlight(ctx, c => c.arc(-1.5, -1.5, 2.6, 0, TAU), '#fef9c3');
    drawHighlight(ctx, c => c.arc(-2.1, -2.1, 1.2, 0, TAU), '#ffffff');

    ctx.restore();
  },

  /**
   * Obří slunce (průměr 30 px vč. paprsků: poloměr 15 px, bez přechodů)
   */
  sunOrb: function (ctx) {
    ctx.save();

    // Plochá zářivá sluneční aura (vejde se do 48×48 px)
    drawHighlight(ctx, c => c.arc(0, 0, 18.0, 0, TAU), 'rgba(255, 193, 7, 0.30)');
    drawHighlight(ctx, c => c.arc(0, 0, 14.5, 0, TAU), 'rgba(255, 238, 88, 0.34)');

    // Deseticípá zářivá koróna o průměru 30 px (vnější poloměr 15 px)
    drawStar(ctx, 0, 0, 15.0, 10.2, 10, '#ff6d00', OUTLINE, 1.6, 0);
    drawStar(ctx, 0, 0, 13.6, 9.2, 10, '#ffd740', null, 0, PI / 10);

    // Hlavní sluneční kotouč se stínem
    drawShape(ctx, c => c.arc(0, 0, 10.2, 0, TAU), '#f59e0b', OUTLINE, 1.8, true, 1.6, 2.0);

    // Vrstvené odlesky uvnitř žhavého slunce
    drawHighlight(ctx, c => c.arc(-1.0, -1.0, 7.8, 0, TAU), '#ffea00');
    drawHighlight(ctx, c => c.arc(-2.2, -2.2, 5.0, 0, TAU), '#fef9c3');
    drawHighlight(ctx, c => c.arc(-3.2, -3.2, 2.4, 0, TAU), '#ffffff');

    // Drobné obíhající sluneční jiskry
    drawDisk(ctx, 16.5, -5.5, 1.3, '#fff59d', OUTLINE, 0.8, false);
    drawDisk(ctx, -15.5, 6.2, 1.2, '#ffab00', OUTLINE, 0.8, false);

    ctx.restore();
  },

  /**
   * Kritická rudá hvězda (ostrá zářící hvězda, bez přechodů)
   */
  sunCrit: function (ctx) {
    ctx.save();

    // Jasná rudá aura kritického zásahu
    drawHighlight(ctx, c => c.arc(0, 0, 13.0, 0, TAU), 'rgba(239, 68, 68, 0.34)');

    // Zadní zlatooranžové špice (posunuté o půl úhlu)
    drawStar(ctx, 0, 0, 11.2, 4.4, 5, '#ff9100', OUTLINE, 1.3, PI / 5);

    // Hlavní ostrá pěticípá rudá hvězda (přední hrot míří doprava k +X)
    drawStar(ctx, 0, 0, 13.2, 4.8, 5, '#dc2626', OUTLINE, 1.6, 0);

    // Vrstvený jasný odlesk uvnitř hvězdy
    drawStar(ctx, -0.4, -0.4, 8.6, 3.2, 5, '#ff5252', null, 0, 0);
    drawStar(ctx, -0.6, -0.6, 4.8, 1.8, 5, '#fef08a', null, 0, 0);
    drawDisk(ctx, -0.8, -0.8, 1.6, '#ffffff', null, 0, false);

    ctx.restore();
  },

  /**
   * Temný srp (C3 Lvl 3–5, průměr 20 px, ostří míří doprava k +X, bez přechodů)
   */
  darkBlade: function (ctx) {
    ctx.save();

    // Fialová temná aura za srpem
    drawHighlight(ctx, c => c.arc(0, 0, 12.2, 0, TAU), 'rgba(147, 51, 234, 0.30)');

    // Měkký stín vpravo dole
    ctx.save();
    ctx.translate(1.4, 1.8);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.arc(-1.0, 0, 10.2, -PI * 0.64, PI * 0.64);
    ctx.quadraticCurveTo(3.5, 0, -1.0 + Math.cos(-PI * 0.64) * 10.2, Math.sin(-PI * 0.64) * 10.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Temné tělo půlměsíčitého srpu (celková výška ~20 px, ostří vpravo na +X)
    drawShape(ctx, c => {
      c.arc(-1.2, 0, 10.2, -PI * 0.66, PI * 0.66);
      c.quadraticCurveTo(3.2, 0, -1.2 + Math.cos(-PI * 0.66) * 10.2, Math.sin(-PI * 0.66) * 10.2);
      c.closePath();
    }, '#18181b', OUTLINE, 1.7, false);

    // Zářící fialová čepel podél vnějšího ostří srpu
    drawHighlight(ctx, c => {
      c.arc(-1.2, 0, 9.2, -PI * 0.56, PI * 0.56);
      c.arc(-2.8, 0, 7.8, PI * 0.52, -PI * 0.52, true);
      c.closePath();
    }, '#a855f7');

    // Ostrý bílofialový odlesk na horní části ostří (světlo shora zleva)
    drawHighlight(ctx, c => {
      c.arc(-1.2, 0, 8.6, -PI * 0.50, -0.05);
      c.arc(-2.4, 0, 7.4, -0.08, -PI * 0.48, true);
      c.closePath();
    }, '#f5d0fe');

    // Drobná hvězdná jiskra u středu ostří
    drawStar(ctx, 7.4, -2.2, 2.8, 0.9, 4, '#ffffff', null, 0, 0);

    ctx.restore();
  }
});

// ============================================================================
// POMOCNÉ FUNKCE PRO VĚŽ MOŘSKÁ VÍLA (morska_vila, poloměr 19 px)
// ============================================================================

/**
 * Nakreslí stylizované stočené chapadlo vyrůstající směrem ven (C1 Lvl 3–5)
 */
function morska_drawTentacle(ctx, x, y, rot, len, thick, mainCol, hiCol, suckerCol, glowSuckers) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Vnější bioluminiscenční záře u Pána propasti (C1 Lvl 5)
  if (glowSuckers) {
    drawHighlight(ctx, c => {
      c.moveTo(0, -thick * 0.9);
      c.quadraticCurveTo(len * 0.55, -thick * 1.45, len, -thick * 0.35);
      c.quadraticCurveTo(len * 0.55, thick * 1.05, 0, thick * 0.9);
      c.closePath();
    }, 'rgba(56, 189, 248, 0.24)');
  }

  // Zakřivené tělo chapadla se stínem
  drawShape(ctx, c => {
    c.moveTo(0, -thick * 0.55);
    c.quadraticCurveTo(len * 0.45, -thick * 0.85, len * 0.82, -thick * 0.35);
    c.quadraticCurveTo(len * 1.05, -thick * 0.10, len, thick * 0.22);
    c.quadraticCurveTo(len * 0.78, thick * 0.45, len * 0.52, thick * 0.18);
    c.quadraticCurveTo(len * 0.24, thick * 0.35, 0, thick * 0.55);
    c.closePath();
  }, mainCol, OUTLINE, 1.6, true, 1.8, 2.2);

  // Odlesk horního hřbetu chapadla
  drawHighlight(ctx, c => {
    c.moveTo(1.2, -thick * 0.38);
    c.quadraticCurveTo(len * 0.46, -thick * 0.62, len * 0.80, -thick * 0.22);
    c.quadraticCurveTo(len * 0.45, -thick * 0.18, 1.2, -thick * 0.05);
    c.closePath();
  }, hiCol);

  // Řada přísavek podél vnitřního oblouku chapadla
  const count = 3;
  for (let i = 0; i < count; i++) {
    const t = 0.24 + i * 0.24;
    const sx = len * t;
    const sy = thick * (0.28 - i * 0.06);
    const sr = Math.max(1.0, thick * (0.26 - i * 0.04));
    if (glowSuckers) {
      drawHighlight(ctx, c => c.arc(sx, sy, sr * 1.75, 0, TAU), 'rgba(34, 211, 238, 0.42)');
    }
    drawDisk(ctx, sx, sy, sr, suckerCol, OUTLINE, 0.9, false, '#ffffff');
  }

  ctx.restore();
}

/**
 * Nakreslí stylizovanou vějířovitou mořskou mušli (čelenka, ramena i pódium)
 */
function morska_drawShell(ctx, x, y, r, rot, baseCol, hiCol, rimCol, glowCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Volitelná světelná aura kolem kouzelné mušle
  if (glowCol) {
    drawHighlight(ctx, c => c.arc(0, 0, r * 1.48, 0, TAU), glowCol);
  }

  // Vějířovitý obrys lastury (špička pantu na -X, zvlněný okraj na +X)
  drawShape(ctx, c => {
    c.moveTo(-r * 0.85, -r * 0.28);
    c.lineTo(-r * 0.85, r * 0.28);
    c.lineTo(r * 0.35, r * 0.95);
    c.quadraticCurveTo(r * 0.95, r * 0.58, r * 0.85, r * 0.25);
    c.quadraticCurveTo(r * 1.05, 0, r * 0.85, -r * 0.25);
    c.quadraticCurveTo(r * 0.95, -r * 0.58, r * 0.35, -r * 0.95);
    c.closePath();
  }, baseCol, OUTLINE, r > 6 ? 1.8 : 1.2, r > 4, 1.8, 2.2);

  // Horní perleťový odlesk mušle
  drawHighlight(ctx, c => {
    c.moveTo(-r * 0.55, -r * 0.16);
    c.lineTo(r * 0.32, -r * 0.72);
    c.quadraticCurveTo(r * 0.72, -r * 0.35, r * 0.65, -r * 0.04);
    c.closePath();
  }, hiCol);

  // Žebrování lastury rozbíhající se od pantu
  ctx.strokeStyle = rimCol || 'rgba(17, 17, 17, 0.38)';
  ctx.lineWidth = r > 8 ? 1.3 : 0.85;
  ctx.lineCap = 'round';
  for (const ang of [-0.46, 0, 0.46]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, 0);
    ctx.lineTo(Math.cos(ang) * r * 0.74, Math.sin(ang) * r * 0.74);
    ctx.stroke();
  }

  // Pant lastury
  drawDisk(ctx, -r * 0.75, 0, Math.max(1.1, r * 0.22), hiCol, OUTLINE, 0.9, false, '#ffffff');

  ctx.restore();
}

/**
 * Nakreslí drobnou geometrickou hudební notu (čisté tvary, žádný text ani emoji)
 */
function morska_drawNote(ctx, x, y, scale, col, hiCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Měkká světelná záře kolem noty
  drawHighlight(ctx, c => c.arc(0, 0, 5.2, 0, TAU), 'rgba(244, 114, 182, 0.30)');

  // Nožička a vlající praporek noty
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(1.6, 1.4);
  ctx.lineTo(1.6, -5.0);
  ctx.quadraticCurveTo(5.0, -4.2, 4.4, -1.6);
  ctx.stroke();

  ctx.strokeStyle = col;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Oválná hlavička noty
  drawShape(ctx, c => c.ellipse(-0.2, 1.8, 2.5, 1.8, -0.35, 0, TAU), col, OUTLINE, 1.2, false);
  drawHighlight(ctx, c => c.arc(-0.8, 1.3, 0.9, 0, TAU), hiCol || '#ffffff');

  ctx.restore();
}

/**
 * Nakreslí větvící se mořský korál na podstavec nebo do koruny Pána propasti
 */
function morska_drawCoralBranch(ctx, x, y, rot, len, col, hiCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  drawShape(ctx, c => {
    c.moveTo(0, -1.6);
    c.lineTo(len * 0.45, -1.4);
    c.lineTo(len * 0.72, -len * 0.42);
    c.lineTo(len * 0.86, -len * 0.30);
    c.lineTo(len * 0.62, -0.4);
    c.lineTo(len, 0);
    c.lineTo(len * 0.62, 0.7);
    c.lineTo(len * 0.82, len * 0.38);
    c.lineTo(len * 0.66, len * 0.48);
    c.lineTo(len * 0.42, 1.4);
    c.lineTo(0, 1.6);
    c.closePath();
  }, col, OUTLINE, 1.2, false);

  drawHighlight(ctx, c => {
    c.moveTo(1.0, -0.8);
    c.lineTo(len * 0.82, -0.2);
    c.lineTo(1.0, 0.2);
    c.closePath();
  }, hiCol);

  ctx.restore();
}

/**
 * Nakreslí vířivé vodní proudy na hladině (C2 Lvl 3–5)
 */
function morska_drawWaterVortex(ctx, r, colMain, colFoam, strands) {
  ctx.save();
  const count = strands || 4;
  for (let i = 0; i < count; i++) {
    const a0 = (i * TAU) / count;
    ctx.strokeStyle = colMain;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const rad = r * (0.46 + t * 0.54);
      const ang = a0 + t * 1.45;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Bílá pěnová linka na hřebenu proudu
    ctx.strokeStyle = colFoam;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let s = 3; s <= 11; s++) {
      const t = s / 12;
      const rad = r * (0.46 + t * 0.54);
      const ang = a0 + t * 1.45;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (s === 3) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Nakreslí obří zářící lasturu sloužící jako pódium (C3 Lvl 5 Poslední harmonie)
 */
function morska_drawStageShell(ctx, u0, u1) {
  ctx.save();

  // Velkolepá perleťovo-růžová záře pod pódiem (do r = 36.5 px)
  drawHighlight(ctx, c => c.arc(0, 0, 36.5, 0, TAU), 'rgba(244, 114, 182, 0.25)');
  drawHighlight(ctx, c => c.arc(0, 0, 30.0, 0, TAU), 'rgba(254, 240, 138, 0.22)');

  // Spodní velká skořápka lastury se 7 vějířovitými laloky (max poloměr ~31 px)
  drawShape(ctx, c => {
    const lobes = 7;
    const baseR = 26.5;
    c.moveTo(-25.5, -9.5);
    c.quadraticCurveTo(-29.0, 0, -25.5, 9.5);
    for (let i = 0; i <= lobes; i++) {
      const a = PI * 0.65 - (i / lobes) * PI * 1.3;
      const nextA = PI * 0.65 - ((i + 0.5) / lobes) * PI * 1.3;
      const vx = Math.cos(a) * baseR;
      const vy = Math.sin(a) * baseR;
      if (i === 0) c.lineTo(vx, vy);
      if (i < lobes) {
        const mx = Math.cos(nextA) * (baseR + 4.8);
        const my = Math.sin(nextA) * (baseR + 4.8);
        const nx = Math.cos(PI * 0.65 - ((i + 1) / lobes) * PI * 1.3) * baseR;
        const ny = Math.sin(PI * 0.65 - ((i + 1) / lobes) * PI * 1.3) * baseR;
        c.quadraticCurveTo(mx, my, nx, ny);
      }
    }
    c.closePath();
  }, '#f472b6', OUTLINE, 2.2, true, 2.8, 3.4);

  // Vnitřní zářivé perleťové lůžko pódia
  drawShape(ctx, c => {
    c.ellipse(1.5, 0, 23.0, 22.0, 0, 0, TAU);
  }, '#fce7f3', OUTLINE, 1.5, false);

  // Perleťové duhové odlesky uvnitř lastury
  drawHighlight(ctx, c => c.ellipse(-3.5, -4.5, 16.5, 13.0, -0.25, 0, TAU), '#ffffff');
  drawHighlight(ctx, c => c.ellipse(5.5, 4.5, 12.0, 9.5, 0.2, 0, TAU), 'rgba(125, 211, 252, 0.35)');

  // Zlatá paprskovitá žebra pódia
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
  ctx.lineWidth = 1.4;
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.30;
    ctx.beginPath();
    ctx.moveTo(-18.5, 0);
    ctx.lineTo(-18.5 + Math.cos(a) * 39.0, Math.sin(a) * 39.0);
    ctx.stroke();
  }

  // Zlatý královský pant lastury vzadu (-X) s obří zářící perlou
  drawBox(ctx, -28.5, -10.5, 8.2, 21.0, 3.2, '#ffb300', OUTLINE, 1.7, true, '#ffff8d');
  drawDisk(ctx, -24.5, 0, 4.2, '#f8fafc', OUTLINE, 1.3, false, '#ffffff');
  drawDisk(ctx, -24.5, -7.2, 2.5, '#fef08a', OUTLINE, 1.1, false, '#ffffff');
  drawDisk(ctx, -24.5, 7.2, 2.5, '#fef08a', OUTLINE, 1.1, false, '#ffffff');

  // Zářící hudební noty a hvězdičky tančící kolem pódia
  morska_drawNote(ctx, 21.5, -21.5, 0.85, '#ffd740', '#ffffff');
  morska_drawNote(ctx, 23.0, 20.5, 0.85, '#f472b6', '#ffffff');
  drawStar(ctx, -18.0, -24.5, 3.4, 1.4, 4, '#fef08a', OUTLINE, 0.9, 0);
  drawStar(ctx, -18.0, 24.5, 3.4, 1.4, 4, '#38bdf8', OUTLINE, 0.9, 0.3);

  // Vedlejší cesty na pódiu: u1 >= 2 krystaly jinovatky, u0 >= 2 řada bílých perel
  if (u1 >= 2) {
    for (const a of [-0.75, 0.75]) {
      drawGem(ctx, Math.cos(a) * 28.5, Math.sin(a) * 28.5, 2.8, '#38bdf8', '#ffffff', 6, a);
    }
  }
  if (u0 >= 2) {
    for (const py of [-13.5, 13.5]) {
      drawDisk(ctx, 24.0, py, 2.4, '#f8fafc', OUTLINE, 1.1, false, '#ffffff');
    }
  }

  ctx.restore();
}

/**
 * Nakreslí rybí ocas mořské víly mířící dozadu k -X (se šupinami a rozdvojenou ploutví)
 */
function morska_drawFishTail(ctx, cfg) {
  ctx.save();
  const { tailCol, tailHi, finCol, finHi, scaleCol, isArmored, isIceArmor, hasWaveCape } = cfg;

  // C2 Lvl 5: Modrý plášť z vln vlající široce pod/kolem ocasu Vládce moří
  if (hasWaveCape) {
    drawShape(ctx, c => {
      c.moveTo(-2.0, -10.5);
      c.quadraticCurveTo(-13.5, -18.5, -24.5, -14.2);
      c.quadraticCurveTo(-21.5, -8.5, -27.5, -5.5);
      c.quadraticCurveTo(-23.0, 0, -27.5, 5.5);
      c.quadraticCurveTo(-21.5, 8.5, -24.5, 14.2);
      c.quadraticCurveTo(-13.5, 18.5, -2.0, 10.5);
      c.closePath();
    }, '#0284c7', OUTLINE, 1.9, true, 2.4, 3.0);

    // Světlý proud a bílá pěna na hřebenech pláště z vln
    drawHighlight(ctx, c => {
      c.moveTo(-4.0, -8.2);
      c.quadraticCurveTo(-13.5, -14.5, -22.2, -11.4);
      c.quadraticCurveTo(-16.0, -6.0, -22.0, -2.2);
      c.quadraticCurveTo(-11.0, -2.5, -4.0, -8.2);
      c.closePath();
    }, '#38bdf8');

    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-23.0, -12.6);
    ctx.quadraticCurveTo(-19.5, -7.8, -25.2, -5.0);
    ctx.moveTo(-25.2, 5.0);
    ctx.quadraticCurveTo(-19.5, 7.8, -23.0, 12.6);
    ctx.stroke();
  }

  // Rozdvojená ocasní ploutev na konci ocasu (-X)
  drawShape(ctx, c => {
    c.moveTo(-16.0, 0);
    c.quadraticCurveTo(-21.0, -3.5, -26.5, -9.8);
    c.quadraticCurveTo(-24.2, -3.2, -21.2, 0);
    c.quadraticCurveTo(-24.2, 3.2, -26.5, 9.8);
    c.quadraticCurveTo(-21.0, 3.5, -16.0, 0);
    c.closePath();
  }, finCol, OUTLINE, 1.7, true, 2.0, 2.4);

  drawHighlight(ctx, c => {
    c.moveTo(-17.2, -0.4);
    c.quadraticCurveTo(-21.5, -3.5, -24.8, -7.8);
    c.quadraticCurveTo(-22.2, -2.8, -19.8, -0.4);
    c.closePath();
  }, finHi);

  // Svalnatý lehce prohnutý rybí ocas
  drawShape(ctx, c => {
    c.moveTo(-2.5, -6.4);
    c.quadraticCurveTo(-10.0, -7.2, -18.5, -2.2);
    c.lineTo(-18.5, 2.2);
    c.quadraticCurveTo(-10.0, 7.2, -2.5, 6.4);
    c.closePath();
  }, tailCol, OUTLINE, 1.9, true, 2.0, 2.5);

  drawHighlight(ctx, c => {
    c.moveTo(-3.5, -4.6);
    c.quadraticCurveTo(-10.0, -5.2, -16.8, -1.4);
    c.lineTo(-16.8, 0.2);
    c.quadraticCurveTo(-10.0, -1.4, -3.5, -1.0);
    c.closePath();
  }, tailHi);

  // Kresba šupinek nebo pancéřových plátů na ocasu
  if (isArmored || isIceArmor) {
    const plateCol = isIceArmor ? '#7dd3fc' : '#27272a';
    const plateHi = isIceArmor ? '#ffffff' : '#52525b';
    for (const px of [-7.5, -12.2]) {
      drawBox(ctx, px - 2.2, -4.6, 4.4, 9.2, 1.5, plateCol, OUTLINE, 1.2, false, plateHi);
    }
  } else {
    ctx.strokeStyle = scaleCol || 'rgba(17, 17, 17, 0.35)';
    ctx.lineWidth = 1.1;
    for (const sx of [-6.5, -10.5, -14.2]) {
      ctx.beginPath();
      ctx.arc(sx, -2.2, 1.8, -PI * 0.5, PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, 2.2, 1.8, -PI * 0.5, PI * 0.5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Nakreslí trojzubec držený v rukou víly (reaguje na všechny cesty i vedlejší doplňky 1–2)
 */
function morska_drawTrident(ctx, cfg) {
  ctx.save();
  const {
    mode, slim, hasPearls, sharpProngs, hasFrost, firing
  } = cfg;

  const thrust = firing * 4.5;
  const ty = 6.2; // Držený po pravém boku (+Y) a mířící vpřed k +X
  ctx.translate(thrust, ty);

  const isKing = mode === 'king';
  const isIceBig = mode === 'iceBig';
  const isAbyss = mode === 'abyss';
  const isInk = mode === 'ink';

  let shaftCol = '#0e7490';
  let shaftHi = '#67e8f9';
  let headCol = '#06b6d4';
  let headHi = '#cffafe';

  if (isKing) {
    shaftCol = '#b45309'; shaftHi = '#fde047';
    headCol = '#ffd740'; headHi = '#ffffff';
  } else if (isIceBig) {
    shaftCol = '#0284c7'; shaftHi = '#bae6fd';
    headCol = '#38bdf8'; headHi = '#ffffff';
  } else if (isAbyss) {
    shaftCol = '#581c87'; shaftHi = '#c084fc';
    headCol = '#22d3ee'; headHi = '#ffffff';
  } else if (isInk) {
    shaftCol = '#18181b'; shaftHi = '#52525b';
    headCol = '#9333ea'; headHi = '#f3e8ff';
  }

  // Rozměry trojzubce (C1 L1 štíhlejší, C2 L1 delší ostré hroty, C2 L3–5 mohutnější)
  const shaftW = slim ? 2.0 : (isKing || isIceBig ? 3.2 : 2.7);
  const startX = isKing ? -11.0 : -8.5;
  const guardX = isKing ? 15.0 : (isIceBig ? 13.5 : 11.5);
  const prongLen = (isKing ? 14.5 : (isIceBig ? 12.5 : 9.2)) + (sharpProngs ? 3.8 : 0);
  const spread = slim ? 4.4 : (isKing ? 6.6 : (isIceBig ? 6.0 : 5.2));

  // Záře kolem mocného nebo zmrzlého trojzubce
  if (isKing) {
    drawHighlight(ctx, c => c.ellipse(guardX + 5.5, 0, 12.5, 7.8, 0, 0, TAU), 'rgba(255, 215, 64, 0.28)');
  } else if (isIceBig || hasFrost) {
    drawHighlight(ctx, c => c.ellipse(guardX + 4.5, 0, 11.0, 7.2, 0, 0, TAU), 'rgba(125, 211, 252, 0.30)');
  } else if (isAbyss) {
    drawHighlight(ctx, c => c.ellipse(guardX + 4.5, 0, 11.0, 7.0, 0, 0, TAU), 'rgba(34, 211, 238, 0.28)');
  }

  // Ratiště trojzubce
  drawBox(ctx, startX, -shaftW * 0.5, guardX - startX + 1.5, shaftW, shaftW * 0.45, shaftCol, OUTLINE, 1.4, true, shaftHi);

  // Hrot na patce ratiště
  drawShape(ctx, c => {
    c.moveTo(startX + 0.5, -shaftW * 0.7);
    c.lineTo(startX - 4.2, 0);
    c.lineTo(startX + 0.5, shaftW * 0.7);
    c.closePath();
  }, headCol, OUTLINE, 1.1, false);

  // Záštita a boční zakřivené hroty trojzubce
  const sideLen = prongLen * 0.80;
  drawShape(ctx, c => {
    c.moveTo(guardX - 1.2, -shaftW * 0.75);
    c.quadraticCurveTo(guardX + 1.6, -spread, guardX + sideLen, -spread + 0.4);
    c.lineTo(guardX + sideLen - 4.0, -spread + 2.5);
    c.quadraticCurveTo(guardX + 2.2, -spread + 2.8, guardX + 2.2, -1.6);
    c.lineTo(guardX + prongLen, 0);
    c.lineTo(guardX + 2.2, 1.6);
    c.quadraticCurveTo(guardX + 2.2, spread - 2.8, guardX + sideLen - 4.0, spread - 2.5);
    c.lineTo(guardX + sideLen, spread - 0.4);
    c.quadraticCurveTo(guardX + 1.6, spread, guardX - 1.2, shaftW * 0.75);
    c.closePath();
  }, headCol, OUTLINE, 1.5, true, 1.6, 2.0);

  // Jasný odlesk na středovém a horním hrotu
  drawHighlight(ctx, c => {
    c.moveTo(guardX + 1.8, -1.0);
    c.lineTo(guardX + prongLen - 1.6, 0);
    c.lineTo(guardX + 1.8, 0.2);
    c.closePath();
  }, headHi);
  drawHighlight(ctx, c => {
    c.moveTo(guardX + 0.5, -spread + 1.2);
    c.lineTo(guardX + sideLen - 1.4, -spread + 0.8);
    c.lineTo(guardX + 2.4, -spread + 2.0);
    c.closePath();
  }, headHi);

  // C1 Lvl 2+: Zářivé bílé perly na krčku a záštitě trojzubce
  if (hasPearls) {
    drawDisk(ctx, guardX + 0.2, 0, 2.0, '#f8fafc', OUTLINE, 1.0, false, '#ffffff');
    drawDisk(ctx, guardX + 1.4, -spread * 0.72, 1.55, '#f8fafc', OUTLINE, 0.9, false, '#ffffff');
    drawDisk(ctx, guardX + 1.4, spread * 0.72, 1.55, '#f8fafc', OUTLINE, 0.9, false, '#ffffff');
  } else if (isKing) {
    drawGem(ctx, guardX + 0.8, 0, 2.2, '#2563eb', '#ffffff', 6, 0);
  }

  // C2 Lvl 2+: Jinovatka a drobné ledové krápníky omrzající trojzubec
  if (hasFrost) {
    for (const fy of [-spread * 0.6, 0, spread * 0.6]) {
      drawShape(ctx, c => {
        c.moveTo(guardX + 3.2, fy - 1.3);
        c.lineTo(guardX + 7.2, fy);
        c.lineTo(guardX + 3.2, fy + 1.3);
        c.closePath();
      }, '#e0f2fe', OUTLINE, 0.9, false);
    }
    drawStar(ctx, guardX + prongLen * 0.55, -2.4, 2.6, 1.0, 6, '#ffffff', '#0284c7', 0.7, 0);
  }

  // Kapky temného inkoustu u Inkoustového válečníka (C1 L4)
  if (isInk) {
    drawDisk(ctx, guardX + 5.0, 3.8, 1.4, '#111827', '#9333ea', 0.8, false);
    drawDisk(ctx, guardX + 9.0, -3.5, 1.1, '#111827', '#9333ea', 0.8, false);
  }

  // Záblesk výstřelu na špičce trojzubce
  if (firing > 0.25) {
    const fCol = isKing ? '#ffea00' : (isIceBig || hasFrost ? '#e0f2fe' : (isAbyss ? '#22d3ee' : '#67e8f9'));
    drawStar(ctx, guardX + prongLen + 2.5, 0, 4.8 * firing, 2.0 * firing, 6, fCol, OUTLINE, 0.9, firing);
  }

  ctx.restore();
}

/**
 * Nakreslí mořskou harfu drženou před tělem víly (C3 Lvl 3 korálová, Lvl 4–5 zlatá)
 */
function morska_drawHarp(ctx, cfg) {
  ctx.save();
  const { isGold, isHarmony, hasPearls, sharpTips, hasFrost, firing } = cfg;

  const hx = 10.5 + firing * 1.6;
  ctx.translate(hx, 0);

  const frameCol = isGold ? '#ffb300' : '#fb7185';
  const frameHi = isGold ? '#ffff8d' : '#fecdd3';
  const stringCol = isGold ? '#fffde7' : '#fef08a';

  // Zářivá aura při hře na harfu (zvlášť výrazná na C3 L4–5)
  if (isGold || firing > 0.15) {
    drawHighlight(ctx, c => c.arc(2.5, 0, isHarmony ? 11.5 : 9.2, 0, TAU), 'rgba(244, 114, 182, 0.30)');
  }

  // Rezonanční klenutý rám harfy (tvar lyry/harfy otevřený doprava k +X)
  drawShape(ctx, c => {
    c.moveTo(-2.5, -2.4);
    c.quadraticCurveTo(0.5, -10.8, 9.2, -8.8);
    c.lineTo(10.8, -6.2);
    c.quadraticCurveTo(4.0, -7.2, 2.0, -1.8);
    c.lineTo(2.0, 1.8);
    c.quadraticCurveTo(4.0, 7.2, 10.8, 6.2);
    c.lineTo(9.2, 8.8);
    c.quadraticCurveTo(0.5, 10.8, -2.5, 2.4);
    c.closePath();
  }, frameCol, OUTLINE, 1.7, true, 1.8, 2.2);

  // Horní odlesk rámu harfy
  drawHighlight(ctx, c => {
    c.moveTo(-1.2, -2.2);
    c.quadraticCurveTo(1.5, -8.8, 8.6, -7.6);
    c.lineTo(8.8, -6.5);
    c.quadraticCurveTo(2.8, -7.0, 0.4, -2.0);
    c.closePath();
  }, frameHi);

  // Přední sloupek harfy (tvar korálové větvičky na L3, zlatý sloup s drahokamem na L4–5)
  drawBox(ctx, 7.2, -8.0, 2.8, 16.0, 1.2, frameCol, OUTLINE, 1.4, false, frameHi);

  // Napnuté zářivé struny uvnitř rámu harfy
  ctx.strokeStyle = stringCol;
  ctx.lineWidth = 1.1;
  for (const sx of [2.4, 4.2, 5.8]) {
    ctx.beginPath();
    ctx.moveTo(sx, -6.2);
    ctx.lineTo(sx, 6.2);
    ctx.stroke();
  }

  // Ozdoby harfy podle úrovně a vedlejších cest
  if (isGold) {
    drawGem(ctx, 8.6, 0, 2.1, isHarmony ? '#ec4899' : '#f472b6', '#ffffff', 6, 0);
  } else {
    // Korálové výhonky na špičkách korálové harfy (C3 L3)
    morska_drawCoralBranch(ctx, 8.8, -7.5, -0.5, 4.8, '#f43f5e', '#fda4af');
    morska_drawCoralBranch(ctx, 8.8, 7.5, 0.5, 4.8, '#f43f5e', '#fda4af');
  }

  // Vedlejší cesta C1 u0 >= 2: Perly podél rámu harfy
  if (hasPearls) {
    drawDisk(ctx, 0.0, -5.2, 1.5, '#f8fafc', OUTLINE, 0.9, false, '#ffffff');
    drawDisk(ctx, 0.0, 5.2, 1.5, '#f8fafc', OUTLINE, 0.9, false, '#ffffff');
  }

  // Vedlejší cesta C2 u1 >= 1 ostré hroty na rozích harfy, u1 >= 2 jinovatka
  if (sharpTips) {
    for (const sd of [-1, 1]) {
      drawShape(ctx, c => {
        c.moveTo(9.2, sd * 6.4);
        c.lineTo(14.2, sd * 8.4);
        c.lineTo(8.6, sd * 8.6);
        c.closePath();
      }, hasFrost ? '#bae6fd' : '#ffd740', OUTLINE, 1.1, false);
    }
  }
  if (hasFrost) {
    drawStar(ctx, 8.6, -4.4, 2.4, 0.9, 6, '#e0f2fe', '#0284c7', 0.7, 0);
    drawStar(ctx, 8.6, 4.4, 2.4, 0.9, 6, '#e0f2fe', '#0284c7', 0.7, 0);
  }

  // Zvukové vlny vycházející z harfy při střelbě
  if (firing > 0.2) {
    ctx.strokeStyle = isGold ? '#f9a8d4' : '#67e8f9';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(8.5, 0, 5.5 + firing * 5.0, -0.75, 0.75);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Nakreslí hlavu mořské víly s vlajícími vlasy, čelenkou / korunou z korálu / královskou korunou
 */
function morska_drawHead(ctx, x, y, cfg) {
  ctx.save();
  ctx.translate(x, y);
  const {
    hairCol, hairHi, crownType, hasGlowShell, isIceHelm
  } = cfg;

  // Dlouhé vlající mořské vlasy směřující dozadu (-X)
  drawShape(ctx, c => {
    c.moveTo(1.5, -5.6);
    c.quadraticCurveTo(-5.5, -7.8, -11.5, -4.6);
    c.lineTo(-9.2, -1.5);
    c.lineTo(-12.6, 0.2);
    c.lineTo(-9.2, 2.0);
    c.lineTo(-11.4, 4.8);
    c.quadraticCurveTo(-5.5, 7.8, 1.5, 5.6);
    c.closePath();
  }, hairCol, OUTLINE, 1.7, true, 1.8, 2.2);

  drawHighlight(ctx, c => {
    c.moveTo(0.8, -4.4);
    c.quadraticCurveTo(-4.8, -5.8, -9.2, -3.4);
    c.quadraticCurveTo(-4.8, -1.6, 0.5, -1.2);
    c.closePath();
  }, hairHi);

  // Tvar hlavy / ledové přilby shora
  if (isIceHelm) {
    // C2 Lvl 4: Rytířská ledová přilba s krystalovým hřebenem
    drawDisk(ctx, 0.5, 0, 5.8, '#0284c7', OUTLINE, 1.8, true, '#7dd3fc');
    drawShape(ctx, c => {
      c.moveTo(-4.8, -2.0);
      c.lineTo(5.6, 0);
      c.lineTo(-4.8, 2.0);
      c.closePath();
    }, '#e0f2fe', OUTLINE, 1.3, false);
    drawHighlight(ctx, c => c.arc(-1.0, -1.5, 2.0, 0, TAU), '#ffffff');
  } else {
    // Temeno hlavy pokryté vlasy a jemný čelní okraj tváře vpředu (+X)
    drawDisk(ctx, 1.8, 0, 4.6, '#fde68a', OUTLINE, 1.4, false, '#fffbeb');
    drawDisk(ctx, 0.2, 0, 5.6, hairCol, OUTLINE, 1.8, true, hairHi);
  }

  // Koruny podle nejvyšší cesty (C1 L5 koruna z korálu, C2 L5 královská koruna, C3 L5 perlový diadém)
  if (crownType === 'coral') {
    // C1 Lvl 5: Pán propasti — majestátní větvící se koruna z korálu
    morska_drawCoralBranch(ctx, 2.6, -3.2, -0.85, 7.6, '#f43f5e', '#fda4af');
    morska_drawCoralBranch(ctx, 3.6, 0, 0, 8.2, '#fb7185', '#ffe4e6');
    morska_drawCoralBranch(ctx, 2.6, 3.2, 0.85, 7.6, '#f43f5e', '#fda4af');
    drawGem(ctx, 2.6, 0, 2.1, '#22d3ee', '#ffffff', 6, 0);
  } else if (crownType === 'king') {
    // C2 Lvl 5: Vládce moří — zlatá královská koruna se safíry
    drawShape(ctx, c => {
      c.moveTo(0.8, -5.2);
      c.lineTo(6.2, -4.4);
      c.lineTo(4.0, -1.8);
      c.lineTo(7.4, 0);
      c.lineTo(4.0, 1.8);
      c.lineTo(6.2, 4.4);
      c.lineTo(0.8, 5.2);
      c.quadraticCurveTo(2.4, 0, 0.8, -5.2);
      c.closePath();
    }, '#ffd740', OUTLINE, 1.5, false);
    drawGem(ctx, 3.4, 0, 1.8, '#2563eb', '#ffffff', 6, 0);
    drawDisk(ctx, 2.8, -3.0, 1.0, '#38bdf8', OUTLINE, 0.8, false);
    drawDisk(ctx, 2.8, 3.0, 1.0, '#38bdf8', OUTLINE, 0.8, false);
  } else if (crownType === 'harmony') {
    // C3 Lvl 4–5: Zlatý perlový diadém harmonie
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0.4, 0, 5.2, -1.1, 1.1);
    ctx.stroke();
    ctx.strokeStyle = '#ffd740';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawDisk(ctx, 4.6, -2.8, 1.3, '#f8fafc', OUTLINE, 0.9, false, '#ffffff');
    drawDisk(ctx, 4.6, 2.8, 1.3, '#f8fafc', OUTLINE, 0.9, false, '#ffffff');
  } else if (!isIceHelm) {
    // Jemná stříbrná/perlová čelenka základní víly
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0.4, 0, 4.8, -1.0, 1.0);
    ctx.stroke();
  }

  // C3 Lvl 1+: Svítící mušle na čelence (vždy jasně viditelná i na jiných cestách!)
  if (hasGlowShell) {
    morska_drawShell(
      ctx, 4.8, 0, 3.3, 0,
      '#67e8f9', '#ffffff', '#0e7490',
      'rgba(103, 232, 249, 0.52)'
    );
  }

  ctx.restore();
}

// ============================================================================
// HLAVNÍ DEFINICE VĚŽE: MOŘSKÁ VÍLA (morska_vila, poloměr 19 px)
// ============================================================================

TDS.drawers.morska_vila = {
  /**
   * Neotáčivý podstavec (vodní tůňka / chapadla / vír / led / pódium z lastury)
   */
  base: function (ctx, up) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    if (isC1L5) {
      // C1 Lvl 5: Pán propasti — Obrovská svítící chapadla a propastný vír
      drawHighlight(ctx, c => c.arc(0, 0, 36.5, 0, TAU), 'rgba(34, 211, 238, 0.22)');
      drawDisk(ctx, 0, 0, 22.0, '#1e1b4b', OUTLINE, 2.2, true, '#312e81');
      drawDisk(ctx, 0, 0, 16.5, '#0f172a', OUTLINE, 1.4, false);

      // Osm mohutných svítících chapadel vyrůstajících z propasti
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8 + 0.18;
        morska_drawTentacle(
          ctx, Math.cos(a) * 14.5, Math.sin(a) * 14.5, a,
          21.0, 5.4, '#3b0764', '#9333ea', '#22d3ee', true
        );
      }

      // Korálové výhonky na okraji propasti
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + PI / 4;
        morska_drawCoralBranch(ctx, Math.cos(a) * 17.5, Math.sin(a) * 17.5, a, 7.2, '#f43f5e', '#fda4af');
      }
    } else if (isC1L4) {
      // C1 Lvl 4: Inkoustový válečník — Tmavá inkoustová tůň a černá chapadla s inkoustem
      drawHighlight(ctx, c => c.arc(0, 0, 31.0, 0, TAU), 'rgba(88, 28, 135, 0.26)');

      // Rozstříknutý černý inkoust na podstavci
      seed(144);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.3;
        const d = 19.5 + rand() * 5.0;
        drawDisk(ctx, Math.cos(a) * d, Math.sin(a) * d, 2.2 + rand() * 1.4, '#111827', OUTLINE, 1.0, false, '#4c1d95');
      }

      drawDisk(ctx, 0, 0, 20.5, '#111827', OUTLINE, 2.2, true, '#312e81');

      // Šest tmavých chapadel potřísněných inkoustem
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.1;
        morska_drawTentacle(
          ctx, Math.cos(a) * 14.0, Math.sin(a) * 14.0, a,
          18.5, 4.6, '#18181b', '#52525b', '#a855f7', false
        );
      }
    } else if (isC1L3) {
      // C1 Lvl 3: Hlubinný tvor — Fialová chapadla vyrůstající kolem tůňky
      drawDisk(ctx, 0, 0, 20.0, '#312e81', OUTLINE, 2.1, true, '#4f46e5');
      drawDisk(ctx, 0, 0, 15.8, '#1e1b4b', OUTLINE, 1.3, false);

      // Pět fialových chapadel kolem víly
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 - 0.2;
        morska_drawTentacle(
          ctx, Math.cos(a) * 14.0, Math.sin(a) * 14.0, a,
          16.8, 4.2, '#7e22ce', '#c084fc', '#f5d0fe', false
        );
      }
    } else if (isC2L5) {
      // C2 Lvl 5: Vládce moří — Královský zlatě zdobený vír mořských vln
      drawHighlight(ctx, c => c.arc(0, 0, 35.5, 0, TAU), 'rgba(56, 189, 248, 0.26)');
      drawDisk(ctx, 0, 0, 25.0, '#0369a1', OUTLINE, 2.2, true, '#38bdf8');
      morska_drawWaterVortex(ctx, 29.0, '#0284c7', '#e0f2fe', 5);
      // Zlatý mořský prstenec se safíry
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.arc(0, 0, 21.0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = '#ffd740';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        drawGem(ctx, Math.cos(a) * 21.0, Math.sin(a) * 21.0, 2.3, '#2563eb', '#ffffff', 6, a);
      }
    } else if (isC2L4) {
      // C2 Lvl 4: Ledový rytíř — Krystalický ledový podstavec s ostrými rampouchy
      drawHighlight(ctx, c => c.arc(0, 0, 33.0, 0, TAU), 'rgba(186, 230, 253, 0.28)');
      // Šest ostrých ledových krystalů po obvodu
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 6 + 0.25);
        drawShape(ctx, c => {
          c.moveTo(16.0, -4.0);
          c.lineTo(31.5, 0);
          c.lineTo(16.0, 4.0);
          c.closePath();
        }, '#38bdf8', OUTLINE, 1.6, true, 1.8, 2.2);
        drawHighlight(ctx, c => {
          c.moveTo(17.2, -2.2);
          c.lineTo(29.0, 0);
          c.lineTo(17.2, 0);
          c.closePath();
        }, '#ffffff');
        ctx.restore();
      }
      drawShape(ctx, c => polyPath(c, 0, 0, 21.5, 6, 0), '#0284c7', OUTLINE, 2.1, true);
      drawShape(ctx, c => polyPath(c, 0, 0, 17.5, 6, 0), '#7dd3fc', OUTLINE, 1.4, false);
      drawHighlight(ctx, c => polyPath(c, -2.5, -2.5, 11.0, 6, 0), '#e0f2fe');
    } else if (isC2L3) {
      // C2 Lvl 3: Šampion proudů — Dynamický vír zpěněné vody kolem víly
      drawHighlight(ctx, c => c.arc(0, 0, 32.5, 0, TAU), 'rgba(56, 189, 248, 0.22)');
      drawDisk(ctx, 0, 0, 20.5, '#0369a1', OUTLINE, 2.0, true, '#38bdf8');
      morska_drawWaterVortex(ctx, 28.5, '#0ea5e9', '#ffffff', 4);
      // Kousky unášeného ledu ve víru
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + 0.6;
        drawGem(ctx, Math.cos(a) * 23.0, Math.sin(a) * 23.0, 2.4, '#bae6fd', '#ffffff', 4, a);
      }
    } else if (isC3L5) {
      // C3 Lvl 5: Poslední harmonie — Velká zářící lastura jako pódium
      morska_drawStageShell(ctx, u0, u1);
    } else if (isC3L4) {
      // C3 Lvl 4: Souznění — Růžová záře, zlaté okraje a hudební harmonie
      drawHighlight(ctx, c => c.arc(0, 0, 33.5, 0, TAU), 'rgba(244, 114, 182, 0.30)');
      drawHighlight(ctx, c => c.arc(0, 0, 26.5, 0, TAU), 'rgba(251, 207, 232, 0.28)');
      drawDisk(ctx, 0, 0, 21.0, '#ffd740', OUTLINE, 2.1, true, '#ffff8d');
      drawDisk(ctx, 0, 0, 18.0, '#06b6d4', OUTLINE, 1.5, false, '#67e8f9');
      // Zářící růžové a zlaté noty kolem okraje
      morska_drawNote(ctx, -22.5, -15.5, 0.82, '#f472b6', '#ffffff');
      morska_drawNote(ctx, 22.5, 14.5, 0.82, '#ffd740', '#ffffff');
      drawStar(ctx, 19.5, -18.5, 3.0, 1.2, 4, '#fef08a', OUTLINE, 0.9, 0);
      drawStar(ctx, -20.0, 18.0, 3.0, 1.2, 4, '#f9a8d4', OUTLINE, 0.9, 0.4);
    } else if (isC3L3) {
      // C3 Lvl 3: Lákavá píseň — Korálová tůňka a drobné vznášející se noty
      drawHighlight(ctx, c => c.arc(0, 0, 28.0, 0, TAU), 'rgba(103, 232, 249, 0.22)');
      drawDisk(ctx, 0, 0, 20.0, '#0891b2', OUTLINE, 2.1, true, '#22d3ee');
      drawDisk(ctx, 0, 0, 15.8, '#06b6d4', OUTLINE, 1.3, false, '#67e8f9');
      // Korálové větvičky po stranách tůňky
      morska_drawCoralBranch(ctx, -15.5, -9.5, -2.5, 8.2, '#fb7185', '#fecdd3');
      morska_drawCoralBranch(ctx, 15.5, 9.5, 0.6, 8.2, '#fb7185', '#fecdd3');
      // Drobné zářící noty kolem tůňky
      morska_drawNote(ctx, 19.5, -15.5, 0.78, '#67e8f9', '#ffffff');
      morska_drawNote(ctx, -19.5, 15.0, 0.78, '#f472b6', '#ffffff');
    } else {
      // Základní úroveň (0–2): Kouzelná vodní tůňka s oblázky a pěnou (sedne na souš i do vody)
      drawDisk(ctx, 0, 0, 19.5, '#0e7490', OUTLINE, 2.1, true, '#22d3ee');
      drawDisk(ctx, 0, 0, 16.0, '#06b6d4', OUTLINE, 1.3, false, '#67e8f9');

      // Jemné bílé vlnky v tůňce
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 12.2, -2.4, -1.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 12.2, 0.8, 2.1);
      ctx.stroke();

      // Drobné mořské kamínky a korálek na okraji
      drawDisk(ctx, -15.8, -9.5, 3.0, '#94a3b8', OUTLINE, 1.2, false, '#e2e8f0');
      drawDisk(ctx, 15.2, 10.8, 2.6, '#64748b', OUTLINE, 1.2, false, '#cbd5e1');
      morska_drawCoralBranch(ctx, -14.5, 10.5, 2.3, 6.2, '#fb7185', '#fecdd3');

      // Jemné náznaky vedlejších cest 1–2 na tůňce
      if (u0 >= 2) {
        drawDisk(ctx, 14.5, -10.5, 2.1, '#f8fafc', OUTLINE, 1.0, false, '#ffffff');
      }
      if (u1 >= 2) {
        drawGem(ctx, -16.5, 0, 2.2, '#bae6fd', '#ffffff', 6, 0);
      }
    }

    ctx.restore();
  },

  /**
   * Otáčivá postava oblečené mořské víly s rybím ocasem a zbraní (úhel 0 míří k +X)
   */
  turret: function (ctx, up, s) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;
    const state = s || {};
    const firing = state.firing || 0;
    const buffed = Boolean(state.buffed);

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // Aura posílení (buffed)
    if (buffed) {
      drawHighlight(ctx, c => c.arc(0, 0, 22.0, 0, TAU), 'rgba(244, 114, 182, 0.24)');
    }

    // Růžová aura Souznění (C3 L4) a perleťová aura Poslední harmonie (C3 L5)
    if (isC3L4 || isC3L5) {
      drawHighlight(ctx, c => c.arc(0, 0, isC3L5 ? 24.5 : 22.5, 0, TAU), 'rgba(244, 114, 182, 0.26)');
    }

    // Mírný záškub při hodu trojzubce nebo rozezvučení harfy
    ctx.translate(firing * 1.4, 0);

    // ------------------------------------------------------------------------
    // 1. VÝBĚR PALETY ŠATŮ, OCASU, VLASŮ A ZBRANĚ PODLE CESTY
    // ------------------------------------------------------------------------
    let tailCol = '#06b6d4';
    let tailHi = '#67e8f9';
    let finCol = '#0891b2';
    let finHi = '#a5f3fc';
    let tunicCol = '#0284c7';
    let tunicHi = '#38bdf8';
    let trimCol = '#fef08a';
    let hairCol = '#2dd4bf';
    let hairHi = '#99f6e4';
    let crownType = 'none';
    let tridentMode = 'base';

    if (isC1L3) {
      tailCol = '#6b21a8'; tailHi = '#a855f7';
      finCol = '#9333ea'; finHi = '#e9d5ff';
      tunicCol = '#4c1d95'; tunicHi = '#7c3aed';
      hairCol = '#a855f7'; hairHi = '#e9d5ff';
      tridentMode = 'abyss';
    } else if (isC1L4) {
      // Černé brnění Inkoustového válečníka
      tailCol = '#1f2937'; tailHi = '#4b5563';
      finCol = '#3b0764'; finHi = '#9333ea';
      tunicCol = '#111827'; tunicHi = '#374151';
      trimCol = '#9333ea';
      hairCol = '#312e81'; hairHi = '#6366f1';
      tridentMode = 'ink';
    } else if (isC1L5) {
      // Pán propasti — temné runové brnění a koruna z korálu
      tailCol = '#1e1b4b'; tailHi = '#4f46e5';
      finCol = '#0891b2'; finHi = '#67e8f9';
      tunicCol = '#0f172a'; tunicHi = '#312e81';
      trimCol = '#22d3ee';
      hairCol = '#1e3a8a'; hairHi = '#38bdf8';
      crownType = 'coral';
      tridentMode = 'abyss';
    } else if (isC2L3) {
      // Šampion proudů
      tailCol = '#0284c7'; tailHi = '#38bdf8';
      finCol = '#7dd3fc'; finHi = '#e0f2fe';
      tunicCol = '#0369a1'; tunicHi = '#38bdf8';
      trimCol = '#e0f2fe';
      hairCol = '#38bdf8'; hairHi = '#e0f2fe';
      tridentMode = 'iceBig';
    } else if (isC2L4) {
      // Ledový rytíř — ledová zbroj
      tailCol = '#0369a1'; tailHi = '#7dd3fc';
      finCol = '#bae6fd'; finHi = '#ffffff';
      tunicCol = '#0284c7'; tunicHi = '#bae6fd';
      trimCol = '#ffffff';
      hairCol = '#e0f2fe'; hairHi = '#ffffff';
      tridentMode = 'iceBig';
    } else if (isC2L5) {
      // Vládce moří — zlatý trojzubec, modrý plášť z vln, koruna
      tailCol = '#1d4ed8'; tailHi = '#60a5fa';
      finCol = '#38bdf8'; finHi = '#e0f2fe';
      tunicCol = '#1e3a8a'; tunicHi = '#3b82f6';
      trimCol = '#ffd740';
      hairCol = '#e0f2fe'; hairHi = '#ffffff';
      crownType = 'king';
      tridentMode = 'king';
    } else if (isC3L3) {
      // Lákavá píseň
      tailCol = '#14b8a6'; tailHi = '#5eead4';
      finCol = '#fb7185'; finHi = '#fecdd3';
      tunicCol = '#ec4899'; tunicHi = '#f9a8d4';
      hairCol = '#f472b6'; hairHi = '#fbcfe8';
    } else if (isC3L4) {
      // Souznění — zlatá harfa a růžová záře
      tailCol = '#ec4899'; tailHi = '#f9a8d4';
      finCol = '#f472b6'; finHi = '#fce7f3';
      tunicCol = '#db2777'; tunicHi = '#f472b6';
      trimCol = '#ffd740';
      hairCol = '#f9a8d4'; hairHi = '#ffffff';
      crownType = 'harmony';
    } else if (isC3L5) {
      // Poslední harmonie
      tailCol = '#f472b6'; tailHi = '#fce7f3';
      finCol = '#38bdf8'; finHi = '#e0f2fe';
      tunicCol = '#fef3c7'; tunicHi = '#ffffff';
      trimCol = '#ffd740';
      hairCol = '#fbcfe8'; hairHi = '#ffffff';
      crownType = 'harmony';
    }

    // ------------------------------------------------------------------------
    // 2. RYBÍ OCAS VÍLY (-X) A VOLITELNÝ MODRÝ PLÁŠŤ Z VLN (C2 L5)
    // ------------------------------------------------------------------------
    morska_drawFishTail(ctx, {
      tailCol: tailCol,
      tailHi: tailHi,
      finCol: finCol,
      finHi: finHi,
      scaleCol: isC3L5 ? 'rgba(217, 119, 6, 0.35)' : 'rgba(17, 17, 17, 0.34)',
      isArmored: isC1L4 || isC1L5,
      isIceArmor: isC2L4,
      hasWaveCape: isC2L5
    });

    // Boční útočná chapadla zpoza ramen u Hlubinného tvora / Pána propasti (C1 L3–5)
    if (isC1L3 || isC1L4 || isC1L5) {
      for (const sd of [-1, 1]) {
        morska_drawTentacle(
          ctx, -1.5, sd * 8.2, sd * 0.65,
          isC1L5 ? 16.5 : 13.5, isC1L5 ? 3.8 : 3.2,
          isC1L4 ? '#18181b' : '#581c87',
          isC1L4 ? '#52525b' : '#a855f7',
          isC1L5 ? '#22d3ee' : '#e879f9',
          isC1L5
        );
      }
    }

    // ------------------------------------------------------------------------
    // 3. ZBRAŇ (TROJZUBEC NEBO HARFA) A RUCE VÍLY
    // ------------------------------------------------------------------------
    const usesHarp = isC3L3 || isC3L4 || isC3L5;

    if (usesHarp) {
      // Paže natažené vpřed k rozeznění harfy
      drawBox(ctx, 1.5, -8.2, 8.8, 3.8, 1.6, tunicCol, OUTLINE, 1.4, false, tunicHi);
      drawBox(ctx, 1.5, 4.4, 8.8, 3.8, 1.6, tunicCol, OUTLINE, 1.4, false, tunicHi);
      drawDisk(ctx, 10.6, -5.8, 2.0, '#fde68a', OUTLINE, 1.2, false);
      drawDisk(ctx, 10.6, 5.8, 2.0, '#fde68a', OUTLINE, 1.2, false);

      morska_drawHarp(ctx, {
        isGold: isC3L4 || isC3L5,
        isHarmony: isC3L5,
        hasPearls: u0 >= 2,
        sharpTips: u1 >= 1,
        hasFrost: u1 >= 2,
        firing: firing
      });
    } else {
      // Levá paže vyvažující při hodu a pravá paže držící trojzubec
      drawBox(ctx, 0.5, -9.2, 7.6, 3.8, 1.6, tunicCol, OUTLINE, 1.4, false, tunicHi);
      drawDisk(ctx, 8.4, -7.2, 2.0, isC1L4 || isC2L4 ? tunicHi : '#fde68a', OUTLINE, 1.2, false);

      drawBox(ctx, 0.5, 4.2, 8.6 + firing * 2.4, 4.0, 1.6, tunicCol, OUTLINE, 1.4, false, tunicHi);

      // Trojzubec v pravé ruce
      morska_drawTrident(ctx, {
        mode: tridentMode,
        slim: u0 >= 1,
        hasPearls: u0 >= 2,
        sharpProngs: u1 >= 1,
        hasFrost: u1 >= 2,
        firing: firing
      });

      // Pravá ruka svírající ratiště trojzubce
      drawDisk(ctx, 8.8 + firing * 3.8, 6.2, 2.1, isC1L4 || isC2L4 ? tunicHi : '#fde68a', OUTLINE, 1.2, false);
    }

    // ------------------------------------------------------------------------
    // 4. OBLEČENÝ TRUP, BRNĚNÍ A NÁRAMENÍKY / DVĚ VELKÉ MUŠLE (C3 L2+)
    // ------------------------------------------------------------------------
    // Oblečená horní část těla (mořská tunika / brnění — vždy plně oblečená)
    drawShape(ctx, c => {
      c.moveTo(4.0, -8.2);
      c.quadraticCurveTo(-4.8, -9.6, -6.8, -5.8);
      c.lineTo(-5.8, 0);
      c.lineTo(-6.8, 5.8);
      c.quadraticCurveTo(-4.8, 9.6, 4.0, 8.2);
      c.quadraticCurveTo(6.2, 0, 4.0, -8.2);
      c.closePath();
    }, tunicCol, OUTLINE, 1.9, true);

    drawHighlight(ctx, c => {
      c.moveTo(3.0, -6.4);
      c.quadraticCurveTo(-3.4, -7.2, -5.0, -3.8);
      c.lineTo(-4.2, -0.4);
      c.lineTo(2.4, -0.8);
      c.closePath();
    }, tunicHi);

    // Ozdobný límec / pancéřový plát na ramenou a hrudi
    if (isC1L4 || isC1L5) {
      // Černé nebo propastné kovové brnění s nýty a runou
      for (const sd of [-1, 1]) {
        drawBox(ctx, -4.2, sd * 5.8 - 3.0, 8.2, 6.0, 2.2, '#18181b', OUTLINE, 1.6, false, '#52525b');
        drawRivet(ctx, -1.6, sd * 6.0, 1.0, isC1L5 ? '#22d3ee' : '#c084fc');
        drawRivet(ctx, 1.8, sd * 6.0, 1.0, isC1L5 ? '#22d3ee' : '#c084fc');
      }
    } else if (isC2L4) {
      // C2 Lvl 4: Ostré krystalové nárameníky Ledové zbroje
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-4.8, sd * 5.0);
          c.lineTo(2.6, sd * 5.2);
          c.lineTo(4.6, sd * 11.4);
          c.lineTo(-3.2, sd * 10.6);
          c.closePath();
        }, '#38bdf8', OUTLINE, 1.6, true, 1.4, 1.8);
        drawHighlight(ctx, c => {
          c.moveTo(-3.6, sd * 6.0);
          c.lineTo(1.8, sd * 6.2);
          c.lineTo(2.8, sd * 9.5);
          c.closePath();
        }, '#ffffff');
      }
    } else if (isC2L5) {
      // Zlaté královské nárameníky Vládce moří
      for (const sd of [-1, 1]) {
        drawBox(ctx, -4.0, sd * 6.2 - 2.8, 8.0, 5.6, 2.2, '#ffd740', OUTLINE, 1.5, false, '#ffffff');
        drawGem(ctx, 0, sd * 6.4, 1.5, '#2563eb', '#ffffff', 6, 0);
      }
    } else {
      // Zdobený perlový nebo zlatý lem mořských šatů
      drawBox(ctx, -2.0, -6.2, 4.6, 12.4, 2.0, trimCol, OUTLINE, 1.2, false, '#ffffff');
    }

    // C3 Lvl 2+: Síť ozvěn — Dvě velké zářící mušle po bocích ramen víly (viditelné i jako vedlejší cesta!)
    if (u2 >= 2) {
      const shCol = isC3L5 ? '#fce7f3' : (isC3L4 ? '#ffd740' : '#f472b6');
      const shHi = '#ffffff';
      const shGlow = isC3L4 || isC3L5 ? 'rgba(244, 114, 182, 0.38)' : 'rgba(103, 232, 249, 0.34)';
      morska_drawShell(ctx, -2.2, -9.8, 4.8, -1.35, shCol, shHi, '#9d174d', shGlow);
      morska_drawShell(ctx, -2.2, 9.8, 4.8, 1.35, shCol, shHi, '#9d174d', shGlow);
    }

    // ------------------------------------------------------------------------
    // 5. HLAVA MOŘSKÉ VÍLY S VLASY, KORUNOU A SVÍTÍCÍ MUŠLÍ NA ČELENCE (C3 L1+)
    // ------------------------------------------------------------------------
    morska_drawHead(ctx, 0.8, 0, {
      hairCol: hairCol,
      hairHi: hairHi,
      crownType: crownType,
      hasGlowShell: u2 >= 1,
      isIceHelm: isC2L4
    });

    ctx.restore();
  }
};

// ============================================================================
// STŘELY MOŘSKÉ VÍLY (míří doprava kolem 0,0, do 48×48 px, bez přechodů)
// ============================================================================

Object.assign(TDS.projectileDrawers, {
  /**
   * Tyrkysový trojzubec (délka 28 px: od x = -14 po x = +14, bez přechodů)
   */
  trident: function (ctx) {
    ctx.save();

    // Měkký stín trojzubce posunutý vpravo dolů
    ctx.save();
    ctx.translate(1.3, 1.8);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.moveTo(-14.0, 0);
    ctx.lineTo(-10.5, -1.8);
    ctx.lineTo(2.0, -1.8);
    ctx.quadraticCurveTo(4.0, -6.4, 11.2, -5.8);
    ctx.lineTo(8.2, -3.6);
    ctx.lineTo(5.6, -1.8);
    ctx.lineTo(14.0, 0);
    ctx.lineTo(5.6, 1.8);
    ctx.lineTo(8.2, 3.6);
    ctx.lineTo(11.2, 5.8);
    ctx.quadraticCurveTo(4.0, 6.4, 2.0, 1.8);
    ctx.lineTo(-10.5, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Tyrkysové ratiště a zadní špička
    drawBox(ctx, -11.4, -1.5, 15.2, 3.0, 1.0, '#0e7490', OUTLINE, 1.4, false, '#67e8f9');
    drawShape(ctx, c => {
      c.moveTo(-10.8, -2.0);
      c.lineTo(-14.0, 0);
      c.lineTo(-10.8, 2.0);
      c.closePath();
    }, '#06b6d4', OUTLINE, 1.2, false);

    // Tři ostré tyrkysové hroty trojzubce (+X)
    drawShape(ctx, c => {
      c.moveTo(1.8, -2.0);
      c.quadraticCurveTo(4.2, -6.6, 11.4, -5.8);
      c.lineTo(8.0, -3.4);
      c.quadraticCurveTo(5.2, -3.5, 4.6, -1.6);
      c.lineTo(14.0, 0);
      c.lineTo(4.6, 1.6);
      c.quadraticCurveTo(5.2, 3.5, 8.0, 3.4);
      c.lineTo(11.4, 5.8);
      c.quadraticCurveTo(4.2, 6.6, 1.8, 2.0);
      c.closePath();
    }, '#06b6d4', OUTLINE, 1.5, false);

    // Vrstvené odlesky světla shora zleva na hrotech
    drawHighlight(ctx, c => {
      c.moveTo(4.2, -1.1);
      c.lineTo(12.4, 0);
      c.lineTo(4.2, 0.2);
      c.closePath();
    }, '#cffafe');
    drawHighlight(ctx, c => {
      c.moveTo(3.4, -4.4);
      c.lineTo(10.0, -5.2);
      c.lineTo(5.2, -3.2);
      c.closePath();
    }, '#ffffff');

    // Malá zlatá objímka na krčku trojzubce
    drawBox(ctx, 1.2, -2.4, 2.4, 4.8, 0.7, '#fbbf24', OUTLINE, 1.0, false, '#fef08a');

    ctx.restore();
  },

  /**
   * Velký ledový trojzubec (délka 36 px: od x = -18 po x = +18, bez přechodů)
   */
  tridentIce: function (ctx) {
    ctx.save();

    // Plochá ledově modrá aura kolem hrotů
    drawHighlight(ctx, c => c.ellipse(7.5, 0, 12.2, 9.5, 0, 0, TAU), 'rgba(125, 211, 252, 0.30)');

    // Stín vpravo dole
    ctx.save();
    ctx.translate(1.5, 2.0);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.moveTo(-18.0, 0);
    ctx.lineTo(-13.5, -2.4);
    ctx.lineTo(1.5, -2.4);
    ctx.lineTo(4.0, -8.5);
    ctx.lineTo(14.5, -7.2);
    ctx.lineTo(8.5, -2.4);
    ctx.lineTo(18.0, 0);
    ctx.lineTo(8.5, 2.4);
    ctx.lineTo(14.5, 7.2);
    ctx.lineTo(4.0, 8.5);
    ctx.lineTo(1.5, 2.4);
    ctx.lineTo(-13.5, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ledové ratiště s krystalickou patkou
    drawBox(ctx, -14.5, -2.0, 18.0, 4.0, 1.2, '#0284c7', OUTLINE, 1.5, false, '#7dd3fc');
    drawShape(ctx, c => {
      c.moveTo(-13.5, -2.8);
      c.lineTo(-18.0, 0);
      c.lineTo(-13.5, 2.8);
      c.closePath();
    }, '#38bdf8', OUTLINE, 1.3, false);

    // Krystalická hlava velkého ledového trojzubce
    drawShape(ctx, c => {
      c.moveTo(1.2, -2.6);
      c.lineTo(3.8, -8.6);
      c.lineTo(14.8, -7.0);
      c.lineTo(10.0, -4.0);
      c.lineTo(5.8, -4.4);
      c.lineTo(5.2, -2.2);
      c.lineTo(18.0, 0);
      c.lineTo(5.2, 2.2);
      c.lineTo(5.8, 4.4);
      c.lineTo(10.0, 4.0);
      c.lineTo(14.8, 7.0);
      c.lineTo(3.8, 8.6);
      c.lineTo(1.2, 2.6);
      c.closePath();
    }, '#38bdf8', OUTLINE, 1.6, false);

    // Vrstvené krystalové fasety a bílý lesk ledu
    drawHighlight(ctx, c => {
      c.moveTo(4.5, -1.6);
      c.lineTo(16.4, 0);
      c.lineTo(4.5, 0.2);
      c.closePath();
    }, '#e0f2fe');
    drawHighlight(ctx, c => {
      c.moveTo(4.4, -7.4);
      c.lineTo(13.2, -6.4);
      c.lineTo(5.6, -5.0);
      c.closePath();
    }, '#ffffff');
    drawHighlight(ctx, c => {
      c.moveTo(6.0, -0.9);
      c.lineTo(14.0, -0.1);
      c.lineTo(6.0, -0.2);
      c.closePath();
    }, '#ffffff');

    // Ledový krystal v těžišti záštity
    drawGem(ctx, 3.0, 0, 2.6, '#bae6fd', '#ffffff', 6, 0);

    ctx.restore();
  },

  /**
   * Zlatý královský trojzubec (délka 44 px: od x = -22 po x = +22, bez přechodů)
   */
  tridentKing: function (ctx) {
    ctx.save();

    // Zářivá zlatá aura kolem hrotů (vejde se bezpečně do 48×48 px)
    drawHighlight(ctx, c => c.ellipse(9.5, 0, 13.5, 10.6, 0, 0, TAU), 'rgba(255, 215, 64, 0.30)');

    // Stín vpravo dole
    ctx.save();
    ctx.translate(1.5, 2.0);
    ctx.fillStyle = SHADOW_COL;
    ctx.beginPath();
    ctx.moveTo(-22.0, 0);
    ctx.lineTo(-16.5, -2.8);
    ctx.lineTo(2.0, -2.4);
    ctx.quadraticCurveTo(5.2, -9.8, 17.8, -8.4);
    ctx.lineTo(11.5, -4.4);
    ctx.lineTo(7.2, -2.4);
    ctx.lineTo(22.0, 0);
    ctx.lineTo(7.2, 2.4);
    ctx.lineTo(11.5, 4.4);
    ctx.lineTo(17.8, 8.4);
    ctx.quadraticCurveTo(5.2, 9.8, 2.0, 2.4);
    ctx.lineTo(-16.5, 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Zdobené zlaté ratiště se špičatou patkou (-X)
    drawBox(ctx, -17.5, -2.2, 21.5, 4.4, 1.4, '#d97706', OUTLINE, 1.6, false, '#fef08a');
    drawShape(ctx, c => {
      c.moveTo(-16.8, -3.2);
      c.lineTo(-22.0, 0);
      c.lineTo(-16.8, 3.2);
      c.closePath();
    }, '#ffd740', OUTLINE, 1.4, false);

    // Kroužky podél královského ratiště
    drawBox(ctx, -9.0, -2.7, 2.4, 5.4, 0.7, '#ffd740', OUTLINE, 1.0, false, '#ffffff');
    drawBox(ctx, -2.5, -2.7, 2.4, 5.4, 0.7, '#ffd740', OUTLINE, 1.0, false, '#ffffff');

    // Velkolepá zlatá trojzubá hlavice se zpětnými háčky (+X)
    drawShape(ctx, c => {
      c.moveTo(2.2, -2.8);
      c.quadraticCurveTo(5.5, -10.2, 18.2, -8.4);
      c.lineTo(12.8, -4.8);
      c.lineTo(14.0, -6.2);
      c.quadraticCurveTo(7.5, -6.2, 6.4, -2.2);
      c.lineTo(22.0, 0);
      c.lineTo(6.4, 2.2);
      c.quadraticCurveTo(7.5, 6.2, 14.0, 6.2);
      c.lineTo(12.8, 4.8);
      c.lineTo(18.2, 8.4);
      c.quadraticCurveTo(5.5, 10.2, 2.2, 2.8);
      c.closePath();
    }, '#f59e0b', OUTLINE, 1.7, false);

    // Vrstvené zlaté a bílé odlesky na hrotech
    drawHighlight(ctx, c => {
      c.moveTo(5.8, -1.6);
      c.lineTo(20.4, 0);
      c.lineTo(5.8, 0.2);
      c.closePath();
    }, '#fef08a');
    drawHighlight(ctx, c => {
      c.moveTo(5.2, -7.8);
      c.quadraticCurveTo(10.5, -8.4, 16.5, -7.8);
      c.lineTo(10.0, -6.2);
      c.closePath();
    }, '#ffffff');
    drawHighlight(ctx, c => {
      c.moveTo(8.0, -1.0);
      c.lineTo(18.5, -0.1);
      c.lineTo(8.0, -0.2);
      c.closePath();
    }, '#ffffff');

    // Královský modrý safír vsazený uprostřed zlaté záštity
    drawDisk(ctx, 4.2, 0, 3.6, '#ffd740', OUTLINE, 1.3, false, '#ffff8d');
    drawGem(ctx, 4.2, 0, 2.2, '#2563eb', '#e0f2fe', 6, 0);

    ctx.restore();
  },

  /**
   * Ledová koule (hlavní koule průměr 14 px, tj. r = 7 px, bez přechodů)
   */
  iceBall: function (ctx) {
    ctx.save();

    // Plochá mrazivá aura kolem koule
    drawHighlight(ctx, c => c.arc(0, 0, 10.0, 0, TAU), 'rgba(125, 211, 252, 0.34)');

    // Krátká mrazivá tříšť letící za koulí doleva (-X)
    drawShape(ctx, c => {
      c.moveTo(-2.5, -5.6);
      c.lineTo(-12.5, -2.6);
      c.lineTo(-9.2, 0);
      c.lineTo(-12.5, 2.6);
      c.lineTo(-2.5, 5.6);
      c.closePath();
    }, '#38bdf8', OUTLINE, 1.3, false);
    drawHighlight(ctx, c => {
      c.moveTo(-3.2, -3.5);
      c.lineTo(-10.2, -1.5);
      c.lineTo(-7.8, 0);
      c.closePath();
    }, '#e0f2fe');

    // Samotná ledová koule o průměru 14 px (poloměr 7 px) se stínem
    drawShape(ctx, c => c.arc(0, 0, 7.0, 0, TAU), '#0284c7', OUTLINE, 1.7, true, 1.4, 1.8);

    // Krystalické vrstvy a odlesky shora zleva
    drawHighlight(ctx, c => c.arc(-0.8, -0.8, 5.4, 0, TAU), '#38bdf8');
    drawShape(ctx, c => polyPath(c, -0.4, -0.4, 4.2, 6, PI / 6), '#bae6fd', '#0284c7', 0.9, false);
    drawHighlight(ctx, c => c.arc(-2.2, -2.2, 2.1, 0, TAU), '#ffffff');

    // Dvě drobné odlétající vločky/ledové jiskry
    drawDisk(ctx, -14.2, -3.2, 1.1, '#e0f2fe', OUTLINE, 0.8, false);
    drawDisk(ctx, -13.0, 3.6, 1.0, '#bae6fd', OUTLINE, 0.8, false);

    ctx.restore();
  }
});

// ============================================================================
// POMOCNÉ FUNKCE PRO VĚŽ KROTITEL ŠELEM (krotitel_selem, poloměr 18 px)
// ============================================================================

/**
 * Nakreslí dřevěný kbelík plný stříbřitých ryb na okraji plošiny (C1 Lvl 1+)
 */
function krotitel_drawFishBucket(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);

  // Dřevěný kbelík s kovovou obručí
  drawDisk(ctx, 0, 0, 5.4, '#78350f', OUTLINE, 1.6, true, '#b45309');
  drawDisk(ctx, 0, 0, 4.3, '#0284c7', OUTLINE, 1.2, false, '#38bdf8');

  // Ocelová obruč a kovové ucho kbelíku
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 5.1, -0.8, 1.9);
  ctx.stroke();

  // Dvě drobné stříbrnomodré ryby vykukující z kbelíku
  for (const f of [{ fx: -1.3, fy: -0.8, rot: -0.6 }, { fx: 1.4, fy: 1.0, rot: 0.7 }]) {
    ctx.save();
    ctx.translate(f.fx, f.fy);
    ctx.rotate(f.rot);
    // Tělíčko ryby
    drawShape(ctx, c => c.ellipse(0, 0, 2.8, 1.4, 0, 0, TAU), '#cbd5e1', OUTLINE, 1.0, false);
    drawHighlight(ctx, c => c.ellipse(-0.4, -0.4, 1.4, 0.55, 0, 0, TAU), '#ffffff');
    // Ocasní ploutvička vyčnívající ven
    drawShape(ctx, c => {
      c.moveTo(2.4, 0);
      c.lineTo(4.6, -1.6);
      c.lineTo(3.9, 0);
      c.lineTo(4.6, 1.6);
      c.closePath();
    }, '#64748b', OUTLINE, 0.9, false);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Nakreslí skvrnité ještěří vejce u nohou krotitele (C2 Lvl 1+)
 */
function krotitel_drawLizardEggs(ctx, x, y, isRoyal) {
  ctx.save();
  ctx.translate(x, y);

  // Hnízdečko z listů / mechu pod vejci
  drawDisk(ctx, 0.5, 0.5, 5.2, isRoyal ? '#b45309' : '#3f6212', OUTLINE, 1.3, false, isRoyal ? '#f59e0b' : '#65a30d');

  const eggs = [
    { ex: -1.6, ey: -1.2, rx: 3.4, ry: 2.5, rot: -0.45, col: isRoyal ? '#fde047' : '#a3e635', hi: '#ffffff', spot: isRoyal ? '#dc2626' : '#15803d' },
    { ex: 2.0, ey: 1.5, rx: 3.0, ry: 2.2, rot: 0.55, col: isRoyal ? '#fb923c' : '#bef264', hi: '#ffffff', spot: isRoyal ? '#991b1b' : '#166534' }
  ];

  for (const e of eggs) {
    ctx.save();
    ctx.translate(e.ex, e.ey);
    ctx.rotate(e.rot);
    drawShape(ctx, c => {
      c.moveTo(e.rx, 0);
      c.quadraticCurveTo(e.rx * 0.6, -e.ry, -e.rx * 0.25, -e.ry);
      c.quadraticCurveTo(-e.rx, -e.ry * 0.85, -e.rx, 0);
      c.quadraticCurveTo(-e.rx, e.ry * 0.85, -e.rx * 0.25, e.ry);
      c.quadraticCurveTo(e.rx * 0.6, e.ry, e.rx, 0);
      c.closePath();
    }, e.col, OUTLINE, 1.3, true, 1.2, 1.5);
    drawDisk(ctx, -0.8, -0.4, 0.85, e.spot, null, 0, false);
    drawDisk(ctx, 0.9, 0.6, 0.7, e.spot, null, 0, false);
    drawHighlight(ctx, c => c.arc(-0.7, -0.9, 0.85, 0, TAU), e.hi);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Nakreslí jedno stylizované pírko (pro rukávy, klobouk, plášť i obří hnízdo)
 */
function krotitel_drawFeather(ctx, x, y, len, halfW, rot, col, hiCol, tipCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  drawShape(ctx, c => {
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.45, -halfW, len, 0);
    c.quadraticCurveTo(len * 0.45, halfW, 0, 0);
    c.closePath();
  }, col, OUTLINE, 1.2, false);

  // Odlesk horního praporu pera
  drawHighlight(ctx, c => {
    c.moveTo(len * 0.14, -0.2);
    c.quadraticCurveTo(len * 0.48, -halfW * 0.76, len * 0.88, -0.2);
    c.lineTo(len * 0.20, 0);
    c.closePath();
  }, hiCol);

  // Barevná špička pera (pokud je zadána)
  if (tipCol) {
    drawShape(ctx, c => {
      c.moveTo(len * 0.64, -halfW * 0.56);
      c.quadraticCurveTo(len * 0.84, -halfW * 0.34, len, 0);
      c.quadraticCurveTo(len * 0.84, halfW * 0.34, len * 0.64, halfW * 0.56);
      c.closePath();
    }, tipCol, OUTLINE, 0.9, false);
  }

  // Středový stvol pera
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.45)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(0.8, 0);
  ctx.lineTo(len * 0.86, 0);
  ctx.stroke();

  ctx.restore();
}

/**
 * Nakreslí obří žraločí čelist Megalodona tvořící klenutou bránu na podstavci (C1 Lvl 5)
 */
function krotitel_drawMegalodonJaw(ctx) {
  ctx.save();

  // Hlubinná azurová aura kolem brány z čelistí (vejde se do r = 35.5 px)
  drawHighlight(ctx, c => c.arc(0, 0, 35.0, 0, TAU), 'rgba(14, 165, 233, 0.22)');

  // Podkladová prastará dřevěno-kamenná plošina s vlnkami
  drawWoodDeckBase(ctx, 20.5, '#334155', '#64748b', '#0f172a');

  // Vnitřní řada ostrých trojúhelníkových zubů Megalodona směřujících dovnitř brány
  const toothCount = 11;
  for (let i = 0; i < toothCount; i++) {
    const a = PI * 0.38 + (i / (toothCount - 1)) * (PI * 1.24);
    ctx.save();
    ctx.rotate(a);
    // Velký ostrý zub Megalodona směřující ke středu
    drawShape(ctx, c => {
      c.moveTo(27.5, -2.5);
      c.lineTo(18.8, 0);
      c.lineTo(27.5, 2.5);
      c.closePath();
    }, '#f8fafc', OUTLINE, 1.3, false);
    drawHighlight(ctx, c => {
      c.moveTo(26.6, -1.3);
      c.lineTo(20.4, 0);
      c.lineTo(26.6, 0.1);
      c.closePath();
    }, '#ffffff');
    ctx.restore();
  }

  // Samotný masivní kostěný oblouk horní čelisti (podkovovitá brána o poloměru ~31.5 px)
  drawShape(ctx, c => {
    c.arc(0, 0, 32.2, PI * 0.34, PI * 1.66);
    c.quadraticCurveTo(17.5, -25.0, 11.5, -22.2);
    c.arc(0, 0, 25.0, PI * 1.64, PI * 0.36, true);
    c.quadraticCurveTo(17.5, 25.0, Math.cos(PI * 0.34) * 32.2, Math.sin(PI * 0.34) * 32.2);
    c.closePath();
  }, '#e2e8f0', OUTLINE, 2.2, true, 2.6, 3.2);

  // Odlesk světla shora zleva podél kostěného oblouku čelisti
  drawHighlight(ctx, c => {
    c.arc(0, 0, 30.8, PI * 0.72, PI * 1.56);
    c.arc(0, 0, 27.6, PI * 1.56, PI * 0.72, true);
    c.closePath();
  }, '#ffffff');

  // Zlaté okované spony a modré drahokamy držící bránu pohromadě
  for (const ba of [PI * 0.56, PI, PI * 1.44]) {
    ctx.save();
    ctx.rotate(ba);
    drawBox(ctx, 24.4, -3.2, 8.6, 6.4, 1.4, '#d97706', OUTLINE, 1.4, false, '#fef08a');
    drawGem(ctx, 28.7, 0, 1.9, '#38bdf8', '#ffffff', 6, 0);
    ctx.restore();
  }

  // Koncové pilíře brány s kovovými kroužky
  for (const sd of [-1, 1]) {
    drawDisk(ctx, 13.8, sd * 24.5, 4.4, '#cbd5e1', OUTLINE, 1.6, true, '#ffffff');
    drawRivet(ctx, 13.8, sd * 24.5, 1.4, '#ffd740');
  }

  ctx.restore();
}

/**
 * Nakreslí velká sokolnická bidla a sedícího orla skalního na podstavci (C3 Lvl 3)
 */
function krotitel_drawEaglePerches(ctx) {
  ctx.save();

  // Pevná horská dřevěná plošina okovaná železem
  drawWoodDeckBase(ctx, 19.5, '#9a6b3e', '#d4a373', '#5c4033');

  // Dvě velká bidla (T-stojany) vlevo nahoře a vpravo dole u okraje plošiny
  const perches = [
    { x: -16.5, y: -15.5, rot: -0.68, hasEagle: false },
    { x: 16.5, y: 15.5, rot: 2.45, hasEagle: false }
  ];

  for (const p of perches) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);

    // Masivní dřevěné bidlo (příčná tyč omotaná provazem a stojánek)
    drawDisk(ctx, 0, 0, 4.2, '#475569', OUTLINE, 1.4, true, '#94a3b8');
    drawBox(ctx, -3.2, -10.5, 6.4, 21.0, 2.4, '#78350f', OUTLINE, 1.7, true, '#b45309');

    // Omotaný provaz na bidle pro lepší úchop drápů
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.6;
    for (let ry = -6.5; ry <= 6.5; ry += 3.2) {
      ctx.beginPath();
      ctx.moveTo(-2.6, ry);
      ctx.lineTo(2.6, ry + 1.2);
      ctx.stroke();
    }

    if (p.hasEagle) {
      // Hrdý sedící orel skalní na velkém bidle (pohled shora se složenými křídly)
      // Ocasní pera dozadu
      drawShape(ctx, c => {
        c.moveTo(-3.2, -2.4);
        c.lineTo(-9.5, -3.8);
        c.lineTo(-8.2, 0);
        c.lineTo(-9.5, 3.8);
        c.lineTo(-3.2, 2.4);
        c.closePath();
      }, '#5c4033', OUTLINE, 1.3, true, 1.6, 2.0);

      // Složená mohutná křídla orla
      drawShape(ctx, c => c.ellipse(-0.5, 0, 6.2, 5.2, 0, 0, TAU), '#78350f', OUTLINE, 1.6, true, 1.6, 2.0);
      drawHighlight(ctx, c => c.ellipse(-1.2, -1.6, 3.8, 2.0, -0.15, 0, TAU), '#b45309');

      // Zlatohnědé peří na krku a hlavička orla skalního se zahnutým zlatým zobákem
      drawDisk(ctx, 4.2, 0, 3.3, '#d97706', OUTLINE, 1.4, false, '#fde68a');
      drawShape(ctx, c => {
        c.moveTo(6.6, -1.5);
        c.lineTo(10.2, 0);
        c.lineTo(6.6, 1.5);
        c.closePath();
      }, '#facc15', OUTLINE, 1.2, false);
      drawDisk(ctx, 5.4, -1.2, 0.6, '#111111', null, 0, false);
      drawDisk(ctx, 5.4, 1.2, 0.6, '#111111', null, 0, false);
    } else {
      // Na druhém bidle je zavěšená kožená sokolnická vábnička s pery
      drawDisk(ctx, 1.0, 0, 3.2, '#b45309', OUTLINE, 1.3, false, '#f59e0b');
      krotitel_drawFeather(ctx, 1.5, -1.2, 6.5, 2.0, -0.5, '#f8fafc', '#ffffff', '#78350f');
      krotitel_drawFeather(ctx, 1.5, 1.2, 6.5, 2.0, 0.5, '#f8fafc', '#ffffff', '#78350f');
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Nakreslí obří hnízdo bájného ptáka Noha se zářivými zlatými pery (C3 Lvl 5)
 */
function krotitel_drawRocNest(ctx) {
  ctx.save();

  // Zářivá slunečně-zlatá aura obřího hnízda (v poloměru do 35.5 px)
  drawHighlight(ctx, c => c.arc(0, 0, 35.2, 0, TAU), 'rgba(255, 215, 64, 0.28)');

  // Šest velikých zářivých zlatých per vyčnívajících z obřího hnízda
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.25;
    krotitel_drawFeather(
      ctx, Math.cos(a) * 19.5, Math.sin(a) * 19.5,
      14.5, 4.2, a, '#f59e0b', '#ffff8d', '#ffd740'
    );
  }

  // Základní široký věnec obřího hnízda (r = 26.5 px)
  drawDisk(ctx, 0, 0, 26.5, '#78350f', OUTLINE, 2.2, true, '#b45309');

  // Propletené silné větve a zlaté proutky tvořící mohutnou stěnu hnízda
  seed(755);
  const twigs = 16;
  for (let i = 0; i < twigs; i++) {
    const a = (i * TAU) / twigs + (rand() - 0.5) * 0.14;
    const rad = 22.0 + (rand() - 0.5) * 2.4;
    const len = 9.0 + rand() * 3.5;
    const isGoldTwig = i % 4 === 0;
    ctx.save();
    ctx.translate(Math.cos(a) * rad, Math.sin(a) * rad);
    ctx.rotate(a + PI * 0.5 + (rand() - 0.5) * 0.28);
    drawBox(
      ctx, -len * 0.5, -1.7, len, 3.4, 1.3,
      isGoldTwig ? '#fbbf24' : '#92400e', OUTLINE, 1.3, false,
      isGoldTwig ? '#ffff8d' : '#d97706'
    );
    ctx.restore();
  }

  // Vnitřní královská dřevěná plošina uprostřed obřího hnízda
  drawWoodDeckBase(ctx, 18.0, '#b45309', '#fde68a', '#ffb300');

  // Čtyři drobné zářivé safíry po obvodu vnitřního věnce
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + PI / 4;
    drawGem(ctx, Math.cos(a) * 18.0, Math.sin(a) * 18.0, 2.2, '#2563eb', '#ffffff', 6, a);
  }

  ctx.restore();
}

/**
 * Nakreslí zadní plášť nebo žraločí ploutev na zádech krotitele (-X)
 */
function krotitel_drawBackGear(ctx, cfg) {
  ctx.save();
  const { backType } = cfg;

  if (backType === 'orcaCape' || backType === 'megaCape') {
    // C1 Lvl 4–5: Černobílý plášť Kosatky (u Megalodona se zlatým lemem) + ploutev
    const isMega = backType === 'megaCape';
    const len = isMega ? 24.5 : 21.5;
    const halfW = isMega ? 13.0 : 11.2;

    // Černý lesklý plášť
    drawShape(ctx, c => {
      c.moveTo(-2.5, -halfW * 0.72);
      c.quadraticCurveTo(-len * 0.55, -halfW * 1.10, -len, -halfW * 0.72);
      c.quadraticCurveTo(-len - 2.2, 0, -len, halfW * 0.72);
      c.quadraticCurveTo(-len * 0.55, halfW * 1.10, -2.5, halfW * 0.72);
      c.closePath();
    }, '#111827', OUTLINE, 1.9, true, 2.2, 2.8);

    // Typické velké bílé boční znaky kosatky na plášti
    for (const sd of [-1, 1]) {
      drawShape(ctx, c => {
        c.ellipse(-len * 0.58, sd * (halfW * 0.48), len * 0.28, halfW * 0.24, sd * 0.25, 0, TAU);
      }, '#f8fafc', OUTLINE, 1.1, false);
    }
    // Bílý pruh podél zadního okraje (u Megalodona zlatý lem)
    ctx.strokeStyle = isMega ? '#ffd740' : '#f8fafc';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len + 2.2, -halfW * 0.62);
    ctx.quadraticCurveTo(-len - 0.5, 0, -len + 2.2, halfW * 0.62);
    ctx.stroke();

    // Výrazná hřbetní ploutev na zádech (-X)
    drawShape(ctx, c => {
      c.moveTo(-3.0, -2.4);
      c.quadraticCurveTo(-11.5, -3.5, -18.5, 0);
      c.quadraticCurveTo(-11.5, 3.5, -3.0, 2.4);
      c.closePath();
    }, '#18181b', OUTLINE, 1.7, true, 1.8, 2.2);
    drawHighlight(ctx, c => {
      c.moveTo(-4.5, -1.5);
      c.quadraticCurveTo(-10.5, -2.1, -15.6, -0.2);
      c.lineTo(-4.5, -0.1);
      c.closePath();
    }, isMega ? '#ffd740' : '#cbd5e1');
  } else if (backType === 'sharkFin') {
    // C1 Lvl 3: Bílý žralok — šedomodrá žraločí ploutev na zádech
    drawShape(ctx, c => {
      c.moveTo(-2.5, -2.8);
      c.quadraticCurveTo(-10.5, -4.4, -18.8, 0);
      c.quadraticCurveTo(-10.5, 4.4, -2.5, 2.8);
      c.closePath();
    }, '#64748b', OUTLINE, 1.8, true, 2.0, 2.5);
    drawHighlight(ctx, c => {
      c.moveTo(-4.0, -1.8);
      c.quadraticCurveTo(-10.0, -2.8, -16.4, -0.2);
      c.lineTo(-4.0, -0.1);
      c.closePath();
    }, '#cbd5e1');
    // Dva malé kožené řemínky držící ploutev
    drawBox(ctx, -6.2, -3.4, 2.0, 6.8, 0.5, '#78350f', OUTLINE, 1.0, false);
  } else if (backType === 'dinoHideCape') {
    // C2 Lvl 5: Král ještěrů — široký šupinatý plášť z kůže ještěra se zlatým lemem
    const len = 25.0;
    const halfW = 13.4;
    drawShape(ctx, c => {
      c.moveTo(-2.5, -halfW * 0.74);
      c.quadraticCurveTo(-len * 0.55, -halfW * 1.12, -len, -halfW * 0.78);
      c.lineTo(-len + 3.2, -halfW * 0.34);
      c.lineTo(-len - 2.4, 0);
      c.lineTo(-len + 3.2, halfW * 0.34);
      c.lineTo(-len, halfW * 0.78);
      c.quadraticCurveTo(-len * 0.55, halfW * 1.12, -2.5, halfW * 0.74);
      c.closePath();
    }, '#991b1b', OUTLINE, 1.9, true, 2.4, 3.0);

    drawHighlight(ctx, c => {
      c.moveTo(-3.6, -halfW * 0.58);
      c.quadraticCurveTo(-len * 0.52, -halfW * 0.85, -len + 2.8, -halfW * 0.58);
      c.quadraticCurveTo(-len * 0.50, -halfW * 0.22, -3.6, -halfW * 0.14);
      c.closePath();
    }, '#dc2626');

    // Ještěří šupiny a zlatý hřbetní hřeben na plášti
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 1.2;
    for (const sx of [-9.5, -14.5, -19.5]) {
      for (const sy of [-5.2, 0, 5.2]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 2.1, PI * 0.5, PI * 1.5);
        ctx.stroke();
      }
    }
    // Zlaté ostny podél středové páteře pláště
    for (const ox of [-9.0, -14.5, -20.0]) {
      drawShape(ctx, c => {
        c.moveTo(ox + 2.0, -1.6);
        c.lineTo(ox - 3.0, 0);
        c.lineTo(ox + 2.0, 1.6);
        c.closePath();
      }, '#ffd740', OUTLINE, 1.1, false);
    }
  } else if (backType === 'condorCape' || backType === 'rocCape') {
    // C3 Lvl 4 (Plášť z černých per) a C3 Lvl 5 (Plášť ze zlatých per ptáka Noha)
    const isRoc = backType === 'rocCape';
    const fCol = isRoc ? '#f59e0b' : '#18181b';
    const fHi = isRoc ? '#ffff8d' : '#52525b';
    const tipCol = isRoc ? '#ffd740' : '#334155';

    // Vějíř dlouhých per tvořící rozevlátý opeřený plášť dozadu (-X)
    const count = isRoc ? 9 : 7;
    const fLen = isRoc ? 22.5 : 19.5;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1) - 0.5; // -0.5 až +0.5
      const ang = PI + t * 1.28;
      const len = fLen * (1.0 - Math.abs(t) * 0.25);
      krotitel_drawFeather(ctx, -3.5, t * 10.0, len, isRoc ? 4.2 : 3.7, ang, fCol, fHi, tipCol);
    }

    // Límec z prachového peří za krkem (bílý u kondora, zářivě bílý/zlatý u Noha)
    for (let i = -2; i <= 2; i++) {
      drawDisk(ctx, -4.5, i * 3.0, 2.5, isRoc ? '#fef08a' : '#e2e8f0', OUTLINE, 1.1, false, '#ffffff');
    }
  }

  ctx.restore();
}

/**
 * Nakreslí krotitelskou hůl / harpunu / kostěnou hůl / zlatou hůl ptáka Noha v pravé ruce (+Y)
 */
function krotitel_drawWeapon(ctx, cfg) {
  ctx.save();
  const { style, firing } = cfg;

  // Šťouchání holí vpřed k +X při útoku (firing 0–1)
  const thrust = firing * 6.5;
  const wy = 6.8;
  ctx.translate(thrust, wy);

  if (style === 'harpoon' || style === 'megaHarpoon') {
    // C1 Lvl 3–5: Námořní harpuna se zpětnými háky a lanem (u Megalodona ze zlata a zubů)
    const isMega = style === 'megaHarpoon';
    const shaftCol = isMega ? '#b45309' : '#78350f';
    const shaftHi = isMega ? '#fde047' : '#b45309';
    const tipCol = isMega ? '#ffd740' : '#94a3b8';
    const tipHi = '#ffffff';

    // Ratiště harpuny
    drawBox(ctx, -9.0, -1.6, 22.5, 3.2, 1.0, shaftCol, OUTLINE, 1.5, true, shaftHi);

    // Namotané lano na konci harpuny
    drawDisk(ctx, -8.5, 0, 2.3, '#fde68a', OUTLINE, 1.1, false);

    // Ostrý hrot harpuny se zpětnými háky (+X)
    drawShape(ctx, c => {
      c.moveTo(23.5, 0);
      c.lineTo(12.0, -5.2);
      c.lineTo(14.5, -1.6);
      c.lineTo(10.5, -3.2);
      c.lineTo(12.2, 0);
      c.lineTo(10.5, 3.2);
      c.lineTo(14.5, 1.6);
      c.lineTo(12.0, 5.2);
      c.closePath();
    }, tipCol, OUTLINE, 1.6, true, 1.6, 2.0);

    drawHighlight(ctx, c => {
      c.moveTo(21.6, 0);
      c.lineTo(13.6, -3.6);
      c.lineTo(15.2, -0.4);
      c.closePath();
    }, tipHi);

    if (isMega) {
      drawGem(ctx, 13.8, 0, 1.7, '#38bdf8', '#ffffff', 6, 0);
    }
  } else if (style === 'dinoStaff' || style === 'kingStaff') {
    // C2 Lvl 3–5: Lovecká hůl s drápy a kostěným/zlatým hrotem
    const isKing = style === 'kingStaff';
    drawBox(ctx, -8.5, -1.8, 22.0, 3.6, 1.2, isKing ? '#b45309' : '#6d4c41', OUTLINE, 1.5, true, isKing ? '#fde047' : '#a1887f');
    // Kožený/zlatý ovin u hlavice
    drawBox(ctx, 10.5, -2.6, 3.6, 5.2, 0.9, isKing ? '#ffd740' : '#dc2626', OUTLINE, 1.2, false);
    // Dva zakřivené ještěří drápy na špičce hole
    for (const sd of [-1, 1]) {
      drawShape(ctx, c => {
        c.moveTo(13.2, sd * 1.4);
        c.quadraticCurveTo(18.5, sd * 5.2, 22.0, sd * 1.4);
        c.quadraticCurveTo(17.5, sd * 2.2, 13.2, sd * 0.4);
        c.closePath();
      }, isKing ? '#ffd740' : '#f8fafc', OUTLINE, 1.3, false);
    }
    if (isKing) {
      drawGem(ctx, 15.2, 0, 2.2, '#ef4444', '#ffffff', 6, 0);
    }
  } else if (style === 'birdStaff' || style === 'rocStaff') {
    // C3 Lvl 3–5: Sokolnická hůl s ptačím drápem / zlatým perem ptáka Noha
    const isRoc = style === 'rocStaff';
    drawBox(ctx, -8.5, -1.6, 22.5, 3.2, 1.1, isRoc ? '#d97706' : '#78350f', OUTLINE, 1.5, true, isRoc ? '#ffff8d' : '#c68642');
    // Hlavice hole s drahokamem a vlajícím perem
    drawDisk(ctx, 15.2, 0, isRoc ? 3.5 : 2.8, isRoc ? '#ffd740' : '#f59e0b', OUTLINE, 1.4, false, '#ffffff');
    drawGem(ctx, 15.2, 0, 1.6, isRoc ? '#2563eb' : '#ef4444', '#ffffff', 6, 0);
    krotitel_drawFeather(
      ctx, 15.5, 0, isRoc ? 9.5 : 7.0, isRoc ? 3.0 : 2.2, 0,
      isRoc ? '#ffd740' : '#f8fafc', '#ffffff', isRoc ? '#ff6d00' : '#1e293b'
    );
  } else {
    // Základní krotitelská dřevěná hůl s mosazným kováním na šťouchání
    drawBox(ctx, -8.5, -1.6, 24.5, 3.2, 1.2, '#8d5524', OUTLINE, 1.6, true, '#d4a373');
    // Kožený ovin a mosazná špička hole
    drawBox(ctx, 2.0, -1.9, 4.2, 3.8, 0.7, '#5d4037', OUTLINE, 1.0, false);
    drawBox(ctx, 14.0, -2.0, 4.0, 4.0, 1.2, '#fbbf24', OUTLINE, 1.3, false, '#fef08a');
  }

  // Drobný nárazový záblesk při šťouchu holí
  if (firing > 0.3) {
    drawStar(ctx, 22.0, 0, 4.5 * firing, 1.8 * firing, 5, '#fef08a', OUTLINE, 0.9, firing);
  }

  ctx.restore();
}

/**
 * Nakreslí hlavu krotitele: široký klobouk (s pírky u C2 L3, s pery u C3)
 * nebo lebku ještěra (C2 L4) či zlatou lebku Krále ještěrů (C2 L5)
 */
function krotitel_drawHead(ctx, cfg) {
  ctx.save();
  const {
    headType, brimCol, brimHi, bandCol, crownCol,
    hasRaptorFeathers, hasSharkTeeth, isRocCrown
  } = cfg;

  if (headType === 'dinoSkull' || headType === 'goldSkull') {
    // C2 Lvl 4 (Tyranosaurus — kostěná lebka) a C2 Lvl 5 (Král ještěrů — zlatá lebka)
    const isGold = headType === 'goldSkull';
    const skullCol = isGold ? '#f59e0b' : '#f1f5f9';
    const skullHi = isGold ? '#ffff8d' : '#ffffff';
    const eyeCol = isGold ? '#ff1744' : '#ef4444';

    // Pírka za lebkou (dědictví C2 L3 Raptora)
    krotitel_drawFeather(ctx, -4.5, -2.5, 9.2, 2.6, PI + 0.45, '#ef4444', '#fca5a5', '#fef08a');
    krotitel_drawFeather(ctx, -5.0, 0, 10.2, 2.8, PI, isGold ? '#ffd740' : '#f97316', '#fffbeb', '#dc2626');
    krotitel_drawFeather(ctx, -4.5, 2.5, 9.2, 2.6, PI - 0.45, '#10b981', '#a7f3d0', '#fef08a');

    // Boční ostré zuby čenichu vyčnívající po stranách vpředu
    for (const sd of [-1, 1]) {
      for (const tx of [4.2, 7.2]) {
        drawShape(ctx, c => {
          c.moveTo(tx - 1.2, sd * 2.8);
          c.lineTo(tx + 0.6, sd * 5.2);
          c.lineTo(tx + 1.4, sd * 2.4);
          c.closePath();
        }, '#ffffff', OUTLINE, 1.0, false);
      }
    }

    // Zlatá záře kolem zlaté lebky Krále ještěrů
    if (isGold) {
      drawHighlight(ctx, c => c.arc(1.5, 0, 9.5, 0, TAU), 'rgba(255, 215, 64, 0.34)');
    }

    // Tvar masivní lebky T-Rexe v pohledu shora (široká vzadu, silný čenich na +X)
    drawShape(ctx, c => {
      c.moveTo(-5.8, -5.2);
      c.quadraticCurveTo(0.2, -6.8, 4.4, -4.0);
      c.lineTo(10.5, -2.8);
      c.quadraticCurveTo(12.2, 0, 10.5, 2.8);
      c.lineTo(4.4, 4.0);
      c.quadraticCurveTo(0.2, 6.8, -5.8, 5.2);
      c.quadraticCurveTo(-7.2, 0, -5.8, -5.2);
      c.closePath();
    }, skullCol, OUTLINE, 1.9, true, 2.0, 2.5);

    // Horní odlesk na čele a čenichu lebky
    drawHighlight(ctx, c => {
      c.moveTo(-4.0, -3.6);
      c.quadraticCurveTo(1.0, -4.6, 9.4, -1.5);
      c.lineTo(8.8, -0.2);
      c.quadraticCurveTo(1.0, -1.4, -4.0, -1.2);
      c.closePath();
    }, skullHi);

    // Hluboké oční důlky se žhavýma očima uvnitř a nosní otvory vpředu
    drawDisk(ctx, 1.2, -3.2, 2.0, '#18181b', OUTLINE, 1.0, false);
    drawDisk(ctx, 1.2, 3.2, 2.0, '#18181b', OUTLINE, 1.0, false);
    drawDisk(ctx, 1.6, -3.2, 1.05, eyeCol, null, 0, false);
    drawDisk(ctx, 1.6, 3.2, 1.05, eyeCol, null, 0, false);
    drawDisk(ctx, 8.8, -1.3, 0.9, '#18181b', null, 0, false);
    drawDisk(ctx, 8.8, 1.3, 0.9, '#18181b', null, 0, false);

    // Královská korunka / rubínový hřeben na zlaté lebce (C2 L5)
    if (isGold) {
      drawGem(ctx, -2.0, 0, 2.1, '#dc2626', '#ffffff', 6, 0);
      drawShape(ctx, c => {
        c.moveTo(-4.5, -4.2); c.lineTo(-8.5, -6.2); c.lineTo(-5.2, -1.8); c.closePath();
      }, '#ffd740', OUTLINE, 1.1, false);
      drawShape(ctx, c => {
        c.moveTo(-4.5, 4.2); c.lineTo(-8.5, 6.2); c.lineTo(-5.2, 1.8); c.closePath();
      }, '#ffd740', OUTLINE, 1.1, false);
    }

    ctx.restore();
    return;
  }

  // Klasický široký krotitelský klobouk (shora mírně oválný pro dynamiku)
  drawShape(ctx, c => c.ellipse(0, 0, 7.6, 8.4, 0, 0, TAU), brimCol, OUTLINE, 1.9, true, 2.0, 2.5);
  drawHighlight(ctx, c => c.ellipse(-1.4, -1.6, 4.6, 5.0, -0.2, 0, TAU), brimHi);

  // Stuha klobouku a dýnko uprostřed
  drawDisk(ctx, 0, 0, 4.9, bandCol, OUTLINE, 1.4, false);
  drawDisk(ctx, -0.2, 0, 3.8, crownCol, OUTLINE, 1.3, false, brimHi);

  // Ozdoby klobouku podle cesty:
  // 1) C2 Lvl 3: Vějíř barevných pírek zastrčených za kloboukem (Raptor)
  if (hasRaptorFeathers) {
    krotitel_drawFeather(ctx, -3.5, -3.2, 9.5, 2.6, PI + 0.52, '#ef4444', '#fca5a5', '#fef08a');
    krotitel_drawFeather(ctx, -4.2, -0.6, 10.6, 2.8, PI + 0.08, '#f97316', '#fed7aa', '#dc2626');
    krotitel_drawFeather(ctx, -3.8, 2.2, 9.2, 2.5, PI - 0.42, '#06b6d4', '#a5f3fc', '#1d4ed8');
  }

  // 2) C1 Lvl 3–5: Žraločí zuby podél stuhy klobouku
  if (hasSharkTeeth) {
    for (const ta of [-0.7, 0, 0.7]) {
      ctx.save();
      ctx.rotate(ta);
      drawShape(ctx, c => {
        c.moveTo(4.2, -1.2);
        c.lineTo(7.4, 0);
        c.lineTo(4.2, 1.2);
        c.closePath();
      }, '#ffffff', OUTLINE, 1.0, false);
      ctx.restore();
    }
  }

  // 3) C3 Lvl 3–5: Dravčí / kondorčí / zlatá pera na klobouku + královský drahokam u Noha
  if (isRocCrown === 'eagle') {
    krotitel_drawFeather(ctx, -2.5, -3.6, 8.2, 2.3, PI + 0.55, '#f8fafc', '#ffffff', '#78350f');
    krotitel_drawFeather(ctx, -2.5, 3.6, 8.2, 2.3, PI - 0.55, '#f8fafc', '#ffffff', '#78350f');
  } else if (isRocCrown === 'condor') {
    krotitel_drawFeather(ctx, -2.5, -4.0, 9.4, 2.6, PI + 0.62, '#18181b', '#52525b', '#e2e8f0');
    krotitel_drawFeather(ctx, -2.5, 4.0, 9.4, 2.6, PI - 0.62, '#18181b', '#52525b', '#e2e8f0');
  } else if (isRocCrown === 'roc') {
    krotitel_drawFeather(ctx, -2.0, -4.2, 10.6, 2.9, PI + 0.68, '#ffd740', '#ffffff', '#ff6d00');
    krotitel_drawFeather(ctx, -2.0, 4.2, 10.6, 2.9, PI - 0.68, '#ffd740', '#ffffff', '#ff6d00');
    drawStar(ctx, 2.2, 0, 4.2, 2.0, 5, '#ffd740', OUTLINE, 1.1, 0);
    drawGem(ctx, 2.2, 0, 1.6, '#2563eb', '#ffffff', 6, 0);
  }

  ctx.restore();
}

// ============================================================================
// HLAVNÍ DEFINICE VĚŽE: KROTITEL ŠELEM (krotitel_selem, poloměr 18 px)
// ============================================================================

TDS.drawers.krotitel_selem = {
  /**
   * Neotáčivý podstavec: dřevěná plošina + kbelík s rybami / vejce / brána / bidla / hnízdo
   */
  base: function (ctx, up) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1 } = mp;

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // ------------------------------------------------------------------------
    // 1. HLAVNÍ PODSTAVEC PODLE NEJVYŠŠÍ CESTY
    // ------------------------------------------------------------------------
    if (isC1L5) {
      // C1 Lvl 5: Megalodon — Obří čelist jako brána kolem plošiny
      krotitel_drawMegalodonJaw(ctx);
    } else if (isC1L4) {
      // C1 Lvl 4: Kosatka — Tmavá námořní plošina s bílými vlnkami a černobílými sloupky
      drawHighlight(ctx, c => c.arc(0, 0, 26.5, 0, TAU), 'rgba(56, 189, 248, 0.22)');
      drawWoodDeckBase(ctx, 19.5, '#334155', '#64748b', '#0f172a');
      // Pěnové vlnky a kostěné sloupky kolem okraje
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.lineWidth = 2.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 22.8, -2.2, -0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 22.8, 0.9, 2.2);
      ctx.stroke();
      for (const a of [0.3, PI - 0.3, PI + 0.3, -0.3]) {
        drawDisk(ctx, Math.cos(a) * 19.0, Math.sin(a) * 19.0, 2.6, '#111827', OUTLINE, 1.3, false, '#ffffff');
      }
    } else if (isC1L3) {
      // C1 Lvl 3: Bílý žralok — Mořská dřevěná plošina lemovaná lanem a žraločími zuby
      drawWoodDeckBase(ctx, 19.0, '#64748b', '#94a3b8', '#1e3a8a');
      // Bílé žraločí zuby po obvodu
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 6 + 0.2);
        drawShape(ctx, c => {
          c.moveTo(17.5, -2.2);
          c.lineTo(23.5, 0);
          c.lineTo(17.5, 2.2);
          c.closePath();
        }, '#f8fafc', OUTLINE, 1.3, false);
        ctx.restore();
      }
    } else if (isC2L5) {
      // C2 Lvl 5: Král ještěrů — Královská zlatě zdobená pralesní plošina se zlatými kly a runami
      drawHighlight(ctx, c => c.arc(0, 0, 30.0, 0, TAU), 'rgba(245, 158, 11, 0.26)');
      // Čtyři velké zlaté kly / drápy kolem okraje plošiny
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 4 + PI / 4);
        drawShape(ctx, c => {
          c.moveTo(17.0, -3.5);
          c.quadraticCurveTo(25.5, -5.0, 29.8, 0);
          c.quadraticCurveTo(25.5, 5.0, 17.0, 3.5);
          c.closePath();
        }, '#ffd740', OUTLINE, 1.6, true, 1.8, 2.2);
        drawHighlight(ctx, c => {
          c.moveTo(18.2, -2.0);
          c.lineTo(27.5, 0);
          c.lineTo(18.2, 0.2);
          c.closePath();
        }, '#ffffff');
        ctx.restore();
      }
      drawWoodDeckBase(ctx, 20.0, '#7c2d12', '#c2410c', '#ffb300');
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4;
        drawGem(ctx, Math.cos(a) * 18.2, Math.sin(a) * 18.2, 2.3, '#dc2626', '#ffffff', 6, a);
      }
    } else if (isC2L4) {
      // C2 Lvl 4: Tyranosaurus — Zpevněná pralesní plošina obklopená obřími kostmi a drápy
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 6 + 0.3);
        drawShape(ctx, c => {
          c.moveTo(16.8, -2.8);
          c.quadraticCurveTo(22.5, -4.0, 26.2, 0.5);
          c.quadraticCurveTo(21.5, 2.8, 16.8, 2.4);
          c.closePath();
        }, '#e7e5e4', OUTLINE, 1.4, true, 1.6, 2.0);
        ctx.restore();
      }
      drawWoodDeckBase(ctx, 19.5, '#78350f', '#b45309', '#44403c');
    } else if (isC2L3) {
      // C2 Lvl 3: Raptor — Dřevěná plošina obrostlá zeleným pralesním kapradím
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        krotitel_drawFeather(
          ctx, Math.cos(a) * 15.5, Math.sin(a) * 15.5,
          10.2, 3.2, a, '#15803d', '#4ade80', null
        );
      }
      drawWoodDeckBase(ctx, 18.8, '#8d5524', '#c68642', '#3f6212');
    } else if (isC3L5) {
      // C3 Lvl 5: Bájný pták Noh — Obří hnízdo a zlatá pera
      krotitel_drawRocNest(ctx);
    } else if (isC3L4) {
      // C3 Lvl 4: Obří kondor — Horská dřevěná plošina s temnými bidly a černými pery
      drawHighlight(ctx, c => c.arc(0, 0, 27.5, 0, TAU), 'rgba(71, 85, 105, 0.24)');
      // Černá vypadlá pera kondora pod okrajem plošiny
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 + 0.4;
        krotitel_drawFeather(
          ctx, Math.cos(a) * 15.0, Math.sin(a) * 15.0,
          12.0, 3.5, a, '#18181b', '#52525b', '#e2e8f0'
        );
      }
      drawWoodDeckBase(ctx, 19.5, '#57534e', '#78716c', '#18181b');
      // Dvě temná kovaná bidla na protilehlých stranách
      for (const sd of [-1, 1]) {
        ctx.save();
        ctx.translate(sd * 16.5, sd * -14.0);
        ctx.rotate(sd > 0 ? 0.72 : -2.42);
        drawBox(ctx, -2.6, -8.5, 5.2, 17.0, 2.0, '#27272a', OUTLINE, 1.5, true, '#52525b');
        drawRivet(ctx, 0, -5.5, 1.1, '#e2e8f0');
        drawRivet(ctx, 0, 5.5, 1.1, '#e2e8f0');
        ctx.restore();
      }
    } else if (isC3L3) {
      // C3 Lvl 3: Orel skalní — Velká bidla s orlem na dřevěné plošině
      krotitel_drawEaglePerches(ctx);
    } else {
      // Základní úroveň (0–2): Krotitelská dřevěná plošina s provazovým okrajem
      drawWoodDeckBase(ctx, 18.0, '#a16207', '#d4a373', '#6d4c41');
      // Jemný kroužek lana a znak tlapky vrytý uprostřed plošiny
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 14.6, 0, TAU);
      ctx.stroke();
    }

    // ------------------------------------------------------------------------
    // 2. DOPLŇKY CEST 1–2 NA PODSTAVCI (VŽDY VIDITELNÉ I JAKO VEDLEJŠÍ CESTA!)
    // ------------------------------------------------------------------------
    // C1 Lvl 1+: Kbelík s rybami v levém dolním okraji plošiny
    if (u0 >= 1) {
      krotitel_drawFishBucket(ctx, -15.5, 14.2);
    }

    // C2 Lvl 1+: Ještěří vejce u nohou v pravém horním okraji plošiny
    if (u1 >= 1) {
      krotitel_drawLizardEggs(ctx, 14.2, -14.2, isC2L5);
    }

    ctx.restore();
  },

  /**
   * Otáčivá postava krotitele s holí a kloboukem (úhel 0 míří doprava k +X)
   */
  turret: function (ctx, up, s) {
    ctx.save();
    const mp = getMainPath(up);
    const { u0, u1, u2 } = mp;
    const state = s || {};
    const firing = state.firing || 0;
    const buffed = Boolean(state.buffed);

    const isC1L3 = mp.path === 1 && mp.level === 3;
    const isC1L4 = mp.path === 1 && mp.level === 4;
    const isC1L5 = mp.path === 1 && mp.level >= 5;
    const isC2L3 = mp.path === 2 && mp.level === 3;
    const isC2L4 = mp.path === 2 && mp.level === 4;
    const isC2L5 = mp.path === 2 && mp.level >= 5;
    const isC3L3 = mp.path === 3 && mp.level === 3;
    const isC3L4 = mp.path === 3 && mp.level === 4;
    const isC3L5 = mp.path === 3 && mp.level >= 5;

    // Aura posílení (buffed)
    if (buffed) {
      drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(244, 114, 182, 0.24)');
    }

    // Mírný výpad těla dopředu při šťouchu holí
    ctx.translate(firing * 1.8, 0);

    // ------------------------------------------------------------------------
    // 1. VÝBĚR PALETY OBLEČENÍ, KLOBOUKU, ZBRANĚ A ZADNÍHO VYBAVENÍ
    // ------------------------------------------------------------------------
    let vestCol = '#92400e';
    let vestHi = '#d97706';
    let sleeveCol = '#d6d3d1';
    let sleeveHi = '#ffffff';
    let brimCol = '#a16207';
    let brimHi = '#eab308';
    let bandCol = '#78350f';
    let crownCol = '#ca8a04';
    let backType = 'none';
    let weaponStyle = 'staff';
    let headType = 'hat';
    let rocCrown = 'none';

    if (isC1L3) {
      vestCol = '#0369a1'; vestHi = '#38bdf8';
      sleeveCol = '#334155'; sleeveHi = '#94a3b8';
      brimCol = '#334155'; brimHi = '#94a3b8'; bandCol = '#0284c7'; crownCol = '#475569';
      backType = 'sharkFin';
      weaponStyle = 'harpoon';
    } else if (isC1L4) {
      vestCol = '#111827'; vestHi = '#374151';
      sleeveCol = '#f8fafc'; sleeveHi = '#ffffff';
      brimCol = '#111827'; brimHi = '#4b5563'; bandCol = '#f8fafc'; crownCol = '#1f2937';
      backType = 'orcaCape';
      weaponStyle = 'harpoon';
    } else if (isC1L5) {
      vestCol = '#0f172a'; vestHi = '#1e3a8a';
      sleeveCol = '#e2e8f0'; sleeveHi = '#ffffff';
      brimCol = '#0f172a'; brimHi = '#38bdf8'; bandCol = '#ffd740'; crownCol = '#1e293b';
      backType = 'megaCape';
      weaponStyle = 'megaHarpoon';
    } else if (isC2L3) {
      vestCol = '#166534'; vestHi = '#22c55e';
      sleeveCol = '#a16207'; sleeveHi = '#fde047';
      brimCol = '#78350f'; brimHi = '#d97706'; bandCol = '#15803d'; crownCol = '#92400e';
      weaponStyle = 'dinoStaff';
    } else if (isC2L4) {
      vestCol = '#7f1d1d'; vestHi = '#dc2626';
      sleeveCol = '#57534e'; sleeveHi = '#a8a29e';
      weaponStyle = 'dinoStaff';
      headType = 'dinoSkull';
    } else if (isC2L5) {
      vestCol = '#991b1b'; vestHi = '#ef4444';
      sleeveCol = '#b45309'; sleeveHi = '#fde047';
      backType = 'dinoHideCape';
      weaponStyle = 'kingStaff';
      headType = 'goldSkull';
    } else if (isC3L3) {
      vestCol = '#78350f'; vestHi = '#d97706';
      sleeveCol = '#fef3c7'; sleeveHi = '#ffffff';
      brimCol = '#5c4033'; brimHi = '#a16207'; bandCol = '#f59e0b'; crownCol = '#78350f';
      weaponStyle = 'birdStaff';
      rocCrown = 'eagle';
    } else if (isC3L4) {
      vestCol = '#18181b'; vestHi = '#3f3f46';
      sleeveCol = '#334155'; sleeveHi = '#64748b';
      brimCol = '#18181b'; brimHi = '#52525b'; bandCol = '#e2e8f0'; crownCol = '#27272a';
      backType = 'condorCape';
      weaponStyle = 'birdStaff';
      rocCrown = 'condor';
    } else if (isC3L5) {
      vestCol = '#1e3a8a'; vestHi = '#3b82f6';
      sleeveCol = '#fef3c7'; sleeveHi = '#ffffff';
      brimCol = '#d97706'; brimHi = '#ffff8d'; bandCol = '#2563eb'; crownCol = '#fbbf24';
      backType = 'rocCape';
      weaponStyle = 'rocStaff';
      rocCrown = 'roc';
    }

    // ------------------------------------------------------------------------
    // 2. PLÁŠŤ NEBO ŽRALOČÍ PLOUTEV NA ZÁDECH (-X)
    // ------------------------------------------------------------------------
    if (backType !== 'none') {
      krotitel_drawBackGear(ctx, { backType: backType });
    }

    // ------------------------------------------------------------------------
    // 3. PAŽE, ZBRAŇ, RUKAVICE PRO DRAVCE (C3 L1), CHRÁNIČ RUKY (C2 L2)
    // ------------------------------------------------------------------------
    // Levá paže (-Y)
    drawBox(ctx, -1.0, -10.2, 8.2, 4.4, 1.8, sleeveCol, OUTLINE, 1.5, true, sleeveHi);

    if (u2 >= 1) {
      // C3 Lvl 1+: Silná kožená sokolnická rukavice pro dravce na levé ruce (-Y)
      const gCol = isC3L5 ? '#d97706' : (isC3L4 ? '#3f3f46' : '#92400e');
      const gHi = isC3L5 ? '#fef08a' : (isC3L4 ? '#71717a' : '#d97706');
      drawBox(ctx, 2.2, -11.0, 8.0, 5.8, 2.2, gCol, OUTLINE, 1.6, true, gHi);
      // Manžeta a mosazný řemínek sokolnické rukavice
      drawBox(ctx, 2.6, -11.2, 2.2, 6.2, 0.7, '#fbbf24', OUTLINE, 1.0, false);
      drawRivet(ctx, 7.2, -8.1, 1.0, '#fef08a');
    } else {
      // Běžná levá ruka
      drawDisk(ctx, 8.2, -8.0, 2.2, '#fcd34d', OUTLINE, 1.3, false, '#fef3c7');
    }

    // Pravá paže (+Y) se zbraní (při výpadu se posouvá s holí)
    const armThrust = firing * 3.2;
    drawBox(ctx, -1.0, 5.4, 8.4 + armThrust, 4.4, 1.8, sleeveCol, OUTLINE, 1.5, true, sleeveHi);

    // Zbraň (hůl / harpuna) držená v pravé ruce
    krotitel_drawWeapon(ctx, { style: weaponStyle, firing: firing });

    // C2 Lvl 2+: Zesílený kožený chránič ruky se cvoky na pravém předloktí (+Y)
    if (u1 >= 2) {
      const bCol = isC2L5 ? '#b45309' : '#5d4037';
      const bHi = isC2L5 ? '#fde047' : '#8d6e63';
      drawBox(ctx, 2.6 + armThrust * 0.5, 4.7, 6.2, 5.8, 1.7, bCol, OUTLINE, 1.5, false, bHi);
      // Kovové cvoky / zuby na koženém chrániči
      drawRivet(ctx, 4.5 + armThrust * 0.5, 6.2, 0.95, '#fef08a');
      drawRivet(ctx, 4.5 + armThrust * 0.5, 9.0, 0.95, '#fef08a');
      drawRivet(ctx, 7.2 + armThrust * 0.5, 7.6, 0.95, '#ffffff');
    }

    // Pravá ruka svírající hůl
    drawDisk(ctx, 8.6 + firing * 5.2, 6.8, 2.2, '#fcd34d', OUTLINE, 1.3, false, '#fef3c7');

    // ------------------------------------------------------------------------
    // 4. TRUP KROTITELE, SÍŤ PŘES RAMENO (C1 L2) A PERA NA RUKÁVECH (C3 L2)
    // ------------------------------------------------------------------------
    drawShape(ctx, c => {
      c.moveTo(3.8, -8.8);
      c.quadraticCurveTo(-5.4, -10.2, -7.8, -5.8);
      c.lineTo(-6.8, 0);
      c.lineTo(-7.8, 5.8);
      c.quadraticCurveTo(-5.4, 10.2, 3.8, 8.8);
      c.quadraticCurveTo(6.0, 0, 3.8, -8.8);
      c.closePath();
    }, vestCol, OUTLINE, 1.9, true);

    drawHighlight(ctx, c => {
      c.moveTo(2.8, -6.8);
      c.quadraticCurveTo(-3.8, -7.8, -5.8, -4.0);
      c.lineTo(-4.8, -0.4);
      c.lineTo(2.2, -0.8);
      c.closePath();
    }, vestHi);

    // Krotitelský opasek přes rameno / hruď
    drawBox(ctx, -2.5, -7.8, 3.0, 15.6, 1.0, '#451a03', OUTLINE, 1.2, false, '#92400e');

    // C1 Lvl 2+: Rybářská síť přehozená přes rameno a záda (vždy viditelná i na C2/C3!)
    if (u0 >= 2) {
      ctx.save();
      // Pruhy sítě šikmo přes levé rameno
      drawShape(ctx, c => {
        c.moveTo(-6.8, -9.2);
        c.lineTo(2.2, -9.8);
        c.lineTo(4.2, 2.2);
        c.lineTo(-4.2, 8.2);
        c.lineTo(-7.6, 5.4);
        c.lineTo(-2.4, -1.2);
        c.closePath();
      }, 'rgba(214, 211, 209, 0.78)', OUTLINE, 1.3, false);

      // Křížová mřížka ok rybářské sítě
      ctx.strokeStyle = '#57534e';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-5.5, -8.2); ctx.lineTo(1.8, -1.8);
      ctx.moveTo(-2.0, -9.0); ctx.lineTo(3.2, -4.2);
      ctx.moveTo(-5.6, -2.0); ctx.lineTo(0.8, 4.4);
      ctx.moveTo(1.5, -8.8); ctx.lineTo(-5.8, -2.4);
      ctx.moveTo(3.2, -3.5); ctx.lineTo(-4.8, 5.8);
      ctx.stroke();

      // Korkové plováky na okraji sítě
      drawDisk(ctx, -5.8, -8.6, 1.5, '#d97706', OUTLINE, 0.9, false, '#fde68a');
      drawDisk(ctx, -5.4, 6.2, 1.5, '#d97706', OUTLINE, 0.9, false, '#fde68a');
      ctx.restore();
    }

    // C3 Lvl 2+: Vrstvená pera na obou rukávech a ramenou (Výr — vždy viditelná i na C1/C2!)
    if (u2 >= 2) {
      const fCol = isC3L5 ? '#ffd740' : (isC3L4 ? '#18181b' : '#b45309');
      const fHi = isC3L5 ? '#ffffff' : (isC3L4 ? '#64748b' : '#fde68a');
      const fTip = isC3L5 ? '#ff6d00' : (isC3L4 ? '#e2e8f0' : '#451a03');
      for (const sd of [-1, 1]) {
        krotitel_drawFeather(ctx, 1.2, sd * 8.4, 8.2, 2.4, PI - sd * 0.45, fCol, fHi, fTip);
        krotitel_drawFeather(ctx, -1.8, sd * 8.8, 7.6, 2.3, PI - sd * 0.72, fCol, fHi, fTip);
      }
    }

    // ------------------------------------------------------------------------
    // 5. HLAVA KROTITELE (KLOBOUK / PÍRKA / LEBKA JEŠTĚRA / ZLATÁ LEBKA)
    // ------------------------------------------------------------------------
    krotitel_drawHead(ctx, {
      headType: headType,
      brimCol: brimCol,
      brimHi: brimHi,
      bandCol: bandCol,
      crownCol: crownCol,
      hasRaptorFeathers: isC2L3,
      hasSharkTeeth: isC1L3 || isC1L4 || isC1L5,
      isRocCrown: rocCrown
    });

    ctx.restore();
  }
};

})();
