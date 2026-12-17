import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, Check, ClipboardCheck, Dumbbell } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { Avatar, ChipRow } from '@/ui/primitives';
import { members as allMembers } from '@/mock/data';
import { SoftGlow } from '@/ui/Glass';
import { DateCard, MilestoneCard, PaceRows, PtActionCard, RequestCard, SearchRow } from '@/components/dashboardCards';

// The whole list behind a dashboard section: every member that is waiting, with a search and a few filters. The dashboard only shows the first few.
type Kind = 'sessions' | 'reassess' | 'requests' | 'goals' | 'milestones' | 'floor';
const TITLES: Record<Kind, { title: string; noun: string; empty: string }> = {
  sessions: { title: 'Sessions to mark', noun: 'member', empty: 'No sessions waiting.' },
  reassess: { title: 'Reassessments', noun: 'assessment', empty: 'No reassessments due.' },
  requests: { title: 'Plan change requests', noun: 'request', empty: 'No requests waiting.' },
  goals: { title: 'Behind on goals', noun: 'member', empty: 'Everyone is on pace.' },
  milestones: { title: 'Milestones', noun: 'milestone', empty: 'No milestones yet.' },
  floor: { title: 'On your floor', noun: 'member', empty: 'Nobody has checked in yet.' },
};

export default function ListPage() {
  const { kind: k } = useLocalSearchParams<{ kind: string }>();
  const kind = (k as Kind) in TITLES ? (k as Kind) : 'sessions';
  const T = TITLES[kind];
  const ins = useSafeAreaInsets();
  const { dash } = useRepo();
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const needle = q.trim().toLowerCase();
  const byName = (id: string) => !needle || memberById(id).name.toLowerCase().includes(needle);

  const { filters, rows } = useMemo(() => {
    if (kind === 'sessions') {
      const all = [...dash.carried, ...dash.today];
      return {
        filters: [['all', 'All'], ['carried', 'Carried over'], ['today', 'Today'], ['ending', 'Pack ending']] as [string, string][],
        rows: all.filter((p) => byName(p.memberId) && (f === 'all' || (f === 'carried' ? !!p.carried : f === 'today' ? !p.carried : p.strip.startsWith('Pack ending')))),
      };
    }
    if (kind === 'reassess') {
      return {
        filters: [['all', 'All'], ['overdue', 'Overdue'], ['soon', 'Coming up'], ['first', 'Assessment']] as [string, string][],
        rows: dash.reassessments.filter((r) => byName(r.memberId) && (f === 'all' || (f === 'overdue' ? r.tone === 'warn' : f === 'soon' ? r.tone === 'accent' : r.kind === 'Assessment'))),
      };
    }
    if (kind === 'requests') {
      return {
        filters: [['all', 'All'], ['Workout plan', 'Workout'], ['Diet plan', 'Diet'], ['Goal', 'Goal']] as [string, string][],
        rows: dash.requests.filter((r) => byName(r.memberId) && (f === 'all' || r.tag === f)),
      };
    }
    if (kind === 'floor') {
      return {
        filters: [['all', 'All'], ['pt', 'PT members'], ['gym', 'Gym members']] as [string, string][],
        rows: allMembers.filter((m) => m.checkedIn && byName(m.id) && (f === 'all' || (f === 'pt' ? m.pt : !m.pt))),
      };
    }
    if (kind === 'goals') return { filters: [] as [string, string][], rows: dash.goalsBehind.filter((r) => byName(r.memberId)) };
    return {
      filters: [['all', 'All'], ['trophy', 'Personal bests'], ['target', 'Goals'], ['flame', 'Streaks'], ['check', 'Workouts']] as [string, string][],
      rows: dash.milestones.filter((m) => byName(m.memberId) && (f === 'all' || m.icon === f)),
    };
  }, [kind, dash, f, needle]); // eslint-disable-line react-hooks/exhaustive-deps

  // what the trainer has to do for this member, and the button that does it from here: a session first, then an assessment, then a plan request
  type Task = { title: string; line: string; warn?: boolean; Icon: React.ComponentType<{ size?: number; color?: string }>; action: string; short: string; go: string };
  const taskOf = (id: string): Task | null => {
    const p = [...dash.carried, ...dash.today].find((x) => x.memberId === id);
    if (p) { const mm = memberById(id); const no = (mm.total ?? 12) - (mm.left ?? 0) + 1; return { title: p.carried ? 'Session ' + no + ' carried over' : 'Session ' + no + ' to mark', line: p.carried ? p.strip : (mm.left ?? 0) + ' left in the pack', warn: !!p.carried, Icon: Dumbbell, action: 'Mark session done', short: 'Mark done', go: '/sessions/' + id + '?mark=done' }; }
    const a = dash.reassessments.find((x) => x.memberId === id);
    if (a) { const first = a.kind === 'Assessment'; return { title: first ? 'First assessment' : a.kind, line: a.status + ', ' + a.last.charAt(0).toLowerCase() + a.last.slice(1), warn: a.tone === 'warn', Icon: ClipboardCheck, action: first ? 'Start assessment' : 'Start reassessment', short: 'Start', go: first ? '/assess?m=' + id + '&kind=workout' : '/reassess?m=' + id }; }
    const r = dash.requests.find((x) => x.memberId === id);
    if (r) return { title: r.tag + ' change request', line: '"' + r.quote + '"', Icon: ArrowLeftRight, action: 'Review request', short: 'Review', go: '/member/' + id };
    return null;
  };
  const n = rows.length;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={440} opacity={0.14} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 16, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <SearchRow placeholder="Search members" filter={false} value={q} onChangeText={setQ} />
        {filters.length ? <ChipRow items={filters.map(([key, label]) => ({ key, label }))} active={f} onPick={setF} /> : null}
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: 4 }}>{n + ' ' + T.noun + (n === 1 ? '' : 's')}</Text>

        {kind === 'sessions' ? (rows as typeof dash.today).map((p) => <PtActionCard key={p.memberId} p={p} full />) : null}
        {kind === 'reassess' ? (rows as typeof dash.reassessments).map((r) => <DateCard key={r.id} r={r} full />) : null}
        {kind === 'requests' ? (rows as typeof dash.requests).map((r) => <RequestCard key={r.id} r={r} full />) : null}
        {kind === 'floor' ? (rows as typeof allMembers).map((m) => {
          const t = taskOf(m.id);
          const col = t ? (t.warn ? c.amber : c.accent) : c.muted;
          return (
            <View key={m.id} style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 12, overflow: 'hidden' }}>
              <Pressable accessibilityRole="button" accessibilityLabel={m.name + ', ' + (m.pt ? 'PT member' : 'Gym member') + ', in the gym now, open member'} onPress={() => router.push('/member/' + m.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar name={m.name} size={48} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, letterSpacing: -0.2, color: c.ink }}>{m.name}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{m.pt ? 'PT member' : 'Gym member'}</Text>
                </View>
                <View style={{ height: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.goodFill }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.good }} />
                  <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.good }}>In now</Text>
                </View>
              </Pressable>
              {t ? (
                <View style={{ marginHorizontal: -16, marginBottom: -16, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <t.Icon size={20} color={col} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{t.title}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: t.warn ? c.amber : c.muted }}>{t.line}</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={t.action + ', ' + m.name} onPress={() => router.push(t.go as never)} hitSlop={4} style={{ height: 36, borderRadius: 18, paddingHorizontal: 16, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.chipLine, justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{t.short}</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={{ marginHorizontal: -16, marginBottom: -16, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Check size={20} color={c.good} />
                  <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>Nothing waiting for this member</Text>
                </View>
              )}
            </View>
          );
        }) : null}
        {kind === 'goals' && n ? <PaceRows rows={rows as typeof dash.goalsBehind} /> : null}
        {kind === 'milestones' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {(rows as typeof dash.milestones).map((m) => <View key={m.id} style={{ width: '48%', flexGrow: 1 }}><MilestoneCard m={m as never} full /></View>)}
          </View>
        ) : null}
        {!n ? <Text style={{ textAlign: 'center', paddingVertical: 40, fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{needle ? 'No member matches.' : T.empty}</Text> : null}
      </ScrollView>
      <PageHeader title={T.title} sub={n + ' ' + T.noun + (n === 1 ? '' : 's')} />
    </View>
  );
}
