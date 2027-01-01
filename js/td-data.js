// ═══ td-data.js — data hry Obrana království (vygenerováno z _dev/td/build-data.js)
// Věže, upgrady, hrdinové, slizáci, vlny, mapy a ekonomika. Neupravovat ručně — změny dělej v build-data.js.
window.TD = {
 "towers": [
  {
   "id": "kralovsky_lucistnik",
   "name": "Královský lučištník",
   "cat": "basic",
   "desc": "Levný střelec do začátku. Později hází ostnaté koule, mění okolní lučištníky v mistry, nebo střílí z těžké kuše.",
   "col": "#16a34a",
   "ico": "🏹",
   "short": "Lučištník",
   "base": {
    "cost": 220,
    "range_px": 140,
    "damage": 1,
    "attack_interval_s": 0.85,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Kované hroty",
      "cost": 100,
      "fx": {
       "pierce_add": 2
      },
      "desc": "Šípy proletí o 2 slizáky navíc.",
      "visual": "Ocelové hroty šípů."
     },
     {
      "tier": 2,
      "name": "Zpětné háčky",
      "cost": 180,
      "fx": {
       "pierce_add": 3
      },
      "desc": "Průraz o další +3.",
      "visual": "Hroty se zpětnými háčky."
     },
     {
      "tier": 3,
      "name": "Ostnatá koule",
      "cost": 500,
      "fx": {
       "spike_ball": 1,
       "pierce_add": 14,
       "attack_interval_mult": 1.15,
       "bonus_ceramic_damage": 1
      },
      "desc": "Místo luku má malý katapult. Hází ostnaté koule s průrazem 20, které se odráží od překážek a okrajů mapy.",
      "visual": "Dřevěný katapult s ostnatou koulí."
     },
     {
      "tier": 4,
      "name": "Drtivý balvan",
      "cost": 1700,
      "fx": {
       "spike_ball": 2,
       "damage_add": 1,
       "pierce_add": 30,
       "damage_type_set": "normal",
       "bonus_ceramic_damage": 4,
       "bonus_fortified_damage": 3
      },
      "desc": "Obří koule s průrazem 50 prorazí helmy i zmrzlé slizáky (poškození 2, do tuhých +4, do kamenných +3).",
      "visual": "Železný katapult s velkou ostnatou koulí."
     },
     {
      "tier": 5,
      "name": "Koule osudu",
      "cost": 9000,
      "fx": {
       "spike_ball": 3,
       "damage_add": 4,
       "pierce_add": 150,
       "ball_split": 6,
       "bonus_ceramic_damage": 10,
       "bonus_fortified_damage": 6,
       "bonus_boss_damage": 6
      },
      "desc": "Ohromná koule s průrazem 200 a poškozením 6. Když se zastaví nebo dojde průraz, rozpadne se na 6 menších koulí.",
      "visual": "Zlatý katapult s ohromnou koulí s rudými ostny."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Pružná tětiva",
      "cost": 120,
      "fx": {
       "attack_interval_mult": 0.8
      },
      "desc": "Střílí o pětinu rychleji.",
      "visual": "Nová tětiva."
     },
     {
      "tier": 2,
      "name": "Hbité prsty",
      "cost": 220,
      "fx": {
       "attack_interval_mult": 0.72
      },
      "desc": "Střílí ještě o 28 % rychleji.",
      "visual": "Kožené rukavice."
     },
     {
      "tier": 3,
      "name": "Trojitá salva",
      "cost": 600,
      "fx": {
       "projectiles_set": 3,
       "spread_deg": 18,
       "attack_interval_mult": 0.65
      },
      "desc": "Vystřelí 3 šípy najednou a střílí o třetinu rychleji.",
      "visual": "Tři šípy založené v tětivě."
     },
     {
      "tier": 4,
      "name": "Bratrstvo lučištníků",
      "cost": 3600,
      "fx": {
       "attack_interval_mult": 0.5,
       "fan_towers": 10,
       "ability": {
        "name": "Bratrstvo mistrů",
        "cooldown_s": 50,
        "effect": "Na 15 sekund promění sebe a až 10 nejbližších lučištníků v mistry, kteří střílí 15× za sekundu."
       }
      },
      "desc": "Střílí dvakrát rychleji. Schopnost na 15 s promění až 10 okolních lučištníků v mistry se střelbou 15× za sekundu.",
      "visual": "Purpurový plášť s odznakem bratrstva."
     },
     {
      "tier": 5,
      "name": "Arcimistr zářivých šípů",
      "cost": 11500,
      "fx": {
       "attack_interval_mult": 0.5,
       "damage_add": 1,
       "pierce_add": 3,
       "fan_towers": 20,
       "ability_upgrade": {
        "name": "Zářivé bratrstvo",
        "cooldown_s": 50,
        "effect": "Na 15 sekund promění až 20 nejbližších lučištníků v arcimistry: 30 zářivých šípů za sekundu, které prorazí helmy i led."
       }
      },
      "desc": "Znovu dvakrát rychlejší, poškození +1, průraz +3. Schopnost promění až 20 lučištníků a jejich zářivé šípy prorazí helmy i led.",
      "visual": "Zlatá zbroj a luk ze světla."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dlouhý luk",
      "cost": 100,
      "fx": {
       "range_add_px": 30
      },
      "desc": "Dostřel +30 px (celkem 170).",
      "visual": "Delší luk."
     },
     {
      "tier": 2,
      "name": "Soví oči",
      "cost": 210,
      "fx": {
       "can_see_camo": true,
       "range_add_px": 30,
       "projectile_speed_mult": 1.2
      },
      "desc": "Vidí Duchslizy, dostřel +30 px (celkem 200) a rychlejší šípy.",
      "visual": "Kápě se sovím peřím."
     },
     {
      "tier": 3,
      "name": "Těžká kuše",
      "cost": 700,
      "fx": {
       "damage_add": 2,
       "pierce_add": 2,
       "range_add_px": 30
      },
      "desc": "Kuše s poškozením 3, průrazem 3 a dostřelem 230 px.",
      "visual": "Těžká kuše místo luku."
     },
     {
      "tier": 4,
      "name": "Ostrostřelec s arbalestem",
      "cost": 2100,
      "fx": {
       "damage_add": 3,
       "attack_interval_mult": 0.75,
       "crit_every_min": 8,
       "crit_every_max": 12,
       "crit_damage": 50
      },
      "desc": "Poškození 6, střílí o čtvrtinu rychleji a každý 8. až 12. výstřel je kritický za 50.",
      "visual": "Ocelový arbalest s mířidly."
     },
     {
      "tier": 5,
      "name": "Mistr kuše",
      "cost": 10500,
      "fx": {
       "damage_add": 3,
       "pierce_add": 8,
       "range_add_px": 40,
       "attack_interval_mult": 0.3,
       "damage_type_set": "normal",
       "crit_every_min": 4,
       "crit_every_max": 8,
       "crit_damage": 80,
       "twin_bolts": true
      },
      "desc": "Pálí dvě šipky vedle sebe třikrát rychleji, poškození 9, průraz 11, prorazí všechno. Každý 4. až 8. výstřel je kritický za 80.",
      "visual": "Zlatá dvojitá kuše a rudý plášť mistra."
     }
    ]
   ]
  },
  {
   "id": "cepova_vez",
   "name": "Čepová věž",
   "cat": "basic",
   "desc": "Mechanická obranná věž s krátkým dosahem, která vystřeluje železné hroty do všech směrů kolem sebe a drtí shluky slizáků.",
   "col": "#78716c",
   "ico": "⚙️",
   "short": "Čepová věž",
   "base": {
    "cost": 300,
    "range_px": 95,
    "damage": 1,
    "attack_interval_s": 1.1,
    "pierce": 2,
    "projectiles": 8,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 20
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Namazaná soukolí",
      "cost": 160,
      "fx": {
       "attack_interval_mult": 0.78
      },
      "desc": "Zkracuje interval výstřelů na 0.86 s.",
      "visual": "Dřevěný sud věže je zpevněn mosaznými obručemi a ozubenými koly."
     },
     {
      "tier": 2,
      "name": "Rozžhavené hřeby",
      "cost": 320,
      "fx": {
       "damage_type_set": "energy",
       "damage_add": 1
      },
      "desc": "Vystřeluje rudě žhnoucí hřeby (+1 poškození), které roztaví i železné helmy Přilboslizů.",
      "visual": "Uvnitř věže plane kovářská výheň a ze střílen stoupá dým."
     },
     {
      "tier": 3,
      "name": "Chrlič plamenů",
      "cost": 950,
      "fx": {
       "attack_interval_mult": 0.7,
       "burn_dps": 3,
       "burn_duration_s": 3
      },
      "desc": "Rychlý útok (0.60 s), který slizáky zapálí – hoří za 3 poškození za sekundu po dobu 3 s.",
      "visual": "Osm měděných dračích hlav po obvodu věže chrlících oheň."
     },
     {
      "tier": 4,
      "name": "Ohnivý prstenec",
      "cost": 3400,
      "fx": {
       "continuous_aura": true,
       "attack_interval_set": 0.25,
       "damage_set": 3,
       "pierce_set": 40,
       "range_add_px": 15
      },
      "desc": "Místo jednotlivých střel vytváří neustálé ohnivé vlny kolem sebe (každých 0.25 s dá 3 poškození až 40 slizákům).",
      "visual": "Železná bašta obklopená trvalým rotujícím kruhem oranžového ohně."
     },
     {
      "tier": 5,
      "name": "Sopečná výheň",
      "cost": 11300,
      "fx": {
       "damage_set": 12,
       "pierce_set": 100,
       "range_add_px": 30,
       "damage_type_set": "true",
       "meteor_interval_s": 2,
       "meteor_damage": 150
      },
      "desc": "Spaluje vše v okruhu 140 px (48 poškození za sekundu) a každé 2 sekundy vystřelí ohnivý balvan na nejsilnějšího slizáka na mapě za 150 poškození.",
      "visual": "Čedičová věž plná žhnoucí lávy, z jejíhož vrcholu vylétávají ohnivé meteory."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Silnější pružiny",
      "cost": 130,
      "fx": {
       "range_add_px": 25
      },
      "desc": "Zvyšuje dosah věže o +25 px (na 120 px).",
      "visual": "Delší kovové hlavně vyčnívající z boků věže."
     },
     {
      "tier": 2,
      "name": "Těžké čepy",
      "cost": 270,
      "fx": {
       "pierce_add": 4,
       "range_add_px": 15
      },
      "desc": "Každý hrot projde o +4 slizáky více (průraz 6) a dosah stoupne na 135 px.",
      "visual": "Věž je pobitá silnými ocelovými pláty."
     },
     {
      "tier": 3,
      "name": "Vrhač čepelí",
      "cost": 880,
      "fx": {
       "projectiles_set": 12,
       "damage_add": 1,
       "strip_regrow": true
      },
      "desc": "Vystřeluje 12 ostrých rotujících disků (+1 poškození), které zasaženým slizákům trvale seberou schopnost dorůstání.",
      "visual": "Kolem středu věže se točí prstenec ozubených ocelových čepelí."
     },
     {
      "tier": 4,
      "name": "Smršť čepelí",
      "cost": 2950,
      "fx": {
       "damage_add": 2,
       "ability": {
        "name": "Kobercový výmet",
        "cooldown_s": 25,
        "effect": "Vystřelí 60 obřích ozubených kol přes celou obrazovku; každé udělí 15 poškození a odhalí Duchslizy na 10 s."
       }
      },
      "desc": "Čepele dělají 4 poškození. Odemkne schopnost Kobercový výmet.",
      "visual": "Vysoká kovová věž se třemi patry lesklých pilových kotoučů."
     },
     {
      "tier": 5,
      "name": "Královský mlýnek",
      "cost": 9800,
      "fx": {
       "damage_add": 5,
       "pierce_add": 10,
       "attack_interval_mult": 0.6,
       "ability_upgrade": {
        "name": "Bouře tisíce čepelí",
        "cooldown_s": 20,
        "effect": "Po dobu 6 sekund chrlí nepřetržitý proud čepelí přes celou mapu (každá dá 35 pravého poškození)."
       }
      },
      "desc": "Extrémní plošný drtič. Schopnost po dobu 6 sekund zaplaví celou mapu smrtícími čepelemi.",
      "visual": "Zlatocerná mechanická pevnost s obřími vířícími kosami na vrcholu."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Více střílen",
      "cost": 150,
      "fx": {
       "projectiles_add": 4
      },
      "desc": "Přidá +4 hroty do každého výstřelu (celkem 12 střel v kruhu).",
      "visual": "Mezi hlavními střílnami přibudou čtyři další otvory."
     },
     {
      "tier": 2,
      "name": "Ježkova hradba",
      "cost": 300,
      "fx": {
       "projectiles_add": 4,
       "damage_add": 1
      },
      "desc": "Celkem 16 hrotů v kruhu a +1 poškození pro každý z nich.",
      "visual": "Věž vypadá jako ocelový ježek plný vyčnívajících hrotů."
     },
     {
      "tier": 3,
      "name": "Drtič obrů",
      "cost": 1100,
      "fx": {
       "bonus_moab_damage": 2,
       "attack_interval_mult": 0.8
      },
      "desc": "Zrychluje střelbu o 20 % a každý hrot dává +2 bonusové poškození do velkých cílů a slizových králů.",
      "visual": "Černo-zlaté pruhování na plášti a masivní kovová kopí ve střílnách."
     },
     {
      "tier": 4,
      "name": "Hodinový stroj",
      "cost": 3200,
      "fx": {
       "projectiles_set": 24,
       "attack_interval_mult": 0.6,
       "pierce_add": 2
      },
      "desc": "Vystřeluje 24 hrotů současně s o 40 % vyšší kadencí. Pokud stojí přímo u zatáčky, zničí cokoliv.",
      "visual": "Dvojitý prstenec hlavní poháněný viditelným parním strojem na vrcholu."
     },
     {
      "tier": 5,
      "name": "Pevnost tisíce hrotů",
      "cost": 10400,
      "fx": {
       "projectiles_set": 32,
       "range_add_px": 45,
       "damage_add": 4,
       "bonus_moab_damage": 5,
       "damage_type_set": "normal"
      },
      "desc": "Vystřeluje 32 hrotů s výrazně větším dosahem a obrovským poškozením do slizových králů. Prorazí všechny typy brnění.",
      "visual": "Mohutná trpasličí bašta s 32 zlatými hlavněmi a rotující královskou korunou nad střechou."
     }
    ]
   ]
  },
  {
   "id": "mrazivy_mag",
   "name": "Mrazivý mág",
   "cat": "basic",
   "desc": "Čaroděj severního větru, který v okruhu kolem sebe zmrazí a znehybní slizáky.",
   "col": "#38bdf8",
   "ico": "❄️",
   "short": "Mrazivý mág",
   "base": {
    "cost": 350,
    "range_px": 105,
    "damage": 1,
    "attack_interval_s": 1.8,
    "pierce": 25,
    "projectiles": 1,
    "damage_type": "freeze",
    "freeze_duration_s": 1.2,
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 20
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Věčný chlad",
      "cost": 150,
      "fx": {
       "slow_after_thaw_pct": 0.4,
       "slow_duration_s": 3
      },
      "desc": "Po rozmrznutí zůstanou slizáci 3 s zpomalení o 40 %.",
      "visual": "Jinovatka na plášti."
     },
     {
      "tier": 2,
      "name": "Studený dotek",
      "cost": 300,
      "fx": {
       "can_see_camo": true,
       "freeze_lead": true
      },
      "desc": "Zmrazí a zraní i Přilboslizy a Duchslizy.",
      "visual": "Modře svítící oči."
     },
     {
      "tier": 3,
      "name": "Ledové střepy",
      "cost": 1250,
      "fx": {
       "frozen_shards": 3,
       "frozen_shard_damage": 2,
       "strip_camo_on_hit": true,
       "strip_regrow": true,
       "damage_add": 1
      },
      "desc": "Zmrzlý slizák se při prasknutí rozletí na 3 ostré střepy (poškození 2). Zásah bere průhlednost a dorůstání.",
      "visual": "Ledové střepy kolem rukou."
     },
     {
      "tier": 4,
      "name": "Pán křehkosti",
      "cost": 3200,
      "fx": {
       "debuff_incoming_damage_add": 2,
       "affect_moab": true,
       "strip_lead": true,
       "allow_sharp_on_frozen": true,
       "damage_add": 1,
       "attack_interval_mult": 0.75
      },
      "desc": "Zasažení slizáci i králové dostávají od všech věží o +2 poškození víc, zmrzlé zraní i ostré střely a helmy se rozpadnou.",
      "visual": "Popraskaný led na holi."
     },
     {
      "tier": 5,
      "name": "Král věčné zimy",
      "cost": 12500,
      "fx": {
       "debuff_incoming_damage_add": 7,
       "range_add_px": 50,
       "damage_add": 10,
       "slow_moab_pct": 0.35,
       "frozen_shard_damage": 6
      },
      "desc": "Zasažení slizáci i králové dostávají od všech věží o +7 poškození víc a králové jsou zpomalení o 35 %. Poškození +10, dosah +50 px.",
      "visual": "Královská koruna z ledu."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Silnější mráz",
      "cost": 200,
      "fx": {
       "attack_interval_mult": 0.8,
       "freeze_duration_add_s": 0.3
      },
      "desc": "Kouzlí o 20 % rychleji a zmrazí na 1,5 s.",
      "visual": "Větší sněhová vločka."
     },
     {
      "tier": 2,
      "name": "Hluboký mráz",
      "cost": 350,
      "fx": {
       "freeze_layers": 1,
       "pierce_add": 10
      },
      "desc": "Zmrazí i další vrstvu pod tou, která praskne. Průraz +10.",
      "visual": "Mrazivá mlha u nohou."
     },
     {
      "tier": 3,
      "name": "Polární vítr",
      "cost": 1200,
      "fx": {
       "passive_aura_slow_pct": 0.4,
       "range_add_px": 30,
       "pierce_add": 15,
       "freeze_on_water_allow_land_towers": true
      },
      "desc": "Trvale zpomaluje běžné slizáky v dosahu (135 px) o 40 %. U vody zmrazí hladinu, takže se na ní dá stavět.",
      "visual": "Vír sněhu kolem mága."
     },
     {
      "tier": 4,
      "name": "Sněhová vánice",
      "cost": 3300,
      "fx": {
       "range_add_px": 25,
       "ability": {
        "name": "Velká vánice",
        "cooldown_s": 35,
        "effect": "Okamžitě zmrazí všechny běžné slizáky na celé mapě na 5 sekund a slizové krále zpomalí o 50 % na 5 sekund."
       }
      },
      "desc": "Dosah aury 160 px. Odemkne celomapovou schopnost Velká vánice.",
      "visual": "Nad mágem se vznáší sněhový mrak, ze kterého hustě sněží."
     },
     {
      "tier": 5,
      "name": "Posel doby ledové",
      "cost": 10300,
      "fx": {
       "passive_aura_slow_pct": 0.6,
       "global_freeze_s": 0.5,
       "ability_upgrade": {
        "name": "Zmrazení času",
        "cooldown_s": 30,
        "effect": "Zmrazí celou mapu včetně slizových králů na 7 sekund, udělí všem 200 poškození a zkrátí přebíjení ostatních věží o 5 sekund."
       }
      },
      "desc": "Každé kouzlo na půl sekundy zmrazí všechny běžné slizáky na celé mapě. Schopnost zastaví na 7 s i slizové krále.",
      "visual": "Majestátní ledová svatyně s obřím azurovým krystalem uprostřed."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Širší mráz",
      "cost": 120,
      "fx": {
       "range_add_px": 25
      },
      "desc": "Dosah +25 px (celkem 130).",
      "visual": "Delší hůl."
     },
     {
      "tier": 2,
      "name": "Druhý mráz",
      "cost": 260,
      "fx": {
       "can_refreeze": true,
       "attack_interval_mult": 0.85
      },
      "desc": "Zraní a znovu zmrazí i už zmrzlé slizáky, kouzlí o 15 % rychleji.",
      "visual": "Dva ledové krystaly."
     },
     {
      "tier": 3,
      "name": "Ledové dělo",
      "cost": 1500,
      "fx": {
       "attack_mode_set": "projectile",
       "range_add_px": 60,
       "explosion_radius_px": 45,
       "attack_interval_mult": 0.6,
       "damage_add": 1
      },
      "desc": "Vrhá mrazivé koule na dálku (dosah 190 px), které vybuchují v okruhu 45 px, a střílí mnohem rychleji.",
      "visual": "Ledové dělo místo hole."
     },
     {
      "tier": 4,
      "name": "Rampouchy",
      "cost": 2900,
      "fx": {
       "damage_add": 3,
       "shatter_spikes_on_hit": 6,
       "spike_damage": 3,
       "moab_damage_bonus": 10
      },
      "desc": "Poškození +3, králům +10. Z každého výbuchu vylétne 6 ostrých rampouchů za 3.",
      "visual": "Dělo obalené rampouchy."
     },
     {
      "tier": 5,
      "name": "Kopí severu",
      "cost": 11800,
      "fx": {
       "range_add_px": 50,
       "damage_add": 20,
       "moab_damage_bonus": 45,
       "can_freeze_moab": true,
       "damage_type_set": "true",
       "spike_damage": 12
      },
      "desc": "Obří rampouchy drtí krále (přes 60 poškození) a na 0,8 s je přimrazí. Dosah 240 px.",
      "visual": "Obří ledové kopí."
     }
    ]
   ]
  },
  {
   "id": "orli_ostrostrelec",
   "name": "Orlí ostrostřelec",
   "cat": "military",
   "desc": "Hraničář na vysoké hlásce s neomezeným dostřelem po celé mapě. Zaměřuje jednotlivé slizáky s dokonalou přesností.",
   "col": "#a16207",
   "ico": "🦅",
   "short": "Ostrostřelec",
   "base": {
    "cost": 380,
    "range_px": 2000,
    "damage": 2,
    "attack_interval_s": 1.5,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Těžké střely",
      "cost": 300,
      "fx": {
       "damage_add": 2,
       "damage_type_set": "normal"
      },
      "desc": "Zvyšuje poškození na 4 a střely prorazí železné helmy Přilboslizů i zmrazené slizáky.",
      "visual": "Dlouhá puška s mosazným kováním na dřevěné hlásce."
     },
     {
      "tier": 2,
      "name": "Stříbrné kule",
      "cost": 550,
      "fx": {
       "damage_add": 3
      },
      "desc": "Zvyšuje poškození o +3 (celkem 7 poškození na ránu – rozbije 7 vrstev slizáka najednou).",
      "visual": "Střelec má přes hruď pás s velkými stříbrnými patronami."
     },
     {
      "tier": 3,
      "name": "Průrazná arkebuza",
      "cost": 1800,
      "fx": {
       "damage_add": 13,
       "bonus_ceramic_damage": 10
      },
      "desc": "Uděluje 20 poškození na výstřel (30 do těžkých slizáků), čímž okamžitě maže středně silné nepřátele.",
      "visual": "Mohutná trpasličí puška podepřená ocelovou vidlicí."
     },
     {
      "tier": 4,
      "name": "Ochromující zásah",
      "cost": 4600,
      "fx": {
       "damage_add": 20,
       "stun_moab_duration_s": 1.5
      },
      "desc": "Uděluje 40 poškození a každý zásah do slizového krále ho na 1.5 sekundy úplně přišpendlí na místě.",
      "visual": "Hlaveň pušky je obtočena zlatými runami a při výstřelu zanechává rudou stopu."
     },
     {
      "tier": 5,
      "name": "Popravčí králů",
      "cost": 13000,
      "fx": {
       "damage_add": 100,
       "stun_moab_duration_s": 3,
       "target_takes_extra_damage_from_all": 5
      },
      "desc": "Uděluje 140 poškození, zastaví slizového krále na 3 s a zasažený král dostává od všech ostatních věží na mapě o +5 poškození více.",
      "visual": "Elitní lovec v černo-rudé dračí zbroji s obří runovou puškou."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Noční kukátko",
      "cost": 250,
      "fx": {
       "can_see_camo": true,
       "camo_damage_bonus": 2
      },
      "desc": "Odhalí průhledné Duchslizy po celé mapě a dává jim +2 poškození.",
      "visual": "Na pušce je připevněn dalekohled se zelenou alchymistickou čočkou."
     },
     {
      "tier": 2,
      "name": "Tříštivé střely",
      "cost": 450,
      "fx": {
       "shrapnel_count": 5,
       "shrapnel_damage": 1,
       "shrapnel_pierce": 3
      },
      "desc": "Po zásahu cíle vylétne v kuželu za něj 5 ostrých úlomků, které zraňují další slizáky.",
      "visual": "Ústí hlavně má rozšířený zubatý tvar."
     },
     {
      "tier": 3,
      "name": "Odrážedlo",
      "cost": 1650,
      "fx": {
       "bounce_targets": 3,
       "pierce_add": 2
      },
      "desc": "Kule se po zásahu automaticky odrazí až na 3 další slizáky v okruhu 120 px (z každého odrazu vylétnou i úlomky!).",
      "visual": "Na ochozu hlásky sedí cvičený zlatý orel."
     },
     {
      "tier": 4,
      "name": "Královská zásilka",
      "cost": 4050,
      "fx": {
       "bounce_targets": 5,
       "damage_add": 2,
       "ability": {
        "name": "Shoz pokladu",
        "cooldown_s": 45,
        "effect": "Orel shodí na mapu truhlici s 1 100 zlaťáky.",
        "gold": 1100
       }
      },
      "desc": "Střela skáče na 5 cílů. Aktivní schopnost přinese 1 100 zl každých 45 s.",
      "visual": "Hláska s praporem královské pokladnice a bidýlkem pro obřího orla."
     },
     {
      "tier": 5,
      "name": "Velmistr královské stráže",
      "cost": 11000,
      "fx": {
       "damage_add": 6,
       "attack_interval_mult": 0.6,
       "buff_all_snipers_speed_pct": 0.35,
       "ability_upgrade": {
        "name": "Královská daň",
        "cooldown_s": 45,
        "effect": "Shodí truhlu s 2 500 zl a opraví 10 životů hradní brány.",
        "gold": 2500,
        "lives": 10
       }
      },
      "desc": "Zrychlí všechny Orlí ostrostřelce na mapě o 35 % a shazuje bohaté královské truhly.",
      "visual": "Zlatem zdobená kamenná věž s královským gryfem na střeše."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Rychlé nabíjení",
      "cost": 260,
      "fx": {
       "attack_interval_mult": 0.72
      },
      "desc": "Zkracuje interval střelby z 1.5 s na 1.08 s.",
      "visual": "Střelec má u ruky otevřený měšec s připraveným střelným prachem."
     },
     {
      "tier": 2,
      "name": "Dvojhlavňová puška",
      "cost": 420,
      "fx": {
       "attack_interval_mult": 0.7
      },
      "desc": "Zkracuje interval střelby na 0.75 s.",
      "visual": "Puška má dvě hlavně nad sebou."
     },
     {
      "tier": 3,
      "name": "Opakovací buben",
      "cost": 1500,
      "fx": {
       "attack_interval_set": 0.28
      },
      "desc": "Trojnásobné zrychlení střelby (interval 0.28 s – více než 3.5 výstřelu za sekundu po celé mapě).",
      "visual": "Mechanická puška s velkým otočným bubnem na náboje."
     },
     {
      "tier": 4,
      "name": "Hradní varhany",
      "cost": 3800,
      "fx": {
       "attack_interval_set": 0.14,
       "bonus_moab_damage": 2
      },
      "desc": "Kulometná střelba přes celou mapu (7.1 výstřelů za sekundu) s +2 poškozením do slizových králů.",
      "visual": "Otočná vícehlavňová puška na kliku, ze které se neustále kouří."
     },
     {
      "tier": 5,
      "name": "Strážce horizontu",
      "cost": 10600,
      "fx": {
       "attack_interval_set": 0.1,
       "damage_add": 2,
       "bonus_moab_damage": 4,
       "speed_far_pct": 1,
       "leak_rage_pct": 1,
       "leak_rage_duration": 7
      },
      "desc": "Čím dál po cestě slizáci dojdou, tím rychleji střílí (až dvojnásobně). Když brána ztratí životy, na 7 s ještě zrychlí. Poškození +2, do králů +4.",
      "visual": "Parní rotační dělo v platinovém krytu chrlící nepřetržitý proud střel."
     }
    ]
   ]
  },
  {
   "id": "oblehaci_katapult",
   "name": "Obléhací katapult",
   "cat": "military",
   "desc": "Těžký dělostřelecký stroj, který vrhá výbušné soudky se střelným prachem. Ničí celé skupiny i Přilboslizy.",
   "col": "#b45309",
   "ico": "💣",
   "short": "Katapult",
   "base": {
    "cost": 450,
    "range_px": 165,
    "damage": 1,
    "attack_interval_s": 1.4,
    "pierce": 18,
    "projectiles": 1,
    "explosion_radius_px": 45,
    "damage_type": "explosion",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 22
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Větší soudky",
      "cost": 220,
      "fx": {
       "explosion_radius_add_px": 15,
       "pierce_add": 8
      },
      "desc": "Zvyšuje poloměr výbuchu na 60 px a průraz na 26 slizáků.",
      "visual": "Ve lžíci katapultu leží dvakrát větší soudek s hořícím doutnákem."
     },
     {
      "tier": 2,
      "name": "Těžký prach",
      "cost": 400,
      "fx": {
       "damage_add": 1,
       "pierce_add": 10
      },
      "desc": "Výbuch způsobuje 2 poškození všem v okruhu a zasáhne až 36 slizáků.",
      "visual": "Rameno katapultu je zpevněné železnými pláty."
     },
     {
      "tier": 3,
      "name": "Hromový moždíř",
      "cost": 1250,
      "fx": {
       "damage_add": 2,
       "pierce_add": 24,
       "explosion_radius_add_px": 15,
       "knockback_px": 16
      },
      "desc": "Obří exploze (poloměr 75 px) udělí 4 poškození až 60 slizákům a odhodí je kousek zpět.",
      "visual": "Katapult je přestavěn na obří bronzový moždíř se širokým hrdlem."
     },
     {
      "tier": 4,
      "name": "Otřes země",
      "cost": 3500,
      "fx": {
       "stun_duration_s": 1.3,
       "damage_add": 2
      },
      "desc": "Uděluje 6 plošného poškození a na 1.3 sekundy omráčí (zastaví) všechny běžné slizáky v místě výbuchu.",
      "visual": "Kolem moždíře jsou těžké kovové vzpěry, které při výstřelu praskají do země."
     },
     {
      "tier": 5,
      "name": "Hněv titánů",
      "cost": 11500,
      "fx": {
       "damage_add": 12,
       "stun_duration_s": 2.5,
       "can_stun_moab": true,
       "knockback_px": 35,
       "damage_type_set": "true"
      },
      "desc": "Každý výbuch udělí 18 pravého poškození, zraní i Černé slizy, omráčí i krále na 2,5 s a běžné slizáky odhodí ještě dál.",
      "visual": "Kolosální černo-zlaté obléhací dělo zdobené hlavou lva."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Rychlý rumpál",
      "cost": 180,
      "fx": {
       "attack_interval_mult": 0.78
      },
      "desc": "Zkracuje interval střelby z 1.4 s na 1.09 s.",
      "visual": "Na boku stroje jsou dvě velká ozubená kola pro rychlé natahování."
     },
     {
      "tier": 2,
      "name": "Ohnivé šipky",
      "cost": 350,
      "fx": {
       "attack_interval_mult": 0.8,
       "range_add_px": 35,
       "projectile_speed_mult": 1.5
      },
      "desc": "Mění soudky na rychlé rachejtle, zvyšuje dostřel na 200 px a zkracuje interval na 0.87 s.",
      "visual": "Stroj má dřevěnou odpalovací rampu s rudými ohňostrojovými raketami."
     },
     {
      "tier": 3,
      "name": "Drtič králů",
      "cost": 1150,
      "fx": {
       "bonus_moab_damage": 15,
       "range_add_px": 25
      },
      "desc": "Specialista na velké cíle: udělí +15 bonusového poškození do všech slizových králů a obrů.",
      "visual": "Těžká balista střílející výbušná kopí s namalovanou tlamou draka."
     },
     {
      "tier": 4,
      "name": "Lovec obrů",
      "cost": 3300,
      "fx": {
       "bonus_moab_damage": 30,
       "ability": {
        "name": "Dračí harpuna",
        "cooldown_s": 30,
        "effect": "Vypálí obří výbušnou harpunu na nejsilnějšího slizového krále na mapě, udělí mu 750 poškození a na 6 s zvýší poškození, které dostává, o 25 %."
       }
      },
      "desc": "Dává 31 poškození do králů každým výstřelem. Aktivní schopnost ubere králi 750 životů a na 6 s zvýší poškození, které dostává, o 25 %.",
      "visual": "Ocelová balista se dvěma lučišti a zlatou harpunou připravenou k výstřelu."
     },
     {
      "tier": 5,
      "name": "Zhouba slizových králů",
      "cost": 11300,
      "fx": {
       "bonus_moab_damage": 95,
       "ability_upgrade": {
        "name": "Kopi osudu",
        "cooldown_s": 12,
        "effect": "Každých 12 sekund vypálí megastřelu za 3 500 poškození do krále a na 8 s zvýší poškození, které dostává, o 25 %."
       }
      },
      "desc": "Každý běžný výstřel dá králi 96 poškození a schopnost s 12s přebíjením dává 3 500 poškození a na 8 s zvýší poškození, které král dostává, o 25 %.",
      "visual": "Monumentální obléhací věž v černo-rudém pancíři s planoucím oštěpem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dlouhé rameno",
      "cost": 150,
      "fx": {
       "range_add_px": 40
      },
      "desc": "Zvyšuje dostřel katapultu na 205 px.",
      "visual": "Prodloužené dubové rameno katapultu s těžkým protizávažím."
     },
     {
      "tier": 2,
      "name": "Kamenné střepiny",
      "cost": 300,
      "fx": {
       "sub_fragments": 8,
       "fragment_damage": 1,
       "fragment_damage_type": "sharp"
      },
      "desc": "Z každého výbuchu vylétne do kruhu 8 ostrých střepin, které zasáhnou i Černé slizáky (imunní vůči výbuchu).",
      "visual": "Soudky jsou obalené železnými hřeby a ostrými kameny."
     },
     {
      "tier": 3,
      "name": "Hroznová střela",
      "cost": 980,
      "fx": {
       "cluster_bombs": 6,
       "cluster_damage": 1,
       "damage_type_set": "normal"
      },
      "desc": "Hlavní soudek vyvrhne 6 menších bomb, které okamžitě explodují kolem cíle a zraní absolutně každý druh slizáka.",
      "visual": "Široký katapult nabíjející svazek šesti spojených soudků."
     },
     {
      "tier": 4,
      "name": "Řetězový výbuch",
      "cost": 2950,
      "fx": {
       "recursive_every_2nd_shot": true,
       "cluster_damage_add": 1
      },
      "desc": "Každý druhý výstřel vyvolá po prvním hroznovém výbuchu ještě druhou vlnu 6 výbuchů (celkem 13 explozí z jedné rány!).",
      "visual": "Trojhlavňové trpasličí dělo se zlatými runami hoření."
     },
     {
      "tier": 5,
      "name": "Kobercové bombardování",
      "cost": 10800,
      "fx": {
       "recursive_every_shot": true,
       "damage_add": 6,
       "cluster_damage_add": 4,
       "attack_interval_mult": 0.8,
       "bomb_storm_damage": 1000,
       "bomb_storm_cooldown": 45
      },
      "desc": "Každý výstřel je řetězový a silnější. Když brána ztratí životy, spustí sama bombovou bouři: 1 000 poškození všem na mapě (nejvýš jednou za 45 s).",
      "visual": "Pevnostní dělostřelecká baterie obklopená hromadami zlatých soudků s prachem."
     }
    ]
   ]
  },
  {
   "id": "ricni_galera",
   "name": "Říční galéra",
   "cat": "military",
   "desc": "Ozbrojená hlídková loď, kterou lze postavit pouze do vody (hradního příkopu či řeky). Střílí naváděné šipky.",
   "col": "#0e7490",
   "ico": "⛵",
   "short": "Galéra",
   "base": {
    "cost": 325,
    "range_px": 155,
    "damage": 1,
    "attack_interval_s": 0.9,
    "pierce": 2,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "water",
    "radius_px": 19
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Strážní koš",
      "cost": 140,
      "fx": {
       "range_add_px": 45
      },
      "desc": "Zvyšuje dostřel lodi na 200 px.",
      "visual": "Vyšší stěžeň s dřevěným strážním košem na vrcholu."
     },
     {
      "tier": 2,
      "name": "Holubí pošta",
      "cost": 500,
      "fx": {
       "global_shared_vision": true
      },
      "desc": "Unikátní mechanika: Loď dokáže střílet na JAKÉHOKOLIV slizáka na celé mapě, který je v dosahu libovolné jiné tvé věže!",
      "visual": "Kolem stěžně krouží bílí poštovní holubi a na přídi je velký dalekohled."
     },
     {
      "tier": 3,
      "name": "Maják pravdy",
      "cost": 900,
      "fx": {
       "toggle_submerge_mode": true,
       "decamo_pulse_interval_s": 1,
       "can_see_camo": true
      },
      "desc": "Získá přepínatelný režim 'Maják': místo střelby vysílá každou sekundu světelnou vlnu, která trvale odhalí VŠECHNY Duchslizy v okruhu 200 px.",
      "visual": "Loď spustí kotvu a na stěžni se rozsvítí jasná magická lucerna."
     },
     {
      "tier": 4,
      "name": "Sluneční svatyně na vodě",
      "cost": 2900,
      "fx": {
       "submerge_damage_aura_dps": 8,
       "submerge_pierce": 60,
       "buff_water_towers_cooldown_pct": 0.15
      },
      "desc": "V režimu Majáku nejen odhaluje, ale zároveň pálí všechny slizáky v dosahu (8 DPS) a zkracuje přebíjení vodních věží o 15 %.",
      "visual": "Voda kolem lodi zlatě světélkuje a z lucerny sálá sluneční žár."
     },
     {
      "tier": 5,
      "name": "Archa vědění",
      "cost": 11000,
      "fx": {
       "submerge_damage_aura_dps": 40,
       "global_cooldown_reduction_pct": 0.3,
       "hero_xp_gain_mult": 1.5
      },
      "desc": "Aura dává 40 DPS v obřím okruhu. Zkracuje přebíjení VŠECH schopností na celé mapě o 30 % a Hrdina získává o 50 % více zkušeností!",
      "visual": "Zářící zlatobílá chrámová loď s kopulí ze světelné energie."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ocelové harpuny",
      "cost": 160,
      "fx": {
       "pierce_add": 3
      },
      "desc": "Zvyšuje průraz střel ze 2 na 5.",
      "visual": "Na přídi lodi je namontován vrhač těžkých harpun."
     },
     {
      "tier": 2,
      "name": "Řecký oheň",
      "cost": 350,
      "fx": {
       "damage_type_set": "normal",
       "damage_add": 1
      },
      "desc": "Harpuny mají +1 poškození a projdou přes železné helmy i zmrazené slizáky.",
      "visual": "Červeně malovaný trup lodi a hořící špičky harpun."
     },
     {
      "tier": 3,
      "name": "Lodní bombardér",
      "cost": 1350,
      "fx": {
       "explosion_radius_px": 50,
       "damage_add": 3,
       "bonus_moab_damage": 6
      },
      "desc": "Každý druhý útok vypálí z paluby těžkou dělovou kouli, která udělí plošné poškození (5 do běžných, 11 do králů).",
      "visual": "Uprostřed paluby stojí masivní lodní moždíř."
     },
     {
      "tier": 4,
      "name": "Královská salva z moří",
      "cost": 4000,
      "fx": {
       "bonus_moab_damage": 12,
       "ability": {
        "name": "Drakobijecká střela",
        "cooldown_s": 45,
        "effect": "Vypálí obří výbušnou střelu na nejsilnějšího slizáka: 1 500 poškození do cíle + 300 plošně kolem něj a na 6 s zvýší poškození, které cíl dostává, o 25 %."
       }
      },
      "desc": "Silnější děla. Aktivní schopnost udělí 1 500 poškození jedinou ranou.",
      "visual": "Velká válečná galéra v černo-červeném nátěru s obřím dělem na přídi."
     },
     {
      "tier": 5,
      "name": "Pán sedmi moří",
      "cost": 12800,
      "fx": {
       "passive_auto_missile_on_moab_spawn_damage": 400,
       "ability_upgrade": {
        "name": "Zkáza leviatana",
        "cooldown_s": 35,
        "effect": "Udělí 4 500 pravého poškození nejsilnějšímu cíli a na 8 s zvýší poškození, které dostává, o 40 %."
       }
      },
      "desc": "Pokaždé, když na mapu vstoupí jakýkoliv slizový král nebo obr, loď na něj automaticky zdarma vypálí salvu za 400 poškození!",
      "visual": "Pancéřovaná vlajková loď se čtyřmi zlatými děly a dračí hlavou na přídi."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dvojitá vesla",
      "cost": 180,
      "fx": {
       "attack_interval_mult": 0.75
      },
      "desc": "Zrychluje střelbu o 25 % (interval 0.67 s).",
      "visual": "Po obou bocích lodi přibude řada rychlých vesel."
     },
     {
      "tier": 2,
      "name": "Štěpné šipky",
      "cost": 480,
      "fx": {
       "split_on_hit_projectiles": 3,
       "split_pierce": 2
      },
      "desc": "Šipka se při nárazu do prvního slizáka rozpadne na 3 menší šipky, které pokračují dál.",
      "visual": "Dvě rychlé balisty vedle sebe na přední palubě."
     },
     {
      "tier": 3,
      "name": "Trojitá paluba",
      "cost": 1150,
      "fx": {
       "attack_interval_mult": 0.65
      },
      "desc": "Další výrazné zrychlení střelby (interval 0.44 s se štěpením střel).",
      "visual": "Vysoká nástavba s trojicí střílen nad sebou."
     },
     {
      "tier": 4,
      "name": "Průrazné oštěpy",
      "cost": 3150,
      "fx": {
       "damage_add": 1,
       "bonus_moab_damage": 3,
       "split_on_hit_projectiles": 4
      },
      "desc": "Hlavní střela i všechny 4 štěpné střely dávají +1 poškození a +3 extra poškození do slizových králů.",
      "visual": "Zlatě lemovaná galéra s těžkým opakovacím vrhačem oštěpů."
     },
     {
      "tier": 5,
      "name": "Velkoadmirál flotily",
      "cost": 11800,
      "fx": {
       "attack_interval_mult": 0.5,
       "buff_all_subs_damage_mult": 2,
       "buff_all_subs_pierce_add": 4
      },
      "desc": "Dvojnásobná kadence. Navíc VŠECHNY Říční galéry na mapě (včetně této) dávají dvojnásobné poškození a mají +4 průraz!",
      "visual": "Královská admirálská loď s modrozlatými plachtami a erbem koruny."
     }
    ]
   ]
  },
  {
   "id": "arkanni_carodej",
   "name": "Arkánní čaroděj",
   "cat": "magic",
   "desc": "Učený mág z královské věže, který vrhá magické blesky a pálí slizáky ohnivými kouzly.",
   "col": "#7c3aed",
   "ico": "🔮",
   "short": "Čaroděj",
   "base": {
    "cost": 400,
    "range_px": 150,
    "damage": 1,
    "attack_interval_s": 1,
    "pierce": 3,
    "projectiles": 1,
    "damage_type": "magic",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 20
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Naváděné střely",
      "cost": 160,
      "fx": {
       "homing_projectiles": true,
       "ignore_obstacles": true
      },
      "desc": "Magické střely se samy stáčejí za slizáky (nikdy neminou) a létají skrz překážky na mapě.",
      "visual": "Čaroděj má vysoký špičatý klobouk a fialově zářící kouli na holi."
     },
     {
      "tier": 2,
      "name": "Silnější zaklínadlo",
      "cost": 350,
      "fx": {
       "damage_add": 1,
       "pierce_add": 2
      },
      "desc": "Zvyšuje poškození na 2 a průraz na 5.",
      "visual": "Kolem čaroděje obíhají dva svítící runové prstence."
     },
     {
      "tier": 3,
      "name": "Arkánní hrot",
      "cost": 1500,
      "fx": {
       "damage_add": 4,
       "bonus_moab_damage": 6,
       "damage_type_set": "true",
       "attack_interval_mult": 0.7
      },
      "desc": "Rychlé energetické blesky (interval 0.7 s), které dávají 6 pravého poškození (12 do králů) a projdou i železnou helmou.",
      "visual": "Hůl je zakončena fialovým krystalem šlehajícím čisté blesky."
     },
     {
      "tier": 4,
      "name": "Mistr tajemných věd",
      "cost": 3800,
      "fx": {
       "damage_add": 5,
       "bonus_moab_damage": 10,
       "attack_interval_mult": 0.65,
       "range_add_px": 30
      },
      "desc": "Extrémně silný fokusovaný paprsek: 11 poškození (27 do králů) každých 0.45 s.",
      "visual": "Čaroděj se vznáší nad zemí v obklopení tří rotujících zlatých kruhů."
     },
     {
      "tier": 5,
      "name": "Arcimág království",
      "cost": 12500,
      "fx": {
       "damage_add": 10,
       "pierce_add": 10,
       "attack_interval_set": 0.22,
       "gains_dragon_breath_and_decamo": true,
       "can_see_camo": true
      },
      "desc": "Vrchol magie: střílí 4.5× za sekundu za 21 poškození (37 do králů), automaticky odhaluje Duchslizy a současně je pálí plamenem!",
      "visual": "Vznešený arcimág ve zlatofialovém rouchu obklopený levitujícími knihami kouzel."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ohnivá koule",
      "cost": 280,
      "fx": {
       "secondary_attack_fireball_interval_s": 2.6,
       "fireball_damage": 3,
       "fireball_radius_px": 45,
       "fireball_damage_type": "explosion"
      },
      "desc": "Každé 2.6 sekundy vystřelí kromě běžných útoků ohnivou kouli, která vybuchne za 3 poškození a ničí Přilboslizy.",
      "visual": "V druhé ruce čaroděje plane koule z oranžového ohně."
     },
     {
      "tier": 2,
      "name": "Ohnivá stěna",
      "cost": 450,
      "fx": {
       "spawn_fire_wall_on_track_interval_s": 4.5,
       "fire_wall_duration_s": 4,
       "fire_wall_dps": 8,
       "fire_wall_pierce": 20
      },
      "desc": "Každých 4.5 s vyčaruje na nejbližším úseku cesty Ohnivou stěnu, která pálí všechny procházející slizáky za 8 DPS.",
      "visual": "Roucho čaroděje má červené plamenné lemování."
     },
     {
      "tier": 3,
      "name": "Dračí dech",
      "cost": 1600,
      "fx": {
       "continuous_flame_stream": true,
       "flame_interval_s": 0.12,
       "flame_damage": 1,
       "flame_pierce": 6,
       "burn_dps": 2
      },
      "desc": "Chrlí nepřetržitý proud plamenů (8.3 zásahů za sekundu), který taví zástupy slizáků a zapaluje je.",
      "visual": "Čaroděj má masku ve tvaru zlaté dračí hlavy chrlící oheň."
     },
     {
      "tier": 4,
      "name": "Povolání fénixe",
      "cost": 3550,
      "fx": {
       "flame_damage_add": 1,
       "ability": {
        "name": "Ohnivý fénix",
        "cooldown_s": 40,
        "duration_s": 18,
        "effect": "Na 18 sekund vyvolá ohnivého fénixe, který krouží nad mapou a střílí po slizácích (4 poškození každých 0.15 s po celé mapě)."
       }
      },
      "desc": "Dvojnásobné poškození plamenů. Schopnost přivolá na 18 s létajícího Fénixe s celomapovým dosahem.",
      "visual": "Z ramen čaroděje vyrůstají plamenná křídla."
     },
     {
      "tier": 5,
      "name": "Pán ohnivého fénixe",
      "cost": 12300,
      "fx": {
       "permanent_phoenix": true,
       "ability_upgrade": {
        "name": "Proměna v arcifénixe",
        "cooldown_s": 45,
        "duration_s": 15,
        "effect": "Na 15 sekund promění čaroděje v obřího Lávového Fénixe, který chrlí 8 meteorů za sekundu (každý za 50 pravého poškození)."
       }
      },
      "desc": "Ohnivý Fénix krouží nad mapou TRVALE. Aktivní schopnost promění mága v apokalyptického Arcifénixe.",
      "visual": "Zlatohnědá sluneční svatyně, nad kterou neustále krouží obří plamenný pták."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Jasnozřivost",
      "cost": 170,
      "fx": {
       "range_add_px": 35,
       "projectile_speed_mult": 1.4
      },
      "desc": "Zvyšuje dosah čaroděje na 185 px a zrychluje let kouzel.",
      "visual": "Zelený magický kruh pod nohama čaroděje."
     },
     {
      "tier": 2,
      "name": "Pravdivé vidění",
      "cost": 250,
      "fx": {
       "can_see_camo": true,
       "range_add_px": 20
      },
      "desc": "Čaroděj vidí průhledné Duchslizy a získá +20 px k dosahu (celkem 205 px).",
      "visual": "Zelený drahokam na čele klobouku."
     },
     {
      "tier": 3,
      "name": "Světlo odhalení",
      "cost": 1200,
      "fx": {
       "decamo_pulse_interval_s": 1.8,
       "decamo_radius_px": 220
      },
      "desc": "Každých 1.8 sekundy vyšle záblesk, který trvale zviditelní VŠECHNY Duchslizy v okruhu 220 px pro ostatní věže.",
      "visual": "Čaroděj drží lucernu, která periodicky vysílá fialovo-zlatou vlnu světla."
     },
     {
      "tier": 4,
      "name": "Nekromant",
      "cost": 3200,
      "fx": {
       "graveyard_max_souls": 50,
       "spawn_zombie_packets": true,
       "zombie_damage": 2,
       "zombie_pierce": 5,
       "bonus_damage_per_10_souls": 1
      },
      "desc": "Každý slizák zničený v okolí plní 'Studnu duší'. Mág z nich neustále vyvolává přátelské Kostlivce, kteří jdou po cestě PROTI směru slizáků!",
      "visual": "Temně zelený plášť a hůl zakončená lebkou se zeleně planoucíma očima."
     },
     {
      "tier": 5,
      "name": "Král nemrtvých",
      "cost": 11500,
      "fx": {
       "graveyard_max_souls": 200,
       "spawn_zombie_moabs": true,
       "zombie_moab_damage": 50,
       "zombie_moab_pierce": 25,
       "buff_all_magic_towers_damage_add": 2
      },
      "desc": "Vyvolává celé armády přátelských Kostěných draků (každý rozdá až 1 250 poškození při cestě zpět!) a všem Magickým věžím dává +2 poškození.",
      "visual": "Nekromantský trůn z černého kamene obklopený zelenými přízraky."
     }
    ]
   ]
  },
  {
   "id": "kralovsky_alchymista",
   "name": "Královský alchymista",
   "cat": "magic",
   "desc": "Mistr lektvarů, který hází kyselinové baňky přes překážky, rozpouští zbroj slizáků a posiluje okolní obránce.",
   "col": "#65a30d",
   "ico": "⚗️",
   "short": "Alchymista",
   "base": {
    "cost": 420,
    "range_px": 140,
    "damage": 1,
    "attack_interval_s": 1.6,
    "pierce": 12,
    "projectiles": 1,
    "splash_radius_px": 40,
    "acid_dot_dps": 1,
    "acid_duration_s": 3,
    "damage_type": "normal",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 19
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Velké baňky",
      "cost": 200,
      "fx": {
       "splash_radius_add_px": 15,
       "pierce_add": 8
      },
      "desc": "Zvyšuje poloměr louže na 55 px a průraz na 20.",
      "visual": "Alchymista drží podstatně větší skleněné baňky se zelenou tekutinou."
     },
     {
      "tier": 2,
      "name": "Odvar průraznosti",
      "cost": 350,
      "fx": {
       "buff_nearest_tower_interval_s": 4,
       "buff_grants_lead_popping": true,
       "buff_bonus_moab_and_ceramic_damage": 1,
       "buff_shots": 12
      },
      "desc": "Každé 4 s hodí na nejbližší věž lektvar: jejích dalších 12 výstřelů prorazí Přilboslizy a dá +1 poškození do králů.",
      "visual": "U pasu alchymisty visí řada červených posilujících lahviček."
     },
     {
      "tier": 3,
      "name": "Elixír zuřivosti",
      "cost": 1350,
      "fx": {
       "buff_damage_add": 1,
       "buff_pierce_add": 2,
       "buff_attack_speed_pct": 0.15,
       "buff_range_pct": 0.1,
       "buff_shots": 25,
       "buff_duration_s": 5
      },
      "desc": "Pravidelně posiluje nejbližší útočnou věž: dává jí +1 poškození, +2 průraz, +15 % rychlost útoku a +10 % dosah!",
      "visual": "Alchymistický stůl s bublajícím fialovým kotlem a voňavým dýmem."
     },
     {
      "tier": 4,
      "name": "Královský životabudič",
      "cost": 2950,
      "fx": {
       "buff_damage_add": 2,
       "buff_pierce_add": 3,
       "buff_attack_speed_pct": 0.2,
       "buff_range_pct": 0.15,
       "buff_shots": 45,
       "buff_duration_s": 11,
       "can_keep_2_towers_buffed": true
      },
      "desc": "Výrazně silnější lektvar (+2 poškození, +3 průraz, +20 % rychlost), který udrží posílené až 3 věže v okolí současně.",
      "visual": "Zlatý destilační přístroj s jasně růžovou tekutinou."
     },
     {
      "tier": 5,
      "name": "Kámen mudrců",
      "cost": 13000,
      "fx": {
       "buff_is_permanent": true,
       "buff_damage_add": 3,
       "buff_pierce_add": 5,
       "buff_attack_speed_pct": 0.25
      },
      "desc": "Jakmile tato věž jednou posílí libovolnou věž v dosahu, tento obří bonus (+3 poškození, +5 průraz, +25 % rychlost) jí zůstane TRVALE do konce hry!",
      "visual": "Křišťálová svatyně s fontánou zlatého elixíru a levitujícím rudým kamenem mudrců."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Žíravý roztok",
      "cost": 220,
      "fx": {
       "acid_dot_dps_add": 2,
       "acid_duration_add_s": 1.5
      },
      "desc": "Kyselina na slizácích pálí za 3 DPS po dobu 4.5 sekundy.",
      "visual": "Tekutina v baňkách dostane jedovatě žlutou barvu."
     },
     {
      "tier": 2,
      "name": "Rozpouštědlo kamene",
      "cost": 450,
      "fx": {
       "strip_fortified_from_non_moab": true,
       "bonus_fortified_damage": 3
      },
      "desc": "Zásah okamžitě strhne vlastnost Kamenný sliz (Opevněný) ze všech běžných a středních slizáků a králům dává +3 poškození.",
      "visual": "Alchymista má těžkou koženou zástěru a ochranné brýle."
     },
     {
      "tier": 3,
      "name": "Výbušná směs",
      "cost": 1650,
      "fx": {
       "coat_moab_in_explosive": true,
       "moab_explosion_pct_of_max_hp": 0.1,
       "moab_explosion_radius_px": 90
      },
      "desc": "Obalí slizové krále a obry výbušným olejem. Když takto obalený král praskne, vybuchne a zraní všechny okolní slizáky za 10 % svého maximálního života!",
      "visual": "Baňky jiskří červenými plamínky a na stole jsou soudky s nitroglycerinem."
     },
     {
      "tier": 4,
      "name": "Lektvar běsnění",
      "cost": 3750,
      "fx": {
       "damage_add": 3,
       "ability": {
        "name": "Proměna v běsa",
        "cooldown_s": 40,
        "duration_s": 15,
        "effect": "Na 15 s promění alchymistu v obřího magického běsa, který vrhá paprsky energie (8 poškození každých 0.08 s!)."
       }
      },
      "desc": "Aktivní schopnost promění věž na 15 sekund v běsnící monstrum s obrovským poškozením.",
      "visual": "Alchymista drží v ruce bublající fialovou lahvičku se symbolem drápů."
     },
     {
      "tier": 5,
      "name": "Probuzení smečky",
      "cost": 11300,
      "fx": {
       "ability_upgrade": {
        "name": "Armáda běsů",
        "cooldown_s": 40,
        "duration_s": 18,
        "effect": "Promění v magické běsy nejen sebe, ale i 4 nejbližší věže úrovně 1–3! Každá z nich dává po dobu 18 s přes 120 DPS."
       }
      },
      "desc": "Schopnost promění alchymistu a 4 okolní menší věže v nezastavitelnou smečku běsů.",
      "visual": "Tajemná laboratoř s pěti magickými zrcadly proměny."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Rychlé míchání",
      "cost": 180,
      "fx": {
       "attack_interval_mult": 0.78
      },
      "desc": "Zkracuje interval házení z 1.6 s na 1.25 s.",
      "visual": "Malý dřevěný prak na rameni alchymisty."
     },
     {
      "tier": 2,
      "name": "Kyselinové louže",
      "cost": 320,
      "fx": {
       "leave_acid_pool_on_track": true,
       "pool_duration_s": 4,
       "pool_pierce": 10
      },
      "desc": "Pokud nemá na koho házet, hází baňky přímo na cestu, kde zůstávají jako kyselinové pasti pro další slizáky.",
      "visual": "Cesta v dosahu věže je pokrytá zelenými bublajícími skvrnami."
     },
     {
      "tier": 3,
      "name": "Železo ve zlato",
      "cost": 1200,
      "fx": {
       "instant_kill_lead": true,
       "cash_per_lead": 50
      },
      "desc": "Okamžitě jedinou ranou zničí jakéhokoliv Přilboslize a za každého ti vyplatí bonus +50 zlaťáků!",
      "visual": "Alchymista má zlatý plášť a hází baňky s tekutým zlatem."
     },
     {
      "tier": 4,
      "name": "Zlatá transmutace",
      "cost": 3150,
      "fx": {
       "gold_potion_interval_s": 3,
       "gold_coated_cash_multiplier": 2.5
      },
      "desc": "Každé 3 s hodí zlatý elixír, který obalí skupinu slizáků – za jejich zničení dostaneš 2.5× více zlaťáků (ignoruje krácení v pozdějších vlnách!).",
      "visual": "Zlatá věž s truhlou plnou zlaťáků u paty."
     },
     {
      "tier": 5,
      "name": "Mistr zmenšování",
      "cost": 11800,
      "fx": {
       "shrink_potion_interval_s": 5,
       "shrink_radius": 60,
       "shrink_targets": 10,
       "attack_interval_mult": 0.7
      },
      "desc": "Každých 5 s zmenší nejsilnější slizáky v dosahu (až 10 najednou, i Slizového obra a Královnu roje) na obyčejné Kapičky slizu. Hází rychleji.",
      "visual": "Mistr alchymie v diamantové zbroji držící lahvičku s miniaturním slizákem uvnitř."
     }
    ]
   ]
  },
  {
   "id": "strazni_hlaska",
   "name": "Strážní hláska",
   "cat": "support",
   "desc": "Podpůrná budova s válečným bubnem a praporem, která sama neútočí, ale posiluje všechny věže ve svém okruhu.",
   "col": "#1d4ed8",
   "ico": "🚩",
   "short": "Hláska",
   "base": {
    "cost": 650,
    "range_px": 150,
    "damage": 0,
    "attack_interval_s": 0,
    "pierce": 0,
    "projectiles": 0,
    "aura_range_bonus_pct": 0.15,
    "damage_type": "none",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 26
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Vysoký prapor",
      "cost": 250,
      "fx": {
       "range_add_px": 30
      },
      "desc": "Zvyšuje poloměr podpůrné aury hlásky ze 150 px na 180 px.",
      "visual": "Na střeše hlásky vlaje dlouhý modrozlatý královský prapor."
     },
     {
      "tier": 2,
      "name": "Válečné bubny",
      "cost": 800,
      "fx": {
       "aura_attack_speed_bonus_pct": 0.18
      },
      "desc": "Všechny věže v dosahu hlásky útočí o 18 % rychleji.",
      "visual": "Na ochozu stojí dva bubeníci s velkými okovanými bubny."
     },
     {
      "tier": 3,
      "name": "Cvičiště základních vojsk",
      "cost": 1200,
      "fx": {
       "basic_towers_pierce_add": 2,
       "basic_towers_range_pct": 0.1,
       "basic_towers_projectile_speed_pct": 0.25
      },
      "desc": "Všechny věže kategorie Základní (Lučištník, Čepová věž, Mrazivý mág) v dosahu získají +2 průraz a dalších +10 % k dosahu.",
      "visual": "Kolem hlásky jsou cvičné terče a stojany se zbraněmi."
     },
     {
      "tier": 4,
      "name": "Pevnost mistrů",
      "cost": 2900,
      "fx": {
       "free_tier1_upgrades_for_basic_towers": true,
       "aura_cooldown_reduction_pct": 0.2
      },
      "desc": "Všechny Základní věže v dosahu mají upgrady úrovně 1 ZDARMA a všechny věže v dosahu mají o 20 % kratší přebíjení schopností.",
      "visual": "Kamenná tvrz se zlatou střechou a sochami rytířů."
     },
     {
      "tier": 5,
      "name": "Citadela království",
      "cost": 11000,
      "fx": {
       "free_tier2_upgrades_for_basic_towers": true,
       "basic_towers_damage_add": 3,
       "turret_ballista_damage": 80,
       "turret_ballista_interval_s": 0.8,
       "turret_pierce": 30
      },
      "desc": "Základní věže v dosahu mají zdarma i úroveň 2 a získají +3 poškození! Citadela navíc sama střílí z obří střešní balisty (80 poškození každých 0.8 s).",
      "visual": "Velkolepý hradní palác s obří zlatou balistou na vrcholu hlavní věže."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ostražitá hlídka",
      "cost": 300,
      "fx": {
       "block_regrow_in_radius": true
      },
      "desc": "Slizáci v dosahu hlásky nemohou dorůstat (zastavuje regeneraci).",
      "visual": "Strážný na věži drží v ruce louč se zeleným plamenem."
     },
     {
      "tier": 2,
      "name": "Světlomet",
      "cost": 1100,
      "fx": {
       "can_see_camo": true,
       "grant_camo_vision_to_all_in_radius": true
      },
      "desc": "VŠECHNY věže v dosahu hlásky získají schopnost vidět a zasáhnout průhledné Duchslizy!",
      "visual": "Na vrcholu hlásky se otáčí velké zrcadlo se zářícím krystalem."
     },
     {
      "tier": 3,
      "name": "Královská zbrojnice",
      "cost": 3500,
      "fx": {
       "grant_true_damage_type_to_all_in_radius": true
      },
      "desc": "VŠECHNY věže v dosahu hlásky mohou zasáhnout a zranit jakýkoliv typ slizáka (jejich střely ignorují železné helmy, výbuchovou i mrazovou imunitu)!",
      "visual": "Kovářská dílna u paty věže se zářící kovadlinou."
     },
     {
      "tier": 4,
      "name": "Volání do zbraně",
      "cost": 4350,
      "fx": {
       "ability": {
        "name": "Bojový roh",
        "cooldown_s": 45,
        "duration_s": 12,
        "effect": "Na 12 sekund zvýší všem věžím v dosahu rychlost útoku o +50 % a průraz o +50 %."
       }
      },
      "desc": "Odemkne mocnou aktivní schopnost Bojový roh (+50 % rychlost a průraz pro okolí).",
      "visual": "Z ochozu věže vyčnívají dva obří zlaté válečné rohy."
     },
     {
      "tier": 5,
      "name": "Domobrana celé říše",
      "cost": 12500,
      "fx": {
       "ability_upgrade": {
        "name": "Královský rozkaz",
        "cooldown_s": 45,
        "duration_s": 15,
        "effect": "Na 15 sekund zdvojnásobí (+100 %) rychlost útoku i průraz VŠEM věžím po CELÉ MAPĚ!"
       }
      },
      "desc": "Schopnost zdvojnásobí rychlost útoku a průraz všech tvých věží na celé mapě po dobu 15 sekund.",
      "visual": "Monumentální válečná katedrála se zlatými zvony a prapory."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Smlouvání s cechy",
      "cost": 400,
      "fx": {
       "discount_upgrades_t1_to_t3_pct": 0.1
      },
      "desc": "Zlevňuje nákup věží a všech upgradů do úrovně 3 v dosahu hlásky o 10 %.",
      "visual": "U vchodu do hlásky je kupecký stánek s váhami."
     },
     {
      "tier": 2,
      "name": "Královské výsady",
      "cost": 500,
      "fx": {
       "discount_upgrades_t1_to_t3_pct": 0.15
      },
      "desc": "Zvyšuje slevu v dosahu na 15 % (lze kombinovat až ze 2 hlásek na slevu 25 %).",
      "visual": "Zlatá pečeť nad vchodem do věže."
     },
     {
      "tier": 3,
      "name": "Městská pokladnice",
      "cost": 1600,
      "fx": {
       "bonus_cash_per_pop_in_radius_pct": 0.5
      },
      "desc": "Za každého slizáka zničeného věžemi v dosahu této hlásky dostaneš o +50 % více zlaťáků!",
      "visual": "Hláska s měděnou střechou a truhlicemi vyskládanými kolem zdí."
     },
     {
      "tier": 4,
      "name": "Knihovna moudrosti",
      "cost": 3550,
      "fx": {
       "bonus_cash_from_farms_in_radius_pct": 0.2,
       "flashcard_cash_bonus_pct": 0.25
      },
      "desc": "Zvyšuje výdělek Zlatých dolů v dosahu o 20 % a zlaťáky z kartiček o 25 %.",
      "visual": "Věž je přestavěna na kamennou knihovnu s vitrážovými okny a svitky."
     },
     {
      "tier": 5,
      "name": "Velká akademie",
      "cost": 9500,
      "fx": {
       "absorb_farms": true,
       "base_income_per_wave": 600,
       "absorb_income_pct": 0.15
      },
      "desc": "Při koupi pohltí tvoje Zlaté doly v dosahu (zmizí z mapy napořád). Každou vlnu vydělá 600 zl a k tomu 15 % všeho, co jsi do pohlcených dolů dal.",
      "visual": "Zářící mramorová akademie se zlatou kopulí a obřím levitujícím Krystalem moudrosti."
     }
    ]
   ]
  },
  {
   "id": "zlaty_dul",
   "name": "Zlatý důl",
   "cat": "support",
   "desc": "Ekonomická budova, která sama neútočí, ale během každé vlny těží zlaťáky pro rychlé budování obrany.",
   "col": "#ca8a04",
   "ico": "⛏️",
   "short": "Zlatý důl",
   "base": {
    "cost": 950,
    "range_px": 80,
    "damage": 0,
    "attack_interval_s": 0,
    "pierce": 0,
    "projectiles": 0,
    "income_per_wave": 120,
    "payouts_per_wave": 4,
    "max_instances_in_versus": 2,
    "damage_type": "none",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 32
   },
   "paths": [
    [
     {
      "tier": 1,
      "name": "Hlubší šachty",
      "cost": 400,
      "fx": {
       "carts_add": 2
      },
      "desc": "+2 vozíky za vlnu (6 místo 4).",
      "visual": "Vchod do dolu je vyztužen dubovými trámy a ven vedou železné koleje."
     },
     {
      "tier": 2,
      "name": "Bohatá žíla",
      "cost": 550,
      "fx": {
       "carts_add": 2
      },
      "desc": "+2 další vozíky za vlnu (8).",
      "visual": "Ve vozících před dolem se třpytí velké hroudy ryzího zlata."
     },
     {
      "tier": 3,
      "name": "Trpasličí kamenolom",
      "cost": 1800,
      "fx": {
       "carts_set": 16
      },
      "desc": "Těží 16 vozíků za vlnu.",
      "visual": "Kamenná budova s vodním kolem a parním kladivem drtícím rudu."
     },
     {
      "tier": 4,
      "name": "Královská mincovna",
      "cost": 4350,
      "fx": {
       "carts_set": 5,
       "cart_value_set": 230
      },
      "desc": "Místo vozíků razí 5 truhel po 230 zl (1 150 zl za vlnu, hodnotu zvedá i druhá cesta).",
      "visual": "Velká budova se zlatou střechou a komínem, ze kterého stoupají zlaté jiskry."
     },
     {
      "tier": 5,
      "name": "Pokladnice dračí hory",
      "cost": 12400,
      "fx": {
       "cart_value_set": 700,
       "buff_all_other_farms_income_pct": 0.25
      },
      "desc": "Truhly mají hodnotu 700 zl (3 500 zl za vlnu) a všechny ostatní Zlaté doly vydělávají o 25 % víc.",
      "visual": "Hora plná zlata a drahokamů s trpasličí korunou na vrcholu."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dlouhodobý úrok",
      "cost": 300,
      "fx": {
       "cart_value_pct_add": 0.1
      },
      "desc": "Vozíky mají o 10 % vyšší hodnotu.",
      "visual": "Vedle dolu stojí dřevěná pokladnice se zámkem."
     },
     {
      "tier": 2,
      "name": "Cechovní úschovna",
      "cost": 600,
      "fx": {
       "cart_value_pct_add": 0.25,
       "flashcard_bonus_gold_add": 15
      },
      "desc": "Vozíky mají o dalších 25 % vyšší hodnotu a každý správný svitek dá +15 zl.",
      "visual": "Pokladnice je pobitá ocelovými pásy a hlídá ji strážný."
     },
     {
      "tier": 3,
      "name": "Královská banka",
      "cost": 2200,
      "fx": {
       "bank_mode": true,
       "cart_mult_set": 1.8,
       "compound_interest_per_wave_pct": 0.15,
       "bank_capacity": 7500
      },
      "desc": "Výnos jde do banky s 1,8× vyšší hodnotou a na konci vlny se uložená částka zúročí o 15 % (max. 7 500 zl, vybíráš tlačítkem). Víc vozíků z první cesty = víc do banky.",
      "visual": "Mramorová banka s velkými železnými dveřmi trezoru."
     },
     {
      "tier": 4,
      "name": "Půjčka koruny",
      "cost": 4600,
      "fx": {
       "bank_mode": true,
       "cart_mult_set": 2.5,
       "compound_interest_per_wave_pct": 0.15,
       "bank_capacity": 12000,
       "ability": {
        "name": "Okamžitá půjčka",
        "cooldown_s": 50,
        "effect": "Okamžitě ti vyplatí 4 000 zlaťáků (2 000 zl se pak splácí z budoucích výdělků)."
       }
      },
      "desc": "Banka ukládá 2,5× hodnotu vozíků, kapacita 12 000 zl. Schopnost: okamžitá půjčka 4 000 zl.",
      "visual": "Velkolepá banka s pozlacenými sloupy a královským znakem."
     },
     {
      "tier": 5,
      "name": "Císařská klenotnice",
      "cost": 13700,
      "fx": {
       "bank_capacity": 20000,
       "ability_upgrade": {
        "name": "Dar koruny",
        "cooldown_s": 60,
        "gold": 3000,
        "effect": "Okamžitě ti daruje 3 000 zlaťáků bez splácení."
       }
      },
      "desc": "Kapacita banky 20 000 zl. Schopnost každých 60 sekund daruje 3 000 zlaťáků.",
      "visual": "Pevnost z čistého zlata a rubínů, nad kterou se vznáší královské žezlo."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Samojízdný vozík",
      "cost": 200,
      "fx": {
       "cart_value_pct_add": 0.1,
       "sell_value_bonus_pct": 0.05
      },
      "desc": "Vozíky mají o 10 % vyšší hodnotu a důl jde prodat o 5 % dráž.",
      "visual": "Vozík se zlatem má vlastní plachtu a jede sám po kolejích."
     },
     {
      "tier": 2,
      "name": "Cenné drahokamy",
      "cost": 400,
      "fx": {
       "cart_value_pct_add": 0.2,
       "sell_value_bonus_pct": 0.1
      },
      "desc": "Vozíky mají o dalších 20 % vyšší hodnotu a důl jde prodat o 10 % dráž.",
      "visual": "Mezi zlatem se třpytí modré safíry a zelené smaragdy."
     },
     {
      "tier": 3,
      "name": "Kupecké tržiště",
      "cost": 1650,
      "fx": {
       "cart_mult_set": 2.5,
       "lives_generated_per_wave": 2
      },
      "desc": "Tržiště: vozíky mají 2,5× hodnotu a na konci vlny opraví +2 životy brány.",
      "visual": "Živé tržiště s barevnými stany, sudy a vozy."
     },
     {
      "tier": 4,
      "name": "Velký bazar",
      "cost": 4050,
      "fx": {
       "cart_mult_set": 5,
       "lives_generated_per_wave": 5,
       "buff_water_towers_income": 150
      },
      "desc": "Velký bazar: vozíky mají 5× hodnotu, +5 životů za vlnu a každá Říční galéra vydělá +150 zl.",
      "visual": "Rozsáhlý kupecký palác s hedvábnými baldachýny a karavanou."
     },
     {
      "tier": 5,
      "name": "Srdce obchodních cest",
      "cost": 13100,
      "fx": {
       "cart_mult_set": 15,
       "lives_generated_per_wave": 15,
       "global_tower_attack_speed_per_market_pct": 0.05
      },
      "desc": "Vozíky mají 15× hodnotu, +15 životů za vlnu (až 200 nad start) a všechny věže střílí o 5 % rychleji za každé tržiště.",
      "visual": "Zlatý kupecký palác s fontánou života a sochou bohyně hojnosti."
     }
    ]
   ]
  },
  {
   "id": "kladec_pasti",
   "name": "Kladeč pastí",
   "cat": "support",
   "desc": "Obranná dílna, která neútočí přímo na slizáky, ale hází na cestu ve svém dosahu hromádky železných ježků a pastí. Ideální pojistka před hradní bránou.",
   "col": "#64748b",
   "ico": "🪤",
   "short": "Pasti",
   "base": {
    "cost": 325,
    "range_px": 115,
    "damage": 1,
    "attack_interval_s": 1.65,
    "pierce": 5,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": true,
    "placement": "land",
    "radius_px": 20
   },
   "attack": {
    "pattern": "trap_on_track",
    "max_traps_on_track": 18,
    "trap_lifetime_s": 50,
    "trap_hitbox_radius_px": 14,
    "persist_between_waves": false,
    "target_selection": "random_track_point_in_range"
   },
   "projectile_look": "Svazek pěti šedých železných čtyřhrotých ježků (caltrops) s kovovým odleskem, který dopadne na cestu obloukem.",
   "isNew": true,
   "paths": [
    [
     {
      "tier": 1,
      "name": "Větší svazky",
      "cost": 150,
      "fx": {
       "pierce_add": 4
      },
      "desc": "Každá hromádka pastí na cestě má o +4 hroty více (celkem vydrží 9 zásahů před zničením).",
      "visual": "U paty dílny přibude dřevěná bedna plná čerstvě vykovaných železných hrotů."
     },
     {
      "tier": 2,
      "name": "Rozžhavené ostny",
      "cost": 280,
      "fx": {
       "damage_type_set": "normal",
       "burn_dps": 1,
       "burn_duration_s": 3
      },
      "desc": "Rozžhavené hroty prorazí i železné helmy Přilboslizů i zmrzlé slizáky a zapálí je na 3 s (1 poškození/s).",
      "visual": "Uvnitř dílny zaplane kovářská výheň s měchem a hroty v koši žhnou oranžovou barvou."
     },
     {
      "tier": 3,
      "name": "Medvědí čelisti",
      "cost": 850,
      "fx": {
       "damage_add": 2,
       "bonus_ceramic_damage": 4,
       "bonus_fortified_damage": 3,
       "stun_duration_s": 0.6
      },
      "desc": "Místo malých ježků klade těžké ocelové čelisti: +2 poškození (celkem 3), +4 do Zlatých slizů, +3 do kamenných a chyceného slizáka na 0,6 s znehybní.",
      "visual": "Kolem dílny visí na řetězech mohutné zubaté ocelové čelisti s napruženými péry."
     },
     {
      "tier": 4,
      "name": "Trpasličí minové pole",
      "cost": 2900,
      "fx": {
       "damage_add": 3,
       "explode_on_trap_deplete": true,
       "explosion_damage": 18,
       "explosion_radius_px": 60,
       "explosion_pierce": 25
      },
      "desc": "Zvyšuje poškození čelistí o +3 (celkem 6). Jakmile past spotřebuje poslední výdrž, exploduje za 18 poškození v okruhu 60 px (zasáhne až 25 slizáků).",
      "visual": "Dílna je přestavěna na kamennou zbrojnici s červenými výbušnými soudky a mosaznými rozbuškami."
     },
     {
      "tier": 5,
      "name": "Pevnost věčných min",
      "cost": 10300,
      "fx": {
       "damage_add": 6,
       "pierce_add": 6,
       "explosion_damage": 85,
       "explosion_radius_px": 95,
       "explosion_pierce": 60,
       "stun_moab_duration_s": 1.2
      },
      "desc": "Klade kolosální zlaté runové miny (poškození 12 na šlápnutí, výdrž 15). Výbuch po vyčerpání udělí 85 poškození v okruhu 95 px a na 1,2 s omráčí i slizové krále.",
      "visual": "Černo-zlatá trpasličí pevnost s dýmajícím komínem, jeřábem a žhnoucími magickými minami s rubínovým středem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dvojitý katapult",
      "cost": 180,
      "fx": {
       "attack_interval_mult": 0.72
      },
      "desc": "Mechanický podavač zrychluje kladení pastí (interval útoku se násobí 0,72×).",
      "visual": "Na střeše dílny přibude druhé dřevěné házecí rameno s pružinou."
     },
     {
      "tier": 2,
      "name": "Široký rozptyl",
      "cost": 320,
      "fx": {
       "range_add_px": 45,
       "max_traps_on_track_add": 10
      },
      "desc": "Zvyšuje dosah kladení o +45 px (na 160 px) a maximální počet současně ležících pastí o +10 (na 28).",
      "visual": "Věžička má otočnou mosaznou hlaveň s dvojitým bubnem a vyšší pozorovací stříškou."
     },
     {
      "tier": 3,
      "name": "Trhač králů",
      "cost": 1150,
      "fx": {
       "bonus_boss_damage": 9,
       "bonus_moab_damage": 9,
       "slow_moab_pct": 25,
       "slow_duration_s": 2.5
      },
      "desc": "Pasti mají zpětné harpunové háky: dávají +9 poškození za každý hrot do slizových králů a zpomalují je o 25 % na 2,5 s.",
      "visual": "Věž z tmavého železa ověšená těžkými kotvami, řetězy a rudým praporem lovců obrů."
     },
     {
      "tier": 4,
      "name": "Kobercový výsev",
      "cost": 3300,
      "fx": {
       "attack_interval_mult": 0.65,
       "ability": {
        "name": "Kobercový výsev",
        "kind": "carpet_of_spikes",
        "cooldown_s": 30,
        "effect": "Zrychluje kladení (interval ×0,65). Aktivní schopnost (cooldown 30 s): okamžitě pokryje celou cestu od začátku až k bráně 20 pastmi."
       },
       "ability_cooldown_s": 30,
       "ability_traps_count": 20
      },
      "desc": "Zrychluje kladení (interval ×0,65). Aktivní schopnost (cooldown 30 s): okamžitě pokryje celou cestu od začátku až k bráně 20 pastmi.",
      "visual": "Vysoká ocelová věž se čtyřmi výmetnicemi mířícími k nebi a ozubeným hodinovým strojem."
     },
     {
      "tier": 5,
      "name": "Bouře oceli",
      "cost": 10800,
      "fx": {
       "attack_interval_mult": 0.5,
       "bonus_boss_damage": 31,
       "passive_carpet_interval_s": 12,
       "passive_carpet_traps_count": 15
      },
      "desc": "Dvojnásobná rychlost kladení a celkem +31 poškození na hrot do bossů. Navíc každých 12 s automaticky vystřelí salvu 15 pastí po celé délce mapy.",
      "visual": "Monumentální parní baterie se zlatými hlavněmi, ze kterých neustále srší jiskry a létají ostny do všech stran."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Kalená ocel",
      "cost": 140,
      "fx": {
       "trap_lifetime_add_s": 50,
       "persist_between_waves": true
      },
      "desc": "Pasti na cestě vydrží o +50 s déle (celkem 100 s) a nerozpadnou se na konci vlny — zůstávají do dalších vln.",
      "visual": "Střecha dílny je pobitá modravými ocelovými pláty a vedle stojí sud s kalicím olejem."
     },
     {
      "tier": 2,
      "name": "Chytré zaměření",
      "cost": 240,
      "fx": {
       "allow_target_priority": true,
       "start_of_wave_burst_mult": 3,
       "start_of_wave_burst_duration_s": 3
      },
      "desc": "Umožňuje zvolit místo dopadu (blízko věže / nejdále po cestě k bráně) a na první 3 s každé vlny klade pasti 3× rychleji.",
      "visual": "Na střeše sedí trpasličí pozorovatel s mosazným kukátkem a směrovou korouhvičkou."
     },
     {
      "tier": 3,
      "name": "Diamantové hroty",
      "cost": 950,
      "fx": {
       "attack_interval_mult": 2.2,
       "pierce_add": 45,
       "trap_lifetime_add_s": 140,
       "max_traps_on_track_set": 12
      },
      "desc": "Klade pomaleji (interval ×2,2), ale každá hromádka má o +45 větší výdrž (celkem 50 zásahů) a vydrží na cestě až 240 sekund (max. 12 hromad).",
      "visual": "Kamenná pevnost s azurově modrou střechou, kde trpaslík brousí obří krystalové ostny."
     },
     {
      "tier": 4,
      "name": "Runová barikáda",
      "cost": 3150,
      "fx": {
       "damage_add": 3,
       "pierce_add": 50,
       "strip_camo_on_hit": true,
       "strip_regrow": true
      },
      "desc": "Zvyšuje poškození každého hrotu o +3 (celkem 4) a výdrž o dalších +50 (celkem 100 zásahů). Při dotyku trvale zruší průhlednost i dorůstání.",
      "visual": "Kolem věže levitují čtyři kamenné pilíře se zářícími modrými runami a uprostřed se točí krystalový brus."
     },
     {
      "tier": 5,
      "name": "Neprostupná brána království",
      "cost": 9900,
      "fx": {
       "damage_add": 8,
       "pierce_add": 200,
       "trap_lifetime_add_s": 360,
       "end_of_wave_cash_per_active_trap": 20
      },
      "desc": "Každá past má poškození 12, výdrž 300 zásahů a životnost 600 s (10 minut). Každá nespotřebovaná past na cestě navíc na konci vlny vygeneruje 20 zlaťáků.",
      "visual": "Zářící platinovo-zlatá citadela s runovým oltářem, který na cestu pokládá nezničitelné diamantové zátarasy."
     }
    ]
   ]
  },
  {
   "id": "lesni_druid",
   "name": "Lesní druid",
   "cat": "magic",
   "desc": "Strážce prastarého hvozdu, který vystřeluje vějíř ostrých trnů. Dokáže ovládnout blesky bouře, spoutat slizáky kořeny nebo probudit medvědí zuřivost.",
   "col": "#15803d",
   "ico": "🌿",
   "short": "Druid",
   "base": {
    "cost": 390,
    "range_px": 115,
    "damage": 1,
    "attack_interval_s": 1.05,
    "pierce": 1,
    "projectiles": 5,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 20
   },
   "attack": {
    "pattern": "cone_burst",
    "spread_deg": 28,
    "projectile_speed_px_s": 460
   },
   "projectile_look": "Zelenohnědý dřevěný trn se světle zelenou špičkou a drobným lístečkem na konci.",
   "isNew": true,
   "paths": [
    [
     {
      "tier": 1,
      "name": "Dubové trny",
      "cost": 160,
      "fx": {
       "pierce_add": 1,
       "damage_type_set": "normal"
      },
      "desc": "Tvrdé dubové trny proletí o 1 slizáka navíc (průraz 2) a prorazí železné helmy i zmrzlé slizáky.",
      "visual": "Druid má na ramenou dubovou kůru a jeho hůl je zakončena parožím."
     },
     {
      "tier": 2,
      "name": "Srdce hromu",
      "cost": 330,
      "fx": {
       "secondary_zap_interval_s": 2,
       "zap_damage": 2,
       "zap_bounce_targets": 8,
       "zap_damage_type": "energy"
      },
      "desc": "Každé 2,0 s navíc vyšle z hole kulový blesk, který přeskočí až na 8 slizáků a udělí každému 2 poškození.",
      "visual": "Drahokam v parohové holi modře jiskří a přes zelený plášť přebíhají drobné výboje."
     },
     {
      "tier": 3,
      "name": "Druid vichřice",
      "cost": 920,
      "fx": {
       "secondary_tornado_interval_s": 2.8,
       "tornado_pierce": 18,
       "tornado_knockback_px": 95
      },
      "desc": "Každé 2,8 s sešle po cestě větrné tornádo (průraz 18), které odfoukne běžné slizáky o 95 px zpět k jeskyni.",
      "visual": "Druid v bílomodrém rouchu obklopený malým vzdušným vírem a poletujícím listím."
     },
     {
      "tier": 4,
      "name": "Posel bouře",
      "cost": 3150,
      "fx": {
       "secondary_ball_lightning_interval_s": 4.2,
       "ball_lightning_dps": 8,
       "ball_lightning_radius_px": 65,
       "ball_lightning_freeze_chance": 0.25,
       "tornado_pierce_add": 22,
       "can_see_camo": true
      },
      "desc": "Vidí Duchslizy. Tornádo zasáhne až 40 slizáků a každých 4,2 s vypustí pomalou kouli blesků (8 poškození za sekundu v okruhu 65 px, 25% šance na zmrazení).",
      "visual": "Druid se vznáší nad kamenným kruhem, má bíle zářící oči a nad hlavou mu pluje bouřkový mrak."
     },
     {
      "tier": 5,
      "name": "Hněv nebeské bouře",
      "cost": 11300,
      "fx": {
       "tornado_affects_moab": true,
       "tornado_moab_knockback_px": 55,
       "ball_lightning_dps_add": 24,
       "zap_damage_add": 8,
       "zap_bounce_targets_add": 12
      },
      "desc": "Obří super-tornádo dokáže zatlačit zpět i slizové krále (o 55 px). Kulové blesky dávají 32 DPS a přímý blesk skáče na 20 cílů po 10 poškození.",
      "visual": "Majestátní bůh bouře ve zlatobílém plášti uprostřed zuřícího hurikánu plného zlatých blesků."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Trnitý houštin",
      "cost": 210,
      "fx": {
       "projectiles_add": 3,
       "spread_deg": 38
      },
      "desc": "Druid vystřeluje o +3 trny v každé salvě více (celkem 8 trnů v širším kuželu 38°).",
      "visual": "Kolem kamenného podstavce vyrůstají husté zelené kapradiny a šlahouny."
     },
     {
      "tier": 2,
      "name": "Dubové srdce",
      "cost": 310,
      "fx": {
       "strip_regrow": true,
       "bonus_regrow_damage": 2
      },
      "desc": "Všechny útoky druida trvale zbavují slizáky vlastnosti dorůstání (dorustajici) a udělují jim +2 poškození.",
      "visual": "Na hrudi druida svítí zelený smaragd ve tvaru dubového listu a trny mají zlatavé špičky."
     },
     {
      "tier": 3,
      "name": "Šlahouny pralesa",
      "cost": 1050,
      "fx": {
       "global_vine_grab_interval_s": 2.4,
       "vine_grab_damage_per_s": 8,
       "vine_after_pop_patch_duration_s": 4,
       "vine_patch_slow_pct": 35,
       "vine_patch_dps": 2
      },
      "desc": "Každé 2,4 s šlahoun kdekoli na mapě popadne nejsilnějšího běžného slizáka, drží ho na místě (8 DPS) a zanechá trnitý keř (4 s, zpomalení 35 %, 2 DPS).",
      "visual": "Podstavec je obtočen silnými živými kořeny s červenými květy, které se samy hýbou."
     },
     {
      "tier": 4,
      "name": "Dar úrody",
      "cost": 2950,
      "fx": {
       "range_add_px": 25,
       "ability": {
        "name": "Dar úrody",
        "kind": "jungle_bounty",
        "cooldown_s": 40,
        "effect": "Dosah +25 px a +2 životy brány za vlnu. Schopnost (cooldown 40 s): dá 320 zl + 130 zl za každý Zlatý důl v dosahu druida."
       },
       "ability_cooldown_s": 40,
       "ability_base_cash": 320,
       "ability_cash_per_farm_in_range": 130,
       "lives_generated_per_wave": 2
      },
      "desc": "Dosah +25 px a +2 životy brány za vlnu. Schopnost (cooldown 40 s): dá 320 zl + 130 zl za každý Zlatý důl v dosahu druida.",
      "visual": "Druid má korunu ze zlatého obilí a květů, kolem něj kvetou zlaté jabloně."
     },
     {
      "tier": 5,
      "name": "Duch prastarého hvozdu",
      "cost": 11800,
      "fx": {
       "full_track_thorns_dps": 12,
       "full_track_thorns_bonus_moab_dps": 18,
       "full_track_thorns_slow_pct": 25,
       "base_income_per_wave": 1000,
       "lives_generated_per_wave": 10
      },
      "desc": "Celá cesta po celé mapě trvale zaroste prastarými trny (12 DPS všem slizákům, +18 DPS bossům, zpomalení 25 %). Na konci každé vlny přidá 1000 zl a 10 životů.",
      "visual": "Obří živoucí stromový titán (Ent) se zářící smaragdovou korunou, zlatými runami v kůře a kvetoucím oltářem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Zálesákův dosah",
      "cost": 130,
      "fx": {
       "range_add_px": 30,
       "attack_interval_mult": 0.9
      },
      "desc": "Zvyšuje dosah druida o +30 px (na 145 px) a zrychluje útok o 10 % (interval ×0,9).",
      "visual": "Druid stojí na vyvýšeném pařezu a má delší vyřezávanou hůl."
     },
     {
      "tier": 2,
      "name": "Srdce pomsty",
      "cost": 270,
      "fx": {
       "speed_boost_per_leak_pct": 5,
       "max_leak_speed_boost_pct": 80,
       "base_attack_speed_bonus_pct": 10
      },
      "desc": "Zvyšuje rychlost útoku o +10 % a za každý ztracený život brány v bitvě získá dalších +5 % rychlosti útoku (až do maxima +80 %).",
      "visual": "Plášť druida má krvavě rudé lemování a kolem hole pulzuje červená aura."
     },
     {
      "tier": 3,
      "name": "Medvědí zuřivost",
      "cost": 880,
      "fx": {
       "damage_add": 1,
       "wrath_per_damage": 0.006,
       "wrath_max": 1,
       "wrath_reset": 3
      },
      "desc": "Poškození +1. Zrychluje s každým poškozením, které v bitvě dá (až o 100 %). Když 3 s nic nezraní, zklidní se.",
      "visual": "Druid má přes hlavu přehozenou hnědou medvědí kožešinu s tesáky a drápy na rukavicích."
     },
     {
      "tier": 4,
      "name": "Volání smečky",
      "cost": 2750,
      "fx": {
       "aura_other_druids_attack_speed_pct": 12,
       "max_pack_stacks": 5,
       "damage_add": 1,
       "pierce_add": 2,
       "aura_other_druids_pierce_add": 1
      },
      "desc": "Poškození +1, průraz +2. Druidové v dosahu se navzájem posilují: každý další přidá +12 % rychlosti a +1 průraz (nejvýš 5 druidů).",
      "visual": "Kožešina je černo-stříbrná (vlčí vůdce), u nohou druida sedí duchovní vlk a podstavec zdobí totem."
     },
     {
      "tier": 5,
      "name": "Vtělení prastaré šelmy",
      "cost": 10400,
      "fx": {
       "damage_add": 4,
       "attack_interval_mult": 0.55,
       "slimes_per_damage": 5,
       "slimes_damage_max": 12
      },
      "desc": "Poškození +4, téměř dvojnásobná rychlost. Čím víc slizáků je na mapě, tím silnější trny (+1 poškození za každých 5 slizáků, nejvýš +12).",
      "visual": "Obří černo-rudý prastarý medvědodlak ve zlaté runové zbroji, kolem kterého šlehá rudá energie zuřivosti."
     }
    ]
   ]
  },
  {
   "id": "stinovy_zved",
   "name": "Stínový zvěd",
   "cat": "magic",
   "desc": "Hbitý královský špeh v temném plášti, který od základu vidí průhledné Duchslizy a vrhá ostré ocelové hvězdice.",
   "col": "#334155",
   "ico": "🥷",
   "short": "Zvěd",
   "base": {
    "cost": 310,
    "range_px": 125,
    "damage": 1,
    "attack_interval_s": 0.62,
    "pierce": 2,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": true,
    "placement": "land",
    "radius_px": 18
   },
   "attack": {
    "pattern": "direct_throw",
    "spread_deg": 12,
    "projectile_speed_px_s": 580
   },
   "projectile_look": "Rotující čtyřcípá ocelová hvězdice (šuriken) s modrostříbrným odleskem a kruhovým otvorem uprostřed.",
   "isNew": true,
   "paths": [
    [
     {
      "tier": 1,
      "name": "Stínová disciplína",
      "cost": 170,
      "fx": {
       "range_add_px": 20,
       "attack_interval_mult": 0.82
      },
      "desc": "Zvyšuje dosah o +20 px (na 145 px) a zrychluje vrhání hvězdic (interval útoku ×0,82).",
      "visual": "Zvěd má tmavě modrou kuklu a kolem předloktí ovázané černé hedvábné pásky."
     },
     {
      "tier": 2,
      "name": "Břitké hrany",
      "cost": 260,
      "fx": {
       "pierce_add": 2,
       "camo_damage_bonus": 1
      },
      "desc": "Hvězdice proletí o +2 slizáky navíc (celkem 4) a udělují +1 bonusové poškození průhledným Duchslizům.",
      "visual": "Hvězdice v ruce zvěda mají červeně lakované středy a na opasku má pouzdra s náhradními čankami."
     },
     {
      "tier": 3,
      "name": "Dvojitý hod",
      "cost": 720,
      "fx": {
       "projectiles_set": 2,
       "spread_deg": 10
      },
      "desc": "Zvěd vrhá oběma rukama 2 hvězdice současně.",
      "visual": "Zvěd stojí v bojovém postoji s hvězdicemi v obou rukou a má přes rameno stříbrný nárameník."
     },
     {
      "tier": 4,
      "name": "Mistr pěti čepelí",
      "cost": 2650,
      "fx": {
       "projectiles_set": 5,
       "damage_add": 1,
       "spread_deg": 24,
       "damage_type_set": "normal"
      },
      "desc": "Vrhá vějíř 5 hvězdic najednou, zvyšuje poškození každé o +1 (celkem 2) a hvězdice prorazí i železné helmy.",
      "visual": "Mistr zvědů v bílo-modrém šatu se zlatou maskou a pěti zářícími hvězdicemi připravenými mezi prsty."
     },
     {
      "tier": 5,
      "name": "Velmistr stínů",
      "cost": 10100,
      "fx": {
       "projectiles_set": 8,
       "damage_add": 3,
       "attack_interval_mult": 0.55,
       "shadow_clone_homing_dagger_damage": 6
      },
      "desc": "Vrhá 8 hvězdic (poškození 5 každá) obrovskou rychlostí (interval ×0,55) a každý hod navíc vyšle naváděnou stínovou dýku (6 poškození).",
      "visual": "Postava v černo-zlaté zbroji obklopená dvěma poloprůhlednými stínovými klony, které hází zlaté hvězdice spolu s ní."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Omamný prach",
      "cost": 160,
      "fx": {
       "knockback_chance": 0.25,
       "knockback_px": 28,
       "slow_after_hit_pct": 15,
       "slow_duration_s": 1.5
      },
      "desc": "Každý zásah zpomalí slizáka o 15 % na 1,5 s a má 25% šanci ho zmást a poslat o 28 px zpět po cestě.",
      "visual": "U pasu zvěda visí fialové váčky s uspávacím pylem."
     },
     {
      "tier": 2,
      "name": "Kouřová clona",
      "cost": 290,
      "fx": {
       "strip_camo_on_hit": true,
       "decamo_radius_px": 35
      },
      "desc": "Zásah hvězdicí uvolní v okruhu 35 px obláček prachu, který trvale zviditelní všechny průhledné slizáky (včetně Stínoslizu).",
      "visual": "Zvěd má přes ústa šedou dýmovou masku a kolem nohou se mu převaluje jemný opar."
     },
     {
      "tier": 3,
      "name": "Škola stínů",
      "cost": 820,
      "fx": {
       "aura_other_ninjas_attack_speed_pct": 8,
       "aura_other_ninjas_range_pct": 5,
       "max_shinobi_stacks": 10
      },
      "desc": "Zvyšuje rychlost útoku o +8 % a dosah o +5 % všem Stínovým zvědům ve svém dosahu (sčítá se až 10×).",
      "visual": "Za zády zvěda stojí dřevěný stojan s katanou a černým praporem cechu špehů."
     },
     {
      "tier": 4,
      "name": "Velká sabotáž",
      "cost": 2950,
      "fx": {
       "ability": {
        "name": "Velká sabotáž",
        "kind": "sabotage_supply_lines",
        "cooldown_s": 45,
        "effect": "Aktivní schopnost (cooldown 45 s): na 15 sekund zpomalí všechny slizáky i slizové krále na mapě (i nově příchozí) o 50 %."
       },
       "ability_cooldown_s": 45,
       "ability_duration_s": 15,
       "ability_global_slow_pct": 50
      },
      "desc": "Aktivní schopnost (cooldown 45 s): na 15 sekund zpomalí všechny slizáky i slizové krále na mapě (i nově příchozí) o 50 %.",
      "visual": "Zvěd v temně rudé zbroji s dvojicí kouřových bomb v rukou a svitkem tajných rozkazů na zádech."
     },
     {
      "tier": 5,
      "name": "Pán noční sabotáže",
      "cost": 10500,
      "fx": {
       "ability_duration_s": 22,
       "ability_spawn_moab_hp_reduction_pct": 25,
       "aura_other_ninjas_damage_add": 2,
       "aura_other_ninjas_bonus_boss_damage_add": 5
      },
      "desc": "Sabotáž trvá 22 s a všichni slizoví králové, kteří se během ní objeví, přijdou o 25 % max. životů. Aura navíc dává všem zvědům v dosahu +2 poškození (+5 do bossů).",
      "visual": "Temný velitel na pagodovém podstavci obklopený fialovou mlhou a čtyřmi vznášejícími se nočními lucernami."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Naváděný hod",
      "cost": 150,
      "fx": {
       "homing_projectiles": true,
       "projectile_speed_mult": 1.2
      },
      "desc": "Hvězdice jsou o 20 % rychlejší a za letu se samy stáčí za pohybujícími se slizáky.",
      "visual": "Hvězdice mají zakřivené větrné čepele se zelenou runou uprostřed."
     },
     {
      "tier": 2,
      "name": "Železné ježky",
      "cost": 230,
      "fx": {
       "secondary_caltrops_interval_s": 2.6,
       "caltrops_damage": 1,
       "caltrops_pierce": 4
      },
      "desc": "Každé 2,6 s navíc hodí na nejbližší cestu železného ježka (1 poškození, výdrž 4 zásahy).",
      "visual": "Vedle zvěda leží kožený váček s vysypanými kovovými ostny."
     },
     {
      "tier": 3,
      "name": "Oslepující bomba",
      "cost": 960,
      "fx": {
       "every_nth_shot_flash_bomb": 4,
       "flash_bomb_damage": 4,
       "flash_bomb_radius_px": 60,
       "flash_bomb_stun_duration_s": 1.3,
       "flash_bomb_damage_type": "normal"
      },
      "desc": "Každý 4. útok hodí místo hvězdice oslepující bombu, která v okruhu 60 px udělí 4 pravá poškození a na 1,3 s omráčí slizáky.",
      "visual": "Zvěd drží v levé ruce kulatou černou pumu s jiskřícím doutnákem a přes oči má ochranné stínítko."
     },
     {
      "tier": 4,
      "name": "Přísavné nálože",
      "cost": 3200,
      "fx": {
       "secondary_sticky_bomb_interval_s": 3.8,
       "sticky_bomb_fuse_s": 2,
       "sticky_bomb_boss_damage": 160,
       "sticky_bomb_splash_damage": 35,
       "sticky_bomb_splash_radius_px": 55
      },
      "desc": "Každé 3,8 s hodí na nejsilnějšího slizového krále v dosahu přísavnou nálož, která po 2 s vybuchne za 160 poškození (a 35 poškození v okruhu 55 px).",
      "visual": "Zvěd má na zádech dřevěnou bednu s runovými patronami obalenými lepkavou pryskyřicí."
     },
     {
      "tier": 5,
      "name": "Mistr demolice",
      "cost": 11100,
      "fx": {
       "sticky_bomb_global_range": true,
       "sticky_bomb_boss_damage_set": 650,
       "sticky_bomb_splash_damage_set": 150,
       "can_stun_moab": true,
       "stun_moab_duration_s": 1
      },
      "desc": "Hází přísavné nálože na slizové krále po celé mapě! Každá nálož udělí 650 poškození hlavnímu cíli (150 okolo) a oslepující bomby omráčí i bosse na 1 s.",
      "visual": "Elitní sabotér v černo-purpurovém plášti s obří zlatou runovou bombou na zádech a planoucíma očima."
     }
    ]
   ]
  },
  {
   "id": "gryfi_jezdec",
   "name": "Gryfí jezdec",
   "cat": "military",
   "desc": "Královský rytíř na okřídleném gryfovi. Jeho hnízdo zabírá místo na zemi, ale samotný gryf krouží vysoko nad mapou, ignoruje překážky a pálí salvy šipek.",
   "col": "#b45309",
   "ico": "🪶",
   "short": "Gryf",
   "base": {
    "cost": 460,
    "range_px": 9999,
    "damage": 1,
    "attack_interval_s": 1.15,
    "pierce": 3,
    "projectiles": 8,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 24
   },
   "attack": {
    "pattern": "orbit_radial_burst",
    "orbit_radius_px": 95,
    "flight_speed_px_s": 135,
    "ignores_obstacles": true,
    "projectile_speed_px_s": 500
   },
   "projectile_look": "Opeřená ocelová šipka se zlatými letkami vystřelená ze vzduchu.",
   "isNew": true,
   "paths": [
    [
     {
      "tier": 1,
      "name": "Rychlá křídla",
      "cost": 180,
      "fx": {
       "attack_interval_mult": 0.78,
       "flight_speed_mult": 1.2
      },
      "desc": "Gryf létá o 20 % rychleji a jezdec vypouští salvy šipek častěji (interval útoku ×0,78).",
      "visual": "Gryf má delší bílé letky na křídlech a jezdec má modrý plášť."
     },
     {
      "tier": 2,
      "name": "Hustá salva",
      "cost": 290,
      "fx": {
       "projectiles_add": 4,
       "pierce_add": 1
      },
      "desc": "V každé kruhové salvě vystřelí o +4 šipky více (celkem 12 šipek) a zvyšuje průraz každé o +1 (na 4).",
      "visual": "Po obou stranách sedla gryfa přibudou dva velké bubnové toulce na šipky."
     },
     {
      "tier": 3,
      "name": "Lovec monster",
      "cost": 1100,
      "fx": {
       "secondary_moab_missile_interval_s": 2.4,
       "moab_missile_count": 2,
       "moab_missile_damage": 16,
       "moab_missile_pierce": 3,
       "moab_missile_damage_type": "explosion"
      },
      "desc": "Každé 2,4 s vypálí jezdec 2 naváděné dračí rakety přímo na slizové krále kdekoli na mapě (16 výbušného poškození každá).",
      "visual": "Gryf má ocelovou přilbici a pod křídly připevněné mosazné odpalovače raket."
     },
     {
      "tier": 4,
      "name": "Nebeská eskadra",
      "cost": 3550,
      "fx": {
       "attack_interval_mult": 0.55,
       "projectiles_add": 4,
       "moab_missile_count_set": 4,
       "moab_missile_damage_add": 10
      },
      "desc": "Střílí téměř dvojnásobnou rychlostí (interval ×0,55), 16 šipek v salvě a 4 naváděné rakety po 26 poškození do slizových králů.",
      "visual": "Zlatomodrá královská zbroj na gryfovi i jezdci, za křídly zůstává světle modrá vzdušná stopa."
     },
     {
      "tier": 5,
      "name": "Pán nebeské pevnosti",
      "cost": 12300,
      "fx": {
       "projectiles_set": 24,
       "damage_add": 4,
       "pierce_add": 6,
       "damage_type_set": "normal",
       "moab_missile_interval_s": 1,
       "moab_missile_damage_set": 55
      },
      "desc": "Vypouští kruhy 24 průrazných šipek (poškození 5, průraz 10, typ normal) a každou 1,0 s pálí 4 rakety po 55 poškození do bossů.",
      "visual": "Kolosální nebeský arcigryf ve zlaté plátové zbroji se čtyřmi křídly a zářící svatozáří."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Zápalné pumy",
      "cost": 190,
      "fx": {
       "drop_bomb_on_track_interval_s": 1.6,
       "track_bomb_damage": 3,
       "track_bomb_radius_px": 45,
       "track_bomb_pierce": 15,
       "track_bomb_damage_type": "explosion"
      },
      "desc": "Kdykoli gryf přelétá nad cestou (max. každé 1,6 s), shodí dolů zápalnou pumu (3 poškození v okruhu 45 px, průraz 15).",
      "visual": "Pod břichem gryfa visí kožený koš plný kulatých černých pum."
     },
     {
      "tier": 2,
      "name": "Bystrý zrak gryfa",
      "cost": 260,
      "fx": {
       "can_see_camo": true,
       "camo_damage_bonus": 1
      },
      "desc": "Gryf vidí průhledné Duchslizy a všechny jeho útoky (šipky i pumy) jim udělují +1 poškození.",
      "visual": "Oči gryfa jasně zlatě svítí a jezdec má na přilbě krystalové hledí."
     },
     {
      "tier": 3,
      "name": "Kobercový nálet",
      "cost": 980,
      "fx": {
       "track_bomb_cluster_count": 4,
       "track_bomb_damage_add": 4,
       "track_bomb_radius_add_px": 15
      },
      "desc": "Místo jedné pumy shazuje řadu 4 pum za sebou, každá udělí o +4 poškození více (celkem 7) v okruhu 60 px.",
      "visual": "Hnízdo na zemi má muniční jeřáb a gryf nese těžký dřevěno-ocelový bombardovací závěs."
     },
     {
      "tier": 4,
      "name": "Soudný den z nebes",
      "cost": 3400,
      "fx": {
       "track_bomb_damage_add": 8,
       "ability": {
        "name": "Soudný den z nebes",
        "kind": "ground_zero_strike",
        "cooldown_s": 40,
        "effect": "Pumy dávají 15 poškození. Aktivní schopnost (cooldown 40 s): shodí obří sud střelného prachu, který dá 220 poškození všem na mapě a na 2 s je omráčí."
       },
       "ability_cooldown_s": 40,
       "ability_global_damage": 220,
       "ability_stun_duration_s": 2
      },
      "desc": "Pumy dávají 15 poškození. Aktivní schopnost (cooldown 40 s): shodí obří sud střelného prachu, který dá 220 poškození všem na mapě a na 2 s je omráčí.",
      "visual": "Černo-červeně opancéřovaný válečný gryf nesoucí v pařátech obří zlatě okovaný sud."
     },
     {
      "tier": 5,
      "name": "Posel apokalypsy",
      "cost": 11900,
      "fx": {
       "track_bomb_damage_set": 40,
       "ability_global_damage_set": 850,
       "ability_cooldown_s": 30,
       "ability_stun_moab_duration_s": 3.5
      },
      "desc": "Kobercové pumy dávají 40 poškození každá. Schopnost (cooldown 30 s) udělí 850 poškození všem nepřátelům na mapě a na 3,5 s omráčí i slizové krále.",
      "visual": "Ohnivý fénix-gryf v dračím pancíři, kolem jehož hnízda stojí čtyři obří runové pumy."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ostré pařáty",
      "cost": 150,
      "fx": {
       "pierce_add": 3,
       "projectile_speed_mult": 1.25
      },
      "desc": "Šipky mají o +3 vyšší průraz (celkem 6) a letí o 25 % rychleji.",
      "visual": "Pařáty gryfa jsou okované ocelovými drápy a šipky mají stříbrné hroty."
     },
     {
      "tier": 2,
      "name": "Středová dráha",
      "cost": 280,
      "fx": {
       "centered_path": true,
       "flight_speed_mult": 1.1
      },
      "desc": "Přidá nový režim letu: kroužení kolem středu mapy. Gryf létá o 10 % rychleji.",
      "visual": "Na hnízdě přibude barevný praporek a jezdec drží zdobené zlaté otěže."
     },
     {
      "tier": 3,
      "name": "Naváděné šipky",
      "cost": 1050,
      "fx": {
       "attack_mode_set": "targeted_homing_stream",
       "projectiles_set": 3,
       "attack_interval_mult": 0.45,
       "homing_projectiles": true
      },
      "desc": "Místo střílení naslepo do kruhu jezdec míří přímo na slizáky a pálí naváděné trojité salvy více než dvojnásobnou rychlostí.",
      "visual": "Jezdec třímá opakovací trpasličí arbalest na otočném kloubu v sedle."
     },
     {
      "tier": 4,
      "name": "Přízrak oblohy",
      "cost": 3500,
      "fx": {
       "secondary_explosive_shell_every_n_shots": 2,
       "shell_damage": 8,
       "shell_radius_px": 45,
       "damage_add": 1,
       "damage_type_set": "normal"
      },
      "desc": "Šipky dávají +1 poškození (projdou vším) a každý 2. výstřel doprovází výbušná střela (8 poškození v okruhu 45 px).",
      "visual": "Velký šedozlatý gryf s dvojhlavňovým mechanickým dělem na hřbetě."
     },
     {
      "tier": 5,
      "name": "Létající citadela",
      "cost": 12500,
      "fx": {
       "independent_turrets_count": 2,
       "attack_interval_mult": 0.5,
       "damage_add": 2,
       "bonus_boss_damage": 2,
       "shell_damage_set": 20
      },
      "desc": "Dvě nezávislé střelecké věžičky v sedle pálí proud naváděných šipek (poškození 4, +2 do bossů) a výbušných granátů (20 poškození) po celé mapě.",
      "visual": "Gigantický královský gryf nesoucí na zádech pancéřovanou věž se třemi zlatými kanóny a vlajícími prapory."
     }
    ]
   ]
  },
  {
   "id": "oblehaci_mozdir",
   "name": "Obléhací moždíř",
   "cat": "military",
   "desc": "Těžké dělostřelectvo s neomezeným dostřelem, které obloukem přes všechny překážky ostřeluje přesné místo na mapě zvolené hráčem.",
   "col": "#57534e",
   "ico": "🎯",
   "short": "Moždíř",
   "base": {
    "cost": 480,
    "range_px": 9999,
    "damage": 2,
    "attack_interval_s": 2,
    "pierce": 25,
    "projectiles": 1,
    "damage_type": "explosion",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 24
   },
   "attack": {
    "pattern": "target_ground_point",
    "explosion_radius_px": 52,
    "shell_flight_time_s": 0.55,
    "ignores_obstacles": true,
    "scatter_radius_px": 14
   },
   "projectile_look": "Velká černá litinová puma s kouřovou stopou letící vysokým obloukem a terčem na zemi.",
   "isNew": true,
   "paths": [
    [
     {
      "tier": 1,
      "name": "Větší ráže",
      "cost": 190,
      "fx": {
       "explosion_radius_add_px": 15,
       "pierce_add": 15
      },
      "desc": "Poloměr výbuchu se zvětšuje o +15 px (na 67 px) a výbuch zasáhne o +15 slizáků více (celkem 40).",
      "visual": "Hlaveň moždíře má širší bronzové hrdlo a vedle leží větší dělové koule."
     },
     {
      "tier": 2,
      "name": "Drtivý dopad",
      "cost": 310,
      "fx": {
       "damage_add": 2
      },
      "desc": "Těžší nálož zvyšuje poškození výbuchu o +2 (celkem 4 poškození každému zasaženému slizákovi).",
      "visual": "Podstavec moždíře je zpevněn železnými skobami zaraženými do země."
     },
     {
      "tier": 3,
      "name": "Otřesná vlna",
      "cost": 920,
      "fx": {
       "stun_duration_s": 1.1,
       "shockwave_outer_radius_px": 95,
       "shockwave_damage": 1,
       "bonus_ceramic_damage": 3
      },
      "desc": "Výbuch na 1,1 s omráčí zasažené slizáky, dá +3 poškození do Zlatých slizů a vyšle tlakovou vlnu do 95 px (1 poškození).",
      "visual": "Masivní ocelový moždíř s odpruženými písty po stranách a lebkou na hlavni."
     },
     {
      "tier": 4,
      "name": "Drsňák",
      "cost": 3200,
      "fx": {
       "damage_add": 7,
       "explosion_radius_add_px": 25,
       "pierce_add": 35,
       "bonus_boss_damage": 10,
       "can_stun_moab": true,
       "stun_moab_duration_s": 0.6,
       "damage_type_set": "normal"
      },
      "desc": "Obří granát udělí o +7 poškození víc (celkem 11, do králů +10) v okruhu 92 px, zraní i Černé slizy a na 0,6 s otřese i králi.",
      "visual": "Černo-žlutě pruhovaná pevnostní baterie s obřím kovovým hmoždířem a navijákem na granáty."
     },
     {
      "tier": 5,
      "name": "Kladivo nebes",
      "cost": 11300,
      "fx": {
       "damage_add": 24,
       "explosion_radius_add_px": 45,
       "pierce_add": 80,
       "bonus_boss_damage": 35,
       "stun_duration_s": 2.2,
       "stun_moab_duration_s": 1.4
      },
      "desc": "Kataklyzmatické výbuchy (poškození 35, do bossů 80) v obřím okruhu 137 px omráčí běžné slizáky na 2,2 s a slizové krále na 1,4 s.",
      "visual": "Kolosální černo-zlatý obléhací kolos se žhnoucími runami v hlavni, při jehož výstřelu praská země."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Rychlé nabíjení",
      "cost": 170,
      "fx": {
       "attack_interval_mult": 0.75
      },
      "desc": "Obsluha nabíjí moždíř o čtvrtinu rychleji (interval útoku ×0,75).",
      "visual": "Vedle hlavně přibude dřevěný skluz na koule a nabiják na tyči."
     },
     {
      "tier": 2,
      "name": "Bleskové nabíjení",
      "cost": 320,
      "fx": {
       "attack_interval_mult": 0.72
      },
      "desc": "Nabíjí ještě o 28 % rychleji.",
      "visual": "Zásobník granátů vedle hlavně."
     },
     {
      "tier": 3,
      "name": "Těžké granáty",
      "cost": 1050,
      "fx": {
       "damage_type_set": "normal",
       "damage_add": 1,
       "bonus_moab_damage": 4,
       "bonus_fortified_damage": 4,
       "bonus_ceramic_damage": 4,
       "bonus_stunned_damage": 3,
       "scatter_radius_px": 8,
       "attack_interval_mult": 0.85
      },
      "desc": "Granáty zraní i Černé slizy. Poškození +1, králům, tuhým a kamenným slizákům +4, omráčeným +3.",
      "visual": "Dvě hlavně s těžkými granáty."
     },
     {
      "tier": 4,
      "name": "Dělostřelecká baterie",
      "cost": 3400,
      "fx": {
       "attack_interval_mult": 0.36,
       "bonus_stunned_damage": 6,
       "ability": {
        "name": "Dělostřelecká palba",
        "kind": "artillery_barrage",
        "cooldown_s": 35,
        "effect": "Dvojnásobná kadence a +6 poškození do omráčených cílů. Schopnost (cooldown 35 s): na 8 s ztrojnásobí rychlost střelby."
       },
       "ability_cooldown_s": 35,
       "ability_duration_s": 8,
       "ability_fire_rate_mult": 3
      },
      "desc": "Baterie hlavní střílí skoro třikrát rychleji, omráčeným dává +6 poškození. Schopnost (jednou za 35 s): na 8 s ztrojnásobí rychlost střelby.",
      "visual": "Věž se třemi hlavněmi v trojúhelníkové formaci a automatickým pásovým podavačem munice."
     },
     {
      "tier": 5,
      "name": "Pán hromové palby",
      "cost": 11600,
      "fx": {
       "damage_add": 6,
       "bonus_moab_damage": 15,
       "ability_global_bombardment_waves": 10,
       "ability_wave_damage": 60,
       "ability_wave_stun_s": 1
      },
      "desc": "Nepřetržitý déšť granátů (+6 poškození, +15 do bossů). Schopnost navíc spustí 10 celomapových salv (60 poškození a 1 s omráčení každá).",
      "visual": "Zlatem a platinou kovaná čtyřhlavňová pevnost s parními písty a modrými blesky kolem ústí."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Přesná muška",
      "cost": 140,
      "fx": {
       "scatter_radius_px": 0,
       "allow_auto_follow_target": true,
       "can_see_camo": true
      },
      "desc": "Granáty dopadají přesně, moždíř vidí Duchslizy a dá se zapnout automatické sledování slizáků.",
      "visual": "Na boku moždíře je připevněn mosazný kvadrant a olovnice."
     },
     {
      "tier": 2,
      "name": "Řecký oheň",
      "cost": 270,
      "fx": {
       "burn_dps": 3,
       "burn_duration_s": 3.5
      },
      "desc": "Zasažení slizáci začnou hořet na 3,5 s za 3 poškození za sekundu.",
      "visual": "Hrdlo moždíře je zbarvené do červena a koule jsou napuštěné hořlavou smůlou."
     },
     {
      "tier": 3,
      "name": "Světlice odhalení",
      "cost": 1150,
      "fx": {
       "strip_camo_on_hit": true,
       "decamo_radius_px": 85,
       "leave_fire_patch_duration_s": 2.5,
       "fire_patch_dps": 2
      },
      "desc": "Každý výbuch v okruhu 85 px trvale zviditelní všechny průhledné Duchslizy a zanechá na zemi ohnivou louži (2,5 s, 2 poškození za sekundu).",
      "visual": "Moždíř zdobený zlatým sluncem a bednou s jasně svítícími magickými světlicemi."
     },
     {
      "tier": 4,
      "name": "Runový moždíř",
      "cost": 3150,
      "fx": {
       "strip_fortified_from_non_moab": true,
       "strip_regrow": true,
       "strip_lead": true,
       "burn_dps_add": 8
      },
      "desc": "Výbuch strhne z běžných slizáků železné helmy, kamenný krunýř i dorůstání a zvýší hoření o +8 DPS (celkem 11 DPS).",
      "visual": "Runový moždíř z fialovo-zlatého kovu, jehož ústí plive modrofialové očistné plameny."
     },
     {
      "tier": 5,
      "name": "Popelavý soud",
      "cost": 10900,
      "fx": {
       "burn_dps_set": 45,
       "burn_bonus_boss_dps": 35,
       "burn_duration_s": 8,
       "fire_patch_radius_px": 95,
       "fire_patch_dps_set": 15
      },
      "desc": "Promění cílovou oblast v peklo (15 poškození za sekundu na zemi). Zasažení slizáci hoří za 45 za sekundu, slizoví králové za 80, po dobu 8 sekund.",
      "visual": "Démonická sopečná baterie ve tvaru dračí tlamy chrlící žhnoucí lávové meteory k obloze."
     }
    ]
   ]
  },
  {
   "id": "trpaslici_inzenyr",
   "name": "Trpasličí inženýr",
   "cat": "support",
   "desc": "Vynalézavý trpasličí mistr s hřebíkometem, který kolem sebe staví malé automatické střílny, líčí pasti a přetaktovává okolní věže.",
   "col": "#ca8a04",
   "ico": "🔧",
   "short": "Inženýr",
   "base": {
    "cost": 370,
    "range_px": 130,
    "damage": 1,
    "attack_interval_s": 0.72,
    "pierce": 3,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 19
   },
   "attack": {
    "pattern": "direct_and_build_sentries",
    "projectile_speed_px_s": 540
   },
   "projectile_look": "Dlouhý kovový hřebík s plochou hlavičkou vystřelený stlačenou párou.",
   "isNew": true,
   "paths": [
    [
     {
      "tier": 1,
      "name": "Automatické střílny",
      "cost": 200,
      "fx": {
       "spawn_sentry_interval_s": 9,
       "sentry_duration_s": 25,
       "max_active_sentries": 3,
       "sentry_damage": 1,
       "sentry_attack_interval_s": 0.9,
       "sentry_pierce": 2,
       "sentry_range_px": 115
      },
      "desc": "Inženýr každých 9 s postaví v dosahu malou automatickou střílnu (trvá 25 s, max. 3 současně, útok každých 0,9 s, poškození 1, průraz 2).",
      "visual": "Inženýr má na hlavě žlutou hornickou přilbu, v levé ruce francouzský klíč a u nohou brašnu s nářadím."
     },
     {
      "tier": 2,
      "name": "Rychlá montáž",
      "cost": 260,
      "fx": {
       "spawn_sentry_interval_s": 5.5,
       "max_active_sentries": 4
      },
      "desc": "Staví střílny mnohem rychleji (každých 5,5 s) a může mít až 4 aktivní střílny najednou.",
      "visual": "Na zádech inženýra přibude parní kotlík s tlakoměrem a měděnými trubkami."
     },
     {
      "tier": 3,
      "name": "Těžké hřeby",
      "cost": 780,
      "fx": {
       "pierce_add": 4,
       "sentry_pierce_add": 2,
       "damage_type_set": "normal",
       "sentry_damage_type_set": "normal",
       "attack_interval_mult": 0.75
      },
      "desc": "Hřebíkomet inženýra i všech střílen prorazí železné helmy (typ normal), mají vyšší průraz (+4 inženýr, +2 střílny) a střílí rychleji.",
      "visual": "Inženýr drží masivní mosazný parní hřebíkomet a střílny mají ocelové štíty."
     },
     {
      "tier": 4,
      "name": "Mistr konstruktér",
      "cost": 3000,
      "fx": {
       "sentry_types_set": [
        "crushing_mace",
        "explosion_bomb",
        "laser_beam",
        "frost_pulse"
       ],
       "max_active_sentries": 5,
       "sentry_damage_add": 2
      },
      "desc": "Staví až 5 specializovaných střílen (+2 poškození): Drtící palcát (proti Zlatým), Pumomet (plošný), Ohnivý paprsek (průraz) a Mrazicí věžičku.",
      "visual": "Inženýr v modrozlatém mistrovském plášti s mechanickou rukou a barevnými krystalovými střílnami kolem."
     },
     {
      "tier": 5,
      "name": "Pán parních automatů",
      "cost": 10800,
      "fx": {
       "sentry_damage_set": 6,
       "sentry_attack_interval_s": 0.28,
       "sentry_explode_on_expire_damage": 65,
       "sentry_explode_radius_px": 75,
       "max_active_sentries": 6
      },
      "desc": "Udržuje až 6 plazmových střílen, které pálí kulometnou rychlostí (každých 0,28 s za 6 poškození) a při zániku vybuchnou za 65 poškození v okruhu 75 px.",
      "visual": "Vznešený arcikonstruktér na levitující zlaté plošině obklopený fialově zářícími runovými věžičkami."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Delší dosah",
      "cost": 130,
      "fx": {
       "range_add_px": 35,
       "sentry_range_add_px": 25
      },
      "desc": "Zvyšuje dosah inženýra o +35 px (na 165 px) a dosah jeho střílen o +25 px.",
      "visual": "Na přilbě inženýra je výsuvná mosazná anténa s čočkou."
     },
     {
      "tier": 2,
      "name": "Demontáž zbroje",
      "cost": 310,
      "fx": {
       "bonus_moab_damage": 2,
       "bonus_fortified_damage": 2,
       "strip_lead": true
      },
      "desc": "Útoky inženýra i střílen dávají +2 poškození slizovým králům a kamenným slizákům a trvale strhávají železné helmy.",
      "visual": "Hřebíky mají ozubené závity a u pasu inženýra visí těžké štípací kleště."
     },
     {
      "tier": 3,
      "name": "Čisticí pěna",
      "cost": 820,
      "fx": {
       "spawn_foam_on_track_interval_s": 2,
       "foam_duration_s": 8,
       "foam_pierce": 12,
       "foam_strips_camo": true,
       "foam_strips_regrow": true,
       "foam_strips_lead": true,
       "foam_slow_pct": 25
      },
      "desc": "Každé 2,0 s nastříká na cestu bělostnou alchymistickou pěnu (výdrž 12 slizáků), která zpomalí o 25 % a smyje průhlednost, dorůstání i helmu.",
      "visual": "Inženýr drží v druhé ruce mosaznou hadici připojenou k sudu s bublající bílou pěnou."
     },
     {
      "tier": 4,
      "name": "Přetaktování",
      "cost": 3550,
      "fx": {
       "foam_pierce_add": 15,
       "ability": {
        "name": "Přetaktování",
        "kind": "overclock_target_tower",
        "cooldown_s": 30,
        "effect": "Pěna vydrží o +15 slizáků více. Schopnost (cooldown 30 s): na 25 s přetaktuje vybranou věž (+65 % rychlost útoku, u Zlatého dolu +65 % zisk)."
       },
       "ability_cooldown_s": 30,
       "ability_duration_s": 25,
       "ability_attack_speed_mult": 1.65,
       "ability_farm_income_mult": 1.65
      },
      "desc": "Pěna vydrží o +15 slizáků více. Schopnost (cooldown 30 s): na 25 s přetaktuje vybranou věž (+65 % rychlost útoku, u Zlatého dolu +65 % zisk).",
      "visual": "Inženýr má na zádech elektrickou cívku sršící modré blesky a v ruce zlatý ovladač."
     },
     {
      "tier": 5,
      "name": "Ultrataktování",
      "cost": 12800,
      "fx": {
       "ability_permanent_stack_speed_pct": 6,
       "ability_max_permanent_stacks": 10,
       "global_sentry_and_trap_damage_add": 3
      },
      "desc": "Kromě dočasného +65% zrychlení přidá každé použití schopnosti cílové věži trvalých +6 % rychlosti (až 10× = +60 % navždy!). Všem střílnám a pastem na mapě dává +3 poškození.",
      "visual": "Mistr technomág obklopený třemi rotujícími zlatými elektrickými prstenci a levitujícím jádrem čisté energie."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Velké hřeby",
      "cost": 160,
      "fx": {
       "pierce_add": 5,
       "damage_add": 1
      },
      "desc": "Masivní kované hřeby zvyšují průraz o +5 (celkem 8) a poškození o +1 (celkem 2).",
      "visual": "Hřebíkomet má zesílenou ocelovou hlaveň s pásovým zásobníkem velkých hřebů."
     },
     {
      "tier": 2,
      "name": "Přišpendlení",
      "cost": 240,
      "fx": {
       "pin_stun_duration_s": 0.85
      },
      "desc": "Zasažení běžní slizáci jsou hřebem přišpendleni k zemi a na 0,85 s se nemohou pohnout.",
      "visual": "Hřeby mají široké zlaté hlavičky se symbolem kotvy."
     },
     {
      "tier": 3,
      "name": "Dvojitý hřebíkomet",
      "cost": 690,
      "fx": {
       "projectiles_set": 2,
       "attack_interval_mult": 0.55,
       "spread_deg": 8
      },
      "desc": "Inženýr střílí ze dvou hřebíkometů současně a téměř dvojnásobnou rychlostí (interval ×0,55).",
      "visual": "Trpaslík má v každé ruce jeden těžký hřebíkomet a přes hruď křížový nábojový pás."
     },
     {
      "tier": 4,
      "name": "Klecová past",
      "cost": 2900,
      "fx": {
       "deploy_bloon_trap_interval_s": 10,
       "trap_capacity_rbe": 120,
       "trap_cash_bonus_mult": 2
      },
      "desc": "Každých 10 s hodí na cestu mechanickou klec, která pohltí až 120 životů běžných slizáků a po naplnění se promění ve dvojnásobek zlaťáků.",
      "visual": "U nohou inženýra stojí otevřená železno-zlatá mechanická truhla s ozubenými čelistmi."
     },
     {
      "tier": 5,
      "name": "Požírač králů",
      "cost": 11500,
      "fx": {
       "deploy_bloon_trap_interval_s": 4.5,
       "trap_capacity_rbe": 1500,
       "trap_can_capture_boss_below_hp_pct": 0.35,
       "trap_cash_bonus_mult": 2.5
      },
      "desc": "Obří runová klec (kapacita 1500 životů, obnova 4,5 s, zisk 2,5× zlata) dokáže okamžitě spolknout i slizového krále pod 35 % životů.",
      "visual": "Monumentální zlatá trpasličí slévárna s jeřábem spouštějícím na cestu obří diamantovou klec."
     }
    ]
   ]
  },
  {
   "id": "toulavy_strelec",
   "name": "Toulavý střelec",
   "cat": "basic",
   "col": "#9a3412",
   "ico": "🤠",
   "short": "Střelec",
   "isNew": true,
   "desc": "Samotář s trpasličími bambitkami a dlouhým dostřelem. Pálí dávky po dvou ranách a rychlost střelby mění podle toho, co se kolem něj děje.",
   "base": {
    "cost": 320,
    "range_px": 205,
    "damage": 1,
    "attack_interval_s": 1.2,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "attack": {
    "burst": 2,
    "projectile_speed": 900
   },
   "projectile_look": "Olověná kulka s krátkou světlou stopou.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Rychlé tasení",
      "cost": 180,
      "fx": {
       "far_speed_pct": 40
      },
      "desc": "Čím dál je cíl, tím rychleji střílí (na kraji dosahu o 40 %).",
      "visual": "Kožené pouzdro u pasu a mosazná přezka."
     },
     {
      "tier": 2,
      "name": "Souboj",
      "cost": 220,
      "fx": {
       "few_speed_pct": 60,
       "few_max_count": 10
      },
      "desc": "Čím méně slizáků má v dosahu, tím rychleji střílí (proti jednomu o 60 %).",
      "visual": "Červený šátek kolem krku."
     },
     {
      "tier": 3,
      "name": "Železná šestirana",
      "cost": 1000,
      "fx": {
       "burst_set": 6,
       "damage_add": 1,
       "damage_type_set": "normal"
      },
      "desc": "Dávka má 6 ran místo 2, poškození +1 a kulky prorazí i železné helmy.",
      "visual": "Velký ocelový bubínkový revolver s dřevěnou pažbou."
     },
     {
      "tier": 4,
      "name": "Dvě šestirany",
      "cost": 3600,
      "fx": {
       "burst_set": 12,
       "damage_add": 1
      },
      "desc": "Druhý revolver: dávka má 12 ran, poškození +1.",
      "visual": "Revolver v každé ruce, křížové nábojové pásy, tmavý kabát."
     },
     {
      "tier": 5,
      "name": "Žhnoucí slunce",
      "cost": 11800,
      "fx": {
       "attack_interval_mult": 0.55,
       "damage_add": 2,
       "burn_dps": 12,
       "burn_duration_s": 3
      },
      "desc": "Střílí téměř dvakrát rychleji, poškození +2 a zasažení slizáci hoří (12 za sekundu po dobu 3 s).",
      "visual": "Rudě rozžhavené zlaté revolvery, klobouk se znakem slunce, kolem sálá žár."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Orlí zrak",
      "cost": 160,
      "fx": {
       "can_see_camo": true,
       "range_add_px": 20
      },
      "desc": "Vidí průhledné Duchslizy a má dosah +20 px.",
      "visual": "Orlí pero na klobouku."
     },
     {
      "tier": 2,
      "name": "Střed terče",
      "cost": 330,
      "fx": {
       "crit_far_chance": 0.4,
       "crit_multiplier": 3
      },
      "desc": "Kritické zásahy za trojnásobek. Čím dál je cíl, tím jsou častější (až 40 %).",
      "visual": "Monokl s rudým sklem."
     },
     {
      "tier": 3,
      "name": "Dlouhá puška",
      "cost": 1500,
      "fx": {
       "burst_set": 1,
       "damage_add": 13,
       "pierce_add": 2,
       "range_add_px": 65,
       "damage_type_set": "normal",
       "bonus_fortified_damage": 12,
       "ability": {
        "name": "Zamířit",
        "cooldown_s": 40,
        "effect": "Na 20 sekund dá nejdražší věži v okolí dosah +25 % a uvidí průhledné Duchslizy."
       }
      },
      "desc": "Puška s dlouhým dostřelem: jedna rána za 14, prorazí helmy a kamenným slizákům dá +12. Schopnost: na 20 s dá nejdražší věži v okolí dosah +25 % a vidění Duchslizů.",
      "visual": "Dlouhá puška s mosazným dalekohledem místo bambitek."
     },
     {
      "tier": 4,
      "name": "Lovec odměn",
      "cost": 3900,
      "fx": {
       "damage_add": 14,
       "mark_count": 15,
       "mark_duration_s": 12,
       "mark_damage_pct": 0.25,
       "mark_gold_mult": 2,
       "ability_upgrade": {
        "name": "Vypsaná odměna",
        "cooldown_s": 40,
        "effect": "Označí 15 nejsilnějších slizáků na 12 s: dostávají o 25 % vyšší poškození, dají dvojnásobek zlaťáků a střelci na ně dosáhnou odkudkoli. Zároveň zamíří nejdražší věž v okolí."
       }
      },
      "desc": "Poškození +14. Schopnost navíc označí 15 nejsilnějších slizáků: berou o 25 % víc, dají dvojnásobek zlaťáků a střelci na ně dosáhnou odkudkoli.",
      "visual": "Tmavý plášť se stříbrnou hvězdou, svitky s vypsanou odměnou u pasu."
     },
     {
      "tier": 5,
      "name": "Zlatá spravedlnost",
      "cost": 12800,
      "fx": {
       "damage_add": 62,
       "pierce_add": 27,
       "mark_on_hit": true
      },
      "desc": "Obří zlatá střela za 90 s průrazem 30 projede celou řadou slizáků a každého zasaženého sama označí.",
      "visual": "Ohromná zlatá zdobená puška, bílý plášť, zlatá hvězda."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Tulák",
      "cost": 190,
      "fx": {
       "alone_speed_pct": 40,
       "alone_loss_pct": 10
      },
      "desc": "O 40 % rychlejší, když je sám. Každá další věž v okolí 120 px ubere 10 %.",
      "visual": "Potrhaný pískový plášť."
     },
     {
      "tier": 2,
      "name": "Nomád",
      "cost": 280,
      "fx": {
       "leak_speed_pct": 60,
       "leak_speed_duration_s": 8
      },
      "desc": "Když přijdeš o životy, střílí 8 s o 60 % rychleji.",
      "visual": "Přes ústa šátek proti písku, na zádech deka."
     },
     {
      "tier": 3,
      "name": "Vymahač",
      "cost": 1300,
      "fx": {
       "pellets": 7,
       "pellet_damage": 2,
       "shotgun_range": 125,
       "knockback_px": 34
      },
      "desc": "Na blízko (125 px) vytáhne brokovnici: 7 broků po 2 poškození, které slizáky odhodí zpět.",
      "visual": "Krátká dvouhlavňová brokovnice, kožená zbroj."
     },
     {
      "tier": 4,
      "name": "Mstitel",
      "cost": 4100,
      "fx": {
       "pellet_damage_set": 5,
       "pellet_shards": 3,
       "knockback_boss_px": 12,
       "leak_shield_s": 6
      },
      "desc": "Broky dávají 5 poškození, tříští se na střepiny a odhazují i slizové krále. Když přijdeš o životy, 6 s ti každý běžný slizák vezme jen 1 život.",
      "visual": "Těžká brokovnice s ostřím, rudý plášť, kovová maska."
     },
     {
      "tier": 5,
      "name": "Přízrak pouště",
      "cost": 12600,
      "fx": {
       "pellets_set": 9,
       "pellet_damage_set": 20,
       "knockback_set_px": 55,
       "knockback_boss_set_px": 24,
       "shotgun_range_set": 150,
       "attack_interval_mult": 0.7
      },
      "desc": "9 broků po 20 poškození, dosah brokovnice 150 px, rychlejší střelba a silné odhození i slizových králů.",
      "visual": "Přízračná postava v písečné bouři, svítící tyrkysové oči, kostěná brokovnice."
     }
    ]
   ]
  },
  {
   "id": "strazce_nebes",
   "name": "Strážce nebes",
   "cat": "magic",
   "col": "#0284c7",
   "ico": "🏹",
   "short": "Nebešťan",
   "isNew": true,
   "desc": "Levný kouzelný lučištník s lukem ze dřeva zasaženého bleskem. Opakovanými zásahy zrychluje a od 3. úrovně skládá komba s ostatními strážci stejné cesty.",
   "base": {
    "cost": 230,
    "range_px": 160,
    "damage": 1,
    "attack_interval_s": 1.55,
    "pierce": 3,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 17
   },
   "attack": {
    "spread_random": 15,
    "stack_pct": 5,
    "stack_max": 10,
    "projectile_speed": 520
   },
   "projectile_look": "Štíhlý modrobílý šíp se zářivou stopou.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Souznění s větrem",
      "cost": 150,
      "fx": {
       "range_add_px": 32,
       "near_range_px": 10
      },
      "desc": "Dosah +32 px. Věže v dosahu mají dosah +10 px (sčítá se nejvýš od 3 strážců a platí pro věže nejvýš o úroveň výš).",
      "visual": "Světlé pírko na luku."
     },
     {
      "tier": 2,
      "name": "Cit vánku",
      "cost": 210,
      "fx": {
       "can_see_camo": true,
       "stance_toggle": true
      },
      "desc": "Vidí Duchslizy. Jde přepnout na daleký postoj: dosah +25 %, šípy samy míří, ale střílí o 20 % pomaleji.",
      "visual": "Tyrkysová šerpa vlající ve větru."
     },
     {
      "tier": 3,
      "name": "Tkadlec větru",
      "cost": 980,
      "fx": {
       "combo_wind": true,
       "combo_knock_px": 9,
       "split_count": 2,
       "damage_add": 1
      },
      "desc": "Větrné kombo: označené slizáky odfukuje zpět, 3. zásah rozdělí šíp na další 2 a 4. vytvoří na cestě vír, který slizáky vrací.",
      "visual": "Luk obtočený vzdušnými proudy, světlý plášť s kapucí."
     },
     {
      "tier": 4,
      "name": "Mudrc vichru",
      "cost": 3100,
      "fx": {
       "projectiles_set": 3,
       "damage_add": 1,
       "gale_decamo": true
      },
      "desc": "Střílí salvu 3 šípů s poškozením +1 a slizáci v jeho dosahu přestanou být průhlední pro všechny věže.",
      "visual": "Bílo-tyrkysové roucho, kolem krouží lístky a vítr."
     },
     {
      "tier": 5,
      "name": "Věštec dálek",
      "cost": 11200,
      "fx": {
       "damage_add": 3,
       "damage_per_range_px": 24,
       "damage_range_from_px": 192,
       "split_count_set": 4,
       "attack_interval_mult": 0.6
      },
      "desc": "Poškození +3 a další +1 za každých 24 px dosahu nad 192 px. 3. zásah komba přidá 4 šípy, střílí rychleji.",
      "visual": "Vznášející se věštec s obřím lukem z oblaků a zlatým okem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Tep bouře",
      "cost": 190,
      "fx": {
       "damage_type_set": "energy",
       "projectile_speed_mult": 1.5,
       "stack_max_set": 15
      },
      "desc": "Šípy nesou energii: letí o polovinu rychleji, zraní i zmrzlé a helmy, ale ne Runové slizy. Zrychlení se sčítá až 15×.",
      "visual": "Tětiva jiskří modrou elektřinou."
     },
     {
      "tier": 2,
      "name": "Hromový oblouk",
      "cost": 330,
      "fx": {
       "arc_radius_px": 26,
       "arc_grow_pct": 0.8
      },
      "desc": "Šíp u cíle vybuchne. Čím dál doletí, tím je výbuch větší a zasáhne víc slizáků.",
      "visual": "Hroty šípů svítí žlutě, na luku bleskové zářezy."
     },
     {
      "tier": 3,
      "name": "Bouřný vodič",
      "cost": 1500,
      "fx": {
       "combo_bolt": true,
       "combo_hit_damage": 10,
       "combo_stun_s": 2,
       "combo_stun_boss_s": 0.6,
       "damage_add": 1,
       "bonus_moab_damage": 3,
       "bonus_ceramic_damage": 3
      },
      "desc": "Bleskové kombo: +3 do králů a tuhých slizáků, ostré zásahy do označených spustí řetězový blesk a 4. zásah dá +10 a omráčí (slizáky na 2 s, krále na 0,6 s).",
      "visual": "Kovové vodiče na ramenou, z nich skáčou blesky."
     },
     {
      "tier": 4,
      "name": "Rozkaz hromu",
      "cost": 3500,
      "fx": {
       "combo_stun_boss_set_s": 1.2,
       "damage_add": 2,
       "ability": {
        "name": "Hromový náboj",
        "cooldown_s": 45,
        "effect": "Na 9 sekund mají věže v dosahu o polovinu rychlejší střely, které se dvakrát odrazí a zraní i zmrzlé."
       }
      },
      "desc": "Poškození +2, omráčení králů je dvakrát delší. Schopnost: na 9 s dá věžím v dosahu rychlejší střely, které se dvakrát odrazí.",
      "visual": "Tmavomodrá zbroj se zlatými blesky, luk z čisté elektřiny."
     },
     {
      "tier": 5,
      "name": "Vládce bouřného hněvu",
      "cost": 12600,
      "fx": {
       "damage_add": 7,
       "combo_hit_damage_set": 90,
       "combo_stun_set_s": 3,
       "storm_rods": true,
       "rod_damage": 14,
       "ability_cooldown_s": 30
      },
      "desc": "Poškození +7, 4. zásah dá +90. Vystřelené šípy zůstanou na cestě jako hromosvody, které pálí okolní slizáky. Schopnost se nabíjí 30 s a propojí je bleskem.",
      "visual": "Bouřkový archont s korunou z blesků, kolem něj zabodnuté zářící šípy."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Tříštivý bod",
      "cost": 150,
      "fx": {
       "pierce_add": 2,
       "spread_random_mult": 0.25,
       "hits_frozen": true,
       "shatter_weak": true
      },
      "desc": "Průraz +2, o 75 % přesnější, zraní i zmrzlé a slabé zmrzlé slizáky hned rozbije.",
      "visual": "Ledový hrot šípu."
     },
     {
      "tier": 2,
      "name": "Ledový vrták",
      "cost": 260,
      "fx": {
       "frozen_damage": 1,
       "frozen_kill_pierce_pct": 0.5
      },
      "desc": "Zmrzlým dává +1 poškození. Když zmrzlého rozbije, má 1 s o polovinu vyšší průraz.",
      "visual": "Modrá kožešina na ramenou, na luku jinovatka."
     },
     {
      "tier": 3,
      "name": "Mrazivý řetěz",
      "cost": 1100,
      "fx": {
       "combo_ice": true,
       "first_slow_pct": 0.25,
       "damage_add": 2,
       "attack_interval_mult": 0.7,
       "ice_shards": 6,
       "ice_shard_damage": 3
      },
      "desc": "Střílí rychleji, poškození +2. Ledové kombo: první zasažený zpomalí o 25 %, střely označenými projdou bez ztráty průrazu, 3. zásah zpomalí okolí a 4. vypustí mrazivé střepiny.",
      "visual": "Luk z průzračného ledu a řetěz z rampouchů."
     },
     {
      "tier": 4,
      "name": "Zmrzlý rozsudek",
      "cost": 3300,
      "fx": {
       "damage_add": 5,
       "attack_interval_mult": 0.7,
       "frozen_damage_set": 8,
       "combo_slow_boss_pct": 0.25,
       "ice_remains": true,
       "remains_damage": 25,
       "ice_shard_damage_set": 7
      },
      "desc": "Poškození +5, zmrzlým +8, střílí rychleji, kombo zpomaluje i krále. Po rozbitém zmrzlém zůstane na cestě ledový zbytek, který zpomaluje a vybuchne za 25.",
      "visual": "Ledová zbroj s krystaly, modře svítící oči."
     },
     {
      "tier": 5,
      "name": "Milost zimy",
      "cost": 11400,
      "fx": {
       "damage_add": 16,
       "pierce_set": 14,
       "bonus_moab_damage": 20,
       "frozen_mult": 3,
       "frozen_near_bonus": true,
       "remains_damage_set": 120,
       "ice_shard_damage_set": 25,
       "attack_interval_mult": 0.65
      },
      "desc": "Poškození +16, průraz 14, +20 do králů, zmrzlým trojnásobek. Sílí s počtem zmrzlých v dosahu a ledové zbytky vybuchují za 120.",
      "visual": "Zimní bohyně lovu, luk z ledových krystalů, sníh kolem."
     }
    ]
   ]
  },
  {
   "id": "trpaslici_slizosav",
   "name": "Trpasličí slizosav",
   "cat": "support",
   "col": "#0f766e",
   "ico": "🌀",
   "short": "Slizosav",
   "isNew": true,
   "desc": "Trpaslík s parním vysavačem. Slizáky před sebou zpomalí, až 6 jich vcucne, rozdrtí a vyfoukne zpátky na cestu.",
   "base": {
    "cost": 750,
    "range_px": 120,
    "damage": 2,
    "attack_interval_s": 0.5,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 22
   },
   "attack": {
    "capacity": 6,
    "cone_deg": 70,
    "pull_interval": 0.3,
    "pull_slow_pct": 0.35
   },
   "projectile_look": "Slisovaná kostka slizu a šrotu.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Silnější tah",
      "cost": 320,
      "fx": {
       "pull_interval_mult": 0.65,
       "pull_slow_pct_set": 0.45
      },
      "desc": "Vtahuje slizáky rychleji a zpomaluje je o 45 %.",
      "visual": "Širší měděná hubice."
     },
     {
      "tier": 2,
      "name": "Zesílené sání",
      "cost": 420,
      "fx": {
       "capacity_add": 3,
       "damage_add": 1,
       "attack_interval_mult": 0.8
      },
      "desc": "Udrží o 3 slizáky víc, poškození +1 a drtí rychleji.",
      "visual": "Dvojitý měch na zádech a tlakoměr."
     },
     {
      "tier": 3,
      "name": "Drtič obrů",
      "cost": 1700,
      "fx": {
       "boss_beam_dps": 26,
       "boss_beam_range_mult": 1.5,
       "damage_add": 2
      },
      "desc": "Slizové krále drtí proudem na dálku (26 za sekundu, 1,5× dosah), poškození +2.",
      "visual": "Fialová runová hubice se svítícím prstencem."
     },
     {
      "tier": 4,
      "name": "Pohlcující trychtýř",
      "cost": 4300,
      "fx": {
       "hold_bosses": 1,
       "boss_hold_s": 4,
       "boss_hold_dps": 130,
       "boss_beam_dps_set": 60,
       "damage_add": 3
      },
      "desc": "Vcucne celého menšího krále a 4 s ho drtí (130 za sekundu). Stejného krále jde nasát znovu až za 10 s.",
      "visual": "Obří trychtýř s vírem uvnitř, trpaslík v ocelovém obleku."
     },
     {
      "tier": 5,
      "name": "Všežravý slizosav",
      "cost": 13200,
      "fx": {
       "hold_bosses_set": 3,
       "boss_hold_dps_set": 330,
       "boss_beam_dps_set": 220,
       "boss_hold_any": true,
       "capacity_add": 8,
       "damage_add": 12,
       "attack_interval_mult": 0.6
      },
      "desc": "Drží až 3 krále najednou kromě Prastarého krále a dál nasává malé slizáky. Drtí je za 330 za sekundu.",
      "visual": "Kolosální zlatofialový stroj se třemi hubicemi a portálem uprostřed."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Širší chřtán",
      "cost": 210,
      "fx": {
       "cone_deg_add": 40,
       "range_add_px": 8
      },
      "desc": "Nasává v širším úhlu (110°) a o kousek dál.",
      "visual": "Rozšířená hubice ve tvaru tlamy."
     },
     {
      "tier": 2,
      "name": "Požírač kovu",
      "cost": 480,
      "fx": {
       "damage_type_set": "normal",
       "damage_add": 1
      },
      "desc": "Sežere i slizáky s železnou helmou, poškození +1.",
      "visual": "Ocelové zuby na hubici."
     },
     {
      "tier": 3,
      "name": "Šrotožrout",
      "cost": 1150,
      "fx": {
       "chomp": true,
       "chomp_targets": 12,
       "pull_slow_pct_set": 0.5,
       "strip_camo_on_hit": true,
       "strip_regrow": true,
       "strip_lead": true,
       "scrap_cap": 250,
       "scrap_value": 0.8
      },
      "desc": "Nedrží, ale strhává vrstvy na dálku až 12 slizákům, zpomaluje o 50 % a bere jim průhlednost, dorůstání i helmy. Šrot se na konci vlny mění ve zlaťáky (nejvýš 250 kusů).",
      "visual": "Zelená tlama s ozubenými koly a koš na šrot."
     },
     {
      "tier": 4,
      "name": "Šrotomet",
      "cost": 3700,
      "fx": {
       "damage_add": 2,
       "chomp_targets_set": 20,
       "scrap_cap_set": 500,
       "cube_damage": 250,
       "cube_per_scrap": 3,
       "ability": {
        "name": "Kostka šrotu",
        "cooldown_s": 35,
        "effect": "Spotřebuje všechen šrot. Podle přepínače buď vystřelí kostku (250 poškození + 3 za kus šrotu), nebo šrot hned vykoupí za dvojnásobek."
       }
      },
      "desc": "Poškození +2, až 20 cílů, šrotu až 500. Schopnost spotřebuje šrot: buď vystřelí těžkou kostku, nebo ho vykoupí za dvojnásobek. Volíš přepínačem.",
      "visual": "Lis na kostky na zádech a krátké dělo."
     },
     {
      "tier": 5,
      "name": "Tavicí tlama",
      "cost": 12900,
      "fx": {
       "damage_add": 6,
       "attack_interval_mult": 0.8,
       "scrap_cap_set": 1000,
       "molten_interval": 1.6,
       "molten_damage": 90,
       "molten_dps": 30,
       "execute_boss_pct": 0.08
      },
      "desc": "Sama pálí roztavené kostky (90 poškození), po kterých zůstávají zpomalující louže (30 za sekundu). Krále pod 8 % životů spálí.",
      "visual": "Rozžhavená pec s tlamou plnou lávy, zlaté okování."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dlouhá hubice",
      "cost": 160,
      "fx": {
       "range_add_px": 28
      },
      "desc": "Dosah +28 px.",
      "visual": "Prodloužená hadice."
     },
     {
      "tier": 2,
      "name": "Větší nádrž",
      "cost": 520,
      "fx": {
       "capacity_add": 4
      },
      "desc": "Udrží o 4 slizáky víc.",
      "visual": "Velká skleněná nádrž se zeleným slizem."
     },
     {
      "tier": 3,
      "name": "Terénní slizosav",
      "cost": 1100,
      "fx": {
       "hover": true,
       "hover_speed": 90,
       "hover_leash": 190,
       "hover_slow_pct": 0.25,
       "damage_add": 1
      },
      "desc": "Vznáší se a pronásleduje slizáky až 190 px od svého stanoviště. Všechny kolem sebe zpomaluje o 25 %.",
      "visual": "Vznášející se plošina s vrtulemi."
     },
     {
      "tier": 4,
      "name": "Rozběsněný drtič",
      "cost": 2900,
      "fx": {
       "hover_leash_set": 9999,
       "hover_speed_set": 130,
       "damage_add": 3,
       "rage_per_kill_pct": 0.04,
       "rage_max_pct": 0.8
      },
      "desc": "Jezdí po celé mapě, poškození +3. Za každého zničeného slizáka zrychlí o 4 % (nejvýš o 80 %).",
      "visual": "Rudý bojový stroj s výfuky a plameny."
     },
     {
      "tier": 5,
      "name": "Bloudící zkáza",
      "cost": 12200,
      "fx": {
       "saw_dps": 230,
       "saw_radius_px": 62,
       "hover_speed_set": 170,
       "rage_max_pct_set": 1
      },
      "desc": "Nic nedrží: sání se změní v obří vzdušnou pilu (230 poškození za sekundu v okruhu 62 px), která drtí vše v cestě.",
      "visual": "Černozlatý létající stroj v kruhu obrovské zářící pily."
     }
    ]
   ]
  },
  {
   "id": "vrhac_bumerangu",
   "name": "Vrhač bumerangů",
   "cat": "basic",
   "col": "#b45309",
   "ico": "🪃",
   "short": "Vrhač",
   "isNew": true,
   "desc": "Hází bumerangy obloukem k cíli a zpátky, takže cestou zasáhnou víc slizáků. Umí i sekery skákající ze slizáka na slizáka.",
   "base": {
    "cost": 310,
    "range_px": 150,
    "damage": 1,
    "attack_interval_s": 1.15,
    "pierce": 4,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "attack": {
    "projectile_speed": 430
   },
   "projectile_look": "Dřevěný bumerang s barevnými pruhy.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Broušené hrany",
      "cost": 170,
      "fx": {
       "pierce_add": 4
      },
      "desc": "Bumerang proletí o 4 slizáky navíc (celkem 8).",
      "visual": "Bumerang s kovovými hranami."
     },
     {
      "tier": 2,
      "name": "Ostré sekery",
      "cost": 250,
      "fx": {
       "pierce_add": 5
      },
      "desc": "Průraz o dalších +5 (celkem 13).",
      "visual": "Ocelové vrhací sekery u pasu."
     },
     {
      "tier": 3,
      "name": "Skákavé čepele",
      "cost": 900,
      "fx": {
       "ricochet": true,
       "pierce_add": 20
      },
      "desc": "Čepel skáče ze slizáka na slizáka, dokud jí nedojde průraz (33 zásahů).",
      "visual": "Kulatá ocelová čepel v ruce."
     },
     {
      "tier": 4,
      "name": "Lavina čepelí",
      "cost": 2700,
      "fx": {
       "attack_interval_mult": 0.6,
       "damage_add": 1,
       "pierce_add": 40,
       "bonus_moab_damage": 1
      },
      "desc": "Hází mnohem rychleji, poškození +1, průraz +40.",
      "visual": "Čepele na zádech, modrý plášť."
     },
     {
      "tier": 5,
      "name": "Pán čepelí",
      "cost": 12800,
      "fx": {
       "can_see_camo": true,
       "damage_add": 3,
       "ring_dps": 55,
       "ring_radius_px": 78,
       "shred_dps": 30,
       "shred_duration_s": 8
      },
      "desc": "Kolem věže krouží tři obří čepele (55 za sekundu) a zasažení slizoví králové pak 8 s ztrácí dalších 30 za sekundu. Vidí Duchslizy, poškození +3.",
      "visual": "Zlatá zbroj, kolem krouží tři svítící čepele."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Rychlá ruka",
      "cost": 150,
      "fx": {
       "attack_interval_mult": 0.77
      },
      "desc": "Hází o 23 % rychleji.",
      "visual": "Kožená rukavice."
     },
     {
      "tier": 2,
      "name": "Zběsilé házení",
      "cost": 230,
      "fx": {
       "attack_interval_mult": 0.77
      },
      "desc": "Hází ještě o 23 % rychleji.",
      "visual": "Druhý bumerang u pasu."
     },
     {
      "tier": 3,
      "name": "Runová paže",
      "cost": 1100,
      "fx": {
       "attack_interval_mult": 0.42,
       "bonus_moab_damage": 1
      },
      "desc": "Kouzelná kovová paže hází víc než dvakrát rychleji a dává králům +1.",
      "visual": "Kovová paže se svítící runou."
     },
     {
      "tier": 4,
      "name": "Přetížená paže",
      "cost": 3000,
      "fx": {
       "damage_add": 1,
       "ability": {
        "name": "Přetížení",
        "cooldown_s": 40,
        "effect": "Na 10 sekund hází pětkrát rychleji."
       }
      },
      "desc": "Poškození +1. Schopnost: na 10 s hází pětkrát rychleji.",
      "visual": "Rudě rozžhavená kovová paže."
     },
     {
      "tier": 5,
      "name": "Věčné přetížení",
      "cost": 12600,
      "fx": {
       "attack_interval_mult": 0.22,
       "damage_add": 2,
       "damage_type_set": "normal",
       "bonus_moab_damage": 2,
       "ability_upgrade": {
        "name": "Dvojité přetížení",
        "cooldown_s": 40,
        "effect": "Na 15 sekund má poškození +6."
       }
      },
      "desc": "Přetížení už nikdy neskončí. Poškození +2 a bumerangy prorazí všechno. Schopnost: na 15 s dá poškození +6.",
      "visual": "Dvě zlaté runové paže, kolem jiskří energie."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Daleký hod",
      "cost": 110,
      "fx": {
       "range_add_px": 28
      },
      "desc": "Dosah +28 px.",
      "visual": "Delší bumerang."
     },
     {
      "tier": 2,
      "name": "Žhavé bumerangy",
      "cost": 290,
      "fx": {
       "damage_add": 1,
       "damage_type_set": "normal"
      },
      "desc": "Rozžhavené bumerangy prorazí helmy i led, poškození +1.",
      "visual": "Bumerang s rudými hranami."
     },
     {
      "tier": 3,
      "name": "Těžký bumerang",
      "cost": 1150,
      "fx": {
       "heavy_rang": true,
       "pierce_add": 14,
       "damage_add": 1,
       "bonus_moab_damage": 3
      },
      "desc": "Hází těžký bumerang rovně vpřed. Ten se vrátí stejnou cestou a slizáky zasáhne dvakrát. Poškození +1, králům +3.",
      "visual": "Velký železný bumerang."
     },
     {
      "tier": 4,
      "name": "Drtič králů",
      "cost": 2800,
      "fx": {
       "damage_add": 1,
       "bonus_moab_damage": 10,
       "knockback_boss_px": 14,
       "pierce_add": 20,
       "attack_interval_mult": 0.85
      },
      "desc": "Králům dává dalších +10 a odhazuje je zpět.",
      "visual": "Obří kovový bumerang s ostny."
     },
     {
      "tier": 5,
      "name": "Zkáza králů",
      "cost": 12200,
      "fx": {
       "damage_add": 6,
       "bonus_moab_damage": 45,
       "knockback_boss_set_px": 26,
       "rang_explosion": 55,
       "rang_burn_dps": 25,
       "attack_interval_mult": 0.7
      },
      "desc": "Bumerang při zásahu krále vybuchne, zapálí okolí (25 za sekundu) a silně ho odhodí. Králům dává přes 60 poškození.",
      "visual": "Ohnivý zlatý bumerang větší než vrhač."
     }
    ]
   ]
  },
  {
   "id": "kralovsky_medar",
   "name": "Královský medař",
   "cat": "basic",
   "col": "#d97706",
   "ico": "🍯",
   "short": "Medař",
   "isNew": true,
   "desc": "Stříká lepkavý med, který slizáky zpomalí na polovinu. Sám nezraňuje, dokud si nevylepší kyselý med. Duchslizy nevidí.",
   "base": {
    "cost": 230,
    "range_px": 160,
    "damage": 0,
    "attack_interval_s": 1,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "normal",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "attack": {
    "glue_pct": 0.5,
    "glue_s": 11,
    "projectile_speed": 560
   },
   "projectile_look": "Kapka zlatého medu.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Prosakující med",
      "cost": 190,
      "fx": {
       "glue_soak": true
      },
      "desc": "Med prosákne do všech vrstev: zpomalení zůstane i na slizácích, kteří z rozbitého vypadnou.",
      "visual": "Větší soudek medu na zádech."
     },
     {
      "tier": 2,
      "name": "Kyselý med",
      "cost": 300,
      "fx": {
       "glue_dps": 0.6
      },
      "desc": "Med slizáky pomalu rozpouští (jedno poškození za necelé 2 s).",
      "visual": "Nazelenalý med."
     },
     {
      "tier": 3,
      "name": "Žíravý med",
      "cost": 1400,
      "fx": {
       "glue_dps_set": 2.5,
       "glue_boss": true,
       "glue_boss_bonus_dps": 3,
       "pierce_add": 1
      },
      "desc": "Rozpouští 2,5 za sekundu a přilne i na krále (ty rozpouští 5,5 za sekundu).",
      "visual": "Svítivě zelený kyselý med, kožená zástěra."
     },
     {
      "tier": 4,
      "name": "Tekutá zkáza",
      "cost": 3400,
      "fx": {
       "glue_dps_set": 9,
       "glue_boss_bonus_dps_set": 10,
       "pierce_add": 1
      },
      "desc": "Rozpouští 9 za sekundu, krále 19 za sekundu.",
      "visual": "Měděný přístroj s bublající kyselinou."
     },
     {
      "tier": 5,
      "name": "Alchymie pralesního medu",
      "cost": 11600,
      "fx": {
       "glue_dps_set": 32,
       "glue_boss_bonus_dps_set": 75,
       "attack_interval_mult": 0.5,
       "pierce_add": 2
      },
      "desc": "Rozpouští 32 za sekundu, krále 107 za sekundu, a stříká dvakrát rychleji.",
      "visual": "Velké skleněné baňky, zářící fialový med."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Větší kapky",
      "cost": 110,
      "fx": {
       "pierce_add": 1
      },
      "desc": "Jedna kapka polepí 2 slizáky.",
      "visual": "Širší hubice."
     },
     {
      "tier": 2,
      "name": "Medová sprška",
      "cost": 420,
      "fx": {
       "glue_splash_px": 42,
       "glue_splash_count": 6
      },
      "desc": "Kapka se rozstříkne a polepí až 6 slizáků v okolí.",
      "visual": "Hubice s kropítkem."
     },
     {
      "tier": 3,
      "name": "Medová hadice",
      "cost": 1500,
      "fx": {
       "attack_interval_mult": 0.33
      },
      "desc": "Stříká třikrát rychleji.",
      "visual": "Dlouhá hadice z velkého sudu."
     },
     {
      "tier": 4,
      "name": "Medový úder",
      "cost": 2600,
      "fx": {
       "strike_vuln": 2,
       "ability": {
        "name": "Medový úder",
        "cooldown_s": 30,
        "effect": "Polepí všechny slizáky na mapě i s Duchslizy. Polepení 8 sekund dostávají o 2 poškození víc."
       }
      },
      "desc": "Schopnost: polepí všechny slizáky na mapě i s Duchslizy a ti 8 s dostávají o 2 poškození víc.",
      "visual": "Medové dělo na zádech."
     },
     {
      "tier": 5,
      "name": "Medová bouře",
      "cost": 11200,
      "fx": {
       "strike_vuln_set": 5,
       "ability_upgrade": {
        "name": "Medová bouře",
        "cooldown_s": 45,
        "effect": "Po 20 sekund každé 2 sekundy polepí celou mapu. Polepení dostávají o 5 poškození víc."
       }
      },
      "desc": "Schopnost po 20 s znovu a znovu polepí celou mapu. Polepení dostávají o 5 poškození víc.",
      "visual": "Zlatý medový stroj s korunou z plástve."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Hustší med",
      "cost": 120,
      "fx": {
       "glue_add_s": 13
      },
      "desc": "Med drží 24 s místo 11.",
      "visual": "Tmavší med."
     },
     {
      "tier": 2,
      "name": "Lepivější med",
      "cost": 330,
      "fx": {
       "glue_pct_set": 0.75
      },
      "desc": "Zpomaluje o 75 %.",
      "visual": "Táhnoucí se vlákna medu."
     },
     {
      "tier": 3,
      "name": "Med na krále",
      "cost": 2300,
      "fx": {
       "glue_boss": true,
       "glue_boss_pct": 0.35
      },
      "desc": "Med přilne i na slizové krále a zpomalí je o 35 %.",
      "visual": "Velká kovová stříkačka."
     },
     {
      "tier": 4,
      "name": "Neodbytný med",
      "cost": 2700,
      "fx": {
       "glue_stun_chance": 0.35,
       "glue_stun_s": 0.8,
       "attack_interval_mult": 0.7
      },
      "desc": "Když polepený slizák praskne, často na chvíli přilepí k zemi i okolní slizáky (až 6 na 0,8 s). Stříká rychleji.",
      "visual": "Medové provazce kolem stříkačky."
     },
     {
      "tier": 5,
      "name": "Zkamenělý jantar",
      "cost": 12000,
      "fx": {
       "glue_stop_s": 4,
       "glue_boss_pct_set": 0.65,
       "glue_boss_stop_s": 1,
       "attack_interval_mult": 0.6,
       "pierce_add": 2
      },
      "desc": "Polepené slizáky úplně zastaví na 4 s, krále na 1 s, a krále pak zpomalí o 65 %.",
      "visual": "Jantarová zbroj, med tuhne v jantar."
     }
    ]
   ]
  },
  {
   "id": "trpaslici_sipomet",
   "name": "Trpasličí šípomet",
   "cat": "military",
   "col": "#475569",
   "ico": "🎡",
   "short": "Šípomet",
   "isNew": true,
   "desc": "Rychlopalná otočná balista s neomezeným dostřelem. Nemíří sama: střílí tam, kam ukazuješ kurzorem nebo kam ji zamkneš.",
   "base": {
    "cost": 720,
    "range_px": 2000,
    "damage": 1,
    "attack_interval_s": 0.2,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 21
   },
   "attack": {
    "spread": 0.34,
    "turn": 3.2,
    "projectile_speed": 780
   },
   "projectile_look": "Krátká ocelová šipka.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Přesná hlaveň",
      "cost": 250,
      "fx": {
       "spread_mult": 0.35
      },
      "desc": "Šipky letí mnohem přesněji.",
      "visual": "Delší hlaveň s muškou."
     },
     {
      "tier": 2,
      "name": "Jiskřivý náboj",
      "cost": 750,
      "fx": {
       "shock_dps": 2,
       "shock_duration_s": 1.5
      },
      "desc": "Zasažení slizáci ještě 1,5 s dostávají 2 poškození za sekundu.",
      "visual": "Modré jiskry na hlavni."
     },
     {
      "tier": 3,
      "name": "Paprskomet",
      "cost": 2100,
      "fx": {
       "damage_add": 2,
       "pierce_add": 2,
       "damage_type_set": "energy",
       "bonus_moab_damage": 1,
       "laser": true
      },
      "desc": "Pálí energetické paprsky: poškození 3, průraz 3, zraní i zmrzlé. Runovým slizům neublíží.",
      "visual": "Krystal místo hlavně."
     },
     {
      "tier": 4,
      "name": "Plazmový proud",
      "cost": 4200,
      "fx": {
       "beam": true,
       "attack_interval_mult": 0.5,
       "damage_add": 3,
       "pierce_add": 7,
       "beam_width": 14,
       "damage_type_set": "normal"
      },
      "desc": "Nepřetržitý paprsek až k místu, kam míříš: 6 poškození 10× za sekundu až 10 slizákům, prorazí všechno.",
      "visual": "Fialový krystalový proud, chladicí trubky."
     },
     {
      "tier": 5,
      "name": "Paprsek zániku",
      "cost": 14500,
      "fx": {
       "damage_add": 20,
       "pierce_add": 190,
       "beam_width_set": 24,
       "beam_full": true
      },
      "desc": "Ohromný paprsek přes celou mapu: 26 poškození 10× za sekundu všemu, co mu stojí v cestě.",
      "visual": "Obří zlaté dělo s rudým krystalem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Sokolí zaměřovač",
      "cost": 220,
      "fx": {
       "can_see_camo": true
      },
      "desc": "Vidí Duchslizy.",
      "visual": "Mosazný dalekohled."
     },
     {
      "tier": 2,
      "name": "Rychlé soukolí",
      "cost": 800,
      "fx": {
       "attack_interval_mult": 0.67
      },
      "desc": "Střílí o polovinu rychleji.",
      "visual": "Velká ozubená kola."
     },
     {
      "tier": 3,
      "name": "Ohnivé rakety",
      "cost": 2600,
      "fx": {
       "rockets": 1,
       "damage_add": 1,
       "rocket_radius_px": 38,
       "rocket_pierce": 8
      },
      "desc": "Místo šipek pálí rakety, které vybuchnou (2 poškození v okruhu 38 px) a zraní všechny druhy slizáků.",
      "visual": "Tři raketové trubky."
     },
     {
      "tier": 4,
      "name": "Raketová bouře",
      "cost": 4300,
      "fx": {
       "damage_add": 1,
       "rocket_radius_add_px": 6,
       "ability": {
        "name": "Raketová bouře",
        "cooldown_s": 40,
        "effect": "Na 8 sekund pálí navíc široký vějíř raket."
       }
      },
      "desc": "Poškození raket 3. Schopnost: na 8 s pálí navíc široký vějíř raket.",
      "visual": "Šest raketových trubek, rudé nátěry."
     },
     {
      "tier": 5,
      "name": "Ničitel králů",
      "cost": 14000,
      "fx": {
       "rockets_set": 2,
       "damage_add": 5,
       "bonus_moab_damage": 50,
       "attack_interval_mult": 1.7,
       "rocket_radius_add_px": 14
      },
      "desc": "Obří rakety: 8 poškození, králům o 50 víc.",
      "visual": "Dvě obří rakety se zlatou hlavicí."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Mazaný čep",
      "cost": 150,
      "fx": {
       "turn_mult": 2.6
      },
      "desc": "Otáčí se skoro třikrát rychleji.",
      "visual": "Olejnička u čepu."
     },
     {
      "tier": 2,
      "name": "Silné šipky",
      "cost": 850,
      "fx": {
       "pierce_add": 2,
       "projectile_speed_mult": 1.3
      },
      "desc": "Šipky letí rychleji a mají průraz 3.",
      "visual": "Těžší šipky v zásobníku."
     },
     {
      "tier": 3,
      "name": "Broková hlaveň",
      "cost": 2700,
      "fx": {
       "buckshot": 6,
       "damage_add": 3,
       "pierce_add": 1,
       "attack_interval_mult": 3.2,
       "knockback_px": 14
      },
      "desc": "Každý výstřel je 6 těžkých broků po 4 poškození, které slizáky odhazují.",
      "visual": "Krátká široká hlaveň."
     },
     {
      "tier": 4,
      "name": "Strážní čtyřče",
      "cost": 4700,
      "fx": {
       "auto_aim": true,
       "attack_interval_mult": 0.5,
       "damage_add": 1,
       "bonus_moab_damage": 2
      },
      "desc": "Čtyři hlavně, které si cíle hledají samy. Střílí dvakrát rychleji, poškození +1.",
      "visual": "Čtyři hlavně na otočné věži."
     },
     {
      "tier": 5,
      "name": "Zakázané pásmo",
      "cost": 14800,
      "fx": {
       "buckshot_set": 9,
       "attack_interval_mult": 0.55,
       "damage_add": 9,
       "pierce_add": 2,
       "bonus_moab_damage": 6
      },
      "desc": "Šest hlavní, 9 broků na výstřel, poškození 14 a skoro dvojnásobná rychlost.",
      "visual": "Šest zlatých hlavní, pancéřovaná věž."
     }
    ]
   ]
  },
  {
   "id": "korzarska_lod",
   "name": "Korzárská loď",
   "cat": "military",
   "col": "#0f766e",
   "ico": "🏴‍☠️",
   "short": "Korzár",
   "isNew": true,
   "desc": "Válečná loď do vody. Pálí těžké šípy a umí i kartáče, harpuny na krále, palubu se sokoly nebo výnosný obchod.",
   "base": {
    "cost": 400,
    "range_px": 180,
    "damage": 1,
    "attack_interval_s": 1,
    "pierce": 4,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "water",
    "radius_px": 23
   },
   "attack": {
    "projectile_speed": 560
   },
   "projectile_look": "Těžký lodní šíp.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Rychlejší střelba",
      "cost": 260,
      "fx": {
       "attack_interval_mult": 0.75
      },
      "desc": "Střílí o třetinu rychleji.",
      "visual": "Druhý navíječ na palubě."
     },
     {
      "tier": 2,
      "name": "Dvojitý výstřel",
      "cost": 420,
      "fx": {
       "projectiles_add": 1
      },
      "desc": "Pálí dva šípy vedle sebe.",
      "visual": "Dvě lodní balisty."
     },
     {
      "tier": 3,
      "name": "Torpédoborec",
      "cost": 2300,
      "fx": {
       "attack_interval_mult": 0.2
      },
      "desc": "Střílí pětkrát rychleji.",
      "visual": "Štíhlá ocelová loď."
     },
     {
      "tier": 4,
      "name": "Sokolí paluba",
      "cost": 4200,
      "fx": {
       "falcons": 3,
       "falcon_damage": 2,
       "falcon_missile_damage": 18,
       "damage_add": 1
      },
      "desc": "Z paluby startují tři bojoví sokoli, kteří si cíle hledají po celé mapě a na krále shazují střely (18 poškození). Poškození lodi +1.",
      "visual": "Dlouhá plochá paluba, kolem krouží sokoli."
     },
     {
      "tier": 5,
      "name": "Vlajková loď",
      "cost": 13500,
      "fx": {
       "falcon_damage_set": 6,
       "falcon_missile_damage_set": 70,
       "damage_add": 2,
       "pierce_add": 4,
       "fleet_speed_pct": 20,
       "deck_radius_px": 95
      },
      "desc": "Silnější sokoli, poškození lodi +2. Kolem lodi se dají na vodu stavět i pozemní věže. Všechny lodě a gryfové útočí o 20 % rychleji.",
      "visual": "Zlatá vlajková loď s pontony kolem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Kartáčová střela",
      "cost": 300,
      "fx": {
       "grapes": 5,
       "grape_damage": 1
      },
      "desc": "Přidá salvu 5 kuliček.",
      "visual": "Malé dělo na přídi."
     },
     {
      "tier": 2,
      "name": "Žhavé kuličky",
      "cost": 350,
      "fx": {
       "grape_hot": true,
       "grape_burn_dps": 1
      },
      "desc": "Kuličky prorazí i helmy a slizáky zapálí.",
      "visual": "Rudě rozžhavené dělo."
     },
     {
      "tier": 3,
      "name": "Dělová loď",
      "cost": 1600,
      "fx": {
       "cannons": 1,
       "cannon_damage": 4,
       "cannon_radius_px": 46,
       "cannon_pierce": 22,
       "grape_damage_add": 1
      },
      "desc": "Přidá dělo s výbušnými koulemi (4 poškození v okruhu 46 px).",
      "visual": "Velké dělo uprostřed lodi."
     },
     {
      "tier": 4,
      "name": "Korzáři",
      "cost": 3600,
      "fx": {
       "cannons_set": 3,
       "grapes_add": 3,
       "grape_damage_add": 1,
       "ability": {
        "name": "Harpuna",
        "cooldown_s": 45,
        "effect": "Harpuna zasáhne nejsilnějšího krále na mapě za 900 poškození a strhne ho zpět."
       }
      },
      "desc": "Tři děla a víc kuliček. Schopnost: harpuna dá nejsilnějšímu králi 900 poškození a strhne ho zpět.",
      "visual": "Černé plachty s lebkou, harpuna na přídi."
     },
     {
      "tier": 5,
      "name": "Pán korzárů",
      "cost": 12800,
      "fx": {
       "cannon_damage_add": 9,
       "grape_damage_add": 4,
       "attack_interval_mult": 0.6,
       "bonus_moab_damage": 6,
       "ability_upgrade": {
        "name": "Trojitá harpuna",
        "cooldown_s": 30,
        "effect": "Tři harpuny po 2 500 poškození a za každého sejmutého krále dvojnásobek zlaťáků."
       }
      },
      "desc": "Všechno střílí rychleji a silněji. Schopnost: tři harpuny po 2 500 poškození, sejmutý král dá dvojnásobek zlaťáků.",
      "visual": "Obří pirátská loď se zlatou lebkou."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Dlouhý dostřel",
      "cost": 180,
      "fx": {
       "range_add_px": 30,
       "pierce_add": 1
      },
      "desc": "Dosah +30 px, průraz +1.",
      "visual": "Vyšší stěžeň."
     },
     {
      "tier": 2,
      "name": "Strážní koš",
      "cost": 320,
      "fx": {
       "can_see_camo": true,
       "attack_interval_mult": 0.9
      },
      "desc": "Vidí Duchslizy a střílí o něco rychleji.",
      "visual": "Koš s hlídkou na stěžni."
     },
     {
      "tier": 3,
      "name": "Kupecká loď",
      "cost": 1700,
      "fx": {
       "base_income_per_wave": 160,
       "merchant": true
      },
      "desc": "Po každé vlně přiveze 160 zlaťáků.",
      "visual": "Bedny a sudy na palubě."
     },
     {
      "tier": 4,
      "name": "Výhodné obchody",
      "cost": 3900,
      "fx": {
       "base_income_per_wave": 440,
       "sell_aura_pct": 10
      },
      "desc": "Po každé vlně přiveze 440 zlaťáků. Věže v dosahu se prodávají o 10 % dráž.",
      "visual": "Zlaté plachty, truhly."
     },
     {
      "tier": 5,
      "name": "Obchodní říše",
      "cost": 12500,
      "fx": {
       "base_income_per_wave": 1000,
       "empire_income": 120,
       "empire_max": 12,
       "damage_add": 3,
       "attack_interval_mult": 0.5
      },
      "desc": "Po každé vlně přiveze 1 000 zlaťáků a za každou další kupeckou loď 120 navíc. Poškození +3 a dvojnásobná rychlost.",
      "visual": "Přepychová loď s korunou a zlatým nákladem."
     }
    ]
   ]
  },
  {
   "id": "draci_letec",
   "name": "Dračí letec",
   "cat": "military",
   "col": "#b91c1c",
   "ico": "🐉",
   "short": "Dračí letec",
   "isNew": true,
   "desc": "Jezdec na drakovi, který letí za kurzorem nebo na místo, kam ho pošleš, a střílí na slizáky pod sebou.",
   "base": {
    "cost": 880,
    "range_px": 2000,
    "damage": 1,
    "attack_interval_s": 0.57,
    "pierce": 3,
    "projectiles": 2,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 24
   },
   "attack": {
    "fly_speed": 130,
    "strike_px": 175,
    "projectile_speed": 560
   },
   "projectile_look": "Ostrý dračí trn.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Čtyři trny",
      "cost": 620,
      "fx": {
       "projectiles_add": 2
      },
      "desc": "Drak chrlí 4 trny najednou.",
      "visual": "Ostny na ocase."
     },
     {
      "tier": 2,
      "name": "Pronásledování",
      "cost": 420,
      "fx": {
       "pursuit": true
      },
      "desc": "Přidá volbu, aby drak slizáky sám honil.",
      "visual": "Rudé oči."
     },
     {
      "tier": 3,
      "name": "Břitvová křídla",
      "cost": 1500,
      "fx": {
       "wing_dps": 14,
       "wing_radius_px": 46,
       "damage_add": 1
      },
      "desc": "Křídla zraňují všechno pod drakem (14 za sekundu) včetně helem a zmrzlých. Poškození +1.",
      "visual": "Ocelové břity na křídlech."
     },
     {
      "tier": 4,
      "name": "Válečný drak",
      "cost": 6200,
      "fx": {
       "breath_rockets": 3,
       "breath_damage": 5,
       "gun_mult": 3,
       "pierce_add": 2
      },
      "desc": "Třikrát rychlejší palba a k tomu salvy tří ohnivých střel.",
      "visual": "Obrněný rudý drak."
     },
     {
      "tier": 5,
      "name": "Prastarý drak",
      "cost": 14800,
      "fx": {
       "damage_add": 5,
       "breath_damage_set": 28,
       "pierce_add": 5,
       "damage_type_set": "normal",
       "bonus_moab_damage": 8,
       "wing_dps_set": 60
      },
      "desc": "Trny z plazmy prorazí všechno, poškození +5, ohnivé střely 28.",
      "visual": "Obří černozlatý drak s plamennou hřívou."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Silnější křídla",
      "cost": 280,
      "fx": {
       "fly_speed_mult": 1.9
      },
      "desc": "Drak létá skoro dvakrát rychleji.",
      "visual": "Větší křídla."
     },
     {
      "tier": 2,
      "name": "Dračí zrak",
      "cost": 420,
      "fx": {
       "can_see_camo": true
      },
      "desc": "Vidí Duchslizy.",
      "visual": "Zářivé oči."
     },
     {
      "tier": 3,
      "name": "Závan křídel",
      "cost": 2000,
      "fx": {
       "downdraft_px": 55,
       "downdraft_count": 3,
       "downdraft_radius_px": 80
      },
      "desc": "Mávání křídel odfukuje slizáky pod drakem zpátky.",
      "visual": "Víry pod křídly."
     },
     {
      "tier": 4,
      "name": "Nákladní drak",
      "cost": 4300,
      "fx": {
       "downdraft_count_set": 7,
       "downdraft_radius_set_px": 105,
       "downdraft_px": 75,
       "lift": true,
       "projectiles_add": 2,
       "ability": {
        "name": "Shoz zásob",
        "cooldown_s": 60,
        "effect": "Shodí bednu: střídavě 900 zlaťáků, nebo 15 životů."
       }
      },
      "desc": "Odfukuje víc slizáků. Umí vzít tvou věž a přenést ji jinam (jednou za 30 s). Schopnost: shodí bednu se zlaťáky, nebo se životy.",
      "visual": "Mohutný drak s postrojem a nákladem."
     },
     {
      "tier": 5,
      "name": "Zvláštní jednotky",
      "cost": 11800,
      "fx": {
       "gunner_damage": 7,
       "gunner_interval_s": 0.1,
       "damage_add": 3,
       "ability_upgrade": {
        "name": "Výsadek",
        "cooldown_s": 45,
        "effect": "Shodí bednu (1 800 zlaťáků, nebo 30 životů) a vysadí na 30 sekund elitního střelce."
       }
      },
      "desc": "Na hřbetě sedí druhý střelec s rychlopalnou kuší. Schopnost: bednu doprovodí elitní střelec, který 30 s brání místo pod drakem.",
      "visual": "Drak s pancéřovým košem a dvojicí střelců."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Rychlejší trny",
      "cost": 230,
      "fx": {
       "projectile_speed_mult": 1.5,
       "strike_add_px": 25
      },
      "desc": "Trny letí rychleji a doletí dál.",
      "visual": "Delší trny."
     },
     {
      "tier": 2,
      "name": "Rychlejší palba",
      "cost": 420,
      "fx": {
       "attack_interval_mult": 0.75
      },
      "desc": "Střílí o třetinu rychleji.",
      "visual": "Druhá řada trnů."
     },
     {
      "tier": 3,
      "name": "Odstrčení králů",
      "cost": 2300,
      "fx": {
       "shove_pct": 0.4,
       "shove_px": 7,
       "shove_radius_px": 95,
       "damage_add": 1,
       "bonus_moab_damage": 2
      },
      "desc": "Krále pod drakem zpomalí o 40 % a tlačí je zpátky. Poškození +1, králům +2.",
      "visual": "Mohutné rohy."
     },
     {
      "tier": 4,
      "name": "Dračí mláďata",
      "cost": 4300,
      "fx": {
       "kids": 3,
       "kid_damage": 3,
       "kid_call_s": 20,
       "kid_cooldown_s": 32,
       "attack_interval_mult": 0.7
      },
      "desc": "Když se slizáci dostanou za půlku cesty, přiletí na 20 s na pomoc tři mláďata.",
      "visual": "Dračí vejce u hnízda."
     },
     {
      "tier": 5,
      "name": "Dračí letka",
      "cost": 13500,
      "fx": {
       "kids_set": 4,
       "kid_damage_set": 9,
       "kid_always": true,
       "bonus_moab_damage": 4,
       "damage_add": 2
      },
      "desc": "Čtyři silnější mláďata létají s drakem pořád.",
      "visual": "Modrozlatý drak a kolem něj letka mláďat."
     }
    ]
   ]
  },
  {
   "id": "slunecni_rytir",
   "name": "Sluneční rytíř",
   "cat": "magic",
   "col": "#f59e0b",
   "ico": "🌞",
   "short": "Rytíř",
   "isNew": true,
   "desc": "Nadlidsky rychlý hrdina legend. Háže šipky skoro bez přestávky. Drahý, ale na konci hry nemá soupeře.",
   "base": {
    "cost": 2100,
    "range_px": 165,
    "damage": 1,
    "attack_interval_s": 0.075,
    "pierce": 1,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 21
   },
   "attack": {
    "projectile_speed": 760
   },
   "projectile_look": "Krátká šipka se světelnou stopou.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Světelné střely",
      "cost": 1500,
      "fx": {
       "damage_type_set": "energy",
       "pierce_add": 1,
       "bolt": 1
      },
      "desc": "Střílí paprsky, které zraní i zmrzlé. Průraz +1. Runovým slizům neublíží.",
      "visual": "Rudě zářící rukavice."
     },
     {
      "tier": 2,
      "name": "Plazmové střely",
      "cost": 2100,
      "fx": {
       "damage_type_set": "normal",
       "attack_interval_mult": 0.75,
       "pierce_add": 1,
       "bolt_set": 2
      },
      "desc": "Plazma prorazí všechno a střílí o třetinu rychleji.",
      "visual": "Fialově zářící rukavice."
     },
     {
      "tier": 3,
      "name": "Sluneční avatar",
      "cost": 7200,
      "fx": {
       "projectiles_set": 3,
       "pierce_add": 2,
       "bolt_set": 3
      },
      "desc": "Tři sluneční střely na výstřel, průraz +2.",
      "visual": "Zlatá zbroj a svatozář."
     },
     {
      "tier": 4,
      "name": "Sluneční chrám",
      "cost": 17500,
      "fx": {
       "temple": true,
       "attack_interval_mult": 1.1,
       "damage_add": 7,
       "pierce_add": 12,
       "projectiles_set": 1,
       "range_add_px": 30,
       "sacrifice_radius_px": 95,
       "bolt_set": 4
      },
      "desc": "Promění se v chrám se slunečním paprskem (8 poškození). POZOR: obětuje všechny tvé věže do 95 px a podle jejich ceny zesílí, až na dvojnásobek.",
      "visual": "Zlatý chrám se sluncem na vrcholu."
     },
     {
      "tier": 5,
      "name": "Pravý bůh slunce",
      "cost": 42000,
      "fx": {
       "damage_add": 17,
       "pierce_add": 15,
       "range_add_px": 30,
       "bonus_moab_damage": 15,
       "attack_interval_mult": 0.8
      },
      "desc": "Poškození +17, králům dalších +15. Znovu obětuje tvé věže v okolí a zesílí.",
      "visual": "Obří zářící slunce s tváří nad chrámem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Velký dosah",
      "cost": 800,
      "fx": {
       "range_add_px": 22,
       "pierce_add": 1
      },
      "desc": "Dosah +22 px, průraz +1.",
      "visual": "Delší plášť."
     },
     {
      "tier": 2,
      "name": "Obří dosah",
      "cost": 1100,
      "fx": {
       "range_add_px": 25,
       "pierce_add": 2
      },
      "desc": "Dosah +25 px, průraz +2.",
      "visual": "Modré kamení na náramcích."
     },
     {
      "tier": 3,
      "name": "Runový golem",
      "cost": 5200,
      "fx": {
       "second_arm": true,
       "damage_add": 1,
       "crit_every": 18,
       "crit_damage": 6
      },
      "desc": "Druhá ruka střílí zároveň na nejsilnějšího slizáka. Poškození +1 a občas kritický zásah.",
      "visual": "Ocelové runové tělo se dvěma děly."
     },
     {
      "tier": 4,
      "name": "Runová hrůza",
      "cost": 11500,
      "fx": {
       "damage_add": 1,
       "pierce_add": 3,
       "blast_damage": 1000,
       "blast_radius_px": 210,
       "ability": {
        "name": "Zničení",
        "cooldown_s": 45,
        "effect": "Výbuch dá všem slizákům v okruhu 210 px 1 000 poškození, i Duchslizům."
       }
      },
      "desc": "Poškození +1, průraz +3. Schopnost: výbuch za 1 000 poškození v okruhu 210 px, i na Duchslizy.",
      "visual": "Zelené plazmové trubky, černá ocel."
     },
     {
      "tier": 5,
      "name": "Zhouba slizů",
      "cost": 30000,
      "fx": {
       "damage_add": 5,
       "attack_interval_mult": 0.7,
       "blast_damage_set": 5000,
       "blast_radius_set_px": 380,
       "ability_upgrade": {
        "name": "Velké zničení",
        "cooldown_s": 30,
        "effect": "Výbuch za 5 000 poškození v okruhu 380 px."
       }
      },
      "desc": "Poškození +5 a rychlejší palba. Schopnost: výbuch za 5 000 v okruhu 380 px, každých 30 s.",
      "visual": "Obří golem s rudým jádrem."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Odhození",
      "cost": 900,
      "fx": {
       "knock_slow_pct": 0.35
      },
      "desc": "Zasažené slizáky zpomalí o 35 %, krále o 10 %.",
      "visual": "Těžší rukavice."
     },
     {
      "tier": 2,
      "name": "Nadzrak",
      "cost": 750,
      "fx": {
       "can_see_camo": true,
       "range_add_px": 14,
       "camo_damage_bonus": 1
      },
      "desc": "Vidí Duchslizy a dává jim +1. Dosah +14 px.",
      "visual": "Zelené brýle."
     },
     {
      "tier": 3,
      "name": "Temný rytíř",
      "cost": 5400,
      "fx": {
       "dark": true,
       "damage_add": 1,
       "pierce_add": 3,
       "bonus_moab_damage": 2,
       "knock_slow_pct": 0.5,
       "shift_range_px": 260,
       "shift_cooldown_s": 30
      },
      "desc": "Temné čepele: poškození +1, průraz +3, králům +2. Umí Temný skok: přemístí se do 260 px.",
      "visual": "Černá zbroj a temné čepele."
     },
     {
      "tier": 4,
      "name": "Temný šampion",
      "cost": 13500,
      "fx": {
       "attack_interval_mult": 0.5,
       "damage_type_set": "normal",
       "damage_add": 1,
       "shift_range_set_px": 2000,
       "shift_cooldown_set_s": 20
      },
      "desc": "Dvojnásobná rychlost, čepele prorazí všechno. Temný skok kamkoli na mapě.",
      "visual": "Fialové plameny na ramenou."
     },
     {
      "tier": 5,
      "name": "Legenda noci",
      "cost": 36000,
      "fx": {
       "damage_add": 7,
       "pierce_add": 6,
       "bonus_moab_damage": 12,
       "black_hole_s": 7,
       "black_hole_cooldown_s": 110
      },
      "desc": "Poškození +7, králům dalších +12. Když slizáci projdou, na 7 s otevře černou díru, která je pohltí bez ztráty životů (jednou za 110 s).",
      "visual": "Černofialový plášť plný hvězd."
     }
    ]
   ]
  },
  {
   "id": "morska_vila",
   "name": "Mořská víla",
   "cat": "magic",
   "col": "#0d9488",
   "ico": "🧜",
   "short": "Víla",
   "isNew": true,
   "desc": "Hází kouzelné trojzubce, které se při zásahu rozstříknou. Smí na souš i do vody, ve vodě má o 30 % větší dosah.",
   "base": {
    "cost": 310,
    "range_px": 135,
    "damage": 2,
    "attack_interval_s": 1.2,
    "pierce": 3,
    "projectiles": 1,
    "damage_type": "sharp",
    "can_see_camo": false,
    "placement": "both",
    "radius_px": 19
   },
   "attack": {
    "splash_radius_px": 34,
    "splash_damage": 1,
    "splash_pierce": 6,
    "projectile_speed": 500
   },
   "projectile_look": "Tyrkysový trojzubec.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Lehčí trojzubec",
      "cost": 150,
      "fx": {
       "attack_interval_mult": 0.82
      },
      "desc": "Hází o pětinu rychleji.",
      "visual": "Štíhlejší trojzubec."
     },
     {
      "tier": 2,
      "name": "Hbitý trojzubec",
      "cost": 300,
      "fx": {
       "attack_interval_mult": 0.75
      },
      "desc": "Hází ještě o třetinu rychleji.",
      "visual": "Perly na trojzubci."
     },
     {
      "tier": 3,
      "name": "Hlubinný tvor",
      "cost": 1300,
      "fx": {
       "tent_damage": 3,
       "tent_range_px": 105,
       "tent_count": 7
      },
      "desc": "Přivolá tvora z hlubin, který chapadly plácá až 7 slizáků v okolí a prorazí i helmy.",
      "visual": "Kolem víly vyrůstají fialová chapadla."
     },
     {
      "tier": 4,
      "name": "Inkoustový válečník",
      "cost": 3100,
      "fx": {
       "tent_damage_add": 4,
       "tent_count_add": 3,
       "ink_pct": 0.45,
       "ink_boss_pct": 0.2,
       "splash_damage_add": 1
      },
      "desc": "Chapadla dávají 7 a zalijí slizáky inkoustem: zpomalení 45 %, krále 20 %.",
      "visual": "Tmavá chapadla s inkoustem, černé brnění."
     },
     {
      "tier": 5,
      "name": "Pán propasti",
      "cost": 12600,
      "fx": {
       "tent_damage_add": 29,
       "tent_count_add": 10,
       "tent_range_add_px": 45,
       "tide_land": true,
       "bonus_moab_damage": 6,
       "ink_boss_pct_set": 0.35
      },
      "desc": "Obří chapadla s poškozením 36. V jeho dosahu se dají lodě stavět i na souš.",
      "visual": "Obrovská svítící chapadla a koruna z korálu."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ostřejší hroty",
      "cost": 160,
      "fx": {
       "pierce_add": 3
      },
      "desc": "Průraz +3.",
      "visual": "Delší hroty."
     },
     {
      "tier": 2,
      "name": "Ledový příliv",
      "cost": 380,
      "fx": {
       "splash_radius_add_px": 14,
       "splash_freeze_s": 0.5
      },
      "desc": "Větší rozstřik, který slizáky na půl vteřiny zmrazí.",
      "visual": "Jinovatka na trojzubci."
     },
     {
      "tier": 3,
      "name": "Šampion proudů",
      "cost": 1500,
      "fx": {
       "riptide": true,
       "damage_type_set": "normal",
       "damage_add": 2,
       "pierce_add": 10,
       "splash_freeze_set_s": 0.8,
       "splash_damage_add": 1
      },
      "desc": "Mohutný trojzubec prorazí všechno a cestou sílí, až na dvojnásobek.",
      "visual": "Velký ledový trojzubec ve víru vody."
     },
     {
      "tier": 4,
      "name": "Ledový rytíř",
      "cost": 3700,
      "fx": {
       "damage_add": 2,
       "attack_interval_mult": 0.8,
       "ability": {
        "name": "Ledový proud",
        "cooldown_s": 40,
        "effect": "Po 6 sekund chrlí ledové koule, které zraňují a mrazí."
       }
      },
      "desc": "Poškození +2 a rychlejší hod. Schopnost: 6 s chrlí ledové koule.",
      "visual": "Ledová zbroj."
     },
     {
      "tier": 5,
      "name": "Vládce moří",
      "cost": 12700,
      "fx": {
       "damage_add": 14,
       "attack_interval_mult": 0.65,
       "pierce_add": 10,
       "bonus_moab_damage": 12,
       "ability_upgrade": {
        "name": "Potopa",
        "cooldown_s": 45,
        "effect": "Silnější ledový proud a 8 sekund potopy, která zraňuje všechny slizáky na mapě."
       }
      },
      "desc": "Poškození +14, králům +12. Schopnost: k ledovému proudu přidá potopu přes celou mapu.",
      "visual": "Zlatý trojzubec, modrý plášť z vln, koruna."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ozvěna hlubin",
      "cost": 170,
      "fx": {
       "can_see_camo": true,
       "homing": true
      },
      "desc": "Vidí Duchslizy a trojzubce samy zatáčejí za cílem.",
      "visual": "Svítící mušle na čelence."
     },
     {
      "tier": 2,
      "name": "Síť ozvěn",
      "cost": 380,
      "fx": {
       "echo_net": true
      },
      "desc": "Každá víla s tímto vylepšením zvětší dosah všem ostatním takovým o 8 % (nejvýš 5×).",
      "visual": "Dvě velké mušle."
     },
     {
      "tier": 3,
      "name": "Lákavá píseň",
      "cost": 1700,
      "fx": {
       "trance_count": 14,
       "trance_s": 2.2,
       "trance_every_s": 6
      },
      "desc": "Každých 6 s písní přitáhne až 14 slizáků zpátky k sobě, na 2,2 s je zastaví a odhalí Duchslizy.",
      "visual": "Harfa z korálu, kolem noty."
     },
     {
      "tier": 4,
      "name": "Souznění",
      "cost": 3600,
      "fx": {
       "trance_count_set": 30,
       "trance_add_s": 0.8,
       "trance_dps": 9,
       "trance_boss_slow_pct": 0.4
      },
      "desc": "Píseň omámí 30 slizáků na 3 s, zraňuje je a krále zpomalí o 40 %.",
      "visual": "Zlatá harfa a růžová záře."
     },
     {
      "tier": 5,
      "name": "Poslední harmonie",
      "cost": 12200,
      "fx": {
       "trance_every_set_s": 4.5,
       "trance_dps_set": 45,
       "trance_boss_stun_s": 0.9,
       "choir_speed_pct": 20,
       "choir_damage": 2,
       "choir_range_pct": 10,
       "range_add_px": 40,
       "splash_damage_add": 6,
       "damage_add": 8
      },
      "desc": "Silnější píseň, která zastaví i krále. Hrdinové a kouzelné věže v dosahu mají rychlost +20 %, poškození +2 a dosah +10 %.",
      "visual": "Velká zářící lastura jako pódium."
     }
    ]
   ]
  },
  {
   "id": "krotitel_selem",
   "name": "Krotitel šelem",
   "cat": "support",
   "col": "#92400e",
   "ico": "🦖",
   "short": "Krotitel",
   "isNew": true,
   "desc": "Sám jen šťouchá holí, ale vycvičí šelmy: vodní, pozemní nebo létavé. Víc krotitelů může šelmy spojit do jedné silnější.",
   "base": {
    "cost": 250,
    "range_px": 92,
    "damage": 1,
    "attack_interval_s": 1.4,
    "pierce": 4,
    "projectiles": 1,
    "damage_type": "energy",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "attack": {},
   "projectile_look": "Hůl krotitele, žádná střela.",
   "paths": [
    [
     {
      "tier": 1,
      "name": "Štika",
      "cost": 190,
      "fx": {
       "sea": 1,
       "sea_damage": 4,
       "sea_interval_s": 1.3
      },
      "desc": "Ve vodě poblíž žije štika, která vyskakuje na slizáky (4 poškození). Potřebuje vodu do 170 px.",
      "visual": "Kbelík s rybami."
     },
     {
      "tier": 2,
      "name": "Barakuda",
      "cost": 480,
      "fx": {
       "sea": 2,
       "sea_damage_set": 9,
       "sea_interval_set_s": 0.9
      },
      "desc": "Rychlejší a silnější dravec (9 poškození).",
      "visual": "Síť přes rameno."
     },
     {
      "tier": 3,
      "name": "Bílý žralok",
      "cost": 1500,
      "fx": {
       "sea": 3,
       "sea_damage_set": 11,
       "sea_latch_s": 2.6
      },
      "desc": "Zakousne se i do krále nebo helmy, trhá ho (11 poškození každou půlvteřinu) a táhne zpátky.",
      "visual": "Ploutev na zádech, harpuna."
     },
     {
      "tier": 4,
      "name": "Kosatka",
      "cost": 4100,
      "fx": {
       "sea": 4,
       "sea_damage_set": 34,
       "sea_latch_set_s": 3
      },
      "desc": "Trhá za 34 a utáhne i velké krále.",
      "visual": "Černobílý plášť."
     },
     {
      "tier": 5,
      "name": "Megalodon",
      "cost": 12900,
      "fx": {
       "sea": 5,
       "sea_damage_set": 190,
       "sea_latch_set_s": 3.4
      },
      "desc": "Pravěký žralok: 190 poškození každou půlvteřinu.",
      "visual": "Obří čelist jako brána."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Ještěrče",
      "cost": 200,
      "fx": {
       "land": 1,
       "land_damage": 1,
       "land_radius_px": 30,
       "land_pierce": 6,
       "land_interval_s": 0.9
      },
      "desc": "Malý ještěr kouše až 6 slizáků naráz.",
      "visual": "Vejce u nohou."
     },
     {
      "tier": 2,
      "name": "Ostrozubý ještěr",
      "cost": 420,
      "fx": {
       "land": 2,
       "land_damage_set": 2,
       "land_pierce_set": 8
      },
      "desc": "Kouše za 2 a prorazí i helmy.",
      "visual": "Kožený chránič ruky."
     },
     {
      "tier": 3,
      "name": "Raptor",
      "cost": 1400,
      "fx": {
       "land": 3,
       "land_damage_set": 4,
       "land_pierce_set": 12,
       "land_interval_set_s": 0.45
      },
      "desc": "Dvakrát rychlejší a silnější (4 poškození).",
      "visual": "Pírka za kloboukem."
     },
     {
      "tier": 4,
      "name": "Tyranosaurus",
      "cost": 4300,
      "fx": {
       "land": 4,
       "land_damage_set": 11,
       "land_pierce_set": 20,
       "land_radius_set_px": 46,
       "stomp_damage": 60,
       "ability": {
        "name": "Dupnutí",
        "cooldown_s": 35,
        "effect": "Otřese zemí v okruhu 230 px: 60 poškození a omráčení na 3 s (krále na 1 s), i Duchslizy."
       }
      },
      "desc": "Kouše za 11. Schopnost: dupnutí omráčí slizáky v širokém okolí.",
      "visual": "Lebka ještěra na hlavě."
     },
     {
      "tier": 5,
      "name": "Král ještěrů",
      "cost": 13200,
      "fx": {
       "land": 5,
       "land_damage_set": 48,
       "land_pierce_set": 40,
       "land_radius_set_px": 62,
       "stomp_damage_set": 450,
       "ability_upgrade": {
        "name": "Velké dupnutí",
        "cooldown_s": 35,
        "effect": "Otřese celou mapou: 450 poškození a omráčení na 4 s (krále na 1,5 s)."
       }
      },
      "desc": "Kouše za 48. Dupnutí zasáhne celou mapu.",
      "visual": "Plášť z kůže a zlatá lebka."
     }
    ],
    [
     {
      "tier": 1,
      "name": "Sokol",
      "cost": 180,
      "fx": {
       "air": 1,
       "air_grab": 2,
       "air_back_px": 110,
       "air_every_s": 6,
       "air_damage": 2
      },
      "desc": "Sokol každých 6 s popadne 2 slizáky a odnese je o kus zpátky.",
      "visual": "Rukavice pro dravce."
     },
     {
      "tier": 2,
      "name": "Výr",
      "cost": 430,
      "fx": {
       "air": 2,
       "air_grab_set": 4,
       "can_see_camo": true,
       "air_damage_set": 4
      },
      "desc": "Popadne 4 slizáky a vidí Duchslizy.",
      "visual": "Pera na rukávech."
     },
     {
      "tier": 3,
      "name": "Orel skalní",
      "cost": 1500,
      "fx": {
       "air": 3,
       "air_grab_set": 9,
       "air_back_set_px": 170,
       "air_every_set_s": 5,
       "air_damage_set": 10
      },
      "desc": "Popadne 9 slizáků a odnese je o 170 px.",
      "visual": "Velká bidla s orlem."
     },
     {
      "tier": 4,
      "name": "Obří kondor",
      "cost": 3900,
      "fx": {
       "air": 4,
       "air_grab_set": 16,
       "air_back_set_px": 230,
       "air_damage_set": 35,
       "air_boss_hp": 1000
      },
      "desc": "Popadne 16 slizáků a unese i menšího krále (do 1 000 životů).",
      "visual": "Plášť z černých per."
     },
     {
      "tier": 5,
      "name": "Bájný pták Noh",
      "cost": 12400,
      "fx": {
       "air": 5,
       "air_grab_set": 40,
       "air_back_set_px": 340,
       "air_every_set_s": 4.5,
       "air_damage_set": 260,
       "air_boss_hp_set": 1000000
      },
      "desc": "Unese skoro cokoli, i největší krále, a dá 260 poškození.",
      "visual": "Zlatá pera a obří hnízdo."
     }
    ]
   ]
  }
 ],
 "heroes": [
  {
   "id": "lovec_bedrich",
   "name": "Královský lovec Bedřich",
   "role": "Specialista na jednoho slizáka, průraz brnění a likvidaci slizových králů.",
   "base": {
    "cost": 550,
    "range_px": 240,
    "damage": 4,
    "attack_interval_s": 1.2,
    "pierce": 1,
    "damage_type": "energy",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 20
   },
   "passive": {
    "name": "Soustředění mistra",
    "description": "Pokaždé, když hráč odpoví správně na kartičku, další 3 výstřely Bedřicha způsobí trojnásobné poškození (3× kritický zásah) a ignorují veškeré imunity."
   },
   "levels": [
    {
     "level": 1,
     "xp": 0,
     "text": "Základní útok těžkou kuší (4 poškození, dostřel 240 px)."
    },
    {
     "level": 2,
     "xp": 150,
     "text": "Zvyšuje poškození o +1 (celkem 5) a dostřel o +15 px (celkem 255 px)."
    },
    {
     "level": 3,
     "xp": 460,
     "text": "Odemkne Schopnost 1: Železná past (znehybní nejsilnějšího slizáka na 4 s a zvýší poškození, které dostává od všech věží, o +50 %. Cooldown 35 s; správná kartička zkrátí cooldown o 6 s)."
    },
    {
     "level": 4,
     "xp": 890,
     "text": "Zkracuje interval střelby z 1.2 s na 1.0 s."
    },
    {
     "level": 5,
     "xp": 1410,
     "text": "Bedřich trvale vidí průhledné Duchslizy a dává jim +3 poškození navíc."
    },
    {
     "level": 6,
     "xp": 2010,
     "text": "Zvyšuje základní poškození na 8 a bonus do slizových králů o +4."
    },
    {
     "level": 7,
     "xp": 2690,
     "text": "Pasivní bonus z kartičky (Soustředění mistra) nyní platí na 5 výstřelů místo 3."
    },
    {
     "level": 8,
     "xp": 3440,
     "text": "Zkracuje interval střelby na 0.8 s a zvyšuje průraz na 2."
    },
    {
     "level": 9,
     "xp": 4260,
     "text": "Schopnost Železná past nyní trvá 5.5 sekundy a po skončení zanechá cíl zpomalený o 30 %."
    },
    {
     "level": 10,
     "xp": 5140,
     "text": "Odemkne Schopnost 2: Střela drakobijce (vypálí obří runové kopí, které udělí 500 poškození nejsilnějšímu cíli a na 6 s zvýší poškození, které dostává, o 30 %. Cooldown 60 s)."
    },
    {
     "level": 11,
     "xp": 6090,
     "text": "Zvyšuje základní poškození na 12 (do slizových králů 18)."
    },
    {
     "level": 12,
     "xp": 7090,
     "text": "Zvyšuje dostřel o +45 px (celkem 300 px)."
    },
    {
     "level": 13,
     "xp": 8150,
     "text": "Každý 4. běžný výstřel přibije cíl k zemi na 0.5 sekundy."
    },
    {
     "level": 14,
     "xp": 9260,
     "text": "Bonus do slizových králů stoupá z +6 na +14 (celkem 26 poškození na ránu do krále)."
    },
    {
     "level": 15,
     "xp": 10430,
     "text": "Cooldown Železné pasti klesá ze 35 s na 25 s."
    },
    {
     "level": 16,
     "xp": 11650,
     "text": "Zkracuje interval střelby na 0.6 s."
    },
    {
     "level": 17,
     "xp": 12910,
     "text": "Střela drakobijce nyní uděluje 1 200 poškození."
    },
    {
     "level": 18,
     "xp": 14230,
     "text": "Všichni Orlí ostrostřelci a Královští lučištníci v Bedřichově dosahu získají +15 % k rychlosti útoku."
    },
    {
     "level": 19,
     "xp": 15590,
     "text": "Základní poškození stoupá na 20 (do slizových králů 40 na každou ránu)."
    },
    {
     "level": 20,
     "xp": 17000,
     "text": "Železná past trvá 7 sekund (+80 % přijímaného poškození). Střela drakobijce uděluje 2 500 poškození a na 8 s zvýší přijímané poškození o 50 %."
    }
   ],
   "col": "#b91c1c",
   "ico": "🏹"
  },
  {
   "id": "carodejka_radka",
   "name": "Runová čarodějka Radka",
   "role": "Plošné poškození, řetězové blesky a odstraňování vlastností ze zástupů slizáků.",
   "base": {
    "cost": 650,
    "range_px": 150,
    "damage": 1,
    "attack_interval_s": 0.9,
    "pierce": 5,
    "damage_type": "magic",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 18
   },
   "passive": {
    "name": "Nabitá hůl",
    "description": "Za každé 4 správné odpovědi získá Radka 1 náboj (nejvýš 10). Každý náboj dává blesku +1 průraz a o 5 % delší skok."
   },
   "levels": [
    {
     "level": 1,
     "xp": 0,
     "text": "Sesílá řetězový blesk, který přeskočí na 5 slizáků za 1 poškození."
    },
    {
     "level": 2,
     "xp": 150,
     "text": "Průraz řetězového blesku se zvyšuje na 7 cílů."
    },
    {
     "level": 3,
     "xp": 460,
     "text": "Odemkne Schopnost 1: Očistná runa (v okruhu 200 px okamžitě zbaví až 30 slizáků vlastností Duchsliz, Dorůstající a Přilbosliz a udělí jim 15 poškození. Cooldown 30 s)."
    },
    {
     "level": 4,
     "xp": 890,
     "text": "Zvyšuje dosah na 175 px a blesk po zásahu zanechá na slizácích elektrický výboj (1 poškození za sekundu po dobu 2 s)."
    },
    {
     "level": 5,
     "xp": 1410,
     "text": "Radka vidí Duchslizy a její útoky procházejí i přes Runové slizáky."
    },
    {
     "level": 6,
     "xp": 2010,
     "text": "Základní poškození blesku se zvyšuje na 2."
    },
    {
     "level": 7,
     "xp": 2690,
     "text": "Zkracuje interval útoku z 0.9 s na 0.7 s."
    },
    {
     "level": 8,
     "xp": 3440,
     "text": "Všechny Magické věže v Radčině dosahu mají o +3 vyšší průraz."
    },
    {
     "level": 9,
     "xp": 4260,
     "text": "Očistná runa nyní uděluje 30 poškození a zpomalí zasažené slizáky o 50 % na 4 s."
    },
    {
     "level": 10,
     "xp": 5140,
     "text": "Odemkne Schopnost 2: Bouře živlů (po dobu 8 s pokryje cestu v dosahu runovým ohněm, který dává 30 poškození za sekundu všem slizákům a zpomaluje je o 40 %. Cooldown 55 s)."
    },
    {
     "level": 11,
     "xp": 6090,
     "text": "Radka vystřeluje 2 řetězové blesky současně."
    },
    {
     "level": 12,
     "xp": 7090,
     "text": "Základní poškození blesku stoupá na 3 a průraz na 10."
    },
    {
     "level": 13,
     "xp": 8150,
     "text": "Každý náboj v holi přidává také +2 % k rychlosti útoku (až +20 %)."
    },
    {
     "level": 14,
     "xp": 9260,
     "text": "Blesky dávají +5 bonusové poškození do Kamenných slizáků a slizových králů."
    },
    {
     "level": 15,
     "xp": 10430,
     "text": "Cooldown Očistné runy klesá na 20 sekund."
    },
    {
     "level": 16,
     "xp": 11650,
     "text": "Zkracuje interval útoku na 0.5 s."
    },
    {
     "level": 17,
     "xp": 12910,
     "text": "Bouře živlů trvá 10 sekund a uděluje 55 poškození za sekundu."
    },
    {
     "level": 18,
     "xp": 14230,
     "text": "Základní poškození blesku stoupá na 5."
    },
    {
     "level": 19,
     "xp": 15590,
     "text": "Radka vystřeluje 3 řetězové blesky současně."
    },
    {
     "level": 20,
     "xp": 17000,
     "text": "Očistná runa dává 60 poškození po celé mapě. Bouře živlů uděluje 100 poškození za sekundu po dobu 12 sekund a slizoví králové po tu dobu dostávají o 30 % vyšší poškození."
    }
   ],
   "col": "#6d28d9",
   "ico": "⚡"
  },
  {
   "id": "kronikar_oskar",
   "name": "Královský kronikář Oskar",
   "role": "Podpora obrany, ekonomický rozvoj a maximalizace zisku ze svitků (kartiček).",
   "base": {
    "cost": 750,
    "range_px": 170,
    "damage": 1,
    "attack_interval_s": 1.4,
    "pierce": 2,
    "damage_type": "normal",
    "can_see_camo": false,
    "placement": "land",
    "radius_px": 20
   },
   "passive": {
    "name": "Královské stipendium",
    "description": "Každá správně zodpovězená kartička dává o +30 % více zlaťáků."
   },
   "levels": [
    {
     "level": 1,
     "xp": 0,
     "text": "Metá svitky světla a posiluje výdělky z kartiček o +30 %."
    },
    {
     "level": 2,
     "xp": 150,
     "text": "Na konci každé vlny vygeneruje Oskar bonusových +40 zlaťáků."
    },
    {
     "level": 3,
     "xp": 460,
     "text": "Odemkne Schopnost 1: Studium kronik (okamžitě vynuluje cooldown na otevření kartičky, přidá +1 povolenou kartičku v této vlně a zlevní příští nakoupený upgrade věže v dosahu o 15 %. Cooldown 45 s)."
    },
    {
     "level": 4,
     "xp": 890,
     "text": "Všechny věže v Oskarově dosahu získají +10 % k dostřelu."
    },
    {
     "level": 5,
     "xp": 1410,
     "text": "Zlaté doly na mapě vydělávají o +8 % více zlaťáků."
    },
    {
     "level": 6,
     "xp": 2010,
     "text": "Na konci každé vlny opraví Oskar +2 životy hradní brány a vygeneruje +80 zlaťáků."
    },
    {
     "level": 7,
     "xp": 2690,
     "text": "Pokaždé, když odpovíš správně na kartičku, Oskar vyšle tlakovou vlnu, která odhodí slizáky v jeho dosahu o 40 px zpět."
    },
    {
     "level": 8,
     "xp": 3440,
     "text": "Zvyšuje bonus k zlaťákům z kartiček z +30 % na +50 %!"
    },
    {
     "level": 9,
     "xp": 4260,
     "text": "Sleva ze schopnosti Studium kronik stoupá z 15 % na 20 %."
    },
    {
     "level": 10,
     "xp": 5140,
     "text": "Odemkne Schopnost 2: Královské požehnání (na 12 sekund zvýší VŠEM věžím na mapě rychlost útoku o 35 %, průraz o +3 a za každého zničeného slizáka přidá +1 zlaťák navíc. Cooldown 65 s)."
    },
    {
     "level": 11,
     "xp": 6090,
     "text": "Věže v Oskarově dosahu dávají +1 poškození do všech slizáků."
    },
    {
     "level": 12,
     "xp": 7090,
     "text": "Příjem na konci vlny stoupá na +150 zlaťáků."
    },
    {
     "level": 13,
     "xp": 8150,
     "text": "Pokud odpovíš na kartičku špatně, penalizační cooldown je s Oskarem poloviční (6 sekund místo 12)."
    },
    {
     "level": 14,
     "xp": 9260,
     "text": "Zlaté doly na mapě vydělávají o +15 % více zlaťáků."
    },
    {
     "level": 15,
     "xp": 10430,
     "text": "Za každou 5. správnou odpověď dá Oskar 300 zlaťáků navíc."
    },
    {
     "level": 16,
     "xp": 11650,
     "text": "Věže v Oskarově dosahu mají o 15 % rychlejší útok."
    },
    {
     "level": 17,
     "xp": 12910,
     "text": "Studium kronik nyní zlevňuje příští upgrade o 25 % a příští správná odpověď vynese dvojnásobek zlaťáků."
    },
    {
     "level": 18,
     "xp": 14230,
     "text": "Příjem na konci vlny stoupá na +300 zlaťáků a +5 životů."
    },
    {
     "level": 19,
     "xp": 15590,
     "text": "Věže v Oskarově dosahu dávají +2 poškození (do slizových králů +5)."
    },
    {
     "level": 20,
     "xp": 17000,
     "text": "Královské požehnání trvá 16 sekund, zvyšuje rychlost útoku všech věží o 60 % a každá správná odpověď dává dvojnásobek (+100 %) zlaťáků."
    }
   ],
   "col": "#0f766e",
   "ico": "📜"
  }
 ],
 "enemies": {
  "kapicka_slizu": {
   "id": "kapicka_slizu",
   "name": "Kapička slizu",
   "hp": 1,
   "speed": 55,
   "kids": [],
   "gold": 1,
   "leak": 1,
   "traits": [],
   "look": "Malá modrá průsvitná kapička slizu.",
   "boss": false,
   "col": "#60a5fa",
   "r": 8
  },
  "lucni_slizak": {
   "id": "lucni_slizak",
   "name": "Luční slizák",
   "hp": 1,
   "speed": 70,
   "kids": [
    {
     "id": "kapicka_slizu",
     "n": 1,
     "mods": null
    }
   ],
   "gold": 1,
   "leak": 2,
   "traits": [],
   "look": "Jasně zelený slizák s drobnými lístky uvnitř rosolu.",
   "boss": false,
   "col": "#4ade80",
   "r": 10
  },
  "lesni_slizak": {
   "id": "lesni_slizak",
   "name": "Lesní slizák",
   "hp": 1,
   "speed": 85,
   "kids": [
    {
     "id": "lucni_slizak",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 1,
   "leak": 5,
   "traits": [],
   "look": "Žlutooranžový pružný slizák s větším jádrem.",
   "boss": false,
   "col": "#f59e0b",
   "r": 11
  },
  "bleskovy_sliz": {
   "id": "bleskovy_sliz",
   "name": "Bleskový sliz",
   "hp": 1,
   "speed": 145,
   "kids": [
    {
     "id": "lesni_slizak",
     "n": 1,
     "mods": null
    }
   ],
   "gold": 1,
   "leak": 6,
   "traits": [
    "fast"
   ],
   "look": "Růžovo-žlutý protáhlý slizák, za kterým zůstávají jiskry.",
   "boss": false,
   "col": "#f472b6",
   "r": 10
  },
  "cerny_sliz": {
   "id": "cerny_sliz",
   "name": "Černý sliz",
   "hp": 1,
   "speed": 75,
   "kids": [
    {
     "id": "lesni_slizak",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 2,
   "leak": 11,
   "traits": [
    "explosion_immune"
   ],
   "look": "Hutný černý dehtový sliz pohlcující otřesy.",
   "boss": false,
   "col": "#27272a",
   "r": 9
  },
  "snezny_sliz": {
   "id": "snezny_sliz",
   "name": "Sněžný sliz",
   "hp": 1,
   "speed": 80,
   "kids": [
    {
     "id": "lesni_slizak",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 2,
   "leak": 11,
   "traits": [
    "freeze_immune"
   ],
   "look": "Sněhově bílý slizák obklopený lehkým mrazivým oparem.",
   "boss": false,
   "col": "#f1f5f9",
   "r": 9
  },
  "runovy_sliz": {
   "id": "runovy_sliz",
   "name": "Runový sliz",
   "hp": 1,
   "speed": 125,
   "kids": [
    {
     "id": "bleskovy_sliz",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 2,
   "leak": 13,
   "traits": [
    "magic_immune",
    "energy_immune"
   ],
   "look": "Fialový slizák se zářícím antimagickým znakem na povrchu.",
   "boss": false,
   "col": "#a855f7",
   "r": 11
  },
  "prilbosliz": {
   "id": "prilbosliz",
   "name": "Přilbosliz",
   "hp": 1,
   "speed": 50,
   "kids": [
    {
     "id": "cerny_sliz",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 3,
   "leak": 23,
   "traits": [
    "armored"
   ],
   "look": "Šedý slizák naražený v těžké železné rytířské helmě.",
   "boss": false,
   "col": "#94a3b8",
   "r": 12
  },
  "duhovy_sliz": {
   "id": "duhovy_sliz",
   "name": "Duhový sliz",
   "hp": 1,
   "speed": 95,
   "kids": [
    {
     "id": "cerny_sliz",
     "n": 1,
     "mods": null
    },
    {
     "id": "snezny_sliz",
     "n": 1,
     "mods": null
    }
   ],
   "gold": 3,
   "leak": 23,
   "traits": [],
   "look": "Barevně měňavý slizák spojující oheň a led.",
   "boss": false,
   "col": "rainbow",
   "r": 12
  },
  "zlaty_sliz": {
   "id": "zlaty_sliz",
   "name": "Zlatý sliz",
   "hp": 10,
   "speed": 85,
   "kids": [
    {
     "id": "duhovy_sliz",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 12,
   "leak": 56,
   "traits": [],
   "look": "Tuhý slizák pokrytý popraskanou zlatou krustou (vydrží 10 zásahů před rozpadem).",
   "boss": false,
   "col": "#eab308",
   "r": 14
  },
  "slizovy_obr": {
   "id": "slizovy_obr",
   "name": "Slizový obr",
   "hp": 260,
   "speed": 40,
   "kids": [
    {
     "id": "zlaty_sliz",
     "n": 4,
     "mods": null
    }
   ],
   "gold": 100,
   "leak": 424,
   "traits": [
    "boss"
   ],
   "look": "Obrovský modrozelený slizák s dřevěným kyjem uvnitř těla a železnou korunou.",
   "boss": true,
   "col": "#14b8a6",
   "r": 30
  },
  "rudy_arcisliz": {
   "id": "rudy_arcisliz",
   "name": "Rudý arcisliz",
   "hp": 910,
   "speed": 30,
   "kids": [
    {
     "id": "slizovy_obr",
     "n": 4,
     "mods": null
    }
   ],
   "gold": 300,
   "leak": 2396,
   "traits": [
    "boss"
   ],
   "look": "Masivní krvavě rudý slizový kolos se zlatou korunou a planoucím jádrem.",
   "boss": true,
   "col": "#dc2626",
   "r": 38
  },
  "stinosliz_prizrak": {
   "id": "stinosliz_prizrak",
   "name": "Stínosliz Přízrak",
   "hp": 520,
   "speed": 60,
   "kids": [
    {
     "id": "zlaty_sliz",
     "n": 4,
     "mods": [
      "duchsliz",
      "dorustajici"
     ]
    }
   ],
   "gold": 250,
   "leak": 624,
   "traits": [
    "boss",
    "duchsliz",
    "armored",
    "explosion_immune"
   ],
   "look": "Rychlý temný přízračný král v černé zbroji, který kombinuje průhlednost Duchslizu, železnou helmu a odolnost vůči výbuchům.",
   "boss": true,
   "col": "#1e1b4b",
   "r": 32
  },
  "prastary_kral_slizu": {
   "id": "prastary_kral_slizu",
   "name": "Prastarý král slizů",
   "hp": 5200,
   "speed": 22,
   "kids": [
    {
     "id": "rudy_arcisliz",
     "n": 2,
     "mods": null
    },
    {
     "id": "stinosliz_prizrak",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 1000,
   "leak": 10040,
   "traits": [
    "boss",
    "unstoppable_slow_immune"
   ],
   "look": "Gigantický fialovo-zlatý vládce všech slizáků s krystalovým trůnem uvnitř svého rosolovitého těla.",
   "boss": true,
   "col": "#7e22ce",
   "r": 50
  },
  "bublinkovy_sliz": {
   "id": "bublinkovy_sliz",
   "name": "Bublinkový sliz",
   "hp": 3,
   "speed": 95,
   "kids": [
    {
     "id": "lucni_slizak",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 2,
   "leak": 7,
   "traits": [
    "flying"
   ],
   "look": "Světle tyrkysový průsvitný slizák s drobnými bílými křidélky po stranách, který se vznáší v duhové mýdlové bublině s výrazným stínem pod sebou.",
   "boss": false,
   "col": "#5eead4",
   "r": 11,
   "tp": {
    "ignores_ground_traps": true,
    "ignores_ground_zones": true,
    "elevation_shadow_offset_px": 10
   },
   "isNew": true
  },
  "zuivy_sliz": {
   "id": "zuivy_sliz",
   "name": "Zuřivý sliz",
   "hp": 6,
   "speed": 65,
   "kids": [
    {
     "id": "bleskovy_sliz",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 4,
   "leak": 16,
   "traits": [
    "enrage_on_hit"
   ],
   "look": "Karmínově červený slizák se zamračeným obočím, vyceněnými bílými tesáky a pulzujícími žlutými žilkami, ze kterého při zásahu stoupá pára.",
   "boss": false,
   "col": "#dc2626",
   "r": 11,
   "tp": {
    "speed_boost_per_hit_pct": 25,
    "max_speed_boost_pct": 125,
    "enrage_duration_s": 3,
    "immune_to_knockback_while_enraged": true
   },
   "isNew": true
  },
  "delivy_sliz": {
   "id": "delivy_sliz",
   "name": "Dělivý sliz",
   "hp": 4,
   "speed": 70,
   "kids": [
    {
     "id": "lesni_slizak",
     "n": 4,
     "mods": null
    }
   ],
   "gold": 4,
   "leak": 20,
   "traits": [
    "swarm_split"
   ],
   "look": "Limetkově zelený dvoulaločný slizák připomínající dělící se buňku se čtyřma malýma očima a dvěma pulzujícími oranžovými jádry uvnitř.",
   "boss": false,
   "col": "#84cc16",
   "r": 12,
   "tp": {
    "spawn_spread_px": 22,
    "children_inherit_modifiers": true,
    "children_speed_boost_duration_s": 1.2,
    "children_speed_boost_pct": 30
   },
   "isNew": true
  },
  "stitonos_sliz": {
   "id": "stitonos_sliz",
   "name": "Štítonoš",
   "hp": 18,
   "speed": 50,
   "kids": [
    {
     "id": "prilbosliz",
     "n": 1,
     "mods": null
    }
   ],
   "gold": 8,
   "leak": 41,
   "traits": [
    "armored",
    "shield_aura"
   ],
   "look": "Mohutný modrošedý slizák držící před sebou široký dubový pavézový štít pobitý zlatými nýty, kolem kterého září modrý ochranný kruh.",
   "boss": false,
   "col": "#64748b",
   "r": 14,
   "tp": {
    "aura_radius_px": 75,
    "ally_damage_reduction_pct": 0.5,
    "grants_pierce_consumption_add": 1,
    "does_not_stack_with_other_shield_auras": true
   },
   "isNew": true
  },
  "samansky_sliz": {
   "id": "samansky_sliz",
   "name": "Šamanský sliz",
   "hp": 14,
   "speed": 60,
   "kids": [
    {
     "id": "duhovy_sliz",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 9,
   "leak": 38,
   "traits": [
    "healer_pulse"
   ],
   "look": "Smaragdově zelený slizák s dřevěnou kmenovou maskou s barevnými pírky a malou vyřezávanou holí se zeleným drahokamem uvnitř těla.",
   "boss": false,
   "col": "#059669",
   "r": 13,
   "tp": {
    "pulse_interval_s": 3,
    "pulse_radius_px": 95,
    "heal_non_boss_hp": 4,
    "heal_boss_hp": 25,
    "cleanse_burn_and_acid": true,
    "triggers_regrow_layer": true
   },
   "isNew": true
  },
  "krtci_sliz": {
   "id": "krtci_sliz",
   "name": "Krtčí sliz",
   "hp": 12,
   "speed": 75,
   "kids": [
    {
     "id": "cerny_sliz",
     "n": 2,
     "mods": null
    }
   ],
   "gold": 7,
   "leak": 30,
   "traits": [
    "burrower"
   ],
   "look": "Zemitě hnědý slizák s hornickou přilbou se svítilnou na čele a dvěma kovovými vrtáky po stranách těla, za kterým zůstává vyrytá brázda.",
   "boss": false,
   "col": "#92400e",
   "r": 12,
   "tp": {
    "burrow_trigger_on_first_hit": true,
    "burrow_cooldown_s": 6.5,
    "burrow_duration_s": 1.8,
    "burrow_speed_mult": 1.35,
    "untargetable_while_burrowed": true,
    "damaged_by_ground_traps_and_explosions_while_burrowed": true
   },
   "isNew": true
  },
  "magneticky_sliz": {
   "id": "magneticky_sliz",
   "name": "Magnetický sliz",
   "hp": 24,
   "speed": 55,
   "kids": [
    {
     "id": "zlaty_sliz",
     "n": 1,
     "mods": null
    },
    {
     "id": "prilbosliz",
     "n": 1,
     "mods": null
    }
   ],
   "gold": 14,
   "leak": 79,
   "traits": [
    "armored",
    "projectile_magnet"
   ],
   "look": "Kovově stříbrný slizák s velkým červeno-modrým podkovovitým magnetem trčícím z hlavy, kolem kterého rotují modré magnetické siločáry.",
   "boss": false,
   "col": "#cbd5e1",
   "r": 14,
   "tp": {
    "magnet_radius_px": 75,
    "redirects_sharp_and_normal_projectiles": true,
    "consumes_extra_pierce": 2,
    "sharp_damage_reduction_pct": 0.5,
    "redirect_chance": 0.5
   },
   "isNew": true
  },
  "mrazivy_plazivec": {
   "id": "mrazivy_plazivec",
   "name": "Mrazivý plazivec",
   "hp": 20,
   "speed": 65,
   "kids": [
    {
     "id": "snezny_sliz",
     "n": 3,
     "mods": null
    }
   ],
   "gold": 12,
   "leak": 53,
   "traits": [
    "freeze_immune",
    "chilling_presence"
   ],
   "look": "Ledově azurový průsvitný slizák s korunou z ostrých špičatých rampouchů na zádech, který za sebou zanechává namrzlou bílou stopu.",
   "boss": false,
   "col": "#7dd3fc",
   "r": 13,
   "tp": {
    "aura_radius_px": 100,
    "tower_attack_speed_slow_pct": 30,
    "death_frost_nova_radius_px": 95,
    "death_frost_nova_stun_towers_s": 2,
    "energy_and_fire_towers_immune_to_chill": true
   },
   "isNew": true
  },
  "kralovna_roje": {
   "id": "kralovna_roje",
   "name": "Královna roje",
   "hp": 420,
   "speed": 35,
   "kids": [
    {
     "id": "delivy_sliz",
     "n": 4,
     "mods": null
    },
    {
     "id": "bublinkovy_sliz",
     "n": 6,
     "mods": null
    }
   ],
   "gold": 160,
   "leak": 442,
   "traits": [
    "boss",
    "brood_spawner"
   ],
   "look": "Obrovský jantarově zlatý a smaragdový slizák s královskou čelenkou s tykadly, medovými plástvemi uvnitř rosolu a průsvitnými hmyzími křídly.",
   "boss": true,
   "col": "#f59e0b",
   "r": 36,
   "tp": {
    "spawn_interval_s": 4.5,
    "spawn_type": "delivy_sliz",
    "spawn_count": 2,
    "speed_aura_radius_px": 110,
    "ally_speed_boost_pct": 25
   },
   "isNew": true
  },
  "krystalovy_behemot": {
   "id": "krystalovy_behemot",
   "name": "Krystalový behemot",
   "hp": 1560,
   "speed": 25,
   "kids": [
    {
     "id": "magneticky_sliz",
     "n": 3,
     "mods": null
    },
    {
     "id": "zlaty_sliz",
     "n": 4,
     "mods": null
    }
   ],
   "gold": 450,
   "leak": 1661,
   "traits": [
    "boss",
    "armored",
    "magic_immune",
    "prismatic_shell"
   ],
   "look": "Kolosální indigově modrý slizák posetý obřími zářícími fialovými a tyrkysovými krystaly s platinovou korunou a geodou v hrudi.",
   "boss": true,
   "col": "#4338ca",
   "r": 44,
   "tp": {
    "shell_cycle_interval_s": 8,
    "shell_active_duration_s": 2.5,
    "shell_damage_reduction_pct": 0.8,
    "shell_pulse_stuns_nearest_towers_count": 2,
    "shell_pulse_tower_stun_duration_s": 2
   },
   "isNew": true
  }
 },
 "mods": {
  "duchsliz": {
   "name": "Duchsliz (Průhledný)",
   "effect": "Slizák je poloprůhledný. Mohou na něj útočit pouze věže s vlastností can_see_camo nebo po odhalení odhalovací schopností.",
   "params": {
    "requires_camo_vision": true
   }
  },
  "dorustajici": {
   "name": "Dorůstající",
   "effect": "Pokud slizák neutrpí poškození po dobu 3,0 s, obnoví si 25 % max. HP nebo doroste o 1 vrstvu zpět až do své původní podoby.",
   "params": {
    "regen_delay_s": 3,
    "regen_layer_interval_s": 2,
    "multi_hp_regen_pct_per_tick": 0.25
   }
  },
  "kamenny": {
   "name": "Kamenný krunýř",
   "effect": "Slizák má kamenný obal, který zdvojnásobuje jeho životy (2× HP, u 1 HP slizáků vyžaduje 2 zásahy k proražení vrstvy).",
   "params": {
    "hp_multiplier": 2
   }
  },
  "zrychleny": {
   "name": "Větrný spěch",
   "effect": "Slizák je poháněn větrnou magií: pohybuje se o 35 % rychleji a trvání zpomalení i omráčení je na něm zkráceno o 40 %.",
   "params": {
    "speed_multiplier": 1.35,
    "cc_duration_multiplier": 0.6
   }
  },
  "runovy_stit": {
   "name": "Runová bublina",
   "effect": "Slizák má osobní magickou bariéru, která zcela pohltí první 1 zásah libovolné síly a při rozbití mu udělí nezasahutelnost na 0,25 s.",
   "params": {
    "absorb_hits_count": 1,
    "invulnerability_on_break_s": 0.25
   }
  }
 },
 "waves": [
  {
   "n": 1,
   "gold": 100,
   "why": null,
   "groups": [
    {
     "id": "kapicka_slizu",
     "n": 20,
     "every": 0.9,
     "at": 0,
     "mods": []
    }
   ]
  },
  {
   "n": 2,
   "gold": 105,
   "why": null,
   "groups": [
    {
     "id": "kapicka_slizu",
     "n": 18,
     "every": 0.75,
     "at": 0,
     "mods": []
    },
    {
     "id": "lucni_slizak",
     "n": 6,
     "every": 1.1,
     "at": 6,
     "mods": []
    }
   ]
  },
  {
   "n": 3,
   "gold": 110,
   "why": null,
   "groups": [
    {
     "id": "lucni_slizak",
     "n": 11,
     "every": 0.85,
     "at": 0,
     "mods": []
    },
    {
     "id": "kapicka_slizu",
     "n": 8,
     "every": 0.5,
     "at": 5,
     "mods": []
    }
   ]
  },
  {
   "n": 4,
   "gold": 115,
   "why": null,
   "groups": [
    {
     "id": "lucni_slizak",
     "n": 9,
     "every": 0.75,
     "at": 0,
     "mods": []
    },
    {
     "id": "lesni_slizak",
     "n": 5,
     "every": 1.1,
     "at": 4,
     "mods": []
    }
   ]
  },
  {
   "n": 5,
   "gold": 120,
   "why": null,
   "groups": [
    {
     "id": "lesni_slizak",
     "n": 5,
     "every": 0.9,
     "at": 0,
     "mods": []
    },
    {
     "id": "delivy_sliz",
     "n": 2,
     "every": 1.8,
     "at": 5,
     "mods": []
    }
   ]
  },
  {
   "n": 6,
   "gold": 125,
   "why": "První létající Bublinkové slizy: přeletí pasti na zemi (Kladeč pastí, ježky, pěnu), takže je nutné mít přímé střelce.",
   "groups": [
    {
     "id": "lesni_slizak",
     "n": 10,
     "every": 0.8,
     "at": 0,
     "mods": []
    },
    {
     "id": "bublinkovy_sliz",
     "n": 6,
     "every": 1.1,
     "at": 3,
     "mods": []
    }
   ]
  },
  {
   "n": 7,
   "gold": 130,
   "why": null,
   "groups": [
    {
     "id": "lesni_slizak",
     "n": 18,
     "every": 0.7,
     "at": 0,
     "mods": []
    },
    {
     "id": "bleskovy_sliz",
     "n": 8,
     "every": 0.9,
     "at": 4,
     "mods": []
    }
   ]
  },
  {
   "n": 8,
   "gold": 135,
   "why": "Dorůstající Dělivé slizy a první Zuřiví slizáci, kteří se po zásahu výrazně zrychlí.",
   "groups": [
    {
     "id": "delivy_sliz",
     "n": 3,
     "every": 1.4,
     "at": 0,
     "mods": [
      "dorustajici"
     ]
    },
    {
     "id": "zuivy_sliz",
     "n": 3,
     "every": 1.6,
     "at": 4,
     "mods": []
    },
    {
     "id": "bleskovy_sliz",
     "n": 5,
     "every": 0.75,
     "at": 7,
     "mods": []
    }
   ]
  },
  {
   "n": 9,
   "gold": 140,
   "why": "První průhlední slizáci (Duchsliz). Nutný Stínový zvěd, Kladeč pastí, Obléhací moždíř nebo vylepšení detekce.",
   "groups": [
    {
     "id": "lesni_slizak",
     "n": 20,
     "every": 0.65,
     "at": 0,
     "mods": []
    },
    {
     "id": "lucni_slizak",
     "n": 12,
     "every": 0.9,
     "at": 3,
     "mods": [
      "duchsliz"
     ]
    }
   ]
  },
  {
   "n": 10,
   "gold": 145,
   "why": "První obrnění Štítonoši a Přilboslizy! Obyčejné ostré šípy a magie se odrazí — nutný Alchymista, Katapult, Moždíř nebo průraz přileb.",
   "groups": [
    {
     "id": "stitonos_sliz",
     "n": 2,
     "every": 3.5,
     "at": 0,
     "mods": []
    },
    {
     "id": "lesni_slizak",
     "n": 14,
     "every": 0.45,
     "at": 1,
     "mods": []
    },
    {
     "id": "prilbosliz",
     "n": 2,
     "every": 2,
     "at": 6,
     "mods": []
    }
   ]
  },
  {
   "n": 11,
   "gold": 150,
   "why": "Imunity vůči výbuchům (Černý sliz) a mrazu (Sněžný sliz) doprovázené létajícími Bublinkami.",
   "groups": [
    {
     "id": "cerny_sliz",
     "n": 7,
     "every": 0.85,
     "at": 0,
     "mods": []
    },
    {
     "id": "snezny_sliz",
     "n": 7,
     "every": 0.85,
     "at": 3,
     "mods": []
    },
    {
     "id": "bublinkovy_sliz",
     "n": 9,
     "every": 0.75,
     "at": 6,
     "mods": []
    }
   ]
  },
  {
   "n": 12,
   "gold": 155,
   "why": "Krtčí slizáci se po prvním zásahu zahrabou pod zem a proklouznou kolem přední linie; Šamanští slizáci léčí zraněné.",
   "groups": [
    {
     "id": "krtci_sliz",
     "n": 2,
     "every": 1.3,
     "at": 0,
     "mods": []
    },
    {
     "id": "samansky_sliz",
     "n": 1,
     "every": 2.4,
     "at": 2,
     "mods": []
    },
    {
     "id": "lesni_slizak",
     "n": 4,
     "every": 0.65,
     "at": 4,
     "mods": [
      "duchsliz"
     ]
    }
   ]
  },
  {
   "n": 13,
   "gold": 160,
   "why": null,
   "groups": [
    {
     "id": "zuivy_sliz",
     "n": 5,
     "every": 1,
     "at": 0,
     "mods": [
      "dorustajici"
     ]
    },
    {
     "id": "delivy_sliz",
     "n": 5,
     "every": 1.1,
     "at": 3,
     "mods": []
    },
    {
     "id": "cerny_sliz",
     "n": 6,
     "every": 0.7,
     "at": 6,
     "mods": []
    }
   ]
  },
  {
   "n": 14,
   "gold": 165,
   "why": "Runové slizy imunní vůči magii a ohni kryté Štítonoši a kamenným krunýřem. Nutná silná fyzická či výbušná obrana.",
   "groups": [
    {
     "id": "runovy_sliz",
     "n": 11,
     "every": 0.8,
     "at": 0,
     "mods": []
    },
    {
     "id": "stitonos_sliz",
     "n": 3,
     "every": 2.8,
     "at": 2,
     "mods": []
    },
    {
     "id": "lesni_slizak",
     "n": 16,
     "every": 0.55,
     "at": 3,
     "mods": [
      "kamenny"
     ]
    }
   ]
  },
  {
   "n": 15,
   "gold": 170,
   "why": "Průhledné létající Bublinky (nelze je chytit pastmi na zemi!) a obrnění Přilboslizy.",
   "groups": [
    {
     "id": "prilbosliz",
     "n": 7,
     "every": 1.1,
     "at": 0,
     "mods": []
    },
    {
     "id": "bublinkovy_sliz",
     "n": 9,
     "every": 0.75,
     "at": 2,
     "mods": [
      "duchsliz"
     ]
    },
    {
     "id": "bleskovy_sliz",
     "n": 9,
     "every": 0.6,
     "at": 5,
     "mods": [
      "zrychleny"
     ]
    }
   ]
  },
  {
   "n": 16,
   "gold": 175,
   "why": "Magnetičtí slizáci přitahují ostré projektily na svůj pancíř a Mraziví plazivci zpomalují okolní věže.",
   "groups": [
    {
     "id": "magneticky_sliz",
     "n": 2,
     "every": 3,
     "at": 0,
     "mods": []
    },
    {
     "id": "duhovy_sliz",
     "n": 8,
     "every": 0.65,
     "at": 1,
     "mods": []
    },
    {
     "id": "mrazivy_plazivec",
     "n": 3,
     "every": 2.2,
     "at": 4,
     "mods": []
    }
   ]
  },
  {
   "n": 17,
   "gold": 180,
   "why": null,
   "groups": [
    {
     "id": "samansky_sliz",
     "n": 2,
     "every": 2,
     "at": 0,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "prilbosliz",
     "n": 4,
     "every": 1,
     "at": 1,
     "mods": [
      "dorustajici"
     ]
    },
    {
     "id": "krtci_sliz",
     "n": 4,
     "every": 0.9,
     "at": 4,
     "mods": [
      "duchsliz"
     ]
    }
   ]
  },
  {
   "n": 18,
   "gold": 185,
   "why": "Masivní roj Dělivých slizů a první tuhé Zlaté slizy. Nutné silné plošné poškození (Čepová věž, Moždíř, Druid).",
   "groups": [
    {
     "id": "delivy_sliz",
     "n": 16,
     "every": 0.55,
     "at": 0,
     "mods": [
      "dorustajici"
     ]
    },
    {
     "id": "zlaty_sliz",
     "n": 4,
     "every": 2.2,
     "at": 4,
     "mods": []
    }
   ]
  },
  {
   "n": 19,
   "gold": 190,
   "why": "Zlaté slizy s osobní Runovou bublinou kryté Magnetickými slizáky a průhlednými Duhovými slizy.",
   "groups": [
    {
     "id": "zlaty_sliz",
     "n": 5,
     "every": 1.6,
     "at": 0,
     "mods": [
      "runovy_stit"
     ]
    },
    {
     "id": "magneticky_sliz",
     "n": 3,
     "every": 2.4,
     "at": 2,
     "mods": []
    },
    {
     "id": "duhovy_sliz",
     "n": 11,
     "every": 0.65,
     "at": 4,
     "mods": [
      "duchsliz"
     ]
    }
   ]
  },
  {
   "n": 20,
   "gold": 195,
   "why": "První Boss (Slizový obr) doprovázený Štítonoši a Šamany. Připrav si věže, které dávají velké poškození do jednoho cíle.",
   "groups": [
    {
     "id": "slizovy_obr",
     "n": 1,
     "every": 1,
     "at": 0,
     "mods": []
    },
    {
     "id": "stitonos_sliz",
     "n": 3,
     "every": 2.2,
     "at": 2,
     "mods": []
    },
    {
     "id": "samansky_sliz",
     "n": 3,
     "every": 2.5,
     "at": 4,
     "mods": []
    }
   ]
  },
  {
   "n": 21,
   "gold": 200,
   "why": "Rychlý podzemní útok Krtčích slizů a létajících Bublinek se štítem.",
   "groups": [
    {
     "id": "krtci_sliz",
     "n": 14,
     "every": 0.75,
     "at": 0,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "zlaty_sliz",
     "n": 10,
     "every": 1.2,
     "at": 2,
     "mods": []
    },
    {
     "id": "bublinkovy_sliz",
     "n": 18,
     "every": 0.55,
     "at": 4,
     "mods": [
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 22,
   "gold": 205,
   "why": "Průhlední Štítonoši a Mraziví plazivci! Bez odhalení průhlednosti (Světlo odhalení, Kouřová clona, Čisticí pěna, Světlice) projdou obranou.",
   "groups": [
    {
     "id": "stitonos_sliz",
     "n": 7,
     "every": 1.6,
     "at": 0,
     "mods": [
      "duchsliz"
     ]
    },
    {
     "id": "mrazivy_plazivec",
     "n": 7,
     "every": 1.5,
     "at": 2,
     "mods": []
    },
    {
     "id": "duhovy_sliz",
     "n": 21,
     "every": 0.45,
     "at": 4,
     "mods": [
      "dorustajici"
     ]
    }
   ]
  },
  {
   "n": 23,
   "gold": 210,
   "why": "Dva Slizoví obři krytí Magnetickými slizáky, kteří stahují střely ostrostřelců na sebe.",
   "groups": [
    {
     "id": "slizovy_obr",
     "n": 2,
     "every": 6,
     "at": 0,
     "mods": []
    },
    {
     "id": "magneticky_sliz",
     "n": 6,
     "every": 2,
     "at": 1,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "zuivy_sliz",
     "n": 15,
     "every": 0.65,
     "at": 3,
     "mods": [
      "zrychleny"
     ]
    }
   ]
  },
  {
   "n": 24,
   "gold": 215,
   "why": "Průhledné Zlaté slizy a rychlé Runové slizy s magickou imunitou.",
   "groups": [
    {
     "id": "zlaty_sliz",
     "n": 13,
     "every": 0.9,
     "at": 0,
     "mods": [
      "duchsliz"
     ]
    },
    {
     "id": "runovy_sliz",
     "n": 22,
     "every": 0.5,
     "at": 2,
     "mods": [
      "dorustajici",
      "zrychleny"
     ]
    },
    {
     "id": "samansky_sliz",
     "n": 7,
     "every": 1.5,
     "at": 4,
     "mods": [
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 25,
   "gold": 220,
   "why": "Nový Boss: Královna roje! Neustále rodí Dělivé slizy a zrychluje celý roj kolem sebe. Ideální chvíle pro první věž úrovně 5.",
   "groups": [
    {
     "id": "kralovna_roje",
     "n": 1,
     "every": 1,
     "at": 0,
     "mods": []
    },
    {
     "id": "bublinkovy_sliz",
     "n": 24,
     "every": 0.45,
     "at": 2,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "delivy_sliz",
     "n": 16,
     "every": 0.75,
     "at": 4,
     "mods": [
      "dorustajici"
     ]
    }
   ]
  },
  {
   "n": 26,
   "gold": 225,
   "why": "Těžká obrněná kolona: Kamenný Slizový obr doprovázený Štítonoši a Magnetickými slizáky.",
   "groups": [
    {
     "id": "slizovy_obr",
     "n": 1,
     "every": 1,
     "at": 0,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "stitonos_sliz",
     "n": 10,
     "every": 1.2,
     "at": 1,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "magneticky_sliz",
     "n": 8,
     "every": 1.5,
     "at": 3,
     "mods": [
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 27,
   "gold": 230,
   "why": "Bleskový útok Zuřivých a Krtčích slizáků podpořený Zlatými slizy.",
   "groups": [
    {
     "id": "zlaty_sliz",
     "n": 25,
     "every": 0.55,
     "at": 0,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "zuivy_sliz",
     "n": 20,
     "every": 0.5,
     "at": 2,
     "mods": [
      "kamenny",
      "dorustajici"
     ]
    },
    {
     "id": "krtci_sliz",
     "n": 16,
     "every": 0.65,
     "at": 4,
     "mods": [
      "duchsliz"
     ]
    }
   ]
  },
  {
   "n": 28,
   "gold": 235,
   "why": "Tři Slizoví obři léčení skupinou kamenných Šamanů a krytí Mrazivými plazivci.",
   "groups": [
    {
     "id": "slizovy_obr",
     "n": 3,
     "every": 4.5,
     "at": 0,
     "mods": []
    },
    {
     "id": "samansky_sliz",
     "n": 12,
     "every": 1.1,
     "at": 1,
     "mods": [
      "kamenny",
      "dorustajici"
     ]
    },
    {
     "id": "mrazivy_plazivec",
     "n": 12,
     "every": 1.1,
     "at": 3,
     "mods": [
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 29,
   "gold": 240,
   "why": "Kamenné Zlaté slizy s Runovou bublinou a masivní letecký nálet průhledných Bublinek.",
   "groups": [
    {
     "id": "zlaty_sliz",
     "n": 22,
     "every": 0.6,
     "at": 0,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    },
    {
     "id": "bublinkovy_sliz",
     "n": 30,
     "every": 0.35,
     "at": 2,
     "mods": [
      "duchsliz",
      "kamenny"
     ]
    },
    {
     "id": "slizovy_obr",
     "n": 2,
     "every": 5,
     "at": 5,
     "mods": [
      "kamenny"
     ]
    }
   ]
  },
  {
   "n": 30,
   "gold": 245,
   "why": "Velký Boss: Rudý arcisliz (910 HP) doprovázený Královnou roje a Magnetickými slizáky! Nutné soustředit palbu.",
   "groups": [
    {
     "id": "rudy_arcisliz",
     "n": 1,
     "every": 1,
     "at": 0,
     "mods": []
    },
    {
     "id": "kralovna_roje",
     "n": 1,
     "every": 1,
     "at": 6,
     "mods": []
    },
    {
     "id": "magneticky_sliz",
     "n": 10,
     "every": 1.4,
     "at": 2,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "zlaty_sliz",
     "n": 15,
     "every": 0.8,
     "at": 4,
     "mods": [
      "duchsliz"
     ]
    }
   ]
  },
  {
   "n": 31,
   "gold": 250,
   "why": "Čtyři Slizoví obři v doprovodu bleskových průhledných Runových slizů a Krtků.",
   "groups": [
    {
     "id": "slizovy_obr",
     "n": 4,
     "every": 3.5,
     "at": 0,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "runovy_sliz",
     "n": 35,
     "every": 0.35,
     "at": 1,
     "mods": [
      "duchsliz",
      "zrychleny"
     ]
    },
    {
     "id": "krtci_sliz",
     "n": 20,
     "every": 0.55,
     "at": 3,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 32,
   "gold": 255,
   "why": "Nový Boss: Krystalový behemot (1560 HP, obrněný, imunní vůči magii, krystalový štít omračující věže)! Nutná těžká fyzická/výbušná či pravá (normal) obrana.",
   "groups": [
    {
     "id": "krystalovy_behemot",
     "n": 1,
     "every": 1,
     "at": 0,
     "mods": []
    },
    {
     "id": "stitonos_sliz",
     "n": 12,
     "every": 1.1,
     "at": 2,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "samansky_sliz",
     "n": 10,
     "every": 1.4,
     "at": 4,
     "mods": [
      "duchsliz",
      "dorustajici"
     ]
    }
   ]
  },
  {
   "n": 33,
   "gold": 260,
   "why": "Dvojitá Královna roje a obří vlna dorůstajících Dělivých a Zlatých slizů.",
   "groups": [
    {
     "id": "kralovna_roje",
     "n": 2,
     "every": 7,
     "at": 0,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "delivy_sliz",
     "n": 35,
     "every": 0.35,
     "at": 1,
     "mods": [
      "kamenny",
      "dorustajici"
     ]
    },
    {
     "id": "zlaty_sliz",
     "n": 30,
     "every": 0.45,
     "at": 3,
     "mods": [
      "dorustajici"
     ]
    }
   ]
  },
  {
   "n": 34,
   "gold": 265,
   "why": "Průhledná armáda: Kamenné průhledné Zlaté slizy, Mraziví plazivci a Zuřiví slizáci s Runovou bublinou.",
   "groups": [
    {
     "id": "zlaty_sliz",
     "n": 35,
     "every": 0.4,
     "at": 0,
     "mods": [
      "kamenny",
      "duchsliz"
     ]
    },
    {
     "id": "mrazivy_plazivec",
     "n": 16,
     "every": 0.8,
     "at": 2,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    },
    {
     "id": "zuivy_sliz",
     "n": 25,
     "every": 0.45,
     "at": 4,
     "mods": [
      "kamenny",
      "zrychleny"
     ]
    }
   ]
  },
  {
   "n": 35,
   "gold": 270,
   "why": "Tři Stínoslizové Přízraky (průhlední, obrnění, imunní vůči výbuchům) doprovázení Krtčími a Magnetickými slizáky!",
   "groups": [
    {
     "id": "stinosliz_prizrak",
     "n": 3,
     "every": 4.5,
     "at": 0,
     "mods": []
    },
    {
     "id": "magneticky_sliz",
     "n": 12,
     "every": 1,
     "at": 1,
     "mods": [
      "duchsliz",
      "kamenny"
     ]
    },
    {
     "id": "krtci_sliz",
     "n": 24,
     "every": 0.5,
     "at": 3,
     "mods": [
      "zrychleny",
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 36,
   "gold": 275,
   "why": "Dva Rudí arcislizové a Krystalový behemot v jedné vlně krytí Štítonoši.",
   "groups": [
    {
     "id": "rudy_arcisliz",
     "n": 2,
     "every": 6.5,
     "at": 0,
     "mods": []
    },
    {
     "id": "krystalovy_behemot",
     "n": 1,
     "every": 1,
     "at": 4,
     "mods": []
    },
    {
     "id": "stitonos_sliz",
     "n": 16,
     "every": 0.85,
     "at": 1,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 37,
   "gold": 280,
   "why": "Čtyři Stínoslizové Přízraky, dvě Královny roje a hejno kamenných létajících Bublinek.",
   "groups": [
    {
     "id": "stinosliz_prizrak",
     "n": 4,
     "every": 3.8,
     "at": 0,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "kralovna_roje",
     "n": 2,
     "every": 6,
     "at": 2,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "bublinkovy_sliz",
     "n": 40,
     "every": 0.3,
     "at": 1,
     "mods": [
      "kamenny",
      "duchsliz",
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 38,
   "gold": 285,
   "why": "Dva Krystaloví behemoti, dva Rudí arcislizové a 50 kamenných dorůstajících Zlatých slizů se Šamany.",
   "groups": [
    {
     "id": "krystalovy_behemot",
     "n": 2,
     "every": 7,
     "at": 0,
     "mods": []
    },
    {
     "id": "rudy_arcisliz",
     "n": 2,
     "every": 6,
     "at": 3,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "zlaty_sliz",
     "n": 50,
     "every": 0.3,
     "at": 1,
     "mods": [
      "kamenny",
      "dorustajici"
     ]
    },
    {
     "id": "samansky_sliz",
     "n": 16,
     "every": 0.8,
     "at": 2,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    }
   ]
  },
  {
   "n": 39,
   "gold": 295,
   "why": "Předposlední zkouška: 5 kamenných Stínoslizů Přízraků, 2 Krystaloví behemoti a elita Magnetických i Mrazivých slizáků.",
   "groups": [
    {
     "id": "stinosliz_prizrak",
     "n": 5,
     "every": 3.2,
     "at": 0,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "krystalovy_behemot",
     "n": 2,
     "every": 6.5,
     "at": 2,
     "mods": [
      "kamenny"
     ]
    },
    {
     "id": "magneticky_sliz",
     "n": 18,
     "every": 0.75,
     "at": 1,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    },
    {
     "id": "mrazivy_plazivec",
     "n": 18,
     "every": 0.75,
     "at": 3,
     "mods": [
      "kamenny",
      "zrychleny"
     ]
    }
   ]
  },
  {
   "n": 40,
   "gold": 500,
   "why": "Finální bitva o království! Prastarý král slizů (5200 HP) doprovázený Krystalovým behemotem, Královnou roje, Stínoslizy a královskou gardou Štítonošů a Šamanů!",
   "groups": [
    {
     "id": "prastary_kral_slizu",
     "n": 1,
     "every": 1,
     "at": 0,
     "mods": []
    },
    {
     "id": "krystalovy_behemot",
     "n": 1,
     "every": 1,
     "at": 5,
     "mods": []
    },
    {
     "id": "kralovna_roje",
     "n": 1,
     "every": 1,
     "at": 8,
     "mods": [
      "zrychleny"
     ]
    },
    {
     "id": "stinosliz_prizrak",
     "n": 2,
     "every": 4,
     "at": 10,
     "mods": [
      "runovy_stit"
     ]
    },
    {
     "id": "stitonos_sliz",
     "n": 12,
     "every": 1.2,
     "at": 2,
     "mods": [
      "kamenny",
      "runovy_stit"
     ]
    },
    {
     "id": "samansky_sliz",
     "n": 12,
     "every": 1.5,
     "at": 3,
     "mods": [
      "kamenny",
      "duchsliz"
     ]
    }
   ]
  }
 ],
 "maps": [
  {
   "id": "kralovske_predhradi",
   "name": "Královské předhradí",
   "difficulty": "easy",
   "canvas_size": {
    "width_px": 1280,
    "height_px": 720
   },
   "playable_area": {
    "width_px": 1040,
    "height_px": 720
   },
   "track_width_px": 44,
   "paths": [
    [
     {
      "x": 0,
      "y": 140
     },
     {
      "x": 300,
      "y": 140
     },
     {
      "x": 300,
      "y": 560
     },
     {
      "x": 560,
      "y": 560
     },
     {
      "x": 560,
      "y": 180
     },
     {
      "x": 840,
      "y": 180
     },
     {
      "x": 840,
      "y": 480
     },
     {
      "x": 1040,
      "y": 480
     }
    ]
   ],
   "water_zones": [
    {
     "name": "Hradní příkop",
     "x": 360,
     "y": 260,
     "width": 140,
     "height": 180
    }
   ],
   "obstacles": [
    {
     "name": "Rozbořená strážní věž",
     "x": 640,
     "y": 300,
     "width": 120,
     "height": 120,
     "removable": true,
     "remove_cost_gold": 500
    },
    {
     "name": "Mechový balvan",
     "x": 100,
     "y": 360,
     "width": 110,
     "height": 90,
     "removable": false
    }
   ]
  },
  {
   "id": "soutok_dvou_rek",
   "name": "Soutok dvou řek",
   "difficulty": "medium",
   "canvas_size": {
    "width_px": 1280,
    "height_px": 720
   },
   "playable_area": {
    "width_px": 1040,
    "height_px": 720
   },
   "track_width_px": 44,
   "paths": [
    [
     {
      "x": 0,
      "y": 100
     },
     {
      "x": 420,
      "y": 100
     },
     {
      "x": 420,
      "y": 360
     },
     {
      "x": 720,
      "y": 360
     },
     {
      "x": 720,
      "y": 160
     },
     {
      "x": 1040,
      "y": 160
     }
    ],
    [
     {
      "x": 0,
      "y": 620
     },
     {
      "x": 420,
      "y": 620
     },
     {
      "x": 420,
      "y": 360
     },
     {
      "x": 720,
      "y": 360
     },
     {
      "x": 720,
      "y": 560
     },
     {
      "x": 1040,
      "y": 560
     }
    ]
   ],
   "water_zones": [
    {
     "name": "Západní tůň",
     "x": 180,
     "y": 270,
     "width": 160,
     "height": 180
    },
    {
     "name": "Východní tůň",
     "x": 800,
     "y": 280,
     "width": 140,
     "height": 160
    }
   ],
   "obstacles": [
    {
     "name": "Severní skalní útes",
     "x": 500,
     "y": 80,
     "width": 160,
     "height": 140,
     "removable": false
    },
    {
     "name": "Jižní skalní útes",
     "x": 500,
     "y": 500,
     "width": 160,
     "height": 140,
     "removable": false
    }
   ]
  }
 ],
 "econ": {
  "currencies": {
   "primary": {
    "id": "gold",
    "name": "Zlaťáky",
    "symbol": "zl"
   }
  },
  "singleplayer": {
   "starting_gold": 650,
   "starting_lives": 150,
   "inter_wave_pause_s": 15,
   "early_wave_start_bonus_gold_per_s": 2,
   "end_of_wave_base_gold": 95,
   "end_of_wave_per_wave_gold": 5,
   "pop_reward_scaling_by_wave": [
    {
     "from_wave": 1,
     "to_wave": 10,
     "multiplier": 1
    },
    {
     "from_wave": 11,
     "to_wave": 20,
     "multiplier": 0.7
    },
    {
     "from_wave": 21,
     "to_wave": 30,
     "multiplier": 0.4
    },
    {
     "from_wave": 31,
     "to_wave": 40,
     "multiplier": 0.2
    }
   ],
   "sell_refund_between_waves_pct": 0.8,
   "sell_refund_during_wave_pct": 0.7
  },
  "flashcards": {
   "max_per_wave": 3,
   "correct_cooldown_during_wave_s": 5,
   "correct_cooldown_between_waves_s": 1.5,
   "wrong_answer_cooldown_s": 12,
   "wrong_answer_consumes_wave_quota": false,
   "singleplayer_slow_motion_factor": 0.25,
   "singleplayer_slow_motion_max_s": 8,
   "reward_base_gold": 35,
   "reward_per_wave_gold": 5,
   "emergency_flare_reveal_duration_s": 15,
   "versus_bucket_size": 5,
   "emergency_flare_cost_gold": 200
  },
  "hero_xp": {
   "base": 220,
   "per_wave": 15
  },
  "wave_quiz": {
   "limit_s": 20,
   "count_pct": 0.2,
   "speed_pct": 0.1,
   "boss_hp_pct": 0.2
  }
 },
 "versus": {
  "starting_lives": 150,
  "starting_gold": 700,
  "base_eco_income_gold": 250,
  "eco_payout_interval_s": 6,
  "eco_soft_cap_threshold": 1500,
  "eco_soft_cap_multiplier": 0.5,
  "eco_hard_cap": 3000,
  "sudden_death_wave": 30,
  "sudden_death_enemy_stat_increase_per_wave_pct": 0.5,
  "defense_bounty_cashback_pct": 0.35,
  "ffa_3_to_4_players": {
   "targeting_modes": [
    "auto_leader",
    "round_robin",
    "manual"
   ],
   "manual_non_leader_eco_penalty_pct": 0.15,
   "anti_focus_window_s": 15,
   "stage_1_mild_focus": {
    "threshold_eco_multiple": 1.5,
    "defender_attack_speed_buff_pct": 0.15,
    "attacker_send_cost_increase_pct": 0.25
   },
   "stage_2_hard_throttle": {
    "threshold_eco_multiple": 3,
    "lockout_duration_s": 8
   },
   "elimination_queued_sends_refund_pct": 0.5
  },
  "teams_2v2": {
   "shared_team_lives": 200,
   "sent_enemies_split_per_opponent_pct": 0.5,
   "gold_transfer_tax_pct": 0.1
  },
  "disconnect_handling": {
   "grace_period_s": 30,
   "2v2_remaining_player_eco_inheritance_pct": 0.75
  },
  "sends": [
   {
    "id": "houf_kapicek",
    "name": "Houf kapiček",
    "unlock_wave": 1,
    "cost_gold": 50,
    "eco_change": 2.5,
    "enemy_id": "kapicka_slizu",
    "count": 5,
    "spacing_s": 0.2,
    "cooldown_s": 1,
    "queue_cap": 5,
    "modifiers": []
   },
   {
    "id": "lucni_smecka",
    "name": "Luční smečka",
    "unlock_wave": 2,
    "cost_gold": 85,
    "eco_change": 4,
    "enemy_id": "lucni_slizak",
    "count": 5,
    "spacing_s": 0.25,
    "cooldown_s": 1.2,
    "queue_cap": 5,
    "modifiers": []
   },
   {
    "id": "lesni_roj",
    "name": "Lesní roj",
    "unlock_wave": 4,
    "cost_gold": 140,
    "eco_change": 6.5,
    "enemy_id": "lesni_slizak",
    "count": 6,
    "spacing_s": 0.2,
    "cooldown_s": 1.5,
    "queue_cap": 4,
    "modifiers": []
   },
   {
    "id": "bleskovy_vpad",
    "name": "Bleskový vpád",
    "unlock_wave": 6,
    "cost_gold": 210,
    "eco_change": 8.5,
    "enemy_id": "bleskovy_sliz",
    "count": 6,
    "spacing_s": 0.15,
    "cooldown_s": 2,
    "queue_cap": 3,
    "modifiers": []
   },
   {
    "id": "dorustajici_vlna",
    "name": "Dorůstající vlna",
    "unlock_wave": 8,
    "cost_gold": 280,
    "eco_change": 10.5,
    "enemy_id": "lesni_slizak",
    "count": 5,
    "spacing_s": 0.25,
    "cooldown_s": 2.5,
    "queue_cap": 3,
    "modifiers": [
     "dorustajici"
    ]
   },
   {
    "id": "plizivi_duchslizove",
    "name": "Plíživí duchslizové",
    "unlock_wave": 10,
    "cost_gold": 360,
    "eco_change": 12,
    "enemy_id": "duhovy_sliz",
    "count": 5,
    "spacing_s": 0.3,
    "cooldown_s": 3,
    "queue_cap": 3,
    "modifiers": [
     "duchsliz"
    ]
   },
   {
    "id": "zelezny_oddil",
    "name": "Železný oddíl",
    "unlock_wave": 12,
    "cost_gold": 450,
    "eco_change": 15,
    "enemy_id": "prilbosliz",
    "count": 4,
    "spacing_s": 0.4,
    "cooldown_s": 3.5,
    "queue_cap": 3,
    "modifiers": []
   },
   {
    "id": "runova_lavina",
    "name": "Runová lavina",
    "unlock_wave": 14,
    "cost_gold": 900,
    "eco_change": -10,
    "enemy_id": "runovy_sliz",
    "count": 15,
    "spacing_s": 0.1,
    "cooldown_s": 8,
    "queue_cap": 1,
    "modifiers": []
   },
   {
    "id": "vpad_slizoveho_obra",
    "name": "Vpád Slizového obra",
    "unlock_wave": 17,
    "cost_gold": 1400,
    "eco_change": -25,
    "enemy_id": "slizovy_obr",
    "count": 1,
    "escort": {
     "enemy_id": "prilbosliz",
     "count": 4
    },
    "spacing_s": 0.5,
    "cooldown_s": 12,
    "queue_cap": 1,
    "modifiers": []
   },
   {
    "id": "hnev_prastareho_krale",
    "name": "Hněv Prastarého krále",
    "unlock_wave": 22,
    "cost_gold": 3500,
    "eco_change": -80,
    "enemy_id": "prastary_kral_slizu",
    "count": 1,
    "spacing_s": 1,
    "cooldown_s": 20,
    "queue_cap": 1,
    "modifiers": [
     "kamenny"
    ]
   }
  ],
  "sabotages": [
   {
    "id": "zkamenet_slizaky",
    "name": "Zkamenět slizáky",
    "effect": "Příští poslaná skupina slizáků na soupeře získá vlastnost Kamenný sliz (2× životy).",
    "cost_gold": 150,
    "cost_gold_per_wave": 15,
    "cooldown_s": 30
   },
   {
    "id": "kletba_zapomneni",
    "name": "Kletba zapomnění",
    "effect": "Uvrhne kletbu na soupeřovu nejsilnější věž (útočí o 50 % pomaleji po dobu 10 s, nebo dokud soupeř správně nerozluští 1 svitek).",
    "cost_gold": 250,
    "cost_gold_per_wave": 25,
    "cooldown_s": 30
   }
  ]
 },
 "coop": {
  "shared_lives": 150,
  "transfer_tax_pct": 0,
  "scaling_by_player_count": {
   "2_players": {
    "starting_gold_per_player": 450,
    "enemy_count_multiplier": 1.25,
    "boss_hp_multiplier": 1.4,
    "pop_and_wave_reward_split_per_player": 0.5
   },
   "3_players": {
    "starting_gold_per_player": 375,
    "enemy_count_multiplier": 1.5,
    "boss_hp_multiplier": 1.8,
    "pop_and_wave_reward_split_per_player": 0.333
   },
   "4_players": {
    "starting_gold_per_player": 325,
    "enemy_count_multiplier": 1.75,
    "boss_hp_multiplier": 2.2,
    "pop_and_wave_reward_split_per_player": 0.25
   }
  },
  "wave_quiz_bonus_every_n_waves": 5,
  "wave_quiz_bonus_gold": 150
 }
};
