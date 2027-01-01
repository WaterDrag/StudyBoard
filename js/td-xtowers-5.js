// ═══ td-xtowers-5.js — poslední dvě věže podle BTD6 (data v _dev/td/part10-nove-veze-6.js):
// Mořská víla (Mermonkey) a Krotitel šelem (Beast Handler). Jen DM.* a simRnd() (co-op počítá u všech stejně).

/* ── Pomůcky ───────────────────────────────────────────────────── */
function nearD(t, path, x, y) {   // nejbližší místo cesty k věži (pro zlákané slizáky)
  const k = Math.round(x) + ',' + Math.round(y); if (t.ndKey !== k) { t.ndKey = k; t.nd = {}; }
  if (t.nd[path] == null) { let bd = 0, bs = 1e9; const q = G.paths[path]; for (let d = 0; d < q.len; d += 8) { const p = posAt(q, d), s = DM.hypot(p.x - x, p.y - y); if (s < bs) { bs = s; bd = d; } } t.nd[path] = bd; }
  return t.nd[path];
}
function waterNear(x, y, r) {   // nejbližší voda do r px, nebo null
  let b = null, bs = r;
  for (let a = 0; a < 24; a++) for (let d = 0; d < bs; d += 10) { const px = x + DM.cos(a * 0.2618) * d, py = y + DM.sin(a * 0.2618) * d; if (inWater(px, py, 16)) { bs = d; b = { x: px, y: py }; break; } }
  return b;
}
function x5Block(t, p) {   // vodní šelmy potřebují vodu
  return t.type === 'krotitel_selem' && p === 0 && !t.up[0] && !waterNear(t.x, t.y, 170) ? 'Potřebuje vodu do 170 px' : null;
}
function x5Tide(x, y) { return G.towers.some(t => t.fx.tide_land && DM.hypot(t.x - x, t.y - y) <= t.st.range); }
function x5Auras() {
  const net = G.towers.filter(t => t.fx.echo_net).length;
  for (const t of G.towers) {
    if (t.type === 'morska_vila') { if (inWater(t.x, t.y, 10)) t.aura.rng += 0.3; if (t.fx.echo_net) t.aura.rng += 0.08 * Math.min(5, net - 1); }
  }
  const choir = G.towers.filter(t => t.fx.choir_speed_pct);
  if (choir.length) for (const o of [...G.towers, ...allHeroes()]) {
    if (!o || !o.aura || !(o.hero || TDEF[o.type]?.cat === 'magic')) continue;
    const c = choir.find(t => t !== o && DM.hypot(t.x - o.x, t.y - o.y) <= t.st.range); if (!c) continue;
    o.aura.spd += c.fx.choir_speed_pct / 100; o.aura.dmg += c.fx.choir_damage || 0; o.aura.rng += (c.fx.choir_range_pct || 0) / 100;
  }
}

/* ── Spojování šelem ───────────────────────────────────────────── */
const mainBeast = t => [0, 1, 2].reduce((m, p) => (t.up[p] > t.up[m] ? p : m), 0);
const beastLead = t => { const o = t.mergeTo && G.towers.find(x => x.id === t.mergeTo); return o && o.up[mainBeast(t)] >= 1 && !o.mergeTo ? o : null; };
function mergeBeast(t, o) {   // o = null zruší spojení; jinak vrací důvod, proč to nejde
  if (t.type !== 'krotitel_selem') return 'Šelmy má jen krotitel';
  if (!o) { t.mergeTo = null; return null; }
  const p = mainBeast(t);
  if (!t.up[p]) return 'Tenhle krotitel ještě žádnou šelmu nemá';
  if (o === t || o.type !== 'krotitel_selem') return 'Vyber jiného krotitele';
  if (o.owner !== t.owner) return 'Spojit jdou jen vlastní šelmy';
  if (o.up[p] < t.up[p] || mainBeast(o) !== p) return 'Druhý krotitel musí mít stejný druh šelmy, aspoň tak silný';
  if (o.mergeTo) return 'Jeho šelma už je spojená s jinou';
  for (const x of G.towers) if (x.mergeTo === t.id) x.mergeTo = o.id;
  t.mergeTo = o.id; t.beasts = null;
  return null;
}
function beastPower(t) {   // násobek síly podle přidaných šelem
  let m = 1; const p = mainBeast(t);
  for (const o of G.towers) if (o.mergeTo === t.id) m += [0, 0.12, 0.25, 0.5, 0.9, 1.2][o.up[p]] || 0;
  return Math.min(4, m);
}

/* ── Šelmy ─────────────────────────────────────────────────────── */
function beastGo(b, x, y, spd, dt) {
  const dx = x - b.x, dy = y - b.y, d = DM.hypot(dx, dy), s = Math.min(d, spd * dt);
  if (d > 1) { b.x += dx / d * s; b.y += dy / d * s; b.ang = DM.atan2(dy, dx); }
  return d - s;
}
function seaBeast(t, b, dt, M) {
  const fx = t.fx, home = b.home || (b.home = waterNear(t.x, t.y, 170) || { x: t.x, y: t.y }); b.cd -= dt * speedMul(t);
  const ok = e => e && !e.dead && !e.held && G.enemies.includes(e);
  if (b.tgt && !ok(b.tgt)) { b.tgt = null; b.latch = 0; }
  if (b.latch > G.time && b.tgt) {   // zakousnutý: trhá a táhne zpátky
    const e = b.tgt; b.x = e.x; b.y = e.y; b.ang = e.ang + Math.PI; b.acc += dt;
    if (!slowImmune(e)) e.d = Math.max(0, e.d - (isBoss(e) ? (fx.sea >= 4 ? 1 : 0.6) * e.def.speed * e.spdMul : e.def.speed * e.spdMul + 28) * dt);
    if (b.acc >= 0.5) { b.acc = 0; hitEnemy(e, (fx.sea_damage + (t.aura?.dmg || 0)) * M, 'normal', hitOpts(t)); }
    return;
  }
  if (b.latch && b.latch <= G.time) { b.latch = 0; b.tgt = null; b.cd = 1.2; }
  if (!b.tgt && b.cd <= 0) b.tgt = pickTarget({ x: home.x, y: home.y, st: t.st, aura: t.aura, target: fx.sea >= 3 ? 'strong' : t.target }, 185);
  if (!b.tgt) { beastGo(b, home.x + DM.cos(G.time) * 14, home.y + DM.sin(G.time) * 9, 60, dt); return; }
  if (DM.hypot(b.tgt.x - home.x, b.tgt.y - home.y) > 230) { b.tgt = null; return; }
  if (beastGo(b, b.tgt.x, b.tgt.y, 330, dt) < 12) {
    if (fx.sea_latch) { b.latch = G.time + fx.sea_latch; b.acc = 0.5; return; }
    hitEnemy(b.tgt, (fx.sea_damage + (t.aura?.dmg || 0)) * M, 'sharp', hitOpts(t)); b.tgt = null; b.cd = fx.sea_interval;
  }
}
function landBeast(t, b, dt, M) {
  const fx = t.fx; b.cd -= dt * speedMul(t);
  const e = pickTarget({ x: t.x, y: t.y, st: t.st, aura: t.aura, target: t.target }, 150 + fx.land * 12);
  if (!e) { beastGo(b, t.x + 24, t.y + 18, 70, dt); return; }
  const d = beastGo(b, e.x, e.y, 120 + fx.land * 14, dt);
  if (d < 16 + e.def.r && b.cd <= 0) {
    b.cd = fx.land_interval; b.bite = G.time; let n = 0;
    for (const x of enemiesNear(b.x, b.y, fx.land_radius)) { if (x.d < 0 || !visibleTo(x, t)) continue; if (n++ >= fx.land_pierce * M) break; hitEnemy(x, (fx.land_damage + (t.aura?.dmg || 0)) * M, fx.land >= 2 ? 'normal' : 'sharp', hitOpts(t, { aoe: true })); }
  }
}
function airBeast(t, b, dt, M) {
  const fx = t.fx; b.cd -= dt * speedMul(t);
  const can = e => !e.dead && !e.held && e.d > 30 && visibleTo(e, t) && (e.airN || 0) < 4 && (isBoss(e) ? fx.air_boss_hp && e.maxHp <= fx.air_boss_hp && !slowImmune(e) : canKnock(e));
  if (b.carry) {
    const v = Math.max(140, fx.air_back / 1.6); b.left -= v * dt; let c = null;
    for (const e of b.carry) if (!e.dead && !e.held) { e.d = Math.max(0, e.d - v * dt); stun(e, 0.1); c = c || e; }
    if (c) { b.x = c.x; b.y = c.y - 8; b.ang = c.ang + Math.PI; }
    if (b.left <= 0 || !c) { for (const e of b.carry) if (!e.dead) hitEnemy(e, fx.air_damage * M, 'normal', hitOpts(t, { aoe: true })); b.carry = null; b.cd = fx.air_every; }
    return;
  }
  if (b.cd > 0) { beastGo(b, t.x + DM.cos(G.time * 1.4) * 42, t.y + DM.sin(G.time * 1.4) * 42, 130, dt); return; }
  let e = null, best = -1;
  for (const x of enemiesNear(t.x, t.y, 200 + fx.air * 15)) if (can(x)) { const s = progressOf(x) + (isBoss(x) ? 2 : 0); if (s > best) { best = s; e = x; } }
  if (!e) { beastGo(b, t.x + DM.cos(G.time * 1.4) * 42, t.y + DM.sin(G.time * 1.4) * 42, 130, dt); return; }
  if (beastGo(b, e.x, e.y, 360, dt) < 14) {
    const L = enemiesNear(e.x, e.y, 55).filter(can).sort((p, q) => (q === e) - (p === e) || progressOf(q) - progressOf(p) || p.id - q.id).slice(0, Math.round(fx.air_grab * M));
    for (const x of L) x.airN = (x.airN || 0) + 1;
    b.carry = L; b.left = fx.air_back;
  }
}

/* ── Útoky ─────────────────────────────────────────────────────── */
function iceBall(t, big) {
  const e = pickTarget(t, 2000) || null; if (!e) return;
  shoot({ x: t.x, y: t.y, ang: DM.atan2(e.y - t.y, e.x - t.x) + (simRnd() - 0.5) * 0.5, spd: 480, dist: DM.hypot(e.x - t.x, e.y - t.y) + 4, lob: true, r: 9, kind: 'iceBall', src: t,
    onBurst: p => explode(p.x, p.y, big ? 60 : 46, big ? 40 : 10, 'normal', 25, t, { kind: 'frost', each: x => { if (!isBoss(x)) freeze(x, 0.8, t); } }) });
}
Object.assign(XT, {
  morska_vila(t, dt, every) {
    const fx = t.fx, range = effRange(t);
    if (fx.tent_damage) every('tent', 0.55 / speedMul(t), () => {
      const L = enemiesNear(t.x, t.y, fx.tent_range * (1 + (t.aura?.rng || 0))).filter(e => e.d > 0 && visibleTo(e, t)).sort((a, b) => progressOf(b) - progressOf(a) || a.id - b.id).slice(0, fx.tent_count);
      t.tents = L.map(e => ({ x: e.x, y: e.y })); t.tentAt = G.time;
      for (const e of L) { if (fx.ink_pct) { slow(e, isBoss(e) ? fx.ink_boss_pct : fx.ink_pct, G.time + 2.5); e.inkUntil = G.time + 2.5; } hitEnemy(e, fx.tent_damage + (t.aura?.dmg || 0), 'normal', hitOpts(t, { aoe: true })); }
    });
    if (fx.trance_count) {
      every('trance', fx.trance_every, () => { t.tranceL = enemiesNear(t.x, t.y, range).filter(e => e.d > 0 && !e.held && (e.tranceN || 0) < 4).sort((a, b) => progressOf(b) - progressOf(a) || a.id - b.id).slice(0, fx.trance_count); t.tranceUntil = G.time + fx.trance; for (const e of t.tranceL) { e.revealed = true; e.tranceN = (e.tranceN || 0) + 1; if (isBoss(e) && fx.trance_boss_stun) stun(e, fx.trance_boss_stun); } });
      if (t.tranceUntil > G.time) {
        for (const e of t.tranceL) {
          if (e.dead || e.held) continue;
          if (isBoss(e)) { if (fx.trance_boss_slow_pct) slow(e, fx.trance_boss_slow_pct, G.time + 0.2); continue; }
          if (!canKnock(e)) continue;
          const to = nearD(t, e.path, t.x, t.y); stun(e, 0.1); if (e.d > to) e.d = Math.max(to, e.d - 90 * dt);
        }
        if (fx.trance_dps) every('tranceHit', 0.5, () => { for (const e of t.tranceL) if (!e.dead && !e.held) hitEnemy(e, fx.trance_dps * 0.5, 'normal', hitOpts(t, { aoe: true })); });
      }
    }
    if (t.jetUntil > G.time) every('jet', t.up[1] >= 5 ? 0.09 : 0.14, () => iceBall(t, t.up[1] >= 5));
    if (t.floodUntil > G.time) every('flood', 0.5, () => { for (const e of [...G.enemies]) if (!e.dead && !e.held && e.d > 0) hitEnemy(e, 25, 'normal', { src: t, aoe: true }); });
    if (!cool(t, dt, t.st.interval)) return;
    const e = pickTarget(t, range); if (!e) { t.cd = 0; return; }
    aimAt(t, e);
    const dmg = effDamage(t);
    fireProj(t, e, { spd: 500, dmg, r: fx.riptide ? 12 : 8, kind: t.up[1] >= 5 ? 'tridentKing' : fx.riptide ? 'tridentIce' : 'trident', homing: !!fx.homing, dist: fx.riptide ? range * 2 : range * 1.4, onHit: (p, x) => {
      if (fx.riptide) p.dmg = dmg * (1 + Math.min(1, p.trav / 260));
      explode(x.x, x.y, fx.splash_radius, fx.splash_damage + (t.aura?.dmg || 0), t.st.type, fx.splash_pierce || 6, t, { kind: 'splat', col: '#5eead4', each: fx.splash_freeze ? z => { if (!isBoss(z)) freeze(z, fx.splash_freeze, t); } : null });
    } });
  },
  krotitel_selem(t, dt) {
    const fx = t.fx, B = t.beasts || (t.beasts = {}), lead = beastLead(t), p0 = mainBeast(t), M = beastPower(t);
    [['sea', seaBeast], ['land', landBeast], ['air', airBeast]].forEach(([k, fn], p) => {
      if (!fx[k] || (lead && p === p0)) { B[k] = null; return; }   // spojená šelma bojuje u druhého krotitele
      fn(t, B[k] || (B[k] = { x: t.x, y: t.y, ang: 0, cd: 0.5, acc: 0 }), dt, p === p0 ? M : 1);
    });
    if (Math.max(...t.up) > 0 || !cool(t, dt, t.st.interval)) return;   // hůl jen bez šelmy
    const e = pickTarget(t, effRange(t)); if (!e) { t.cd = 0; return; }
    aimAt(t, e); t.firedAt = G.time; let n = 0;
    for (const x of enemiesNear(e.x, e.y, 26)) if (visibleTo(x, t) && n++ < effPierce(t)) hitEnemy(x, effDamage(t), t.st.type, hitOpts(t, { aoe: true }));
  },
});
Object.assign(ABILITY, {
  'morska_vila:2'(t, T) { t.jetUntil = G.time + 6; if (T >= 5) t.floodUntil = G.time + 8; },
  'krotitel_selem:2'(t, T) {
    const b = t.beasts?.land || beastLead(t)?.beasts?.land || t, all = T >= 5, R = all ? 2000 : 230, M = beastPower(t);
    addFx({ kind: 'boom', x: b.x, y: b.y, r: all ? 320 : R, dur: 0.6 });
    for (const e of all ? [...G.enemies] : enemiesNear(b.x, b.y, R)) { if (e.dead || e.held || e.d < 0) continue; stun(e, isBoss(e) ? (all ? 1.5 : 1) : all ? 4 : 3); hitEnemy(e, t.fx.stomp_damage * M, 'normal', { src: t, aoe: true }); }
  },
});

/* ── Kreslení: šelmy, chapadla, píseň, potopa ──────────────────── */
const XR5 = (() => {
  const TAU = Math.PI * 2, OUT = '#1c1410';
  const fs = (g, c, w = 1.4) => { g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = OUT; g.lineWidth = w; g.stroke(); } };
  const eye = (g, x, y, c = '#fde047') => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(x + 0.4, y, 0.7, 0, TAU); g.fill(); };
  const begin = (g, x, y, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.lineJoin = 'round'; };
  function fish(g, x, y, a, tier, ts) {
    const c = ['#65a30d', '#65a30d', '#94a3b8', '#64748b', '#18181b', '#334155'][tier], be = tier === 4 ? '#f8fafc' : '#e2e8f0', w = Math.sin(ts / 110) * 4; begin(g, x, y, a, [0, 0.6, 0.72, 1, 1.2, 1.55][tier]);
    g.beginPath(); g.moveTo(-14, 0); g.lineTo(-25, -8 + w); g.lineTo(-21, w * 0.6); g.lineTo(-25, 8 + w); g.closePath(); fs(g, c);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(5, s * 5); g.lineTo(-4, s * 15); g.lineTo(-5, s * 5); g.closePath(); fs(g, c, 1.2); }
    g.beginPath(); g.moveTo(22, 0); g.quadraticCurveTo(10, -9, -4, -6.5); g.quadraticCurveTo(-12, -4, -16, 0); g.quadraticCurveTo(-12, 4, -4, 6.5); g.quadraticCurveTo(10, 9, 22, 0); g.closePath(); fs(g, c, 1.6);
    if (tier === 4) for (const s of [-1, 1]) { g.fillStyle = be; g.beginPath(); g.ellipse(11, s * 4.3, 3.6, 1.7, s * -0.3, 0, TAU); g.fill(); }
    g.beginPath(); g.moveTo(3, 0); g.lineTo(-8, -1.8); g.lineTo(-8, 1.8); g.closePath(); fs(g, tier === 4 ? '#3f3f46' : be, 1);
    if (tier >= 3) { g.fillStyle = '#fff'; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(20 - i * 3, s * (1.4 + i * 1.1)); g.lineTo(18 - i * 3, s * (4.6 + i)); g.lineTo(17 - i * 3, s * (2.2 + i)); g.fill(); } }
    for (const s of [-1, 1]) eye(g, 13, s * 4.2, tier >= 5 ? '#ef4444' : '#fff'); g.restore();
  }
  function dino(g, x, y, a, tier, ts, bite) {
    const c = ['', '#84cc16', '#0d9488', '#ea580c', '#4d7c0f', '#7f1d1d'][tier], st = ['', '#3f6212', '#134e4a', '#7c2d12', '#1a2e05', '#facc15'][tier], st2 = Math.sin(ts / 90) * 4, jaw = bite ? 4 : 1.2; begin(g, x, y, a, [0, 0.55, 0.7, 0.85, 1.25, 1.6][tier]);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(2, 4, 20, 9, 0, 0, TAU); g.fill();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-3 + s * st2, s * 8, 6.5, 3.6, 0, 0, TAU); fs(g, c, 1.3); g.fillStyle = '#fef3c7'; for (const q of [-2, 0, 2]) { g.beginPath(); g.arc(3.5 + s * st2, s * 8 + q, 0.9, 0, TAU); g.fill(); } }
    g.beginPath(); g.moveTo(-6, -6); g.quadraticCurveTo(-20, -3, -33, st2); g.quadraticCurveTo(-20, 4, -6, 6); g.closePath(); fs(g, c);
    g.beginPath(); g.ellipse(-1, 0, 11, 7.5, 0, 0, TAU); fs(g, c, 1.6);
    g.fillStyle = st; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(5 - i * 6, -3.6 + i * 0.4); g.lineTo(2 - i * 6, 0); g.lineTo(5 - i * 6, 3.6 - i * 0.4); g.lineTo(3.4 - i * 6, 0); g.fill(); }
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(8, 0); g.lineTo(13, s * 5.6); g.lineTo(26, s * (1.5 + jaw)); g.lineTo(25, s * jaw * 0.4); g.closePath(); fs(g, c, 1.4); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(18 + i * 2.6, s * jaw * 0.5); g.lineTo(19.3 + i * 2.6, s * -0.4); g.lineTo(20.4 + i * 2.6, s * jaw * 0.5); g.fill(); } eye(g, 14.5, s * 3.4); }
    g.restore();
  }
  function bird(g, x, y, a, tier, ts) {
    const c = ['', '#a16207', '#78350f', '#92400e', '#1c1917', '#b45309'][tier], tip = ['', '#fde68a', '#d6a35c', '#fbbf24', '#f8fafc', '#facc15'][tier], f = 0.8 + Math.sin(ts / 120) * 0.26; g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x + 8, y + 22, 10 + tier * 4, 5 + tier * 2, 0, 0, TAU); g.fill();
    begin(g, x, y - 6, a, [0, 0.62, 0.78, 1, 1.25, 1.7][tier]);
    for (const s of [-1, 1]) { g.save(); g.scale(1, s * f); g.beginPath(); g.moveTo(7, 3); g.quadraticCurveTo(10, 17, 1, 33); for (let i = 0; i < 5; i++) { g.lineTo(-4 - i * 1.4, 30 - i * 5); g.lineTo(-2 - i * 1.2, 27 - i * 5); } g.lineTo(-7, 3); g.closePath(); fs(g, c, 1.4); g.beginPath(); g.moveTo(5, 20); g.quadraticCurveTo(5, 27, 1, 33); g.lineTo(-4, 30); g.lineTo(-2, 24); g.closePath(); fs(g, tip, 0.9); g.restore(); }
    g.beginPath(); g.moveTo(-7, -3); g.lineTo(-20, -7); g.lineTo(-18, 0); g.lineTo(-20, 7); g.lineTo(-7, 3); g.closePath(); fs(g, tip, 1.2);
    g.beginPath(); g.ellipse(0, 0, 11, 5.6, 0, 0, TAU); fs(g, c, 1.5); g.beginPath(); g.arc(10, 0, 4.4, 0, TAU); fs(g, tier === 2 ? '#d6a35c' : tier === 4 ? '#fca5a5' : tip, 1.3); g.beginPath(); g.moveTo(19, 0); g.lineTo(13, -2.5); g.lineTo(13, 2.5); g.closePath(); fs(g, '#f59e0b', 1); for (const s of [-1, 1]) eye(g, 11, s * 2.3, tier >= 5 ? '#67e8f9' : '#fde047'); g.restore();
  }
  function ground(g, ts, view) {
    for (const t of G.towers) {
      const b = t.beasts;
      if (b?.land) dino(g, b.land.x, b.land.y, b.land.ang, t.fx.land, ts, G.time - (b.land.bite ?? -9) < 0.15);
      if (b?.sea) { if (!b.sea.latch && !b.sea.tgt) { g.strokeStyle = 'rgba(224,242,254,.6)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(b.sea.x, b.sea.y, 16 + (ts / 60) % 12, 9 + (ts / 90) % 8, 0, 0, TAU); g.stroke(); } fish(g, b.sea.x, b.sea.y, b.sea.ang, t.fx.sea, ts); }
      if (t.mergeTo && view?.sel === t) { const o = beastLead(t); if (o) { g.strokeStyle = '#fbbf24'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(o.x, o.y); g.stroke(); g.setLineDash([]); } }
      if (t.fx.tent_damage) {   // chapadla: v klidu se vlní kolem víly (Detailní je má nakreslená v podstavci), při úderu se natáhnou
        const k = Math.max(0, 1 - (G.time - (t.tentAt ?? -9)) / 0.3), col = t.up[0] >= 5 ? ['#6d28d9', '#c4b5fd'] : t.up[0] >= 4 ? ['#312e81', '#818cf8'] : ['#7e22ce', '#e9d5ff'];
        const draw = (x, y, w) => { const mx = (t.x + x) / 2 + Math.sin(ts / 160 + x) * 9, my = (t.y + y) / 2 + Math.cos(ts / 170 + y) * 9; g.lineCap = 'round'; for (const [c, q] of [[OUT, w + 2.6], [col[0], w], [col[1], w * 0.28]]) { g.strokeStyle = c; g.lineWidth = q; g.beginPath(); g.moveTo(t.x, t.y); g.quadraticCurveTo(mx, my, x, y); g.stroke(); } g.lineCap = 'butt'; };
        if (k > 0 && t.tents) for (const p of t.tents) draw(t.x + (p.x - t.x) * Math.min(1, k * 1.6), t.y + (p.y - t.y) * Math.min(1, k * 1.6), t.up[0] >= 5 ? 9 : 6);
        if (!view?.detail) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.sin(ts / 500 + i) * 0.25, R = t.up[0] >= 5 ? 46 : 34; draw(t.x + Math.cos(a) * R, t.y + Math.sin(a) * R, t.up[0] >= 5 ? 8 : 5.5); }
      }
    }
  }
  function note(g, x, y, c) { g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, 3.2, 2.4, -0.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 2.8, y - 1); g.lineTo(x + 2.8, y - 10); g.lineTo(x + 7, y - 7.5); g.stroke(); }
  function air(g, ts) {
    let flood = 0;
    for (const e of G.enemies) if (e.inkUntil > G.time && !e.dead && !e.held) { const r = e.def.r; g.fillStyle = 'rgba(30,27,75,.7)'; for (const [x, y, q] of [[-0.3, -0.4, 0.34], [0.35, -0.2, 0.26], [0, 0.2, 0.2]]) { g.beginPath(); g.arc(e.x + x * r, e.y + y * r, q * r, 0, TAU); g.fill(); } }
    for (const t of G.towers) {
      if (t.beasts?.air) { const b = t.beasts.air; bird(g, b.x, b.y, b.ang, t.fx.air, ts); }
      if (t.tranceUntil > G.time) { const c = t.up[2] >= 5 ? '#fde047' : '#f9a8d4', k = (ts / 900) % 1; g.strokeStyle = c; g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.arc(t.x, t.y, effRange(t) * (1 - k * 0.85), 0, TAU); g.stroke(); g.globalAlpha = 1; for (let i = 0; i < 5; i++) { const a = ts / 700 + i * TAU / 5; note(g, t.x + Math.cos(a) * 36, t.y + Math.sin(a) * 30, c); } }
      if (t.floodUntil > G.time) flood = Math.max(flood, Math.min(1, (t.floodUntil - G.time) * 2, (8 - (t.floodUntil - G.time)) * 2));
    }
    if (flood > 0) { g.fillStyle = `rgba(14,116,144,${0.28 * flood})`; g.fillRect(0, 0, TW, TH); g.strokeStyle = `rgba(224,242,254,${0.55 * flood})`; g.lineWidth = 2.5; for (let j = 0; j < 9; j++) { g.beginPath(); for (let x = 0; x <= TW; x += 24) { const y = 40 + j * 80 + Math.sin(x / 50 + ts / 300 + j) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
  }
  return { ground, air, fish, dino, bird };
})();
