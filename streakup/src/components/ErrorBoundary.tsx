import { TriangleAlert } from 'lucide-react-native';
import { View } from 'react-native';
import { color, space } from '@/theme';
import { Button } from './Button';
import { EmptyState } from './Controls';

export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, justifyContent: 'center', padding: space.xl }}>
      <EmptyState
        icon={TriangleAlert}
        title="That screen hit a problem"
        message={`Your progress is saved on this device. ${__DEV__ ? error.message : ''}`}
        action={<Button label="Try again" onPress={() => void retry()} />}
      />
    </View>
  );
}
