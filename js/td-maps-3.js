// ═══ td-maps-3.js — Královský orloj, Nebeské ostrovy, Spící obr (návrh a kresba Gemini, 2. kolo: volná ruka)
// Na souboru nic jiného nestojí: k vynechání map stačí odebrat ho z obrana.html a sw.js.
(() => {
  'use strict';

  const P = (...b) => b.map(([x, y]) => ({ x, y })); // body cesty
  const voda = (name, x, y, width, height) => ({ name, x, y, width, height });
  const prekazka = (name, x, y, width, height, cena) => ({
    name, x, y, width, height,
    removable: !!cena,
    ...(cena ? { remove_cost_gold: cena } : {}),
  });
  const zakaz = (name, x, y, width, height) => ({
    name, x, y, width, height, removable: false, hidden: true,
  });
  const mapa = m => ({
    canvas_size: { width_px: 1280, height_px: 720 },
    playable_area: { width_px: 1040, height_px: 720 },
    track_width_px: 44,
    water_zones: [],
    obstacles: [],
    ...m,
  });

  TD.mapArt = TD.mapArt || {};

  const TAU = Math.PI * 2;
  const PI = Math.PI;
  const OBRYS_ORLOJ = '#1f1712';
  const OBRYS_NEBE = '#1e2c3d';
  const OBRYS_OBR = '#181e1c';

  // ============================================================================
  // SDÍLENÉ POMOCNÉ KRESLICÍ FUNKCE
  // ============================================================================

  /**
   * Nakreslí ozubené kolo orloje (použito v decor, obstacles i live)
   */
  const ozubeneKolo = (ctx, H, x, y, rOut, rIn, zubu, rot, barva, svetla, stred, obrys, lw) => {
    const pts = [];
    const step = TAU / zubu;
    for (let i = 0; i < zubu; i++) {
      const a0 = rot + i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.52;
      const a3 = a0 + step * 0.74;
      pts.push([x + Math.cos(a0) * rIn, y + Math.sin(a0) * rIn]);
      pts.push([x + Math.cos(a1) * rOut, y + Math.sin(a1) * rOut]);
      pts.push([x + Math.cos(a2) * rOut, y + Math.sin(a2) * rOut]);
      pts.push([x + Math.cos(a3) * rIn, y + Math.sin(a3) * rIn]);
    }
    H.poly(ctx, pts, barva, obrys, lw || 1.8);
    if (svetla) {
      H.ellipse(ctx, x - rIn * 0.14, y - rIn * 0.14, rIn * 0.72, rIn * 0.72, svetla);
    }
    H.ellipse(ctx, x, y, rIn * 0.44, rIn * 0.44, stred || '#2b2019', obrys, 1.4);
  };

  /**
   * Nakreslí ostrou hvězdu (pro ciferník orloje, nebeské runy i probuzení obra)
   */
  const hvezda = (ctx, H, x, y, rOut, rIn, cipu, rot, barva, obrys, lw) => {
    const pts = [];
    for (let i = 0; i < cipu * 2; i++) {
      const a = rot + (i * PI) / cipu;
      const r = i % 2 === 0 ? rOut : rIn;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    H.poly(ctx, pts, barva, obrys || null, lw || 0);
  };

  /**
   * Nakreslí nadýchaný bílý obláček shora (Nebeské ostrovy)
   */
  const oblacek = (ctx, H, x, y, r, barva, svetla, obrys) => {
    const laloky = [
      [-r * 0.55, r * 0.12, r * 0.56],
      [r * 0.58, r * 0.14, r * 0.52],
      [-r * 0.22, -r * 0.34, r * 0.54],
      [r * 0.28, -r * 0.28, r * 0.48],
      [0, r * 0.24, r * 0.58],
    ];
    for (const [ox, oy, or] of laloky) {
      H.ellipse(ctx, x + ox, y + oy, or, or * 0.85, barva, obrys || null, obrys ? 1.4 : 0);
    }
    H.ellipse(ctx, x, y, r * 0.82, r * 0.62, barva);
    if (svetla) {
      H.ellipse(ctx, x - r * 0.22, y - r * 0.24, r * 0.52, r * 0.34, svetla);
    }
  };

  /**
   * Nakreslí prastarý mechový kámen / menhir s runou (Spící obr)
   */
  const runovyKamen = (ctx, H, x, y, r, zhar) => {
    H.shadow(ctx, x, y, r * 1.05, r * 0.92);
    const pts = [
      [x - r * 0.85, y - r * 0.42],
      [x - r * 0.25, y - r * 0.95],
      [x + r * 0.62, y - r * 0.78],
      [x + r * 0.95, y + r * 0.08],
      [x + r * 0.48, y + r * 0.88],
      [x - r * 0.58, y + r * 0.82],
    ];
    H.poly(ctx, pts, '#5c6662', OBRYS_OBR, 2.0);
    H.ellipse(ctx, x - r * 0.18, y - r * 0.22, r * 0.54, r * 0.42, '#7d8a84');
    // Chumáček mechu na hraně kamene
    H.ellipse(ctx, x - r * 0.48, y + r * 0.38, r * 0.34, r * 0.24, '#4d7c3f', OBRYS_OBR, 1.0);
    // Vyrytá prastará runa
    const rCol = zhar ? '#38bdf8' : '#2d3835';
    H.line(ctx, [[x, y - r * 0.45], [x, y + r * 0.42]], rCol, zhar ? 2.4 : 1.6);
    H.line(ctx, [[x - r * 0.32, y - r * 0.12], [x, y - r * 0.45], [x + r * 0.32, y - r * 0.12]], rCol, zhar ? 2.2 : 1.5);
    if (zhar) {
      H.line(ctx, [[x, y - r * 0.42], [x, y + r * 0.38]], '#e0f2fe', 1.0);
    }
  };

  // ============================================================================
  // MAPA 1 (MEDIUM): KRÁLOVSKÝ ORLOJ
  // NÁPAD: Při odbití půlnoci (fáze 1) by se všechna ozubená kola mohla na 3 s
  // roztočit pozpátku a mírně posunout slizáky zpět po cestě.
  //
  // Cesta kreslí ležatou osmičku (symbol nekonečna ∞) s přesným 90° křížením
  // kolem dvou obřích otáčejících se soukolí. Cyklus dne a půlnoci se opakuje
  // každých 10 vln a v hodinářské kleci uprostřed čeká Mechanická sova.
  // ============================================================================

  TD.maps.push(mapa({
    id: 'orloj_casu',
    name: 'Královský orloj',
    difficulty: 'medium',
    hint: 'Orloj střídá den a noc, v kleci čeká sova',
    phase_repeat: 10,
    phases: [
      {
        wave: 1,
        name: 'Denní chod orloje',
        note: 'Zlatá kola tikají svižněji a slizáci mírně zrychlí.',
        speed_mult: 1.06,
      },
      {
        wave: 6,
        name: 'Půlnoční odbíjení',
        note: 'Ciferník září měsíčním světlem a slizáci zpomalí.',
        speed_mult: 0.90,
      },
    ],
    // Délka cesty 2395 px, přesné kolmé křížení v bodě [373, 281]
    paths: [
      P(
        [0, 147],
        [210, 147], [236, 152], [258, 165], [274, 182],
        [472, 380], [492, 398], [518, 410], [546, 414],
        [612, 414], [640, 406], [662, 384], [670, 356],
        [670, 206], [662, 178], [640, 156], [612, 148],
        [546, 148], [518, 152], [492, 164], [472, 182],
        [274, 380], [254, 412], [248, 452], [262, 494], [292, 530], [336, 550],
        [1040, 550]
      ),
    ],
    water_zones: [
      voda('Náhon vodního kola', 745, 220, 165, 160),
    ],
    obstacles: [
      zakaz('Sluneční soukolí', 50, 210, 150, 150),
      zakaz('Měsíční ciferník', 495, 220, 120, 120),
      prekazka('Zaseknuté kyvadlo', 745, 95, 85, 75, 500),
      prekazka('Krabice pružin', 330, 50, 85, 65, 450),
      prekazka('Krabice pružin', 565, 605, 85, 70, 450),
      {
        ...prekazka('Mechanická sova', 335, 415, 78, 78, 850),
        break_hits: 20,
        free_wave: 10,
        text: 'Hodinářská sova v kleci. Uvolní se v 10. vlně, výbuchy nebo za zlato.',
        helper: {
          range: 165, every: 2.0, area: 'cil', damage: 3, max: 6,
          splash: 36, stun_s: 0.45,
        },
      },
    ],
  }));

  let orlojJiskry = [];

  TD.mapArt.orloj_casu = {
    colors: [
      { grass: '#8e7d68', wood: '#7a5228', road: '#d9c7a6' }, // Fáze 0: Den
      { grass: '#4a526e', wood: '#3b3769', road: '#9fa6ba' }, // Fáze 1: Půlnoc
    ],
    bare: true,
    water: (ctx, H, z, t) => H.pool(ctx, z, t, H.phase ? { bank: '#8a6a3a', line: OBRYS_ORLOJ, deep: '#0f2350', mid: '#1f3f86', edge: '#5d86d8', wave: '200,220,255', kind: 'flow' }
      : { bank: '#c08a3e', line: OBRYS_ORLOJ, deep: '#1d5f78', mid: '#2f88a0', edge: '#8fd3d6', wave: '245,252,255', kind: 'flow' }),

    decor(ctx, H) {
      orlojJiskry = [];
      const noc = (H.phase || 0) === 1;

      // 1. Ploché mramorové a měděné kruhové intarzie pod křížením orloje
      H.ellipse(ctx, 373, 281, 92, 92, noc ? 'rgba(96, 165, 250, 0.12)' : 'rgba(245, 158, 11, 0.12)', noc ? 'rgba(191, 219, 254, 0.35)' : 'rgba(120, 80, 35, 0.35)', 1.8);
      H.ellipse(ctx, 373, 281, 68, 68, null, noc ? 'rgba(191, 219, 254, 0.25)' : 'rgba(120, 80, 35, 0.25)', 1.2);

      // 2. Ploché mramorové dlaždice a spáry na nádvoří orloje
      H.scatter(24, 22, (x, y) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(H.pick([0, 0.785]));
        H.box(ctx, -14, -14, 28, 28, 3, noc ? 'rgba(30, 41, 59, 0.22)' : 'rgba(255, 248, 232, 0.18)', noc ? 'rgba(148, 163, 184, 0.22)' : 'rgba(68, 52, 34, 0.22)', 1.1);
        ctx.restore();
      });

      // 3. Plochá mosazná rýsovaná kolečka a kompasové růžice v dláždění
      H.scatter(16, 20, (x, y) => {
        const r = H.rnd(7, 13);
        const col = noc ? 'rgba(196, 181, 253, 0.32)' : 'rgba(161, 98, 7, 0.32)';
        H.ellipse(ctx, x, y, r, r, null, col, 1.3);
        H.ellipse(ctx, x, y, r * 0.45, r * 0.45, null, col, 1.0);
        H.line(ctx, [[x - r, y], [x + r, y]], col, 0.9);
        H.line(ctx, [[x, y - r], [x, y + r]], col, 0.9);
      });

      // 4. Drobné spadlé mosazné šroubky, nýty a miniaturní ozubená kolečka
      H.scatter(46, 10, (x, y) => {
        const r = H.rnd(3.0, 5.2);
        const col = H.pick(noc ? ['#cbd5e1', '#fbbf24', '#93c5fd'] : ['#d97706', '#b45309', '#94a3b8']);
        H.ellipse(ctx, x, y, r, r, col, OBRYS_ORLOJ, 1.0);
        H.ellipse(ctx, x, y, r * 0.38, r * 0.38, '#2b2019');
      });

      // 5. Velké hodinářské mosazné sloupky a lucerny v pásu 45 px u horního a dolního okraje
      for (const y0 of [22, 698]) {
        for (let x = 95; x < 955; x += H.rnd(85, 130)) {
          if (H.free(x, y0, 18)) {
            if (H.rnd(0, 1) < 0.55) {
              // Zdobený mosazný sloupek s lucernou (v noci teple září)
              if (noc) H.ellipse(ctx, x, y0, 22, 22, 'rgba(253, 224, 71, 0.24)');
              H.shadow(ctx, x, y0, 15, 15);
              H.ellipse(ctx, x, y0, 14, 14, '#784c24', OBRYS_ORLOJ, 2.0);
              H.ellipse(ctx, x, y0, 9.5, 9.5, '#d97706', OBRYS_ORLOJ, 1.4);
              H.ellipse(ctx, x - 1, y0 - 1, 5.5, 5.5, noc ? '#fef08a' : '#fed7aa');
              H.ellipse(ctx, x - 2, y0 - 2, 2.2, 2.2, '#ffffff');
            } else {
              // Dekorativní ozubené kolo opřené o okraj
              ozubeneKolo(ctx, H, x, y0, 18, 13.5, 8, H.rnd(0, TAU), '#b45309', '#f59e0b', '#3b2b1f', OBRYS_ORLOJ, 1.6);
            }
          }
        }
      }

      // 6. Velké zakázané místo 1: Sluneční soukolí (50, 210, 150 × 150 -> střed 125, 285)
      const lx = 125, ly = 285;
      H.shadow(ctx, lx, ly, 76, 74);
      // Hluboká zapuštěná šachta pro hodinový stroj
      H.ellipse(ctx, lx, ly, 74, 74, '#3a2d24', OBRYS_ORLOJ, 2.5);
      H.ellipse(ctx, lx, ly, 64, 64, '#1c1511', OBRYS_ORLOJ, 1.8);
      // Zlatý okruh ciferníku s 12 hodinovými značkami
      H.ellipse(ctx, lx, ly, 70, 70, null, '#d97706', 3.4);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        H.line(ctx, [
          [lx + Math.cos(a) * 62, ly + Math.sin(a) * 62],
          [lx + Math.cos(a) * 70, ly + Math.sin(a) * 70],
        ], noc ? '#93c5fd' : '#fef08a', i % 3 === 0 ? 2.6 : 1.4);
      }

      // 7. Velké zakázané místo 2: Měsíční ciferník (495, 220, 120 × 120 -> střed 555, 280)
      const rx = 555, ry = 280;
      H.shadow(ctx, rx, ry, 62, 60);
      H.ellipse(ctx, rx, ry, 59, 59, noc ? '#1e293b' : '#3d332c', OBRYS_ORLOJ, 2.4);
      H.ellipse(ctx, rx, ry, 50, 50, noc ? '#0f172a' : '#26201c', OBRYS_ORLOJ, 1.6);
      // Modrý nebeský kruh zvěrokruhu uvnitř ciferníku
      H.ellipse(ctx, rx, ry, 44, 44, noc ? '#1d4ed8' : '#1e3a8a', '#fbbf24', 2.0);
      // Dvanáct zlatých hvězdných značek po obvodu ciferníku
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        H.ellipse(ctx, rx + Math.cos(a) * 38, ry + Math.sin(a) * 38, 2.2, 2.2, '#fde047');
      }

      // 8. Vodní mlýnské kolo u levého břehu náhonu (x=745, y=220..380) naznačující pohon orloje
      H.box(ctx, 730, 268, 18, 64, 4, '#6b4226', OBRYS_ORLOJ, 2.0);
      for (let py = 276; py <= 324; py += 12) {
        H.line(ctx, [[732, py], [746, py]], '#d97706', 2.0);
      }

      // Pozice jisker času kolem křížení a ciferníků (8 jisker -> 16 tvarů v live)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        orlojJiskry.push([373 + Math.cos(a) * 76, 281 + Math.sin(a) * 76, i]);
      }
    },

    live(ctx, H, t) {
      const noc = (H.phase || 0) === 1;
      const rychlost = noc ? 0.35 : 0.72;

      // 1. Plynule se otáčející Sluneční soukolí vlevo (střed 125, 285)
      const a1 = t * rychlost;
      ozubeneKolo(ctx, H, 125, 285, 58, 49, 12, a1, '#d97706', '#fbbf24', '#3a2d24', OBRYS_ORLOJ, 2.0);
      // Čtyři otočné loukotě a zlaté slunce uprostřed
      for (let i = 0; i < 4; i++) {
        const la = a1 + (i * PI) / 2;
        H.line(ctx, [
          [125 + Math.cos(la) * 16, 285 + Math.sin(la) * 16],
          [125 + Math.cos(la) * 46, 285 + Math.sin(la) * 46],
        ], '#b45309', 4.5);
      }
      hvezda(ctx, H, 125, 285, 21, 11, 8, -a1 * 0.6, noc ? '#93c5fd' : '#fde047', OBRYS_ORLOJ, 1.4);
      H.ellipse(ctx, 125, 285, 9, 9, noc ? '#e0f2fe' : '#fffbeb', OBRYS_ORLOJ, 1.4);

      // 2. Měsíční ciferník a hodinové ručičky vpravo (střed 555, 280)
      const a2 = -t * rychlost * 1.15;
      ozubeneKolo(ctx, H, 555, 280, 32, 26, 10, a2, noc ? '#94a3b8' : '#b45309', noc ? '#e2e8f0' : '#f59e0b', '#1e3a8a', OBRYS_ORLOJ, 1.5);
      // Velká minutová a malá hodinová ručička
      const rMin = t * (noc ? 0.5 : 1.1);
      const rHod = t * 0.18 + 1.2;
      H.line(ctx, [[555, 280], [555 + Math.cos(rHod) * 26, 280 + Math.sin(rHod) * 26]], '#fef08a', 4.0);
      H.line(ctx, [[555, 280], [555 + Math.cos(rMin) * 40, 280 + Math.sin(rMin) * 40]], '#ffffff', 2.4);
      // Obíhající zlatý srpek měsíce na okraji ciferníku
      const mx = 555 + Math.cos(rHod + PI) * 34;
      const my = 280 + Math.sin(rHod + PI) * 34;
      H.ellipse(ctx, mx, my, 7.2, 7.2, noc ? '#fef08a' : '#fde68a', OBRYS_ORLOJ, 1.2);
      H.ellipse(ctx, mx + 2.6, my - 1.5, 5.4, 5.4, noc ? '#1d4ed8' : '#1e3a8a');

      // 3. Jemné třpytky času kolem křížení (16 tvarů -> celkem 29 <= 40)
      for (let i = 0; i < orlojJiskry.length; i++) {
        const [jx, jy, idx] = orlojJiskry[i];
        const k = 0.5 + 0.5 * Math.sin(t * 2.3 + idx * 1.4);
        const col = noc ? 'rgba(147,197,253,' : 'rgba(253,224,71,';
        H.ellipse(ctx, jx, jy, 2.5 + k * 3.0, 2.5 + k * 3.0, col + (0.15 + k * 0.25).toFixed(2) + ')');
        H.ellipse(ctx, jx, jy, 1.3, 1.3, 'rgba(255,255,255,' + (0.45 + k * 0.55).toFixed(2) + ')');
      }
    },

    obstacles: {
      // Odstranitelné zaseknuté zlaté kyvadlo
      'Zaseknuté kyvadlo': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.35);
        H.shadow(ctx, 0, 0, 34, 24);
        ozubeneKolo(ctx, H, -18, 0, 15, 11, 8, 0.2, '#b45309', '#f59e0b', '#2b2019', OBRYS_ORLOJ, 1.6);
        H.box(ctx, -16, -3.5, 42, 7, 2, '#92400e', OBRYS_ORLOJ, 1.6);
        H.ellipse(ctx, 22, 0, 14, 14, '#f59e0b', OBRYS_ORLOJ, 2.0);
        H.ellipse(ctx, 19, -3, 8, 7, '#fef08a');
        H.ellipse(ctx, 22, 0, 4.5, 4.5, '#d97706', OBRYS_ORLOJ, 1.1);
        ctx.restore();
      },

      // Odstranitelná dřevěná bedna plná hodinářských pružin a koleček
      'Krabice pružin': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, w * 0.44, h * 0.42);
        H.box(ctx, 6, 6, w - 12, h - 12, 5, '#784c24', OBRYS_ORLOJ, 2.1);
        H.box(ctx, 11, 11, w - 22, h - 22, 3, '#4a2e16', OBRYS_ORLOJ, 1.3);
        ozubeneKolo(ctx, H, cx - 10, cy - 2, 12, 9, 7, 0.4, '#d97706', '#fde047', '#3a2d24', OBRYS_ORLOJ, 1.3);
        ozubeneKolo(ctx, H, cx + 11, cy + 4, 10, 7.5, 6, 0.1, '#94a3b8', '#e2e8f0', '#334155', OBRYS_ORLOJ, 1.3);
        // Svinutá ocelová pružina
        H.ellipse(ctx, cx + 6, cy - 8, 8, 8, null, '#cbd5e1', 1.8);
        H.ellipse(ctx, cx + 6, cy - 8, 4.5, 4.5, null, '#e2e8f0', 1.4);
      },

      // Zavřený pomocník: Mechanická sova v mosazné hodinářské kleci (praskani 0..3)
      'Mechanická sova': (ctx, H, w, h, praskani) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 36, 35);
        // Dřevěno-mosazná základna klece
        H.ellipse(ctx, cx, cy, 35, 35, '#784c24', OBRYS_ORLOJ, 2.2);
        H.ellipse(ctx, cx, cy, 29, 29, '#2b2019', OBRYS_ORLOJ, 1.6);
        // Silueta schoulené mechanické sovy uvnitř klece
        H.ellipse(ctx, cx, cy, 17, 15, '#b45309', OBRYS_ORLOJ, 1.8);
        H.ellipse(ctx, cx + 2, cy, 10, 10, '#d97706', OBRYS_ORLOJ, 1.4);
        // Velké zářivé jantarové čočky očí sovy
        for (const dy of [-4.5, 4.5]) {
          H.ellipse(ctx, cx + 7, cy + dy, 3.6, 3.6, '#fde047', OBRYS_ORLOJ, 1.1);
          H.ellipse(ctx, cx + 7.8, cy + dy, 1.5, 1.5, '#111111');
        }
        // Klenuté zlaté mříže klece (při praskani 1..3 se postupně rozlamují)
        const mrize = 8;
        for (let i = 0; i < mrize; i++) {
          const a = (i / mrize) * TAU + 0.2;
          const zlomena = i < praskani * 2;
          const delka = zlomena ? 16 : 33;
          H.line(ctx, [
            [cx + Math.cos(a) * 6, cy + Math.sin(a) * 6],
            [cx + Math.cos(a) * delka, cy + Math.sin(a) * delka],
          ], '#fbbf24', 2.4);
          H.line(ctx, [
            [cx + Math.cos(a) * 6, cy + Math.sin(a) * 6],
            [cx + Math.cos(a) * delka, cy + Math.sin(a) * delka],
          ], OBRYS_ORLOJ, 0.8);
        }
        // Korunka klece uprostřed
        H.ellipse(ctx, cx, cy, 7.5, 7.5, '#f59e0b', OBRYS_ORLOJ, 1.6);
        H.ellipse(ctx, cx - 1.5, cy - 1.5, 2.8, 2.2, '#fffbeb');
      },
    },

    helpers: {
      // Uvolněná Mechanická sova (průměr ~48 px, natočená doprava, bez H.rnd a H.blob)
      'Mechanická sova': (ctx, H, s) => {
        const k = s.k;
        const flap = Math.sin(s.t * 4.5) * 2.2 + (1 - k) * 6.5;

        // Zářivý zlatý hodinářský paprsek a rázová vlna v místě dopadu při útoku
        if (k < 1) {
          const d = Math.max(24, s.dist || 95);
          const a1 = (0.7 * (1 - k)).toFixed(2);
          ctx.save();
          ctx.rotate(s.ang);
          H.line(ctx, [[16, 0], [d, 0]], 'rgba(251, 191, 36,' + a1 + ')', 6 * (1 - k) + 2);
          H.line(ctx, [[16, 0], [d, 0]], 'rgba(255, 251, 235,' + (1 - k).toFixed(2) + ')', 2.2);
          const rSp = 12 + k * 28;
          H.ellipse(ctx, d, 0, rSp, rSp, 'rgba(253, 224, 71,' + (0.26 * (1 - k)).toFixed(2) + ')', 'rgba(254, 240, 138,' + a1 + ')', 2.2);
          ctx.restore();
        }

        H.shadow(ctx, 0, 0, 23, 21);
        ctx.rotate(s.ang);

        // Ocasní mosazná pera vzadu (-X)
        H.poly(ctx, [[-8, -5], [-21, -9], [-18, 0], [-21, 9], [-8, 5]], '#92400e', OBRYS_ORLOJ, 1.8);
        H.poly(ctx, [[-10, -3], [-18, -5], [-16, 0], [-18, 5], [-10, 3]], '#f59e0b');

        // Roztažená mechanická křídla s lamelami ze zlata a oceli
        for (const sd of [-1, 1]) {
          H.poly(ctx, [
            [4, sd * 6],
            [11, sd * (16 + flap * 0.4)],
            [2, sd * (23 + flap * 0.5)],
            [-8, sd * (19 + flap * 0.3)],
            [-12, sd * 8],
          ], '#b45309', OBRYS_ORLOJ, 2.0);
          H.poly(ctx, [
            [3, sd * 8],
            [8, sd * (15 + flap * 0.35)],
            [1, sd * (19 + flap * 0.4)],
            [-6, sd * 11],
          ], '#fbbf24');
          // Nýty v křídle
          H.ellipse(ctx, 2, sd * 12, 1.6, 1.6, '#fef08a', OBRYS_ORLOJ, 0.8);
          H.ellipse(ctx, -4, sd * 14, 1.4, 1.4, '#cbd5e1', OBRYS_ORLOJ, 0.8);
        }

        // Kulatý mosazný trup s malým točícím se kolečkem na zádech
        H.ellipse(ctx, -1, 0, 14, 11.5, '#d97706', OBRYS_ORLOJ, 2.1);
        H.ellipse(ctx, -3, -2.5, 8.5, 5.5, '#fde68a');
        ozubeneKolo(ctx, H, -5, 0, 6.2, 4.5, 6, s.t * 2.5, '#cbd5e1', '#ffffff', '#78350f', OBRYS_ORLOJ, 1.1);

        // Soví hlava, zlatý zobáček, ušní štětičky a zářivé čočky očí
        H.ellipse(ctx, 8.5, 0, 8.5, 9.5, '#f59e0b', OBRYS_ORLOJ, 2.0);
        H.ellipse(ctx, 6.8, -2.2, 4.8, 4.2, '#fef08a');
        // Ušní štětičky sovy
        H.poly(ctx, [[5, -7], [0, -12.5], [9, -8.5]], '#b45309', OBRYS_ORLOJ, 1.4);
        H.poly(ctx, [[5, 7], [0, 12.5], [9, 8.5]], '#b45309', OBRYS_ORLOJ, 1.4);
        // Zobák
        H.poly(ctx, [[15.5, -2.5], [21.0, 0], [15.5, 2.5]], '#fde047', OBRYS_ORLOJ, 1.3);
        // Velké světelné oči sovy
        for (const dy of [-4.0, 4.0]) {
          H.ellipse(ctx, 13.0, dy, 3.2, 3.0, '#fef08a', OBRYS_ORLOJ, 1.2);
          H.ellipse(ctx, 13.8, dy, 1.3, 1.3, '#0284c7');
          H.ellipse(ctx, 12.8, dy - 0.8, 0.7, 0.7, '#ffffff');
        }
      },
    },
  };

  // ============================================================================
  // MAPA 2 (HARD): NEBESKÉ OSTROVY
  // NÁPAD: Věže postavené na nebeských ostrovech by během fáze Nebeský vichr
  // mohly získat +15 % k dostřelu díky silnému proudění vzduchu.
  //
  // Plovoucí mramorové ostrovy vysoko v oblacích se dvěma cestami. V první fázi
  // je otevřená jen jižní cesta a jižní ledovec unese pozemní věže; v 10. vlně
  // ledovec roztaje a otevře se severní ostrovní cesta. Uprostřed čeká zakletý
  // Oblačný gryf v mramorové soše.
  // ============================================================================

  // Zálivy nebe vykousnuté do okrajů ostrova: box = kde se nedá stavět, side = okraj, ze kterého záliv vede
  const NEBE = [
    { name: 'Větrná průrva', side: 'l', box: [0, 235, 150, 190] },
    { name: 'Oblačná propast', side: 'r', box: [845, 515, 195, 205] },
    { name: 'Nebe', side: 't', box: [235, 0, 165, 64] },
    { name: 'Nebe', side: 't', box: [745, 0, 110, 82] },
    { name: 'Nebe', side: 'b', box: [235, 612, 175, 108] },
    { name: 'Nebe', side: 'r', box: [935, 205, 105, 140] },
  ];
  // Obrys souše: úzký pruh nebe podél okrajů, zálivy a celá země u vchodů a hradů
  const obrysSouse = () => {
    const konce = { l: [105, 630], r: [115, 430], t: [], b: [] };
    const hloubka = (side, s) => {
      if (konce[side].some(y => Math.abs(y - s) < 72)) return -8;
      let d = 8 + Math.sin(s * 0.045 + side.charCodeAt(0)) * 3 + Math.sin(s * 0.11) * 1.5;
      for (const n of NEBE) if (n.side === side) {
        const [x, y, w, h] = n.box, svisle = side === 'l' || side === 'r', od = svisle ? y : x, del = svisle ? h : w, hl = svisle ? w : h, k = (s - od) / del;
        if (k <= 0 || k >= 1) continue;
        const kraj = n.name === 'Oblačná propast' ? Math.min(1, k * 5) : Math.min(1, k * 5, (1 - k) * 5);   // propast sahá až do rohu
        d = Math.max(d, hl * (0.93 + Math.sin(s * 0.09) * 0.04) * Math.sqrt(kraj * (2 - kraj)));
      }
      return d;
    };
    const b = [], roh = 1040 - hloubka('r', 719);
    for (let x = 0; x <= 1040; x += 8) b.push([x, hloubka('t', x)]);
    for (let y = 8; y <= 712; y += 8) b.push([1040 - hloubka('r', y), y]);
    for (let x = 1040; x >= 0; x -= 8) if (x < roh) b.push([x, 720 - hloubka('b', x)]);
    for (let y = 712; y >= 8; y -= 8) b.push([hloubka('l', y), y]);
    return b;
  };
  const kresliNebe = (ctx, H) => {
    const zeme = obrysSouse(), cara = dy => { zeme.forEach(([x, y], i) => i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy)); ctx.closePath(); };
    ctx.save();
    ctx.beginPath(); ctx.rect(-20, -20, H.W + 40, H.H + 40); cara(0); ctx.clip('evenodd');
    const g = ctx.createLinearGradient(0, 0, 0, H.H); g.addColorStop(0, '#3f9fe0'); g.addColorStop(1, '#8fd0f5');
    ctx.fillStyle = g; ctx.fillRect(0, 0, H.W, H.H);
    for (const n of NEBE) { const [x, y, w, h] = n.box; for (const [u, v, r] of [[0.3, 0.3, 0.2], [0.7, 0.62, 0.24], [0.35, 0.85, 0.17]]) oblacek(ctx, H, x + w * u, y + h * v, Math.min(w, h) * r, 'rgba(255,255,255,0.75)', '#ffffff'); }
    for (const [dy, barva] of [[20, '#64748b'], [11, '#94a3b8']]) { ctx.beginPath(); cara(dy); ctx.fillStyle = barva; ctx.fill(); ctx.strokeStyle = OBRYS_NEBE; ctx.lineWidth = 2; ctx.stroke(); }   // skála pod ostrovem
    ctx.restore();
    ctx.beginPath(); cara(0); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = OBRYS_NEBE; ctx.lineWidth = 2.4; ctx.stroke();
  };

  TD.maps.push(mapa({
    id: 'nebeske_ostrovy',
    name: 'Nebeské ostrovy',
    difficulty: 'hard',
    hint: 'Led taje v oblacích a otevře severní ostrov',
    phases: [
      {
        wave: 1,
        name: 'Mrazivé výšiny',
        note: 'Vede jen jižní cesta. Nebeský ledovec je zamrzlý a unese pozemní věže.',
        open_paths: [0],
      },
      {
        wave: 10,
        name: 'Obleva v oblacích',
        note: 'Ledovec roztaje! Pozemní věže na něm se potopí a otevře se severní cesta.',
        open_paths: [0, 1],
        speed_mult: 1.00,
      },
      {
        wave: 22,
        name: 'Nebeský vichr',
        note: 'Silný vítr popožene slizáky a na severu spadne starý obelisk.',
        open_paths: [0, 1],
        speed_mult: 1.10,
      },
    ],
    // Cesta 0 (jižní ostrovy) ~ 1568 px, Cesta 1 (severní ostrovy) ~ 1524 px
    paths: [
      P(
        [0, 630],
        [150, 630], [175, 624], [194, 605], [200, 580],
        [200, 470], [206, 445], [225, 426], [250, 420],
        [395, 420], [420, 426], [439, 445], [445, 470],
        [445, 600], [451, 625], [470, 644], [495, 650],
        [745, 650], [770, 644], [789, 625], [795, 600],
        [795, 480], [801, 455], [820, 436], [845, 430],
        [1040, 430]
      ),
      P(
        [0, 105],
        [160, 105], [185, 111], [204, 130], [210, 155],
        [210, 205], [216, 230], [235, 249], [260, 255],
        [370, 255], [395, 249], [414, 230], [420, 205],
        [420, 140], [426, 115], [445, 96], [470, 90],
        [660, 90], [685, 96], [704, 115], [710, 140],
        [710, 225], [716, 250], [735, 269], [760, 275],
        [835, 275], [860, 269], [879, 250], [885, 225],
        [885, 165], [891, 140], [910, 121], [935, 115],
        [1040, 115]
      ),
    ],
    water_zones: [
      voda('Nebeská tůň', 485, 145, 165, 125),
      { ...voda('Nebeský ledovec', 505, 470, 215, 125), frozen_in: [0] },
    ],
    obstacles: [
      ...NEBE.map(n => zakaz(n.name, ...n.box)),
      prekazka('Mramorový oblouk', 695, 318, 90, 65, 600),
      { ...prekazka('Spadlý obelisk', 278, 92, 76, 76, 550), in: [2] },
      {
        ...prekazka('Oblačný gryf', 275, 300, 74, 74, 1100),
        break_hits: 26,
        text: 'Zkamenělý oblačný gryf. Osvoboď ho výbuchy nebo zlatem.',
        helper: {
          range: 170, every: 2.3, area: 'okoli', damage: 3, max: 9,
          slow_pct: 0.35, slow_s: 2.2,
        },
      },
    ],
  }));

  let nebeMraky = [];

  TD.mapArt.nebeske_ostrovy = {
    weather: ['winter', null, null],
    colors: [
      { grass: '#cfdce6', wood: '#5a8ab0', road: '#91a4b8' }, // Fáze 0: Mrazivé výšiny
      { grass: '#dce3d5', wood: '#4d9685', road: '#b8a88a' }, // Fáze 1: Obleva v oblacích
      { grass: '#d2dbe3', wood: '#437c8f', road: '#a69a86' }, // Fáze 2: Nebeský vichr
    ],
    bare: true,
    water: (ctx, H, z, t) => H.pool(ctx, z, t, { bank: '#f1f5f9', line: OBRYS_NEBE, deep: '#3aa6c9', mid: '#63c5dd', edge: '#c9f1f7', wave: '255,255,255', kind: 'glow' }),

    decor(ctx, H) {
      nebeMraky = [];
      const ph = H.phase || 0;
      kresliNebe(ctx, H);

      // 1. Ploché mramorové desky a světlé nebeské žíly na ostrovech
      H.scatter(28, 20, (x, y) => {
        H.blob(ctx, x, y, H.rnd(18, 34), H.rnd(11, 20), H.pick([
          'rgba(255, 255, 255, 0.24)',
          'rgba(125, 211, 252, 0.16)',
          'rgba(254, 240, 138, 0.14)',
        ]));
      });

      // 2. Ploché antické dlaždice se zlatou linkou
      H.scatter(16, 22, (x, y) => {
        H.box(ctx, x - 11, y - 11, 22, 22, 3, 'rgba(248, 250, 252, 0.32)', 'rgba(217, 119, 6, 0.35)', 1.2);
        H.ellipse(ctx, x, y, 4, 4, 'rgba(253, 224, 71, 0.35)');
      });

      // 3. Drobné ploché nebeské květy a modré hvězdničky
      H.scatter(46, 10, (x, y) => {
        const r = H.rnd(3.0, 5.2);
        const col = ph === 0 ? H.pick(['#bae6fd', '#ffffff', '#7dd3fc']) : H.pick(['#38bdf8', '#fef08a', '#f472b6', '#ffffff']);
        hvezda(ctx, H, x, y, r, r * 0.45, 5, H.rnd(0, TAU), col, OBRYS_NEBE, 0.85);
        H.ellipse(ctx, x, y, r * 0.32, r * 0.32, '#f59e0b');
      });

      // 4. Jemné mrazivé krystalky po obvodu ledovce v 0. fázi
      if (ph === 0) {
        H.box(ctx, 500, 465, 225, 135, 12, null, 'rgba(186, 230, 253, 0.65)', 2.4);
      }

      // 5. Bílé antické sloupy a zlaté větrné korouhve v pásu 45 px u okrajů
      for (const y0 of [22, 698]) {
        for (let x = 90; x < 950; x += H.rnd(82, 130)) {
          if (H.free(x, y0, 18)) {
            if (H.rnd(0, 1) < 0.6) {
              // Mramorový sloup shora se zlatou hlavicí
              H.shadow(ctx, x, y0, 15, 15);
              H.ellipse(ctx, x, y0, 14, 14, '#e2e8f0', OBRYS_NEBE, 2.0);
              H.ellipse(ctx, x - 1.5, y0 - 1.5, 10.5, 10.5, '#ffffff', '#cbd5e1', 1.1);
              H.ellipse(ctx, x, y0, 6.2, 6.2, '#f59e0b', OBRYS_NEBE, 1.3);
              H.ellipse(ctx, x - 1.4, y0 - 1.4, 2.4, 2.0, '#fef08a');
            } else {
              // Nadýchaný okrajový obláček dotýkající se kraje ostrova
              oblacek(ctx, H, x, y0, H.rnd(16, 22), '#e0f2fe', '#ffffff', OBRYS_NEBE);
            }
          }
        }
      }

      // 6. Skryté zakázané místo 1: Větrná průrva — nebe u levého okraje (kreslí kresliNebe)
      const px = 85, py = 330;
      // Hluboké mraky pod ostrovem
      oblacek(ctx, H, px - 10, py - 24, 18, 'rgba(255,255,255,0.72)', '#ffffff');
      oblacek(ctx, H, px + 14, py + 26, 16, 'rgba(240,249,255,0.68)', '#ffffff');

      // 7. Skryté zakázané místo 2: Oblačná propast — velký nebeský záliv v rohu (kreslí kresliNebe)
      const qx = 930, qy = 597;
      // Zlomený zlatý balkonek vyčnívající nad oblačnou propast
      H.box(ctx, qx - 76, qy - 16, 28, 32, 4, '#f8fafc', OBRYS_NEBE, 1.8);
      H.box(ctx, qx - 72, qy - 12, 20, 24, 2, '#fde68a', OBRYS_NEBE, 1.1);
      oblacek(ctx, H, qx + 12, qy - 18, 22, 'rgba(255,255,255,0.78)', '#ffffff');
      oblacek(ctx, H, qx - 14, qy + 24, 19, 'rgba(240,249,255,0.70)', '#ffffff');

      // Pozice pro plynoucí obláčky a větrné proudy v live (max 24 tvarů <= 40)
      nebeMraky = [
        [px, py - 8, 12, 0.8], [px + 6, py + 22, 10, 1.2],
        [qx - 6, qy - 14, 15, 0.7], [qx + 18, qy + 20, 13, 1.1],
        [540, 205, 11, 0.9], [600, 535, 12, 1.0],
      ];
    },

    live(ctx, H, t) {
      const ph = H.phase || 0;
      const vichr = ph >= 2 ? 2.1 : 1.0;

      // 1. Plynoucí drobné bílé obláčky nad průrvami a hladinami (18 tvarů)
      for (let i = 0; i < nebeMraky.length; i++) {
        const [x, y, r, sp] = nebeMraky[i];
        const dx = Math.sin(t * 0.45 * sp * vichr + i * 1.7) * 16;
        const dy = Math.cos(t * 0.35 * sp + i * 1.3) * 6;
        H.ellipse(ctx, x + dx, y + dy, r, r * 0.65, 'rgba(255,255,255,0.52)');
        H.ellipse(ctx, x + dx - r * 0.4, y + dy + 1, r * 0.65, r * 0.5, 'rgba(255,255,255,0.58)');
        H.ellipse(ctx, x + dx + r * 0.42, y + dy + 1, r * 0.6, r * 0.48, 'rgba(240,249,255,0.55)');
      }

      // 2. Jemné proudnice nebeského větru (ve fázi Nebeský vichr výraznější a rychlejší — 12 tvarů)
      const pocet = ph >= 2 ? 6 : 3;
      for (let i = 0; i < pocet; i++) {
        const p = (t * (0.28 * vichr) + i * 0.19) % 1;
        const wx = 120 + p * 800;
        const wy = 90 + ((i * 107) % 540) + Math.sin(t * 2 + i) * 8;
        const a = (Math.sin(p * PI) * (ph >= 2 ? 0.55 : 0.32)).toFixed(2);
        H.line(ctx, [[wx - 22, wy], [wx, wy - 4], [wx + 24, wy]], 'rgba(255,255,255,' + a + ')', ph >= 2 ? 2.2 : 1.5);
        H.ellipse(ctx, wx + 25, wy, 2.2, 2.2, 'rgba(254,240,138,' + a + ')');
      }
    },

    obstacles: {
      // Odstranitelný zřícený mramorový oblouk se zlatými ornamenty
      'Mramorový oblouk': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 40, 26);
        H.box(ctx, 8, 10, 20, h - 20, 4, '#cbd5e1', OBRYS_NEBE, 2.0);
        H.box(ctx, w - 28, 10, 20, h - 20, 4, '#cbd5e1', OBRYS_NEBE, 2.0);
        H.box(ctx, 14, cy - 12, w - 28, 24, 6, '#f8fafc', OBRYS_NEBE, 2.1);
        H.box(ctx, 18, cy - 8, w - 36, 9, 3, '#ffffff');
        H.box(ctx, cx - 10, cy - 13, 20, 26, 3, '#f59e0b', OBRYS_NEBE, 1.5);
        hvezda(ctx, H, cx, cy, 6.5, 3.0, 4, 0, '#fef08a', OBRYS_NEBE, 1.0);
      },

      // Spadlý zlatobílý obelisk (objeví se v 22. vlně)
      'Spadlý obelisk': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(0.42);
        H.shadow(ctx, 0, 0, 32, 18);
        H.poly(ctx, [[-30, -11], [16, -13], [33, 0], [16, 13], [-30, 11]], '#e2e8f0', OBRYS_NEBE, 2.1);
        H.poly(ctx, [[-26, -7], [14, -9], [28, 0], [14, 0], [-26, -1]], '#ffffff');
        H.poly(ctx, [[16, -12], [32, 0], [16, 12], [20, 0]], '#fbbf24', OBRYS_NEBE, 1.4);
        H.line(ctx, [[-16, 0], [10, 0]], '#38bdf8', 2.2);
        ctx.restore();
      },

      // Zavřený pomocník: Zkamenělý Oblačný gryf v mramoru (praskani 0..3)
      'Oblačný gryf': (ctx, H, w, h, praskani) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 34, 32);
        // Osmiboký nebeský podstavec sochy
        const pod = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + PI / 8;
          pod.push([cx + Math.cos(a) * 33, cy + Math.sin(a) * 33]);
        }
        H.poly(ctx, pod, '#cbd5e1', OBRYS_NEBE, 2.2);
        H.ellipse(ctx, cx, cy, 24, 24, '#e2e8f0', OBRYS_NEBE, 1.4);
        // Zkamenělá složená křídla a tělo sochy gryfa
        for (const sd of [-1, 1]) {
          H.ellipse(ctx, cx - 2, cy + sd * 13, 15, 7.5, '#94a3b8', OBRYS_NEBE, 1.7, sd * 0.25);
        }
        H.ellipse(ctx, cx, cy, 15, 11, '#cbd5e1', OBRYS_NEBE, 1.8);
        H.ellipse(ctx, cx + 10, cy, 8, 7.5, '#e2e8f0', OBRYS_NEBE, 1.7);
        H.poly(ctx, [[cx + 16, cy - 3], [cx + 23, cy], [cx + 16, cy + 3]], '#fbbf24', OBRYS_NEBE, 1.3);
        // Praskliny v kameni (při praskani 1..3 prosvítá azurové světlo)
        for (let i = 0; i < praskani * 2; i++) {
          const a = i * 1.1 + 0.5;
          H.line(ctx, [
            [cx + Math.cos(a) * 6, cy + Math.sin(a) * 6],
            [cx + Math.cos(a + 0.2) * 18, cy + Math.sin(a + 0.2) * 18],
            [cx + Math.cos(a - 0.1) * 29, cy + Math.sin(a - 0.1) * 29],
          ], '#38bdf8', 2.2);
          H.line(ctx, [
            [cx + Math.cos(a) * 6, cy + Math.sin(a) * 6],
            [cx + Math.cos(a + 0.2) * 18, cy + Math.sin(a + 0.2) * 18],
            [cx + Math.cos(a - 0.1) * 29, cy + Math.sin(a - 0.1) * 29],
          ], OBRYS_NEBE, 0.9);
        }
      },
    },

    helpers: {
      // Uvolněný Oblačný gryf (průměr ~52 px, natočený doprava, bez H.rnd a H.blob)
      'Oblačný gryf': (ctx, H, s) => {
        const k = s.k;
        const wingSwing = Math.sin(s.t * 4.2) * 2.5 + (1 - k) * 9.0;

        // Větrný náraz kolem celého gryfa při útoku (area: 'okoli')
        if (k < 1) {
          const rV = 30 + k * 130;
          const a1 = (0.72 * (1 - k)).toFixed(2);
          const a2 = (0.35 * (1 - k)).toFixed(2);
          H.ellipse(ctx, 0, 0, rV, rV, 'rgba(186, 230, 253,' + (0.14 * (1 - k)).toFixed(2) + ')', 'rgba(224, 242, 254,' + a1 + ')', 3.6);
          H.ellipse(ctx, 0, 0, rV * 0.72, rV * 0.72, null, 'rgba(253, 224, 71,' + a2 + ')', 2.0);
        }

        H.shadow(ctx, 0, 0, 24, 22);
        ctx.rotate(s.ang);

        // Lví ocas se zlatou štětkou vzadu (-X)
        H.line(ctx, [[-12, 0], [-20, Math.sin(s.t * 3.5) * 4], [-26, Math.sin(s.t * 3.5) * 6]], '#d97706', 3.4);
        H.ellipse(ctx, -26, Math.sin(s.t * 3.5) * 6, 4.2, 3.0, '#fbbf24', OBRYS_NEBE, 1.3);

        // Mohutná bílozlatá orlí křídla gryfa
        for (const sd of [-1, 1]) {
          H.poly(ctx, [
            [6, sd * 6],
            [12, sd * (18 + wingSwing * 0.5)],
            [3, sd * (25 + wingSwing * 0.6)],
            [-6, sd * (22 + wingSwing * 0.4)],
            [-12, sd * (15 + wingSwing * 0.25)],
            [-11, sd * 6],
          ], '#f8fafc', OBRYS_NEBE, 2.0);
          H.poly(ctx, [
            [4, sd * 7],
            [9, sd * (16 + wingSwing * 0.4)],
            [1, sd * (20 + wingSwing * 0.45)],
            [-7, sd * 10],
          ], '#bae6fd');
          // Zlaté náběžné peří křídla
          H.line(ctx, [[5, sd * 7], [11, sd * (17 + wingSwing * 0.45)]], '#f59e0b', 2.4);
        }

        // Lví přední tlapy připravené k výpadu vpředu
        const lunge = (1 - k) * 5;
        for (const sd of [-1, 1]) {
          H.ellipse(ctx, 13 + lunge, sd * 9.5, 5.5, 3.8, '#f59e0b', OBRYS_NEBE, 1.6);
          H.ellipse(ctx, 14 + lunge, sd * 9.5, 2.8, 1.8, '#fef08a');
        }

        // Zlaté lví tělo a bílý opeřený hrudník
        H.ellipse(ctx, -3, 0, 14, 9.5, '#d97706', OBRYS_NEBE, 2.0);
        H.ellipse(ctx, -4, -2, 8.5, 4.5, '#fbbf24');
        H.ellipse(ctx, 5, 0, 10, 8.5, '#f8fafc', OBRYS_NEBE, 1.8);

        // Orlí hlava se zlatým zobákem, ušima a blankytnou čelenkou
        H.ellipse(ctx, 11.5, 0, 7.2, 6.8, '#ffffff', OBRYS_NEBE, 1.9);
        H.poly(ctx, [[7, -5.5], [1, -9.5], [10, -6.5]], '#f8fafc', OBRYS_NEBE, 1.3);
        H.poly(ctx, [[7, 5.5], [1, 9.5], [10, 6.5]], '#f8fafc', OBRYS_NEBE, 1.3);
        H.poly(ctx, [[17.5, -2.6], [24.5, 0], [17.5, 2.6]], '#fbbf24', OBRYS_NEBE, 1.4);
        for (const dy of [-3.2, 3.2]) {
          H.ellipse(ctx, 14.5, dy, 1.7, 1.6, '#0284c7', OBRYS_NEBE, 0.8);
          H.ellipse(ctx, 14.2, dy - 0.5, 0.6, 0.6, '#ffffff');
        }
      },
    },
  };

  // ============================================================================
  // MAPA 3 (EXTREME): SPÍCÍ OBR
  // NÁPAD: Při probuzení titána (15. vlna) by jeho kamenná pěst mohla jednou
  // za 3 vlny udeřit do země a na 1.5 s omráčit všechny slizáky na mapě.
  //
  // Dvě krátké nebezpečné cesty obíhají obrovského zkamenělého kamenného titána
  // ležícího v prastarém kaňonu. V 15. vlně se titán probudí: jeho runy vzplanou,
  // východní zamrzlá tůň roztaje (věže se potopí) a uvolní se Runový duch!
  // ============================================================================

  TD.maps.push(mapa({
    id: 'spici_obr',
    name: 'Spící obr',
    difficulty: 'extreme',
    hint: 'Titán se v 15. vlně probudí a rozpustí led',
    phases: [
      {
        wave: 1,
        name: 'Klidný spánek obra',
        note: 'Runy na titánovi dřímají. Východní runová tůň je zamrzlá a unese věže.',
      },
      {
        wave: 15,
        name: 'Probuzení titána',
        note: 'Runy se rozžhaví, východní tůň roztaje (věže na ní se potopí) a vyjde Runový duch!',
        speed_mult: 1.08,
      },
      {
        wave: 28,
        name: 'Hněv prastarých run',
        note: 'Sálající energie titána ještě víc zrychlí slizáky na obou cestách.',
        speed_mult: 1.14,
      },
    ],
    // Cesta 0 (horní kolem koruny obra) a cesta 1 (dolní pod tělem obra): 1250 a 1270 px
    paths: [
      P(
        [0, 170],
        [160, 170], [185, 164], [204, 145], [210, 120],
        [216, 102], [232, 92], [255, 90],
        [525, 90], [550, 96], [569, 115], [575, 140],
        [575, 200], [581, 225], [600, 244], [625, 250],
        [750, 250], [775, 244], [794, 225], [800, 200],
        [806, 180], [822, 166], [845, 160],
        [1040, 160]
      ),
      P(
        [0, 550],
        [205, 550], [230, 544], [249, 525], [255, 500],
        [261, 476], [278, 460], [302, 455],
        [480, 455], [505, 461], [524, 480], [530, 505],
        [530, 575], [536, 600], [555, 619], [580, 625],
        [765, 625], [790, 619], [809, 600], [815, 575],
        [821, 554], [838, 540], [862, 535],
        [1040, 535]
      ),
    ],
    water_zones: [
      voda('Slzy titána', 50, 260, 165, 185),
      { ...voda('Runová tůň', 855, 285, 145, 155), frozen_in: [0] },
    ],
    obstacles: [
      zakaz('Spící titán', 275, 195, 250, 210),
      zakaz('Kamenná pěst titána', 605, 310, 170, 125),
      prekazka('Runová pečeť', 355, 505, 85, 75, 550),
      prekazka('Runová pečeť', 630, 95, 90, 80, 600),
      {
        ...prekazka('Runový duch', 600, 485, 80, 80, 950),
        break_hits: 24,
        free_wave: 15,
        text: 'Strážce titána. Probudí se v 15. vlně, výbuchy nebo za zlato.',
        helper: {
          range: 170, every: 2.1, area: 'cil', damage: 4, max: 7,
          splash: 42, stun_s: 0.5,
        },
      },
    ],
  }));

  let obrJiskry = [];

  TD.mapArt.spici_obr = {
    colors: [
      { grass: '#53685e', wood: '#3a5746', road: '#b8aa95' }, // Fáze 0: Spánek
      { grass: '#475c61', wood: '#2f5254', road: '#a89f93' }, // Fáze 1: Probuzení
      { grass: '#3d4f5c', wood: '#264452', road: '#9b9694' }, // Fáze 2: Hněv run
    ],
    bare: true,
    water: (ctx, H, z, t) => H.pool(ctx, z, t, { bank: '#6c7975', line: OBRYS_OBR, deep: '#0f3d46', mid: '#1d6570', edge: '#58b3ad', wave: H.phase >= 2 ? '253,224,130' : '170,240,255', kind: 'glow' }),

    decor(ctx, H) {
      obrJiskry = [];
      const ph = H.phase || 0;
      const bdi = ph >= 1;
      const hnev = ph >= 2;
      const runaBarva = hnev ? '#fbbf24' : '#38bdf8';
      const runaAura = hnev ? 'rgba(251, 191, 36, 0.25)' : 'rgba(56, 189, 248, 0.22)';

      // 1. Ploché mechové a žulové skvrny na dně kaňonu
      H.scatter(28, 22, (x, y) => {
        H.blob(ctx, x, y, H.rnd(18, 34), H.rnd(12, 22), H.pick([
          'rgba(74, 124, 68, 0.18)',
          'rgba(30, 41, 38, 0.20)',
          bdi ? 'rgba(56, 189, 248, 0.12)' : 'rgba(148, 163, 155, 0.14)',
        ]));
      });

      // 2. Ploché pukliny v podloží (po probuzení obra některé slabě září)
      H.scatter(22, 18, (x, y, i) => {
        const a = H.rnd(0, TAU);
        const l1 = H.rnd(10, 18), l2 = H.rnd(9, 16);
        const x2 = x + Math.cos(a) * l1, y2 = y + Math.sin(a) * l1;
        const x3 = x2 + Math.cos(a + H.rnd(-0.7, 0.7)) * l2;
        const y3 = y2 + Math.sin(a + H.rnd(-0.7, 0.7)) * l2;
        const zhave = bdi && i % 3 === 0;
        H.line(ctx, [[x, y], [x2, y2], [x3, y3]], zhave ? runaBarva : 'rgba(24, 30, 28, 0.42)', zhave ? 2.0 : 1.3);
      });

      // 3. Ploché kamenné kruhy s runami vyrytými do půdy
      H.scatter(12, 24, (x, y) => {
        H.ellipse(ctx, x, y, 10, 10, 'rgba(40, 50, 48, 0.30)', bdi ? runaBarva : 'rgba(24, 30, 28, 0.45)', 1.2);
        H.line(ctx, [[x - 4, y], [x + 4, y]], bdi ? runaBarva : 'rgba(180, 195, 190, 0.45)', 1.2);
        H.line(ctx, [[x, y - 4], [x, y + 4]], bdi ? runaBarva : 'rgba(180, 195, 190, 0.45)', 1.2);
      });

      // 4. Drobné ploché oblázky a lesní kvítky
      H.scatter(46, 9, (x, y) => {
        const r = H.rnd(2.6, 4.8);
        H.ellipse(ctx, x, y, r, r * 0.82, H.pick(['#94a3b8', '#64748b', '#a3e635', '#fef08a']), OBRYS_OBR, 0.95);
      });

      // 5. Staré runové menhiry v pásu 45 px u horního a dolního okraje
      for (const y0 of [22, 698]) {
        for (let x = 90; x < 955; x += H.rnd(85, 130)) {
          if (H.free(x, y0, 18)) {
            runovyKamen(ctx, H, x, y0, H.rnd(14, 21), bdi && H.rnd(0, 1) < 0.6);
          }
        }
      }

      // 6. MONUMENTÁLNÍ DOMINANTA 1: Spící titán (275, 195, 250 × 210)
      // Hlava s korunou a plnovousem vlevo + široká runová hruď vpravo
      const tx = 400, ty = 300;
      if (bdi) {
        H.ellipse(ctx, tx, ty, 132, 110, runaAura);
      }

      // Mohutná kamenná ramena a hrudní plát titána (vpravo v zóně)
      H.shadow(ctx, tx + 32, ty, 92, 96);
      H.poly(ctx, [
        [375, 215], [475, 204], [520, 245], [520, 355], [475, 396], [375, 385], [350, 300],
      ], '#5a6663', OBRYS_OBR, 2.5);
      H.poly(ctx, [
        [385, 224], [470, 214], [505, 250], [450, 295], [375, 285],
      ], '#7b8a86');
      // Vytesané hrudní runy a středové jádro titána
      H.ellipse(ctx, 455, 300, 34, 38, '#3f4a48', OBRYS_OBR, 2.0);
      H.ellipse(ctx, 455, 300, 22, 24, bdi ? runaBarva : '#2c3634', OBRYS_OBR, 1.5);
      if (bdi) {
        H.ellipse(ctx, 452, 296, 12, 13, '#ffffff');
      }
      // Runové rýhy vedoucí z jádra po ramenou titána
      const ryhy = [
        [[455, 266], [455, 225], [495, 232]],
        [[455, 334], [455, 375], [495, 368]],
        [[477, 300], [512, 300]],
      ];
      for (const r of ryhy) {
        H.line(ctx, r, bdi ? runaBarva : '#2b3533', bdi ? 3.2 : 2.2);
        if (bdi) H.line(ctx, r, '#fef9c3', 1.1);
      }

      // Prastará hlava titána s mohutným kamenným plnovousem (vlevo v zóně, tvář vzhůru)
      H.shadow(ctx, 335, 300, 56, 72);
      // Plnovous přepadávající přes bradu směrem k hrudi (+X)
      H.poly(ctx, [
        [345, 248], [405, 262], [418, 300], [405, 338], [345, 352],
      ], '#6c7975', OBRYS_OBR, 2.2);
      H.line(ctx, [[360, 272], [405, 282]], '#47524f', 1.8);
      H.line(ctx, [[360, 300], [412, 300]], '#47524f', 1.8);
      H.line(ctx, [[360, 328], [405, 318]], '#47524f', 1.8);

      // Tvář a lícní kosti titána
      H.poly(ctx, [
        [292, 242], [350, 232], [376, 260], [376, 340], [350, 368], [292, 358], [280, 300],
      ], '#73817d', OBRYS_OBR, 2.4);
      H.poly(ctx, [
        [298, 248], [346, 240], [364, 262], [335, 295], [294, 292],
      ], '#95a5a0');

      // Masivní kamenný nos a nadočnicové oblouky
      H.box(ctx, 328, 291, 32, 18, 4, '#889893', OBRYS_OBR, 1.8);
      H.box(ctx, 312, 250, 14, 38, 4, '#5a6663', OBRYS_OBR, 1.6);
      H.box(ctx, 312, 312, 14, 38, 4, '#5a6663', OBRYS_OBR, 1.6);

      // Oči titána: ve fázi 0 klidně zavřené, od 15. vlny otevřené a žhavě planoucí!
      for (const ey of [272, 328]) {
        if (bdi) {
          H.ellipse(ctx, 333, ey, 16, 12, runaAura);
          H.ellipse(ctx, 333, ey, 9.5, 6.2, runaBarva, OBRYS_OBR, 1.5);
          H.ellipse(ctx, 332, ey - 1, 4.5, 3.0, '#ffffff');
        } else {
          H.ellipse(ctx, 333, ey, 9.0, 5.5, '#3b4542', OBRYS_OBR, 1.4);
          H.line(ctx, [[325, ey], [341, ey]], OBRYS_OBR, 2.2);
        }
      }

      // Prastará zlatá koruna na čele titána (vlevo na x=280..312)
      H.poly(ctx, [
        [298, 240], [278, 255], [290, 275], [276, 300], [290, 325], [278, 345], [298, 360], [312, 348], [312, 252],
      ], '#d97706', OBRYS_OBR, 2.2);
      H.poly(ctx, [[298, 248], [285, 258], [294, 276], [284, 298], [308, 296], [308, 256]], '#fbbf24');
      H.ellipse(ctx, 299, 300, 6.5, 6.5, bdi ? '#38bdf8' : '#0284c7', OBRYS_OBR, 1.4);
      H.ellipse(ctx, 297, 298, 2.4, 2.4, '#ffffff');

      // Chumáče lesního mechu rostoucí na spícím obrovi
      H.blob(ctx, 412, 228, 22, 14, '#4d7c3f', OBRYS_OBR, 1.4, 0.12);
      H.blob(ctx, 488, 368, 24, 15, '#3f6a34', OBRYS_OBR, 1.4, 0.12);
      H.blob(ctx, 304, 355, 16, 12, '#4d7c3f', OBRYS_OBR, 1.3, 0.12);

      // 7. MONUMENTÁLNÍ DOMINANTA 2: Kamenná pěst titána (605, 310, 170 × 125)
      const hx = 690, hy = 372;
      if (bdi) H.ellipse(ctx, hx, hy, 88, 66, runaAura);
      H.shadow(ctx, hx, hy, 82, 58);
      // Předloktí vyčnívající ze země zleva
      H.box(ctx, 608, 338, 66, 68, 12, '#5a6663', OBRYS_OBR, 2.3);
      H.box(ctx, 614, 344, 52, 26, 6, '#7b8a86');
      // Zlatý runový náramek na zápěstí titána
      H.box(ctx, 648, 332, 20, 80, 5, '#d97706', OBRYS_OBR, 2.0);
      H.box(ctx, 652, 336, 12, 30, 3, '#fde047');
      H.ellipse(ctx, 658, 372, 6, 6, bdi ? runaBarva : '#0369a1', OBRYS_OBR, 1.3);
      // Masivní zaťaté kamenné prsty pěsti (vpravo)
      for (let i = 0; i < 4; i++) {
        const py = 325 + i * 24;
        H.box(ctx, 672, py, 94, 22, 8, '#6c7975', OBRYS_OBR, 2.1);
        H.box(ctx, 678, py + 3, 78, 8, 4, '#92a29d');
        // Kloubové rýhy
        H.line(ctx, [[724, py + 3], [724, py + 19]], OBRYS_OBR, 1.5);
      }
      // Palec přeložený přes prsty nahoře
      H.box(ctx, 684, 314, 62, 24, 9, '#7c8a86', OBRYS_OBR, 2.1);
      H.box(ctx, 690, 318, 48, 9, 4, '#a2b2ad');
      // Mech na pěsti
      H.blob(ctx, 742, 405, 18, 12, '#4d7c3f', OBRYS_OBR, 1.3, 0.12);

      // Pozice magických runových jisker pro live (10 jisker -> 20 tvarů)
      obrJiskry = [
        [333, 272, 0], [333, 328, 1], [455, 300, 2], [472, 232, 3], [472, 368, 4],
        [658, 372, 5], [718, 345, 6], [718, 398, 7], [299, 300, 8], [498, 300, 9],
      ];
    },

    live(ctx, H, t) {
      const ph = H.phase || 0;
      const bdi = ph >= 1;
      const hnev = ph >= 2;

      // 1. Pulzující hrudní runové jádro titána (3 tvary)
      const pulse = 0.5 + 0.5 * Math.sin(t * (hnev ? 3.8 : 1.8));
      const cCore = hnev ? 'rgba(251, 191, 36,' : 'rgba(56, 189, 248,';
      H.ellipse(ctx, 455, 300, 26 + pulse * (bdi ? 18 : 6), 28 + pulse * (bdi ? 18 : 6), null, cCore + ((bdi ? 0.55 : 0.22) * (1 - pulse * 0.5)).toFixed(2) + ')', bdi ? 2.6 : 1.5);
      if (bdi) {
        H.ellipse(ctx, 333, 272, 11 + pulse * 5, 8 + pulse * 4, cCore + (0.28 * pulse).toFixed(2) + ')');
        H.ellipse(ctx, 333, 328, 11 + pulse * 5, 8 + pulse * 4, cCore + (0.28 * pulse).toFixed(2) + ')');
      }

      // 2. Stoupající magické runové jiskry nad titánem (max 20 tvarů -> celkem 23 <= 40)
      const pocet = bdi ? obrJiskry.length : 4;
      for (let i = 0; i < pocet; i++) {
        const [x, y, idx] = obrJiskry[i];
        const p = (t * (hnev ? 0.55 : 0.34) + idx * 0.17) % 1;
        const px = x + Math.sin(t * 1.4 + idx * 1.9) * 10;
        const py = y - p * (bdi ? 30 : 16);
        const a = Math.sin(p * PI);
        H.ellipse(ctx, px, py, 4.2, 4.2, cCore + (0.28 * a).toFixed(2) + ')');
        H.ellipse(ctx, px, py, 1.7, 1.7, 'rgba(255,255,255,' + (0.85 * a).toFixed(2) + ')');
      }
    },

    obstacles: {
      // Odstranitelná kamenná runová pečeť
      'Runová pečeť': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        runovyKamen(ctx, H, cx, cy, Math.min(w, h) * 0.44, true);
        H.ellipse(ctx, cx, cy, Math.min(w, h) * 0.36, Math.min(w, h) * 0.36, null, 'rgba(56, 189, 248, 0.55)', 1.8);
      },

      // Zavřený pomocník: Runový duch spoutaný v prastarém monolitu (praskani 0..3)
      'Runový duch': (ctx, H, w, h, praskani) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 36, 35);
        // Kruh prastarých kamenů kolem monolitu
        H.ellipse(ctx, cx, cy, 35, 35, '#3b4744', OBRYS_OBR, 2.2);
        H.ellipse(ctx, cx, cy, 27, 27, '#222b29', OBRYS_OBR, 1.5);
        // Vnitřní záře uvězněného ducha
        H.ellipse(ctx, cx, cy, 17 + praskani * 2, 17 + praskani * 2, 'rgba(56, 189, 248, 0.35)');
        // Kamenný šestiboký obelisk uprostřed
        const ob = [];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.3;
          ob.push([cx + Math.cos(a) * 22, cy + Math.sin(a) * 22]);
        }
        H.poly(ctx, ob, '#5c6a66', OBRYS_OBR, 2.2);
        H.ellipse(ctx, cx - 3, cy - 3, 12, 10, '#7f8f8b');
        // Zářící oči ducha uvnitř runového štítu
        for (const dy of [-4.5, 4.5]) {
          H.ellipse(ctx, cx + 5, cy + dy, 3.0, 2.4, '#67e8f9', OBRYS_OBR, 0.9);
        }
        // Žhavé azurové pukliny podle zásahů (praskani 0..3)
        for (let i = 0; i < praskani * 2; i++) {
          const a = i * 1.08 + 0.4;
          H.line(ctx, [
            [cx + Math.cos(a) * 6, cy + Math.sin(a) * 6],
            [cx + Math.cos(a + 0.2) * 18, cy + Math.sin(a + 0.2) * 18],
            [cx + Math.cos(a - 0.1) * 30, cy + Math.sin(a - 0.1) * 30],
          ], '#38bdf8', 2.6);
          H.line(ctx, [
            [cx + Math.cos(a) * 6, cy + Math.sin(a) * 6],
            [cx + Math.cos(a + 0.2) * 18, cy + Math.sin(a + 0.2) * 18],
            [cx + Math.cos(a - 0.1) * 30, cy + Math.sin(a - 0.1) * 30],
          ], '#ffffff', 1.0);
        }
      },
    },

    helpers: {
      // Uvolněný Runový duch (průměr ~48 px, natočen doprava, bez H.rnd a H.blob)
      'Runový duch': (ctx, H, s) => {
        const k = s.k;
        const lev = Math.sin(s.t * 3.8) * 2.5;

        // Runový blesk a výbuch v cíli při útoku (s.k < 1)
        if (k < 1) {
          const d = Math.max(24, s.dist || 95);
          const a1 = (0.78 * (1 - k)).toFixed(2);
          ctx.save();
          ctx.rotate(s.ang);
          // Klikatý energetický paprsek z rukou ducha
          H.line(ctx, [[18, 0], [d * 0.35, -7], [d * 0.68, 7], [d, 0]], 'rgba(56, 189, 248,' + a1 + ')', 6.5 * (1 - k) + 2);
          H.line(ctx, [[18, 0], [d * 0.35, -7], [d * 0.68, 7], [d, 0]], 'rgba(255, 255, 255,' + (1 - k).toFixed(2) + ')', 2.2);
          const rSp = 14 + k * 30;
          H.ellipse(ctx, d, 0, rSp, rSp, 'rgba(56, 189, 248,' + (0.28 * (1 - k)).toFixed(2) + ')', 'rgba(254, 240, 138,' + a1 + ')', 2.4);
          ctx.restore();
        }

        // Průsvitná éterická aura a měkký stín
        H.shadow(ctx, 0, 0, 22, 22);
        H.ellipse(ctx, 0, 0, 24 + lev * 0.5, 24 + lev * 0.5, 'rgba(56, 189, 248, 0.22)');

        ctx.rotate(s.ang);

        // Vlající éterický ohon ducha dozadu (-X)
        H.poly(ctx, [
          [-6, -12], [-22, -7 + lev * 0.5], [-17, 0], [-25, lev], [-17, 4], [-22, 9 + lev * 0.5], [-6, 12],
        ], '#0284c7', OBRYS_OBR, 1.8);
        H.poly(ctx, [[-6, -7], [-18, -3], [-14, 0], [-18, 3], [-6, 7]], '#7dd3fc');

        // Dva levitující kamenně-zlaté runové nárameníky po stranách
        const cast = (1 - k) * 6;
        for (const sd of [-1, 1]) {
          H.poly(ctx, [
            [-6, sd * 13], [4, sd * 21], [13, sd * 15], [5, sd * 10],
          ], '#5c6a66', OBRYS_OBR, 1.9);
          H.poly(ctx, [[-3, sd * 14], [4, sd * 19], [9, sd * 15]], '#95a5a0');
          // Levitující runová dlaň vrhače blesků
          H.ellipse(ctx, 15 + cast, sd * 11, 5.5, 4.5, '#38bdf8', OBRYS_OBR, 1.5);
          H.ellipse(ctx, 16 + cast, sd * 11, 2.4, 2.0, '#ffffff');
        }

        // Tělo ducha obklopené zlatým runovým prstencem
        H.ellipse(ctx, 0, 0, 14, 15, '#0ea5e9', OBRYS_OBR, 2.0);
        H.ellipse(ctx, -2, -2, 8.5, 9.0, '#7dd3fc');
        H.ellipse(ctx, 0, 0, 11.5, 11.5, null, '#fbbf24', 2.2);

        // Zlatá runová přilba/koruna ducha se zářícíma očima
        H.poly(ctx, [
          [-5, -8], [7, -9], [14, 0], [7, 9], [-5, 8], [-9, 0],
        ], '#d97706', OBRYS_OBR, 1.9);
        H.poly(ctx, [[-3, -6], [6, -7], [11, 0], [4, -1], [-5, -1]], '#fde047');
        // Zářící oči ducha
        for (const dy of [-3.6, 3.6]) {
          H.ellipse(ctx, 9.5, dy, 2.6, 2.0, '#e0f2fe', OBRYS_OBR, 0.9);
          H.ellipse(ctx, 9.2, dy - 0.4, 1.0, 0.9, '#ffffff');
        }
      },
    },
  };
})();