import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { assistantName, externalConfigured } from '@/assistant';
import { Composer } from '@/components/assistant/Composer';
import { Button, Chip, Empty, Field, Header, IconButton, Loading, Row, Screen, Section, Wrap, text } from '@/components/ui';
import { formatRelative, greeting, toKey } from '@/logic/dates';
import { CHAT_PAGE, useChats } from '@/state/data';
import { useSession } from '@/state/session';

const PLANNING = ['Plan my day', 'Help me plan tomorrow', 'Plan my weekend', 'Make room for studying'];
const PROMPTS = ['Summarize my week', 'Organize my tasks', 'Build a morning routine', 'Help me plan a project', 'Find something on my calendar'];
const BRIEFINGS: [string, string][] = [['Morning briefing', 'morning briefing'], ['Evening recap', 'evening recap'], ['Weekly overview', 'weekly overview']];

const start = (params: { q?: string; voice?: string; id?: string } = {}) => router.push({ pathname: '/chat', params });

export default function AssistantHome() {
  const { profile, user } = useSession();
  const [max, setMax] = useState(CHAT_PAGE);
  const { items, ready, more } = useChats(max);
  const [query, setQuery] = useState('');
  const today = toKey(new Date());
  const name = (profile?.name || user?.displayName || '').split(' ')[0];

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q))) : items;
  }, [items, query]);

  return (
    <Screen>
      <Header title="DAYFLOW AI" icon="sparkles" right={<IconButton icon="settings-outline" label="Assistant settings" onPress={() => router.push({ pathname: '/settings/[section]', params: { section: 'assistant' } })} />} />
      <Text style={text.heading}>{greeting(new Date().getHours())}{name ? `, ${name}` : ''}.</Text>
      <Text style={text.caption}>{assistantName}: follows set commands on your device. Not an AI language model{externalConfigured ? '; an external provider can be switched on in settings' : ', and nothing is sent anywhere'}.</Text>
      <Composer onSend={(q) => { start({ q }); }} />
      <Button title="New conversation" variant="glass" icon="add" onPress={() => start()} />

      <Section title="Daily briefing" />
      <Wrap>{BRIEFINGS.map(([label, q]) => <Chip key={label} label={label} onPress={() => start({ q })} />)}</Wrap>
      <Section title="Quick planning" />
      <Wrap>{PLANNING.map((q) => <Chip key={q} label={q} onPress={() => start({ q })} />)}</Wrap>
      <Section title="Try asking" />
      <Wrap>{PROMPTS.map((q) => <Chip key={q} label={q} onPress={() => start({ q })} />)}</Wrap>

      <Section title="Recent conversations" />
      {items.length > 0 && <Field label="Search conversations" icon="search" value={query} onChangeText={setQuery} />}
      {!ready && !items.length ? <Loading />
        : !shown.length ? <Empty icon="chatbubbles-outline" title={query ? 'No matching conversations' : 'No conversations yet'} />
        : shown.map((c) => <Row key={c.id} title={c.title} subtitle={formatRelative(toKey(new Date(c.updatedAt)), today)} label={`conversation: ${c.title}`} onPress={() => start({ id: c.id })} />)}
      {more && <Button title="Show older conversations" variant="text" onPress={() => setMax((m) => m + CHAT_PAGE)} />}
    </Screen>
  );
}
