import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, TextInput, View } from 'react-native';
import { Header, IconButton, Screen, text } from '@/components/ui';
import { useConfirm } from '@/components/ui/Sheet';
import { useActions, useData } from '@/state/data';
import { useAccent } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';
import type { Note } from '@/types';

const AUTOSAVE_MS = 600;

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, ready } = useData('notes');
  const { newId } = useActions();
  const [freshId] = useState(newId);
  const existing = items.find((n) => n.id === id);
  // Stays mounted once shown, even as autosave changes the underlying list.
  const [initial, setInitial] = useState<Note | 'new' | null>(null);
  if (!initial && (id === 'new' || existing)) setInitial(existing ?? 'new');
  if (!initial) return <Screen><Header title={ready ? 'Note not found' : 'Loading…'} back /></Screen>;
  return <Editor id={initial === 'new' ? freshId : initial.id} initial={initial === 'new' ? null : initial} />;
}

function Editor({ id, initial }: { id: string; initial: Note | null }) {
  const { save, remove } = useActions();
  const confirm = useConfirm();
  const accent = useAccent();
  const [draft, setDraft] = useState({ title: initial?.title ?? '', body: initial?.body ?? '', folder: initial?.folder ?? '', pinned: initial?.pinned ?? false });
  const [saved, setSaved] = useState(!!initial);
  const latest = useRef(draft);
  const dirty = useRef(false);
  const created = useRef(!!initial);
  const deleted = useRef(false);
  const createdAt = useRef(initial?.createdAt ?? Date.now());

  const flush = useCallback(() => {
    if (!dirty.current || deleted.current) return;
    const d = latest.current;
    // Don't create blank notes.
    if (!created.current && !d.title.trim() && !d.body.trim()) return;
    created.current = true;
    dirty.current = false;
    save('notes', { id, ...d, folder: d.folder.trim(), createdAt: createdAt.current, updatedAt: Date.now() });
    setSaved(true);
  }, [id, save]);

  const change = (patch: Partial<typeof draft>) => {
    latest.current = { ...latest.current, ...patch };
    dirty.current = true;
    setDraft(latest.current);
    setSaved(false);
  };

  useEffect(() => {
    if (!dirty.current) return;
    const t = setTimeout(flush, AUTOSAVE_MS);
    return () => clearTimeout(t);
  }, [draft, flush]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && flush());
    return () => {
      sub.remove();
      flush();
    };
  }, [flush]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/notes'));

  return (
    <Screen scroll={false} edges="all">
      <Header
        title=""
        back
        right={
          <>
            <Text style={text.caption} accessibilityLiveRegion="polite">{saved ? 'Saved' : created.current || draft.title || draft.body ? 'Saving…' : ''}</Text>
            <IconButton icon={draft.pinned ? 'pin' : 'pin-outline'} color={draft.pinned ? accent.text : undefined} label={draft.pinned ? 'Unpin note' : 'Pin note'} onPress={() => change({ pinned: !draft.pinned })} />
            <IconButton icon="trash-outline" label="Delete note" onPress={() => confirm({ title: 'Delete this note?', choices: [{ label: 'Delete', danger: true, run: () => { deleted.current = true; if (created.current) remove('notes', id); back(); } }] })} />
          </>
        }
      />
      <TextInput accessibilityLabel="Note title" placeholder="Title" placeholderTextColor={colors.textMuted} style={s.title} value={draft.title} onChangeText={(title) => change({ title })} maxLength={200} autoFocus={!initial} />
      <View style={s.folder}>
        <TextInput accessibilityLabel="Folder" placeholder="Add to a folder…" placeholderTextColor={colors.textMuted} style={s.folderInput} value={draft.folder} onChangeText={(folder) => change({ folder })} maxLength={40} />
      </View>
      <TextInput accessibilityLabel="Note text" placeholder="Start writing…" placeholderTextColor={colors.textMuted} style={s.body} value={draft.body} onChangeText={(body) => change({ body })} multiline maxLength={100000} />
    </Screen>
  );
}

const s = StyleSheet.create({
  title: { ...type.display, outlineStyle: 'solid', outlineWidth: 0, lineHeight: undefined, color: colors.text, paddingVertical: space.sm },
  folder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  folderInput: { ...type.label, outlineStyle: 'solid', outlineWidth: 0, color: colors.textSoft, paddingVertical: space.sm },
  body: { ...type.body, outlineStyle: 'solid', outlineWidth: 0, fontSize: 17, lineHeight: 27, color: colors.text, flex: 1, textAlignVertical: 'top' },
});
