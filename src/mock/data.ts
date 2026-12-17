import type { ImageSourcePropType } from 'react-native';
// Typed stand-in data. Names and numbers are mock (spec).
export type Program = {
  id: string;
  badge: string;
  logo?: ImageSourcePropType; // the gym's own logo, shown instead of the initials
  gym: string;
  branch: string;
  summary: string;
  note: string;
  noteTone: 'accent' | 'warn' | 'mute';
};

export const programs: Program[] = [
  { id: 'sf', badge: 'A', logo: require('../../assets/antimatter-logo.png'), gym: 'Antimatter', branch: 'Sector 62, Noida', summary: '17 members, 3 PT today', note: '3 unread', noteTone: 'accent' },
  { id: 'iw', badge: 'IW', gym: 'Iron Works Gym', branch: 'Indirapuram', summary: '14 members, 2 PT today', note: '1 ending', noteTone: 'warn' },
  { id: 'ps', badge: 'PS', gym: 'Pulse Studio', branch: 'Gurugram', summary: '9 members, 0 PT today', note: 'All clear', noteTone: 'mute' },
];

export type Member = {
  id: string;
  program: string;
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: string;
  goalDone: number; // 0..1
  goalLine: string;
  plan: string | null;
  pt: boolean;
  left: number | null; // sessions left
  total: number | null;
  status: { label: string; tone: 'good' | 'warn' | 'mute' };
  footer: string;
  packEnds?: string; // when a PT pack runs out, for members whose pack is ending
  checkedIn: boolean;
  week: number;
  weeks: number;
};

export const members: Member[] = [
  { id: 'aarav', program: 'sf', name: 'Aarav Mehta', age: 29, heightCm: 178, weightKg: 72.4, goal: 'Lose 6 kg', goalDone: 0.27, goalLine: 'Lose 6 kg, 1.6 of 6 kg', plan: 'Fat loss, 4 days', pt: true, left: 8, total: 12, status: { label: 'Checked in today', tone: 'good' }, footer: 'Last session yesterday', checkedIn: true, week: 3, weeks: 8 },
  { id: 'diya', program: 'sf', name: 'Diya Nair', age: 27, heightCm: 165, weightKg: 54.6, goal: 'Gain 3 kg', goalDone: 0.4, goalLine: 'Gain 3 kg, 1.2 of 3 kg', plan: 'Muscle gain, 3 days', pt: true, left: 2, total: 12, status: { label: 'Pack ending', tone: 'warn' }, packEnds: '14 Nov', footer: 'Last session Monday', checkedIn: false, week: 5, weeks: 8 },
  { id: 'kabir', program: 'sf', name: 'Kabir Shah', age: 34, heightCm: 180, weightKg: 81.0, goal: 'Improve stamina', goalDone: 0.62, goalLine: 'Improve stamina, 5 of 8 weeks', plan: 'Stamina plan', pt: true, left: 6, total: 12, status: { label: 'Not in yet', tone: 'mute' }, footer: 'Carried over from Tuesday', checkedIn: false, week: 5, weeks: 8 },
  { id: 'isha', program: 'sf', name: 'Isha Rao', age: 31, heightCm: 160, weightKg: 61.2, goal: 'Lose 6 kg', goalDone: 0.3, goalLine: 'Lose 6 kg, 1.8 of 6 kg', plan: 'Fat loss, 4 days', pt: false, left: null, total: null, status: { label: 'Checked in today', tone: 'good' }, footer: 'Joined 4 days ago', checkedIn: true, week: 2, weeks: 8 },
  { id: 'vikram', program: 'sf', name: 'Vikram Joshi', age: 38, heightCm: 175, weightKg: 77.8, goal: 'Build muscle', goalDone: 0.15, goalLine: 'Build muscle, 0.6 of 4 kg', plan: null, pt: false, left: null, total: null, status: { label: 'No plan yet', tone: 'warn' }, footer: 'Joined 3 days ago', checkedIn: true, week: 1, weeks: 8 },
  { id: 'meera', program: 'sf', name: 'Meera Iyer', age: 26, heightCm: 164, weightKg: 58.0, goal: 'Tone up', goalDone: 0.5, goalLine: 'Tone up, 3 of 6 weeks', plan: 'Beginner full body', pt: false, left: null, total: null, status: { label: 'Not in yet', tone: 'mute' }, footer: 'Last visit Tue 24', checkedIn: false, week: 3, weeks: 6 },
  { id: 'rohan', program: 'iw', name: 'Rohan Kapoor', age: 30, heightCm: 182, weightKg: 88.5, goal: 'Lose 8 kg', goalDone: 0.35, goalLine: 'Lose 8 kg, 2.8 of 8 kg', plan: 'Fat loss, 4 days', pt: true, left: 5, total: 12, status: { label: 'Checked in today', tone: 'good' }, footer: 'Last session yesterday', checkedIn: true, week: 4, weeks: 8 },
  { id: 'nisha', program: 'iw', name: 'Nisha Verma', age: 28, heightCm: 158, weightKg: 52.0, goal: 'Gain strength', goalDone: 0.55, goalLine: 'Gain strength, 11 of 20 kg', plan: 'Upper and lower', pt: true, left: 1, total: 12, status: { label: 'Pack ending', tone: 'warn' }, packEnds: '9 Nov', footer: 'Last session Tuesday', checkedIn: false, week: 6, weeks: 8 },
  { id: 'rahul', program: 'sf', name: 'Rahul Sethi', age: 33, heightCm: 176, weightKg: 84.2, goal: 'Lose 8 kg', goalDone: 0.31, goalLine: 'Lose 8 kg, 2.5 of 8 kg', plan: 'Fat loss, 4 days', pt: true, left: 7, total: 12, status: { label: 'Checked in today', tone: 'good' }, footer: 'Last session yesterday', checkedIn: true, week: 4, weeks: 8 },
  { id: 'ananya', program: 'sf', name: 'Ananya Gupta', age: 25, heightCm: 162, weightKg: 56.4, goal: 'Tone up', goalDone: 0.45, goalLine: 'Tone up, 4 of 8 weeks', plan: 'Beginner full body', pt: false, left: null, total: null, status: { label: 'Checked in today', tone: 'good' }, footer: 'Last visit today', checkedIn: true, week: 4, weeks: 8 },
  { id: 'karan', program: 'sf', name: 'Karan Malhotra', age: 41, heightCm: 179, weightKg: 90.1, goal: 'Lose 10 kg', goalDone: 0.2, goalLine: 'Lose 10 kg, 2 of 10 kg', plan: 'Fat loss, 4 days', pt: true, left: 9, total: 12, status: { label: 'Not in yet', tone: 'mute' }, footer: 'Last session Tuesday', checkedIn: false, week: 2, weeks: 12 },
  { id: 'sneha', program: 'sf', name: 'Sneha Kulkarni', age: 30, heightCm: 158, weightKg: 59.8, goal: 'Build strength', goalDone: 0.58, goalLine: 'Build strength, 7 of 12 weeks', plan: 'Muscle gain, 3 days', pt: true, left: 4, total: 12, status: { label: 'Checked in today', tone: 'good' }, footer: 'Last session yesterday', checkedIn: true, week: 7, weeks: 12 },
  { id: 'arjun', program: 'sf', name: 'Arjun Reddy', age: 27, heightCm: 183, weightKg: 76.5, goal: 'Gain 4 kg', goalDone: 0.5, goalLine: 'Gain 4 kg, 2 of 4 kg', plan: 'Muscle gain, 3 days', pt: false, left: null, total: null, status: { label: 'Not in yet', tone: 'mute' }, footer: 'Last visit Monday', checkedIn: false, week: 5, weeks: 8 },
  { id: 'pooja', program: 'sf', name: 'Pooja Bansal', age: 35, heightCm: 160, weightKg: 66, goal: 'Lose 5 kg', goalDone: 0.12, goalLine: 'Lose 5 kg, 0.6 of 5 kg', plan: null, pt: false, left: null, total: null, status: { label: 'No plan yet', tone: 'warn' }, footer: 'Joined 2 days ago', checkedIn: true, week: 1, weeks: 8 },
  { id: 'nikhil', program: 'sf', name: 'Nikhil Chawla', age: 29, heightCm: 174, weightKg: 71.3, goal: 'Improve stamina', goalDone: 0.7, goalLine: 'Improve stamina, 6 of 8 weeks', plan: 'Stamina plan', pt: true, left: 3, total: 12, status: { label: 'Pack ending', tone: 'warn' }, packEnds: '18 Nov', footer: 'Last session Monday', checkedIn: false, week: 6, weeks: 8 },
  { id: 'tanvi', program: 'sf', name: 'Tanvi Desai', age: 24, heightCm: 166, weightKg: 55.1, goal: 'Tone up', goalDone: 0.1, goalLine: 'Tone up, 1 of 6 weeks', plan: null, pt: false, left: null, total: null, status: { label: 'No plan yet', tone: 'warn' }, footer: 'Joined 5 days ago', checkedIn: false, week: 1, weeks: 6 },
  { id: 'mohit', program: 'sf', name: 'Mohit Arora', age: 37, heightCm: 177, weightKg: 82.6, goal: 'Lose 6 kg', goalDone: 0.4, goalLine: 'Lose 6 kg, 2.4 of 6 kg', plan: 'Fat loss, 4 days', pt: true, left: 10, total: 12, status: { label: 'Checked in today', tone: 'good' }, footer: 'Last session yesterday', checkedIn: true, week: 4, weeks: 8 },
  { id: 'simran', program: 'sf', name: 'Simran Kaur', age: 28, heightCm: 163, weightKg: 57.7, goal: 'Build strength', goalDone: 0.33, goalLine: 'Build strength, 4 of 12 weeks', plan: 'Beginner full body', pt: false, left: null, total: null, status: { label: 'Not in yet', tone: 'mute' }, footer: 'Last visit Friday', checkedIn: false, week: 4, weeks: 12 },
];

export type PtCard = {
  memberId: string;
  strip: string;
  stripTone: 'warn' | 'good';
  week: string;
  goalLabel: string;
  goalNow: string;
  goalOf: string;
  progress: number;
  weightNow: string;
  trend: number[];
  carried?: boolean;
};

export const ptCards: PtCard[] = [
  { memberId: 'kabir', strip: 'Carried over from Tuesday', stripTone: 'warn', week: 'Week 5 of 8', goalLabel: 'Goal progress', goalNow: '5', goalOf: 'of 8 weeks', progress: 0.62, weightNow: '81.0 kg now', trend: [83, 82.5, 82, 81.6, 81.0], carried: true },
  { memberId: 'diya', strip: 'Pack ending, 2 left', stripTone: 'warn', week: 'Week 5 of 8', goalLabel: 'Goal progress', goalNow: '1.2', goalOf: 'of 3 kg', progress: 0.4, weightNow: '54.6 kg now', trend: [53.4, 53.6, 54.0, 54.2, 54.6] },
  { memberId: 'aarav', strip: 'Checked in 6:12 PM', stripTone: 'good', week: 'Week 3 of 8', goalLabel: 'Goal progress', goalNow: '1.6', goalOf: 'of 6 kg', progress: 0.27, weightNow: '72.4 kg now', trend: [74, 73.4, 73, 72.8, 72.4] },
];

export const counts = { replies: 3, reassess: 3, risk: 3, requests: 2 };

export type Thread = {
  id: string;
  memberId: string;
  name: string;
  last: string;
  time: string;
  unread: number;
  flag?: string;
};
export const threads: Thread[] = [
  { id: 'aarav', memberId: 'aarav', name: 'Aarav Mehta', last: 'Knee felt tight on squats today.', time: '2 min', unread: 4, flag: 'Mentions pain' },
  { id: 'diya', memberId: 'diya', name: 'Diya Nair', last: 'Did my protein plan change?', time: '1 h', unread: 1 },
  { id: 'vikram', memberId: 'vikram', name: 'Vikram Joshi', last: 'Can we shift Friday\'s session?', time: 'Sun', unread: 2, flag: 'No reply for 4 days' },
  { id: 'kabir', memberId: 'kabir', name: 'Kabir Shah', last: 'Thanks, see you Thursday.', time: 'Sat', unread: 0 },
  { id: 'isha', memberId: 'isha', name: 'Isha Rao', last: 'Done with the leg day.', time: 'Fri', unread: 0 },
  { id: 'meera', memberId: 'meera', name: 'Meera Iyer', last: 'Okay, noted.', time: 'Thu', unread: 0 },
  { id: 'rahul', memberId: 'rahul', name: 'Rahul Sethi', last: 'Can I swap the Friday session to Saturday?', time: '3 h', unread: 1 },
  { id: 'sneha', memberId: 'sneha', name: 'Sneha Kulkarni', last: 'Hit 40 kg on the bench today.', time: 'Sat', unread: 0 },
  { id: 'ananya', memberId: 'ananya', name: 'Ananya Gupta', last: 'Which stretches after leg day?', time: 'Fri', unread: 0 },
  { id: 'nikhil', memberId: 'nikhil', name: 'Nikhil Chawla', last: 'Thanks, I will renew this week.', time: 'Thu', unread: 0 },
];

export type Request = {
  id: string;
  tag: 'Workout plan' | 'Diet plan' | 'Goal';
  time: string;
  memberId: string;
  quote: string;
  from: string;
  to: string;
};
export const requests: Request[] = [
  { id: 'r1', tag: 'Workout plan', time: '3 h', memberId: 'isha', quote: 'Can I swap Friday legs for upper body?', from: '4 days a week', to: '3 days a week' },
  { id: 'r2', tag: 'Diet plan', time: '5 h', memberId: 'diya', quote: 'I have gone vegetarian this month.', from: 'Balanced 1,800', to: 'Vegetarian 1,800' },
  { id: 'r3', tag: 'Goal', time: '1 d', memberId: 'rohan', quote: 'Can I aim for 8 kg instead?', from: 'Lose 6 kg', to: 'Lose 8 kg' },
];

export const reassessments = [
  { id: 'a1', memberId: 'vikram', day: '12', month: 'Nov', kind: 'Assessment', last: 'Never measured', status: 'Overdue 8 days', tone: 'warn' as const },
  { id: 'a2', memberId: 'meera', day: '16', month: 'Nov', kind: 'Reassessment 2', last: 'Last 61.2 kg, 16 Oct', status: 'Overdue 4 days', tone: 'warn' as const },
  { id: 'a3', memberId: 'aarav', day: '26', month: 'Nov', kind: 'Reassessment 2', last: 'Last 72.9 kg, 30 Oct', status: 'In 6 days', tone: 'accent' as const },
];

export const atRisk = [
  { id: 'k1', memberId: 'vikram', reason: 'Gone quiet', chips: ['No check-in 9 days', 'No reply'], bars: [3, 3, 4, 3, 2, 1, 0, 0] },
  { id: 'k2', memberId: 'meera', reason: 'Progress stalled', chips: ['Weight flat 3 weeks', '2 of 4 workouts'], bars: [4, 4, 3, 3, 3, 2, 2, 1] },
  { id: 'k3', memberId: 'isha', reason: 'Falling off', chips: ['Missed 3 sessions', 'Water low'], bars: [4, 3, 4, 3, 2, 2, 1, 1] },
];

export const behind = [
  { memberId: 'meera', goal: 'Lose 6 kg by 30 Nov', done: 0.3, expect: 0.55, amount: '1.8 of 6 kg' },
  { memberId: 'isha', goal: 'Lose 6 kg by 15 Dec', done: 0.3, expect: 0.5, amount: '1.8 of 6 kg' },
  { memberId: 'vikram', goal: 'Build muscle by 31 Dec', done: 0.15, expect: 0.3, amount: '0.6 of 4 kg' },
];

export const pending: { id: string; title: string; sub: string; memberId: string; route: string; icon: 'utensils' | 'target' | 'clipboard' }[] = [
  { id: 'p1', title: 'Approve a diet plan', sub: 'Diya Nair, Vegetarian 1,800', memberId: 'diya', route: '/plan/veg18', icon: 'utensils' },
  { id: 'p2', title: 'Set a goal', sub: 'Vikram Joshi, joined 3 days ago', memberId: 'vikram', route: '/member/vikram', icon: 'target' },
  { id: 'p3', title: 'Give a plan', sub: 'Pooja Bansal, joined 2 days ago', memberId: 'pooja', route: '/member/pooja', icon: 'clipboard' },
  { id: 'p4', title: 'Give a plan', sub: 'Tanvi Desai, joined 5 days ago', memberId: 'tanvi', route: '/member/tanvi', icon: 'clipboard' },
];

export const milestones = [
  { id: 'm1', icon: 'trophy', big: '130 kg', label: 'Leg press PR', memberId: 'aarav' },
  { id: 'm2', icon: 'target', big: '6 kg', label: 'Goal reached', memberId: 'rohan' },
  { id: 'm3', icon: 'flame', big: '7 weeks', label: 'Streak', memberId: 'aarav' },
  { id: 'm4', icon: 'check', big: '4 of 4', label: 'Workouts done', memberId: 'kabir' },
];

export const watch = ['aarav', 'diya', 'kabir'];

export const floorGroups = [
  { id: 'g1', title: 'Pack ending soon', sub: '2 members', rows: [{ memberId: 'diya', line: 'Gain 3 kg', status: '2 sessions left', tone: 'warn' as const }, { memberId: 'nisha', line: 'Gain strength', status: '1 session left', tone: 'warn' as const }] },
  { id: 'g2', title: 'Gone quiet', sub: '2 members', rows: [{ memberId: 'vikram', line: 'Build muscle', status: 'Last in 9 days ago', tone: 'warn' as const }, { memberId: 'meera', line: 'Tone up', status: 'Last in 6 days ago', tone: 'warn' as const }, { memberId: 'kabir', line: 'Improve stamina', status: 'Last in 4 days ago', tone: 'warn' as const }] },
  { id: 'g3', title: 'Checked in, no PT', sub: '2 members', rows: [{ memberId: 'isha', line: 'Lose 6 kg', status: 'Checked in today', tone: 'good' as const }, { memberId: 'vikram', line: 'Build muscle', status: 'Checked in today', tone: 'good' as const }, { memberId: 'aarav', line: 'Lose 6 kg', status: 'Checked in today', tone: 'good' as const }] },
];

export type PlanTileT = {
  id: string;
  type: 'WORKOUT' | 'TEMPLATE';
  kind: 'workout' | 'diet' | 'template' | 'draft';
  days: number;
  dots: boolean[];
  name: string;
  meta: string;
  status: string;
  pinned: boolean;
  ai?: boolean; // drafted with AI
  goal?: string; // the goal picked when the plan was made
  level?: 'Beginner' | 'Intermediate' | 'Advanced';
  foodPref?: string[]; // a diet plan: Veg, Eggetarian, Non-veg, Vegan
  updated?: string; // date and time of the last edit
  who?: { gender: 'Male' | 'Female' | 'Other'; age: string; h: [number, number]; w: [number, number] }; // who the plan suits: gender, age band, height and weight ranges
};
const dots = (n: number[]) => [0, 1, 2, 3, 4, 5, 6].map((d) => n.includes(d));
export const plans: PlanTileT[] = [
  { id: 'fat4', type: 'WORKOUT', kind: 'workout', days: 4, dots: dots([0, 1, 3, 4]), name: 'Fat loss, 4 days', meta: 'Workout, 6 exercises a day', status: 'Given to 6', pinned: true, goal: 'Weight loss', level: 'Intermediate', updated: '2026-11-04T16:34', who: { gender: 'Female', age: '25-30', h: [160, 185], w: [70, 95] } },
  { id: 'mus3', type: 'WORKOUT', kind: 'workout', days: 3, dots: dots([0, 2, 4]), name: 'Muscle gain, 3 days', meta: 'Workout, 5 exercises a day', status: 'Given to 3', pinned: false, goal: 'Muscle gain', level: 'Beginner', updated: '2026-10-23T09:58', who: { gender: 'Male', age: '18-25', h: [165, 185], w: [55, 80] } },
  { id: 'beg3', type: 'WORKOUT', kind: 'workout', days: 3, dots: dots([1, 3, 5]), name: 'Beginner full body', meta: 'Workout, 5 exercises a day', status: 'Given to 4', pinned: false, goal: 'General fitness', level: 'Beginner', updated: '2026-10-12T18:20', who: { gender: 'Other', age: '25-30', h: [150, 180], w: [50, 90] } },
  { id: 'sta5', type: 'WORKOUT', kind: 'workout', days: 5, dots: dots([0, 1, 2, 4, 5]), name: 'Stamina plan', meta: 'Workout, 6 exercises a day', status: 'Given to 2', pinned: false, goal: 'Stamina', level: 'Advanced', updated: '2026-09-21T10:32', who: { gender: 'Male', age: '30-45', h: [165, 190], w: [65, 90] } },
  { id: 'bal18', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Balanced 1,800', meta: 'Diet, 4 meals a day', status: 'Given to 5', pinned: false, goal: 'Weight loss', foodPref: ['Non-veg'], updated: '2026-11-10T08:15', who: { gender: 'Male', age: '30-45', h: [150, 185], w: [55, 95] } },
  { id: 'veg18', type: 'WORKOUT', kind: 'diet', ai: true, days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Vegetarian 1,800', meta: 'Diet, 4 meals a day', status: 'Not given yet', pinned: false, goal: 'Balanced diet', foodPref: ['Veg'], updated: '2026-11-18T14:05', who: { gender: 'Female', age: '25-30', h: [150, 170], w: [48, 70] } },
  { id: 'mus25', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'High protein 2,500', meta: 'Diet, 4 meals a day', status: 'Given to 3', pinned: false, goal: 'Muscle gain', foodPref: ['Non-veg'], updated: '2026-11-14T10:20', who: { gender: 'Male', age: '18-25', h: [165,185], w: [55,80] } },
  { id: 'gain22', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Lean bulk 2,200', meta: 'Diet, 5 meals a day', status: 'Not given yet', pinned: false, goal: 'Weight gain', foodPref: ['Eggetarian'], updated: '2026-11-06T17:40', who: { gender: 'Male', age: '18-25', h: [160,180], w: [45,65] } },
  { id: 'keto16', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Low carb 1,600', meta: 'Diet, 4 meals a day', status: 'Given to 2', pinned: false, goal: 'Weight loss', foodPref: ['Non-veg'], updated: '2026-10-29T09:05', who: { gender: 'Female', age: '30-45', h: [150,170], w: [62,85] } },
  { id: 'diab18', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Diabetes friendly 1,800', meta: 'Diet, 4 meals a day', status: 'Given to 1', pinned: false, goal: 'Diabetes care', foodPref: ['Veg'], updated: '2026-11-02T12:30', who: { gender: 'Other', age: '45-60', h: [150,180], w: [60,95] } },
  { id: 'heart17', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Heart healthy 1,700', meta: 'Diet, 4 meals a day', status: 'Not given yet', pinned: false, goal: 'Heart health', foodPref: ['Veg'], updated: '2026-10-20T15:10', who: { gender: 'Male', age: '45-60', h: [160,180], w: [65,90] } },
  { id: 'maint20', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Maintenance 2,000', meta: 'Diet, 4 meals a day', status: 'Given to 4', pinned: false, goal: 'Weight maintenance', foodPref: ['Veg'], updated: '2026-10-12T08:45', who: { gender: 'Female', age: '25-30', h: [155,175], w: [50,70] } },
  { id: 'vegan19', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Vegan 1,900', meta: 'Diet, 5 meals a day', status: 'Not given yet', pinned: false, goal: 'Healthy eating', foodPref: ['Vegan'], updated: '2026-11-20T11:00', who: { gender: 'Female', age: '25-30', h: [150,172], w: [48,72] } },
  { id: 'sport26', type: 'WORKOUT', kind: 'diet', days: 7, dots: dots([0, 1, 2, 3, 4, 5, 6]), name: 'Sports nutrition 2,600', meta: 'Diet, 5 meals a day', status: 'Given to 2', pinned: false, goal: 'Sports nutrition', foodPref: ['Non-veg'], updated: '2026-11-08T07:50', who: { gender: 'Male', age: '18-25', h: [168,190], w: [62,88] } },
  { id: 'tpl1', type: 'WORKOUT', kind: 'workout', days: 4, dots: dots([0, 1, 3, 4]), name: 'Upper and lower', meta: 'Workout, 6 exercises a day', status: 'Given to 1', pinned: false, goal: 'Strength', level: 'Intermediate', updated: '2026-10-02T11:40', who: { gender: 'Male', age: '25-30', h: [168, 190], w: [65, 95] } },
  { id: 'dr1', type: 'WORKOUT', kind: 'workout', ai: true, days: 4, dots: dots([0, 1, 3, 4]), name: 'Fat loss for Aarav', meta: 'Workout, 6 exercises a day', status: 'Not given yet', pinned: false, goal: 'Weight loss', level: 'Intermediate', updated: '2026-11-21T17:12', who: { gender: 'Male', age: '25-30', h: [170, 185], w: [70, 85] } },
];

export type SetRow = { w: number; r: number; rest: number };
export type Exercise = {
  id: string;
  name: string;
  muscles: string;
  type: 'Weighted' | 'Bodyweight' | 'Timed';
  sets: SetRow[];
  last?: string;
};
export const dayExercises: Exercise[] = [
  { id: 'e1', name: 'Dumbbell Incline Bench Press', muscles: 'Chest, Shoulders', type: 'Weighted', last: 'Aarav last time 20 kg, 10x', sets: [{ w: 20, r: 10, rest: 90 }, { w: 22.5, r: 8, rest: 90 }, { w: 22.5, r: 8, rest: 90 }] },
  { id: 'e2', name: 'Push-up', muscles: 'Chest, Arms', type: 'Bodyweight', sets: [{ w: 0, r: 12, rest: 60 }, { w: 0, r: 12, rest: 60 }, { w: 0, r: 10, rest: 60 }] },
  { id: 'e3', name: 'Plank', muscles: 'Core', type: 'Timed', sets: [{ w: 0, r: 45, rest: 45 }, { w: 0, r: 45, rest: 45 }, { w: 0, r: 30, rest: 45 }] },
];

export type LibKind = 'main' | 'warm' | 'cool';
export type LibItem = { id: string; name: string; muscles: string; equipment: string; kind: LibKind; detail?: string };
export const library: LibItem[] = [
  { id: 'l1', name: 'Dumbbell Deadlift', muscles: 'Back, Legs', equipment: 'Dumbbell', kind: 'main' },
  { id: 'l2', name: 'Cable Seated Row', muscles: 'Back, Arms', equipment: 'Cable', kind: 'main' },
  { id: 'l3', name: 'Dumbbell Incline Bench Press', muscles: 'Chest, Shoulders', equipment: 'Dumbbell', kind: 'main' },
  { id: 'l4', name: 'Dumbbell Romanian Deadlift', muscles: 'Legs, Back', equipment: 'Dumbbell', kind: 'main' },
  { id: 'l5', name: 'Archer Push-up', muscles: 'Chest, Arms', equipment: 'Bodyweight', kind: 'main' },
  { id: 'w1', name: 'Light cardio', muscles: 'Full body', equipment: 'Treadmill or bike', kind: 'warm', detail: '3 min' },
  { id: 'w2', name: 'Arm circles', muscles: 'Shoulders', equipment: 'Bodyweight', kind: 'warm', detail: '30 sec' },
  { id: 'w3', name: 'Jumping jacks', muscles: 'Full body', equipment: 'Bodyweight', kind: 'warm', detail: '1 min' },
  { id: 'w4', name: 'Hip openers', muscles: 'Hips, Legs', equipment: 'Bodyweight', kind: 'warm', detail: '10 each side' },
  { id: 'w5', name: 'Bodyweight squats', muscles: 'Legs', equipment: 'Bodyweight', kind: 'warm', detail: '10 reps' },
  { id: 'w6', name: 'Cat and cow', muscles: 'Back, Core', equipment: 'Bodyweight', kind: 'warm', detail: '1 min' },
  { id: 'c1', name: 'Easy walk', muscles: 'Full body', equipment: 'Treadmill', kind: 'cool', detail: '3 min' },
  { id: 'c2', name: 'Hamstring stretch', muscles: 'Legs', equipment: 'Bodyweight', kind: 'cool', detail: '30 sec each side' },
  { id: 'c3', name: 'Quad stretch', muscles: 'Legs', equipment: 'Bodyweight', kind: 'cool', detail: '30 sec each side' },
  { id: 'c4', name: 'Chest opener', muscles: 'Chest, Shoulders', equipment: 'Bodyweight', kind: 'cool', detail: '30 sec' },
  { id: 'c5', name: 'Child’s pose', muscles: 'Back', equipment: 'Bodyweight', kind: 'cool', detail: '1 min' },
  { id: 'c6', name: 'Deep breathing', muscles: 'Core', equipment: 'Bodyweight', kind: 'cool', detail: '1 min' },
];

export type Msg = { id: string; from: 'member' | 'trainer' | 'system'; text: string };
export const thread: Msg[] = [
  { id: 'm1', from: 'member', text: 'Knee felt tight on squats today.' },
  { id: 'm2', from: 'trainer', text: 'Thanks for telling me. I will swap squats for leg press this week.' },
  { id: 'm3', from: 'member', text: 'Okay, thank you.' },
  { id: 'm4', from: 'system', text: 'Leg day updated in the plan' },
];

export const sessions = [
  { id: 's4', title: 'Session 4, leg day', date: 'Mon 23 Nov', ex: '6 exercises' },
  { id: 's3', title: 'Session 3, push day', date: 'Fri 21 Nov', ex: '6 exercises' },
  { id: 's2', title: 'Session 2, pull day', date: 'Wed 19 Nov', ex: '5 exercises' },
];

export const trends = [
  { k: 'Weight', icon: 'scale', value: '72.5 kg', delta: 'Average, down 0.5 kg vs last week', tone: 'good' as const, src: 'Member logged and assessments', data: [74, 73.4, 73, 72.8, 72.5] },
  { k: 'Consistency', icon: 'calendar', value: '1 workout', delta: 'Down 3 vs last week, 1 of 4 so far', tone: 'warn' as const, src: 'From the plan', data: [4, 4, 3, 4, 1] },
  { k: 'Diet', icon: 'utensils', value: '1,766 kcal', delta: 'Average a day, down 67 vs last week', tone: 'good' as const, src: 'Member meal logs', data: [1900, 1850, 1810, 1833, 1766] },
  { k: 'Lifts and PRs', icon: 'dumbbell', value: '130 kg', delta: 'Leg press, latest PR on 24 Sep', tone: 'good' as const, src: 'Logged workouts', data: [110, 115, 120, 125, 130] },
  { k: 'Water', icon: 'droplet', value: '2.3 L', delta: 'Daily average, about the same', tone: 'good' as const, src: 'Member logged', data: [2.2, 2.4, 2.3, 2.3, 2.3] },
  { k: 'Attendance', icon: 'map', value: '18 visits', delta: 'This month, last visit Tue 24', tone: 'good' as const, src: 'Check-ins', data: [3, 4, 4, 4, 3] },
];

export const aiOptions = [
  { id: 'fat', title: 'Fat loss, 4 days a week', sub: 'For Aarav, gym only, 8 weeks' },
  { id: 'mus', title: 'Muscle gain, 3 days', sub: 'Upper and lower split' },
  { id: 'beg', title: 'Beginner full body', sub: 'Start light, build over 8 weeks' },
];

// ---- more of everything, so the lists on the dashboard have something to show (a trainer can look after 20 or more members)
const ptMember = (id: string) => members.find((m) => m.id === id)!;
const mkPt = (id: string, strip: string, tone: 'warn' | 'good', carried?: boolean): PtCard => {
  const m = ptMember(id);
  const w = m.weightKg;
  return { memberId: id, strip, stripTone: tone, week: 'Week ' + m.week + ' of ' + m.weeks, goalLabel: 'Goal progress', goalNow: String(m.week), goalOf: 'of ' + m.weeks + ' weeks', progress: m.goalDone, weightNow: w.toFixed(1) + ' kg now', trend: [w + 1.6, w + 1.2, w + 0.8, w + 0.4, w], carried };
};
ptCards.push(
  mkPt('rahul', 'Carried over from Monday', 'warn', true),
  mkPt('karan', 'Carried over from Tuesday', 'warn', true),
  mkPt('sneha', 'Checked in 7:40 AM', 'good'),
  mkPt('nikhil', 'Pack ending, 3 left', 'warn'),
  mkPt('mohit', 'Checked in 9:05 AM', 'good'),
  mkPt('rohan', 'Checked in 6:30 AM', 'good'),
  mkPt('nisha', 'Pack ending, 1 left', 'warn'),
);
const lastW = (id: string, d: string) => 'Last ' + ptMember(id).weightKg.toFixed(1) + ' kg, ' + d;
reassessments.push(
  { id: 'a4', memberId: 'pooja', day: '25', month: 'Nov', kind: 'Assessment', last: 'Never measured', status: 'Overdue 5 days', tone: 'warn' as const },
  { id: 'a5', memberId: 'tanvi', day: '27', month: 'Nov', kind: 'Assessment', last: 'Never measured', status: 'Overdue 3 days', tone: 'warn' as const },
  { id: 'a6', memberId: 'nikhil', day: '28', month: 'Nov', kind: 'Reassessment 3', last: lastW('nikhil', '31 Oct'), status: 'Overdue 2 days', tone: 'warn' as const },
  { id: 'a7', memberId: 'arjun', day: '1', month: 'Dec', kind: 'Reassessment 1', last: lastW('arjun', '3 Nov'), status: 'In 1 day', tone: 'accent' as const },
  { id: 'a8', memberId: 'kabir', day: '3', month: 'Dec', kind: 'Reassessment 1', last: lastW('kabir', '5 Nov'), status: 'In 3 days', tone: 'accent' as const },
  { id: 'a9', memberId: 'rahul', day: '4', month: 'Dec', kind: 'Reassessment 2', last: lastW('rahul', '6 Nov'), status: 'In 4 days', tone: 'accent' as const },
  { id: 'a10', memberId: 'sneha', day: '5', month: 'Dec', kind: 'Reassessment 1', last: lastW('sneha', '7 Nov'), status: 'In 5 days', tone: 'accent' as const },
  { id: 'a11', memberId: 'isha', day: '6', month: 'Dec', kind: 'Reassessment 1', last: lastW('isha', '8 Nov'), status: 'In 6 days', tone: 'accent' as const },
  { id: 'a12', memberId: 'mohit', day: '8', month: 'Dec', kind: 'Reassessment 1', last: lastW('mohit', '10 Nov'), status: 'In 8 days', tone: 'accent' as const },
  { id: 'a13', memberId: 'ananya', day: '12', month: 'Dec', kind: 'Reassessment 2', last: lastW('ananya', '14 Nov'), status: 'In 12 days', tone: 'accent' as const },
  { id: 'a14', memberId: 'simran', day: '15', month: 'Dec', kind: 'Reassessment 1', last: lastW('simran', '17 Nov'), status: 'In 15 days', tone: 'accent' as const },
);
requests.push(
  { id: 'r4', tag: 'Workout plan', time: '2 d', memberId: 'kabir', quote: 'Can we add one more leg day?', from: '4 days a week', to: '5 days a week' },
  { id: 'r5', tag: 'Diet plan', time: '2 d', memberId: 'sneha', quote: 'I am allergic to peanuts now.', from: 'Balanced 1,800', to: 'Peanut free 1,800' },
  { id: 'r6', tag: 'Goal', time: '3 d', memberId: 'mohit', quote: 'I want to focus on strength next.', from: 'Lose 6 kg', to: 'Build strength' },
  { id: 'r7', tag: 'Workout plan', time: '3 d', memberId: 'ananya', quote: 'I only have 30 minutes now.', from: '45 min', to: '30 min' },
  { id: 'r8', tag: 'Diet plan', time: '4 d', memberId: 'karan', quote: 'Can I have more protein in dinner?', from: 'Balanced 1,800', to: 'High protein 1,800' },
  { id: 'r9', tag: 'Workout plan', time: '4 d', memberId: 'arjun', quote: 'Can I skip Sunday workouts?', from: '5 days a week', to: '4 days a week' },
  { id: 'r10', tag: 'Goal', time: '5 d', memberId: 'simran', quote: 'Can I aim for 6 kg instead of 4?', from: 'Lose 4 kg', to: 'Lose 6 kg' },
);
milestones.push(
  { id: 'm5', icon: 'trophy', big: '140 kg', label: 'Leg press PR', memberId: 'rahul' },
  { id: 'm6', icon: 'target', big: '3 kg', label: 'Goal reached', memberId: 'sneha' },
  { id: 'm7', icon: 'flame', big: '5 weeks', label: 'Streak', memberId: 'nikhil' },
  { id: 'm8', icon: 'check', big: '4 of 4', label: 'Workouts done', memberId: 'mohit' },
  { id: 'm9', icon: 'trophy', big: '60 kg', label: 'Bench press PR', memberId: 'rohan' },
  { id: 'm10', icon: 'flame', big: '9 weeks', label: 'Streak', memberId: 'ananya' },
);
behind.push(
  { memberId: 'karan', goal: 'Lose 10 kg by 31 Jan', done: 0.2, expect: 0.35, amount: '2 of 10 kg' },
  { memberId: 'arjun', goal: 'Gain 4 kg by 15 Jan', done: 0.5, expect: 0.65, amount: '2 of 4 kg' },
  { memberId: 'simran', goal: 'Build strength by 20 Jan', done: 0.33, expect: 0.5, amount: '4 of 12 weeks' },
  { memberId: 'tanvi', goal: 'Tone up by 10 Jan', done: 0.1, expect: 0.25, amount: '1 of 6 weeks' },
  { memberId: 'pooja', goal: 'Lose 5 kg by 31 Jan', done: 0.12, expect: 0.25, amount: '0.6 of 5 kg' },
);
