import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, Header, Icon, Screen, Touch, text, type IconName } from '@/components/ui';
import { PlusBadge } from '@/components/plans/Upgrade';
import { useConfirm } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/logic/validation';
import { logOut } from '@/services/auth';
import { clearSchedule } from '@/services/notifications';
import { clearLocalCache, useSync } from '@/state/data';
import { useAccent, usePlan, useSession } from '@/state/session';
import { colors, space, type } from '@/theme/tokens';

const ROWS: [string, IconName, string][] = [
  ['account', 'person-circle-outline', 'Profile & account'],
  ['notifications', 'notifications-outline', 'Notifications'],
  ['assistant', 'sparkles-outline', 'Assistant'],
  ['appearance', 'color-palette-outline', 'Appearance'],
  ['privacy', 'lock-closed-outline', 'Privacy & data'],
  ['subscription', 'card-outline', 'Subscription'],
  ['help', 'help-circle-outline', 'Help & support'],
];

export default function ProfileScreen() {
  const { user, profile } = useSession();
  const accent = useAccent();
  const confirm = useConfirm();
  const toast = useToast();
  const { pending } = useSync();
  const plan = usePlan();

  const signOut = () =>
    confirm({
      title: 'Sign out?',
      message: pending ? `${pending} change(s) haven’t synced. They stay on this device and upload next time you sign in here.` : undefined,
      choices: [{
        label: 'Sign out', danger: true, run: async () => {
          try {
            await clearSchedule();
            await logOut();
            await clearLocalCache(user!.uid);
          } catch (e) {
            toast(errorMessage(e));
          }
        },
      }],
    });

  return (
    <Screen>
      <Header title="Profile" back />
      <View style={s.hero}>
        <View style={[s.avatar, { backgroundColor: accent.soft, borderColor: accent.solid }]}>
          <Text style={[type.display, { color: colors.text }]}>{(profile?.name[0] ?? profile?.email[0] ?? '?').toUpperCase()}</Text>
        </View>
        <Text style={[type.title, { color: colors.text }]}>{profile?.name || 'Your profile'}</Text>
        <Text style={text.caption}>{profile?.email}</Text>
      </View>
      <Card style={{ paddingVertical: space.xs, gap: 0 }}>
        {ROWS.map(([key, icon, label]) => (
          <Touch key={key} style={s.row} accessibilityLabel={label} onPress={() => router.push({ pathname: '/settings/[section]', params: { section: key } })}>
            <Icon name={icon} />
            <Text style={[text.heading, { flex: 1 }]}>{label}</Text>
            {key === 'subscription' && (plan.plus ? <PlusBadge /> : <Text style={text.caption}>Free</Text>)}
            <Icon name="chevron-forward" size={16} color={colors.textMuted} />
          </Touch>
        ))}
      </Card>
      <Button title="Sign out" variant="danger" icon="log-out-outline" onPress={signOut} />
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.xs, paddingVertical: space.md },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 },
});
