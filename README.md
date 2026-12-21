# Wer stiehlt mir die Show? – Das Klassenzimmer-Quiz

Live-Quiz für die ganze Klasse, das komplett im Browser läuft – ohne Anmeldung und ohne eigenen Server.

**Spielen:** https://vxlancity.github.io/wer-stiehlt-mir-die-show/

## So funktioniert's

- Der Host erstellt die Show. Sein Browser-Tab ist das Studio.
- Die Klasse tritt per Code oder Link bei: bis zu 30 Spieler (Schüler oder Lehrer), Zuschauer schauen extra zu.
- Die Verbindung läuft live über öffentliche MQTT-WebSockets (HiveMQ, EMQX, Mosquitto). Es werden kein Konto und kein Server gebraucht.
- Der Host-Tab muss geöffnet bleiben. Wird er neu geladen, endet der Raum und der Host erstellt eine neue Show.
- Die Rollen verteilt der Host in der Lobby: Spieler (Schüler gegen Lehrer) oder Zuschauer. Antworten werden immer getippt.

## Ablauf der Show

- **Runde 1:** „Die leichten Fünf“ – 5 Fragen, 25 Sekunden
- **Runde 2–4:** drei Kategorien – je 5 Fragen, 30 Sekunden. Der Host wählt drei aus 14 Themen: Besserwisser, Kopfrechnen, Wort-Salat, Dran riechen, Detektiv, Tierwelt, Weltreise, Zeitreise, Hitparade, Stadion, Tüfteln, English please, Natur & Wissenschaft und Schätzfrage.
- **Punkte:** Eine richtige Antwort gibt Punkte nach Antwortzeit: je schneller, desto mehr. Es gibt keine runden Zahlen wie 100, 200 oder 300. Schüler und Lehrer bekommen für die gleiche Leistung gleich viel. Schätzfragen geben Punkte nach Nähe zur Lösung. Die Punkte einer Frage erscheinen erst bei der Auflösung, nicht während der Frage.
- **Fair:** Die Teamwertung nutzt den Durchschnitt pro Spieler. So ist es egal, ob 15 Schüler gegen 1 Lehrer oder 1 Schüler gegen 1 Lehrer spielen.
- **Duell-Fragen:** In jeder Kategorie-Runde ist die letzte Frage ein Duell. Die besten Schüler und der beste Lehrer treten direkt gegeneinander an – nur die beiden antworten. Punkte gibt es wie überall nach Antwortzeit (Schätzfragen nach Nähe zur Lösung).
  Die Duell-Frage wird live auf der Tafel hervorgehoben (Duell-Effekt). Alle anderen sehen statt der Frage ein Sperrbild: „Schau an die Tafel!“ – nur die Zuschauer-Tafel zeigt die Frage.
- **Finale „Münzen oder nicht“:** der beste Kandidat gegen den Moderator, mit 3 Münzen und Ziel 5 Punkten
- Zuschauer spielen nicht mit. Nur sie bekommen die Live-Tafel: ein Vollbild mit 3D-Bühne und Rangliste, sofort und dauerhaft. Host und Spieler sehen keine Tafel.

## Show-Upgrade

- **Ton:** Effekte (Tick, Trommelwirbel, Fanfare, Konfetti-Knall) und leise Studio-Musik, komplett im Browser erzeugt. Der Knopf oben rechts schaltet den Ton aus.
- **Startseite:** Bühne mit 3D-Figuren, Laufband und einem kurzen Hinweis zur Show.
- **Reaktionen:** Fünf Emoji-Reaktionen – Spieler, Host und Zuschauer schicken sie live, sie schweben über den Bildschirm und die Live-Tafel.
- **Kommentare:** Die Show-Leitung kommentiert jede Auflösung mit einem kurzen Satz.
- **Finale:** Trommelwirbel bei der Entscheidung, Fanfare und Konfetti für den Sieger.

## Rechtliches

- `impressum.html` und `datenschutz.html` – Impressum und Datenschutzerklärung. Beide Seiten sind im Footer jeder Ansicht verlinkt.
- Keine Cookies, kein Tracking, keine externen Schriftarten. Schriften kommen als Systemschriften vom Gerät.
- Hosting: GitHub Pages, HTTPS erzwungen. Im Browser wird nur die Toneinstellung gespeichert (`localStorage`).

## Dateien

- `index.html`, `style.css`, `app.js` – die Seite. `app.js` ist der minifizierte Build der lesbaren Quelle `public/app.js` aus dem Projekt.
- `impressum.html`, `datenschutz.html` – Rechtstexte.
- `engine.js`, `p2p.js`, `show-core.js`, `skins.js`, `tafel3d.js`, `sound.js` – Spiellogik, Live-Verbindung, Show-Regeln, Pixel-Figuren, 3D-Bühne, Ton und Musik.
- Alles liegt im Wurzelverzeichnis, weil GitHub Pages direkt daraus veröffentlicht.

Lokal ausprobieren: einen beliebigen statischen Server im Ordner `repo/` starten, zum Beispiel `python -m http.server 8080`, und `http://localhost:8080/` öffnen.
