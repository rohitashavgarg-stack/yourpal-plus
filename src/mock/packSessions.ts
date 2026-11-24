import type { Member } from './data';

// The sessions of a member's PT pack (sample data).
// A session is booked (upcoming), then the trainer marks it done or skipped and can give feedback.
// A session marked done stays "pending" until the member accepts it in their app, then it is completed.
export type SessionStatus = 'upcoming' | 'pending' | 'completed' | 'skipped';
export type PackSession = {
  no: number;
  focus: string;
  when: string;
  status: SessionStatus;
  note?: string; // the trainer's feedback for this session
  reason?: string; // why it was skipped
  waiting?: boolean; // pending: marked done, waiting for the member to accept
  skipped?: boolean;
};
export type SessionOutcome = { kind: 'done' | 'skipped'; reason?: string; feedback?: string };

const FOCUS = ['Push day', 'Pull day', 'Leg day', 'Full body', 'Core and mobility'];
const PAST = ['Mon 24 Nov, 6:00 PM', 'Fri 21 Nov, 6:30 PM', 'Wed 19 Nov, 6:00 PM', 'Mon 17 Nov, 7:00 AM', 'Fri 14 Nov, 6:00 PM', 'Wed 12 Nov, 6:30 PM', 'Mon 10 Nov, 7:00 AM', 'Fri 7 Nov, 6:00 PM', 'Wed 5 Nov, 6:30 PM', 'Mon 3 Nov, 7:00 AM', 'Fri 31 Oct, 6:00 PM'];
const SOON = ['Today, 6:00 PM, 60 min', 'Thu 27 Nov, 6:00 PM', 'Sat 29 Nov, 7:30 AM', 'Mon 1 Dec, 6:30 PM', 'Thu 4 Dec, 6:00 PM', 'Sat 6 Dec, 7:30 AM', 'Mon 8 Dec, 6:30 PM', 'Thu 11 Dec, 6:00 PM'];
const NOTES = ['Good depth on the squats, add weight next week.', 'Kept good form on the last set.', 'Shoulder felt tight, kept the press lighter.', 'A new best on the leg press.'];

// justMarked: the session to mark now has been marked (outcome says how).
// A skipped session is not taken from the pack: it is rebooked for the next slot.
export function packSessions(m: Member, justMarked: boolean, o?: SessionOutcome) {
  const total = m.total ?? 12;
  const left = m.left ?? 0;
  const nextNo = total - left + 1; // the session to mark now
  const focusOf = (no: number) => FOCUS[(no + m.id.length) % FOCUS.length];
  const skipNow = justMarked && o?.kind === 'skipped';

  // sessions before today: all accepted, except the latest one for some members, which is still waiting for the member
  const latestPending = (m.id.length + nextNo) % 2 === 0;
  const past: PackSession[] = Array.from({ length: Math.min(PAST.length, nextNo - 1) }, (_, i) => {
    const pending = i === 0 && latestPending;
    return { no: nextNo - 1 - i, focus: focusOf(nextNo - 1 - i), when: PAST[i], status: pending ? 'pending' : 'completed', waiting: pending, note: NOTES[(nextNo + i) % NOTES.length] } as PackSession;
  });
  // the session marked just now
  const now: PackSession | null = justMarked
    ? skipNow
      ? { no: nextNo, focus: focusOf(nextNo), when: 'Today, just now', status: 'skipped', skipped: true, reason: o?.reason, note: o?.feedback }
      : { no: nextNo, focus: focusOf(nextNo), when: 'Today, just now', status: 'pending', waiting: true, note: o?.feedback }
    : null;

  const completed: PackSession[] = [...(now && !skipNow ? [now] : []), ...past]; // completed and pending, newest first
  const skippedList: PackSession[] = [
    ...(now && skipNow ? [now] : []),
    ...(nextNo >= 4 ? [{ no: nextNo - 2, focus: focusOf(nextNo - 2), when: 'Thu 20 Nov, 6:00 PM', status: 'skipped', skipped: true, reason: 'Member did not come', note: 'Rebooked for Fri 21 Nov.' } as PackSession] : []),
  ];

  // everything that has been marked, newest first: completed, waiting and skipped sessions together
  const olderSkipped = skippedList.filter((x) => x !== now);
  const at = olderSkipped.length ? past.findIndex((x) => x.no === olderSkipped[0].no) : -1;
  const history: PackSession[] = [...(now ? [now] : []), ...(at >= 0 ? [...past.slice(0, at + 1), ...olderSkipped, ...past.slice(at + 1)] : [...past, ...olderSkipped])];

  const firstUp = justMarked && !skipNow ? nextNo + 1 : nextNo;
  const upcoming: PackSession[] = Array.from({ length: Math.max(0, Math.min(SOON.length, total - firstUp + 1)) }, (_, i) => ({
    no: firstUp + i,
    focus: focusOf(firstUp + i),
    when: justMarked ? SOON[i + 1] ?? SOON[SOON.length - 1] : SOON[i],
    status: 'upcoming',
    note: skipNow && i === 0 ? 'Rebooked after the skipped session' : undefined,
  }));

  const markedDone = nextNo - 1 + (justMarked && !skipNow ? 1 : 0); // done and pending
  const pendingCount = completed.filter((x) => x.status === 'pending').length;
  const marked: PackSession[] = [...(now ? [now] : []), ...past.filter((x) => !now || x !== now)]; // newest first, whatever the outcome
  return { total, left, nextNo, marked, completed, skippedList, history, upcoming, markedDone, packLeft: total - markedDone, pendingCount };
}
