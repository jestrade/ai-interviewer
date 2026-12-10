import { useSyncExternalStore } from "react";
import { isSpeechMuted, setSpeechMuted, subscribeToSpeechMuted } from "@/lib/speech";

/** The interviewer's mute setting, shared by every component that reads it. */
export const useSpeechMuted = () => {
  const muted = useSyncExternalStore(subscribeToSpeechMuted, isSpeechMuted);
  return [muted, setSpeechMuted] as const;
};
