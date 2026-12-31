/*
 * ulozeni.js – StudyBoard: úsporné uložení sítě. Ukládá se jen to, co se liší od nového zařízení stejného modelu,
 * takže se do limitu StudyBoardu (100 000 znaků) vejdou rozdělané sítě ze všech zadání.
 */
(function (root) {
  'use strict';
  const NM = (typeof module !== 'undefined' && module.exports) ? require('./netmodel.js') : root.NetModel;
  const js = JSON.stringify, hex = (n, k) => n.toString(16).padStart(k, '0').toUpperCase();
  const mac = (c, i) => '0001.43' + hex(c & 255, 2) + '.' + hex(i, 4);
  /** Zařízení dostane číslo a podle něj MAC adresy portů: po načtení jsou stejné, i když se neukládají */
  function cislo(d, vsechna) {
    d.c = Math.max(0, ...vsechna.map(x => x.c || 0)) + 1;
    d.ports.forEach((q, i) => { q.mac = mac(d.c, i); });
    return d;
  }
  function nove(model, c) {
    if (!NM.CATALOG[model]) return null;
    const d = NM.createDevice(model, 0, 0, new Set());
    d.ports.forEach((q, i) => { q.mac = mac(c, i); });
    return d;
  }
  const rozdil = (o, z) => { const r = {}; for (const k in o) if (js(o[k]) !== js(z[k])) r[k] = o[k]; return r; };
  function zabal(p) {
    const cis = new Map(p.devices.map((d, i) => [d.id, i]));
    return {
      n: p.name, t: p.notes,
      l: p.links.filter(l => cis.has(l.a.dev) && cis.has(l.b.dev)).map(l => [cis.get(l.a.dev), l.a.port, cis.get(l.b.dev), l.b.port, l.cable]),
      d: p.devices.map(d => {
        const z = nove(d.model, d.c); if (!z || z.kind !== d.kind) return { cele: d };
        const { id, ports, cfg, startup, ...zbytek } = d, r = { m: d.model, z: rozdil(zbytek, z) };
        if (cfg) { const x = rozdil(cfg, z.cfg || {}); if (Object.keys(x).length) r.g = x; }
        if (startup) r.s = js(startup) === js(NM.generateConfig(d)) ? 1 : startup;
        if (js(ports.map(q => q.name)) !== js(z.ports.map(q => q.name))) r.o = ports.map(q => q.name);
        for (const q of ports) { const x = rozdil(q, z.ports.find(y => y.name === q.name) || NM.newPort(q.name)); if (Object.keys(x).length) (r.p ||= {})[q.name] = x; }
        return r;
      }),
    };
  }
  function rozbal(u) {
    const devices = u.d.map(r => {
      if (r.cele) return r.cele;
      const d = nove(r.m, r.z.c), byl = d.ports;
      Object.assign(d, r.z); if (r.g) Object.assign(d.cfg, r.g);
      if (r.o) d.ports = r.o.map(n => byl.find(q => q.name === n) || NM.newPort(n));
      for (const q of d.ports) Object.assign(q, (r.p || {})[q.name]);
      if (r.s) d.startup = r.s === 1 ? NM.generateConfig(d) : r.s;
      return d;
    });
    return { version: 1, name: u.n, devices, notes: u.t || [], instructions: null, description: '', source: { kind: 'new' },
      links: u.l.map(([a, pa, b, pb, cable]) => ({ id: NM.uid('lnk'), a: { dev: devices[a].id, port: pa }, b: { dev: devices[b].id, port: pb }, cable })) };
  }
  const api = { cislo, zabal, rozbal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Ulozeni = api;
})(this);
