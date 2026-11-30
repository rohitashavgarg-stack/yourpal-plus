// The first assessment of a member as one flow. The screens a trainer sees depend on the programme: diet or workout. Screens both share come first.
// Each key is a screen; a screen not designed yet shows a placeholder until we decide its look.
export type Kind = 'diet' | 'workout';
export type StepKey = 'height' | 'weight' | 'measure' | 'bodyfat' | 'sleep' | 'activity' | 'frequency' | 'water' | 'habits' | 'dietpref' | 'disliked' | 'level' | 'bca' | 'cardio' | 'strength' | 'flex' | 'breath' | 'injury' | 'bp' | 'glucose' | 'next';

export const FLOW: Record<Kind, StepKey[]> = {
  workout: ['height', 'weight', 'measure', 'bodyfat', 'sleep', 'activity', 'frequency', 'water', 'level', 'bca', 'cardio', 'strength', 'flex', 'breath', 'injury', 'bp', 'glucose', 'next'],
  diet: ['height', 'weight', 'bodyfat', 'sleep', 'activity', 'frequency', 'water', 'habits', 'dietpref', 'disliked', 'injury', 'bp', 'glucose', 'next'],
};

export const TITLE: Record<StepKey, string> = {
  height: 'Height', weight: 'Weight', measure: 'Body measurements', bodyfat: 'Body fat', sleep: 'Sleep duration', activity: 'Activity level', frequency: 'Workouts a week', water: 'Water intake',
  habits: 'Eating habits', dietpref: 'Diet preference', disliked: 'Disliked foods', level: 'Training level', bca: 'Body composition report', cardio: 'Cardio test', strength: 'Strength test',
  flex: 'Flexibility test', breath: 'Breath-hold test', injury: 'Injuries and diseases', bp: 'Blood pressure', glucose: 'Blood glucose', next: 'Next assessment',
};

/** What has been entered so far, kept while the flow is open. */
export type Answers = { heightCm: number; weightKg: number };
