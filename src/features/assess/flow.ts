// The first assessment of a member as one flow. It starts with the goal, then (for a weight goal) the target weight, then the days to reach it, then the numbers about the body today.
// The screens a trainer sees depend on the programme (diet or workout) and on the goal. A screen not designed yet shows a placeholder until its look is agreed.
import type { Measures } from './MeasureStep';
export type Kind = 'diet' | 'workout';
export type StepKey = 'goal' | 'goaltime' | 'weight' | 'height' | 'measure' | 'bodyfat' | 'sleepwater' | 'activity' | 'frequency' | 'food' | 'habits' | 'level' | 'bca' | 'cardio' | 'strength' | 'flex' | 'breath' | 'injury' | 'vitals' | 'next';

export const GOALS = ['Weight loss', 'Weight gain', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness', 'Disease management'] as const;
/** Only a weight goal asks for a target weight. */
export const isWeightGoal = (g: string) => g === 'Weight loss' || g === 'Weight gain';

// Fewer steps: the target and the time are one screen, sleep and water are one, blood pressure and glucose are one (Vitals), and what a client eats and avoids is one (Food).
const ALL: Record<Kind, StepKey[]> = {
  workout: ['goal', 'goaltime', 'weight', 'height', 'measure', 'bodyfat', 'sleepwater', 'activity', 'frequency', 'level', 'bca', 'cardio', 'strength', 'flex', 'breath', 'injury', 'vitals', 'next'],
  diet: ['goal', 'goaltime', 'weight', 'height', 'bodyfat', 'sleepwater', 'activity', 'frequency', 'food', 'habits', 'injury', 'vitals', 'next'],
};

/** The steps for this programme. */
export const stepsFor = (kind: Kind, _goal?: string): StepKey[] => ALL[kind];

export const TITLE: Record<StepKey, string> = {
  goal: 'Goal', goaltime: 'Target and time', weight: 'Current weight', height: 'Height', measure: 'Body measurements', bodyfat: 'Body fat', sleepwater: 'Sleep and water', activity: 'Activity level', frequency: 'Workouts a week',
  food: 'Food', habits: 'Eating habits', level: 'Training level', bca: 'Body composition report', cardio: 'Cardio test', strength: 'Strength test',
  flex: 'Flexibility test', breath: 'Breath-hold test', injury: 'Injuries and diseases', vitals: 'Vitals', next: 'Next assessment',
};

/** What has been entered so far, kept while the flow is open. */
export type Answers = { goal: string; targetKg: number; days: number; heightCm: number; weightKg: number; measures: Measures };
