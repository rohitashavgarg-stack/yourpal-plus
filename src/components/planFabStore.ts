import { useSyncExternalStore } from 'react';

// The Plans screen tells the nav layer what its + button should do. The + is drawn by the tab layout, at the same level as the nav bar,
// so the nav's fade never washes it out and it can sit in line beside the shrunk bar.
export type PlanFabActions = { kind: 'workout' | 'diet'; aiLabel: string; handLabel: string; onAi: () => void; onHand: () => void } | null;

let cur: PlanFabActions = null;
const subs = new Set<() => void>();
export const setPlanFab = (a: PlanFabActions) => { cur = a; subs.forEach((f) => f()); };
export const usePlanFab = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => cur, () => cur);
