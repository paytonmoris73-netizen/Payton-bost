import { router } from 'expo-router';
import { Compass } from 'lucide-react-native';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/Controls';
import { Header, Screen } from '@/components/Screen';

export default function NotFound() {
  return (
    <Screen>
      <Header title="Not found" back />
      <EmptyState icon={Compass} title="Nothing here" message="That link doesn’t lead anywhere in STREAKUP." action={<Button label="Go to Today" onPress={() => router.replace('/today')} />} />
    </Screen>
  );
}
