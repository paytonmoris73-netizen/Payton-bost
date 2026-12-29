import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Ticket } from 'lucide-react-native';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/Controls';
import { MissionControls } from '@/components/DailyDropCard';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { categoryById } from '@/data/categories';
import { LIBRARY } from '@/data/challenges';
import { useStore } from '@/store';
import { space } from '@/theme';

/** Opened from a shared link (streakup://relay/<id>). Completion is tracked like any challenge. */
export default function RelayInvite() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const onboarded = useStore((s) => s.profile.onboarded);
  const challenge = LIBRARY.find((c) => c.id === id?.toLowerCase());

  if (!onboarded) return <Redirect href={{ pathname: '/onboarding', params: { next: `/relay/${id}` } }} />;

  return (
    <Screen maxWidth={520}>
      <Header title="Challenge Relay" back />
      {challenge ? (
        <>
          <Text variant="overline" tone="violet">Someone passed you a challenge</Text>
          <Text variant="display">{challenge.title}</Text>
          <Text>{challenge.description}</Text>
          <Glass strong tint={categoryById(challenge.category).tint} style={{ gap: space.md }}>
            <MissionControls challenge={challenge} />
          </Glass>
          <Button variant="secondary" label="Go to Today" onPress={() => router.replace('/today')} />
        </>
      ) : (
        <EmptyState icon={Ticket} title="This invitation has expired" message="We couldn’t find that challenge." action={<Button label="Explore challenges" onPress={() => router.replace('/explore')} />} />
      )}
    </Screen>
  );
}
