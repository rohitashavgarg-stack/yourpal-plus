import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { haptic } from '@/ui/haptic';

// A date picker for a member's plan: the months the plan runs through, each as a small calendar. Days outside the plan are dimmed. Picking a day jumps the plan to it.
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const HEAD = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function PlanDateSheet({ visible, onClose, start, days, selected, onPick }: { visible: boolean; onClose: () => void; start: Date; days: number; selected: number; onPick: (n: number) => void }) {
  const at = (n: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + n);
  const last = at(days - 1);
  const months: { y: number; m: number }[] = [];
  for (let y = start.getFullYear(), m = start.getMonth(); y < last.getFullYear() || (y === last.getFullYear() && m <= last.getMonth()); m++) {
    if (m > 11) { m = 0; y += 1; }
    months.push({ y, m });
  }
  const startMs = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  return (
    <Sheet visible={visible} onClose={onClose} full>
      <SheetTitle title="Go to a date" sub="Pick a day to jump to it in the plan." onClose={onClose} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 20 }}>
        {months.map(({ y, m }) => {
          const first = new Date(y, m, 1);
          const lead = (first.getDay() + 6) % 7; // Monday first
          const count = new Date(y, m + 1, 0).getDate();
          const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, i) => i + 1)];
          while (cells.length % 7) cells.push(null);
          return (
            <View key={y + '-' + m} style={{ gap: 8 }}>
              <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{MON[m] + ' ' + y}</Text>
              <View style={{ flexDirection: 'row' }}>
                {HEAD.map((h, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{h}</Text>)}
              </View>
              {Array.from({ length: cells.length / 7 }, (_, r) => (
                <View key={r} style={{ flexDirection: 'row', gap: 4 }}>
                  {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                    if (!d) return <View key={i} style={{ flex: 1, height: 44 }} />;
                    const n = Math.round((new Date(y, m, d).getTime() - startMs) / 86400000);
                    const inPlan = n >= 0 && n < days;
                    const on = inPlan && n === selected;
                    return (
                      <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !inPlan }} accessibilityLabel={d + ' ' + MON[m] + (on ? ', selected' : '')} disabled={!inPlan} onPress={() => { haptic.pick(); onPick(n); onClose(); }} style={{ flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : inPlan ? c.surface2 : 'transparent' }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: on ? c.dark : inPlan ? c.ink : c.muted, opacity: inPlan ? 1 : 0.4 }}>{d}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}
