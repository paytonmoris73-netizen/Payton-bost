/**
 * Browser speech features. Nothing here fakes audio: if the browser lacks support the UI says so.
 * - Recognition uses the Web Speech API. In some browsers the browser vendor processes the audio on its servers.
 * - Synthesis uses speechSynthesis. LifeFlow never records or stores raw audio.
 */
interface RecognitionResultLike { isFinal: boolean; 0: { transcript: string } }
interface RecognitionEventLike { resultIndex: number; results: ArrayLike<RecognitionResultLike> }
export interface Recognizer {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecognizerCtor = new () => Recognizer;

const ctor = (): RecognizerCtor | undefined => {
  const w = window as unknown as { SpeechRecognition?: RecognizerCtor; webkitSpeechRecognition?: RecognizerCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export const recognitionSupported = () => typeof window !== "undefined" && !!ctor();
export const synthesisSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
export const createRecognizer = (): Recognizer | null => { const C = ctor(); return C ? new C() : null; };

export function recognitionErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed": case "service-not-allowed": return "Microphone access was blocked. Allow it in your browser's site settings, or type instead.";
    case "no-speech": return "I didn't hear anything. Try again, or type instead.";
    case "audio-capture": return "No microphone was found.";
    case "network": return "Speech recognition needs a network connection in this browser.";
    case "aborted": return "";
    default: return "Speech recognition failed. You can type instead.";
  }
}

/** Strips markdown so it reads naturally aloud. */
export function plainForSpeech(md: string): string {
  return md.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/^\s*[-*]\s+/gm, "").replace(/^\s*\d+[.)]\s+/gm, "").replace(/\s+/g, " ").trim();
}

export function listVoices(): SpeechSynthesisVoice[] {
  return synthesisSupported() ? window.speechSynthesis.getVoices() : [];
}

export function speak(text: string, opts: { rate: number; voiceURI: string; onStart?: () => void; onEnd?: () => void; onError?: () => void }) {
  if (!synthesisSupported()) { opts.onError?.(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plainForSpeech(text));
  u.rate = opts.rate;
  const v = listVoices().find((x) => x.voiceURI === opts.voiceURI);
  if (v) u.voice = v;
  u.onstart = () => opts.onStart?.();
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onError?.();
  window.speechSynthesis.speak(u);
}

export const pauseSpeech = () => synthesisSupported() && window.speechSynthesis.pause();
export const resumeSpeech = () => synthesisSupported() && window.speechSynthesis.resume();
export const stopSpeech = () => synthesisSupported() && window.speechSynthesis.cancel();
