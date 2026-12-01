// The first assessment of a member as one flow. It starts with the goal, then (for a weight goal) the target weight, then the days to reach it, then the numbers about the body today.
// The screens a trainer sees depend on the programme (diet or workout) and on the goal. A screen not designed yet shows a placeholder until its look is agreed.
import type { Measures } from './MeasureStep';
export type Kind = 'diet' | 'workout';
export type StepKey = 'goal' | 'target' | 'days' | 'weight' | 'height' | 'measure' | 'bodyfat' | 'sleep' | 'water' | 'activity' | 'frequency' | 'dietintro' | 'lifestyle' | 'dietpref' | 'allergy' | 'dislikes' | 'level' | 'bca' | 'cardio' | 'strength' | 'flex' | 'breath' | 'injury' | 'vitals' | 'next' | 'summary';

export const GOALS = ['Weight loss', 'Weight gain', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness', 'Disease management'] as const;
/** Only a weight goal asks for a target weight. */
export const isWeightGoal = (g: string) => g === 'Weight loss' || g === 'Weight gain';

// Fewer steps: the target weight and the duration are two screens (the target only for a weight goal), blood pressure and glucose are one (Vitals), and what a client eats and avoids is one (Food).
const ALL: Record<Kind, StepKey[]> = {
  workout: ['goal', 'target', 'days', 'weight', 'height', 'measure', 'bodyfat', 'sleep', 'water', 'activity', 'frequency', 'level', 'bca', 'cardio', 'strength', 'flex', 'breath', 'injury', 'vitals', 'next', 'summary'],
  diet: ['goal', 'target', 'days', 'weight', 'height', 'measure', 'bodyfat', 'bca', 'sleep', 'water', 'activity', 'frequency', 'dietintro', 'lifestyle', 'dietpref', 'allergy', 'dislikes', 'vitals', 'next', 'summary'],
};

/** The steps for this programme. */
export const stepsFor = (kind: Kind, goal?: string): StepKey[] => ALL[kind].filter((k) => k !== 'target' || (goal ? isWeightGoal(goal) : true));

export const TITLE: Record<StepKey, string> = {
  goal: 'Goal', target: 'Target weight', days: 'Duration', weight: 'Current weight', height: 'Height', measure: 'Body measurements', bodyfat: 'Body fat', sleep: 'Sleep', water: 'Water', activity: 'Activity level', frequency: 'Workouts a week',
  dietintro: 'Diet assessment', lifestyle: 'Lifestyle habits', dietpref: 'Dietary preferences', allergy: 'Allergies and diseases', dislikes: 'Disliked foods', level: 'Training level', bca: 'Body composition report', cardio: 'Cardiovascular endurance', strength: 'Strength test',
  flex: 'Flexibility test', breath: 'Breath-hold test', injury: 'Injuries and diseases', vitals: 'Vitals', next: 'Next assessment', summary: 'Summary',
};

/** What has been entered so far, kept while the flow is open. */
export type Answers = { goal: string; targetKg: number; days: number; heightCm: number; weightKg: number; measures: Measures; bodyFat: number | null; fatNotSure: boolean; x: Record<string, any> };
