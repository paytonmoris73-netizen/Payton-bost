import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Field, IconButton, text } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { listen, VOICE_NOTICE, type Listening } from '@/services/voice';
import { colors, space } from '@/theme/tokens';

/** Text input with optional dictation. What's heard lands in the box for you to check before sending. */
export function Composer({ onSend, autoVoice }: { onSend: (text: string) => Promise<boolean> | void; autoVoice?: boolean }) {
  const toast = useToast();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const session = useRef<Listening | null>(null);
  const before = useRef('');

  const start = async () => {
    before.current = input;
    setListening(true);
    session.current = await listen({
      text: (heard) => setInput(heard),
      end: () => setListening(false),
      error: (m) => { setListening(false); toast(m); },
    });
  };
  const cancel = () => {
    session.current?.cancel();
    setInput(before.current);
    setListening(false);
  };
  useEffect(() => {
    if (autoVoice) void start();
    return () => session.current?.cancel();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    const value = input;
    if (!value.trim()) return;
    session.current?.stop();
    setInput('');
    if ((await onSend(value)) === false) setInput(value);
  };

  return (
    <View style={{ gap: space.xs }}>
      <Field
        label="Ask about your day…" value={input} onChangeText={setInput} onSubmitEditing={send} maxLength={5000} returnKeyType="send"
        right={
          <View style={{ flexDirection: 'row' }}>
            {listening
              ? <IconButton icon="close-circle-outline" label="Cancel voice input" color={colors.danger} onPress={cancel} />
              : <IconButton icon="mic-outline" label="Voice input" onPress={start} />}
            <IconButton icon="arrow-up-circle" label="Ask" onPress={send} />
          </View>
        }
      />
      {listening && <Text style={[text.caption, { color: colors.warning }]} accessibilityLiveRegion="polite">Listening… {VOICE_NOTICE}</Text>}
    </View>
  );
}
