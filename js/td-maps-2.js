// ═══ td-maps-2.js — Křišťálové doly, Přílivová zátoka, Sopečná kaldera (návrh a kresba Gemini, 1. kolo)
// Popis polí mapy je v td-maps.js, výtvarna (TD.mapArt, H.pool) v td-render.js.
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
  const OBRYS_DOLY = '#1b1429';
  const OBRYS_ZATOKA = '#1a242b';
  const OBRYS_SOPKA = '#1a1214';

  // ============================================================================
  // SDÍLENÉ POMOCNÉ KRESLICÍ FUNKCE PRO PROSTŘEDÍ A DEKORACE
  // ============================================================================

  /**
   * Nakreslí trs broušených krystalů (použito v Křišťálových dolech)
   */
  const krystalTrs = (ctx, H, x, y, r, zaklad, svetla, stin) => {
    H.shadow(ctx, x, y, r * 1.15, r * 0.95);
    const spicky = [
      { a: -2.4, d: r * 0.95, w: r * 0.38 },
      { a: -0.9, d: r * 1.15, w: r * 0.44 },
      { a: 0.5, d: r * 0.98, w: r * 0.38 },
      { a: 2.1, d: r * 0.85, w: r * 0.34 },
    ];
    for (const s of spicky) {
      const cx = Math.cos(s.a), sy = Math.sin(s.a);
      const nx = -sy, ny = cx;
      const tipX = x + cx * s.d, tipY = y + sy * s.d;
      const b1x = x + nx * s.w, b1y = y + ny * s.w;
      const b2x = x - nx * s.w, b2y = y - ny * s.w;
      const midX = x + cx * s.d * 0.48, midY = y + sy * s.d * 0.48;

      // Celý krystalový hrot
      H.poly(ctx, [
        [b1x, b1y],
        [midX + nx * s.w * 0.65, midY + ny * s.w * 0.65],
        [tipX, tipY],
        [midX - nx * s.w * 0.65, midY - ny * s.w * 0.65],
        [b2x, b2y],
      ], zaklad, OBRYS_DOLY, 1.8);

      // Světlá faseta směrem nahoru vlevo
      H.poly(ctx, [
        [x, y],
        [midX - nx * s.w * 0.55, midY - ny * s.w * 0.55],
        [tipX, tipY],
      ], svetla, null, 0);

      // Stínovaná faseta
      H.poly(ctx, [
        [x, y],
        [tipX, tipY],
        [midX + nx * s.w * 0.55, midY + ny * s.w * 0.55],
      ], stin, null, 0);
    }

    // Středový hlavní šestiboký krystal
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3;
      pts.push([x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.44]);
    }
    H.poly(ctx, pts, zaklad, OBRYS_DOLY, 1.8);
    H.ellipse(ctx, x - r * 0.14, y - r * 0.14, r * 0.22, r * 0.14, 'rgba(255,255,255,0.65)', null, 0, -0.5);
  };

  /**
   * Nakreslí malou mořskou hvězdici na písek (plochá dekorace pro Přílivovou zátoku)
   */
  const hvezdice = (ctx, H, x, y, r, barva, svetla, rot) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = rot + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? r : r * 0.42;
      pts.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad]);
    }
    H.poly(ctx, pts, barva, OBRYS_ZATOKA, 1.1);
    H.ellipse(ctx, x - r * 0.12, y - r * 0.12, r * 0.26, r * 0.22, svetla);
  };

  /**
   * Nakreslí vějířovitý mořský korál shora (okraje, útes a pilíř)
   */
  const koralTrs = (ctx, H, x, y, r, barva, svetla) => {
    H.shadow(ctx, x, y, r * 1.05, r * 0.92);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.25;
      const px = x + Math.cos(a) * r * 0.56;
      const py = y + Math.sin(a) * r * 0.52;
      H.ellipse(ctx, px, py, r * 0.46, r * 0.36, barva, OBRYS_ZATOKA, 1.7, a);
      H.ellipse(ctx, px - r * 0.08, py - r * 0.08, r * 0.24, r * 0.16, svetla, null, 0, a);
    }
    H.ellipse(ctx, x, y, r * 0.44, r * 0.40, barva, OBRYS_ZATOKA, 1.6);
    H.ellipse(ctx, x - r * 0.12, y - r * 0.12, r * 0.20, r * 0.14, svetla);
  };

  /**
   * Nakreslí šestiboký čedičový sloup shora (Sopečná kaldera)
   */
  const cedicSloup = (ctx, H, x, y, r, barva, svetla, zhar) => {
    H.shadow(ctx, x, y, r * 1.08, r * 0.96);
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.2;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * 0.92]);
    }
    H.poly(ctx, pts, barva, OBRYS_SOPKA, 2.0);
    // Horní osvětlená ploška sloupu
    const inPts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.2;
      inPts.push([x - r * 0.1 + Math.cos(a) * r * 0.68, y - r * 0.1 + Math.sin(a) * r * 0.62]);
    }
    H.poly(ctx, inPts, svetla, OBRYS_SOPKA, 1.1);
    if (zhar) {
      H.line(ctx, [[x - r * 0.45, y - r * 0.1], [x, y + r * 0.15], [x + r * 0.48, y - r * 0.22]], '#ff6d00', 2.2);
      H.line(ctx, [[x - r * 0.35, y - r * 0.08], [x, y + r * 0.12], [x + r * 0.38, y - r * 0.18]], '#ffe066', 0.9);
    }
  };

  // ============================================================================
  // MAPA 1 (MEDIUM): KŘIŠŤÁLOVÉ DOLY
  // Cesta obíhá velkou krystalovou propast uprostřed, hráč si odkupuje místa
  // odstraňováním levných krystalů a vozíků a může osvobodit Křišťálového golema.
  // ============================================================================

  TD.maps.push(mapa({
    id: 'kristalove_doly',
    name: 'Křišťálové doly',
    difficulty: 'medium',
    hint: 'Kup si místo v krystalech a uvolni golema',
    // Celková délka cesty ~ 2038 px (medium: 1700–2200 px)
    paths: [
      P(
        [0, 580],
        [140, 580], [165, 573], [183, 555], [190, 530],
        [190, 180], [197, 155], [215, 137], [240, 130],
        [700, 130], [725, 137], [743, 155], [750, 180],
        [750, 540], [755, 560], [770, 575], [790, 580],
        [850, 580], [870, 575], [885, 560], [890, 540],
        [890, 400], [895, 380], [910, 365], [930, 360],
        [1040, 360]
      ),
    ],
    water_zones: [
      voda('Podzemní jezírko', 245, 515, 170, 120),
      voda('Křišťálová tůň', 815, 110, 145, 130),
    ],
    obstacles: [
      zakaz('Krystalová propast', 385, 295, 190, 170),
      prekazka('Krystalová drúza', 255, 185, 70, 60, 450),
      prekazka('Krystalová drúza', 440, 185, 85, 65, 400),
      prekazka('Krystalová drúza', 615, 185, 75, 65, 450),
      prekazka('Krystalová drúza', 55, 290, 75, 70, 450),
      prekazka('Důlní vozík', 615, 345, 75, 65, 500),
      prekazka('Důlní vozík', 615, 505, 75, 65, 550),
      {
        ...prekazka('Křišťálový golem', 255, 265, 84, 84, 1000),
        break_hits: 22,
        text: 'Zakletý křišťálový golem. Rozbij krystal výbuchy, nebo ho vykup.',
        helper: {
          range: 165, every: 2.2, area: 'cil', damage: 4, max: 7,
          splash: 38, slow_pct: 0.35, slow_s: 2.0,
        },
      },
    ],
  }));

  let dolyJiskry = [];

  TD.mapArt.kristalove_doly = {
    colors: { grass: '#5a536e', wood: '#2f7a85', road: '#c4b196' },
    bare: true,
    water: (ctx, H, z, t) => H.pool(ctx, z, t, { bank: '#3c344f', line: OBRYS_DOLY, deep: '#2a1a5e', mid: '#3f3aa0', edge: '#6f7be6', wave: '190,225,255', kind: 'glow' }),

    decor(ctx, H) {
      dolyJiskry = [];

      // 1. Ploché minerální žíly a břidlicové skvrny na dně jeskyně
      H.scatter(28, 22, (x, y) => {
        H.blob(ctx, x, y, H.rnd(18, 34), H.rnd(12, 22), H.pick([
          'rgba(167, 139, 250, 0.14)',
          'rgba(56, 189, 248, 0.13)',
          'rgba(30, 24, 46, 0.18)',
        ]));
      });

      // 2. Ploché praskliny v břidlicové podlaze
      H.scatter(22, 18, (x, y) => {
        const a = H.rnd(0, TAU);
        const l1 = H.rnd(10, 18), l2 = H.rnd(8, 16);
        const x2 = x + Math.cos(a) * l1, y2 = y + Math.sin(a) * l1;
        const x3 = x2 + Math.cos(a + H.rnd(-0.7, 0.7)) * l2;
        const y3 = y2 + Math.sin(a + H.rnd(-0.7, 0.7)) * l2;
        H.line(ctx, [[x, y], [x2, y2], [x3, y3]], 'rgba(27, 20, 41, 0.35)', 1.3);
      });

      // 3. Drobné ploché dřevěné pražce a dlaždice ze starých štol
      H.scatter(14, 24, (x, y) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(H.rnd(0, TAU));
        H.box(ctx, -11, -3.5, 22, 7, 1.5, '#7c5a43', OBRYS_DOLY, 1.1);
        H.box(ctx, -9, -2.2, 18, 2.2, 0.8, '#9d765a');
        ctx.restore();
      });

      // 4. Drobné barevné úlomky krystalů a kamínky na volné ploše
      H.scatter(54, 10, (x, y) => {
        const r = H.rnd(3.0, 5.2);
        const col = H.pick(['#a78bfa', '#38bdf8', '#f472b6', '#cbd5e1']);
        H.poly(ctx, [
          [x, y - r],
          [x + r * 0.85, y - r * 0.15],
          [x + r * 0.45, y + r * 0.85],
          [x - r * 0.65, y + r * 0.7],
          [x - r * 0.85, y - r * 0.25],
        ], col, OBRYS_DOLY, 1.0);
        H.ellipse(ctx, x - r * 0.22, y - r * 0.26, r * 0.28, r * 0.18, 'rgba(255,255,255,0.72)');
      });

      // 5. Velké krystalové sloupy a trpasličí lucerny v pásu 45 px u horního a dolního okraje
      for (const y0 of [22, 698]) {
        for (let x = 90; x < 960; x += H.rnd(78, 125)) {
          if (H.free(x, y0, 18)) {
            const typ = H.pick([0, 1, 2]);
            if (typ === 0) krystalTrs(ctx, H, x, y0, H.rnd(15, 22), '#7c3aed', '#ddd6fe', '#4c1d95');
            else if (typ === 1) krystalTrs(ctx, H, x, y0, H.rnd(15, 22), '#0284c7', '#bae6fd', '#0c4a6e');
            else krystalTrs(ctx, H, x, y0, H.rnd(14, 20), '#db2777', '#fbcfe8', '#831843');
          }
        }
      }

      // 6. Velké zakázané místo uprostřed: Krystalová propast (385, 295, 190 × 170)
      const cx = 480, cy = 380;
      // Vnější skalnatý lem propasti
      H.shadow(ctx, cx, cy, 98, 86);
      H.blob(ctx, cx, cy, 94, 83, '#3c344f', OBRYS_DOLY, 2.5, 0.08);
      // Střední terasa sestupující do hloubky
      H.blob(ctx, cx, cy + 2, 76, 66, '#271e3b', OBRYS_DOLY, 2.0, 0.09);
      // Hluboké temné dno šachty
      H.blob(ctx, cx + 2, cy + 4, 54, 46, '#130c24', OBRYS_DOLY, 1.8, 0.10);
      // Zářící krystalová žíla na dně propasti
      H.ellipse(ctx, cx + 2, cy + 5, 34, 26, 'rgba(56, 189, 248, 0.28)');
      H.ellipse(ctx, cx, cy + 4, 19, 14, 'rgba(192, 132, 252, 0.42)');
      H.line(ctx, [[cx - 32, cy - 8], [cx - 6, cy + 4], [cx + 28, cy - 10]], '#38bdf8', 2.4);
      H.line(ctx, [[cx - 18, cy + 22], [cx + 2, cy + 5], [cx + 24, cy + 18]], '#c084fc', 2.0);
      // Odlomená dřevěná důlní lávka trčící z levého okraje propasti
      H.box(ctx, cx - 92, cy - 14, 34, 28, 3, '#8d5d3c', OBRYS_DOLY, 1.7);
      H.line(ctx, [[cx - 90, cy - 5], [cx - 60, cy - 5]], OBRYS_DOLY, 1.2);
      H.line(ctx, [[cx - 90, cy + 5], [cx - 60, cy + 5]], OBRYS_DOLY, 1.2);
      // Trsy obřích krystalů lemující okraj propasti
      const obvod = [
        [cx - 64, cy - 56, 16, '#8b5cf6', '#ede9fe', '#4c1d95'],
        [cx + 62, cy - 58, 17, '#0ea5e9', '#e0f2fe', '#075985'],
        [cx + 76, cy + 18, 15, '#ec4899', '#fce7f3', '#831843'],
        [cx + 32, cy + 66, 16, '#8b5cf6', '#ede9fe', '#4c1d95'],
        [cx - 56, cy + 60, 15, '#0ea5e9', '#e0f2fe', '#075985'],
      ];
      for (const [kx, ky, kr, c1, c2, c3] of obvod) {
        krystalTrs(ctx, H, kx, ky, kr, c1, c2, c3);
      }

      // Výběr 14 pozic pro jemné jiskření v live (28 tvarů <= 40)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.3;
        dolyJiskry.push([cx + Math.cos(a) * 52, cy + Math.sin(a) * 44, i % 2]);
      }
      H.scatter(8, 22, (x, y, i) => dolyJiskry.push([x, y, i % 2]));
    },

    live(ctx, H, t) {
      // Jemné třpytící se krystalové jiskry (max 28 tvarů)
      for (let i = 0; i < dolyJiskry.length; i++) {
        const [x, y, typ] = dolyJiskry[i];
        const k = 0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7);
        const px = x + Math.sin(t * 0.6 + i) * 5;
        const py = y + Math.cos(t * 0.5 + i * 1.3) * 4;
        const colHalo = typ ? 'rgba(192,132,252,' : 'rgba(125,211,252,';
        H.ellipse(ctx, px, py, 3.2 + k * 3.0, 3.2 + k * 3.0, colHalo + (0.12 + k * 0.22).toFixed(2) + ')');
        H.ellipse(ctx, px, py, 1.4, 1.4, 'rgba(255,255,255,' + (0.45 + k * 0.55).toFixed(2) + ')');
      }
    },

    obstacles: {
      // Odstranitelný krystalový shluk
      'Krystalová drúza': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, w * 0.44, h * 0.42);
        H.blob(ctx, cx, cy, w * 0.42, h * 0.40, '#3e3552', OBRYS_DOLY, 2.0, 0.10);
        krystalTrs(ctx, H, cx, cy - 2, Math.min(w, h) * 0.36, '#8b5cf6', '#ede9fe', '#5b21b6');
        krystalTrs(ctx, H, cx + w * 0.18, cy + h * 0.12, Math.min(w, h) * 0.20, '#0ea5e9', '#e0f2fe', '#075985');
      },

      // Odstranitelný důlní vozík plný zářící rudy na kousku kolejí
      'Důlní vozík': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        // Krátký úsek dřevěných pražců a železných kolejnic
        for (const ox of [-20, -7, 7, 20]) {
          H.box(ctx, cx + ox - 3, cy - 22, 6, 44, 1.2, '#6b4c35', OBRYS_DOLY, 1.2);
        }
        H.box(ctx, cx - 28, cy - 15, 56, 4, 1, '#94a3b8', OBRYS_DOLY, 1.1);
        H.box(ctx, cx - 28, cy + 11, 56, 4, 1, '#94a3b8', OBRYS_DOLY, 1.1);
        // Stín a kovový trup vozíku
        H.shadow(ctx, cx, cy, 26, 20);
        H.box(ctx, cx - 23, cy - 17, 46, 34, 5, '#475569', OBRYS_DOLY, 2.2);
        H.box(ctx, cx - 19, cy - 13, 38, 26, 3, '#334155', OBRYS_DOLY, 1.4);
        // Nýty v rozích vozíku
        for (const rx of [-19, 19]) for (const ry of [-13, 13]) {
          H.ellipse(ctx, cx + rx, cy + ry, 1.8, 1.8, '#cbd5e1', OBRYS_DOLY, 0.9);
        }
        // Náklad zářících krystalů uvnitř vozíku
        krystalTrs(ctx, H, cx - 6, cy - 1, 11, '#38bdf8', '#e0f2fe', '#0369a1');
        krystalTrs(ctx, H, cx + 8, cy + 2, 10, '#a855f7', '#f3e8ff', '#6b21a8');
      },

      // Zavřený pomocník: Křišťálový golem uvězněný v průsvitné drúze (praskani 0..3)
      'Křišťálový golem': (ctx, H, w, h, praskani) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 38, 36);
        // Kamenný základ pod drúzou
        H.blob(ctx, cx, cy, 38, 36, '#3b334f', OBRYS_DOLY, 2.2, 0.08);
        // Silueta spícího kamenného golema uvnitř krystalu
        H.ellipse(ctx, cx, cy, 21, 22, '#64748b', OBRYS_DOLY, 1.8);
        H.ellipse(ctx, cx - 2, cy - 2, 12, 11, '#94a3b8');
        // Zářící oči uvnitř krystalu
        for (const dy of [-5, 5]) {
          H.ellipse(ctx, cx + 8, cy + dy, 3.2, 2.4, '#67e8f9', OBRYS_DOLY, 1.0);
        }
        // Průsvitná krystalová schránka přes golema
        const cage = [
          [cx - 30, cy - 10], [cx - 12, cy - 33], [cx + 16, cy - 29],
          [cx + 33, cy - 6], [cx + 25, cy + 25], [cx - 6, cy + 33], [cx - 29, cy + 18],
        ];
        H.poly(ctx, cage, 'rgba(56, 189, 248, 0.56)', OBRYS_DOLY, 2.3);
        // Světelné fasety krystalového vězení
        H.poly(ctx, [[cx - 26, cy - 8], [cx - 10, cy - 29], [cx + 6, cy - 6]], 'rgba(224, 242, 254, 0.65)');
        H.poly(ctx, [[cx - 6, cy - 27], [cx + 14, cy - 25], [cx + 8, cy - 6]], 'rgba(186, 230, 253, 0.45)');
        // Praskliny podle počtu zásahů (praskani 0..3)
        for (let i = 0; i < praskani * 2; i++) {
          const a = i * 1.05 + 0.4;
          H.line(ctx, [
            [cx + Math.cos(a) * 8, cy + Math.sin(a) * 8],
            [cx + Math.cos(a + 0.22) * 19, cy + Math.sin(a + 0.22) * 18],
            [cx + Math.cos(a - 0.08) * 31, cy + Math.sin(a - 0.08) * 29],
          ], '#ffffff', 2.2);
          H.line(ctx, [
            [cx + Math.cos(a) * 8, cy + Math.sin(a) * 8],
            [cx + Math.cos(a + 0.22) * 19, cy + Math.sin(a + 0.22) * 18],
            [cx + Math.cos(a - 0.08) * 31, cy + Math.sin(a - 0.08) * 29],
          ], OBRYS_DOLY, 1.0);
        }
      },
    },

    helpers: {
      // Uvolněný Křišťálový golem (průměr ~48 px, natočen doprava, bez H.rnd a H.blob)
      'Křišťálový golem': (ctx, H, s) => {
        const pulse = 0.5 + 0.5 * Math.sin(s.t * 3.5);
        const k = s.k;

        // Krystalový paprsek a mrazivý dopad při útoku (s.k < 1)
        if (k < 1) {
          const d = Math.max(24, s.dist || 90);
          const alpha = (1 - k).toFixed(2);
          ctx.save();
          ctx.rotate(s.ang);
          H.line(ctx, [[18, 0], [d, 0]], 'rgba(56, 189, 248,' + (0.65 * (1 - k)).toFixed(2) + ')', 7 * (1 - k) + 2);
          H.line(ctx, [[18, 0], [d, 0]], 'rgba(224, 242, 254,' + alpha + ')', 2.4);
          // Křišťálový rozstřik v místě cíle
          const rSplash = 14 + k * 28;
          H.ellipse(ctx, d, 0, rSplash, rSplash, 'rgba(56, 189, 248,' + (0.28 * (1 - k)).toFixed(2) + ')', 'rgba(224, 242, 254,' + alpha + ')', 2.4);
          ctx.restore();
        }

        // Stín golema
        H.shadow(ctx, 0, 0, 24, 23);
        ctx.rotate(s.ang);

        const vystrel = (1 - k) * 6;

        // Mohutné kamenné pěsti obrostlé krystaly
        for (const sd of [-1, 1]) {
          H.ellipse(ctx, 13 + vystrel, sd * 15, 8.5, 6.8, '#64748b', OBRYS_DOLY, 2.0);
          H.ellipse(ctx, 12 + vystrel, sd * 15 - 1.5, 4.5, 3.0, '#94a3b8');
          // Krystalový hrot na pěsti
          H.poly(ctx, [
            [18 + vystrel, sd * 12],
            [26 + vystrel, sd * 15],
            [18 + vystrel, sd * 18],
          ], '#38bdf8', OBRYS_DOLY, 1.4);
        }

        // Široký žulový trup golema
        H.poly(ctx, [
          [-16, -15], [-4, -21], [12, -16], [17, 0],
          [12, 16], [-4, 21], [-16, 15], [-21, 0],
        ], '#525b70', OBRYS_DOLY, 2.3);
        // Osvětlená horní hrana trupu
        H.poly(ctx, [
          [-13, -12], [-3, -17], [9, -13], [4, -2], [-14, -3],
        ], '#7c879e');

        // Krystalové nárameníky po stranách
        for (const sd of [-1, 1]) {
          H.poly(ctx, [
            [-9, sd * 14], [-2, sd * 23], [6, sd * 16], [-1, sd * 11],
          ], '#a855f7', OBRYS_DOLY, 1.6);
          H.poly(ctx, [
            [-7, sd * 14], [-2, sd * 21], [1, sd * 14],
          ], '#e9d5ff');
        }

        // Pulzující křišťálové jádro na zádech/hrudi
        H.ellipse(ctx, -4, 0, 7.5 + pulse * 1.2, 7.5 + pulse * 1.2, 'rgba(56, 189, 248, 0.35)');
        H.poly(ctx, [
          [-10, 0], [-4, -6], [2, 0], [-4, 6],
        ], '#38bdf8', OBRYS_DOLY, 1.4);
        H.ellipse(ctx, -5, -1.5, 2.4, 1.6, '#ffffff');

        // Hlava golema se zářícíma očima a krystalovou korunkou
        H.box(ctx, 1, -9, 14, 18, 5, '#64748b', OBRYS_DOLY, 2.0);
        H.box(ctx, 3, -7, 8, 6, 2, '#94a3b8');
        // Zářící tyrkysové oči
        for (const dy of [-4.2, 4.2]) {
          H.ellipse(ctx, 11.5, dy, 2.3, 2.0, '#67e8f9', OBRYS_DOLY, 1.0);
          H.ellipse(ctx, 11.0, dy - 0.5, 0.8, 0.8, '#ffffff');
        }
        // Drobné krystalky na temeni
        H.poly(ctx, [[3, -3], [-2, -8], [7, -6]], '#38bdf8', OBRYS_DOLY, 1.1);
        H.poly(ctx, [[3, 3], [-2, 8], [7, 6]], '#38bdf8', OBRYS_DOLY, 1.1);
      },
    },
  };

  // ============================================================================
  // MAPA 2 (HARD): PŘÍLIVOVÁ ZÁTOKA
  // Dvě různě dlouhé pobřežní cesty kolem korálové laguny (horní kratší a
  // nebezpečnější, dolní delší). Během hry přichází příliv ve 3 fázích a
  // postupně zaplavuje obě pobřežní mělčiny (pozemní věže na nich se potopí).
  // ============================================================================

  TD.maps.push(mapa({
    id: 'prilivova_zatoka',
    name: 'Přílivová zátoka',
    difficulty: 'hard',
    hint: 'Příliv zaplaví mělčiny a potopí věže',
    phases: [
      {
        wave: 1,
        name: 'Odliv v zátoce',
        note: 'Hladina je nízko. Obě písčité mělčiny jsou suché a dají se zastavět.',
      },
      {
        wave: 11,
        name: 'Stoupající příliv',
        note: 'Moře zaplaví jižní mělčinu! Pozemní věže na ní se potopí, uvolní se místo pro lodě.',
        speed_mult: 0.96,
      },
      {
        wave: 23,
        name: 'Velký příliv',
        note: 'Vlny zalijí i severní mělčinu (věže tam se potopí) a slizáci zrychlí.',
        speed_mult: 1.08,
      },
    ],
    // Horní cesta ~ 1552 px, dolní cesta ~ 1696 px (hard: 1500–1800 px každá)
    paths: [
      P(
        [0, 120],
        [220, 120], [240, 125], [255, 140], [260, 160],
        [260, 280], [265, 300], [280, 315], [300, 320],
        [470, 320], [490, 315], [505, 300], [510, 280],
        [510, 140], [515, 120], [530, 105], [550, 100],
        [740, 100], [760, 105], [775, 120], [780, 140],
        [780, 260], [785, 280], [800, 295], [820, 300],
        [1040, 300]
      ),
      P(
        [0, 420],
        [105, 420], [122, 425], [135, 438], [140, 455],
        [140, 615], [145, 632], [158, 645], [175, 650],
        [375, 650], [392, 645], [405, 632], [410, 615],
        [410, 495], [415, 478], [428, 465], [445, 460],
        [615, 460], [632, 465], [645, 478], [650, 495],
        [650, 615], [655, 632], [668, 645], [685, 650],
        [835, 650], [852, 645], [865, 632], [870, 615],
        [870, 515], [875, 498], [888, 485], [905, 480],
        [1040, 480]
      ),
    ],
    water_zones: [
      voda('Korálová laguna', 565, 165, 160, 150),
      { ...voda('Jižní mělčina', 195, 470, 160, 125), in: [1, 2] },
      { ...voda('Severní mělčina', 315, 115, 140, 150), in: [2] },
    ],
    obstacles: [
      zakaz('Korálový útes', 705, 515, 110, 85),
      prekazka('Vrak bárky', 835, 130, 95, 75, 550),
      prekazka('Kotva korzárů', 465, 515, 85, 80, 650),
      prekazka('Korálový pilíř', 45, 195, 75, 75, 500),
    ],
  }));

  let zatokaVlnky = [];   // pro každou fázi zvlášť: hotové pozadí se pamatuje, decor se při návratu do fáze znovu nevolá

  TD.mapArt.prilivova_zatoka = {
    colors: [
      { grass: '#c8b391', wood: '#2d8074', road: '#73828f' }, // Fáze 0: Odliv
      { grass: '#b6a183', wood: '#266f68', road: '#647482' }, // Fáze 1: Stoupající příliv
      { grass: '#9c8c7c', wood: '#1f5c5c', road: '#556473' }, // Fáze 2: Velký příliv
    ],
    water: (ctx, H, z, t) => H.pool(ctx, z, t, { bank: '#ead9b0', line: OBRYS_ZATOKA, deep: '#0b5f86', mid: '#1487a8', edge: '#5fd0cf', wave: '240,253,255', kind: 'sea' }),

    decor(ctx, H) {
      const ph = H.phase || 0, vlnky = zatokaVlnky[ph] = [];

      // 1. Ploché vlhké pobřežní skvrny a písčité vlny na pískovci
      H.scatter(28, 20, (x, y) => {
        H.blob(ctx, x, y, H.rnd(18, 34), H.rnd(10, 18), H.pick([
          'rgba(148, 124, 92, 0.20)',
          'rgba(245, 232, 208, 0.22)',
          'rgba(56, 189, 248, 0.10)',
        ]));
      });

      // 2. Ploché mořské hvězdice na pobřežních skaliscích
      H.scatter(24, 12, (x, y) => {
        const pal = H.pick([['#e05a47', '#fca5a5'], ['#f59e0b', '#fef08a'], ['#c026d3', '#f5d0fe']]);
        hvezdice(ctx, H, x, y, H.rnd(5.0, 7.5), pal[0], pal[1], H.rnd(0, TAU));
      });

      // 3. Drobné ploché lastury a bílé oblázky
      H.scatter(46, 8, (x, y) => {
        const r = H.rnd(3.0, 5.2);
        H.ellipse(ctx, x, y, r, r * 0.78, H.pick(['#f8fafc', '#fde68a', '#fbcfe8', '#cbd5e1']), OBRYS_ZATOKA, 1.0, H.rnd(0, TAU));
        H.ellipse(ctx, x - r * 0.25, y - r * 0.22, r * 0.3, r * 0.2, 'rgba(255,255,255,0.75)');
      });

      // 4. Plochá naplavená prkna ze starých molo-lávek
      H.scatter(12, 22, (x, y) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(H.rnd(0, TAU));
        H.box(ctx, -13, -3, 26, 6, 2, '#9c7c5b', OBRYS_ZATOKA, 1.1);
        H.line(ctx, [[-10, 0], [10, 0]], 'rgba(26,36,43,0.35)', 0.9);
        ctx.restore();
      });

      // 5. Vizuální označení suchých mělčin (před zaplavením jemné mokré prstence a chaluhy)
      if (ph === 0) {
        // Jižní mělčina (195, 470, 160 × 125) ještě suchá — mokrý písek varuje před přílivem
        H.box(ctx, 198, 473, 154, 119, 18, 'rgba(56, 189, 248, 0.16)', 'rgba(14, 116, 144, 0.45)', 1.8);
        H.blob(ctx, 275, 532, 56, 38, 'rgba(14, 165, 233, 0.18)');
        hvezdice(ctx, H, 242, 514, 6.5, '#e05a47', '#fca5a5', 0.4);
        hvezdice(ctx, H, 312, 552, 5.8, '#f59e0b', '#fef08a', 1.2);
      }
      if (ph < 2) {
        // Severní mělčina (315, 115, 140 × 150) ještě suchá
        H.box(ctx, 318, 118, 134, 144, 18, 'rgba(56, 189, 248, 0.16)', 'rgba(14, 116, 144, 0.45)', 1.8);
        H.blob(ctx, 385, 190, 48, 52, 'rgba(14, 165, 233, 0.18)');
        hvezdice(ctx, H, 368, 168, 6.2, '#c026d3', '#f5d0fe', 0.8);
        hvezdice(ctx, H, 408, 218, 6.0, '#e05a47', '#fca5a5', 2.1);
      }

      // 6. Velké korálové vějíře a pískovcové balvany v pásu 45 px u horního a dolního okraje
      for (const y0 of [22, 698]) {
        for (let x = 90; x < 960; x += H.rnd(78, 125)) {
          if (H.free(x, y0, 18)) {
            if (H.rnd(0, 1) < 0.65) {
              const pal = H.pick([['#fb7185', '#ffe4e6'], ['#f97316', '#ffedd5'], ['#14b8a6', '#ccfbf1']]);
              koralTrs(ctx, H, x, y0, H.rnd(13, 20), pal[0], pal[1]);
            } else {
              const r = H.rnd(14, 21);
              H.shadow(ctx, x, y0, r, r * 0.85);
              H.blob(ctx, x, y0, r, r * 0.85, '#9e8f7a', OBRYS_ZATOKA, 2.0, 0.10);
              H.ellipse(ctx, x - r * 0.25, y0 - r * 0.25, r * 0.42, r * 0.28, '#cfc1ab');
            }
          }
        }
      }

      // 7. Skryté zakázané místo: Korálový útes (705, 515, 110 × 85)
      const ux = 760, uy = 557;
      H.shadow(ctx, ux, uy, 56, 44);
      H.blob(ctx, ux, uy, 52, 41, '#64748b', OBRYS_ZATOKA, 2.4, 0.10);
      H.blob(ctx, ux - 4, uy - 4, 40, 30, '#94a3b8', OBRYS_ZATOKA, 1.4, 0.08);
      koralTrs(ctx, H, ux - 20, uy - 10, 16, '#f43f5e', '#fecdd3');
      koralTrs(ctx, H, ux + 20, uy - 8, 15, '#f59e0b', '#fef08a');
      koralTrs(ctx, H, ux + 4, uy + 14, 14, '#14b8a6', '#99f6e4');
      H.ellipse(ctx, ux - 2, uy - 2, 7, 6, '#e0f2fe', OBRYS_ZATOKA, 1.3);
      H.ellipse(ctx, ux - 4, uy - 4, 2.5, 2.0, '#ffffff');

      // Pozice jemných mořských třpytek a kruhových vlnek v aktivních lagunách (max 14 -> 28 tvarů)
      vlnky.push([610, 210], [675, 215], [645, 275], [615, 265], [685, 265]);
      if (ph >= 1) {
        vlnky.push([235, 515], [295, 525], [260, 560], [315, 555]);
      }
      if (ph >= 2) {
        vlnky.push([360, 160], [410, 180], [375, 225], [405, 235]);
      }
    },

    live(ctx, H, t) {
      // Jemné pěnové kruhy a sluneční odlesky na hladině zátok (max 26 tvarů <= 40)
      const vlnky = zatokaVlnky[H.phase || 0] || [];
      for (let i = 0; i < vlnky.length; i++) {
        const [x, y] = vlnky[i];
        const phase = (t * 0.45 + i * 0.37) % 1;
        const r = 4 + phase * 14;
        const a = ((1 - phase) * 0.48).toFixed(2);
        H.ellipse(ctx, x + Math.sin(t + i) * 3, y, r, r * 0.72, null, 'rgba(224,242,254,' + a + ')', 1.5);
        const glint = (0.3 + 0.5 * Math.sin(t * 2.4 + i * 1.9)).toFixed(2);
        H.ellipse(ctx, x - 3, y - 2, 2.0, 1.4, 'rgba(255,255,255,' + glint + ')');
      }
    },

    obstacles: {
      // Odstranitelný vrak staré dřevěné bárky na břehu
      'Vrak bárky': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.22);
        H.shadow(ctx, 0, 0, 42, 24);
        // Rozbitý trup lodě
        H.poly(ctx, [
          [-38, -16], [16, -21], [42, 0], [16, 21], [-38, 16], [-32, 0],
        ], '#784c2e', OBRYS_ZATOKA, 2.2);
        H.poly(ctx, [
          [-31, -11], [14, -15], [33, 0], [14, 15], [-31, 11],
        ], '#4e311d', OBRYS_ZATOKA, 1.4);
        // Žebra paluby a prasklá prkna
        for (const lx of [-20, -6, 8, 20]) {
          H.line(ctx, [[lx, -13], [lx, 13]], '#a16c46', 2.4);
        }
        // Roztržená bílá plachta přehozená přes bok
        H.poly(ctx, [[-12, -20], [12, -16], [6, 12], [-18, 6]], '#e2e8f0', OBRYS_ZATOKA, 1.6);
        H.poly(ctx, [[-9, -16], [7, -13], [2, -2], [-12, -4]], '#ffffff');
        ctx.restore();
      },

      // Odstranitelná těžká železná kotva s řetězem
      'Kotva korzárů': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(0.45);
        H.shadow(ctx, 0, 0, 32, 28);
        // Rezavý řetěz vedoucí stranou
        for (let i = 0; i < 4; i++) {
          H.ellipse(ctx, -22 + i * 5, -20 + i * 3, 5, 3, null, '#475569', 2.4, 0.5);
        }
        // Ramena kotvy
        H.poly(ctx, [
          [-18, 12], [-28, 22], [-16, 26], [0, 18], [16, 26], [28, 22], [18, 12], [0, 22],
        ], '#475569', OBRYS_ZATOKA, 2.0);
        // Hlavní dřík a příčné břevno kotvy
        H.box(ctx, -4, -26, 8, 48, 3, '#64748b', OBRYS_ZATOKA, 2.0);
        H.box(ctx, -18, -18, 36, 7, 2.5, '#784c2e', OBRYS_ZATOKA, 1.8);
        // Oko kotvy a světlý kovový odlesk
        H.ellipse(ctx, 0, -28, 7, 7, null, '#94a3b8', 3.2);
        H.box(ctx, -2, -22, 2.5, 38, 1, '#cbd5e1');
        ctx.restore();
      },

      // Odstranitelný korálový pilíř
      'Korálový pilíř': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 32, 30);
        H.blob(ctx, cx, cy, 30, 28, '#8c7d6b', OBRYS_ZATOKA, 2.1, 0.09);
        koralTrs(ctx, H, cx - 2, cy - 2, 22, '#fb7185', '#ffe4e6');
        H.ellipse(ctx, cx + 10, cy + 10, 8, 7, '#14b8a6', OBRYS_ZATOKA, 1.4);
      },
    },
  };

  // ============================================================================
  // MAPA 3 (EXTREME): SOPEČNÁ KALDERA
  // Velký žhavý sopečný kráter uprostřed. Ve 1. fázi vede jen jižní cesta,
  // ve 12. vlně láva prorazí severní kratší průsmyk (otevře druhou cestu!)
  // a ve 24. vlně kaldera zintenzivní žár a slizáci ještě zrychlí.
  // ============================================================================

  TD.maps.push(mapa({
    id: 'sopecna_kaldera',
    name: 'Sopečná kaldera',
    difficulty: 'extreme',
    hint: 'Ve 12. vlně se otevře kratší severní cesta',
    phases: [
      {
        wave: 1,
        name: 'Dřímající sopka',
        note: 'Zatím je průchodná jen jižní cesta kolem kráteru.',
        open_paths: [0],
      },
      {
        wave: 12,
        name: 'Průlom průsmyku',
        note: 'Otevře se kratší severní cesta kolem sopky! Slizáci půjdou oběma cestami.',
        open_paths: [0, 1],
        speed_mult: 1.05,
      },
      {
        wave: 24,
        name: 'Běsnění kaldery',
        note: 'Kráter sálá žárem a slizáci zrychlí na obou cestách.',
        open_paths: [0, 1],
        speed_mult: 1.12,
      },
    ],
    // Jižní cesta ~ 1298 px, severní kratší cesta ~ 1137 px (extreme: 1100–1500 px každá)
    paths: [
      P(
        [0, 470],
        [180, 470], [200, 475], [215, 490], [220, 510],
        [220, 595], [225, 615], [240, 630], [260, 635],
        [720, 635], [740, 630], [755, 615], [760, 595],
        [760, 510], [765, 490], [780, 475], [800, 470],
        [1040, 470]
      ),
      P(
        [0, 240],
        [200, 240], [224, 236], [246, 224],
        [334, 136], [356, 118], [382, 108], [410, 105],
        [630, 105], [658, 108], [684, 118], [706, 136],
        [794, 224], [816, 236], [840, 240],
        [1040, 240]
      ),
    ],
    water_zones: [
      voda('Termální pramen', 800, 295, 165, 120),
    ],
    obstacles: [
      zakaz('Lávový kráter', 360, 245, 300, 230),
      prekazka('Obsidiánová věž', 65, 315, 85, 85, 650),
      prekazka('Čedičový monolit', 465, 515, 90, 70, 550),
      prekazka('Čedičový monolit', 465, 155, 90, 65, 550),
    ],
  }));

  let sopkaJiskry = [];
  let sopkaBubliny = [];

  TD.mapArt.sopecna_kaldera = {
    colors: [
      { grass: '#595154', wood: '#703a30', road: '#b09d8b' }, // Fáze 0: Dřímající sopka
      { grass: '#524447', wood: '#873324', road: '#a6907e' }, // Fáze 1: Průlom průsmyku
      { grass: '#4a383c', wood: '#9e2c1b', road: '#9c8472' }, // Fáze 2: Běsnění kaldery
    ],
    bare: true,
    water: (ctx, H, z, t) => H.pool(ctx, z, t, { bank: '#c98a3c', line: OBRYS_SOPKA, deep: '#0d7f86', mid: '#22a79c', edge: '#e6d36a', wave: '235,255,240', kind: 'spring' }),

    decor(ctx, H) {
      sopkaBubliny = [];
      const ph = H.phase || 0, jiskry = sopkaJiskry[ph] = [];

      // 1. Ploché popelavé a ohořelé skvrny na čedičové půdě
      H.scatter(28, 22, (x, y) => {
        H.blob(ctx, x, y, H.rnd(18, 34), H.rnd(12, 22), H.pick([
          'rgba(28, 20, 22, 0.24)',
          'rgba(120, 96, 92, 0.16)',
          ph >= 2 ? 'rgba(234, 88, 12, 0.14)' : 'rgba(68, 56, 60, 0.20)',
        ]));
      });

      // 2. Ploché čedičové pukliny (ve 2. a 3. fázi část puklin žhne oranžovým žárem)
      H.scatter(24, 18, (x, y, i) => {
        const a = H.rnd(0, TAU);
        const l1 = H.rnd(11, 20), l2 = H.rnd(9, 17);
        const x2 = x + Math.cos(a) * l1, y2 = y + Math.sin(a) * l1;
        const x3 = x2 + Math.cos(a + H.rnd(-0.8, 0.8)) * l2;
        const y3 = y2 + Math.sin(a + H.rnd(-0.8, 0.8)) * l2;
        const zhave = (ph === 1 && i % 3 === 0) || (ph >= 2 && i % 2 === 0);
        H.line(ctx, [[x, y], [x2, y2], [x3, y3]], zhave ? '#ea580c' : 'rgba(26, 18, 20, 0.48)', zhave ? 2.2 : 1.5);
        if (zhave) {
          H.line(ctx, [[x, y], [x2, y2], [x3, y3]], '#fde047', 0.9);
        }
      });

      // 3. Ploché vyryté trpasličí ohnivé runy v kameni
      H.scatter(10, 24, (x, y) => {
        H.ellipse(ctx, x, y, 10, 9, 'rgba(36, 26, 28, 0.35)', 'rgba(26, 18, 20, 0.55)', 1.2);
        const rCol = ph >= 1 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(180, 140, 120, 0.55)';
        H.line(ctx, [[x - 4, y + 4], [x, y - 5], [x + 4, y + 4]], rCol, 1.4);
        H.line(ctx, [[x - 4, y], [x + 4, y]], rCol, 1.2);
      });

      // 4. Drobné ploché úlomky obsidiánu a žhavé uhlíky
      H.scatter(50, 9, (x, y) => {
        const r = H.rnd(2.6, 4.8);
        const zhar = ph >= 1 && H.rnd(0, 1) < (ph >= 2 ? 0.35 : 0.18);
        H.ellipse(ctx, x, y, r, r * 0.8, zhar ? '#f97316' : H.pick(['#292524', '#44403c', '#78716c']), OBRYS_SOPKA, 1.0);
        if (zhar) H.ellipse(ctx, x - 0.5, y - 0.5, r * 0.45, r * 0.35, '#fef08a');
      });

      // 5. Velké čedičové sloupy a žhnoucí průduchy v pásu 45 px u horního a dolního okraje
      for (const y0 of [22, 698]) {
        for (let x = 90; x < 960; x += H.rnd(78, 125)) {
          if (H.free(x, y0, 18)) {
            cedicSloup(ctx, H, x, y0, H.rnd(15, 22), '#332b2e', '#52474c', ph >= 1 && H.rnd(0, 1) < 0.55);
          }
        }
      }

      // 6. Velké zakázané místo uprostřed: Lávový kráter (360, 245, 300 × 230)
      const cx = 510, cy = 360;
      // Žhavá aura kolem sopky ve 2. a 3. fázi
      if (ph >= 1) {
        H.ellipse(ctx, cx, cy, 152, 118, ph >= 2 ? 'rgba(249, 115, 22, 0.24)' : 'rgba(234, 88, 12, 0.14)');
      }
      // Mohutný tmavý obsidiánový val kráteru
      H.shadow(ctx, cx, cy, 148, 114);
      H.blob(ctx, cx, cy, 144, 110, '#2e2427', OBRYS_SOPKA, 2.5, 0.08);
      H.blob(ctx, cx - 3, cy - 3, 126, 94, '#47383c', OBRYS_SOPKA, 1.8, 0.08);
      // Žhavé magmatické jezero uvnitř kráteru
      H.blob(ctx, cx, cy + 2, 108, 78, '#b91c1c', OBRYS_SOPKA, 2.0, 0.09);
      H.blob(ctx, cx - 2, cy + 1, 92, 64, '#ea580c', null, 0, 0.09);
      H.blob(ctx, cx - 4, cy, 70, 46, ph >= 2 ? '#facc15' : '#f59e0b', null, 0, 0.10);
      H.blob(ctx, cx - 6, cy - 2, 42, 26, '#fef08a', null, 0, 0.10);

      // Ostrovy ztuhlého čediče plovoucí na lávě
      H.blob(ctx, cx - 44, cy - 16, 20, 14, '#292224', OBRYS_SOPKA, 1.8, 0.12);
      H.ellipse(ctx, cx - 48, cy - 19, 8, 5, '#473c40');
      H.blob(ctx, cx + 48, cy + 14, 24, 15, '#292224', OBRYS_SOPKA, 1.8, 0.12);
      H.ellipse(ctx, cx + 43, cy + 11, 10, 6, '#473c40');

      // Prstenec rozeklaných čedičových věžiček na okraji kráteru
      const rim = [
        [cx - 114, cy - 48, 17], [cx - 64, cy - 88, 18], [cx + 58, cy - 90, 18],
        [cx + 118, cy - 42, 17], [cx + 116, cy + 48, 17], [cx + 52, cy + 90, 18],
        [cx - 62, cy + 88, 18], [cx - 116, cy + 44, 16],
      ];
      for (let i = 0; i < rim.length; i++) {
        const [rx, ry, rr] = rim[i];
        cedicSloup(ctx, H, rx, ry, rr, '#2e2427', '#4f4045', ph >= 1 && i % 2 === 0);
      }

      // Příprava lávových bublin v kráteru (6 bublin = 12 tvarů) a odlétajících jisker (12 jisker = 24 tvarů -> celkem 36 <= 40)
      sopkaBubliny = [
        [cx - 12, cy - 12], [cx + 22, cy - 22], [cx + 6, cy + 20],
        [cx - 58, cy + 16], [cx + 68, cy - 14], [cx - 6, cy + 4],
      ];
      const pocetJisker = ph >= 2 ? 12 : (ph === 1 ? 9 : 6);
      for (let i = 0; i < pocetJisker; i++) {
        const a = (i / pocetJisker) * TAU + 0.4;
        jiskry.push([cx + Math.cos(a) * 85, cy + Math.sin(a) * 65, i]);
      }
    },

    live(ctx, H, t) {
      // 1. Pomalu pulzující lávové bubliny v kráteru (12 tvarů)
      for (let i = 0; i < sopkaBubliny.length; i++) {
        const [bx, by] = sopkaBubliny[i];
        const p = (t * 0.65 + i * 0.29) % 1;
        const r = 3 + p * 9;
        const a = (0.75 * (1 - p)).toFixed(2);
        H.ellipse(ctx, bx, by, r, r * 0.82, 'rgba(254, 240, 138,' + (0.35 * (1 - p)).toFixed(2) + ')', 'rgba(255, 251, 235,' + a + ')', 1.6);
      }

      // 2. Stoupající žhavé jiskry vznášející se nad kalderou (max 24 tvarů -> celkem <= 36)
      const jiskry = sopkaJiskry[H.phase || 0] || [];
      for (let i = 0; i < jiskry.length; i++) {
        const [x, y, idx] = jiskry[i];
        const p = (t * 0.4 + idx * 0.21) % 1;
        const px = x + Math.sin(t * 1.4 + idx * 1.7) * 14;
        const py = y - p * 34;
        const alpha = (Math.sin(p * Math.PI)).toFixed(2);
        H.ellipse(ctx, px, py, 4.5, 4.5, 'rgba(249, 115, 22,' + (0.28 * Math.sin(p * Math.PI)).toFixed(2) + ')');
        H.ellipse(ctx, px, py, 1.8, 1.8, 'rgba(254, 240, 138,' + alpha + ')');
      }
    },

    obstacles: {
      // Odstranitelná obsidiánová strážní věž s košem žhavých uhlíků
      'Obsidiánová věž': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        H.shadow(ctx, cx, cy, 36, 35);
        // Osmiboká základna věže z tmavého obsidiánu
        const base = [];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + Math.PI / 8;
          base.push([cx + Math.cos(a) * 35, cy + Math.sin(a) * 35]);
        }
        H.poly(ctx, base, '#261e22', OBRYS_SOPKA, 2.3);
        // Střílny / cimbuří kolem věže
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU;
          H.box(ctx, cx + Math.cos(a) * 26 - 6, cy + Math.sin(a) * 26 - 6, 12, 12, 2, '#3f3338', OBRYS_SOPKA, 1.5);
        }
        // Vnitřní plošina a žhavý ohnivý koš uprostřed věže
        H.ellipse(ctx, cx, cy, 22, 22, '#3b2f35', OBRYS_SOPKA, 1.8);
        H.ellipse(ctx, cx, cy, 13, 13, '#b91c1c', OBRYS_SOPKA, 1.5);
        H.ellipse(ctx, cx - 1, cy - 1, 9, 9, '#f97316');
        H.ellipse(ctx, cx - 2, cy - 2, 4.5, 4.5, '#fef08a');
      },

      // Odstranitelný trs žhnoucích čedičových monolitů
      'Čedičový monolit': (ctx, H, w, h) => {
        const cx = w / 2, cy = h / 2;
        cedicSloup(ctx, H, cx - 18, cy + 4, 18, '#30272a', '#4d4045', false);
        cedicSloup(ctx, H, cx + 18, cy + 6, 17, '#292124', '#45393e', true);
        cedicSloup(ctx, H, cx, cy - 5, 22, '#3a2f34', '#5c4e54', true);
      },
    },
  };
})();