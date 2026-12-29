import { useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Button, Touch } from '@/components/Button';
import { Field } from '@/components/Controls';
import { goBack, Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { validateProfile, type FieldErrors, type ProfileDraft } from '@/domain/validation';
import { useStore } from '@/store';
import { useRewards } from '@/store/hooks';
import { toast } from '@/store/ui';
import { AVATAR_COLORS, AVATAR_LEVELS, color, space } from '@/theme';

export default function EditProfile() {
  const profile = useStore((s) => s.profile);
  const level = useRewards().current.level;
  const [draft, setDraft] = useState<ProfileDraft>({ displayName: profile.displayName, username: profile.username, bio: profile.bio });
  const [tone, setTone] = useState(profile.avatarColor);
  const [errors, setErrors] = useState<FieldErrors<ProfileDraft>>({});
  const set = (key: keyof ProfileDraft) => (value: string) => {
    setDraft({ ...draft, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  };

  const save = () => {
    const found = validateProfile(draft);
    setErrors(found);
    if (Object.keys(found).length) return;
    useStore.getState().updateProfile({ displayName: draft.displayName.trim(), username: draft.username, bio: draft.bio.trim(), avatarColor: tone });
    toast('Profile saved');
    goBack();
  };

  return (
    <Screen>
      <Header title="Edit profile" back />
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Avatar name={draft.displayName} tone={tone} size={96} />
        <Text variant="caption">Your initials avatar</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md }}>
          {AVATAR_COLORS.map((a, i) => level >= AVATAR_LEVELS[i] && (
            <Touch key={i} onPress={() => setTone(i)} accessibilityLabel={`Avatar colour ${i + 1}`} accessibilityState={{ selected: tone === i }} aria-selected={tone === i} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: a, borderWidth: 3, borderColor: tone === i ? color.text : 'transparent' }} />
          ))}
        </View>
      </View>
      <Field label="Display name" value={draft.displayName} onChangeText={set('displayName')} maxLength={30} error={errors.displayName} hint="Avoid using your full name." />
      <Field label="Username" value={draft.username} onChangeText={(t) => set('username')(t.toLowerCase())} autoCapitalize="none" autoCorrect={false} maxLength={20} error={errors.username} />
      <Field label="Short bio" value={draft.bio} onChangeText={set('bio')} multiline maxLength={160} error={errors.bio} hint={`${draft.bio.length}/160`} />
      <Button label="Save profile" onPress={save} />
    </Screen>
  );
}
