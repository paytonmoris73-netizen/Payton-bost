import { useState, type ReactNode } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { Button, Icon, Touch, text } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { annualPerMonth, annualSaving, COMPARISON, money, NOT_YET, PLUS_NAME, PRICES, type Cell, type Period } from '@/config/plans';
import { attempt, billing } from '@/services/billing';
import { useTrack } from '@/services/usage';
import { usePlan } from '@/state/session';
import { colors, radius, space, type } from '@/theme/tokens';
import { PlusBadge } from './Upgrade';

const MANAGE = { app_store: 'https://apps.apple.com/account/subscriptions', play: 'https://play.google.com/store/account/subscriptions' } as const;

export function planSummary(plan: ReturnType<typeof usePlan>) {
  const date = plan.until ? new Date(plan.until).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  if (plan.state === 'active') return `You have ${PLUS_NAME}. It renews on ${date}.`;
  if (plan.state === 'cancelled') return `You have ${PLUS_NAME} until ${date}. It won’t renew.`;
  if (plan.state === 'grace') return `Your renewal payment didn’t go through. ${PLUS_NAME} stays on until ${date} while the store retries.`;
  if (plan.state === 'expired') return `${PLUS_NAME} ended on ${date}. Everything you made is still here.`;
  return 'You’re on DAYFLOW Free.';
}

function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <View style={s.segments} accessibilityRole="tablist" accessibilityLabel={label}>
      {options.map(([key, name]) => (
        <View key={key} style={{ flex: 1 }}>
          <Touch onPress={() => onChange(key)} accessibilityRole="button" accessibilityState={{ selected: value === key }} accessibilityLabel={name} style={[s.segment, value === key && { backgroundColor: colors.text }]}>
            <Text style={[type.label, { color: value === key ? colors.bg : colors.textSoft }]}>{name}</Text>
          </Touch>
        </View>
      ))}
    </View>
  );
}

function Mark({ value, plus, plan }: { value: Cell; plus?: boolean; plan: string }) {
  return (
    <View style={s.cell} accessibilityLabel={`${plan}: ${value === true ? 'included' : value === false ? 'not included' : value}`}>
      {typeof value === 'string' ? <Text style={[type.caption, { color: plus ? colors.plus : colors.textSoft, textAlign: 'center' }]}>{value}</Text>
        : <Icon name={value ? 'checkmark' : 'remove'} size={16} color={value ? (plus ? colors.plus : colors.success) : colors.textMuted} />}
    </View>
  );
}

function Compare() {
  const [show, setShow] = useState<'all' | 'plus' | 'free'>('all');
  return (
    <View style={{ gap: space.md }}>
      <Text style={[type.title, { color: colors.text }]} accessibilityRole="header">Compare features</Text>
      <Segments label="Show plans" value={show} onChange={setShow} options={[['all', 'All'], ['plus', 'Plus'], ['free', 'Free only']]} />
      {COMPARISON.map((g) => (
        <View key={g.group} style={{ gap: space.xs }}>
          <Text style={text.heading}>{g.group}</Text>
          <Text style={text.caption}>{g.hint}</Text>
          <View style={s.table}>
            <View style={s.tableRow}>
              <View style={{ flex: 1 }} />
              {show !== 'free' && <Text style={[s.cell, s.column, { color: colors.plus }]}>Plus</Text>}
              {show !== 'plus' && <Text style={[s.cell, s.column]}>Free</Text>}
            </View>
            {g.rows.map(([name, free, plus], i) => (
              <View key={name} style={[s.tableRow, i % 2 === 0 && { backgroundColor: colors.glass }]}>
                <Text style={[text.label, { flex: 1 }]}>{name}</Text>
                {show !== 'free' && <Mark value={plus} plus plan="Plus" />}
                {show !== 'plus' && <Mark value={free} plan="Free" />}
              </View>
            ))}
          </View>
        </View>
      ))}
      <Text style={text.caption}>Not included yet, on either plan: {NOT_YET.join(', ')}.</Text>
    </View>
  );
}

/** Both plans, side by side, with the price and renewal terms next to the button. */
export function PlanChooser({ freeAction, intro }: { freeAction: { title: string; onPress: () => void }; intro?: ReactNode }) {
  const plan = usePlan();
  const toast = useToast();
  const track = useTrack();
  const [period, setPeriod] = useState<Period>('annual');
  const [busy, setBusy] = useState(false);
  const price = `${money(PRICES[period].amount)} ${period === 'annual' ? 'a year' : 'a month'}`;

  const run = async (kind: 'purchase' | 'restore') => {
    if (busy) return;
    setBusy(true);
    if (kind === 'purchase') track('upgradeTapped');
    toast(await attempt(() => (kind === 'purchase' ? billing.purchase(period) : billing.restore()), () => plan.plus, kind));
    setBusy(false);
  };
  const manage = () => {
    const link = plan.store === 'app_store' || plan.store === 'play' ? MANAGE[plan.store] : null;
    if (link) void Linking.openURL(link).catch(() => toast('Open your store account to manage subscriptions.'));
    else toast(plan.plus ? 'Manage this subscription where you bought it.' : 'There’s no subscription on this account to manage.');
  };

  return (
    <View style={{ gap: space.lg }}>
      {intro}
      {!billing.available && (
        <View style={s.preview} accessibilityRole="alert">
          <Icon name="construct-outline" color={colors.warning} />
          <Text style={[text.label, { flex: 1 }]}>Development preview: purchases aren’t set up, so nothing can be bought or charged. Prices shown are proposed.</Text>
        </View>
      )}
      <Segments label="Billing period" value={period} onChange={setPeriod} options={[['monthly', 'Monthly'], ['annual', 'Annual']]} />

      <View style={[s.card, s.plusCard]}>
        <View style={s.cardTop}>
          <Text style={[type.title, { color: colors.text, flex: 1 }]}>Plus</Text>
          <View style={s.recommended}><Text style={s.recommendedText}>Recommended</Text></View>
        </View>
        <Text style={[type.display, { color: colors.plus }]}>{money(PRICES[period].amount)}<Text style={text.label}> {period === 'annual' ? '/ year' : '/ month'}</Text></Text>
        <Text style={text.caption}>{period === 'annual' ? `About ${annualPerMonth()} a month, ${annualSaving()}% less than paying monthly for a year.` : `Or ${money(PRICES.annual.amount)} a year, ${annualSaving()}% less.`}</Text>
        <Text style={text.label}>Everything in Free, plus advanced analytics, weekend and week planning, more themes, premium routines, unlimited shared lists and no ads.</Text>
        {plan.plus
          ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}><PlusBadge /><Text style={[text.label, { flex: 1 }]}>{planSummary(plan)}</Text></View>
          : (
            <Touch onPress={() => void run('purchase')} disabled={busy} accessibilityLabel={`Get Plus for ${price}`} style={s.buy}>
              <Text style={[type.heading, { color: colors.bg }]}>Get Plus for {price}</Text>
            </Touch>
          )}
      </View>

      <View style={s.card}>
        <Text style={[type.title, { color: colors.text }]}>Free</Text>
        <Text style={[type.title, { color: colors.textSoft }]}>$0<Text style={text.label}> forever</Text></Text>
        <Text style={text.label}>A complete everyday organizer: tasks, calendar, notes, routines, reminders, sync and the on-device assistant. Includes a small promotion on the dashboard.</Text>
        <Button title={freeAction.title} variant="glass" onPress={freeAction.onPress} />
      </View>

      <Compare />

      <View style={{ gap: space.sm }}>
        <Text style={text.heading}>Subscription terms</Text>
        <Text style={text.caption}>
          Plus is a subscription that renews automatically every month or year, at the price shown, until you cancel. Cancel in your store account at least 24 hours before renewal to avoid the next charge; you keep Plus until the paid period ends. Prices may differ by country. Deleting your DAYFLOW account doesn’t cancel a store subscription. If Plus ends, nothing you made is deleted.
        </Text>
        <Button title="Restore purchases" variant="text" onPress={() => void run('restore')} />
        <Button title="Manage subscription" variant="text" onPress={manage} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  segments: { flexDirection: 'row', borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.pill, padding: 3 },
  segment: { minHeight: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  preview: { flexDirection: 'row', gap: space.md, alignItems: 'center', borderWidth: 1, borderColor: colors.warning, borderRadius: radius.md, padding: space.md },
  card: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.glass, borderRadius: radius.lg, padding: space.lg, gap: space.sm },
  plusCard: { borderColor: colors.plusBorder, backgroundColor: colors.plusSoft },
  buy: { minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.plus, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  recommended: { backgroundColor: colors.plus, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 3 },
  recommendedText: { ...type.caption, fontWeight: '700', color: colors.bg },
  table: { borderWidth: 1, borderColor: colors.borderStrong, borderRadius: radius.md, padding: space.sm },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 36, paddingHorizontal: space.sm, borderRadius: radius.sm },
  cell: { width: 60, alignItems: 'center', textAlign: 'center' },
  column: { ...type.caption, fontWeight: '700', color: colors.textSoft },
});
