import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { SoftGlow } from '@/ui/Glass';
import { DateCard, MilestoneCard, PaceRows, PtActionCard, RequestCard } from '@/components/dashboardCards';

// The whole list behind a dashboard section: every member that is waiting, with a search and a few filters. The dashboard only shows the first few.
type Kind = 'sessions' | 'reassess' | 'requests' | 'goals' | 'milestones';
const TITLES: Record<Kind, { title: string; noun: string; empty: string }> = {
  sessions: { title: 'Sessions to mark', noun: 'member', empty: 'No sessions waiting.' },
  reassess: { title: 'Reassessments', noun: 'assessment', empty: 'No reassessments due.' },
  requests: { title: 'Plan change requests', noun: 'request', empty: 'No requests waiting.' },
  goals: { title: 'Behind on goals', noun: 'member', empty: 'Everyone is on pace.' },
  milestones: { title: 'Milestones', noun: 'milestone', empty: 'No milestones yet.' },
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
        filters: [['all', 'All'], ['overdue', 'Overdue'], ['soon', 'Coming up'], ['first', 'First assessment']] as [string, string][],
        rows: dash.reassessments.filter((r) => byName(r.memberId) && (f === 'all' || (f === 'overdue' ? r.tone === 'warn' : f === 'soon' ? r.tone === 'accent' : r.kind.startsWith('First')))),
      };
    }
    if (kind === 'requests') {
      return {
        filters: [['all', 'All'], ['Workout plan', 'Workout'], ['Diet plan', 'Diet'], ['Goal', 'Goal']] as [string, string][],
        rows: dash.requests.filter((r) => byName(r.memberId) && (f === 'all' || r.tag === f)),
      };
    }
    if (kind === 'goals') return { filters: [] as [string, string][], rows: dash.goalsBehind.filter((r) => byName(r.memberId)) };
    return {
      filters: [['all', 'All'], ['trophy', 'Personal bests'], ['target', 'Goals'], ['flame', 'Streaks'], ['check', 'Workouts']] as [string, string][],
      rows: dash.milestones.filter((m) => byName(m.memberId) && (f === 'all' || m.icon === f)),
    };
  }, [kind, dash, f, needle]); // eslint-disable-line react-hooks/exhaustive-deps

  const n = rows.length;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={440} opacity={0.14} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 16, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <View style={{ height: 52, borderRadius: 26, backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}>
          <Search size={18} color={c.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search members" placeholderTextColor={c.muted} accessibilityLabel="Search members" style={{ flex: 1, color: c.ink, fontFamily: font.geist400, fontSize: 15 }} />
        </View>
        {filters.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {filters.map(([key, label]) => {
              const on = f === key;
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={() => setF(key)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: 4 }}>{n + ' ' + T.noun + (n === 1 ? '' : 's')}</Text>

        {kind === 'sessions' ? (rows as typeof dash.today).map((p) => <PtActionCard key={p.memberId} p={p} full />) : null}
        {kind === 'reassess' ? (rows as typeof dash.reassessments).map((r) => <DateCard key={r.id} r={r} full />) : null}
        {kind === 'requests' ? (rows as typeof dash.requests).map((r) => <RequestCard key={r.id} r={r} full />) : null}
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
