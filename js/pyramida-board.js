// ═══ pyramida-board.js — SV kvíz: pyramida políček, sousedé, spojení stran a tahy bota
// Bez stránky a bez Firebase, ať jde pravidla zkoušet i v node (module.exports dole).
// Políčka mají čísla po řádcích shora: 0 / 1 2 / 3 4 5 / … Strany: 0 = levá, 1 = pravá, 2 = spodní,
// rohové políčko patří ke dvěma. Na plné pyramidě spojí všechny tři strany vždycky právě jeden hráč.
const PYB = (() => {
  const cache = {};
  function board(rows) {
    if (cache[rows]) return cache[rows];
    const id = (r, c) => r * (r + 1) / 2 + c, cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c <= r; c++) {
      const adj = [[r, c - 1], [r, c + 1], [r - 1, c - 1], [r - 1, c], [r + 1, c], [r + 1, c + 1]]
        .filter(([a, b]) => a >= 0 && a < rows && b >= 0 && b <= a).map(([a, b]) => id(a, b));
      const sides = []; if (c === 0) sides.push(0); if (c === r) sides.push(1); if (r === rows - 1) sides.push(2);
      cells.push({ i: id(r, c), r, c, adj, sides });
    }
    return cache[rows] = { rows, cells };
  }
  // Souvislé skupiny políček hráče: [{ cells, sides }], nejdřív ta s nejvíc stranami
  function groups(b, own, p) {
    const seen = new Set(), out = [];
    b.cells.forEach(({ i }) => {
      if (own[i] !== p || seen.has(i)) return;
      const q = [i], sides = new Set(); seen.add(i);
      for (let k = 0; k < q.length; k++) {
        b.cells[q[k]].sides.forEach(s => sides.add(s));
        b.cells[q[k]].adj.forEach(n => { if (own[n] === p && !seen.has(n)) { seen.add(n); q.push(n); } });
      }
      out.push({ cells: q, sides: [...sides].sort() });
    });
    return out.sort((x, y) => y.sides.length - x.sides.length || y.cells.length - x.cells.length);
  }
  const won = (b, own, p) => { const g = groups(b, own, p)[0]; return g && g.sides.length === 3 ? g.cells : null; };
  // Kolik políček hráči ještě chybí do spojení všech stran (soupeřova nejdou použít)
  function need(b, own, p) {
    const cost = i => (own[i] === p ? 0 : own[i] ? Infinity : 1);
    const from = side => {   // prohledávání do šířky, vlastní políčka (cena 0) jdou dopředu
      const d = new Array(b.cells.length).fill(Infinity), q = [];
      b.cells.forEach(({ i, sides }) => { const w = cost(i); if (sides.includes(side) && w < Infinity) { d[i] = w; if (w) q.push(i); else q.unshift(i); } });
      for (let i; (i = q.shift()) !== undefined;) for (const n of b.cells[i].adj) {
        const w = cost(n);
        if (d[i] + w < d[n]) { d[n] = d[i] + w; if (w) q.push(n); else q.unshift(n); }
      }
      return d;
    };
    const [x, y, z] = [0, 1, 2].map(from);
    return Math.min(...b.cells.map(({ i }) => (cost(i) === Infinity ? Infinity : x[i] + y[i] + z[i] - 2 * cost(i))));
  }
  // Tah bota: políčko, které nejvíc přiblíží jeho a oddálí soupeře; slabší bot víc náhodně
  function botPick(b, own, me, opp, level = 0.65, rnd = Math.random) {
    let best = null, bs = -Infinity;
    b.cells.forEach(({ i, adj }) => {
      if (own[i]) return;
      const o = { ...own, [i]: me };
      const s = Math.min(50, need(b, o, opp)) - 1.05 * Math.min(50, need(b, o, me)) + adj.length * 0.05 + rnd() * (1 - level) * 4;
      if (s > bs) { bs = s; best = i; }
    });
    return best;
  }
  return { board, groups, won, need, botPick };
})();
if (typeof module !== 'undefined') module.exports = PYB;
