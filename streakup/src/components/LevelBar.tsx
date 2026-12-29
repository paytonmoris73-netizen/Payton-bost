import { router } from 'expo-router';
import { View } from 'react-native';
import { useRewards } from '@/store/hooks';
import { space } from '@/theme';
import { Touch } from './Button';
import { ProgressBar } from './Controls';
import { Glass } from './Glass';
import { Text } from './Text';

export function LevelBar() {
  const { points, current, next, toNext, progress } = useRewards();
  return (
    <Touch onPress={() => router.push('/level')} accessibilityLabel={`Level ${current.level}, ${current.name}, ${points} points`}>
      <Glass style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text variant="heading">Level {current.level} · {current.name}</Text>
          <Text variant="label">{points} pts</Text>
        </View>
        <ProgressBar value={progress} />
        <Text variant="caption">{next ? `${toNext} points to ${next.name}` : 'Top level reached'}</Text>
      </Glass>
    </Touch>
  );
}
