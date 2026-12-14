import type { Member } from './data';
import { activityFor, genderOf } from './activity';

// Sample story for one member, worked out from what the member already has (goal, weight, plan, check-in). The same member always gets the same numbers.
// The rules follow the member app: a week of the streak is kept at 4 of 4 sessions, calories are on target within 10% of 1,800, a badge has an earned date or a progress count.
// The real values come from the backend; nothing here is typed in per member.

export type Stage = 'start' | 'track' | 'behind' | 'away' | 'goal' | 'paused' | 'expired';
export const STAGE_OF_PANEL: Record<string, Stage | null> = {
  Auto: null, 'Getting started': 'start', 'On track': 'track', Behind: 'behind', Away: 'away', 'Goal reached': 'goal', Paused: 'paused', Expired: 'expired',
};

export const KCAL_TARGET = 1800;
export const KCAL_BAND = 0.1;
export const onKcalTarget = (n: number) => Math.abs(n - KCAL_TARGET) <= KCAL_TARGET * KCAL_BAND;
export const WEEK_TARGET = 4;

const hash = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const rng = (seed: string) => { let h = hash(seed) || 1; return () => { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; };

export type Badge = { id: string; title: string; short: string; earned?: string; have?: number; need?: number };
export type Lift = { n: string; kg: number; reps: number; day: string; isNew: boolean; pts: number[] };
export type Story = {
  stage: Stage;
  paceDelta: number; // goal done minus where they should be today, as a fraction
  reason: string; // why they are behind or away, in a sentence
  awayDays: number;
  steps: { k: string; done: boolean }[]; // Getting started
  goalKg: number;
  goalDoneKg: number;
  streak: { weeks: number; history: boolean[]; weekDone: number; kept: boolean; frozen: boolean; fresh: boolean; toBadge: number; nextBadge: number };
  badges: Badge[];
  badgesEarned: number;
  closest: Badge | null;
  lifts: Lift[];
  prCount: number;
  weight: { now: number; start: number; aim: number; pts: number[] };
  kcal: number[]; // the last 7 days
  workoutsWeeks: number[]; // the last 4 finished weeks, then this week so far
  planned: number; // workouts planned a week
  packEnding: boolean;
  firstAssess: boolean;
};

const EARNED = ['2 Sep', '9 Sep', '16 Sep', '19 Aug', '11 Aug', '14 Oct'];

export function storyFor(m: Member, forced: Stage | null): Story {
  const h = hash(m.id);
  const r = rng(m.id);
  const act = activityFor(m);
  const female = genderOf(m) === 'Female';
  const hasPlan = !!m.plan;
  const m1 = /(\d+(?:\.\d+)?)\s*kg/.exec(m.goal);
  const goalKg = m1 ? parseFloat(m1[1]) : 4;
  const lose = /Lose/i.test(m.goal);
  const gain = /Gain|Build/i.test(m.goal);
  const goalDoneKg = Math.round(goalKg * m.goalDone * 10) / 10;
  const paceDelta = m.goalDone - 0.8 * (m.week / m.weeks);
  const awayDays = 5 + (h % 4);

  let stage: Stage;
  if (forced) stage = forced;
  else if (!hasPlan) stage = 'start';
  else if (m.goalDone >= 0.7) stage = 'goal';
  else if (!m.checkedIn && h % 3 === 0) stage = 'away';
  else if (paceDelta < -0.08) stage = 'behind';
  else stage = 'track';

  const planned = m.plan && m.plan.includes('3') ? 3 : 4;
  const fresh = stage === 'start';
  const weekDone = fresh ? 0 : stage === 'away' ? 0 : Math.min(WEEK_TARGET, (m.checkedIn ? 1 : 0) + (h % 3) + (stage === 'goal' ? 2 : 0));
  const kept = weekDone >= WEEK_TARGET;
  const run = fresh ? 0 : Math.max(0, act.streakWeeks - (kept ? 1 : 0));
  const history = Array.from({ length: 11 }, () => true);
  if (run < 11) history[10 - run] = false;
  if (run < 6 && 10 - run - 3 >= 0) history[10 - run - 3] = false;
  if (fresh) history.fill(false);
  const weeks = fresh ? 0 : run + (kept ? 1 : 0);
  const nextBadge = weeks < 4 ? 4 : 12;

  // best lifts
  const base = m.weightKg * (female ? 0.62 : 0.78);
  const mk = (n: string, f: number, reps: number, day: string): Lift => {
    const kg = Math.round((base * f) / 2.5) * 2.5;
    const pts = Array.from({ length: 8 }, (_, i) => Math.round((kg * (0.68 + (0.32 * i) / 7)) / 2.5) * 2.5);
    return { n, kg, reps, day, isNew: /Sun 22|Mon 23|Tue 24/.test(day), pts };
  };
  const days = ['Sun 22', 'Mon 23', 'Wed 18', 'Tue 24', 'Thu 19'];
  const lifts = hasPlan ? [mk('Squat', 1.05, 8, days[h % 5]), mk('Bench press', 0.8, 8, days[(h + 1) % 5]), mk('Deadlift', 1.3, 5, days[(h + 2) % 5])] : [];
  const prCount = hasPlan ? 1 + (h % 5) : 0;

  const goalHalf = m.goalDone >= 0.5;
  const badges: Badge[] = [
    { id: 'first', title: 'First workout', short: 'FW', earned: hasPlan ? '14 Oct 2025' : undefined },
    { id: 'w4', title: '4 week streak', short: '4W', earned: weeks >= 4 ? EARNED[h % 6] : undefined, have: Math.min(weeks, 4), need: 4 },
    { id: 'w12', title: '12 week streak', short: '12W', earned: weeks >= 12 ? '1 Nov' : undefined, have: weeks, need: 12 },
    { id: 'pr1', title: 'First PR', short: 'PR', earned: prCount >= 1 ? '19 Aug' : undefined },
    { id: 'pr5', title: '5 PRs', short: '5', earned: prCount >= 5 ? '12 Nov' : undefined, have: prCount, need: 5 },
    { id: 'kg1', title: 'First kg', short: 'KG', earned: goalDoneKg >= 1 ? '9 Sep' : undefined },
    { id: 'half', title: 'Halfway there', short: '50', earned: goalHalf ? '27 Oct' : undefined, have: goalDoneKg, need: Math.round(goalKg * 5) / 10 },
    { id: 'water', title: 'Water week', short: 'H2O', earned: h % 2 ? '2 Oct' : undefined, have: 4, need: 7 },
    { id: 'steps', title: 'Steps streak', short: 'ST', earned: h % 3 ? '16 Sep' : undefined, have: 3, need: 5 },
    { id: 'assess', title: 'Assessed', short: 'AS', earned: hasPlan || m.pt ? '2 Sep' : undefined },
  ];
  const earnedList = badges.filter((b) => b.earned);
  const closest = badges.filter((b) => !b.earned && b.need).sort((a, b) => (b.have ?? 0) / (b.need ?? 1) - (a.have ?? 0) / (a.need ?? 1))[0] ?? null;

  // weight, one point a week, ending at today's weight; the aim is where the goal ends
  const start = lose ? m.weightKg + goalDoneKg : gain ? m.weightKg - goalDoneKg : m.weightKg;
  const aim = lose ? start - goalKg : gain ? start + goalKg : m.weightKg;
  const wp = Array.from({ length: 12 }, (_, i) => {
    const t = i / 11;
    const v = start + (m.weightKg - start) * t + (r() - 0.5) * 0.5 * (1 - t);
    return Math.round(v * 10) / 10;
  });
  wp[11] = m.weightKg;

  // calories for the last 7 days: mostly near the target, a day or two off
  const kcal = Array.from({ length: 7 }, (_, i) => Math.round((KCAL_TARGET + (r() - 0.45) * 520 + (i === 3 && h % 2 ? 260 : 0)) / 10) * 10);
  const wk = [planned, planned, Math.max(1, planned - (h % 2)), Math.max(1, planned - 1), weekDone];

  let reason = '';
  if (stage === 'behind') reason = (m.checkedIn ? '2 workouts missed this week' : '3 workouts missed, last seen ' + (3 + (h % 4)) + ' days ago');
  if (stage === 'away') reason = 'Last session ' + awayDays + ' days ago';

  const steps = [
    { k: 'First assessment', done: !fresh && (hasPlan || m.pt) },
    { k: 'Set a goal', done: !fresh && m.goalDone > 0 },
    { k: 'Give a workout plan', done: !fresh && hasPlan },
    { k: 'Give a diet plan', done: !fresh && hasPlan },
  ];

  return {
    stage, paceDelta, reason, awayDays, steps, goalKg, goalDoneKg,
    streak: { weeks, history, weekDone, kept, frozen: stage === 'paused', fresh, toBadge: Math.max(0, nextBadge - weeks), nextBadge },
    badges, badgesEarned: earnedList.length, closest, lifts, prCount,
    weight: { now: m.weightKg, start: Math.round(start * 10) / 10, aim: Math.round(aim * 10) / 10, pts: wp },
    kcal, workoutsWeeks: wk, planned, packEnding: !!m.packEnds || (m.pt && (m.left ?? 9) <= 3),
    firstAssess: fresh || !hasPlan,
  };
}

// How far a member is behind the pace they need for the goal (null when on pace): the gap in kilos and days, as the member page says it
export function behindGap(m: Member): { d: number; gap: string } | null {
  const d = m.goalDone - Math.min(1, m.week / Math.max(1, m.weeks));
  if (d > -0.03) return null;
  const kgGoal = /Lose|Gain|Build/i.test(m.goal) ? storyFor(m, null).goalKg : 0;
  const days = Math.max(1, Math.round(Math.abs(d) * m.weeks * 7));
  const kg = Math.max(0.1, Math.round(Math.abs(d) * kgGoal * 10) / 10);
  return { d, gap: (kgGoal ? kg + ' kg, ' : '') + days + (days === 1 ? ' day' : ' days') };
}
