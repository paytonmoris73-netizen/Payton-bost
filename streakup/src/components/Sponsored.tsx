import { View } from 'react-native';
import type { AgeBand } from '@/domain/types';
import { Glass } from './Glass';
import { Text } from './Text';
import { Button } from './Button';

/**
 * Advertising is off in this build. A sponsored card may only appear once every one of
 * these is true; the flags are deliberately constants so nothing can switch them on remotely.
 */
const SPONSORSHIP = { enabled: false, adNetworkConfigured: false, consentCollected: false };

export const canShowSponsored = (ageBand: AgeBand | null) =>
  SPONSORSHIP.enabled && SPONSORSHIP.adNetworkConfigured && SPONSORSHIP.consentCollected && ageBand === 'adult';

export function SponsoredChallenge({ sponsor, title, description, onOpen }: { sponsor: string; title: string; description: string; onOpen: () => void }) {
  return (
    <Glass>
      <View style={{ gap: 6 }}>
        <Text variant="overline" tone="faint">Sponsored · {sponsor}</Text>
        <Text variant="heading">{title}</Text>
        <Text>{description}</Text>
        <Button small variant="secondary" label="View challenge" onPress={onOpen} style={{ alignSelf: 'flex-start' }} />
      </View>
    </Glass>
  );
}
