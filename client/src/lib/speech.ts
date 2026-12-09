const isSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

type SpeechHandlers = { onStart?: () => void; onEnd?: () => void };

/** Reads `text` aloud, cancelling any speech already in progress. */
export const speakText = (text: string, { onStart, onEnd }: SpeechHandlers = {}) => {
  if (!text?.trim() || !isSupported()) return;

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

export const interruptSpeech = () => {
  if (isSupported()) window.speechSynthesis.cancel();
};
