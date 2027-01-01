// ═══ td-xtowers-3.js — druhá trojice věží podle BTD6 (data v _dev/td/part8-nove-veze-4.js):
// Vrhač bumerangů (Boomerang), Královský medař (Glue Gunner), Trpasličí šípomet (Dartling Gunner).
// Engine volá: x3Tick(dt) každý krok, x3Kid(e, kid) u slizáka vypadlého z rozbitého, x3Kill(e) při zničení,
// x3Curve(p, dt) u střel s obloukem. Jen DM.* a simRnd() (co-op počítá u všech stejně).

/* ── Med: e.glue = { src, until, pct, dps, soak } ──────────────── */
const glued = e => !!(e.glue && e.glue.until > G.time);
function glueEnemy(t, e) {
  const fx = t.fx, boss = isBoss(e);
  if (e.dead || e.held || (boss && !fx.glue_boss)) return false;
  const fresh = !glued(e);
  const pct = boss ? fx.glue_boss_pct || 0 : fx.glue_pct, dps = (fx.glue_dps || 0) + (boss ? fx.glue_boss_bonus_dps || 0 : 0), old = fresh ? null : e.glue;
  e.glue = { src: old && old.dps > dps ? old.src : t, until: G.time + fx.glue, pct: Math.max(pct, old ? old.pct : 0), dps: Math.max(dps, old ? old.dps : 0), soak: !!fx.glue_soak || !!old?.soak };
  if (fx.glue_stop && fresh) stun(e, boss ? fx.glue_boss_stop || 0.5 : fx.glue_stop);
  return true;
}
// Medový úder: polepí celou mapu a polepení berou víc
function glueAll(t) {
  for (const e of G.enemies) {
    if (e.dead || e.held || e.d < 0) continue;
    glueEnemy(t, e);
    e.vuln = Math.max(e.vulnUntil > G.time ? e.vuln : 0, t.fx.strike_vuln || 2); e.vulnUntil = G.time + 8; e.vulnBoss = true;
  }
  addFx({ kind: 'levelup', x: t.x, y: t.y, dur: 0.8 });
}
function x3Tick(dt) {
  for (const e of G.enemies) {
    if (e.dead || e.held || !e.glue) continue;
    if (e.glue.until <= G.time) { e.glue = null; continue; }
    if (e.glue.pct) slow(e, e.glue.pct, G.time + 0.2);
    if (!e.glue.dps) continue;
    e.glueAcc = (e.glueAcc || 0) + dt;
    if (e.glueAcc >= 0.5) { const k = e.glueAcc; e.glueAcc = 0; hitEnemy(e, e.glue.dps * k, 'normal', { src: e.glue.src }); }
  }
}
function x3Kid(e, kid) { if (glued(e) && e.glue.soak && !isBoss(kid)) { kid.glue = { ...e.glue }; kid.glueAcc = 0; } }
function x3Kill(e) {
  const fx = glued(e) && e.glue.src.fx;
  if (!fx || !fx.glue_stun_chance || simRnd() >= fx.glue_stun_chance) return;
  let n = 0;
  for (const x of enemiesNear(e.x, e.y, 48)) if (x !== e && !isBoss(x) && !(x.glueStunAt > G.time)) { x.glueStunAt = G.time + 3; stun(x, fx.glue_stun || 0.8); if (++n >= 6) break; }
}

/* ── Bumerang: kruh, který prochází věží i cílem ───────────────── */
function x3Curve(p, dt) { p.ang += p.curve * dt; p.vx = DM.cos(p.ang) * p.spd; p.vy = DM.sin(p.ang) * p.spd; }
function ricochetNext(p, e) {   // čepel přeskočí na nejbližšího ještě nezasaženého
  let b = null, bd = 150;
  for (const x of enemiesNear(e.x, e.y, 150)) { if (x === e || p.hits.has(x) || !visibleTo(x, p.src)) continue; const d = DM.hypot(x.x - e.x, x.y - e.y); if (d < bd) { bd = d; b = x; } }
  if (!b) { p.homing = false; p.dist = Math.min(p.dist, p.trav + 70); return; }
  p.tgt = b; p.ang = DM.atan2(b.y - p.y, b.x - p.x); p.vx = DM.cos(p.ang) * p.spd; p.vy = DM.sin(p.ang) * p.spd;
}

/* ── Šípomet: kam míří ─────────────────────────────────────────── */
// Zamčené místo má přednost, jinak kurzor (jen ve hře pro jednoho, v co-opu by ho ostatní neznali), jinak nejbližší místo cesty.
function sipometAim(t) {
  if (t.fx.auto_aim) { const e = pickTarget(t, 2000); if (e) t.autoPt = { x: e.x, y: e.y }; return e ? t.autoPt : null; }
  if (t.aim) return t.aim;
  if (!G.coop && G.cursor) return G.cursor;
  return t.homePt || (t.homePt = nearestTrackPoint(t.x, t.y, 2000) || { x: TW / 2, y: TH / 2 });
}
function sipometRocket(t, ang) {
  const fx = t.fx, big = fx.rockets > 1;
  shoot({ x: t.x + DM.cos(ang) * 22, y: t.y + DM.sin(ang) * 22, ang, spd: projSpeed(t, big ? 520 : 620), dist: 1300, lob: true, r: big ? 13 : 9, kind: big ? 'madRocket' : 'hydra', src: t,
    onBurst: p => explode(p.x, p.y, fx.rocket_radius || 38, effDamage(t), 'normal', (fx.rocket_pierce || 8) + effPierce(t), t, { kind: 'boom' }) });
}

Object.assign(XT, {
  vrhac_bumerangu(t, dt, every) {
    const fx = t.fx, range = effRange(t), extra = t.rangUntil > G.time ? 6 : 0;
    if (fx.ring_dps) every('ring', 0.2, () => {   // Pán čepelí
      for (const e of enemiesNear(t.x, t.y, fx.ring_radius || 78)) {
        hitEnemy(e, fx.ring_dps * 0.2, 'normal', hitOpts(t));
        if (isBoss(e) && !e.dead) e.shred = { dps: fx.shred_dps || 30, until: G.time + (fx.shred_duration || 8), src: t };
      }
    });
    if (fx.shred_dps) every('shred', 0.5, () => { for (const e of G.enemies) if (!e.dead && e.shred && e.shred.src === t && e.shred.until > G.time) hitEnemy(e, e.shred.dps * 0.5, 'normal', { src: t }); });
    if (!cool(t, dt, t.st.interval)) return;
    const e = pickTarget(t, range); if (!e) { t.cd = 0; return; }
    aimAt(t, e);
    const dmg = effDamage(t) + extra, d = DM.hypot(e.x - t.x, e.y - t.y);
    if (fx.heavy_rang) {
      const big = t.up[2] >= 4, L = range * 1.25, hit = (p, x) => {
        if (!isBoss(x) || x.dead) return;
        if (fx.knockback_boss) x2Knock(x, 0, fx.knockback_boss);
        if (fx.rang_explosion && !p.blown) { p.blown = true; explode(x.x, x.y, fx.rang_explosion, dmg, 'normal', 25, t, { kind: 'boomFire', each: z => { z.burn = { dps: fx.rang_burn_dps || 25, until: G.time + 4, src: t }; } }); }
      };
      fireProj(t, e, { spd: 460, dist: L, dmg, r: big ? 17 : 13, kind: big ? 'rangKing' : 'rangHeavy', onHit: hit }).onEnd = p => {   // a zpátky stejnou cestou
        if (p.pierce > 0) shoot({ x: p.x, y: p.y, ang: p.ang + Math.PI, spd: p.spd, dist: p.trav, dmg, type: p.type, pierce: p.pierce, src: t, kind: p.kind, r: p.r, onHit: hit });
      };
      return;
    }
    if (fx.ricochet) { fireProj(t, e, { spd: 560, dist: 2400, dmg, r: 10, kind: 'glaive', homing: true, onHit: ricochetNext }); return; }
    const R = Math.max(34, d / 2), spd = projSpeed(t, fx.projectile_speed || 430);
    const p = shoot({ x: t.x, y: t.y, ang: t.ang - Math.PI / 2, spd, dist: 6.283 * R, dmg, type: t.st.type, pierce: effPierce(t), src: t, kind: t.up[2] >= 2 ? 'rangHot' : 'rang', r: 11 });
    p.curve = spd / R; t.firedAt = G.time;
  },

  kralovsky_medar(t, dt, every) {
    const fx = t.fx, range = effRange(t);
    if (t.stormUntil > G.time) every('storm', 2, () => glueAll(t));
    if (!cool(t, dt, t.st.interval)) return;
    const skip = new Set();   // nalepuje jen ty, kdo ještě med nemají (krále jen s medem na krále)
    for (const e of enemiesNear(t.x, t.y, range)) if (glued(e) || (isBoss(e) && !fx.glue_boss)) skip.add(e);
    const e = pickTarget(t, range, { skip }); if (!e) { t.cd = 0; return; }
    aimAt(t, e);
    fireProj(t, e, { spd: 560, dmg: 0, r: 9, kind: fx.glue_dps ? 'medAcid' : 'medGlob', onHit: (p, x) => {
      glueEnemy(t, x);
      if (fx.glue_splash && !p.spl) {
        p.spl = true; addFx({ kind: 'splat', x: x.x, y: x.y, r: fx.glue_splash * 0.6, col: fx.glue_dps ? '#a3e635' : '#fbbf24', dur: 0.35 });
        let n = 0; for (const z of enemiesNear(x.x, x.y, fx.glue_splash)) if (z !== x && !glued(z) && visibleTo(z, t) && glueEnemy(t, z) && ++n >= (fx.glue_splash_count || 6)) break;
      }
    } });
  },

  trpaslici_sipomet(t, dt, every) {
    const fx = t.fx, pt = sipometAim(t);
    if (!pt) return;
    let da = DM.atan2(pt.y - t.y, pt.x - t.x) - t.ang; while (da > Math.PI) da -= 6.2831853; while (da < -Math.PI) da += 6.2831853;
    const mx = (fx.turn || 3.2) * (fx.auto_aim ? 3 : 1) * dt; t.ang += Math.max(-mx, Math.min(mx, da));
    if (!G.enemies.some(e => !e.dead && e.d > 0)) return;
    if (t.stormUntil > G.time) every('storm', 0.14, () => { for (let i = -2; i <= 2; i++) sipometRocket(t, t.ang + i * 0.22 + (simRnd() - 0.5) * 0.12); });
    if (fx.beam) {
      every('beam', t.st.interval / speedMul(t), () => {
        const L = fx.beam_full ? 1300 : Math.max(60, DM.hypot(pt.x - t.x, pt.y - t.y)), b = { x: t.x + DM.cos(t.ang) * L, y: t.y + DM.sin(t.ang) * L };
        t.firedAt = G.time; t.beam = { x: b.x, y: b.y, until: G.time + 0.16 };
        let n = 0;
        for (const e of [...G.enemies]) {
          if (e.dead || e.held || e.d < 0 || !visibleTo(e, t) || distToSeg(e.x, e.y, t, b) > (fx.beam_width || 14) + e.def.r) continue;
          hitEnemy(e, effDamage(t), t.st.type, hitOpts(t));
          if (++n >= effPierce(t)) break;
        }
      });
      return;
    }
    if (!cool(t, dt, t.st.interval)) return;
    t.firedAt = G.time; t.shots++;
    const ang = t.ang + (simRnd() - 0.5) * 2 * fx.spread;
    if (fx.rockets) {
      if (fx.rockets > 1) { const s = t.shots % 2 ? 0.05 : -0.05; sipometRocket(t, t.ang + s); } else sipometRocket(t, ang);
      return;
    }
    const n = Math.round(fx.buckshot || 1), sp = projSpeed(t, fx.projectile_speed || 780);
    for (let i = 0; i < n; i++) shoot({ x: t.x + DM.cos(t.ang) * 20, y: t.y + DM.sin(t.ang) * 20, ang: n > 1 ? t.ang + (i / (n - 1) - 0.5) * 0.55 : ang, spd: sp, dist: 1300, dmg: effDamage(t), type: t.st.type, pierce: effPierce(t), src: t,
      kind: fx.buckshot ? 'pellet' : fx.laser ? 'laserBolt' : 'miniDart', r: 7, onHit: fx.shock_dps || fx.knockback ? (p, x) => {
        if (x.dead || x.immuneFlash === G.time) return;
        if (fx.shock_dps) x.burn = { dps: Math.max(fx.shock_dps, x.burn && x.burn.until > G.time ? x.burn.dps : 0), until: G.time + (fx.shock_duration || 1.5), src: t };
        if (fx.knockback) x2Knock(x, fx.knockback, 0);
      } : null });
  },
});

Object.assign(ABILITY, {
  'vrhac_bumerangu:2'(t, T) { if (T >= 5) t.rangUntil = G.time + 15; else { t.ocUntil = G.time + 10; t.ocMul = 5; } addFx({ kind: 'levelup', x: t.x, y: t.y, dur: 0.8 }); },
  'kralovsky_medar:2'(t, T) { glueAll(t); if (T >= 5) { t.stormUntil = G.time + 20; t.timers.storm = 0; } },
  'trpaslici_sipomet:2'(t) { t.stormUntil = G.time + 8; },
});

/* ── Kreslení: med na slizácích, kroužící čepele, paprsek a zaměřovač ── */
const XR3 = (() => {
  const TAU = Math.PI * 2;
  function ground(g, ts, view) {
    for (const t of G.towers) if (t.type === 'trpaslici_sipomet' && t.aim && !t.fx.auto_aim) {
      const on = view?.sel === t; g.save(); g.translate(t.aim.x, t.aim.y); g.globalAlpha = on ? 1 : 0.45; g.strokeStyle = '#e2e8f0'; g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(7, 0); g.lineTo(16, 0); g.stroke(); } g.restore();
    }
  }
  function air(g, ts) {
    for (const e of G.enemies) {
      if (!e.glue || e.glue.until <= G.time || e.dead || e.held) continue;
      const r = e.def.r, c = e.glue.dps ? ['rgba(163,230,53,.72)', '#3f6212'] : ['rgba(251,191,36,.75)', '#92400e'];
      g.save(); g.translate(e.x, e.y); g.fillStyle = c[0]; g.strokeStyle = c[1]; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-r * 0.85, -r * 0.3); g.quadraticCurveTo(0, -r * 1.25, r * 0.85, -r * 0.3);   // med stéká shora
      g.quadraticCurveTo(r * 0.75, r * 0.35, r * 0.5, -r * 0.1); g.quadraticCurveTo(r * 0.25, r * 0.5, 0, -r * 0.05); g.quadraticCurveTo(-r * 0.3, r * 0.3, -r * 0.5, -r * 0.1); g.quadraticCurveTo(-r * 0.75, r * 0.15, -r * 0.85, -r * 0.3);
      g.fill(); g.stroke(); g.restore();
    }
    for (const t of G.towers) {
      if (t.fx.ring_dps) for (let i = 0; i < 3; i++) {
        const a = ts / 260 + i * TAU / 3, R = (t.fx.ring_radius || 78) * 0.82; g.save(); g.translate(t.x + Math.cos(a) * R, t.y + Math.sin(a) * R); g.rotate(ts / 60);
        g.fillStyle = 'rgba(253,224,71,.28)'; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); TR.glaive(g, 12, true); g.restore();
      }
      if (t.beam && t.beam.until > G.time) {
        const big = t.fx.beam_full, w = big ? 26 : 12, x0 = t.x + Math.cos(t.ang) * 24, y0 = t.y + Math.sin(t.ang) * 24, pulse = 1 + Math.sin(ts / 40) * 0.12;
        g.save(); g.lineCap = 'round';
        for (const [k, col] of [[1.9, big ? 'rgba(239,68,68,.28)' : 'rgba(168,85,247,.28)'], [1, big ? '#ef4444' : '#a855f7'], [0.45, '#fff7ed']]) { g.strokeStyle = col; g.lineWidth = w * k * pulse; g.beginPath(); g.moveTo(x0, y0); g.lineTo(t.beam.x, t.beam.y); g.stroke(); }
        g.restore();
      }
    }
  }
  return { ground, air };
})();
