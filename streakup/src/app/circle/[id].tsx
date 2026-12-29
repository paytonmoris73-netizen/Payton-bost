import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { Copy, Ellipsis, HandHeart, PartyPopper, Send, Sparkles, Trophy, Users } from '@/components/icons';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Button, IconButton, Touch } from '@/components/Button';
import { CircleCover, circleProgress } from '@/components/CircleParts';
import { Chip, EmptyState, ProgressBar } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen, Section } from '@/components/Screen';
import { Podium } from '@/components/Podium';
import { Text } from '@/components/Text';
import type { Member, ReactionKind } from '@/domain/types';
import { WEEKLY } from '@/domain/weekly';
import { backend } from '@/services';
import { selectMe, useStore } from '@/store';
import { confirm, errorText, toast } from '@/store/ui';
import { color, space } from '@/theme';

const REACTIONS: { id: ReactionKind; label: string; icon: typeof Sparkles }[] = [
  { id: 'cheer', label: 'Cheer', icon: PartyPopper },
  { id: 'spark', label: 'Spark', icon: Sparkles },
  { id: 'bravo', label: 'Bravo', icon: HandHeart },
];

const REPORT_REASONS = ['Unkind behaviour', 'Inappropriate name', 'Unsafe content', 'Something else'];

const backendMode = () => backend(() => useStore.getState().circles).mode;

const attempt = async (work: () => Promise<unknown>, done?: string) => {
  try {
    await work();
    if (done) toast(done);
  } catch (e) {
    toast(errorText(e));
  }
};

function MemberRow({ circleId, member, count, target }: { circleId: string; member: Member; count: number; target?: number }) {
  const me = useStore((s) => selectMe(s).uid);
  const mine = useStore((s) => s.circles.find((c) => c.id === circleId)?.reactions.find((r) => r.from === selectMe(s).uid && r.to === member.uid));
  const [menu, setMenu] = useState(false);
  const self = member.uid === me;

  return (
    <Glass style={{ gap: space.md }}>
      <View style={styles.member}>
        <Avatar name={member.name} tone={member.color} />
        <View style={{ flex: 1, gap: 5 }}>
          <Text variant="heading">{member.name}{self ? ' (you)' : ''}</Text>
          {target ? <ProgressBar value={count / target} /> : null}
          <Text variant="caption">{target ? `${Math.min(count, target)} of ${target} this week` : member.sample ? 'Demo stand-in, not a real person' : 'Member'}</Text>
        </View>
        {self ? null : <IconButton icon={Ellipsis} label={`Safety options for ${member.name}`} onPress={() => setMenu(!menu)} />}
      </View>
      {self ? null : (
        <View style={styles.wrap}>
          {REACTIONS.map((r) => (
            <Chip key={r.id} label={r.label} icon={r.icon} selected={mine?.kind === r.id} onPress={() => void attempt(() => useStore.getState().react(circleId, member.uid, r.id), `${r.label} sent`)} />
          ))}
        </View>
      )}
      {menu ? (
        <View style={styles.menu}>
          <Text variant="label">Report {member.name}</Text>
          <View style={styles.wrap}>
            {REPORT_REASONS.map((reason) => (
              <Chip
                key={reason}
                label={reason}
                onPress={() => {
                  setMenu(false);
                  void attempt(
                    () => useStore.getState().report(circleId, member.uid, reason),
                    backendMode() === 'demo' ? 'Demo mode: reports aren’t sent anywhere' : 'Report sent. Thank you.',
                  );
                }}
              />
            ))}
          </View>
          <Button
            small
            variant="danger"
            label={`Block ${member.name}`}
            onPress={() =>
              confirm({
                title: `Block ${member.name}?`,
                message: 'You won’t see each other’s reactions, and they’ll be hidden from your Circles. Undo this in Profile, Blocked users.',
                confirm: 'Block',
                destructive: true,
                onConfirm: () => void attempt(() => useStore.getState().setBlocked(member.uid, member.name, true), 'Blocked'),
              })
            }
          />
        </View>
      ) : null}
    </Glass>
  );
}

export default function CircleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const circle = useStore((s) => s.circles.find((c) => c.id === id));
  const blocked = useStore((s) => s.blocked);
  const me = useStore((s) => selectMe(s).uid);

  if (!circle) {
    return (
      <Screen>
        <Header title="Circle" back />
        <EmptyState icon={Users} title="Circle not found" message="You may have left it." action={<Button label="Your Circles" onPress={() => router.replace('/circles')} />} />
      </Screen>
    );
  }

  const hidden = new Set(blocked.map((b) => b.uid));
  const members = circle.members.filter((m) => !hidden.has(m.uid));
  const progress = circleProgress({ ...circle, members });
  const forMe = circle.reactions.filter((r) => r.to === me && !hidden.has(r.from));
  const invite = `Join my STREAKUP Circle “${circle.name}” with invite code ${circle.code}.`;

  return (
    <Screen>
      <Header title={circle.name} back />
      <Glass padded={false} strong>
        <CircleCover look={circle.appearance} style={{ padding: 20, gap: space.md }}>
          <View style={styles.avatars}>
            {members.slice(0, 6).map((m, i) => (
              <View key={m.uid} style={{ marginLeft: i ? -10 : 0 }}><Avatar name={m.name} tone={m.color} ring /></View>
            ))}
          </View>
          <Text variant="overline">Invite code</Text>
          <Text variant="display" style={{ letterSpacing: 6 }} selectable>{circle.code}</Text>
          <View style={styles.wrap}>
            <Button small variant="secondary" icon={Copy} label="Copy code" onPress={() => void Clipboard.setStringAsync(circle.code).then(() => toast('Code copied'))} />
            <Button small variant="secondary" icon={Send} label="Invite" onPress={() => void Share.share({ message: invite }).catch(() => Clipboard.setStringAsync(invite).then(() => toast('Invite copied')))} />
          </View>
        </CircleCover>
      </Glass>

      <Section title="This week together">
        {progress ? (
          <Glass style={{ gap: space.sm }}>
            <Text variant="heading">{progress.weekly.title}</Text>
            <Text variant="caption">{progress.weekly.description}</Text>
            <ProgressBar value={progress.ratio} tint={color.ice} />
            <Text variant="caption">{progress.done} of {progress.goal} across {members.length} {members.length === 1 ? 'member' : 'members'} · {progress.finished.length} finished</Text>
          </Glass>
        ) : circle.ownerId === me ? (
          <Glass style={{ gap: space.sm }}>
            <Text>Pick a goal for this week.</Text>
            {WEEKLY.filter((w) => w.metric === 'completions').slice(0, 4).map((w, i, all) => (
              <Touch key={w.id} onPress={() => void attempt(() => useStore.getState().startCircleWeekly(circle.id, w.id), `${w.title} started`)} style={[styles.goal, i === all.length - 1 && { borderBottomWidth: 0 }]}>
                <Text variant="heading">{w.title}</Text>
                <Text variant="caption">{w.description}</Text>
              </Touch>
            ))}
          </Glass>
        ) : (
          <Glass><Text>The Circle’s creator hasn’t started this week’s challenge yet.</Text></Glass>
        )}
      </Section>

      {progress && members.length > 1 && Object.values(progress.counts).some((n) => n > 0) ? (
        <Section title="This week’s podium">
          <Podium members={members} counts={progress.counts} me={me} />
        </Section>
      ) : null}

      <Section title="Shared achievements">
        <Glass style={{ gap: space.sm }}>
          {progress?.finished.length ? (
            progress.finished.map((m) => (
              <View key={m.uid} style={styles.member}>
                <Trophy size={18} color="#F1D98A" />
                <Text variant="label">{m.name} finished {progress.weekly.title}</Text>
              </View>
            ))
          ) : (
            <Text>Finished weekly goals show up here.</Text>
          )}
          {forMe.length ? <Text variant="caption" tone="ice">You’ve received {forMe.length} {forMe.length === 1 ? 'celebration' : 'celebrations'}.</Text> : null}
        </Glass>
      </Section>

      <Section title="Members">
        {members.map((m) => (
          <MemberRow key={m.uid} circleId={circle.id} member={m} count={progress?.counts[m.uid] ?? 0} target={progress?.weekly.target} />
        ))}
      </Section>

      {backendMode() === 'demo' && !circle.members.some((m) => m.sample) ? (
        <Button variant="secondary" label="Add sample members (demo preview)" onPress={() => useStore.getState().addSampleMembers(circle.id)} />
      ) : null}
      <Button
        variant="danger"
        label="Leave Circle"
        onPress={() =>
          confirm({
            title: `Leave ${circle.name}?`,
            message: 'Your personal progress is kept.',
            confirm: 'Leave',
            destructive: true,
            onConfirm: () => void attempt(async () => { await useStore.getState().leaveCircle(circle.id); router.replace('/circles'); }),
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  member: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  avatars: { flexDirection: 'row' },
  menu: { gap: space.sm, paddingTop: space.md, borderTopWidth: 1, borderTopColor: color.line },
  goal: { paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: color.line },
});
