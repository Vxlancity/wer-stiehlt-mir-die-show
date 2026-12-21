# Wer stiehlt mir die Show? – Das Klassenzimmer-Quiz

Live-Quiz für die ganze Klasse, das komplett im Browser läuft – ohne Anmeldung und ohne eigenen Server.

**Spielen:** https://vxlancity.github.io/wer-stiehlt-mir-die-show/

## So funktioniert's

- Der Host erstellt die Show. Sein Browser-Tab ist das Studio.
- Die Klasse tritt per Code oder Link bei: bis zu drei Spieler (Schüler oder Lehrer), Zuschauer schauen extra zu.
- Die Verbindung läuft live über öffentliche MQTT-WebSockets (HiveMQ, EMQX, Mosquitto). Es werden kein Konto und kein Server gebraucht.
- Der Host-Tab muss geöffnet bleiben. Wird er neu geladen, endet der Raum und der Host erstellt eine neue Show.
- Die Rollen verteilt der Host in der Lobby: Spieler (Schüler gegen Lehrer) oder Zuschauer. Antworten werden immer getippt.

## Ablauf der Show

- **Runde 1:** „Die leichten Fünf“ – 5 Fragen, 25 Sekunden
- **Runde 2–4:** drei Kategorien – je 5 Fragen, 30 Sekunden, inklusive Schätzfragen (bis 500 Punkte)
- **Finale „Münzen oder nicht“:** der beste Kandidat gegen den Moderator, mit 3 Münzen und Ziel 5 Punkten
- Zuschauer spielen nicht mit. Nur sie bekommen die Live-Tafel: ein Vollbild mit 3D-Bühne und Rangliste, sofort und dauerhaft. Host und Spieler sehen keine Tafel.

## Dateien

- `index.html`, `style.css`, `app.js` – die Seite. `app.js` ist der minifizierte Build der lesbaren Quelle `public/app.js` aus dem Projekt.
- `engine.js`, `p2p.js`, `show-core.js`, `skins.js`, `tafel3d.js` – Spiellogik, Live-Verbindung, Show-Regeln, Pixel-Figuren, 3D-Bühne.
- Alles liegt im Wurzelverzeichnis, weil GitHub Pages direkt daraus veröffentlicht.

Lokal ausprobieren: einen beliebigen statischen Server im Ordner `repo/` starten, zum Beispiel `python -m http.server 8080`, und `http://localhost:8080/` öffnen.
