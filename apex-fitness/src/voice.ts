/** Spoken coaching through the browser's speech synthesis, where available. */
export const voiceSupported = (): boolean => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

export function speak(text: string, interrupt = true): void {
  if (!voiceSupported()) return;
  try {
    if (interrupt) window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1;
    u.lang = "en-US";
    window.speechSynthesis.speak(u);
  } catch {
    /* speech unavailable: ignore */
  }
}

export function stopSpeaking(): void {
  try {
    if (voiceSupported()) window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}
