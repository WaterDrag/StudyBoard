// ═══ td-maps.js — další mapy hry Obrana království (první dvě jsou v td-data.js)
// Mapa = cesty + voda + překážky, pozadí se z nich kreslí samo ve všech stylech grafiky.
//   hint       text pod názvem ve výběru map
//   path_mode  'alternate' = každá vlna jde jen jednou cestou a cesty se střídají (path_names = jména cest)
//   theme      prostředí: 'autumn' | 'winter' | 'desert' | 'swamp' (přebarví hotové pozadí, THEMES v td-render.js), jinak letní louka
//   hidden     překážka, která jen brání stavění a nekreslí se (pod hradem uprostřed mapy)
// Voda se překresluje každý snímek, cesta proto nesmí vést přes vodní obdélník.
(() => {
  // Zaoblí rohy lomené čáry. Jen násobení a zaokrouhlení, ať mají v co-opu všichni stejné body.
  const round = (pts, r = 46) => {
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1];
      const la = Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2), lc = Math.sqrt((c[0] - b[0]) ** 2 + (c[1] - b[1]) ** 2), k = Math.min(r, la / 2, lc / 2);
      const p = [b[0] + (a[0] - b[0]) * k / la, b[1] + (a[1] - b[1]) * k / la], q = [b[0] + (c[0] - b[0]) * k / lc, b[1] + (c[1] - b[1]) * k / lc];
      for (let j = 0; j <= 5; j++) { const t = j / 5, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); }
    }
    out.push(pts[pts.length - 1]);
    return out.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })).filter((p, i, l) => !i || p.x !== l[i - 1].x || p.y !== l[i - 1].y);
  };
  const flip = pts => pts.map(([x, y]) => [x, 720 - y]);
  const water = (name, x, y, width, height) => ({ name, x, y, width, height });
  const rock = (name, x, y, width, height, cost) => ({ name, x, y, width, height, removable: !!cost, ...(cost ? { remove_cost_gold: cost } : {}) });
  const map = m => ({ canvas_size: { width_px: 1280, height_px: 720 }, playable_area: { width_px: 1040, height_px: 720 }, track_width_px: 44, water_zones: [], obstacles: [], ...m });

  const mlyn = [[0, 210], [140, 210], [140, 80], [330, 80], [330, 210], [520, 210], [520, 80], [710, 80], [710, 210], [900, 210], [900, 110], [1040, 110]];
  const prusmyk = [[0, 120], [300, 120], [420, 220], [640, 220], [760, 120], [1040, 120]];

  TD.maps.push(
    map({
      id: 'oblezeny_hrad', theme: 'desert', name: 'Obležený hrad', difficulty: 'easy', hint: 'Dlouhá cesta se stáčí k hradu uprostřed',
      paths: [round([[0, 110], [900, 110], [900, 610], [150, 610], [150, 360], [640, 360]], 70)],
      water_zones: [water('Severní rybník', 300, 190, 190, 95), water('Jižní rybník', 300, 440, 190, 95)],
      obstacles: [{ ...rock('Hrad', 588, 284, 84, 152), hidden: true }, rock('Mechový balvan', 735, 440, 90, 80)],
    }),
    map({
      id: 'jezerni_hraz', theme: 'swamp', name: 'Jezerní hráz', difficulty: 'medium', hint: 'Málo pevniny, vládnou lodě',
      paths: [round([[0, 360], [200, 360], [200, 130], [520, 130], [520, 590], [840, 590], [840, 330], [1040, 330]])],
      water_zones: [water('Velké jezero', 250, 180, 220, 350), water('Hluboké jezero', 570, 50, 220, 490), water('Rákosová tůň', 30, 430, 170, 250), water('Hradní jezero', 890, 440, 125, 240)],
    }),
    map({
      id: 'stary_mlyn', theme: 'autumn', name: 'Starý mlýn', difficulty: 'hard', hint: 'Cesty se po každé vlně střídají',
      path_mode: 'alternate', path_names: ['horní cesta', 'dolní cesta'],
      paths: [round(mlyn), round(flip(mlyn))],
      water_zones: [water('Horní rybník', 365, 45, 120, 100), water('Dolní rybník', 365, 575, 120, 100)],
      obstacles: [rock('Rozbořená věž mlýna', 560, 125, 110, 110, 600), rock('Rozbořená sýpková věž', 560, 485, 110, 110, 600), rock('Skalní útes u mlýna', 400, 300, 190, 120)],
    }),
    map({
      id: 'tri_prusmyky', theme: 'winter', name: 'Tři průsmyky', difficulty: 'extreme', hint: 'Tři krátké cesty a tři brány najednou',
      paths: [round(prusmyk), [{ x: 0, y: 360 }, { x: 1040, y: 360 }], round(flip(prusmyk))],
      water_zones: [water('Severní pleso', 120, 195, 150, 100), water('Jižní pleso', 120, 425, 150, 100)],
      obstacles: [rock('Severní skalní útes', 450, 256, 160, 70, 800), rock('Jižní skalní útes', 450, 394, 160, 70, 800), rock('Horní skalní útes', 780, 195, 130, 105), rock('Dolní skalní útes', 780, 420, 130, 105)],
    }),
  );
})();
