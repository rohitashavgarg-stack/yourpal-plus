import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo } from '@/state/store';
import { Avatar } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { memberPeriod, pulse } from '@/features/dashboard/pulse';
import { dayFacts } from '@/mock/dayLogs';
import type { Member } from '@/mock/data';

// The top of Home: a swipeable row of number cards, one for each thing the trainer should look at now. Each card has a picture of its own, the way the member app's trackers do
// (a bottle for water, a ruler for weight), and every card opens a sheet that lists the members behind the number. Which cards show depends on where the trainer is on the road
// from a first day to an established roster (the Trainer journey in the demo panel).
export const JOURNEY = ['Members assigned', 'Needs assessment', 'Needs plans', 'Running sessions', 'Established'];
const TICK_OFF = '#2C323E';
const word = (d: number) => (d > 0 ? 'up ' + d : d < 0 ? 'down ' + Math.abs(d) : 'no change');

type Row = { m: Member; line: string; value?: string; tone?: string };
type Key = 'assigned' | 'ontrack' | 'attendance' | 'risk' | 'delivered' | 'packs' | 'new' | 'assess' | 'overdue' | 'assessed' | 'plans' | 'goals' | 'diets' | 'ready';

export function useHomeData() {
  const { dash, members, inProg } = useRepo();
  const pt = members.filter((m) => m.pt);
  const p = pulse(pt, 'Week');
  const riskIds = dash.atRisk.map((r) => r.memberId);
  const atRiskMembers = riskIds.map((id) => members.find((m) => m.id === id)).filter(Boolean) as Member[];
  const week = (m: Member) => memberPeriod(m, 7, 0);
  const slippingList = pt.filter((m) => !riskIds.includes(m.id)).filter((m) => { const r = week(m); return r.planned > 0 && r.delivered / r.planned < 0.7; });
  const onTrackList = pt.filter((m) => !riskIds.includes(m.id) && !slippingList.includes(m));
  const packs = pt.filter((m) => m.left != null && m.left <= 2);
  const fresh = members.filter((m) => m.footer.startsWith('Joined'));
  const wd = (new Date().getDay() + 6) % 7; // Monday is 0
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
    const back = wd - i;
    if (back < 0) return { d, n: null as number | null, today: false };
    return { d, n: pt.filter((m) => { const s = dayFacts(m, back).workout; return s === 'done' || s === 'part'; }).length, today: back === 0 };
  });
  // the first steps: first assessments, overdue ones, plans to give, goals to set, diets to approve
  const toAssess = dash.reassessments.filter((r) => r.kind.startsWith('First'));
  const overdue = dash.reassessments.filter((r) => !r.kind.startsWith('First') && r.tone === 'warn');
  const needPlan = members.filter((m) => !m.plan);
  const goalRows = dash.pending.filter((x) => x.icon === 'target' && inProg(x.memberId));
  const dietRows = dash.pending.filter((x) => x.icon === 'utensils' && inProg(x.memberId));
  const withPlan = members.filter((m) => !!m.plan);
  return { members, pt, p, atRisk: riskIds.length, atRiskMembers, slippingList, onTrackList, packs, fresh, days, week, toAssess, overdue, needPlan, goalRows, dietRows, withPlan, dash, sharePct: pt.length ? Math.round((onTrackList.length / pt.length) * 100) : 0 };
}
type D = ReturnType<typeof useHomeData>;

const Label = ({ t }: { t: string }) => <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{t}</Text>;
const Big = ({ t, col = c.ink }: { t: string; col?: string }) => <Text style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 38, letterSpacing: -1.1, color: col }}>{t}</Text>;
const Sub = ({ t, col = c.muted }: { t: string; col?: string }) => <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: col }}>{t}</Text>;

// A row of faces with a ring in the colour of the state, and "+n" when there are more.
function Faces({ members, ring, max = 4 }: { members: Member[]; ring: string; max?: number }) {
  const shown = members.slice(0, max);
  return (
    <View accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((m, i) => <View key={m.id + i} style={{ marginLeft: i ? -9 : 0, borderWidth: 2, borderColor: ring, borderRadius: 18 }}><Avatar name={m.name} size={30} /></View>)}
      {members.length > shown.length ? <Text style={{ marginLeft: 6, fontFamily: font.geist600, fontSize: 12.5, color: c.muted }}>{'+' + (members.length - shown.length)}</Text> : null}
    </View>
  );
}
const Ticks = ({ total, filled, color }: { total: number; filled: number; color: string }) => (
  <View accessibilityElementsHidden style={{ flexDirection: 'row', gap: 2 }}>{Array.from({ length: total }, (_, i) => <View key={i} style={{ flex: 1, height: 24, borderRadius: 4, backgroundColor: i < filled ? color : TICK_OFF }} />)}</View>
);

function Card({ k, title, value, sub, tone, warn, onOpen, children }: { k: Key; title: string; value: string; sub: string; tone: string; warn?: boolean; onOpen: (k: Key) => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + value + ', ' + sub + ', open the list'} onPress={() => onOpen(k)} style={({ pressed }) => ({ width: 172, borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 4, overflow: 'hidden', borderWidth: warn ? 1 : 0, borderColor: 'rgba(242,153,74,0.4)', opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Label t={title} /><ChevronRight size={16} color={c.muted} /></View>
      <Big t={value} col={warn ? c.amber : c.ink} />
      <Sub t={sub} col={tone} />
      <View style={{ flex: 1, marginTop: 10, minHeight: 46, justifyContent: 'flex-end' }}>{children}</View>
      {warn ? null : <CardEdge radius={24} />}
    </Pressable>
  );
}

// What is behind each number: the members, a line about each, and one value.
function detail(k: Key, d: D): { title: string; sub: string; rows: Row[]; empty: string } {
  const first = (id: string) => memberById(id);
  switch (k) {
    case 'ontrack': {
      const rows: Row[] = [
        ...d.atRiskMembers.map((m) => ({ m, line: d.dash.atRisk.find((r) => r.memberId === m.id)?.chips.join(', ') ?? '', value: 'At risk', tone: c.amber })),
        ...d.slippingList.map((m) => ({ m, line: d.week(m).delivered + ' of ' + d.week(m).planned + ' sessions this week', value: 'Slipping', tone: '#F2C14E' })),
        ...d.onTrackList.map((m) => ({ m, line: d.week(m).delivered + ' of ' + d.week(m).planned + ' sessions this week', value: 'On track', tone: c.good })),
      ];
      return { title: 'PT roster', sub: d.onTrackList.length + ' of ' + d.pt.length + ' on track', rows, empty: 'No PT members yet.' };
    }
    case 'attendance': {
      const rows = d.pt.map((m) => { const r = d.week(m); return { m, line: r.delivered + ' of ' + r.planned + ' sessions this week', value: r.planned ? Math.round((r.delivered / r.planned) * 100) + '%' : 'None planned', tone: r.planned && r.delivered / r.planned < 0.7 ? c.amber : c.good, s: r.planned ? r.delivered / r.planned : 2 }; }).sort((a, b) => a.s - b.s);
      return { title: 'Attendance', sub: d.p.attendance.value + '% this week, lowest first', rows, empty: 'No sessions planned this week.' };
    }
    case 'risk':
      return { title: 'At risk', sub: 'Members slipping, with why', rows: d.atRiskMembers.map((m) => ({ m, line: d.dash.atRisk.find((r) => r.memberId === m.id)?.chips.join(', ') ?? '', value: d.dash.atRisk.find((r) => r.memberId === m.id)?.reason, tone: c.amber })), empty: 'Everyone is on track.' };
    case 'delivered':
      return { title: 'Sessions delivered', sub: d.p.delivered.done + ' of ' + d.p.delivered.planned + ' this week', rows: d.pt.map((m) => ({ m, line: 'Sessions this week', value: d.week(m).delivered + ' of ' + d.week(m).planned })), empty: 'No sessions yet.' };
    case 'packs':
      return { title: 'Packs ending', sub: 'In the next 14 days', rows: d.packs.map((m) => ({ m, line: m.packEnds ? 'Pack ends ' + m.packEnds : 'Pack ending soon', value: m.left + (m.left === 1 ? ' session left' : ' sessions left'), tone: '#F2C14E' })), empty: 'No packs ending soon.' };
    case 'new':
      return { title: 'New members', sub: 'In their first weeks', rows: d.fresh.map((m) => ({ m, line: m.footer, value: m.plan ? 'Has a plan' : 'No plan yet', tone: m.plan ? c.good : c.amber })), empty: 'No new members.' };
    case 'assess':
      return { title: 'To assess', sub: 'First assessments, none done yet', rows: d.toAssess.map((r) => ({ m: first(r.memberId), line: r.last, value: r.status, tone: r.tone === 'warn' ? c.amber : c.accent })), empty: 'Everyone has been assessed.' };
    case 'overdue':
      return { title: 'Overdue', sub: 'Reassessments past their date', rows: d.overdue.map((r) => ({ m: first(r.memberId), line: r.last, value: r.status, tone: c.amber })), empty: 'Nothing overdue.' };
    case 'assessed':
      return { title: 'Assessed', sub: 'Members with a first assessment', rows: d.members.filter((m) => !d.toAssess.some((r) => r.memberId === m.id)).map((m) => ({ m, line: m.goal, value: 'Done', tone: c.good })), empty: 'No assessments yet.' };
    case 'plans':
      return { title: 'Plans to give', sub: 'Members with no plan yet', rows: d.needPlan.map((m) => ({ m, line: m.footer, value: 'No plan', tone: c.amber })), empty: 'Every member has a plan.' };
    case 'goals':
      return { title: 'Goals to set', sub: 'Members waiting for a goal', rows: d.goalRows.map((x) => ({ m: first(x.memberId), line: x.sub, value: 'Set a goal', tone: c.accent })), empty: 'No goals waiting.' };
    case 'diets':
      return { title: 'Diets to approve', sub: 'Plans waiting for you', rows: d.dietRows.map((x) => ({ m: first(x.memberId), line: x.sub, value: 'Approve', tone: c.accent })), empty: 'No diets waiting.' };
    case 'assigned':
      return { title: 'Your members', sub: 'Assigned to you by your gym', rows: d.members.map((m) => ({ m, line: m.goal, value: d.toAssess.some((r) => r.memberId === m.id) ? 'Needs assessment' : m.plan ? 'Has a plan' : 'No plan yet', tone: d.toAssess.some((r) => r.memberId === m.id) ? c.amber : m.plan ? c.good : c.accent })), empty: 'No members assigned yet.' };
    default:
      return { title: 'Ready to start', sub: 'Members with a plan', rows: d.withPlan.map((m) => ({ m, line: m.plan ?? '', value: 'Has a plan', tone: c.good })), empty: 'No plans given yet.' };
  }
}

function DetailSheet({ k, d, onClose }: { k: Key | null; d: D; onClose: () => void }) {
  const info = k ? detail(k, d) : null;
  return (
    <Sheet visible={!!k} onClose={onClose} full>
      {info ? (
        <>
          <SheetTitle title={info.title} sub={info.sub} onClose={onClose} />
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 28, gap: 8 }}>
            {info.rows.length ? info.rows.map(({ m, line, value, tone }, i) => (
              <Pressable key={m.id + i} accessibilityRole="button" accessibilityLabel={m.name + ', ' + line + (value ? ', ' + value : '') + ', open'} onPress={() => { onClose(); router.push(('/member/' + m.id) as never); }} style={({ pressed }) => ({ minHeight: 68, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? c.surface3 : c.surface2 })}>
                <Avatar name={m.name} size={44} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{m.name}</Text>
                  <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{line}</Text>
                </View>
                {value ? <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: tone ?? c.ink }}>{value}</Text> : null}
                <ChevronRight size={16} color={c.muted} />
              </Pressable>
            )) : <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, paddingVertical: 24, textAlign: 'center' }}>{info.empty}</Text>}
          </ScrollView>
        </>
      ) : null}
    </Sheet>
  );
}

export function HomeTop({ stage }: { stage: string }) {
  const d = useHomeData();
  const [open, setOpen] = useState<Key | null>(null);
  const maxDay = Math.max(1, ...d.days.map((x) => x.n ?? 0));
  const planned = Math.min(26, Math.max(1, d.p.delivered.planned));
  const firstPack = d.packs[0];
  const packTotal = Math.min(12, firstPack?.total ?? 12);
  const split = [{ n: d.onTrackList.length, col: c.good }, { n: d.slippingList.length, col: '#F2C14E' }, { n: d.atRisk, col: c.amber }];
  const props = { onOpen: setOpen };
  const assessedN = d.members.length - d.toAssess.length;
  let cards: React.ReactNode;
  if (stage === 'Members assigned') {
    cards = (
      <>
        <Card k="assigned" title="Assigned to you" value={String(d.members.length)} sub="By your gym" tone={c.accent} {...props}><Faces members={d.members} ring={c.accent} /></Card>
        <Card k="assess" title="To assess" value={String(d.toAssess.length)} sub="First assessments" tone={c.amber} warn={d.toAssess.length > 0} {...props}><Faces members={d.toAssess.map((r) => memberById(r.memberId))} ring={c.amber} /></Card>
      </>
    );
  } else if (stage === 'Needs assessment') {
    cards = (
      <>
        <Card k="assess" title="To assess" value={String(d.toAssess.length)} sub="First assessments" tone={c.accent} warn={d.toAssess.length > 0} {...props}><Faces members={d.toAssess.map((r) => memberById(r.memberId))} ring={c.accent} /></Card>
        <Card k="assessed" title="Assessed" value={assessedN + ' of ' + d.members.length} sub="Members so far" tone={c.good} {...props}><Ticks total={Math.min(20, Math.max(1, d.members.length))} filled={Math.round((Math.min(20, Math.max(1, d.members.length)) * assessedN) / Math.max(1, d.members.length))} color={c.good} /></Card>
      </>
    );
  } else if (stage === 'Needs plans') {
    cards = (
      <>
        <Card k="plans" title="Plans to give" value={String(d.needPlan.length)} sub="No plan yet" tone={c.amber} warn={d.needPlan.length > 0} {...props}><Faces members={d.needPlan} ring={c.amber} /></Card>
        <Card k="goals" title="Goals to set" value={String(d.goalRows.length)} sub="Waiting for a goal" tone={c.accent} {...props}><Faces members={d.goalRows.map((x) => memberById(x.memberId))} ring={c.accent} /></Card>
        <Card k="diets" title="Diets to approve" value={String(d.dietRows.length)} sub="Waiting for you" tone={c.muted} {...props}><Faces members={d.dietRows.map((x) => memberById(x.memberId))} ring={c.chipLine} /></Card>
        <Card k="ready" title="Ready to start" value={d.withPlan.length + ' of ' + d.members.length} sub="Members with a plan" tone={c.good} {...props}><Ticks total={Math.min(20, Math.max(1, d.members.length))} filled={Math.round((Math.min(20, Math.max(1, d.members.length)) * d.withPlan.length) / Math.max(1, d.members.length))} color={c.good} /></Card>
      </>
    );
  } else if (d.pt.length) {
    cards = (
      <>
        <Card k="ontrack" title="On track" value={d.sharePct + '%'} sub={d.onTrackList.length + ' of ' + d.pt.length + ' PT members'} tone={c.good} {...props}>
          <View style={{ flexDirection: 'row', gap: 3, height: 24 }}>{split.map((s, i) => (s.n ? <View key={i} style={{ flex: s.n, borderRadius: 4, backgroundColor: s.col }} /> : null))}</View>
        </Card>
        <Card k="attendance" title="Attendance" value={d.p.attendance.value + '%'} sub={word(d.p.attendance.delta) + ' vs last week'} tone={d.p.attendance.delta >= 0 ? c.good : c.amber} {...props}>
          <View accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 40 }}>
            {d.days.map((x, i) => <View key={i} style={{ width: 14, height: x.n == null ? 10 : 8 + (x.n / maxDay) * 30, borderRadius: 4, backgroundColor: x.n == null ? 'transparent' : x.today ? c.btn : c.good, borderWidth: x.n == null ? 1 : 0, borderStyle: 'dashed', borderColor: c.chipLine }} />)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>{d.days.map((x, i) => <Text key={i} style={{ width: 14, textAlign: 'center', fontFamily: font.geist500, fontSize: 10, color: c.muted }}>{x.d}</Text>)}</View>
        </Card>
        <Card k="risk" title="At risk" value={String(d.atRisk)} sub="Members slipping" tone={c.amber} warn {...props}><Faces members={d.atRiskMembers} ring={c.amber} /></Card>
        <Card k="delivered" title="Delivered" value={d.p.delivered.done + ' of ' + d.p.delivered.planned} sub="Sessions this week" tone={c.muted} {...props}><Ticks total={planned} filled={Math.min(planned, d.p.delivered.done)} color={c.btn} /></Card>
        <Card k="packs" title="Packs ending" value={String(d.packs.length)} sub={firstPack ? firstPack.name.split(' ')[0] + ', ' + firstPack.left + ' left' : 'In the next 14 days'} tone={c.muted} {...props}>
          {firstPack ? <View accessibilityElementsHidden style={{ flexDirection: 'row', gap: 2 }}>{Array.from({ length: packTotal }, (_, i) => <View key={i} style={{ flex: 1, height: 24, borderRadius: 4, backgroundColor: i < packTotal - (firstPack.left ?? 0) ? TICK_OFF : '#F2C14E' }} />)}</View> : null}
        </Card>
        <Card k="new" title="New" value={String(d.fresh.length)} sub="In their first weeks" tone={c.muted} {...props}><Faces members={d.fresh} ring={c.btn} /></Card>
      </>
    );
  } else return null;
  return (
    <View accessibilityLabel="Home overview" style={{ marginTop: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}>{cards}</ScrollView>
      <DetailSheet k={open} d={d} onClose={() => setOpen(null)} />
    </View>
  );
}
