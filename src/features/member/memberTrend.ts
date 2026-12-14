// Trend data for one member, for any Day / Week / Month / Year window. It is the member app's trend engine (src/features/progress/trends.ts there),
// fed with this member's own numbers instead of one shared set. Same date and same member always give the same value.
// Today is Tue 24 Nov 2026; the member joined on 2 Sep.
import type { Member } from '@/mock/data';
import { KCAL_BAND, KCAL_TARGET, onKcalTarget, type Story } from '@/mock/memberStory';

export type Range = 'day' | 'week' | 'month' | 'year';
export const RANGES: { value: Range; label: string }[] = [{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }, { value: 'year', label: 'Year' }];
export type MetricKey = 'weight' | 'cons' | 'diet' | 'steps' | 'water' | 'sleep' | 'hr';
export const METRIC_KEYS: Record<string, MetricKey> = { weight: 'weight', consistency: 'cons', diet: 'diet', steps: 'steps', water: 'water', sleep: 'sleep', hr: 'hr' };
export const METRIC_TITLES: Record<MetricKey, string> = { weight: 'Weight', cons: 'Consistency', diet: 'Diet', steps: 'Steps', water: 'Water', sleep: 'Sleep', hr: 'Resting heart rate' };

export const TODAY = new Date(2026, 10, 24);
export const START = new Date(2026, 8, 2);
const FIRST = new Date(2026, 0, 1);
const MS = 86400000;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dow = (d: Date) => (d.getDay() + 6) % 7; // Monday is 0
const same = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const dayIdx = (d: Date) => Math.round((sod(d).getTime() - sod(START).getTime()) / MS);
export const fmtDay = (d: Date) => `${DOW[dow(d)]} ${d.getDate()} ${MON[d.getMonth()]}`;

export type Win = { start: Date; end: Date; label: string; current: boolean; canNext: boolean; canPrev: boolean };
export function windowOf(range: Range, anchor: Date): Win {
  const a = sod(anchor);
  let start = a, end = a, label = '';
  if (range === 'day') {
    label = same(a, TODAY) ? `Today, ${fmtDay(a)}` : same(a, addDays(TODAY, -1)) ? `Yesterday, ${fmtDay(a)}` : fmtDay(a);
  } else if (range === 'week') {
    start = addDays(a, -dow(a)); end = addDays(start, 6);
    const span = start.getMonth() === end.getMonth() ? `${start.getDate()} to ${end.getDate()} ${MON[end.getMonth()]}` : `${start.getDate()} ${MON[start.getMonth()]} to ${end.getDate()} ${MON[end.getMonth()]}`;
    label = TODAY >= start && TODAY <= end ? `This week, ${span}` : span;
  } else if (range === 'month') {
    start = new Date(a.getFullYear(), a.getMonth(), 1); end = new Date(a.getFullYear(), a.getMonth() + 1, 0);
    label = TODAY >= start && TODAY <= end ? `This month, ${MONTH[a.getMonth()]}` : `${MONTH[a.getMonth()]} ${a.getFullYear()}`;
  } else {
    start = new Date(a.getFullYear(), 0, 1); end = new Date(a.getFullYear(), 11, 31);
    label = TODAY >= start && TODAY <= end ? `This year, ${a.getFullYear()}` : String(a.getFullYear());
  }
  const current = TODAY >= start && TODAY <= end;
  return { start, end, label, current, canNext: !current && end < TODAY, canPrev: start > FIRST };
}
export function shift(range: Range, anchor: Date, n: number): Date {
  const a = sod(anchor);
  const r = range === 'day' ? addDays(a, n) : range === 'week' ? addDays(a, 7 * n) : range === 'month' ? new Date(a.getFullYear(), a.getMonth() + n, 1) : new Date(a.getFullYear() + n, 0, 1);
  return r > TODAY ? sod(TODAY) : r;
}

// ---- one member's numbers ----
export type Ctx = { id: string; seed: number; w0: number; w1: number; planned: number; kcalBias: number; stepBias: number; waterBias: number; sleepBias: number; hrBase: number; startKg: number; aim: number };
const hash = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const rnd = (seed: number) => { const x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); };
const IDX: Record<MetricKey, number> = { weight: 1, cons: 2, diet: 3, steps: 4, hr: 6, sleep: 7, water: 8 };

export function ctxFor(m: Member, story: Story): Ctx {
  const h = hash(m.id);
  return {
    id: m.id, seed: h % 1000, w0: story.weight.start, w1: story.weight.now, planned: story.planned,
    kcalBias: ((h % 9) - 4) * 30, stepBias: ((h % 7) - 3) * 600, waterBias: ((h % 5) - 2) * 0.25, sleepBias: ((h % 5) - 2) * 0.2, hrBase: 62 + (h % 12),
    startKg: story.weight.start, aim: story.weight.aim,
  };
}

export function dayVal(k: MetricKey, d: Date, x: Ctx): number | null {
  const day = sod(d);
  if (day < sod(START) || day > sod(TODAY)) return null;
  const i = dayIdx(day), span = Math.max(1, dayIdx(TODAY));
  const r = rnd(i * 13 + IDX[k] * 101 + x.seed), today = same(day, TODAY);
  switch (k) {
    case 'weight': return today ? x.w1 : Math.round((x.w0 + ((x.w1 - x.w0) * i) / span + (r - 0.5) * 0.3) * 10) / 10;
    case 'cons': {
      const days = x.planned >= 4 ? [0, 1, 3, 4] : [0, 2, 4];
      return today ? 0 : days.includes(dow(day)) && r > 0.12 ? 1 : 0;
    }
    case 'diet': return Math.round(KCAL_TARGET + x.kcalBias + (r - 0.45) * 520);
    case 'steps': return Math.max(1800, Math.round(5200 + x.stepBias + r * 5000 + (dow(day) >= 5 ? 900 : 0)));
    case 'water': return Math.max(0.8, Math.round((2.2 + x.waterBias + (r - 0.5) * 1.6) * 10) / 10);
    case 'hr': return Math.round(x.hrBase + 6 - (i * 6) / span + (r - 0.5) * 2);
    case 'sleep': return Math.round((6.4 + x.sleepBias + r * 1.5) * 10) / 10;
  }
}

const HOUR_LABELS = ['12a', '3a', '6a', '9a', '12p', '3p', '6p', '9p'];
const HOUR_SUB = ['12 to 3 am', '3 to 6 am', '6 to 9 am', '9 am to 12 pm', '12 to 3 pm', '3 to 6 pm', '6 to 9 pm', '9 pm to 12 am'];
const STEP_W = [0.01, 0, 0.09, 0.2, 0.17, 0.2, 0.28, 0.05];
const WATER_W = [0, 0, 0.1, 0.25, 0.2, 0.2, 0.2, 0.05];
const HR_H = [58, 56, 66, 78, 74, 80, 96, 70];
const NOW_BUCKET = 6;
export const HOURLY: MetricKey[] = ['steps', 'water', 'hr'];
export type Bucket = { label: string; sub: string };
export type Kind = 'bars' | 'line';
const KIND: Record<MetricKey, Kind> = { steps: 'bars', water: 'bars', cons: 'bars', diet: 'bars', sleep: 'bars', weight: 'line', hr: 'line' };
const GOAL: Partial<Record<MetricKey, number>> = { steps: 8000, water: 3, diet: KCAL_TARGET };
const isSum = (k: MetricKey) => k === 'cons';
function daysOf(win: Win) { const out: Date[] = []; for (let d = win.start; d <= win.end; d = addDays(d, 1)) out.push(d); return out; }
function agg(k: MetricKey, vs: (number | null)[]) {
  const v = vs.filter((q): q is number => q != null);
  if (!v.length) return null;
  const s = v.reduce((a, b) => a + b, 0);
  return isSum(k) ? s : s / v.length;
}

export type Trend = {
  win: Win; buckets: Bucket[]; vals: (number | null)[]; kind: Kind; goal?: number; key: string;
  big: string; unit: string; sub: string; label: string; change: { up: boolean; value: string; caption: string } | null; same: string | null;
  hasData: boolean; empty?: string; stats: { l: string; v: string; sub?: string }[]; fmt: (n: number) => string;
};
function formatter(k: MetricKey) {
  return (n: number) => {
    switch (k) {
      case 'weight': case 'water': case 'cons': return `${Math.round(n * 10) / 10}`;
      case 'steps': case 'diet': return Math.round(n).toLocaleString('en-IN');
      case 'hr': return `${Math.round(n)}`;
      case 'sleep': { const h = Math.floor(n), mn = Math.round((n - h) * 60); return `${h}h ${mn < 10 ? '0' : ''}${mn}m`; }
    }
  };
}
const EXTREME_LABELS: Record<MetricKey, [string, string]> = {
  weight: ['Heaviest', 'Lightest'], steps: ['Most steps', 'Fewest steps'], water: ['Most water', 'Least water'],
  hr: ['Highest reading', 'Lowest reading'], sleep: ['Longest sleep', 'Shortest sleep'], diet: ['Most eaten', 'Least eaten'], cons: ['Most workouts', 'Fewest workouts'],
};
export const UNIT_OF: Record<MetricKey, string> = { weight: ' kg', steps: '', water: ' L', hr: ' bpm', sleep: '', diet: ' kcal', cons: '' };

export function trend(k: MetricKey, range: Range, anchor: Date, x: Ctx): Trend {
  const win = windowOf(range, anchor);
  const fmt = formatter(k);
  let buckets: Bucket[] = [];
  let vals: (number | null)[] = [];
  const dayOfWin = sod(anchor);

  if (range === 'day' && HOURLY.includes(k)) {
    const total = dayVal(k, dayOfWin, x);
    const today = same(dayOfWin, TODAY);
    buckets = HOUR_LABELS.map((label, i) => ({ label, sub: HOUR_SUB[i] }));
    if (total == null) vals = buckets.map(() => null);
    else if (k === 'hr') vals = HR_H.map((hh, i) => (today && i > NOW_BUCKET ? null : Math.round(hh - (70 - total))));
    else {
      const w = k === 'steps' ? STEP_W : WATER_W;
      const lw = w.map((q, i) => (today && i > NOW_BUCKET ? 0 : q));
      const sum = lw.reduce((a, b) => a + b, 0) || 1;
      vals = lw.map((q, i) => (today && i > NOW_BUCKET ? null : k === 'steps' ? Math.round((q / sum) * total) : Math.round((q / sum) * total * 100) / 100));
    }
  } else if (range === 'day') {
    for (let n = 6; n >= 0; n--) { const d = addDays(dayOfWin, -n); buckets.push({ label: DOW[dow(d)][0], sub: fmtDay(d) }); vals.push(dayVal(k, d, x)); }
  } else if (range === 'week') {
    daysOf(win).forEach((d) => { buckets.push({ label: DOW[dow(d)][0], sub: fmtDay(d) }); vals.push(dayVal(k, d, x)); });
  } else if (range === 'month') {
    daysOf(win).forEach((d) => { const n = d.getDate(); buckets.push({ label: n === 1 || n % 5 === 0 ? String(n) : '', sub: fmtDay(d) }); vals.push(dayVal(k, d, x)); });
  } else {
    for (let mo = 0; mo < 12; mo++) {
      const from = new Date(win.start.getFullYear(), mo, 1), to = new Date(win.start.getFullYear(), mo + 1, 0);
      const ds: (number | null)[] = []; for (let d = from; d <= to; d = addDays(d, 1)) ds.push(dayVal(k, d, x));
      buckets.push({ label: MON[mo][0], sub: `${MONTH[mo]} ${win.start.getFullYear()}` });
      vals.push(agg(k, ds));
    }
  }

  const dayVals = daysOf(win).map((d) => dayVal(k, d, x));
  const have = dayVals.filter((q) => q != null) as number[];
  const bigN = range === 'day' ? dayVal(k, dayOfWin, x) : agg(k, dayVals);
  const hasData = bigN != null && have.length > 0;

  const prevAnchor = shift(range, anchor, -1);
  const prevWin = windowOf(range, prevAnchor);
  const prevN = range === 'day' ? dayVal(k, prevAnchor, x) : agg(k, daysOf(prevWin).map((d) => dayVal(k, d, x)));
  const word = { day: 'yesterday', week: 'last week', month: 'last month', year: 'last year' }[range];
  let change: Trend['change'] = null;
  let sameText: string | null = null;
  if (bigN != null && prevN != null && prevWin.end >= sod(START)) {
    const dv = bigN - prevN;
    if (Math.abs(dv) < (k === 'weight' ? 0.05 : 0.5)) sameText = `About the same as ${word}`;
    else {
      const mag = k === 'steps' ? Math.round(Math.abs(dv)).toLocaleString('en-IN') : k === 'sleep' ? `${Math.round(Math.abs(dv) * 60)} min` : fmt(Math.abs(dv));
      change = { up: dv > 0, value: mag + (k === 'weight' ? ' kg' : k === 'diet' ? ' kcal' : ''), caption: 'vs ' + word };
    }
  }
  const total = range === 'day' && (k === 'steps' || k === 'water');
  const label = k === 'steps' || k === 'water' ? (total ? 'Total today' : range === 'day' ? 'Total' : 'Daily average')
    : k === 'sleep' ? 'Average per night' : k === 'diet' ? (range === 'day' ? 'Eaten' : 'Daily average') : k === 'weight' ? (range === 'day' ? 'Reading' : 'Average') : '';

  const big = bigN == null ? '—' : fmt(bigN);
  const unit = k === 'steps' ? (range === 'day' ? ' steps' : ' steps a day') : k === 'water' ? (range === 'day' ? ' L' : ' L a day') : k === 'cons' ? (Number(big) === 1 ? ' workout' : ' workouts') : k === 'diet' ? ' kcal' : UNIT_OF[k];

  const stats: Trend['stats'] = [];
  if (hasData) {
    const shown = vals.filter((q): q is number => q != null);
    if (shown.length) {
      const hi = Math.max(...shown), lo = Math.min(...shown);
      const when = (n: number) => buckets[vals.findIndex((q) => q === n)]?.sub;
      const [hiL, loL] = EXTREME_LABELS[k];
      const show = (n: number) => (k === 'cons' ? `${fmt(n)} ${n === 1 ? 'workout' : 'workouts'}` : `${fmt(n)}${UNIT_OF[k]}`);
      stats.push({ l: hiL, v: show(hi), sub: when(hi) }, { l: loL, v: show(lo), sub: when(lo) });
    }
    if (k === 'steps') { const gd = have.filter((q) => q >= 8000).length; stats.push({ l: 'Days at 8,000 or more', v: `${gd} of ${have.length}` }, { l: 'Total steps', v: have.reduce((a, b) => a + b, 0).toLocaleString('en-IN') }); }
    if (k === 'water') { const gd = have.filter((q) => q >= 3).length; stats.push({ l: 'Days at 3 L', v: `${gd} of ${have.length}` }); }
    if (k === 'cons') stats.push({ l: 'Active days', v: `${have.filter((q) => q > 0).length} of ${have.length}` });
    if (k === 'diet') stats.push({ l: 'Days on target', sub: `Within ${KCAL_BAND * 100}% of ${KCAL_TARGET.toLocaleString('en-IN')} kcal`, v: `${have.filter(onKcalTarget).length} of ${have.length}` });
  }
  const empty = !hasData ? (win.end < sod(START) ? `No data yet. Joined on ${fmtDay(START)}.` : win.start > TODAY ? 'Nothing here yet.' : 'No entries for this period.') : undefined;
  return { win, buckets, vals, kind: KIND[k], goal: GOAL[k], key: `${k}-${range}-${win.start.getTime()}`, big, unit, sub: '', label, change, same: sameText, hasData, empty, stats, fmt };
}
