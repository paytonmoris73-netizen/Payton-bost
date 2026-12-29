/**
 * Voice through what the device already has; no paid service. Speech recognition needs a
 * development build (not Expo Go) or a browser that supports it, so it is loaded defensively.
 */
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

type Recognition = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

function recognizer(): Recognition | null {
  try {
    const module = (require('expo-speech-recognition') as typeof import('expo-speech-recognition')).ExpoSpeechRecognitionModule;
    return module.isRecognitionAvailable() ? module : null;
  } catch {
    return null;
  }
}

export const voiceAvailable = () => !!recognizer();

/** Who may hear the audio, shown before listening. */
export const VOICE_NOTICE = Platform.OS === 'web'
  ? 'Your browser turns speech into text, and may send the audio to its maker (for example Google or Apple).'
  : 'Your device turns speech into text, and may send the audio to Apple or Google.';

export interface Listening {
  /** Stops and discards what was heard. */
  cancel: () => void;
  stop: () => void;
}

export async function listen(on: { text: (t: string, final: boolean) => void; end: () => void; error: (message: string) => void }): Promise<Listening | null> {
  const module = recognizer();
  if (!module) {
    on.error('Voice input isn’t available here. You can type instead.');
    return null;
  }
  const permission = await module.requestPermissionsAsync();
  if (!permission.granted) {
    on.error('Microphone access is off. Allow it in your settings, or type instead.');
    return null;
  }
  let cancelled = false;
  const subs = [
    module.addListener('result', (e) => { if (!cancelled) on.text(e.results[0]?.transcript ?? '', e.isFinal); }),
    module.addListener('error', (e) => {
      if (!cancelled && e.error !== 'aborted') on.error(e.error === 'no-speech' ? 'I didn’t hear anything.' : e.error === 'network' ? 'Voice input needs a connection here. You can type instead.' : 'Voice input failed. You can type instead.');
    }),
    module.addListener('end', () => { subs.forEach((s) => s.remove()); on.end(); }),
  ];
  try {
    module.start({ interimResults: true, continuous: false, lang: Intl.DateTimeFormat().resolvedOptions().locale });
  } catch {
    subs.forEach((s) => s.remove());
    on.error('Voice input failed. You can type instead.');
    return null;
  }
  return { cancel: () => { cancelled = true; module.abort(); }, stop: () => module.stop() };
}

export function speak(text: string) {
  void Speech.stop();
  Speech.speak(text.replace(/[•“”]/g, '').slice(0, 800));
}
export const stopSpeaking = () => void Speech.stop();
