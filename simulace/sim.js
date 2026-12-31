// ═══ sim.js — společné jádro simulací: kroky, přehrávání, volby, vložení do StudyBoardu (viz js/room-sims.js)
// Simulace je HTML soubor, který zavolá SIM({ title, parts, table, exam, foot }). Část (parts.klíč) má:
//   n        název na záložce
//   steps()  [[nadpis, popis, délka v s, popisky [[text, x, y, kam x, kam y]]]]
//   f(i, p)  nakreslí krok i v čase p 0–1 na plátno W × H (NAR = úzké plátno na výšku), nebo dom(i, p) → HTML
//   opts     [[klíč, nadpis, [[hodnota, název]], keep]]; keep = po změně zůstat na stejném kroku
//   jedno: true u celé simulace = přehledná podoba: jedna věc na obrazovce, text nad kresbou, jen Zpět a Další;
//            volby (opts) jsou nad kresbou, tap(klíč) reaguje na kliknutí na [data-t] v kresbě z HTML, more [[nadpis, () => HTML]] jsou sbalené doplňky pod ní,
//            posuv(i, p) → popisek posuvníku pod kresbou, kterým jde krok projet rukou, ovl(i) → HTML vlastních polí pod kresbou
//   form()   HTML vlastních polí, change(e) na ně reaguje; res() HTML výsledku vpravo dole; note(), cap()
const $ = i => document.getElementById(i);
const K = '#17140c', RED = '#e8381b', BLU = '#0a66c2', GRN = '#12805c', PUR = '#8d3fc4', MA = '#d6006c', ORA = '#e07b00', ST = '#8b8f94', SL = '#d5d8db', DK = '#4d5156', PA = '#ffffff';
const FONT = '"Avenir Next","Segoe UI",system-ui,sans-serif', MONO = '"Cascadia Code",Consolas,"SF Mono",Menlo,monospace';
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, p) => a + (b - a) * cl(p), sm = p => { p = cl(p); return p * p * (3 - 2 * p); };
const part = (p, a, b) => cl((p - a) / (b - a));   // výsek kroku a–b jako 0–1
const st = { k: '', o: {} }, opt = k => st.o[st.k + k];
let c, W = 800, H = 430, S = 1, NAR = false;

/* --- kreslicí pomůcky --- */
const box = (x, y, w, h, f, r = 0, s, lw = 2.5) => { c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); } };
const cir = (x, y, r, f, s, w = 2.5) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.stroke(); } };
const poly = (f, s, w, ...p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); if (f) { c.closePath(); c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(); } };
const arrow = (x, y, x2, y2, f = K, w = 4) => { const a = Math.atan2(y2 - y, x2 - x), h = 6 + w * 1.6; poly(0, f, w, [x, y], [x2 - h / 2 * Math.cos(a), y2 - h / 2 * Math.sin(a)]); poly(f, 0, 0, [x2, y2], [x2 - h * Math.cos(a - .5), y2 - h * Math.sin(a - .5)], [x2 - h * Math.cos(a + .5), y2 - h * Math.sin(a + .5)]); };
// Písmo na plátně nikdy menší než 12 px na obrazovce
const txt = (t, x, y, size = 16, f = K, align = 'center', font = FONT, weight = 700) => { const fs = Math.max(size, 12 / S); c.font = `${weight} ${fs}px ${font}`; c.fillStyle = f; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y + 1); return c.measureText(t).width; };
const tag = (t, x, y, f = PA, ink = K, size = 14, font = FONT) => { const fs = Math.max(size, 12 / S); c.font = `700 ${fs}px ${font}`; const w = c.measureText(t).width + fs * .9, h = fs * 1.55; x = cl(x, w / 2 + 3, W - w / 2 - 3); box(x - w / 2, y - h / 2, w, h, f, h / 3, K, 2); txt(t, x, y, size, ink, 'center', font); return w; };
const lab = (t, x, y, tx, ty) => { const fs = Math.max(16, 13 / S); c.font = `700 ${fs}px ${FONT}`; const w = c.measureText(t).width + fs * .9, h = fs * 1.6; x = cl(x, w / 2 + 4, W - w / 2 - 4); y = cl(y, h / 2 + 3, H - h / 2 - 3); poly(0, K, 2, [x, y], [tx, ty]); cir(tx, ty, 4.5, K); box(x - w / 2, y - h / 2, w, h, '#fff', h / 2.6, K); txt(t, x, y, 16); };
const along = (pts, p) => { let L = 0; const d = pts.slice(1).map((q, i) => { const l = Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]); L += l; return l; }); let t = cl(p) * L; for (let i = 0; i < d.length; i++) { if (t <= d[i] || i === d.length - 1) return [mix(pts[i][0], pts[i + 1][0], t / d[i]), mix(pts[i][1], pts[i + 1][1], t / d[i])]; t -= d[i]; } };
/* --- síťové prvky --- */
const pc = (x, y, name, f = '#fff', sub = '') => { box(x - 34, y - 28, 68, 46, DK, 6, K); box(x - 28, y - 22, 56, 34, f, 2); box(x - 7, y + 18, 14, 8, DK); box(x - 22, y + 25, 44, 6, DK, 3); txt(name, x, y - 5, 17); if (sub) txt(sub, x, y + 45, 13, K, 'center', MONO); };
const swtch = (x, y, w = 150, name = 'Switch', f = '#2f7fb8') => { box(x - w / 2, y - 24, w, 48, f, 8, K); txt(name, x, y, 17, '#fff'); };
const router = (x, y, name, f = '#2f7fb8', r = 34) => { cir(x, y, r, f, K); for (let a = 0; a < 4; a++) { const q = a * Math.PI / 2 + .785; poly(0, '#ffffff66', 3, [x + Math.cos(q) * r * .55, y + Math.sin(q) * r * .55], [x + Math.cos(q) * r * .85, y + Math.sin(q) * r * .85]); } txt(name, x, y, 17, '#fff'); };
const letter = (x, y, f = MA, t = '', s = 1) => { box(x - 21 * s, y - 14 * s, 42 * s, 28 * s, f, 4, K); if (t) txt(t, x, y, 14 * s, '#fff'); else poly(0, '#fff', 2.5, [x - 15 * s, y - 8 * s], [x, y + 3 * s], [x + 15 * s, y - 8 * s]); };

function SIM(D) {
  const P = D.parts, keys = Object.keys(P);
  document.title = D.title;
  const J = !!D.jedno;
  document.body.classList.toggle('jedno', J);
  document.body.innerHTML = `<header class="band"><h1>${D.title}</h1><nav id="tabs" aria-label="Části simulace">${keys.length > 1 ? keys.map(k => `<button data-k="${k}">${P[k].n}</button>`).join('') : ''}</nav></header>
${J ? `<section id="stage" class="band"><div id="txt"><div id="hl"><span id="kde"></span><button id="znovu"></button></div><h2 id="st"></h2><p id="sp" aria-live="polite"></p></div>
<div id="opts"></div><div id="obr"><canvas id="cv" role="img"></canvas><div id="dom"></div></div><div id="ovl"></div>
<div id="ctl"><button id="prev">Zpět</button><ol id="steps"></ol><button id="next"></button></div></section>
<section id="try" class="band"><h2 id="rh"></h2><div id="form"></div><p id="note" role="status"></p><div id="res"></div><p id="cap"></p></section>
<section id="more" class="band"></section>` : `<section id="stage" class="band"><div id="cols"><div><canvas id="cv" role="img"></canvas><div id="dom"></div>
<div id="ctl"><button id="prev" aria-label="Předchozí krok">Zpět</button><button id="play">Přehrát</button><button id="next" aria-label="Další krok">Další</button><input id="seek" type="range" min="0" step="0.01" aria-label="Posun v čase"></div></div>
<div id="txt"><h2 id="st"></h2><p id="sp"></p><ol id="steps"></ol></div></div></section>
<section id="try" class="band"><div><h2>Vyzkoušej si</h2><div id="opts"></div><div id="form"></div><p id="note" role="status"></p></div>
<div><h2 id="rh"></h2><div id="res"></div><p id="cap"></p></div></section>`}
${J ? '' : `<section id="cmp" class="band">${D.table || ''}</section>
<section id="zk" class="band"><h2>Na čem se dá u zkoušky chytit</h2><ul>${D.exam.map(x => `<li>${x}</li>`).join('')}</ul></section>`}
<footer class="band">${D.foot}</footer>`;
  if (!J) $('cmp').hidden = !D.table;
  const cv = $('cv'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  c = cv.getContext('2d');
  for (const k of keys) for (const [o, , l] of P[k].opts || []) st.o[k + o] = l[0][0];
  let g = 0, run = false, stop = 0, last = 0, raf = 0, shown = '', html = '', ovl = '';
  const now = () => P[st.k], N = () => now().steps();
  const cur = n => Math.min(n - 1, g > 0 && g === stop && Number.isInteger(g) ? g - 1 : Math.floor(g));

  function draw() {
    const w = cv.parentElement.clientWidth, r = Math.min(2, devicePixelRatio || 1), T = now();
    cv.hidden = !T.f; $('dom').hidden = !T.dom;
    NAR = w < 470;
    [W, H] = (NAR ? T.nar || [440, 500] : T.wide || [800, 430]);
    S = w / W;
    const s = N(), i = cur(s.length), p = cl(g - i);
    if (T.f) {
      const pw = Math.round(w * r), ph = Math.round(w * H / W * r);
      if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; cv.style.height = w * H / W + 'px'; }
      c.setTransform(S * r, 0, 0, S * r, 0, 0); c.clearRect(0, 0, W, H);
      c.save(); T.f(i, p); c.restore();
      for (const l of s[i][3] || []) lab(...l);
    } else { const h = T.dom(i, p); if (h !== html) $('dom').innerHTML = html = h; }
    if (!J) $('seek').value = g;
    const key = st.k + i + s[i][0] + s[i][1];
    if (key !== shown) {
      shown = key; $('st').innerHTML = s[i][0]; $('sp').innerHTML = s[i][1];
      cv.setAttribute('aria-label', `${s[i][0]}: ${$('sp').textContent}`);
      [...$('steps').querySelectorAll('button')].forEach((b, a) => a === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    }
    if (J) {
      if (ovl !== st.k + i) {
        ovl = st.k + i;
        $('ovl').innerHTML = (T.posuv?.(i, p) ? '<label class="pos"><span id="posT"></span><input type="range" id="posR" min="0" max="1" step="0.001"></label>' : '') + (T.ovl?.(i) || '');
      }
      if ($('posT')) { const t = T.posuv(i, p); $('posT').innerHTML = t; $('posR').value = p; $('posR').setAttribute('aria-valuetext', $('posT').textContent); }
      $('ctl').hidden = $('kde').hidden = s.length < 2;
      $('kde').textContent = `Krok ${i + 1} z ${s.length}`; $('prev').disabled = !i;
      $('znovu').hidden = s[i][2] < 2 || calm; $('znovu').textContent = run ? 'Pauza' : g < stop ? 'Pokračovat' : 'Přehrát znovu';
      $('next').innerHTML = i + 1 < s.length ? `Další: ${s[i + 1][0]}` : 'Znovu od začátku';
    } else $('play').textContent = run ? 'Pauza' : g >= s.length ? 'Od začátku' : 'Přehrát';
  }
  function tick(t) {
    raf = 0; if (!run) return;
    const s = N(), i = Math.min(s.length - 1, Math.floor(g));
    g += cl((t - last) / 1000, 0, .05) / s[i][2]; last = t;
    if (g >= stop) { g = stop; run = false; }
    draw(); if (run) raf = requestAnimationFrame(tick);
  }
  function go(to) { stop = to; run = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); draw(); }
  function step(i) { i = cl(i, 0, N().length - 1); if (calm) { g = stop = i + 1; run = false; draw(); } else { g = i; go(i + 1); } }
  const restart = () => { if (calm) { g = stop = 1; run = false; draw(); } else { g = 0; go(J ? 1 : N().length); } };
  const more = () => [...(now().more || []), ...(D.table ? [[D.tableName || 'Přehled', () => D.table]] : []), ['Na čem se dá u zkoušky chytit', () => `<ul>${D.exam.map(x => `<li>${x}</li>`).join('')}</ul>`]];
  // Volby, výsledek a seznam kroků podle aktuálního nastavení
  function paint(form = true) {
    const T = now();
    $('opts').innerHTML = (T.opts || []).map(([o, t, l]) => `<fieldset><legend>${t}</legend><div class="seg">${l.map(([v, n]) => `<button data-o="${o}" data-v="${v}" aria-pressed="${opt(o) === v}">${n}</button>`).join('')}</div></fieldset>`).join('');
    if (form) { ovl = ''; $('form').innerHTML = T.form ? T.form() : ''; }
    $('note').innerHTML = T.note?.() || ''; $('rh').textContent = T.rh || (J ? '' : 'Výsledek');
    $('res').innerHTML = T.res?.() || ''; $('cap').innerHTML = T.cap?.() || '';
    if (J) { $('try').hidden = !T.rh; [...$('more').querySelectorAll('.telo')].forEach((d, i) => { d.innerHTML = more()[i][1](); }); }
    const s = N();
    $('steps').innerHTML = s.map((x, i) => `<li><button data-i="${i}"${J ? ` aria-label="Krok ${i + 1}: ${x[0]}" title="${x[0]}"` : ''}>${J ? '' : `${i + 1}. ${x[0]}`}</button></li>`).join('');
    if (!J) $('seek').max = s.length;
    shown = html = '';
    if (g > s.length) { g = stop = s.length; run = false; }
  }
  // Po změně vlastního pole: kroky zůstanou, kde jsou, jen se překreslí (steady), nebo se pustí od začátku
  SIM.refresh = (again, form = false) => { paint(form); if (again) restart(); else { if (!run && g === 0) g = stop = 1; draw(); } };
  SIM.step = step;
  SIM.krok = () => cur(N().length);
  SIM.konec = i => { g = stop = i + 1; run = false; draw(); };   // krok i, už doběhnutý
  function pick(k) {
    st.k = k; run = false; g = 0;
    [...$('tabs').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
    if (J) $('more').innerHTML = more().map(([t]) => `<details><summary>${t}</summary><div class="telo"></div></details>`).join('');
    paint(); restart();
  }
  $('tabs').onclick = e => { const k = e.target.dataset.k; if (k) { history.replaceState(null, '', '#' + k); pick(k); } };
  $('steps').onclick = e => { const b = e.target.closest('button'); if (b) step(+b.dataset.i); };
  $('prev').onclick = () => step(cur(N().length) - 1); $('next').onclick = () => { const i = cur(N().length) + 1; step(J && i >= N().length ? 0 : i); };
  if (J) $('znovu').onclick = () => { if (run) { run = false; draw(); } else if (g < stop) go(stop); else step(cur(N().length)); };
  if (!J) $('play').onclick = () => { if (run) { run = false; draw(); } else { if (g >= N().length) g = 0; go(N().length); } };
  if (!J) $('seek').oninput = e => { run = false; stop = 0; g = +e.target.value; if (g >= N().length) stop = g; draw(); };
  // Kresba se po kliknutí překreslí celá, takže se vrátí i zaměření na stejné místo
  if (J) $('dom').onclick = e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const t = b.dataset.t; now().tap?.(t); run = false; g = stop = cur(N().length) + 1;
    SIM.refresh(false, true); $('dom').querySelector(`[data-t="${t}"]`)?.focus({ preventScroll: true });
  };
  if (J) $('ovl').addEventListener('input', e => { if (e.target.id !== 'posR') return; const i = cur(N().length); run = false; stop = i + 1; g = i + Math.min(+e.target.value, 1); if (g < stop && g === i && i) g += 1e-6; draw(); });
  $('opts').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const { o, v } = b.dataset; st.o[st.k + o] = v;
    SIM.refresh(!now().opts.find(x => x[0] === o)[3]);
    $('opts').querySelector(`[data-o="${o}"][data-v="${v}"]`).focus({ preventScroll: true });
  };
  for (const id of J ? ['ovl', 'form', 'res', 'more'] : ['form', 'res']) for (const ev of ['input', 'click']) $(id).addEventListener(ev, e => now().change?.(e, ev));
  const hash = () => { const k = location.hash.slice(1); return Object.hasOwn(P, k) ? k : ''; };
  addEventListener('hashchange', () => { if (hash() && hash() !== st.k) pick(hash()); });
  if (document.documentElement.classList.contains('embed')) document.querySelectorAll('a[href]').forEach(a => a.removeAttribute('href'));
  pick(hash() || keys[0]);
  new ResizeObserver(draw).observe(cv.parentElement);
}
