import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import { useRepo, useStore } from '@/state/store';
import { Button, CapDivider, Chip, ChipRow, Rail, Txt } from '@/ui/primitives';
import { ChoiceList, FilterSheet } from '@/components/FilterSheet';
import { genderOf } from '@/mock/activity';
import { RangeSlider } from '@/ui/RangeSlider';
import { c, font } from '@/theme/tokens';
import { InPageBar, ScreenShell } from '@/ui/Shell';
import { MemberRailCard, SearchRow } from '@/components/dashboardCards';
import { MemberListCard } from '@/components/memberCards';

// One filter line. The first chip is the filter button; the rest pick one group of members.
const chips = [
  { key: 'f', label: 'Filters', icon: (col: string) => <SlidersHorizontal size={16} color={col} /> },
  { key: 'all', label: 'All members' },
  { key: 'pt', label: 'PT members' },
  { key: 'non', label: 'Non PT members' },
  { key: 'end', label: 'Pack ending' },
  { key: 'np', label: 'No plan' },
  { key: 'in', label: 'Checked in today' },
  { key: 'goal', label: 'Goal reached' },
];

const A_MIN = 18, A_MAX = 65, H_MIN = 130, H_MAX = 210, W_MIN = 30, W_MAX = 130; // the ends of the sliders
type Filters = { pt: 'any' | 'pt' | 'non'; checkin: 'any' | 'in' | 'out'; plan: 'any' | 'has' | 'none'; gender: 'any' | 'Female' | 'Male'; age: [number, number]; h: [number, number]; w: [number, number] };
const NONE: Filters = { pt: 'any', checkin: 'any', plan: 'any', gender: 'any', age: [A_MIN, A_MAX], h: [H_MIN, H_MAX], w: [W_MIN, W_MAX] };
// how many filters are on: a choice that is not 'any', and a slider that is not at both ends
const countOn = (f: Filters) => [f.pt !== 'any', f.checkin !== 'any', f.plan !== 'any', f.gender !== 'any', f.age[0] > A_MIN || f.age[1] < A_MAX, f.h[0] > H_MIN || f.h[1] < H_MAX, f.w[0] > W_MIN || f.w[1] < W_MAX].filter(Boolean).length;

export default function Members() {
  const { members } = useRepo();
  const { pinned } = useStore();
  const pinnedMembers = pinned.map((id) => members.find((x) => x.id === id)).filter((x): x is NonNullable<typeof x> => !!x);
  const [chip, setChip] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [fl, setFl] = useState<Filters>(NONE);
  const count = countOn(fl);
  const pick = (k: string) => {
    if (k === 'f') setOpen(true);
    else setChip(k);
  };
  const list = useMemo(() => {
    let l = members;
    if (chip === 'pt') l = l.filter((m) => m.pt);
    if (chip === 'non') l = l.filter((m) => !m.pt);
    if (chip === 'end') l = l.filter((m) => m.left != null && m.left <= 2);
    if (chip === 'np') l = l.filter((m) => !m.plan);
    if (chip === 'in') l = l.filter((m) => m.checkedIn);
    if (chip === 'goal') l = l.filter((m) => m.goalDone >= 1);
    if (fl.pt === 'pt') l = l.filter((m) => m.pt);
    if (fl.pt === 'non') l = l.filter((m) => !m.pt);
    if (fl.checkin === 'in') l = l.filter((m) => m.checkedIn);
    if (fl.checkin === 'out') l = l.filter((m) => !m.checkedIn);
    if (fl.plan === 'has') l = l.filter((m) => !!m.plan);
    if (fl.plan === 'none') l = l.filter((m) => !m.plan);
    if (fl.gender !== 'any') l = l.filter((m) => genderOf(m) === fl.gender);
    l = l.filter((m) => m.age >= fl.age[0] && m.age <= fl.age[1] && m.heightCm >= fl.h[0] && m.heightCm <= fl.h[1] && m.weightKg >= fl.w[0] && m.weightKg <= fl.w[1]);
    const n = q.trim().toLowerCase();
    if (n) l = l.filter((m) => m.name.toLowerCase().includes(n));
    return l;
  }, [members, chip, q, fl]);
  const shown = chips.map((x) => (x.key === 'f' && count ? { ...x, label: 'Filters, ' + count } : x));
  const row = <ChipRow items={shown} active={chip} onPick={pick} />;
  return (
    <ScreenShell glowKey="members" title="Members" sticky={row} pinAfter={78}>
      <View style={{ marginTop: 4, gap: 12 }}>
        <SearchRow placeholder="Search members" filter={false} value={q} onChangeText={setQ} />
        <InPageBar>{row}</InPageBar>
      </View>
      {!q && chip === 'all' && pinnedMembers.length ? (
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
      <FilterSheet visible={open} onClose={() => setOpen(false)} title="Filter members" sub={list.length + (list.length === 1 ? ' member matches' : ' members match')} onClear={() => setFl(NONE)} applyLabel={'Show ' + list.length + (list.length === 1 ? ' member' : ' members')}
        groups={[
          { key: 'pt', title: 'PT pack', active: fl.pt !== 'any' ? 1 : 0, node: <ChoiceList value={fl.pt} onPick={(v) => setFl((x) => ({ ...x, pt: v }))} options={[{ k: 'any', label: 'All' }, { k: 'pt', label: 'PT members' }, { k: 'non', label: 'Non PT members' }]} /> },
          { key: 'checkin', title: 'Check-in', active: fl.checkin !== 'any' ? 1 : 0, node: <ChoiceList value={fl.checkin} onPick={(v) => setFl((x) => ({ ...x, checkin: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'in', label: 'Checked in' }, { k: 'out', label: 'Not in yet' }]} /> },
          { key: 'plan', title: 'Plan', active: fl.plan !== 'any' ? 1 : 0, node: <ChoiceList value={fl.plan} onPick={(v) => setFl((x) => ({ ...x, plan: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'has', label: 'Has a plan' }, { k: 'none', label: 'No plan yet' }]} /> },
          { key: 'gender', title: 'Gender', active: fl.gender !== 'any' ? 1 : 0, node: <ChoiceList value={fl.gender} onPick={(v) => setFl((x) => ({ ...x, gender: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'Female', label: 'Female' }, { k: 'Male', label: 'Male' }]} /> },
          { key: 'age', title: 'Age', active: fl.age[0] > A_MIN || fl.age[1] < A_MAX ? 1 : 0, node: <RangeSlider label="Age" min={A_MIN} max={A_MAX} unit="yrs" value={fl.age} onChange={(v) => setFl((x) => ({ ...x, age: v }))} /> },
          { key: 'height', title: 'Height', active: fl.h[0] > H_MIN || fl.h[1] < H_MAX ? 1 : 0, node: <RangeSlider label="Height" min={H_MIN} max={H_MAX} unit="cm" value={fl.h} onChange={(v) => setFl((x) => ({ ...x, h: v }))} /> },
          { key: 'weight', title: 'Weight', active: fl.w[0] > W_MIN || fl.w[1] < W_MAX ? 1 : 0, node: <RangeSlider label="Weight" min={W_MIN} max={W_MAX} unit="kg" value={fl.w} onChange={(v) => setFl((x) => ({ ...x, w: v }))} /> },
        ]} />
    </ScreenShell>
  );
}
