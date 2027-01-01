// Pravidla SV kvízu (js/pyramida-board.js): plná pyramida má vždy právě jednoho vítěze,
// počítání zbývajících políček sedí a silnější bot vybírá líp. Spuštění: node tools/check-pyramida.js
// (jen část: … plna | partie | naskok, části jdou pustit najednou)
const P = require('../js/pyramida-board.js');
const part = process.argv[2];
let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.error('✗ ' + m); } };
if (!part || part === 'plna') for (const rows of [5, 6, 7]) {
  const b = P.board(rows), n = b.cells.length;
  ok(n === rows * (rows + 1) / 2, 'počet políček');
  ok(b.cells.every(c => c.adj.every(x => b.cells[x].adj.includes(c.i))), 'sousedství je vzájemné');
  ok(P.need(b, {}, 'a') === rows, `prázdná pyramida potřebuje ${rows}, vyšlo ${P.need(b, {}, 'a')}`);
  for (let t = 0; t < 4000; t++) {
    const own = {}; b.cells.forEach(c => { own[c.i] = Math.random() < 0.5 ? 'a' : 'b'; });
    const a = P.won(b, own, 'a'), z = P.won(b, own, 'b');
    ok(!!a !== !!z, 'právě jeden vítěz');
    ok((P.need(b, own, 'a') === 0) === !!a, 'need = 0 právě při výhře');
  }
}
// Partie botů: q = jak často hráč odpoví správně, lvl = jak dobře vybírá políčka, hcp = náskok hráče a
function game(rows, A, B, hcp = 0) {
  const b = P.board(rows), own = {}, pl = { a: A, b: B };
  const take = p => P.botPick(b, own, p, p === 'a' ? 'b' : 'a', pl[p].lvl);
  for (let i = 0; i < hcp; i++) own[take('a')] = 'a';
  let t = Math.random() < 0.5 ? 'a' : 'b', q = 0; const grey = {};
  for (;;) {
    const o = t === 'a' ? 'b' : 'a', c = take(t), T = Math.random() < pl[t].q, O = Math.random() < (grey[c] ? pl[o].q : Math.min(1, pl[o].q * 1.15));
    q++;
    if (T) own[c] = t; else if (O) own[c] = o; else grey[c] = 1;
    if (own[c] && P.won(b, own, own[c])) return { w: own[c], q };
    if (q > 500) return { w: null, q };
    t = o;
  }
}
const row = (label, rows, A, B, h) => {
  const N = 1500; let w = 0, q = 0; for (let i = 0; i < N; i++) { const g = game(rows, A, B, h); if (g.w === 'a') w++; q += g.q; ok(g.w, 'partie skončí'); }
  console.log(label.padEnd(44), `a vyhraje ${Math.round(w / N * 100)} %, otázek průměrně ${(q / N).toFixed(1)}`);
  return w / N;
};
const s = { q: 0.7, lvl: 0.7 };
if (!part || part === 'partie') {
  for (const r of [5, 6, 7]) row(`${r} řad, stejní hráči`, r, s, s);
  ok(row('6 řad, lepší výběr políček', 6, { q: 0.7, lvl: 0.95 }, { q: 0.7, lvl: 0 }) > 0.55, 'lepší taktika vyhrává');
}
if (!part || part === 'naskok') for (const h of [0, 1, 2, 3, 4]) row(`6 řad, umí 50 % proti 80 %, náskok ${h}`, 6, { q: 0.5, lvl: 0.7 }, { q: 0.8, lvl: 0.7 }, h);
console.log(bad ? `CHYBY: ${bad}` : 'OK'); process.exit(bad ? 1 : 0);
