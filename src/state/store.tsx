import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { healthFlag } from '@/state/healthFlag';
import { fmtDay, initialAssignedOn, initialAssignments } from '@/mock/trainers';
import { members, programs, ptCards, requests, threads, reassessments, atRisk, behind, pending, milestones, floorGroups } from '@/mock/data';

export type SetVariant = 'table' | 'stepper' | 'keypad' | 'quick';

type Ctx = {
  programId: string; // program id or 'all'
  setProgram: (id: string) => void;
  variant: SetVariant;
  setVariant: (v: SetVariant) => void;
  toast: string | null;
  showToast: (m: string) => void;
  sheet: null | 'program' | 'draft' | 'picker';
  openSheet: (s: 'program' | 'draft' | 'picker') => void;
  pickerCb: React.MutableRefObject<((ids: string[], extra?: string, por?: Record<string, number>, dest?: Record<string, 'main' | 'warm' | 'cool'>) => void) | null>;
  planKind: string;
  setPlanKind: (k: string) => void;
  journey: string; // where the trainer is on the road from a first day to an established roster; Home shows what comes next (demo panel)
  setJourney: (k: string) => void;
  pinned: string[]; // the members the trainer pinned: they show at the top of Members, and only they
  togglePin: (id: string) => void;
  setPinnedIds: (ids: string[]) => void; // the demo panel sets how many are pinned
  navVersion: string; // 'Current' or 'New': the bottom bar with search, and Plans as its own page (demo panel)
  setNavVersion: (k: string) => void;
  fitnessView: string; // the top card on the member Overview: the Current page or the Fitness score card (demo panel)
  setFitnessView: (k: string) => void;
  healthData: boolean; // show the data that comes from Health Connect (steps, sleep, resting heart rate); the demo panel can hide it
  setHealthData: (v: boolean) => void;
  achievements: boolean; // show the Achievements card on the member Overview (demo panel)
  setAchievements: (v: boolean) => void;
  memberStage: string; // the stage the member page shows: Auto works it out from the member, the others force one (demo panel)
  setMemberStage: (k: string) => void;
  memberJourney: string; // how far a new member has got on the member page: 'As the member is' uses their own data, the others force a step (demo panel)
  setMemberJourney: (k: string) => void;
  role: 'Trainer' | 'Head trainer'; // the head trainer can assign and reassign clients to the gym's trainers (demo panel)
  setRole: (r: 'Trainer' | 'Head trainer') => void;
  assignments: Record<string, string | null>; // member id to trainer id, null when nobody has them yet
  assignedOn: Record<string, string | null>; // when the client was given to the trainer, like '12 Nov'
  assign: (memberId: string, trainerId: string | null) => void;
  removed: string[]; // members the trainer took off their own list; the gym owner can assign them again
  removeMember: (id: string) => void;
  reassessed: string[]; // members whose reassessment was saved, so their due card is gone
  markReassessed: (id: string) => void;
  pickerKind: 'main' | 'warm' | 'cool';
  setPickerKind: (k: 'main' | 'warm' | 'cool') => void;
  /** the library shows its Main / Warm-up / Cool-down switch (when adding to a workout day) */
  pickerSwitch: boolean;
  setPickerSwitch: (b: boolean) => void;
  closeSheet: () => void;
  done: Record<string, boolean>;
  markDone: (memberId: string, v: boolean) => void;
  outcome: Record<string, Outcome>;
  setOutcome: (memberId: string, o: Outcome | null) => void;
  signedIn: boolean;
  signIn: () => void;
  empty: boolean;
  setEmpty: (v: boolean) => void;
  memberPlans: Record<string, MemberPlanCopy>;
  saveMemberPlan: (memberId: string, kind: 'workout' | 'diet', copy: MemberPlanCopy) => void;
  draftJob: DraftJob | null;
  startDraftJob: (job: { kind: 'workout' | 'diet'; name: string; route: string; progress: number }) => void;
  clearDraftJob: () => void;
};

// A plan the AI keeps drafting after the trainer leaves the draft page (Run in background): how far it has got, and where its draft opens.
export type DraftJob = { kind: 'workout' | 'diet'; name: string; route: string; progress: number; status: 'working' | 'ready' };

// A member's own copy of a plan. Editing a plan from a member's page saves it here, for that member only: the library plan and
// the same plan given to other members stay as they are. `answers` holds what the setup steps asked (AI draft or Create by hand).
export type MemberPlanCopy = { origin: 'ai' | 'hand'; name: string; answers: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
export const memberPlanKey = (memberId: string, kind: 'workout' | 'diet') => memberId + ':' + kind;

// A session is marked done or skipped, with an optional reason (skipped) and feedback for the member.
export type Outcome = { kind: 'done' | 'skipped'; reason?: string; feedback?: string };

const S = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [programId, setProgramId] = useState('sf');
  const [variant, setVariant] = useState<SetVariant>('stepper');
  const [toast, setToast] = useState<string | null>(null);
  const [sheet, setSheet] = useState<Ctx['sheet']>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [outcome, setOutcomeState] = useState<Record<string, Outcome>>({});
  const [signedIn, setSignedIn] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [memberPlans, setMemberPlans] = useState<Record<string, MemberPlanCopy>>({});
  const [draftJob, setDraftJob] = useState<DraftJob | null>(null);
  const pickerCb = React.useRef<((ids: string[], extra?: string, por?: Record<string, number>, dest?: Record<string, 'main' | 'warm' | 'cool'>) => void) | null>(null);
  const [planKind, setPlanKind] = useState('Workout plans');
  const [journey, setJourney] = useState('Established');
  const [pinned, setPinned] = useState<string[]>(['aarav', 'diya', 'kabir']);
  const [memberStage, setMemberStage] = useState('Auto');
  const [memberJourney, setMemberJourney] = useState('As the member is');
  const [fitnessView, setFitnessView] = useState('New');
  const [navVersion, setNavVersion] = useState('New');
  const [healthData, setHealthData] = useState(false);
  const [achievements, setAchievements] = useState(false);
  healthFlag.show = healthData;
  const [role, setRole] = useState<'Trainer' | 'Head trainer'>('Trainer');
  const [assignments, setAssignments] = useState<Record<string, string | null>>(initialAssignments);
  const [assignedOn, setAssignedOn] = useState<Record<string, string | null>>(initialAssignedOn);
  const [removed, setRemoved] = useState<string[]>([]);
  const [reassessed, setReassessed] = useState<string[]>([]);
  const [pickerKind, setPickerKind] = useState<'main' | 'warm' | 'cool'>('main');
  const [pickerSwitch, setPickerSwitch] = useState(false);

  const showToast = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast((t) => (t === m ? null : t)), 3000);
  }, []);

  const working = draftJob?.status === 'working';
  useEffect(() => {
    if (!working) return;
    const t = setInterval(() => {
      setDraftJob((j) => (j && j.status === 'working' ? (j.progress + 0.04 >= 1 ? { ...j, progress: 1, status: 'ready' } : { ...j, progress: j.progress + 0.04 }) : j));
    }, 500);
    return () => clearInterval(t);
  }, [working]);
  const ready = draftJob?.status === 'ready';
  useEffect(() => {
    if (ready) showToast('Your plan is ready');
  }, [ready, showToast]);

  const setProgram = useCallback(
    (id: string) => {
      setProgramId(id);
      const p = programs.find((x) => x.id === id);
      showToast(id === 'all' ? 'Showing all programs' : `Switched to ${p?.gym}`);
    },
    [showToast],
  );

  const value = useMemo<Ctx>(
    () => ({
      programId,
      setProgram,
      variant,
      setVariant,
      toast,
      showToast,
      sheet,
      openSheet: setSheet,
      pickerCb,
      planKind,
      setPlanKind,
      journey,
      setJourney,
      pinned,
      setPinnedIds: setPinned,
      togglePin: (id: string) => setPinned((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])),
      memberStage,
      memberJourney,
      setMemberJourney,
      fitnessView,
      setFitnessView,
      navVersion,
      setNavVersion,
      healthData,
      achievements,
      setAchievements,
      setHealthData,
      setMemberStage,
      role,
      setRole,
      assignments,
      assignedOn,
      assign: (memberId: string, trainerId: string | null) => { setAssignments((a) => ({ ...a, [memberId]: trainerId })); setAssignedOn((o) => ({ ...o, [memberId]: trainerId ? fmtDay(new Date()) : null })); },
      removed,
      reassessed,
      markReassessed: (id: string) => setReassessed((r) => (r.includes(id) ? r : [...r, id])),
      removeMember: (id: string) => setRemoved((r) => (r.includes(id) ? r : [...r, id])),
      pickerKind,
      setPickerKind,
      pickerSwitch,
      setPickerSwitch,
      closeSheet: () => setSheet(null),
      done,
      markDone: (id, v) => setDone((d) => ({ ...d, [id]: v })),
      outcome,
      setOutcome: (id, o) => {
        setOutcomeState((x) => {
          const n = { ...x };
          if (o) n[id] = o;
          else delete n[id];
          return n;
        });
        setDone((d) => ({ ...d, [id]: !!o }));
      },
      signedIn,
      signIn: () => setSignedIn(true),
      empty,
      setEmpty,
      memberPlans,
      saveMemberPlan: (id, kind, copy) => setMemberPlans((p) => ({ ...p, [memberPlanKey(id, kind)]: copy })),
      draftJob,
      startDraftJob: (j) => setDraftJob({ ...j, status: 'working' }),
      clearDraftJob: () => setDraftJob(null),
    }),
    [programId, setProgram, variant, toast, showToast, sheet, done, outcome, signedIn, empty, planKind, journey, pinned, memberStage, memberJourney, fitnessView, navVersion, healthData, achievements, role, assignments, assignedOn, removed, reassessed, pickerKind, pickerSwitch, memberPlans, draftJob],
  );
  return <S.Provider value={value}>{children}</S.Provider>;
}

export const useStore = () => {
  const v = useContext(S);
  if (!v) throw new Error('StoreProvider missing');
  return v;
};

// Repository layer: everything reads through here, filtered by program.
export function useRepo() {
  const { programId, empty, removed, reassessed } = useStore();
  return useMemo(() => {
    const inProg = (memberId: string) =>
      !removed.includes(memberId) && (programId === 'all' || members.find((m) => m.id === memberId)?.program === programId);
    const mine = members.filter((m) => !removed.includes(m.id) && (programId === 'all' || m.program === programId));
    const dash = {
      carried: ptCards.filter((p) => p.carried && inProg(p.memberId)),
      today: ptCards.filter((p) => !p.carried && inProg(p.memberId)),
      replies: threads.filter((t) => t.unread > 0 && inProg(t.memberId)),
      requests: requests.filter((r) => inProg(r.memberId)),
      reassessments: reassessments.filter((r) => inProg(r.memberId) && !reassessed.includes(r.memberId)),
      atRisk: atRisk.filter((r) => inProg(r.memberId)),
      goalsBehind: behind.filter((r) => inProg(r.memberId)),
      pending,
      milestones: milestones.filter((r) => inProg(r.memberId)),
      watch: ['aarav', 'diya', 'kabir'].filter(inProg),
      floor: floorGroups
        .map((g) => ({ ...g, rows: g.rows.filter((r) => inProg(r.memberId)) }))
        .filter((g) => g.rows.length > 0),
    };
    const isEmpty =
      empty ||
      (dash.carried.length + dash.today.length + dash.replies.length + dash.requests.length +
        dash.reassessments.length + dash.goalsBehind.length + dash.milestones.length +
        dash.floor.length === 0);
    return { members: mine, dash, isEmpty, inProg, threads: threads.filter((t) => inProg(t.memberId)) };
  }, [programId, empty, removed, reassessed]);
}

/** The reassessment still due for a member, or nothing once it has been saved. */
export function useDue(memberId: string) {
  const { reassessed } = useStore();
  return reassessed.includes(memberId) ? undefined : reassessments.find((x) => x.memberId === memberId);
}

export const memberById = (id: string) => members.find((m) => m.id === id)!;
