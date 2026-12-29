import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/ui/Backdrop';
import { BlockView } from '@/components/assistant/Blocks';
import { Composer } from '@/components/assistant/Composer';
import { Button, Chip, ChipRow, Empty, Field, Header, IconButton, Loading, text } from '@/components/ui';
import { Sheet, useConfirm } from '@/components/ui/Sheet';
import { stopSpeaking } from '@/services/voice';
import { useActions } from '@/state/data';
import { unsaved, useConversation } from '@/state/useConversation';
import { useAssistantContext } from '@/state/useAssistantContext';
import { colors, layout, radius, space } from '@/theme/tokens';

const QUICK = ['What’s happening today?', 'Plan my day', 'What should I focus on?', 'Organize my tasks', 'Summarize my week', 'What’s overdue?'];

export default function Conversation() {
  const params = useLocalSearchParams<{ id?: string; q?: string; voice?: string }>();
  const { context, ready: dataReady } = useAssistantContext();
  const { id, chat, ready, send, thinking, choose, setBlock, rename } = useConversation(params.id, context);
  const { remove } = useActions();
  const confirm = useConfirm();
  const inset = useSafeAreaInsets();
  const scroll = useRef<ScrollViewInstance>(null);
  const asked = useRef(false);
  const [renaming, setRenaming] = useState<string | null>(null);

  // A prompt tapped on the AI home is asked once, after saved data has loaded.
  useEffect(() => {
    if (!params.q || asked.current || !dataReady) return;
    asked.current = true;
    void send(params.q);
  }, [params.q, dataReady, send]);
  // Keep the conversation (not the prompt) in the address, so a reload reopens it without asking again.
  const started = !!chat;
  useEffect(() => { if (started && (!params.id || params.q)) router.setParams({ id, q: '', voice: '' }); }, [started, id, params.id, params.q]);
  useEffect(() => stopSpeaking, []);

  const erase = () =>
    confirm({
      title: 'Delete this conversation?', message: 'This removes its messages. Tasks and events it created stay.',
      choices: [{ label: 'Delete conversation', danger: true, run: () => { unsaved.delete(id); remove('chats', id); if (router.canGoBack()) router.back(); else router.replace('/ai'); } }],
    });

  const messages = chat?.messages ?? [];
  return (
    <KeyboardAvoidingView style={[s.root, { paddingTop: inset.top + space.sm }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Backdrop />
      <View style={s.column}>
        <Header title={chat?.title ?? 'New conversation'} back right={chat ? (
          <View style={{ flexDirection: 'row' }}>
            <IconButton icon="create-outline" label="Rename conversation" onPress={() => setRenaming(chat.title)} />
            <IconButton icon="trash-outline" label="Delete conversation" onPress={erase} />
          </View>
        ) : undefined} />
      </View>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={[s.column, { paddingVertical: space.md }]} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => messages.at(-1)?.role === 'assistant' && scroll.current?.scrollToEnd({ animated: false })}>
        {!ready || !dataReady ? <Loading /> : messages.length === 0 && <Empty icon="sparkles-outline" title="Ask about your day" hint="I follow set commands on your device and use only your own saved data." />}
        {messages.map((m) => m.role === 'user' ? (
          <Text key={m.id} style={s.mine} selectable>{m.text}</Text>
        ) : (
          <View key={m.id} style={{ gap: space.sm }}>
            <Text style={text.body} selectable>{m.text}</Text>
            {m.blocks?.map((block, i) => <BlockView key={i} block={block} context={context} onChange={(b) => setBlock(m.id, i, b)} onSay={send} onChoose={choose} />)}
          </View>
        ))}
        {thinking && <Loading />}
      </ScrollView>
      <View style={[s.column, { paddingBottom: inset.bottom + space.sm, paddingTop: space.sm }]}>
        <ChipRow>{QUICK.map((q) => <Chip key={q} label={q} onPress={() => void send(q)} />)}</ChipRow>
        {dataReady && <Composer onSend={send} autoVoice={params.voice === '1'} />}
      </View>
      <Sheet visible={renaming !== null} title="Rename conversation" onClose={() => setRenaming(null)}>
        <Field label="Conversation name" value={renaming ?? ''} onChangeText={setRenaming} maxLength={100} autoFocus />
        <Button title="Save name" disabled={!renaming?.trim()} onPress={() => { rename(renaming!); setRenaming(null); }} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  column: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center', paddingHorizontal: space.lg, gap: space.md },
  mine: { ...text.label, alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.glassStrong, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, overflow: 'hidden' },
});
