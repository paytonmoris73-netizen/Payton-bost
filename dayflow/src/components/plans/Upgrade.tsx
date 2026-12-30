import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, Touch, text } from '@/components/ui';
import { PLUS_FEATURES, PLUS_NAME, type PlusFeature } from '@/config/plans';
import { useTrack } from '@/services/usage';
import { colors, radius, space, type } from '@/theme/tokens';

export function PlusBadge() {
  return (
    <View style={s.badge}>
      <Text style={s.badgeText}>PLUS</Text>
    </View>
  );
}

/** Opens the plans screen about one feature. Only ever called from something the person tapped. */
export function useUpgrade() {
  const track = useTrack();
  return (feature: PlusFeature) => {
    track('plusFeatureTapped');
    router.push({ pathname: '/plans', params: { feature } });
  };
}

/** An inline explanation where a Plus feature would be. Never a popup. */
export function UpgradeCard({ feature }: { feature: PlusFeature }) {
  const open = useUpgrade();
  const f = PLUS_FEATURES[feature];
  return (
    <View style={s.card}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text style={[text.heading, { flex: 1 }]}>{f.title}</Text>
        <PlusBadge />
      </View>
      <Text style={text.label}>{f.pitch}</Text>
      <Touch onPress={() => open(feature)} style={s.link} accessibilityLabel={`See ${PLUS_NAME}`}>
        <Text style={[type.label, { color: colors.plus }]}>See {PLUS_NAME}</Text>
        <Icon name="chevron-forward" size={14} color={colors.plus} />
      </Touch>
    </View>
  );
}

const s = StyleSheet.create({
  badge: { borderRadius: radius.pill, borderWidth: 1, borderColor: colors.plusBorder, backgroundColor: colors.plusSoft, paddingHorizontal: space.sm, paddingVertical: 1 },
  badgeText: { ...type.caption, fontSize: 10, fontWeight: '700', letterSpacing: 1, color: colors.plus },
  card: { borderWidth: 1, borderColor: colors.plusBorder, backgroundColor: colors.plusSoft, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  link: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 36, alignSelf: 'flex-start' },
});
