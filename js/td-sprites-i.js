/**
 * Obrana království - Kreslící knihovna (Část I: další tři věže a jejich střely) — od Gemini
 * Vrhač bumerangů (vrhac_bumerangu), Královský medař (kralovsky_medar), Trpasličí šípomet (trpaslici_sipomet)
 * a jejich 11 střel (rang, rangHot, rangHeavy, rangKing, glaive, medGlob, medAcid, miniDart, laserBolt, hydra, madRocket).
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
  function drawBoomerangItem(ctx, rad, opts) {
    const o = opts || {};
    const bodyCol = o.bodyCol || '#b86b35';
    const hiCol = o.hiCol || '#e6a972';
    const darkCol = o.darkCol || '#7c3f16';
    const stripe1 = o.stripe1 || '#fff8e1';
    const stripe2 = o.stripe2 || '#d32f2f';
    const edgeCol = o.edgeCol || null;
    const edgeHi = o.edgeHi || '#ffffff';
    const spikes = o.spikes || 0;
    const spikeCol = o.spikeCol || '#cfd8dc';
    const isFiery = Boolean(o.fiery);
    const hasGem = Boolean(o.gem);
    const lw = o.lw || 1.8;
    const hasShadow = Boolean(o.shadow);

    // Ohnivá koróna a plameny na křídlech u Zkázy králů
    if (isFiery) {
      drawHighlight(ctx, c => c.arc(0, 0, rad * 1.12, 0, TAU), 'rgba(255, 109, 0, 0.28)');
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(rad * 0.12, sd * rad * 0.35);
          c.quadraticCurveTo(-rad * 0.35, sd * rad * 0.92, -rad * 0.85, sd * rad * 0.98);
          c.quadraticCurveTo(-rad * 0.55, sd * rad * 0.58, -rad * 0.62, sd * rad * 0.35);
          c.closePath();
        }, '#ff3d00', OUTLINE, 1.3, false);
        drawHighlight(ctx, c => {
          c.moveTo(0, sd * rad * 0.42);
          c.quadraticCurveTo(-rad * 0.32, sd * rad * 0.80, -rad * 0.68, sd * rad * 0.84);
          c.lineTo(-rad * 0.46, sd * rad * 0.50);
          c.closePath();
        }, '#ffea00');
      }
    }

    // Ostny na vnější hraně (Drtič králů / Zkáza králů)
    if (spikes > 0) {
      for (let i = 0; i < spikes; i++) {
        const t = (i / (spikes - 1)) * 2 - 1; // -1..+1 po oblouku
        const ang = t * 1.08;
        const bx = -rad * 0.18 + Math.cos(ang) * rad * 0.64;
        const by = Math.sin(ang) * rad * 0.82;
        const outA = ang * 0.82;
        const tipX = bx + Math.cos(outA) * (rad * 0.32);
        const tipY = by + Math.sin(outA) * (rad * 0.32);
        const px = -Math.sin(outA) * (rad * 0.13);
        const py = Math.cos(outA) * (rad * 0.13);
        drawShape(ctx, c => {
          c.moveTo(bx + px, by + py);
          c.lineTo(tipX, tipY);
          c.lineTo(bx - px, by - py);
          c.closePath();
        }, spikeCol, OUTLINE, 1.4, false);
        drawHighlight(ctx, c => {
          c.moveTo(bx + px * 0.5, by + py * 0.5);
          c.lineTo(tipX, tipY);
          c.lineTo(bx, by);
          c.closePath();
        }, '#ffffff');
      }
    }

    // Cesta hlavního těla bumerangu (vystředěná kolem 0,0)
    const wingPath = c => {
      c.moveTo(rad * 0.58, 0);
      c.quadraticCurveTo(rad * 0.52, -rad * 0.44, -rad * 0.46, -rad * 0.92);
      c.quadraticCurveTo(-rad * 0.72, -rad * 0.96, -rad * 0.68, -rad * 0.68);
      c.quadraticCurveTo(-rad * 0.08, -rad * 0.24, -rad * 0.04, 0);
      c.quadraticCurveTo(-rad * 0.08, rad * 0.24, -rad * 0.68, rad * 0.68);
      c.quadraticCurveTo(-rad * 0.72, rad * 0.96, -rad * 0.46, rad * 0.92);
      c.quadraticCurveTo(rad * 0.52, rad * 0.44, rad * 0.58, 0);
      c.closePath();
    };

    drawShape(ctx, wingPath, bodyCol, OUTLINE, lw, hasShadow, 2, 2.5);

    // Spodní / vnitřní stínování pro 3D objem
    drawHighlight(ctx, c => {
      c.moveTo(-rad * 0.03, 0);
      c.quadraticCurveTo(-rad * 0.08, rad * 0.24, -rad * 0.64, rad * 0.68);
      c.quadraticCurveTo(-rad * 0.64, rad * 0.85, -rad * 0.46, rad * 0.84);
      c.quadraticCurveTo(rad * 0.22, rad * 0.36, rad * 0.28, 0);
      c.closePath();
    }, darkCol);

    // Horní odlesk dřeva nebo kovu
    drawHighlight(ctx, c => {
      c.moveTo(rad * 0.44, -rad * 0.04);
      c.quadraticCurveTo(rad * 0.36, -rad * 0.38, -rad * 0.46, -rad * 0.82);
      c.quadraticCurveTo(-rad * 0.58, -rad * 0.82, -rad * 0.54, -rad * 0.68);
      c.quadraticCurveTo(rad * 0.08, -rad * 0.24, rad * 0.14, -rad * 0.02);
      c.closePath();
    }, hiCol);

    // Kovové nebo rozžhavené náběžné hrany (Broušené hrany / Žhavé bumerangy / Těžký bumerang)
    if (edgeCol) {
      drawShape(ctx, c => {
        c.moveTo(rad * 0.60, 0);
        c.quadraticCurveTo(rad * 0.52, -rad * 0.42, -rad * 0.36, -rad * 0.86);
        c.lineTo(-rad * 0.26, -rad * 0.72);
        c.quadraticCurveTo(rad * 0.34, -rad * 0.32, rad * 0.40, 0);
        c.quadraticCurveTo(rad * 0.34, rad * 0.32, -rad * 0.26, rad * 0.72);
        c.lineTo(-rad * 0.36, rad * 0.86);
        c.quadraticCurveTo(rad * 0.52, rad * 0.42, rad * 0.60, 0);
        c.closePath();
      }, edgeCol, OUTLINE, Math.max(1.2, lw * 0.78), false);

      drawHighlight(ctx, c => {
        c.moveTo(rad * 0.52, 0);
        c.quadraticCurveTo(rad * 0.44, -rad * 0.32, -rad * 0.22, -rad * 0.72);
        c.lineTo(-rad * 0.18, -rad * 0.64);
        c.quadraticCurveTo(rad * 0.34, -rad * 0.25, rad * 0.42, 0);
        c.closePath();
      }, edgeHi);
    }

    // Barevné pruhy nebo kovové koncovky na špičkách křídel
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(-rad * 0.45, sd * rad * 0.70);
      ctx.rotate(sd * -0.62);
      drawBox(ctx, -rad * 0.18, -rad * 0.11, rad * 0.36, rad * 0.12, 0.8, stripe1, OUTLINE, 1.1, false);
      drawBox(ctx, -rad * 0.16, 0.02, rad * 0.32, rad * 0.11, 0.8, stripe2, OUTLINE, 1.1, false);
      ctx.restore();
    }

    // Středový nýt nebo královský drahokam v koleni bumerangu
    if (hasGem) {
      drawGem(ctx, rad * 0.24, 0, Math.max(2.4, rad * 0.21), '#ff1744', '#ffff8d', 6);
    } else if (o.rivets) {
      drawRivet(ctx, rad * 0.24, 0, Math.max(1.1, rad * 0.11), '#eceff1');
      drawRivet(ctx, -rad * 0.18, -rad * 0.42, Math.max(1.0, rad * 0.09), '#eceff1');
      drawRivet(ctx, -rad * 0.18, rad * 0.42, Math.max(1.0, rad * 0.09), '#eceff1');
    }
  }

  /**
   * Sdílená kresba kulaté ocelové (nebo zlaté svítící) čepele se třemi břity — glaive
   */
  function drawGlaiveItem(ctx, rad, opts) {
    const o = opts || {};
    const isGold = Boolean(o.gold);
    const isHot = Boolean(o.hot);
    const glowCol = o.glowCol || (isGold ? 'rgba(0, 229, 255, 0.30)' : null);
    const bladeBase = isGold ? '#ffb300' : '#90a4ae';
    const bladeEdge = isHot ? '#ff3d00' : (isGold ? '#ffff8d' : '#eceff1');
    const bladeGlint = isHot ? '#ffea00' : '#ffffff';
    const hubCol = isGold ? '#ffd740' : '#37474f';
    const coreCol = isHot ? '#ff1744' : (isGold ? '#00e5ff' : '#29b6f6');

    if (glowCol) {
      drawHighlight(ctx, c => c.arc(0, 0, rad * 1.14, 0, TAU), glowCol);
    }

    // Tři zahnuté ostré břity po 120 stupních kolem středu (0, 0)
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 3);

      // Tělo zahnutého břitu
      drawShape(ctx, c => {
        c.moveTo(rad * 0.28, -rad * 0.22);
        c.quadraticCurveTo(rad * 0.88, -rad * 0.56, rad * 1.02, rad * 0.16);
        c.quadraticCurveTo(rad * 0.66, rad * 0.38, rad * 0.24, rad * 0.26);
        c.closePath();
      }, bladeBase, OUTLINE, 1.6, false);

      // Broušené vnější ostří břitu
      drawHighlight(ctx, c => {
        c.moveTo(rad * 0.36, -rad * 0.20);
        c.quadraticCurveTo(rad * 0.84, -rad * 0.46, rad * 0.96, rad * 0.12);
        c.quadraticCurveTo(rad * 0.72, -rad * 0.04, rad * 0.34, -rad * 0.02);
        c.closePath();
      }, bladeEdge);

      // Zrcadlový odlesk na špičce břitu
      drawHighlight(ctx, c => {
        c.moveTo(rad * 0.62, -rad * 0.26);
        c.lineTo(rad * 0.94, rad * 0.08);
        c.lineTo(rad * 0.70, -rad * 0.08);
        c.closePath();
      }, bladeGlint);

      ctx.restore();
    }

    // Středový ocelový / zlatý prstenec s runovým jádrem
    drawDisk(ctx, 0, 0, rad * 0.38, hubCol, OUTLINE, 1.6, false, isGold ? '#ffff8d' : '#78909c');
    drawDisk(ctx, 0, 0, rad * 0.19, coreCol, OUTLINE, 1.1, false, '#ffffff');
  }

  /**
   * Pomocná kresba šestiúhelníkového podstavce z včelí plástve (Královský medař)
   */
  function drawHoneycombBase(ctx, r, frameCol, frameHi, cellWallCol, cellFillCol, cellHiCol) {
    // Vnější šestiúhelníkový rám plástve
    drawShape(ctx, c => polyPath(c, 0, 0, r, 6, PI / 6), frameCol, OUTLINE, 2.2, true);
    drawShape(ctx, c => polyPath(c, 0, 0, r * 0.84, 6, PI / 6), cellWallCol, OUTLINE, 1.6, false);

    // Horní levý odlesk na rámu
    drawHighlight(ctx, c => {
      const a0 = PI * 0.83;
      const a1 = PI * 1.17;
      const a2 = PI * 1.50;
      c.moveTo(Math.cos(a0) * (r - 1.2), Math.sin(a0) * (r - 1.2));
      c.lineTo(Math.cos(a1) * (r - 1.2), Math.sin(a1) * (r - 1.2));
      c.lineTo(Math.cos(a2) * (r - 1.2), Math.sin(a2) * (r - 1.2));
      c.lineTo(Math.cos(a2) * (r * 0.84), Math.sin(a2) * (r * 0.84));
      c.lineTo(Math.cos(a1) * (r * 0.84), Math.sin(a1) * (r * 0.84));
      c.lineTo(Math.cos(a0) * (r * 0.84), Math.sin(a0) * (r * 0.84));
      c.closePath();
    }, frameHi);

    // Sedm voskových komůrek plástve (1 středová + 6 okolních) plných lesklého medu
    const cellR = r * 0.25;
    const ringDist = r * 0.48;
    const centers = [[0, 0]];
    for (let i = 0; i < 6; i++) {
      const ca = (i * TAU) / 6;
      centers.push([Math.cos(ca) * ringDist, Math.sin(ca) * ringDist]);
    }
    for (const [cx, cy] of centers) {
      drawShape(ctx, c => polyPath(c, cx, cy, cellR, 6, PI / 6), cellFillCol, OUTLINE, 1.2, false);
      drawHighlight(ctx, c => c.arc(cx - cellR * 0.24, cy - cellR * 0.24, cellR * 0.38, 0, TAU), cellHiCol);
    }
  }

  /**
   * Pomocná kresba mosazné olejničky u čepu (Trpasličí šípomet Cesta 3 Lvl 1+)
   */
  function drawOilCan(ctx, x, y, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Dlouhá úzká hubička olejničky s kapkou oleje
    drawShape(ctx, c => {
      c.moveTo(1.5, -0.8);
      c.lineTo(6.8, -1.8);
      c.lineTo(6.8, -0.5);
      c.lineTo(1.5, 0.9);
      c.closePath();
    }, '#ffb300', OUTLINE, 1.1, false);
    drawDisk(ctx, 7.4, -0.6, 1.1, '#ffea00', OUTLINE, 0.8, false);
    // Ouško a baňaté mosazné tělo olejničky
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-2.6, 0, 1.9, PI * 0.5, PI * 1.5);
    ctx.stroke();
    drawDisk(ctx, 0, 0, 2.7, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
    ctx.restore();
  }

  // ============================================================================
  // 1. STŘELY (TDS.projectileDrawers)
  // Každá do 48 × 48 px kolem bodu (0, 0), míří doprava (+X).
  // Bumerangy a glaive hra sama roztáčí, jsou přesně vystředěné kolem (0, 0).
  // ============================================================================

  TDS.projectileDrawers = Object.assign(TDS.projectileDrawers || {}, {

    /**
     * 'rang' — Dřevěný bumerang, průměr kolem 18 px (poloměr ~9.2 px)
     */
    rang: function (ctx) {
      ctx.save();
      drawBoomerangItem(ctx, 9.2, {
        bodyCol: '#b86b35',
        hiCol: '#e6a972',
        darkCol: 'rgba(93, 46, 14, 0.45)',
        stripe1: '#fff8e1',
        stripe2: '#d32f2f',
        lw: 1.8
      });
      ctx.restore();
    },

    /**
     * 'rangHot' — Rozžhavený bumerang, průměr kolem 19 px
     */
    rangHot: function (ctx) {
      ctx.save();
      drawHighlight(ctx, c => c.arc(0, 0, 11.2, 0, TAU), 'rgba(255, 87, 34, 0.28)');
      drawBoomerangItem(ctx, 9.6, {
        bodyCol: '#5d2912',
        hiCol: '#a84315',
        darkCol: 'rgba(35, 12, 4, 0.55)',
        edgeCol: '#ff3d00',
        edgeHi: '#ffea00',
        stripe1: '#ff9100',
        stripe2: '#ffff8d',
        lw: 1.8
      });
      // Žhavé jiskřičky u konců křídel
      drawDisk(ctx, -6.8, -6.2, 1.3, '#ffea00', OUTLINE, 0.8, false);
      drawDisk(ctx, -6.8, 6.2, 1.3, '#ffea00', OUTLINE, 0.8, false);
      ctx.restore();
    },

    /**
     * 'rangHeavy' — Velký železný bumerang, průměr kolem 26 px (poloměr ~13 px)
     */
    rangHeavy: function (ctx) {
      ctx.save();
      drawBoomerangItem(ctx, 13.0, {
        bodyCol: '#546e7a',
        hiCol: '#90a4ae',
        darkCol: 'rgba(38, 50, 56, 0.55)',
        edgeCol: '#cfd8dc',
        edgeHi: '#ffffff',
        stripe1: '#37474f',
        stripe2: '#ffb300',
        rivets: true,
        lw: 2.0
      });
      ctx.restore();
    },

    /**
     * 'rangKing' — Ohnivý zlatý bumerang, průměr kolem 34 px (poloměr ~17 px)
     */
    rangKing: function (ctx) {
      ctx.save();
      drawBoomerangItem(ctx, 16.8, {
        bodyCol: '#ffb300',
        hiCol: '#ffff8d',
        darkCol: 'rgba(191, 54, 12, 0.42)',
        edgeCol: '#ffd740',
        edgeHi: '#ffffff',
        stripe1: '#d50000',
        stripe2: '#fff59d',
        spikes: 5,
        spikeCol: '#ff6d00',
        fiery: true,
        gem: true,
        lw: 2.1
      });
      ctx.restore();
    },

    /**
     * 'glaive' — Kulatá ocelová čepel se třemi břity, průměr kolem 20 px (poloměr ~10 px)
     */
    glaive: function (ctx) {
      ctx.save();
      drawGlaiveItem(ctx, 10.2, { gold: false, hot: false });
      ctx.restore();
    },

    /**
     * 'medGlob' — Kapka zlatého medu (Medař)
     */
    medGlob: function (ctx) {
      ctx.save();

      // Jemný stín letící kapky medu
      ctx.fillStyle = SHADOW_COL;
      ctx.beginPath();
      ctx.ellipse(0, 3.0, 9.5, 4.2, 0, 0, TAU);
      ctx.fill();

      // Drobné odletující kapičky medu vzadu (-X)
      drawDisk(ctx, -14.2, -2.1, 2.0, '#fbbf24', OUTLINE, 1.2, false, '#fef08a');
      drawDisk(ctx, -12.4, 2.6, 1.5, '#f59e0b', OUTLINE, 1.1, false);

      // Hlavní táhnoucí se kapka zlatého medu mířící k +X
      drawShape(ctx, c => {
        c.moveTo(-11.5, 0);
        c.quadraticCurveTo(-4.5, -6.2, 3.2, -5.8);
        c.arc(3.8, 0, 5.8, -PI * 0.52, PI * 0.52);
        c.quadraticCurveTo(-4.5, 6.2, -11.5, 0);
        c.closePath();
      }, '#fbbf24', OUTLINE, 1.8, false);

      // Spodní jantarový stín uvnitř medu
      drawHighlight(ctx, c => {
        c.moveTo(-9.2, 0.5);
        c.quadraticCurveTo(-2.0, 2.4, 7.8, 1.8);
        c.quadraticCurveTo(5.2, 5.2, 1.0, 4.8);
        c.quadraticCurveTo(-4.5, 4.4, -9.2, 0.5);
        c.closePath();
      }, 'rgba(180, 83, 9, 0.45)');

      // Svrchní zlatavé prosvětlení a lesklý bílý odlesk
      drawHighlight(ctx, c => {
        c.moveTo(-6.5, -0.8);
        c.quadraticCurveTo(0, -4.8, 6.2, -3.4);
        c.quadraticCurveTo(5.5, -1.0, -1.5, -1.0);
        c.closePath();
      }, '#fef08a');
      drawHighlight(ctx, c => c.ellipse(4.6, -2.4, 2.2, 1.1, -0.25, 0, TAU), '#ffffff');

      ctx.restore();
    },

    /**
     * 'medAcid' — Kapka zeleného kyselého medu (Medař Cesta 1 Lvl 2+)
     */
    medAcid: function (ctx) {
      ctx.save();

      // Jemná kyselá záře a stín
      drawHighlight(ctx, c => c.ellipse(-0.5, 0, 12.5, 7.5, 0, 0, TAU), 'rgba(118, 255, 3, 0.22)');
      ctx.fillStyle = SHADOW_COL;
      ctx.beginPath();
      ctx.ellipse(0, 3.0, 9.5, 4.2, 0, 0, TAU);
      ctx.fill();

      // Kyselé bublinky a kapičky za střelou (-X)
      drawDisk(ctx, -14.5, -1.8, 2.1, '#76ff03', OUTLINE, 1.2, false, '#ccff90');
      drawDisk(ctx, -11.8, 3.2, 1.6, '#a3e635', OUTLINE, 1.1, false);
      drawDisk(ctx, -2.5, -6.2, 1.5, '#ccff90', OUTLINE, 1.0, false);

      // Hlavní kapka zeleného kyselého medu (+X)
      drawShape(ctx, c => {
        c.moveTo(-11.8, 0);
        c.quadraticCurveTo(-4.5, -6.4, 3.2, -5.9);
        c.arc(3.8, 0, 5.9, -PI * 0.52, PI * 0.52);
        c.quadraticCurveTo(-4.5, 6.4, -11.8, 0);
        c.closePath();
      }, '#76ff03', OUTLINE, 1.8, false);

      // Spodní tmavozelené stínování kyseliny
      drawHighlight(ctx, c => {
        c.moveTo(-9.4, 0.6);
        c.quadraticCurveTo(-2.0, 2.5, 7.9, 1.8);
        c.quadraticCurveTo(5.2, 5.3, 1.0, 4.9);
        c.quadraticCurveTo(-4.5, 4.5, -9.4, 0.6);
        c.closePath();
      }, 'rgba(51, 105, 30, 0.45)');

      // Vnitřní bublinky a jasný odlesk shora zleva
      drawHighlight(ctx, c => c.arc(0.5, -1.2, 1.7, 0, TAU), '#ecfccb');
      drawHighlight(ctx, c => c.arc(5.2, 1.0, 1.1, 0, TAU), '#ecfccb');
      drawHighlight(ctx, c => c.ellipse(4.5, -2.6, 2.3, 1.1, -0.25, 0, TAU), '#ffffff');

      ctx.restore();
    },

    /**
     * 'miniDart' — Krátká ocelová šipka (Trpasličí šípomet)
     */
    miniDart: function (ctx) {
      ctx.save();

      // Krátká vzduchová stopa za šipkou (-X)
      drawHighlight(ctx, c => {
        c.moveTo(-15.5, 0);
        c.lineTo(-7.5, -2.2);
        c.lineTo(-7.5, 2.2);
        c.closePath();
      }, 'rgba(226, 232, 240, 0.55)');

      // Ocelová stabilizační křidélka vzadu
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-4.5, 0);
          c.lineTo(-8.8, sd * 4.2);
          c.lineTo(-10.8, sd * 3.2);
          c.lineTo(-8.2, 0);
          c.closePath();
        }, sd < 0 ? '#94a3b8' : '#475569', OUTLINE, 1.3, false);
      }

      // Krátký soustružený dřík s mosazným prstencem
      drawBox(ctx, -8.5, -1.6, 11.5, 3.2, 0.9, '#64748b', OUTLINE, 1.5, true, '#cbd5e1');
      drawBox(ctx, -3.5, -1.9, 2.4, 3.8, 0.6, '#ffb300', OUTLINE, 1.1, false, '#fff59d');

      // Průbojný ocelový hrot šipky (+X)
      drawShape(ctx, c => {
        c.moveTo(1.5, -3.8);
        c.lineTo(10.2, 0);
        c.lineTo(1.5, 3.8);
        c.lineTo(3.2, 0);
        c.closePath();
      }, '#cfd8dc', OUTLINE, 1.6, false);

      drawHighlight(ctx, c => {
        c.moveTo(2.6, -2.3);
        c.lineTo(8.6, 0);
        c.lineTo(3.6, 0);
        c.closePath();
      }, '#ffffff');

      ctx.restore();
    },

    /**
     * 'laserBolt' — Modrý energetický paprsek (Trpasličí šípomet C1 Lvl 3 Paprskomet)
     */
    laserBolt: function (ctx) {
      ctx.save();

      // Vnější modro-azurová záře energetického výboje
      drawHighlight(ctx, c => c.ellipse(-0.5, 0, 17.5, 6.2, 0, 0, TAU), 'rgba(0, 176, 255, 0.30)');
      drawHighlight(ctx, c => c.ellipse(0.5, 0, 14.0, 4.2, 0, 0, TAU), 'rgba(0, 229, 255, 0.45)');

      // Jádro modrého energetického paprsku s ostrým čelem (+X) a chvostem (-X)
      drawShape(ctx, c => {
        c.moveTo(-14.5, 0);
        c.quadraticCurveTo(-5, -3.4, 7.5, -3.0);
        c.quadraticCurveTo(13.5, -1.8, 14.8, 0);
        c.quadraticCurveTo(13.5, 1.8, 7.5, 3.0);
        c.quadraticCurveTo(-5, 3.4, -14.5, 0);
        c.closePath();
      }, '#00b0ff', '#082f49', 1.6, false);

      // Zářivě bílé horké jádro uvnitř paprsku
      drawHighlight(ctx, c => {
        c.moveTo(-9.5, 0);
        c.lineTo(8.5, -1.5);
        c.lineTo(12.8, 0);
        c.lineTo(8.5, 1.5);
        c.closePath();
      }, '#ffffff');

      // Drobné modré jiskry kolem čela
      drawStar(ctx, 8.5, 0, 4.4, 1.5, 4, '#e0f7fa', '#0288d1', 0.9);

      ctx.restore();
    },

    /**
     * 'hydra' — Malá raketa s ohněm (Trpasličí šípomet C2 Lvl 3–4)
     */
    hydra: function (ctx) {
      ctx.save();

      // Šlehající raketový plamen vzadu (-X)
      drawHighlight(ctx, c => c.ellipse(-11.5, 0, 6.5, 4.2, 0, 0, TAU), 'rgba(255, 109, 0, 0.32)');
      drawShape(ctx, c => {
        c.moveTo(-7.2, -2.5);
        c.quadraticCurveTo(-12.5, -3.6, -16.8, 0);
        c.quadraticCurveTo(-12.5, 3.6, -7.2, 2.5);
        c.closePath();
      }, '#ff5722', OUTLINE, 1.3, false);
      drawHighlight(ctx, c => {
        c.moveTo(-7.2, -1.3);
        c.lineTo(-13.2, 0);
        c.lineTo(-7.2, 1.3);
        c.closePath();
      }, '#ffff8d');

      // Zadní stabilizační křidélka rakety
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-3.5, sd * 2.6);
          c.lineTo(-7.8, sd * 5.6);
          c.lineTo(-9.0, sd * 2.8);
          c.lineTo(-6.5, sd * 2.2);
          c.closePath();
        }, '#b71c1c', OUTLINE, 1.3, false);
      }

      // Ocelové válcové tělo malé rakety s výstražným pruhem
      drawBox(ctx, -7.5, -2.9, 12.2, 5.8, 1.2, '#cfd8dc', OUTLINE, 1.6, true, '#ffffff');
      drawBox(ctx, -1.5, -2.8, 2.6, 5.6, 0.4, '#d32f2f', OUTLINE, 1.0, false);

      // Rudá bojová hlavice (+X)
      drawShape(ctx, c => {
        c.moveTo(4.0, -3.0);
        c.quadraticCurveTo(9.2, -2.2, 11.2, 0);
        c.quadraticCurveTo(9.2, 2.2, 4.0, 3.0);
        c.closePath();
      }, '#e53935', OUTLINE, 1.6, false);
      drawHighlight(ctx, c => {
        c.moveTo(4.6, -1.9);
        c.lineTo(9.6, -0.2);
        c.lineTo(4.6, -0.3);
        c.closePath();
      }, '#ffcdd2');

      ctx.restore();
    },

    /**
     * 'madRocket' — Velká raketa se zlatou hlavicí, délka kolem 36 px (Ničitel králů C2 Lvl 5)
     */
    madRocket: function (ctx) {
      ctx.save();

      // Mohutný dvouvrstvý tryskový plamen (-21..-10, celková délka rakety s plamenem ~38 px, tělo ~30 px)
      drawHighlight(ctx, c => c.ellipse(-15, 0, 8.5, 6.2, 0, 0, TAU), 'rgba(255, 87, 34, 0.34)');
      drawShape(ctx, c => {
        c.moveTo(-10.0, -3.8);
        c.quadraticCurveTo(-16.5, -5.8, -22.0, 0);
        c.quadraticCurveTo(-16.5, 5.8, -10.0, 3.8);
        c.closePath();
      }, '#ff3d00', OUTLINE, 1.5, false);
      drawHighlight(ctx, c => {
        c.moveTo(-10.0, -2.1);
        c.lineTo(-17.8, 0);
        c.lineTo(-10.0, 2.1);
        c.closePath();
      }, '#ffea00');
      drawHighlight(ctx, c => c.ellipse(-11.8, 0, 2.5, 1.1, 0, 0, TAU), '#ffffff');

      // Těžká zadní kormidla s červenozlatým lemem
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(-3.2, sd * 4.4);
          c.lineTo(-9.8, sd * 9.4);
          c.lineTo(-12.0, sd * 8.2);
          c.lineTo(-9.5, sd * 4.0);
          c.closePath();
        }, '#b71c1c', OUTLINE, 1.6, false);
        drawHighlight(ctx, c => {
          c.moveTo(-4.5, sd * 4.8);
          c.lineTo(-9.6, sd * 8.4);
          c.lineTo(-8.8, sd * 5.0);
          c.closePath();
        }, '#ffd740');
      }

      // Tryskový prstenec vzadu
      drawBox(ctx, -11.5, -3.8, 3.2, 7.6, 1.0, '#263238', OUTLINE, 1.5, false, '#607d8b');

      // Tmavé pancéřové tělo obří rakety (-9..+7.5)
      drawBox(ctx, -9.0, -4.8, 16.8, 9.6, 1.8, '#37474f', OUTLINE, 2.0, true, '#78909c');
      // Rudý a zlatý královský pás na trupu
      drawBox(ctx, -3.2, -4.7, 3.6, 9.4, 0.5, '#b71c1c', OUTLINE, 1.2, false, '#ef5350');
      drawBox(ctx, 3.8, -4.9, 3.0, 9.8, 0.6, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
      drawRivet(ctx, -6.2, -2.5, 1.0, '#cfd8dc');
      drawRivet(ctx, -6.2, 2.5, 1.0, '#cfd8dc');

      // Masivní leštěná zlatá hlavice (+7..+18.5)
      drawShape(ctx, c => {
        c.moveTo(6.6, -4.9);
        c.quadraticCurveTo(14.5, -4.2, 18.5, 0);
        c.quadraticCurveTo(14.5, 4.2, 6.6, 4.9);
        c.closePath();
      }, '#ffd740', OUTLINE, 2.0, false);

      // Spodní jantarový odlesk a horní zrcadlová hrana zlaté hlavice
      drawHighlight(ctx, c => {
        c.moveTo(7.4, 1.4);
        c.quadraticCurveTo(13.5, 1.2, 17.2, 0.2);
        c.quadraticCurveTo(13.5, 3.6, 7.4, 3.9);
        c.closePath();
      }, 'rgba(230, 81, 0, 0.36)');
      drawHighlight(ctx, c => {
        c.moveTo(7.4, -3.8);
        c.quadraticCurveTo(13.8, -3.0, 17.0, -0.3);
        c.lineTo(7.4, -1.0);
        c.closePath();
      }, '#ffff8d');
      drawHighlight(ctx, c => c.ellipse(12.2, -1.8, 2.5, 0.8, 0.18, 0, TAU), '#ffffff');

      ctx.restore();
    }
  });

  // ============================================================================
  // 2. KRESLÍŘI VĚŽÍ (TDS.drawers.<id> = { base(ctx, up), turret(ctx, up, s) })
  // ============================================================================

  TDS.drawers = TDS.drawers || {};

  // ============================================================================
  // VĚŽ 1: VRHAČ BUMERANGŮ (vrhac_bumerangu, poloměr 18 px)
  // ============================================================================
  TDS.drawers.vrhac_bumerangu = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);

      if (mp.path === 1 && mp.level >= 5) {
        // C1 Lvl 5: Pán čepelí — Zlatomramorová svatyně s azurovým runovým kruhem a ostrými hroty
        drawHighlight(ctx, c => c.arc(0, 0, 21.5, 0, TAU), 'rgba(0, 229, 255, 0.24)');
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * TAU) / 6);
          drawShape(ctx, c => {
            c.moveTo(15.5, -2.8);
            c.lineTo(20.5, 0);
            c.lineTo(15.5, 2.8);
            c.closePath();
          }, '#ffd740', OUTLINE, 1.4, false);
          ctx.restore();
        }
        drawStoneCircleBase(ctx, 18.2, '#fff8e1', '#ffd54f', '#ffffff', 415);
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, 12.2, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 1 && mp.level >= 3) {
        // C1 Lvl 3–4: Skákavé čepele / Lavina čepelí — Ocelově modrý kamenný kruh s drážkami čepelí
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 18.0, isL4 ? '#1e3a8a' : '#475569', isL4 ? '#172554' : '#334155', isL4 ? '#60a5fa' : '#94a3b8', 413);
        ctx.strokeStyle = isL4 ? '#93c5fd' : '#cbd5e1';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const a = (i * TAU) / 3 + 0.2;
          ctx.beginPath();
          ctx.arc(0, 0, 11.8, a, a + 1.35);
          ctx.stroke();
        }

      } else if (mp.path === 2 && mp.level >= 5) {
        // C2 Lvl 5: Věčné přetížení — Černozlatý runový reaktor s jiskřícími energetickými uzly
        drawHighlight(ctx, c => c.arc(0, 0, 21.5, 0, TAU), 'rgba(255, 234, 0, 0.24)');
        drawStoneCircleBase(ctx, 18.2, '#263238', '#111827', '#ffd740', 425);
        ctx.strokeStyle = '#00e5ff';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, 12.0, 0, TAU);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawBox(ctx, 13.8, -2.8, 5.2, 5.6, 1.2, '#ffd740', OUTLINE, 1.4, false, '#ffff8d');
          drawDisk(ctx, 16.4, 0, 1.4, '#00e5ff', null, 0, false);
          ctx.restore();
        }

      } else if (mp.path === 2 && mp.level >= 3) {
        // C2 Lvl 3–4: Runová paže / Přetížená paže — Břidlicová plošina se svítícím runovým prstencem
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 18.0, '#334155', '#1e293b', isL4 ? '#f87171' : '#64748b', 423);
        ctx.strokeStyle = isL4 ? '#ff1744' : '#00e5ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 11.8, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 3 && mp.level >= 5) {
        // C3 Lvl 5: Zkáza králů — Čedičovo-zlatý sopečný oltář s lávovými puklinami a ostny
        drawHighlight(ctx, c => c.arc(0, 0, 21.5, 0, TAU), 'rgba(255, 61, 0, 0.28)');
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * PI) / 2 + PI / 4);
          drawShape(ctx, c => {
            c.moveTo(14.5, -3.2);
            c.lineTo(20.8, 0);
            c.lineTo(14.5, 3.2);
            c.closePath();
          }, '#ffb300', OUTLINE, 1.5, false);
          ctx.restore();
        }
        drawStoneCircleBase(ctx, 18.2, '#3e2723', '#1c1917', '#ff8a65', 435);
        ctx.strokeStyle = '#ff3d00';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, TAU);
        ctx.stroke();

      } else if (mp.path === 3 && mp.level >= 3) {
        // C3 Lvl 3–4: Těžký bumerang / Drtič králů — Železem pobitý vrhačský kruh s hroty na Lvl 4
        const isL4 = mp.level >= 4;
        drawStoneCircleBase(ctx, 18.0, isL4 ? '#455a64' : '#78716c', isL4 ? '#263238' : '#44403c', isL4 ? '#ef5350' : '#d6d3d1', 433);
        if (isL4) {
          for (let i = 0; i < 4; i++) {
            ctx.save();
            ctx.rotate((i * PI) / 2 + PI / 4);
            drawShape(ctx, c => {
              c.moveTo(14.8, -2.5);
              c.lineTo(19.8, 0);
              c.lineTo(14.8, 2.5);
              c.closePath();
            }, '#cfd8dc', OUTLINE, 1.4, false);
            ctx.restore();
          }
        }

      } else {
        // Základní pískovcovo-dřevěný lovecký kruh vrhače bumerangů
        drawStoneCircleBase(ctx, 17.6, '#a1887f', '#6d4c41', '#d7ccc8', 401);
        drawWoodDeckBase(ctx, 13.0, '#8d6e63', '#bcaaa4', '#4e342e');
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
        drawHighlight(ctx, c => c.arc(0, 0, 16.5, 0, TAU), 'rgba(244, 114, 182, 0.22)');
      }

      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC3L3 = mp.path === 3 && mp.level === 3;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L5 = mp.path === 3 && mp.level >= 5;

      // 1. Speciální efekty a obíhající čepele kolem postavy na 5. úrovni
      if (isC1L5) {
        // Pán čepelí: Kolem zlaté zbroje krouží tři svítící čepele
        drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(0, 229, 255, 0.18)');
        ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 16.2, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        for (let i = 0; i < 3; i++) {
          const oa = (i * TAU) / 3 - 0.35;
          ctx.save();
          ctx.translate(Math.cos(oa) * 16.4, Math.sin(oa) * 16.4);
          ctx.rotate(oa + 0.8);
          drawGlaiveItem(ctx, 5.6, { gold: true, hot: u2 >= 2 });
          ctx.restore();
        }
      } else if (isC2L5) {
        // Věčné přetížení: Kolem postavy jiskří energie
        drawHighlight(ctx, c => c.arc(0, 0, 19.2, 0, TAU), 'rgba(255, 234, 0, 0.22)');
        drawLightningArc(ctx, -12, -11, 8, -14, 4, 2.5, '#00e5ff', 1.7, 71);
        drawLightningArc(ctx, -12, 11, 8, 14, 4, 2.5, '#ffea00', 1.7, 72);
        drawLightningArc(ctx, -15, -4, -15, 5, 3, 2.2, '#00e5ff', 1.5, 73);
      } else if (isC3L5) {
        // Zkáza králů: Ohnivá aura žáru
        drawHighlight(ctx, c => c.arc(2, 0, 20.0, 0, TAU), 'rgba(255, 87, 34, 0.24)');
      }

      // Švih postavy při hodu
      const swing = firing * 2.0;
      ctx.translate(swing * 0.4, 0);

      // 2. Plášť a ramena / zbroj vrhače
      let vestCol = '#c2703a';
      let vestHi = '#e69a64';
      if (isC1L3) { vestCol = '#1e40af'; vestHi = '#60a5fa'; }
      if (isC1L4) { vestCol = '#1d4ed8'; vestHi = '#60a5fa'; }
      if (isC1L5) { vestCol = '#ffb300'; vestHi = '#ffff8d'; }
      if (isC2L3) { vestCol = '#334155'; vestHi = '#64748b'; }
      if (isC2L4) { vestCol = '#1e293b'; vestHi = '#ef5350'; }
      if (isC2L5) { vestCol = '#263238'; vestHi = '#ffd740'; }
      if (isC3L3) { vestCol = '#991b1c'; vestHi = '#d97706'; }
      if (isC3L4) { vestCol = '#37474f'; vestHi = '#b71c1c'; }
      if (isC3L5) { vestCol = '#b71c1c'; vestHi = '#ffd740'; }

      // Modrý plášť (Lavina čepelí C1 L4), královský plášť (Pán čepelí C1 L5) nebo válečný plášť (Zkáza králů C3 L5)
      if (isC1L4 || isC1L5 || isC3L5) {
        const capeCol = isC1L4 ? '#1d4ed8' : (isC1L5 ? '#1e3a8a' : '#7f1d1d');
        const capeHi = isC1L4 ? '#60a5fa' : (isC1L5 ? '#3b82f6' : '#ef5350');
        drawShape(ctx, c => {
          c.moveTo(2, -9.5);
          c.quadraticCurveTo(-8, -12.5, -14.8, -8.8);
          c.lineTo(-11.5, 0);
          c.lineTo(-14.8, 8.8);
          c.quadraticCurveTo(-8, 12.5, 2, 9.5);
          c.closePath();
        }, capeCol, OUTLINE, 2.0, true);
        drawHighlight(ctx, c => {
          c.moveTo(1, -7.8);
          c.quadraticCurveTo(-6.5, -10, -12.2, -6.5);
          c.lineTo(-9.5, -0.8);
          c.lineTo(0, -1.8);
          c.closePath();
        }, capeHi);
        if (isC1L5 || isC3L5) {
          ctx.strokeStyle = '#ffd740';
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(-13.8, -8.0);
          ctx.lineTo(-10.8, 0);
          ctx.lineTo(-13.8, 8.0);
          ctx.stroke();
        }
      }

      // Trup vrhače
      drawShape(ctx, c => {
        c.moveTo(3.5, -8.6);
        c.quadraticCurveTo(-6.5, -10.2, -10.2, -6.5);
        c.lineTo(-8.8, 0);
        c.lineTo(-10.2, 6.5);
        c.quadraticCurveTo(-6.5, 10.2, 3.5, 8.6);
        c.closePath();
      }, vestCol, OUTLINE, 2.0, !(isC1L4 || isC1L5 || isC3L5));

      drawHighlight(ctx, c => {
        c.moveTo(2.4, -6.8);
        c.quadraticCurveTo(-4.8, -8.0, -8.0, -4.8);
        c.lineTo(-6.8, -0.5);
        c.lineTo(1.2, -1.2);
        c.closePath();
      }, vestHi);

      // Ramenní chrániče (Zlatá zbroj C1 L5, Ocel C1 L3–4, Drtič a Zkáza králů C3 L3–5)
      if (isC1L5 || isC3L5) {
        for (const sd of [-1, 1]) {
          drawDisk(ctx, 1.0, sd * 8.6, 4.2, '#ffd740', OUTLINE, 1.6, false, '#ffff8d');
        }
      } else if (isC1L3 || isC1L4 || isC3L3 || isC3L4) {
        const padCol = isC3L4 ? '#37474f' : '#90a4ae';
        for (const sd of [-1, 1]) {
          drawDisk(ctx, 0.8, sd * 8.3, 3.7, padCol, OUTLINE, 1.5, false, '#eceff1');
          if (isC3L4) {
            drawShape(ctx, c => {
              c.moveTo(0.8, sd * 10.5);
              c.lineTo(1.5, sd * 14.2);
              c.lineTo(3.2, sd * 9.8);
              c.closePath();
            }, '#cfd8dc', OUTLINE, 1.2, false);
          }
        }
      }

      // 3. Výbava na zádech a u pasu
      // C1 Lvl 4: Čepele na zádech (Lavina čepelí)
      if (isC1L4) {
        for (const by of [-3.6, 3.6]) {
          ctx.save();
          ctx.translate(-9.8, by);
          ctx.rotate(by * 0.25);
          drawGlaiveItem(ctx, 5.4, { gold: false, hot: u2 >= 2 });
          ctx.restore();
        }
      }

      // C2 Lvl 4: Energetický batoh přetížení na zádech
      if (isC2L4) {
        drawBox(ctx, -12.8, -5.2, 4.6, 10.4, 1.4, '#263238', OUTLINE, 1.5, false, '#546e7a');
        drawDisk(ctx, -10.5, 0, 2.2, '#ff1744', OUTLINE, 1.0, false, '#ffff8d');
      }

      // C1 Lvl 2+: Ocelové vrhací sekery u pasu (na levém boku -Y)
      if (u0 >= 2) {
        for (const axOff of [-2.4, 1.4]) {
          ctx.save();
          ctx.translate(-2.5 + axOff, -9.2);
          ctx.rotate(-0.25);
          // Topůrko vrhací sekery
          drawBox(ctx, -3.5, -1.0, 7.2, 2.0, 0.7, '#6d4c41', OUTLINE, 1.2, false);
          // Ocelová bradatá čepel sekery
          drawShape(ctx, c => {
            c.moveTo(1.2, -1.2);
            c.lineTo(4.2, -3.8);
            c.quadraticCurveTo(5.6, -1.2, 4.0, 1.6);
            c.lineTo(1.2, 0.8);
            c.closePath();
          }, '#cfd8dc', OUTLINE, 1.3, false);
          drawHighlight(ctx, c => {
            c.moveTo(2.5, -2.5);
            c.lineTo(4.2, -3.2);
            c.lineTo(4.4, -0.5);
            c.closePath();
          }, '#ffffff');
          ctx.restore();
        }
      }

      // C2 Lvl 2+: Druhý bumerang u pasu (pokud nemá dvě zlaté paže C2 L5, kde už drží druhý přímo v druhé ruce)
      if (u1 >= 2 && !isC2L5) {
        ctx.save();
        // Pokud už jsou na levém boku (-Y) sekery (u0 >= 2), připneme druhý bumerang k pravému zadnímu boku (+Y)
        if (u0 >= 2) {
          ctx.translate(-7.2, 8.2);
          ctx.rotate(1.25);
        } else {
          ctx.translate(-4.5, -9.6);
          ctx.rotate(-1.1);
        }
        if (mp.path === 1 && mp.level >= 3) {
          drawGlaiveItem(ctx, 4.6, { gold: isC1L5, hot: u2 >= 2 });
        } else {
          drawBoomerangItem(ctx, 5.2, {
            bodyCol: (isC3L3 || isC3L4) ? '#546e7a' : (isC3L5 ? '#ffb300' : '#b86b35'),
            hiCol: (isC3L3 || isC3L4) ? '#90a4ae' : (isC3L5 ? '#ffff8d' : '#e6a972'),
            darkCol: 'rgba(0,0,0,0.3)',
            edgeCol: u2 >= 2 ? '#ff3d00' : (u0 >= 1 ? '#cfd8dc' : null),
            stripe1: '#fff8e1',
            stripe2: '#d32f2f',
            lw: 1.3
          });
        }
        ctx.restore();
      }

      // 4. Paže vrhače (levá -Y vyvažovací / druhá zlatá runová, pravá +Y vrhací)
      const skinCol = '#f3c6a5';
      const hasGlove = u1 >= 1;
      const handBaseCol = isC1L5 ? '#ffd740' : (hasGlove ? '#5d4037' : skinCol);
      const handBaseHi = isC1L5 ? '#ffff8d' : (hasGlove ? '#8d6e63' : null);

      // Levá paže (-Y): u C2 Lvl 5 druhá zlatá runová paže s bumerangem, jinak vyvažovací ruka
      if (isC2L5) {
        // Levá zlatá runová paže (-Y)
        drawDisk(ctx, 1.2, -9.2, 4.4, '#ffb300', OUTLINE, 1.6, false, '#ffff8d');
        drawBox(ctx, 1.5, -11.4, 9.8, 4.8, 1.8, '#ffd740', OUTLINE, 1.8, true, '#ffff8d');
        // Svítící azurová runa na předloktí
        drawShape(ctx, c => {
          c.moveTo(4.2, -9.0);
          c.lineTo(6.4, -10.3);
          c.lineTo(8.4, -9.0);
          c.lineTo(6.4, -7.7);
          c.closePath();
        }, '#00e5ff', OUTLINE, 1.0, false);
        drawDisk(ctx, 11.2, -8.8, 3.0, '#ffb300', OUTLINE, 1.5, false, '#ffff8d');

        // Bumerang v levé zlaté runové paži
        ctx.save();
        ctx.translate(14.0, -9.0);
        ctx.rotate(-0.35);
        drawBoomerangItem(ctx, u2 >= 1 ? 8.4 : 7.4, {
          bodyCol: '#ffd740',
          hiCol: '#ffff8d',
          darkCol: 'rgba(230, 81, 0, 0.35)',
          edgeCol: u2 >= 2 ? '#ff3d00' : '#00e5ff',
          edgeHi: '#ffffff',
          stripe1: '#00e5ff',
          stripe2: '#ff6d00',
          lw: 1.6
        });
        ctx.restore();
      } else {
        // Běžná vyvažovací levá ruka vpředu vlevo (-Y)
        drawDisk(ctx, 5.2, -6.6, 2.7, handBaseCol, OUTLINE, 1.4, false, handBaseHi);
      }

      // Pravá vrhací paže (+Y): Kovová runová (C2 L3), Rudě rozžhavená (C2 L4), Zlatá runová (C2 L5), nebo běžná/rukavice
      if (isC2L3 || isC2L4 || isC2L5) {
        const armPlate = isC2L5 ? '#ffd740' : (isC2L4 ? '#d32f2f' : '#94a3b8');
        const armShoulder = isC2L5 ? '#ffb300' : (isC2L4 ? '#7f1d1d' : '#64748b');
        const armHi = isC2L5 ? '#ffff8d' : (isC2L4 ? '#ff8a65' : '#e2e8f0');
        const runeCol = isC2L4 ? '#ffea00' : '#00e5ff';

        if (isC2L4) {
          // Žhnoucí rudá záře kolem přetížené paže
          drawHighlight(ctx, c => c.ellipse(6.5, 8.8, 8.5, 5.2, 0, 0, TAU), 'rgba(255, 23, 68, 0.32)');
        }

        // Ramenní kloub a pancéřové předloktí runové paže
        drawDisk(ctx, 1.2, 9.0, 4.5, armShoulder, OUTLINE, 1.7, false, armHi);
        drawBox(ctx, 1.5, 6.4, 10.2, 5.0, 1.8, armPlate, OUTLINE, 1.8, true, armHi);

        // Svítící runa vyrytá na kovové paži
        drawShape(ctx, c => {
          c.moveTo(4.2, 8.9);
          c.lineTo(6.6, 7.5);
          c.lineTo(9.0, 8.9);
          c.lineTo(6.6, 10.3);
          c.closePath();
        }, runeCol, OUTLINE, 1.0, false);
        drawHighlight(ctx, c => c.arc(6.6, 8.9, 1.0, 0, TAU), '#ffffff');

        // Mechanická pěst držící zbraň
        drawDisk(ctx, 11.5, 8.6, 3.1, armShoulder, OUTLINE, 1.5, false, armHi);
      } else {
        // Běžná pravá ruka (případně v kožené rukavici Rychlá ruka u1 >= 1, s mosaznou manžetou)
        drawBox(ctx, 2.2, 5.8, 7.5, 3.8, 1.5, handBaseCol, OUTLINE, 1.5, false, handBaseHi);
        if (hasGlove && !isC1L5) {
          drawBox(ctx, 3.2, 5.6, 2.0, 4.2, 0.5, '#ffb300', OUTLINE, 1.0, false);
        }
        drawDisk(ctx, 9.8, 7.6, 2.8, handBaseCol, OUTLINE, 1.4, false, handBaseHi);
      }

      // 5. Zbraň v pravé ruce vrhače podle hlavní cesty a vedlejších vylepšení
      const handX = (isC2L3 || isC2L4 || isC2L5) ? 13.8 : 12.2;
      const handY = (isC2L3 || isC2L4 || isC2L5) ? 8.6 : 7.6;

      if (isC1L3 || isC1L4 || isC1L5) {
        // Kulatá ocelová / zlatá čepel v ruce (Skákavé čepele / Lavina čepelí / Pán čepelí)
        const glR = (isC1L5 ? 8.4 : (isC1L4 ? 7.8 : 7.2)) + (u2 >= 1 ? 0.9 : 0);
        ctx.save();
        ctx.translate(handX + 1.2, handY - 0.8);
        ctx.rotate(0.25);
        drawGlaiveItem(ctx, glR, { gold: isC1L5, hot: u2 >= 2 });
        ctx.restore();

      } else if (isC3L5) {
        // C3 Lvl 5: Zkáza králů — Ohnivý zlatý bumerang VĚTŠÍ než vrhač (průměr ~31 px!)
        ctx.save();
        ctx.translate(11.5, 2.5);
        ctx.rotate(-0.18);
        drawBoomerangItem(ctx, 15.6, {
          bodyCol: '#ffb300',
          hiCol: '#ffff8d',
          darkCol: 'rgba(191, 54, 12, 0.42)',
          edgeCol: '#ffd740',
          edgeHi: '#ffffff',
          stripe1: '#d50000',
          stripe2: '#fff59d',
          spikes: 5,
          spikeCol: '#ff6d00',
          fiery: true,
          gem: true,
          shadow: true,
          lw: 2.0
        });
        ctx.restore();

      } else if (isC3L4) {
        // C3 Lvl 4: Drtič králů — Obří kovový bumerang s ostny
        ctx.save();
        ctx.translate(handX + 0.5, handY - 2.2);
        ctx.rotate(-0.28);
        drawBoomerangItem(ctx, 12.2, {
          bodyCol: '#37474f',
          hiCol: '#90a4ae',
          darkCol: 'rgba(15, 23, 42, 0.55)',
          edgeCol: '#cfd8dc',
          edgeHi: '#ffffff',
          stripe1: '#b71c1c',
          stripe2: '#cfd8dc',
          spikes: 5,
          spikeCol: '#eceff1',
          rivets: true,
          shadow: true,
          lw: 1.9
        });
        ctx.restore();

      } else if (isC3L3) {
        // C3 Lvl 3: Těžký bumerang — Velký železný bumerang
        ctx.save();
        ctx.translate(handX, handY - 1.5);
        ctx.rotate(-0.32);
        drawBoomerangItem(ctx, 10.4, {
          bodyCol: '#546e7a',
          hiCol: '#90a4ae',
          darkCol: 'rgba(38, 50, 56, 0.5)',
          edgeCol: '#cfd8dc',
          edgeHi: '#ffffff',
          stripe1: '#37474f',
          stripe2: '#ffb300',
          rivets: true,
          shadow: true,
          lw: 1.8
        });
        ctx.restore();

      } else {
        // Základní / Cesta 2 bumerang (+ C1 L1 kovové hrany, C3 L1 delší bumerang, C3 L2 rudé žhavé hrany)
        const bRad = (u2 >= 1 ? 9.0 : 7.4) + (isC2L5 ? 0.8 : 0);
        const isGoldRang = isC2L5;
        const eCol = u2 >= 2 ? '#ff3d00' : (u0 >= 1 ? '#cfd8dc' : (isC2L4 ? '#ff5252' : (isC2L3 ? '#00e5ff' : null)));
        const eHi = u2 >= 2 ? '#ffea00' : '#ffffff';
        ctx.save();
        ctx.translate(handX, handY - 0.8);
        ctx.rotate(-0.35);
        drawBoomerangItem(ctx, bRad, {
          bodyCol: isGoldRang ? '#ffd740' : (u2 >= 2 ? '#6d361c' : '#b86b35'),
          hiCol: isGoldRang ? '#ffff8d' : (u2 >= 2 ? '#b85c38' : '#e6a972'),
          darkCol: 'rgba(78, 38, 12, 0.42)',
          edgeCol: eCol,
          edgeHi: eHi,
          stripe1: isGoldRang ? '#00e5ff' : '#fff8e1',
          stripe2: u2 >= 2 ? '#ff9100' : '#d32f2f',
          lw: 1.7
        });
        ctx.restore();
      }

      // Jiskření mezi dvěma zlatými pažemi u Věčného přetížení (C2 L5)
      if (isC2L5) {
        drawLightningArc(ctx, 11, -8, 11, 8, 4, 2.2, '#ffea00', 1.5, 77);
      }

      // 6. Hlava, vlasy, čelenka / přilba vrhače
      drawDisk(ctx, 0.5, 0, 5.4, skinCol, OUTLINE, 1.7, true);

      if (isC1L5) {
        // Zlatá přilba Pána čepelí s křidélky a svítícím azurovým hledím
        drawDisk(ctx, 0, 0, 5.8, '#ffd740', OUTLINE, 1.8, false, '#ffff8d');
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(-1, sd * 5.2);
            c.lineTo(-5.5, sd * 9.2);
            c.lineTo(2.0, sd * 6.0);
            c.closePath();
          }, '#ffb300', OUTLINE, 1.3, false);
        }
        drawBox(ctx, 3.4, -3.4, 2.2, 6.8, 0.8, '#00e5ff', OUTLINE, 1.1, false, '#ffffff');

      } else if (isC3L4 || isC3L5) {
        // Železná / Zlatá rohatá válečná přilba Drtiče a Zkázy králů
        const helmC = isC3L5 ? '#ffb300' : '#455a64';
        const helmH = isC3L5 ? '#ffff8d' : '#90a4ae';
        drawDisk(ctx, -0.2, 0, 5.8, helmC, OUTLINE, 1.8, false, helmH);
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(0.5, sd * 5.0);
            c.quadraticCurveTo(4.5, sd * 9.5, 7.5, sd * 6.8);
            c.quadraticCurveTo(4.0, sd * 6.2, 2.2, sd * 4.5);
            c.closePath();
          }, isC3L5 ? '#fff8e1' : '#cfd8dc', OUTLINE, 1.3, false);
        }

      } else {
        // Rozcuchané hnědé vlasy (nebo bílý/zlatý chochol) a čelenka se stuhou vzadu
        const hairCol = isC2L5 ? '#fff59d' : (isC1L4 ? '#e2e8f0' : '#5d4037');
        const bandCol = (isC1L3 || isC1L4) ? '#2563eb' : (isC2L3 ? '#00bcd4' : (isC2L4 ? '#ff1744' : (isC2L5 ? '#ffd740' : '#dc2626')));

        // Stuhy čelenky vlající dozadu (-X)
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(-4.5, sd * 1.5);
            c.quadraticCurveTo(-9.5, sd * 4.8, -12.8, sd * 3.0);
            c.lineTo(-9.2, sd * 1.2);
            c.closePath();
          }, bandCol, OUTLINE, 1.2, false);
        }

        // Vlasy
        drawShape(ctx, c => {
          c.arc(-0.6, 0, 5.6, PI * 0.32, PI * 1.68);
          c.quadraticCurveTo(2.6, 0, -0.6, 5.2);
          c.closePath();
        }, hairCol, OUTLINE, 1.6, false);

        // Čelenka kolem čela
        ctx.strokeStyle = bandCol;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(0.3, 0, 5.2, -1.25, 1.25);
        ctx.stroke();

        if (isC2L3 || isC2L4 || isC2L5) {
          // Runový drahokam / ochranné brýle přetížení na čele
          drawGem(ctx, 5.2, 0, 2.0, isC2L4 ? '#ff1744' : '#00e5ff', '#ffffff', 4);
        }
      }

      ctx.restore();
    }
  };

  // ============================================================================
  // VĚŽ 2: KRÁLOVSKÝ MEDAŘ (kralovsky_medar, poloměr 18 px)
  // Včelař ve světlém obleku a slaměném klobouku, soudek medu na zádech,
  // stříkačka v rukou, podstavec z plástve. Žádné zvíře.
  // ============================================================================
  TDS.drawers.kralovsky_medar = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);
      const { u0, u2 } = mp;

      // Barva medu v plástvi podle vylepšení
      let cellFill = '#f59e0b';
      let cellHi = '#fef08a';
      if (u2 >= 1) { cellFill = '#b45309'; cellHi = '#fbbf24'; }
      if (u0 === 2) { cellFill = '#84cc16'; cellHi = '#ecfccb'; }
      if (u0 >= 3 && u0 <= 4) { cellFill = '#76ff03'; cellHi = '#ccff90'; }
      if (u0 >= 5) { cellFill = '#d500f9'; cellHi = '#f3e5f5'; }

      if (mp.path === 1 && mp.level >= 5) {
        // C1 Lvl 5: Alchymie pralesního medu — Zlatofialová alchymistická plástev se zářícím fialovým medem
        drawHighlight(ctx, c => c.arc(0, 0, 21.5, 0, TAU), 'rgba(213, 0, 249, 0.25)');
        drawHoneycombBase(ctx, 18.8, '#ffb300', '#ffff8d', '#4a148c', '#d500f9', '#ffffff');
        for (let i = 0; i < 6; i++) {
          const ga = (i * TAU) / 6 + PI / 6;
          drawGem(ctx, Math.cos(ga) * 16.8, Math.sin(ga) * 16.8, 2.2, '#e040fb', '#ffffff', 6);
        }

      } else if (mp.path === 1 && mp.level >= 3) {
        // C1 Lvl 3–4: Žíravý med / Tekutá zkáza — Železná či měděná plástev s bublající zelenou kyselinou
        const isCopper = mp.level >= 4;
        drawHoneycombBase(
          ctx, 18.4,
          isCopper ? '#d84315' : '#455a64',
          isCopper ? '#ffab91' : '#90a4ae',
          isCopper ? '#4e342e' : '#263238',
          '#76ff03', '#ecfccb'
        );
        // Kyselé bublinky na plástvi
        drawDisk(ctx, -6, 9, 1.8, '#ccff90', OUTLINE, 0.9, false);
        drawDisk(ctx, 8, -7, 1.5, '#ccff90', OUTLINE, 0.9, false);

      } else if (mp.path === 2 && mp.level >= 5) {
        // C2 Lvl 5: Medová bouře — Královská zlatá plástev přetékající zlatým medem
        drawHighlight(ctx, c => c.arc(0, 0, 21.5, 0, TAU), 'rgba(255, 215, 64, 0.28)');
        drawHoneycombBase(ctx, 18.8, '#ffd740', '#ffffff', '#ff8f00', '#fbbf24', '#ffff8d');
        for (let i = 0; i < 6; i++) {
          const ra = (i * TAU) / 6;
          drawRivet(ctx, Math.cos(ra) * 16.2, Math.sin(ra) * 16.2, 1.4, '#fff59d');
        }

      } else if (mp.path === 2 && mp.level >= 3) {
        // C2 Lvl 3–4: Medová hadice / Medový úder — Zesílená mosazno-dubová plástev
        drawHoneycombBase(ctx, 18.4, '#b45309', '#fde68a', '#78350f', cellFill, cellHi);
        for (let i = 0; i < 6; i++) {
          const ra = (i * TAU) / 6 + PI / 6;
          drawRivet(ctx, Math.cos(ra) * 16.0, Math.sin(ra) * 16.0, 1.2, '#ffd740');
        }

      } else if (mp.path === 3 && mp.level >= 5) {
        // C3 Lvl 5: Zkamenělý jantar — Průzračný broušený jantarový podstavec s krystaly jantaru
        drawHighlight(ctx, c => c.arc(0, 0, 21.5, 0, TAU), 'rgba(255, 143, 0, 0.28)');
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * TAU) / 6);
          drawShape(ctx, c => {
            c.moveTo(14.5, -3.0);
            c.lineTo(20.6, 0);
            c.lineTo(14.5, 3.0);
            c.closePath();
          }, '#ff8f00', OUTLINE, 1.5, false);
          drawHighlight(ctx, c => {
            c.moveTo(15.2, -1.8);
            c.lineTo(19.5, 0);
            c.lineTo(15.2, 0);
            c.closePath();
          }, '#ffe082');
          ctx.restore();
        }
        drawHoneycombBase(ctx, 18.5, '#e65100', '#ffcc80', '#bf360c', '#ff9800', '#fff8e1');

      } else if (mp.path === 3 && mp.level >= 3) {
        // C3 Lvl 3–4: Med na krále / Neodbytný med — Ocelí okovaná plástev (na Lvl 4 s medovými provazci)
        drawHoneycombBase(ctx, 18.3, '#546e7a', '#b0bec5', '#37474f', cellFill, cellHi);
        if (mp.level >= 4) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 15.2, 0.3, 2.5);
          ctx.moveTo(Math.cos(3.5) * 15.2, Math.sin(3.5) * 15.2);
          ctx.arc(0, 0, 15.2, 3.5, 5.7);
          ctx.stroke();
        }

      } else {
        // Základní voskový podstavec z plástve
        drawHoneycombBase(ctx, 18.0, '#d97706', '#fde68a', '#92400e', cellFill, cellHi);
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
        drawHighlight(ctx, c => c.arc(0, 0, 16.5, 0, TAU), 'rgba(244, 114, 182, 0.22)');
      }

      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC3L3 = mp.path === 3 && mp.level === 3;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L5 = mp.path === 3 && mp.level >= 5;

      // Určení barvy medu ve stříkačce, soudku a kapkách
      let honeyCol = '#fbbf24';
      let honeyHi = '#fef08a';
      if (u2 >= 1) { honeyCol = '#b45309'; honeyHi = '#f59e0b'; }
      if (u0 === 2) { honeyCol = '#a3e635'; honeyHi = '#ecfccb'; }
      if (isC1L3 || isC1L4) { honeyCol = '#76ff03'; honeyHi = '#ccff90'; }
      if (isC1L5) { honeyCol = '#d500f9'; honeyHi = '#f3e5f5'; }
      if (isC3L5) { honeyCol = '#ff8f00'; honeyHi = '#ffe082'; }

      const recoil = firing * -1.8;
      ctx.translate(recoil, 0);

      // ======================================================================
      // SPECIÁLNÍ VRCHOLNÁ FORMA C2 LVL 5: MEDOVÁ BOUŘE
      // Zlatý medový stroj s korunou z plástve
      // ======================================================================
      if (isC2L5) {
        drawHighlight(ctx, c => c.arc(0, 0, 19.5, 0, TAU), 'rgba(255, 215, 64, 0.25)');

        // Dvojité zlaté tlakové medové turbíny po bocích (-X)
        for (const sd of [-1, 1]) {
          drawBox(ctx, -16.5, sd * 6.5 - 4.2, 13.0, 8.4, 3.0, '#ffb300', OUTLINE, 1.9, true, '#ffff8d');
          drawDisk(ctx, -10.5, sd * 6.8, 3.2, '#e0f7fa', OUTLINE, 1.3, false);
          drawDisk(ctx, -10.5, sd * 6.8, 2.2, u0 >= 2 ? '#a3e635' : '#fbbf24', null, 0, false, '#ffff8d');
        }

        // Hlavní zlatý trup medového stroje
        drawBox(ctx, -12.5, -9.5, 21.0, 19.0, 5.5, '#ffd740', OUTLINE, 2.1, true, '#ffff8d');
        drawShape(ctx, c => polyPath(c, -2.5, 0, 7.6, 6, PI / 6), '#ff8f00', OUTLINE, 1.6, false);
        drawShape(ctx, c => polyPath(c, -2.5, 0, 5.2, 6, PI / 6), u0 >= 2 ? '#a3e635' : '#fef08a', OUTLINE, 1.2, false);

        // Široké zlaté bouřové dělo s trojitým medovým kropítkem vpředu (+X)
        drawBox(ctx, 6.5, -6.2, 11.5, 12.4, 2.5, '#ffb300', OUTLINE, 1.9, true, '#ffff8d');
        drawShape(ctx, c => {
          c.moveTo(16.5, -6.6);
          c.lineTo(22.5, -9.2);
          c.lineTo(22.5, 9.2);
          c.lineTo(16.5, 6.6);
          c.closePath();
        }, '#ffd740', OUTLINE, 2.0, false);
        for (const hy of [-5.2, 0, 5.2]) {
          drawDisk(ctx, 21.8, hy, 2.1, u0 >= 2 ? '#a3e635' : '#fbbf24', OUTLINE, 1.2, false, '#ffffff');
        }

        // Táhnoucí se vlákna medu při vedlejší cestě u2 >= 2
        if (u2 >= 2) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(22, -6); ctx.quadraticCurveTo(18, 0, 22, 6);
          ctx.stroke();
        }

        // Včelař-král uprostřed stroje s majestátní KORUNOU Z PLÁSTVE
        drawDisk(ctx, -1.5, 0, 6.4, '#fff8e1', OUTLINE, 1.8, true, '#ffffff');
        drawShape(ctx, c => polyPath(c, -1.5, 0, 5.6, 6, 0), '#ffd740', OUTLINE, 1.7, false);
        // Šest zlatých hrotů koruny z plástve s medovými drahokamy
        for (let i = 0; i < 6; i++) {
          const ca = (i * TAU) / 6;
          const kx = -1.5 + Math.cos(ca) * 5.8;
          const ky = Math.sin(ca) * 5.8;
          drawDisk(ctx, kx, ky, 1.7, '#ff8f00', OUTLINE, 1.0, false, '#ffff8d');
        }
        drawShape(ctx, c => polyPath(c, -1.5, 0, 2.8, 6, PI / 6), '#fbbf24', OUTLINE, 1.1, false);

        ctx.restore();
        return;
      }

      // ======================================================================
      // OSTATNÍ STUPNĚ MEDAŘE (Základ + C1 L1–5 + C2 L1–4 + C3 L1–5)
      // ======================================================================

      // 1. Zásobník na zádech (-X): Soudek / Větší soudek / Velký sud / Medové dělo / Měděný přístroj / Skleněné baňky / Jantar
      if (isC1L5) {
        // C1 Lvl 5: Velké skleněné baňky se zářícím fialovým medem na zádech
        for (const sd of [-1, 1]) {
          const fy = sd * 5.6;
          drawDisk(ctx, -11.8, fy, 5.8, '#e1f5fe', OUTLINE, 1.8, true, '#ffffff');
          drawDisk(ctx, -11.8, fy, 4.3, '#aa00ff', null, 0, false);
          drawHighlight(ctx, c => c.arc(-12.6, fy - 1.0, 2.4, 0, TAU), '#ea80fc');
          drawHighlight(ctx, c => c.arc(-13.4, fy - 1.8, 1.1, 0, TAU), '#ffffff');
          // Zlaté hrdlo baňky
          drawBox(ctx, -8.2, fy - 1.8, 3.0, 3.6, 0.8, '#ffd740', OUTLINE, 1.2, false);
        }
        // Zlatá propojovací trubice mezi baňkami
        drawBox(ctx, -13.2, -2.2, 2.8, 4.4, 0.8, '#ffb300', OUTLINE, 1.2, false);

      } else if (isC1L4) {
        // C1 Lvl 4: Měděný přístroj s bublající kyselinou
        drawBox(ctx, -16.8, -8.6, 10.5, 17.2, 3.8, '#d84315', OUTLINE, 1.9, true, '#ff8a65');
        drawBox(ctx, -17.2, -2.0, 11.3, 4.0, 1.0, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
        // Skleněné okénko s bublající zelenou kyselinou a tlakoměr
        drawDisk(ctx, -11.8, -4.2, 3.4, '#e0f7fa', OUTLINE, 1.4, false);
        drawDisk(ctx, -11.8, -4.2, 2.4, '#76ff03', null, 0, false, '#ecfccb');
        drawDisk(ctx, -11.8, 5.2, 2.4, '#fff8e1', OUTLINE, 1.2, false);

      } else if (isC2L4) {
        // C2 Lvl 4: Medové dělo na zádech (velký sud + šikmý mosazný moždíř přes záda/rameno)
        drawBox(ctx, -17.0, -7.8, 10.0, 15.6, 3.5, '#8d5524', OUTLINE, 1.9, true, '#c68642');
        drawBox(ctx, -17.3, -4.6, 10.6, 2.0, 0.6, '#ffb300', OUTLINE, 1.1, false);
        drawBox(ctx, -17.3, 2.6, 10.6, 2.0, 0.6, '#ffb300', OUTLINE, 1.1, false);
        // Mosazné medové dělo na levém rameni (-Y)
        drawBox(ctx, -8.5, -13.8, 15.5, 6.6, 2.0, '#d97706', OUTLINE, 1.8, true, '#fde68a');
        drawBox(ctx, 4.5, -14.5, 3.6, 8.0, 1.2, '#ffb300', OUTLINE, 1.5, false, '#ffff8d');
        drawDisk(ctx, 8.0, -10.5, 2.4, honeyCol, OUTLINE, 1.1, false, honeyHi);

      } else if (isC2L3) {
        // C2 Lvl 3: Velký sud medu na zádech pro dlouhou medovou hadici
        drawBox(ctx, -17.8, -9.2, 11.2, 18.4, 4.2, '#8d5524', OUTLINE, 2.0, true, '#c68642');
        drawBox(ctx, -18.2, -5.5, 12.0, 2.2, 0.6, '#ffb300', OUTLINE, 1.2, false, '#fff59d');
        drawBox(ctx, -18.2, 3.3, 12.0, 2.2, 0.6, '#ffb300', OUTLINE, 1.2, false, '#fff59d');
        drawDisk(ctx, -12.2, 0, 3.2, honeyCol, OUTLINE, 1.3, false, honeyHi);

      } else if (isC3L5) {
        // C3 Lvl 5: Broušená jantarová nádrž na zádech
        drawShape(ctx, c => polyPath(c, -11.5, 0, 7.6, 6, 0), '#ff6f00', OUTLINE, 1.9, true);
        drawHighlight(ctx, c => polyPath(c, -12.5, -1.5, 4.2, 6, 0), '#ffe082');

      } else {
        // Základní dřevěný soudek medu na zádech (při C1 Lvl 1+ viditelně větší soudek s prosakujícím medem)
        const bw = u0 >= 1 ? 9.6 : 7.4;
        const bh = u0 >= 1 ? 15.6 : 12.0;
        const bx = u0 >= 1 ? -16.2 : -13.8;
        drawBox(ctx, bx, -bh * 0.5, bw, bh, 3.2, '#8d5524', OUTLINE, 1.8, true, '#c68642');
        // Kovové obruče soudku
        const hoopCol = (isC3L3 || isC3L4) ? '#cfd8dc' : '#475569';
        drawBox(ctx, bx - 0.3, -bh * 0.34, bw + 0.6, 1.8, 0.5, hoopCol, OUTLINE, 1.1, false);
        drawBox(ctx, bx - 0.3, bh * 0.34 - 1.8, bw + 0.6, 1.8, 0.5, hoopCol, OUTLINE, 1.1, false);
        // Zátka a prosakující kapka medu
        drawDisk(ctx, bx + bw * 0.48, 0, u0 >= 1 ? 2.8 : 2.1, honeyCol, OUTLINE, 1.2, false, honeyHi);
        if (u0 >= 1) {
          drawDisk(ctx, bx + 1.2, bh * 0.36, 1.8, honeyCol, OUTLINE, 1.0, false, honeyHi);
        }
      }

      // 2. Postava včelaře (světlý včelařský oblek, kožená zástěra na C1 L3–4, alchymistické roucho C1 L5, jantarová zbroj C3 L5)
      let suitCol = '#fef3c7';
      let suitHi = '#ffffff';
      if (isC1L5) { suitCol = '#f3e5f5'; suitHi = '#ffffff'; }
      if (isC3L3 || isC3L4) { suitCol = '#f5f5f4'; suitHi = '#ffffff'; }
      if (isC3L5) { suitCol = '#ff8f00'; suitHi = '#ffe082'; }

      drawShape(ctx, c => {
        c.moveTo(3.5, -8.8);
        c.quadraticCurveTo(-6.2, -10.2, -9.2, -6.4);
        c.lineTo(-7.8, 0);
        c.lineTo(-9.2, 6.4);
        c.quadraticCurveTo(-6.2, 10.2, 3.5, 8.8);
        c.closePath();
      }, suitCol, OUTLINE, 2.0, true);

      drawHighlight(ctx, c => {
        c.moveTo(2.4, -7.0);
        c.quadraticCurveTo(-4.5, -8.0, -7.2, -4.6);
        c.lineTo(-6.0, -0.4);
        c.lineTo(1.2, -1.2);
        c.closePath();
      }, suitHi);

      // C1 Lvl 3–4: Tmavá kožená zástěra s řemínky přes ramena (Žíravý med / Tekutá zkáza)
      if (isC1L3 || isC1L4) {
        drawShape(ctx, c => {
          c.moveTo(4.0, -6.2);
          c.lineTo(-3.5, -7.2);
          c.lineTo(-3.5, 7.2);
          c.lineTo(4.0, 6.2);
          c.closePath();
        }, '#5d4037', OUTLINE, 1.6, false);
        drawHighlight(ctx, c => rr(c, -2.2, -5.6, 5.0, 4.5, 1.0), '#8d6e63');
      }

      // C3 Lvl 5: Broušené jantarové nárameníky Jantarové zbroje
      if (isC3L5) {
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => polyPath(c, 0.8, sd * 8.6, 4.3, 6, 0.2), '#ffb300', OUTLINE, 1.6, false);
          drawHighlight(ctx, c => c.arc(0.2, sd * 8.6 - 0.8, 1.8, 0, TAU), '#ffff8d');
        }
      }

      // C2 Lvl 3–4: Dlouhá vinutá tlaková hadice vedoucí z velkého sudu dopředu ke stříkačce (Medová hadice)
      if (isC2L3 || isC2L4) {
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 5.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12.5, 7.2);
        ctx.quadraticCurveTo(-2.5, 14.8, 8.5, 7.2);
        ctx.stroke();

        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Mosazné spojky na dlouhé hadici
        drawDisk(ctx, -11.5, 7.8, 2.0, '#ffb300', OUTLINE, 1.1, false, '#fff59d');
        drawDisk(ctx, -2.2, 11.0, 1.9, '#ffb300', OUTLINE, 1.1, false, '#fff59d');
      }

      // 3. Stříkačka / medová pistole v rukou včelaře (+X, mírně na +Y)
      const sy = 4.4;

      if (isC3L3 || isC3L4 || isC3L5) {
        // C3 Lvl 3–5: Velká kovová stříkačka -> Medové provazce -> Jantarové dělo s tuhnoucím jantarem
        const cylCol = isC3L5 ? '#ffb300' : '#607d8b';
        const cylHi = isC3L5 ? '#ffff8d' : '#cfd8dc';

        // Zadní píst stříkačky
        drawBox(ctx, -1.5, sy - 1.6, 5.0, 3.2, 0.8, '#37474f', OUTLINE, 1.4, false);
        // Masivní kovový / jantarový válec stříkačky
        drawBox(ctx, 2.5, sy - 4.2, 14.8, 8.4, 2.0, cylCol, OUTLINE, 1.9, true, cylHi);
        // Průhledné okénko plné medu / jantaru
        drawBox(ctx, 5.2, sy - 2.3, 9.0, 4.6, 1.2, honeyCol, OUTLINE, 1.2, false, honeyHi);

        // Hubice velké stříkačky (respektuje u1 >= 1 širší hubici a u1 >= 2 kropítko)
        const nozHalf = u1 >= 1 ? 5.2 : 3.6;
        drawShape(ctx, c => {
          c.moveTo(16.8, sy - 3.0);
          c.lineTo(22.2, sy - nozHalf);
          c.lineTo(22.2, sy + nozHalf);
          c.lineTo(16.8, sy + 3.0);
          c.closePath();
        }, isC3L5 ? '#ff6f00' : '#455a64', OUTLINE, 1.8, false);

        if (u1 >= 2 && !isC3L5) {
          drawShape(ctx, c => c.ellipse(22.5, sy, 2.2, nozHalf + 0.5, 0, 0, TAU), '#ffb300', OUTLINE, 1.4, false);
        }

        // C3 Lvl 4: Medové provazce obtočené kolem velké stříkačky
        if (isC3L4) {
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 3.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(4.5, sy - 4.6); ctx.lineTo(8.2, sy + 4.8);
          ctx.moveTo(9.5, sy - 4.6); ctx.lineTo(13.2, sy + 4.8);
          ctx.moveTo(14.2, sy - 4.4); ctx.lineTo(17.5, sy + 4.4);
          ctx.stroke();

          ctx.strokeStyle = honeyCol;
          ctx.lineWidth = 2.1;
          ctx.stroke();
        }

        // C3 Lvl 5: Med tuhne u ústí přímo v ostré krystaly jantaru
        if (isC3L5) {
          for (const ay of [-3.6, 0, 3.6]) {
            drawShape(ctx, c => {
              c.moveTo(21.2, sy + ay - 1.8);
              c.lineTo(25.8, sy + ay);
              c.lineTo(21.2, sy + ay + 1.8);
              c.closePath();
            }, '#ff8f00', OUTLINE, 1.3, false);
            drawHighlight(ctx, c => {
              c.moveTo(21.6, sy + ay - 1.0);
              c.lineTo(24.8, sy + ay);
              c.lineTo(21.6, sy + ay);
              c.closePath();
            }, '#ffff8d');
          }
        }

      } else {
        // Základní / Alchymistická (C1) / Hadicová (C2) stříkačka v rukou
        const gunCol = isC1L5 ? '#ffd740' : (isC1L4 ? '#d84315' : '#b87333');
        const gunHi = isC1L5 ? '#ffff8d' : (isC1L4 ? '#ff8a65' : '#f59e0b');
        const gunLen = (isC1L4 || isC1L5 || isC2L3 || isC2L4) ? 13.5 : 11.2;

        // Tělo stříkačky se skleněnou komorou ukazující barvu medu
        drawBox(ctx, 2.5, sy - 3.2, gunLen, 6.4, 1.8, gunCol, OUTLINE, 1.8, true, gunHi);
        drawBox(ctx, 5.0, sy - 2.0, gunLen - 5.2, 4.0, 1.0, honeyCol, OUTLINE, 1.1, false, honeyHi);

        // Hubice stříkačky: C2 Lvl 1+ širší hubice, C2 Lvl 2+ hubice s kropítkem
        const ux = 2.5 + gunLen;
        const nHalf = (u1 >= 1 || isC2L3 || isC2L4) ? 4.8 : 2.7;
        drawShape(ctx, c => {
          c.moveTo(ux - 0.5, sy - 2.2);
          c.lineTo(ux + 4.8, sy - nHalf);
          c.lineTo(ux + 4.8, sy + nHalf);
          c.lineTo(ux - 0.5, sy + 2.2);
          c.closePath();
        }, isC1L5 ? '#7b1fa2' : '#ffb300', OUTLINE, 1.6, false);

        if (u1 >= 2 || isC2L3 || isC2L4) {
          // Děrované kropítko na konci hubice (Medová sprška)
          drawShape(ctx, c => c.ellipse(ux + 5.2, sy, 2.2, nHalf + 0.5, 0, 0, TAU), '#ffd740', OUTLINE, 1.5, false);
          for (const dy of [-2.4, 0, 2.4]) {
            drawDisk(ctx, ux + 5.6, sy + dy, 0.7, '#263238', null, 0, false);
          }
        } else {
          // Kapka medu u špičky hubice
          drawDisk(ctx, ux + 5.2, sy, 1.7, honeyCol, OUTLINE, 1.0, false, honeyHi);
        }
      }

      // C3 Lvl 2+: Táhnoucí se lepivá vlákna medu pod hubicí stříkačky (Lepivější med)
      if (u2 >= 2 && !isC3L5) {
        ctx.strokeStyle = honeyCol;
        ctx.lineWidth = 1.7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(15.5, sy + 3.0);
        ctx.quadraticCurveTo(18.0, sy + 9.2, 20.8, sy + 3.2);
        ctx.moveTo(11.5, sy + 3.2);
        ctx.quadraticCurveTo(14.5, sy + 7.4, 17.5, sy + 3.4);
        ctx.stroke();
      }

      // Ruce včelaře držící stříkačku
      const gloveCol = (isC1L3 || isC1L4) ? '#4e342e' : (isC3L5 ? '#ffb300' : '#fde68a');
      drawDisk(ctx, 4.2, sy - 3.4, 2.3, gloveCol, OUTLINE, 1.3, false);
      drawDisk(ctx, 8.8, sy + 3.4, 2.3, gloveCol, OUTLINE, 1.3, false);

      // 4. Hlava včelaře: Slaměný včelařský klobouk (nebo měděný/alchymistický klobouk C1 L4–5, případně jantarová přilba C3 L5)
      if (isC3L5) {
        // Jantarová přilba s krystalovým hřebenem
        drawShape(ctx, c => polyPath(c, 0.2, 0, 6.8, 6, 0), '#ff8f00', OUTLINE, 1.9, true);
        drawShape(ctx, c => polyPath(c, 0.2, 0, 4.2, 6, PI / 6), '#ffd740', OUTLINE, 1.4, false);
        drawHighlight(ctx, c => c.arc(-1.2, -1.2, 2.2, 0, TAU), '#ffffff');

      } else {
        // Jemná včelařská síťka pod krempou klobouku
        drawDisk(ctx, 0.8, 0, 7.8, 'rgba(255, 255, 255, 0.32)', 'rgba(17, 17, 17, 0.45)', 1.0, false);

        // Široká krempa slaměného (nebo měděného/alchymistického) klobouku
        const brimCol = isC1L5 ? '#6a1b9a' : (isC1L4 ? '#d84315' : '#e6be78');
        const brimHi = isC1L5 ? '#ab47bc' : (isC1L4 ? '#ff8a65' : '#f7e1a8');
        const bandCol = isC1L5 ? '#ffd740' : (isC1L3 ? '#33691e' : (isC3L3 || isC3L4 ? '#455a64' : '#b45309'));

        drawDisk(ctx, 0, 0, 7.6, brimCol, OUTLINE, 1.9, true, brimHi);

        // Pletená struktura slámy na klobouku
        if (!isC1L4 && !isC1L5) {
          ctx.strokeStyle = 'rgba(146, 64, 14, 0.38)';
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.arc(0, 0, 6.0, 0, TAU);
          ctx.stroke();
        }

        // Stuha a dýnko klobouku
        drawDisk(ctx, -0.2, 0, 4.8, bandCol, OUTLINE, 1.4, false);
        drawDisk(ctx, -0.2, 0, 3.7, brimHi, OUTLINE, 1.3, false, '#ffffff');

        // Ochranné alchymistické brýle na klobouku u Cesty 1 Lvl 3–5
        if (isC1L3 || isC1L4 || isC1L5) {
          const lensCol = isC1L5 ? '#ea80fc' : '#76ff03';
          drawDisk(ctx, 4.2, -2.2, 1.8, lensCol, OUTLINE, 1.1, false, '#ffffff');
          drawDisk(ctx, 4.2, 2.2, 1.8, lensCol, OUTLINE, 1.1, false, '#ffffff');
        }
      }

      ctx.restore();
    }
  };

  // ============================================================================
  // VĚŽ 3: TRPASLIČÍ ŠÍPOMET (trpaslici_sipomet, poloměr 21 px)
  // Stroj na otočné točně, za ním trpaslík v helmě (od úrovně 4 třetí cesty bez obsluhy).
  // ============================================================================
  TDS.drawers.trpaslici_sipomet = {
    base: function (ctx, up) {
      ctx.save();
      const mp = getMainPath(up);

      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC3L5 = mp.path === 3 && mp.level >= 5;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L3 = mp.path === 3 && mp.level === 3;

      // 1. Vnější kamenný nebo pancéřovaný prstenec základny (poloměr ~21 px)
      if (isC1L5 || isC2L5 || isC3L5) {
        // Monumentální černozlatá základna 5. úrovní
        const glow = isC1L5 ? 'rgba(255, 23, 68, 0.25)' : 'rgba(255, 215, 64, 0.22)';
        drawHighlight(ctx, c => c.arc(0, 0, 24.0, 0, TAU), glow);
        drawStoneCircleBase(ctx, 21.4, '#263238', '#111827', '#ffb300', 505);
      } else if (isC1L4) {
        drawStoneCircleBase(ctx, 21.2, '#312e81', '#1e1b4b', '#a855f7', 514);
      } else if (isC2L4) {
        drawStoneCircleBase(ctx, 21.2, '#7f1d1d', '#37474f', '#ef5350', 524);
      } else if (isC3L4) {
        drawStoneCircleBase(ctx, 21.2, '#334155', '#1e293b', '#94a3b8', 534);
      } else {
        drawStoneCircleBase(ctx, 20.8, '#64748b', '#334155', '#cbd5e1', 501);
      }

      // 2. Vnitřní kovová otočná točna s ložiskovou dráhou a nýty
      const ringCol = (isC1L5 || isC2L5 || isC3L5) ? '#ffd740' : (isC2L4 ? '#b71c1c' : '#475569');
      const plateCol = (isC1L5 || isC3L5) ? '#1e293b' : '#37474f';
      const plateHi = (isC1L5 || isC2L5 || isC3L5) ? '#64748b' : '#607d8b';

      drawDisk(ctx, 0, 0, 16.0, ringCol, OUTLINE, 1.8, false);
      drawDisk(ctx, 0, 0, 13.6, plateCol, OUTLINE, 1.6, false, plateHi);

      // Kruhová vodicí kolejnice točny
      ctx.strokeStyle = isC1L5 ? '#ff1744' : (isC1L4 ? '#d500f9' : (isC1L3 ? '#00e5ff' : 'rgba(17, 17, 17, 0.55)'));
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 10.6, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 kotvící patky po obvodu točny
      const clampCol = (isC1L5 || isC2L5 || isC3L5) ? '#ffb300' : (isC3L3 || isC3L4 ? '#94a3b8' : '#78909c');
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * PI) / 2 + PI / 4);
        drawBox(ctx, 15.2, -3.0, 5.8, 6.0, 1.2, clampCol, OUTLINE, 1.5, false, '#ffffff');
        if (isC1L5) {
          drawDisk(ctx, 18.0, 0, 1.5, '#ff1744', null, 0, false);
        } else {
          drawRivet(ctx, 18.0, 0, 1.1, '#eceff1');
        }
        ctx.restore();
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
        drawHighlight(ctx, c => c.arc(0, 0, 19.0, 0, TAU), 'rgba(244, 114, 182, 0.22)');
      }

      const isC1L3 = mp.path === 1 && mp.level === 3;
      const isC1L4 = mp.path === 1 && mp.level === 4;
      const isC1L5 = mp.path === 1 && mp.level >= 5;
      const isC2L3 = mp.path === 2 && mp.level === 3;
      const isC2L4 = mp.path === 2 && mp.level === 4;
      const isC2L5 = mp.path === 2 && mp.level >= 5;
      const isC3L3 = mp.path === 3 && mp.level === 3;
      const isC3L4 = mp.path === 3 && mp.level === 4;
      const isC3L5 = mp.path === 3 && mp.level >= 5;

      // Od úrovně 4 třetí cesty je věž plně automatická BEZ OBSLUHY (žádný trpaslík)
      const unmanned = isC3L4 || isC3L5;

      const recoil = (isC1L4 || isC1L5) ? 0 : firing * -2.0;

      // 1. C2 Lvl 2+: Velká ozubená kola po bocích otočné lafety (Rychlé soukolí)
      if (u1 >= 2) {
        const gearCol = (isC1L5 || isC2L5 || isC3L5) ? '#ffd740' : '#ffb300';
        const gearY = isC3L5 ? 14.6 : ((isC1L5 || isC2L4 || isC2L5 || isC3L4) ? 12.6 : 10.6);
        drawGear(ctx, -1.5, -gearY, 5.4, 3.8, 8, gearCol, '#ffff8d', 1.4, 0.2);
        drawGear(ctx, -1.5, gearY, 5.4, 3.8, 8, gearCol, '#ffff8d', 1.4, 0.6);
      }

      // ======================================================================
      // BEZOBSLUŽNÉ VĚŽE 3. CESTY (C3 Lvl 4 Strážní čtyřče a C3 Lvl 5 Zakázané pásmo)
      // ======================================================================
      if (unmanned) {
        ctx.translate(recoil, 0);

        if (isC3L5) {
          // C3 Lvl 5: Zakázané pásmo — Šest zlatých hlavní, pancéřovaná věž (bez obsluhy)
          const bLen = u0 >= 1 ? 17.5 : 15.5;
          const bYs = [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5];

          // Šest zlatých hlavní vystupujících z pancéřové věže (+X)
          for (let i = 0; i < bYs.length; i++) {
            const by = bYs[i];
            drawBox(ctx, 6.0, by - 1.7, bLen, 3.4, 0.9, '#ffd740', OUTLINE, 1.5, i === 5, '#ffff8d');
            drawBox(ctx, 6.0 + bLen - 2.4, by - 1.9, 2.4, 3.8, 0.6, '#ff8f00', OUTLINE, 1.2, false, '#fff59d');
            if (u0 >= 1 && (i === 0 || i === 5)) {
              // Muška na krajních hlavních při u0 >= 1
              drawDisk(ctx, 6.0 + bLen - 1.2, by, 0.9, '#ffffff', OUTLINE, 0.7, false);
            }
          }

          // Modré jiskry na hlavních při vedlejší cestě u0 >= 2
          if (u0 >= 2) {
            drawLightningArc(ctx, 11, -9, 19, 0, 3, 1.8, '#00e5ff', 1.5, 91);
            drawLightningArc(ctx, 11, 9, 19, 0, 3, 1.8, '#00e5ff', 1.5, 92);
          }

          // Těžká pancéřovaná černozlatá věž uprostřed točny
          drawShape(ctx, c => polyPath(c, -1.5, 0, 14.2, 8, PI / 8), '#212121', OUTLINE, 2.3, true);
          drawBox(ctx, -11.5, -12.2, 18.5, 24.4, 4.0, '#263238', OUTLINE, 2.0, false, '#546e7a');
          // Zlaté pancéřové pláty a boční muniční bubny
          drawBox(ctx, -8.5, -14.2, 11.5, 4.2, 1.5, '#ffb300', OUTLINE, 1.6, false, '#ffff8d');
          drawBox(ctx, -8.5, 10.0, 11.5, 4.2, 1.5, '#ffb300', OUTLINE, 1.6, false, '#ffff8d');
          drawBox(ctx, -8.8, -8.8, 13.6, 17.6, 3.2, '#ffd740', OUTLINE, 1.7, false, '#ffff8d');
          drawBox(ctx, -6.5, -6.5, 9.0, 13.0, 2.2, '#1e293b', OUTLINE, 1.5, false, '#475569');

          // Mosazný dalekohled na pancéřové kupoli při u1 >= 1
          if (u1 >= 1) {
            drawBox(ctx, -4.0, -10.5, 9.5, 2.8, 0.9, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
            drawDisk(ctx, 5.6, -9.1, 1.4, '#00e5ff', OUTLINE, 0.9, false);
          }

          // Středová automatická senzorová věžička se svítícím rudým okem
          drawDisk(ctx, -1.8, 0, 5.2, '#212121', OUTLINE, 1.7, false, '#546e7a');
          drawBox(ctx, 0.2, -2.8, 3.2, 5.6, 1.0, '#ff1744', OUTLINE, 1.1, false, '#ffff8d');

          for (const [rx, ry] of [[-9.5, -9.8], [5.0, -9.8], [-9.5, 9.8], [5.0, 9.8]]) {
            drawRivet(ctx, rx, ry, 1.1, '#fff59d');
          }

        } else {
          // C3 Lvl 4: Strážní čtyřče — Čtyři hlavně na otočné věži (bez obsluhy)
          const bLen = u0 >= 1 ? 16.5 : 14.5;
          const bYs = [-8.4, -2.8, 2.8, 8.4];

          // Čtyři ocelové hlavně vystupující z věže (+X)
          for (let i = 0; i < bYs.length; i++) {
            const by = bYs[i];
            drawBox(ctx, 5.5, by - 1.9, bLen, 3.8, 0.9, '#94a3b8', OUTLINE, 1.6, i === 3, '#e2e8f0');
            drawBox(ctx, 5.5 + bLen - 2.4, by - 2.2, 2.4, 4.4, 0.6, '#475569', OUTLINE, 1.2, false, '#cbd5e1');
            if (u0 >= 1 && (i === 0 || i === 3)) {
              drawDisk(ctx, 5.5 + bLen - 1.2, by, 0.9, '#ffb300', OUTLINE, 0.8, false);
            }
          }

          if (u0 >= 2) {
            drawLightningArc(ctx, 10, -7, 17, 7, 4, 1.8, '#00e5ff', 1.5, 93);
          }

          // Osmiboká ocelová automatická věž uprostřed točny
          drawShape(ctx, c => polyPath(c, -1.5, 0, 12.6, 8, PI / 8), '#475569', OUTLINE, 2.1, true);
          drawDisk(ctx, -1.5, 0, 9.4, '#64748b', OUTLINE, 1.6, false, '#cbd5e1');

          // Zásobníkové bubny po bocích (zvýrazněné při u2 >= 2)
          drawBox(ctx, -7.5, -13.0, 9.5, 3.8, 1.2, '#334155', OUTLINE, 1.5, false, '#94a3b8');
          drawBox(ctx, -7.5, 9.2, 9.5, 3.8, 1.2, '#334155', OUTLINE, 1.5, false, '#94a3b8');

          if (u1 >= 1) {
            drawBox(ctx, -3.5, -9.8, 8.8, 2.6, 0.8, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
            drawDisk(ctx, 5.4, -8.5, 1.3, '#29b6f6', OUTLINE, 0.9, false);
          }

          // Automatické zaměřovací oko kupole + středový čep
          drawDisk(ctx, -1.5, 0, 4.8, '#1e293b', OUTLINE, 1.6, false, '#64748b');
          drawDisk(ctx, 1.2, 0, 2.1, '#ff1744', OUTLINE, 1.0, false, '#ff8a80');
          for (let i = 0; i < 4; i++) {
            const ra = (i * PI) / 2 + PI / 4;
            drawRivet(ctx, -1.5 + Math.cos(ra) * 7.2, Math.sin(ra) * 7.2, 1.1, '#e2e8f0');
          }
        }

        // Olejnička u zadního mazacího čepu automatické věže
        drawOilCan(ctx, -12.6, 9.5, -0.75);

        ctx.restore();
        return;
      }

      // ======================================================================
      // VARIANTY S TRPASLIČÍ OBSLUHOU V HELMĚ ZA STROJEM
      // (Základ + C1 L1–5 + C2 L1–5 + C3 L1–3)
      // ======================================================================

      // A. Trpaslík v helmě stojící za strojem (-X)
      const dx = (isC1L5 || isC2L5) ? -12.6 : -11.4;
      const armorCol = isC1L5 || isC2L5 ? '#ffb300' : (isC2L4 ? '#b71c1c' : (isC1L4 ? '#6a1b9a' : '#475569'));
      const helmCol = isC1L5 || isC2L5 ? '#ffd740' : (isC2L4 ? '#c62828' : (isC3L3 ? '#37474f' : '#90a4ae'));
      const helmHi = isC1L5 || isC2L5 ? '#ffff8d' : (isC2L4 ? '#ff8a80' : '#eceff1');

      // Ramena a ruce trpaslíka svírající zadní rukojeti šípometu
      drawShape(ctx, c => c.ellipse(dx + 1.0, 0, 5.2, 8.2, 0, 0, TAU), armorCol, OUTLINE, 1.9, true);
      drawDisk(ctx, dx + 5.4, -5.8, 2.4, '#5d4037', OUTLINE, 1.3, false, '#8d6e63');
      drawDisk(ctx, dx + 5.4, 5.8, 2.4, '#5d4037', OUTLINE, 1.3, false, '#8d6e63');

      // Zrzavý / hnědý plnovous trpaslíka vykukující po stranách pod přilbou
      for (const sd of [-1, 1]) {
        drawShape(ctx, c => {
          c.moveTo(dx + 1.5, sd * 2.5);
          c.quadraticCurveTo(dx + 6.5, sd * 6.5, dx + 2.5, sd * 7.5);
          c.quadraticCurveTo(dx - 1.5, sd * 6.2, dx + 0.5, sd * 2.5);
          c.closePath();
        }, isC1L5 ? '#fff8e1' : '#d84315', OUTLINE, 1.3, false);
      }

      // Kovaná trpasličí přilba s hřebenem a nýty
      drawDisk(ctx, dx, 0, 5.6, helmCol, OUTLINE, 1.8, true, helmHi);
      drawBox(ctx, dx - 4.2, -1.3, 8.6, 2.6, 0.9, (isC1L5 || isC2L5) ? '#ff8f00' : '#ffb300', OUTLINE, 1.2, false, '#fff59d');

      ctx.translate(recoil, 0);

      // Zadní rukojeti lafety před trpaslíkem
      drawBox(ctx, -7.8, -6.5, 4.0, 2.2, 0.8, '#37474f', OUTLINE, 1.3, false);
      drawBox(ctx, -7.8, 4.3, 4.0, 2.2, 0.8, '#37474f', OUTLINE, 1.3, false);

      // B. Samotná zbraň na otočné točně podle hlavní cesty
      if (isC1L5) {
        // C1 Lvl 5: Paprsek zániku — Obří zlaté dělo s rudým krystalem
        // Masivní zlaté bočnice a kondenzátory děla
        drawBox(ctx, -5.5, -10.6, 21.0, 21.2, 4.0, '#ffb300', OUTLINE, 2.1, true, '#fff59d');
        drawBox(ctx, -3.5, -7.8, 17.5, 15.6, 2.5, '#263238', OUTLINE, 1.6, false, '#546e7a');

        // Dvě obří zlaté fokusovací čelisti vpředu (+X)
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => {
            c.moveTo(8.5, sd * 9.8);
            c.lineTo(24.5, sd * 6.8);
            c.lineTo(22.5, sd * 3.4);
            c.lineTo(8.5, sd * 4.5);
            c.closePath();
          }, '#ffd740', OUTLINE, 1.9, false);
          drawHighlight(ctx, c => {
            c.moveTo(9.5, sd * 8.4);
            c.lineTo(23.0, sd * 6.0);
            c.lineTo(9.5, sd * 5.5);
            c.closePath();
          }, '#ffff8d');
        }

        // Obří rudý krystal zániku uprostřed zlatého děla
        drawHighlight(ctx, c => c.ellipse(15.0, 0, 11.0, 6.8, 0, 0, TAU), 'rgba(255, 23, 68, 0.34)');
        drawShape(ctx, c => {
          c.moveTo(2.5, 0);
          c.lineTo(8.0, -4.6);
          c.lineTo(19.5, -3.8);
          c.lineTo(25.2, 0);
          c.lineTo(19.5, 3.8);
          c.lineTo(8.0, 4.6);
          c.closePath();
        }, '#d50000', OUTLINE, 1.9, false);
        drawHighlight(ctx, c => {
          c.moveTo(6.0, -0.4);
          c.lineTo(9.0, -3.0);
          c.lineTo(19.0, -2.4);
          c.lineTo(23.4, 0);
          c.closePath();
        }, '#ff8a80');
        drawHighlight(ctx, c => c.ellipse(15.5, -0.6, 5.5, 1.3, 0, 0, TAU), '#ffffff');

      } else if (isC1L4) {
        // C1 Lvl 4: Plazmový proud — Fialový krystalový proud, chladicí trubky
        // Měděno-modré žebrované chladicí trubky po obou bocích komory
        for (const sd of [-1, 1]) {
          ctx.strokeStyle = OUTLINE;
          ctx.lineWidth = 5.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-2.5, sd * 7.8);
          ctx.quadraticCurveTo(6.5, sd * 12.6, 14.5, sd * 6.5);
          ctx.stroke();

          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.8;
          ctx.stroke();

          // Měděné chladicí prstence na trubkách
          for (const rx of [2.5, 6.5, 10.5]) {
            drawBox(ctx, rx, sd * 9.6 - 1.8, 2.0, 3.6, 0.5, '#d84315', OUTLINE, 1.0, false);
          }
        }

        // Ocelová komora plazmového projektoru
        drawBox(ctx, -5.0, -7.2, 16.5, 14.4, 3.0, '#334155', OUTLINE, 2.0, true, '#64748b');

        // Fialový krystalový emitor a zářící plazmový proud (+X)
        drawHighlight(ctx, c => c.ellipse(16.5, 0, 9.5, 6.0, 0, 0, TAU), 'rgba(213, 0, 249, 0.32)');
        drawShape(ctx, c => {
          c.moveTo(6.0, -4.4);
          c.lineTo(17.5, -3.6);
          c.lineTo(23.5, 0);
          c.lineTo(17.5, 3.6);
          c.lineTo(6.0, 4.4);
          c.closePath();
        }, '#aa00ff', OUTLINE, 1.8, false);
        drawHighlight(ctx, c => {
          c.moveTo(7.5, -2.6);
          c.lineTo(17.2, -2.0);
          c.lineTo(21.8, 0);
          c.lineTo(7.5, 0);
          c.closePath();
        }, '#f3e5f5');
        drawStar(ctx, 21.5, 0, 4.5, 1.6, 4, '#ffffff', '#d500f9', 1.0);

      } else if (isC1L3) {
        // C1 Lvl 3: Paprskomet — Modrý broušený krystal místo hlavně
        drawBox(ctx, -5.0, -6.6, 13.0, 13.2, 2.5, '#475569', OUTLINE, 1.9, true, '#94a3b8');
        // Mosazné svorky držící krystal
        for (const sd of [-1, 1]) {
          drawBox(ctx, 5.5, sd * 4.6 - 1.4, 8.5, 2.8, 0.8, '#ffb300', OUTLINE, 1.4, false, '#fff59d');
        }
        // Velký broušený azurový krystal místo hlavně (+X)
        drawHighlight(ctx, c => c.ellipse(14.5, 0, 8.5, 5.2, 0, 0, TAU), 'rgba(0, 229, 255, 0.30)');
        drawShape(ctx, c => {
          c.moveTo(4.5, 0);
          c.lineTo(8.5, -4.0);
          c.lineTo(17.2, -3.4);
          c.lineTo(22.2, 0);
          c.lineTo(17.2, 3.4);
          c.lineTo(8.5, 4.0);
          c.closePath();
        }, '#00b0ff', OUTLINE, 1.8, false);
        drawHighlight(ctx, c => {
          c.moveTo(7.2, -0.3);
          c.lineTo(9.2, -2.6);
          c.lineTo(16.8, -2.0);
          c.lineTo(20.6, 0);
          c.closePath();
        }, '#e0f7fa');

      } else if (isC2L5) {
        // C2 Lvl 5: Ničitel králů — Dvě obří rakety se zlatou hlavicí na bočních kolejnicích
        drawBox(ctx, -5.5, -8.0, 14.5, 16.0, 2.8, '#263238', OUTLINE, 2.0, true, '#546e7a');
        drawBox(ctx, -2.5, -5.2, 8.5, 10.4, 1.6, '#ffb300', OUTLINE, 1.5, false, '#fff59d');

        // Dvě obří rakety po stranách lafety (y = -8.4 a +8.4) se zlatou hlavicí
        for (const ry of [-8.4, 8.4]) {
          // Zadní křidélka a tmavý trup obří rakety
          drawBox(ctx, -6.5, ry - 3.6, 20.5, 7.2, 1.5, '#37474f', OUTLINE, 1.8, true, '#78909c');
          drawBox(ctx, 1.5, ry - 3.5, 3.2, 7.0, 0.5, '#b71c1c', OUTLINE, 1.1, false);
          drawBox(ctx, 10.2, ry - 3.7, 2.6, 7.4, 0.5, '#ffb300', OUTLINE, 1.2, false);
          // Velká leštěná zlatá hlavice (+X)
          drawShape(ctx, c => {
            c.moveTo(12.6, ry - 3.7);
            c.quadraticCurveTo(19.5, ry - 3.1, 23.8, ry);
            c.quadraticCurveTo(19.5, ry + 3.1, 12.6, ry + 3.7);
            c.closePath();
          }, '#ffd740', OUTLINE, 1.8, false);
          drawHighlight(ctx, c => {
            c.moveTo(13.2, ry - 2.6);
            c.lineTo(22.2, ry - 0.2);
            c.lineTo(13.2, ry - 0.4);
            c.closePath();
          }, '#ffff8d');
        }

      } else if (isC2L4) {
        // C2 Lvl 4: Raketová bouře — Šest raketových trubek, rudé nátěry
        const tLen = u0 >= 1 ? 18.5 : 16.5;
        drawBox(ctx, -5.0, -10.8, 12.5, 21.6, 2.5, '#7f1d1d', OUTLINE, 2.0, true, '#ef5350');

        // Šest rudě natřených raketových trubek (6 viditelných hlavní se špičkami raket)
        const tubeYs = [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5];
        for (let i = 0; i < tubeYs.length; i++) {
          const ty = tubeYs[i];
          drawBox(ctx, 0.5, ty - 1.7, tLen, 3.4, 0.8, '#b71c1c', OUTLINE, 1.4, false, '#ff8a80');
          // Špička připravené rakety v ústí trubky
          drawShape(ctx, c => {
            c.moveTo(0.5 + tLen - 0.5, ty - 1.4);
            c.lineTo(0.5 + tLen + 3.2, ty);
            c.lineTo(0.5 + tLen - 0.5, ty + 1.4);
            c.closePath();
          }, '#ffd740', OUTLINE, 1.1, false);
        }
        // Ocelový stahovací pás přes všech 6 trubek
        drawBox(ctx, 7.5, -11.2, 2.8, 22.4, 0.8, '#37474f', OUTLINE, 1.4, false, '#90a4ae');

      } else if (isC2L3) {
        // C2 Lvl 3: Ohnivé rakety — Tři raketové trubky
        const tLen = u0 >= 1 ? 18.0 : 16.0;
        drawBox(ctx, -5.0, -7.8, 12.0, 15.6, 2.4, '#475569', OUTLINE, 1.9, true, '#94a3b8');

        for (const ty of [-5.4, 0, 5.4]) {
          drawBox(ctx, 1.0, ty - 2.3, tLen, 4.6, 1.0, '#607d8b', OUTLINE, 1.6, false, '#cfd8dc');
          drawBox(ctx, 1.0 + tLen - 2.2, ty - 2.5, 2.2, 5.0, 0.6, '#ffb300', OUTLINE, 1.2, false);
          // Rudá hlavice rakety vykukující z trubky
          drawShape(ctx, c => {
            c.moveTo(1.0 + tLen, ty - 1.8);
            c.lineTo(1.0 + tLen + 4.0, ty);
            c.lineTo(1.0 + tLen, ty + 1.8);
            c.closePath();
          }, '#e53935', OUTLINE, 1.3, false);
        }

      } else if (isC3L3) {
        // C3 Lvl 3: Broková hlaveň — Krátká široká hlaveň
        drawBox(ctx, -5.0, -7.0, 12.5, 14.0, 2.5, '#4e342e', OUTLINE, 1.9, true, '#8d6e63');
        // Krátká masivní široká broková hlaveň s rozšířeným ústím (+X)
        const bEnd = u0 >= 1 ? 20.5 : 18.0;
        drawShape(ctx, c => {
          c.moveTo(3.5, -4.6);
          c.lineTo(bEnd, -6.8);
          c.lineTo(bEnd, 6.8);
          c.lineTo(3.5, 4.6);
          c.closePath();
        }, '#546e7a', OUTLINE, 2.0, true);
        drawHighlight(ctx, c => {
          c.moveTo(4.5, -3.5);
          c.lineTo(bEnd - 1.0, -5.4);
          c.lineTo(bEnd - 1.0, -0.8);
          c.lineTo(4.5, -0.8);
          c.closePath();
        }, '#b0bec5');
        // Tmavé široké ústí brokové hlavně a mosazná obruč
        drawBox(ctx, 8.0, -5.4, 2.6, 10.8, 0.7, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
        drawShape(ctx, c => c.ellipse(bEnd - 0.8, 0, 1.8, 5.0, 0, 0, TAU), '#111827', OUTLINE, 1.2, false);
        if (u0 >= 1) {
          drawDisk(ctx, bEnd - 1.5, 0, 1.3, '#ffb300', OUTLINE, 0.9, false);
        }

      } else {
        // Základní rychlopalná otočná balista / šípomet (+ C1 L1–2, C2 L1–2, C3 L1–2)
        // Příčná lučiště rychlopalné balisty po stranách
        drawShape(ctx, c => {
          c.moveTo(3.5, -12.8);
          c.quadraticCurveTo(8.2, 0, 3.5, 12.8);
          c.lineTo(1.2, 11.2);
          c.quadraticCurveTo(5.2, 0, 1.2, -11.2);
          c.closePath();
        }, '#6d4c41', OUTLINE, 1.7, true);
        // Ocelové tětivy lučiště
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(3.2, -11.8); ctx.lineTo(-1.5, 0); ctx.lineTo(3.2, 11.8);
        ctx.stroke();

        // Dřevěno-ocelové tělo otočné lafety
        drawBox(ctx, -5.2, -5.8, 13.0, 11.6, 2.2, '#475569', OUTLINE, 1.9, true, '#94a3b8');

        // Hlaveň šípometu (při C1 Lvl 1+ Přesná hlaveň: delší hlaveň s muškou)
        const barrelLen = u0 >= 1 ? 18.2 : 14.2;
        drawBox(ctx, 4.0, -3.2, barrelLen, 6.4, 1.3, '#64748b', OUTLINE, 1.8, true, '#cbd5e1');
        // Vodící drážka šipek uprostřed hlavně
        drawBox(ctx, 5.2, -1.0, barrelLen - 2.4, 2.0, 0.5, '#1e293b', null, 0, false);

        if (u0 >= 1) {
          // Mosazná objímka ústí a výrazná muška vpředu na hlavni (Přesná hlaveň)
          const mx = 4.0 + barrelLen;
          drawBox(ctx, mx - 2.6, -3.6, 2.6, 7.2, 0.7, '#ffb300', OUTLINE, 1.3, false, '#fff59d');
          drawDisk(ctx, mx - 1.3, 0, 1.5, '#ffeb3b', OUTLINE, 1.0, false, '#ffffff');
        }
      }

      // C. Doplňky vedlejších cest na zbrani (platí pro základ i kombinace s hlavními cestami)
      // C3 Lvl 2+: Těžší šipky v otevřeném zásobníku nahoře (pokud nejde o čistý krystal/raketomet L5)
      if (u2 >= 2 && !isC1L4 && !isC1L5 && !isC2L5) {
        drawBox(ctx, -2.5, -5.0, 7.2, 4.6, 1.0, '#1e293b', OUTLINE, 1.4, false);
        for (const ax of [-1.0, 1.0, 3.0]) {
          drawBox(ctx, ax, -4.4, 1.3, 3.4, 0.4, '#e2e8f0', OUTLINE, 0.8, false);
        }
      }

      // C2 Lvl 1+: Mosazný dalekohled na boku zbraně (Sokolí zaměřovač)
      if (u1 >= 1) {
        const scY = (isC2L4 || isC2L5 || isC1L5) ? -11.6 : -8.2;
        drawBox(ctx, -1.0, scY, 10.2, 2.8, 0.9, '#ffb300', OUTLINE, 1.4, false, '#fff59d');
        drawDisk(ctx, 9.4, scY + 1.4, 1.5, '#29b6f6', OUTLINE, 1.0, false, '#e1f5fe');
      }

      // C1 Lvl 2+: Modré jiskry na hlavni (Jiskřivý náboj)
      if (u0 >= 2 && !isC1L4 && !isC1L5) {
        drawLightningArc(ctx, 6.5, -4.2, 16.5, 3.8, 4, 2.0, '#00e5ff', 1.6, 81);
        drawLightningArc(ctx, 9.0, 4.0, 18.5, -3.5, 3, 1.8, '#80d8ff', 1.4, 82);
      }

      // C3 Lvl 1+: Mosazná olejnička u čepu točny (Mazaný čep, vykreslena navrchu vedle čepu)
      if (u2 >= 1) {
        const oilY = (isC1L4 || isC1L5 || isC2L4 || isC2L5) ? 11.8 : 8.6;
        drawOilCan(ctx, -3.2, oilY, -1.15);
      }

      // Středový otočný čep stroje
      drawDisk(ctx, 0, 0, 2.3, (isC1L5 || isC2L5) ? '#ffd740' : '#cfd8dc', OUTLINE, 1.2, false, '#ffffff');

      ctx.restore();
    }
  };

})();
