// Projde všechny úlohy v cviceni/site-ulohy.js: po řešení musí každý krok projít, bez něj ne, a pingy musí dopadnout podle zadání.
//   node tools/check-site.js
const S = require('../cviceni/site-ulohy.js'), CLI = require('../cviceni/frametracer/cli.js');
let n = 0, bad = 0;
const no = (w, m) => { bad++; console.log('CHYBA', w, '→', m); };
for (const u of S.ULOHY) for (const p of u.P || []) {
  const z = u.make(p), c = S.sestav(z), w = `${u.id} ${u.P.indexOf(p) + 1}`;
  z.kroky.forEach((k, i) => { n++; if (!k.ok(c)) no(`${w} krok ${i + 1}`, 'projde bez práce'); });
  if (z.ping.filter(x => x[2]).every(([a, b]) => S.ping(c, a, b).ok) && !['zaklad', 'stp', 'etherchannel', 'zabezpeceni', 'vlan'].includes(u.id)) no(w, 'ping funguje už na začátku');
  z.kroky.forEach((k, i) => {
    for (const [d, s] of k.sol) for (const [cmd, out] of S.nastav(c, d, s)) if (/^%(?!LINK|LINEPROTO| Generating| Access VLAN)|\n% /.test(out)) no(`${w} krok ${i + 1}`, `${cmd}: ${out}`);
    const e = k.ok(c); if (e) no(`${w} krok ${i + 1}`, 'řešení neprojde: ' + e);
  });
  z.kroky.forEach((k, i) => { const e = k.ok(c); if (e) no(`${w} krok ${i + 1}`, 'na konci neprojde: ' + e); });
  for (const [a, b, ma] of z.ping) { n++; const r = S.ping(c, a, b); if (r.ok !== ma) no(`${w} ping ${a} → ${b}`, r.reason || 'projde, ale nemá'); }
}
// OSPF úloha musí jít splnit i přes RIP a různé oblasti nesmí projít
for (const [jm, f, ma] of [['RIP', () => ['router rip', 'version 2', 'no auto-summary', 'network 192.168.1.0', 'network 192.168.2.0', 'network 10.0.0.0'], true], ['různé oblasti', k => ['router ospf 1', `network 0.0.0.0 255.255.255.255 area ${k === 'R2' ? 1 : 0}`], false]]) {
  const u = S.ULOHY.find(x => x.id === 'dynamicke'), z = u.make(u.P[0]), c = S.sestav(z); n++;
  for (const k of ['R1', 'R2', 'R3']) S.nastav(c, k, f(k));
  if (S.ping(c, 'PC1', 'PC2').ok !== ma) no('dynamicke ' + jm, 'ping dopadl jinak');
}
// České vysvětlení chyb: [režim, příkaz, co v něm má být]
const RADY = [['priv', 'vlan 10', 'configure terminal'], ['user', 'conf t', 'enable'], ['config', 'swichport mode access', 'switchport'], ['if', 'switchport mode acess', 'access'], ['if', 'switchport trunk encapsulation dot1q', '2960'], ['if', 'ip address 192.168.1.1', 'maska'], ['if', 'ip address 192.168.1.300 255.255.255.0', '300'], ['if', 'ip address 192.168.1.0 255.255.255.0', 'broadcast'], ['config', 'interfase fa0/1', 'interface'], ['config', 'interface fa0/99', 'rozhraní'], ['config', 'show vlan', 'do'], ['config', 'blabla', 'neexistuje'], ['config', 'switchport mode access', 'na portu'], ['config', 'spanning-tree vlan 1 priority 5', '4096'], ['if', 'hostname', 'není celý'], ['config', 'crypto key generate rsa', 'doménu']];
for (const [m, l, ma] of RADY) {
  n++; const u = S.ULOHY.find(x => x.id === 'vlan'), c = S.sestav(u.make(u.P[0])), s = CLI.newIosSession(c.d.SW1, c.sim);
  for (const x of { user: [], priv: ['en'], config: ['en', 'conf t'], if: ['en', 'conf t', 'int fa0/1'] }[m]) CLI.exec(s, x);
  if (/address 192.168.1.0/.test(l)) CLI.exec(s, 'int vlan 1');
  const mode = s.mode, out = CLI.exec(s, l).out, r = S.poradCesky(mode, l, out);
  if (!r.includes(ma)) no(`rada (${m}) ${l}`, `„${r}“ z výstupu „${out}“`);
}
for (let i = 0; i < 500; i++) { const { res: r, n: k, krok } = S.podsit(); const o = x => +x.split('.')[3]; if (o(r.sit) % krok || o(r.broadcast) > 255 || o(r.posledni) !== o(r.broadcast) - 1 || k * krok !== 256) no('podsítě', JSON.stringify(r)); }
console.log(`Zkontrolováno ${n} věcí, chyb ${bad}.`);
process.exitCode = bad ? 1 : 0;
