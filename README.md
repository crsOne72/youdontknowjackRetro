# Du Hast Keinen Plan, Jack!

Das Quiz, bei dem dein Ego leidet. Installierbare PWA (Progressive Web App).

## Entwicklung

```bash
npm install
npm run dev
```

Öffne http://localhost:5173

## Produktions-Build

```bash
npm run build
```

Der Output liegt in `dist/`. Mit einem beliebigen Webserver hosten (z.B. `npx serve dist`).

## Vertonung (ElevenLabs TTS)

Kopiere `.env.example` nach `.env` und trage deine ElevenLabs-Daten ein:

```
VITE_ELEVENLABS_API_KEY=...
VITE_ELEVENLABS_VOICE_ID=...
```

Ohne diese Variablen läuft das Spiel wie bisher ohne Stimme.

## Installierbar machen (PWA)

1. **Build deployen** – Die App muss über HTTPS laufen (oder localhost für Tests).
2. **Desktop (Chrome/Edge)**: Adressleiste → Installieren-Symbol (Plus) klicken.
3. **Android**: Chrome → Menü → "Zum Startbildschirm hinzufügen".
4. **iOS Safari**: Teilen → "Zum Home-Bildschirm".

Die App läuft danach im Vollbild-Modus (standalone) wie eine native App.
