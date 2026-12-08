/** Thin wrappers over the browser's native Web Speech API — real TTS/STT, no server, no key. */

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function recognitionSupported(): boolean {
  return typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function speak(text: string, opts: { rate?: number; onEnd?: () => void } = {}): void {
  if (!speechSupported()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(stripMarkdown(text));
  u.rate = opts.rate ?? 1;
  u.onend = () => opts.onEnd?.();
  window.speechSynthesis.speak(u);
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
