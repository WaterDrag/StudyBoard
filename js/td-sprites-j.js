/**
 * Obrana království - Detailní grafika posledních pěti věží podle BTD6 a jejich střel, od Gemini.
 * Skládá _dev/td/sestav-j.js, věže: korzarska_lod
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

})();
