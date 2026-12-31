// ═══ sql-kontrola.js — odpověď i řešení se spustí nad stejnou databází a porovná se, co z nich vyšlo
// Projde tedy každý zápis se správným výsledkem, nejen ten, který je v řešení.
(function (root) {
'use strict';
const cache = {};
const db = text => cache[text] ||= (() => { const r = text.trim() ? TSQL.run(TSQL.empty(), text) : { db: TSQL.empty() }; if (r.err) throw new Error('Základ úlohy: ' + r.err.msg); return r.db; })();
// u = { base, ref, order, names, need, probe } → { ok, msg, line, run }
function zkontroluj(u, text) {
  const base = db(u.base || ''), run = TSQL.run(base, text), want = TSQL.run(base, u.ref);
  if (run.err) return { ok: false, msg: run.err.msg, line: run.err.line, run };
  const no = msg => ({ ok: false, msg, run });
  let d = TSQL.compare(run, want, u);
  if (d) return no(d);
  if (/INSERT INTO Navsteva .*\(7, 2, 3\);\s*$/s.test(u.base || '')) {   // plná databáze festivalu: ještě jednou s jinými daty
    const b2 = db(u.base + '\n' + ULOHY.JINAK), r2 = TSQL.run(b2, text);
    d = TSQL.compare(r2, TSQL.run(b2, u.ref), u);
    if (d) return no('Na těchhle datech to vychází, ale s jinými daty už ne. Zkontroluj podmínky podle zadání.');
  }
  const bare = text.replace(/--.*$/gm, '').replace(/\/\*[^]*?\*\//g, '');
  for (const [re, m] of u.need || []) if (!re.test(bare)) return no(m);
  for (const [sql, vals, m] of u.probe || []) for (const v of vals) {
    const q = sql.replace('?', v), a = TSQL.run(run.db, q), b = TSQL.run(want.db, q);
    if (!!a.err !== !!b.err || (!b.err && (TSQL.setsDiff(a.sets, b.sets) || TSQL.dbDiff(a.db, b.db)))) return no(m);
  }
  return { ok: true, run };
}
root.zkontroluj = zkontroluj;
if (typeof module !== 'undefined') module.exports = { zkontroluj };
})(typeof window !== 'undefined' ? window : globalThis);
