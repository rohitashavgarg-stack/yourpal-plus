import { foodLibrary } from '@/mock/foods';

// What a member logged in their own app, day by day: the workout (each exercise with the sets done) and every meal (the foods eaten).
// Sample data built from the member's plan and library until the real logs arrive: one steady made-up day for each member and each day back.
// The trainer only reads all of this.
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const hashOf = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };

export type LoggedSet = { w: number; r: number };
export type LoggedEx = { name: string; type: 'Weighted' | 'Bodyweight' | 'Timed'; planned: number; sets: LoggedSet[]; plan?: LoggedSet[] };
export type WorkoutState = 'done' | 'part' | 'missed' | 'rest' | 'later' | 'none' | 'skipped';
export type DayWorkout = { state: WorkoutState; title: string; minutes: number; span: string; burned: number; effort: number; exercises: LoggedEx[] };
export type LoggedFood = { name: string; qty: string; kcal: number; protein: number; carbs: number; fat: number; mark: 'veg' | 'egg' | 'non' };
export type LoggedMeal = { name: string; time: string; state: 'logged' | 'missed' | 'later'; foods: LoggedFood[]; kcal: number; planned?: LoggedFood[]; plannedTime?: string; coach?: 'logged' | 'edited' };
export type DayLog = { back: number; date: Date; label: string; day: number; mon: string; hasPlan: boolean; workout: DayWorkout; meals: LoggedMeal[]; mealsDone: number; kcal: number; water: string; steps: number; cheat?: boolean; coach?: 'logged' | 'edited' };

type Plan = [string, 'Weighted' | 'Bodyweight' | 'Timed', [number, number][]];
const DAYS_PLAN: { title: string; ex: Plan[] }[] = [
  { title: 'Push day', ex: [['Dumbbell Incline Bench Press', 'Weighted', [[20, 10], [22.5, 8], [22.5, 8]]], ['Push-up', 'Bodyweight', [[0, 12], [0, 12], [0, 10]]], ['Cable Crossover', 'Weighted', [[15, 12], [15, 12], [17.5, 10]]], ['Plank', 'Timed', [[0, 45], [0, 45], [0, 30]]]] },
  { title: 'Pull day', ex: [['Cable Seated Row', 'Weighted', [[40, 12], [45, 10], [45, 10]]], ['Lat Pulldown', 'Weighted', [[40, 12], [45, 10], [45, 8]]], ['One-arm Dumbbell Row', 'Weighted', [[16, 12], [18, 10], [18, 10]]], ['Face Pull', 'Weighted', [[20, 15], [20, 15], [22.5, 12]]]] },
  { title: 'Leg day', ex: [['Barbell Squat', 'Weighted', [[50, 10], [60, 8], [60, 8]]], ['Leg Press', 'Weighted', [[100, 12], [120, 10], [120, 10]]], ['Dumbbell Romanian Deadlift', 'Weighted', [[20, 12], [22.5, 10], [22.5, 10]]], ['Plank', 'Timed', [[0, 45], [0, 45], [0, 30]]]] },
];
const MEALS = [{ name: 'Breakfast', time: [8, 10], cat: 'Breakfast', n: 2 }, { name: 'Lunch', time: [13, 15], cat: 'Mains', n: 3 }, { name: 'Snack', time: [17, 5], cat: 'Snacks', n: 2 }, { name: 'Dinner', time: [20, 30], cat: 'Mains', n: 3 }];
const clock = (h: number, m: number) => (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm');

/** The plain facts of one day: how the workout went and how many meals were logged. */
export function dayFacts(m: { id: string; plan?: string | null }, back: number) {
  const d = new Date(2026, 10, 24); d.setDate(d.getDate() - back);
  const wd = (d.getDay() + 6) % 7; // Monday is 0
  const trains = m.plan ? (m.plan.includes('3') ? [0, 2, 4] : m.plan.includes('4') ? [0, 1, 3, 4] : [0, 2, 4, 5]).includes(wd) : false;
  const h = hashOf(m.id + back);
  const total = 6;
  const workout: WorkoutState = !m.plan ? 'none' : !trains ? 'rest' : back <= 0 ? 'later' : h % 5 === 0 ? 'missed' : h % 4 === 0 ? 'part' : 'done';
  const done = workout === 'done' ? total : workout === 'part' ? 3 + (h % 2) : 0;
  const meals = !m.plan || back < 0 ? 0 : back === 0 ? Math.min(4, 1 + (h % 3)) : h % 6 === 0 ? 1 : 2 + (h % 3);
  return { d, label: DAY[d.getDay()], date: d.getDate(), mon: d.toLocaleString('en', { month: 'short' }), workout, done, total, meals, water: (1.4 + (h % 15) / 10).toFixed(1), steps: 3200 + (h % 6500) };
}

export function dayLogFor(m: { id: string; plan?: string | null }, back: number): DayLog {
  const f = dayFacts(m, back);
  const h = hashOf(m.id + back);
  const hasPlan = !!m.plan;

  // the workout: the exercises of the day, each with the sets that were logged
  const day = DAYS_PLAN[(f.d.getDay() + h) % DAYS_PLAN.length];
  const exercises: LoggedEx[] = f.workout === 'rest' || f.workout === 'none' ? [] : day.ex.map(([name, type, sets], i) => {
    const logged = f.workout === 'done' ? sets.length : f.workout === 'part' ? (i < 2 ? sets.length : 0) : 0;
    return { name, type, planned: sets.length, plan: sets.map(([w, r]) => ({ w, r })), sets: sets.slice(0, logged).map(([w, r], k) => ({ w: type === 'Weighted' && (h + i + k) % 7 === 0 ? w + 2.5 : w, r: type === 'Weighted' && (h + i + k) % 5 === 0 ? Math.max(5, r - 2) : r })) };
  });
  const minutes = f.workout === 'done' ? 44 + (h % 22) : f.workout === 'part' ? 24 + (h % 12) : 0;

  // the meals: which were logged, and the foods in each from the food library
  const loggedIdx = f.meals >= 4 ? [0, 1, 2, 3] : f.meals === 3 ? [0, 1, 3] : f.meals === 2 ? [0, 1] : f.meals === 1 ? [0] : [];
  const meals: LoggedMeal[] = !hasPlan ? [] : MEALS.map((ml, i) => {
    const pool = foodLibrary.filter((x) => x.cat === ml.cat);
    const planned = pool.length ? Array.from({ length: ml.n }, (_, k) => pool[(h + i * 3 + k * 5) % pool.length]).filter((x, k, a) => a.indexOf(x) === k).map((x) => ({ name: x.name, qty: x.serving, kcal: x.kcal, protein: x.protein, carbs: x.carbs ?? Math.round(((x.kcal - x.protein * 4) * 0.75) / 4), fat: x.fat ?? Math.round(((x.kcal - x.protein * 4) * 0.25) / 9), mark: x.mark })) : [];
    const foods = loggedIdx.includes(i) ? planned : [];
    const plannedTime = clock(ml.time[0], (ml.time[1] + (h % 20)) % 60);
    const logged = foods.length > 0;
    return { name: ml.name, time: logged ? plannedTime : '', state: logged ? 'logged' : back <= 0 ? 'later' : 'missed', foods, kcal: foods.reduce((a, x) => a + x.kcal, 0), planned, plannedTime };
  });

  return { back, date: f.d, label: f.label, day: f.date, mon: f.mon, hasPlan, workout: { state: f.workout, title: day.title, minutes, span: minutes ? clock(18, h % 30).replace(/ pm$/, '') + ' – ' + clock(18 + Math.floor(((h % 30) + minutes) / 60), ((h % 30) + minutes) % 60) : '', burned: minutes * 7, effort: 5 + (h % 4), exercises }, meals, mealsDone: meals.filter((x) => x.state === 'logged').length, kcal: meals.reduce((a, x) => a + x.kcal, 0), water: f.water, steps: f.steps, cheat: hasPlan && f.d.getDay() === 0 }; // Sunday is the sample cheat day
}
