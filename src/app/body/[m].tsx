import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { Card } from '@/ui/primitives';
import { BmiBar } from '@/ui/BmiBar';
import { BodyFigure } from '@/ui/BodyFigure';
import { PageHeader } from '@/ui/Shell';
import { CardEdge, SoftGlow } from '@/ui/Glass';

// Body composition from the member's assessments. Read only: the trainer measures at an assessment, nobody types it in here.
export default function BodyPage() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const ins = useSafeAreaInsets();
  const seed = m.age % 4;
  const bmi = m.weightKg / Math.pow(m.heightCm / 100, 2);
  const fatNow = 24.5 + seed / 2;
  const fatBefore = 26 + seed / 2;
  const fatKg = Math.round(((m.weightKg * fatNow) / 100) * 10) / 10;
  const leanKg = Math.round((m.weightKg - fatKg) * 10) / 10;
  const leanBefore = Math.round((m.weightKg + 1.8 - ((m.weightKg + 1.8) * fatBefore) / 100) * 10) / 10;
  const rows: { l: string; before: number; now: number; unit: string; good: 'down' | 'up' }[] = [
    { l: 'Body fat', before: fatBefore, now: fatNow, unit: '%', good: 'down' },
    { l: 'Fat mass', before: Math.round((((m.weightKg + 1.8) * fatBefore) / 100) * 10) / 10, now: fatKg, unit: 'kg', good: 'down' },
    { l: 'Lean mass', before: leanBefore, now: leanKg, unit: 'kg', good: 'up' },
    { l: 'Waist', before: 92 + seed, now: 89 + seed, unit: 'cm', good: 'down' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.18} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Card pad={16}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 12 }}>
              <View style={{ borderRadius: 18, backgroundColor: c.surface2, padding: 14, gap: 2 }}>
                <Text style={{ fontFamily: font.geist400, fontSize: 12.5, color: c.muted }}>Height</Text>
                <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 30, color: c.ink }}>{m.heightCm}<Text style={{ fontSize: 14, color: c.muted }}> cm</Text></Text>
              </View>
              <View style={{ borderRadius: 18, backgroundColor: c.surface2, padding: 14, gap: 2 }}>
                <Text style={{ fontFamily: font.geist400, fontSize: 12.5, color: c.muted }}>Weight</Text>
                <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 30, color: c.ink }}>{m.weightKg.toFixed(1)}<Text style={{ fontSize: 14, color: c.muted }}> kg</Text></Text>
              </View>
            </View>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><BodyFigure width={110} height={280} /></View>
          </View>
        </Card>
        <Card pad={16}>
          <BmiBar bmi={bmi} />
        </Card>
        <Card pad={0}>
          <View style={{ padding: 16 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Composition</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Assessment 2 against Assessment 1</Text>
          </View>
          {rows.map((r) => {
            const delta = Math.round((r.now - r.before) * 10) / 10;
            const good = r.good === 'down' ? delta < 0 : delta > 0;
            return (
              <View key={r.l} style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, color: c.ink }}>{r.l}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{r.before}</Text>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{r.now} {r.unit}</Text>
                <View style={{ minWidth: 64, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: delta === 0 ? c.muteFill : good ? c.goodFill : c.warnFill }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 11.5, color: delta === 0 ? c.muted : good ? c.good : c.amber }}>{delta === 0 ? 'Same' : (delta < 0 ? 'Down ' : 'Up ') + Math.abs(delta)}</Text>
                </View>
              </View>
            );
          })}
          <CardEdge radius={24} />
        </Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 }}>
          <Calendar size={16} color={c.muted} />
          <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Measured at assessments. The next one is on 27 Nov 2026.</Text>
        </View>
      </ScrollView>
      <PageHeader title="Body composition" sub={m.name} />
    </View>
  );
}
