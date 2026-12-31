// ═══ tsql.js — malý SQL Server pro procvičování (cviceni/sql.html), bez knihoven a bez internetu
// Umí tu část T-SQL, která je v okruzích k praktické maturitě: CREATE/ALTER/DROP TABLE, INSERT, UPDATE, DELETE, SELECT
// (JOIN, GROUP BY, HAVING, poddotazy), pohledy, transakce a uložené procedury. Chyby hlásí česky a radí.
//   TSQL.empty()              prázdný server
//   TSQL.run(db, text)        → { db, sets, msgs, err, tran }; předaná db se nemění
//   TSQL.live(db, text)       totéž pro živý editor: chybný příkaz přeskočí a chyby vrátí všechny
//   TSQL.compare(mam, chci, { order }) → null, nebo česky první rozdíl
//   TSQL.skeleton(text)       kostra příkazu: klíčová slova zůstanou, zbytek jsou tři tečky
(function (root) {
'use strict';
class SqlErr extends Error { constructor(m, line) { super(m); this.line = line; } }
const bad = (m, t) => { const e = new SqlErr(m, t && t.line); if (t && t.len) { e.pos = t.pos; e.len = t.len; } throw e; };   // pos a len = slovo, kterého se chyba týká (v rámci dávky)
const low = s => String(s).toLowerCase();
const KW = new Set(('ADD ALL ALTER AND AS ASC AUTHORIZATION BEGIN BETWEEN BY CASCADE CASE CATCH CHECK COLUMN COMMIT CONSTRAINT CREATE CROSS DATABASE DECLARE DEFAULT DELETE DESC DISTINCT DROP ELSE END EXEC EXECUTE EXISTS FOREIGN FROM FULL GROUP HAVING IDENTITY IF IN INNER INSERT INTO IS JOIN KEY LEFT LIKE NOT NULL ON OR ORDER OUTER OUTPUT PRIMARY PRINT PROC PROCEDURE REFERENCES RETURN RIGHT ROLLBACK SELECT SET TABLE THEN TOP TRAN TRANSACTION TRY UNION UNIQUE UPDATE USE VALUES VIEW WHEN WHERE').split(' '));
const SOFT = new Set(['CATCH', 'TRY', 'OUTPUT', 'CASCADE']);   // smí být i názvem
const TYPES = { INT: 'int', INTEGER: 'int', BIGINT: 'int', SMALLINT: 'int', TINYINT: 'int', BIT: 'bit', DECIMAL: 'dec', NUMERIC: 'dec', MONEY: 'dec', SMALLMONEY: 'dec', FLOAT: 'dec', REAL: 'dec', CHAR: 'str', VARCHAR: 'str', NCHAR: 'str', NVARCHAR: 'str', TEXT: 'str', NTEXT: 'str', DATE: 'date', TIME: 'time', DATETIME: 'dt', DATETIME2: 'dt', SMALLDATETIME: 'dt' };
const FAM = { int: 'celé číslo (INT)', bit: 'ano/ne (BIT)', dec: 'desetinné číslo (DECIMAL)', str: 'text (NVARCHAR)', date: 'datum (DATE)', time: 'čas (TIME)', dt: 'datum a čas (DATETIME)' };
const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX']);

function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function near(word, list) {
  let best = null, bd = 9;
  for (const x of list) { const d = lev(low(word), low(x)); if (d < bd || (d === bd && best && x.length > best.length)) { bd = d; best = x; } }
  return best && bd > 0 && bd <= (word.length > 7 ? 3 : word.length > 4 ? 2 : 1) ? best : null;
}

// ── Rozdělení na slova ───────────────────────────────────────
function lex(text, line0) { const at = {}; try { return lex0(text, line0, at); } catch (e) { e.pos = at.i; e.len = 1; throw e; } }
function lex0(text, line0 = 1, at) {
  const out = []; let i = 0, line = line0;
  const push = (t, v, x) => out.push({ t, v, up: t === 'id' && !x ? v.toUpperCase() : '', line, pos: at.i, ...x });
  while (i < text.length) {
    const c = text[at.i = i];
    if (c === '\n') { line++; i++; continue; }
    if (/\s|\u00a0|\ufeff/.test(c)) { i++; continue; }
    if (text.startsWith('--', i)) { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (text.startsWith('/*', i)) { const e = text.indexOf('*/', i); if (e < 0) throw new SqlErr('Komentář /* není ukončený pomocí */.', line); line += text.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
    if (/[„“”‚‘’´`]/.test(c)) throw new SqlErr(`Znak ${c} SQL Server nezná. Text patří do rovných apostrofů, třeba 'Rock'.`, line);
    if (c === "'" || ((c === 'N' || c === 'n') && text[i + 1] === "'")) {
      let j = i + (c === "'" ? 1 : 2), s = '';
      const from = line;
      for (;;) {
        if (j >= text.length) throw new SqlErr("Textu chybí ukončovací apostrof '.", from);
        if (text[j] === "'") { if (text[j + 1] === "'") { s += "'"; j += 2; continue; } break; }
        if (text[j] === '\n') line++;
        s += text[j++];
      }
      push('str', s); i = j + 1; continue;
    }
    if (c === '"' || c === '[') {
      const e = text.indexOf(c === '"' ? '"' : ']', i + 1);
      if (e < 0) throw new SqlErr(`Chybí ukončovací ${c === '"' ? '"' : ']'}.`, line);
      push('id', text.slice(i + 1, e), { up: '', dq: c === '"' }); i = e + 1; continue;
    }
    let m = /^\d+(\.\d+)?/.exec(text.slice(i, i + 40));
    if (m) { push('num', m[0]); i += m[0].length; continue; }
    m = /^@{1,2}[\p{L}\p{N}_]+/u.exec(text.slice(i, i + 130));
    if (m) { push('var', m[0]); i += m[0].length; continue; }
    m = /^[\p{L}_#][\p{L}\p{N}_#$]*/u.exec(text.slice(i, i + 130));
    if (m) { push('id', m[0]); i += m[0].length; continue; }
    m = /^(<>|<=|>=|!=|==|&&|\|\||[-+*\/%=<>(),.;:!])/.exec(text.slice(i, i + 2));
    if (!m) throw new SqlErr(`Znak ${c} sem nepatří.`, line);
    if (m[0] === '==') throw new SqlErr('V SQL se porovnává jedním rovnítkem: =', line);
    if (m[0] === '&&') throw new SqlErr('Místo && se v SQL píše AND.', line);
    if (m[0] === '||') throw new SqlErr('Místo || se v SQL píše OR (a texty se spojují pomocí +).', line);
    push('op', m[0]); i += m[0].length;
  }
  out.push({ t: 'end', v: 'konec', up: '', line });
  out.forEach((t, n) => { if (t.t !== 'end') t.len = text.slice(t.pos, out[n + 1].pos ?? text.length).replace(/(--[^\n]*|\/\*[^]*?\*\/|\s)+$/, '').length; });
  return out;
}

// ── Čtení příkazů ────────────────────────────────────────────
class Parser {
  constructor(toks) { this.k = toks; this.i = 0; }
  get c() { return this.k[Math.min(this.i, this.k.length - 1)]; }
  peek(n = 1) { return this.k[Math.min(this.i + n, this.k.length - 1)]; }
  is(...w) { return w.every((x, n) => this.peek(n).up === x); }
  op(o) { return this.c.t === 'op' && this.c.v === o; }
  eat(...w) { if (!this.is(...w)) return false; this.i += w.length; return true; }
  eatOp(o) { if (!this.op(o)) return false; this.i++; return true; }
  fail(want) {
    const t = this.c, p = this.k[this.i - 1];
    if (t.up === 'LIMIT' || p?.up === 'LIMIT') bad('LIMIT je z MySQL. V SQL Serveru se píše SELECT TOP 3 …', t);
    if (t.up === 'AUTO_INCREMENT') bad('AUTO_INCREMENT je z MySQL. V SQL Serveru se píše IDENTITY(1,1).', t);
    for (const x of [t, p]) if (x && x.up && !KW.has(x.up) && x.v.length > 2) {
      const n = near(x.up, KW);
      if (n && (n.length > 3 || x === t)) bad(`Nerozumím slovu ${x.v}. Nemá tam být ${n}?`, x);
    }
    if (t.v === '(' && /^(COUNT|SUM|AVG|MIN|MAX)$/.test(p?.up)) bad(`Před ${p.v} chybí čárka.`, p);
    const at = t.t === 'end' ? 'Příkaz končí moc brzo' : `Chyba u ${t.t === 'str' ? `'${t.v}'` : t.v}`;
    bad(at + (want ? `: čekám ${want}.` : '.') + (t.t === 'op' && t.v === ')' && p?.v === ',' ? ' Před závorkou je čárka navíc.' : ''), t);
  }
  need(...w) { if (!this.eat(...w)) this.fail(w.join(' ')); }
  needOp(o, why) { if (!this.eatOp(o)) this.fail(why || o); }
  name(what = 'název') {
    const t = this.c;
    if (t.t !== 'id' || (KW.has(t.up) && !SOFT.has(t.up))) {
      if (t.t === 'str') bad(`Názvy se nepíšou do apostrofů: místo '${t.v}' napiš ${t.v}.`, t);
      if (KW.has(t.up)) bad(`Tady čekám ${what}, ale je tu klíčové slovo ${t.up}.`, t);
      this.fail(what);
    }
    this.i++; return t.v;
  }
  obj(what) { let n = this.name(what); while (this.op('.')) { this.i++; n = this.name(what); } return n; }
  names() { this.needOp('('); const r = [this.name('název sloupce')]; while (this.eatOp(',')) r.push(this.name('název sloupce')); this.needOp(')', 'závorku ) nebo čárku'); return r; }
  type() {
    const t = this.c, n = t.up || t.v.toUpperCase();
    if (t.t !== 'id' || !TYPES[n]) {
      const g = t.t === 'id' && near(n, Object.keys(TYPES));
      if (n === 'STRING') bad('Typ STRING v SQL není. Text je NVARCHAR(50).', t);
      if (n === 'BOOLEAN' || n === 'BOOL') bad('Typ BOOLEAN v SQL Serveru není. Používá se BIT.', t);
      if (t.t === 'id' && !KW.has(t.up)) bad(`Datový typ ${t.v} neznám.` + (g ? ` Nemá to být ${g}?` : ''), t);
      this.fail('datový typ, třeba INT nebo NVARCHAR(50)');
    }
    this.i++;
    const r = { n, f: TYPES[n], len: null, p: null };
    if (this.eatOp('(')) {
      if (this.c.v.toUpperCase() === 'MAX') { this.i++; r.len = Infinity; } else { if (this.c.t !== 'num') this.fail('délku'); r.len = +this.c.v; this.i++; }
      if (this.eatOp(',')) { r.p = +this.c.v; this.i++; }
      this.needOp(')');
    } else if (r.f === 'str') r.len = /TEXT/.test(n) ? Infinity : 1;
    if (r.f !== 'str' && r.f !== 'dec') r.len = null;
    return r;
  }
  batch() {
    const r = [];
    while (this.eatOp(';'));
    while (this.c.t !== 'end') { r.push(this.stmt(r.length)); while (this.eatOp(';')); }
    return r;
  }
  stmt(nth = 1) {
    const t = this.c, line = t.line, s = this.stmt0(nth);
    s.line = line; return s;
  }
  stmt0(nth) {
    const t = this.c;
    if (this.is('SELECT')) return this.select();
    if (this.eat('USE')) return { k: 'use', name: this.name('název databáze') };
    if (this.eat('INSERT')) return this.insert();
    if (this.eat('UPDATE')) return this.update();
    if (this.eat('DELETE')) {
      if (this.op('*')) bad('U DELETE se nepíše hvězdička: DELETE FROM Tabulka WHERE …', this.c);
      this.eat('FROM');
      return { k: 'delete', t: this.obj('název tabulky'), where: this.eat('WHERE') ? this.expr() : null };
    }
    if (this.eat('CREATE') || this.is('ALTER')) return this.create(nth);
    if (this.eat('DROP')) return this.drop();
    if (this.eat('BEGIN')) {
      if (this.eat('TRAN') || this.eat('TRANSACTION')) { if (this.c.t === 'id' && !KW.has(this.c.up)) this.i++; return { k: 'begin' }; }
      if (this.eat('TRY')) {
        const a = this.until('TRY'); this.eatOp(';');
        this.need('BEGIN', 'CATCH'); return { k: 'try', a, b: this.until('CATCH') };
      }
      return { k: 'block', a: this.until() };
    }
    if (this.is('COMMIT') || this.is('ROLLBACK')) {
      const k = low(this.c.up); this.i++;
      if (this.eat('TRAN') || this.eat('TRANSACTION')) { if (this.c.t === 'id' && !KW.has(this.c.up)) this.i++; }
      return { k };
    }
    if (this.eat('EXEC') || this.eat('EXECUTE')) return this.exec();
    if (this.eat('DECLARE')) {
      const v = [];
      do { const n = this.variable(); this.eat('AS'); const ty = this.type(); v.push({ n, ty, e: this.eatOp('=') ? this.expr() : null }); } while (this.eatOp(','));
      return { k: 'declare', v };
    }
    if (this.eat('SET')) { const n = this.variable(); this.needOp('='); return { k: 'set', n, e: this.expr() }; }
    if (this.eat('PRINT')) return { k: 'print', e: this.expr() };
    if (this.eat('RETURN')) return { k: 'return', e: this.c.t === 'num' || this.c.t === 'var' || this.op('-') || this.op('(') ? this.expr() : null };
    if (this.eat('IF')) { const c = this.expr(), a = this.stmt(); while (this.op(';') && this.peek().up === 'ELSE') this.i++; return { k: 'if', c, a, b: this.eat('ELSE') ? this.stmt() : null }; }
    if (t.up === 'SHOW' || t.up === 'DESCRIBE') bad(`${t.up} je z MySQL, SQL Server ho nezná.`, t);
    this.fail('příkaz, třeba SELECT nebo CREATE');
  }
  variable() { if (this.c.t !== 'var') this.fail('proměnnou se zavináčem, třeba @Id'); return low(this.k[this.i++].v); }
  until(w) {
    const r = [];
    while (this.eatOp(';'));
    while (!this.is('END')) { if (this.c.t === 'end') bad('Chybí END k BEGIN.', this.c); r.push(this.stmt()); while (this.eatOp(';')); }
    this.i++; if (w) this.need(w);
    if (!r.length) bad('Mezi BEGIN a END nic není.', this.c);
    return r;
  }
  create(nth) {
    const alt = this.eat('ALTER'), t = this.c;
    let orAlter = false;
    if (!alt && this.eat('OR')) { this.need('ALTER'); orAlter = true; }
    if (!alt && this.eat('DATABASE')) return { k: 'createDb', name: this.name('název databáze') };
    if (this.eat('TABLE')) return alt ? this.alter() : this.table();
    const mode = alt ? 'alter' : orAlter ? 'any' : 'new';
    if (this.is('VIEW') || this.is('PROC') || this.is('PROCEDURE')) {
      const view = this.is('VIEW'), W = view ? 'VIEW' : 'PROCEDURE';
      if (nth) bad(`${alt ? 'ALTER' : 'CREATE'} ${W} musí být v dávce první. Napiš před něj na samostatný řádek GO.`, t);
      this.i++;
      const name = this.obj(view ? 'název pohledu' : 'název procedury');
      if (view) {
        const cols = this.op('(') ? this.names() : null;
        this.need('AS');
        const sel = this.select();
        this.eatOp(';');
        if (this.c.t !== 'end') bad('Za pohledem už v téhle dávce nesmí nic být. Ukonči ho řádkem GO.', this.c);
        return { k: 'view', mode, name, cols, sel };
      }
      const params = [], par = this.eatOp('(');
      while (this.c.t === 'var') {
        const p = { n: this.variable() }; this.eat('AS'); p.ty = this.type(); p.def = this.eatOp('=') ? this.primary() : null;
        p.out = this.eat('OUTPUT') || (this.c.up === 'OUT' && !!++this.i);
        params.push(p);
        if (!this.eatOp(',')) break;
        if (this.c.t !== 'var') this.fail('další parametr (nebo je před AS čárka navíc)');
      }
      if (par) this.needOp(')');
      if (this.c.t === 'id' && !this.is('AS') && !KW.has(this.c.up)) bad(`Parametr procedury začíná zavináčem: @${this.c.v}`, this.c);
      this.need('AS');
      const body = this.batch();
      if (!body.length) bad('Procedura nemá žádné tělo. Za AS napiš, co má dělat.', this.c);
      return { k: 'proc', mode, name, params, body };
    }
    this.fail('TABLE, VIEW, PROCEDURE' + (alt ? '' : ' nebo DATABASE'));
  }
  // jedno omezení: PRIMARY KEY, FOREIGN KEY, UNIQUE, CHECK; col = zapsané přímo u sloupce
  constraint(col) {
    const name = this.eat('CONSTRAINT') ? this.name('název omezení') : null;
    const cl = () => { if (this.c.up === 'CLUSTERED' || this.c.up === 'NONCLUSTERED') this.i++; };
    if (this.eat('PRIMARY')) { this.need('KEY'); cl(); return { k: 'pk', name, cols: col && !this.op('(') ? [col] : this.names() }; }
    if (this.eat('UNIQUE')) { cl(); return { k: 'uq', name, cols: col && !this.op('(') ? [col] : this.names() }; }
    if (this.eat('CHECK')) { this.needOp('('); const e = this.expr(); this.needOp(')'); return { k: 'ck', name, e }; }
    if (this.is('FOREIGN') || (col && this.is('REFERENCES'))) {
      let cols = [col];
      if (this.eat('FOREIGN')) { this.need('KEY'); if (!col || this.op('(')) cols = this.names(); }
      this.need('REFERENCES');
      const ref = this.obj('název tabulky, na kterou klíč ukazuje'), refCols = this.op('(') ? this.names() : null, r = { k: 'fk', name, cols, ref, refCols, del: false, line: this.c.line };
      while (this.eat('ON')) {
        const w = this.c.up; if (w !== 'DELETE' && w !== 'UPDATE') this.fail('DELETE nebo UPDATE'); this.i++;
        if (this.eat('CASCADE')) { if (w === 'DELETE') r.del = true; } else { const a = this.c.v.toUpperCase(); this.i++; if (a === 'NO') this.i++; else if (a !== 'SET') this.fail('CASCADE nebo NO ACTION'); else bad('SET NULL tahle procvičovací verze neumí. Použij CASCADE nebo to vynech.', this.c); }
      }
      return r;
    }
    if (name) this.fail('PRIMARY KEY, FOREIGN KEY, UNIQUE nebo CHECK');
    return null;
  }
  column(cons) {
    const t = this.c, name = this.name('název sloupce'), ty = this.type(), c = { name, ty, nn: false, id: null, def: null };
    for (;;) {
      if (this.eat('NOT')) { this.need('NULL'); c.nn = true; continue; }
      if (this.eat('NULL')) { c.nul = true; continue; }
      if (this.eat('IDENTITY')) { c.id = [1, 1]; if (ty.f !== 'int') bad('IDENTITY jde dát jen k celému číslu (INT).', t); if (this.eatOp('(')) { c.id[0] = +this.c.v; this.i++; this.needOp(','); c.id[1] = +this.c.v; this.i++; this.needOp(')'); } continue; }
      if (this.eat('DEFAULT')) { c.def = this.primary(); continue; }
      if (this.is('CONSTRAINT') && this.peek(2).up === 'DEFAULT') { this.i += 3; c.def = this.primary(); continue; }
      const k = this.constraint(name);
      if (!k) break;
      cons.push(k);
    }
    return c;
  }
  table() {
    const name = this.obj('název tabulky'), cols = [], cons = [];
    this.needOp('(', 'závorku ( se seznamem sloupců');
    do {
      if (this.is('CONSTRAINT') || this.is('PRIMARY') || this.is('FOREIGN') || this.is('UNIQUE') || this.is('CHECK')) cons.push(this.constraint());
      else if (this.op(')') && cols.length) break;   // SQL Server čárku za posledním sloupcem snese
      else cols.push(this.column(cons));
    } while (this.eatOp(','));
    if (!this.op(')') && this.c.t === 'id' && this.peek().t === 'id' && !(this.c.line === this.k[this.i - 1].line && near(this.c.up, KW))) bad(`Před ${this.c.v} chybí čárka.`, this.c);
    this.needOp(')', 'čárku nebo závorku )');
    return { k: 'table', name, cols, cons };
  }
  alter() {
    const t = this.obj('název tabulky'), r = { k: 'alter', t };
    if (this.eat('ADD')) {
      if (this.is('COLUMN')) bad('U ADD se slovo COLUMN v SQL Serveru nepíše: ALTER TABLE Tabulka ADD Sloupec typ', this.c);
      r.a = 'add'; r.cols = []; r.cons = [];
      do { const k = this.constraint(); if (k) r.cons.push(k); else r.cols.push(this.column(r.cons)); } while (this.eatOp(','));
      return r;
    }
    if (this.eat('ALTER')) { this.need('COLUMN'); r.a = 'type'; r.col = this.name('název sloupce'); r.ty = this.type(); r.nn = this.eat('NOT') ? (this.need('NULL'), true) : (this.eat('NULL'), false); return r; }
    if (this.eat('DROP')) { r.a = this.eat('CONSTRAINT') ? 'dropCon' : (this.need('COLUMN'), 'dropCol'); r.name = this.name(); return r; }
    if (this.c.up === 'MODIFY' || this.c.up === 'CHANGE') bad(`${this.c.up} je z MySQL. V SQL Serveru se píše ALTER COLUMN.`, this.c);
    this.fail('ADD, ALTER COLUMN nebo DROP COLUMN');
  }
  drop() {
    for (const [w, what] of [['TABLE', 'table'], ['VIEW', 'view'], ['PROCEDURE', 'proc'], ['PROC', 'proc'], ['DATABASE', 'db']]) if (this.eat(w)) {
      const ife = this.eat('IF', 'EXISTS'), names = [this.obj()]; while (this.eatOp(',')) names.push(this.obj());
      return { k: 'drop', what, ife, names };
    }
    this.fail('TABLE, VIEW nebo PROCEDURE');
  }
  insert() {
    this.eat('INTO');
    const r = { k: 'insert', t: this.obj('název tabulky'), cols: this.op('(') ? this.names() : null };
    if (this.c.up === 'VALUE') bad('Píše se VALUES, s S na konci.', this.c);
    if (this.eat('VALUES')) {
      r.rows = [];
      do { this.needOp('(', 'závorku ( s hodnotami'); const v = [this.expr()]; while (this.eatOp(',')) v.push(this.expr()); this.needOp(')', 'čárku nebo závorku )'); r.rows.push(v); } while (this.eatOp(','));
    } else if (this.is('SELECT')) r.sel = this.select(); else this.fail('VALUES');
    return r;
  }
  update() {
    const r = { k: 'update', t: this.obj('název tabulky'), set: [] };
    this.need('SET');
    do { const t = this.c; let c = this.name('název sloupce'); if (this.eatOp('.')) c = this.name(); this.needOp('='); r.set.push({ c, e: this.expr(), line: t.line }); } while (this.eatOp(','));
    if (this.is('AND')) bad('Víc sloupců se v SET odděluje čárkou, ne slovem AND.', this.c);
    r.where = this.eat('WHERE') ? this.expr() : null;
    return r;
  }
  exec() {
    const r = { k: 'exec', ret: null, args: [] };
    if (this.c.t === 'var') { r.ret = this.variable(); this.needOp('='); }
    r.name = this.obj('název procedury');
    if (this.op('(')) bad('U EXEC se parametry nepíšou do závorky: EXEC Procedura @Id = 1', this.c);
    const more = () => this.c.t === 'var' || this.c.t === 'num' || this.c.t === 'str' || this.op('-') || this.is('NULL');
    if (more()) do {
      const a = { n: null };
      if (this.c.t === 'var' && this.peek().v === '=') { a.n = this.variable(); this.i++; }
      a.e = this.expr(); a.out = this.eat('OUTPUT') || (this.c.up === 'OUT' && !!++this.i);
      r.args.push(a);
    } while (this.eatOp(','));
    return r;
  }
  select() {
    this.need('SELECT');
    const s = { k: 'select', items: [], from: [], where: null, group: null, having: null, order: null, line: this.c.line };
    s.distinct = this.eat('DISTINCT');
    if (this.eat('TOP')) { const p = this.eatOp('('); if (this.c.t !== 'num') this.fail('počet řádků'); s.top = +this.c.v; this.i++; if (p) this.needOp(')'); }
    do {
      if (this.is('FROM')) bad('Před FROM je čárka navíc, nebo chybí seznam sloupců.', this.c);
      if (this.eatOp('*')) { s.items.push({ star: '' }); continue; }
      if (this.c.t === 'id' && this.peek().v === '.' && this.peek(2).v === '*') { s.items.push({ star: this.name() }); this.i += 2; continue; }
      if (this.c.t === 'var' && this.peek().v === '=') { const v = this.variable(); this.i++; s.items.push({ into: v, e: this.expr() }); continue; }
      const it = { e: this.expr() };
      if (this.eat('AS')) it.as = this.c.t === 'str' ? this.k[this.i++].v : this.name('nový název sloupce');
      else if (this.c.t === 'id' && (!KW.has(this.c.up) || SOFT.has(this.c.up))) it.as = this.name();
      s.items.push(it);
    } while (this.eatOp(','));
    if (this.eat('INTO')) bad('SELECT INTO tahle procvičovací verze neumí.', this.c);
    if (this.eat('FROM')) {
      s.from.push(this.source(null));
      for (;;) {
        if (this.eatOp(',')) { s.from.push(this.source('CROSS')); continue; }
        let j = null;
        if (this.eat('CROSS')) j = 'CROSS'; else if (this.eat('INNER')) j = 'INNER';
        else for (const w of ['LEFT', 'RIGHT', 'FULL']) if (this.eat(w)) { j = w; this.eat('OUTER'); }
        if (!j && !this.is('JOIN')) break;
        this.need('JOIN');
        const x = this.source(j || 'INNER');
        if (x.join !== 'CROSS') { if (!this.is('ON')) { if (this.is('WHERE') || this.c.t === 'end') bad(`U JOIN ${x.t || ''} chybí ON, tedy podle čeho se tabulky spojí.`, this.c); } this.need('ON'); x.on = this.expr(); }
        s.from.push(x);
      }
    }
    if (this.eat('WHERE')) s.where = this.expr();
    if (this.eat('GROUP')) { this.need('BY'); s.group = [this.expr()]; while (this.eatOp(',')) s.group.push(this.expr()); }
    if (this.is('WHERE')) bad('WHERE musí být před GROUP BY. Pořadí: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY.', this.c);
    if (this.eat('HAVING')) s.having = this.expr();
    if (this.eat('ORDER')) { this.need('BY'); s.order = []; do { const e = this.expr(); s.order.push({ e, desc: this.eat('DESC') || (this.eat('ASC'), false) }); } while (this.eatOp(',')); }
    for (const w of ['WHERE', 'GROUP', 'HAVING']) if (this.is(w)) bad(`${w === 'GROUP' ? 'GROUP BY' : w} je na špatném místě. Pořadí: SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY.`, this.c);
    if (this.is('UNION')) bad('UNION tahle procvičovací verze neumí.', this.c);
    return s;
  }
  source(join) {
    const r = { join };
    if (this.eatOp('(')) { r.sel = this.select(); this.needOp(')'); } else r.t = this.obj('název tabulky');
    if (this.eat('AS')) r.as = this.name('zkratku tabulky');
    else if (this.c.t === 'id' && !KW.has(this.c.up)) r.as = this.name();
    if (r.sel && !r.as) bad('Poddotaz za FROM musí mít název: FROM (SELECT …) AS x', this.c);
    return r;
  }
  expr() { let a = this.and(); while (this.eat('OR')) a = { k: 'or', a, b: this.and() }; return a; }
  and() { let a = this.not(); while (this.eat('AND')) a = { k: 'and', a, b: this.not() }; return a; }
  not() { return this.eat('NOT') ? { k: 'not', a: this.not() } : this.cmp(); }
  cmp() {
    let a = this.add(); const line = this.c.line;
    if (this.eat('IS')) { const n = this.eat('NOT'); this.need('NULL'); return { k: 'null', a, n }; }
    const n = this.is('NOT') && ['LIKE', 'IN', 'BETWEEN'].includes(this.peek().up) && !!++this.i;
    let r = null;
    if (this.eat('LIKE')) r = { k: 'like', a, b: this.add() };
    else if (this.eat('BETWEEN')) { const lo = this.add(); this.need('AND'); r = { k: 'between', a, lo, hi: this.add() }; }
    else if (this.eat('IN')) { this.needOp('(', 'závorku ( se seznamem nebo poddotazem'); if (this.is('SELECT')) r = { k: 'in', a, sel: this.select() }; else { const l = [this.expr()]; while (this.eatOp(',')) l.push(this.expr()); r = { k: 'in', a, l }; } this.needOp(')'); }
    if (r) { r.line = line; return n ? { k: 'not', a: r } : r; }
    if (this.c.t === 'op' && ['=', '<>', '!=', '<', '>', '<=', '>='].includes(this.c.v)) {
      const o = this.k[this.i++].v;
      if (this.is('NULL')) bad(`S NULL se neporovnává pomocí ${o}. Píše se IS ${o === '=' ? '' : 'NOT '}NULL.`, this.c);
      return { k: 'cmp', o: o === '!=' ? '<>' : o, a, b: this.add(), line };
    }
    return a;
  }
  add() { let a = this.mul(); while (this.op('+') || this.op('-')) { const o = this.k[this.i++].v; a = { k: 'bin', o, a, b: this.mul() }; } return a; }
  mul() { let a = this.unary(); while (this.op('*') || this.op('/') || this.op('%')) { const o = this.k[this.i++].v; a = { k: 'bin', o, a, b: this.unary() }; } return a; }
  unary() { if (this.eatOp('-')) return { k: 'neg', a: this.unary() }; this.eatOp('+'); return this.primary(); }
  primary() {
    const t = this.c;
    if (t.t === 'num') { this.i++; return { k: 'lit', v: +t.v, int: !t.v.includes('.') }; }
    if (t.t === 'str') { this.i++; return { k: 'lit', v: t.v }; }
    if (t.t === 'var') { this.i++; return { k: 'var', n: low(t.v), line: t.line }; }
    if (this.eat('NULL')) return { k: 'lit', v: null };
    if (this.eatOp('(')) { const e = this.is('SELECT') ? { k: 'sub', sel: this.select() } : this.expr(); this.needOp(')'); return e; }
    if (this.eat('EXISTS')) { this.needOp('('); const sel = this.select(); this.needOp(')'); return { k: 'exists', sel }; }
    if (this.eat('CASE')) {
      const r = { k: 'case', x: this.is('WHEN') ? null : this.expr(), w: [], e: null };
      while (this.eat('WHEN')) { const c = this.expr(); this.need('THEN'); r.w.push([c, this.expr()]); }
      if (this.eat('ELSE')) r.e = this.expr();
      this.need('END'); return r;
    }
    if (t.t === 'id' && this.peek().v === '(' && this.peek().t === 'op' && (!KW.has(t.up) || t.up === 'LEFT' || t.up === 'RIGHT')) {
      const n = t.v.toUpperCase(); this.i += 2;
      if (n === 'CAST') { const e = this.expr(); this.need('AS'); const ty = this.type(); this.needOp(')'); return { k: 'cast', e, ty }; }
      if (n === 'CONVERT') { const ty = this.type(); this.needOp(','); const e = this.expr(); if (this.eatOp(',')) this.expr(); this.needOp(')'); return { k: 'cast', e, ty }; }
      const r = { k: 'fn', n, a: [], line: t.line };
      if (AGG.has(n)) { r.agg = true; r.distinct = this.eat('DISTINCT'); if (n === 'COUNT' && this.eatOp('*')) { r.star = true; this.needOp(')'); return r; } if (this.op('*')) bad(`${n}(*) nejde, hvězdičku umí jen COUNT.`, t); if (this.op(')')) bad(`Do závorky u ${n} patří sloupec${n === 'COUNT' ? ' nebo hvězdička' : ''}.`, t); }
      if (/^DATE(DIFF|ADD|PART|NAME)$/.test(n)) { r.part = low(this.name('jednotku, třeba YEAR')); this.needOp(','); }
      if (!this.op(')')) do r.a.push(this.expr()); while (this.eatOp(','));
      this.needOp(')'); return r;
    }
    if (AGG.has(t.up)) bad(`Za ${t.up} chybí závorka: ${t.up}(${t.up === 'COUNT' ? '*' : 'sloupec'})`, t);
    if (t.t === 'id') { const n = this.name('sloupec nebo hodnotu'); if (this.eatOp('.')) { const c = this.name('název sloupce'); return { k: 'col', q: n, c, line: t.line }; } return { k: 'col', q: null, c: n, line: t.line, dq: t.dq }; }
    this.fail('sloupec nebo hodnotu');
  }
}

// ── Hodnoty ──────────────────────────────────────────────────
const isDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s); if (!m) return false; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3]; };
const normT = s => s.replace(/^(\d):/, '0$1:').replace(/^(\d\d:\d\d)$/, '$1:00');
const normD = s => s.replace(/^(\d{4})(\d\d)(\d\d)(?=$| )/, '$1-$2-$3').replace(/[T ](\d.*)$/, (m, t) => ' ' + normT(t));
const col8 = new Intl.Collator('cs', { sensitivity: 'accent' });
function cmpV(a, b, t) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'number' || typeof b === 'number') {
    const s = typeof a === 'string' ? a : b, n = Number(s);
    if (s.trim() === '' || Number.isNaN(n)) bad(`Text '${s}' se nedá porovnat s číslem.`, t);
    return typeof a === 'string' ? n - b : a - n;
  }
  a = a.trimEnd(); b = b.trimEnd();
  if (/^\d{4}-\d\d-\d\d/.test(a) || /^\d{4}-\d\d-\d\d/.test(b)) { a = normD(a); b = normD(b); }
  if (/^\d\d:\d\d(:\d\d)?$/.test(a) || /^\d\d:\d\d(:\d\d)?$/.test(b)) { a = normT(a); b = normT(b); }
  return col8.compare(a, b);
}
function cast(v, ty, what = '') {
  if (v === null || v === undefined) return null;
  const w = what ? ` do sloupce ${what}` : '';
  switch (ty.f) {
    case 'int': case 'bit': case 'dec': {
      const n = typeof v === 'number' ? v : Number(String(v).replace(/^\s*$/, 'x'));
      if (Number.isNaN(n)) bad(`Text '${v}' nejde uložit${w}, patří tam číslo.`);
      return ty.f === 'bit' ? +(n !== 0) : ty.f === 'int' ? Math.trunc(n) : ty.n === 'FLOAT' || ty.n === 'REAL' ? n : +n.toFixed(/MONEY/.test(ty.n) ? 4 : ty.p || 0);
    }
    case 'str': {
      const s = String(v);
      if (what && s.length > ty.len) bad(`Text '${s}' je moc dlouhý${w}, vejde se tam jen ${ty.len} znaků.`);
      return s.slice(0, ty.len === Infinity ? undefined : ty.len);
    }
    case 'date': case 'dt': {
      const s = normD(String(v).trim());
      if (typeof v === 'number' || !isDate(s)) bad(`'${v}' není datum. Piš ho jako text ve tvaru '2027-06-18'.`);
      return ty.f === 'date' ? s.slice(0, 10) : s.length === 10 ? s + ' 00:00:00' : s;
    }
    case 'time': {
      const s = normT(String(v).trim().replace(/^\d{4}-\d\d-\d\d /, ''));
      if (!/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d/.test(s)) bad(`'${v}' není čas. Piš ho jako text ve tvaru '18:30'.`);
      return s.slice(0, 8);
    }
  }
}
const now = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 19).replace('T', ' '); };

// ── Běh ──────────────────────────────────────────────────────
const kids = e => !e ? [] : e.k === 'case' ? [e.x, ...e.w.flat(), e.e].filter(Boolean) : e.k === 'fn' ? e.a : e.k === 'cast' ? [e.e] : e.k === 'in' ? [e.a, ...(e.l || [])] : e.k === 'between' ? [e.a, e.lo, e.hi] : [e.a, e.b].filter(x => x && typeof x === 'object');
const hasAgg = e => !!e && (e.agg || kids(e).some(hasAgg));

class Run {
  constructor(db) { this.db = db; this.sets = []; this.msgs = []; this.tran = []; this.vars = [{}]; this.lastId = null; this.rc = 0; this.depth = 0; }
  get v() { return this.vars[this.vars.length - 1]; }
  table(n, t) {
    const x = this.db.tables[low(n)];
    if (x) return x;
    const g = near(n, Object.values(this.db.tables).map(q => q.name));
    bad(this.db.views[low(n)] ? `${n} je pohled, ne tabulka.` : `Tabulka ${n} neexistuje.` + (g ? ` Nemyslíš ${g}?` : ''), t);
  }
  col(t, n, at) {
    const c = t.cols.find(q => q.key === low(n));
    if (c) return c;
    const g = near(n, t.cols.map(q => q.name));
    bad(`Sloupec ${n} v tabulce ${t.name} není.` + (g ? ` Nemyslíš ${g}?` : ''), at);
  }

  // zdroj za FROM → { name, key, cols: [{name,key,int}], rows }
  src(f, parent) {
    if (f.sel) { const r = this.select(f.sel, parent); return this.asSrc(f.as, r); }
    const view = this.db.views[low(f.t)];
    if (view) {
      const r = this.select(view.sel, null);
      if (view.cols) r.cols.forEach((c, i) => { c.name = view.cols[i] || c.name; });
      return this.asSrc(f.as || view.name, r);
    }
    const t = this.table(f.t);
    return { name: f.as || t.name, key: low(f.as || t.name), real: t.name, cols: t.cols.map(c => ({ name: c.name, key: c.key, int: c.ty.f === 'int' })), rows: t.rows };
  }
  asSrc(name, r) {
    const cols = r.cols.map(c => ({ ...c, key: low(c.name) }));
    return { name, key: low(name), cols, rows: r.rows.map(x => Object.fromEntries(cols.map((c, i) => [c.key, x[i]]))) };
  }
  find(e, fr) {
    for (let f = fr; f; f = f.parent) {
      const hit = [];
      f.srcs.forEach((s, i) => { if (e.q && s.key !== low(e.q)) return; if (s.cols.some(c => c.key === low(e.c))) hit.push(i); });
      if (hit.length > 1) bad(`Sloupec ${e.c} je ve víc tabulkách. Napiš, ze které ho chceš: ${hit.map(i => f.srcs[i].name + '.' + e.c).join(' nebo ')}`, e);
      if (hit.length) return { f, i: hit[0], key: low(e.c) };
      if (e.q && f.srcs.some(s => s.key === low(e.q))) { const s = f.srcs.find(x => x.key === low(e.q)), g = near(e.c, s.cols.map(c => c.name)); bad(`Sloupec ${e.c} v ${s.name}${s.real && s.real !== s.name ? ` (tabulka ${s.real})` : ''} není.` + (g ? ` Nemyslíš ${g}?` : ''), e); }
    }
    const all = []; for (let f = fr; f; f = f.parent) all.push(...f.srcs);
    if (e.q) { const r = all.find(s => s.real && low(s.real) === low(e.q)); bad(r ? `Tabulka ${e.q} má v dotazu zkratku ${r.name}, tak piš ${r.name}.${e.c}` : `${e.q} v dotazu není. Chybí ve FROM nebo JOIN.`, e); }
    const g = near(e.c, all.flatMap(s => s.cols.map(c => c.name)));
    bad(e.dq ? `Text patří do apostrofů '${e.c}', ne do uvozovek.` : `Sloupec ${e.c} neexistuje.` + (g ? ` Nemyslíš ${g}?` : all.length ? ` Jestli je to text, patří do apostrofů: '${e.c}'` : ''), e);
  }
  // projde výraz předem, aby se chyba v názvu našla i nad prázdnou tabulkou
  check(e, fr, where) {
    if (!e) return;
    if (e.k === 'col') this.find(e, fr);
    if (e.k === 'var' && !e.n.startsWith('@@') && !(e.n in this.v)) bad(`Proměnná ${e.n} není deklarovaná. Použij DECLARE.`, e);
    if (e.agg && where) bad(`${e.n} nesmí být ve ${where}. Podmínka na výsledek skupiny patří do HAVING.`, e);
    if (e.sel) this.select(e.sel, fr, true);
    kids(e).forEach(x => this.check(x, fr, where));
  }
  int(e, fr) {
    switch (e.k) {
      case 'lit': return !!e.int;
      case 'col': { const h = this.find(e, fr); return h.f.srcs[h.i].cols.find(c => c.key === h.key).int; }
      case 'var': return e.n.startsWith('@@') || this.v[e.n]?.ty.f === 'int';
      case 'cast': return e.ty.f === 'int';
      case 'neg': return this.int(e.a, fr);
      case 'bin': return this.int(e.a, fr) && this.int(e.b, fr);
      case 'fn': return ['COUNT', 'LEN', 'YEAR', 'MONTH', 'DAY', 'DATEDIFF', 'DATEPART', 'SCOPE_IDENTITY'].includes(e.n) || (/^(SUM|AVG|MIN|MAX|ISNULL|COALESCE|ABS)$/.test(e.n) && this.int(e.a[0], fr));
      case 'sub': return !!this.select(e.sel, fr, true).cols[0].int;
      case 'case': return e.w.every(w => this.int(w[1], fr));
    }
    return false;
  }
  ev(e, fr) {
    const E = x => this.ev(x, fr);
    switch (e.k) {
      case 'lit': return e.v;
      case 'var': {
        if (e.n === '@@rowcount') return this.rc; if (e.n === '@@trancount') return this.tran.length; if (e.n === '@@error') return 0; if (e.n === '@@identity') return this.lastId;
        if (!(e.n in this.v)) bad(`Proměnná ${e.n} není deklarovaná. Použij DECLARE.`, e);
        return this.v[e.n].v;
      }
      case 'col': { const h = this.find(e, fr), r = h.f.rows ? h.f.rows[h.i] : null; return r ? r[h.key] ?? null : null; }
      case 'and': { const a = E(e.a); if (a === false) return false; const b = E(e.b); return b === false ? false : a === null || b === null ? null : true; }
      case 'or': { const a = E(e.a); if (a === true) return true; const b = E(e.b); return b === true ? true : a === null || b === null ? null : false; }
      case 'not': { const a = E(e.a); return a === null ? null : !a; }
      case 'null': return (E(e.a) === null) !== e.n;
      case 'cmp': { const a = E(e.a), b = E(e.b); if (a === null || b === null) return null; const c = cmpV(a, b, e); return { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[e.o]; }
      case 'between': { const a = E(e.a), l = E(e.lo), h = E(e.hi); return a === null || l === null || h === null ? null : cmpV(a, l, e) >= 0 && cmpV(a, h, e) <= 0; }
      case 'like': { const a = E(e.a), b = E(e.b); if (a === null || b === null) return null; return new RegExp('^' + String(b).replace(/[.*+?^${}()|\\]/g, '\\$&').replace(/%/g, '[^]*').replace(/_/g, '[^]') + '$', 'iu').test(String(a)); }
      case 'in': {
        const a = E(e.a); let l;
        if (e.sel) { const r = this.select(e.sel, fr); if (r.cols.length > 1) bad('Poddotaz za IN smí vracet jen jeden sloupec.', e); l = r.rows.map(x => x[0]); } else l = e.l.map(E);
        if (a === null) return null;
        return l.some(x => x !== null && cmpV(a, x, e) === 0) ? true : l.includes(null) ? null : false;
      }
      case 'exists': return this.select(e.sel, fr).rows.length > 0;
      case 'sub': { const r = this.select(e.sel, fr); if (r.cols.length > 1) bad('Poddotaz tady smí vracet jen jeden sloupec.', e.sel); if (r.rows.length > 1) bad('Poddotaz vrátil víc řádků, a tady smí být jen jeden. Použij IN místo =.', e.sel); return r.rows.length ? r.rows[0][0] : null; }
      case 'neg': { const a = E(e.a); return a === null ? null : -a; }
      case 'bin': {
        let a = E(e.a), b = E(e.b);
        if (a === null || b === null) return null;
        if (typeof a === 'string' && typeof b === 'string') { if (e.o === '+') return a + b; bad(`Texty nejde počítat pomocí ${e.o}.`); }
        if (typeof a === 'string' || typeof b === 'string') { const s = typeof a === 'string' ? a : b; if (s.trim() === '' || Number.isNaN(+s)) bad(`Číslo a text '${s}' nejde spojit pomocí +. Použij CONCAT(…), nebo číslo převeď: CAST(… AS NVARCHAR(10)).`); a = +a; b = +b; }
        if ((e.o === '/' || e.o === '%') && b === 0) bad('Dělení nulou.');
        const r = e.o === '+' ? a + b : e.o === '-' ? a - b : e.o === '*' ? a * b : e.o === '/' ? a / b : a % b;
        return e.o === '/' && this.int(e, fr) ? Math.trunc(r) : +r.toFixed(6);
      }
      case 'case': { const x = e.x && E(e.x); for (const [c, v] of e.w) { if (e.x ? (x !== null && E(c) !== null && cmpV(x, E(c)) === 0) : E(c) === true) return E(v); } return e.e ? E(e.e) : null; }
      case 'cast': return cast(E(e.e), e.ty);
      case 'fn': return e.agg ? this.agg(e, fr) : this.fn(e, e.a.map(E));
    }
  }
  agg(e, fr) {
    if (!fr || !fr.group) bad(`${e.n} tady nejde použít.`, e);
    if (e.star) return fr.group.length;
    let v = fr.group.map(rows => this.ev(e.a[0], { ...fr, rows, group: null })).filter(x => x !== null);
    if (e.distinct) v = [...new Map(v.map(x => [low(x), x])).values()];
    if (e.n === 'COUNT') return v.length;
    if (!v.length) return null;
    if (e.n === 'MIN' || e.n === 'MAX') return v.reduce((a, b) => (cmpV(b, a) < 0) === (e.n === 'MIN') && cmpV(b, a) !== 0 ? b : a);
    if (v.some(x => typeof x !== 'number')) bad(`${e.n} jde počítat jen z čísel.`, e);
    const s = v.reduce((a, b) => a + b, 0);
    return e.n === 'SUM' ? +s.toFixed(6) : this.int(e.a[0], fr) ? Math.trunc(s / v.length) : +(s / v.length).toFixed(6);
  }
  fn(e, a) {
    const n = e.n, S = String;
    if (n === 'CONCAT') return a.map(x => x === null ? '' : S(x)).join('');
    if (n === 'ISNULL' || n === 'COALESCE') return a.find(x => x !== null) ?? null;
    if (n === 'GETDATE' || n === 'SYSDATETIME') return now();
    if (n === 'NOW') bad('NOW() je z MySQL. V SQL Serveru je GETDATE().', e);
    if (n === 'SCOPE_IDENTITY') return this.lastId;
    if (n === 'ERROR_MESSAGE') return this.errMsg || null;
    const ms = s => Date.parse(cast(s, { f: 'dt' }).replace(' ', 'T') + 'Z'), U = { minute: 6e4, mi: 6e4, hour: 36e5, hh: 36e5, day: 864e5, dd: 864e5 };
    if (a.includes(null)) return null;
    switch (n) {
      case 'UPPER': return S(a[0]).toUpperCase(); case 'LOWER': return S(a[0]).toLowerCase(); case 'LEN': return S(a[0]).trimEnd().length;
      case 'LENGTH': bad('LENGTH je z MySQL. V SQL Serveru je LEN().', e);
      case 'LEFT': return S(a[0]).slice(0, a[1]); case 'RIGHT': return a[1] ? S(a[0]).slice(-a[1]) : ''; case 'SUBSTRING': return S(a[0]).substr(a[1] - 1, a[2]);
      case 'REPLACE': return S(a[0]).split(a[1]).join(a[2]); case 'TRIM': return S(a[0]).trim(); case 'LTRIM': return S(a[0]).trimStart(); case 'RTRIM': return S(a[0]).trimEnd();
      case 'ROUND': { const p = 10 ** (a[1] || 0); return Math.sign(a[0]) * Math.round(Math.abs(a[0]) * p) / p; } case 'ABS': return Math.abs(a[0]);
      case 'YEAR': return +cast(a[0], { f: 'date' }).slice(0, 4); case 'MONTH': return +cast(a[0], { f: 'date' }).slice(5, 7); case 'DAY': return +cast(a[0], { f: 'date' }).slice(8, 10);
      case 'DATEDIFF': { const p = e.part; if (/^y/.test(p)) return +S(a[1]).slice(0, 4) - +S(a[0]).slice(0, 4); if (!U[p]) break; return Math.floor(ms(a[1]) / U[p]) - Math.floor(ms(a[0]) / U[p]); }
      case 'DATEADD': if (U[e.part]) return new Date(ms(a[1]) + a[0] * U[e.part]).toISOString().slice(0, 19).replace('T', ' ');
    }
    const g = near(n, ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'CONCAT', 'ISNULL', 'GETDATE', 'UPPER', 'LOWER', 'LEN', 'YEAR']);
    bad(`Funkci ${n} tahle procvičovací verze neumí.` + (g ? ` Nemyslíš ${g}?` : ''), e);
  }

  select(s, parent, dry) {
    if (++this.depth > 40) bad('Dotaz se zacyklil.');
    try { return this.select0(s, parent, dry); } finally { this.depth--; }
  }
  select0(s, parent, dry) {
    const srcs = [], klice = []; let rows = [[]];
    for (const f of s.from) {
      const x = this.src(f, parent);
      if (srcs.some(q => q.key === x.key)) bad(`${x.name} je v dotazu dvakrát. Dej každé jinou zkratku.`, s);
      const n = srcs.length; srcs.push(x);
      if (!f.join || f.join === 'CROSS') { rows = rows.flatMap(r => x.rows.map(q => [...r, q])); continue; }
      this.check(f.on, { srcs, parent }, 'ON');
      const sl = e => { if (!e) return; if (e.k === 'col') { const h = this.find(e, { srcs, parent }), q = srcs[h.i]; if (q?.real) klice.push([q.real, h.key]); } else if (!e.sel) kids(e).forEach(sl); };
      sl(f.on);
      const hitR = new Set(), out = [];
      for (const r of rows) {
        let hit = false;
        x.rows.forEach((q, i) => { if (this.ev(f.on, { srcs, rows: [...r, q], parent }) === true) { hit = true; hitR.add(i); out.push([...r, q]); } });
        if (!hit && (f.join === 'LEFT' || f.join === 'FULL')) out.push([...r, null]);
      }
      if (f.join === 'RIGHT' || f.join === 'FULL') x.rows.forEach((q, i) => { if (!hitR.has(i)) out.push([...Array(n).fill(null), q]); });
      rows = out;
    }
    const base = { srcs, parent };
    const items = s.items.flatMap(it => {
      if (it.star === undefined) return [it];
      if (!srcs.length) bad('Za SELECT * chybí FROM a tabulka.', s);
      const use = srcs.filter(x => !it.star || x.key === low(it.star));
      if (!use.length) bad(`${it.star} v dotazu není.`, s);
      return use.flatMap(x => x.cols.map(c => ({ e: { k: 'col', q: x.name, c: c.name } })));
    });
    items.forEach(it => this.check(it.e, base));
    if (items.some(i => i.into) && items.some(i => !i.into)) bad('V jednom SELECT nejde zároveň plnit proměnnou a vypisovat sloupce.', s);
    if (s.where) { this.check(s.where, base, 'WHERE'); }
    (s.group || []).forEach(g => this.check(g, base, 'GROUP BY'));
    if (s.having) this.check(s.having, base);
    const order = (s.order || []).map(o => {
      if (o.e.k === 'lit' && o.e.int) { if (!items[o.e.v - 1]) bad(`Sloupec číslo ${o.e.v} ve výsledku není.`, s); return { ...o, i: o.e.v - 1 }; }
      const i = o.e.k === 'col' && !o.e.q ? items.findIndex(it => it.as && low(it.as) === low(o.e.c)) : -1;
      if (i >= 0) return { ...o, i };
      this.check(o.e, base); return o;
    });
    if (s.where) rows = rows.filter(r => this.ev(s.where, { ...base, rows: r }) === true);
    const grouped = !!s.group || items.some(i => hasAgg(i.e)) || hasAgg(s.having) || order.some(o => o.i === undefined && hasAgg(o.e));
    let frames;
    if (grouped || s.having) {
      const key = e => { if (e.k === 'col') { const h = this.find(e, base); return `#${h.f === base ? h.i : 'p'}.${h.key}`; } if (e.sel) return Math.random() + ''; return `${e.k}${e.n || ''}${e.o || ''}${e.part || ''}${e.k === 'lit' ? JSON.stringify(e.v) : ''}(${kids(e).map(key).join()})`; };
      const gk = (s.group || []).map(key);
      const ok = e => {
        if (!e || e.agg || gk.includes(key(e))) return;
        if (e.k === 'col' && this.find(e, base).f === base) bad(s.group ? `Sloupec ${e.c} není v GROUP BY ani v agregační funkci. Přidej ho do GROUP BY.` : `Vedle agregační funkce nemůže být samotný sloupec ${e.c}. Přidej GROUP BY ${e.c}.`, e);
        kids(e).forEach(ok);
      };
      items.forEach(i => ok(i.e)); ok(s.having); order.forEach(o => { if (o.i === undefined) ok(o.e); });
      const m = new Map();
      if (!s.group) m.set('', rows);
      else rows.forEach(r => { const k = JSON.stringify(s.group.map(g => { const v = this.ev(g, { ...base, rows: r }); return typeof v === 'string' ? low(v) : v; })); if (!m.has(k)) m.set(k, []); m.get(k).push(r); });
      frames = [...m.values()].map(g => ({ ...base, rows: g[0] || srcs.map(() => null), group: g }));
      if (s.having) frames = frames.filter(f => this.ev(s.having, f) === true);
    } else frames = rows.map(r => ({ ...base, rows: r }));
    const cols = items.map(it => ({ name: it.as || (it.e.k === 'col' ? it.e.c : ''), int: this.int(it.e, base) }));
    if (dry) return { cols, rows: [] };
    let out = frames.map(f => ({ f, r: items.map(it => this.ev(it.e, f)) }));
    if (order.length) {
      out.forEach(x => { x.o = order.map(o => o.i !== undefined ? x.r[o.i] : this.ev(o.e, x.f)); });
      out.sort((a, b) => { for (let i = 0; i < order.length; i++) { const p = a.o[i], q = b.o[i], c = p === q ? 0 : p === null ? -1 : q === null ? 1 : cmpV(p, q); if (c) return order[i].desc ? -c : c; } return 0; });
    }
    if (s.distinct) { const seen = new Map(); out = out.filter(x => { const k = low(JSON.stringify(x.r)), p = seen.get(k); if (p) { p.z.push(...(x.f.group || [x.f.rows])); return false; } x.z = [...(x.f.group || [x.f.rows])]; seen.set(k, x); return true; }); }
    if (s.top !== undefined) out = out.slice(0, s.top);
    return { cols, rows: out.map(x => x.r), into: items[0]?.into ? items.map(i => i.into) : null,
      z: { srcs, klice, radky: out.map(x => x.z || x.f.group || [x.f.rows]) } };   // z čeho který řádek vznikl (pro živý editor)
  }

  // ── Zápis do tabulek ──
  rowOk(t, r, self) {
    for (const c of t.cols) if (r[c.key] === null && c.nn) bad(`Sloupec ${c.name} v tabulce ${t.name} je povinný (NOT NULL), nesmí zůstat prázdný.`);
    for (const u of [t.pk && { ...t.pk, pk: 1 }, ...t.uq].filter(Boolean)) if (t.rows.some(q => q !== self && u.cols.every(k => q[k] === r[k] || (q[k] !== null && r[k] !== null && cmpV(q[k], r[k]) === 0)))) bad(`${u.pk ? 'Primární klíč' : 'Hodnota'} ${u.cols.map(k => r[k]).join(', ')} už v tabulce ${t.name} je, nesmí být dvakrát.`);
    for (const k of t.ck) if (this.ev(k.e, { srcs: [{ name: t.name, key: low(t.name), cols: t.cols }], rows: [r] }) === false) bad(`Řádek nesplňuje podmínku CHECK v tabulce ${t.name}.`);
    for (const f of t.fks) {
      if (f.cols.some(k => r[k] === null)) continue;
      const p = this.table(f.ref);
      if (!p.rows.some(q => f.cols.every((k, i) => cmpV(q[f.refCols[i]], r[k]) === 0))) bad(`Cizí klíč: v tabulce ${p.name} žádný záznam s ${f.refCols.map((k, i) => `${this.col(p, k).name} = ${r[f.cols[i]]}`).join(', ')} není.`);
    }
  }
  children(t, r, fn) { for (const c of Object.values(this.db.tables)) for (const f of c.fks) if (low(f.ref) === low(t.name)) { const h = c.rows.filter(q => f.cols.every((k, i) => q[k] !== null && cmpV(q[k], r[f.refCols[i]]) === 0)); if (h.length) fn(c, f, h); } }
  atomic(fn) { const keep = structuredClone(Object.fromEntries(Object.entries(this.db.tables).map(([k, t]) => [k, t.rows]))); try { return fn(); } catch (e) { for (const k in keep) if (this.db.tables[k]) this.db.tables[k].rows = keep[k]; throw e; } }
  addCon(t, k) {
    const key = cs => cs.map(c => this.col(t, c, k).key);
    if (k.k === 'pk') { if (t.pk) bad(`Tabulka ${t.name} už primární klíč má. Když se skládá ze dvou sloupců, piš PRIMARY KEY (A, B) jednou na konec.`); t.pk = { name: k.name, cols: key(k.cols) }; t.pk.cols.forEach(c => { const q = t.cols.find(x => x.key === c); if (q.nul) bad(`Primární klíč ${q.name} nesmí být NULL.`); q.nn = true; }); }
    if (k.k === 'uq') t.uq.push({ name: k.name, cols: key(k.cols) });
    if (k.k === 'ck') { this.check(k.e, { srcs: [{ name: t.name, key: low(t.name), cols: t.cols }] }, 'CHECK'); t.ck.push({ name: k.name, e: k.e }); }
    if (k.k === 'fk') {
      const p = low(k.ref) === low(t.name) ? t : this.db.tables[low(k.ref)];
      if (!p) { const g = near(k.ref, Object.values(this.db.tables).map(q => q.name)); bad(`Cizí klíč ukazuje na tabulku ${k.ref}, která ještě neexistuje.` + (g ? ` Nemyslíš ${g}?` : ' Vytvoř ji dřív.'), k); }
      const cols = key(k.cols), rc = k.refCols ? k.refCols.map(c => this.col(p, c, k).key) : p.pk ? p.pk.cols : [];
      if (!rc.length || ![p.pk, ...p.uq].filter(Boolean).some(u => u.cols.length === rc.length && rc.every(c => u.cols.includes(c)))) bad(`Cizí klíč musí ukazovat na primární klíč. V tabulce ${p.name} to ${rc.join(', ') || 'žádný sloupec'} není.`, k);
      if (cols.length !== rc.length) bad('Cizí klíč musí mít stejně sloupců jako klíč, na který ukazuje.', k);
      cols.forEach((c, i) => { const a = t.cols.find(x => x.key === c), b = p.cols.find(x => x.key === rc[i]); if (a.ty.f !== b.ty.f) bad(`Cizí klíč ${a.name} musí mít stejný typ jako ${p.name}.${b.name}.`, k); });
      t.fks.push({ name: k.name, cols, ref: p.name, refCols: rc, del: k.del });
    }
    t.rows.forEach(r => this.rowOk(t, r, r));
  }
  newCol(c) { return { name: c.name, key: low(c.name), ty: c.ty, nn: c.nn || !!c.id, nul: !!c.nul, id: c.id, next: c.id ? c.id[0] : null, def: c.def }; }

  go(list) { for (const s of list) { const r = this.one(s); if (r) return r; } }
  one(s) {
    try { return this.one0(s); } catch (e) { if (e instanceof SqlErr && e.line === undefined) e.line = s.line; throw e; }
  }
  free(n) { if (this.db.tables[low(n)] || this.db.views[low(n)] || this.db.procs[low(n)]) bad(`${n} už v databázi existuje.`); }
  one0(s) {
    const db = this.db;
    switch (s.k) {
      case 'select': {
        const r = this.select(s, null);
        this.rc = r.rows.length;
        if (r.into) { const l = r.rows[r.rows.length - 1]; r.into.forEach((n, i) => { if (!(n in this.v)) bad(`Proměnná ${n} není deklarovaná. Použij DECLARE.`, s); if (l) this.v[n].v = cast(l[i], this.v[n].ty); }); return; }
        this.sets.push({ cols: r.cols.map(c => c.name), rows: r.rows, z: r.z }); return;
      }
      case 'createDb': if (db.dbs.some(d => low(d) === low(s.name))) bad(`Databáze ${s.name} už existuje.`); db.dbs.push(s.name); this.msgs.push(`Databáze ${s.name} vytvořena.`); return;
      case 'use': { const d = db.dbs.find(q => low(q) === low(s.name)); if (!d) bad(`Databáze ${s.name} neexistuje. Nejdřív ji vytvoř pomocí CREATE DATABASE.`); db.cur = d; this.msgs.push(`Pracuješ v databázi ${d}.`); return; }
      case 'table': {
        this.free(s.name);
        const t = { name: s.name, cols: [], pk: null, fks: [], uq: [], ck: [], rows: [] };
        s.cols.forEach(c => { if (t.cols.some(q => q.key === low(c.name))) bad(`Sloupec ${c.name} je v tabulce dvakrát.`); t.cols.push(this.newCol(c)); });
        if (t.cols.filter(c => c.id).length > 1) bad('IDENTITY smí být v tabulce jen jednou.');
        s.cons.forEach(k => this.addCon(t, k));
        db.tables[low(s.name)] = t; this.msgs.push(`Tabulka ${s.name} vytvořena.`); return;
      }
      case 'alter': {
        const t = this.table(s.t);
        if (s.a === 'add') {
          for (const c of s.cols) {
            if (t.cols.some(q => q.key === low(c.name))) bad(`Sloupec ${c.name} už v tabulce ${t.name} je.`);
            if (c.nn && !c.def && !c.id && t.rows.length) bad(`Tabulka ${t.name} už má řádky, takže nový sloupec nemůže být NOT NULL bez výchozí hodnoty (DEFAULT).`);
            const q = this.newCol(c); t.cols.push(q);
            t.rows.forEach(r => { r[q.key] = q.id ? (q.next += q.id[1]) - q.id[1] : c.nn && c.def ? cast(this.ev(c.def), c.ty, c.name) : null; });
          }
          s.cons.forEach(k => this.addCon(t, k));
        } else if (s.a === 'type') {
          const c = this.col(t, s.col);
          const vals = t.rows.map(r => { const v = cast(r[c.key], s.ty, c.name); if (v === null && s.nn) bad(`Ve sloupci ${c.name} jsou prázdné hodnoty, nejde z něj udělat NOT NULL.`); return v; });
          t.rows.forEach((r, i) => { r[c.key] = vals[i]; }); c.ty = s.ty; c.nn = s.nn || !!t.pk?.cols.includes(c.key);
        } else if (s.a === 'dropCol') {
          const c = this.col(t, s.name);
          if (t.pk?.cols.includes(c.key) || t.fks.some(f => f.cols.includes(c.key)) || t.uq.some(f => f.cols.includes(c.key))) bad(`Sloupec ${c.name} je součást klíče. Nejdřív smaž omezení pomocí DROP CONSTRAINT.`);
          t.cols = t.cols.filter(q => q !== c); t.rows.forEach(r => { delete r[c.key]; });
        } else {
          const n = low(s.name), before = t.fks.length + t.uq.length + t.ck.length + !!t.pk;
          for (const k of ['fks', 'uq', 'ck']) t[k] = t[k].filter(q => low(q.name || '') !== n);
          if (t.pk && low(t.pk.name || '') === n) t.pk = null;
          if (before === t.fks.length + t.uq.length + t.ck.length + !!t.pk) bad(`Omezení ${s.name} v tabulce ${t.name} není.`);
        }
        this.msgs.push(`Tabulka ${t.name} změněna.`); return;
      }
      case 'drop': for (const n of s.names) {
        const box = { table: db.tables, view: db.views, proc: db.procs }[s.what], k = low(n);
        if (s.what === 'db') { if (!db.dbs.some(d => low(d) === k)) { if (s.ife) continue; bad(`Databáze ${n} neexistuje.`); } if (low(db.cur) === k) bad(`V databázi ${n} zrovna jsi. Nejdřív přejdi jinam: USE master;`); db.dbs = db.dbs.filter(d => low(d) !== k); continue; }
        if (!box[k]) { if (s.ife) continue; if (s.what === 'table') this.table(n); bad(`${n} neexistuje.`); }
        if (s.what === 'table') { const c = Object.values(db.tables).find(t => low(t.name) !== k && t.fks.some(f => low(f.ref) === k)); if (c) bad(`Tabulku ${n} nejde smazat, ukazuje na ni cizí klíč z tabulky ${c.name}. Nejdřív smaž tabulku ${c.name}.`); }
        this.msgs.push(`${box[k].name} smazáno.`); delete box[k];
      } return;
      case 'insert': return this.atomic(() => {
        const t = this.table(s.t, s), free = t.cols.filter(c => !c.id), cols = s.cols ? s.cols.map(c => this.col(t, c, s)) : free;
        const idc = cols.find(c => c.id); if (idc) bad(`Sloupec ${idc.name} se čísluje sám (IDENTITY). Do INSERT ho nepiš.`);
        if (new Set(cols).size < cols.length) bad('Některý sloupec je v seznamu dvakrát.');
        const src = s.sel ? this.select(s.sel, null).rows : s.rows.map(r => r.map(e => { if (e.k === 'col') bad(e.dq ? `Text patří do apostrofů '${e.c}', ne do uvozovek.` : `Text patří do apostrofů: '${e.c}'`, e); this.check(e, null); return this.ev(e, null); }));
        for (const v of src) {
          if (v.length !== cols.length) bad(`Sloupců je ${cols.length} (${cols.map(c => c.name).join(', ')}), ale hodnot ${v.length}.`);
          const r = {};
          for (const c of t.cols) { const i = cols.indexOf(c); if (c.id) { r[c.key] = this.lastId = c.next; c.next += c.id[1]; } else r[c.key] = cast(i >= 0 ? v[i] : c.def ? this.ev(c.def) : null, c.ty, c.name); }
          this.rowOk(t, r); t.rows.push(r);
        }
        this.rc = src.length; this.msgs.push(`Vložené řádky: ${src.length}`);
      });
      case 'update': return this.atomic(() => {
        const t = this.table(s.t, s), src = { name: t.name, key: low(t.name), cols: t.cols.map(c => ({ ...c, int: c.ty.f === 'int' })) }, base = { srcs: [src], parent: null };
        const set = s.set.map(x => { const c = this.col(t, x.c, x); if (c.id) bad(`Sloupec ${c.name} se čísluje sám (IDENTITY), měnit ho nejde.`); this.check(x.e, base, 'SET'); return [c, x.e]; });
        this.check(s.where, base, 'WHERE');
        const hit = t.rows.filter(r => !s.where || this.ev(s.where, { ...base, rows: [r] }) === true);
        const nw = hit.map(r => set.map(([c, e]) => cast(this.ev(e, { ...base, rows: [r] }), c.ty, c.name)));
        hit.forEach((r, i) => { const old = { ...r }; set.forEach(([c], j) => { r[c.key] = nw[i][j]; }); this.rowOk(t, r, r); this.children(t, old, (c, f) => { if (f.refCols.some(k => old[k] !== r[k])) bad(`Klíč nejde změnit, ukazují na něj řádky v tabulce ${c.name}.`); }); });
        this.rc = hit.length; this.msgs.push(`Změněné řádky: ${hit.length}`);
      });
      case 'delete': return this.atomic(() => {
        const t = this.table(s.t, s), base = { srcs: [{ name: t.name, key: low(t.name), cols: t.cols }], parent: null };
        this.check(s.where, base, 'WHERE');
        const hit = t.rows.filter(r => !s.where || this.ev(s.where, { ...base, rows: [r] }) === true);
        const del = (q, rows) => { rows.forEach(r => this.children(q, r, (c, f, h) => { h = h.filter(x => !(c === q && rows.includes(x))); if (!h.length) return; if (!f.del) bad(`Řádek z tabulky ${q.name} nejde smazat, ukazují na něj řádky v tabulce ${c.name}. Nejdřív smaž je.`); del(c, h); })); q.rows = q.rows.filter(r => !rows.includes(r)); };
        del(t, hit); this.rc = hit.length; this.msgs.push(`Smazané řádky: ${hit.length}`);
      });
      case 'begin': this.tran.push(structuredClone(db)); return;
      case 'commit': if (!this.tran.length) bad('COMMIT nemá co potvrdit. Chybí BEGIN TRANSACTION.'); this.tran.pop(); this.msgs.push('Transakce potvrzena.'); return;
      case 'rollback': { if (!this.tran.length) bad('ROLLBACK nemá co vrátit. Chybí BEGIN TRANSACTION.'); const o = this.tran[0]; this.tran = []; for (const k in db) delete db[k]; Object.assign(db, o); this.msgs.push('Transakce vrácena zpět.'); return; }
      case 'view': case 'proc': {
        const box = s.k === 'view' ? db.views : db.procs, k = low(s.name);
        if (s.mode === 'alter' && !box[k]) bad(`${s.name} neexistuje, ALTER nemá co změnit.`);
        if (s.mode === 'new' || !box[k]) this.free(s.name);
        if (s.k === 'view') {
          if (s.sel.order && s.sel.top === undefined) bad('V pohledu nesmí být ORDER BY. Řaď až v SELECT z pohledu.');
          const r = this.select(s.sel, null, true), names = r.cols.map((c, i) => s.cols?.[i] || c.name);
          if (names.some(n => !n)) bad('Každý sloupec pohledu musí mít název. K výpočtu přidej AS Nazev.');
          const d = names.find((n, i) => names.findIndex(m => low(m) === low(n)) !== i); if (d) bad(`Pohled má dva sloupce ${d}. Jeden přejmenuj pomocí AS.`);
          box[k] = { name: s.name, sel: s.sel, cols: s.cols }; this.msgs.push(`Pohled ${s.name} vytvořen.`);
        } else {
          // názvy tabulek a proměnných se zkontrolují hned, ať se na chybu nečeká až do EXEC
          const test = new Run(structuredClone(db)); test.vars = [Object.fromEntries(s.params.map(p => [p.n, { ty: p.ty, v: null }]))]; test.lint(s.body);
          box[k] = { name: s.name, params: s.params, body: s.body }; this.msgs.push(`Procedura ${s.name} vytvořena.`);
        }
        return;
      }
      case 'declare': s.v.forEach(x => { if (x.n in this.v) bad(`Proměnná ${x.n} už je deklarovaná.`); this.v[x.n] = { ty: x.ty, v: x.e ? cast(this.ev(x.e, null), x.ty) : null }; }); return;
      case 'set': if (!(s.n in this.v)) bad(`Proměnná ${s.n} není deklarovaná. Použij DECLARE.`); this.v[s.n].v = cast(this.ev(s.e, null), this.v[s.n].ty); return;
      case 'print': this.msgs.push(String(this.ev(s.e, null) ?? '')); return;
      case 'return': return { ret: s.e ? this.ev(s.e, null) : 0 };
      case 'block': return this.go(s.a);
      case 'if': return this.ev(s.c, null) === true ? this.one(s.a) : s.b ? this.one(s.b) : undefined;
      case 'try': try { return this.go(s.a); } catch (e) { if (!(e instanceof SqlErr)) throw e; this.errMsg = e.message; return this.go(s.b); }
      case 'exec': {
        const p = db.procs[low(s.name)];
        if (!p) { const g = near(s.name, Object.values(db.procs).map(q => q.name)); bad(`Procedura ${s.name} neexistuje.` + (g ? ` Nemyslíš ${g}?` : '')); }
        const loc = {}, back = [];
        s.args.forEach((a, i) => {
          const q = a.n ? p.params.find(x => x.n === a.n) : p.params[i];
          if (!q) bad(a.n ? `Procedura ${p.name} parametr ${a.n} nemá.` : `Procedura ${p.name} tolik parametrů nemá.`);
          if (a.out) { if (!q.out) bad(`Parametr ${q.n} není v proceduře označený jako OUTPUT.`); if (a.e.k !== 'var') bad('S OUTPUT musí být proměnná, do které se výsledek uloží.'); back.push([a.e.n, q.n]); }
          loc[q.n] = { ty: q.ty, v: cast(this.ev(a.e, null), q.ty) };
        });
        p.params.forEach(q => { if (!loc[q.n]) { if (!q.def && !q.out) bad(`Procedura ${p.name} čeká parametr ${q.n}.`); loc[q.n] = { ty: q.ty, v: q.def ? cast(this.ev(q.def, null), q.ty) : null }; } });
        if (++this.depth > 30) bad('Procedura volá sama sebe pořád dokola.');
        this.vars.push(loc); let r;
        try { r = this.go(p.body); } finally { this.vars.pop(); this.depth--; }
        back.forEach(([to, from]) => { this.v[to].v = cast(loc[from].v, this.v[to].ty); });
        if (s.ret) { if (!(s.ret in this.v)) bad(`Proměnná ${s.ret} není deklarovaná.`); this.v[s.ret].v = r ? r.ret : 0; }
        return;
      }
    }
  }
  lint(list) {
    for (const s of list) {
      try {
        if (s.k === 'select') { const r = this.select(s, null, true); void r; s.items.forEach(i => { if (i.into && !(i.into in this.v)) bad(`Proměnná ${i.into} není deklarovaná. Použij DECLARE.`); }); }
        else if (s.k === 'declare') s.v.forEach(x => { this.v[x.n] = { ty: x.ty, v: null }; });
        else if (s.k === 'set') { if (!(s.n in this.v)) bad(`Proměnná ${s.n} není deklarovaná. Použij DECLARE.`); this.check(s.e, null); }
        else if (s.k === 'insert' || s.k === 'update' || s.k === 'delete') {
          const t = this.table(s.t), fr = { srcs: [{ name: t.name, key: low(t.name), cols: t.cols }], parent: null };
          (s.cols || []).forEach(c => this.col(t, c)); (s.set || []).forEach(x => { this.col(t, x.c); this.check(x.e, fr); }); this.check(s.where, fr);
          (s.rows || []).flat().forEach(e => { if (e.k === 'col') bad(`${e.c} neznám. Parametr se píše se zavináčem, text do apostrofů.`); this.check(e, null); });
        } else if (s.k === 'block') this.lint(s.a); else if (s.k === 'try') { this.lint(s.a); this.lint(s.b); } else if (s.k === 'if') { this.check(s.c, null); this.lint([s.a, s.b].filter(Boolean)); }
      } catch (e) { if (e instanceof SqlErr && e.line === undefined) e.line = s.line; throw e; }
    }
  }
}

const empty = () => ({ dbs: ['master'], cur: 'master', tables: {}, views: {}, procs: {} });
function davky(text) {
  const parts = []; let buf = [], from = 1;
  String(text).split('\n').forEach((l, i) => { if (/^\s*GO\s*;?\s*(--.*)?$/i.test(l)) { parts.push([buf.join('\n'), from]); buf = []; from = i + 2; } else buf.push(l); });
  parts.push([buf.join('\n'), from]);
  return parts;
}
const NEROZUMI = 'Tomuhle zápisu procvičování nerozumí. Zkus ho napsat jednodušeji.';
function run(db0, text) {
  const r = new Run(structuredClone(db0)); let err = null;
  try {
    let any = false;
    for (const [t, line] of davky(text)) { const list = new Parser(lex(t, line)).batch(); any = any || list.length > 0; r.vars = [{}]; r.go(list); }
    if (!any) bad('Zatím tu žádný příkaz není.');
  } catch (e) { if (!(e instanceof SqlErr)) { err = { msg: NEROZUMI, line: null, bug: e }; } else err = { msg: e.message, line: e.line || null }; }
  return { db: r.db, sets: r.sets, msgs: r.msgs, err, tran: r.tran.length };
}

// ── Živý běh pro cviceni/sql-editor.html ─────────────────────
// odkud = z kterých řádků tabulek výsledný řádek vznikl, klice = sloupce za ON
// Celý text se spustí znovu od začátku. Rozepsaný nebo chybný příkaz se přeskočí, ostatní proběhnou.
//   TSQL.live(db, text) → { db, sets: [{ cols, rows, line, odkud, klice }], msgs, tran, errs: [{ msg, line, pos, len, druh }], stmts: [{ s, batch, rc }] }
const ZAC = new Set('SELECT INSERT UPDATE DELETE CREATE ALTER DROP USE BEGIN COMMIT ROLLBACK EXEC EXECUTE DECLARE SET PRINT IF RETURN'.split(' '));
function live(db0, text) {
  const r = new Run(structuredClone(db0)), errs = [], stmts = [], sets = [], chybi = new Set();
  const chyba = (e, line, od, druh) => {   // od = kde v celém textu dávka začíná, druh = příkaz, který se spustil (bez něj je to chyba v zápisu)
    if (!(e instanceof SqlErr)) return errs.push({ msg: NEROZUMI, line, bug: e });
    // tabulka z rozbitého CREATE chybí i dalším příkazům; stačí jedna chyba, ta u ní
    const w = new Set(e.message.toLowerCase().match(/[\p{L}_][\p{L}\p{N}_]*/gu));
    if (/neexist|neznám|není/i.test(e.message) && [...chybi].some(n => w.has(n))) return;
    errs.push({ msg: e.message, line: e.line || line, druh, pos: e.len ? e.pos + od : null, len: e.len });
  };
  const radky = [0]; for (const m of String(text).matchAll(/\n/g)) radky.push(m.index + 1);
  davky(text).forEach(([t, from], batch) => {
    const od = radky[from - 1] ?? 0;
    let k; const lexErr = [];
    while (!k) {
      try { k = lex(t, from); } catch (e) {   // vadný konec řádku nahradí znak, na kterém se zastaví jen tenhle příkaz
        if (!(e instanceof SqlErr) || lexErr.length > 60) { chyba(e, from, od); return; }
        lexErr.push(e.line); chyba(e, from, od);
        let p = e.pos; const nl = t.indexOf('\n', p);
        t = t.slice(0, p) + '!' + (nl < 0 ? '' : t.slice(nl));
      }
    }
    const p = new Parser(k); let nth = 0; r.vars = [{}];
    const zacatek = i => { const a = k[i], b = k[i + 1]?.up; return ZAC.has(a.up) && !(a.up === 'SET' && k[i + 1]?.t !== 'var') && !((a.up === 'ALTER' || a.up === 'DROP') && (b === 'COLUMN' || b === 'CONSTRAINT')); };
    while (p.eatOp(';'));
    while (p.c.t !== 'end') {
      const z = p.i, line = p.c.line; let s;
      try {
        s = p.stmt(nth++);
        if (p.c.t !== 'end' && !p.op(';') && !zacatek(p.i)) p.stmt(1);   // za příkazem je něco navíc (třeba WHER), takže ho nejde brát vážně
      } catch (e) {
        const [a, b] = [k[z].up, k[z + 1]?.up], celek = b === 'VIEW' || /^PROC/.test(b) || a === 'IF' || (a === 'BEGIN' && !/^TRAN/.test(b)) || (b === 'OR' && a === 'CREATE');
        let j = z + 1;
        while (k[j].t !== 'end' && (celek || !((k[j - 1].t === 'op' && k[j - 1].v === ';') || (k[j].line > k[j - 1].line && k[j - 1].v !== '(' && zacatek(j))))) j++;
        if (a === 'CREATE' && k[z + 2]?.t === 'id') chybi.add(low(k[z + 2].v));
        const doRadku = k[j - 1].line;
        if (!lexErr.some(l => l >= line && l <= doRadku)) chyba(e, line, od);
        p.i = j; while (p.eatOp(';')); continue;
      }
      while (p.eatOp(';'));
      const n = r.sets.length; let konec;
      r.rc = 0;
      try { konec = r.one(s); } catch (e) {
        if (e instanceof SqlErr && !e.len) {   // chyba až při spuštění: najde se slovo, které hláška jmenuje
          const w = (/^(?:Sloupec|Tabulka|Procedura|Proměnná|Databáze|Cizí klíč ukazuje na tabulku) ([^\s,.]+)/.exec(e.message) || /^([^\s,.]+) (?:neexistuje|už v databázi)/.exec(e.message) || [])[1];
          const q = w && k.slice(z, p.i).find(x => low(x.v) === low(w) && x.len); if (q) { e.pos = q.pos; e.len = q.len; e.line = q.line; }
        }
        chyba(e, s.line, od, s.k); if (/^(table|view|proc)$/.test(s.k) && !/už v databázi/.test(e.message)) chybi.add(low(s.name));
      }
      r.sets.slice(n).forEach(x => {
        const idx = x.z.srcs.map(q => new Map(q.rows.map((o, i) => [o, i])));
        const id = x.z.srcs.map((q, i) => { const t = q.real && r.db.tables[low(q.real)]; return o => t?.pk ? JSON.stringify(t.pk.cols.map(c => o[c])) : idx[i].get(o); });
        const odkud = x.z.radky.map(sk => x.z.srcs.map((q, i) => ({ t: q.real || null, n: q.name, radky: [...new Set(sk.filter(o => o[i]).map(o => id[i](o[i])))] })));
        sets.push({ cols: x.cols, rows: x.rows, line: s.line, odkud, klice: x.z.klice });
      });
      stmts.push({ s, batch, rc: r.rc });
      if (konec) break;
    }
  });
  errs.sort((a, b) => a.line - b.line);
  return { db: r.db, sets, msgs: r.msgs, errs, stmts, tran: r.tran.length };
}

// ── Porovnání s řešením ──────────────────────────────────────
const show = v => v === null ? 'NULL' : typeof v === 'string' ? `'${v}'` : String(v);
const same = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6) || (typeof a === 'string' && typeof b === 'string' && a.trimEnd() === b.trimEnd());
const tyName = t => t.f === 'str' ? `text o délce ${t.len === Infinity ? 'MAX' : t.len}` : FAM[t.f];
function rowsDiff(a, b, order, where) {
  if (a.length !== b.length) return `${where} ${a.length ? `řádků vyšlo ${a.length}` : 'nevyšel žádný řádek'}, má jich být ${b.length}.`;
  const eq = (x, y) => x.length === y.length && x.every((v, i) => same(v, y[i]));
  const left = [...a];
  for (const r of b) { const i = left.findIndex(x => eq(x, r)); if (i < 0) return `${where} chybí řádek ${r.map(show).join(', ')}.`; left.splice(i, 1); }
  if (order && !a.every((r, i) => eq(r, b[i]))) return 'Řádky jsou správně, ale v jiném pořadí. Zkontroluj ORDER BY.';
  return null;
}
function setsDiff(a, b, o = {}) {
  if (a.length !== b.length) return a.length ? `Výsledků (SELECT) je ${a.length}, má jich být ${b.length}.` : 'Příkaz proběhl, ale nic nevypsal. Chybí SELECT.';
  for (let i = 0; i < b.length; i++) {
    const x = a[i], y = b[i];
    if (x.cols.length !== y.cols.length) return `Sloupců vyšlo ${x.cols.length}, zadání jich chce ${y.cols.length}.`;
    const d = rowsDiff(x.rows, y.rows, o.order, 'Ve výsledku');
    if (d) { const s = y.cols.length > 1 && !rowsDiff(x.rows.map(r => [...r].map(show).sort()), y.rows.map(r => [...r].map(show).sort()), false, ''); return s ? 'Data jsou správně, jen sloupce jsou v jiném pořadí, než chce zadání.' : d; }
    if (o.names) for (let j = 0; j < y.cols.length; j++) if (y.cols[j] && low(x.cols[j]) !== low(y.cols[j])) return `Sloupec ${j + 1} se má jmenovat ${y.cols[j]}${x.cols[j] ? `, teď je to ${x.cols[j]}` : ', teď název nemá'}. Použij AS.`;
  }
  return null;
}
function dbDiff(a, b) {
  for (const d of b.dbs) if (!a.dbs.some(x => low(x) === low(d))) return `Chybí databáze ${d}.`;
  if (low(a.cur) !== low(b.cur)) return `Databáze je hotová, ale ještě do ní musíš přejít pomocí USE ${b.cur}.`;
  for (const k in b.tables) {
    const y = b.tables[k], x = a.tables[k];
    if (!x) return `Chybí tabulka ${y.name}.`;
    for (const c of y.cols) {
      const d = x.cols.find(q => q.key === c.key), n = `${y.name}.${c.name}`;
      if (!d) return `V tabulce ${y.name} chybí sloupec ${c.name}.`;
      if (d.ty.f !== c.ty.f) return `Sloupec ${n} má být ${tyName(c.ty)}, teď je to ${tyName(d.ty)}.`;
      if (c.ty.f === 'str' && d.ty.len !== c.ty.len) return `Sloupec ${n} má mít délku ${c.ty.len === Infinity ? 'MAX' : c.ty.len}, teď má ${d.ty.len === Infinity ? 'MAX' : d.ty.len}.`;
      if (c.ty.f === 'dec' && c.ty.len && (d.ty.len !== c.ty.len || (d.ty.p || 0) !== (c.ty.p || 0))) return `Sloupec ${n} má být DECIMAL(${c.ty.len},${c.ty.p || 0}).`;
      if (c.id && !d.id) return `Sloupec ${n} se má číslovat sám. Chybí IDENTITY(1,1).`;
      if (!c.id && d.id) return `Sloupec ${n} se nemá číslovat sám, IDENTITY tam nepatří.`;
      if (c.nn !== d.nn && !(c.id && d.id)) return c.nn ? `Sloupec ${n} má být povinný. Chybí NOT NULL.` : `Sloupec ${n} smí zůstat prázdný, NOT NULL tam nepatří.`;
    }
    const ex = x.cols.find(c => !y.cols.some(q => q.key === c.key)); if (ex) return `V tabulce ${y.name} je navíc sloupec ${ex.name}.`;
    const pk = t => t.pk ? [...t.pk.cols].sort().join() : '';
    if (pk(x) !== pk(y)) return !x.pk ? `Tabulka ${y.name} nemá primární klíč.` : `Primární klíč tabulky ${y.name} má být ${y.pk ? y.pk.cols.map(c => y.cols.find(q => q.key === c).name).join(' a ') + (y.pk.cols.length > 1 ? ' dohromady' : '') : 'jiný'}.`;
    const fk = f => `${f.cols.join()}>${low(f.ref)}(${f.refCols.join()})`;
    for (const f of y.fks) if (!x.fks.some(q => fk(q) === fk(f))) return `V tabulce ${y.name} chybí cizí klíč ${f.cols.map(c => y.cols.find(q => q.key === c).name).join(', ')}, který ukazuje na ${f.ref}.`;
    const xf = x.fks.find(f => !y.fks.some(q => fk(q) === fk(f))); if (xf) return `V tabulce ${y.name} je navíc cizí klíč na ${xf.ref}.`;
    const vals = t => t.rows.map(r => y.cols.map(c => r[c.key] ?? null));
    const d = rowsDiff(vals(x), vals(y), false, `V tabulce ${y.name}:`); if (d) return d;
  }
  for (const k in a.tables) if (!b.tables[k]) return `Tabulka ${a.tables[k].name} tam být nemá.`;
  for (const [box, w] of [['views', 'pohled'], ['procs', 'procedura']]) {
    for (const k in b[box]) {
      if (!a[box][k]) return `Chybí ${w} ${b[box][k].name}.`;
      if (box === 'procs') for (const p of b.procs[k].params) { const q = a.procs[k].params.find(z => z.n === p.n), nm = p.n; if (!q) return `Procedura ${b.procs[k].name} nemá parametr ${nm}.`; if (p.out && !q.out) return `Parametr ${nm} má vracet hodnotu. Chybí u něj OUTPUT.`; if (p.ty.f !== q.ty.f) return `Parametr ${nm} má být ${tyName(p.ty)}.`; }
    }
    for (const k in a[box]) if (!b[box][k]) return `${a[box][k].name} v databázi být nemá.`;
  }
  return null;
}
function compare(mine, want, o) {
  if (mine.err) return mine.err.msg;
  if (mine.tran && !want.tran) return 'Transakce zůstala otevřená. Ukonči ji pomocí COMMIT nebo ROLLBACK.';
  return dbDiff(mine.db, want.db) || setsDiff(mine.sets, want.sets, o);
}
function skeleton(text) {
  const words = new Set([...KW, ...AGG, ...Object.keys(TYPES), 'GO', 'COLUMN']);
  return text.split('\n').map(l => {
    const ind = l.match(/^\s*/)[0];
    return ind + l.trim().replace(/N?'[^']*'|@?[\p{L}_][\p{L}\p{N}_]*(\.[\p{L}_][\p{L}\p{N}_]*)?|\d+/gu, w => words.has(w.toUpperCase()) ? w : '…');
  }).join('\n');
}
root.TSQL = { empty, run, live, compare, dbDiff, setsDiff, skeleton, KW, TYPES };
if (typeof module !== 'undefined') module.exports = root.TSQL;
})(typeof window !== 'undefined' ? window : globalThis);
