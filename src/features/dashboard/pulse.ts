import { dayFacts } from '@/mock/dayLogs';
import type { Member } from '@/mock/data';

// The numbers on the Home page, worked out from the same day by day logs the Activity pages use: what each PT member was planned to do and what they did.
// A day counts as "delivered" when the workout is done or part done, and as "missed" when it was planned and nothing was logged.
export type Range = 'Day' | 'Week' | 'Month';
const SPAN: Record<Range, number> = { Day: 1, Week: 7, Month: 30 };

const dayState = (m: Member, back: number) => dayFacts(m, back).workout;

/** What happened for one member over `span` days ending `offset` days ago. */
export function memberPeriod(m: Member, span: number, offset: number) {
  let delivered = 0, planned = 0;
  for (let b = offset; b < offset + span; b++) {
    const s = dayState(m, b);
    if (s === 'done' || s === 'part') { delivered += 1; planned += 1; } else if (s === 'missed') planned += 1;
  }
  return { delivered, planned };
}

export function pulse(pt: Member[], range: Range) {
  const span = SPAN[range];
  // six periods ending now, oldest first, for the small trend lines
  const periods = Array.from({ length: 6 }, (_, i) => {
    const offset = (5 - i) * span;
    let delivered = 0, planned = 0, active = 0, risk = 0;
    pt.forEach((m) => {
      const r = memberPeriod(m, span, offset);
      delivered += r.delivered; planned += r.planned;
      if (r.delivered > 0) active += 1;
      if (r.planned > 0 && r.delivered / r.planned < 0.6) risk += 1;
    });
    return { delivered, planned, active, risk, rate: planned ? Math.round((delivered / planned) * 100) : 0 };
  });
  const now = periods[5], before = periods[4];
  return {
    now, before, periods,
    attendance: { value: now.rate, delta: now.rate - before.rate, series: periods.map((p) => p.rate) },
    active: { value: now.active, delta: now.active - before.active, series: periods.map((p) => p.active) },
    risk: { value: now.risk, delta: now.risk - before.risk, series: periods.map((p) => p.risk) },
    delivered: { done: now.delivered, planned: now.planned, rate: now.rate },
  };
}

/** The seven days of this week for one member: 'in' (workout logged), 'missed', or 'none' (rest, nothing planned, or still to come). */
export function weekDots(m: Member): ('in' | 'missed' | 'none')[] {
  const wd = (new Date().getDay() + 6) % 7; // Monday is 0
  return Array.from({ length: 7 }, (_, i) => {
    const back = wd - i;
    if (back < 0) return 'none';
    const s = dayState(m, back);
    return s === 'done' || s === 'part' ? 'in' : s === 'missed' ? 'missed' : 'none';
  });
}

/** How many days this week a member trained. */
export const trainedDays = (m: Member) => weekDots(m).filter((d) => d === 'in').length;
