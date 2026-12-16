// SAMPLE DATA for the head trainer's Manage clients: the trainers of the gym and who looks after whom.
// The names are made up for the demo. The real list comes from the gym.
import { members } from '@/mock/data';

export type Trainer = { id: string; name: string; initials: string; head?: boolean };

export const TRAINERS: Trainer[] = [
  { id: 'me', name: 'Vikram Rathore', initials: 'VR', head: true },
  { id: 'neha', name: 'Neha Kapoor', initials: 'NK' },
  { id: 'rohan', name: 'Rohan Verma', initials: 'RV' },
  { id: 'sana', name: 'Sana Qureshi', initials: 'SQ' },
];

// Who has each member at the start. A member with no plan yet starts with no trainer.
export function initialAssignments(): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  members.forEach((m, i) => {
    out[m.id] = m.plan === null ? null : TRAINERS[i % TRAINERS.length].id;
  });
  return out;
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDay = (d: Date) => d.getDate() + ' ' + MONTHS[d.getMonth()];

// Sample dates for when each client was given to their trainer: a spread over the last two months.
export function initialAssignedOn(): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  const a = initialAssignments();
  const now = new Date();
  members.forEach((m, i) => {
    if (!a[m.id]) { out[m.id] = null; return; }
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (5 + ((i * 11) % 55)));
    out[m.id] = fmtDay(d);
  });
  return out;
}
