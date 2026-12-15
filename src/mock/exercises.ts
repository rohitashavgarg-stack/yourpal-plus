import { library } from '@/mock/data';
import type { LibItem, LibKind } from '@/mock/data';

// The trainer's exercise library: about 110 exercises, each with a main muscle group, the equipment it needs and a type.
export type ExType = 'Strength' | 'Bodyweight' | 'Cardio' | 'Core' | 'Mobility';
export type SetRow = { a: string; kg: string; rest: number }; // a: reps, or seconds in a duration-based exercise; rest in seconds
export type LibEx = LibItem & { group: string; type: ExType; custom?: boolean; timed?: boolean; secondary?: string[]; calories?: number; sets?: SetRow[]; tips?: string; instructions?: string };

export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Glutes', 'Core', 'Full body'];
export const EQUIPMENT = ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight', 'Kettlebell', 'Band', 'Cardio machine'];
export const TYPES: ExType[] = ['Strength', 'Bodyweight', 'Cardio', 'Core', 'Mobility'];

// [name, muscle group, equipment, type, secondary muscles]
const RAW: [string, string, string, ExType, string][] = [
  ['Barbell Bench Press', 'Chest', 'Barbell', 'Strength', 'Shoulders, Arms'],
  ['Barbell Incline Bench Press', 'Chest', 'Barbell', 'Strength', 'Shoulders, Arms'],
  ['Dumbbell Bench Press', 'Chest', 'Dumbbell', 'Strength', 'Shoulders, Arms'],
  ['Dumbbell Incline Bench Press', 'Chest', 'Dumbbell', 'Strength', 'Shoulders'],
  ['Dumbbell Decline Press', 'Chest', 'Dumbbell', 'Strength', 'Arms'],
  ['Dumbbell Fly', 'Chest', 'Dumbbell', 'Strength', 'Shoulders'],
  ['Incline Dumbbell Fly', 'Chest', 'Dumbbell', 'Strength', 'Shoulders'],
  ['Cable Crossover', 'Chest', 'Cable', 'Strength', 'Shoulders'],
  ['Low Cable Fly', 'Chest', 'Cable', 'Strength', 'Shoulders'],
  ['Machine Chest Press', 'Chest', 'Machine', 'Strength', 'Arms'],
  ['Pec Deck', 'Chest', 'Machine', 'Strength', 'Shoulders'],
  ['Push-up', 'Chest', 'Bodyweight', 'Bodyweight', 'Arms, Core'],
  ['Archer Push-up', 'Chest', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Diamond Push-up', 'Chest', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Chest Dip', 'Chest', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Band Chest Press', 'Chest', 'Band', 'Strength', 'Arms'],

  ['Barbell Deadlift', 'Back', 'Barbell', 'Strength', 'Legs, Glutes'],
  ['Barbell Bent-over Row', 'Back', 'Barbell', 'Strength', 'Arms'],
  ['Pendlay Row', 'Back', 'Barbell', 'Strength', 'Arms'],
  ['Dumbbell Deadlift', 'Back', 'Dumbbell', 'Strength', 'Legs'],
  ['One-arm Dumbbell Row', 'Back', 'Dumbbell', 'Strength', 'Arms'],
  ['Chest-supported Row', 'Back', 'Dumbbell', 'Strength', 'Arms'],
  ['Cable Seated Row', 'Back', 'Cable', 'Strength', 'Arms'],
  ['Lat Pulldown', 'Back', 'Cable', 'Strength', 'Arms'],
  ['Close-grip Lat Pulldown', 'Back', 'Cable', 'Strength', 'Arms'],
  ['Straight-arm Pulldown', 'Back', 'Cable', 'Strength', 'Core'],
  ['Face Pull', 'Back', 'Cable', 'Strength', 'Shoulders'],
  ['Machine Row', 'Back', 'Machine', 'Strength', 'Arms'],
  ['Assisted Pull-up', 'Back', 'Machine', 'Strength', 'Arms'],
  ['Pull-up', 'Back', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Chin-up', 'Back', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Inverted Row', 'Back', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Back Extension', 'Back', 'Bodyweight', 'Bodyweight', 'Glutes'],
  ['Kettlebell Swing', 'Back', 'Kettlebell', 'Strength', 'Glutes, Legs'],
  ['Band Pull-apart', 'Back', 'Band', 'Strength', 'Shoulders'],

  ['Barbell Overhead Press', 'Shoulders', 'Barbell', 'Strength', 'Arms'],
  ['Dumbbell Shoulder Press', 'Shoulders', 'Dumbbell', 'Strength', 'Arms'],
  ['Arnold Press', 'Shoulders', 'Dumbbell', 'Strength', 'Arms'],
  ['Dumbbell Lateral Raise', 'Shoulders', 'Dumbbell', 'Strength', ''],
  ['Dumbbell Front Raise', 'Shoulders', 'Dumbbell', 'Strength', ''],
  ['Rear Delt Fly', 'Shoulders', 'Dumbbell', 'Strength', 'Back'],
  ['Dumbbell Shrug', 'Shoulders', 'Dumbbell', 'Strength', 'Back'],
  ['Cable Lateral Raise', 'Shoulders', 'Cable', 'Strength', ''],
  ['Machine Shoulder Press', 'Shoulders', 'Machine', 'Strength', 'Arms'],
  ['Pike Push-up', 'Shoulders', 'Bodyweight', 'Bodyweight', 'Arms'],
  ['Kettlebell Press', 'Shoulders', 'Kettlebell', 'Strength', 'Arms'],
  ['Band Lateral Raise', 'Shoulders', 'Band', 'Strength', ''],

  ['Barbell Curl', 'Arms', 'Barbell', 'Strength', 'Biceps'],
  ['Close-grip Bench Press', 'Arms', 'Barbell', 'Strength', 'Chest'],
  ['Skull Crusher', 'Arms', 'Barbell', 'Strength', 'Triceps'],
  ['Dumbbell Curl', 'Arms', 'Dumbbell', 'Strength', 'Biceps'],
  ['Hammer Curl', 'Arms', 'Dumbbell', 'Strength', 'Biceps'],
  ['Incline Dumbbell Curl', 'Arms', 'Dumbbell', 'Strength', 'Biceps'],
  ['Concentration Curl', 'Arms', 'Dumbbell', 'Strength', 'Biceps'],
  ['Overhead Triceps Extension', 'Arms', 'Dumbbell', 'Strength', 'Triceps'],
  ['Triceps Kickback', 'Arms', 'Dumbbell', 'Strength', 'Triceps'],
  ['Cable Triceps Pushdown', 'Arms', 'Cable', 'Strength', 'Triceps'],
  ['Cable Rope Curl', 'Arms', 'Cable', 'Strength', 'Biceps'],
  ['Machine Preacher Curl', 'Arms', 'Machine', 'Strength', 'Biceps'],
  ['Bench Dip', 'Arms', 'Bodyweight', 'Bodyweight', 'Triceps'],
  ['Band Curl', 'Arms', 'Band', 'Strength', 'Biceps'],

  ['Barbell Back Squat', 'Legs', 'Barbell', 'Strength', 'Glutes, Core'],
  ['Barbell Front Squat', 'Legs', 'Barbell', 'Strength', 'Core'],
  ['Barbell Romanian Deadlift', 'Legs', 'Barbell', 'Strength', 'Back, Glutes'],
  ['Dumbbell Romanian Deadlift', 'Legs', 'Dumbbell', 'Strength', 'Back, Glutes'],
  ['Goblet Squat', 'Legs', 'Dumbbell', 'Strength', 'Glutes'],
  ['Dumbbell Lunge', 'Legs', 'Dumbbell', 'Strength', 'Glutes'],
  ['Bulgarian Split Squat', 'Legs', 'Dumbbell', 'Strength', 'Glutes'],
  ['Step-up', 'Legs', 'Dumbbell', 'Strength', 'Glutes'],
  ['Dumbbell Calf Raise', 'Legs', 'Dumbbell', 'Strength', ''],
  ['Leg Press', 'Legs', 'Machine', 'Strength', 'Glutes'],
  ['Leg Extension', 'Legs', 'Machine', 'Strength', ''],
  ['Seated Leg Curl', 'Legs', 'Machine', 'Strength', ''],
  ['Lying Leg Curl', 'Legs', 'Machine', 'Strength', ''],
  ['Hack Squat', 'Legs', 'Machine', 'Strength', 'Glutes'],
  ['Standing Calf Raise', 'Legs', 'Machine', 'Strength', ''],
  ['Bodyweight Squat', 'Legs', 'Bodyweight', 'Bodyweight', 'Glutes'],
  ['Walking Lunge', 'Legs', 'Bodyweight', 'Bodyweight', 'Glutes'],
  ['Wall Sit', 'Legs', 'Bodyweight', 'Bodyweight', 'Glutes'],
  ['Jump Squat', 'Legs', 'Bodyweight', 'Bodyweight', 'Glutes'],
  ['Kettlebell Goblet Squat', 'Legs', 'Kettlebell', 'Strength', 'Glutes'],
  ['Band Squat', 'Legs', 'Band', 'Strength', 'Glutes'],

  ['Barbell Hip Thrust', 'Glutes', 'Barbell', 'Strength', 'Legs'],
  ['Dumbbell Glute Bridge', 'Glutes', 'Dumbbell', 'Strength', 'Legs'],
  ['Cable Kickback', 'Glutes', 'Cable', 'Strength', 'Legs'],
  ['Cable Pull-through', 'Glutes', 'Cable', 'Strength', 'Back'],
  ['Machine Hip Abduction', 'Glutes', 'Machine', 'Strength', ''],
  ['Glute Bridge', 'Glutes', 'Bodyweight', 'Bodyweight', 'Legs'],
  ['Single-leg Glute Bridge', 'Glutes', 'Bodyweight', 'Bodyweight', 'Legs'],
  ['Donkey Kick', 'Glutes', 'Bodyweight', 'Bodyweight', ''],
  ['Fire Hydrant', 'Glutes', 'Bodyweight', 'Bodyweight', ''],
  ['Band Lateral Walk', 'Glutes', 'Band', 'Strength', 'Legs'],

  ['Plank', 'Core', 'Bodyweight', 'Core', 'Shoulders'],
  ['Side Plank', 'Core', 'Bodyweight', 'Core', 'Shoulders'],
  ['Crunch', 'Core', 'Bodyweight', 'Core', ''],
  ['Bicycle Crunch', 'Core', 'Bodyweight', 'Core', ''],
  ['Leg Raise', 'Core', 'Bodyweight', 'Core', 'Hips'],
  ['Hanging Knee Raise', 'Core', 'Bodyweight', 'Core', 'Hips'],
  ['Russian Twist', 'Core', 'Bodyweight', 'Core', ''],
  ['Mountain Climber', 'Core', 'Bodyweight', 'Core', 'Shoulders'],
  ['Dead Bug', 'Core', 'Bodyweight', 'Core', ''],
  ['Bird Dog', 'Core', 'Bodyweight', 'Core', 'Back'],
  ['Cable Woodchop', 'Core', 'Cable', 'Core', ''],
  ['Cable Crunch', 'Core', 'Cable', 'Core', ''],
  ['Ab Wheel Rollout', 'Core', 'Bodyweight', 'Core', 'Shoulders'],
  ['Kettlebell Windmill', 'Core', 'Kettlebell', 'Core', 'Shoulders'],
  ['Pallof Press', 'Core', 'Band', 'Core', ''],

  ['Burpee', 'Full body', 'Bodyweight', 'Cardio', ''],
  ['Jumping Jacks', 'Full body', 'Bodyweight', 'Cardio', ''],
  ['High Knees', 'Full body', 'Bodyweight', 'Cardio', 'Legs'],
  ['Skater Jump', 'Full body', 'Bodyweight', 'Cardio', 'Legs'],
  ['Treadmill Run', 'Full body', 'Cardio machine', 'Cardio', 'Legs'],
  ['Incline Treadmill Walk', 'Full body', 'Cardio machine', 'Cardio', 'Legs'],
  ['Stationary Bike', 'Full body', 'Cardio machine', 'Cardio', 'Legs'],
  ['Rowing Machine', 'Full body', 'Cardio machine', 'Cardio', 'Back, Legs'],
  ['Elliptical', 'Full body', 'Cardio machine', 'Cardio', 'Legs'],
  ['Stair Climber', 'Full body', 'Cardio machine', 'Cardio', 'Glutes'],
  ['Battle Ropes', 'Full body', 'Bodyweight', 'Cardio', 'Shoulders'],
  ['Kettlebell Clean and Press', 'Full body', 'Kettlebell', 'Strength', 'Shoulders'],
  ['Barbell Thruster', 'Full body', 'Barbell', 'Strength', 'Legs, Shoulders'],
  ['Dumbbell Thruster', 'Full body', 'Dumbbell', 'Strength', 'Legs, Shoulders'],
  ['Farmer’s Carry', 'Full body', 'Dumbbell', 'Strength', 'Core'],

  ['Cat and Cow', 'Back', 'Bodyweight', 'Mobility', 'Core'],
  ['Child’s Pose', 'Back', 'Bodyweight', 'Mobility', ''],
  ['World’s Greatest Stretch', 'Full body', 'Bodyweight', 'Mobility', 'Hips'],
  ['Hip Opener', 'Legs', 'Bodyweight', 'Mobility', 'Hips'],
  ['Thoracic Rotation', 'Back', 'Bodyweight', 'Mobility', 'Shoulders'],
  ['Shoulder Dislocate', 'Shoulders', 'Band', 'Mobility', ''],
  ['Hamstring Stretch', 'Legs', 'Bodyweight', 'Mobility', ''],
];

// Exercises the trainer makes by hand join the library for this session and show first, marked as theirs.
export function addCustomExercise(v: { name: string; muscle: string; equipment: string; kind: 'Weights' | 'Bodyweight' | 'Timed' }): LibEx {
  const ex: LibEx = {
    id: 'cx' + (EXERCISES.length + 1) + Math.random().toString(36).slice(2, 5),
    name: v.name,
    group: v.muscle,
    type: v.kind === 'Weights' ? 'Strength' : v.kind === 'Timed' ? 'Core' : 'Bodyweight',
    muscles: v.muscle,
    equipment: v.equipment,
    kind: 'main',
    custom: true,
    timed: v.kind === 'Timed',
  };
  EXERCISES.unshift(ex);
  return ex;
}

export const EXERCISES: LibEx[] = RAW.map(([name, group, equipment, type, more], i) => ({
  id: 'x' + (i + 1),
  name,
  group,
  type,
  muscles: more ? group + ', ' + more : group,
  equipment,
  kind: 'main' as const,
}));

/** The muscles an exercise also works, as the Create exercise page offers them. */
export const SECONDARY = ['Abs', 'Back', 'Chest', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Calves', 'Core'];

export type NewExercise = { name: string; group: string; secondary: string[]; calories?: number; mode: 'reps' | 'time'; sets: SetRow[]; equipment?: string; tips?: string; instructions?: string; kind?: LibKind };

/** An exercise by id: the main library, or a warm-up or cool-down the trainer made themselves. */
export const findExercise = (id?: string): LibEx | undefined => {
  const main = EXERCISES.find((x) => x.id === id);
  if (main) return main;
  const l = library.find((x) => x.id === id);
  if (!l) return undefined;
  // a built-in warm-up or cool-down is filled in with the same facts as any exercise the first time it is opened, so it can be edited too
  if (!('group' in l)) {
    const first = l.muscles.split(',')[0].trim();
    const cardio = /treadmill|bike/i.test(l.equipment);
    Object.assign(l, { group: first === 'Hips' ? 'Legs' : MUSCLES.includes(first) ? first : 'Full body', type: cardio ? 'Cardio' : 'Mobility', timed: /sec|min/.test(l.detail ?? ''), equipment: cardio ? 'Cardio machine' : l.equipment });
  }
  return l as LibEx;
};
// the short line a warm-up or cool-down shows in a list: its time, or its reps
const lightDetail = (v: NewExercise) => (v.mode === 'time' ? (parseInt(v.sets[0]?.a, 10) || 30) + ' sec' : (parseInt(v.sets[0]?.a, 10) || 10) + ' reps');
/** Changes an exercise in the library in place (the Edit button on its detail page). */
export function updateExercise(id: string, v: NewExercise): LibEx | undefined {
  const ex = findExercise(id);
  if (!ex) return undefined;
  const weighted = v.mode === 'reps' && v.sets.some((s) => (parseFloat(s.kg) || 0) > 0);
  Object.assign(ex, { name: v.name, group: v.group, type: weighted ? 'Strength' : v.mode === 'time' ? 'Core' : ex.type === 'Strength' && v.mode === 'reps' ? 'Strength' : 'Bodyweight', muscles: [v.group, ...v.secondary].join(', '), timed: v.mode === 'time', secondary: v.secondary, calories: v.calories, sets: v.sets, equipment: v.equipment ?? '', tips: v.tips, instructions: v.instructions });
  const kind = v.kind ?? ex.kind;
  if (kind !== ex.kind) {
    // moved to another part of the workout: it leaves one list and joins the other
    const from = ex.kind === 'main' ? EXERCISES : library;
    from.splice(from.indexOf(ex), 1);
    ex.kind = kind;
    (kind === 'main' ? EXERCISES : library).unshift(ex);
  }
  ex.detail = kind === 'main' ? undefined : lightDetail(v);
  return ex;
}
/** An exercise made on the Create exercise page. It joins the library and shows first, marked as the trainer's own. */
export function createExercise(v: NewExercise): LibEx {
  const weighted = v.mode === 'reps' && v.sets.some((s) => (parseFloat(s.kg) || 0) > 0);
  const ex: LibEx = {
    id: 'cx' + (EXERCISES.length + 1) + Math.random().toString(36).slice(2, 5),
    name: v.name,
    group: v.group,
    type: weighted ? 'Strength' : v.mode === 'time' ? 'Core' : 'Bodyweight',
    muscles: [v.group, ...v.secondary].join(', '),
    equipment: v.equipment ?? '',
    kind: v.kind ?? 'main',
    custom: true,
    timed: v.mode === 'time',
    secondary: v.secondary,
    calories: v.calories,
    sets: v.sets,
    tips: v.tips,
    instructions: v.instructions,
    detail: v.kind && v.kind !== 'main' ? lightDetail(v) : undefined,
  };
  // a warm-up or cool-down joins the same library list, marked with its own kind
  (ex.kind === 'main' ? EXERCISES : library).unshift(ex);
  return ex;
}
