import { Text, View } from 'react-native';
import { Card, Header, Icon, Screen, text, type IconName } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

const DAYS: [string, IconName, number, number][] = [
  ['Tue', 'sunny', 68, 52], ['Wed', 'partly-sunny', 70, 54], ['Thu', 'partly-sunny', 72, 56], ['Fri', 'cloud', 66, 51], ['Sat', 'rainy', 61, 49],
];

export default function Weather() {
  return (
    <Screen>
      <Header title="Weather" back />
      <Card style={{ borderColor: colors.warning }}>
        <Text style={text.heading}>Sample data</Text>
        <Text style={text.label}>No weather service is connected yet. These numbers are not a forecast for your location.</Text>
      </Card>
      <View style={{ alignItems: 'center', paddingVertical: space.lg }}>
        <Icon name="sunny" size={64} color={colors.warning} />
        <Text style={{ fontSize: 56, fontWeight: '200', color: colors.text }}>72°</Text>
        <Text style={text.label}>Sunny · H 76° L 54°</Text>
      </View>
      <Card>
        {DAYS.map(([day, icon, hi, lo]) => (
          <View key={day} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 34 }}>
            <Text style={[text.label, { flex: 1 }]}>{day}</Text>
            <View style={{ flex: 1 }}><Icon name={icon} color={icon === 'sunny' || icon === 'partly-sunny' ? colors.warning : colors.textMuted} /></View>
            <Text style={text.label}>{hi}°  <Text style={text.caption}>{lo}°</Text></Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
