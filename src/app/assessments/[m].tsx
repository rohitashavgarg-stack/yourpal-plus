import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, ClipboardCheck } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { reassessments } from '@/mock/data';
import { entriesFor, improvedCount, Entry } from '@/mock/assessments';
import { Card } from '@/ui/primitives';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { PageHeader } from '@/ui/Shell';

const cap = { fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.6, color: c.muted, paddingHorizontal: 6 } as const;

// A finished assessment: its number and date, how it went against the one before, and the numbers that matter most.
function DoneCard({ e, mid }: { e: Entry; mid: string }) {
  const m = memberById(mid);
  const better = e.baseline ? 0 : improvedCount(e.tests);
  const headline = e.baseline ? 'Baseline' : better + ' of ' + e.tests.length + ' improved';
  const stats = [e.tests[0], e.tests[1], e.tests[6]];
  return (
    <Pressable
      onPress={() => router.push(('/assessment/' + mid + '?n=' + e.n) as never)}
      accessibilityRole="button"
      accessibilityLabel={'Assessment ' + e.n + ', ' + e.at + '. ' + headline}
      style={{ borderRadius: 28, backgroundColor: c.card, padding: 16, gap: 12, overflow: 'hidden' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
          <ClipboardCheck size={22} color={c.good} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Assessment {e.n}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{e.at}</Text>
        </View>
        <ChevronRight size={18} color={c.muted} />
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 26, lineHeight: 33, letterSpacing: -0.8, color: !e.baseline && better > 0 ? c.good : c.ink }}>{headline}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {stats.map((t) => (
          <View key={t.key} style={{ flex: 1, borderRadius: 16, backgroundColor: c.surface2, paddingVertical: 10, paddingHorizontal: 12, gap: 1 }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 12.5, color: c.muted }}>{t.name === 'Resting heart rate' ? 'Heart rate' : t.name}</Text>
            <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{(e.baseline ? t.before : t.now) + ' ' + t.unit}</Text>
          </View>
        ))}
      </View>
      <CardEdge radius={28} />
    </Pressable>
  );
}

// The history page of one member: the next assessment first, then every finished one.
export default function AssessmentHistory() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const id = (mid as string) ?? 'aarav';
  const m = memberById(id);
  const { showToast } = useStore();
  const ins = useSafeAreaInsets();
  const entries = entriesFor(m.weightKg, m.age % 4);
  const due = reassessments.find((x) => x.memberId === m.id);
  const overdue = !!due && due.tone === 'warn';
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.16} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Text style={cap}>UPCOMING</Text>
        <Card pad={16}>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: overdue ? 'rgba(242,153,74,0.16)' : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardCheck size={24} color={overdue ? '#F2994A' : c.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Assessment {entries.length + 1}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: overdue ? c.amber : c.muted }}>{due ? due.status : 'In 4 days'}</Text>
              </View>
              <View style={{ height: 32, borderRadius: 16, paddingHorizontal: 12, backgroundColor: c.surface2, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13, color: c.ink }}>{due ? due.day + ' ' + due.month : '27 Nov'}</Text>
              </View>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Reassess" onPress={() => router.push(('/assess/' + m.id + '?mode=re') as never)} style={{ height: 48, borderRadius: 24, backgroundColor: overdue ? '#F2994A' : c.btn, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, color: overdue ? '#1A1208' : c.white }}>Reassess {m.name.split(' ')[0]}</Text>
            </Pressable>
          </View>
        </Card>

        <Text style={[cap, { marginTop: 8 }]}>COMPLETED</Text>
        {entries.map((e) => <DoneCard key={e.n} e={e} mid={id} />)}
      </ScrollView>
      <PageHeader title="Assessments" sub={m.name} />
    </View>
  );
}
