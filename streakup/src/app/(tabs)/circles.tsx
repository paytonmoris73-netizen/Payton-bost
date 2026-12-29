import { router } from 'expo-router';
import { ChevronRight, Info, Lock, Users } from 'lucide-react-native';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { Button, Touch } from '@/components/Button';
import { CircleCover, circleProgress } from '@/components/CircleParts';
import { EmptyState, Field, Notice, ProgressBar, Segmented } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { normalizeCode, validateCircleName } from '@/domain/validation';
import { backend } from '@/services';
import { useStore } from '@/store';
import { errorText, toast } from '@/store/ui';
import { CIRCLE_LOOKS, color, space } from '@/theme';

function CircleForm() {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [name, setName] = useState('');
  const [look, setLook] = useState(0);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const problem = mode === 'create' ? validateCircleName(name) : normalizeCode(code).length !== 6 ? 'Invite codes are 6 characters.' : undefined;
    if (problem) return setError(problem);
    setBusy(true);
    setError(undefined);
    try {
      const store = useStore.getState();
      const circle = mode === 'create' ? await store.createCircle({ name, appearance: look }) : await store.joinCircle(code);
      setName('');
      setCode('');
      toast(mode === 'create' ? 'Circle created' : `You’re in ${circle.name}`);
      router.push(`/circle/${circle.id}`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Glass style={{ gap: space.md }}>
      <Segmented options={[{ id: 'create', label: 'Create' }, { id: 'join', label: 'Join with code' }]} value={mode} onChange={(m) => { setMode(m); setError(undefined); }} />
      {mode === 'create' ? (
        <>
          <Field label="Circle name" value={name} onChangeText={setName} maxLength={32} placeholder="Morning crew" error={error} />
          <View style={styles.looks}>
            {CIRCLE_LOOKS.map((_, i) => (
              <Touch key={i} onPress={() => setLook(i)} accessibilityLabel={`Appearance ${i + 1}`} accessibilityState={{ selected: look === i }} aria-selected={look === i} style={[styles.look, look === i && { borderColor: color.text }]}>
                <CircleCover look={i} style={{ flex: 1, borderRadius: 9 }} />
              </Touch>
            ))}
          </View>
        </>
      ) : (
        <Field label="Invite code" value={code} onChangeText={(t) => setCode(normalizeCode(t))} autoCapitalize="characters" autoCorrect={false} placeholder="ABC234" error={error} />
      )}
      <Button label={mode === 'create' ? 'Create Circle' : 'Join Circle'} busy={busy} onPress={() => void submit()} />
    </Glass>
  );
}

export default function Circles() {
  const ageBand = useStore((s) => s.profile.ageBand);
  const account = useStore((s) => s.account);
  const circles = useStore((s) => s.circles);
  const mode = backend(() => useStore.getState().circles).mode;
  const [refreshing, setRefreshing] = useState(false);

  const locked = ageBand === 'under13';
  const needsAccount = mode === 'firebase' && !account;

  const refresh = async () => {
    setRefreshing(true);
    try {
      await useStore.getState().refreshCircles();
    } catch (e) {
      toast(errorText(e));
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <Screen tabbed refreshControl={mode === 'firebase' ? <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={color.violet} /> : undefined}>
      <Header title="Circles" subtitle="Small groups, shared momentum" />
      {locked ? (
        <EmptyState icon={Lock} title="Circles open at 13" message="Your own challenges, streaks and badges are all yours to enjoy in the meantime." />
      ) : needsAccount ? (
        <EmptyState icon={Users} title="Sign in to use Circles" message="An account keeps your Circle membership across devices." action={<Button label="Sign in" onPress={() => router.push('/settings/account')} />} />
      ) : (
        <>
          {mode === 'demo' ? <Notice icon={Info}>Demo mode: Circles stay on this device. Inviting friends needs Firebase to be configured.</Notice> : null}
          {circles.length ? (
            circles.map((c) => {
              const progress = circleProgress(c);
              return (
                <Touch key={c.id} onPress={() => router.push(`/circle/${c.id}`)} accessibilityLabel={`${c.name} Circle`}>
                  <Glass padded={false}>
                    <CircleCover look={c.appearance} style={styles.cover}>
                      <View style={{ flex: 1 }}>
                        <Text variant="title">{c.name}</Text>
                        <Text variant="caption">{c.members.length} {c.members.length === 1 ? 'member' : 'members'}</Text>
                      </View>
                      <ChevronRight size={20} color={color.text} />
                    </CircleCover>
                    <View style={{ padding: space.lg, gap: 6 }}>
                      {progress ? <ProgressBar value={progress.ratio} /> : null}
                      <Text variant="caption">{progress ? `${progress.weekly.title}: ${progress.done} of ${progress.goal} together` : 'No challenge running this week'}</Text>
                    </View>
                  </Glass>
                </Touch>
              );
            })
          ) : (
            <EmptyState icon={Users} title="No Circles yet" message="Create one, or join a friend’s with their invite code." />
          )}
          <CircleForm />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  looks: { flexDirection: 'row', gap: space.sm },
  look: { flex: 1, height: 40, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', padding: 1 },
  cover: { flexDirection: 'row', alignItems: 'center', padding: space.lg, minHeight: 92 },
});
