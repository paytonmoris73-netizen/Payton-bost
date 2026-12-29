import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Card, Chip, ChipRow, Empty, Field, Header, Icon, IconButton, Loading, Screen, text, useTabSpace } from '@/components/ui';
import { filterNotes } from '@/logic/notes';
import { useData } from '@/state/data';
import { useAccent } from '@/state/session';
import { space } from '@/theme/tokens';
import type { Note } from '@/types';

const NoteCard = memo(function NoteCard({ note }: { note: Note }) {
  const accent = useAccent();
  return (
    <Card onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.id } })} label={`Open ${note.title || 'Untitled'}`}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <Text style={[text.heading, { flex: 1 }]} numberOfLines={1}>{note.title || 'Untitled'}</Text>
        {note.pinned && <Icon name="pin" size={15} color={accent.text} />}
      </View>
      {!!note.body && <Text style={text.label} numberOfLines={3}>{note.body}</Text>}
      <Text style={text.caption}>{new Date(note.updatedAt).toLocaleDateString()}{note.folder ? ` · ${note.folder}` : ''}</Text>
    </Card>
  );
});

export default function Notes() {
  const tabSpace = useTabSpace();
  const { items, ready } = useData('notes');
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState<string | null>(null);
  const folders = useMemo(() => [...new Set(items.map((n) => n.folder).filter(Boolean))].sort(), [items]);
  const active = folder && folders.includes(folder) ? folder : null;
  const shown = useMemo(() => filterNotes(items, query, active), [items, query, active]);

  return (
    <Screen scroll={false}>
      <Header title="Notes" icon="document-text" right={<IconButton icon="add" label="New Note" onPress={() => router.push('/note/new')} />} />
      <Field label="Search notes" icon="search-outline" value={query} onChangeText={setQuery} />
      {folders.length > 0 && (
        <ChipRow>
          <Chip label="All" active={!active} onPress={() => setFolder(null)} />
          {folders.map((f) => <Chip key={f} label={f} active={active === f} onPress={() => setFolder(f)} />)}
        </ChipRow>
      )}
      <View style={{ flex: 1 }}>
        {!ready ? <Loading /> : (
          <FlatList
            data={shown}
            keyExtractor={(n) => n.id}
            renderItem={({ item }) => <NoteCard note={item} />}
            ListEmptyComponent={<Empty icon="document-text-outline" title={items.length ? 'No matching notes' : 'No notes yet'} hint="Ideas, lists, class notes — all searchable." />}
            contentContainerStyle={{ gap: space.md, paddingBottom: 90 + space.lg + tabSpace }}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>
    </Screen>
  );
}
