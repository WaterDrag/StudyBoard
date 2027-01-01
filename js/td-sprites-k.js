(function () {
  'use strict';

  const TDS = window.TDS || (window.TDS = {});

  const OUTLINE = '#111111';
  const LINE_WIDTH = 2;
  const SHADOW_COL = 'rgba(10, 15, 8, 0.28)';
  const PI = Math.PI;
  const TAU = PI * 2;

  // ============================================================================
  // LOKÁLNÍ POMOCNÉ FUNKCE (Náhoda, Tvary, Stíny, Odlesky, Materiály)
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
    let result = ((m_z << 16) + (m_w & 65535)) >>> 0;
    return result / 4294967296;
  }

  /**
   * Vlastní zaoblený obdélník (náhrada za ctx.roundRect)
   */
  function roundRect(ctx, x, y, w, h, r) {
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
    drawShape(ctx, c => roundRect(c, x, y, w, h, r), fill, stroke, lw, hasShadow);
    if (hiFill) {
      drawHighlight(ctx, c => roundRect(c, x + 1.5, y + 1.5, Math.max(1, w - 3), Math.max(1, h * 0.38), r * 0.6), hiFill);
    }
  }

  // ============================================================================
  // DOPLŇKOVÉ LOKÁLNÍ FUNKCE PRO HRDINY A EFEKTY
  // ============================================================================

  /**
   * Nakreslí kovový nýt s drobným bílým odleskem
   */
  function drawRivet(ctx, x, y, r, col) {
    ctx.save();
    const rad = r || 1.15;
    drawDisk(ctx, x, y, rad, col || '#cfd8dc', OUTLINE, 0.95, false);
    drawHighlight(ctx, c => c.arc(x - rad * 0.28, y - rad * 0.28, rad * 0.42, 0, TAU), '#ffffff');
    ctx.restore();
  }

  /**
   * Nakreslí broušený šestiúhelníkový drahokam s odleskem
   */
  function drawGem(ctx, x, y, r, baseCol, hiCol, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    drawShape(ctx, c => {
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    }, baseCol, OUTLINE, 1.25, false);
    drawHighlight(ctx, c => c.arc(-r * 0.22, -r * 0.22, r * 0.44, 0, TAU), hiCol || '#ffffff');
    ctx.restore();
  }

  /**
   * Nakreslí ostrou hvězdici (pro záblesky, šampiónské aury a koruny)
   */
  function drawStar(ctx, x, y, rOuter, rInner, points, fill, stroke, lw, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    drawShape(ctx, c => {
      for (let i = 0; i < points * 2; i++) {
        const a = (i * PI) / points;
        const rad = i % 2 === 0 ? rOuter : rInner;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
    }, fill, stroke === undefined ? OUTLINE : stroke, lw === undefined ? 1.2 : lw, false);
    ctx.restore();
  }

  /**
   * Nakreslí stylizované pírko s odleskem a barevnou špičkou (čapky, ramena z per)
   */
  function drawFeather(ctx, x, y, len, halfW, rot, col, hiCol, tipCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    drawShape(ctx, c => {
      c.moveTo(0, 0);
      c.quadraticCurveTo(len * 0.46, -halfW, len, 0);
      c.quadraticCurveTo(len * 0.46, halfW, 0, 0);
      c.closePath();
    }, col, OUTLINE, 1.25, false);

    drawHighlight(ctx, c => {
      c.moveTo(len * 0.14, -0.2);
      c.quadraticCurveTo(len * 0.48, -halfW * 0.72, len * 0.86, -0.2);
      c.lineTo(len * 0.18, 0.1);
      c.closePath();
    }, hiCol);

    if (tipCol) {
      drawShape(ctx, c => {
        c.moveTo(len * 0.62, -halfW * 0.56);
        c.quadraticCurveTo(len * 0.84, -halfW * 0.34, len, 0);
        c.quadraticCurveTo(len * 0.84, halfW * 0.34, len * 0.62, halfW * 0.56);
        c.closePath();
      }, tipCol, OUTLINE, 0.9, false);
    }

    // Středový stvol pera
    ctx.strokeStyle = 'rgba(17, 17, 17, 0.42)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(0.8, 0);
    ctx.lineTo(len * 0.85, 0);
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Nakreslí zlatou šampiónskou auru pro hrdiny na úrovni 20
   */
  function drawChampionAura(ctx, r, rays) {
    ctx.save();
    drawDisk(ctx, 0, 0, r, 'rgba(255, 215, 64, 0.24)', '#ffd740', 1.5, false);
    const count = rays || 8;
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count;
      drawShape(ctx, c => {
        c.moveTo(Math.cos(a - 0.11) * (r * 0.82), Math.sin(a - 0.11) * (r * 0.82));
        c.lineTo(Math.cos(a) * (r * 1.12), Math.sin(a) * (r * 1.12));
        c.lineTo(Math.cos(a + 0.11) * (r * 0.82), Math.sin(a + 0.11) * (r * 0.82));
        c.closePath();
      }, 'rgba(255, 235, 59, 0.52)', null, 0, false);
    }
    ctx.restore();
  }

  /**
   * Nakreslí šermířský meč mířící doprava (+X) z bodu (0, 0) u jílce
   */
  function drawHeroSword(ctx, len, isGold, blueGlow, casting) {
    ctx.save();

    // Modrá nebo zlatomodrá aura kolem čepele na Lvl 15+
    if (blueGlow || isGold) {
      const auraCol = isGold ? 'rgba(255, 215, 64, 0.34)' : 'rgba(56, 189, 248, 0.38)';
      drawHighlight(ctx, c => {
        c.moveTo(1.5, -4.4);
        c.lineTo(len + 3.0, 0);
        c.lineTo(1.5, 4.4);
        c.closePath();
      }, auraCol);
      if (blueGlow && isGold) {
        drawHighlight(ctx, c => {
          c.moveTo(2.5, -3.2);
          c.lineTo(len + 2.0, 0);
          c.lineTo(2.5, 3.2);
          c.closePath();
        }, 'rgba(56, 189, 248, 0.28)');
      }
    }

    // Jílec a hlavice meče vzadu (-X)
    drawBox(ctx, -5.2, -1.25, 5.6, 2.5, 0.8, isGold ? '#7f1d1d' : '#4e342e', OUTLINE, 1.25, false);
    drawDisk(ctx, -5.4, 0, 1.8, isGold ? '#ffd740' : '#b0bec5', OUTLINE, 1.15, false, '#ffffff');

    // Čepel meče s fazetou
    const bladeCol = isGold ? '#f59e0b' : (blueGlow ? '#38bdf8' : '#cbd5e1');
    const bladeHi = isGold ? '#fff59d' : (blueGlow ? '#e0f2fe' : '#ffffff');
    drawShape(ctx, c => {
      c.moveTo(1.5, -2.25);
      c.lineTo(len - 4.2, -1.9);
      c.lineTo(len, 0);
      c.lineTo(len - 4.2, 1.9);
      c.lineTo(1.5, 2.25);
      c.closePath();
    }, bladeCol, OUTLINE, 1.5, true, 1.6, 2.0);

    // Horní světelná hrana čepele (světlo shora zleva)
    drawHighlight(ctx, c => {
      c.moveTo(2.2, -1.55);
      c.lineTo(len - 4.0, -1.35);
      c.lineTo(len - 1.2, -0.1);
      c.lineTo(2.2, -0.1);
      c.closePath();
    }, bladeHi);

    // Středová zářivá rýha / runa čepele
    if (blueGlow || isGold) {
      ctx.strokeStyle = blueGlow && !isGold ? '#ffffff' : (isGold ? '#38bdf8' : '#ffffff');
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(3.2, 0);
      ctx.lineTo(len - 4.5, 0);
      ctx.stroke();
    }

    // Křížová záštita
    const guardCol = isGold ? '#ffd740' : (blueGlow ? '#fbbf24' : '#78909c');
    drawBox(ctx, -0.4, -4.6, 2.6, 9.2, 1.0, guardCol, OUTLINE, 1.35, false, '#ffffff');
    if (isGold || blueGlow) {
      drawGem(ctx, 0.9, 0, 1.35, isGold ? '#dc2626' : '#0284c7', '#ffffff', 0);
    }

    // Jiskřička u špičky při schopnosti (casting)
    if (casting) {
      drawStar(ctx, len - 1.0, 0, 3.8, 1.3, 4, isGold ? '#fff59d' : '#bae6fd', OUTLINE, 0.85, 0.3);
    }

    ctx.restore();
  }

  /**
   * Nakreslí masivní ruku a pěst obra Matouše (běžná, s náramkem, ocelová s hroty, zlatá)
   */
  function drawOgreFist(ctx, x, y, ySign, cfg) {
    ctx.save();
    ctx.translate(x, y);
    const { hasBracer, hasSpikedGauntlet, isGoldBracer, isGoldFist, casting } = cfg;

    // Aura kolem zlatých pěstí (Lvl 20) nebo rázová záře při schopnosti
    if (isGoldFist) {
      drawHighlight(ctx, c => c.arc(2.5, 0, 10.5, 0, TAU), 'rgba(255, 215, 64, 0.34)');
    } else if (casting) {
      drawHighlight(ctx, c => c.arc(3.0, 0, 9.2, 0, TAU), 'rgba(254, 240, 138, 0.30)');
    }

    // Kovový nebo zlatý náramek na zápěstí (Lvl 5+ kovový, Lvl 15+ zlatý)
    if (hasBracer) {
      const brCol = isGoldBracer ? '#f59e0b' : '#607d8b';
      const brHi = isGoldBracer ? '#fff59d' : '#cfd8dc';
      drawBox(ctx, -7.8, -5.2, 5.2, 10.4, 1.8, brCol, OUTLINE, 1.7, true, brHi);
      drawRivet(ctx, -5.2, -2.8, 1.05, isGoldBracer ? '#ffffff' : '#eceff1');
      drawRivet(ctx, -5.2, 2.8, 1.05, isGoldBracer ? '#ffffff' : '#eceff1');
      if (isGoldBracer) {
        drawGem(ctx, -5.2, 0, 1.65, '#16a34a', '#bbf7d0', 0);
      }
    }

    // Obrovská pěst obra (tělová na L1–9, ocelová na L10–19, zlatá na L20)
    const fistCol = isGoldFist ? '#f59e0b' : (hasSpikedGauntlet ? '#546e7a' : '#e6a87c');
    const fistHi = isGoldFist ? '#fff59d' : (hasSpikedGauntlet ? '#b0bec5' : '#ffd8b8');
    const knuckleCol = isGoldFist ? '#ffd740' : (hasSpikedGauntlet ? '#78909c' : '#d49163');

    // Základní masivní tvar pěsti
    drawBox(ctx, -3.5, -6.4, 12.2, 12.8, 4.4, fistCol, OUTLINE, 2.1, true, fistHi);

    // Palec sevřený na vnitřní straně pěsti
    const thumbY = -ySign * 4.6;
    drawBox(ctx, -0.5, thumbY - 2.3, 6.2, 4.6, 2.0, fistCol, OUTLINE, 1.6, false, fistHi);

    // Čtyři výrazné klouby prstů na přední hraně pěsti (+X)
    for (const ky of [-4.1, -1.4, 1.4, 4.1]) {
      drawDisk(ctx, 7.6, ky, 1.85, knuckleCol, OUTLINE, 1.25, false, isGoldFist ? '#ffffff' : fistHi);
    }

    // Kovové nebo zlaté hroty na kloubech pěsti (Lvl 10+)
    if (hasSpikedGauntlet) {
      const spCol = isGoldFist ? '#fff59d' : '#cfd8dc';
      for (const ky of [-3.6, 0, 3.6]) {
        drawShape(ctx, c => {
          c.moveTo(8.2, ky - 1.6);
          c.lineTo(13.2, ky);
          c.lineTo(8.2, ky + 1.6);
          c.closePath();
        }, spCol, OUTLINE, 1.35, false);
        drawHighlight(ctx, c => {
          c.moveTo(8.6, ky - 0.9);
          c.lineTo(11.9, ky);
          c.lineTo(8.6, ky + 0.1);
          c.closePath();
        }, '#ffffff');
      }
      // Zlatý středový plát hřbetu rukavice na Lvl 20
      if (isGoldFist) {
        drawBox(ctx, -1.2, -3.6, 6.2, 7.2, 1.6, '#ffd740', OUTLINE, 1.3, false, '#ffffff');
        drawGem(ctx, 1.9, 0, 1.8, '#dc2626', '#ffffff', 0);
      } else {
        drawRivet(ctx, 1.6, -2.5, 1.0, '#ffffff');
        drawRivet(ctx, 1.6, 2.5, 1.0, '#ffffff');
      }
    }

    ctx.restore();
  }

  /**
   * Detailní kresba dravého ptáka shora (sokol i velký orel) s animovaným máváním
   */
  function drawRaptor(ctx, ang, ts, phase, scale, opts) {
    ctx.save();
    const o = opts || {};
    const speed = o.isEagle ? 165 : 98;
    const flap = 0.80 + Math.sin(ts / speed + (phase || 0)) * 0.23;

    // 1. Měkký vržený stín ptáka na zemi vpravo dole (před natočením do směru letu)
    ctx.save();
    ctx.translate(9 * scale, 18 * scale);
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(10, 15, 8, 0.20)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5 * scale, 14.0 * scale * flap, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // 2. Natočení a měřítko samotného dravce
    ctx.rotate(ang);
    ctx.scale(scale, scale);

    // 3. Zlatá záře pro zapnutého zlatého orla (s.on)
    if (o.glow) {
      drawHighlight(ctx, c => c.ellipse(0, 0, 19.5, 22.5 * flap, 0, 0, TAU), 'rgba(255, 215, 64, 0.26)');
      drawHighlight(ctx, c => c.ellipse(2.0, 0, 12.5, 14.5 * flap, 0, 0, TAU), 'rgba(255, 245, 157, 0.28)');
    }

    const lwMain = Math.max(0.85, 1.55 / scale + 0.32);
    const lwFine = Math.max(0.65, 1.05 / scale + 0.20);

    // 4. Roztažený vějíř ocasních per vzadu (-X)
    drawShape(ctx, c => {
      c.moveTo(-4.8, -2.5);
      c.lineTo(-14.6, -5.8);
      c.lineTo(-13.2, -2.6);
      c.lineTo(-15.5, 0);
      c.lineTo(-13.2, 2.6);
      c.lineTo(-14.6, 5.8);
      c.lineTo(-4.8, 2.5);
      c.closePath();
    }, o.tailCol, OUTLINE, lwMain, false);

    // Tmavý pruh přes ocasní pera a odlesk horní poloviny ocasu
    drawHighlight(ctx, c => {
      c.moveTo(-6.2, -1.8);
      c.lineTo(-13.2, -4.4);
      c.lineTo(-12.2, -0.4);
      c.lineTo(-6.2, -0.2);
      c.closePath();
    }, o.tailHi);

    ctx.strokeStyle = o.bandCol;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11.4, -4.1);
    ctx.lineTo(-11.8, 4.1);
    ctx.stroke();

    // 5. Obě roztažená křídla s vrstveným peřím a prstovitými letkami
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(1, side * flap);

      // Hlavní obrys křídla se zářezy jednotlivých letek na konci (max y = 20 -> rozpětí 40*scale)
      drawShape(ctx, c => {
        c.moveTo(5.6, 2.2);
        c.quadraticCurveTo(8.2, 10.5, 4.2, 18.6);
        c.lineTo(1.2, 20.0);
        c.lineTo(0.2, 16.4);
        c.lineTo(-2.4, 19.2);
        c.lineTo(-3.6, 15.6);
        c.lineTo(-6.2, 17.4);
        c.lineTo(-6.4, 13.4);
        c.lineTo(-9.2, 13.8);
        c.quadraticCurveTo(-7.6, 7.6, -6.2, 2.2);
        c.closePath();
      }, o.wingCol, OUTLINE, lwMain, false);

      // Tmavší špičky krajních letek pro realistickou kresbu peří
      drawHighlight(ctx, c => {
        c.moveTo(4.0, 14.2);
        c.lineTo(4.2, 18.2);
        c.lineTo(1.3, 19.4);
        c.lineTo(0.2, 16.0);
        c.lineTo(-2.3, 18.6);
        c.lineTo(-3.5, 15.2);
        c.lineTo(-5.8, 16.8);
        c.lineTo(-5.8, 13.0);
        c.closePath();
      }, o.tipCol);

      // Horní krovky křídla (světlejší vrstva peří podél náběžné hrany)
      drawShape(ctx, c => {
        c.moveTo(5.0, 2.4);
        c.quadraticCurveTo(6.8, 8.8, 3.2, 14.4);
        c.quadraticCurveTo(-1.0, 11.8, -5.2, 9.6);
        c.quadraticCurveTo(-4.8, 5.5, -4.6, 2.4);
        c.closePath();
      }, o.covertCol, OUTLINE, lwFine, false);

      // Světelný odlesk na rameni křídla
      drawHighlight(ctx, c => {
        c.moveTo(4.4, 3.0);
        c.quadraticCurveTo(5.4, 7.6, 2.4, 12.0);
        c.quadraticCurveTo(0.5, 8.2, 1.2, 3.2);
        c.closePath();
      }, o.wingHi);

      // Jemné čárky oddělující letky
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.36)';
      ctx.lineWidth = lwFine * 0.75;
      ctx.beginPath();
      ctx.moveTo(1.8, 11.8); ctx.lineTo(0.4, 16.0);
      ctx.moveTo(-1.2, 10.6); ctx.lineTo(-3.2, 15.0);
      ctx.moveTo(-4.0, 9.4); ctx.lineTo(-6.0, 13.0);
      ctx.stroke();

      ctx.restore();
    }

    // 6. Tělo a hřbet dravce
    drawShape(ctx, c => c.ellipse(0.2, 0, 8.8, 4.1, 0, 0, TAU), o.bodyCol, OUTLINE, lwMain, false);
    drawHighlight(ctx, c => c.ellipse(-0.4, -1.2, 5.8, 1.8, -0.08, 0, TAU), o.bodyHi);

    // 7. Zahnutý dravčí zobák a hlava s očkama
    drawShape(ctx, c => {
      c.moveTo(9.2, -1.9);
      c.quadraticCurveTo(12.2, -1.4, 14.0, 0);
      c.quadraticCurveTo(12.2, 1.4, 9.2, 1.9);
      c.closePath();
    }, o.beakCol, OUTLINE, lwFine, false);
    drawHighlight(ctx, c => {
      c.moveTo(9.8, -1.1);
      c.lineTo(12.8, -0.1);
      c.lineTo(9.8, 0.1);
      c.closePath();
    }, '#fffde7');

    drawDisk(ctx, 7.6, 0, 3.3, o.headCol, OUTLINE, lwMain, false, o.headHi);

    // Bystrá očka dravce po stranách hlavy
    drawDisk(ctx, 8.8, -1.65, 0.72, '#111111', null, 0, false);
    drawDisk(ctx, 8.8, 1.65, 0.72, '#111111', null, 0, false);
    drawHighlight(ctx, c => c.arc(8.6, -1.8, 0.28, 0, TAU), '#ffffff');
    drawHighlight(ctx, c => c.arc(8.6, 1.5, 0.28, 0, TAU), '#ffffff');

    // 8. Královská zlatá koruna na hlavě zlatého orla (s.on)
    if (o.crown) {
      drawShape(ctx, c => {
        c.moveTo(5.6, -2.9);
        c.lineTo(8.8, -2.5);
        c.lineTo(7.4, -1.0);
        c.lineTo(9.6, 0);
        c.lineTo(7.4, 1.0);
        c.lineTo(8.8, 2.5);
        c.lineTo(5.6, 2.9);
        c.quadraticCurveTo(6.4, 0, 5.6, -2.9);
        c.closePath();
      }, '#ffd740', OUTLINE, lwFine, false);
      drawGem(ctx, 7.0, 0, 1.05, '#dc2626', '#ffffff', 0);
    }

    ctx.restore();
  }

  // ============================================================================
  // 1. POSTAVY HRDINŮ: TDS.heroDrawers
  // ============================================================================

  TDS.heroDrawers = Object.assign(TDS.heroDrawers || {}, {

    /**
     * Šermířka Johana (poloměr 19 px, vejde se do 76×76 px)
     * 1: rudý kabátec, dva meče, černý cop, čelenka
     * 5: plášť | 10: ocelová ramena | 15: modře zářící meče + zlatá čelenka
     * 20: tmavý kabátec, zlaté nárameníky a zlaté meče
     */
    sermirka_johana: function (ctx, lvl, s) {
      ctx.save();
      const state = s || {};
      const casting = Boolean(state.casting);
      const isLvl5 = lvl >= 5;
      const isLvl10 = lvl >= 10;
      const isLvl15 = lvl >= 15;
      const isLvl20 = lvl >= 20;

      // 1. Zlatá šampiónská aura na úrovni 20
      if (isLvl20) {
        drawChampionAura(ctx, 22.5, 8);
      } else if (casting) {
        // Kinetická aura při schopnosti (vířivý postoj)
        drawHighlight(ctx, c => c.arc(0, 0, 22.5, 0, TAU), isLvl15 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(248, 113, 113, 0.22)');
      }

      // 2. Plášť se záhyby dozadu (-X) od úrovně 5
      if (isLvl5) {
        const capeCol = isLvl20 ? '#450a0a' : (isLvl15 ? '#7f1d1d' : '#991b1b');
        const capeHi = isLvl20 ? '#991b1b' : (isLvl15 ? '#dc2626' : '#ef4444');
        const capeLen = isLvl20 ? 22.5 : (isLvl15 ? 20.5 : 18.5);
        drawShape(ctx, c => {
          c.moveTo(1.5, -10.5);
          c.quadraticCurveTo(-9.5, -14.8, -capeLen, -10.2);
          c.lineTo(-capeLen + 3.8, -3.2);
          c.lineTo(-capeLen - 1.5, 0);
          c.lineTo(-capeLen + 3.8, 3.2);
          c.lineTo(-capeLen, 10.2);
          c.quadraticCurveTo(-9.5, 14.8, 1.5, 10.5);
          c.closePath();
        }, capeCol, OUTLINE, LINE_WIDTH, true);

        drawHighlight(ctx, c => {
          c.moveTo(0.2, -8.5);
          c.quadraticCurveTo(-8.0, -11.5, -capeLen + 2.5, -7.8);
          c.lineTo(-capeLen + 5.8, -1.8);
          c.lineTo(-1.0, -2.0);
          c.closePath();
        }, capeHi);

        // Zlaté lemování pláště na Lvl 15+
        if (isLvl15) {
          ctx.strokeStyle = '#ffd740';
          ctx.lineWidth = isLvl20 ? 2.0 : 1.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-capeLen + 1.2, -9.2);
          ctx.lineTo(-capeLen + 4.4, -3.0);
          ctx.lineTo(-capeLen - 0.3, 0);
          ctx.lineTo(-capeLen + 4.4, 3.0);
          ctx.lineTo(-capeLen + 1.2, 9.2);
          ctx.stroke();
        }
      }

      // 3. Dva šermířské meče a ruce (při casting rozevřené široce do stran!)
      const sleeveCol = isLvl20 ? '#18181b' : '#b91c1c';
      const sleeveHi = isLvl20 ? '#3f3f46' : '#f87171';
      const gloveCol = isLvl20 ? '#d97706' : (isLvl10 ? '#607d8b' : '#5d4037');
      const gloveHi = isLvl20 ? '#fef08a' : (isLvl10 ? '#cfd8dc' : '#8d6e63');
      const swordLen = isLvl20 ? 23.0 : (isLvl15 ? 21.5 : 19.5);

      for (const sd of [-1, 1]) {
        const handX = casting ? 3.8 : 9.4;
        const handY = casting ? sd * 13.8 : sd * 9.8;
        const swordAng = casting ? sd * 1.18 : -sd * 0.16;

        // Pohybové obloučky při rozevření mečů do stran (casting)
        if (casting) {
          ctx.strokeStyle = isLvl20 ? 'rgba(255, 215, 64, 0.72)' : (isLvl15 ? 'rgba(56, 189, 248, 0.75)' : 'rgba(241, 245, 249, 0.72)');
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, 27.5, sd > 0 ? 0.35 : -1.25, sd > 0 ? 1.25 : -0.35);
          ctx.stroke();
        }

        // Paže směřující k ruce
        ctx.save();
        const armAng = Math.atan2(handY - sd * 6.0, handX + 1.0);
        const armLen = Math.hypot(handX + 1.0, handY - sd * 6.0);
        ctx.translate(-1.0, sd * 6.0);
        ctx.rotate(armAng);
        drawBox(ctx, -1.2, -2.5, armLen + 1.4, 5.0, 2.0, sleeveCol, OUTLINE, 1.6, true, sleeveHi);
        if (isLvl10) {
          // Kovový chránič předloktí (od Lvl 10 ocelový, Lvl 20 zlatý)
          drawBox(ctx, armLen * 0.38, -2.7, armLen * 0.45, 5.4, 1.4, isLvl20 ? '#f59e0b' : '#78909c', OUTLINE, 1.3, false, isLvl20 ? '#fff59d' : '#eceff1');
        }
        ctx.restore();

        // Samotný meč v ruce
        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(swordAng);
        drawHeroSword(ctx, swordLen, isLvl20, isLvl15, casting);
        ctx.restore();

        // Rukavice svírající jílec meče
        drawDisk(ctx, handX, handY, 2.8, gloveCol, OUTLINE, 1.5, false, gloveHi);
      }

      // 4. Trup a kabátec (Lvl 1–19 rudý kabátec, Lvl 20 tmavý královský kabátec)
      const coatCol = isLvl20 ? '#18181b' : '#dc2626';
      const coatHi = isLvl20 ? '#3f3f46' : '#f87171';
      const trimCol = isLvl20 ? '#ffd740' : (isLvl15 ? '#fbbf24' : '#450a0a');

      drawShape(ctx, c => {
        c.moveTo(4.6, -8.8);
        c.quadraticCurveTo(-5.2, -10.5, -8.0, -6.2);
        c.lineTo(-6.8, 0);
        c.lineTo(-8.0, 6.2);
        c.quadraticCurveTo(-5.2, 10.5, 4.6, 8.8);
        c.quadraticCurveTo(7.2, 0, 4.6, -8.8);
        c.closePath();
      }, coatCol, OUTLINE, LINE_WIDTH, true);

      drawHighlight(ctx, c => {
        c.moveTo(3.4, -7.0);
        c.quadraticCurveTo(-3.8, -8.0, -6.0, -4.4);
        c.lineTo(-5.0, -0.5);
        c.lineTo(3.0, -0.8);
        c.closePath();
      }, coatHi);

      // Ozdobná léga a přezka kabátce vpředu (+X)
      drawBox(ctx, 2.4, -5.8, 2.8, 11.6, 1.1, trimCol, OUTLINE, 1.2, false, isLvl20 ? '#fff59d' : '#fca5a5');
      if (isLvl20) {
        drawGem(ctx, 3.8, 0, 1.7, '#dc2626', '#ffffff', 0);
      }

      // 5. Ramena / nárameníky (Lvl 10 ocelová ramena, Lvl 20 bohaté zlaté nárameníky)
      if (isLvl10) {
        const padCol = isLvl20 ? '#f59e0b' : '#78909c';
        const padHi = isLvl20 ? '#fff59d' : '#eceff1';
        const padRim = isLvl20 ? '#ffd740' : '#b0bec5';

        for (const sd of [-1, 1]) {
          // Vrstvený nárameník ze dvou plátů
          drawShape(ctx, c => {
            c.ellipse(-0.4, sd * 9.0, 5.6, 4.2, sd * 0.22, 0, TAU);
          }, padCol, OUTLINE, 1.75, true, 1.6, 2.0);
          drawHighlight(ctx, c => {
            c.ellipse(-1.2, sd * 9.0 - 0.8, 3.2, 1.9, sd * 0.22, 0, TAU);
          }, padHi);
          drawBox(ctx, -3.0, sd * 9.0 - 2.2, 5.0, 4.4, 1.6, padRim, OUTLINE, 1.2, false, '#ffffff');
          if (isLvl20) {
            drawGem(ctx, -0.4, sd * 9.0, 1.5, '#dc2626', '#ffffff', 0);
          } else {
            drawRivet(ctx, -0.4, sd * 9.0, 1.1, '#ffffff');
          }
        }
      } else {
        // Látkové šermířské nárameníky s lemem na nižších úrovních
        for (const sd of [-1, 1]) {
          drawDisk(ctx, -0.5, sd * 8.4, 3.6, '#b91c1c', OUTLINE, 1.5, false, '#f87171');
        }
      }

      // 6. Dlouhý černý zapletený cop vlající dozadu (-X) se stužkou
      const braidSegs = [
        { x: -6.8, y: 0.4, r: 3.1 },
        { x: -11.0, y: 1.4, r: 2.8 },
        { x: -15.0, y: 0.8, r: 2.4 },
        { x: -18.5, y: -0.4, r: 2.0 }
      ];
      // Špička copu
      drawShape(ctx, c => {
        c.moveTo(-19.5, -1.8);
        c.lineTo(-24.8, -0.8);
        c.lineTo(-19.5, 1.2);
        c.closePath();
      }, '#18181b', OUTLINE, 1.4, true, 1.6, 2.0);
      // Jednotlivé zapletené články copu
      for (let i = braidSegs.length - 1; i >= 0; i--) {
        const b = braidSegs[i];
        drawDisk(ctx, b.x, b.y, b.r, '#18181b', OUTLINE, 1.5, true, '#3f3f46');
      }
      // Stužka na konci copu (rudá, na Lvl 15+ zlatá)
      drawBox(ctx, -19.8, -2.6, 2.2, 4.4, 0.8, isLvl15 ? '#ffd740' : '#ef4444', OUTLINE, 1.1, false, '#ffffff');

      // 7. Hlava, černé vlasy a čelenka (Lvl 1–14 rudá/stříbrná, Lvl 15+ zlatá čelenka)
      drawDisk(ctx, 1.6, 0, 5.2, '#fde0c5', OUTLINE, 1.6, false, '#fff3e6');
      drawDisk(ctx, -0.2, 0, 5.8, '#18181b', OUTLINE, 1.85, true, '#3f3f46');

      // Prameny černých vlasů lemující čelo
      drawShape(ctx, c => {
        c.moveTo(2.2, -5.2);
        c.quadraticCurveTo(5.6, -3.5, 4.6, -1.2);
        c.quadraticCurveTo(2.5, -2.8, 1.0, -4.4);
        c.closePath();
      }, '#18181b', OUTLINE, 1.1, false);
      drawShape(ctx, c => {
        c.moveTo(2.2, 5.2);
        c.quadraticCurveTo(5.6, 3.5, 4.6, 1.2);
        c.quadraticCurveTo(2.5, 2.8, 1.0, 4.4);
        c.closePath();
      }, '#18181b', OUTLINE, 1.1, false);

      // Čelenka (Lvl 15+ zdobená zlatá čelenka se špicí a drahokamem)
      if (isLvl15) {
        drawShape(ctx, c => {
          c.moveTo(1.2, -5.5);
          c.quadraticCurveTo(5.6, -4.8, 5.4, -2.0);
          c.lineTo(7.8, 0);
          c.lineTo(5.4, 2.0);
          c.quadraticCurveTo(5.6, 4.8, 1.2, 5.5);
          c.quadraticCurveTo(3.6, 0, 1.2, -5.5);
          c.closePath();
        }, '#ffd740', OUTLINE, 1.45, false);
        drawHighlight(ctx, c => c.arc(4.8, -1.4, 1.5, 0, TAU), '#ffffff');
        drawGem(ctx, 4.6, 0, 1.55, isLvl20 ? '#dc2626' : '#0284c7', '#ffffff', 0);
      } else {
        // Klasická šermířská čelenka s rudou stuhou
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0.2, 0, 5.2, -1.05, 1.05);
        ctx.stroke();

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        drawDisk(ctx, 5.2, 0, 1.35, '#e2e8f0', OUTLINE, 0.9, false, '#ffffff');
      }

      ctx.restore();
    },

    /**
     * Sokolnice Běla (poloměr 19 px, vejde se do 76×76 px)
     * 1: silná kožená rukavice vpřed, zelená čapka s perem, rezavé vlasy, brašna
     * 5: druhé pero + píšťalka | 10: zlatá rukavice | 15: ramena z per
     * 20: modrozlatý plášť a čapka | casting: ruka výš a záře u rukavice
     */
    sokolnice_bela: function (ctx, lvl, s) {
      ctx.save();
      const state = s || {};
      const casting = Boolean(state.casting);
      const isLvl5 = lvl >= 5;
      const isLvl10 = lvl >= 10;
      const isLvl15 = lvl >= 15;
      const isLvl20 = lvl >= 20;

      // 1. Zlatá šampiónská aura na úrovni 20
      if (isLvl20) {
        drawChampionAura(ctx, 22.5, 8);
      }

      ctx.scale(1.1, 1.1);

      // Plášť podle úrovně: 5 krátký hnědý, 10 delší tyrkysový se zlatým lemem, 15 z bílých per (20 má vlastní níže)
      if (isLvl5 && !isLvl20) {
        const len = isLvl15 ? 22 : isLvl10 ? 20 : 15.5;
        drawShape(ctx, c => {
          c.moveTo(1, -9.5);
          c.quadraticCurveTo(-8, -13.5, -len, -9.5);
          c.lineTo(-len + 2.5, 0);
          c.lineTo(-len, 9.5);
          c.quadraticCurveTo(-8, 13.5, 1, 9.5);
          c.closePath();
        }, isLvl15 ? '#7c2d12' : isLvl10 ? '#0f766e' : '#a16207', OUTLINE, LINE_WIDTH, true);
        drawHighlight(ctx, c => {
          c.moveTo(0, -7.8);
          c.quadraticCurveTo(-7, -11, -len + 2.5, -7.6);
          c.lineTo(-len + 4, -1.5);
          c.lineTo(-1, -2);
          c.closePath();
        }, isLvl15 ? '#c2410c' : isLvl10 ? '#2dd4bf' : '#eab308');
        if (isLvl15) {
          for (let k = -2; k <= 2; k++) drawFeather(ctx, -len + 8, k * 4.2, 11, 3.2, PI - k * 0.13, '#f8fafc', '#ffffff', '#f59e0b');
        } else if (isLvl10) {
          ctx.strokeStyle = '#ffd740';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-len + 1.2, -8.6);
          ctx.lineTo(-len + 3.6, 0);
          ctx.lineTo(-len + 1.2, 8.6);
          ctx.stroke();
        }
      }

      // 2. Modrozlatý královský plášť na úrovni 20 (vlaje dozadu na -X)
      if (isLvl20) {
        drawShape(ctx, c => {
          c.moveTo(1.5, -10.8);
          c.quadraticCurveTo(-10.5, -15.5, -23.0, -10.5);
          c.lineTo(-19.5, -3.8);
          c.lineTo(-24.8, 0);
          c.lineTo(-19.5, 3.8);
          c.lineTo(-23.0, 10.5);
          c.quadraticCurveTo(-10.5, 15.5, 1.5, 10.8);
          c.closePath();
        }, '#1d4ed8', OUTLINE, LINE_WIDTH, true);

        drawHighlight(ctx, c => {
          c.moveTo(0.5, -8.8);
          c.quadraticCurveTo(-8.8, -12.4, -20.0, -8.2);
          c.lineTo(-17.0, -1.8);
          c.lineTo(-0.5, -2.0);
          c.closePath();
        }, '#3b82f6');

        // Zlatý královský lem pláště
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-21.8, -9.6);
        ctx.lineTo(-18.6, -3.6);
        ctx.lineTo(-23.4, 0);
        ctx.lineTo(-18.6, 3.6);
        ctx.lineTo(-21.8, 9.6);
        ctx.stroke();

        // Zlatý znak křídla na plášti
        drawStar(ctx, -14.2, 0, 3.6, 1.6, 5, '#ffd740', OUTLINE, 0.9, 0);
      }

      // 3. Sokolnická kožená brašna na boku/zádech (-X, +Y) s přezkou
      ctx.save();
      ctx.translate(-5.8, 9.2);
      ctx.rotate(0.28);
      drawBox(ctx, -5.2, -3.6, 10.4, 7.2, 2.0, isLvl20 ? '#1e3a8a' : '#78350f', OUTLINE, 1.65, true, isLvl20 ? '#3b82f6' : '#b45309');
      // Klopa brašny a mosazná přezka
      drawBox(ctx, -4.6, -3.0, 9.2, 3.6, 1.2, isLvl20 ? '#2563eb' : '#92400e', OUTLINE, 1.2, false, isLvl20 ? '#60a5fa' : '#d97706');
      drawBox(ctx, -1.2, -0.5, 2.4, 2.4, 0.5, '#ffd740', OUTLINE, 1.0, false, '#ffffff');
      ctx.restore();

      // 4. Levá paže se silnou koženou (Lvl 10+ zlatou) sokolnickou rukavicí nataženou dopředu (+X)
      const tunicCol = isLvl20 ? '#1e40af' : isLvl15 ? '#9a3412' : isLvl10 ? '#0f766e' : '#15803d';
      const tunicHi = isLvl20 ? '#60a5fa' : isLvl15 ? '#fb923c' : isLvl10 ? '#2dd4bf' : '#4ade80';
      const gauntCol = isLvl10 ? '#f59e0b' : '#78350f';
      const gauntHi = isLvl10 ? '#fff59d' : '#c68642';
      const cuffCol = isLvl10 ? '#ffd740' : '#451a03';

      // Při casting je paže s rukavicí vyzdvižená vpřed/výš a kolem ní září kouzelná aura
      const gX = casting ? 16.5 : 12.2;
      const gY = casting ? -9.5 : -7.6;
      const gScale = casting ? 1.16 : 1.0;

      // Paže vedoucí k rukavici
      drawBox(ctx, 0.0, gY - 2.6, gX - 1.5, 5.2, 2.0, tunicCol, OUTLINE, 1.6, true, tunicHi);

      // Záře kolem rukavice při schopnosti (casting)
      if (casting) {
        drawHighlight(ctx, c => c.arc(gX + 5.5, gY, 13.5, 0, TAU), isLvl20 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(255, 215, 64, 0.36)');
        drawHighlight(ctx, c => c.arc(gX + 5.5, gY, 8.8, 0, TAU), 'rgba(255, 255, 255, 0.40)');
        // Zářivé prstence a hvězdičky přivolání sokola
        ctx.strokeStyle = isLvl20 ? '#7dd3fc' : '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(gX + 5.5, gY, 11.2, -2.2, 2.2);
        ctx.stroke();
        drawStar(ctx, gX + 13.2, gY - 5.2, 3.2, 1.1, 4, '#ffffff', OUTLINE, 0.75, 0);
        drawStar(ctx, gX + 11.5, gY + 6.5, 2.8, 1.0, 4, '#fef08a', OUTLINE, 0.75, 0.4);
      }

      // Samotná masivní sokolnická rukavice (se širokou manžetou a vyztuženým hřbetem)
      ctx.save();
      ctx.translate(gX, gY);
      ctx.scale(gScale, gScale);

      // Široká ochranná manžeta rukavice
      drawShape(ctx, c => {
        c.moveTo(-4.8, -4.4);
        c.lineTo(1.8, -3.5);
        c.lineTo(1.8, 3.5);
        c.lineTo(-4.8, 4.4);
        c.closePath();
      }, cuffCol, OUTLINE, 1.6, true, 1.8, 2.2);

      // Hlavní tělo silné rukavice natažené k +X
      drawBox(ctx, -1.8, -3.8, 10.6, 7.6, 3.0, gauntCol, OUTLINE, 1.85, true, gauntHi);
      // Palec rukavice směrem dovnitř
      drawBox(ctx, 2.8, 2.0, 4.4, 3.0, 1.3, gauntCol, OUTLINE, 1.4, false, gauntHi);

      // Kožené švy / kovové nýty a drahokam na zlaté rukavici (Lvl 10+)
      if (isLvl10) {
        drawRivet(ctx, 0.4, -1.8, 0.95, '#ffffff');
        drawRivet(ctx, 0.4, 1.8, 0.95, '#ffffff');
        drawGem(ctx, 4.4, 0, 1.65, isLvl20 ? '#2563eb' : '#16a34a', '#ffffff', 0);
      } else {
        // Silné kožené pásky chránící před pařáty
        drawBox(ctx, 0.4, -3.6, 2.2, 7.2, 0.7, '#5d4037', OUTLINE, 1.0, false);
        drawBox(ctx, 4.2, -3.4, 2.0, 6.8, 0.7, '#5d4037', OUTLINE, 1.0, false);
      }
      ctx.restore();

      // 5. Pravá paže (+Y) — při Lvl 5+ drží/pozvedá sokolnickou píšťalku!
      const rHandX = casting && isLvl5 ? 8.8 : 6.4;
      const rHandY = casting && isLvl5 ? 4.8 : 8.0;
      drawBox(ctx, -1.0, 5.0, rHandX + 1.0, 4.6, 1.8, tunicCol, OUTLINE, 1.5, true, tunicHi);
      drawDisk(ctx, rHandX, rHandY, 2.4, '#fde0c5', OUTLINE, 1.35, false, '#fff3e6');

      // 6. Trup sokolnice s popruhem brašny přes hruď
      drawShape(ctx, c => {
        c.moveTo(4.2, -8.5);
        c.quadraticCurveTo(-5.0, -10.2, -7.8, -5.8);
        c.lineTo(-6.8, 0);
        c.lineTo(-7.8, 5.8);
        c.quadraticCurveTo(-5.0, 10.2, 4.2, 8.5);
        c.quadraticCurveTo(6.6, 0, 4.2, -8.5);
        c.closePath();
      }, tunicCol, OUTLINE, LINE_WIDTH, true);

      drawHighlight(ctx, c => {
        c.moveTo(3.0, -6.6);
        c.quadraticCurveTo(-3.6, -7.8, -5.8, -4.0);
        c.lineTo(-4.8, -0.4);
        c.lineTo(2.4, -0.8);
        c.closePath();
      }, tunicHi);

      // Kožený popruh od brašny křížem přes rameno
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-4.5, 7.6);
      ctx.lineTo(2.5, -7.0);
      ctx.stroke();
      ctx.strokeStyle = isLvl20 ? '#ffd740' : '#92400e';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Píšťalka na šňůrce od úrovně 5 (zlatá/stříbrná sokolnická píšťalka vpředu)
      if (isLvl5) {
        const wx = casting ? 10.8 : 7.6;
        const wy = casting ? 3.8 : 5.4;
        // Šňůrka píšťalky od krku
        ctx.strokeStyle = isLvl20 ? '#fde047' : '#d6d3d1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(3.2, 2.0);
        ctx.quadraticCurveTo(6.2, 4.6, wx - 1.0, wy);
        ctx.stroke();

        // Tělo píšťalky (váleček + náustek)
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(casting ? -0.35 : 0.45);
        drawBox(ctx, -2.2, -1.5, 5.2, 3.0, 1.1, '#ffd740', OUTLINE, 1.2, false, '#ffffff');
        drawDisk(ctx, 2.6, 0, 1.2, '#f59e0b', OUTLINE, 1.0, false);
        ctx.restore();

        // Jemné zvukové vlnky z píšťalky při casting
        if (casting) {
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(wx + 3.0, wy - 0.5, 4.0, -0.8, 0.8);
          ctx.stroke();
        }
      }

      // 7. Ramena z per od úrovně 15 (vrstvená sokolí/královská pera přes obě ramena)
      if (isLvl15) {
        const pfCol = isLvl20 ? '#2563eb' : '#e7e5e4';
        const pfHi = isLvl20 ? '#93c5fd' : '#ffffff';
        const pfTip = isLvl20 ? '#ffd740' : '#f59e0b';
        for (const sd of [-1, 1]) {
          drawFeather(ctx, 1.2, sd * 7.8, 10.2, 3.2, PI - sd * 0.42, pfCol, pfHi, pfTip);
          drawFeather(ctx, -1.4, sd * 8.4, 9.6, 3.0, PI - sd * 0.68, pfCol, pfHi, pfTip);
          drawFeather(ctx, -3.5, sd * 7.4, 8.6, 2.7, PI - sd * 0.95, isLvl20 ? '#ffd740' : '#b45309', '#ffffff', isLvl20 ? '#1d4ed8' : '#451a03');
        }
      }

      // 8. Rezavé vlasy, hlava a čapka s perem (Lvl 5+ dvě pera, Lvl 20 modrozlatá čapka)
      // Rezavý účes / prameny vykukující vzadu a po stranách pod čapkou
      drawShape(ctx, c => {
        c.moveTo(0.8, -6.5);
        c.quadraticCurveTo(-5.8, -8.5, -10.8, -4.6);
        c.lineTo(-8.8, -1.2);
        c.lineTo(-11.4, 1.0);
        c.lineTo(-8.4, 3.8);
        c.quadraticCurveTo(-4.8, 8.2, 0.8, 6.5);
        c.closePath();
      }, '#c2410c', OUTLINE, 1.65, true, 1.8, 2.2);

      drawHighlight(ctx, c => {
        c.moveTo(-0.2, -5.0);
        c.quadraticCurveTo(-4.8, -6.2, -8.6, -3.6);
        c.quadraticCurveTo(-4.8, -1.8, -0.2, -1.4);
        c.closePath();
      }, '#fb923c');

      // Hlava vpředu pod čapkou
      drawDisk(ctx, 2.2, 0, 4.9, '#fde0c5', OUTLINE, 1.5, false, '#fff3e6');

      // Sokolnická čapka (zelená Lvl 1–19, modrozlatá Lvl 20)
      const capCol = isLvl20 ? '#1d4ed8' : '#15803d';
      const capHi = isLvl20 ? '#60a5fa' : '#4ade80';
      const capTrim = isLvl10 ? '#ffd740' : '#78350f';

      drawShape(ctx, c => {
        c.moveTo(5.6, -5.2);
        c.quadraticCurveTo(-3.8, -7.8, -9.8, 0);
        c.quadraticCurveTo(-3.8, 7.8, 5.6, 5.2);
        c.quadraticCurveTo(7.4, 0, 5.6, -5.2);
        c.closePath();
      }, capCol, OUTLINE, 1.85, true);

      drawHighlight(ctx, c => {
        c.moveTo(4.0, -4.0);
        c.quadraticCurveTo(-2.8, -5.8, -7.4, -0.4);
        c.quadraticCurveTo(-1.8, -1.2, 3.8, -0.8);
        c.closePath();
      }, capHi);

      // Obruba čapky vpředu
      ctx.strokeStyle = capTrim;
      ctx.lineWidth = isLvl20 ? 2.4 : 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(5.0, -4.8);
      ctx.quadraticCurveTo(6.8, 0, 5.0, 4.8);
      ctx.stroke();

      // První dlouhé pero za čapkou (vždy)
      drawFeather(
        ctx, -1.2, -4.4, 13.0, 3.0, PI + 0.44,
        isLvl20 ? '#ffd740' : '#f8fafc',
        '#ffffff',
        isLvl20 ? '#f97316' : '#92400e'
      );

      // Druhé výrazné pero za čapkou od úrovně 5
      if (isLvl5) {
        drawFeather(
          ctx, -2.2, -2.0, 12.2, 2.8, PI + 0.14,
          isLvl20 ? '#38bdf8' : '#ef4444',
          isLvl20 ? '#e0f2fe' : '#fca5a5',
          isLvl20 ? '#ffd740' : '#fef08a'
        );
      }

      // Zlatá spona na čapce na Lvl 10+ (a královský safír na Lvl 20)
      if (isLvl10) {
        drawDisk(ctx, -0.8, -4.2, 1.8, '#ffd740', OUTLINE, 1.0, false, '#ffffff');
      }
      if (isLvl20) {
        drawGem(ctx, 4.8, 0, 1.75, '#ffd740', '#ffffff', 0);
      }

      ctx.restore();
    },

    /**
     * Obr Matouš (poloměr 24 px, vejde se do 96×96 px)
     * 1: obrovské pěsti, široká ramena, zelená halena, rezavé vousy, kožešina přes záda
     * 5: kovové náramky | 10: ocelové rukavice s hroty + ramena s ostny
     * 15: zlatá čelenka a zlaté náramky | 20: zlaté pěsti a tmavě zelená halena
     * casting: pěsti u sebe vpředu
     */
    obr_matous: function (ctx, lvl, s) {
      ctx.save();
      const state = s || {};
      const casting = Boolean(state.casting);
      const isLvl5 = lvl >= 5;
      const isLvl10 = lvl >= 10;
      const isLvl15 = lvl >= 15;
      const isLvl20 = lvl >= 20;

      // 1. Zlatá šampiónská aura na úrovni 20
      if (isLvl20) {
        drawChampionAura(ctx, 30.5, 10);
      }

      // 2. Huňatá kožešina přehozená přes záda a šíji (-X)
      const furCol = isLvl20 ? '#451a03' : '#78350f';
      const furHi = isLvl20 ? '#92400e' : '#b45309';
      const furEdge = isLvl20 ? '#fde68a' : '#d6b48c';

      drawShape(ctx, c => {
        c.moveTo(-2.5, -17.0);
        c.quadraticCurveTo(-13.5, -21.0, -23.5, -15.0);
        c.lineTo(-20.2, -9.2);
        c.lineTo(-26.5, -5.0);
        c.lineTo(-22.2, 0);
        c.lineTo(-26.5, 5.0);
        c.lineTo(-20.2, 9.2);
        c.lineTo(-23.5, 15.0);
        c.quadraticCurveTo(-13.5, 21.0, -2.5, 17.0);
        c.closePath();
      }, furCol, OUTLINE, 2.2, true, 2.8, 3.4);

      drawHighlight(ctx, c => {
        c.moveTo(-4.0, -14.0);
        c.quadraticCurveTo(-12.5, -16.8, -20.5, -12.0);
        c.lineTo(-18.2, -4.5);
        c.lineTo(-21.5, -2.0);
        c.lineTo(-4.5, -2.0);
        c.closePath();
      }, furHi);

      // Chumáčky světlejší srsti podél okraje kožešiny
      for (const fy of [-11.5, -5.2, 1.2, 7.6, 12.6]) {
        drawDisk(ctx, -18.5 + Math.abs(fy) * 0.25, fy, 2.8, furEdge, OUTLINE, 1.2, false, '#fffbeb');
      }

      // 3. Obrovské paže a pěsti (při casting sražené k sobě přímo vpředu!)
      const armCol = '#d99668';
      const armHi = '#f7c59f';
      const fistCfg = {
        hasBracer: isLvl5,
        hasSpikedGauntlet: isLvl10,
        isGoldBracer: isLvl15,
        isGoldFist: isLvl20,
        casting: casting
      };

      // Rázové paprsky mezi pěstmi při schopnosti (casting)
      if (casting) {
        drawHighlight(ctx, c => c.arc(24.0, 0, 14.5, 0, TAU), isLvl20 ? 'rgba(255, 215, 64, 0.36)' : 'rgba(254, 240, 138, 0.28)');
        drawStar(ctx, 29.0, 0, 8.5, 3.2, 6, isLvl20 ? '#ffd740' : '#fef08a', OUTLINE, 1.1, 0);
      }

      for (const sd of [-1, 1]) {
        const shoulderX = 1.5;
        const shoulderY = sd * 15.8;
        const fx = casting ? 21.0 : 14.5;
        const fy = casting ? sd * 7.6 : sd * 18.8;

        // Silná svalnatá paže mezi ramenem a pěstí
        ctx.save();
        const ang = Math.atan2(fy - shoulderY, fx - shoulderX);
        const len = Math.hypot(fx - shoulderX, fy - shoulderY);
        ctx.translate(shoulderX, shoulderY);
        ctx.rotate(ang);
        drawBox(ctx, -3.5, -4.6, len + 3.5, 9.2, 4.0, armCol, OUTLINE, 2.0, true, armHi);
        ctx.restore();

        // Obrovská pěst na konci paže
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(casting ? -sd * 0.14 : sd * 0.10);
        drawOgreFist(ctx, 0, 0, sd, fistCfg);
        ctx.restore();
      }

      // 4. Široký trup obra a zelená halena (Lvl 20 tmavě zelená halena se zlatým lemem)
      const tunicCol = isLvl20 ? '#14532d' : '#16a34a';
      const tunicHi = isLvl20 ? '#166534' : '#4ade80';
      const beltCol = isLvl20 ? '#78350f' : '#5d4037';

      drawShape(ctx, c => {
        c.moveTo(9.5, -15.5);
        c.quadraticCurveTo(-5.5, -19.5, -12.5, -13.0);
        c.lineTo(-11.2, 0);
        c.lineTo(-12.5, 13.0);
        c.quadraticCurveTo(-5.5, 19.5, 9.5, 15.5);
        c.quadraticCurveTo(13.5, 0, 9.5, -15.5);
        c.closePath();
      }, tunicCol, OUTLINE, 2.2, true, 2.6, 3.2);

      drawHighlight(ctx, c => {
        c.moveTo(7.5, -12.8);
        c.quadraticCurveTo(-4.0, -15.5, -9.5, -9.5);
        c.lineTo(-8.2, -1.0);
        c.lineTo(7.8, -1.5);
        c.closePath();
      }, tunicHi);

      // Široký opasek / řemení a zlatá výšivka haleny (Lvl 20)
      drawBox(ctx, 4.5, -13.2, 4.2, 26.4, 1.5, beltCol, OUTLINE, 1.5, false, '#8d6e63');
      if (isLvl20) {
        ctx.strokeStyle = '#ffd740';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(3.2, -12.4);
        ctx.lineTo(3.2, 12.4);
        ctx.stroke();
      }
      drawBox(ctx, 5.2, -3.2, 4.2, 6.4, 1.1, isLvl15 ? '#ffd740' : '#b0bec5', OUTLINE, 1.3, false, '#ffffff');

      // 5. Široká ramena: od Lvl 10 ocelová ramena s ostny, na Lvl 20 zlatem zdobená
      if (isLvl10) {
        const padCol = isLvl20 ? '#d97706' : '#546e7a';
        const padHi = isLvl20 ? '#fff59d' : '#b0bec5';
        const spikeCol = isLvl20 ? '#ffd740' : '#cfd8dc';

        for (const sd of [-1, 1]) {
          // Dva velké kovové ostny vyčnívající z ramen do stran
          for (const ox of [-3.2, 2.6]) {
            drawShape(ctx, c => {
              c.moveTo(ox - 2.4, sd * 17.5);
              c.lineTo(ox + 0.5, sd * 25.2);
              c.lineTo(ox + 2.6, sd * 17.5);
              c.closePath();
            }, spikeCol, OUTLINE, 1.5, true, 1.5, 2.0);
            drawHighlight(ctx, c => {
              c.moveTo(ox - 1.3, sd * 18.2);
              c.lineTo(ox + 0.4, sd * 23.2);
              c.lineTo(ox + 0.3, sd * 18.2);
              c.closePath();
            }, '#ffffff');
          }

          // Masivní zaoblený nárameník
          drawShape(ctx, c => {
            c.ellipse(-0.2, sd * 15.2, 8.2, 5.8, sd * 0.14, 0, TAU);
          }, padCol, OUTLINE, 2.0, true, 1.8, 2.4);
          drawHighlight(ctx, c => {
            c.ellipse(-1.4, sd * 15.2 - 1.2, 4.8, 2.6, sd * 0.14, 0, TAU);
          }, padHi);
          drawRivet(ctx, -4.5, sd * 14.5, 1.2, '#ffffff');
          drawRivet(ctx, 4.2, sd * 14.5, 1.2, '#ffffff');
        }
      } else {
        // Svalnatá široká ramena s koženými nárameníky na Lvl 1–9
        for (const sd of [-1, 1]) {
          drawShape(ctx, c => {
            c.ellipse(-0.2, sd * 14.8, 7.6, 5.2, sd * 0.15, 0, TAU);
          }, '#15803d', OUTLINE, 1.8, true, 1.6, 2.2);
          drawHighlight(ctx, c => {
            c.ellipse(-1.2, sd * 14.8 - 1.0, 4.2, 2.2, sd * 0.15, 0, TAU);
          }, '#4ade80');
        }
      }

      // 6. Hlava obra, bujné rezavé vousy dopředu (+X) a zlatá čelenka (Lvl 15+)
      // Bujný rezavý plnovous vyčnívající dopředu pod bradou (+X)
      drawShape(ctx, c => {
        c.moveTo(4.0, -7.8);
        c.quadraticCurveTo(13.8, -7.4, 16.5, -2.6);
        c.lineTo(14.8, 0);
        c.lineTo(16.5, 2.6);
        c.quadraticCurveTo(13.8, 7.4, 4.0, 7.8);
        c.closePath();
      }, '#c2410c', OUTLINE, 1.85, true, 1.8, 2.2);

      drawHighlight(ctx, c => {
        c.moveTo(5.6, -5.8);
        c.quadraticCurveTo(12.2, -5.4, 14.5, -2.0);
        c.lineTo(11.8, -0.4);
        c.lineTo(5.6, -1.0);
        c.closePath();
      }, '#fb923c');

      // Zapletené spony ve vousech od Lvl 15
      if (isLvl15) {
        drawBox(ctx, 11.4, -4.4, 2.2, 2.8, 0.7, '#ffd740', OUTLINE, 1.0, false, '#ffffff');
        drawBox(ctx, 11.4, 1.6, 2.2, 2.8, 0.7, '#ffd740', OUTLINE, 1.0, false, '#ffffff');
      }

      // Masivní hlava obra a rozcuchané rezavé vlasy
      drawDisk(ctx, 2.8, 0, 8.2, '#e6a87c', OUTLINE, 2.0, true, '#ffd8b8');

      // Rezavá hříva pokrývající temeno a týl hlavy
      drawShape(ctx, c => {
        c.moveTo(4.8, -7.4);
        c.quadraticCurveTo(-4.0, -10.5, -8.2, -4.2);
        c.lineTo(-9.6, 0);
        c.lineTo(-8.2, 4.2);
        c.quadraticCurveTo(-4.0, 10.5, 4.8, 7.4);
        c.quadraticCurveTo(2.4, 0, 4.8, -7.4);
        c.closePath();
      }, '#c2410c', OUTLINE, 1.85, false);

      drawHighlight(ctx, c => {
        c.moveTo(2.5, -5.6);
        c.quadraticCurveTo(-3.2, -7.6, -6.4, -3.2);
        c.quadraticCurveTo(-2.5, -1.4, 1.8, -1.4);
        c.closePath();
      }, '#fb923c');

      // Zlatá královská čelenka na čele od úrovně 15
      if (isLvl15) {
        drawShape(ctx, c => {
          c.moveTo(3.2, -7.6);
          c.quadraticCurveTo(9.2, -6.4, 8.8, -2.5);
          c.lineTo(11.4, 0);
          c.lineTo(8.8, 2.5);
          c.quadraticCurveTo(9.2, 6.4, 3.2, 7.6);
          c.quadraticCurveTo(6.2, 0, 3.2, -7.6);
          c.closePath();
        }, '#ffd740', OUTLINE, 1.65, false);
        drawHighlight(ctx, c => c.arc(7.8, -2.2, 2.0, 0, TAU), '#ffffff');
        drawGem(ctx, 7.6, 0, 2.1, isLvl20 ? '#dc2626' : '#16a34a', '#ffffff', 0);
      } else {
        // Husté rezavé obočí obra vpředu na čele
        drawBox(ctx, 7.6, -5.2, 2.2, 3.8, 0.9, '#9a3412', OUTLINE, 1.0, false);
        drawBox(ctx, 7.6, 1.4, 2.2, 3.8, 0.9, '#9a3412', OUTLINE, 1.0, false);
      }

      ctx.restore();
    }
  });

  // ============================================================================
  // 2. DOPLŇKY A EFEKTY HRDINŮ: TDS.hrdinove2Extra
  // ============================================================================

  TDS.hrdinove2Extra = function (ctx, kind, x, y, ang, ts, s) {
    ctx.save();
    ctx.translate(x, y);

    const state = s || {};
    const time = ts || 0;
    const angle = ang || 0;

    if (kind === 'sokol') {
      // Letící sokol shora, rozpětí ~38 px (scale 0.95 × 40 px)
      const isSwarm = Boolean(state.swarm);
      drawRaptor(ctx, angle, time, state.i || 0, 0.95, {
        isEagle: false,
        glow: false,
        crown: false,
        wingCol: isSwarm ? '#57534e' : '#78350f',
        covertCol: isSwarm ? '#78716c' : '#b45309',
        wingHi: isSwarm ? '#d6d3d1' : '#f59e0b',
        tipCol: isSwarm ? '#292524' : '#451a03',
        bodyCol: isSwarm ? '#a8a29e' : '#d97706',
        bodyHi: isSwarm ? '#e7e5e4' : '#fde68a',
        tailCol: isSwarm ? '#e7e5e4' : '#fef3c7',
        tailHi: '#ffffff',
        bandCol: isSwarm ? '#44403c' : '#78350f',
        headCol: isSwarm ? '#f5f5f4' : '#fff7ed',
        headHi: '#ffffff',
        beakCol: '#f59e0b'
      });
    } else if (kind === 'orel') {
      // Velký letící orel shora, rozpětí ~100 px (scale 2.5 × 40 px)
      const isOn = Boolean(state.on);
      drawRaptor(ctx, angle, time, state.i || 0, 2.5, {
        isEagle: true,
        glow: isOn,
        crown: isOn,
        wingCol: isOn ? '#78350f' : '#44403c',
        covertCol: isOn ? '#b45309' : '#57534e',
        wingHi: isOn ? '#fde047' : '#a8a29e',
        tipCol: isOn ? '#451a03' : '#292524',
        bodyCol: isOn ? '#d97706' : '#78716c',
        bodyHi: isOn ? '#fef08a' : '#d6d3d1',
        tailCol: isOn ? '#fef9c3' : '#e7e5e4',
        tailHi: '#ffffff',
        bandCol: isOn ? '#92400e' : '#44403c',
        headCol: isOn ? '#fffbeb' : '#fafaf9',
        headHi: '#ffffff',
        beakCol: isOn ? '#ffd740' : '#f59e0b'
      });
    } else if (kind === 'mece') {
      // Kruh 6 zabodnutých mečů v zemi (poloměr 45 px), poslední půlsekundu se vytrácí
      const left = state.left == null ? 1 : state.left;
      const alpha = Math.max(0, Math.min(1, left * 2));
      if (alpha > 0.01) {
        ctx.globalAlpha *= alpha;

        // Magický karmínový kruh na zemi o poloměru 45 px
        drawHighlight(ctx, c => {
          c.arc(0, 0, 45, 0, TAU);
          c.arc(0, 0, 36, 0, TAU, true);
        }, 'rgba(244, 63, 94, 0.16)');

        ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 45, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 39.5, 0, TAU);
        ctx.stroke();

        // Drobné zářivé runové body mezi meči na obvodu kruhu
        const swordCount = 6;
        for (let i = 0; i < swordCount; i++) {
          const ra = ((i + 0.5) * TAU) / swordCount + 0.25;
          drawStar(ctx, Math.cos(ra) * 42.2, Math.sin(ra) * 42.2, 3.0, 1.1, 4, '#fecdd3', null, 0, ra);
        }

        // 6 detailních mečů zabodnutých šikmo do země kolem kruhu
        for (let i = 0; i < swordCount; i++) {
          const a = (i * TAU) / swordCount + 0.25;
          const sx = Math.cos(a) * 34.5;
          const sy = Math.sin(a) * 34.5;

          ctx.save();
          ctx.translate(sx, sy);

          // Kráterek a popraskaná hlína v místě zabodnutí čepele
          drawShape(ctx, c => c.ellipse(0, 0, 5.2, 3.6, a, 0, TAU), 'rgba(28, 25, 23, 0.45)', null, 0, false);
          ctx.strokeStyle = 'rgba(28, 25, 23, 0.65)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-5.0, -1.5); ctx.lineTo(-1.2, 0); ctx.lineTo(4.2, 2.2);
          ctx.moveTo(1.8, -3.5); ctx.lineTo(0, 0); ctx.lineTo(-2.5, 3.8);
          ctx.stroke();

          // Měkký vržený stín meče na zemi vpravo dole
          ctx.save();
          ctx.translate(3.5, 4.2);
          ctx.rotate(a + 0.22);
          ctx.fillStyle = SHADOW_COL;
          ctx.beginPath();
          ctx.moveTo(-2, -2);
          ctx.lineTo(18, -2);
          ctx.lineTo(18, 2);
          ctx.lineTo(-2, 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Samotný meč zabodnutý špičkou v (0, 0) a trčící šikmo ven k +X
          ctx.rotate(a + 0.22);

          // Čepel vylezlá ze země
          drawShape(ctx, c => {
            c.moveTo(-1.5, -1.5);
            c.lineTo(10.5, -2.5);
            c.lineTo(10.5, 2.5);
            c.lineTo(-1.5, 1.5);
            c.closePath();
          }, '#cbd5e1', OUTLINE, 1.45, false);

          drawHighlight(ctx, c => {
            c.moveTo(-0.5, -1.0);
            c.lineTo(10.0, -1.8);
            c.lineTo(10.0, -0.1);
            c.lineTo(-0.5, -0.1);
            c.closePath();
          }, '#ffffff');

          // Záštita, rudý jílec a zlatá hlavice
          drawBox(ctx, 9.6, -5.6, 2.8, 11.2, 1.0, '#f59e0b', OUTLINE, 1.35, false, '#fff59d');
          drawBox(ctx, 12.2, -1.5, 6.2, 3.0, 0.8, '#9f1239', OUTLINE, 1.25, false, '#fb7185');
          drawDisk(ctx, 19.0, 0, 2.1, '#ffd740', OUTLINE, 1.2, false, '#ffffff');
          drawDisk(ctx, 11.0, 0, 1.2, '#e11d48', OUTLINE, 0.8, false);

          // Kamínek odskočený u kořene čepele
          drawDisk(ctx, -3.5, 2.2, 1.3, '#a8a29e', OUTLINE, 0.9, false, '#e7e5e4');

          ctx.restore();
        }
      }
    } else if (kind === 'sek') {
      // Srpek po seknutí mečem ve směru ang (s.r, s.k 0->1, s.side 1/-1, s.hot = rudý)
      const k = Math.max(0, Math.min(1, state.k || 0));
      const a = 1 - k;
      if (a > 0.01) {
        const r = state.r || 42;
        const side = state.side || 1;
        const isHot = Boolean(state.hot);
        const w = 1.12;
        const o = side * (k * 1.2 - 0.6);

        ctx.rotate(angle);
        ctx.globalAlpha *= a;

        // 1. Vnější barevná záře seknutí (bez přechodů)
        drawHighlight(ctx, c => {
          c.arc(0, 0, r * 0.94, o - w * 0.66, o + w * 0.66);
          c.arc(-r * 0.22, 0, r * 0.88, o + w * 0.56, o - w * 0.56, true);
          c.closePath();
        }, isHot ? 'rgba(239, 68, 68, 0.42)' : 'rgba(125, 211, 252, 0.36)');

        // 2. Hlavní ostrý srpek čepele
        drawHighlight(ctx, c => {
          c.arc(0, 0, r * 0.88, o - w * 0.60, o + w * 0.60);
          c.arc(-r * 0.16, 0, r * 0.86, o + w * 0.54, o - w * 0.54, true);
          c.closePath();
        }, isHot ? '#fb7185' : '#e2e8f0');

        // 3. Jasné bíložhavé ostří podél přední hrany srpku
        drawHighlight(ctx, c => {
          c.arc(0, 0, r * 0.88, o - w * 0.48, o + w * 0.48);
          c.arc(-r * 0.07, 0, r * 0.86, o + w * 0.44, o - w * 0.44, true);
          c.closePath();
        }, isHot ? '#fef08a' : '#ffffff');

        // 4. Tenká druhá stopa proudu vzduchu za hlavním srpkem
        ctx.strokeStyle = isHot ? 'rgba(255, 171, 0, 0.72)' : 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-r * 0.22, 0, r * 0.72, o - w * 0.42, o + w * 0.42);
        ctx.stroke();

        // 5. Tři ostré jiskry na náběžné hraně seknutí
        const leadAng = o + side * w * 0.45;
        const midAng = o + side * w * 0.15;
        drawStar(ctx, Math.cos(leadAng) * r * 0.86, Math.sin(leadAng) * r * 0.86, 4.8 * a + 1.5, 1.5, 4, isHot ? '#fef08a' : '#ffffff', null, 0, leadAng);
        drawStar(ctx, Math.cos(midAng) * r * 0.90, Math.sin(midAng) * r * 0.90, 3.6 * a + 1.0, 1.2, 4, isHot ? '#fb7185' : '#bae6fd', null, 0, midAng + 0.4);
      }
    } else if (kind === 'uder') {
      // Otřes po úderu pěstí (s.r, s.k 0->1, praskliny a kamínky; s.big = zlatý a silnější)
      const k = Math.max(0, Math.min(1, state.k || 0));
      const a = 1 - k;
      if (a > 0.01) {
        const r = state.r || 50;
        const isBig = Boolean(state.big);
        const curR = r * (0.42 + k * 0.58);

        ctx.globalAlpha *= a;

        // 1. Prachová / zlatá tlaková vlna na zemi
        drawHighlight(
          ctx,
          c => c.arc(0, 0, curR, 0, TAU),
          isBig ? 'rgba(250, 204, 21, 0.28)' : 'rgba(120, 113, 108, 0.30)'
        );
        drawHighlight(
          ctx,
          c => c.arc(0, 0, curR * 0.48, 0, TAU),
          isBig ? 'rgba(254, 240, 138, 0.26)' : 'rgba(68, 64, 60, 0.24)'
        );

        // 2. Vnější rázový prstenec a sekundární vnitřní vlnka
        ctx.strokeStyle = isBig ? '#facc15' : '#57534e';
        ctx.lineWidth = isBig ? 5.2 : 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, curR, 0, TAU);
        ctx.stroke();

        ctx.strokeStyle = isBig ? '#fffde7' : '#d6d3d1';
        ctx.lineWidth = isBig ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, curR * 0.86, 0, TAU);
        ctx.stroke();

        // 3. Klikaté praskliny v zemi rozbíhající se ze středu
        const crackCount = isBig ? 9 : 7;
        const crackLen = curR * (isBig ? 0.90 : 0.78);
        seed(isBig ? 202 : 107);

        for (let i = 0; i < crackCount; i++) {
          const q = (i * TAU) / crackCount + 0.35 + (rand() - 0.5) * 0.18;
          const x1 = Math.cos(q) * (r * 0.12);
          const y1 = Math.sin(q) * (r * 0.12);
          const x2 = Math.cos(q + 0.14) * (crackLen * 0.52);
          const y2 = Math.sin(q + 0.14) * (crackLen * 0.52);
          const x3 = Math.cos(q - 0.06) * crackLen;
          const y3 = Math.sin(q - 0.06) * crackLen;
          const fx = Math.cos(q + 0.34) * (crackLen * 0.74);
          const fy = Math.sin(q + 0.34) * (crackLen * 0.74);

          ctx.strokeStyle = '#1c1917';
          ctx.lineWidth = isBig ? 3.2 : 2.1;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.moveTo(x2, y2);
          ctx.lineTo(fx, fy);
          ctx.stroke();

          // Zlatě žhnoucí pukliny při silném úderu (s.big)
          if (isBig) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.25;
            ctx.stroke();
          }
        }

        // 4. Odlétající kreslené kamínky a úlomky hlíny
        const pebbleCount = isBig ? 10 : 7;
        seed(isBig ? 511 : 313);
        for (let i = 0; i < pebbleCount; i++) {
          const pa = (i * TAU) / pebbleCount + rand() * 0.45;
          const dist = r * (0.28 + k * (0.52 + rand() * 0.24));
          const px = Math.cos(pa) * dist;
          const py = Math.sin(pa) * dist;
          const pr = (isBig ? 2.6 : 2.0) + rand() * 1.5;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(pa + k * 2.4);
          drawShape(ctx, c => {
            c.moveTo(pr, -pr * 0.2);
            c.lineTo(pr * 0.2, -pr * 0.9);
            c.lineTo(-pr * 0.85, -pr * 0.4);
            c.lineTo(-pr * 0.7, pr * 0.75);
            c.lineTo(pr * 0.55, pr * 0.8);
            c.closePath();
          }, isBig && i % 3 === 0 ? '#f59e0b' : '#78716c', OUTLINE, 1.2, false);
          drawHighlight(ctx, c => c.arc(-pr * 0.2, -pr * 0.25, pr * 0.38, 0, TAU), isBig && i % 3 === 0 ? '#fef08a' : '#d6d3d1');
          ctx.restore();
        }

        // Zlaté jiskry rázové vlny pro silný úder (s.big)
        if (isBig) {
          for (let i = 0; i < 4; i++) {
            const sa = (i * TAU) / 4 + 0.6 + k * 0.5;
            drawStar(ctx, Math.cos(sa) * curR * 0.96, Math.sin(sa) * curR * 0.96, 5.2, 1.8, 4, '#fff59d', OUTLINE, 0.8, sa);
          }
        }
      }
    }

    ctx.restore();
  };
})();