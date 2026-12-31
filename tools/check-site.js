// Projde všechny úlohy v cviceni/site-ulohy.js: po řešení musí každý krok projít, bez něj ne, a pingy musí dopadnout podle zadání.
//   node tools/check-site.js
const S = require('../cviceni/site-ulohy.js'), CLI = require('../cviceni/frametracer/cli.js');
let n = 0, bad = 0;
const no = (w, m) => { bad++; console.log('CHYBA', w, '→', m); };
for (const u of S.ULOHY) for (const p of u.P || []) {
  const z = u.make(p), c = S.sestav(z), w = `${u.id} ${u.P.indexOf(p) + 1}`;
  if (z.volno) {   // od nuly: prázdná plocha neprojde nikde, řešení všude
    z.kroky.forEach((k, i) => { n += 2; if (!k.ok(c)) no(`${w} požadavek ${i + 1}`, 'projde na prázdné ploše'); });
    const r = S.sestav(z.res); z.kroky.forEach((k, i) => { const e = k.ok(r); if (e) no(`${w} požadavek ${i + 1}`, 'řešení neprojde: ' + e); });
    for (const [d, [, , , s]] of Object.entries(z.res.dev)) if (Array.isArray(s)) { const q = S.sestav({ ...z.res, dev: Object.fromEntries(Object.entries(z.res.dev).map(([k, v]) => [k, k === d ? v.slice(0, 3) : v])) }); for (const [cmd, out] of S.nastav(q, d, s)) if (/^%(?!LINK|LINEPROTO| Generating| Access VLAN)|\n% /.test(out)) no(`${w} ${d}`, `${cmd}: ${out}`); }
    continue;
  }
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
// Od nuly: jiná funkční zapojení projdou, pokažená ne. [popis, úloha, změna sítě, čísla požadavků, které mají neprojít]
const N1 = '192.168.50', N2 = '192.168.20', bezKabelu = (c, a, b) => { const i = c.p.links.findIndex(l => l.a.dev === c.d[a].id && l.b.dev === c.d[b].id); c.p.links.splice(i, 1); c.sim.touch(); };
for (const [jm, id, f, ma] of [
  ['všichni v jedné VLAN', 'nuly', c => S.nastav(c, 'Switch0', ['interface range fa0/1 - 4', 'switchport access vlan 10']), '2:0 3:1 4:1'],
  ['trunk není', 'nuly', c => S.nastav(c, 'Switch0', ['interface g0/1', 'switchport mode access']), '2:0 4:1'],
  ['dvakrát stejná adresa', 'nuly', c => S.nastav(c, 'PC1', { ip: N1 + '.2', mask: '255.255.255.192', gw: N1 + '.1' }), '1:1'],
  ['adresa mimo rozsah', 'nuly', c => S.nastav(c, 'PC1', { ip: '10.0.0.2', gw: '' }), '1:1 2:1'],
  ['VLAN mají jiná čísla', 'nuly', c => { S.nastav(c, 'Switch0', ['vlan 77', 'interface range fa0/1 - 2', 'switchport access vlan 77']); S.nastav(c, 'Router0', ['interface g0/0.10', 'encapsulation dot1Q 77']); }, '1:0 2:0 3:0 4:0'],
  ['OSPF místo statických cest', 'nuly2', c => { for (const [k, x] of [['Router0', `${N2}.128 255.255.255.192 ${N2}.194`], ['Router1', `${N2}.0 255.255.255.128 ${N2}.193`]]) S.nastav(c, k, ['no ip route ' + x, 'router ospf 1', `network ${N2}.0 0.0.0.255 area 0`]); }, '1:0 2:0 3:0 4:0'],
  ['chybí cesta zpátky', 'nuly2', c => S.nastav(c, 'Router1', [`no ip route ${N2}.0 255.255.255.128 ${N2}.193`]), '3:0 4:1'],
  ['malá maska', 'nuly2', c => { for (const k of ['PC0', 'PC1']) S.nastav(c, k, { ip: `${N2}.${+k[2] + 1}0`, mask: '255.255.255.192', gw: N2 + '.1' }); }, '2:1'],
  ['EtherChannel místo STP', 'nuly3', c => { for (const k of ['Switch0', 'Switch1']) S.nastav(c, k, ['interface range fa0/23 - 24', 'channel-group 1 mode active', 'interface port-channel 1', 'switchport mode trunk']); }, '3:0 4:0 5:0'],
  ['jeden kabel mezi switchi', 'nuly3', c => bezKabelu(c, 'Switch0', 'Switch1'), '4:0 5:1'],
  ['druhý kabel nenese VLAN', 'nuly3', c => S.nastav(c, 'Switch0', ['interface fa0/24', 'switchport trunk allowed vlan 10']), '4:0 5:1'],
  ['jde i telnet', 'nuly3', c => S.nastav(c, 'Router0', ['line vty 0 4', 'transport input all']), '5:0 6:1'],
  ['jiné heslo', 'nuly3', c => S.nastav(c, 'Router0', ['no username admin', 'username admin secret Jine1234']), '6:1'],
]) {
  const u = S.ULOHY.find(x => x.id === id), z = u.make(u.P[0]), c = S.sestav(z.res); f(c);
  for (const x of ma.split(' ')) { n++; const [i, spatne] = x.split(':').map(Number), e = z.kroky[i - 1].ok(c); if (!!e !== !!spatne) no(`${id}, ${jm}, požadavek ${i}`, e || 'projde, ale nemá'); }
}
// Uložení: po zabalení a rozbalení musí být síť stejná, i po vyřešení
{
  const U = require('../cviceni/frametracer/ulozeni.js'), bez = p => JSON.stringify({ d: p.devices.map(({ id, ...d }) => Object.fromEntries(Object.entries(d).sort())), l: p.links.map(l => [l.a.port, l.b.port, l.cable]) });
  let velikost = 0;
  for (const u of S.ULOHY) if (u.P) {
    n++; const z = u.make(u.P[0]), c = S.sestav(z.volno ? z.res : z);
    c.p.devices.forEach((d, i) => { delete d.nast; U.cislo(d, c.p.devices.slice(0, i)); });
    if (!z.volno) for (const k of z.kroky) for (const [d, s] of k.sol) S.nastav(c, d, s);
    const t = JSON.stringify(U.zabal(c.p)); velikost += t.length;
    if (bez(U.rozbal(JSON.parse(t))) !== bez(c.p)) no(u.id, 'po uložení a načtení se síť liší');
  }
  if (velikost > 60000) no('uložení', velikost + ' znaků je moc'); else console.log('Všechna vyřešená zadání se uloží do', velikost, 'znaků.');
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
