import type { Member } from './data';
import { activityFor } from './activity';
import { TODAY, addDays, sod } from '@/features/member/memberTrend';

// Sample data: the days a member came to the gym. Steady for each member, and the same for any month you look at.
// November 2026 is the one the cards show: 18 visits up to Tue 24. The trainer only reads it.
const hash = (t: string) => {
  let h = 0;
  for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};
const NOV_TODAY = TODAY.getDate();

function novDays(m: Member): number[] {
  const h = hash(m.id);
  const here = activityFor(m).checkedIn;
  const days = Array.from({ length: NOV_TODAY }, (_, i) => i + 1);
  const order = days.filter((d) => d !== NOV_TODAY).sort((a, b) => ((a * 13 + h) % 29) - ((b * 13 + h) % 29));
  const out = new Set(order.slice(0, here ? 6 : 5)); // 18 visits: today is in when the member checked in, otherwise out
  if (!here) out.add(NOV_TODAY);
  return days.filter((d) => !out.has(d));
}

export function visitedOn(m: Member, d: Date): boolean {
  const day = sod(d);
  if (day > TODAY) return false;
  if (day.getFullYear() === TODAY.getFullYear() && day.getMonth() === TODAY.getMonth()) return novDays(m).includes(day.getDate());
  const n = day.getMonth() * 31 + day.getDate();
  return (hash(m.id) + n * 7) % 10 < 6;
}

const IN = [[6, 12], [7, 5], [6, 40], [17, 55], [8, 20], [19, 30], [6, 5]];
const clock = (min: number) => {
  const h = Math.floor(min / 60), mm = min % 60;
  return (h % 12 === 0 ? 12 : h % 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h >= 12 ? 'PM' : 'AM');
};
export function visitTimes(m: Member, d: Date) {
  const n = d.getMonth() * 31 + d.getDate();
  const h = hash(m.id);
  const [hh, mm] = IN[(h + n) % IN.length];
  const start = hh * 60 + mm;
  const here = sod(d).getTime() === sod(TODAY).getTime() && activityFor(m).checkedIn;
  // how it was checked in (the phone or the front desk's device) and whether the gym checked the member out on its own
  return { inAt: clock(start), outAt: here ? null : clock(start + 55 + ((h + n) % 5) * 8), phone: (h + n) % 3 !== 0, auto: !here && (h + n) % 5 === 0 };
}

// the visit days between two dates, newest first
export function visitsBetween(m: Member, start: Date, end: Date): Date[] {
  const out: Date[] = [];
  for (let d = sod(end > TODAY ? TODAY : end); d >= start; d = addDays(d, -1)) if (visitedOn(m, d)) out.push(d);
  return out;
}
