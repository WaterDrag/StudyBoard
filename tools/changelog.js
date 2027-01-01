// Přidá novou verzi do js/changelog.js (záložka Novinky v nastavení). Starší záznamy nechává, jak jsou.
// Číslování od 1.0.0: opravy zvednou poslední číslo (1.0.1), nové funkce prostřední (1.1.0).
// Do Novinek patří jen změny samotného StudyBoardu. Cvičení a simulace přidávají lidé v místnosti (js/practice.js),
// verze se kvůli nim nezvedá a do Novinek nepatří.
// Spuštění před commitem nové verze:  node tools/changelog.js "popis nové verze; další bod"
//   → nahoru přidá aktuální APP_VERSION s tímhle popisem; když už tam je, popis nahradí.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..'), file = path.join(root, 'js/changelog.js');

const text = process.argv[2];
if (!text) { console.error('Chybí popis: node tools/changelog.js "bod; další bod"'); process.exit(1); }
const v = fs.readFileSync(path.join(root, 'js/version.js'), 'utf8').match(/APP_VERSION = '([\d.]+)'/)[1];
const list = JSON.parse(fs.readFileSync(file, 'utf8').match(/SB_CHANGELOG = (\[[\s\S]*\]);/)[1]).filter(e => e.v !== v);
const t = text.split(/;\s+/).map(s => s.trim()).filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1));
list.unshift({ v, d: new Date().toISOString().slice(0, 10), t });

fs.writeFileSync(file, '// ═══ changelog.js — novou verzi přidává node tools/changelog.js "bod; další bod"\n' +
  '// Záložka Novinky v nastavení; načítá se až při jejím otevření.\n' +
  'window.SB_CHANGELOG = ' + JSON.stringify(list).replace(/\},\{/g, '},\n{') + ';\n');
console.log(`js/changelog.js: ${list.length} verzí, nejnovější ${v}`);
