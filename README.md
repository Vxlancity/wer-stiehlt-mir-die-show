# Wer stiehlt mir die Show? – Das Klassenzimmer-Quiz

Live spielbar auf GitHub Pages: **https://vxlancity.github.io/wer-stiehlt-mir-die-show/**

Das Quiz läuft komplett im Browser – ohne Server und ohne Anmeldung. Der Host-Tab ist das Studio, die Klasse tritt per Code oder Link bei (bis zu 30 Spielplätze, Zuschauer extra).

- `index.html`, `style.css`, `app.js` – die Seite (`app.js` ist der minifizierte Build der lesbaren Quelle `public/app.js` aus dem Projekt)
- `engine.js`, `p2p.js`, `show-core.js`, `skins.js`, `tafel3d.js` – Spiellogik, Live-Verbindung über öffentliche MQTT-WebSockets, Show-Regeln, Pixel-Figuren, 3D-Bühne
