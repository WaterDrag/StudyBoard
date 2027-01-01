// ═══ td-xtowers-2.js — tři věže s mechanikami podle BTD6 (data v _dev/td/part6-nove-veze-3.js):
// Toulavý střelec (Desperado), Strážce nebes (Skywarden), Trpasličí slizosav (Bloonscrapper).
// Doplňuje XT, ABILITY a XR z td-xtowers.js. Engine volá: x2Speed(t) k rychlosti, x2Auras() po aurách,
// x2Tick(dt) každý krok, x2WaveEnd() na konci vlny, x2Leak(e, n) při průniku, x2Held(e) u vcucnutých slizáků,
// x2Hit(e, type, o) po zásahu, x2Kill(e, type, o) při zničení. Jen DM.* a simRnd() (co-op počítá u všech stejně).

const COMBO_S = 3;   // jak dlouho drží značka komba
const x2Frozen = e => frozen(e) || e.iceUntil > G.time;

/* ── Kombo strážců: značka na slizákovi, každý další zásah stejné cesty ji posune ── */
function comboHit(e, k) {
  const c = e.combo || (e.combo = {}), m = c[k];
  c[k] = { n: m && m.until > G.time ? m.n + 1 : 1, until: G.time + COMBO_S };
  return c[k].n;
}
const comboOn = (e, k) => !!(e.combo && e.combo[k] && e.combo[k].until > G.time);

/* ── Útoky ─────────────────────────────────────────────────────── */
// Odhození bossů má společný odpočet, ať je několik střelců neudrží na místě navždy
function x2Knock(e, px, bossPx) {
  if (e.dead) return;
  if (isBoss(e)) {
    if (!bossPx || slowImmune(e) || e.kbAt > G.time) return;
    e.kbAt = G.time + 1.5; e.d = Math.max(0, e.d - bossPx); return;
  }
  if (px && canKnock(e) && !(e.kbAt > G.time)) { e.kbAt = G.time + 0.5; e.d = Math.max(0, e.d - px); }
}
function markEnemy(e, fx) {   // Vypsaná odměna
  const dur = fx.mark_duration || 12;
  e.markUntil = G.time + dur; e.markGold = fx.mark_gold_mult || 2;
  weaken(e, fx.mark_damage_pct || 0.25, dur);
}
function bestNeighbor(t, r) {   // nejdražší útočná věž v okolí (jinak kdekoli)
  const cand = G.towers.filter(o => o !== t && o.type !== t.type && towerHasAttack(o));
  const near = cand.filter(o => DM.hypot(o.x - t.x, o.y - t.y) <= r);
  return (near.length ? near : cand).sort((a, b) => b.spent - a.spent || a.id - b.id)[0];
}

Object.assign(XT, {
  toulavy_strelec(t, dt) {
    const fx = t.fx, range = effRange(t);
    // rozstřílená dávka dobíhá po 0,07 s
    if (t.burstLeft > 0) {
      t.burstT -= dt;
      if (t.burstT <= 0) {
        t.burstT = 0.07; t.burstLeft--;
        const e = pickTarget(t, range) || strelecMarked(t);
        if (e) strelecShot(t, e, range); else t.burstLeft = 0;
      }
    }
    if (!cool(t, dt, t.st.interval)) return;
    const near = fx.pellets ? pickTarget(t, Math.min(range, fx.shotgun_range || 125)) : null;
    if (near) {   // brokovnice
      aimAt(t, near); t.firedAt = G.time; t.tgtDist = 0;
      const n = fx.pellets, dmg = fx.pellet_damage + (t.aura?.dmg || 0);
      for (let i = 0; i < n; i++) fireProj(t, near, { ang: t.ang + (i / (n - 1) - 0.5) * 0.7, spd: 760, dist: (fx.shotgun_range || 125) * 1.15, dmg, pierce: 1 + effPierce(t), kind: 'pellet', type: t.up[2] >= 4 ? 'normal' : t.st.type, r: 6,
        onHit: (p, x) => {
          if (x.immuneFlash === G.time) return;
          x2Knock(x, fx.knockback, fx.knockback_boss);
          if (fx.pellet_shards && !p.shard) { p.shard = true; for (let k = 0; k < fx.pellet_shards; k++) shoot({ x: x.x, y: x.y, ang: p.ang + (k - (fx.pellet_shards - 1) / 2) * 0.5, spd: 520, dist: 90, dmg: Math.max(1, dmg * 0.4), type: 'normal', pierce: 2, src: t, kind: 'shard', r: 5, hits: new Set([x]) }); }
        } });
      return;
    }
    const e = pickTarget(t, range) || strelecMarked(t); if (!e) { t.cd = 0; return; }
    t.tgtDist = Math.min(1, DM.hypot(e.x - t.x, e.y - t.y) / range);
    strelecShot(t, e, range);
    t.burstLeft = Math.round(fx.burst || 1) - 1; t.burstT = 0.07;
  },

  strazce_nebes(t, dt) {
    const fx = t.fx, range = effRange(t);
    if (fx.gale_decamo) for (const e of enemiesNear(t.x, t.y, range)) e.galeUntil = G.time + 0.1;   // Mudrc vichru
    if (t.stackUntil < G.time) t.stacks = 0;
    if (!cool(t, dt, t.st.interval)) return;
    const e = pickTarget(t, range); if (!e) { t.cd = 0; return; }
    aimAt(t, e); t.firedAt = G.time;
    const n = Math.max(1, Math.round(t.st.projectiles)), rnd = (fx.spread_random || 15) * Math.PI / 180;
    for (let i = 0; i < n; i++) skyArrow(t, e, { ang: t.ang + (i - (n - 1) / 2) * 0.16 + (simRnd() - 0.5) * rnd, x: t.x, y: t.y, range });
  },

  trpaslici_slizosav(t, dt, every) {
    const fx = t.fx, range = effRange(t), v = slizosavPos(t);
    if (fx.hover) slizosavMove(t, v, dt);
    const at = { x: v.x, y: v.y, target: t.target, st: t.st, aura: t.aura };
    t.held = (t.held || []).filter(e => !e.dead && e.held === t);
    const spd = speedMul(t);

    if (fx.saw_dps) {   // Bloudící zkáza: jen pila
      every('saw', 0.2, () => { for (const e of enemiesNear(v.x, v.y, fx.saw_radius || 62)) hitEnemy(e, fx.saw_dps * 0.2 * (1 + (t.rage || 0)), 'normal', hitOpts(t)); });
      for (const e of enemiesNear(v.x, v.y, (fx.saw_radius || 62) * 1.3)) slow(e, fx.hover_slow_pct || 0.25, G.time + 0.25);
      t.firedAt = G.time; return;
    }
    if (fx.hover) for (const e of enemiesNear(v.x, v.y, range * 0.9)) slow(e, fx.hover_slow_pct || 0.25, G.time + 0.25);

    const tgt = pickTarget(at, range);
    if (tgt) t.ang = DM.atan2(tgt.y - v.y, tgt.x - v.x);
    t.sucking = !!tgt;
    const cone = tgt ? slizosavCone(t, v, range) : [];
    for (const e of cone) slow(e, isBoss(e) ? fx.pull_slow_pct * 0.3 : fx.pull_slow_pct, G.time + 0.25);

    slizosavBosses(t, v, at, dt, every, range);

    if (fx.molten_interval) every('molten', fx.molten_interval / spd, () => {
      const e = pickTarget(at, range * 1.5); if (!e) return;
      scrapCube(t, v, e, fx.molten_damage, 46, 'moltenCube', p => {
        G.zones.push({ kind: 'fire', x: p.x, y: p.y, r: 34, dps: fx.molten_dps || 30, slow: 0.35, pierce: 30, until: G.time + 4, type: 'normal', src: t });
        for (const b of enemiesNear(p.x, p.y, 50)) if (isBoss(b) && b.def.id !== 'prastary_kral_slizu' && b.hp / b.maxHp < (fx.execute_boss_pct || 0)) hitEnemy(b, b.hp + 0.01, 'true', { src: t });
      });
    });

    if (fx.chomp) {   // Šrotožrout: nic nedrží, strhává vrstvy na dálku
      every('chomp', t.st.interval * 1.2 / spd, () => {
        let n = 0;
        for (const e of cone) {
          if (n++ >= (fx.chomp_targets || 12)) break;
          if (fx.strip_camo_on_hit) e.revealed = true;
          if (fx.strip_regrow) e.regrow = false;
          if (fx.strip_lead && !isBoss(e)) { e.armored = false; e.stripLeadKids = true; }
          const before = t.dmgDone || 0;
          hitEnemy(e, effDamage(t), t.st.type, hitOpts(t));
          t.scrap = Math.min(fx.scrap_cap || 250, (t.scrap || 0) + (t.dmgDone || 0) - before);
        }
        if (n) t.firedAt = G.time;
      });
      return;
    }
    // vcucnout dalšího
    every('pull', (fx.pull_interval || 0.3) / spd, () => {
      if (t.held.filter(e => !isBoss(e)).length >= (fx.capacity || 6)) return;
      const e = cone.find(x => !isBoss(x) && !x.held && !(x.noPull > G.time) && canDamage(x, t.st.type, hitOpts(t)));
      if (!e) return;
      e.held = t; e.heldAt = G.time; t.held.push(e); t.firedAt = G.time;
      addFx({ kind: 'shrink', x: e.x, y: e.y, r: e.def.r, dur: 0.25 });
    });
    // drtí jednoho po druhém a pak ho vyfoukne zpátky na cestu
    every('shred', t.st.interval / spd, () => {
      const e = t.held.find(x => !isBoss(x)); if (!e) return;
      x2Release(e, 1.4);
      const before = G.enemies.length;
      hitEnemy(e, effDamage(t), t.st.type, hitOpts(t));
      for (let i = before; i < G.enemies.length; i++) G.enemies[i].noPull = G.time + 0.7;   // vyfouknuté vrstvy chvíli nejde nasát
    });
  },
});

function strelecMarked(t) {   // označené slizáky zasáhne střelec kdekoli
  if (!t.fx.burst) return null;
  let best = null, bv = -1;
  for (const e of G.enemies) if (!e.dead && e.markUntil > G.time && !e.held && visibleTo(e, t)) { const v = progressOf(e); if (v > bv) { bv = v; best = e; } }
  return best;
}
function strelecShot(t, e, range) {
  const fx = t.fx, far = Math.min(1, DM.hypot(e.x - t.x, e.y - t.y) / range);
  aimAt(t, e); t.firedAt = G.time;
  let dmg = effDamage(t), crit = false;
  if (fx.crit_far_chance && simRnd() < fx.crit_far_chance * far) { dmg *= fx.crit_multiplier || 3; crit = true; }
  const gold = t.up[1] >= 5;
  const side = (fx.burst || 1) >= 12 ? ((t.shots++ % 2) ? 5 : -5) : 0;
  fireProj(t, e, { x: t.x - DM.sin(t.ang) * side, y: t.y + DM.cos(t.ang) * side, spd: 900, dist: Math.max(range * 1.25, DM.hypot(e.x - t.x, e.y - t.y) + 60) * (gold ? 1.6 : 1), dmg, kind: gold ? 'bulletGold' : 'bullet', r: gold ? 15 : 6,
    onHit: (p, x) => {
      if (crit) addFx({ kind: 'sealbreak', x: x.x, y: x.y, r: 4, dur: 0.2 });
      if (fx.burn_dps && !x.dead) x.burn = { dps: fx.burn_dps, until: G.time + (fx.burn_duration || 3), src: t };
      if (fx.mark_on_hit && !x.dead) markEnemy(x, fx);
    } });
}

/* ── Šíp strážce nebes ─────────────────────────────────────────── */
function skyDamage(t, x) {
  const fx = t.fx;
  let d = effDamage(t);
  if (fx.damage_per_range) d += Math.max(0, Math.floor((effRange(t) - (fx.damage_range_from || 192)) / fx.damage_per_range));
  if (x && x2Frozen(x)) {
    d += fx.frozen_damage || 0;
    if (fx.frozen_near_bonus) d += Math.min(5, Math.floor(enemiesNear(t.x, t.y, effRange(t)).filter(x2Frozen).length / 3));
    d *= fx.frozen_mult || 1;
  }
  return d;
}
function skyArrow(t, e, o) {
  const fx = t.fx, far = t.mode === 'lighthouse' && fx.stance_toggle, bolt = t.st.type === 'energy';
  const prc = Math.round(effPierce(t) * (t.icePrcUntil > G.time ? 1 + (fx.frozen_kill_pierce_pct || 0.5) : 1));
  const hit = { shatter: !!fx.hits_frozen || bolt };
  const spent = p => { if (fx.storm_rods && !o.child) addRod(t, p.x, p.y); };
  const base = { x: o.x, y: o.y, ang: o.ang, spd: projSpeed(t, fx.projectile_speed || 520) * (far ? 1.15 : 1), src: t, r: 7, tgt: e, hits: o.hits, homing: !!(far || comboOn(e, 'l')), drag: far ? 0 : 0.9, kind: fx.combo_ice || t.up[2] >= 3 ? 'skyIce' : bolt ? 'skyBolt' : 'skyArrow' };
  if (fx.arc_radius) {   // Hromový oblouk: vybuchne u cíle, dál = větší výbuch
    const d = Math.min(o.range * 1.2, DM.hypot(e.x - o.x, e.y - o.y) + 4), k = 1 + (fx.arc_grow_pct || 0.8) * Math.min(1, d / o.range);
    shoot({ ...base, drag: 0, homing: false, dist: d, lob: true, onBurst: p => {
      const near = enemiesNear(p.x, p.y, fx.arc_radius * k).sort((a, b) => progressOf(b) - progressOf(a)).slice(0, Math.round((prc + 2) * k));
      addFx({ kind: 'ring', x: p.x, y: p.y, r: fx.arc_radius * k, dur: 0.25, col: '#93c5fd' });
      for (const x of near) { if (hitEnemy(x, skyDamage(t, x), t.st.type, hitOpts(t, { ...hit, aoe: true }))) skyHit(t, x, p, o); }
      spent(p);
    } });
    return;
  }
  const p = shoot({ ...base, dist: o.range * (o.child ? 0.8 : 1.25), dmg: x => skyDamage(t, x), type: t.st.type, pierce: prc, hit, onHit: (q, x) => { if (x.immuneFlash !== G.time) skyHit(t, x, q, o); } });
  p.onEnd = spent;
}
function skyHit(t, x, p, o) {
  const fx = t.fx, first = !p.firstHit; p.firstHit = true;
  t.stacks = Math.min(fx.stack_max || 10, (t.stacks || 0) + 1); t.stackUntil = G.time + 2;
  if (fx.shatter_weak && x2Frozen(x) && !x.dead && !isBoss(x) && x.def.hp <= 1) hitEnemy(x, x.hp + 0.01, 'true', { src: t });
  if (first && fx.first_slow_pct && !isBoss(x)) slow(x, fx.first_slow_pct, G.time + 1.5);
  if (o.child) return;   // rozdělené šípy kombo neposouvají
  if (fx.combo_wind) {
    const n = comboHit(x, 'w'); x.comboKnock = fx.combo_knock || 9;
    if (n === 3) for (let i = 0; i < (fx.split_count || 2); i++) skyArrow(t, x, { ang: p.ang + (i - ((fx.split_count || 2) - 1) / 2) * 0.55, x: x.x, y: x.y, range: effRange(t), child: true, hits: new Set([x]) });
    if (n % 4 === 0 && !G.movers.some(m => m.kind === 'vortex' && m.src === t)) G.movers.push({ kind: 'vortex', x: x.x, y: x.y, until: G.time + 2.2, r: 28, pierce: 14, src: t, hits: new Set() });
  }
  if (fx.combo_bolt) {
    const n = comboHit(x, 'l'); x.comboSrc = t;
    if (n % 4 === 0 && !x.dead) {
      hitEnemy(x, fx.combo_hit_damage || 10, t.st.type, hitOpts(t, { aoe: true }));
      addFx({ kind: 'zap', x: x.x, y: x.y - 40, tx: x.x, ty: x.y, dur: 0.2, col: '#fde047' });
      if (x.dead) return;
      if (!isBoss(x)) stun(x, fx.combo_stun || 2);
      else if (!(x.boltStunAt > G.time)) { x.boltStunAt = G.time + 4; stun(x, fx.combo_stun_boss || 0.6); }
    }
  }
  if (fx.combo_ice) {
    const n = comboHit(x, 'i');
    if (fx.combo_slow_boss_pct && isBoss(x)) slow(x, fx.combo_slow_boss_pct, G.time + 2);
    if (n === 3) for (const y of enemiesNear(x.x, x.y, 60)) if (!isBoss(y) || fx.combo_slow_boss_pct) slow(y, 0.3, G.time + 2);
    if (n % 4 === 0) {
      const k = fx.ice_shards || 6;
      for (let i = 0; i < k; i++) shoot({ x: x.x, y: x.y, ang: i / k * 6.283, spd: 420, dist: 95, dmg: fx.ice_shard_damage || 2, type: 'normal', pierce: 2, src: t, kind: 'icicle', r: 5, hits: new Set([x]), onHit: (q, y) => { if (!isBoss(y) && !y.dead) freeze(y, 1, t); } });
    }
  }
}
function addRod(t, x, y) {   // hromosvod ze zabodnutého šípu
  const mine = G.movers.filter(m => m.kind === 'rod' && m.src === t);
  if (mine.length >= 8) mine[0].dead = true;
  G.movers.push({ kind: 'rod', x, y, until: G.time + 8, src: t, acc: 0 });
}

/* ── Slizosav ──────────────────────────────────────────────────── */
function slizosavPos(t) { return t.vac || (t.vac = { x: t.x, y: t.y }); }
function slizosavMove(t, v, dt) {
  const fx = t.fx, leash = fx.hover_leash || 190;
  if (t.rageUntil < G.time) t.rage = 0;
  let best = null, bv = -Infinity;
  for (const e of G.enemies) {
    if (e.dead || e.held || e.d < 0 || !visibleTo(e, t) || DM.hypot(e.x - t.x, e.y - t.y) > leash) continue;
    const d = DM.hypot(e.x - v.x, e.y - v.y), s = (t.target === 'close' ? 0 : t.target === 'last' ? -progressOf(e) * 900 : t.target === 'strong' ? Math.min(900, rbeOf(e.t)) : progressOf(e) * 900) - d;
    if (s > bv) { bv = s; best = e; }
  }
  const tx = best ? best.x : t.x, ty = best ? best.y : t.y, stop = best && !fx.saw_dps ? 42 : 2;
  const dx = tx - v.x, dy = ty - v.y, dd = DM.hypot(dx, dy);
  if (dd > stop) { const s = Math.min(dd - stop, (fx.hover_speed || 90) * (1 + (t.rage || 0)) * dt); v.x += dx / dd * s; v.y += dy / dd * s; }
  if (best && dd > 1) t.ang = DM.atan2(dy, dx);
}
function slizosavCone(t, v, range) {
  const half = (t.fx.cone_deg || 70) * Math.PI / 360;
  return enemiesNear(v.x, v.y, range).filter(e => {
    if (e.d < 0 || !visibleTo(e, t)) return false;
    if (DM.hypot(e.x - v.x, e.y - v.y) < 34) return true;
    let da = DM.atan2(e.y - v.y, e.x - v.x) - t.ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    return Math.abs(da) <= half;
  }).sort((a, b) => progressOf(b) - progressOf(a) || a.id - b.id);
}
function slizosavBosses(t, v, at, dt, every, range) {
  const fx = t.fx; if (!fx.boss_beam_dps) return;
  const R = range * (fx.boss_beam_range_mult || 1.5);
  const near = enemiesNear(v.x, v.y, R).filter(e => isBoss(e) && visibleTo(e, t)).sort((a, b) => progressOf(b) - progressOf(a) || a.id - b.id);
  const inside = t.held.filter(isBoss);
  if (fx.hold_bosses && inside.length < fx.hold_bosses) {
    const e = near.find(b => !(b.noPull > G.time) && !slowImmune(b) && b.def.id !== 'prastary_kral_slizu' && (fx.boss_hold_any || b.def.id === 'slizovy_obr' || b.def.id === 'kralovna_roje') && DM.hypot(b.x - v.x, b.y - v.y) <= range);
    if (e) { e.held = t; e.heldAt = G.time; t.held.push(e); addFx({ kind: 'shrink', x: e.x, y: e.y, r: e.def.r, dur: 0.5 }); }
  }
  every('bossdps', 0.25, () => {
    for (const e of t.held.filter(isBoss)) {
      if (G.time - e.heldAt >= (fx.boss_hold || 4)) { x2Release(e, 10); continue; }
      hitEnemy(e, (fx.boss_hold_dps || 130) * 0.25, 'normal', hitOpts(t));
    }
    const e = near.find(b => !b.held && !b.dead); if (!e) return;
    addFx({ kind: 'beam', x: v.x, y: v.y, tx: e.x, ty: e.y, dur: 0.26, col: '#a855f7' });
    if (!t.sucking) t.ang = DM.atan2(e.y - v.y, e.x - v.x);
    hitEnemy(e, fx.boss_beam_dps * 0.25, 'normal', hitOpts(t)); t.firedAt = G.time;
  });
}
// Pustí slizáka zpátky na cestu tam, kde byl vcucnutý
function x2Release(e, wait) {
  e.held = null; e.noPull = G.time + wait;
  const q = posAt(G.paths[e.path], e.d); e.x = q.x; e.y = q.y;
}
function scrapCube(t, v, e, dmg, r, kind, after) {
  const d = Math.max(1, DM.hypot(e.x - v.x, e.y - v.y));
  shoot({ x: v.x, y: v.y, ang: DM.atan2(e.y - v.y, e.x - v.x), spd: 460, dist: d, lob: true, arc: true, r: 10, kind, src: t,
    onBurst: p => { explode(p.x, p.y, r, dmg, 'normal', 40, t, { kind: kind === 'moltenCube' ? 'boomFire' : 'boom' }); after?.(p); } });
}

/* ── Háčky, které volá engine ──────────────────────────────────── */
function x2Speed(t) {
  const fx = t.fx || {}; let m = 0;
  if (t.type === 'toulavy_strelec') {
    if (fx.far_speed_pct) m += pctv(fx.far_speed_pct) * (t.tgtDist || 0);
    if (fx.few_speed_pct) {   // počet slizáků v dosahu se přepočítá 5× za sekundu
      if (!(t.fewAt > G.time)) { t.fewAt = G.time + 0.2; t.fewN = enemiesNear(t.x, t.y, effRange(t)).length; }
      m += pctv(fx.few_speed_pct) * Math.max(0, 1 - Math.max(0, t.fewN - 1) / (fx.few_max_count || 10));
    }
    if (fx.alone_speed_pct) m += Math.max(0, pctv(fx.alone_speed_pct) - pctv(fx.alone_loss_pct || 10) * (t.nearN || 0));
    if (fx.leak_speed_pct && G.leakAt != null && G.time - G.leakAt < (fx.leak_speed_duration || 8)) m += pctv(fx.leak_speed_pct);
  } else if (t.type === 'strazce_nebes') {
    m += (t.stacks || 0) * pctv(fx.stack_pct || 5);
    if (t.mode === 'lighthouse' && fx.stance_toggle) m -= 0.2;
  } else if (t.type === 'trpaslici_slizosav') m += t.rage || 0;
  else if (fx.speed_far_pct) {   // Strážce horizontu: čím dál slizáci dojdou, tím rychleji střílí
    if (!(t.farAt > G.time)) { t.farAt = G.time + 0.2; t.farP = 0; for (const e of G.enemies) if (!e.dead && e.d > 0) t.farP = Math.max(t.farP, progressOf(e)); }
    m += t.farP * fx.speed_far_pct;
    if (G.leakAt != null && G.time - G.leakAt < (fx.leak_rage_duration || 7)) m += fx.leak_rage_pct || 1;
  }
  return m;
}
function x2Auras() {
  for (const t of G.towers) {
    t.aura.rngPx = 0;
    if (t.type === 'toulavy_strelec') t.nearN = G.towers.filter(o => o !== t && DM.hypot(o.x - t.x, o.y - t.y) <= 120).length;
    let n = 0;
    for (const h of G.towers) if (h !== t && h.fx.near_range && n < 3 && DM.hypot(h.x - t.x, h.y - t.y) <= h.st.range && (maxTier(h) >= 4 || maxTier(t) <= maxTier(h) + 1)) { n++; t.aura.rngPx += h.fx.near_range; }
    if (t.mode === 'lighthouse' && t.fx.stance_toggle) t.aura.rng += 0.25;
    if (t.aimUntil > G.time) { t.aura.rng += 0.25; t.aura.camo = true; }
  }
}
function x2Leak(e, n) {
  if (!(n = x4Leak(e, n))) return 0;   // Mstitel: po ztrátě životů berou běžní slizáci chvíli jen 1 život
  const on = G.leakShield > G.time, sh = G.towers.reduce((m, t) => Math.max(m, t.fx.leak_shield || 0), 0);
  G.leakAt = G.time;
  for (const t of G.towers) if (t.fx.bomb_storm_damage && !(t.stormAt > G.time)) {   // Kobercové bombardování
    t.stormAt = G.time + (t.fx.bomb_storm_cooldown || 45);
    addFx({ kind: 'carpet', dur: 0.8 });
    G.later.push({ at: G.time + 0.25, fn: () => { for (const x of [...G.enemies]) if (!x.dead && x.d > 0) hitEnemy(x, t.fx.bomb_storm_damage || 1000, 'normal', hitOpts(t, { aoe: true })); } });
  }
  if (!on && sh) { G.leakShield = G.time + sh; return n; }
  return on && !isBoss(e) ? 1 : n;
}
// Vcucnutý slizák stojí uvnitř stroje; když věž zmizí, vrátí se na cestu
function x2Held(e) {
  const t = e.held;
  if (!G.towers.includes(t) || t.fx.chomp || t.fx.saw_dps) { x2Release(e, 1); return false; }
  const v = slizosavPos(t); e.x = v.x; e.y = v.y; e.lastHit = G.time;
  return true;
}
function x2Hit(e, type, o) {
  if (type === 'sharp' && !e.dead && comboOn(e, 'l') && !(e.chainAt > G.time) && e.comboSrc) {   // Bouřný vodič: ostrý zásah spustí řetěz
    e.chainAt = G.time + 0.4;
    const s = e.comboSrc, d = s.up[1] >= 5 ? 14 : s.up[1] >= 4 ? 4 : 2;
    bounceFrom(s, e.x, e.y, e, 4, d, 'energy', new Set([e]), 90);
  }
}
function x2Kill(e, o) {
  if (e.shardSrc && frozen(e) && G.projs.length < 500) {   // Ledové střepy
    const s = e.shardSrc, n = s.fx.frozen_shards || 3, a0 = simRnd() * 6.283;
    for (let i = 0; i < n; i++) shoot({ x: e.x, y: e.y, ang: a0 + i / n * 6.283, spd: 420, dist: 80, dmg: s.fx.frozen_shard_damage || 2, type: 'sharp', pierce: 2, src: s, kind: 'icicle', r: 5, hits: new Set([e]) });
  }
  const t = o.src; if (!t || !t.fx) return;
  if (t.type === 'trpaslici_slizosav' && t.fx.rage_per_kill_pct) { t.rage = Math.min(t.fx.rage_max_pct || 0.8, (t.rage || 0) + t.fx.rage_per_kill_pct); t.rageUntil = G.time + 3; }
  if (t.type === 'strazce_nebes' && x2Frozen(e)) {
    if (t.fx.frozen_kill_pierce_pct) t.icePrcUntil = G.time + 1;
    if (t.fx.ice_remains && !isBoss(e) && G.movers.filter(m => m.kind === 'remains').length < 25) G.movers.push({ kind: 'remains', x: e.x, y: e.y, until: G.time + 1.6, src: t });
  }
}
function x2Tick(dt) {
  x3Tick(dt);
  for (const e of G.enemies) {
    if (e.dead || e.held || !comboOn(e, 'w') || isBoss(e)) continue;
    e.windAcc = (e.windAcc || 0) + dt;
    if (e.windAcc >= 0.5) { e.windAcc = 0; if (canKnock(e)) e.d = Math.max(0, e.d - (e.comboKnock || 9)); }
  }
  for (const m of G.movers) {
    if (m.dead) continue;
    if (m.kind === 'vortex') {
      if (G.time > m.until || m.pierce <= 0) { m.dead = true; continue; }
      for (const e of enemiesNear(m.x, m.y, m.r)) if (!m.hits.has(e) && !isBoss(e) && canKnock(e) && m.pierce > 0) { m.hits.add(e); m.pierce--; e.d = Math.max(0, e.d - 60); }
    } else if (m.kind === 'rod') {
      if (G.time > m.until) { m.dead = true; continue; }
      m.acc += dt; if (m.acc < 0.5) continue; m.acc = 0;
      let n = 0;
      for (const e of enemiesNear(m.x, m.y, 48)) { if (n++ >= 4) break; addFx({ kind: 'zap', x: m.x, y: m.y, tx: e.x, ty: e.y, dur: 0.12, col: '#93c5fd' }); hitEnemy(e, m.src.fx.rod_damage || 14, 'energy', hitOpts(m.src, { aoe: true })); }
    } else if (m.kind === 'remains') {
      for (const e of enemiesNear(m.x, m.y, 30)) if (!isBoss(e)) slow(e, 0.3, G.time + 0.3);
      if (G.time > m.until) { m.dead = true; explode(m.x, m.y, 48, m.src.fx.remains_damage || 20, 'normal', 15, m.src, { kind: 'frost' }); }
    }
  }
}
function x2WaveEnd(t) {
  if (t.fx.scrap_cap && t.scrap >= 1) {
    const g = Math.round(t.scrap * (t.fx.scrap_value || 0.8)); t.scrap = 0;
    addGold(g); floatText(t.x, t.y - 26, '+' + g, '#facc15');
  }
}

/* ── Lučištník podle BTD6: koule, bratrstvo, kuše ──────────────── */
ATTACK.kralovsky_lucistnik = function (t, e) {
  const fx = t.fx, fan = t.fanUntil > G.time;
  aimAt(t, e); t.shots++;
  if (fx.spike_ball && !fan) {
    const k = fx.spike_ball;
    shoot({ x: t.x, y: t.y, ang: t.ang, spd: projSpeed(t, 420), dist: [700, 1000, 1500][k - 1], dmg: effDamage(t), type: t.st.type, pierce: effPierce(t), src: t, kind: k > 1 ? 'spikeBallBig' : 'spikeBall', r: [9, 13, 17][k - 1], wall: k + 1, onEnd: p => {
      if (fx.ball_split) for (let i = 0; i < fx.ball_split; i++) shoot({ x: p.x, y: p.y, ang: p.ang + i / fx.ball_split * 6.283, spd: 380, dist: 320, dmg: effDamage(t) / 2, type: t.st.type, pierce: 25, src: t, kind: 'spikeBall', r: 9, wall: 1 });
    } });
    return;
  }
  if (fan) {   // proměněný v mistra: jeden šíp po druhém
    t.cd = t.fanPow > 1 ? 0.03 : 0.06;   // 30 nebo 15 šípů za sekundu
    shoot({ x: t.x, y: t.y, ang: t.ang + (simRnd() - 0.5) * 0.06, spd: projSpeed(t, 800), dist: effRange(t) * 1.4, dmg: effDamage(t), type: t.fanPow > 1 && t.st.type === 'sharp' ? 'energy' : t.st.type, pierce: Math.max(effPierce(t), t.fanPow > 1 ? 5 : 2), src: t, kind: t.fanPow > 1 ? 'arrowLight' : 'arrow', r: 7 });
    return;
  }
  let crit = false;
  if (fx.crit_damage) {
    if (t.critAt == null) t.critAt = t.shots + fx.crit_every_min;
    if (t.shots >= t.critAt) { crit = true; t.critAt = t.shots + fx.crit_every_min + Math.floor(simRnd() * (fx.crit_every_max - fx.crit_every_min + 1)); }
  }
  const n = Math.max(1, Math.round(t.st.projectiles)), spread = (fx.spread_deg || 18) * Math.PI / 180, twin = fx.twin_bolts ? [-5, 5] : [0];
  for (const side of twin) for (let i = 0; i < n; i++) shoot({ x: t.x - DM.sin(t.ang) * side, y: t.y + DM.cos(t.ang) * side, ang: t.ang + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), spd: projSpeed(t, 640), dist: effRange(t) * 1.25, dmg: crit ? fx.crit_damage : effDamage(t), type: t.st.type, pierce: effPierce(t), src: t, kind: crit ? 'arrowCrit' : 'arrow', r: 7 });
};
// Odraz koule od okraje mapy a od překážek; po odrazu může zasáhnout stejné slizáky znovu
function x2Wall(p) {
  let hit = false;
  if ((p.x < 0 && p.vx < 0) || (p.x > TW && p.vx > 0)) { p.vx = -p.vx; hit = true; }
  if ((p.y < 0 && p.vy < 0) || (p.y > TH && p.vy > 0)) { p.vy = -p.vy; hit = true; }
  if (!hit) for (const o of G.map.obstacles || []) {
    if ((o.removed && !o.helper) || !inRect(p.x, p.y, 2, o)) continue;
    const cx = o.x + o.width / 2, cy = o.y + o.height / 2, kx = (p.x - cx) / o.width, ky = (p.y - cy) / o.height;
    if (Math.abs(kx) > Math.abs(ky)) { if (kx * p.vx < 0) { p.vx = -p.vx; hit = true; } } else if (ky * p.vy < 0) { p.vy = -p.vy; hit = true; }
    break;
  }
  if (!hit) return;
  p.ang = DM.atan2(p.vy, p.vx); p.hits = new Set();
  if (--p.wall <= 0) p.dist = Math.min(p.dist, p.trav + 250), p.wall = 0;
}
// Mistr zmenšování: nejsilnější slizáci v dosahu se změní v Kapičky slizu
const SHRINK_BOSS = new Set(['slizovy_obr', 'kralovna_roje']);
function x2Shrink(t) {
  const ok = e => !e.dead && e.d > 0 && e.t !== 'kapicka_slizu' && (!isBoss(e) || SHRINK_BOSS.has(e.t));
  const c = enemiesNear(t.x, t.y, effRange(t) + 60).filter(e => ok(e) && visibleTo(e, t)).sort((a, b) => (isBoss(b) - isBoss(a)) || rbeOf(b.t) - rbeOf(a.t) || a.id - b.id)[0];
  if (!c) return;
  for (const e of enemiesNear(c.x, c.y, t.fx.shrink_radius || 60).filter(ok).sort((a, b) => rbeOf(b.t) - rbeOf(a.t) || a.id - b.id).slice(0, t.fx.shrink_targets || 10)) {
    addFx({ kind: 'shrink', x: e.x, y: e.y, r: e.def.r, dur: 0.6 });
    t.dmgDone = (t.dmgDone || 0) + e.hp; e.dead = true;
    spawnEnemy('kapicka_slizu', e.path, e.d, [], { kid: true });
  }
}
// Velká akademie pohltí vlastní Zlaté doly v dosahu a vydělává podle jejich ceny
function x2Upgraded(t) {
  if (!t.fx.absorb_farms || t.absorbed != null) return;
  t.absorbed = 0;
  for (const o of G.towers.filter(o => o.type === 'zlaty_dul' && o.owner === t.owner && DM.hypot(o.x - t.x, o.y - t.y) <= t.st.range)) {
    t.absorbed += o.spent;
    if (o.bank > 0) addGold(o.bank);
    addFx({ kind: 'potion', x: o.x, y: o.y, tx: t.x, ty: t.y, dur: 0.6 }); addFx({ kind: 'sell', x: o.x, y: o.y, dur: 0.4 });
    G.towers = G.towers.filter(x => x !== o);
  }
  G.auraDirty = true;
}
const x2Income = t => Math.round((t.fx.base_income_per_wave || 0) + (t.absorbed || 0) * (t.fx.absorb_income_pct || 0) + x4Income(t));

Object.assign(ABILITY, {
  'kralovsky_lucistnik:2'(t, T) {
    const list = G.towers.filter(o => o.type === t.type).sort((a, b) => (b === t) - (a === t) || DM.hypot(a.x - t.x, a.y - t.y) - DM.hypot(b.x - t.x, b.y - t.y) || a.id - b.id).slice(0, (t.fx.fan_towers || 10) + 1);
    for (const o of list) { o.fanUntil = G.time + 15; o.fanPow = T >= 5 ? 2 : 1; addFx({ kind: 'levelup', x: o.x, y: o.y, dur: 0.8 }); }
  },
  'toulavy_strelec:2'(t, T) {
    const o = bestNeighbor(t, effRange(t));
    if (o) { o.aimUntil = G.time + 20; G.auraDirty = true; addFx({ kind: 'zap', x: t.x, y: t.y, tx: o.x, ty: o.y, dur: 0.4, col: '#facc15' }); floatText(o.x, o.y - 26, 'Zamířeno!', '#fde68a'); }
    if (T < 4) return !!o;
    const list = G.enemies.filter(e => !e.dead && e.d > 0).sort((a, b) => (isBoss(b) - isBoss(a)) || rbeOf(b.t) - rbeOf(a.t) || a.id - b.id).slice(0, t.fx.mark_count || 15);
    list.forEach(e => markEnemy(e, t.fx));
    return !!(o || list.length);
  },
  'strazce_nebes:2'(t, T) {
    for (const o of G.towers) if (DM.hypot(o.x - t.x, o.y - t.y) <= effRange(t)) o.chargeUntil = G.time + 9;
    addFx({ kind: 'horn', x: t.x, y: t.y, r: effRange(t), dur: 0.8, col: '#93c5fd' });
    if (T >= 5) {
      const rods = G.movers.filter(m => m.kind === 'rod' && m.src === t);
      rods.forEach((m, i) => { const q = rods[(i + 1) % rods.length]; if (q === m) return; addFx({ kind: 'beam', x: m.x, y: m.y, tx: q.x, ty: q.y, dur: 0.5, col: '#60a5fa' });
        for (const e of G.enemies) if (!e.dead && !e.held && distToSeg(e.x, e.y, m, q) < 24) hitEnemy(e, 120, 'energy', hitOpts(t, { aoe: true })); });
    }
  },
  'trpaslici_slizosav:2'(t) {
    const s = Math.floor(t.scrap || 0);
    if (t.mode === 'lighthouse') {   // Výkup
      if (s < 1) return false;
      const g = Math.round(s * (t.fx.scrap_value || 0.8) * 2); t.scrap = 0; addGold(g); floatText(t.x, t.y - 30, '+' + g + ' zl', '#facc15'); return;
    }
    const e = strongestEnemy(); if (!e) return false;
    t.scrap = 0; scrapCube(t, slizosavPos(t), e, (t.fx.cube_damage || 250) + s * (t.fx.cube_per_scrap || 3), 60, 'scrapCube');
  },
});

/* ── Kreslení doplňků nových věží ───────────────────────────────── */
// Textury přes TDS/TDSS.<id>Extra (jako v XR), v Kreslené vlastní tvary. Držené slizáky jsou vidět jako kuličky u stroje.
const XR2 = (() => {
  const TAU = Math.PI * 2;
  const ex = id => { const m = TR.gfx(); return (m === '2' && window.TDSS?.[id + 'Extra']) || (m !== '0' && typeof TDS !== 'undefined' && TDS[id + 'Extra']) || null; };
  const draw = (g, id, kind, x, y, ang, ts, s) => { const f = ex(id); if (f) f(g, kind, x, y, ang, ts, s); else { g.save(); g.translate(x, y); own(g, kind, ang, ts, s); g.restore(); } };
  function own(g, kind, ang, ts, s) {
    switch (kind) {
      case 'mark':
        g.rotate(ts / 900); g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.stroke();
        g.strokeStyle = '#ef4444'; g.lineWidth = 2.5; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(9, 0); g.lineTo(16, 0); g.stroke(); }
        break;
      case 'rod':
        g.fillStyle = 'rgba(96,165,250,.3)'; g.beginPath(); g.arc(0, 0, 10 + Math.sin(ts / 120) * 2, 0, TAU); g.fill();
        g.strokeStyle = '#0c4a6e'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, 4); g.lineTo(4, -13); g.stroke(); g.strokeStyle = '#facc15'; g.lineWidth = 1.8; g.stroke();
        g.fillStyle = '#93c5fd'; g.beginPath(); g.moveTo(4, -15); g.lineTo(9, -13); g.lineTo(5, -9); g.fill();
        break;
      case 'vortex':
        for (let i = 0; i < 3; i++) { g.strokeStyle = i % 2 ? '#ecfeff' : '#5eead4'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k < 11; k++) { const a = -ts / 140 + i * TAU / 3 + k * 0.25, r = 4 + k * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
        break;
      case 'remains':
        g.fillStyle = 'rgba(186,230,253,.5)'; g.beginPath(); g.ellipse(0, 2, 14, 9, 0, 0, TAU); g.fill();
        g.fillStyle = '#7dd3fc'; g.strokeStyle = '#0c4a6e'; g.lineWidth = 1; for (const [x, h] of [[-6, 8], [0, 12], [6, 8]]) { g.beginPath(); g.moveTo(x - 3, 3); g.lineTo(x, -h); g.lineTo(x + 3, 3); g.closePath(); g.fill(); g.stroke(); }
        break;
      case 'vac':
        g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(8, 14, 20, 11, 0, 0, TAU); g.fill();
        g.rotate(ang); TR.slizosav(g, 22, s.up, ts / 1000);
        break;
      case 'saw': {
        const R = s.r; g.rotate(ts / 110); g.strokeStyle = 'rgba(254,249,195,.85)'; g.fillStyle = 'rgba(253,224,71,.1)'; g.lineWidth = 2.5;
        g.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, q = i % 2 ? R * 0.85 : R; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke();
        break;
      }
      case 'suck': {
        const h = s.cone / 2; g.rotate(ang); g.fillStyle = 'rgba(167,243,208,.14)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, s.r, -h, h); g.closePath(); g.fill();
        g.lineWidth = 2; for (let i = 0; i < 3; i++) { const k = 1 - ((ts / 700 + i / 3) % 1); g.strokeStyle = 'rgba(236,253,245,' + (0.55 - k * 0.45) + ')'; g.beginPath(); g.arc(0, 0, Math.max(12, s.r * k), -h * 0.8, h * 0.8); g.stroke(); }
        break;
      }
    }
  }
  function ground(g, ts) {
    for (const m of G.movers) if (m.kind === 'rod' || m.kind === 'vortex' || m.kind === 'remains') draw(g, 'strazce_nebes', m.kind, m.x, m.y, 0, ts, {});
    for (const t of G.towers) if (t.type === 'trpaslici_slizosav' && t.sucking && !t.fx.saw_dps) { const v = t.vac || t; draw(g, 'trpaslici_slizosav', 'suck', v.x, v.y, t.ang || 0, ts, { r: effRange(t), cone: t.fx.cone_deg * Math.PI / 180 }); }
  }
  function air(g, ts) {
    for (const e of G.enemies) if (e.markUntil > G.time && !e.held && !e.dead) draw(g, 'toulavy_strelec', 'mark', e.x, e.y, 0, ts, {});
    for (const t of G.towers) {
      if (t.type !== 'trpaslici_slizosav') continue;
      const v = t.vac || t;
      if (t.fx.saw_dps) draw(g, 'trpaslici_slizosav', 'saw', v.x, v.y, 0, ts, { r: t.fx.saw_radius || 62 });
      if (t.fx.hover && t.vac) draw(g, 'trpaslici_slizosav', 'vac', v.x, v.y, t.ang || 0, ts, { up: t.up });
      (t.held || []).forEach((e, i) => {
        if (e.dead || e.held !== t) return;
        const a = ts / 500 + i * TAU / t.held.length, R = isBoss(e) ? 0 : 15;
        g.fillStyle = e.def.col || e.def.color || '#4ade80'; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1.2; g.beginPath(); g.arc(v.x + Math.cos(a) * R, v.y + Math.sin(a) * R, isBoss(e) ? 10 : 3.6, 0, TAU); g.fill(); g.stroke();
      });
    }
  }
  return { ground, air };
})();
