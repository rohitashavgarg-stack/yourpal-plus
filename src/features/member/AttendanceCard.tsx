import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Member } from '@/mock/data';
import { visitsBetween, visitTimes } from '@/mock/attendance';
import { TODAY, fmtDay } from './memberTrend';
import { CardEdge } from '@/ui/Glass';

// The last four visits, each with the time in and out. "All visits" opens every visit, by day, week, month and year.
export function AttendanceCard({ m }: { m: Member }) {
  const last = visitsBetween(m, new Date(2026, 0, 1), TODAY).slice(0, 4);
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden' }}>
      {last.map((d, i) => {
        const t = visitTimes(m, d);
        const today = d.getTime() === new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()).getTime();
        return (
          <View key={i} accessible accessibilityLabel={fmtDay(d) + ', in ' + t.inAt + (t.outAt ? ', out ' + t.outAt : ', in the gym')} style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line }}>
            <View>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{today ? 'Today' : fmtDay(d)}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{t.outAt ? 'In ' + t.inAt + ', out ' + t.outAt : 'In ' + t.inAt + ', in the gym now'}</Text>
            </View>
          </View>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel="All visits" onPress={() => router.push(('/attendance/' + m.id) as never)} style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.line, opacity: pressed ? 0.7 : 1 })}>
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.accent }}>All visits</Text>
        <ChevronRight size={18} color={c.muted} />
      </Pressable>
      <CardEdge radius={24} />
    </View>
  );
}
