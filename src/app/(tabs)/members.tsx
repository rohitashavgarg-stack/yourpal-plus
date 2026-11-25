import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import { useRepo } from '@/state/store';
import { Button, CapDivider, Chip, ChipRow, Rail, Txt } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { genderOf } from '@/mock/activity';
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

type Filters = { pt: 'any' | 'pt' | 'non'; checkin: 'any' | 'in' | 'out'; plan: 'any' | 'has' | 'none'; gender: 'any' | 'Female' | 'Male' };
const NONE: Filters = { pt: 'any', checkin: 'any', plan: 'any', gender: 'any' };

// One group of choices in the filter sheet
function Group<T extends string>({ title, value, onPick, options }: { title: string; value: T; onPick: (v: T) => void; options: { k: T; label: string }[] }) {
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{title}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => <Chip key={o.k} label={o.label} active={value === o.k} onPress={() => onPick(o.k)} />)}
      </View>
    </View>
  );
}

export default function Members() {
  const { members } = useRepo();
  const [chip, setChip] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [fl, setFl] = useState<Filters>(NONE);
  const count = Object.values(fl).filter((v) => v !== 'any').length;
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
      {!q && chip === 'all' ? (
        <>
          <View style={{ height: 16 }} />
          <Rail snap={232}>{members.slice(0, 3).map((x) => <MemberRailCard key={x.id} id={x.id} />)}</Rail>
        </>
      ) : null}
      <CapDivider label={q ? 'Results' : 'All members'} />
      {list.length ? (
        list.map((m) => <MemberListCard key={m.id} m={m} />)
      ) : (
        <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No members match.</Txt>
      )}
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <SheetTitle title="Filters" onClose={() => setOpen(false)} />
        <View style={{ paddingHorizontal: 16, gap: 20, paddingBottom: 8 }}>
          <Group title="PT pack" value={fl.pt} onPick={(v) => setFl((x) => ({ ...x, pt: v }))} options={[{ k: 'any', label: 'All' }, { k: 'pt', label: 'PT members' }, { k: 'non', label: 'Non PT members' }]} />
          <Group title="Check-in today" value={fl.checkin} onPick={(v) => setFl((x) => ({ ...x, checkin: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'in', label: 'Checked in' }, { k: 'out', label: 'Not in yet' }]} />
          <Group title="Plan" value={fl.plan} onPick={(v) => setFl((x) => ({ ...x, plan: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'has', label: 'Has a plan' }, { k: 'none', label: 'No plan yet' }]} />
          <Group title="Gender" value={fl.gender} onPick={(v) => setFl((x) => ({ ...x, gender: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'Female', label: 'Female' }, { k: 'Male', label: 'Male' }]} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Button label="Clear" kind="dark" height={56} disabled={!count} onPress={() => setFl(NONE)} /></View>
            <View style={{ flex: 2 }}><Button label={'Show ' + list.length + (list.length === 1 ? ' member' : ' members')} height={56} onPress={() => setOpen(false)} /></View>
          </View>
        </View>
      </Sheet>
    </ScreenShell>
  );
}
