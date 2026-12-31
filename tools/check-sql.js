// Projde všechna zadání v cviceni/sql-ulohy.js: řešení musí projít vlastní kontrolou a prázdná nebo cizí odpověď ne.
//   node tools/check-sql.js
const T = require('../cviceni/tsql.js'); globalThis.TSQL = T;
const U = require('../cviceni/sql-ulohy.js'), { zkontroluj } = require('../cviceni/sql-kontrola.js');
let n = 0, bad = 0;
const no = (w, m) => { bad++; console.log('CHYBA', w, '→', m); };
for (const p of Object.values(U.PARTS)) for (const k of p.list) {
  const fill = k.fill.replace(/\[\[(.*?)\]\]/g, '$1');
  const all = [['doplň', { ref: fill, base: k.fbase ?? k.base }, fill], ...k.v.map((v, i) => ['zpaměti ' + (i + 1), v, v.ref])];
  for (const [w, v, text] of all) {
    n++; const u = { ...k, probe: undefined, ...v, base: v.base ?? k.base }, r = zkontroluj(u, text);
    if (!r.ok) no(`${k.id} ${w}`, r.msg);
    if (zkontroluj(u, '').ok) no(`${k.id} ${w}`, 'projde prázdná odpověď');
    for (const [w2, , t2] of all) if (t2 !== text && zkontroluj(u, t2).ok) no(`${k.id} ${w}`, `projde i odpověď „${w2}“`);
    if (/^SELECT/.test(text) && r.run?.sets[0].rows.length < 1) no(`${k.id} ${w}`, 'výsledek je prázdný');
  }
}
for (const t of U.TEMATA) { const s = U.zkouska(t); s.forEach((u, i) => { n++; const r = zkontroluj(u, u.ref); if (!r.ok) no(`zkouška ${t.db} ${i + 1}`, r.msg); if (zkontroluj(u, 'SELECT 1').ok) no(`zkouška ${t.db} ${i + 1}`, 'projde SELECT 1'); }); }
console.log(`Zkontrolováno ${n} zadání, chyb ${bad}.`);
process.exitCode = bad ? 1 : 0;
