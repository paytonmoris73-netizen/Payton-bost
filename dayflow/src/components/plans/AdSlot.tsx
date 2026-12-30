import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton, Touch, text } from '@/components/ui';
import { PLUS_NAME } from '@/config/plans';
import { useTrack } from '@/services/usage';
import { usePlan } from '@/state/session';
import { colors, radius, space, type } from '@/theme/tokens';
import { useUpgrade } from './Upgrade';

export interface Ad {
  sponsor: string;
  title: string;
  body: string;
  onPress: () => void;
}

/*
 * The only advertising in DAYFLOW: one labelled card on the dashboard for Free accounts.
 * No ad network is connected, so it shows DAYFLOW's own promotion. A network would replace
 * `useAd`, and would need a consent prompt before it loads anything.
 */
function useAd(): Ad {
  const upgrade = useUpgrade();
  return { sponsor: 'DAYFLOW', title: `Try ${PLUS_NAME}`, body: 'See your trends and plan the whole weekend at once.', onPress: () => upgrade('noAds') };
}

export function AdSlot() {
  const plan = usePlan();
  const ad = useAd();
  const track = useTrack();
  const [hidden, setHidden] = useState(false);
  // Waits for the server's answer, so a subscriber never sees an ad flash by.
  if (!plan.known || plan.plus || hidden) return null;
  return (
    <View style={s.card} testID="ad-slot">
      <Touch style={{ flex: 1 }} onPress={() => { track('adTapped'); ad.onPress(); }} accessibilityLabel={`Ad from ${ad.sponsor}: ${ad.title}`}>
        <Text style={s.label}>Ad · {ad.sponsor}</Text>
        <Text style={text.heading}>{ad.title}</Text>
        <Text style={text.caption}>{ad.body}</Text>
      </Touch>
      <IconButton icon="close" label="Hide this ad" color={colors.textMuted} onPress={() => setHidden(true)} />
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.borderStrong, borderRadius: radius.md, padding: space.md },
  label: { ...type.caption, fontSize: 10, letterSpacing: 1, color: colors.textMuted },
});
