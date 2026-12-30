import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { IconButton, Touch, text } from '@/components/ui';
import { PLUS_NAME } from '@/config/plans';
import { useNetworkBanner } from '@/services/ads';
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
 * The only advertising in DAYFLOW: one labelled space on the dashboard for Free accounts. On phones it
 * holds an AdMob banner when one is set up, allowed and loaded; otherwise DAYFLOW's own promotion.
 */
export function AdSlot() {
  const plan = usePlan();
  // Waits for the server's answer, so a subscriber never sees (or loads) an ad.
  if (!plan.known || plan.plus) return null;
  return <FreeAd />;
}

function FreeAd() {
  const [width, setWidth] = useState(0);
  const banner = useNetworkBanner(width);
  const upgrade = useUpgrade();
  const track = useTrack();
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} testID="ad-slot">
      {banner ? (
        // No close button or other controls against a network ad: they invite accidental taps.
        <View style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.sm }}>
          <Text style={s.label}>Ad</Text>
          {banner}
        </View>
      ) : (
        <View style={s.card}>
          <Touch style={{ flex: 1 }} onPress={() => { track('adTapped'); upgrade('noAds'); }} accessibilityLabel={`Ad from DAYFLOW: Try ${PLUS_NAME}`}>
            <Text style={s.label}>Ad · DAYFLOW</Text>
            <Text style={text.heading}>Try {PLUS_NAME}</Text>
            <Text style={text.caption}>See your trends and plan the whole weekend at once.</Text>
          </Touch>
          <IconButton icon="close" label="Hide this ad" color={colors.textMuted} onPress={() => setHidden(true)} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.borderStrong, borderRadius: radius.md, padding: space.md },
  label: { ...type.caption, fontSize: 10, letterSpacing: 1, color: colors.textMuted },
});
