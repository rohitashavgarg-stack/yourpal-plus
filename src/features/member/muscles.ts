import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import type { MuscleGroup } from './MuscleRings';

// Hard sets for each muscle group against the target the trainer set in the plan, as the member app counts them (sample numbers until workouts are logged against real muscles).
// The member app's own tables are the base; each member gets their own share of them, worked out from their id, and a new member has none yet.
export type MusclePeriod = 'day' | 'week' | 'month' | 'year';
const NAMES = ['Chest', 'Arms', 'Shoulders', 'Core', 'Legs', 'Back'];
const DAY: [number, number][] = [[3, 4], [2, 2], [2, 2], [0, 2], [0, 4], [0, 4]];
const WEEK: [number, number][] = [[9, 12], [4, 8], [5, 8], [3, 6], [0, 10], [0, 10]];
const MONTH: [number, number][] = [[34, 48], [22, 32], [24, 32], [15, 24], [20, 40], [12, 40]];
const hash = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

export function musclesFor(m: Member, story: Story, p: MusclePeriod, key = ''): MuscleGroup[] {
  const base = p === 'day' ? DAY : p === 'week' ? WEEK : MONTH;
  const h = hash(m.id + key); // an earlier day, week or month gets its own numbers
  const fresh = (story.streak.fresh || story.stage === 'start') && !key;
  const f = 0.7 + (h % 5) * 0.12;
  return NAMES.map((name, i) => {
    let [done, target] = base[i];
    let d = fresh ? 0 : Math.min(target, Math.round(done * f + (done === 0 && (h >> i) % 3 === 0 ? 1 : 0)));
    if (p === 'year') { target = MONTH[i][1] * 12; d = fresh ? 0 : Math.min(target, Math.round(MONTH[i][0] * f * 11)); }
    return { name, done: d, target };
  });
}
export const musclesTrained = (g: MuscleGroup[]) => g.filter((x) => x.done > 0).length;
export const musclesOpen = (g: MuscleGroup[]) => g.filter((x) => x.done === 0).map((x) => x.name);
