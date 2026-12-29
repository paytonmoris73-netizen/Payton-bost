import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import { Copy, ImageIcon, Lock, Send } from '@/components/icons';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { Wordmark } from '@/components/Brand';
import { Button } from '@/components/Button';
import { EmptyState, Notice, Segmented } from '@/components/Controls';
import { Header, Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { categoryById } from '@/data/categories';
import { relayCode, relayLink, relayMessage } from '@/domain/relay';
import { linkBaseUrl } from '@/services/config';
import { useStore } from '@/store';
import { useChallenge, useRewards } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';

const DESIGNS = [
  { id: 'graphite', label: 'Graphite', fill: '#15161A', level: 1 },
  { id: 'indigo', label: 'Indigo', fill: '#1D1C33', level: 1 },
  { id: 'slate', label: 'Slate', fill: '#16242E', level: 1 },
  { id: 'forest', label: 'Forest', fill: '#14261F', level: 3 },
  { id: 'plum', label: 'Plum', fill: '#2A1B2C', level: 5 },
];

export default function ShareChallenge() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallenge(id);
  const ageBand = useStore((s) => s.profile.ageBand);
  const [design, setDesign] = useState('graphite');
  const level = useRewards().current.level;
  const card = useRef<ComponentRef<typeof View>>(null);

  if (ageBand === 'under13' || !challenge || challenge.custom) {
    return (
      <Screen>
        <Header title="Challenge Relay" back />
        <EmptyState
          icon={Lock}
          title="Sharing isn’t available"
          message={ageBand === 'under13' ? 'Sharing opens at age 13.' : 'Only library challenges can be relayed until content review is set up.'}
          action={<Button label="Explore challenges" onPress={() => router.replace('/explore')} />}
        />
      </Screen>
    );
  }

  const link = relayLink(challenge.id, linkBaseUrl);
  const message = relayMessage(challenge.title, challenge.id, link);

  const copy = () => Clipboard.setStringAsync(message).then(() => toast('Invitation copied'));

  const invite = async () => {
    try {
      await Share.share({ message });
    } catch {
      // Browsers without the Web Share API.
      await copy();
    }
  };

  const shareImage = async () => {
    try {
      if (!(await Sharing.isAvailableAsync())) return toast('Image sharing isn’t available here');
      const uri = await captureRef(card, { format: 'png', quality: 1 });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share challenge card' });
    } catch {
      toast('Couldn’t create the image. Try sending the invitation instead.');
    }
  };

  return (
    <Screen maxWidth={480}>
      <Header title="Challenge Relay" subtitle="Pass it on to someone you know" back />
      <View ref={card} collapsable={false} style={[styles.card, { backgroundColor: DESIGNS.find((d) => d.id === design)!.fill }, level >= 6 && { borderColor: '#C9B57A', borderWidth: 2 }]}>
        <Wordmark size={15} />
        <View style={{ gap: space.sm }}>
          <Text variant="overline">{categoryById(challenge.category).label} · {challenge.minutes} min</Text>
          <Text variant="display">{challenge.title}</Text>
          <Text>{challenge.instructions}</Text>
        </View>
        <View style={styles.footer}>
          <Text variant="heading">Join me. Make today count.</Text>
          <Text variant="caption">Relay code {relayCode(challenge.id)}</Text>
        </View>
      </View>
      <Segmented value={design} onChange={setDesign} options={DESIGNS.filter((d) => level >= d.level)} />
      <Button icon={Send} label="Send invitation" onPress={() => void invite()} />
      {Platform.OS !== 'web' ? <Button variant="secondary" icon={ImageIcon} label="Share card as image" onPress={() => void shareImage()} /> : null}
      <Button variant="secondary" icon={Copy} label="Copy invitation" onPress={() => void copy()} />
      {link ? null : <Notice icon={Lock}>Web links aren’t configured, so invitations carry a relay code. Set EXPO_PUBLIC_LINK_BASE_URL to add links.</Notice>}
      <Text variant="caption">Only the challenge is shared. Your progress stays private.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden', padding: 24, gap: 36, borderWidth: 1, borderColor: color.lineStrong },
  footer: { borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.md, gap: 2 },
});
