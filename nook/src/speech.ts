/** Thin wrappers over the browser's native Web Speech API — real TTS/STT, no server, no key. */

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function recognitionSupported(): boolean {
  return typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function speak(
  text: string,
  opts: { rate?: number; voice?: SpeechSynthesisVoice; onEnd?: () => void; onBoundary?: (charIndex: number, charLength: number) => void } = {},
): void {
  if (!speechSupported()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(stripMarkdown(text));
  u.rate = opts.rate ?? 1;
  if (opts.voice) u.voice = opts.voice;
  u.onend = () => opts.onEnd?.();
  // Word-boundary events let the lesson player highlight the word currently
  // being spoken. Support is real but inconsistent across browsers (reliable
  // in Chrome/Edge, absent in most mobile Safari) — callers must treat the
  // absence of any boundary events as normal, not an error.
  if (opts.onBoundary) {
    u.onboundary = (e: SpeechSynthesisEvent) => {
      if (e.name === "word" || e.name === undefined) opts.onBoundary!(e.charIndex, e.charLength ?? 0);
    };
  }
  window.speechSynthesis.speak(u);
}

/** Resolves once the browser's voice list is populated (some browsers load it asynchronously). */
export function getVoicesAsync(): Promise<SpeechSynthesisVoice[]> {
  if (!speechSupported()) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);
  return new Promise((resolve) => {
    const handler = () => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices());
    };
    window.speechSynthesis.addEventListener("voiceschanged", handler);
    // Fallback in case the event never fires (some browsers never emit it).
    setTimeout(() => {
      window.speechSynthesis.removeEventListener("voiceschanged", handler);
      resolve(window.speechSynthesis.getVoices());
    }, 1000);
  });
}

export function pauseSpeech(): void {
  if (speechSupported()) window.speechSynthesis.pause();
}
export function resumeSpeech(): void {
  if (speechSupported()) window.speechSynthesis.resume();
}
export function stopSpeech(): void {
  if (speechSupported()) window.speechSynthesis.cancel();
}

function stripMarkdown(s: string): string {
  return s.replace(/[*_#`]/g, "").replace(/\n+/g, ". ");
}

export interface Recognizer {
  start: () => void;
  stop: () => void;
}

export function createRecognizer(onResult: (text: string) => void, onEnd?: () => void): Recognizer | null {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e: any) => {
    const text = e.results?.[0]?.[0]?.transcript;
    if (text) onResult(text);
  };
  rec.onend = () => onEnd?.();
  return { start: () => rec.start(), stop: () => rec.stop() };
}
