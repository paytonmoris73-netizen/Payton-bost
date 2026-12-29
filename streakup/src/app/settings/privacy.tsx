import { Lock } from 'lucide-react-native';
import { Notice, Toggle } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { backend } from '@/services';
import { useStore } from '@/store';

export default function PrivacySettings() {
  const privacy = useStore((s) => s.privacy);
  const ageBand = useStore((s) => s.profile.ageBand);
  const update = useStore((s) => s.updatePrivacy);
  const locked = ageBand === 'under13';
  const demo = backend(() => useStore.getState().circles).mode === 'demo';

  return (
    <Screen>
      <Header title="Privacy" back />
      <Text>Everything is off until you turn it on.</Text>
      {locked ? <Notice icon={Lock}>Public profiles are available from age 13.</Notice> : null}
      {demo && !locked ? <Notice icon={Lock}>Demo mode: nothing is published. These choices apply once an account is connected.</Notice> : null}
      <Glass>
        <Toggle title="Public profile" detail="Let others see your name and username" value={privacy.publicProfile} onChange={(publicProfile) => update({ publicProfile })} disabled={locked} />
        <Toggle title="Show my bio" value={privacy.showBio} onChange={(showBio) => update({ showBio })} disabled={locked || !privacy.publicProfile} />
        <Toggle title="Show my streak" value={privacy.showStreak} onChange={(showStreak) => update({ showStreak })} disabled={locked || !privacy.publicProfile} />
        <Toggle title="Show my showcase" value={privacy.showAchievements} onChange={(showAchievements) => update({ showAchievements })} disabled={locked || !privacy.publicProfile} last />
      </Glass>
      <Text variant="caption">Your completion history is never public. Circle members see your name, avatar colour and weekly challenge count.</Text>
    </Screen>
  );
}
