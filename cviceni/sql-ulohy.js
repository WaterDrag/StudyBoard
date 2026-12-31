// ═══ sql-ulohy.js — příkazy, zadání a řešení pro cviceni/sql.html
// Databáze je hudební festival z materiálů od učitele, vzory jsou na jiných tabulkách (film, škola), ať se nedají opsat.
//   ex    vzor po řádcích [kód, co to dělá]      fill  příkaz s mezerami [[takhle]]
//   v     zadání zpaměti { q, ref, … }, při každém pokusu se bere jiné
//   base  v jaké databázi se pracuje             order / names / need / probe  co navíc se kontroluje
(function (root) {
'use strict';
const DB0 = 'CREATE DATABASE HudebniFestival;\nGO\nUSE HudebniFestival;\n';
const T = {
  Zanr: `CREATE TABLE Zanr (
  IdZanru INT IDENTITY(1,1) PRIMARY KEY,
  Nazev NVARCHAR(50) NOT NULL
);`,
  Interpret: `CREATE TABLE Interpret (
  IdInterpreta INT IDENTITY(1,1) PRIMARY KEY,
  Nazev NVARCHAR(80) NOT NULL,
  RokZalozeni INT NOT NULL,
  IdZanru INT NOT NULL,
  FOREIGN KEY (IdZanru) REFERENCES Zanr(IdZanru)
);`,
  Clen: `CREATE TABLE Clen (
  IdClena INT IDENTITY(1,1) PRIMARY KEY,
  Jmeno NVARCHAR(60) NOT NULL,
  Prijmeni NVARCHAR(60) NOT NULL,
  NastrojFunkce NVARCHAR(60) NOT NULL,
  IdInterpreta INT NOT NULL,
  FOREIGN KEY (IdInterpreta) REFERENCES Interpret(IdInterpreta)
);`,
  Podium: `CREATE TABLE Podium (
  IdPodia INT IDENTITY(1,1) PRIMARY KEY,
  Nazev NVARCHAR(60) NOT NULL,
  Kapacita INT NOT NULL,
  Umisteni NVARCHAR(80) NOT NULL
);`,
  Vystoupeni: `CREATE TABLE Vystoupeni (
  IdVystoupeni INT IDENTITY(1,1) PRIMARY KEY,
  Datum DATE NOT NULL,
  CasZacatku TIME NOT NULL,
  DelkaMinut INT NOT NULL,
  IdInterpreta INT NOT NULL,
  IdPodia INT NOT NULL,
  FOREIGN KEY (IdInterpreta) REFERENCES Interpret(IdInterpreta),
  FOREIGN KEY (IdPodia) REFERENCES Podium(IdPodia)
);`,
  Navstevnik: `CREATE TABLE Navstevnik (
  IdNavstevnika INT IDENTITY(1,1) PRIMARY KEY,
  Jmeno NVARCHAR(60) NOT NULL,
  Prijmeni NVARCHAR(60) NOT NULL,
  Email NVARCHAR(100) NOT NULL
);`,
  Navsteva: `CREATE TABLE Navsteva (
  IdNavstevnika INT NOT NULL,
  IdVystoupeni INT NOT NULL,
  Hodnoceni INT NULL CHECK (Hodnoceni BETWEEN 1 AND 5),
  PRIMARY KEY (IdNavstevnika, IdVystoupeni),
  FOREIGN KEY (IdNavstevnika) REFERENCES Navstevnik(IdNavstevnika),
  FOREIGN KEY (IdVystoupeni) REFERENCES Vystoupeni(IdVystoupeni)
);`,
};
const DATA = `INSERT INTO Zanr (Nazev) VALUES ('Rock'), ('Pop'), ('Metal'), ('Jazz'), ('Elektronická hudba');
INSERT INTO Interpret (Nazev, RokZalozeni, IdZanru) VALUES ('Kamenný déšť', 1994, 1), ('Neonová řeka', 2018, 2), ('Železný vlk', 2006, 3), ('Modrá půlnoc', 1987, 4), ('Pulzar', 2019, 5), ('Ostrý úhel', 2016, 1);
INSERT INTO Clen (Jmeno, Prijmeni, NastrojFunkce, IdInterpreta) VALUES ('Jan', 'Novák', 'zpěv', 1), ('Petr', 'Malý', 'kytara', 1), ('Eva', 'Veselá', 'basa', 1), ('Karel', 'Dub', 'bicí', 1), ('Lucie', 'Horká', 'zpěv', 2), ('Adam', 'Říha', 'klávesy', 2), ('Marek', 'Vlk', 'zpěv', 3), ('Ota', 'Kovář', 'kytara', 3), ('Hana', 'Tichá', 'saxofon', 4), ('Ivo', 'Beran', 'kontrabas', 4), ('Tomáš', 'Ostrý', 'kytara', 6);
INSERT INTO Podium (Nazev, Kapacita, Umisteni) VALUES ('Hlavní scéna', 5000, 'Centrální areál'), ('Rock Stage', 2000, 'Severní část'), ('Klubová scéna', 500, 'Jižní část');
INSERT INTO Vystoupeni (Datum, CasZacatku, DelkaMinut, IdInterpreta, IdPodia) VALUES ('2027-06-18', '16:00', 60, 2, 1), ('2027-06-18', '18:00', 90, 1, 1), ('2027-06-18', '20:30', 120, 3, 1), ('2027-06-18', '17:00', 45, 6, 2), ('2027-06-18', '19:00', 60, 4, 3), ('2027-06-19', '15:00', 60, 5, 1), ('2027-06-19', '17:00', 75, 1, 2), ('2027-06-19', '19:00', 90, 3, 2), ('2027-06-19', '18:00', 50, 4, 3), ('2027-06-19', '20:00', 30, 5, 3);
INSERT INTO Navstevnik (Jmeno, Prijmeni, Email) VALUES ('Alena', 'Nová', 'alena@post.cz'), ('Boris', 'Kučera', 'boris@post.cz'), ('Cyril', 'Němec', 'cyril@mail.cz'), ('Dana', 'Malá', 'dana@post.cz'), ('Emil', 'Novotný', 'emil@mail.cz'), ('Filip', 'Kos', 'filip@post.cz'), ('Gita', 'Nováková', 'gita@mail.cz'), ('Hugo', 'Beneš', 'hugo@post.cz');
INSERT INTO Navsteva (IdNavstevnika, IdVystoupeni, Hodnoceni) VALUES (1, 2, 5), (1, 3, 4), (1, 7, NULL), (2, 2, 4), (2, 5, 3), (3, 2, 5), (3, 1, 2), (3, 8, 4), (4, 2, NULL), (4, 6, 5), (5, 3, 3), (5, 9, NULL), (6, 4, 4), (6, 8, 5), (7, 10, 1), (7, 2, 3);`;
// Druhá sada dat: stejná databáze s jinými hodnotami, ať neprojde dotaz, který sedí jen náhodou
const JINAK = `INSERT INTO Interpret (Nazev, RokZalozeni, IdZanru) VALUES ('Tichá pošta', 2015, 2), ('Bílá vrána', 2000, 1);
INSERT INTO Clen (Jmeno, Prijmeni, NastrojFunkce, IdInterpreta) VALUES ('Nina', 'Nováčková', 'bicí', 6), ('Olga', 'Nová', 'zpěv', 6), ('Pavel', 'Král', 'zpěv', 5);
UPDATE Podium SET Kapacita = 1000 WHERE IdPodia = 2;
INSERT INTO Podium (Nazev, Kapacita, Umisteni) VALUES ('Zahrada', 2000, 'Západní část');
INSERT INTO Vystoupeni (Datum, CasZacatku, DelkaMinut, IdInterpreta, IdPodia) VALUES ('2027-06-19', '21:00', 60, 6, 4), ('2027-06-18', '21:00', 40, 6, 4);
INSERT INTO Navstevnik (Jmeno, Prijmeni, Email) VALUES ('Nela', 'Bílá', 'nela@post.cz');
INSERT INTO Navsteva (IdNavstevnika, IdVystoupeni, Hodnoceni) VALUES (8, 11, 2), (8, 2, 1), (4, 3, 5), (4, 5, 3);
DELETE FROM Navsteva WHERE IdNavstevnika = 6;`;
const ALL = Object.values(T).join('\n');
const FULL = DB0 + ALL + '\n' + DATA;
const FILMY = `CREATE DATABASE Kino;\nGO\nUSE Kino;
CREATE TABLE Film (IdFilmu INT IDENTITY(1,1) PRIMARY KEY, Nazev NVARCHAR(100) NOT NULL);
CREATE TABLE Herec (IdHerce INT IDENTITY(1,1) PRIMARY KEY, Jmeno NVARCHAR(60) NOT NULL);`;
const KNIHY = `CREATE DATABASE Knihovna;\nGO\nUSE Knihovna;
CREATE TABLE Kniha (IdKnihy INT IDENTITY(1,1) PRIMARY KEY, Nazev NVARCHAR(100) NOT NULL);
CREATE TABLE Autor (IdAutora INT IDENTITY(1,1) PRIMARY KEY, Jmeno NVARCHAR(60) NOT NULL);`;

const PARTS = {
tabulky: { n: 'Tabulky', list: [
  { id: 'databaze', t: 'Vytvoření databáze', w: 'Nejdřív databázi vytvoříš, pak do ní přejdeš. Bez USE by tabulky skončily jinde.', base: '',
    ex: [['CREATE DATABASE Kino;', 'vytvoří databázi Kino'], ['GO', 'pošle to, co je nad ním, a teprve pak se pokračuje'], ['USE Kino;', 'přejde do databáze Kino']],
    fill: '[[CREATE DATABASE]] HudebniFestival;\n[[GO]]\n[[USE]] HudebniFestival;', fq: 'Vytvoř databázi HudebniFestival a přejdi do ní.',
    v: ['Skola', 'Knihovna', 'Eshop'].map(n => ({ q: `Vytvoř databázi <b>${n}</b> a přejdi do ní.`, ref: `CREATE DATABASE ${n};\nGO\nUSE ${n};` })) },
  { id: 'tabulka', t: 'Tabulka s primárním klíčem', w: 'Každá tabulka potřebuje sloupec, podle kterého se pozná každý řádek. To je primární klíč.', base: DB0,
    ex: [['CREATE TABLE Film (', 'začátek tabulky Film'], ['  IdFilmu INT IDENTITY(1,1) PRIMARY KEY,', 'celé číslo, čísluje se samo od 1 po 1, primární klíč'], ['  Nazev NVARCHAR(100) NOT NULL,', 'text do 100 znaků, povinný'], ['  Rok INT', 'celé číslo, smí zůstat prázdné; za posledním není čárka'], [');', 'konec tabulky']],
    fill: `CREATE [[TABLE]] Zanr (\n  IdZanru INT [[IDENTITY(1,1)]] [[PRIMARY KEY]],\n  Nazev [[NVARCHAR(50)]] [[NOT NULL]]\n);`, fq: 'Tabulka Zanr: IdZanru čísluje se samo a je to primární klíč, Nazev je povinný text do 50 znaků.',
    v: [{ q: 'Vytvoř tabulku <b>Podium</b>: IdPodia (primární klíč, čísluje se sám), Nazev text 60, Kapacita celé číslo, Umisteni text 80. Všechno je povinné.', ref: T.Podium },
      { q: 'Vytvoř tabulku <b>Navstevnik</b>: IdNavstevnika (primární klíč, čísluje se sám), Jmeno text 60, Prijmeni text 60, Email text 100. Všechno je povinné.', ref: T.Navstevnik },
      { q: 'Vytvoř tabulku <b>Produkt</b>: IdProduktu (primární klíč, čísluje se sám), Nazev text 80 povinný, Skladem celé číslo, které smí zůstat prázdné.', ref: 'CREATE TABLE Produkt (\n  IdProduktu INT IDENTITY(1,1) PRIMARY KEY,\n  Nazev NVARCHAR(80) NOT NULL,\n  Skladem INT\n);' }] },
  { id: 'cizi-klic', t: 'Cizí klíč (vztah 1 : N)', w: 'Cizí klíč je číslo řádku z jiné tabulky. Dává se tam, kde je „víc“: jeden film má víc promítání, takže klíč je u promítání.', base: DB0 + T.Zanr + T.Interpret + T.Podium,
    ex: [['CREATE TABLE Promitani (', ''], ['  IdPromitani INT IDENTITY(1,1) PRIMARY KEY,', 'vlastní primární klíč'], ['  Datum DATE NOT NULL,', 'datum, povinné'], ['  IdFilmu INT NOT NULL,', 'obyčejný sloupec, bude v něm číslo filmu'], ['  FOREIGN KEY (IdFilmu)', 'tenhle sloupec je cizí klíč…'], ['    REFERENCES Film(IdFilmu)', '…a ukazuje na IdFilmu v tabulce Film'], [');', '']],
    fill: `CREATE TABLE Interpret (\n  IdInterpreta INT IDENTITY(1,1) PRIMARY KEY,\n  Nazev NVARCHAR(80) NOT NULL,\n  RokZalozeni INT NOT NULL,\n  IdZanru INT NOT NULL,\n  [[FOREIGN KEY]] ([[IdZanru]]) [[REFERENCES]] Zanr([[IdZanru]])\n);`, fq: 'Každý interpret patří do jednoho žánru. Doplň cizí klíč na tabulku Zanr.', fbase: DB0 + T.Zanr,
    v: [{ q: 'Vytvoř tabulku <b>Clen</b>: IdClena (primární klíč, čísluje se sám), Jmeno, Prijmeni a NastrojFunkce (texty 60), IdInterpreta (cizí klíč na Interpret). Všechno je povinné.', ref: T.Clen },
      { q: 'Vytvoř tabulku <b>Vystoupeni</b>: IdVystoupeni (primární klíč, čísluje se sám), Datum datum, CasZacatku čas, DelkaMinut celé číslo, IdInterpreta a IdPodia (cizí klíče na Interpret a Podium). Všechno je povinné.', ref: T.Vystoupeni }] },
  { id: 'spojovaci', t: 'Spojovací tabulka (vztah M : N)', w: 'Student chodí do víc kroužků a kroužek má víc studentů. Mezi ně přijde třetí tabulka a její primární klíč tvoří oba cizí klíče dohromady.', base: DB0 + ALL.replace(T.Navsteva, ''),
    ex: [['CREATE TABLE StudentKrouzek (', ''], ['  IdStudenta INT NOT NULL,', 'kdo'], ['  IdKrouzku INT NOT NULL,', 'kam chodí'], ['  Znamka INT NULL CHECK (Znamka BETWEEN 1 AND 5),', 'nepovinná, ale jen od 1 do 5'], ['  PRIMARY KEY (IdStudenta, IdKrouzku),', 'složený klíč: stejná dvojice jen jednou'], ['  FOREIGN KEY (IdStudenta) REFERENCES Student(IdStudenta),', 'první cizí klíč'], ['  FOREIGN KEY (IdKrouzku) REFERENCES Krouzek(IdKrouzku)', 'druhý cizí klíč'], [');', '']],
    fill: `CREATE TABLE Navsteva (\n  IdNavstevnika INT NOT NULL,\n  IdVystoupeni INT NOT NULL,\n  Hodnoceni INT NULL [[CHECK]] (Hodnoceni [[BETWEEN]] 1 AND 5),\n  [[PRIMARY KEY]] ([[IdNavstevnika]], [[IdVystoupeni]]),\n  FOREIGN KEY (IdNavstevnika) [[REFERENCES]] Navstevnik(IdNavstevnika),\n  [[FOREIGN KEY]] (IdVystoupeni) REFERENCES Vystoupeni(IdVystoupeni)\n);`, fq: 'Návštěvník může jít na víc vystoupení. Hodnocení je nepovinné, od 1 do 5.',
    v: [{ q: 'Vytvoř spojovací tabulku <b>Navsteva</b>: IdNavstevnika a IdVystoupeni (povinné, složený primární klíč a zároveň cizí klíče), Hodnoceni celé číslo 1 až 5, nepovinné.', ref: T.Navsteva, probe: [['INSERT INTO Navstevnik (Jmeno, Prijmeni, Email) VALUES (\'A\', \'B\', \'c\'); INSERT INTO Zanr (Nazev) VALUES (\'x\'); INSERT INTO Interpret (Nazev, RokZalozeni, IdZanru) VALUES (\'x\', 2000, 1); INSERT INTO Podium (Nazev, Kapacita, Umisteni) VALUES (\'x\', 1, \'x\'); INSERT INTO Vystoupeni (Datum, CasZacatku, DelkaMinut, IdInterpreta, IdPodia) VALUES (\'2027-06-18\', \'18:00\', 30, 1, 1); INSERT INTO Navsteva VALUES (1, 1, ?)', [6, 0, 5, 1, 'NULL'], 'Hodnocení musí pustit jen čísla 1 až 5 nebo nic. Zkontroluj CHECK.']] },
      { q: 'Vytvoř spojovací tabulku <b>FilmHerec</b>: IdFilmu a IdHerce (povinné, složený primární klíč a zároveň cizí klíče), Poradi celé číslo 1 až 20, nepovinné.', base: FILMY, ref: 'CREATE TABLE FilmHerec (\n  IdFilmu INT NOT NULL,\n  IdHerce INT NOT NULL,\n  Poradi INT NULL CHECK (Poradi BETWEEN 1 AND 20),\n  PRIMARY KEY (IdFilmu, IdHerce),\n  FOREIGN KEY (IdFilmu) REFERENCES Film(IdFilmu),\n  FOREIGN KEY (IdHerce) REFERENCES Herec(IdHerce)\n);', probe: [["INSERT INTO Film (Nazev) VALUES ('x'); INSERT INTO Herec (Jmeno) VALUES ('x'); INSERT INTO FilmHerec VALUES (1, 1, ?)", [0, 21, 1, 20, 'NULL'], 'Pořadí musí pustit jen čísla 1 až 20 nebo nic. Zkontroluj CHECK.']] },
      { q: 'Vytvoř spojovací tabulku <b>KnihaAutor</b>: IdKnihy a IdAutora (povinné, složený primární klíč a zároveň cizí klíče na Kniha a Autor). Nic dalšího v ní není.', base: KNIHY, ref: 'CREATE TABLE KnihaAutor (\n  IdKnihy INT NOT NULL,\n  IdAutora INT NOT NULL,\n  PRIMARY KEY (IdKnihy, IdAutora),\n  FOREIGN KEY (IdKnihy) REFERENCES Kniha(IdKnihy),\n  FOREIGN KEY (IdAutora) REFERENCES Autor(IdAutora)\n);' }] },
  { id: 'zmena', t: 'Změna tabulky', w: 'Hotová tabulka se upravuje, data v ní zůstanou. Všechno začíná ALTER TABLE.', base: FULL,
    ex: [['ALTER TABLE Film ADD Zeme NVARCHAR(50);', 'přidá sloupec (slovo COLUMN se tu nepíše)'], ['ALTER TABLE Film ALTER COLUMN Nazev NVARCHAR(200) NOT NULL;', 'změní typ sloupce; NOT NULL napiš znovu, jinak zmizí'], ['ALTER TABLE Film DROP COLUMN Rok;', 'smaže sloupec i s daty']],
    fill: '[[ALTER TABLE]] Interpret [[ADD]] ZemePuvodu NVARCHAR(50);\nALTER TABLE Navstevnik [[ALTER COLUMN]] Email NVARCHAR(150) NOT NULL;\nALTER TABLE Podium [[DROP COLUMN]] Umisteni;', fq: 'Přidej interpretům zemi původu, prodluž e-mail na 150 znaků a zruš umístění pódia.',
    v: [{ q: 'Do tabulky Interpret přidej <b>ZemePuvodu</b>, text do 50 znaků, nepovinný.', ref: 'ALTER TABLE Interpret ADD ZemePuvodu NVARCHAR(50);' },
      { q: 'V tabulce Navstevnik změň <b>Email</b> na text do 150 znaků (zůstane povinný) a přidej <b>Telefon</b>, text do 20 znaků, nepovinný.', ref: 'ALTER TABLE Navstevnik ALTER COLUMN Email NVARCHAR(150) NOT NULL;\nALTER TABLE Navstevnik ADD Telefon NVARCHAR(20);' },
      { q: 'Z tabulky Podium smaž sloupec <b>Umisteni</b> a do tabulky Zanr přidej <b>Popis</b>, text do 200 znaků, nepovinný.', ref: 'ALTER TABLE Podium DROP COLUMN Umisteni;\nALTER TABLE Zanr ADD Popis NVARCHAR(200);' }] },
  { id: 'smazani', t: 'Smazání tabulky', w: 'Tabulku, na kterou ukazuje cizí klíč, smazat nejde. Nejdřív musí pryč ta, která na ni ukazuje.', base: FULL,
    ex: [['DROP TABLE FilmHerec;', 'ukazuje na Film, takže jde první'], ['DROP TABLE Film;', 'na Film už nic neukazuje, teď to jde']],
    fill: '[[DROP TABLE]] Navsteva;\nDROP TABLE [[Vystoupeni]];', fq: 'Smaž Navsteva a Vystoupeni. Navsteva ukazuje na Vystoupeni.',
    v: [{ q: 'Smaž tabulky <b>Navstevnik</b> a <b>Navsteva</b>. Pozor na pořadí.', ref: 'DROP TABLE Navsteva;\nDROP TABLE Navstevnik;' }, { q: 'Smaž tabulky <b>Podium</b>, <b>Vystoupeni</b> a <b>Navsteva</b>. Pozor na pořadí.', ref: 'DROP TABLE Navsteva;\nDROP TABLE Vystoupeni;\nDROP TABLE Podium;' }] },
] },
data: { n: 'Data', list: [
  { id: 'insert', t: 'Vložení dat', w: 'Text a datum patří do apostrofů, čísla ne. Sloupec s IDENTITY se vynechá, číslo dostane sám.', base: FULL,
    ex: [['INSERT INTO Film (Nazev, Rok)', 'do které tabulky a do kterých sloupců'], ["VALUES ('Duna', 2021),", 'hodnoty ve stejném pořadí jako sloupce'], ["       ('Vetřelec', NULL);", 'další řádek přes čárku; NULL = nevyplněno']],
    fill: "[[INSERT INTO]] Zanr (Nazev)\n[[VALUES]] ([['Folk']]), ('Punk');", fq: 'Vlož dva žánry: Folk a Punk.',
    v: [{ q: 'Vlož pódium <b>Lesní scéna</b> s kapacitou <b>800</b> a umístěním <b>Západní část</b>.', ref: "INSERT INTO Podium (Nazev, Kapacita, Umisteni)\nVALUES ('Lesní scéna', 800, 'Západní část');" },
      { q: 'Vlož najednou dva návštěvníky v tomhle pořadí: <b>Iva Malá</b>, iva@post.cz, a <b>Jiří Dub</b>, jiri@post.cz.', ref: "INSERT INTO Navstevnik (Jmeno, Prijmeni, Email)\nVALUES ('Iva', 'Malá', 'iva@post.cz'),\n       ('Jiří', 'Dub', 'jiri@post.cz');" },
      { q: 'Návštěvník číslo <b>8</b> byl na vystoupení číslo <b>3</b>, ale nehodnotil ho. Vlož to do tabulky Navsteva.', ref: 'INSERT INTO Navsteva (IdNavstevnika, IdVystoupeni, Hodnoceni)\nVALUES (8, 3, NULL);' }] },
  { id: 'update', t: 'Úprava dat', w: 'Bez WHERE se přepíšou všechny řádky v tabulce. Proto nejdřív mysli na to, kterého řádku se změna týká.', base: FULL,
    ex: [['UPDATE Film', 've které tabulce'], ["SET Nazev = 'Duna 2', Rok = 2024", 'co se změní, víc sloupců přes čárku'], ['WHERE IdFilmu = 1;', 'jen u filmu číslo 1']],
    fill: "[[UPDATE]] Interpret\n[[SET]] Nazev = 'Tvrdý déšť'\n[[WHERE]] IdInterpreta = 1;", fq: 'Interpret číslo 1 se přejmenoval na Tvrdý déšť.',
    v: [{ q: 'Pódiu <b>Rock Stage</b> sniž kapacitu na <b>1800</b>.', ref: "UPDATE Podium\nSET Kapacita = 1800\nWHERE Nazev = 'Rock Stage';" },
      { q: 'Návštěvník číslo <b>3</b> má nový e-mail <b>cyril@novy.cz</b>.', ref: "UPDATE Navstevnik\nSET Email = 'cyril@novy.cz'\nWHERE IdNavstevnika = 3;" },
      { q: 'Návštěvník číslo <b>1</b> dodatečně ohodnotil vystoupení číslo <b>7</b> známkou <b>4</b>.', ref: 'UPDATE Navsteva\nSET Hodnoceni = 4\nWHERE IdNavstevnika = 1 AND IdVystoupeni = 7;', tip: 'Řádek určují dvě čísla, takže podmínky spoj pomocí AND.' }] },
  { id: 'delete', t: 'Smazání dat', w: 'DELETE maže řádky, tabulka zůstane. I tady platí: bez WHERE zmizí všechno.', base: FULL,
    ex: [['DELETE FROM Film', 'ze které tabulky'], ['WHERE Rok < 1950;', 'jen filmy starší než 1950']],
    fill: '[[DELETE FROM]] Navsteva\n[[WHERE]] Hodnoceni = 1;', fq: 'Smaž návštěvy s hodnocením 1.',
    v: [{ q: 'Smaž člena číslo <b>4</b>.', ref: 'DELETE FROM Clen\nWHERE IdClena = 4;' }, { q: 'Smaž návštěvy, které <b>nemají hodnocení</b>.', ref: 'DELETE FROM Navsteva\nWHERE Hodnoceni IS NULL;', tip: 'Prázdná hodnota se hledá pomocí IS NULL, ne = NULL.' }, { q: 'Smaž návštěvníka číslo <b>6</b>. Ukazují na něj jeho návštěvy, takže nejdřív smaž je.', ref: 'DELETE FROM Navsteva WHERE IdNavstevnika = 6;\nDELETE FROM Navstevnik WHERE IdNavstevnika = 6;' }] },
] },
dotazy: { n: 'Dotazy', list: [
  { id: 'select', t: 'Výpis dat', w: 'Řekneš, které sloupce chceš, odkud, za jaké podmínky a jak je seřadit. Pořadí částí je pevné.', base: FULL, order: true,
    ex: [['SELECT Nazev, Rok', 'které sloupce (* = všechny)'], ['FROM Film', 'z které tabulky'], ['WHERE Rok >= 2000', 'jen řádky, které to splňují'], ['ORDER BY Rok DESC;', 'seřadit od největšího; bez DESC od nejmenšího']],
    fill: '[[SELECT]] Nazev, Kapacita\n[[FROM]] Podium\n[[WHERE]] Kapacita >= 1000\n[[ORDER BY]] Kapacita [[DESC]];', fq: 'Názvy a kapacity pódií aspoň pro 1000 lidí, od největšího.',
    v: [{ q: 'Vypiš název a rok založení interpretů založených <b>po roce 2015</b>, od nejnovějšího.', ref: 'SELECT Nazev, RokZalozeni\nFROM Interpret\nWHERE RokZalozeni > 2015\nORDER BY RokZalozeni DESC;' },
      { q: 'Vypiš jméno a příjmení členů, kteří mají ve sloupci NastrojFunkce <b>kytara</b>, podle příjmení od A.', ref: "SELECT Jmeno, Prijmeni\nFROM Clen\nWHERE NastrojFunkce = 'kytara'\nORDER BY Prijmeni;" }] },
  { id: 'podminky', t: 'Podmínky', w: 'Za WHERE jde napsat víc než rovnítko.', base: FULL,
    ex: [["WHERE Nazev LIKE 'D%'", 'začíná na D; % je cokoliv'], ["WHERE Nazev LIKE '%hvězd%'", 'obsahuje hvězd'], ['WHERE Rok BETWEEN 1990 AND 1999', 'od 1990 do 1999 včetně'], ['WHERE IdFilmu IN (1, 4, 7)', 'je jedno z čísel'], ['WHERE Rok IS NULL', 'není vyplněno (IS NOT NULL = je)'], ['WHERE Rok > 2000 AND NOT IdFilmu = 3', 'spojování: AND, OR, NOT']],
    fill: "SELECT Jmeno, Prijmeni\nFROM Navstevnik\nWHERE Prijmeni [[LIKE]] [['N%']] [[AND]] Email LIKE '%@mail.cz';", fq: 'Návštěvníci s příjmením od N, kteří mají e-mail na mail.cz.',
    v: [{ q: 'Vypiš jméno, příjmení a e-mail návštěvníků, jejichž e-mail <b>končí na @post.cz</b>.', ref: "SELECT Jmeno, Prijmeni, Email\nFROM Navstevnik\nWHERE Email LIKE '%@post.cz';" },
      { q: 'Vypiš číslo návštěvníka a číslo vystoupení u návštěv <b>bez hodnocení</b>.', ref: 'SELECT IdNavstevnika, IdVystoupeni\nFROM Navsteva\nWHERE Hodnoceni IS NULL;' },
      { q: 'Vypiš číslo vystoupení a délku u vystoupení, která trvají <b>od 60 do 90 minut</b> a jsou <b>18. 6. 2027</b>.', ref: "SELECT IdVystoupeni, DelkaMinut\nFROM Vystoupeni\nWHERE DelkaMinut BETWEEN 60 AND 90\n  AND Datum = '2027-06-18';", tip: "Datum se píše jako text: '2027-06-18'." }] },
  { id: 'agregace', t: 'Počítání (agregační funkce)', w: 'Z mnoha řádků udělají jedno číslo. Prázdné hodnoty (NULL) přeskočí, jen COUNT(*) počítá všechny řádky.', base: FULL, names: true,
    ex: [['SELECT COUNT(*) AS PocetFilmu,', 'kolik je řádků; AS dá sloupci název'], ['       AVG(Delka) AS Prumer,', 'průměr'], ['       SUM(Delka) AS Celkem,', 'součet'], ['       MIN(Rok) AS Nejstarsi,', 'nejmenší hodnota'], ['       MAX(Rok) AS Nejnovejsi', 'největší hodnota'], ['FROM Film;', '']],
    fill: 'SELECT [[COUNT(*)]] [[AS]] Pocet, [[MAX]](Kapacita) AS Nejvetsi\nFROM Podium;', fq: 'Kolik je pódií a jakou kapacitu má největší. Sloupce pojmenuj Pocet a Nejvetsi.',
    v: [{ q: 'Zjisti <b>součet</b> délek všech vystoupení (sloupec pojmenuj Celkem) a <b>nejkratší</b> délku (Nejkratsi).', ref: 'SELECT SUM(DelkaMinut) AS Celkem, MIN(DelkaMinut) AS Nejkratsi\nFROM Vystoupeni;' },
      { q: 'Zjisti <b>počet</b> návštěv vystoupení číslo 2 (Pocet) a jejich <b>průměrné</b> hodnocení (Prumer).', ref: 'SELECT COUNT(*) AS Pocet, AVG(Hodnoceni) AS Prumer\nFROM Navsteva\nWHERE IdVystoupeni = 2;' }] },
  { id: 'group', t: 'Skupiny (GROUP BY)', w: 'Rozdělí řádky do skupin a počítá v každé zvlášť. Co je v SELECT a není v agregační funkci, musí být i v GROUP BY.', base: FULL,
    ex: [['SELECT IdZanru, COUNT(*) AS Pocet', 'žánr a kolik filmů v něm je'], ['FROM Film', ''], ['GROUP BY IdZanru;', 'jedna skupina = jeden žánr']],
    fill: 'SELECT [[IdPodia]], [[COUNT(*)]] AS Pocet\nFROM Vystoupeni\n[[GROUP BY]] IdPodia;', fq: 'Kolik vystoupení je na každém pódiu.',
    v: [{ q: 'Vypiš IdInterpreta a <b>počet členů</b> každého interpreta (tabulka Clen).', ref: 'SELECT IdInterpreta, COUNT(*) AS Pocet\nFROM Clen\nGROUP BY IdInterpreta;' },
      { q: 'Vypiš Datum a <b>celkovou délku</b> všech vystoupení v ten den.', ref: 'SELECT Datum, SUM(DelkaMinut) AS Celkem\nFROM Vystoupeni\nGROUP BY Datum;' }] },
  { id: 'having', t: 'Podmínka na skupinu (HAVING)', w: 'WHERE vybírá řádky, než se seskupí. HAVING vybírá až hotové skupiny, proto v něm smí být COUNT.', base: FULL,
    ex: [['SELECT IdZanru, COUNT(*) AS Pocet', ''], ['FROM Film', ''], ['WHERE Rok >= 2000', 'nejdřív jen filmy od roku 2000'], ['GROUP BY IdZanru', 'pak skupiny podle žánru'], ['HAVING COUNT(*) > 3;', 'a z nich jen ty, kde jsou víc než 3']],
    fill: 'SELECT IdInterpreta, COUNT(*) AS Pocet\nFROM Vystoupeni\nGROUP BY IdInterpreta\n[[HAVING]] [[COUNT(*)]] >= 2;', fq: 'Interpreti, kteří mají aspoň dvě vystoupení.',
    v: [{ q: 'Vypiš IdVystoupeni a počet návštěv u vystoupení, na kterých byli <b>aspoň dva</b> návštěvníci (tabulka Navsteva).', ref: 'SELECT IdVystoupeni, COUNT(*) AS Pocet\nFROM Navsteva\nGROUP BY IdVystoupeni\nHAVING COUNT(*) >= 2;' },
      { q: 'Vypiš IdPodia a celkovou délku vystoupení na pódiích, kde se hraje dohromady <b>víc než 200 minut</b>.', ref: 'SELECT IdPodia, SUM(DelkaMinut) AS Celkem\nFROM Vystoupeni\nGROUP BY IdPodia\nHAVING SUM(DelkaMinut) > 200;' }] },
  { id: 'poddotaz', t: 'Dotaz v dotazu (subselect)', w: 'Vnitřní dotaz v závorce se spočítá první a vnější použije jeho výsledek.', base: FULL,
    ex: [['SELECT Nazev', 'vypiš filmy…'], ['FROM Film', ''], ['WHERE Delka > (SELECT AVG(Delka) FROM Film);', '…delší než průměr; vnitřní dotaz vrátí jedno číslo'], ['', ''], ['SELECT Jmeno FROM Herec', 'vypiš herce…'], ['WHERE IdHerce IN (SELECT IdHerce FROM FilmHerec);', '…kteří v něčem hrají; víc hodnot = IN, opak = NOT IN']],
    fill: 'SELECT Nazev\nFROM Podium\nWHERE Kapacita > ([[SELECT]] [[AVG]](Kapacita) [[FROM]] Podium);', fq: 'Pódia s kapacitou nad průměrem.',
    v: [{ q: 'Vypiš IdVystoupeni a DelkaMinut u vystoupení, která jsou <b>delší než průměr</b> všech vystoupení.', ref: 'SELECT IdVystoupeni, DelkaMinut\nFROM Vystoupeni\nWHERE DelkaMinut > (SELECT AVG(DelkaMinut) FROM Vystoupeni);' },
      { q: 'Vypiš jméno a příjmení návštěvníků, kteří <b>nebyli na žádném</b> vystoupení (nejsou v tabulce Navsteva).', ref: 'SELECT Jmeno, Prijmeni\nFROM Navstevnik\nWHERE IdNavstevnika NOT IN (SELECT IdNavstevnika FROM Navsteva);' },
      { q: 'Vypiš název <b>nejstaršího</b> interpreta (má nejmenší RokZalozeni). Použij poddotaz s MIN.', ref: 'SELECT Nazev\nFROM Interpret\nWHERE RokZalozeni = (SELECT MIN(RokZalozeni) FROM Interpret);' }] },
] },
spojeni: { n: 'Spojení', list: [
  { id: 'inner', t: 'INNER JOIN', w: 'Spojí řádky, které k sobě patří. Za ON vždycky napiš cizí klíč = primární klíč.', base: FULL,
    ex: [['SELECT f.Nazev, z.Nazev AS Zanr', 'f. a z. říká, ze které tabulky sloupec je'], ['FROM Film f', 'f je zkratka tabulky Film'], ['INNER JOIN Zanr z', 'připoj tabulku Zanr'], ['  ON f.IdZanru = z.IdZanru;', 'cizí klíč filmu = primární klíč žánru']],
    fill: 'SELECT i.Nazev, z.Nazev\nFROM Interpret i\n[[INNER JOIN]] Zanr z\n  [[ON]] i.[[IdZanru]] = z.[[IdZanru]];', fq: 'Interpreti a názvy jejich žánrů.',
    v: [{ q: 'Vypiš <b>jméno a příjmení člena</b> a <b>název interpreta</b>, ke kterému patří.', ref: 'SELECT c.Jmeno, c.Prijmeni, i.Nazev\nFROM Clen c\nINNER JOIN Interpret i\n  ON c.IdInterpreta = i.IdInterpreta;' },
      { q: 'Vypiš <b>datum</b>, <b>čas začátku</b> a <b>název pódia</b> u každého vystoupení.', ref: 'SELECT v.Datum, v.CasZacatku, p.Nazev\nFROM Vystoupeni v\nINNER JOIN Podium p\n  ON v.IdPodia = p.IdPodia;' }] },
  { id: 'left', t: 'LEFT JOIN a RIGHT JOIN', w: 'INNER JOIN vynechá řádky, které nic do páru nemají. LEFT JOIN nechá všechny z levé tabulky a chybějící doplní NULL. RIGHT JOIN dělá totéž pro pravou.', base: FULL,
    ex: [['SELECT f.Nazev, p.Datum', ''], ['FROM Film f', 'levá tabulka: zůstanou všechny filmy'], ['LEFT JOIN Promitani p', 'pravá tabulka: co chybí, bude NULL'], ['  ON f.IdFilmu = p.IdFilmu', ''], ['WHERE p.IdPromitani IS NULL;', 'jen filmy, které se nikdy nepromítaly']],
    fill: 'SELECT i.Nazev, c.Prijmeni\nFROM Interpret i\n[[LEFT JOIN]] Clen c\n  [[ON]] i.IdInterpreta = c.IdInterpreta;', fq: 'Všichni interpreti a jejich členové, i interpret bez členů.',
    v: [{ q: 'Vypiš názvy interpretů, kteří <b>nemají žádného člena</b>. Použij LEFT JOIN.', need: [[/\b(LEFT|RIGHT)\s+(OUTER\s+)?JOIN\b/i, 'Výsledek je správně, ale zkus to pomocí LEFT JOIN.']], ref: 'SELECT i.Nazev\nFROM Interpret i\nLEFT JOIN Clen c\n  ON i.IdInterpreta = c.IdInterpreta\nWHERE c.IdClena IS NULL;' },
      { q: 'Vypiš příjmení <b>všech</b> návštěvníků a číslo vystoupení, na kterém byli. Kdo nikde nebyl, bude mít NULL.', ref: 'SELECT n.Prijmeni, a.IdVystoupeni\nFROM Navstevnik n\nLEFT JOIN Navsteva a\n  ON n.IdNavstevnika = a.IdNavstevnika;' },
      { q: 'Vypiš IdVystoupeni a příjmení návštěvníka, a to i u návštěvníků, kteří nikde nebyli. Začni <b>FROM Navsteva</b> a použij <b>RIGHT JOIN</b>.', need: [[/\bRIGHT\s+(OUTER\s+)?JOIN\b/i, 'Výsledek je správně, ale zadání chce RIGHT JOIN.']], ref: 'SELECT a.IdVystoupeni, n.Prijmeni\nFROM Navsteva a\nRIGHT JOIN Navstevnik n\n  ON a.IdNavstevnika = n.IdNavstevnika;' }] },
  { id: 'mn', t: 'Spojení přes spojovací tabulku', w: 'U vztahu M : N jdou dva JOINy za sebou: z první tabulky do spojovací a z ní do druhé.', base: FULL,
    ex: [['SELECT f.Nazev, h.Jmeno', ''], ['FROM Film f', 'začni u filmu'], ['INNER JOIN FilmHerec fh ON f.IdFilmu = fh.IdFilmu', 'z filmu do spojovací tabulky'], ['INNER JOIN Herec h ON fh.IdHerce = h.IdHerce;', 'a z ní k herci']],
    fill: 'SELECT n.Prijmeni, v.Datum\nFROM Navstevnik n\nINNER JOIN [[Navsteva]] a ON n.IdNavstevnika = a.[[IdNavstevnika]]\n[[INNER JOIN]] Vystoupeni v ON a.[[IdVystoupeni]] = v.IdVystoupeni;', fq: 'Kdo byl na vystoupení a kdy to bylo.',
    v: [{ q: 'Vypiš <b>příjmení návštěvníka</b>, <b>datum vystoupení</b> a jeho <b>hodnocení</b>.', ref: 'SELECT n.Prijmeni, v.Datum, a.Hodnoceni\nFROM Navstevnik n\nINNER JOIN Navsteva a ON n.IdNavstevnika = a.IdNavstevnika\nINNER JOIN Vystoupeni v ON a.IdVystoupeni = v.IdVystoupeni;' },
      { q: 'Vypiš program: <b>datum</b>, <b>název interpreta</b> a <b>název pódia</b>. Vystoupeni je uprostřed a ukazuje na obě tabulky.', ref: 'SELECT v.Datum, i.Nazev, p.Nazev\nFROM Vystoupeni v\nINNER JOIN Interpret i ON v.IdInterpreta = i.IdInterpreta\nINNER JOIN Podium p ON v.IdPodia = p.IdPodia;' }] },
  { id: 'join-group', t: 'JOIN a skupiny dohromady', w: 'Nejdřív tabulky spojíš, pak výsledek seskupíš. Tohle bývá nejtěžší dotaz, skládá se ale jen z toho, co už znáš.', base: FULL, order: true,
    ex: [['SELECT z.Nazev, COUNT(*) AS Pocet', 'žánr a počet filmů'], ['FROM Zanr z', ''], ['INNER JOIN Film f ON z.IdZanru = f.IdZanru', 'spojit'], ['GROUP BY z.Nazev', 'seskupit podle toho, co vypisuju'], ['ORDER BY Pocet DESC;', 'seřadit podle počtu']],
    fill: 'SELECT p.Nazev, COUNT(*) AS Pocet\nFROM Podium p\n[[INNER JOIN]] Vystoupeni v [[ON]] p.IdPodia = v.IdPodia\n[[GROUP BY]] p.[[Nazev]]\n[[ORDER BY]] p.Nazev;', fq: 'Kolik vystoupení je na kterém pódiu, podle názvu pódia.',
    v: [{ q: 'Vypiš <b>název žánru</b> a <b>počet interpretů</b> v něm, podle názvu žánru od A.', ref: 'SELECT z.Nazev, COUNT(*) AS Pocet\nFROM Zanr z\nINNER JOIN Interpret i ON z.IdZanru = i.IdZanru\nGROUP BY z.Nazev\nORDER BY z.Nazev;' },
      { q: 'Vypiš <b>název interpreta</b> a <b>celkovou délku</b> jeho vystoupení, podle názvu interpreta od A.', ref: 'SELECT i.Nazev, SUM(v.DelkaMinut) AS Celkem\nFROM Interpret i\nINNER JOIN Vystoupeni v ON i.IdInterpreta = v.IdInterpreta\nGROUP BY i.Nazev\nORDER BY i.Nazev;' }] },
] },
pokrocile: { n: 'Pohledy a procedury', list: [
  { id: 'pohled', t: 'Pohled (VIEW)', w: 'Pohled je uložený dotaz. Pak se z něj čte jako z tabulky. Před ním i za ním musí být GO a uvnitř nesmí být ORDER BY.', base: FULL,
    ex: [['CREATE VIEW FilmyZanry AS', 'vytvoř pohled z tohohle dotazu'], ['SELECT f.Nazev, z.Nazev AS Zanr', 'dva sloupce Nazev by se pletly, proto AS'], ['FROM Film f', ''], ['INNER JOIN Zanr z ON f.IdZanru = z.IdZanru;', ''], ['GO', 'konec pohledu'], ["SELECT * FROM FilmyZanry WHERE Zanr = 'Sci-fi';", 'čtu z něj jako z tabulky']],
    fill: 'CREATE [[VIEW]] VelkaPodia [[AS]]\nSELECT Nazev, Kapacita\nFROM Podium\nWHERE Kapacita >= 1000;\n[[GO]]\nSELECT * [[FROM]] [[VelkaPodia]];', fq: 'Pohled na pódia aspoň pro 1000 lidí a výpis z něj.',
    v: [{ q: 'Vytvoř pohled <b>NoviInterpreti</b> s názvem a rokem založení interpretů založených <b>po roce 2010</b>. Pak z něj všechno vypiš.', ref: 'CREATE VIEW NoviInterpreti AS\nSELECT Nazev, RokZalozeni\nFROM Interpret\nWHERE RokZalozeni > 2010;\nGO\nSELECT * FROM NoviInterpreti;' },
      { q: 'Vytvoř pohled <b>ClenoveKapel</b> se sloupci Prijmeni a Kapela (název interpreta). Pak z něj vypiš všechno, kde Kapela je <b>Kamenný déšť</b>.', names: true, ref: "CREATE VIEW ClenoveKapel AS\nSELECT c.Prijmeni, i.Nazev AS Kapela\nFROM Clen c\nINNER JOIN Interpret i ON c.IdInterpreta = i.IdInterpreta;\nGO\nSELECT * FROM ClenoveKapel WHERE Kapela = 'Kamenný déšť';" }] },
  { id: 'transakce', t: 'Transakce', w: 'Víc příkazů, které platí jen dohromady. COMMIT je potvrdí, ROLLBACK všechno vrátí, jako by se nic nestalo.', base: FULL, need: [[/\bBEGIN\s+TRAN(SACTION)?\b/i, 'Chybí BEGIN TRANSACTION.']],
    ex: [['BEGIN TRANSACTION;', 'začátek, od teď jde všechno vrátit'], ['UPDATE Ucet SET Zustatek = Zustatek - 500 WHERE IdUctu = 1;', 'z jednoho účtu ubrat'], ['UPDATE Ucet SET Zustatek = Zustatek + 500 WHERE IdUctu = 2;', 'na druhý přidat'], ['COMMIT;', 'potvrdit; kdyby bylo něco špatně, napíšu ROLLBACK;']],
    fill: '[[BEGIN TRANSACTION]];\nUPDATE Podium SET Kapacita = Kapacita - 100 WHERE IdPodia = 1;\nUPDATE Podium SET Kapacita = Kapacita + 100 WHERE IdPodia = 3;\n[[COMMIT]];', fq: 'Přesuň 100 míst z pódia 1 na pódium 3 a potvrď to.',
    v: [{ q: 'V transakci smaž <b>návštěvy</b> návštěvníka číslo <b>5</b> a pak i jeho samotného z tabulky Navstevnik. Změny <b>potvrď</b>.', ref: 'BEGIN TRANSACTION;\nDELETE FROM Navsteva WHERE IdNavstevnika = 5;\nDELETE FROM Navstevnik WHERE IdNavstevnika = 5;\nCOMMIT;' },
      { q: 'V transakci smaž <b>všechny</b> řádky z tabulky Navsteva, změny <b>vrať zpět</b> a nakonec vypiš počet řádků v Navsteva.', need: [[/\bROLLBACK\b/i, 'Chybí ROLLBACK, který změny vrátí.'], [/\bDELETE\b/i, 'Chybí DELETE, který má transakce vrátit.']], ref: 'BEGIN TRANSACTION;\nDELETE FROM Navsteva;\nROLLBACK;\nSELECT COUNT(*) FROM Navsteva;' }] },
  { id: 'procedura', t: 'Procedura s parametrem', w: 'Uložený příkaz, kterému při spuštění něco předáš. Parametr začíná zavináčem.', base: FULL,
    ex: [['CREATE PROCEDURE FilmyPodleRoku', 'název procedury'], ['  @Rok INT', 'parametr a jeho typ'], ['AS', ''], ['BEGIN', 'začátek těla'], ['  SELECT Nazev FROM Film WHERE Rok = @Rok;', 'parametr se použije jako hodnota'], ['END;', 'konec těla'], ['GO', 'konec procedury'], ['EXEC FilmyPodleRoku @Rok = 2021;', 'spuštění']],
    fill: 'CREATE [[PROCEDURE]] ClenoveInterpreta\n  [[@Id]] INT\n[[AS]]\nBEGIN\n  SELECT Jmeno, Prijmeni FROM Clen WHERE IdInterpreta = @Id;\nEND;\n[[GO]]\n[[EXEC]] ClenoveInterpreta @Id = 1;', fq: 'Procedura, která vypíše členy zadaného interpreta. Spusť ji pro interpreta 1.',
    v: [{ q: 'Vytvoř proceduru <b>ProgramPodia</b> s parametrem <b>@IdPodia</b> (celé číslo), která vypíše Datum a CasZacatku vystoupení na tom pódiu. Spusť ji pro pódium <b>2</b>.', ref: 'CREATE PROCEDURE ProgramPodia\n  @IdPodia INT\nAS\nBEGIN\n  SELECT Datum, CasZacatku FROM Vystoupeni WHERE IdPodia = @IdPodia;\nEND;\nGO\nEXEC ProgramPodia @IdPodia = 2;', probe: [['EXEC ProgramPodia @IdPodia = ?', [1, 3], 'Pro jiné pódium procedura nevrací správná data. Je v ní použitý parametr?']] },
      { q: 'Vytvoř proceduru <b>PridejZanr</b> s parametrem <b>@Nazev</b> (text 50), která vloží nový žánr. Spusť ji pro žánr <b>Folk</b>.', ref: "CREATE PROCEDURE PridejZanr\n  @Nazev NVARCHAR(50)\nAS\nBEGIN\n  INSERT INTO Zanr (Nazev) VALUES (@Nazev);\nEND;\nGO\nEXEC PridejZanr @Nazev = 'Folk';", probe: [["EXEC PridejZanr @Nazev = '?'; SELECT Nazev FROM Zanr", ['Punk'], 'Pro jiný žánr procedura nevloží správný název. Je v ní použitý parametr?']] }] },
  { id: 'output', t: 'Procedura, která něco vrátí', w: 'Parametr s OUTPUT jde ven. Při spuštění musíš mít připravenou proměnnou (DECLARE) a OUTPUT napsat i u EXEC.', base: FULL,
    ex: [['CREATE PROCEDURE PocetFilmu', ''], ['  @Rok INT,', 'jde dovnitř'], ['  @Pocet INT OUTPUT', 'jde ven'], ['AS', ''], ['BEGIN', ''], ['  SELECT @Pocet = COUNT(*) FROM Film WHERE Rok = @Rok;', 'výsledek se uloží do @Pocet'], ['END;', ''], ['GO', ''], ['DECLARE @Vysledek INT;', 'připravím si proměnnou'], ['EXEC PocetFilmu @Rok = 2021, @Pocet = @Vysledek OUTPUT;', 'spustím a výsledek chci do ní'], ['SELECT @Vysledek;', 'a vypíšu ji']],
    fill: 'CREATE PROCEDURE PocetClenu\n  @Id INT,\n  @Pocet INT [[OUTPUT]]\nAS\nBEGIN\n  SELECT [[@Pocet]] = COUNT(*) FROM Clen WHERE IdInterpreta = @Id;\nEND;\nGO\n[[DECLARE]] @Vysledek INT;\nEXEC PocetClenu @Id = 1, @Pocet = @Vysledek [[OUTPUT]];\nSELECT [[@Vysledek]];', fq: 'Procedura vrátí počet členů zadaného interpreta.',
    v: [{ q: 'Vytvoř proceduru <b>PocetNavstev</b>: dovnitř <b>@IdVystoupeni</b> (celé číslo), ven <b>@Pocet</b> (celé číslo) s počtem návštěv toho vystoupení. Spusť ji pro vystoupení <b>2</b> a výsledek vypiš.', ref: 'CREATE PROCEDURE PocetNavstev\n  @IdVystoupeni INT,\n  @Pocet INT OUTPUT\nAS\nBEGIN\n  SELECT @Pocet = COUNT(*) FROM Navsteva WHERE IdVystoupeni = @IdVystoupeni;\nEND;\nGO\nDECLARE @Vysledek INT;\nEXEC PocetNavstev @IdVystoupeni = 2, @Pocet = @Vysledek OUTPUT;\nSELECT @Vysledek;', probe: [['DECLARE @x INT; EXEC PocetNavstev @IdVystoupeni = ?, @Pocet = @x OUTPUT; SELECT @x', [3, 8], 'Pro jiné vystoupení vrací procedura špatný počet. Je v ní použitý parametr?']] },
      { q: 'Vytvoř proceduru <b>DelkaNaPodiu</b>: dovnitř <b>@IdPodia</b> (celé číslo), ven <b>@Celkem</b> (celé číslo) se součtem délek vystoupení na tom pódiu. Spusť ji pro pódium <b>1</b> a výsledek vypiš.', ref: 'CREATE PROCEDURE DelkaNaPodiu\n  @IdPodia INT,\n  @Celkem INT OUTPUT\nAS\nBEGIN\n  SELECT @Celkem = SUM(DelkaMinut) FROM Vystoupeni WHERE IdPodia = @IdPodia;\nEND;\nGO\nDECLARE @Vysledek INT;\nEXEC DelkaNaPodiu @IdPodia = 1, @Celkem = @Vysledek OUTPUT;\nSELECT @Vysledek;', probe: [['DECLARE @x INT; EXEC DelkaNaPodiu @IdPodia = ?, @Celkem = @x OUTPUT; SELECT @x', [2, 3], 'Pro jiné pódium vrací procedura špatný součet. Je v ní použitý parametr?']] }] },
] },
};

// ── Normalizace: jedna otázka na obrazovku; z každé skupiny se vybere jedna ──
// tab = [názvy sloupců, řádky], o = možnosti (první je správná), y = proč, n = nápověda po chybě
const NORM = [
  ['Která forma je porušená?', [
    { q: 'Podívej se na sloupec Clenove. Kterou normální formu tabulka porušuje?', tab: [['IdInterpreta', 'Nazev', 'Clenove'], [[1, 'Kamenný déšť', 'Jan Novák, Petr Malý, Eva Veselá'], [2, 'Neonová řeka', 'Lucie Horká, Adam Říha']]], o: ['1. normální formu', '2. normální formu', '3. normální formu'], y: '1NF říká: v jednom políčku jen jedna hodnota. Tady je v něm seznam lidí.', n: 'Kolik hodnot je v jednom políčku?' },
    { q: 'Podívej se na sloupec Telefony. Kterou normální formu tabulka porušuje?', tab: [['IdZakaznika', 'Jmeno', 'Telefony'], [[1, 'Alena Nová', '777 111 222, 602 333 444'], [2, 'Boris Kučera', '608 555 666']]], o: ['1. normální formu', '2. normální formu', '3. normální formu'], y: '1NF říká: v jednom políčku jen jedna hodnota. Tady jsou v něm dva telefony.', n: 'Kolik hodnot je v jednom políčku?' }]],
  ['Jak opravit 1. normální formu', [
    { q: 'Interpret má v jednom políčku seznam členů. Co s tím?', o: ['Udělat tabulku Clen, každý člen na vlastním řádku', 'Přidat sloupce Clen1, Clen2, Clen3', 'Oddělovat členy středníkem místo čárky'], y: 'Každý člen dostane svůj řádek a cizí klíč IdInterpreta řekne, kam patří. Sloupce Clen1 až Clen3 by nestačily kapele s pěti lidmi.', n: 'Co když bude mít kapela sedm členů?' }]],
  ['Co porušuje 2. normální formu', [
    { q: 'Primární klíč je dvojice <b>IdNavstevnika + IdVystoupeni</b>. Který sloupec sem nepatří, protože závisí jen na polovině klíče?', o: ['Email', 'Hodnoceni', 'IdVystoupeni'], y: 'E-mail patří návštěvníkovi, na vystoupení nezáleží. Přesune se do tabulky Navstevnik. Hodnocení potřebuje obojí: kdo hodnotil a co.', n: 'U kterého sloupce ti stačí znát jen návštěvníka?' },
    { q: 'Primární klíč je dvojice <b>IdObjednavky + IdProduktu</b>. Který sloupec sem nepatří, protože závisí jen na polovině klíče?', o: ['NazevProduktu', 'PocetKusu', 'IdProduktu'], y: 'Název patří produktu, na objednávce nezáleží. Přesune se do tabulky Produkt. Počet kusů potřebuje obojí.', n: 'U kterého sloupce ti stačí znát jen produkt?' }]],
  ['Co porušuje 3. normální formu', [
    { q: 'Tabulka Vystoupeni má klíč IdVystoupeni. Který sloupec závisí na jiném obyčejném sloupci, a ne přímo na klíči?', tab: [['IdVystoupeni', 'Datum', 'IdPodia', 'KapacitaPodia'], [[1, '18. 6.', 1, 5000], [2, '18. 6.', 1, 5000], [3, '19. 6.', 2, 2000]]], o: ['KapacitaPodia', 'Datum', 'IdPodia'], y: 'Kapacita závisí na pódiu, proto se opakuje. Patří do tabulky Podium a tady zůstane jen cizí klíč IdPodia.', n: 'Která hodnota se zbytečně opakuje, kdykoli se opakuje pódium?' },
    { q: 'Tabulka Interpret má klíč IdInterpreta. Který sloupec závisí na jiném obyčejném sloupci, a ne přímo na klíči?', tab: [['IdInterpreta', 'Nazev', 'IdZanru', 'NazevZanru'], [[1, 'Kamenný déšť', 1, 'Rock'], [6, 'Ostrý úhel', 1, 'Rock'], [3, 'Železný vlk', 3, 'Metal']]], o: ['NazevZanru', 'Nazev', 'IdZanru'], y: 'Název žánru závisí na IdZanru. Patří do tabulky Zanr a tady zůstane jen cizí klíč IdZanru.', n: 'Která hodnota se zbytečně opakuje, kdykoli se opakuje žánr?' }]],
  ['Jaký je to vztah', [
    { q: 'Jeden interpret může mít víc členů. Každý člen patří právě k jednomu interpretovi. Jaký je to vztah?', o: ['1 : N', 'M : N', '1 : 1'], y: 'Na jedné straně je jeden interpret, na druhé víc členů.', n: 'Může být člen ve víc kapelách?' },
    { q: 'Na jednom pódiu může být víc vystoupení. Každé vystoupení je právě na jednom pódiu. Jaký je to vztah?', o: ['1 : N', 'M : N', '1 : 1'], y: 'Na jedné straně je jedno pódium, na druhé víc vystoupení.', n: 'Může být jedno vystoupení na dvou pódiích?' }]],
  ['Kam patří cizí klíč', [
    { q: 'Interpret a Clen jsou ve vztahu 1 : N. Do které tabulky přijde cizí klíč?', o: ['Do Clen, sloupec IdInterpreta', 'Do Interpret, sloupec IdClena', 'Do obou'], y: 'Cizí klíč je vždy na straně N, tedy tam, kde je „víc“. Do jednoho políčka u interpreta by se víc členů nevešlo.', n: 'U koho stačí zapsat jedno číslo?' },
    { q: 'Zanr a Interpret jsou ve vztahu 1 : N. Do které tabulky přijde cizí klíč?', o: ['Do Interpret, sloupec IdZanru', 'Do Zanr, sloupec IdInterpreta', 'Do obou'], y: 'Cizí klíč je vždy na straně N. Interpret má jeden žánr, takže u něj stačí jedno číslo.', n: 'U koho stačí zapsat jedno číslo?' }]],
  ['A tenhle vztah?', [
    { q: 'Každý herec může hrát v několika filmech. V každém filmu může hrát více herců. Jaký je to vztah?', o: ['M : N', '1 : N', '1 : 1'], y: '„Více“ je na obou stranách, takže M : N.', n: 'Přečti si obě věty. Na které straně je „více“?' },
    { q: 'Návštěvník může jít na více vystoupení. Na jedno vystoupení může přijít více návštěvníků. Jaký je to vztah?', o: ['M : N', '1 : N', '1 : 1'], y: '„Více“ je na obou stranách, takže M : N.', n: 'Přečti si obě věty. Na které straně je „více“?' }]],
  ['Jak se dělá vztah M : N', [
    { q: 'Film a Herec jsou ve vztahu M : N. Co musíš udělat?', o: ['Přidat spojovací tabulku FilmHerec', 'Dát IdHerce do tabulky Film', 'Dát všechny herce do jednoho sloupce'], y: 'V FilmHerec bude na každém řádku jedna dvojice: který film a který herec.', n: 'Do tabulky Film se vejde jen jeden herec.' }]],
  ['Klíč spojovací tabulky', [
    { q: 'Co bude primární klíč tabulky FilmHerec?', o: ['Dvojice IdFilmu a IdHerce dohromady', 'Jen IdFilmu', 'Jen IdHerce'], y: 'Film se tu opakuje a herec taky, ale stejná dvojice jen jednou. Oba sloupce jsou zároveň cizí klíče.', n: 'Jeden film tu bude víckrát, pokaždé s jiným hercem.' }]],
];

// ── Zkouška nanečisto: zadání ve tvaru, v jakém bude u maturity ──
const TEMATA = [
  { db: 'Filmy', A: 'Film', a: 'IdFilmu', an: 'Nazev', al: 'Název filmu', B: 'Herec', b: 'IdHerce', bn: 'Jmeno', bl: 'Jméno', J: 'FilmHerec', r: ['Každý herec může hrát v několika filmech.', 'V každém filmu může hrát více herců.'], x: 'RokVydani', A1: ['Duna', 'Vetřelec'], B1: ['Jana Malá', 'Petr Dub'], A2: ['Samotář', 'Bouře', 'Návrat'], B2: ['Iva Nová', 'Karel Vrba'], V: 'Obsazeni' },
  { db: 'Knihovna', A: 'Kniha', a: 'IdKnihy', an: 'Nazev', al: 'Název knihy', B: 'Autor', b: 'IdAutora', bn: 'Jmeno', bl: 'Jméno', J: 'KnihaAutor', r: ['Každý autor může napsat několik knih.', 'Každou knihu může napsat více autorů.'], x: 'RokVydani', A1: ['Základy SQL', 'Atlas hub'], B1: ['Eva Lesní', 'Jan Kos'], A2: ['Tichý dům', 'Mosty', 'Kronika'], B2: ['Ota Beran', 'Hana Bílá'], V: 'KnihyAutori' },
  { db: 'Skola', A: 'Krouzek', a: 'IdKrouzku', an: 'Nazev', al: 'Název kroužku', B: 'Student', b: 'IdStudenta', bn: 'Jmeno', bl: 'Jméno', J: 'KrouzekStudent', r: ['Každý student může chodit do několika kroužků.', 'Do každého kroužku může chodit více studentů.'], x: 'Kapacita', A1: ['Šachy', 'Robotika'], B1: ['Adam Říha', 'Lucie Horká'], A2: ['Keramika', 'Divadlo', 'Florbal'], B2: ['Dana Malá', 'Emil Kos'], V: 'Prihlasky' },
];
function zkouska(t) {
  const { A, a, an, B, b, bn, J, x, V } = t, n = 2000;
  const s = [
    { t: 'Databáze', q: `Vytvoř databázi <b>${t.db}</b> a přejdi do ní.`, ref: `CREATE DATABASE ${t.db};\nGO\nUSE ${t.db};` },
    { t: 'Tabulky', q: `Vytvoř tabulky <b>${A}</b> (${a}, ${an} text 100) a <b>${B}</b> (${b}, ${bn} text 60). Klíče se číslují samy, texty jsou povinné.`, ref: `CREATE TABLE ${A} (\n  ${a} INT IDENTITY(1,1) PRIMARY KEY,\n  ${an} NVARCHAR(100) NOT NULL\n);\nCREATE TABLE ${B} (\n  ${b} INT IDENTITY(1,1) PRIMARY KEY,\n  ${bn} NVARCHAR(60) NOT NULL\n);` },
    { t: 'Vztah mezi tabulkami', q: `Podle pravidel ze zadání vytvoř spojovací tabulku <b>${J}</b> (${a}, ${b}) se všemi klíči.`, ref: `CREATE TABLE ${J} (\n  ${a} INT NOT NULL,\n  ${b} INT NOT NULL,\n  PRIMARY KEY (${a}, ${b}),\n  FOREIGN KEY (${a}) REFERENCES ${A}(${a}),\n  FOREIGN KEY (${b}) REFERENCES ${B}(${b})\n);` },
    { t: 'Nový sloupec', q: `Do tabulky ${A} přidej sloupec <b>${x}</b>, celé číslo, nepovinné.`, ref: `ALTER TABLE ${A} ADD ${x} INT;` },
    { t: 'Vložení dat', q: `Do ${A} vlož <b>${t.A1.join('</b> a <b>')}</b> (${x} nevyplňuj), do ${B} vlož <b>${t.B1.join('</b> a <b>')}</b>. Pak do ${J} zapiš, že k číslu 1 z ${A} patří čísla 1 i 2 z ${B}.`, ref: `INSERT INTO ${A} (${an}) VALUES ('${t.A1.join("'), ('")}');\nINSERT INTO ${B} (${bn}) VALUES ('${t.B1.join("'), ('")}');\nINSERT INTO ${J} (${a}, ${b}) VALUES (1, 1), (1, 2);`,
      after: `INSERT INTO ${A} (${an}, ${x}) VALUES ('${t.A2[0]}', 20), ('${t.A2[1]}', 15), ('${t.A2[2]}', 30);\nINSERT INTO ${B} (${bn}) VALUES ('${t.B2.join("'), ('")}');\nINSERT INTO ${J} VALUES (2, 2), (3, 1), (3, 3), (3, 4), (4, 3);` },
    { t: 'Úprava dat', q: `V tabulce ${A} nastav u čísla <b>1</b> sloupec ${x} na <b>25</b>.`, ref: `UPDATE ${A}\nSET ${x} = 25\nWHERE ${a} = 1;`, pozn: 'V databázi teď přibylo pár dalších řádků, ať je s čím pracovat.' },
    { t: 'Výpis z víc tabulek', q: `Vypiš <b>${an}</b> z ${A} a <b>${bn}</b> z ${B}, seřazené podle ${an} a pak podle ${bn}.`, order: true, ref: `SELECT x.${an}, y.${bn}\nFROM ${A} x\nINNER JOIN ${J} s ON x.${a} = s.${a}\nINNER JOIN ${B} y ON s.${b} = y.${b}\nORDER BY x.${an}, y.${bn};` },
    { t: 'Skupiny', q: `Vypiš <b>${an}</b> z ${A} a <b>počet</b> přiřazených řádků v ${J}. Jen tam, kde jsou <b>aspoň dva</b>.`, ref: `SELECT x.${an}, COUNT(*) AS Pocet\nFROM ${A} x\nINNER JOIN ${J} s ON x.${a} = s.${a}\nGROUP BY x.${an}\nHAVING COUNT(*) >= 2;` },
    { t: 'Co nemá pár', q: `Vypiš <b>${an}</b> z ${A} tam, kde v ${J} <b>nic není</b>.`, ref: `SELECT x.${an}\nFROM ${A} x\nLEFT JOIN ${J} s ON x.${a} = s.${a}\nWHERE s.${a} IS NULL;` },
    { t: 'Pohled', q: `Vytvoř pohled <b>${V}</b> se sloupci ${an} (z ${A}) a ${bn} (z ${B}). Pak z něj všechno vypiš.`, ref: `CREATE VIEW ${V} AS\nSELECT x.${an}, y.${bn}\nFROM ${A} x\nINNER JOIN ${J} s ON x.${a} = s.${a}\nINNER JOIN ${B} y ON s.${b} = y.${b};\nGO\nSELECT * FROM ${V};` },
    { t: 'Transakce', q: `V transakci smaž z ${J} všechno, co patří k číslu <b>2</b> z ${A}, a pak číslo 2 i z tabulky ${A}. Změny <b>potvrď</b>.`, need: [[/\bBEGIN\s+TRAN(SACTION)?\b/i, 'Chybí BEGIN TRANSACTION.']], ref: `BEGIN TRANSACTION;\nDELETE FROM ${J} WHERE ${a} = 2;\nDELETE FROM ${A} WHERE ${a} = 2;\nCOMMIT;` },
    { t: 'Procedura', q: `Vytvoř proceduru <b>Spocitej</b>: dovnitř <b>@Id</b> (celé číslo), ven <b>@Pocet</b> (celé číslo) s počtem řádků v ${J}, kde ${a} je @Id. Spusť ji pro číslo <b>3</b> a výsledek vypiš.`, ref: `CREATE PROCEDURE Spocitej\n  @Id INT,\n  @Pocet INT OUTPUT\nAS\nBEGIN\n  SELECT @Pocet = COUNT(*) FROM ${J} WHERE ${a} = @Id;\nEND;\nGO\nDECLARE @Vysledek INT;\nEXEC Spocitej @Id = 3, @Pocet = @Vysledek OUTPUT;\nSELECT @Vysledek;`, probe: [['DECLARE @x INT; EXEC Spocitej @Id = ?, @Pocet = @x OUTPUT; SELECT @x', [1, 5], 'Pro jiné číslo vrací procedura špatný počet. Je v ní použitý parametr?']] },
  ];
  let base = '';
  s.forEach(k => { k.base = base; base += '\n' + (base ? '' : '') + k.ref + '\nGO\n' + (k.after ? k.after + '\nGO\n' : ''); });
  return s;
}
root.ULOHY = { PARTS, NORM, TEMATA, zkouska, FULL, JINAK };
if (typeof module !== 'undefined') module.exports = root.ULOHY;
})(typeof window !== 'undefined' ? window : globalThis);
