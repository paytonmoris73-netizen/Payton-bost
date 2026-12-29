/** Text tidying by rules and templates. No language model is involved. */

export const CATEGORY_WORDS: [string, RegExp][] = [
  ['School', /\b(homework|study|test|exam|quiz|essay|class|assignment|school|lesson|teacher|revision)\b/i],
  ['Work', /\b(meeting|report|client|invoice|email|deadline|shift|boss|presentation|office)\b/i],
  ['Health', /\b(gym|run|workout|doctor|dentist|medicine|walk|yoga|sleep)\b/i],
  ['Home', /\b(clean|laundry|dishes|trash|bins|cook|groceries|repair|water plants|vacuum|shopping)\b/i],
  ['Money', /\b(pay|bill|rent|bank|budget|tax|save)\b/i],
];

export const categoryOf = (text: string) => CATEGORY_WORDS.find(([, re]) => re.test(text))?.[0] ?? null;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One thing per line, bullet, semicolon or sentence; falls back to commas and "and". */
export function splitItems(input: string): string[] {
  let parts = input.split(/\n+|;|(?<=[.!?])\s+|(?:^|\s)[•*]\s|\s\d+[.)]\s/);
  parts = parts.map((p) => p.trim()).filter(Boolean);
  if (parts.length === 1) parts = parts[0].split(/,\s*(?:and then |then |and )?|\s+(?:and then|then)\s+/);
  if (parts.length === 1) parts = parts[0].split(/\s+and\s+/);
  const seen = new Set<string>();
  return parts
    .map((p) => cap(p.replace(/^[-*•\d.)\s]+/, '').replace(/^(and|then|also|i need to|i have to|we need to|need to|remember to)\s+/i, '').replace(/[.!?,;]+$/, '').trim()))
    .filter((p) => p && !seen.has(p.toLowerCase()) && seen.add(p.toLowerCase()))
    .slice(0, 100)
    .map((p) => p.slice(0, 200));
}

export function groupByTopic(items: string[]): { name: string; items: string[] }[] {
  const groups = new Map<string, string[]>();
  for (const item of items) {
    const name = categoryOf(item) ?? 'Other';
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups].map(([name, list]) => ({ name, items: list })).sort((a, b) => Number(a.name === 'Other') - Number(b.name === 'Other'));
}

export const CHECKLISTS: [RegExp, string, string[]][] = [
  [/pack|trip|travel|holiday|vacation/i, 'Packing list', ['Tickets and ID', 'Clothes', 'Toiletries', 'Chargers', 'Medication']],
  [/camp/i, 'Camping list', ['Tent', 'Sleeping bag', 'Torch', 'Water', 'First aid kit']],
  [/clean/i, 'Cleaning checklist', ['Clear surfaces', 'Dishes', 'Vacuum', 'Bathroom', 'Take out trash']],
  [/party|birthday/i, 'Party checklist', ['Pick a date', 'Guest list', 'Send invitations', 'Food and drinks', 'Set up']],
  [/mov(e|ing)/i, 'Moving checklist', ['Book transport', 'Boxes and tape', 'Change address', 'Pack room by room', 'Meter readings']],
];

export const ROUTINE_TEMPLATES: Record<string, { title: string; steps: string[]; time: string | null; days: number[] }> = {
  morning: { title: 'Morning routine', steps: ['Drink water', 'Get ready', 'Breakfast', 'Check today’s plan'], time: '07:00', days: [] },
  evening: { title: 'Evening routine', steps: ['Tidy up', 'Plan tomorrow', 'Screens off', 'Read'], time: '21:00', days: [] },
  school: { title: 'School routine', steps: ['Pack bag', 'Check homework', 'Pack lunch', 'Leave on time'], time: '07:30', days: [1, 2, 3, 4, 5] },
  work: { title: 'Work routine', steps: ['Review priorities', 'Answer messages', 'Focus block', 'Wrap up notes'], time: '09:00', days: [1, 2, 3, 4, 5] },
  fitness: { title: 'Fitness routine', steps: ['Warm up', 'Main workout', 'Cool down', 'Drink water'], time: '17:00', days: [1, 3, 5] },
  study: { title: 'Study routine', steps: ['Clear desk', 'Pick one topic', '25 minutes focus', '5 minute break', 'Write what’s next'], time: '16:00', days: [] },
  weekend: { title: 'Weekend routine', steps: ['Laundry', 'Tidy room', 'Plan the week', 'Something fun'], time: '10:00', days: [0, 6] },
};

const PROJECTS: [RegExp, string[]][] = [
  [/essay|report|paper|assignment|school|science|history/i, ['Read the requirements', 'Research and take notes', 'Write an outline', 'Write the first draft', 'Revise and check', 'Submit']],
  [/app|website|code|software/i, ['Write down what it must do', 'Sketch the screens', 'Build the first version', 'Test it', 'Fix problems', 'Release']],
  [/party|event|wedding|trip/i, ['Pick a date and budget', 'Make the guest or packing list', 'Book what’s needed', 'Confirm details', 'Prepare the day before']],
  [/mov(e|ing)|room|house|garden/i, ['Decide what to change', 'List materials and costs', 'Clear the space', 'Do the work', 'Tidy up']],
];
const GENERIC = ['Define what finished looks like', 'List what you need', 'Choose the first small step', 'Do the main work', 'Review it', 'Finish and share'];

export const projectSteps = (title: string) => PROJECTS.find(([re]) => re.test(title))?.[1] ?? GENERIC;

/** Picks out existing lines; it doesn't rewrite or interpret them. */
export function keyLines(body: string): string[] {
  const lines = body.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const mark = /^([-*•]|\d+[.)])\s/;
  const bullets = lines.filter((l) => mark.test(l));
  return (bullets.length ? bullets.slice(0, 6).map((l) => l.replace(mark, '')) : lines.join(' ').split(/(?<=[.!?])\s+/).slice(0, 3)).filter(Boolean);
}
