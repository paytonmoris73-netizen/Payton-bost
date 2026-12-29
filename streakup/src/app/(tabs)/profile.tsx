import { router, type Href } from 'expo-router';
import { Award, Ban, Bell, ChevronRight, CircleHelp, KeyRound, LogOut, Pencil, ShieldCheck, Sparkle, Inbox as Tray, Moon, CalendarCheck } from '@/components/icons';
import { StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Badge } from '@/components/Badge';
import { Button, Touch } from '@/components/Button';
import { Row } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { LevelBar } from '@/components/LevelBar';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';
import { ACHIEVEMENTS } from '@/domain/achievements';
import { backend } from '@/services';
import { useStore } from '@/store';
import { confirm, errorText, toast } from '@/store/ui';
import { color, space } from '@/theme';

const LINKS: { title: string; icon: typeof Bell; href: Href }[] = [
  { title: 'My challenges', icon: Tray, href: '/mine' },
  { title: 'Flex Days', icon: Moon, href: '/flex' },
  { title: 'Daily recap', icon: CalendarCheck, href: '/recap' },
  { title: 'Profile customization', icon: Pencil, href: '/settings/edit-profile' },
  { title: 'Account settings', icon: KeyRound, href: '/settings/account' },
  { title: 'Privacy settings', icon: ShieldCheck, href: '/settings/privacy' },
  { title: 'Notifications and rest days', icon: Bell, href: '/settings/notifications' },
  { title: 'Blocked users', icon: Ban, href: '/settings/blocked' },
  { title: 'Achievements', icon: Award, href: '/achievements' },
  { title: 'STREAKUP PLUS', icon: Sparkle, href: '/plus' },
  { title: 'Help and support', icon: CircleHelp, href: '/settings/help' },
];

export default function Profile() {
  const profile = useStore((s) => s.profile);
  const unlocked = useStore((s) => s.unlocked);
  const account = useStore((s) => s.account);
  const earned = ACHIEVEMENTS.filter((a) => unlocked[a.id]);
  const chosen = earned.filter((a) => profile.showcase.includes(a.id));
  const showcase = (chosen.length ? chosen : earned).slice(0, 3);

  const signOut = () => {
    const { auth } = backend(() => useStore.getState().circles);
    if (auth && account) {
      confirm({
        title: 'Sign out?',
        message: 'Synced progress stays in your account. Data on this device is cleared.',
        confirm: 'Sign out',
        onConfirm: () =>
          void (async () => {
            try {
              await useStore.getState().sync();
              if (useStore.getState().syncState === 'error') return toast('Couldn’t sync yet. Try again when you’re online.');
              await auth.signOut();
              useStore.getState().reset();
              router.replace('/onboarding');
            } catch (e) {
              toast(errorText(e));
            }
          })(),
      });
    } else {
      confirm({
        title: 'Sign out of this profile?',
        message: 'There’s no account in use, so signing out permanently erases the progress on this device.',
        confirm: 'Erase and sign out',
        destructive: true,
        onConfirm: () => {
          useStore.getState().reset();
          router.replace('/onboarding');
        },
      });
    }
  };

  return (
    <Screen tabbed>
      <Header title="Profile" />
      <Glass strong style={styles.card}>
        <Avatar name={profile.displayName} tone={profile.avatarColor} size={88} />
        <View style={{ alignItems: 'center' }}>
          <Text variant="title">{profile.displayName}</Text>
          <Text variant="caption">@{profile.username}</Text>
        </View>
        <Text style={{ textAlign: 'center' }}>{profile.bio || 'No bio yet.'}</Text>
        <Button small variant="secondary" icon={Pencil} label="Edit profile" onPress={() => router.push('/settings/edit-profile')} />
      </Glass>

      <LevelBar />

      <Section title="Achievement showcase">
        <Glass>
          {showcase.length ? (
            <View style={styles.showcase}>
              {showcase.map((a) => (
                <Touch key={a.id} onPress={() => router.push('/achievements')} accessibilityLabel={a.name} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
                  <Badge def={a} earned />
                  <Text variant="caption" style={{ textAlign: 'center' }}>{a.name}</Text>
                </Touch>
              ))}
            </View>
          ) : (
            <Text>Complete a mission to earn your first medal.</Text>
          )}
        </Glass>
      </Section>

      <Glass>
        {LINKS.map((l) => (
          <Row key={l.title} icon={l.icon} title={l.title} onPress={() => router.push(l.href)} right={<ChevronRight size={18} color={color.faint} />} />
        ))}
        <Row icon={LogOut} title="Sign out" onPress={signOut} last />
      </Glass>
      <Text variant="caption" tone="faint" style={{ textAlign: 'center' }}>Small wins. Real momentum.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: space.md, paddingVertical: space.xl },
  showcase: { flexDirection: 'row', justifyContent: 'space-around' },
});
