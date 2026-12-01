import { useSyncExternalStore } from 'react';
import type { DayLog, LoggedEx, LoggedFood, LoggedMeal, WorkoutState } from '@/mock/dayLogs';

// What the trainer logged or changed on a member's day, from the day page. It sits on top of what the member logged: the member's own entry is kept as it is
// until the trainer saves a change, and the page then says "Logged by Coach Vikram" or "Edited by Coach Vikram". Sample state for this session.
export type WorkoutEdit = { exercises: LoggedEx[]; minutes: number; skipped?: boolean; how: 'logged' | 'edited' };
export type MealEdit = { foods: LoggedFood[]; time: string; how: 'logged' | 'edited' };
type DayEdit = { workout?: WorkoutEdit; meals?: Record<string, MealEdit> };

let data: Record<string, DayEdit> = {};
let version = 0;
const subs = new Set<() => void>();
const bump = () => { version += 1; subs.forEach((f) => f()); };
const key = (memberId: string, back: number) => memberId + ':' + back;

export const saveWorkoutEdit = (memberId: string, back: number, e: WorkoutEdit) => {
  const k = key(memberId, back);
  data = { ...data, [k]: { ...data[k], workout: e } };
  bump();
};
export const saveMealEdit = (memberId: string, back: number, meal: string, e: MealEdit) => {
  const k = key(memberId, back);
  data = { ...data, [k]: { ...data[k], meals: { ...(data[k]?.meals ?? {}), [meal]: e } } };
  bump();
};
/** Take back what the trainer logged on a day: the member's own entry shows again. */
export const clearDayEdit = (memberId: string, back: number) => {
  const next = { ...data };
  delete next[key(memberId, back)];
  data = next;
  bump();
};

/** Re-renders the caller whenever the trainer saves something, so lists built from applyEdits stay current. */
export const useDayEdits = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => version, () => 0);

const stateOf = (ex: LoggedEx[]): WorkoutState => {
  const on = ex.filter((e) => e.sets.length > 0);
  if (!on.length) return 'missed';
  return on.length === ex.length && on.every((e) => e.sets.length >= e.planned) ? 'done' : 'part';
};

/** A day as the page shows it: the member's log with the trainer's changes laid over it. */
export function applyEdits(memberId: string, log: DayLog): DayLog {
  const ed = data[key(memberId, log.back)];
  if (!ed) return log;
  let out = log;
  if (ed.workout) {
    const w = ed.workout;
    out = {
      ...out,
      coach: w.how,
      workout: w.skipped
        ? { ...out.workout, state: 'skipped', minutes: 0, span: '', burned: 0 }
        : { ...out.workout, exercises: w.exercises, state: stateOf(w.exercises), minutes: w.minutes, span: w.minutes + ' min', burned: w.minutes * 7 },
    };
  }
  if (ed.meals) {
    const meals: LoggedMeal[] = out.meals.map((ml) => {
      const e = ed.meals![ml.name];
      if (!e) return ml;
      const foods = e.foods;
      return { ...ml, foods, time: foods.length ? e.time : '', state: foods.length ? 'logged' : ml.state === 'logged' ? 'missed' : ml.state, kcal: foods.reduce((a, x) => a + x.kcal, 0), coach: e.how };
    });
    out = { ...out, meals, mealsDone: meals.filter((x) => x.state === 'logged').length, kcal: meals.reduce((a, x) => a + x.kcal, 0) };
  }
  return out;
}
