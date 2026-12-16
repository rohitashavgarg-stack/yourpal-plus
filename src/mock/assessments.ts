// Assessment history of a member (sample data). The trainer records an assessment at the gym; every page here only reads it.
export type Test = { key: string; name: string; unit: string; before: number; now: number; better: 'down' | 'up' };

// The seven tests: weight, waist, body fat, leg press (5 reps), bench press (5 reps), toe touch and resting heart rate.
export const testsFor = (kg: number, seed: number): Test[] => [
  { key: 'weight', name: 'Weight', unit: 'kg', before: Math.round((kg + 1.8) * 10) / 10, now: kg, better: 'down' },
  { key: 'waist', name: 'Waist', unit: 'cm', before: 92 + seed, now: 89 + seed, better: 'down' },
  { key: 'fat', name: 'Body fat', unit: '%', before: 26 + seed / 2, now: 24.5 + seed / 2, better: 'down' },
  { key: 'leg', name: 'Leg press, 5 reps', unit: 'kg', before: 100 + seed * 4, now: 115 + seed * 4, better: 'up' },
  { key: 'bench', name: 'Bench press, 5 reps', unit: 'kg', before: 40 + seed * 2, now: 45 + seed * 2, better: 'up' },
  { key: 'toe', name: 'Toe touch', unit: 'cm', before: 6, now: 6, better: 'up' },
  { key: 'pulse', name: 'Resting heart rate', unit: 'bpm', before: 78, now: 74, better: 'down' },
];

// the first one is the Assessment, every one after it is a Reassessment counted from 1
export const assessName = (n: number) => (n <= 1 ? 'Assessment' : 'Reassessment ' + (n - 1));

export const isBetter = (t: Test) => (t.better === 'down' ? t.now < t.before : t.now > t.before);
export const improvedCount = (tests: Test[]) => tests.filter(isBetter).length;

export type Entry = { n: number; at: string; tests: Test[]; baseline: boolean };

// newest first: Reassessment 1 against the Assessment, then the baseline
export const entriesFor = (kg: number, seed: number): Entry[] => {
  const t = testsFor(kg, seed);
  return [
    { n: 2, at: '30 Oct 2026', tests: t, baseline: false },
    { n: 1, at: '2 Sep 2026', tests: t, baseline: true },
  ];
};
