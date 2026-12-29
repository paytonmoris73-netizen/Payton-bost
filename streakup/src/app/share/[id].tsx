import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import { Copy, Image as ImageIcon, Lock, Send } from 'lucide-react-native';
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
import { useChallenge } from '@/store/hooks';
import { toast } from '@/store/ui';
import { color, space } from '@/theme';

const DESIGNS = {
  aurora: ['#3A2A8C', '#15244A', '#0B0D14'],
  glacier: ['#14607A', '#1B2450', '#0B0D14'],
  ember: ['#6B2F5E', '#2A1C3F', '#0B0D14'],
} as const;

export default function ShareChallenge() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const challenge = useChallenge(id);
  const ageBand = useStore((s) => s.profile.ageBand);
  const [design, setDesign] = useState<keyof typeof DESIGNS>('aurora');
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
      <View ref={card} collapsable={false} style={styles.card}>
        <LinearGradient colors={[...DESIGNS[design]]} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        <Wordmark size={15} />
        <View style={{ gap: space.sm }}>
          <Text variant="overline" tone="ice">{categoryById(challenge.category).label} · {challenge.minutes} min</Text>
          <Text variant="display">{challenge.title}</Text>
          <Text>{challenge.levels.standard.mission}</Text>
        </View>
        <View style={styles.footer}>
          <Text variant="heading">Join me. Make today count.</Text>
          <Text variant="caption">Relay code {relayCode(challenge.id)}</Text>
        </View>
      </View>
      <Segmented value={design} onChange={setDesign} options={[{ id: 'aurora', label: 'Aurora' }, { id: 'glacier', label: 'Glacier' }, { id: 'ember', label: 'Ember' }]} />
      <Button icon={Send} label="Send invitation" onPress={() => void invite()} />
      {Platform.OS !== 'web' ? <Button variant="secondary" icon={ImageIcon} label="Share card as image" onPress={() => void shareImage()} /> : null}
      <Button variant="secondary" icon={Copy} label="Copy invitation" onPress={() => void copy()} />
      {link ? null : <Notice icon={Lock}>Web links aren’t configured, so invitations carry a relay code. Set EXPO_PUBLIC_LINK_BASE_URL to add links.</Notice>}
      <Text variant="caption">Only the challenge is shared. Your progress stays private.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, overflow: 'hidden', padding: 24, gap: 36, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.bg },
  footer: { borderTopWidth: 1, borderTopColor: color.line, paddingTop: space.md, gap: 2 },
});
