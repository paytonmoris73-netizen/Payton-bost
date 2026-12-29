import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { Member } from '@/domain/types';
import { color, space } from '@/theme';
import { Avatar } from './Avatar';
import { Glass } from './Glass';
import { Text } from './Text';

const HEIGHTS = [96, 70, 52];
const METAL = ['#E6D3A0', '#C9CCD4', '#C79C80'];

/** This week's top three in a Circle. Equal counts share a place. */
export function Podium({ members, counts, me }: { members: Member[]; counts: Record<string, number>; me: string }) {
  const ranked = members.filter((m) => counts[m.uid] > 0).sort((a, b) => counts[b.uid] - counts[a.uid] || a.name.localeCompare(b.name)).slice(0, 3);
  const place = (m: Member) => ranked.findIndex((other) => counts[other.uid] === counts[m.uid]);
  // Second on the left, first in the middle, third on the right.
  const order = [ranked[1], ranked[0], ranked[2]].filter((m): m is Member => !!m);
  return (
    <Glass style={styles.card}>
      <View style={styles.row}>
        {order.map((m, i) => {
          const p = place(m);
          return (
            <Animated.View key={m.uid} entering={FadeInDown.delay(i * 90)} style={styles.column} accessible accessibilityLabel={`Place ${p + 1}: ${m.name}, ${counts[m.uid]} completed`}>
              <Avatar name={m.name} tone={m.color} size={p === 0 ? 58 : 48} />
              <Text variant="label" numberOfLines={1}>{m.uid === me ? 'You' : m.name}</Text>
              <Text variant="caption">{counts[m.uid]} done</Text>
              <View style={[styles.block, { height: HEIGHTS[p], borderTopColor: METAL[p] }]}>
                <Text variant="title" style={{ color: METAL[p] }}>{p + 1}</Text>
              </View>
            </Animated.View>
          );
        })}
      </View>
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { paddingBottom: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  column: { flex: 1, alignItems: 'center', gap: 4 },
  block: { alignSelf: 'stretch', marginTop: space.sm, borderTopWidth: 3, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: color.glassStrong, alignItems: 'center', justifyContent: 'center', borderColor: color.line },
});
