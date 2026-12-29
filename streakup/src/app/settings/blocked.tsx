import { Ban } from 'lucide-react-native';
import { Button } from '@/components/Button';
import { EmptyState, Row } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { useStore } from '@/store';
import { errorText, toast } from '@/store/ui';

export default function Blocked() {
  const blocked = useStore((s) => s.blocked);
  return (
    <Screen>
      <Header title="Blocked users" back />
      {blocked.length ? (
        <Glass>
          {blocked.map((b, i) => (
            <Row
              key={b.uid}
              title={b.name}
              last={i === blocked.length - 1}
              right={<Button small variant="secondary" label="Unblock" onPress={() => void useStore.getState().setBlocked(b.uid, b.name, false).then(() => toast(`${b.name} unblocked`)).catch((e) => toast(errorText(e)))} />}
            />
          ))}
        </Glass>
      ) : (
        <EmptyState icon={Ban} title="Nobody blocked" message="You can block someone from their card inside a Circle." />
      )}
    </Screen>
  );
}
