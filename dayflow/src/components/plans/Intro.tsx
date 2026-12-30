import { Text, View } from 'react-native';
import { text } from '@/components/ui';
import { PLUS_FEATURES, type PlusFeature } from '@/config/plans';
import { usePlan } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';
import { planSummary } from './Chooser';

/** The top of the plans screen: what was tapped, or where you stand now. */
export function UpgradeIntro({ feature }: { feature?: PlusFeature }) {
  const plan = usePlan();
  const f = feature && !plan.plus ? PLUS_FEATURES[feature] : null;
  return (
    <View style={{ gap: space.xs }}>
      <Text style={[type.title, { color: colors.text }]} accessibilityRole="header">{f ? f.title : 'Choose what suits you'}</Text>
      <Text style={text.body}>{f ? `${f.pitch} It’s part of DAYFLOW Plus.` : planSummary(plan)}</Text>
    </View>
  );
}
