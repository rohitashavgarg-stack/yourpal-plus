import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { Segmented } from '@/ui/Segmented';
import { Pressable } from 'react-native';
import { ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react-native';
import { RoundBtn } from '@/features/member/TrendPage';
import { TODAY, shift, sod, windowOf, type Range } from '@/features/member/memberTrend';
import { STAGE_OF_PANEL, storyFor } from '@/mock/memberStory';
import { musclesFor, musclesTrained, type MusclePeriod } from '@/features/member/muscles';
import { MuscleThumb } from '@/features/member/MuscleThumb';
import type { MuscleName } from '@/ui/MuscleBody';
import { MuscleRings } from '@/features/member/MuscleRings';

// The member app's "Muscles trained" page: the rings first, then one row of capsules for each muscle, a capsule for every set the plan asks for.
export default function MusclesPage() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const { memberStage } = useStore();
  const story = storyFor(m, STAGE_OF_PANEL[memberStage] ?? null);
  const ins = useSafeAreaInsets();
  const [range, setRange] = useState('Week');
  const [anchor, setAnchor] = useState(sod(TODAY));
  const P: Record<string, MusclePeriod> = { Day: 'day', Week: 'week', Month: 'month', Year: 'year' };
  const win = windowOf(P[range] as Range, anchor);
  const g = musclesFor(m, story, P[range], win.current ? '' : win.label);
  const trained = musclesTrained(g);
  const when = !win.current ? 'that ' + range.toLowerCase() : range === 'Day' ? 'today' : 'this ' + range.toLowerCase();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Segmented items={['Day', 'Week', 'Month', 'Year']} value={range} onChange={(v) => { setRange(v); setAnchor(sod(TODAY)); }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RoundBtn label="Earlier" disabled={!win.canPrev} onPress={() => setAnchor(shift(P[range] as Range, anchor, -1))}><ChevronLeft size={20} color={c.ink} /></RoundBtn>
          <View style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.ink }}>{win.label}</Text>
            {!win.current ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Back to today" onPress={() => setAnchor(sod(TODAY))} style={{ height: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: c.chipLine }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.ink }}>Today</Text>
                <ChevronsRight size={14} color={c.ink} />
              </Pressable>
            ) : null}
          </View>
          <RoundBtn label="Later" disabled={!win.canNext} onPress={() => setAnchor(shift(P[range] as Range, anchor, 1))}><ChevronRight size={20} color={c.ink} /></RoundBtn>
        </View>
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <MuscleRings groups={g} size={280} />
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{trained + ' of ' + g.length + ' muscle groups trained ' + when}</Text>
        </View>
        <View style={{ gap: 18, paddingTop: 6 }}>
          {g.map((x) => {
            const N = Math.min(x.target, 12);
            const filled = (x.done / x.target) * N;
            return (
              <View key={x.name} accessible accessibilityLabel={x.name + ', ' + x.done + ' of ' + x.target + ' sets'} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <MuscleThumb muscle={x.name as MuscleName} />
                <View style={{ flex: 1, gap: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.ink }}>{x.name}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 19, color: c.muted }}><Text style={{ fontFamily: font.geist600, color: c.accent }}>{x.done}</Text>{' of ' + x.target + ' sets'}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {Array.from({ length: N }, (_, j) => (
                      <View key={j} style={{ flex: 1, height: 22, borderRadius: 6, backgroundColor: c.surface3, overflow: 'hidden' }}>
                        <View style={{ width: Math.round(Math.max(0, Math.min(1, filled - j)) * 100) + '%', height: '100%', backgroundColor: c.accent }} />
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
      <PageHeader title="Muscles trained" sub={m.name} />
    </View>
  );
}
