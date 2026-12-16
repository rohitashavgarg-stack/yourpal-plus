import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { entriesFor, improvedCount, isBetter } from '@/mock/assessments';
import { Card } from '@/ui/primitives';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { PageHeader } from '@/ui/Shell';
import { assessName } from '@/mock/assessments';

// One assessment in full: how it went, then every test with the value before and the value now. Read only.
export default function AssessmentDetail() {
  const { m: mid, n } = useLocalSearchParams<{ m: string; n?: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const ins = useSafeAreaInsets();
  const entries = entriesFor(m.weightKg, m.age % 4);
  const e = entries.find((x) => String(x.n) === n) ?? entries[0];
  const better = e.baseline ? 0 : improvedCount(e.tests);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.16} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Card pad={16}>
          <View style={{ gap: 4 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 12, letterSpacing: 1.6, color: c.muted }}>{e.at.toUpperCase()}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 34, lineHeight: 42, letterSpacing: -1, color: !e.baseline && better > 0 ? c.good : c.ink }}>{e.baseline ? 'Baseline' : better + ' of ' + e.tests.length + ' improved'}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{e.baseline ? 'The first measurements. Later ones are compared with these.' : 'Compared with the ' + assessName(e.n - 1).toLowerCase() + '.'}</Text>
          </View>
        </Card>
        <Card pad={0}>
          {e.tests.map((t, i) => {
            const delta = Math.round((t.now - t.before) * 10) / 10;
            const good = isBetter(t);
            return (
              <View key={t.key} style={{ minHeight: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{t.name}</Text>
                  {!e.baseline ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, color: c.muted }}>Before {t.before} {t.unit}</Text> : null}
                </View>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.ink }}>{(e.baseline ? t.before : t.now) + ' ' + t.unit}</Text>
                {!e.baseline ? (
                  <View style={{ minWidth: 64, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: delta === 0 ? c.muteFill : good ? c.goodFill : c.warnFill }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 11.5, color: delta === 0 ? c.muted : good ? c.good : c.amber }}>{delta === 0 ? 'Same' : (delta < 0 ? 'Down ' : 'Up ') + Math.abs(delta)}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
          <CardEdge radius={24} />
        </Card>
        <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted, textAlign: 'center' }}>Recorded at the gym. Nobody edits it after it is saved.</Text>
      </ScrollView>
      <PageHeader title={assessName(e.n)} sub={m.name} />
    </View>
  );
}
