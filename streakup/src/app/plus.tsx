import { Check, ChartLine, LayoutTemplate, Palette, ShieldOff, SlidersHorizontal } from 'lucide-react-native';
import { View } from 'react-native';
import { Button } from '@/components/Button';
import { Row } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { confirm } from '@/store/ui';
import { color, space } from '@/theme';

const PLANNED = [
  { icon: Palette, title: 'Additional themes' },
  { icon: ChartLine, title: 'Advanced analytics' },
  { icon: SlidersHorizontal, title: 'Extra customization' },
  { icon: LayoutTemplate, title: 'More challenge templates' },
  { icon: ShieldOff, title: 'Ad-free experience' },
];

const FREE = ['Daily Drop and every challenge', 'Streaks, rest days and full history', 'Achievements and Circles', 'All accessibility support'];

export default function Plus() {
  return (
    <Screen>
      <Header title="STREAKUP PLUS" subtitle="Optional extras, later" back />
      <Glass strong tint={color.violet}>
        {PLANNED.map((p, i) => <Row key={p.title} icon={p.icon} title={p.title} detail="Planned" last={i === PLANNED.length - 1} />)}
      </Glass>
      <Section title="Always free">
        <Glass style={{ gap: space.md }}>
          {FREE.map((f) => (
            <View key={f} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
              <Check size={18} color={color.success} />
              <Text variant="label">{f}</Text>
            </View>
          ))}
        </Glass>
      </Section>
      <Button label="Check availability" onPress={() => confirm({ title: 'Not on sale yet', message: 'Purchases aren’t configured in this build. Nothing can be bought or charged.' })} />
      <Text variant="caption" style={{ textAlign: 'center' }}>Streaks and progress will never be something you pay to restore.</Text>
    </Screen>
  );
}
