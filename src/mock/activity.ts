import type { Member } from './data';

// What a member does in their own app today: the check-in (location, filled by the app) and what they log or the phone fills in.
// Sample data: a steady made-up value per member. The trainer only reads all of this.
export type Activity = {
  checkedIn: boolean;
  checkInTime: string | null; // today, when checked in
  lastVisit: string; // the last time in the gym before today (or today)
  visitsMonth: number;
  streakWeeks: number;
  weight: { v: string; note: string; by: 'member' };
  water: { v: number; of: number; by: 'member' };
  steps: { v: number; of: number; by: 'phone' };
  meals: { done: number; of: number; kcal: number; of2: number; by: 'member' };
  workout: { state: 'done' | 'planned' | 'none'; label: string };
};

const FEMALE = ['diya', 'isha', 'meera', 'nisha', 'ananya', 'sneha', 'pooja', 'tanvi', 'simran'];
export const genderOf = (m: Member): 'Female' | 'Male' => (FEMALE.includes(m.id) ? 'Female' : 'Male');

const hash = (t: string) => {
  let h = 0;
  for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};
const TIMES = ['6:12 PM', '7:05 AM', '6:40 AM', '5:55 PM', '8:20 AM', '7:30 PM', '6:05 AM'];
const LAST = ['Tue 24 Nov', 'Mon 23 Nov', 'Sun 22 Nov', 'Sat 21 Nov', 'Thu 19 Nov'];

export function activityFor(m: Member): Activity {
  const h = hash(m.id);
  const hasPlan = !!m.plan;
  const mealsOf = hasPlan ? 4 : 0;
  const mealsDone = hasPlan ? Math.min(mealsOf, m.checkedIn ? 2 + (h % 3) : h % 3) : 0;
  return {
    checkedIn: m.checkedIn,
    checkInTime: m.checkedIn ? TIMES[h % TIMES.length] : null,
    lastVisit: m.checkedIn ? 'Today' : LAST[h % LAST.length],
    visitsMonth: 18,
    streakWeeks: 1 + (h % 8),
    weight: { v: m.weightKg.toFixed(1) + ' kg', note: h % 3 === 0 ? 'Logged today' : 'Logged ' + (1 + (h % 4)) + ' days ago', by: 'member' },
    water: { v: Math.round((1.2 + (h % 18) / 10) * 10) / 10, of: 3, by: 'member' },
    steps: { v: 2400 + (h % 7000), of: 8000, by: 'phone' },
    meals: { done: mealsDone, of: mealsOf, kcal: mealsDone * 430 + (h % 120), of2: 1800, by: 'member' },
    workout: m.checkedIn && hasPlan ? { state: 'done', label: 'Workout done' } : hasPlan ? { state: 'planned', label: 'Workout planned today' } : { state: 'none', label: 'No plan yet' },
  };
}
