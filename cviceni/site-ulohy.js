// ═══ site-ulohy.js — zadání, vzory a kontrola pro cviceni/site.html (okruh 1: síťová topologie)
// Sítě počítá kopie Frame-Traceru ve složce frametracer/. Vzory mají schválně jiná čísla než zadání, ať se nedají opsat.
//   { id, n: záložka, t: nadpis, w: k čemu to je, P: [sady čísel], make(p) → { q, dev, link, kroky, ping } }
//   dev    { klíč: [model, x, y, nastavení] }   nastavení: příkazy pro IOS, { ip, gw } pro počítač, { wifi } pro AP
//   krok   { t: co udělat, vz: [[příkaz, vysvětlení]], sol: [[zařízení, příkazy nebo nastavení]], ok(c) → '' nebo co chybí }
//   ping   [odkud, kam (klíč nebo IP), má projít, vysvětlení]
// Část Od nuly: make vrací { volno: 1, max: {typ: kolik}, dev: {}, link: [], kroky: [{ t, ok }], res: { dev, link } } a plocha je na začátku
// prázdná. Kontroluje se jen to, co síť umí, takže projde každé funkční zapojení. res je jedno možné řešení.
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports;
const NM = node ? require('./frametracer/netmodel.js') : root.NetModel, { Sim } = node ? require('./frametracer/sim.js') : root.NetSim, CLI = node ? require('./frametracer/cli.js') : root.NetCLI;
const { IP } = NM, M24 = '255.255.255.0', M30 = '255.255.255.252', M25 = '255.255.255.128';
const FA = n => 'FastEthernet0/' + n, G = n => 'GigabitEthernet0/' + n;

// ── Stavba sítě ──
const TYPY = { R: ['2911', 'Router', 45], SW: ['2960-24TT', 'Switch', 200], PC: ['PC-PT', 'Počítač', 350], Server: ['Server-PT', 'Server', 350] };
// Volná plocha: MAC adresy podle jména, ať jsou po načtení stejné bez ohledu na pořadí přidávání
function zarizeni(k, model, x, y) {
  const e = NM.createDevice(model, x, y, new Set()), [, t, n] = /^([A-Za-z]+)(\d+)$/.exec(k), c = Object.keys(TYPY).indexOf(t) * 20 + +n;
  e.name = k; e.klic = k;
  e.ports.forEach((q, i) => { q.mac = '0001.4300.' + (c << 8 | i).toString(16).padStart(4, '0').toUpperCase(); });
  return e;
}
function pridej(c, z, k, x, y) {
  const model = TYPY[k.replace(/\d+$/, '')][0], e = zarizeni(k, model, x, y);
  z.dev[k] = [model, x, y]; c.d[k] = e; c.p.devices.push(e); c.sim.touch();
}
function odeber(c, z, k) {
  z.link = z.link.filter(l => l[0] !== k && l[2] !== k); delete z.dev[k];
  c.p.links = c.p.links.filter(l => l.a.dev !== c.d[k].id && l.b.dev !== c.d[k].id);
  c.p.devices = c.p.devices.filter(e => e !== c.d[k]); delete c.d[k]; c.sim.touch();
}
function spoj(c, a, pa, b, pb, kabel) {
  const d = c.d, sw = q => ['switch', 'l3switch', 'ap'].includes(d[q].kind);
  c.p.links.push({ id: a + pa + b + pb, a: { dev: d[a].id, port: pa }, b: { dev: d[b].id, port: pb }, cable: kabel || (sw(a) === sw(b) ? 'cross' : 'straight') });
}
function sestav(z) {
  const p = { devices: [], links: [], notes: [] }, d = {}, names = new Set();
  let mac = 1;
  for (const [k, [model, x, y, nast]] of Object.entries(z.dev)) {
    const e = z.volno ? zarizeni(k, model, x, y) : NM.createDevice(model, x, y, names);
    e.name = k; e.klic = k; names.add(k);
    if (!z.volno) for (const q of e.ports) q.mac = '0001.' + ('42' + (mac >> 8).toString(16).padStart(2, '0')).toUpperCase() + '.' + (mac++ & 255 | (Object.keys(d).length + 1) << 8).toString(16).padStart(4, '0').toUpperCase();
    p.devices.push(e); d[k] = e; e.nast = nast;
  }
  for (const l of z.link) spoj({ p, d }, ...l);
  const sim = new Sim(p), c = { p, d, sim };
  for (const k in d) { if (d[k].cfg && d[k].ios && !z.holy && !z.volno) d[k].cfg.hostname = k; if (d[k].nast) nastav(c, k, d[k].nast); }
  sim.setProject(p);
  return c;
}
// Příkazy (pole řádků) nebo nastavení počítače / AP ({ ip, mask, gw, wifi })
function nastav(c, k, n) {
  const d = c.d[k];
  if (Array.isArray(n)) {
    const s = CLI.newIosSession(d, c.sim); s.pending = null; s.mode = 'priv';
    const out = ['conf t', ...n].map(x => [x, CLI.exec(s, x).out]);
    c.sim.touch(); return out;
  }
  if (n.wifi) d.wifi = { ...n.wifi };
  if (n.ip !== undefined) { const q = d.ports[0]; q.ip = n.ip; q.mask = n.mask || M24; if (n.gw !== undefined) d.gateway = n.gw; }
  c.sim.touch(); return [];
}
const adresa = (c, kam) => c.d[kam] ? c.d[kam].ports.find(q => q.ip)?.ip || '' : kam;
const ping = (c, od, kam) => { const ip = adresa(c, kam); c.sim.touch(); return ip ? c.sim.ping(c.d[od], ip) : { ok: false, reason: 'badip' }; };

// ── Pomůcky pro kontrolu ──
const port = (c, k, n) => NM.findPort(c.d[k], n), kr = NM.shortIf;
const access = (c, k, ns, v) => {
  for (const n of ns) {
    const q = port(c, k, n);
    if (q.mode !== 'access') return `${k}: port ${kr(n)} ještě není v režimu access.`;
    if (q.vlan !== v) return `${k}: port ${kr(n)} je ve VLAN ${q.vlan}, má být ve VLAN ${v}.`;
  }
  return '';
};
const vlany = (c, k, V) => { for (const [v, n] of V) { const m = c.d[k].cfg.vlans[v]; if (!m) return `${k}: chybí VLAN ${v}.`; if (n && m.toLowerCase() !== n.toLowerCase()) return `${k}: VLAN ${v} se má jmenovat ${n}, teď je ${m}.`; } return ''; };
const trunk = (c, k, n) => port(c, k, n).shutdown ? `${k}: port ${kr(n)} je vypnutý.` : port(c, k, n).mode === 'trunk' ? '' : `${k}: port ${kr(n)} ještě není trunk.`;
const rozhrani = (c, k, n, ip, mask) => {
  const q = port(c, k, n);
  if (!q || !q.ip) return `${k}: rozhraní ${kr(n)} nemá IP adresu.`;
  if (q.ip !== ip) return `${k}: rozhraní ${kr(n)} má adresu ${q.ip}, má mít ${ip}.`;
  if (q.mask !== mask) return `${k}: rozhraní ${kr(n)} má masku ${q.mask}, má mít ${mask}.`;
  return q.shutdown ? `${k}: rozhraní ${kr(n)} je vypnuté. Zapne ho no shutdown.` : '';
};
const podrozhrani = (c, k, rodic, v, ip, mask) => {
  const q = c.d[k].ports.find(x => x.name.startsWith(rodic + '.') && x.encap === v);
  if (!q) return `${k}: žádné podrozhraní ${kr(rodic)}.x nemá encapsulation dot1Q ${v}.`;
  return rozhrani(c, k, q.name, ip, mask);
};
const cesta = (c, k, net, mask, nh) => {
  const r = c.d[k].cfg.routes, x = r.find(q => q.net === net && q.mask === mask);
  if (!x) return r.length ? `${k}: cesta do sítě ${net} s maskou ${mask} tam není. Zkontroluj síť a masku.` : `${k}: chybí cesta do sítě ${net}.`;
  return x.nh === nh ? '' : `${k}: cesta má vést přes ${nh}, tedy přes adresu sousedního routeru.`;
};
const pocitac = (c, k, ip, mask, gw) => {
  const q = c.d[k].ports[0];
  return q.ip !== ip ? `${k}: IP adresa má být ${ip}.` : q.mask !== mask ? `${k}: maska má být ${mask}.` : gw && c.d[k].gateway !== gw ? `${k}: výchozí brána má být ${gw}.` : '';
};
const dynamicky = (c, k, site) => {
  const g = c.d[k].cfg;
  if (!g.ospf.length && !g.rip && !g.eigrp.length) return `${k}: neběží tu žádný směrovací protokol.`;
  if (g.rip && !g.ospf.length && g.rip.version !== 2) return `${k}: u RIP zapni version 2, jednička neumí masky podsítí.`;
  for (const q of c.sim.l3Ifaces(c.d[k])) {
    const ok = g.ospf.some(o => o.networks.some(n => IP.inNet(q.ip, n.net, IP.wildcardToMask(n.wild)))) || g.rip?.networks.some(n => IP.inNet(q.ip, n, IP.classfulMask(n))) || g.eigrp.some(e => e.networks.some(n => IP.inNet(q.ip, n.net, n.wild ? IP.wildcardToMask(n.wild) : IP.classfulMask(n.net))));
    if (!ok) return `${k}: chybí network pro síť ${IP.str(IP.network(q.ip, q.mask))} (rozhraní ${kr(q.name)}).`;
  }
  return '';
};
const chyba = (...f) => { for (const x of f) { const r = typeof x === 'function' ? x() : x; if (r) return r; } return ''; };

// ── Pomůcky pro Od nuly ── říkají, co síť neumí, ne proč
const chybi = (c, ks) => { const x = ks.filter(k => !c.d[k]); return x.length ? 'Na ploše chybí ' + x.join(', ') + '.' : ''; };
const adresy = (c, ks, net, mask) => {
  const videl = {};
  for (const k of ks) { const ip = c.d[k].ports[0].ip; if (!ip) return k + ' nemá IP adresu.'; }
  for (const d of c.p.devices) for (const q of d.ports) if (q.ip) {
    if (!IP.inNet(q.ip, net, mask)) return `${d.name} má adresu ${q.ip}, ta je mimo zadaný rozsah.`;
    if (videl[q.ip]) return `Adresu ${q.ip} má ${videl[q.ip]} i ${d.name}.`;
    videl[q.ip] = d.name;
  }
  return '';
};
const dojde = (c, dvojice) => { for (const [a, b] of dvojice) if (!ping(c, a, b).ok) return `${a} se nedostane na ${b}.`; return ''; };
const kazdy = ks => ks.flatMap((a, i) => ks.slice(i + 1).map(b => [a, b]));
// Dostane se broadcast z a do b? Pak jsou v jedné síti, i kdyby měly jiné adresy.
const spolu = (c, a, b) => { c.sim.touch(); const i = c.sim.l3Ifaces(c.d[a])[0]; return !!i && c.sim.l2Flood(i).some(e => (e.iface ? e.iface.dev : e.dev) === c.d[b]); };
const oddelene = (c, dvojice) => { for (const [a, b] of dvojice) { if (!c.sim.l3Ifaces(c.d[a]).length || !c.sim.l3Ifaces(c.d[b]).length) return `${a} nebo ${b} není připojený do sítě.`; if (spolu(c, a, b) || spolu(c, b, a)) return `${a} a ${b} jsou v jedné síti, nejsou oddělené.`; } return ''; };
const soused = (c, k) => { const l = c.sim.linkOf(c.d[k].id, c.d[k].ports[0].name); return l ? c.sim.dev(l.peer.dev) : null; };
const prihlasi = (c, od, cim, ip, u, h) => {
  const s = CLI.newPcSession(c.d[od], c.sim);
  CLI.execPc(s, cim === 'ssh' ? `ssh -l ${u} ${ip}` : 'telnet ' + ip);
  if (!s.remote) return false;
  if (cim === 'ssh') { CLI.execPc(s, h); return !!s.remote && !s.remote.pending; }
  return true;
};
const PCS = ['PC1', 'PC2', 'PC3', 'PC4'], F0 = 'FastEthernet0', VSE = [...PCS, 'Server1'];
const pristup = (n, v) => ['interface ' + n, 'switchport mode access', 'switchport access vlan ' + v], naTrunk = n => ['interface ' + n, 'switchport mode trunk'];

// ── Vzory ──
const V = {
  vlan: [['enable', 'privilegovaný režim'], ['configure terminal', 'nastavování'], ['vlan 50', 'založí VLAN 50'], ['name SKLAD', 'pojmenuje ji'], ['vlan 60', 'rovnou další'], ['name DILNA', '']],
  access: [['interface range fa0/10 - 12', 'víc portů najednou'], ['switchport mode access', 'port pro koncové zařízení'], ['switchport access vlan 50', 'do které VLAN patří']],
  trunk: [['interface g0/2', 'port k druhému switchi nebo routeru'], ['switchport mode trunk', 'pustí víc VLAN jedním kabelem']],
  allowed: [['interface g0/2', ''], ['switchport trunk allowed vlan 50,60', 'projdou jen tyhle VLAN']],
  zapni: [['interface g0/1', 'port routeru'], ['no shutdown', 'routery mají porty z výroby vypnuté']],
  sub: [['interface g0/1.50', 'podrozhraní pro VLAN 50'], ['encapsulation dot1Q 50', 'číslo VLAN, vždycky před adresou'], ['ip address 192.168.50.1 255.255.255.0', 'brána pro počítače ve VLAN 50']],
  adresa: [['interface g0/2', ''], ['ip address 172.20.0.1 255.255.255.252', 'maska /30 = dvě použitelné adresy'], ['no shutdown', 'zapne port']],
  cesta: [['ip route 192.168.77.0 255.255.255.0 172.20.0.2', 'cílová síť, její maska, adresa sousedního routeru']],
  secret: [['enable secret Tajne99', 'heslo do režimu enable, uloží se zašifrované']],
};

// ── Úlohy ──
const ULOHY = [
{ id: 'zaklad', n: 'Základ', t: 'Základní nastavení switche', w: 'Tímhle se začíná na každém novém switchi i routeru: jméno, hesla a uložení.',
  P: [{ h: 'SW-Ucebna', a: 'Skola123', b: 'Konzole1', n: 1 }, { h: 'SW-Kabinet', a: 'Maturita1', b: 'Pristup5', n: 5 }],
  make: p => ({ holy: 1, q: 'Switch je nový a nic na něm není. Klikni na něj a nastav ho.',
    dev: { SW1: ['2960-24TT', 430, 150], PC1: ['PC-PT', 170, 150, { ip: `192.168.${p.n}.10`, gw: '' }] }, link: [['PC1', 'FastEthernet0', 'SW1', FA(1)]],
    kroky: [
      { t: `Pojmenuj switch <b>${p.h}</b>.`, vz: [['enable', 'do privilegovaného režimu (#)'], ['configure terminal', 'do nastavování (config)#'], ['hostname SW-Sklad', 'jméno zařízení, bez mezer']], sol: [['SW1', [`hostname ${p.h}`]]],
        ok: c => c.d.SW1.cfg.hostname === p.h ? '' : `Jméno je teď ${c.d.SW1.cfg.hostname}, má být ${p.h}.` },
      { t: `Heslo do režimu enable: <b>${p.a}</b>, šifrované.`, vz: V.secret, sol: [['SW1', [`enable secret ${p.a}`]]],
        ok: c => { const g = c.d.SW1.cfg; return g.enableSecret ? NM.checkSecret(p.a, g.enableSecret) ? '' : 'Heslo do enable je jiné. Pozor na velká a malá písmena.' : g.enablePassword ? 'Heslo je uložené čitelně. Místo enable password použij enable secret.' : 'Heslo do enable ještě není nastavené.'; } },
      { t: `Heslo na konzoli: <b>${p.b}</b>, ať se na něj switch ptá.`, vz: [['line console 0', 'konzolový port'], ['password Tajne99', 'heslo'], ['login', 'bez login se na heslo nezeptá']], sol: [['SW1', ['line console 0', `password ${p.b}`, 'login']]],
        ok: c => { const l = c.d.SW1.cfg.lines.con; return !l.password ? 'Na konzoli chybí password.' : l.password !== p.b ? 'Heslo na konzoli je jiné.' : l.login ? '' : 'Heslo tam je, ale chybí login, takže se na něj switch neptá.'; } },
      { t: `Adresa pro správu: VLAN 1, <b>192.168.${p.n}.2</b>, maska ${M24}.`, vz: [['interface vlan 1', 'switch má adresu na VLAN, ne na portu'], ['ip address 10.5.5.2 255.255.255.0', ''], ['no shutdown', 'zapne ji']], sol: [['SW1', ['interface vlan 1', `ip address 192.168.${p.n}.2 ${M24}`, 'no shutdown']]],
        ok: c => rozhrani(c, 'SW1', 'Vlan1', `192.168.${p.n}.2`, M24) },
      { t: 'Nakonec nastavení ulož, ať přežije vypnutí.', vz: [['end', 'zpátky do režimu #'], ['copy running-config startup-config', 'uloží; na dotaz jen Enter']], sol: [['SW1', ['end', 'write memory']]],
        ok: c => { const d = c.d.SW1; return !d.startup ? 'Nastavení ještě není uložené.' : d.startup.join('\n') === NM.generateConfig(d).join('\n') ? '' : 'Od posledního uložení se něco změnilo. Ulož to znovu.'; } },
    ], ping: [['PC1', `192.168.${p.n}.2`, true, 'PC1 se dostane na správu switche']] }) },

{ id: 'podsite', n: 'Podsítě', t: 'Rozdělení sítě na podsítě', w: 'Jednu velkou síť rozdělíš na několik stejně velkých menších.' },

{ id: 'vlan', n: 'VLAN', t: 'Rozdělení switche na VLAN', w: 'VLAN rozdělí jeden switch na oddělené sítě, jako by to bylo víc switchů.',
  P: [{ a: 10, an: 'UCITELE', b: 20, bn: 'ZACI' }, { a: 30, an: 'KANCELAR', b: 40, bn: 'HOSTE' }],
  make: p => ({ q: `PC1 a PC2 patří do VLAN ${p.a}, PC3 a PC4 do VLAN ${p.b}.`,
    dev: { SW1: ['2960-24TT', 320, 90], PC1: ['PC-PT', 80, 260, { ip: `192.168.${p.a}.11`, gw: '' }], PC2: ['PC-PT', 240, 260, { ip: `192.168.${p.a}.12`, gw: '' }], PC3: ['PC-PT', 400, 260, { ip: `192.168.${p.b}.11`, gw: '' }], PC4: ['PC-PT', 560, 260, { ip: `192.168.${p.b}.12`, gw: '' }] },
    link: [1, 2, 3, 4].map(i => ['PC' + i, 'FastEthernet0', 'SW1', FA(i)]),
    kroky: [
      { t: `Založ VLAN <b>${p.a}</b> s názvem <b>${p.an}</b> a VLAN <b>${p.b}</b> s názvem <b>${p.bn}</b>.`, vz: V.vlan, sol: [['SW1', [`vlan ${p.a}`, `name ${p.an}`, `vlan ${p.b}`, `name ${p.bn}`]]], ok: c => vlany(c, 'SW1', [[p.a, p.an], [p.b, p.bn]]) },
      { t: `Porty <b>Fa0/1 a Fa0/2</b> dej do VLAN ${p.a}.`, vz: V.access, sol: [['SW1', ['interface range fa0/1 - 2', 'switchport mode access', `switchport access vlan ${p.a}`]]], ok: c => access(c, 'SW1', [FA(1), FA(2)], p.a) },
      { t: `Porty <b>Fa0/3 a Fa0/4</b> dej do VLAN ${p.b}.`, vz: V.access, sol: [['SW1', ['interface range fa0/3 - 4', 'switchport mode access', `switchport access vlan ${p.b}`]]], ok: c => access(c, 'SW1', [FA(3), FA(4)], p.b) },
    ], ping: [['PC1', 'PC2', true, 'stejná VLAN'], ['PC1', 'PC3', false, 'jiná VLAN, bez routeru to projít nemá']] }) },

{ id: 'trunk', n: 'Trunk', t: 'Trunk mezi dvěma switchi', w: 'Trunk je kabel mezi switchi, kterým projde víc VLAN najednou.',
  P: [{ a: 10, b: 20 }, { a: 30, b: 40 }],
  make: p => {
    const sw = [`vlan ${p.a}`, `vlan ${p.b}`, 'interface fa0/1', 'switchport mode access', `switchport access vlan ${p.a}`, 'interface fa0/2', 'switchport mode access', `switchport access vlan ${p.b}`];
    return { q: `VLAN ${p.a} a ${p.b} už jsou na obou switchích hotové. Chybí jen spojení mezi nimi, port G0/1.`,
      dev: { SW1: ['2960-24TT', 180, 90, sw], SW2: ['2960-24TT', 460, 90, sw], PC1: ['PC-PT', 90, 260, { ip: `192.168.${p.a}.11`, gw: '' }], PC2: ['PC-PT', 250, 260, { ip: `192.168.${p.b}.11`, gw: '' }], PC3: ['PC-PT', 390, 260, { ip: `192.168.${p.a}.12`, gw: '' }], PC4: ['PC-PT', 550, 260, { ip: `192.168.${p.b}.12`, gw: '' }] },
      link: [['SW1', G(1), 'SW2', G(1)], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)], ['PC3', 'FastEthernet0', 'SW2', FA(1)], ['PC4', 'FastEthernet0', 'SW2', FA(2)]],
      kroky: [
        { t: 'Na <b>SW1</b> udělej z portu G0/1 trunk.', vz: V.trunk, sol: [['SW1', ['interface g0/1', 'switchport mode trunk']]], ok: c => trunk(c, 'SW1', G(1)) },
        { t: 'To samé na <b>SW2</b>.', vz: V.trunk, sol: [['SW2', ['interface g0/1', 'switchport mode trunk']]], ok: c => trunk(c, 'SW2', G(1)) },
        { t: `Na obou trunk omez jen na VLAN <b>${p.a} a ${p.b}</b>.`, vz: V.allowed, sol: ['SW1', 'SW2'].map(k => [k, ['interface g0/1', `switchport trunk allowed vlan ${p.a},${p.b}`]]),
          ok: c => { for (const k of ['SW1', 'SW2']) { const a = port(c, k, G(1)).allowed; if (a === 'all') return `${k}: trunk pouští všechny VLAN.`; if ([...a].sort((x, y) => x - y).join() !== [p.a, p.b].join()) return `${k}: trunk pouští VLAN ${a.join(', ') || 'žádnou'}, má pouštět ${p.a} a ${p.b}.`; } return ''; } },
      ], ping: [['PC1', 'PC3', true, `VLAN ${p.a} přes trunk`], ['PC2', 'PC4', true, `VLAN ${p.b} přes trunk`]] };
  } },

{ id: 'router', n: 'Mezi VLAN', t: 'Router mezi VLAN', w: 'Mezi dvěma VLAN se dá projít jen přes router. Stačí mu jeden kabel, pro každou VLAN má podrozhraní.',
  P: [{ a: 10, b: 20 }, { a: 30, b: 40 }],
  make: p => ({ q: 'VLAN na switchi jsou hotové a počítače mají nastavenou bránu. Zprovozni router.',
    dev: { R1: ['2911', 320, 60], SW1: ['2960-24TT', 320, 205, [`vlan ${p.a}`, `vlan ${p.b}`, 'interface fa0/1', 'switchport mode access', `switchport access vlan ${p.a}`, 'interface fa0/2', 'switchport mode access', `switchport access vlan ${p.b}`]],
      PC1: ['PC-PT', 130, 300, { ip: `192.168.${p.a}.11`, gw: `192.168.${p.a}.1` }], PC2: ['PC-PT', 510, 300, { ip: `192.168.${p.b}.11`, gw: `192.168.${p.b}.1` }] },
    link: [['R1', G(0), 'SW1', G(1)], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)]],
    kroky: [
      { t: 'Na <b>SW1</b> nastav port G0/1 k routeru jako trunk.', vz: V.trunk, sol: [['SW1', ['interface g0/1', 'switchport mode trunk']]], ok: c => trunk(c, 'SW1', G(1)) },
      { t: 'Na <b>R1</b> zapni port G0/0.', vz: V.zapni, sol: [['R1', ['interface g0/0', 'no shutdown']]], ok: c => port(c, 'R1', G(0)).shutdown ? 'R1: port G0/0 je pořád vypnutý.' : '' },
      ...[p.a, p.b].map(v => ({ t: `Podrozhraní pro VLAN <b>${v}</b> s adresou <b>192.168.${v}.1</b>, maska ${M24}.`, vz: V.sub, sol: [['R1', [`interface g0/0.${v}`, `encapsulation dot1Q ${v}`, `ip address 192.168.${v}.1 ${M24}`]]], ok: c => podrozhrani(c, 'R1', G(0), v, `192.168.${v}.1`, M24) })),
    ], ping: [['PC1', 'PC2', true, `z VLAN ${p.a} do VLAN ${p.b} přes router`]] }) },

{ id: 'staticke', n: 'Statické cesty', t: 'Statické směrování', w: 'Router zná jen sítě, které má přímo na sobě. Cestu do ostatních mu napíšeš ručně.',
  P: [{ a: 1, b: 2, m: '10.0.0' }, { a: 15, b: 25, m: '10.8.8' }],
  make: p => ({ q: `Mezi routery je síť ${p.m}.0/30. Místní sítě na G0/0 už fungují.`,
    dev: { PC1: ['PC-PT', 70, 240, { ip: `192.168.${p.a}.10`, gw: `192.168.${p.a}.1` }], R1: ['2911', 200, 100, ['interface g0/0', `ip address 192.168.${p.a}.1 ${M24}`, 'no shutdown']], R2: ['2911', 440, 100, ['interface g0/0', `ip address 192.168.${p.b}.1 ${M24}`, 'no shutdown']], PC2: ['PC-PT', 570, 240, { ip: `192.168.${p.b}.10`, gw: `192.168.${p.b}.1` }] },
    link: [['PC1', 'FastEthernet0', 'R1', G(0), 'cross'], ['R1', G(1), 'R2', G(1)], ['PC2', 'FastEthernet0', 'R2', G(0), 'cross']],
    kroky: [
      { t: `<b>R1</b>: port G0/1 má mít adresu <b>${p.m}.1</b>, maska ${M30}. Zapni ho.`, vz: V.adresa, sol: [['R1', ['interface g0/1', `ip address ${p.m}.1 ${M30}`, 'no shutdown']]], ok: c => rozhrani(c, 'R1', G(1), p.m + '.1', M30) },
      { t: `<b>R2</b>: port G0/1 má mít adresu <b>${p.m}.2</b>, stejná maska. Zapni ho.`, vz: V.adresa, sol: [['R2', ['interface g0/1', `ip address ${p.m}.2 ${M30}`, 'no shutdown']]], ok: c => rozhrani(c, 'R2', G(1), p.m + '.2', M30) },
      { t: `Na <b>R1</b> napiš cestu do sítě u PC2, <b>192.168.${p.b}.0/24</b>.`, vz: V.cesta, sol: [['R1', [`ip route 192.168.${p.b}.0 ${M24} ${p.m}.2`]]], ok: c => cesta(c, 'R1', `192.168.${p.b}.0`, M24, p.m + '.2') },
      { t: `Na <b>R2</b> napiš cestu zpátky, do <b>192.168.${p.a}.0/24</b>.`, vz: V.cesta, sol: [['R2', [`ip route 192.168.${p.a}.0 ${M24} ${p.m}.1`]]], ok: c => cesta(c, 'R2', `192.168.${p.a}.0`, M24, p.m + '.1') },
    ], ping: [['PC1', 'PC2', true, 'tam i zpátky přes oba routery']] }) },

{ id: 'dynamicke', n: 'OSPF a RIP', t: 'Dynamické směrování', w: 'Routery si cesty řeknou samy. Každému jen napíšeš, které sítě má ohlásit.',
  P: [{ a: 1, b: 2, x: '10.0.0', y: '10.0.1' }, { a: 15, b: 25, x: '10.6.0', y: '10.6.1' }],
  make: p => {
    const vz = [['router ospf 1', 'zapne OSPF, číslo procesu 1'], ['network 192.168.77.0 0.0.0.255 area 0', 'síť, obrácená maska, oblast 0'], ['network 172.20.0.0 0.0.0.3 area 0', '/30 má obrácenou masku 0.0.0.3'], ['', ''], ['router rip', 'nebo RIP, když ho máte ve škole'], ['version 2', ''], ['no auto-summary', ''], ['network 192.168.77.0', 'bez masky'], ['network 172.20.0.0', '']];
    const rif = (a, i, m) => [`interface ${i}`, `ip address ${a} ${m}`, 'no shutdown'], o = (n, w) => `network ${n} ${w} area 0`;
    const L = [['R1', [[`192.168.${p.a}.0`, 24], [p.x + '.0', 30]]], ['R2', [[p.x + '.0', 30], [p.y + '.0', 30]]], ['R3', [[p.y + '.0', 30], [`192.168.${p.b}.0`, 24]]]];
    return { q: 'Adresy na routerech jsou hotové. Na všech třech zapni stejný protokol: OSPF s oblastí 0, nebo RIP verze 2.',
      dev: { PC1: ['PC-PT', 60, 240, { ip: `192.168.${p.a}.10`, gw: `192.168.${p.a}.1` }], R1: ['2911', 130, 100, [...rif(`192.168.${p.a}.1`, 'g0/0', M24), ...rif(p.x + '.1', 'g0/1', M30)]], R2: ['2911', 320, 100, [...rif(p.x + '.2', 'g0/1', M30), ...rif(p.y + '.1', 'g0/2', M30)]], R3: ['2911', 510, 100, [...rif(p.y + '.2', 'g0/1', M30), ...rif(`192.168.${p.b}.1`, 'g0/0', M24)]], PC2: ['PC-PT', 580, 240, { ip: `192.168.${p.b}.10`, gw: `192.168.${p.b}.1` }] },
      link: [['PC1', 'FastEthernet0', 'R1', G(0), 'cross'], ['R1', G(1), 'R2', G(1)], ['R2', G(2), 'R3', G(1)], ['PC2', 'FastEthernet0', 'R3', G(0), 'cross']],
      kroky: L.map(([k, s]) => ({ t: `<b>${k}</b>: ohlas sítě ${s.map(([n, m]) => `<b>${n}/${m}</b>`).join(' a ')}.`, vz, sol: [[k, ['router ospf 1', ...s.map(([n, m]) => o(n, m === 24 ? '0.0.0.255' : '0.0.0.3'))]]], ok: c => dynamicky(c, k) })),
      ping: [['PC1', 'PC2', true, 'cestu si routery řekly samy']] };
  } },

{ id: 'stp', n: 'STP', t: 'STP: záložní cesta bez smyčky', w: 'Switche jsou zapojené do kruhu, aby síť přežila přetržený kabel. STP jeden port zablokuje, jinak by rámce kroužily dokola.',
  P: [{ r: 'SW1', s: 'SW2' }, { r: 'SW2', s: 'SW1' }],
  make: p => ({ q: 'Hlavní switch (root) se teď vybral sám podle MAC adresy. Vyber ho ty a sleduj, jak se změní zablokovaný port.',
    dev: { SW3: ['2960-24TT', 320, 60], SW1: ['2960-24TT', 160, 190], SW2: ['2960-24TT', 480, 190], PC1: ['PC-PT', 60, 280, { ip: '192.168.1.11', gw: '' }], PC2: ['PC-PT', 580, 280, { ip: '192.168.1.12', gw: '' }] },
    link: [['SW1', FA(23), 'SW2', FA(23)], ['SW2', FA(24), 'SW3', FA(24)], ['SW3', FA(23), 'SW1', FA(24)], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW2', FA(1)]],
    kroky: [
      { t: `Udělej z <b>${p.r}</b> hlavní switch (root) pro VLAN 1.`, vz: [['spanning-tree vlan 50 root primary', 'nejnižší priorita vyhrává'], ['spanning-tree vlan 50 priority 4096', 'nebo číslem, násobky 4096']], sol: [[p.r, ['spanning-tree vlan 1 root primary']]],
        ok: c => { const i = c.sim.stp(1).info.get(c.d[p.r].id); if (i.root === c.d[p.r].id) return ''; return `Root je teď ${c.p.devices.find(d => d.id === i.root).name}. ${p.r} potřebuje nižší prioritu.`; } },
      { t: `<b>${p.s}</b> nastav jako náhradníka, kdyby hlavní vypadl.`, vz: [['spanning-tree vlan 50 root secondary', 'druhá nejnižší priorita']], sol: [[p.s, ['spanning-tree vlan 1 root secondary']]],
        ok: c => { const q = k => c.d[k].cfg.stp[1] ?? 32768; return q(p.s) >= q('SW3') ? `${p.s} má zatím stejnou nebo vyšší prioritu než SW3.` : q(p.s) <= q(p.r) ? `${p.s} musí mít vyšší prioritu než ${p.r}.` : ''; } },
      { t: 'Na <b>SW1</b> zapni na portu Fa0/1 k počítači <b>portfast</b>.', vz: [['interface fa0/15', 'port k počítači, nikdy k jinému switchi'], ['switchport mode access', ''], ['spanning-tree portfast', 'počítač nečeká půl minuty na připojení']], sol: [['SW1', ['interface fa0/1', 'switchport mode access', 'spanning-tree portfast']]],
        ok: c => ['SW1', 'SW2', 'SW3'].flatMap(k => c.d[k].ports.filter(q => /^FastEthernet0\/2[34]$/.test(q.name) && q.extra.includes('spanning-tree portfast')).map(q => `${k}: portfast nepatří na ${kr(q.name)}, tam je další switch.`))[0] || (port(c, 'SW1', FA(1)).mode !== 'access' ? 'SW1: port Fa0/1 ještě není access.' : port(c, 'SW1', FA(1)).extra.includes('spanning-tree portfast') ? '' : 'SW1: na Fa0/1 chybí portfast.') },
    ], ping: [['PC1', 'PC2', true, 'funguje i se zablokovaným portem']] }) },

{ id: 'etherchannel', n: 'EtherChannel', t: 'EtherChannel: dva kabely jako jeden', w: 'Bez EtherChannelu by STP druhý kabel zablokoval. Takhle jedou oba naráz.',
  P: [{ g: 1 }, { g: 3 }],
  make: p => ({ q: 'Mezi switchi jsou dva kabely, porty Fa0/23 a Fa0/24. Jeden je zablokovaný. Spoj je do jednoho kanálu.',
    dev: { SW1: ['2960-24TT', 200, 110], SW2: ['2960-24TT', 440, 110], PC1: ['PC-PT', 90, 250, { ip: '192.168.1.11', gw: '' }], PC2: ['PC-PT', 550, 250, { ip: '192.168.1.12', gw: '' }] },
    link: [['SW1', FA(23), 'SW2', FA(23)], ['SW1', FA(24), 'SW2', FA(24)], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW2', FA(1)]],
    kroky: [
      ...['SW1', 'SW2'].map(k => ({ t: `<b>${k}</b>: porty Fa0/23 a Fa0/24 dej do kanálu <b>${p.g}</b> přes LACP.`, vz: [['interface range fa0/11 - 12', 'oba porty najednou'], ['channel-group 5 mode active', 'active = LACP, na obou switchích']], sol: [[k, ['interface range fa0/23 - 24', `channel-group ${p.g} mode active`]]],
        ok: c => { for (const n of [23, 24]) { const m = port(c, k, FA(n)).extra.map(x => /^channel-group (\d+) mode (\S+)/.exec(x)).find(Boolean); if (!m) return `${k}: port Fa0/${n} není v žádném kanálu.`; if (+m[1] !== p.g) return `${k}: port Fa0/${n} je v kanálu ${m[1]}, má být v ${p.g}.`; if (!/active|passive/.test(m[2])) return `${k}: režim ${m[2]} není LACP. Použij active.`; } return ''; } })),
      { t: `Na obou nastav <b>Port-channel ${p.g}</b> jako trunk.`, vz: [['interface port-channel 5', 'nastavuje se kanál, ne jednotlivé porty'], ['switchport mode trunk', '']], sol: ['SW1', 'SW2'].map(k => [k, [`interface port-channel ${p.g}`, 'switchport mode trunk']]),
        ok: c => { for (const k of ['SW1', 'SW2']) { if (!c.sim.kanal(c.d[k], port(c, k, FA(23)))) return 'Kanál se ještě nespojil. Aspoň jedna strana musí být active.'; if (port(c, k, 'Port-channel' + p.g)?.mode !== 'trunk') return `${k}: Port-channel ${p.g} ještě není trunk.`; } return ''; } },
    ], ping: [['PC1', 'PC2', true, 'oba kabely jako jeden']] }) },

{ id: 'zabezpeceni', n: 'Zabezpečení', t: 'Zabezpečení switche', w: 'Nikdo cizí se nepřipojí do zásuvky a správa na dálku jde jen šifrovaně přes SSH.',
  P: [{ dom: 'skola.cz', u: 'admin', h: 'Skola123' }, { dom: 'firma.cz', u: 'spravce', h: 'Firma456' }],
  make: p => ({ q: 'Switch už má jméno a adresu pro správu 192.168.1.2. Zabezpeč ho.',
    dev: { SW1: ['2960-24TT', 400, 140, ['interface vlan 1', `ip address 192.168.1.2 ${M24}`, 'no shutdown']], PC1: ['PC-PT', 170, 80, { ip: '192.168.1.11', gw: '' }], PC2: ['PC-PT', 170, 220, { ip: '192.168.1.12', gw: '' }] },
    link: [['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)]],
    kroky: [
      { t: 'Port <b>Fa0/1</b>: zapni port-security a povol jen <b>jedno</b> zařízení.', vz: [['interface fa0/15', ''], ['switchport mode access', 'jinak port-security nejde zapnout'], ['switchport port-security', 'zapne ji'], ['switchport port-security maximum 2', 'kolik zařízení smí'], ['switchport port-security violation shutdown', 'při cizím zařízení port vypne']], sol: [['SW1', ['interface fa0/1', 'switchport mode access', 'switchport port-security', 'switchport port-security maximum 1', 'switchport port-security violation shutdown']]],
        ok: c => { const q = port(c, 'SW1', FA(1)), m = q.extra.map(x => /port-security maximum (\d+)/.exec(x)).find(Boolean); return q.mode !== 'access' ? 'Port Fa0/1 musí být nejdřív access.' : !q.extra.includes('switchport port-security') ? 'Port-security není zapnutá, chybí samotné switchport port-security.' : m && +m[1] !== 1 ? `Port pouští ${m[1]} zařízení, má jen jedno.` : ''; } },
      { t: 'Vypni nepoužité porty <b>Fa0/3 až Fa0/24</b>.', vz: [['interface range fa0/10 - 15', 'od – do'], ['shutdown', 'vypne je']], sol: [['SW1', ['interface range fa0/3 - 24', 'shutdown']]],
        ok: c => { for (const n of [1, 2]) if (port(c, 'SW1', FA(n)).shutdown) return `Fa0/${n} má zůstat zapnutý, je v něm počítač.`; for (let n = 3; n < 25; n++) if (!port(c, 'SW1', FA(n)).shutdown) return `Port Fa0/${n} je pořád zapnutý.`; return ''; } },
      { t: `Připrav SSH: doména <b>${p.dom}</b>, klíč RSA <b>1024</b> bitů, uživatel <b>${p.u}</b> s heslem <b>${p.h}</b>.`, vz: [['ip domain-name priklad.cz', 'bez domény klíč nevznikne'], ['crypto key generate rsa', 'zeptá se na délku, napiš 1024'], ['username petr secret Tajne99', 'kdo se smí přihlásit']], sol: [['SW1', [`ip domain-name ${p.dom}`, 'crypto key generate rsa', '1024', `username ${p.u} secret ${p.h}`]]],
        ok: c => { const g = c.d.SW1.cfg, u = g.users.find(x => x.name === p.u); return g.domainName !== p.dom ? `Doména má být ${p.dom}.` : !g.rsaBits ? 'Chybí klíč RSA.' : g.rsaBits < 1024 ? `Klíč má jen ${g.rsaBits} bitů, dej 1024.` : !u ? `Chybí uživatel ${p.u}.` : (u.secret ? NM.checkSecret(p.h, u.secret) : u.password === p.h) ? '' : 'Heslo uživatele je jiné.'; } },
      { t: 'Na vzdálený přístup (vty 0 až 4) pusť <b>jen SSH</b> a přihlašování jménem a heslem.', vz: [['line vty 0 4', 'pět vzdálených přihlášení'], ['transport input ssh', 'telnet neprojde'], ['login local', 'jméno a heslo z příkazu username']], sol: [['SW1', ['line vty 0 4', 'transport input ssh', 'login local']]],
        ok: c => { const l = c.d.SW1.cfg.lines.vty; return !l.extra.includes('transport input ssh') ? 'Na vty chybí transport input ssh.' : l.login === 'local' ? '' : 'Na vty chybí login local.'; } },
    ], ping: [['PC1', '192.168.1.2', true, `teď si zkus na PC1: ssh -l ${p.u} 192.168.1.2`]] }) },

{ id: 'wifi', n: 'Wi-Fi', t: 'Bezdrátová síť (WLAN)', w: 'Přístupový bod se nenastavuje příkazy, ale v okně, stejně jako v Packet Traceru.',
  P: [{ s: 'Skola-WiFi', h: 'Heslo2027', n: 1 }, { s: 'Ucebna12', h: 'Maturita27', n: 7 }],
  make: p => ({ q: 'Připoj notebook přes Wi-Fi k serveru. Klikni na AP1 a pak na Notebook.',
    dev: { AP1: ['AP-PT', 250, 100, { wifi: { ssid: 'Default', sec: 'open', key: '' } }], SW1: ['2960-24TT', 420, 100], Server: ['Server-PT', 560, 230, { ip: `192.168.${p.n}.5`, gw: '' }], Notebook: ['WLaptop', 90, 230, { wifi: { ssid: '', sec: 'open', key: '' } }] },
    link: [['AP1', 'Port0', 'SW1', FA(2)], ['Server', 'FastEthernet0', 'SW1', FA(1)], ['Notebook', 'Wireless0', 'AP1', 'Wireless0', 'wifi']],
    kroky: [
      { t: `<b>AP1</b>: síť <b>${p.s}</b>, zabezpečení <b>WPA2-PSK</b>, heslo <b>${p.h}</b>.`, vz: [['SSID', 'název sítě, záleží na velikosti písmen'], ['WPA2-PSK', 'společné heslo pro všechny'], ['Heslo', 'aspoň 8 znaků']], sol: [['AP1', { wifi: { ssid: p.s, sec: 'wpa2', key: p.h } }]],
        ok: c => { const w = c.d.AP1.wifi; return w.ssid !== p.s ? `Síť na AP1 se má jmenovat ${p.s}.` : w.sec !== 'wpa2' ? 'AP1 nemá zapnuté WPA2-PSK.' : w.key !== p.h ? 'Heslo na AP1 nesedí.' : ''; } },
      { t: 'Na <b>notebooku</b> nastav stejnou síť, zabezpečení i heslo.', vz: [['SSID', 'přesně stejné jako na AP'], ['WPA2-PSK', 'taky stejné'], ['Heslo', 'taky stejné']], sol: [['Notebook', { wifi: { ssid: p.s, sec: 'wpa2', key: p.h } }]],
        ok: c => { c.sim.touch(); const l = c.p.links.find(x => x.cable === 'wifi'); return c.sim.linkState(l).up ? '' : 'Notebook se nepřipojil, něco se neshoduje s AP1.'; } },
      { t: `Notebooku dej adresu <b>192.168.${p.n}.20</b>, maska ${M24}.`, vz: [['IP adresa', 'ze stejné sítě jako server'], ['Maska', 'stejná jako na serveru']], sol: [['Notebook', { ip: `192.168.${p.n}.20` }]], ok: c => pocitac(c, 'Notebook', `192.168.${p.n}.20`, M24) },
    ], ping: [['Notebook', 'Server', true, 'vzduchem přes AP1']] }) },

{ id: 'zkouska', n: 'Zkouška', t: 'Zkouška nanečisto', w: 'Celá malá síť najednou. Splněno je, až ji postavíš bez ukázaného řešení.',
  P: [{ a: 10, an: 'UCITELE', b: 20, bn: 'ZACI', n: 50, s: 8, h: 'Skola123' }, { a: 30, an: 'KANCELAR', b: 40, bn: 'HOSTE', n: 77, s: 9, h: 'Firma456' }, { a: 15, an: 'SPRAVA', b: 25, bn: 'UCEBNA', n: 120, s: 3, h: 'Matura27' }],
  make: p => {
    const N = '192.168.' + p.n, S = '172.16.' + p.s;
    return { zk: 1, q: `Síť ${N}.0/24 rozděl na dvě stejné podsítě: první je pro VLAN ${p.a}, druhá pro VLAN ${p.b}. PC3, PC4, R2 a server už jsou hotové.`,
      dev: { PC1: ['PC-PT', 40, 315], PC2: ['PC-PT', 180, 315], SW1: ['2960-24TT', 110, 195], SW2: ['2960-24TT', 400, 195], PC3: ['PC-PT', 330, 315, { ip: N + '.3', mask: M25, gw: N + '.1' }], PC4: ['PC-PT', 470, 315, { ip: N + '.131', mask: M25, gw: N + '.129' }],
        R1: ['2911', 110, 45, ['interface g0/1', `ip address 10.0.0.1 ${M30}`, 'no shutdown']], R2: ['2911', 400, 45, ['interface g0/1', `ip address 10.0.0.2 ${M30}`, 'no shutdown', 'interface g0/0', `ip address ${S}.1 ${M24}`, 'no shutdown', `ip route ${N}.0 ${M24} 10.0.0.1`]], Server: ['Server-PT', 580, 45, { ip: S + '.10', gw: S + '.1' }] },
      link: [['R1', G(0), 'SW1', G(1)], ['SW1', G(2), 'SW2', G(2)], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)], ['PC3', 'FastEthernet0', 'SW2', FA(1)], ['PC4', 'FastEthernet0', 'SW2', FA(2)], ['R1', G(1), 'R2', G(1)], ['R2', G(0), 'Server', 'FastEthernet0', 'cross']],
      kroky: [
        { t: `Na obou switchích založ VLAN <b>${p.a} ${p.an}</b> a <b>${p.b} ${p.bn}</b>.`, vz: V.vlan, sol: ['SW1', 'SW2'].map(k => [k, [`vlan ${p.a}`, `name ${p.an}`, `vlan ${p.b}`, `name ${p.bn}`]]), ok: c => chyba(vlany(c, 'SW1', [[p.a, p.an], [p.b, p.bn]]), vlany(c, 'SW2', [[p.a, p.an], [p.b, p.bn]])) },
        { t: `Na obou dej port <b>Fa0/1 do VLAN ${p.a}</b> a <b>Fa0/2 do VLAN ${p.b}</b>.`, vz: V.access, sol: ['SW1', 'SW2'].map(k => [k, ['interface fa0/1', 'switchport mode access', `switchport access vlan ${p.a}`, 'interface fa0/2', 'switchport mode access', `switchport access vlan ${p.b}`]]), ok: c => chyba(...['SW1', 'SW2'].flatMap(k => [access(c, k, [FA(1)], p.a), access(c, k, [FA(2)], p.b)])) },
        { t: 'Trunk nastav mezi switchi (<b>G0/2</b> na obou) a k routeru (<b>G0/1</b> na SW1).', vz: V.trunk, sol: [['SW1', ['interface range g0/1 - 2', 'switchport mode trunk']], ['SW2', ['interface g0/2', 'switchport mode trunk']]], ok: c => chyba(trunk(c, 'SW1', G(1)), trunk(c, 'SW1', G(2)), trunk(c, 'SW2', G(2))) },
        { t: 'Na <b>R1</b> zapni G0/0 a udělej podrozhraní pro obě VLAN. Brána je vždycky <b>první použitelná adresa</b> podsítě.', vz: [...V.zapni, ...V.sub, ['', ''], ['/25 = 255.255.255.128', 'dvě půlky: .0 až .127 a .128 až .255']], sol: [['R1', ['interface g0/0', 'no shutdown', `interface g0/0.${p.a}`, `encapsulation dot1Q ${p.a}`, `ip address ${N}.1 ${M25}`, `interface g0/0.${p.b}`, `encapsulation dot1Q ${p.b}`, `ip address ${N}.129 ${M25}`]]],
          ok: c => chyba(port(c, 'R1', G(0)).shutdown ? 'R1: port G0/0 je vypnutý.' : '', podrozhrani(c, 'R1', G(0), p.a, N + '.1', M25), podrozhrani(c, 'R1', G(0), p.b, N + '.129', M25)) },
        { t: 'PC1 a PC2 dej <b>druhou použitelnou adresu</b> jejich podsítě, masku a bránu.', vz: [['Druhá použitelná', 'adresa sítě + 2'], ['Maska', 'stejná jako na routeru'], ['Výchozí brána', 'adresa podrozhraní routeru']], sol: [['PC1', { ip: N + '.2', mask: M25, gw: N + '.1' }], ['PC2', { ip: N + '.130', mask: M25, gw: N + '.129' }]], ok: c => chyba(pocitac(c, 'PC1', N + '.2', M25, N + '.1'), pocitac(c, 'PC2', N + '.130', M25, N + '.129')) },
        { t: `Na <b>R1</b> napiš statickou cestu do sítě serveru <b>${S}.0/24</b>. R2 má adresu 10.0.0.2.`, vz: V.cesta, sol: [['R1', [`ip route ${S}.0 ${M24} 10.0.0.2`]]], ok: c => cesta(c, 'R1', S + '.0', M24, '10.0.0.2') },
        { t: `Na <b>R1</b> nastav šifrované heslo do enable: <b>${p.h}</b>.`, vz: V.secret, sol: [['R1', [`enable secret ${p.h}`]]], ok: c => { const s = c.d.R1.cfg.enableSecret; return s ? NM.checkSecret(p.h, s) ? '' : 'R1: heslo do enable je jiné.' : 'R1: chybí enable secret.'; } },
      ], ping: [['PC1', 'PC3', true, `VLAN ${p.a} mezi switchi`], ['PC1', 'PC2', true, 'mezi VLAN přes R1'], ['PC2', 'Server', true, 'až za druhý router']] };
  } },

{ id: 'nuly', n: 'Od nuly', sk: 'nuly', m: 'Dvě oddělení', t: 'Od nuly: dvě oddělení', w: 'Plocha je prázdná. Zařízení, kabely, adresy i nastavení jsou na tobě.',
  P: [{ n: 50, a: 'V kanceláři', b: 'v dílně' }, { n: 80, a: 'V účtárně', b: 've skladu' }],
  make: p => {
    const N = '192.168.' + p.n;
    return { volno: 1, max: { R: 1, SW: 1, PC: 4, Server: 1 }, dev: {}, link: [],
      q: `Firma má jeden router, jeden switch a server. <b>${p.a}</b> jsou PC1 a PC2, <b>${p.b}</b> PC3 a PC4. Každé oddělení má být v jiné síti a server zvlášť. Na adresy máš rozsah <b>${N}.0/24</b>.`,
      kroky: [
        { t: `Na ploše je PC1 až PC4 a Server1. Všechny adresy jsou z rozsahu ${N}.0/24 a žádná není dvakrát.`, ok: c => chyba(chybi(c, VSE), () => adresy(c, VSE, N + '.0', M24)) },
        { t: 'Počítače v jednom oddělení se vidí mezi sebou: PC1 s PC2 a PC3 s PC4.', ok: c => chyba(chybi(c, PCS), () => dojde(c, [['PC1', 'PC2'], ['PC3', 'PC4']])) },
        { t: 'Obě oddělení i server jsou od sebe oddělené, každé ve své síti.', ok: c => chyba(chybi(c, VSE), () => oddelene(c, [['PC1', 'PC3'], ['PC1', 'PC4'], ['PC2', 'PC3'], ['PC2', 'PC4'], ...PCS.map(k => [k, 'Server1'])])) },
        { t: 'Přes router se ale dostane každý ke každému, i na server.', ok: c => chyba(chybi(c, VSE), () => dojde(c, kazdy(VSE))) },
      ], ping: [['PC1', 'Server1', true, 'přes router až na server']],
      res: { volno: 1, dev: {
        R1: ['2911', 200, 45, ['interface g0/0', 'no shutdown', 'interface g0/0.10', 'encapsulation dot1Q 10', `ip address ${N}.1 255.255.255.192`, 'interface g0/0.20', 'encapsulation dot1Q 20', `ip address ${N}.65 255.255.255.192`, 'interface g0/1', `ip address ${N}.129 255.255.255.192`, 'no shutdown']],
        SW1: ['2960-24TT', 200, 170, ['vlan 10', 'vlan 20', ...pristup('range fa0/1 - 2', 10), ...pristup('range fa0/3 - 4', 20), ...naTrunk('g0/1')]],
        ...Object.fromEntries(PCS.map((k, i) => [k, ['PC-PT', 60 + 120 * i, 305, { ip: N + '.' + (i < 2 ? 2 + i : 64 + i), mask: '255.255.255.192', gw: N + (i < 2 ? '.1' : '.65') }]])),
        Server1: ['Server-PT', 540, 45, { ip: N + '.130', mask: '255.255.255.192', gw: N + '.129' }] },
        link: [['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'Server1', F0], ...PCS.map((k, i) => [k, F0, 'SW1', FA(i + 1)])] } };
  } },

{ id: 'nuly2', n: 'Od nuly', sk: 'nuly', m: 'Dvě pobočky', t: 'Od nuly: dvě pobočky', w: 'Plocha je prázdná. Rozděl adresy podle počtu zařízení a propoj dva routery.',
  P: [{ n: 20, a: 'Praha', b: 'Brno' }, { n: 140, a: 'Plzeň', b: 'Olomouc' }],
  make: p => {
    const N = '192.168.' + p.n, max = 2, delka = (c, k) => IP.prefixLen(c.d[k].ports[0].mask || '255.255.255.255');
    const vejde = (c, a, b, d, kolik, kde) => { for (const k of [a, b]) { if (!c.d[k].ports[0].ip) return k + ' nemá IP adresu.'; if (delka(c, k) > d) return `Do sítě, kde je ${k}, se ${kolik} zařízení nevejde.`; } return IP.sameNet(c.d[a].ports[0].ip, c.d[b].ports[0].ip, c.d[a].ports[0].mask) ? '' : `${a} a ${b} nejsou ve stejné síti.`; };
    return { volno: 1, max: { R: max, SW: 2, PC: 3, Server: 1 }, dev: {}, link: [],
      q: `Firma má dvě pobočky a každá má svůj router. <b>${p.a}</b>: PC1 a PC2, časem až 100 zařízení. <b>${p.b}</b>: PC3 a Server1, časem až 50 zařízení. Na všechno včetně spoje mezi routery máš rozsah <b>${N}.0/24</b>.`,
      kroky: [
        { t: `Na ploše je PC1 až PC3 a Server1. Všechny adresy jsou z rozsahu ${N}.0/24 a žádná není dvakrát.`, ok: c => chyba(chybi(c, ['PC1', 'PC2', 'PC3', 'Server1']), () => adresy(c, ['PC1', 'PC2', 'PC3', 'Server1'], N + '.0', M24)) },
        { t: `Do sítě v pobočce ${p.a} se vejde 100 zařízení, do pobočky ${p.b} 50.`, ok: c => chyba(chybi(c, ['PC1', 'PC2', 'PC3', 'Server1']), () => vejde(c, 'PC1', 'PC2', 25, 100), () => vejde(c, 'PC3', 'Server1', 26, 50)) },
        { t: 'V každé pobočce se zařízení vidí mezi sebou.', ok: c => chyba(chybi(c, ['PC1', 'PC2', 'PC3', 'Server1']), () => dojde(c, [['PC1', 'PC2'], ['PC3', 'Server1']])) },
        { t: 'Z jedné pobočky do druhé se jde přes oba routery a dostane se tam každý.', ok: c => chyba(chybi(c, ['PC1', 'PC2', 'PC3', 'Server1']), () => dojde(c, [['PC1', 'PC3'], ['PC1', 'Server1'], ['PC2', 'PC3'], ['PC2', 'Server1'], ['PC3', 'PC1'], ['Server1', 'PC2']]), () => new Set(ping(c, 'PC1', 'Server1').fwd.hops.filter(h => h.dev.kind === 'router').map(h => h.dev.id)).size < 2 ? 'Cesta mezi pobočkami nevede přes dva routery.' : '') },
      ], ping: [['PC1', 'Server1', true, 'přes oba routery do druhé pobočky']],
      res: { volno: 1, dev: {
        R1: ['2911', 140, 45, ['interface g0/0', `ip address ${N}.1 ${M25}`, 'no shutdown', 'interface g0/1', `ip address ${N}.193 ${M30}`, 'no shutdown', `ip route ${N}.128 255.255.255.192 ${N}.194`]],
        R2: ['2911', 460, 45, ['interface g0/0', `ip address ${N}.129 255.255.255.192`, 'no shutdown', 'interface g0/1', `ip address ${N}.194 ${M30}`, 'no shutdown', `ip route ${N}.0 ${M25} ${N}.193`]],
        SW1: ['2960-24TT', 140, 170], SW2: ['2960-24TT', 460, 170],
        PC1: ['PC-PT', 70, 305, { ip: N + '.2', mask: M25, gw: N + '.1' }], PC2: ['PC-PT', 210, 305, { ip: N + '.3', mask: M25, gw: N + '.1' }],
        PC3: ['PC-PT', 390, 305, { ip: N + '.130', mask: '255.255.255.192', gw: N + '.129' }], Server1: ['Server-PT', 530, 305, { ip: N + '.131', mask: '255.255.255.192', gw: N + '.129' }] },
        link: [['R1', G(1), 'R2', G(1)], ['R1', G(0), 'SW1', G(1)], ['R2', G(0), 'SW2', G(1)], ['PC1', F0, 'SW1', FA(1)], ['PC2', F0, 'SW1', FA(2)], ['PC3', F0, 'SW2', FA(1)], ['Server1', F0, 'SW2', FA(2)]] } };
  } },

{ id: 'nuly3', n: 'Od nuly', sk: 'nuly', m: 'Škola se zálohou', t: 'Od nuly: škola se zálohou', w: 'Nejtěžší zadání. Síť musí přežít prasklý kabel a router se spravuje na dálku.',
  P: [{ n: 16, u: 'admin', h: 'Skola123' }, { n: 24, u: 'spravce', h: 'Matura27' }],
  make: p => {
    const N = '172.' + p.n, M16 = '255.255.0.0', U = [['PC1', 'PC3'], ['PC1', 'PC4'], ['PC2', 'PC3'], ['PC2', 'PC4']];
    const patra = c => {
      const [a, b, e, f] = PCS.map(k => soused(c, k)), i = [a, b, e, f].findIndex(x => x?.kind !== 'switch');
      return i >= 0 ? PCS[i] + ' není zapojený do switche.' : a !== e ? 'PC1 a PC3 nejsou ve stejném switchi.' : b !== f ? 'PC2 a PC4 nejsou ve stejném switchi.' : a === b ? 'Obě patra jsou na jednom switchi.' : '';
    };
    const zaloha = c => {
      const vse = c.p.links, sw = vse.filter(l => c.sim.dev(l.a.dev).kind === 'switch' && c.sim.dev(l.b.dev).kind === 'switch');
      const cile = [['PC1', 'PC2'], ['PC3', 'PC4'], ...PCS.map(k => [k, 'Server1'])];
      let r = dojde(c, cile); if (r) return r;
      if (!sw.length) return 'Mezi switchi nevede žádný kabel.';
      try { for (const l of sw) { c.p.links = vse.filter(x => x !== l); c.sim.touch(); r = dojde(c, cile); if (r) return `Když praskne kabel ${c.sim.dev(l.a.dev).name} ${kr(l.a.port)} – ${c.sim.dev(l.b.dev).name} ${kr(l.b.port)}, ${r}`; } }
      finally { c.p.links = vse; c.sim.touch(); }
      return '';
    };
    const sprava = c => {
      const r = c.p.devices.filter(d => d.kind === 'router'); if (!r.length) return 'Na ploše není žádný router.';
      for (const d of r) {
        const ip = d.ports.filter(q => q.ip).map(q => q.ip);
        if (!ip.some(x => prihlasi(c, 'PC1', 'ssh', x, p.u, p.h))) return `Z PC1 se na ${d.name} přes SSH jako ${p.u} přihlásit nejde.`;
        if (ip.some(x => prihlasi(c, 'PC1', 'telnet', x))) return `Na ${d.name} se jde připojit i nešifrovaným telnetem.`;
      }
      return '';
    };
    return { volno: 1, max: { R: 2, SW: 3, PC: 4, Server: 1 }, dev: {}, link: [],
      q: `Škola má dvě patra, každé má svůj switch. V přízemí je PC1 (učitelé) a PC3 (žáci), v patře PC2 (učitelé) a PC4 (žáci). Server1 používají všichni. Na adresy máš rozsah <b>${N}.0.0/16</b>.`,
      kroky: [
        { t: `Na ploše je PC1 až PC4 a Server1. Všechny adresy jsou z rozsahu ${N}.0.0/16 a žádná není dvakrát.`, ok: c => chyba(chybi(c, VSE), () => adresy(c, VSE, N + '.0.0', M16)) },
        { t: 'PC1 a PC3 jsou v jednom switchi, PC2 a PC4 v jiném.', ok: c => chyba(chybi(c, PCS), () => patra(c)) },
        { t: 'Učitelé se vidí mezi patry (PC1 a PC2), žáci taky (PC3 a PC4). Učitelé a žáci jsou ale v oddělených sítích.', ok: c => chyba(chybi(c, PCS), () => dojde(c, [['PC1', 'PC2'], ['PC3', 'PC4']]), () => oddelene(c, U)) },
        { t: 'Všechny počítače se dostanou na Server1.', ok: c => chyba(chybi(c, VSE), () => dojde(c, PCS.map(k => [k, 'Server1']))) },
        { t: 'Když praskne kterýkoliv jeden kabel mezi switchi, všechno funguje dál.', ok: c => chyba(chybi(c, VSE), () => zaloha(c)) },
        { t: `Z PC1 se jde na router přihlásit přes SSH jako <b>${p.u}</b> s heslem <b>${p.h}</b>. Telnet nejde.`, ok: c => chyba(chybi(c, ['PC1']), () => sprava(c)) },
      ], ping: [['PC2', 'Server1', true, 'z patra přes oba switche a router']],
      res: { volno: 1, dev: {
        R1: ['2911', 160, 45, ['hostname R1', 'interface g0/0', 'no shutdown', 'interface g0/0.10', 'encapsulation dot1Q 10', `ip address ${N}.10.1 ${M24}`, 'interface g0/0.20', 'encapsulation dot1Q 20', `ip address ${N}.20.1 ${M24}`, 'interface g0/1', `ip address ${N}.99.1 ${M24}`, 'no shutdown', 'ip domain-name skola.cz', 'crypto key generate rsa', '1024', `username ${p.u} secret ${p.h}`, 'line vty 0 4', 'transport input ssh', 'login local']],
        ...Object.fromEntries(['SW1', 'SW2'].map((k, i) => [k, ['2960-24TT', 160 + 280 * i, 170, ['vlan 10', 'vlan 20', ...pristup('fa0/1', 10), ...pristup('fa0/2', 20), ...naTrunk('range fa0/23 - 24'), ...(i ? [] : naTrunk('g0/1'))]]])),
        ...Object.fromEntries(PCS.map((k, i) => [k, ['PC-PT', [80, 360, 230, 510][i], 305, { ip: `${N}.${i < 2 ? 10 : 20}.${11 + i % 2}`, mask: M24, gw: `${N}.${i < 2 ? 10 : 20}.1` }]])),
        Server1: ['Server-PT', 440, 45, { ip: N + '.99.10', mask: M24, gw: N + '.99.1' }] },
        link: [['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'Server1', F0], ['SW1', FA(23), 'SW2', FA(23)], ['SW1', FA(24), 'SW2', FA(24)], ['PC1', F0, 'SW1', FA(1)], ['PC3', F0, 'SW1', FA(2)], ['PC2', F0, 'SW2', FA(1)], ['PC4', F0, 'SW2', FA(2)]] } };
  } },
];

// ── Podsítě: příklad s náhodnými čísly ──
function podsit(rnd = Math.random) {
  const r = n => Math.floor(rnd() * n), bit = 1 + r(3), n = 2 ** bit, krok = 256 / n, k = r(n), s = '192.168.' + (1 + r(200)) + '.';
  return { sit: s + '0', n, k: k + 1, bit, krok, res: { maska: '255.255.255.' + (256 - krok), sit: s + k * krok, prvni: s + (k * krok + 1), posledni: s + (k * krok + krok - 2), broadcast: s + (k * krok + krok - 1) } };
}

// ── Česky, co je na příkazu špatně ── (Cisco řekne jen „Invalid input“)
const KDE = {
  priv: ['v režimu <b>#</b>', 'enable', ['configure', 'copy', 'write', 'reload', 'show', 'erase', 'clear']],
  config: ['v nastavování <b>(config)#</b>', 'configure terminal', ['hostname', 'vlan', 'interface', 'router', 'line', 'username', 'spanning-tree', 'crypto', 'banner', 'service', 'access-list']],
  if: ['na portu <b>(config-if)#</b>', 'interface fa0/1', ['switchport', 'shutdown', 'channel-group', 'description', 'encapsulation']],
  vlan: ['ve VLAN <b>(config-vlan)#</b>', 'vlan 10', ['name']],
  router: ['v protokolu <b>(config-router)#</b>', 'router ospf 1', ['network', 'version', 'router-id', 'auto-summary']],
  line: ['na lince <b>(config-line)#</b>', 'line console 0', ['password', 'login', 'transport', 'exec-timeout']],
};
const DRUHA = { switchport: ['mode', 'access', 'trunk', 'port-security'], ip: ['address', 'route', 'domain-name', 'default-gateway', 'ssh', 'dhcp', 'nat', 'access-group', 'access-list'], show: ['running-config', 'startup-config', 'vlan', 'ip', 'interfaces', 'spanning-tree', 'etherchannel', 'port-security', 'mac-address-table', 'arp', 'cdp', 'version'], router: ['ospf', 'rip', 'eigrp'], line: ['console', 'vty'], 'spanning-tree': ['vlan', 'mode', 'portfast', 'bpduguard'], enable: ['secret', 'password'], transport: ['input'], copy: ['running-config', 'startup-config'], configure: ['terminal'], 'channel-group': [] };
const TRETI = { 'switchport mode': ['access', 'trunk', 'dynamic'], 'switchport access': ['vlan'], 'switchport trunk': ['allowed', 'native'], 'switchport port-security': ['maximum', 'violation', 'mac-address'], 'show ip': ['interface', 'route', 'protocols', 'ospf', 'ssh', 'nat', 'arp'] };
function dal(a, b) {   // počet překlepů; prohozená dvě písmena jsou jeden
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slovo = (w, list) => list.find(k => k === w) || (w.length > 1 && list.filter(k => k.startsWith(w)).length === 1 ? list.find(k => k.startsWith(w)) : null);
const preklep = (w, list) => { const x = list.map(k => [dal(w, k), k]).sort((a, b) => a[0] - b[0])[0]; return x && x[0] <= (w.length > 5 ? 2 : 1) && w.length > 2 ? x[1] : null; };
function poradCesky(mode, line, out) {
  if (/^Bad mask/m.test(out)) return 'Tohle je adresa sítě nebo broadcast, zařízení ji mít nemůže.';
  if (!/^%|\n%/.test(out) || /%(LINK|LINEPROTO|SYS)|Creating vlan|Generating/.test(out)) return '';
  let w = line.trim().toLowerCase().split(/\s+/);
  if (w[0] === 'no' || w[0] === 'do') w = w.slice(1);
  if (!w.length) return '';
  if (/must be in increments/.test(out)) return 'Priorita musí být násobek 4096, třeba 4096 nebo 24576.';
  if (/overlaps/.test(out)) return 'Tuhle síť už má router na jiném rozhraní. Každé rozhraní musí být v jiné síti.';
  if (/define a domain-name/.test(out)) return 'Nejdřív nastav doménu: ip domain-name …';
  if (/define a hostname/.test(out)) return 'Nejdřív switch pojmenuj: hostname …';
  if (/Bad secrets|Bad passwords|Login invalid/.test(out)) return 'Heslo nesedí. Pozor na velká a malá písmena.';
  const vse = [...Object.values(KDE).flatMap(k => k[2]), 'ip', 'enable', 'ping', 'exit', 'end'], a = slovo(w[0], [...new Set(vse)]);
  if (!a && vse.some(k => k.startsWith(w[0]))) return `Zkratka „${esc(w[0])}“ tu nestačí nebo se sem nehodí. Napiš příkaz celý.`;
  if (!a) { const p = preklep(w[0], vse); return p ? `Překlep: místo „${esc(w[0])}“ patří <b>${p}</b>.` : `Příkaz „${esc(w[0])}“ neexistuje. Otazník <b>?</b> vypíše, co tu jde napsat.`; }
  if (/Incomplete/.test(out)) return 'Příkaz není celý, na konci ještě něco chybí.';
  const kde = a === 'ip' ? (slovo(w[1] || '', ['address', 'nat', 'access-group']) ? 'if' : 'config') : a === 'enable' && w[1] ? 'config' : a === 'spanning-tree' && slovo(w[1] || '', ['portfast', 'bpduguard']) ? 'if' : Object.keys(KDE).find(k => KDE[k][2].includes(a));
  if (kde && kde !== mode) {
    if (a === 'show') return mode === 'user' ? '' : 'V nastavování piš před show ještě <b>do</b>, třeba do show vlan.';
    const chain = kde === 'priv' ? (mode === 'user' ? 'Napiš nejdřív enable.' : 'Vrať se příkazem end.') : mode === 'user' ? 'Napiš nejdřív enable a configure terminal.' : mode === 'priv' ? 'Napiš nejdřív configure terminal.' : `Dostaneš se tam třeba přes ${KDE[kde][1]}.`;
    if (mode === 'user' || mode === 'priv' || !['config', 'priv'].includes(kde) || kde === 'priv') return `Příkaz <b>${a}</b> se píše ${KDE[kde][0]}. ${chain}`;
  }
  if (/^switchport trunk enc/.test(w.join(' '))) return 'Switch 2960 umí jen 802.1Q, takže se encapsulation nezadává. Stačí switchport mode trunk.';
  const L2 = DRUHA[a];
  if (L2 && w[1]) {
    const b = slovo(w[1], L2);
    if (!b) { const p = preklep(w[1], L2); if (p) return `Překlep: místo „${esc(w[1])}“ patří <b>${p}</b>.`; if (L2.length) return `Za ${a} nemůže být „${esc(w[1])}“.`; }
    const L3 = TRETI[a + ' ' + b];
    if (L3 && w[2] && !slovo(w[2], L3)) { const p = preklep(w[2], L3); return p ? `Překlep: místo „${esc(w[2])}“ patří <b>${p}</b>.` : `Za ${a} ${b} nemůže být „${esc(w[2])}“.`; }
    if (a === 'ip' && (b === 'address' || b === 'route')) {
      const cis = w.slice(2).filter(x => /^\d/.test(x) && x.includes('.')), spatna = cis.find(x => !IP.valid(x));
      if (spatna) return `Adresa ${esc(spatna)} není platná. Má mít čtyři čísla od 0 do 255.`;
      if (cis.length < 2) return 'Za adresu patří ještě maska, třeba 255.255.255.0.';
      return IP.maskValid(cis[1]) ? '' : `Maska ${esc(cis[1])} není platná.`;
    }
  }
  if (a === 'interface') return 'Takové rozhraní tu není. Názvy portů jsou vidět na obrázku u kabelů.';
  if (a === 'encapsulation') return 'Tady patří encapsulation dot1Q a číslo VLAN.';
  return `Začátek <b>${a}</b> je dobře, chyba je až za ním.`;
}

const api = { ULOHY, TYPY, pridej, odeber, spoj, sestav, nastav, ping, adresa, podsit, poradCesky };
if (node) module.exports = api; else root.SITE = api;
})(typeof self !== 'undefined' ? self : this);
