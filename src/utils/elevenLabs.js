/**
 * ElevenLabs Text-to-Speech
 * API-Key und Voice-ID via Umgebungsvariablen: VITE_ELEVENLABS_API_KEY, VITE_ELEVENLABS_VOICE_ID
 */

const API_KEY = import.meta.env.VITE_ELEVENLABS_API_KEY;
const VOICE_ID = import.meta.env.VITE_ELEVENLABS_VOICE_ID;

let currentAudio = null;
let abortController = null;

export function isElevenLabsConfigured() {
  return !!(API_KEY && VOICE_ID);
}

/**
 * Spricht den Text über die ElevenLabs API.
 * Bricht laufende Wiedergabe und in-flight Fetch ab.
 * @param {string} text - Zu sprechender Text
 * @param {object} opts - Optionen (onEnd, onError)
 * @returns {{ stop: () => void }} - stop() bricht die Wiedergabe ab
 */
export async function speak(text, { onEnd, onError } = {}) {
  if (!text?.trim()) {
    onEnd?.();
    return { stop: () => {} };
  }
  if (!isElevenLabsConfigured()) {
    onEnd?.();
    return { stop: () => {} };
  }

  // Vorherigen Request und Wiedergabe abbrechen
  if (abortController) abortController.abort();
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }

  abortController = new AbortController();
  const signal = abortController.signal;

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      {
        signal,
        method: "POST",
        headers: {
          "xi-api-key": API_KEY,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.4,
            similarity_boost: 0.8,
          },
        }),
      }
    );

    abortController = null;
    if (signal.aborted) return { stop: () => {} };

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`ElevenLabs: ${res.status} ${err}`);
    }

    const blob = await res.blob();
    if (signal.aborted) return { stop: () => {} };

    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentAudio = audio;

    audio.onended = () => {
      URL.revokeObjectURL(url);
      currentAudio = null;
      onEnd?.();
    };

    audio.onerror = (e) => {
      URL.revokeObjectURL(url);
      currentAudio = null;
      onError?.(e);
      onEnd?.();
    };

    await audio.play();

    return {
      stop: () => {
        audio.pause();
        audio.src = "";
        URL.revokeObjectURL(url);
        currentAudio = null;
      },
    };
  } catch (err) {
    if (err.name === "AbortError") return { stop: () => {} };
    abortController = null;
    console.warn("ElevenLabs TTS:", err);
    onError?.(err);
    onEnd?.();
    return { stop: () => {} };
  }
}

/**
 * Spricht mehrere Texte nacheinander (Queue).
 * Wartet jeweils auf das Ende der vorherigen Wiedergabe.
 */
export function speakQueue(texts, { onComplete, onError } = {}) {
  if (!texts?.length) {
    onComplete?.();
    return;
  }
  const [first, ...rest] = texts;
  speak(first, {
    onEnd: () => {
      if (rest.length) {
        speakQueue(rest, { onComplete, onError });
      } else {
        onComplete?.();
      }
    },
    onError,
  });
}

export function stopSpeaking() {
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
}
