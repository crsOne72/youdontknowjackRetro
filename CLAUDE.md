# Entwicklung

Der aktuelle Einstiegspunkt ist index.html mit game/app.js. Der Browser und der optionale Raumserver teilen sich game/rules.js. Anleitung und Betriebsgrenzen stehen in README.md.

Node.js 20 oder neuer. npm test prüft Regeln und Server. npm run build generiert die auslieferbaren Dateien. npm run dev baut und startet die Anwendung. Nach einem Build prüft node game/browser-check.js die Oberfläche mit einem installierten Chromium-Browser (CHROME_BIN).