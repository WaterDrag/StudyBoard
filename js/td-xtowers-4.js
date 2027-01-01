// ═══ td-xtowers-4.js — třetí trojice věží podle BTD6 (data v _dev/td/part9-nove-veze-5.js):
// Korzárská loď (Buccaneer), Dračí letec (Heli Pilot), Sluneční rytíř (Super Monkey).
// Engine volá: x4Speed(t), x4Leak(e, n), x4Income(t), x4Sell(t), x4Deck(x, y), x4Upgraded(t). Jen DM.* a simRnd().

/* ── Hejno: sokoli z paluby a dračí mláďata ────────────────────── */
// o: { from, dmg, iv, missile, kind }
function flock(t, key, n, dt, o) {
  const L = t[key] || (t[key] = []);
  while (L.length < n) { const a = L.length * 2.1; L.push({ x: o.from.x, y: o.from.y, ang: a, cd: L.length * 0.07, mcd: 1 + L.length * 0.4 }); }
  L.length = n;
  L.forEach((b, i) => {
    const e = pickTarget({ x: b.x, y: b.y, st: t.st, aura: t.aura, target: ['first', 'strong', 'close', 'last'][i % 4] }, 9999);
    const gx = e ? e.x : o.from.x + DM.cos(G.time + i * 2.1) * 60, gy = e ? e.y : o.from.y + DM.sin(G.time + i * 2.1) * 60;
    const d = DM.hypot(gx - b.x, gy - b.y);
    let da = DM.atan2(gy - b.y, gx - b.x) - b.ang; while (da > Math.PI) da -= 6.2831853; while (da < -Math.PI) da += 6.2831853;
    const turn = (d < 45 ? 1 : 4.2) * dt; b.ang += Math.max(-turn, Math.min(turn, da));
    b.x += DM.cos(b.ang) * 190 * dt; b.y += DM.sin(b.ang) * 190 * dt;
    b.cd -= dt * speedMul(t); b.mcd -= dt;
    if (!e) return;
    if (b.cd <= 0 && d < 190 && Math.abs(da) < 0.5) {
      b.cd = o.iv;
      shoot({ x: b.x, y: b.y, ang: DM.atan2(e.y - b.y, e.x - b.x), spd: 620, dist: 240, dmg: o.dmg, type: 'normal', pierce: 4, src: t, kind: o.kind, r: 7 });
    }
    if (o.missile && b.mcd <= 0) {
      const boss = G.enemies.filter(x => !x.dead && !x.held && x.d > 0 && isBoss(x) && visibleTo(x, t)).sort((a, c) => c.hp - a.hp || a.id - c.id)[0];
      if (boss) { b.mcd = 2.5; shoot({ x: b.x, y: b.y, ang: b.ang, spd: 420, dist: 2000, dmg: o.missile, type: 'normal', pierce: 1, src: t, kind: 'rocket', r: 9, homing: true, tgt: boss }); }
    }
  });
}

/* ── Dračí letec: kam letí ─────────────────────────────────────── */
function dragonPos(t) { return t.dragon || (t.dragon = { x: t.x, y: t.y, ang: -Math.PI / 2 }); }
function dragonGoal(t, D) {
  if (t.fx.pursuit && t.follow) { const e = pickTarget({ x: D.x, y: D.y, st: t.st, aura: t.aura, target: t.target }, 9999); return e ? { x: e.x, y: e.y } : { x: t.x, y: t.y }; }
  if (t.aim) return t.aim;
  if (!G.coop && G.cursor) return G.cursor;
  return t.homePt || (t.homePt = nearestTrackPoint(t.x, t.y, 2000) || { x: t.x, y: t.y });
}
// Nákladní drak přenese vlastní věž. Vrací null, nebo důvod, proč to nejde.
function liftTower(t, o, x, y) {
  if (!t || !t.fx.lift || !G.towers.includes(t)) return 'Tohle umí jen Nákladní drak';
  if (t.liftUntil > G.time) return `Drak si musí odpočinout ještě ${Math.ceil(t.liftUntil - G.time)} s`;
  if (!o || o === t || !G.towers.includes(o) || o.owner !== t.owner) return 'Vyber jinou vlastní věž';
  if (o.type === 'krotitel_selem') return 'Krotitele šelem drak neunese';
  const why = placeProblem(o.type, x, y, o); if (why) return why;
  relocate(o, x, y); t.liftUntil = G.time + 30;
  return null;
}
function relocate(o, x, y) {
  addFx({ kind: 'sell', x: o.x, y: o.y, dur: 0.4 });
  o.x = x; o.y = y; o.homePt = null; o.vac = null; o.gryf = null; o.dragon = null; o._spots = null;
  addFx({ kind: 'place', x, y, r: o.r, dur: 0.4 });
  recalcTower(o); G.auraDirty = true;
}
function darkShift(t, x, y) {
  if (!t || !t.fx.shift_range || !G.towers.includes(t)) return 'Tohle umí jen Temný rytíř';
  if (t.shiftUntil > G.time) return `Temný skok bude za ${Math.ceil(t.shiftUntil - G.time)} s`;
  if (DM.hypot(x - t.x, y - t.y) > t.fx.shift_range) return 'Tam nedoskočí, je to moc daleko';
  const why = placeProblem(t.type, x, y, t); if (why) return why;
  relocate(t, x, y); t.shiftUntil = G.time + (t.fx.shift_cooldown || 30);
  return null;
}

/* ── Háčky, které volá engine ──────────────────────────────────── */
function x4Speed(t) {
  let m = 0;
  if (t.sacr) m += Math.min(0.4, t.sacr / 50000);
  if (t.type === 'korzarska_lod' || t.type === 'ricni_galera' || t.type === 'gryfi_jezdec') { let b = 0; for (const o of G.towers) if (o.fx.fleet_speed_pct) b = Math.max(b, o.fx.fleet_speed_pct / 100); m += b; }
  return m;
}
function x4Leak(e, n) {   // Legenda noci: černá díra
  if (G.holeUntil > G.time) return 0;
  for (const t of G.towers) if (t.fx.black_hole && !(t.holeCd > G.time)) {
    t.holeCd = G.time + (t.fx.black_hole_cooldown || 110); G.holeUntil = G.time + t.fx.black_hole; G.holeAt = { x: e.x, y: e.y };
    return 0;
  }
  return n;
}
function x4Income(t) {
  if (!t.fx.empire_income) return 0;
  return t.fx.empire_income * Math.min(t.fx.empire_max || 12, G.towers.filter(o => o !== t && o.fx.merchant).length);
}
function x4Sell(t) {
  let b = 0;
  for (const o of G.towers) if (o.fx.sell_aura_pct && o !== t && DM.hypot(o.x - t.x, o.y - t.y) <= o.st.range) b = Math.max(b, o.fx.sell_aura_pct / 100);
  return b;
}
function x4Deck(x, y) { return G.towers.some(t => t.fx.deck_radius && DM.hypot(t.x - x, t.y - y) <= t.fx.deck_radius); }
function x4Upgraded(t) {   // Sluneční chrám: obětuje vlastní věže v okolí (jednou na 4. a jednou na 5. úrovni)
  if (!t.fx.temple || t.sacrTier === t.up[0]) return;
  t.sacrTier = t.up[0]; t.sacr = t.sacr || 0;
  for (const o of G.towers.filter(o => o !== t && o.owner === t.owner && DM.hypot(o.x - t.x, o.y - t.y) <= t.fx.sacrifice_radius)) {
    t.sacr += o.spent; if (o.bank > 0) addGold(o.bank);
    addFx({ kind: 'potion', x: o.x, y: o.y, tx: t.x, ty: t.y, dur: 0.6 }); addFx({ kind: 'sell', x: o.x, y: o.y, dur: 0.4 });
    G.towers = G.towers.filter(x => x !== o);
  }
  G.necros = G.towers.filter(x => x.fx.graveyard_max_souls);
  G.auraDirty = true;
}
const sunPower = t => 1 + Math.min(1, (t.sacr || 0) / 25000);

/* ── Útoky ─────────────────────────────────────────────────────── */
Object.assign(XT, {
  korzarska_lod(t, dt, every) {
    const fx = t.fx, range = effRange(t);
    if (fx.falcons) flock(t, 'planes', fx.falcons, dt, { from: t, dmg: fx.falcon_damage + (t.aura?.dmg || 0), iv: 0.22, missile: fx.falcon_missile_damage, kind: 'gryfDart' });
    const iv = Math.max(0.35, t.st.interval) / speedMul(t);
    if (fx.grapes) every('grape', iv * 1.3, () => {
      const e = pickTarget(t, range); if (!e) return;
      const a = DM.atan2(e.y - t.y, e.x - t.x), n = fx.grapes;
      for (let i = 0; i < n; i++) shoot({ x: t.x, y: t.y, ang: a + (i - (n - 1) / 2) * 0.11, spd: 480, dist: range * 1.1, dmg: (fx.grape_damage || 1) + (t.aura?.dmg || 0), type: fx.grape_hot ? 'normal' : 'sharp', pierce: 1 + (t.aura?.prc || 0), src: t, kind: fx.grape_hot ? 'grapeHot' : 'grape', r: 6,
        onHit: fx.grape_burn_dps ? (p, x) => { if (!x.dead) x.burn = { dps: Math.max(fx.grape_burn_dps, x.burn && x.burn.until > G.time ? x.burn.dps : 0), until: G.time + 3, src: t }; } : null });
    });
    if (fx.cannons) every('cannon', iv * 1.5, () => {
      const used = new Set();
      for (let i = 0; i < fx.cannons; i++) {
        const e = pickTarget(t, range, { skip: used }) || pickTarget(t, range); if (!e) return;
        used.add(e);
        shoot({ x: t.x, y: t.y, ang: DM.atan2(e.y - t.y, e.x - t.x), spd: 430, dist: DM.hypot(e.x - t.x, e.y - t.y) + 4, lob: true, r: 9, kind: 'bomb', src: t,
          onBurst: p => explode(p.x, p.y, fx.cannon_radius || 46, fx.cannon_damage + (t.aura?.dmg || 0), 'explosion', fx.cannon_pierce || 22, t, { kind: 'boom' }) });
      }
    });
    if (!cool(t, dt, t.st.interval)) return;
    const e = pickTarget(t, range); if (!e) { t.cd = 0; return; }
    aimAt(t, e);
    const n = Math.round(t.st.projectiles), nx = -DM.sin(t.ang), ny = DM.cos(t.ang);
    for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 12; fireProj(t, e, { x: t.x + nx * k, y: t.y + ny * k, ang: t.ang, spd: 560, kind: 'shipBolt', r: 8 }); }
  },

  draci_letec(t, dt, every) {
    const fx = t.fx, D = dragonPos(t), goal = dragonGoal(t, D), dx = goal.x - D.x, dy = goal.y - D.y, dd = DM.hypot(dx, dy);
    if (dd > 3) { const s = Math.min(dd, fx.fly_speed * dt); D.x += dx / dd * s; D.y += dy / dd * s; }
    t.ang = DM.atan2(D.y - t.y, D.x - t.x);
    const me = { x: D.x, y: D.y, st: t.st, aura: t.aura, target: t.target }, e = pickTarget(me, fx.strike);
    const want = e ? DM.atan2(e.y - D.y, e.x - D.x) : dd > 8 ? DM.atan2(dy, dx) : D.ang;
    let da = want - D.ang; while (da > Math.PI) da -= 6.2831853; while (da < -Math.PI) da += 6.2831853;
    D.ang += Math.max(-7 * dt, Math.min(7 * dt, da));
    if (fx.wing_dps) every('wing', 0.25, () => { let n = 0; for (const x of enemiesNear(D.x, D.y, fx.wing_radius || 46)) { if (x.d < 0 || !visibleTo(x, t)) continue; if (n++ >= 20) break; hitEnemy(x, fx.wing_dps * 0.25, 'normal', hitOpts(t, { aoe: true })); } });
    if (fx.downdraft) every('draft', 0.5, () => {
      let n = 0;
      for (const x of enemiesNear(D.x, D.y, fx.downdraft_radius || 80)) {
        if (isBoss(x) || x.d < 5 || x.draftAt > G.time || x.draftN >= 4 || !canKnock(x) || !visibleTo(x, t)) continue;
        x.draftAt = G.time + 2.5; x.draftN = (x.draftN || 0) + 1; x.d = Math.max(0, x.d - fx.downdraft); if (++n >= fx.downdraft_count) break;
      }
      if (n) addFx({ kind: 'reveal', x: D.x, y: D.y, r: fx.downdraft_radius || 80, dur: 0.4 });
    });
    if (fx.shove) for (const x of enemiesNear(D.x, D.y, fx.shove_radius || 95)) if (isBoss(x) && x.d > 0) { slow(x, fx.shove_pct, G.time + 0.25); x2Knock(x, 0, fx.shove); }
    if (fx.kids) {
      if (!fx.kid_always && !(t.kidUntil > G.time) && !(t.kidCd > G.time) && G.enemies.some(x => !x.dead && !x.held && progressOf(x) > 0.5)) { t.kidUntil = G.time + fx.kid_call; t.kidCd = G.time + fx.kid_call + (fx.kid_cooldown || 32); t.kidL = null; }
      if (fx.kid_always || t.kidUntil > G.time) flock(t, 'kidL', fx.kids, dt, { from: D, dmg: fx.kid_damage + (t.aura?.dmg || 0), iv: 0.25, kind: 'thornDart' }); else t.kidL = null;
    }
    if (fx.gunner_damage) every('gunner', fx.gunner_interval / speedMul(t), () => {
      const x = pickTarget({ ...me, target: 'strong' }, fx.strike); if (!x) return;
      shoot({ x: D.x, y: D.y, ang: DM.atan2(x.y - D.y, x.x - D.x), spd: 800, dist: fx.strike * 1.3, dmg: fx.gunner_damage + (t.aura?.dmg || 0), type: 'normal', pierce: 2, src: t, kind: 'miniDart', r: 6 });
    });
    if (t.marine) {
      const M = t.marine; if (M.until <= G.time) t.marine = null;
      else every('marine', 0.09, () => { const x = pickTarget({ x: M.x, y: M.y, st: { camo: true }, aura: t.aura, target: 'first' }, 190); if (!x) return; M.ang = DM.atan2(x.y - M.y, x.x - M.x); shoot({ x: M.x, y: M.y, ang: M.ang, spd: 800, dist: 260, dmg: 9, type: 'normal', pierce: 3, src: t, kind: 'miniDart', r: 6 }); });
    }
    if (fx.breath_rockets) every('breath', 1.1 / speedMul(t), () => {
      const x = pickTarget(me, fx.strike + 60); if (!x) return;
      const a = DM.atan2(x.y - D.y, x.x - D.x);
      for (let i = 0; i < fx.breath_rockets; i++) shoot({ x: D.x, y: D.y, ang: a + (i - 1) * 0.16, spd: 460, dist: DM.hypot(x.x - D.x, x.y - D.y) + 4, lob: true, r: 10, kind: 'fireball', src: t, onBurst: p => explode(p.x, p.y, 40, fx.breath_damage + (t.aura?.dmg || 0), 'normal', 20, t, { kind: 'boomFire' }) });
    });
    if (!cool(t, dt, t.st.interval / (fx.gun_mult || 1))) return;
    if (!e) { t.cd = 0; return; }
    const n = Math.round(t.st.projectiles), a = DM.atan2(e.y - D.y, e.x - D.x), c = DM.cos(a), s = DM.sin(a);
    for (let i = 0; i < n; i++) { const k = (i - (n - 1) / 2) * 9; fireProj(t, e, { x: D.x - s * k, y: D.y + c * k, ang: a, spd: fx.projectile_speed, dist: fx.strike * 1.25, kind: 'thornDart' }); }
  },

  slunecni_rytir(t, dt) {
    const fx = t.fx, range = effRange(t), iv = Math.max(0.02, t.st.interval), B = ['sunDart', 'sunLaser', 'sunPlasma', 'sunBlast', 'sunOrb'];
    t.cd -= dt * speedMul(t);
    if (t.cd > 0) return;
    const e = pickTarget(t, range); if (!e) { t.cd = 0; return; }
    aimAt(t, e);
    const e2 = fx.second_arm && (pickTarget({ x: t.x, y: t.y, st: t.st, aura: t.aura, target: 'strong' }, range, { skip: new Set([e]) }) || e);
    const dmg = effDamage(t) * sunPower(t), n = Math.round(t.st.projectiles), kind = fx.dark ? 'darkBlade' : B[fx.bolt || 0];
    const hit = fx.knock_slow_pct ? (p, x) => { if (!x.dead) slow(x, isBoss(x) ? 0.1 : fx.knock_slow_pct, G.time + 0.4); } : null;
    for (let g = 0; t.cd <= 0 && g < 4; g++) {   // i palba rychlejší než snímek hry vyjde přesně
      t.cd += iv; t.shots++;
      const crit = fx.crit_every && t.shots % fx.crit_every === 0 ? fx.crit_damage * (1 + t.st.damage) : 0, side = t.shots % 2 ? 5 : -5;
      const sh = (x, off) => {
        const a = DM.atan2(x.y - t.y, x.x - t.x), ox = t.x - DM.sin(a) * off, oy = t.y + DM.cos(a) * off;
        for (let i = 0; i < n; i++) fireProj(t, x, { x: ox, y: oy, ang: a + (i - (n - 1) / 2) * 0.16, spd: 760, dmg: dmg + crit, kind: crit ? 'sunCrit' : kind, r: fx.temple ? 17 : fx.dark ? 9 : 7, dist: range * 1.2, onHit: hit });
      };
      if (e2) { sh(e, -8); sh(e2, 8); } else sh(e, side);
    }
  },
});

Object.assign(ABILITY, {
  'korzarska_lod:2'(t, T) {
    const L = G.enemies.filter(e => !e.dead && !e.held && e.d > 0 && isBoss(e)).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, T >= 5 ? 3 : 1);
    if (!L.length) return false;
    L.forEach((e, i) => G.later.push({ at: G.time + 0.05 + i * 0.2, fn: () => {
      if (e.dead) return;
      addFx({ kind: 'harpoon', x: t.x, y: t.y, tx: e.x, ty: e.y, dur: 0.5 });
      if (T >= 5) e.goldMul = Math.max(e.goldMul || 1, cashScale() * 2);
      hitEnemy(e, T >= 5 ? 2500 : 900, 'true', { src: t });
      if (!e.dead) e.d = Math.max(0, e.d - 60);
    } }));
  },
  'draci_letec:2'(t, T) {
    const D = dragonPos(t), k = T >= 5 ? 2 : 1; t.crate = (t.crate || 0) + 1;
    if (t.crate % 2) { addGold(900 * k); floatText(D.x, D.y - 26, '+' + 900 * k, '#facc15'); }
    else { G.lives = Math.max(G.lives, Math.min(livesCap(), G.lives + 15 * k)); floatText(D.x, D.y - 26, '+' + 15 * k + ' životů', '#f87171'); }
    addFx({ kind: 'drop', x: D.x, y: D.y, dur: 0.35 });
    if (T >= 5) t.marine = { x: D.x, y: D.y, ang: 0, until: G.time + 30 };
  },
  'slunecni_rytir:2'(t) {
    const R = t.fx.blast_radius || 210; addFx({ kind: 'boom', x: t.x, y: t.y, r: R, dur: 0.6 });
    for (const e of enemiesNear(t.x, t.y, R)) if (e.d > 0 && !e.held) hitEnemy(e, t.fx.blast_damage || 1000, 'true', { src: t, aoe: true });
  },
});

/* ── Kreslení: drak, mláďata, sokoli, harpuna, pontony, černá díra ─ */
const XR4 = (() => {
  const TAU = Math.PI * 2, OUT = '#1c1410';
  const fs = (g, c, w = 1.3) => { g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = OUT; g.lineWidth = w; g.stroke(); } };
  function shadow(g, x, y, r) { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + 10, y + 20, r, r * 0.6, 0, 0, TAU); g.fill(); }
  function dragon(g, x, y, ang, k, c, ts, o = {}) {   // c = [tělo, blána, břicho]
    const fl = 0.78 + Math.sin(ts / 110 + (o.ph || 0)) * 0.24;
    shadow(g, x, y, 20 * k); g.save(); g.translate(x, y); g.rotate(ang); g.scale(k, k); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-8, -3); g.quadraticCurveTo(-24, -2 + Math.sin(ts / 200) * 4, -34, 2 + Math.sin(ts / 200) * 6); g.quadraticCurveTo(-24, 4, -8, 3.5); g.closePath(); fs(g, c[0]);
    for (const s of [-1, 1]) {
      g.save(); g.scale(1, s * fl);
      g.beginPath(); g.moveTo(5, 4); g.quadraticCurveTo(8, 20, 1, 34); g.quadraticCurveTo(-3, 26, -9, 27); g.quadraticCurveTo(-8, 19, -15, 18); g.quadraticCurveTo(-11, 11, -13, 4); g.closePath(); fs(g, c[1]);
      g.strokeStyle = c[0]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(4, 4); g.quadraticCurveTo(6, 20, 1, 32); g.moveTo(3, 8); g.lineTo(-8, 25); g.moveTo(2, 6); g.lineTo(-13, 17); g.stroke();
      if (o.blades) { g.fillStyle = '#e2e8f0'; g.strokeStyle = OUT; g.lineWidth = 1; for (const [a, b] of [[1, 34], [-9, 27], [-15, 18]]) { g.beginPath(); g.moveTo(a + 3, b - 3); g.lineTo(a - 2, b + 7); g.lineTo(a - 4, b - 1); g.closePath(); g.fill(); g.stroke(); } }
      g.restore();
    }
    g.beginPath(); g.ellipse(-1, 0, 12, 6.4, 0, 0, TAU); fs(g, c[0], 1.5);
    g.beginPath(); g.moveTo(8, -3.6); g.lineTo(17, -4.4); g.quadraticCurveTo(28, -3, 28, 0); g.quadraticCurveTo(28, 3, 17, 4.4); g.lineTo(8, 3.6); g.closePath(); fs(g, c[0], 1.5);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(17, s * 3.6); g.lineTo(9, s * 8.5); g.lineTo(14, s * 3.4); g.closePath(); fs(g, c[2], 1); g.fillStyle = o.eye || '#fde047'; g.beginPath(); g.arc(20, s * 2.4, 1.2, 0, TAU); g.fill(); }
    g.fillStyle = c[2]; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(10 - i * 6, -1.8); g.lineTo(5 - i * 6, 0); g.lineTo(10 - i * 6, 1.8); g.closePath(); g.fill(); }
    if (o.rider) { g.beginPath(); g.ellipse(-2, 0, 4, 5, 0, 0, TAU); fs(g, o.rider, 1.2); g.beginPath(); g.arc(-1, 0, 2.8, 0, TAU); fs(g, '#cbd5e1', 1.1); g.strokeStyle = '#ef4444'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, 0); g.stroke(); }
    if (o.gunner) { g.beginPath(); g.arc(-10, 0, 3, 0, TAU); fs(g, '#4d7c0f', 1.1); g.strokeStyle = '#292524'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 2); g.lineTo(0, 5); g.stroke(); }
    if (o.load) { g.beginPath(); g.rect(-13, -4.5, 7, 9); fs(g, '#a16207', 1.2); }
    if (o.fire) { g.fillStyle = 'rgba(251,146,60,.85)'; g.beginPath(); g.moveTo(28, -2); g.lineTo(37 + Math.sin(ts / 50) * 3, 0); g.lineTo(28, 2); g.fill(); }
    g.restore();
  }
  function falcon(g, b, ts, i, gold) {
    const f = 0.8 + Math.sin(ts / 70 + i) * 0.28; shadow(g, b.x, b.y, 8); g.save(); g.translate(b.x, b.y); g.rotate(b.ang);
    for (const s of [-1, 1]) { g.save(); g.scale(1, s * f); g.beginPath(); g.moveTo(5, 2); g.quadraticCurveTo(4, 12, -4, 17); g.quadraticCurveTo(-6, 9, -5, 2); g.closePath(); fs(g, gold ? '#ca8a04' : '#78350f', 1.2); g.restore(); }
    g.beginPath(); g.moveTo(-5, -2); g.lineTo(-13, -4); g.lineTo(-13, 4); g.lineTo(-5, 2); g.closePath(); fs(g, '#fef3c7', 1);
    g.beginPath(); g.ellipse(0, 0, 8, 3.6, 0, 0, TAU); fs(g, gold ? '#facc15' : '#a16207', 1.2); g.beginPath(); g.arc(7, 0, 2.8, 0, TAU); fs(g, '#fff7ed', 1); g.fillStyle = '#f59e0b'; g.beginPath(); g.moveTo(12.5, 0); g.lineTo(9, -1.5); g.lineTo(9, 1.5); g.fill(); g.restore();
  }
  function colors(u) { return u[0] >= 5 ? ['#27272a', '#a16207', '#facc15'] : u[0] >= 4 ? ['#991b1b', '#dc2626', '#9ca3af'] : u[0] >= 3 ? ['#b91c1c', '#ef4444', '#e2e8f0'] : u[1] >= 5 ? ['#3f6212', '#65a30d', '#fde68a'] : u[1] >= 3 ? ['#4d7c0f', '#84cc16', '#fef3c7'] : u[2] >= 5 ? ['#1e40af', '#3b82f6', '#facc15'] : u[2] >= 3 ? ['#1d4ed8', '#60a5fa', '#e2e8f0'] : ['#b45309', '#f59e0b', '#fde68a']; }
  function ground(g, ts, view) {
    for (const t of G.towers) {
      if (t.fx.deck_radius) { g.save(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, x = t.x + Math.cos(a) * t.fx.deck_radius * 0.72, y = t.y + Math.sin(a) * t.fx.deck_radius * 0.72; if (!inWater(x, y, 14)) continue; g.beginPath(); g.rect(x - 15, y - 15, 30, 30); fs(g, '#a16207', 1.5); g.strokeStyle = '#713f12'; g.lineWidth = 1; g.beginPath(); for (const k of [-7, 0, 7]) { g.moveTo(x - 15, y + k); g.lineTo(x + 15, y + k); } g.stroke(); } g.restore(); }
      if (t.type === 'draci_letec' && t.aim && !(t.fx.pursuit && t.follow)) { g.save(); g.globalAlpha = view?.sel === t ? 1 : 0.35; g.translate(t.aim.x, t.aim.y); g.strokeStyle = '#fca5a5'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.moveTo(-6, 0); g.lineTo(6, 0); g.moveTo(0, -6); g.lineTo(0, 6); g.stroke(); g.restore(); }
      if (t.marine) { const M = t.marine; g.save(); g.translate(M.x, M.y); g.rotate(M.ang); g.beginPath(); g.ellipse(0, 0, 8, 10, 0, 0, TAU); fs(g, '#4d7c0f', 1.5); g.beginPath(); g.rect(3, 2, 17, 4); fs(g, '#44403c', 1.2); g.beginPath(); g.arc(0, 0, 5.5, 0, TAU); fs(g, '#3f6212', 1.2); g.restore(); }
    }
    if (G.holeUntil > G.time && G.holeAt) {
      const { x, y } = G.holeAt; g.save(); g.translate(x, y); for (let i = 4; i >= 0; i--) { g.fillStyle = ['#020617', '#1e1b4b', '#4c1d95', 'rgba(124,58,237,.5)', 'rgba(167,139,250,.25)'][i]; g.beginPath(); g.arc(0, 0, 14 + i * 7, 0, TAU); g.fill(); }
      g.strokeStyle = '#c4b5fd'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = ts / 200 + i * 2.1; g.beginPath(); g.arc(0, 0, 20 + i * 8, a, a + 1.5); g.stroke(); } g.restore();
    }
  }
  function air(g, ts, detail) {
    for (const f of G.fx) if (f.kind === 'harpoon') { const k = Math.min(1, (G.time - f.t0) / 0.15); g.strokeStyle = '#78716c'; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k); g.stroke(); g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k, 6, 0, TAU); g.fill(); }
    for (const t of G.towers) {
      if (t.planes && t.fx.falcons) t.planes.forEach((b, i) => falcon(g, b, ts, i, t.up[0] >= 5));
      if (t.kidL) t.kidL.forEach((b, i) => dragon(g, b.x, b.y, b.ang, 0.55, t.up[2] >= 5 ? ['#1d4ed8', '#93c5fd', '#facc15'] : ['#0369a1', '#7dd3fc', '#e0f2fe'], ts, { ph: i }));
      if (t.type === 'draci_letec' && t.dragon) { const u = t.up, D = t.dragon, top = Math.max(...u); if (!(detail && window.TDS?.flyDragon?.(g, D.x, D.y, D.ang, ts, u, top >= 5 ? 1.35 : top >= 4 ? 1.2 : 1.05))) dragon(g, D.x, D.y, D.ang, top >= 5 ? 1.35 : top >= 4 ? 1.2 : 1, colors(u), ts, { rider: '#1e3a8a', blades: u[0] >= 3, eye: u[1] >= 2 ? '#22d3ee' : u[0] >= 2 ? '#ef4444' : 0, load: u[1] >= 4, gunner: u[1] >= 5, fire: u[0] >= 4 }); }
    }
  }
  return { ground, air, dragon, colors };
})();
