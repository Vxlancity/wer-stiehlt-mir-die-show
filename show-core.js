// „Wer stiehlt mir die Show?“ – Spieldaten und reine Regeln (ohne Datenbank).
// Rollen: Kandidat (Schüler), Lehrer, Zuschauer. Alle Schüler spielen gegen bis zu 3 Lehrer.
// Ablauf: „Die leichten Fünf“ + 3 Kategorien (je 5 Fragen), dann Finale „Münzen oder nicht“.

export const ROLE_STUDENT = "student";
export const ROLE_TEACHER = "teacher";
export const ROLE_SPECTATOR = "spectator";
export const ROLES = [ROLE_STUDENT, ROLE_TEACHER, ROLE_SPECTATOR];

export const ROUND_LEICHTE = "leichte";
export const ROUND_KATEGORIE = "kategorie";

export const LIMIT_EASY_MS = 25000;
export const LIMIT_KAT_MS = 30000;
export const LIMIT_FINALE_MS = 30000;
export const COUNTDOWN_MS = 3200;
export const FINALE_TARGET = 5;
export const FINALE_MAX = 7;
export const FINALE_COINS = 3;
export const QUIZ_RUNDEN = 4; // 0: Die leichten Fünf, 1–3: Kategorien
export const SHOW_ROUNDS = QUIZ_RUNDEN + 1; // inkl. Finale (round 4)
export const ROUND_FRAGEN = 5;
export const SKIN_COUNT = 30;
export const MAX_PLAYERS = 30; // Kandidaten + Lehrer; Zuschauer zählen nicht mit
export const MAX_TEACHERS = 3; // so viele Lehrer dürfen mitspielen

// Teamwertung: Durchschnittspunkte pro Spieler. So ist es egal, ob 15 Schüler
// gegen 1 Lehrer oder 1 Schüler gegen 1 Lehrer spielen: Jede Person zählt gleich.
export function teamScores(players) {
  let students = 0, teachers = 0, studentSum = 0, teacherSum = 0;
  for (const p of Array.isArray(players) ? players : []) {
    if (!p) continue;
    if (p.role === ROLE_STUDENT) { students++; studentSum += Number(p.score) || 0; }
    else if (p.role === ROLE_TEACHER) { teachers++; teacherSum += Number(p.score) || 0; }
  }
  return {
    students, teachers, studentSum, teacherSum,
    studentScore: students ? Math.round(studentSum / students) : 0,
    teacherScore: teachers ? Math.round(teacherSum / teachers) : 0
  };
}

// ---------- Namens-Show vor jeder Runde ----------
export const NAMES_MAX_MS = 14000;
export const NAMES_MIN_PER_MS = 450;
export const NAMES_MAX_PER_MS = 1700;

// Wie lange bleibt ein Name stehen? Zwischen 450 und 1700 ms, damit auch 30 Namen
// in NAMES_MAX_MS passen.
export function namesPerMs(count) {
  const n = Math.max(1, Math.floor(Number(count)) || 1);
  return Math.max(NAMES_MIN_PER_MS, Math.min(NAMES_MAX_PER_MS, Math.floor(NAMES_MAX_MS / n)));
}

// Gesamtdauer der Namens-Show in ms (0, wenn niemand auf der Bühne steht).
export function namesIntroMs(count) {
  const n = Math.max(0, Math.floor(Number(count)) || 0);
  if (!n) return 0;
  return Math.min(NAMES_MAX_MS, n * namesPerMs(n));
}

// ---------- „Die leichten Fünf“ ----------
const EASY = [
  ["Wie viele Beine hat eine Spinne?", "8", ["acht"]],
  ["Wie viele Tage hat eine Woche?", "7", ["sieben"]],
  ["Welche Farbe hat eine reife Banane?", "gelb"],
  ["Wie viele Sekunden hat eine Minute?", "60", ["sechzig"]],
  ["Was ist 2 + 2?", "4", ["vier"]],
  ["Wie viele Räder hat ein Fahrrad?", "2", ["zwei"]],
  ["Welches Tier sagt „Wau“?", "Hund"],
  ["Wie viele Finger hat eine Hand?", "5", ["fünf"]],
  ["Wie viele Monate hat ein Jahr?", "12", ["zwölf", "zwoelf"]],
  ["Welche Farbe hat Schnee?", "weiß", ["weiss"]],
  ["Was ist 10 − 3?", "7", ["sieben"]],
  ["Wie viele Minuten hat eine halbe Stunde?", "30", ["dreißig", "dreissig"]],
  ["Welcher Tag kommt nach Montag?", "Dienstag"],
  ["Wie viele Ecken hat ein Quadrat?", "4", ["vier"]],
  ["Welche Farbe hat Blut?", "rot"],
  ["Was ist 3 · 3?", "9", ["neun"]],
  ["Wie viele Buchstaben hat das Wort „Haus“?", "4", ["vier"]],
  ["Wie viele Finger hat ein Mensch an beiden Händen?", "10", ["zehn"]],
  ["Welches Tier gibt uns Milch?", "Kuh"],
  ["Wie viele Tage hat ein Wochenende?", "2", ["zwei"]],
  ["Auf welchem Planeten leben wir?", "Erde"],
  ["Was ist 4 · 4?", "16", ["sechzehn"]],
  ["Wie viele Ohren hat ein Hund?", "2", ["zwei"]],
  ["Welcher Buchstabe kommt nach „A“?", "B"],
  ["Wie viele Hühner sind ein Dutzend?", "12", ["zwölf", "zwoelf"]],
  ["Was ist 100 − 1?", "99", ["neunundneunzig"]],
  ["Wie viele Zehntel hat ein Ganzes?", "10", ["zehn"]],
  ["Welches ist das größte Säugetier der Welt?", "Blauwal"],
  ["Wie viele Beine hat ein Elefant?", "4", ["vier"]],
  ["Wie heißt die Hauptstadt von Deutschland?", "Berlin"],
  ["Wie viele Jahreszeiten gibt es?", "4", ["vier"]],
  ["Was ist die Hälfte von 100?", "50", ["fünfzig", "fuenfzig"]],
  ["Wie viele Streifen hat die deutsche Flagge?", "3", ["drei"]],
  ["Welches Tier ist das schnellste Landtier?", "Gepard"],
  ["Wie viele Beine hat eine Ameise?", "6", ["sechs"]],
  ["Wie viele Buchstaben hat das Wort „Schule“?", "6", ["sechs"]],
  ["Wie viele Ecken hat ein Dreieck?", "3", ["drei"]],
  ["Was ist 100 : 10?", "10", ["zehn"]],
  ["Wie viele Augen hat eine Katze?", "2", ["zwei"]],
  ["Wie viele Flügel hat ein Vogel?", "2", ["zwei"]]
];

export const EASY_QUESTIONS = EASY.map(([text, answer, accept]) => Object.freeze({
  text, answer, accept: Object.freeze([answer, ...(accept || [])])
}));

// ---------- Kategorien (5 Fragen werden pro Kategorie gespielt) ----------
const KAT_RAW = [
  ["schlau", "Besserwisser", "Tippe die richtige Antwort", [
    ["Welcher Planet ist der Sonne am nächsten?", "Merkur"],
    ["Welches Gas atmen wir ein?", "Sauerstoff", ["O2"]],
    ["Wer schrieb „Faust“?", "Goethe", ["Johann Wolfgang von Goethe"]],
    ["Wie heißt die Hauptstadt von Frankreich?", "Paris"],
    ["Wie viele Planeten hat unser Sonnensystem?", "8", ["acht"]],
    ["Wer erfand das Telefon?", "Alexander Graham Bell", ["Bell"]],
    ["Welcher Fluss ist der längste in Deutschland?", "Rhein"],
    ["Was ist die Hauptstadt von Australien?", "Canberra"],
    ["Wie viele Kontinente gibt es?", "7", ["sieben"]],
    ["Welches Tier ist das größte Landtier?", "Elefant", ["Afrikanischer Elefant"]],
    ["Welche Farbe hat das Blut von Oktopussen?", "blau"],
    ["Wie heißt die Hauptstadt von Italien?", "Rom"],
    ["Welcher Kontinent ist der größte?", "Asien"],
    ["Wie viele Buchstaben hat das Alphabet?", "26", ["sechsundzwanzig"]],
    ["Wer schrieb „Die Verwandlung“?", "Franz Kafka", ["Kafka"]]
  ]],
  ["rechnen", "Kopfrechnen", "Kopf an! Schnell gerechnet", [
    ["Was ist 7 · 8?", "56"],
    ["Was ist 13 + 29?", "42"],
    ["Was ist 100 − 37?", "63"],
    ["Was ist die Hälfte von 84?", "42"],
    ["Was ist 144 : 12?", "12"],
    ["Was ist 15 + 27?", "42"],
    ["Was ist 9 · 9?", "81"],
    ["Was ist 1000 − 1?", "999"],
    ["Was ist 25 · 4?", "100"],
    ["Was ist 3² + 4²?", "25"],
    ["Was ist 7 · 6?", "42"],
    ["Was ist 81 : 9?", "9", ["neun"]],
    ["Was ist 12 · 12?", "144"],
    ["Was ist 100 : 4?", "25"],
    ["Was ist 5³?", "125"],
    ["Was ist 2⁵?", "32"],
    ["Was ist 15% von 100?", "15"],
    ["Was ist 7 + 8 · 2?", "23"],
    ["Was ist 0 · 99?", "0", ["null"]],
    ["Was ist 1/2 von 48?", "24"]
  ]],
  ["wort", "Wort-Salat", "Bringe die Buchstaben in die richtige Reihenfolge", [
    ["U S A H", "Haus"],
    ["N E S O N", "Sonne"],
    ["L U C H E S", "Schule"],
    ["E L B N U M", "Blumen"],
    ["R E T L E E", "Lehrer"],
    ["K I N D E R", "Kinder"],
    ["T A F E L", "Tafel"],
    ["B Ü C H E R", "Bücher"],
    ["S C H R E I B E N", "Schreiben"],
    ["T A S C H E", "Tasche"],
    ["I N S E T", "Stein"],
    ["W E T T E R", "Wetter"],
    ["L A M P E", "Lampe"],
    ["B A U M", "Baum"],
    ["F R E U N D", "Freund"]
  ]],
  ["raten", "Dran riechen", "Was ist das? Tippe den Begriff", [
    ["Ich habe Blätter und Rinde. Was bin ich?", "Baum"],
    ["Ich habe vier Beine und belle. Was bin ich?", "Hund"],
    ["Ich leuchte am Himmel und habe Krater. Was bin ich?", "Mond"],
    ["Ich bin kalt und falle vom Himmel. Was bin ich?", "Schnee"],
    ["Ich habe eine Krone und bin ein Obst. Was bin ich?", "Ananas"],
    ["Ich habe einen Stachel und summe. Was bin ich?", "Biene"],
    ["Ich bin ein Tier mit acht Beinen. Was bin ich?", "Spinne"],
    ["Ich bin rund und orange und wachse unter der Erde. Was bin ich?", "Karotte", ["Möhre"]],
    ["Ich bin ein Instrument mit 88 Tasten. Was bin ich?", "Klavier"],
    ["Ich habe Zähne, aber keinen Mund. Was bin ich?", "Kamm", ["Säge"]],
    ["Ich bin ein Buch mit vielen Wörtern zum Nachschlagen. Was bin ich?", "Wörterbuch", ["Lexikon"]],
    ["Ich bin ein Tier mit sehr langem Hals. Was bin ich?", "Giraffe"],
    ["Ich bin gelb und du weinst, wenn du mich schälst. Was bin ich?", "Zwiebel"],
    ["Ich bin ein Fahrzeug auf zwei Rädern mit Pedalen. Was bin ich?", "Fahrrad"],
    ["Ich bin ein grünes Tier, das weit hüpft. Was bin ich?", "Frosch"]
  ]],
  ["detektiv", "Detektiv", "Welche Zahl fehlt in der Reihe?", [
    ["Welche Zahl fehlt? 2, 4, 6, 8, ...", "10", ["zehn"]],
    ["Welche Zahl fehlt? 1, 3, 5, 7, ...", "9", ["neun"]],
    ["Welche Zahl fehlt? 3, 6, 9, 12, ...", "15", ["fünfzehn"]],
    ["Welche Zahl fehlt? 100, 90, 80, ...", "70", ["siebzig"]],
    ["Welche Zahl fehlt? 5, 10, 20, 40, ...", "80", ["achtzig"]],
    ["Welche Zahl fehlt? 1, 1, 2, 3, 5, 8, ...", "13", ["dreizehn"]],
    ["Welche Zahl fehlt? 2, 5, 8, 11, ...", "14", ["vierzehn"]],
    ["Welche Zahl fehlt? 50, 45, 40, 35, ...", "30", ["dreißig", "dreissig"]],
    ["Welche Zahl fehlt? 1, 4, 9, 16, ...", "25", ["fünfundzwanzig"]],
    ["Welche Zahl fehlt? 4, 8, 16, 32, ...", "64", ["vierundsechzig"]],
    ["Welche Zahl fehlt? 10, 20, 30, 40, ...", "50", ["fünfzig"]],
    ["Welche Zahl fehlt? 6, 12, 18, 24, ...", "30", ["dreißig"]],
    ["Welche Zahl fehlt? 9, 18, 27, 36, ...", "45", ["fünfundvierzig"]],
    ["Welche Zahl fehlt? 20, 17, 14, 11, ...", "8", ["acht"]],
    ["Welche Zahl fehlt? 2, 6, 12, 20, 30, ...", "42", ["zweiundvierzig"]],
    ["Welche Zahl fehlt? 1, 8, 27, 64, ...", "125", ["einhundertfünfundzwanzig"]]
  ]],
  ["tiere", "Tierwelt", "Welches Tier ist gesucht?", [
    ["Wie viele Höcker hat ein Dromedar?", "1", ["eins", "ein"]],
    ["Welches Tier legt die größten Eier?", "Strauß", ["Strauss"]],
    ["Wie viele Herzen hat ein Oktopus?", "3", ["drei"]],
    ["Welches Säugetier kann fliegen?", "Fledermaus"],
    ["Wie heißt das Jungtier einer Kuh?", "Kalb"],
    ["Welcher Vogel kann nicht fliegen und lebt am Südpol?", "Pinguin"],
    ["Welches Raubtier lebt am Nordpol?", "Eisbär", ["Eisbaer"]],
    ["Welches Reptil kann seine Hautfarbe wechseln?", "Chamäleon", ["Chamaeleon"]],
    ["Wie viele Magenkammern hat eine Kuh?", "4", ["vier"]],
    ["Welche ist die größte Katzenart?", "Tiger"],
    ["Wie heißt die Larve eines Schmetterlings?", "Raupe"],
    ["Welches Tier baut Dämme aus Ästen?", "Biber"],
    ["Welches Tier trägt seine Jungen in einem Beutel?", "Känguru", ["Kaenguru"]],
    ["Wie nennt man ein männliches Pferd?", "Hengst"],
    ["Wie heißt das Jungtier eines Schafes?", "Lamm"],
    ["Wie nennt man die männliche Biene?", "Drohn", ["Drohne"]],
    ["Welcher Vogel gilt als Symbol für Frieden?", "Taube"],
    ["Welches Meeressäugetier ist für seine hohe Intelligenz bekannt?", "Delfin", ["Delphin"]],
    ["Wie viele Beine hat ein Schmetterling?", "6", ["sechs"]]
  ]],
  ["welt", "Weltreise", "Erdkunde rund um den Globus", [
    ["Wie heißt die Hauptstadt von Spanien?", "Madrid"],
    ["Wie heißt die Hauptstadt von Japan?", "Tokio", ["Tokyo"]],
    ["Welcher Berg ist der höchste Afrikas?", "Kilimandscharo"],
    ["Welcher Fluss fließt durch Ägypten?", "Nil"],
    ["Wie heißt der größte Ozean der Erde?", "Pazifik", ["Pazifischer Ozean"]],
    ["Welches Land hat die meisten Einwohner der Welt?", "Indien"],
    ["Wie heißt die Hauptstadt von Kanada?", "Ottawa"],
    ["Welcher Kontinent ist der kleinste?", "Australien", ["Ozeanien"]],
    ["Wie heißt die Hauptstadt von Griechenland?", "Athen"],
    ["Welche Wüste ist die größte heiße Wüste der Erde?", "Sahara"],
    ["Welches Land ist bekannt für Tulpen und Windmühlen?", "Niederlande", ["Holland"]],
    ["Welcher Fluss ist der wasserreichste der Erde?", "Amazonas"],
    ["Wie heißt der höchste Berg der Erde?", "Mount Everest", ["Everest"]],
    ["Wie heißt die Hauptstadt von Bayern?", "München", ["Muenchen"]],
    ["Welches ist das größte Bundesland Deutschlands?", "Bayern"],
    ["Wie heißt die Hauptstadt von Österreich?", "Wien"],
    ["Welcher See liegt zwischen Deutschland, Österreich und der Schweiz?", "Bodensee"],
    ["Wie heißt die Hauptstadt der Türkei?", "Ankara"],
    ["Wie heißt die Hauptstadt von Portugal?", "Lissabon"],
    ["Wie heißt die Hauptstadt von Polen?", "Warschau"],
    ["Welches Meer liegt zwischen Europa und Afrika?", "Mittelmeer"],
    ["Wie heißt die größte Insel der Welt?", "Grönland", ["Groenland"]],
    ["Wie viele Bundesländer hat Deutschland?", "16", ["sechzehn"]],
    ["Auf welchem Kontinent liegt Ägypten?", "Afrika"]
  ]],
  ["zeit", "Zeitreise", "Geschichte von damals", [
    ["In welchem Jahr fiel die Berliner Mauer?", "1989"],
    ["Wer war der erste Mensch auf dem Mond?", "Neil Armstrong", ["Armstrong"]],
    ["In welchem Jahr begann der Erste Weltkrieg?", "1914"],
    ["In welchem Jahr endete der Zweite Weltkrieg in Europa?", "1945"],
    ["Wer erfand in Europa den Buchdruck mit beweglichen Lettern?", "Johannes Gutenberg", ["Gutenberg"]],
    ["Wie hieß der erste römische Kaiser?", "Augustus", ["Oktavian", "Octavian"]],
    ["Welches Schiff sank 1912 auf seiner Jungfernfahrt?", "Titanic"],
    ["Wer war der erste Bundeskanzler der Bundesrepublik Deutschland?", "Konrad Adenauer", ["Adenauer"]],
    ["In welchem Jahr wurde Deutschland wiedervereinigt?", "1990"],
    ["Welche Stadt war die Hauptstadt der DDR?", "Ost-Berlin", ["Berlin", "Ostberlin"]],
    ["Welcher Entdecker erreichte 1492 Amerika?", "Christoph Kolumbus", ["Kolumbus"]],
    ["In welchem Jahr wurde die Bundesrepublik Deutschland gegründet?", "1949"],
    ["Welcher preußische König wurde „der Große“ genannt?", "Friedrich der Große", ["Friedrich II", "Friedrich der Grosse"]],
    ["Welches Volk baute die Pyramiden von Gizeh?", "Ägypter", ["Aegypter", "Alte Ägypter"]],
    ["Wer war der erste Präsident der USA?", "George Washington", ["Washington"]],
    ["Wer erreichte 1911 als Erster den Südpol?", "Roald Amundsen", ["Amundsen"]],
    ["Welche Revolution begann 1789 in Frankreich?", "Französische Revolution", ["Franzoesische Revolution"]],
    ["Welches Bauwerk in Rom war Schauplatz von Gladiatorenkämpfen?", "Kolosseum", ["Colosseum"]],
    ["Welche Mauer sollte China vor Angriffen schützen?", "Chinesische Mauer", ["Große Mauer"]],
    ["Wer flog 1961 als erster Mensch ins Weltall?", "Juri Gagarin", ["Gagarin"]]
  ]],
  ["musik", "Hitparade", "Noten, Bands und Instrumente", [
    ["Wie viele Saiten hat eine klassische Gitarre?", "6", ["sechs"]],
    ["Wer komponierte „Für Elise“?", "Beethoven", ["Ludwig van Beethoven"]],
    ["Wer komponierte die Oper „Die Zauberflöte“?", "Mozart", ["Wolfgang Amadeus Mozart"]],
    ["Wie viele Linien hat ein Notensystem?", "5", ["fünf", "fuenf"]],
    ["Welches ist das kleinste Holzblasinstrument im Orchester?", "Piccoloflöte", ["Piccolo", "Pikkoloflöte"]],
    ["Aus welchem Land kommt die Band ABBA?", "Schweden"],
    ["Welche Band sang „Yellow Submarine“?", "Beatles", ["The Beatles"]],
    ["Wer singt den Song „Rolling in the Deep“?", "Adele"],
    ["Wer singt „Shape of You“?", "Ed Sheeran", ["Sheeran"]],
    ["Welches ist das kleinste Streichinstrument im Orchester?", "Geige", ["Violine"]],
    ["Wie viele Saiten hat eine Violine?", "4", ["vier"]],
    ["Wer komponierte „Die vier Jahreszeiten“?", "Vivaldi", ["Antonio Vivaldi"]],
    ["Wie heißt das langsame Tempo in der Musik?", "Adagio", ["Largo", "Lento"]],
    ["Welches Blechblasinstrument hat ein ausziehbares Rohr?", "Posaune"],
    ["Wer wird „King of Pop“ genannt?", "Michael Jackson", ["Jackson"]],
    ["Wie heißt die höchste Stimmlage bei Frauen?", "Sopran"],
    ["Wie heißt die tiefste Stimmlage bei Männern?", "Bass"],
    ["Aus welchem Land kommt der Walzer?", "Österreich", ["Oesterreich"]],
    ["Wie viele Saiten hat eine Ukulele?", "4", ["vier"]],
    ["Wie hieß der Sänger der Band Queen?", "Freddie Mercury", ["Mercury"]],
    ["Wer schrieb das Gedicht „An die Freude“?", "Schiller", ["Friedrich Schiller"]]
  ]],
  ["sport", "Stadion", "Rund um Sport und Spiele", [
    ["Wie viele Spieler einer Fußballmannschaft stehen auf dem Platz?", "11", ["elf"]],
    ["Wie viele Minuten dauert ein Fußballspiel normalerweise?", "90", ["neunzig"]],
    ["Wie viele Punkte bringt ein Sieg im Fußball?", "3", ["drei"]],
    ["Wie viele Ringe hat das Olympia-Symbol?", "5", ["fünf", "fuenf"]],
    ["Welche Sportart spielt man mit Schläger und Federball?", "Badminton"],
    ["Wie viele Spieler stehen beim Basketball pro Team auf dem Feld?", "5", ["fünf", "fuenf"]],
    ["Bei welcher Sportart gibt es einen „Slam Dunk“?", "Basketball"],
    ["Wie viele Figuren hat man im Schach zu Beginn?", "16", ["sechzehn"]],
    ["Welche Schachfigur zieht nur geradeaus?", "Turm"],
    ["Wie viele Felder hat ein Schachbrett?", "64", ["vierundsechzig"]],
    ["Welche Sportart spielt man in Wimbledon?", "Tennis"],
    ["Bei welcher Kampfsportart trägt man einen Kimono?", "Judo", ["Karate"]],
    ["Wie viele Spieler stehen beim Volleyball pro Team auf dem Feld?", "6", ["sechs"]],
    ["Wie viele Spieler stehen beim Handball pro Team auf dem Feld?", "7", ["sieben"]],
    ["In welchem Land fanden 2016 die Olympischen Sommerspiele statt?", "Brasilien"],
    ["Welche Farbe hat die Karte für einen Platzverweis im Fußball?", "Rot", ["rote Karte", "rot"]],
    ["Wie viele Spieler stehen beim Eishockey pro Team auf dem Eis?", "6", ["sechs"]],
    ["Welche Sportart springt man von einer Schanze?", "Skispringen", ["Ski", "Skifliegen"]],
    ["Wie heißt die Sportart mit einem Brett auf Schnee und einer Halfpipe?", "Snowboard", ["Snowboarden"]]
  ]],
  ["technik", "Tüfteln", "Technik und Erfindungen", [
    ["Wie viele Bits ergeben ein Byte?", "8", ["acht"]],
    ["Wofür steht die Abkürzung „WWW“?", "World Wide Web"],
    ["Welche Einheit misst die elektrische Spannung?", "Volt"],
    ["Welche Einheit misst die elektrische Leistung?", "Watt"],
    ["Welches Bauteil speichert im Auto den Strom?", "Batterie", ["Akku", "Autobatterie"]],
    ["Wie heißt das Programm, das einen Computer startet und steuert?", "Betriebssystem"],
    ["Wie viele Nullen hat eine Million?", "6", ["sechs"]],
    ["Welcher englische Begriff steht für einen Fehler im Programm?", "Bug"],
    ["Wer gilt als Erfinder des World Wide Web?", "Tim Berners-Lee", ["Berners-Lee"]],
    ["Wofür steht die Abkürzung „KI“?", "Künstliche Intelligenz", ["Kuenstliche Intelligenz"]],
    ["Welches Metall leitet Strom am besten?", "Silber"],
    ["Wie heißt das kleinste Teilchen eines chemischen Elements?", "Atom"],
    ["Wie viele Kilometer pro Sekunde legt Licht im Vakuum ungefähr zurück?", "300.000", ["300000", "300.000 km/s", "300000 km/s"]],
    ["Welches Gerät wandelt Schall in elektrische Signale um?", "Mikrofon", ["Mikrophon"]],
    ["Wie heißt das weltweite Netz aus Computern?", "Internet"],
    ["Mit welcher Sprache beschreibt man Webseiten?", "HTML"],
    ["Welches Unternehmen entwickelt das Betriebssystem Windows?", "Microsoft"],
    ["Wofür steht die Abkürzung „USB“?", "Universal Serial Bus"],
    ["Wie viele Sekunden hat eine Stunde?", "3600", ["dreitausendsechshundert"]],
    ["Wie heißt ein Auto, das mit Strom fährt?", "Elektroauto", ["E-Auto"]]
  ]],
  ["englisch", "English please", "Was heißt das auf Deutsch?", [
    ["Was heißt „house“ auf Deutsch?", "Haus"],
    ["Was heißt „book“ auf Deutsch?", "Buch"],
    ["Was heißt „water“ auf Deutsch?", "Wasser"],
    ["Was heißt „apple“ auf Deutsch?", "Apfel"],
    ["Was heißt „school“ auf Deutsch?", "Schule"],
    ["Was heißt „friend“ auf Deutsch?", "Freund"],
    ["Was heißt „tree“ auf Deutsch?", "Baum"],
    ["Was heißt „sun“ auf Deutsch?", "Sonne"],
    ["Was heißt „cat“ auf Deutsch?", "Katze"],
    ["Was heißt „window“ auf Deutsch?", "Fenster"],
    ["Was heißt „bread“ auf Deutsch?", "Brot"],
    ["Was heißt „chair“ auf Deutsch?", "Stuhl"],
    ["Was heißt „green“ auf Deutsch?", "grün", ["gruen"]],
    ["Was heißt „seven“ auf Deutsch?", "sieben"],
    ["Was heißt „Monday“ auf Deutsch?", "Montag"],
    ["Was heißt „summer“ auf Deutsch?", "Sommer"],
    ["Was heißt „butterfly“ auf Deutsch?", "Schmetterling"],
    ["Was heißt „rabbit“ auf Deutsch?", "Kaninchen", ["Hase"]],
    ["Was heißt „fox“ auf Deutsch?", "Fuchs"],
    ["Was heißt „cheese“ auf Deutsch?", "Käse", ["Kaese"]],
    ["Was heißt „key“ auf Deutsch?", "Schlüssel", ["Schluessel"]],
    ["Was heißt „flower“ auf Deutsch?", "Blume"],
    ["Was heißt „river“ auf Deutsch?", "Fluss"],
    ["Was heißt „city“ auf Deutsch?", "Stadt"],
    ["Was heißt „night“ auf Deutsch?", "Nacht"],
    ["Was heißt „fire“ auf Deutsch?", "Feuer"],
    ["Was heißt „milk“ auf Deutsch?", "Milch"]
  ]],
  ["natur", "Natur & Wissenschaft", "Warum ist das so?", [
    ["Welches Gas brauchen Pflanzen für die Fotosynthese?", "Kohlendioxid", ["CO2"]],
    ["Wie heißt der Vorgang, bei dem Pflanzen mit Licht Zucker bilden?", "Fotosynthese", ["Photosynthese"]],
    ["Bei wie viel Grad Celsius gefriert Wasser?", "0", ["null"]],
    ["Welcher Planet ist der wärmste unseres Sonnensystems?", "Venus"],
    ["Welches Organ pumpt das Blut durch den Körper?", "Herz"],
    ["Welches Gas schützt die Erde vor UV-Strahlung?", "Ozon"],
    ["Welches ist das härteste natürliche Mineral?", "Diamant"],
    ["Wie heißt die äußere Gesteinsschicht der Erde, auf der wir leben?", "Erdkruste"],
    ["Welcher Farbstoff macht Blätter grün?", "Chlorophyll", ["Blattgrün"]],
    ["Wie heißt die wissenschaftliche Bezeichnung für den Menschen?", "Homo sapiens"],
    ["Was misst ein Barometer?", "Luftdruck", ["den Luftdruck"]],
    ["Was misst ein Thermometer?", "Temperatur", ["die Temperatur"]],
    ["Welcher Planet ist für seine großen Ringe bekannt?", "Saturn"],
    ["Wie viele Beine hat ein Insekt?", "6", ["sechs"]],
    ["Wie heißt der kleinste Knochen im menschlichen Körper?", "Steigbügel", ["Steigbuegel"]],
    ["Welches Organ produziert Insulin?", "Bauchspeicheldrüse", ["Bauchspeicheldruese", "Pankreas"]],
    ["Welche Kraft zieht Gegenstände zur Erde?", "Schwerkraft", ["Gravitation"]],
    ["In welcher Einheit misst man die Temperatur im Alltag?", "Grad Celsius", ["Celsius"]],
    ["Welcher Stoff entsteht, wenn Wasserstoff und Sauerstoff reagieren?", "Wasser"],
    ["Wie heißt der größte Planet unseres Sonnensystems?", "Jupiter"],
    ["Welche Schicht der Erde liegt direkt unter der Erdkruste?", "Erdmantel"]]
  ]
];

export const KATEGORIEN = KAT_RAW.map(([key, titel, untertitel, fragen]) => ({ key, titel, untertitel, typ: "text", fragen }));
export const KATEGORIE_TYPEN = Object.freeze(KATEGORIEN.map((k) => k.key));

// ---------- „Schätzfrage“ (Zahl, je näher desto mehr Punkte) ----------
const SCHAETZEN = [
  ["Wie viele Kilometer ist der Mond von der Erde entfernt?", 384400, "km"],
  ["Wie viele Einwohner hat Deutschland (ca.)?", 84000000, "Menschen"],
  ["Wie hoch ist der Mount Everest in Metern?", 8848, "m"],
  ["Wie viele Liter Wasser passen in eine Badewanne?", 150, "Liter"],
  ["Wie viele Knochen hat ein erwachsener Mensch?", 206, "Knochen"],
  ["Wie hoch ist der Berliner Fernsehturm in Metern?", 368, "m"],
  ["Wie viele Zähne hat ein Erwachsener?", 32, "Zähne"],
  ["Wie viele Spieler stehen bei einem Fußballspiel auf dem Platz?", 22, "Spieler"],
  ["Wie schnell ist ein Gepard in km/h?", 110, "km/h"],
  ["Wie viele Tage hat ein Jahr?", 365, "Tage"],
  ["Wie viele Stufen hat der Eiffelturm?", 1665, "Stufen"],
  ["Wie viele Liter Luft atmet ein Mensch pro Tag (ca.)?", 11000, "Liter"]
];

// Fragen einer Kategorie als einheitliche Objekte: { text, typ, answer[], loesung?, einheit }
export function kategorieFragen(key) {
  if (key === "leichte") {
    return EASY_QUESTIONS.map((q) => ({ text: q.text, typ: "text", answer: [q.answer, ...q.accept.slice(1)], loesung: null, einheit: "" }));
  }
  if (key === "schaetzen") {
    return SCHAETZEN.map(([text, ziel, einheit]) => ({ text, typ: "estimate", answer: [], loesung: ziel, einheit }));
  }
  const kat = KATEGORIEN.find((k) => k.key === key);
  if (!kat) return [];
  return kat.fragen.map(([text, answer, accept]) => ({ text, typ: "text", answer: [answer, ...(accept || [])], loesung: null, einheit: "" }));
}

export function shuffleCopy(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickKategorieFragen(key, count) {
  return shuffleCopy(kategorieFragen(key)).slice(0, count);
}

// ---------- Schätzen: Punkte nach Nähe ----------
export function estimatePoints(given, target) {
  const raw = String(given == null ? "" : given).replace(/[\s\u00a0\u202f]/g, "");
  const m = raw.match(/-?\d+(?:[.,]\d+)*/);
  if (!m) return 0;
  let t = m[0];
  const hasComma = t.includes(","), hasDot = t.includes(".");
  if (hasComma && hasDot) {
    // Deutsch (1.234,5) oder Englisch (1,234.5): der letzte Trenner ist das Komma.
    if (t.lastIndexOf(",") > t.lastIndexOf(".")) t = t.replace(/\./g, "").replace(",", ".");
    else t = t.replace(/,/g, "");
  } else if (hasComma || hasDot) {
    const parts = t.split(hasComma ? "," : ".");
    if (parts.length > 2) t = parts.join("");
    else if (parts[1].length === 3 && parts[0].length <= 3 && !/^-?0+$/.test(parts[0])) t = parts[0] + parts[1]; // Tausenderpunkt (384.400)
    else t = parts[0] + "." + parts[1];
  }
  const value = Number(t);
  if (!Number.isFinite(value)) return 0;
  const diff = Math.abs(value - target);
  if (diff > target * 0.25) return 0;
  const rel = diff / Math.max(1, Math.abs(target));
  if (diff === 0 || rel <= 0.02) return 500;
  if (rel <= 0.1) return 400;
  if (rel <= 0.25) return 250;
  return 0;
}

// ---------- Antworten prüfen ----------
export function checkShowAnswer(q, given) {
  if (q.typ === "estimate") return estimatePoints(given, q.loesung) > 0;
  const raw = String(given == null ? "" : given).trim();
  if (!raw || raw.length > 80) return false;
  const norm = (value) => String(value == null ? "" : value).toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "");
  const g = norm(raw);
  if (!g) return false;
  const answers = Array.isArray(q.answer) ? q.answer : (q.answer != null ? [q.answer] : []);
  for (const a of answers) {
    const n = norm(a);
    if (!n) continue;
    if (n === g) return true;
    if (/^-?\d+$/.test(n) && g.startsWith(n)) {
      const rest = g.slice(n.length);
      // „3 drei“ ist erlaubt, „30“ für die Lösung 3 nicht.
      if (!rest || /^[a-z]+$/.test(rest)) return true;
    }
  }
  return false;
}

// ---------- Rundenpunkte (Kandidaten, Quiz) ----------
// Punkte nach Antwortzeit: je schneller richtig, desto mehr. Keine runden Zahlen.
// Für alle gleich: Schüler und Lehrer bekommen für die gleiche Leistung gleich viel.
export function timePoints(takenMs, limitMs) {
  const limit = Math.max(1, Number(limitMs) || 1);
  const used = Math.max(0, Math.min(limit, Number(takenMs) || 0));
  const frac = used / limit; // 0 = sofort, 1 = genau am Zeitende
  return Math.max(23, Math.round(97 - 67 * frac));
}
export function roundPoints(q, given) {
  if (q.typ === "estimate") return estimatePoints(given, q.loesung);
  return checkShowAnswer(q, given) ? 100 : 0;
}

// ---------- Finale „Münzen oder nicht“ ----------
// state: { typ, loesung, answer, accept, chr, mod, coins } → reine Rechnung.
export function finaleApply(state, { chAnswer, modAnswer, zweifel }) {
  const q = state.typ === "estimate"
    ? { typ: "estimate", loesung: state.loesung }
    : { typ: "text", answer: [state.answer, ...(state.accept || [])] };
  const chOk = checkShowAnswer(q, chAnswer);
  const modOk = checkShowAnswer(q, modAnswer);
  let chr = state.chr, mod = state.mod, coins = state.coins;
  let coinUsed = false, modWrong = false;
  if (chOk) chr += 1;
  if (zweifel && coins > 0) {
    coinUsed = true;
    if (modOk) { mod += 1; coins -= 1; } else { modWrong = true; }
  } else {
    mod += 1; // nicht gezweifelt: der Moderator bekommt den Punkt sicher
  }
  return { chOk, modOk, chr, mod, coins, coinUsed, modWrong, zweifel: !!(zweifel && coinUsed) };
}

// Wer hat das Finale gewonnen? null = noch offen.
// Zuerst 5 Punkte gewinnt. Sind beide gleichzeitig bei 5, entscheiden die Münzen.
export function finaleWinner(chr, mod, coins) {
  // Keine Münzen mehr → der Moderator gewinnt immer.
  if (coins <= 0) return "teacher";
  if (chr >= FINALE_TARGET || mod >= FINALE_TARGET) {
    if (mod > chr) return "teacher";
    if (chr > mod) return "student";
    return "student"; // Gleichstand bei 5:5 mit Münzen → Herausforderer gewinnt.
  }
  return null;
}

// So lange darf der Herausforderer ohne Entscheidung lassen, dann darf der Host „nicht zweifeln“ auslösen.
export const FINALE_DECISION_FALLBACK_MS = 20000;

// ---------- Kategorien-Auswahl ----------
export const ALLOWED_KATS = Object.freeze([...KATEGORIE_TYPEN, "schaetzen"]);
export const KAT_DEFAULT_ORDER = ["schlau", "rechnen", "wort"];
export const KATEGORIE_LABEL = {
  leichte: "Die leichten Fünf",
  schaetzen: "Schätzfrage",
  ...Object.fromEntries(KATEGORIEN.map((k) => [k.key, k.titel]))
};
export const KAT_POOL = Object.freeze([
  ...KATEGORIEN.map((k) => ({ key: k.key, titel: k.titel, untertitel: k.untertitel })),
  { key: "schaetzen", titel: "Schätzfrage", untertitel: "Je näher dran, desto mehr Punkte (bis 500)" }
]);

// Liefert immer drei gültige Kategorien in Reihenfolge (fehlende werden mit Standard aufgefüllt).
export function normalizeOrder(order) {
  const out = [];
  if (Array.isArray(order)) for (const k of order) if (ALLOWED_KATS.includes(k) && !out.includes(k)) out.push(k);
  for (const k of [...KAT_DEFAULT_ORDER, ...ALLOWED_KATS]) if (out.length < 3 && !out.includes(k)) out.push(k);
  return out.slice(0, 3);
}

// Strenge Prüfung für die Host-Einstellung: genau drei verschiedene gültige Kategorien.
export function validateOrder(order) {
  if (!Array.isArray(order) || order.length !== 3) return null;
  const out = [];
  for (const k of order) {
    if (!ALLOWED_KATS.includes(k) || out.includes(k)) return null;
    out.push(k);
  }
  return out;
}

// Text der Musterlösung für die Anzeige.
export function solutionText(q) {
  if (!q) return "";
  if (q.typ === "estimate") {
    const n = Number(q.loesung).toLocaleString("de-DE");
    return q.einheit ? n + " " + q.einheit : n;
  }
  return q.answer && q.answer[0] ? q.answer[0] : "";
}
