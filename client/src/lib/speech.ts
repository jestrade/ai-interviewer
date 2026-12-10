const isSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

const MUTED_KEY = "speech_muted";

const readStoredMuted = () => {
  try {
    return localStorage.getItem(MUTED_KEY) === "true";
  } catch {
    return false;
  }
};

let muted = readStoredMuted();
const listeners = new Set<() => void>();

export const isSpeechMuted = () => muted;

/** Mutes or unmutes the interviewer's voice; muting also stops any speech in progress. */
export const setSpeechMuted = (value: boolean) => {
  if (value === muted) return;
  muted = value;
  try {
    localStorage.setItem(MUTED_KEY, String(value));
  } catch {
    // Storage unavailable (private mode): the setting lasts for this page only.
  }
  if (value) interruptSpeech();
  listeners.forEach((listener) => listener());
};

export const subscribeToSpeechMuted = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

type SpeechHandlers = { onStart?: () => void; onEnd?: () => void };

/** Reads `text` aloud, cancelling any speech already in progress. Does nothing while muted. */
export const speakText = (text: string, { onStart, onEnd }: SpeechHandlers = {}) => {
  if (muted || !text?.trim() || !isSupported()) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.9; // slightly slower for better comprehension
  utterance.pitch = 1;
  utterance.volume = 1;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.(); // also fires when the speech is cancelled
  window.speechSynthesis.speak(utterance);
};

export function interruptSpeech() {
  if (isSupported()) window.speechSynthesis.cancel();
}
