import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import { KCAL_TARGET, onKcalTarget } from '@/mock/memberStory';
import { dayLogFor } from '@/components/DailyLog';

const AMBER = '#E8A33D';
const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');

// Calories for the last 7 days: one bar a day, the 1,800 target as a dashed line, on-target days green and the rest grey (never red).
export function CaloriesWeek({ m }: { m: { id: string; plan?: string | null } }) {
  const logs = Array.from({ length: 7 }, (_, i) => dayLogFor(m, 7 - i)); // the last 7 full days, oldest first, from the same day logs as the rows below
  const vals = logs.map((l) => l.kcal);
  const days = logs.map((l) => l.label.slice(0, 1));
  const onT = vals.filter(onKcalTarget).length;
  const max = Math.max(2400, ...vals);
  const H = 120;
  const [tip, setTip] = useState<number | null>(null);
  const ty = H - (KCAL_TARGET / max) * H;
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 12, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexShrink: 1 }}>
          <Text style={{ fontFamily: font.outfit600, fontSize: 28, lineHeight: 37, letterSpacing: -0.5, color: c.ink }}>{onT}<Text style={{ fontFamily: font.outfit600, fontSize: 16, letterSpacing: 0, color: c.muted }}>{' of 7 days on target'}</Text></Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Average ' + fmt(vals.reduce((a, b) => a + b, 0) / vals.length) + ' kcal a day'}</Text>
        </View>
        {tip !== null ? <View style={{ borderRadius: 13, height: 26, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: c.ink }}><Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.bg }}>{fmt(vals[tip]) + ' kcal'}</Text></View> : null}
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={'Calories, last 7 days: ' + vals.map((v, i) => days[i] + ' ' + fmt(v)).join(', ') + '. Target ' + fmt(KCAL_TARGET)} style={{ height: H }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: ty, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: c.muted }} />
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          {vals.map((v, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={days[i] + ', ' + fmt(v) + ' kcal'} onPress={() => setTip(i)} style={{ flex: 1, height: '100%', justifyContent: 'flex-end' }}>
              <View style={{ height: Math.max(4, (v / max) * H), borderRadius: 6, backgroundColor: onKcalTarget(v) ? c.good : c.surface3, opacity: tip === null || tip === i ? 1 : 0.5 }} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {days.map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{d}</Text>)}
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{'The dashed line is ' + fmt(KCAL_TARGET) + ' kcal. On target is within 10%.'}</Text>
      <CardEdge radius={24} />
    </View>
  );
}

// The days before today, newest first: the workout and the meals each day, marked Logged, Partly or Not logged. A row opens that day.
export function RecentDays({ m, count = 5, onOpen }: { m: { id: string; plan?: string | null }; count?: number; onOpen: (back: number) => void }) {
  const logs = Array.from({ length: count }, (_, i) => dayLogFor(m, i + 1));
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, overflow: 'hidden' }}>
      {logs.map((l, i) => {
        const w = l.workout;
        const done = w.exercises.filter((e) => e.sets.length > 0).length;
        const tag = w.state === 'done' ? { t: 'Logged', fg: c.good, bg: c.goodFill } : w.state === 'part' ? { t: 'Partly', fg: AMBER, bg: 'rgba(232,163,61,0.16)' } : w.state === 'missed' ? { t: 'Not logged', fg: AMBER, bg: 'rgba(232,163,61,0.16)' } : { t: 'Rest day', fg: c.muted, bg: c.surface2 };
        const line = w.state === 'done' ? w.title + ', ' + w.minutes + ' min' : w.state === 'part' ? w.title + ', ' + done + ' of ' + w.exercises.length + ' exercises' : w.state === 'missed' ? w.title + ' was planned' : 'No workout planned';
        const title = l.label + ' ' + l.day + ' ' + l.mon;
        return (
          <Pressable key={l.back} accessibilityRole="button" accessibilityLabel={title + ', ' + tag.t + ', ' + line + ', ' + l.mealsDone + ' of 4 meals. Open'} onPress={() => onOpen(l.back)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, minHeight: 72, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i === logs.length - 1 ? 0 : 1, borderBottomColor: c.line })}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.ink }}>{title}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{line}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{l.mealsDone + ' of 4 meals, ' + fmt(l.kcal) + ' kcal'}</Text>
            </View>
            <View style={{ height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: tag.bg }}><Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: tag.fg }}>{tag.t}</Text></View>
            <ChevronRight size={16} color={c.muted} />
          </Pressable>
        );
      })}
      <CardEdge radius={24} />
    </View>
  );
}
