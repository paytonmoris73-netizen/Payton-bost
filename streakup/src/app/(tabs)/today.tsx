import { router } from 'expo-router';
import { Bell, Compass, Moon, Plus, Send, Sparkles } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Mark } from '@/components/Brand';
import { Button, IconButton, Touch } from '@/components/Button';
import { ChallengeCard } from '@/components/ChallengeCard';
import { EmptyState } from '@/components/Controls';
import { DailyDropCard } from '@/components/DailyDropCard';
import { Glass } from '@/components/Glass';
import { Momentum } from '@/components/Momentum';
import { Screen, Section, useWide } from '@/components/Screen';
import { Text } from '@/components/Text';
import { greeting, longDate } from '@/domain/dates';
import { findChallenge, useStore } from '@/store';
import { useDailyDrop, useStats } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';

export default function Today() {
  const wide = useWide();
  const { today, stats, week } = useStats();
  const drop = useDailyDrop();
  const profile = useStore((s) => s.profile);
  const unread = useStore((s) => s.inbox.some((i) => !i.read));
  const active = useStore((s) => s.active);
  const custom = useStore((s) => s.custom);
  const completions = useStore((s) => s.completions);

  const todays = completions.filter((c) => c.dateKey === today);
  const mine = [...active.map((a) => a.challengeId), ...custom.map((c) => c.id)]
    .filter((id, i, all) => id !== drop.id && all.indexOf(id) === i)
    .map((id) => findChallenge(custom, id))
    .filter((c) => !!c)
    .slice(0, 4);

  const actions = [
    { label: 'Create', icon: Plus, go: () => router.push('/create') },
    { label: 'Explore', icon: Compass, go: () => router.push('/explore') },
    { label: 'Invite', icon: Send, go: () => router.push(`/share/${drop.custom ? 'fo-single' : drop.id}`) },
  ];

  const rest = () => {
    if (useStore.getState().toggleRestToday()) toast(stats.restToday ? 'Rest day removed' : 'Rest day set. Your streak is safe.');
    else toast(stats.restToday ? 'Change weekly rest days in Profile, Notifications' : 'You’ve used both rest days this week');
  };

  const main = (
    <View style={{ gap: space.xl }}>
      <DailyDropCard challenge={drop} />
      <Section title="Daily momentum" action={stats.doneToday ? null : <Button small variant="ghost" icon={Moon} label={stats.restToday ? 'Resting today' : 'Rest today'} onPress={rest} />}>
        <Momentum stats={stats} week={week} />
      </Section>
    </View>
  );

  const side = (
    <View style={{ gap: space.xl }}>
      <Section title="Your challenges">
        {mine.length ? (
          mine.map((c) => <ChallengeCard key={c.id} challenge={c} done={todays.some((t) => t.challengeId === c.id)} />)
        ) : (
          <EmptyState icon={Sparkles} title="Room for more" message="Challenges you start or create appear here." action={<Button small variant="secondary" label="Find a challenge" onPress={() => router.push('/explore')} />} />
        )}
      </Section>
      <View style={styles.actions}>
        {actions.map(({ label, icon: Icon, go }) => (
          <Touch key={label} onPress={go} style={{ flex: 1 }} accessibilityLabel={label === 'Invite' ? 'Invite friends' : `${label} challenges`}>
            <Glass style={styles.action}>
              <Icon size={20} color={color.violet} />
              <Text variant="label">{label}</Text>
            </Glass>
          </Touch>
        ))}
      </View>
      <Section title="Daily recap">
        <Glass style={{ gap: space.sm }}>
          {todays.length ? (
            <>
              <Text variant="heading">{todays.length} {todays.length === 1 ? 'mission' : 'missions'}, {todays.reduce((n, c) => n + c.minutes, 0)} minutes well spent</Text>
              {todays.map((c) => <Text key={c.id} variant="caption">{c.title} · {c.level}</Text>)}
            </>
          ) : (
            <Text>Nothing logged yet today. Whenever you’re ready, a quick one counts.</Text>
          )}
        </Glass>
      </Section>
    </View>
  );

  return (
    <Screen tabbed maxWidth={wide ? 1040 : 640}>
      <View style={styles.header}>
        <Mark size={40} />
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1}>
            {greeting(new Date().getHours())}{profile.displayName === 'You' ? '' : `, ${profile.displayName.split(' ')[0]}`}
          </Text>
          <Text variant="caption">{longDate(today)}</Text>
        </View>
        <IconButton icon={Bell} label={unread ? 'Notifications, unread' : 'Notifications'} badge={unread} onPress={() => router.push('/inbox')} />
        <Touch onPress={() => router.push('/profile')} accessibilityLabel="Your profile">
          <Avatar name={profile.displayName} tone={profile.avatarColor} />
        </Touch>
      </View>
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.xl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.15 }}>{main}</View>
          <View style={{ flex: 1 }}>{side}</View>
        </View>
      ) : (
        <>{main}{side}</>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
});
