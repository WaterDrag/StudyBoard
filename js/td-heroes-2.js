// ═══ td-heroes-2.js — tři hrdinové s mechanikami podle BTD6 (data i logika, neprochází přes build-data.js):
// Šermířka Johana (Sauda), Sokolnice Běla (Etienne), Obr Matouš (Pat Fusty).
// Engine volá H2[id]: stats(L, st, ab) v recalcHero, tick(h, dt) v updateHero, card(h) po správné odpovědi,
// speed(h) k rychlosti; h2Auras() po aurách, h2Held(e) u slizáka v obrově sevření. Jen DM.* (co-op počítá u všech stejně).
{
  const XP = TD.heroes[0].levels.map(l => l.xp);
  const lv = (texts, k = 1) => texts.map((text, i) => ({ level: i + 1, xp: Math.round(XP[i] * k / 10) * 10, text }));
  TD.heroes.push(
    {
      id: 'sermirka_johana', name: 'Šermířka Johana', role: 'Bleskové seky nablízko. Od začátku vidí Duchslizy a umí proběhnout celou cestu.', col: '#be123c', ico: '⚔️',
      base: { cost: 600, range_px: 100, damage: 1, attack_interval_s: 0.45, pierce: 3, damage_type: 'sharp', can_see_camo: true, placement: 'land', radius_px: 19 },
      passive: { name: 'Zápal boje', description: 'Po každé správné odpovědi seká 6 s o 60 % rychleji.' },
      levels: lv([
        'Seká dvěma meči před sebe: 3 slizáky najednou za 1 poškození. Vidí průhledné Duchslizy.',
        'Jeden sek zasáhne 5 slizáků.',
        'Odemkne Schopnost 1: Skok s meči (skočí na slizáka kdekoli na mapě podle zvoleného zaměření a udělí okolí 20 poškození, králům 80. Meče tam zůstanou 5 s zabodnuté a dál zraňují. Cooldown 30 s).',
        'Králům dávají seky o 2 poškození víc.',
        'Seká rychleji (každých 0,41 s).',
        'Dosah se zvětší na 113 px.',
        'Jeden sek zasáhne 6 slizáků, umí zranit i zmrzlé a tuhým i omráčeným dává +1 poškození.',
        'Seká rychleji (každých 0,38 s).',
        'Seky mají 2 poškození a zasažení slizáci dál ztrácí sliz (1 poškození za sekundu po dobu 3 s).',
        'Odemkne Schopnost 2: Útok mečem (proběhne každou cestu od hradu až na začátek a udělí všem 25 poškození. Cooldown 45 s).',
        'Zpomaleným, omráčeným a zraněným slizákům dává +2 poškození.',
        'Skok s meči uděluje 40 poškození, králům 180.',
        'Seky projdou i železnou přilbou.',
        'Seky mají 3 poškození, seká mnohem rychleji (každých 0,27 s) a Útok mečem proběhne cestu dvakrát.',
        'Dosah se zvětší na 126 px. Skok s meči uděluje 80 poškození, králům 220.',
        'Útok mečem uděluje 120 poškození.',
        'Seky mají 4 poškození a zasáhnou 10 slizáků.',
        'Seká každých 0,2 s.',
        'Dorůstajícím, kamenným a průhledným slizákům dává +3 poškození.',
        'Útok mečem proběhne cestu třikrát za 220 poškození. Skok s meči uděluje 400 poškození, králům 540.',
      ]),
    },
    {
      id: 'sokolnice_bela', name: 'Sokolnice Běla', role: 'Sama neútočí, slizáky loví její sokoli po celé mapě.', col: '#b45309', ico: '🦅',
      base: { cost: 650, range_px: 180, damage: 1, attack_interval_s: 0.7, pierce: 2, damage_type: 'sharp', can_see_camo: false, placement: 'land', radius_px: 19 },
      passive: { name: 'Odměna pro sokola', description: 'Po každé správné odpovědi se každý sokol střemhlav vrhne na nejsilnějšího slizáka. Síla náletu roste s úrovní.' },
      levels: lv([
        'Vypustí sokola, který létá po celé mapě a metá ostrá pera (1 poškození, průraz 2).',
        'Věže v jejím dosahu mají o 10 % větší dostřel.',
        'Odemkne Schopnost 1: Sokolí hejno (na 18,5 s přiletí další 4 sokoli, s každou úrovní o půl sekundy déle. Cooldown 70 s).',
        'Pera mají průraz 3.',
        'Sokoli útočí rychleji a vidí průhledné Duchslizy.',
        'Cooldown Sokolího hejna klesá na 55 s.',
        'Létá s ní druhý sokol.',
        'Výr hlídá celou mapu: všechny věže vidí průhledné Duchslizy.',
        'Pera dávají králům o 1 poškození víc.',
        'Odemkne Schopnost 2: Obří orel (18 s krouží nad mapou a shazuje spršky výbušných per. Cooldown 90 s).',
        'Létá s ní třetí sokol a pera mají 2 poškození.',
        'Sokoli létají rychleji a pera mají průraz 6.',
        'Cooldown Obřího orla klesá na 75 s.',
        'Pera mají 3 poškození.',
        'Obří orel zůstane 20 s a jeho pera vybuchují dvakrát silněji.',
        'Dosah se zvětší na 260 px a věže v něm mají o 20 % větší dostřel. Pera mají průraz 9, cooldown Sokolího hejna je 50 s.',
        'Výbuchy orlích per jsou ještě silnější (7 poškození).',
        'Pera sokolů mají 4 poškození.',
        'Létá s ní čtvrtý sokol.',
        'Obří orel už neodletí. Schopnost na 20 s zvedne sílu jeho per z 10 na 30 poškození.',
      ]),
    },
    {
      id: 'obr_matous', name: 'Obr Matouš', role: 'Pomalé drtivé údery do okolí, posiluje věže a krále slizů rozmačká holýma rukama.', col: '#4d7c0f', ico: '👊',
      base: { cost: 800, range_px: 105, damage: 3, attack_interval_s: 1.1, pierce: 10, damage_type: 'normal', can_see_camo: false, placement: 'both', radius_px: 24 },
      passive: { name: 'Nával síly', description: 'Po každé správné odpovědi je příští úder obří: zasáhne větší okolí a omráčí slizáky na 2 s (krále na 1 s).' },
      levels: lv([
        'Praští slizáka pěstí (3 poškození) a otřes zraní až 10 dalších kolem (1 poškození). Smí stát na souši i ve vodě.',
        'Otřes zasáhne větší okolí.',
        'Odemkne Schopnost 1: Bojový řev (věže do 130 px dávají 8 s o 1 poškození víc. Cooldown 45 s).',
        'Udeří rychleji (každou sekundu).',
        'Každý pátý úder je plácnutí, které odhodí až 8 slizáků zpět po cestě.',
        'Údery slizáky krátce omráčí (0,25 s).',
        'Úder má 4 poškození, otřes 2 a zasáhne 20 slizáků.',
        'Udeří rychleji (každých 0,9 s).',
        'Dosah se zvětší na 118 px a Bojový řev přidává 2 poškození.',
        'Odemkne Schopnost 2: Drtivé sevření (popadne nejsilnějšího krále slizů poblíž, 4 s ho drtí a rozmačká. Na Prastarého krále nestačí. Cooldown 30 s).',
        'Úder má 6 poškození, otřes 4.',
        'Udeří rychleji (každých 0,75 s).',
        'Omráčení trvá 0,4 s a na okamžik funguje i na krále.',
        'Bojový řev přidává 3 poškození na 10 s a sahá do 170 px.',
        'Otřes zasáhne 30 slizáků a plácnutí jich odhodí až 20.',
        'Dosah se zvětší na 130 px a tuhým slizákům dává +8 poškození.',
        'Udeří rychleji (každých 0,6 s).',
        'Otřes zasáhne 40 slizáků.',
        'Úder má 12 poškození, otřes 9.',
        'Úder má 20 poškození, otřes 15. Drtivé sevření popadne až 4 krále najednou a ostatní slizáky poblíž omráčí na 5 s. Cooldown Bojového řevu je 30 s.',
      ], 1.425),   // jako v BTD6 potřebuje na úroveň víc zkušeností než ostatní
    },
  );
  for (const h of TD.heroes) HDEF[h.id] = h;
}

/* ── Společné ──────────────────────────────────────────────────── */
const H2_LEAP = { out: 0.35, stay: 0.75, back: 1.1 };   // skok: dopad, odraz zpět, návrat (s)
const H2_RUN = 1800;                                     // rychlost běhu po cestě (px/s)
const H2_HOLD = 4;                                       // jak dlouho obr drtí krále (s)
function h2Auras() {
  for (const h of allHeroes()) {
    if (h.id !== 'sokolnice_bela') continue;
    for (const t of G.towers) {
      if (h.level >= 8) t.aura.camo = true;
      if (h.level >= 2 && DM.hypot(h.x - t.x, h.y - t.y) <= h.st.range) t.aura.rng += h.level >= 16 ? 0.2 : 0.1;
    }
  }
}
const h2Hurt = e => e.slowUntil > G.time || stunned(e) || frozen(e) || (e.acid && e.acid.until > G.time) || (e.burn && e.burn.until > G.time);
const h2Opts = (h, extra) => ({ src: h, boss: h.st.boss || 0, heavy: h.st.heavy || 0, ...extra });
// Slizák v obrově sevření visí před ním a nehýbe se
function h2Held(e) {
  const h = e.held;
  if (!h.squeeze || !h.squeeze.list.includes(e)) { x2Release(e, 0); return false; }
  e.x = h.x + DM.cos(h.ang) * h.r; e.y = h.y + DM.sin(h.ang) * h.r; e.lastHit = G.time;
  return true;
}

const H2 = {
  /* ── Šermířka Johana ─────────────────────────────────────────── */
  sermirka_johana: {
    stats(L, st, ab) {
      st.camo = true;
      st.range = L >= 15 ? 126 : L >= 6 ? 113 : 100;
      st.damage = L >= 17 ? 4 : L >= 14 ? 3 : L >= 9 ? 2 : 1;
      st.pierce = L >= 17 ? 10 : L >= 7 ? 6 : L >= 2 ? 5 : 3;
      st.interval = L >= 18 ? 0.2 : L >= 14 ? 0.27 : L >= 8 ? 0.38 : L >= 5 ? 0.41 : 0.45;
      st.boss = L >= 4 ? 2 : 0; st.heavy = L >= 7 ? 1 : 0;
      if (L >= 13) st.type = 'normal';
      if (L >= 3) ab.push({ key: 'johana1', name: 'Skok s meči', cd: 30 });
      if (L >= 10) ab.push({ key: 'johana2', name: 'Útok mečem', cd: 45 });
    },
    speed: h => (h.hasteUntil > G.time ? 0.6 : 0),
    card(h) { h.hasteUntil = G.time + 6; addFx({ kind: 'ring', x: h.x, y: h.y, r: 34, dur: 0.4 }); },
    tick(h, dt) {
      if (h.swords) {   // zabodnuté meče po skoku
        const s = h.swords;
        if (G.time > s.until) h.swords = null;
        else { s.acc += dt; if (s.acc >= 0.4) { s.acc = 0; for (const e of enemiesNear(s.x, s.y, 46)) if (!e.flying) hitEnemy(e, s.dmg, 'normal', h2Opts(h, { aoe: true })); } }
      }
      if (h.leap) { this.leap(h); return; }
      if (h.charge) { this.charge(h, dt); return; }
      if (h.cd > 0) return;
      const t = pickTarget(h, h.st.range); if (!t) return;
      h.cd = Math.max(0, h.cd + h.st.interval); aimAt(h, t); h.side = h.side === 1 ? -1 : 1;
      addFx({ kind: 'slash', x: h.x, y: h.y, ang: h.ang, side: h.side, r: h.st.range, dur: 0.16, hot: h.hasteUntil > G.time });
      let n = 0;
      for (const e of enemiesNear(h.x, h.y, h.st.range).filter(e => visibleTo(e, h)).sort((a, b) => progressOf(b) - progressOf(a) || a.id - b.id)) {
        if (e !== t) { let da = DM.atan2(e.y - h.y, e.x - h.x) - h.ang; while (da > Math.PI) da -= 6.2831853; while (da < -Math.PI) da += 6.2831853; if (Math.abs(da) > 1.05) continue; }
        if (n++ >= h.st.pierce) break;
        this.cut(h, e, h.st.damage);
      }
    },
    cut(h, e, dmg) {
      const L = h.level;
      if (L >= 7 && (stunned(e) || frozen(e))) dmg += 1;
      if (L >= 11 && h2Hurt(e)) dmg += 2;
      if (L >= 19 && (e.regrow || e.fort || e.camo)) dmg += 3;
      const ok = hitEnemy(e, dmg, h.st.type, h2Opts(h, { shatter: L >= 7 }));
      if (ok && L >= 9 && !e.dead && !(e.acid && e.acid.until > G.time && e.acid.dps > 1)) e.acid = { dps: 1, until: G.time + 3, src: h };
    },
    leap(h) {
      const l = h.leap, t = G.time - l.t0, go = (ax, ay, bx, by, k) => { h.pos = { x: ax + (bx - ax) * k, y: ay + (by - ay) * k - DM.sin(Math.PI * k) * 46, ang: h.ang }; };
      if (t < H2_LEAP.out) return go(h.x, h.y, l.x, l.y, t / H2_LEAP.out);
      if (!l.hit) {
        l.hit = true; const L = h.level;
        explode(l.x, l.y, 62, L >= 20 ? 400 : L >= 15 ? 80 : L >= 12 ? 40 : 20, 'normal', 40, h, { kind: 'boom', hit: { boss: L >= 20 ? 140 : L >= 15 ? 140 : L >= 12 ? 140 : 60 } });
        h.swords = { x: l.x, y: l.y, acc: 0, until: G.time + 5, dmg: L >= 20 ? 10 : L >= 15 ? 4 : L >= 12 ? 2 : 1 };
      }
      if (t < H2_LEAP.stay) { h.pos = { x: l.x, y: l.y, ang: h.ang }; return; }
      if (t < H2_LEAP.back) return go(l.x, l.y, h.x, h.y, (t - H2_LEAP.stay) / (H2_LEAP.back - H2_LEAP.stay));
      h.leap = null; h.pos = null;
    },
    charge(h, dt) {   // od hradu na začátek, postupně každou cestou
      const c = h.charge, P = G.paths[c.lane], from = c.d; c.d -= H2_RUN * dt;
      const L = h.level, dmg = L >= 20 ? 220 : L >= 16 ? 120 : 25;
      for (const e of [...G.enemies]) {
        if (e.dead || e.held || e.path !== c.lane || e.d <= 0 || e.d > from + 14 || e.d < c.d - 14 || c.hits.has(e)) continue;
        c.hits.add(e); hitEnemy(e, dmg, 'normal', h2Opts(h, { aoe: true }));
      }
      const q = posAt(P, Math.max(0, c.d)); h.pos = { x: q.x, y: q.y, ang: q.ang + Math.PI };
      c.fx += dt; if (c.fx > 0.04) { c.fx = 0; addFx({ kind: 'slash', x: q.x, y: q.y, ang: q.ang + Math.PI, side: c.fxn = -(c.fxn || 1), r: 44, dur: 0.3, hot: true }); }
      if (c.d > 0) return;
      if (++c.lane >= G.paths.length) { c.lane = 0; c.pass--; }
      if (c.pass <= 0) { h.charge = null; h.pos = null; return; }
      c.d = G.paths[c.lane].len; c.hits = new Set();
    },
  },

  /* ── Sokolnice Běla ──────────────────────────────────────────── */
  sokolnice_bela: {
    stats(L, st, ab) {
      st.range = L >= 16 ? 260 : 180; st.camo = L >= 5;
      st.damage = L >= 18 ? 4 : L >= 14 ? 3 : L >= 11 ? 2 : 1; st.boss = L >= 9 ? 1 : 0;
      st.pierce = L >= 16 ? 9 : L >= 12 ? 6 : L >= 4 ? 3 : 2;
      st.interval = L >= 5 ? 0.62 : 0.75;
      st.birds = L >= 19 ? 4 : L >= 11 ? 3 : L >= 7 ? 2 : 1;
      if (L >= 3) ab.push({ key: 'bela1', name: 'Sokolí hejno', cd: L >= 16 ? 50 : L >= 6 ? 55 : 70 });
      if (L >= 10) ab.push({ key: 'bela2', name: 'Obří orel', cd: L >= 13 ? 75 : 90 });
    },
    card(h) {
      const e = strongestOf(h); if (!e) return;
      for (const b of (h.birds || []).slice(0, h.st.birds)) addFx({ kind: 'dive', x: b.x, y: b.y, tx: e.x, ty: e.y, dur: 0.3 });
      explode(e.x, e.y, 42, (6 + h.level * 3) * h.st.birds, 'normal', 8, h, { kind: 'boomSmall' });
    },
    tick(h, dt) {
      const B = h.birds || (h.birds = []), n = h.st.birds + (h.swarmUntil > G.time ? 4 : 0);
      while (B.length < n) { const a = B.length * 2.1; B.push({ x: h.x, y: h.y, ang: a, cd: B.length * 0.07 }); }
      B.length = n;
      B.forEach((b, i) => {
        const e = pickTarget({ x: b.x, y: b.y, st: h.st, aura: h.aura, target: i ? ['first', 'strong', 'close', 'last'][i % 4] : h.target }, 9999);
        const d = h2Fly(h, b, e, i, dt, h.level >= 12 ? 250 : 200);
        if (i === 0) h.ang = DM.atan2(b.y - h.y, b.x - h.x);
        b.cd -= dt * speedMul(h);
        if (e && b.cd <= 0 && d < 190) {
          b.cd = h.st.interval * (i < h.st.birds ? 1 : 4);   // hejno jen vypomáhá, střílí pomaleji
          shoot({ x: b.x, y: b.y, ang: DM.atan2(e.y - b.y, e.x - b.x), spd: 620, dist: 240, dmg: h.st.damage, type: 'sharp', pierce: h.st.pierce, src: h, hit: { boss: h.st.boss }, kind: 'gryfDart', r: 7 });
        }
      });
      const on = h.eagleUntil > G.time, L = h.level;
      if (!on && L < 20) { h.eagle = null; return; }
      const E = h.eagle || (h.eagle = { x: h.x, y: h.y, ang: -Math.PI / 2, cd: 0.4 });
      const e = pickTarget({ x: E.x, y: E.y, st: { camo: true }, target: 'strong' }, 9999), d = h2Fly(h, E, e, 5, dt, 150);
      E.cd -= dt * speedMul(h);
      if (!e || E.cd > 0 || d > 210) return;
      E.cd = 0.9;
      const a0 = DM.atan2(e.y - E.y, e.x - E.x), dmg = on ? (L >= 20 ? 30 : L >= 17 ? 7 : L >= 15 ? 4 : 2) : 10;
      for (let i = 0; i < 4; i++) shoot({ x: E.x, y: E.y, ang: a0 + (i - 1.5) * 0.2, spd: 440, dist: 260, lob: true, r: 8, kind: 'gryfDart', src: h,
        onBurst: p => explode(p.x, p.y, 30, dmg, 'explosion', L >= 15 ? 30 : 25, h, { kind: 'boomSmall' }) });
    },
  },

  /* ── Obr Matouš ──────────────────────────────────────────────── */
  obr_matous: {
    stats(L, st, ab) {
      st.range = L >= 16 ? 130 : L >= 9 ? 118 : 105;
      st.damage = L >= 20 ? 20 : L >= 19 ? 12 : L >= 11 ? 6 : L >= 7 ? 4 : 3;
      st.splash = L >= 20 ? 15 : L >= 19 ? 9 : L >= 11 ? 4 : L >= 7 ? 2 : 1;
      st.pierce = L >= 18 ? 40 : L >= 15 ? 30 : L >= 7 ? 20 : 10;
      st.interval = L >= 17 ? 0.6 : L >= 12 ? 0.75 : L >= 8 ? 0.9 : L >= 4 ? 1 : 1.1;
      st.area = L >= 2 ? 58 : 46; st.heavy = L >= 16 ? 8 : 2;
      st.stun = L >= 13 ? 0.4 : L >= 6 ? 0.25 : 0;
      if (L >= 3) ab.push({ key: 'matous1', name: 'Bojový řev', cd: L >= 20 ? 30 : 45 });
      if (L >= 10) ab.push({ key: 'matous2', name: 'Drtivé sevření', cd: 30 });
    },
    card(h) { h.bigHit = true; addFx({ kind: 'levelup', x: h.x, y: h.y, dur: 0.6 }); },
    tick(h) {
      if (h.squeeze) { if (G.time >= h.squeeze.until) this.crush(h); return; }
      if (h.cd > 0) return;
      const t = pickTarget(h, h.st.range); if (!t) return;
      h.cd = Math.max(0, h.cd + h.st.interval); aimAt(h, t); h.firedAt = G.time; h.shots++;
      const L = h.level, big = h.bigHit; h.bigHit = false;
      const x = t.x, y = t.y, r = h.st.area * (big ? 1.5 : 1);
      hitEnemy(t, h.st.damage * (big ? 2 : 1), 'normal', h2Opts(h));
      addFx({ kind: 'slam', x, y, r, dur: 0.3, big });
      let n = 0, pushed = 0; const slap = L >= 5 && h.shots % 5 === 0;
      for (const e of enemiesNear(x, y, r).sort((a, b) => progressOf(b) - progressOf(a) || a.id - b.id)) {
        if (n++ >= h.st.pierce) break;
        hitEnemy(e, h.st.splash * (big ? 2 : 1), 'normal', h2Opts(h, { aoe: true }));
        if (e.dead) continue;
        if (big) stun(e, isBoss(e) ? 1 : 2);
        else if (h.st.stun) {
          if (!isBoss(e)) stun(e, h.st.stun);
          else if (L >= 13 && !(e.slamAt > G.time)) { e.slamAt = G.time + 2; stun(e, 0.25); }   // krále jen občas, ať nestojí pořád
        }
        if (slap && canKnock(e) && pushed < (L >= 15 ? 20 : 8)) { pushed++; e.d = Math.max(0, e.d - 50); }
      }
    },
    crush(h) {
      const list = h.squeeze.list; h.squeeze = null; h.cd = 1;
      for (const e of list) {
        if (e.dead) continue;
        x2Release(e, 0); e.squeezed = true;   // vypadlí slizáci jsou na chvíli omráčení a bez kamene (killEnemy)
        h.dmgDone += Math.max(0, e.hp); killEnemy(e, 0, 'true', { src: h });
      }
      addFx({ kind: 'slam', x: h.x + DM.cos(h.ang) * h.r, y: h.y + DM.sin(h.ang) * h.r, r: 70, dur: 0.4, big: true });
    },
  },
};
function strongestOf(h) {
  let best = null, bv = -1;
  for (const e of G.enemies) if (!e.dead && e.d > 0 && visibleTo(e, h)) { const v = (isBoss(e) ? 1e6 : 0) + e.hp + rbeOf(e.t); if (v > bv) { bv = v; best = e; } }
  return best;
}
// Let za cílem; bez cíle krouží kolem Běly. Vrací vzdálenost k cíli.
function h2Fly(h, b, e, i, dt, spd) {
  const gx = e ? e.x : h.x + DM.cos(G.time * 1.3 + i * 2.1) * 62, gy = e ? e.y : h.y + DM.sin(G.time * 1.3 + i * 2.1) * 62, d = DM.hypot(gx - b.x, gy - b.y);
  let da = DM.atan2(gy - b.y, gx - b.x) - b.ang; while (da > Math.PI) da -= 6.2831853; while (da < -Math.PI) da += 6.2831853;
  const turn = (d < 45 ? 1 : 4.4) * dt; b.ang += Math.max(-turn, Math.min(turn, da));
  b.x += DM.cos(b.ang) * spd * dt; b.y += DM.sin(b.ang) * spd * dt;
  return d;
}

Object.assign(HERO_ABILITY, {
  johana1(h) {
    if (h.leap || h.charge) return false;
    const e = pickTarget(h, 9999); if (!e) return false;
    aimAt(h, e); h.leap = { x: e.x, y: e.y, t0: G.time };
  },
  johana2(h) {
    if (h.leap || h.charge || !G.enemies.some(e => !e.dead && e.d > 0)) return false;
    h.charge = { lane: 0, pass: h.level >= 20 ? 3 : h.level >= 14 ? 2 : 1, d: G.paths[0].len, hits: new Set(), fx: 0 };
  },
  bela1(h) { h.swarmUntil = G.time + 18.5 + (h.level - 3) * 0.5; },
  bela2(h) { h.eagleUntil = G.time + (h.level >= 15 ? 20 : 18); },
  matous1(h) {
    const L = h.level, r = L >= 14 ? 170 : 130, dmg = L >= 14 ? 3 : L >= 9 ? 2 : 1, until = G.time + (L >= 14 ? 10 : 8);
    for (const t of G.towers) if (DM.hypot(t.x - h.x, t.y - h.y) <= r) { t.roarUntil = until; t.roarDmg = dmg; }
    addFx({ kind: 'horn', x: h.x, y: h.y, r, dur: 0.9 });
  },
  matous2(h) {
    const L = h.level, near = G.enemies.filter(e => !e.dead && e.d > 0 && visibleTo(e, h) && DM.hypot(e.x - h.x, e.y - h.y) <= h.st.range + 40);
    const list = near.filter(e => isBoss(e) && !slowImmune(e)).sort((a, b) => b.hp - a.hp || a.id - b.id).slice(0, L >= 20 ? 4 : 1);
    if (h.squeeze || !list.length) return false;
    aimAt(h, list[0]);
    for (const e of list) e.held = h;
    h.squeeze = { list, until: G.time + H2_HOLD, t0: G.time };
    if (L >= 20) for (const e of near) if (!e.held) stun(e, 5);
    addFx({ kind: 'slam', x: list[0].x, y: list[0].y, r: 60, dur: 0.4, big: true });
  },
});

/* ── Kreslení ──────────────────────────────────────────────────── */
// Doplňky jdou přes TDSS/TDS.hrdinove2Extra(ctx, kind, x, y, ang, ts, s), jinak vlastní tvary.
// kind: sokol, orel, mece, sek, uder. Postavy v Kreslené kreslí XRH.figure (volá drawHero v td-render.js).
const XRH = (() => {
  const TAU = Math.PI * 2, OUT = '#1c1410';
  const fs = (g, c, w = 1.4) => { g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = OUT; g.lineWidth = w; g.stroke(); } };
  const disc = (g, x, y, r, c, w) => { g.beginPath(); g.arc(x, y, r, 0, TAU); fs(g, c, w); };
  const poly = (g, P, c, w) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); fs(g, c, w); };
  const ex = () => { const m = TR.gfx(); return (m === '2' && window.TDSS?.hrdinove2Extra) || (m !== '0' && window.TDS?.hrdinove2Extra) || null; };
  const draw = (g, kind, x, y, ang, ts, s) => { const f = ex(); g.save(); if (f) f(g, kind, x, y, ang, ts, s); else { g.translate(x, y); own[kind](g, ang, ts, s); } g.restore(); };
  function bird(g, ang, ts, ph, k, c) {
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(9 * k, 18 * k, 9 * k, 5 * k, 0, 0, TAU); g.fill();
    const f = 0.82 + Math.sin(ts / (60 + k * 45) + ph) * 0.24; g.rotate(ang); g.scale(k, k); g.lineJoin = 'round';
    for (const s of [-1, 1]) { g.save(); g.scale(1, s * f); g.beginPath(); g.moveTo(6, 2); g.quadraticCurveTo(7, 11, 1, 20); g.lineTo(-2, 16); g.lineTo(-5, 18); g.lineTo(-6, 13); g.lineTo(-9, 13); g.quadraticCurveTo(-7, 7, -6, 2); g.closePath(); fs(g, c[0], 1.3 / k + 0.3); g.restore(); }
    poly(g, [[-5, -2], [-14, -5], [-12, 0], [-14, 5], [-5, 2]], c[2], 1);
    g.beginPath(); g.ellipse(0, 0, 8.5, 3.8, 0, 0, TAU); fs(g, c[1], 1.2); disc(g, 7.5, 0, 3, c[2], 1); poly(g, [[13.5, 0], [9.6, -1.6], [9.6, 1.6]], '#f59e0b', 0.8);
  }
  const own = {
    sokol(g, ang, ts, s) { bird(g, ang, ts, s.i, 0.95, s.swarm ? ['#57534e', '#a8a29e', '#f5f5f4'] : ['#92400e', '#d97706', '#fff7ed']); },
    orel(g, ang, ts, s) { bird(g, ang, ts, 0, 2.5, s.on ? ['#422006', '#a16207', '#fef9c3'] : ['#44403c', '#78716c', '#fafaf9']); },
    mece(g, ang, ts, s) {
      g.globalAlpha = Math.min(1, s.left * 2); g.strokeStyle = 'rgba(251,113,133,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 44, 0, TAU); g.stroke();
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * TAU + 0.3); g.translate(26, 0); g.rotate(0.25); poly(g, [[-13, 0], [-9, -2.2], [5, -2.2], [5, 2.2], [-9, 2.2]], '#e2e8f0', 1); g.fillStyle = '#be123c'; g.fillRect(5, -5, 2.4, 10); g.fillRect(7, -1.4, 6, 2.8); g.restore(); }
    },
    sek(g, ang, ts, s) {
      const a = (1 - s.k), w = 1.05, o = s.side * (s.k * 1.2 - 0.6); g.rotate(ang);
      g.beginPath(); g.arc(0, 0, s.r * 0.86, o - w * 0.6, o + w * 0.6); g.arc(-s.r * 0.16, 0, s.r * 0.86, o + w * 0.55, o - w * 0.55, true); g.closePath();
      g.fillStyle = s.hot ? `rgba(251,113,133,${a * 0.8})` : `rgba(241,245,249,${a * 0.8})`; g.fill();
    },
    uder(g, ang, ts, s) {
      const a = 1 - s.k; g.fillStyle = `rgba(120,113,108,${a * 0.35})`; g.beginPath(); g.arc(0, 0, s.r * (0.45 + s.k * 0.55), 0, TAU); g.fill();
      g.strokeStyle = s.big ? `rgba(250,204,21,${a})` : `rgba(68,64,60,${a * 0.9})`; g.lineWidth = s.big ? 5 : 3; g.beginPath(); g.arc(0, 0, s.r * (0.45 + s.k * 0.55), 0, TAU); g.stroke();
      g.lineWidth = 2; g.strokeStyle = `rgba(28,25,23,${a * 0.8})`; g.beginPath(); for (let i = 0; i < 7; i++) { const q = i / 7 * TAU + 0.4; g.moveTo(Math.cos(q) * s.r * 0.15, Math.sin(q) * s.r * 0.15); g.lineTo(Math.cos(q + 0.12) * s.r * 0.4, Math.sin(q + 0.12) * s.r * 0.4); g.lineTo(Math.cos(q - 0.05) * s.r * 0.65, Math.sin(q - 0.05) * s.r * 0.65); } g.stroke();
    },
  };
  // Postavy v Kreslené grafice, předek = +x, r = poloměr; výbava přibývá na úrovních 5 / 10 / 15 / 20
  const body = {
    sermirka_johana(g, r, L) {
      poly(g, [[0, -r * 0.5], [-r * 0.95, -r * 0.55], [-r * 0.8, 0], [-r * 0.95, r * 0.55], [0, r * 0.5]], L >= 20 ? '#111827' : '#881337');
      for (const s of [-1, 1]) {   // dva meče
        g.save(); g.scale(1, s); g.translate(r * 0.35, r * 0.55); g.rotate(-0.28); const len = r * (L >= 10 ? 1.15 : 0.95);
        poly(g, [[0, -2], [len - 4, -2], [len, 0], [len - 4, 2], [0, 2]], L >= 20 ? '#fde68a' : L >= 15 ? '#bae6fd' : '#e5e7eb', 1.1); g.fillStyle = L >= 5 ? '#facc15' : '#57534e'; g.fillRect(-2.5, -5, 3, 10); disc(g, -4, 0, 2.6, '#f3d2b3', 1); g.restore();
      }
      g.beginPath(); g.ellipse(-1, 0, r * 0.42, r * 0.62, 0, 0, TAU); fs(g, '#e11d48', 1.8);
      if (L >= 10) for (const s of [-1, 1]) disc(g, -1, s * r * 0.52, r * 0.2, L >= 20 ? '#facc15' : '#cbd5e1', 1.3);
      disc(g, 0, 0, r * 0.36, '#f3d2b3', 1.4);
      g.beginPath(); g.arc(-r * 0.05, 0, r * 0.37, 0.9, TAU - 0.9); g.closePath(); fs(g, '#1c1917', 1.2);   // vlasy a cop
      g.beginPath(); g.ellipse(-r * 0.62, 0, r * 0.3, r * 0.13, 0, 0, TAU); fs(g, '#1c1917', 1.2); g.fillStyle = '#facc15'; g.fillRect(-r * 0.42, -2.4, 3, 4.8);
      g.fillStyle = L >= 15 ? '#facc15' : '#ef4444'; g.fillRect(r * 0.12, -r * 0.33, 2.8, r * 0.66);
    },
    sokolnice_bela(g, r, L) {
      poly(g, [[0, -r * 0.55], [-r * 0.9, -r * 0.5], [-r * 1.02, 0], [-r * 0.9, r * 0.5], [0, r * 0.55]], L >= 20 ? '#1e3a8a' : '#166534');
      g.lineCap = 'round'; for (const [c, w] of [[OUT, r * 0.34], [L >= 10 ? '#facc15' : '#78350f', r * 0.22]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(0, r * 0.5); g.lineTo(r * 0.78, r * 0.55); g.stroke(); } g.lineCap = 'butt';   // rukavice
      g.beginPath(); g.ellipse(r * 0.95, r * 0.55, r * 0.13, r * 0.2, 0, 0, TAU); fs(g, '#fef3c7', 1);
      g.beginPath(); g.ellipse(-1, 0, r * 0.42, r * 0.62, 0, 0, TAU); fs(g, L >= 15 ? '#a16207' : '#b45309', 1.8);
      if (L >= 5) { g.strokeStyle = '#451a03'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(r * 0.2, -r * 0.55); g.lineTo(-r * 0.35, r * 0.5); g.stroke(); }
      disc(g, 0, 0, r * 0.36, '#f3d2b3', 1.4);
      g.beginPath(); g.arc(-r * 0.06, 0, r * 0.4, 0.8, TAU - 0.8); g.closePath(); fs(g, '#9a3412', 1.2);
      g.beginPath(); g.ellipse(-r * 0.08, 0, r * 0.34, r * 0.38, 0, 0, TAU); fs(g, L >= 20 ? '#1d4ed8' : '#15803d', 1.3);   // čapka s pery
      for (let i = 0; i < (L >= 15 ? 3 : L >= 10 ? 2 : 1); i++) { g.save(); g.translate(-r * 0.1, -r * 0.2); g.rotate(-2.5 - i * 0.35); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.35, -r * 0.14, r * 0.7, 0); g.quadraticCurveTo(r * 0.35, r * 0.14, 0, 0); fs(g, ['#fef3c7', '#f59e0b', '#ef4444'][i], 1); g.restore(); }
    },
    obr_matous(g, r, L, h) {
      const hit = h.firedAt != null && G ? Math.max(0, 1 - (G.time - h.firedAt) / 0.22) : 0, sq = h.squeeze ? 1 : 0;
      poly(g, [[0, -r * 0.7], [-r * 0.8, -r * 0.6], [-r * 0.95, 0], [-r * 0.8, r * 0.6], [0, r * 0.7]], L >= 20 ? '#78350f' : '#57534e');
      for (const s of [-1, 1]) {
        const reach = r * (0.62 + (s === ((h.shots || 0) % 2 ? 1 : -1) ? hit * 0.55 : 0) + sq * 0.3), py = s * r * (sq ? 0.34 : 0.62);
        g.lineCap = 'round'; for (const [c, w] of [[OUT, r * 0.5], ['#d6a57c', r * 0.38]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-r * 0.05, s * r * 0.66); g.lineTo(reach, py); g.stroke(); } g.lineCap = 'butt';
        if (L >= 5) { g.strokeStyle = L >= 15 ? '#facc15' : '#64748b'; g.lineWidth = r * 0.16; g.beginPath(); g.moveTo(reach * 0.62, s * r * 0.44); g.lineTo(reach * 0.62, s * r * 0.84); g.stroke(); }
        disc(g, reach, py, r * 0.28, L >= 10 ? (L >= 20 ? '#fbbf24' : '#94a3b8') : '#e0b48c', 1.6);
      }
      g.beginPath(); g.ellipse(-r * 0.08, 0, r * 0.52, r * 0.82, 0, 0, TAU); fs(g, '#4d7c0f', 2);
      g.strokeStyle = '#292524'; g.lineWidth = 3; g.beginPath(); g.moveTo(r * 0.15, -r * 0.7); g.lineTo(-r * 0.3, r * 0.7); g.stroke();
      if (L >= 10) for (const s of [-1, 1]) disc(g, -r * 0.1, s * r * 0.66, r * 0.22, L >= 20 ? '#facc15' : '#78716c', 1.4);
      disc(g, r * 0.06, 0, r * 0.34, '#e0b48c', 1.5); g.beginPath(); g.moveTo(r * 0.2, -r * 0.33); g.quadraticCurveTo(r * 0.62, -r * 0.34, r * 0.7, 0); g.quadraticCurveTo(r * 0.62, r * 0.34, r * 0.2, r * 0.33); g.quadraticCurveTo(r * 0.36, 0, r * 0.2, -r * 0.33); fs(g, '#9a3412', 1.2);   // vousy
      g.beginPath(); g.arc(r * 0.02, 0, r * 0.3, 1.2, TAU - 1.2); g.closePath(); fs(g, L >= 15 ? '#facc15' : '#7c2d12', 1.2);
    },
  };
  function figure(g, id, r, L, ang, h) { g.save(); g.rotate(ang); g.lineJoin = 'round'; body[id](g, r, L, h || {}); g.restore(); }
  function ground(g, ts) {
    for (const h of allHeroes()) {
      if (h.swords) draw(g, 'mece', h.swords.x, h.swords.y, 0, ts, { left: h.swords.until - G.time });
      if (h.pos) { g.strokeStyle = 'rgba(190,18,60,.5)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.arc(h.x, h.y, h.r, 0, TAU); g.stroke(); g.setLineDash([]); }   // kam se Johana vrátí
    }
    for (const f of G.fx) if (f.kind === 'slam') draw(g, 'uder', f.x, f.y, 0, ts, { k: Math.min(1, (G.time - f.t0) / f.dur), r: f.r, big: f.big });
    for (const t of G.towers) if (t.roarUntil > G.time) { g.strokeStyle = `rgba(250,204,21,${0.55 + Math.sin(ts / 120) * 0.25})`; g.lineWidth = 2.5; g.beginPath(); g.arc(t.x, t.y, t.r + 5, 0, TAU); g.stroke(); }
  }
  function air(g, ts, enemy) {
    for (const f of G.fx) {
      const k = Math.min(1, (G.time - f.t0) / f.dur);
      if (f.kind === 'slash') draw(g, 'sek', f.x, f.y, f.ang, ts, { k, side: f.side, r: f.r, hot: f.hot });
      if (f.kind === 'dive') { draw(g, 'sokol', f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k, Math.atan2(f.ty - f.y, f.tx - f.x), ts, { i: 0 }); }
    }
    for (const h of allHeroes()) {
      if (h.squeeze) h.squeeze.list.forEach((e, i) => {   // král v sevření se cuká a mačká
        const k = (G.time - h.squeeze.t0) / H2_HOLD, a = h.ang + (i - (h.squeeze.list.length - 1) / 2) * 0.5, R = h.r * 1.15;
        g.save(); g.translate(h.x + Math.cos(a) * R + Math.sin(ts / 30) * 1.5, h.y + Math.sin(a) * R); g.scale(0.72 - k * 0.22, 0.72 + Math.sin(ts / 60) * 0.05); enemy(g, { ...e, x: 0, y: 0 }); g.restore();
      });
      (h.birds || []).forEach((b, i) => draw(g, 'sokol', b.x, b.y, b.ang, ts, { i, swarm: i >= h.st.birds }));
      if (h.eagle) draw(g, 'orel', h.eagle.x, h.eagle.y, h.eagle.ang, ts, { on: h.eagleUntil > G.time });
    }
  }
  return { ground, air, figure, own };
})();
