# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server at localhost:5173
npm run build     # Production build → dist/
npm run preview   # Preview production build locally
```

No test runner or linter is configured.

## Environment

Requires a `.env` file with ElevenLabs credentials for TTS:
```
VITE_ELEVENLABS_API_KEY=...
VITE_ELEVENLABS_VOICE_ID=...
```
TTS degrades gracefully if not configured.

## Architecture

This is a single-page React PWA — a German-language "You Don't Know Jack"-style quiz game.

**Component structure** (all in `src/`):
- `YouDontKnowJack.jsx` — monolithic main component (~994 lines), contains all game logic, state, and inline styles
- `App.jsx` — thin wrapper, just renders `YouDontKnowJack`
- `utils/elevenLabs.js` — TTS queue/abort logic via ElevenLabs API
- `index.css` — minimal global resets; all component styles are inline

**Game state machine** (controlled by `phase` state variable):
```
title → intro → category → question → result → [loops back to category]
                                         ↓ (after 7 rounds)
                              jackattack_intro → jackattack → gameover
```

**Data is hardcoded in `YouDontKnowJack.jsx`:**
- `QUESTION_BANK` — 21 questions with category, answers, correct index, point value, host commentary
- `JA_PAIRS` — 6 clue-answer pairs for the Jack Attack speed round
- Host dialogue arrays for different game events (correct/wrong/timeout/intro)

**Scoring:**
- Regular questions: base value + time bonus (30% of remaining time × base) + streak bonus (50% if 2+ streak)
- Wrong answer: −50% of question value; timeout: 0 points, streak reset
- Jack Attack: +$2,000 correct / −$1,000 wrong

**PWA config** (`vite.config.js`): `registerType: 'autoUpdate'`, Workbox caches static assets, standalone display mode.
