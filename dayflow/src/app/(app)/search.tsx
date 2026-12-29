import { router } from 'expo-router';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Chip, ChipRow, Empty, Field, Header, IconButton, Row, Screen, Section, type IconName } from '@/components/ui';
import { buildIndex, highlight, KINDS, search, snippet, type Entry, type Kind } from '@/logic/search';
import { recentSearches, useData } from '@/state/data';
import { useAccent, useSession } from '@/state/session';
import { colors, space } from '@/theme/tokens';

const ICONS: Record<Kind, IconName> = { task: 'checkbox-outline', note: 'document-text-outline', idea: 'bulb-outline', event: 'calendar-outline', routine: 'repeat-outline', list: 'list-outline', project: 'folder-open-outline' };

function open(e: Entry) {
  const id = e.id;
  if (e.kind === 'task') router.push({ pathname: '/task', params: { id } });
  else if (e.kind === 'note' || e.kind === 'idea') router.push({ pathname: '/note/[id]', params: { id } });
  else if (e.kind === 'event') router.push({ pathname: '/event', params: { id } });
  else if (e.kind === 'routine') router.push({ pathname: '/routine/[id]', params: { id } });
  else if (e.kind === 'list') router.push({ pathname: '/list/[id]', params: { id } });
  else router.push({ pathname: '/project/[id]', params: { id } });
}

function Marked({ value, query }: { value: string; query: string }) {
  const accent = useAccent();
  return <>{highlight(value, query).map((p, i) => (p.match ? <Text key={i} style={{ color: accent.text, backgroundColor: accent.soft }}>{p.text}</Text> : p.text))}</>;
}

export default function Search() {
  const uid = useSession().user!.uid;
  const tasks = useData('tasks').items, notes = useData('notes').items, events = useData('events').items;
  const routines = useData('routines').items, lists = useData('lists').items, projects = useData('projects').items;
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<Kind | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const deferred = useDeferredValue(query); // typing stays responsive with a lot of data

  const index = useMemo(() => buildIndex({ tasks, notes, events, routines, lists, projects }), [tasks, notes, events, routines, lists, projects]);
  const results = useMemo(() => search(index, deferred, kind), [index, deferred, kind]);
  const suggestions = useMemo(() => index.filter((e) => !kind || e.kind === kind).sort((a, b) => b.at - a.at).slice(0, 6), [index, kind]);

  useEffect(() => { void recentSearches.load(uid).then(setRecent); }, [uid]);

  const remember = (term: string) => {
    const t = term.trim();
    if (!t) return;
    const next = [t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 8);
    setRecent(next);
    void recentSearches.save(uid, next);
  };

  const typing = !!deferred.trim();
  return (
    <Screen scroll={false}>
      <Header title="Search" back />
      <Field label="Search everything" icon="search-outline" value={query} onChangeText={setQuery} autoFocus onSubmitEditing={() => remember(query)}
        right={query ? <IconButton icon="close" label="Clear search" onPress={() => setQuery('')} /> : undefined} />
      <ChipRow>
        <Chip label="All" active={!kind} onPress={() => setKind(null)} />
        {KINDS.map(([k, label]) => <Chip key={k} label={label} active={kind === k} onPress={() => setKind(k)} />)}
      </ChipRow>
      <FlatList
        data={typing ? results : suggestions}
        keyExtractor={(e) => `${e.kind}:${e.id}`}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        contentContainerStyle={{ paddingBottom: space.xxl }}
        ListHeaderComponent={!typing ? (
          <View style={{ gap: space.md }}>
            {recent.length > 0 && (
              <>
                <Section title="Recent searches" action="Clear" onAction={() => { setRecent([]); void recentSearches.save(uid, []); }} />
                <ChipRow>{recent.map((r) => <Chip key={r} label={r} onPress={() => setQuery(r)} />)}</ChipRow>
              </>
            )}
            {suggestions.length > 0 && <Section title="Recently added" />}
          </View>
        ) : undefined}
        ListEmptyComponent={<Empty icon="search-outline" title={typing ? 'No matches' : 'Nothing to search yet'} />}
        renderItem={({ item }) => (
          <Row
            icon={ICONS[item.kind]}
            label={`${item.kind}: ${item.title}`}
            title={<Marked value={item.title} query={deferred} />}
            subtitle={<Text style={{ color: colors.textMuted }}><Marked value={snippet(item.detail, deferred) || item.kind} query={deferred} /></Text>}
            onPress={() => { remember(query); open(item); }}
          />
        )}
      />
    </Screen>
  );
}
