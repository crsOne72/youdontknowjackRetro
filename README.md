# Nachtschicht Quizclub

Ein deutschsprachiges Wissensspiel mit 48 eigens zusammengestellten Fragen. Jede Partie zieht sechs Kategorien und eine zusätzliche Finalfrage. Das Spiel läuft ohne Anmeldung, externe Schriftarten, Tracking oder kostenpflichtige Sprachdienste.

## Spielen

| Variante | Ablauf |
| --- | --- |
| Soloshow | Sieben Fragen, 25 Sekunden je Frage oder freie Bedenkzeit. Nach jeder Frage lässt sich die Partie unterbrechen. |
| Tageschallenge | Gleicher Fragenmix und gleiche Antwortreihenfolge für alle am selben UTC-Kalendertag. Wiederholungen sind möglich. |
| Sofaduell | Zwei bis vier Menschen an einem Gerät. Alle beantworten dieselbe Frage nacheinander und sehen die Lösung zusammen. |
| Live-Studio | Zwei bis acht Menschen an eigenen Geräten. Auf derselben Serveradresse Raum eröffnen oder mit sechsstelliger Nummer beitreten. Alle haben pro Frage gemeinsam 30 Sekunden. |

Der Grundwert steigt von 500 bis 1.000 Punkten. Im Finale sind es 1.500. Ab drei Treffern in Serie kommen für jede weitere richtige Antwort einschließlich des dritten Treffers 200 Punkte dazu. Der einmalige Verdoppler verdoppelt den Grundwert. Eine falsche Antwort mit Einsatz zieht den Grundwert ab. Ein Timeout beendet die Serie und verbraucht keinen Verdoppler. Bei gleichem Endstand teilen sich die Führenden den Sieg.

## Start mit Node.js 20 oder neuer

```sh
npm run dev
```

Öffne **http://localhost:5173**. Zum gemeinsamen Spielen im WLAN öffnen alle die LAN-Adresse des Rechners mit Port 5173. Die Firewall muss eingehende Verbindungen auf diesem Port zulassen. Das Spiel benötigt keine npm-Pakete. Nach Quellcodeänderungen den Entwicklungsbefehl neu starten.

## Veröffentlichung

```sh
npm test
npm run build
npm start
```

Für alle vier Modi einen dauerhaft laufenden Node-Prozess hinter HTTPS betreiben. Der Port kommt aus `PORT`, die Bindadresse aus `HOST`. Alternativ:

```sh
docker build -t nachtschicht .
docker run --rm -p 5173:5173 nachtschicht
```

Ein statischer Webserver kann den Inhalt von `dist/` auch unter einem Unterpfad ausliefern. Dort stehen Solo, Tageschallenge und Sofaduell zur Verfügung. Live-Räume benötigen die mitgelieferte Node-Anwendung. Für eine Offline-Partie die App zuerst unter HTTPS oder auf localhost öffnen, damit der Service Worker die Dateien speichern kann.

## Bedienung und Daten

Antworten per Klick, Touch oder Zifferntaste 1 bis 4. Für lokale Spiele sind Vorlesen über die Geräte-Sprachausgabe und freies Tempo verfügbar. Stimme und Aussprache hängen vom Gerät ab. Lokaler Spielstand und die letzten Soloergebnisse verbleiben im Browser. Beim erneuten Öffnen lässt sich eine laufende Partie fortsetzen. Während einer laufenden Zeitfrage zählt die Uhr weiter.

Der Server bestimmt Frist, Annahme der ersten Antwort und Wertung. Andere Stimmen werden erst nach der Auflösung sichtbar. Ein Raumtoken in der jeweiligen Registerkarte erlaubt die Rückkehr nach einem Neuladen. Die Spielleitung schaltet zwischen den Runden weiter. Beendet sie den Raum, endet er für alle. Raumdaten leben im Arbeitsspeicher einer einzelnen Serverinstanz und verfallen nach zwei Stunden ohne Aktivität. Ein Serverneustart beendet laufende Partien.

## Aufbau und Release-Abnahme

- `game/questions.js` enthält Fragen, Optionen und kurze Erläuterungen.
- `game/rules.js` teilt Fragenziehung, Joker und Wertung zwischen Browser und Server.
- `game/app.js` enthält lokale Spielphasen, Geräteeinstellungen und Live-Ansichten.
- `game/server.js` liefert die gebaute App aus und verwaltet Räume.
- `game/build.js` erzeugt Web-App, App-Symbole und Offline-Cache.
- `game/quiz.test.js` prüft Regeln, Räume und eine vollständige Partie über HTTP.

Vor einem breiten öffentlichen Start stehen ein moderierter Spieltest mit Zielgruppe, echte iOS-/Android-Gerätetests einschließlich Unterbrechungen, ein Lasttest für die gewählte Hosting-Größe sowie die Prüfung der Anbieter- und Datenschutzhinweise für den konkreten Betreiber aus. Für öffentlich beworbene Räume am vorgeschalteten Webserver Anfragebegrenzungen einrichten. Für mehrere Serverinstanzen gemeinsam genutzten Raumzustand ergänzen. Der Stand ist ein Release Candidate.
