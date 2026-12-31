// ═══ site-zadani.js — zadání a kontrola nad Frame-Tracerem (cviceni/site.html). Úlohy jsou v site-ulohy.js, síť a ovládání ve frametracer/.
(function () {
'use strict';
const { ULOHY, sestav, ping, podsit, adresa } = SITE, { S, loadProject, emptyProject, toast, ask } = FT, NM = NetModel, U = Ulozeni;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const VOLNA = 'volna', P = $('#bp-zad');
const Z = { cast: '', hot: new Set(), stav: {}, u: null, z: null, v: 0, videl: new Set(), stavy: [], zprava: '', pod: null, kresleno: '' };
const DUVOD = { arp: 'soused neodpovídá: zkontroluj VLAN, trunk a zapnuté porty', unreachable: 'router nezná cestu', 'noroute-src': 'počítač nemá adresu nebo bránu', noreply: 'tam to došlo, ale zpátky ne', drop: 'zařízení paket zahodilo', loop: 'paket běhá dokola', acl: 'zakázal to access-list', ttl: 'paket běhá dokola', badip: 'cíl nemá IP adresu' };

// ── Síť zadání ve Frame-Traceru ──
function zacatek() {
  if (Z.cast === VOLNA) return emptyProject();
  const p = emptyProject(); p.name = Z.u.t; if (Z.z.volno) return p;
  const c = sestav(Z.z), xs = c.p.devices.map(d => d.x);
  c.p.devices.forEach((d, i) => { delete d.nast; U.cislo(d, c.p.devices.slice(0, i)); d.x = Math.round((d.x - Math.min(...xs)) * 1.3); d.y = Math.round(d.y * 1.3); });
  return Object.assign(p, { devices: c.p.devices, links: c.p.links });
}
// Zadání hledá zařízení podle klíče; na prázdné ploše podle jména, které jim člověk dal
function kontext() {
  const d = {}; for (const e of S.project.devices) { const k = Z.z.volno ? e.name.trim() : e.klic; if (k && !d[k]) d[k] = e; }
  S.sim.p = S.project; S.sim.touch();
  return { p: S.project, d, sim: S.sim };
}
let zacatekJson = '';
function otevri(v, cista) {
  const st = !cista && Z.stav[Z.cast];
  Z.u = ULOHY.find(u => u.id === Z.cast) || null; Z.stavy = []; Z.zprava = ''; Z.z = null;
  if (Z.u && Z.u.P) { Z.v = (st ? st.v : v ?? Math.floor(Math.random() * Z.u.P.length)) % Z.u.P.length; Z.z = Z.u.make(Z.u.P[Z.v]); }
  if (!cista) Z.videl = new Set(st ? st.r : []);
  const p = Z.cast === 'podsite' ? emptyProject() : zacatek();
  zacatekJson = JSON.stringify(U.zabal(p));
  let sit = p; if (st && st.p) try { sit = U.rozbal(st.p); } catch (_) { toast('Uloženou síť nejde načíst, začínáš znovu.', 'warn'); }
  loadProject(sit);
}
function uloz() {
  if (!Z.cast) return;
  if (Z.cast !== 'podsite') {
    const p = U.zabal(S.project), zmena = JSON.stringify(p) !== zacatekJson;
    if (zmena || Z.videl.size) Z.stav[Z.cast] = { v: Z.v, r: [...Z.videl], ...(zmena ? { p } : {}) }; else delete Z.stav[Z.cast];
  }
  const t = JSON.stringify({ f: 2, cast: Z.cast, hot: [...Z.hot], stav: Z.stav });
  if (t.length >= 100000) { if (!uloz.varovano) toast('Síť je moc velká, StudyBoard ji už neuloží. Ulož si ji do souboru tlačítkem Uložit projekt.', 'warn', 8000); uloz.varovano = true; return; }
  if (parent !== window) parent.postMessage({ sbSave: t }, '*');
}
async function naVolnou() { if (Z.cast !== VOLNA) { uloz(); jdi(VOLNA); await new Promise(r => setTimeout(r, 60)); } return true; }

// ── Výběr zadání ──
function vyber() {
  const o = u => `<option value="${u.id}"${u.id === Z.cast ? ' selected' : ''}>${Z.hot.has(u.id) ? '✓ ' : ''}${u.sk ? u.m : u.t}</option>`;
  $('#cast').innerHTML = `<optgroup label="Postupně">${ULOHY.filter(u => !u.sk).map(o).join('')}</optgroup><optgroup label="Od nuly">${ULOHY.filter(u => u.sk).map(o).join('')}</optgroup><optgroup label="Bez zadání"><option value="${VOLNA}"${Z.cast === VOLNA ? ' selected' : ''}>Volná plocha</option></optgroup>`;
}
$('#cast').onchange = e => { uloz(); jdi(e.target.value); };
const platna = k => k === VOLNA || ULOHY.some(u => u.id === k);
function jdi(k) { if (location.hash.slice(1) === k) kresli(k); else location.hash = k; }
function kresli(k) {
  Z.cast = platna(k) ? k : ULOHY[0].id;
  $('#podsite').hidden = Z.cast !== 'podsite'; $('#app').classList.toggle('jen-podsite', Z.cast === 'podsite');
  vyber(); otevri(); if (Z.cast === 'podsite') podsite(); else panel(); FT.showBottom('zad');
}
addEventListener('hashchange', () => { if (location.hash.slice(1) !== Z.cast) { uloz(); kresli(location.hash.slice(1)); } });

// ── Panel se zadáním ──
const kratky = n => NM.shortIf(n);
const resText = sol => sol.map(([d, n]) => `${d}\n` + (Array.isArray(n) ? n.map(x => '  ' + x).join('\n') : [n.wifi && `  SSID ${n.wifi.ssid}\n  WPA2-PSK, heslo ${n.wifi.key}`, n.ip && `  IP adresa ${n.ip}\n  Maska ${n.mask || '255.255.255.0'}`, n.gw && `  Brána ${n.gw}`].filter(Boolean).join('\n'))).join('\n');
function panel() {
  if (!Z.z) { P.innerHTML = '<div class="zad"><div><h4>Volná plocha</h4><p>Postav si, co chceš, nebo otevři soubor z Packet Traceru.</p></div></div>'; return; }
  const { u, z } = Z;
  P.innerHTML = `<div class="zad"><div><h4>${u.t}</h4><p class="muted">${u.w}</p><p class="q">${z.q}</p>${z.volno ? '<p class="muted">Zařízení pojmenuj stejně jako v zadání.</p>' : ''}
      <div id="v" aria-live="polite"></div><div class="row lista"><button class="primary" data-zk>Zkontrolovat</button><button data-znovu>Začít znovu</button><button data-jine>Jiná čísla</button></div>
      ${z.volno ? `<details><summary>Ukázat jedno řešení</summary><pre class="cfg">${esc('Kabely\n' + z.res.link.map(([a, pa, b, pb]) => `  ${a} ${kratky(pa)} – ${b} ${kratky(pb)}`).join('\n') + '\n\n' + resText(Object.entries(z.res.dev).filter(([, x]) => x[3]).map(([k, x]) => [k, x[3]])))}</pre></details>` : ''}</div>
    <ol>${z.kroky.map((k, i) => `<li><div>${k.t}</div><div class="kam"></div>${z.volno ? '' : `<details><summary>Vzor</summary><div class="vz">${k.vz.map(([a, b]) => `<code>${esc(a)}</code><span>${esc(b)}</span>`).join('')}</div><div class="reseni">${Z.videl.has(i) ? reseni(i) : `<button class="small" data-res="${i}">Ukázat řešení</button>`}</div></details>`}</li>`).join('')}</ol></div>`;
  $$('[data-res]', P).forEach(b => { b.onclick = () => { const i = +b.dataset.res; Z.videl.add(i); b.parentNode.innerHTML = reseni(i); uloz(); }; });
  $('[data-zk]', P).onclick = zkontroluj;
  const smaz = async (n, f) => { if (S.undo.length || Z.stav[Z.cast]?.p) if ((await ask(n, '<p>Tvoje síť v tomhle zadání se smaže.</p>', [['cancel', 'Zrušit'], ['ok', 'Smazat', 'primary']])).value !== 'ok') return; f(); delete Z.stav[Z.cast]; panel(); uloz(); };
  // Začít znovu nesmaže, že řešení už bylo vidět; jiná čísla ano
  $('[data-znovu]', P).onclick = () => smaz('Začít znovu?', () => otevri(Z.v, true));
  $('[data-jine]', P).onclick = () => smaz('Jiná čísla?', () => { Z.videl = new Set(); otevri(Z.v + 1, true); });
  stavy();
}
const reseni = i => `<pre class="cfg">${esc(resText(Z.z.kroky[i].sol))}</pre>${Z.z.zk ? '<p>Zkouška se s ukázaným řešením nepočítá. Dej pak Jiná čísla.</p>' : ''}`;
function stavy() {
  const prvni = Z.stavy.findIndex(Boolean);
  $$('ol>li', P).forEach((li, i) => { const e = Z.stavy[i]; li.className = e === undefined ? '' : e ? 'ne' : 'ok'; $('.kam', li).innerHTML = e && (Z.z.volno || prvni === i) ? `<p class="proc">${esc(e)}</p>` : ''; });
  $('#v').innerHTML = Z.zprava;
  const d = $('[data-dal]', P); if (d) d.onclick = () => { uloz(); jdi(d.dataset.dal); };
}
function zkontroluj() {
  const { u, z } = Z, c = kontext();
  const chybi = z.volno ? [] : Object.keys(z.dev).filter(k => !c.d[k]);
  if (chybi.length) { Z.stavy = []; Z.zprava = `<p class="vys ne"><b>Na ploše chybí ${chybi.join(', ')}.</b> Vrať ho tlačítkem Zpět, nebo začni znovu.</p>`; stavy(); return; }
  Z.stavy = z.kroky.map(k => { try { return k.ok(c); } catch (e) { return 'Tohle ještě není nastavené.'; } });
  const zb = Z.stavy.filter(Boolean).length;
  if (zb) { Z.zprava = `<p class="vys ne"><b>Hotovo ${z.kroky.length - zb} z ${z.kroky.length}.</b> ${z.volno ? 'U zbytku je napsané, co síť neumí.' : 'První chybějící krok má u sebe napsané proč.'}</p>`; stavy(); return; }
  const vysl = z.ping.map(([a, b, ma, t]) => [a, b, ma, t, ping(c, a, b)]), ok = vysl.every(x => x[4].ok === x[2]), bez = !Z.videl.size, dal = ULOHY[ULOHY.indexOf(u) + 1];
  if (ok && (!z.zk || bez)) { Z.hot.add(u.id); if (z.zk && parent !== window) parent.postMessage({ sbDone: 1 }, '*'); }
  Z.zprava = `<div class="vys ${ok ? 'ok' : 'ne'}"><b>${!ok ? 'Nastavení sedí, ale ping neprošel.' : z.volno ? 'Síť umí všechno ze zadání. Splněno!' : z.zk ? (bez ? 'Celá síť funguje a bez nápovědy. Splněno!' : 'Síť funguje, ale řešení už bylo vidět. Zkus to s jinými čísly.') : 'Hotovo, síť funguje.'}</b>${vysl.map(([a, b, ma, t, r]) => `<br>Ping ${a} → ${b}: ${r.ok ? 'prošel' : 'neprošel'} (${esc(r.ok === ma ? t : DUVOD[r.reason] || r.reason)})`).join('')}</div>${ok && dal ? `<div class="row"><button class="primary" data-dal="${dal.id}">Další: ${dal.sk ? dal.m : dal.t}</button></div>` : ''}`;
  stavy(); vyber(); uloz();
  for (const [a, b] of vysl) { const ip = adresa(c, b); FT.runPing(c.d[a], ip, S.project.devices.find(d => S.sim.owns(d, ip))); }
}

// ── Podsítě: počítání bez sítě ──
const POLE = [['maska', 'Maska podsítě'], ['sit', 'Adresa sítě'], ['prvni', 'První použitelná adresa'], ['posledni', 'Poslední použitelná adresa'], ['broadcast', 'Broadcast']];
function podsite() {
  const p = Z.pod ||= podsit(), u = ULOHY.find(x => x.id === 'podsite'), E = $('#podsite'), tab = r => `<div class="vz">${r.map(([a, b]) => `<code>${a}</code><span>${b}</span>`).join('')}</div>`;
  E.innerHTML = `<div class="pods"><div><h2>${u.t}</h2><p class="muted">${u.w}</p><p class="q">Síť <b>${p.sit}/24</b> rozděl na <b>${p.n}</b> stejné podsítě. Vyplň údaje pro <b>${p.k}. podsíť</b>.</p>
      <div class="form">${POLE.map(([k, n]) => `<label for="p-${k}">${n}</label><input id="p-${k}" class="mono" inputmode="decimal" autocomplete="off">`).join('')}</div>
      <div class="row"><button class="primary" data-zk>Zkontrolovat</button><button data-jine>Jiný příklad</button></div><div data-v aria-live="polite"></div></div>
    <div><details><summary>Vzor</summary><p>Síť 10.1.1.0/24 na 16 podsítí, údaje pro 3. podsíť:</p>${tab([['256 : 16 = 16', 'Tolik adres má jedna podsíť. Podsítě začínají po 16: .0, .16, .32, …'], ['255.255.255.240', 'Maska: 256 − 16 = 240. Jinak zapsáno /28.'], ['10.1.1.32', 'Adresa sítě: 3. podsíť v pořadí'], ['10.1.1.33', 'První použitelná: síť + 1'], ['10.1.1.47', 'Broadcast: těsně před další sítí (.48)'], ['10.1.1.46', 'Poslední použitelná: broadcast − 1']])}</details>
      <details><summary>Tabulka masek</summary>${tab([['/25 255.255.255.128', '2 podsítě po 126 zařízeních'], ['/26 255.255.255.192', '4 podsítě po 62 zařízeních'], ['/27 255.255.255.224', '8 podsítí po 30 zařízeních'], ['/30 255.255.255.252', '2 zařízení, spoj mezi routery']])}</details></div></div>`;
  $('[data-jine]', E).onclick = () => { Z.pod = null; podsite(); $('input', E).focus(); };
  $$('input', E).forEach(i => { i.onkeydown = e => { if (e.key === 'Enter') $('[data-zk]', E).click(); }; });
  $('[data-zk]', E).onclick = () => {
    const spatne = [];
    for (const [k, n] of POLE) { const i = $('#p-' + k), v = i.value.trim(), ok = v === p.res[k] || (k === 'maska' && v.replace('/', '') === String(24 + p.bit)); i.className = 'mono ' + (ok ? 'dobre' : 'bad'); i.setAttribute('aria-invalid', !ok); if (!ok) spatne.push(n); }
    const rada = { 'Maska podsítě': `Jedna podsíť má 256 : ${p.n} = ${p.krok} adres. Maska končí číslem 256 − ${p.krok}.`, 'Adresa sítě': `Podsítě začínají po ${p.krok}, první je .0.`, 'První použitelná adresa': 'Je to adresa sítě + 1.', 'Poslední použitelná adresa': 'Je to broadcast − 1.', Broadcast: 'Je to poslední adresa před začátkem další podsítě.' };
    if (!spatne.length) { Z.hot.add('podsite'); vyber(); uloz(); }
    $('[data-v]', E).innerHTML = spatne.length ? `<p class="vys ne"><b>${spatne[0]}</b> nesedí. ${rada[spatne[0]]}</p>` : '<p class="vys ok"><b>Správně.</b> Zkus ještě jiný příklad.</p><div class="row"><button data-dal>Další: Rozdělení switche na VLAN</button></div>';
    const d = $('[data-dal]', E); if (d) d.onclick = () => jdi('vlan');
  };
}

// ── Start a načtení uložené práce ze StudyBoardu ──
window.Zadani = { uloz, naVolnou };
let nacteno = false;
addEventListener('message', e => {
  if (e.source !== parent || typeof e.data?.sbText !== 'string' || nacteno) return;
  nacteno = true;
  try {
    const o = JSON.parse(e.data.sbText); Z.hot = new Set(o.hot);
    if (o.f === 2) Z.stav = o.stav || {};   // starší uložené sítě byly pro jiné rozhraní, zůstává jen, co je splněné
    kresli(location.hash.slice(1) || o.cast);
  } catch (_) { /* nic uloženého */ }
});
kresli(location.hash.slice(1));
if (parent !== window) parent.postMessage({ sbLoad: 1 }, '*');
})();
