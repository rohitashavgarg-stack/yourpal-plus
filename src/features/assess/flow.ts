// The first assessment of a member as one flow. It starts with the goal, then (for a weight goal) the target weight, then the days to reach it, then the numbers about the body today.
// The screens a trainer sees depend on the programme (diet or workout) and on the goal. A screen not designed yet shows a placeholder until its look is agreed.
import type { Measures } from './MeasureStep';
export type Kind = 'diet' | 'workout';
export type StepKey = 'goal' | 'target' | 'days' | 'weight' | 'height' | 'measure' | 'bodyfat' | 'sleep' | 'activity' | 'frequency' | 'water' | 'habits' | 'dietpref' | 'disliked' | 'level' | 'bca' | 'cardio' | 'strength' | 'flex' | 'breath' | 'injury' | 'bp' | 'glucose' | 'next';

export const GOALS = ['Weight loss', 'Weight gain', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness', 'Disease management'] as const;
/** Only a weight goal asks for a target weight. */
export const isWeightGoal = (g: string) => g === 'Weight loss' || g === 'Weight gain';

const ALL: Record<Kind, StepKey[]> = {
  workout: ['goal', 'target', 'days', 'weight', 'height', 'measure', 'bodyfat', 'sleep', 'activity', 'frequency', 'water', 'level', 'bca', 'cardio', 'strength', 'flex', 'breath', 'injury', 'bp', 'glucose', 'next'],
  diet: ['goal', 'target', 'days', 'weight', 'height', 'bodyfat', 'sleep', 'activity', 'frequency', 'water', 'habits', 'dietpref', 'disliked', 'injury', 'bp', 'glucose', 'next'],
};

/** The steps for this programme and this goal. */
export const stepsFor = (kind: Kind, goal: string): StepKey[] => ALL[kind].filter((s) => s !== 'target' || isWeightGoal(goal));

export const TITLE: Record<StepKey, string> = {
  goal: 'Goal', target: 'Target weight', days: 'Time to reach it', weight: 'Current weight', height: 'Height', measure: 'Body measurements', bodyfat: 'Body fat', sleep: 'Sleep duration', activity: 'Activity level', frequency: 'Workouts a week',
  water: 'Water intake', habits: 'Eating habits', dietpref: 'Diet preference', disliked: 'Disliked foods', level: 'Training level', bca: 'Body composition report', cardio: 'Cardio test', strength: 'Strength test',
  flex: 'Flexibility test', breath: 'Breath-hold test', injury: 'Injuries and diseases', bp: 'Blood pressure', glucose: 'Blood glucose', next: 'Next assessment',
};

/** What has been entered so far, kept while the flow is open. */
export type Answers = { goal: string; targetKg: number; days: number; heightCm: number; weightKg: number; measures: Measures };
