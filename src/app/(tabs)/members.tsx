import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import { useRepo, useStore } from '@/state/store';
import { Button, CapDivider, Chip, ChipRow, Rail, Txt } from '@/ui/primitives';
import { ChoiceList, FilterSheet } from '@/components/FilterSheet';
import { GOALS } from '@/features/assess/flow';
import { c, font } from '@/theme/tokens';
import { InPageBar, ScreenShell, TopLeftGlow } from '@/ui/Shell';
import { MemberRailCard, SearchRow } from '@/components/dashboardCards';
import { MemberListCard } from '@/components/memberCards';

// One filter line. The first chip is the filter button. Every filter that is on shows as its own chip with a cross to switch it off, then the quick filters that are still off.
const filterChip = { key: 'f', label: 'Filters', icon: (col: string) => <SlidersHorizontal size={16} color={col} /> };

type Filters = { pt: 'any' | 'pt' | 'non'; checkin: 'any' | 'in' | 'out'; plan: 'any' | 'has' | 'none'; goal: 'any' | (typeof GOALS)[number]; progress: 'any' | 'p25' | 'p50' | 'p75' | 'p100'; status: 'any' | 'ahead' | 'track' | 'behind' | 'done'; assess: 'any' | 'overdue' | 'due' | 'none' };
const NONE: Filters = { pt: 'any', checkin: 'any', plan: 'any', goal: 'any', progress: 'any', status: 'any', assess: 'any' };
// how many filters are on: a choice that is not 'any'
const countOn = (f: Filters) => Object.values(f).filter((v) => v !== 'any').length;
// the goal a member has, as the plan creation list names it, read from the goal's name
const goalKind = (g: string): (typeof GOALS)[number] => (/lose|weight loss|fat/i.test(g) ? 'Weight loss' : /strength/i.test(g) ? 'Strength' : /muscle|build/i.test(g) ? 'Muscle gain' : /gain|weight gain/i.test(g) ? 'Weight gain' : /tone|lean/i.test(g) ? 'Lean body' : /flex/i.test(g) ? 'Flexibility' : /agil/i.test(g) ? 'Agility' : /disease|diabet|condition/i.test(g) ? 'Disease management' : 'General fitness');
// where a member is against the pace: the share of the goal done against the share of its time used, the same rule as the goal card on the member page
const paceOf = (m: { goalDone: number; week: number; weeks: number }) => m.goalDone - Math.min(1, m.week / Math.max(1, m.weeks));

// the name of each choice, used on the chips and in the sheet
const LABEL: { [G in Exclude<keyof Filters, 'goal'>]: Record<Exclude<Filters[G], 'any'>, string> } = {
  pt: { pt: 'PT members', non: 'Non PT members' },
  checkin: { in: 'Checked in', out: 'Not in yet' },
  plan: { has: 'Has a plan', none: 'No plan' },
  progress: { p25: 'Under 25%', p50: '25% to 50%', p75: '50% to 75%', p100: '75% or more' },
  status: { ahead: 'Ahead of pace', track: 'On pace', behind: 'Behind pace', done: 'Goal reached' },
  assess: { overdue: 'Assessment overdue', due: 'Assessment due soon', none: 'No assessment pending' },
};
const GROUP_ORDER: (keyof Filters)[] = ['pt', 'checkin', 'plan', 'goal', 'progress', 'status', 'assess'];
const chipLabel = (g: keyof Filters, v: string) => (g === 'goal' ? v : g === 'progress' ? 'Progress ' + (LABEL.progress as Record<string, string>)[v].toLowerCase() : (LABEL[g] as Record<string, string>)[v]);
// the quick filters: each one switches on one choice of the sheet
const QUICK: { g: keyof Filters; v: string }[] = [
  { g: 'pt', v: 'pt' }, { g: 'pt', v: 'non' }, { g: 'checkin', v: 'in' }, { g: 'plan', v: 'none' },
  { g: 'status', v: 'behind' }, { g: 'status', v: 'ahead' }, { g: 'status', v: 'done' }, { g: 'assess', v: 'overdue' }, { g: 'assess', v: 'due' },
];

type Sort = 'default' | 'name' | 'old' | 'new' | 'high' | 'low' | 'pace';
const SORTS: { k: Sort; label: string }[] = [{ k: 'default', label: 'Default order' }, { k: 'name', label: 'Name, A to Z' }, { k: 'old', label: 'Old to new' }, { k: 'new', label: 'New to old' }, { k: 'high', label: 'Progress, high to low' }, { k: 'low', label: 'Progress, low to high' }, { k: 'pace', label: 'Most behind pace first' }];

export default function Members() {
  const { members, dash } = useRepo();
  const { pinned } = useStore();
  const pinnedMembers = pinned.map((id) => members.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [fl, setFl] = useState<Filters>(NONE);
  const [sort, setSort] = useState<Sort>('default');
  const count = countOn(fl);
  const pick = (k: string) => {
    if (k === 'f') { setOpen(true); return; }
    const [g, v] = k.split(':') as [keyof Filters, string];
    // a chip that is on switches off; one that is off switches on
    setFl((x) => ({ ...x, [g]: x[g] === v ? 'any' : v }));
  };
  const list = useMemo(() => {
    let l = members;
    if (fl.pt === 'pt') l = l.filter((m) => m.pt);
    if (fl.pt === 'non') l = l.filter((m) => !m.pt);
    if (fl.checkin === 'in') l = l.filter((m) => m.checkedIn);
    if (fl.checkin === 'out') l = l.filter((m) => !m.checkedIn);
    if (fl.plan === 'has') l = l.filter((m) => !!m.plan);
    if (fl.plan === 'none') l = l.filter((m) => !m.plan);
    if (fl.goal !== 'any') l = l.filter((m) => goalKind(m.goal) === fl.goal);
    if (fl.progress !== 'any') l = l.filter((m) => (fl.progress === 'p25' ? m.goalDone < 0.25 : fl.progress === 'p50' ? m.goalDone >= 0.25 && m.goalDone < 0.5 : fl.progress === 'p75' ? m.goalDone >= 0.5 && m.goalDone < 0.75 : m.goalDone >= 0.75));
    if (fl.status !== 'any') l = l.filter((m) => (fl.status === 'done' ? m.goalDone >= 1 : m.goalDone < 1 && (fl.status === 'behind' ? paceOf(m) <= -0.03 : fl.status === 'ahead' ? paceOf(m) >= 0.03 : Math.abs(paceOf(m)) < 0.03)));
    if (fl.assess !== 'any') l = l.filter((m) => { const r = dash.reassessments.find((x) => x.memberId === m.id); return fl.assess === 'none' ? !r : fl.assess === 'overdue' ? !!r && r.tone === 'warn' : !!r && r.tone !== 'warn'; });
    const n = q.trim().toLowerCase();
    if (n) l = l.filter((m) => m.name.toLowerCase().includes(n));
    if (sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    // how long a member has been on the programme: the weeks they are in
    if (sort === 'old') l = [...l].sort((a, b) => b.week - a.week);
    if (sort === 'new') l = [...l].sort((a, b) => a.week - b.week);
    if (sort === 'high') l = [...l].sort((a, b) => b.goalDone - a.goalDone);
    if (sort === 'low') l = [...l].sort((a, b) => a.goalDone - b.goalDone);
    if (sort === 'pace') l = [...l].sort((a, b) => paceOf(a) - paceOf(b));
    return l;
  }, [members, dash, q, fl, sort]);
  const on = GROUP_ORDER.filter((g) => fl[g] !== 'any').map((g) => ({ key: g + ':' + fl[g], label: chipLabel(g, fl[g] as string), on: true, removable: true }));
  const quick = QUICK.filter((x) => fl[x.g] !== x.v).map((x) => ({ key: x.g + ':' + x.v, label: chipLabel(x.g, x.v), on: false }));
  const sorted = sort !== 'default' ? [{ key: 'sort:' + sort, label: SORTS.find((x) => x.k === sort)?.label ?? '', on: true, removable: true }] : [];
  const row = <ChipRow items={[filterChip, ...sorted, ...on, ...quick]} active="" onPick={(k) => (k.startsWith('sort:') ? setSort('default') : pick(k))} />;
  return (
    <ScreenShell backdrop={<TopLeftGlow />} title="Members" sticky={row} pinAfter={78}>
      <View style={{ marginTop: 4, gap: 12 }}>
        <SearchRow placeholder="Search members" filter={false} value={q} onChangeText={setQ} />
        <InPageBar>{row}</InPageBar>
      </View>
      {!q && !count && pinnedMembers.length ? (
        <>
          <View style={{ height: 16 }} />
          {pinnedMembers.length === 1 ? <MemberRailCard id={pinnedMembers[0].id} full /> : <Rail snap={232}>{pinnedMembers.map((x) => <MemberRailCard key={x.id} id={x.id} />)}</Rail>}
        </>
      ) : null}
      <CapDivider label={q ? 'Results' : 'All members'} />
      {list.length ? (
        list.map((m) => <MemberListCard key={m.id} m={m} />)
      ) : (
        <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No members match.</Txt>
      )}
      <FilterSheet visible={open} onClose={() => setOpen(false)} title="Filter members" sub={list.length + (list.length === 1 ? ' member matches' : ' members match')} onClear={() => { setFl(NONE); setSort('default'); }} applyLabel={'Show ' + list.length + (list.length === 1 ? ' member' : ' members')}
        groups={[
          { key: 'pt', title: 'PT pack', active: fl.pt !== 'any' ? 1 : 0, node: <ChoiceList value={fl.pt} onPick={(v) => setFl((x) => ({ ...x, pt: v }))} options={[{ k: 'any', label: 'All' }, { k: 'pt', label: LABEL.pt.pt }, { k: 'non', label: LABEL.pt.non }]} /> },
          { key: 'checkin', title: 'Check-in', active: fl.checkin !== 'any' ? 1 : 0, node: <ChoiceList value={fl.checkin} onPick={(v) => setFl((x) => ({ ...x, checkin: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'in', label: 'Checked in' }, { k: 'out', label: 'Not in yet' }]} /> },
          { key: 'plan', title: 'Plan', active: fl.plan !== 'any' ? 1 : 0, node: <ChoiceList value={fl.plan} onPick={(v) => setFl((x) => ({ ...x, plan: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'has', label: 'Has a plan' }, { k: 'none', label: 'No plan yet' }]} /> },
          { key: 'goal', title: 'Goal', active: fl.goal !== 'any' ? 1 : 0, node: <ChoiceList value={fl.goal} onPick={(v) => setFl((x) => ({ ...x, goal: v }))} options={[{ k: 'any' as const, label: 'Any' }, ...GOALS.map((g) => ({ k: g, label: g }))]} /> },
          { key: 'progress', title: 'Progress', active: fl.progress !== 'any' ? 1 : 0, node: <ChoiceList value={fl.progress} onPick={(v) => setFl((x) => ({ ...x, progress: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'p25', label: 'Under 25%' }, { k: 'p50', label: '25% to 50%' }, { k: 'p75', label: '50% to 75%' }, { k: 'p100', label: '75% or more' }]} /> },
          { key: 'status', title: 'Goal status', active: fl.status !== 'any' ? 1 : 0, node: <ChoiceList value={fl.status} onPick={(v) => setFl((x) => ({ ...x, status: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'ahead', label: 'Ahead of pace' }, { k: 'track', label: 'On pace' }, { k: 'behind', label: 'Behind pace' }, { k: 'done', label: 'Goal reached' }]} /> },
          { key: 'assess', title: 'Assessment', active: fl.assess !== 'any' ? 1 : 0, node: <ChoiceList value={fl.assess} onPick={(v) => setFl((x) => ({ ...x, assess: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'overdue', label: 'Overdue' }, { k: 'due', label: 'Due soon' }, { k: 'none', label: 'Nothing pending' }]} /> },
          { key: 'sort', title: 'Sort', active: sort !== 'default' ? 1 : 0, node: <ChoiceList value={sort} onPick={setSort} options={SORTS} /> },
        ]} />
    </ScreenShell>
  );
}
