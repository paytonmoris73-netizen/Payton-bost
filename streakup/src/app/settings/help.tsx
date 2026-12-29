import { useState } from 'react';
import { Row } from '@/components/Controls';
import { Glass } from '@/components/Glass';
import { Header, Screen, Section } from '@/components/Screen';
import { Text } from '@/components/Text';

const FAQ = [
  ['How do streaks work?', 'Each day with at least one completed mission adds to your active streak. Today never breaks it while it’s still in progress.'],
  ['What happens if I miss a day?', 'The active streak starts again. Your best streak, lifetime total and badges are kept.'],
  ['How do rest days work?', 'Under Profile, Flex Days: up to three weekly rest days, two one-off days a week, or a break of up to two weeks. They neither add to nor break a streak.'],
  ['How do points work?', 'Each mission earns points once a day, with extras for new categories, weekly missions and medals. The full list is under Level and points. Points can’t be bought.'],
  ['Can I pay to restore a streak?', 'No. STREAKUP never sells progress.'],
  ['Is my activity public?', 'No. Public profile details are opt-in, and your history is never public.'],
  ['Staying safe', 'Only do challenges that feel comfortable and safe. Ask a trusted adult if unsure, and skip anything that doesn’t suit your body or circumstances. Block or report anyone from inside a Circle.'],
];

export default function Help() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Screen>
      <Header title="Help and support" back />
      <Glass>
        {FAQ.map(([q, a], i) => (
          <Row key={q} title={q} detail={open === i ? a : undefined} onPress={() => setOpen(open === i ? null : i)} last={i === FAQ.length - 1} />
        ))}
      </Glass>
      <Section title="Contact">
        <Glass><Text>A support address hasn’t been configured for this build yet.</Text></Glass>
      </Section>
    </Screen>
  );
}
