import type { Product } from '../data/types';

/**
 * Spec comparison engine.
 *
 * Turns each product's free-text `specs` into grouped rows (parts, speeds,
 * display, battery...) and, where a spec can be measured honestly, works out
 * which product is better on paper. A row only gets a winner when every
 * product has a number in the same unit and the rule knows which way is
 * better. Anything else is shown side by side with no winner, so the page
 * never invents a verdict the data can't support.
 */

export type Direction = 'higher' | 'lower' | 'none';
type Mode = 'first' | 'max' | 'pixels' | 'version' | 'count' | 'yesno';

export interface SpecGroupDef {
  id: string;
  label: string;
  hint: string;
}

export const SPEC_GROUPS: SpecGroupDef[] = [
  { id: 'parts', label: 'Parts & Materials', hint: 'What each one is built from' },
  { id: 'speed', label: 'Speed & Performance', hint: 'How fast each part runs' },
  { id: 'display', label: 'Display & Picture', hint: 'Screen and picture quality' },
  { id: 'camera', label: 'Camera', hint: 'Lenses, sensors and video' },
  { id: 'audio', label: 'Sound & Audio', hint: 'Drivers, speakers and noise canceling' },
  { id: 'battery', label: 'Battery & Power', hint: 'How long it lasts and how it charges' },
  { id: 'connectivity', label: 'Connectivity & Ports', hint: 'Wireless and plugs' },
  { id: 'build', label: 'Build, Size & Comfort', hint: 'Materials, weight and fit' },
  { id: 'software', label: 'Software & Extras', hint: 'Operating system, apps and extras' },
  { id: 'other', label: 'Other', hint: 'Everything else' },
];

interface Rule {
  match: RegExp;
  group: string;
  dir: Direction;
  units?: string[];
  mode?: Mode;
  reason?: string;
}

// Order matters: the first matching rule wins, so specific keys come first.
const RULES: Rule[] = [
  // Speed
  { match: /^(storage speed|read speed)$/i, group: 'speed', dir: 'higher', units: ['gb/s'], reason: 'faster storage' },
  { match: /^ram speed$/i, group: 'speed', dir: 'higher', units: ['gbps'], reason: 'faster memory' },
  { match: /^gpu clock$/i, group: 'speed', dir: 'higher', units: ['ghz'], reason: 'higher GPU clock' },
  { match: /^refresh rate$/i, group: 'speed', dir: 'higher', units: ['hz'], mode: 'max', reason: 'smoother refresh' },
  { match: /^frame rate$/i, group: 'speed', dir: 'higher', units: ['fps'], mode: 'max', reason: 'higher frame rate' },
  { match: /^polling rate$/i, group: 'speed', dir: 'higher', units: ['hz'], mode: 'max', reason: 'faster polling' },
  { match: /^tracking speed$/i, group: 'speed', dir: 'higher', units: ['ips'], reason: 'faster tracking' },
  { match: /^acceleration$/i, group: 'speed', dir: 'higher', units: ['g'], reason: 'handles faster flicks' },
  { match: /^dpi range$/i, group: 'speed', dir: 'higher', mode: 'max', reason: 'higher max DPI' },
  { match: /^response time$/i, group: 'speed', dir: 'lower', units: ['ms'], reason: 'quicker response' },
  { match: /^charging speed$/i, group: 'battery', dir: 'higher', units: ['w'], mode: 'max', reason: 'faster charging' },
  { match: /^charging time$/i, group: 'battery', dir: 'lower', units: ['h'], reason: 'charges sooner' },

  // Parts
  { match: /^(processor|cpu)$/i, group: 'parts', dir: 'higher', units: ['ghz'], reason: 'higher CPU clock' },
  { match: /^gpu$/i, group: 'parts', dir: 'higher', units: ['tflops'], reason: 'more GPU power' },
  { match: /^(memory|ram)$/i, group: 'parts', dir: 'higher', units: ['gb'], reason: 'more memory' },
  { match: /^memory type$/i, group: 'parts', dir: 'none' },
  { match: /^storage options$/i, group: 'parts', dir: 'higher', units: ['gb'], mode: 'max', reason: 'bigger top storage option' },
  { match: /^storage$/i, group: 'parts', dir: 'higher', units: ['gb'], reason: 'more storage' },
  { match: /^expandable storage$/i, group: 'parts', dir: 'none' },
  { match: /^(sensor|switches|driver|driver type|panel type|cushioning|midsole|outsole|upper|carbon plate|optical drive)$/i, group: 'parts', dir: 'none' },

  // Display
  { match: /^(max resolution|resolution)$/i, group: 'display', dir: 'higher', mode: 'pixels', reason: 'more pixels' },
  { match: /^peak brightness$/i, group: 'display', dir: 'higher', units: ['nits'], reason: 'brighter' },
  { match: /^color gamut$/i, group: 'display', dir: 'higher', units: ['%'], reason: 'wider color' },
  { match: /^viewing angle$/i, group: 'display', dir: 'higher', units: ['°'], reason: 'wider viewing angle' },
  { match: /^(display|screen size|hdr|contrast ratio|vrr|allm|ray tracing)$/i, group: 'display', dir: 'none' },

  // Camera
  { match: /^(main camera|ultra wide|telephoto|front camera)$/i, group: 'camera', dir: 'higher', units: ['mp'], reason: 'more megapixels' },
  { match: /^video$/i, group: 'camera', dir: 'none' },

  // Audio
  { match: /^(speakers|audio|frequency response|impedance|noise canceling|transparency mode|codec|microphones)$/i, group: 'audio', dir: 'none' },

  // Battery & power
  { match: /^battery capacity$/i, group: 'battery', dir: 'higher', units: ['wh', 'mah'], reason: 'bigger battery' },
  { match: /^battery$/i, group: 'battery', dir: 'higher', units: ['h', 'mah'], reason: 'longer battery' },
  { match: /^charging$/i, group: 'battery', dir: 'higher', units: ['w'], mode: 'max', reason: 'faster charging' },
  { match: /^(charging port|power)$/i, group: 'battery', dir: 'none' },

  // Connectivity
  { match: /^(ports|hdmi ports|usb ports)$/i, group: 'connectivity', dir: 'higher', mode: 'count', reason: 'more ports' },
  { match: /^(wifi|bluetooth)$/i, group: 'connectivity', dir: 'higher', mode: 'version', reason: 'newer standard' },
  { match: /^multipoint$/i, group: 'connectivity', dir: 'higher', mode: 'yesno', reason: 'connects to two devices' },
  { match: /^(connectivity|connection|sim|cable|earc)$/i, group: 'connectivity', dir: 'none' },

  // Build
  { match: /^weight$/i, group: 'build', dir: 'lower', units: ['g'], reason: 'lighter' },
  { match: /^water resistance$/i, group: 'build', dir: 'higher', units: ['m'], reason: 'survives deeper water' },
  { match: /^foldable$/i, group: 'build', dir: 'higher', mode: 'yesno', reason: 'folds flat' },
  { match: /^reflective$/i, group: 'build', dir: 'none' },
  { match: /^(dimensions.*|material|ear cushion|keyboard|trackpad|grip type|feet|drop|stack height|heel counter|tongue|lacing|arch support|width options|sizes|wall mount|scroll wheel|terrain|best for|sustainability)$/i, group: 'build', dir: 'none' },

  // Software & extras
  { match: /^(os|app|software|smart tv os|voice assistants|biometrics|controls|buttons|onboard memory|rgb|backward compat|controller|webcam)$/i, group: 'software', dir: 'none' },
];

const UNIT_RE = /(\d+(?:,\d{3})*(?:\.\d+)?)\s*(tflops|ghz|gbps|gb\/s|tb|gb|mb|mah|wh|kg|mm|cm|ms|mp|fps|ips|ohms|nits|hours?|hrs?|hz|w|g|m|%|°|inches)?(?![a-z])/gi;

interface Token { value: number; unit: string }

function normalize(value: number, unit: string): Token {
  const u = unit.toLowerCase();
  if (u === 'tb') return { value: value * 1000, unit: 'gb' };
  if (u === 'kg') return { value: value * 1000, unit: 'g' };
  if (u === 'cm') return { value: value * 10, unit: 'mm' };
  if (/^(hours?|hrs?)$/.test(u)) return { value, unit: 'h' };
  return { value, unit: u };
}

function tokens(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(UNIT_RE)) {
    out.push(normalize(parseFloat(m[1].replace(/,/g, '')), m[2] || ''));
  }
  return out;
}

const UNIT_LABEL: Record<string, string> = {
  'gb/s': 'GB/s', gbps: 'Gbps', ghz: 'GHz', tflops: 'TFLOPS', gb: 'GB', h: 'hrs', mah: 'mAh', wh: 'Wh',
  w: 'W', g: 'g', mm: 'mm', ms: 'ms', mp: 'MP', fps: 'fps', ips: 'IPS', nits: 'nits', hz: 'Hz', '%': '%', '°': '°', m: 'm',
};

/** Returns a measurable number and its unit, or null when the text can't be measured. */
function measure(text: string, rule: Rule): Token | null {
  if (!text || text === '—') return null;
  const mode = rule.mode || 'first';

  if (mode === 'yesno') {
    if (/^\s*yes/i.test(text)) return { value: 1, unit: 'yes' };
    if (/^\s*no/i.test(text)) return { value: 0, unit: 'yes' };
    return null;
  }
  if (mode === 'pixels') {
    const m = text.match(/(\d{3,5})\s*x\s*(\d{3,5})/i);
    if (m) return { value: parseInt(m[1], 10) * parseInt(m[2], 10), unit: 'px' };
    if (/\b8K\b/i.test(text)) return { value: 7680 * 4320, unit: 'px' };
    if (/\b4K\b/i.test(text)) return { value: 3840 * 2160, unit: 'px' };
    return null;
  }
  if (mode === 'version') {
    const m = text.match(/(\d+(?:\.\d+)?)/);
    return m ? { value: parseFloat(m[1]), unit: 'v' } : null;
  }
  if (mode === 'count') {
    let total = 0;
    for (const part of text.split(',')) {
      const p = part.trim();
      if (!p) continue;
      const m = p.match(/^(\d+)\s*x\b/i);
      total += m ? parseInt(m[1], 10) : 1;
    }
    return total > 0 ? { value: total, unit: 'ports' } : null;
  }

  const found = tokens(text).filter(t => (rule.units ? rule.units.includes(t.unit) : true));
  if (found.length === 0) return null;
  if (mode === 'max') {
    const unit = found[0].unit;
    const same = found.filter(t => t.unit === unit);
    return { value: Math.max(...same.map(t => t.value)), unit };
  }
  return found[0];
}

export interface SpecRow {
  key: string;
  group: string;
  values: string[];
  /** Measured value per product (null when it can't be measured). */
  measured: (number | null)[];
  unit: string | null;
  direction: Direction;
  /** Indexes of the products that are better on paper. Empty for ties or unmeasurable rows. */
  winners: number[];
  tie: boolean;
  comparable: boolean;
  differs: boolean;
  reason?: string;
  /** 0–100 bar length per product, relative to the best value, for measurable rows. */
  bars: (number | null)[];
}

export interface SpecGroupResult extends SpecGroupDef {
  rows: SpecRow[];
}

export interface SpecComparison {
  groups: SpecGroupResult[];
  winsByProduct: number[];
  ties: number;
  measurable: number;
  totalRows: number;
  differingRows: number;
}

function ruleFor(key: string): Rule {
  return RULES.find(r => r.match.test(key.trim())) || { match: /.*/, group: 'other', dir: 'none' };
}

export function formatMeasured(value: number, unit: string | null): string {
  if (unit === 'px') return `${(value / 1_000_000).toFixed(1)}M px`;
  if (unit === 'yes') return value ? 'Yes' : 'No';
  if (unit === 'ports') return `${value} ports`;
  if (unit === 'v') return String(value);
  const label = unit ? UNIT_LABEL[unit] ?? unit : '';
  const num = value >= 1000 ? value.toLocaleString() : String(Math.round(value * 100) / 100);
  return label ? `${num} ${label}` : num;
}

export function compareRow(key: string, values: string[], extraRule?: Partial<Rule>): SpecRow {
  const rule = { ...ruleFor(key), ...extraRule } as Rule;
  const tokensPer = values.map(v => measure(v, rule));
  const units = tokensPer.map(t => t?.unit ?? null);
  const allMeasured = tokensPer.every(t => t !== null);
  const sameUnit = allMeasured && units.every(u => u === units[0]);
  const comparable = rule.dir !== 'none' && sameUnit && values.length >= 2;
  const measured = tokensPer.map(t => (sameUnit && t ? t.value : null));
  const differs = !values.every(v => v.trim().toLowerCase() === values[0].trim().toLowerCase());

  let winners: number[] = [];
  let tie = false;
  let bars: (number | null)[] = values.map(() => null);

  if (comparable) {
    const nums = measured as number[];
    const best = rule.dir === 'higher' ? Math.max(...nums) : Math.min(...nums);
    const atBest = nums.map((n, i) => (n === best ? i : -1)).filter(i => i >= 0);
    if (atBest.length === nums.length) tie = true;
    else winners = atBest;

    const max = Math.max(...nums);
    const min = Math.min(...nums);
    if (rule.mode !== 'yesno') {
      bars = nums.map(n => {
        if (max <= 0) return 0;
        if (rule.dir === 'lower') return min > 0 ? Math.round((min / n) * 100) : 100;
        return Math.round((n / max) * 100);
      });
    }
  }

  return {
    key,
    group: rule.group,
    values,
    measured,
    unit: sameUnit ? (units[0] as string) : null,
    direction: rule.dir,
    winners,
    tie,
    comparable,
    differs,
    reason: rule.reason,
    bars,
  };
}

export function buildSpecComparison(products: Product[]): SpecComparison {
  const keys: string[] = [];
  for (const p of products) {
    for (const k of Object.keys(p.specs)) if (!keys.includes(k)) keys.push(k);
  }

  const rows: SpecRow[] = [];
  if (products.every(p => typeof p.price === 'number')) {
    rows.push({
      ...compareRow('Price', products.map(p => `$${p.price!.toLocaleString()}`), {
        group: 'other', dir: 'lower', mode: 'first', units: undefined, reason: 'costs less',
      }),
      group: 'price',
    });
  }
  for (const k of keys) rows.push(compareRow(k, products.map(p => p.specs[k] ?? '—')));

  const groups: SpecGroupResult[] = [];
  const priceRows = rows.filter(r => r.group === 'price');
  if (priceRows.length) groups.push({ id: 'price', label: 'Price', hint: 'What each one costs (demo prices)', rows: priceRows });
  for (const g of SPEC_GROUPS) {
    const gr = rows.filter(r => r.group === g.id);
    if (gr.length) groups.push({ ...g, rows: gr });
  }

  const winsByProduct = products.map(() => 0);
  let ties = 0;
  let measurable = 0;
  for (const r of rows) {
    if (!r.comparable) continue;
    measurable++;
    if (r.tie) ties++;
    r.winners.forEach(i => { winsByProduct[i]++; });
  }

  return {
    groups,
    winsByProduct,
    ties,
    measurable,
    totalRows: rows.length,
    differingRows: rows.filter(r => r.differs).length,
  };
}

export interface FeatureRow {
  feature: string;
  has: boolean[];
}

/** Every listed feature across the products, and which products list it. */
export function buildFeatureMatrix(products: Product[]): FeatureRow[] {
  const all: string[] = [];
  for (const p of products) for (const f of p.features) if (!all.some(a => a.toLowerCase() === f.toLowerCase())) all.push(f);
  return all.map(feature => ({
    feature,
    has: products.map(p => p.features.some(f => f.toLowerCase() === feature.toLowerCase())),
  }));
}

export interface QualityRow {
  criterion: string;
  scores: (number | null)[];
  winners: number[];
  tie: boolean;
}

/** Every quality criterion across the products, with the best score highlighted. */
export function buildQualityMatrix(products: Product[]): QualityRow[] {
  const names: string[] = [];
  for (const p of products) for (const q of p.qualityScores) if (!names.includes(q.criterion)) names.push(q.criterion);
  return names.map(criterion => {
    const scores = products.map(p => {
      const q = p.qualityScores.find(s => s.criterion === criterion);
      return q ? Math.round((q.score / q.maxScore) * 100) : null;
    });
    const present = scores.filter((s): s is number => s !== null);
    let winners: number[] = [];
    let tie = false;
    if (present.length === scores.length && present.length >= 2) {
      const best = Math.max(...present);
      const at = scores.map((s, i) => (s === best ? i : -1)).filter(i => i >= 0);
      if (at.length === scores.length) tie = true;
      else winners = at;
    }
    return { criterion, scores, winners, tie };
  });
}
