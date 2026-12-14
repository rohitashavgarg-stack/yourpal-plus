import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { ChevronLeft, ChevronRight, ChevronsRight, Dumbbell, Footprints, PersonStanding, Trophy } from 'lucide-react-native';
import { RoundBtn } from '@/features/member/TrendPage';
import { TODAY, shift, sod, windowOf, type Range } from '@/features/member/memberTrend';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { Segmented } from '@/ui/Segmented';
import { STAGE_OF_PANEL, storyFor } from '@/mock/memberStory';
import { Glow } from '@/features/member/TrendCards';

// The member app's "Lifts and PRs" page, for one member: a range switch, a pill for each lift, the top weight in a big card with its chart (tap a point), then the best and the last PR.
const TINT = '#F2B84B';
const H = 170;
const ICONS: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = { 'Bench press': Dumbbell, Squat: PersonStanding, Deadlift: Dumbbell, 'Leg press': Footprints };
const RANGES = ['Day', 'Week', 'Month', 'Year'];

export default function PrsPage() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const { memberStage } = useStore();
  const story = storyFor(m, STAGE_OF_PANEL[memberStage] ?? null);
  const ins = useSafeAreaInsets();
  const first = m.name.split(' ')[0];
  const lifts = story.lifts;
  const [range, setRange] = useState('Month');
  const [pick, setPick] = useState(0);
  const [tip, setTip] = useState<number | null>(null);
  const [back, setBack] = useState(0); // how many weeks, months or years before now
  const [w, setW] = useState(0);
  const L = lifts[Math.min(pick, Math.max(0, lifts.length - 1))];

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <ScrollView contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, gap: 12 }}>
          <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 20, gap: 4 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>No lifts yet</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{'Records show here once ' + first + ' logs a weighted workout.'}</Text>
            <CardEdge radius={28} />
          </View>
        </ScrollView>
        <PageHeader title="Lifts and PRs" sub={m.name} />
      </View>
    );
  }

  const R = range.toLowerCase() as Range;
  let anchor = sod(TODAY);
  for (let i = 0; i < back; i++) anchor = shift(R, anchor, -1);
  const win = windowOf(R, anchor);
  const step = (n: number) => { setTip(null); setBack((b) => Math.max(0, b - n)); };
  const daily = range === 'Week';
  const weeks = range === 'Year' ? 12 : 8;
  const base = L.pts; // one top weight a week, 8 weeks
  const longer = [...Array.from({ length: 4 }, (_, i) => Math.round((base[0] * (0.82 + i * 0.04)) / 2.5) * 2.5), ...base];
  const oneDay = range === 'Day';
  const k = 1 - back * (oneDay ? 0.005 : range === 'Week' ? 0.03 : range === 'Month' ? 0.1 : 0.2); // an earlier period lifted less
  const r25 = (v: number) => Math.max(10, Math.round((v * k) / 2.5) * 2.5);
  const wk = (range === 'Year' ? longer : base).map(r25);
  const trained = !oneDay || back % 2 === 0; // this lift comes round every other day; the latest session is today
  const rest = oneDay && !trained;
  const daySets = [0.75, 0.85, 0.95, 1].map((f) => r25(L.kg * f));
  const last = oneDay ? (back ? daySets[3] : L.kg) : back ? wk[wk.length - 1] : L.kg;
  const delta = Math.round((last - wk[0]) * 10) / 10;
  const prev = base[base.length - 2] ?? last;
  const week = [{ slot: 0, v: Math.round(((prev + last) / 2) / 2.5) * 2.5 }, { slot: 2, v: last }];
  const slots = oneDay ? 4 : daily ? 7 : wk.length;
  const series = oneDay ? daySets.map((v, i) => ({ v, slot: i, tag: 'Set ' + (i + 1) + ', ' + v + ' kg for ' + Math.max(3, L.reps + 3 - i) })) : daily ? week.map((t) => ({ v: t.v, slot: t.slot, tag: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][t.slot] + ', ' + t.v + ' kg' })) : wk.map((v, i) => ({ v, slot: i, tag: 'Week ' + (i + 1) + ', ' + v + ' kg' }));
  const labels = oneDay ? daySets.map((_, i) => ({ slot: i, text: 'Set ' + (i + 1) })) : daily ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((t, i) => ({ slot: i, text: t })) : wk.map((_, i) => ({ slot: i, text: i === wk.length - 1 ? 'Now' : String(wk.length - 1 - i) + 'w' })).filter((_, i) => i % (wk.length > 8 ? 2 : 1) === 0 || i === wk.length - 1);
  const cw = Math.max(1, w - 24);
  const colW = cw / slots;
  const vs = series.map((x) => x.v);
  const lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const pts: [number, number][] = series.map((x) => [(x.slot + 0.5) * colW, 15 + (1 - (x.v - lo) / span) * 135]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const best = Math.max(...base, last);
  const bestPrev = Math.max(...base.slice(0, -1), 0);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Segmented items={RANGES} value={range} onChange={(v) => { setRange(v); setTip(null); setBack(0); }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RoundBtn label="Earlier" disabled={!win.canPrev} onPress={() => step(-1)}><ChevronLeft size={20} color={c.ink} /></RoundBtn>
          <View style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.ink }}>{win.label}</Text>
            {back ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Back to today" onPress={() => { setTip(null); setBack(0); }} style={{ height: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: c.chipLine }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.ink }}>Today</Text>
                <ChevronsRight size={14} color={c.ink} />
              </Pressable>
            ) : null}
          </View>
          <RoundBtn label="Later" disabled={!back} onPress={() => step(1)}><ChevronRight size={20} color={c.ink} /></RoundBtn>
        </View>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {lifts.map((l, i) => {
            const Ic = ICONS[l.n] ?? Dumbbell;
            const on = i === pick;
            return (
              <Pressable key={l.n} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setPick(i); setTip(null); }} style={{ height: 44, borderRadius: 22, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                <Ic size={16} color={on ? c.dark : c.ink} />
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{l.n}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 8, overflow: 'hidden' }}>
          <Glow color={TINT} />
          <View style={{ position: 'absolute', top: 16, right: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: TINT + '26', alignItems: 'center', justifyContent: 'center' }}><Trophy size={19} color={TINT} /></View>
          {rest ? (
            <View style={{ gap: 4, paddingRight: 48, paddingVertical: 6 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{'No ' + L.n.toLowerCase() + ' this day'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{first + ' did not train this lift on ' + win.label.replace('Yesterday, ', '') + '. Step back a day to see the last session.'}</Text>
            </View>
          ) : (<>
          <Text style={{ fontFamily: font.outfit600, fontSize: 42, lineHeight: 52, letterSpacing: -1, color: c.ink }}>{last}<Text style={{ fontFamily: font.outfit600, fontSize: 17, color: c.muted }}>{' kg'}</Text></Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{oneDay ? (back ? 'Top set that day' : 'Top set today') : daily ? (back ? 'Top weight that week' : 'Top weight this week') : delta === 0 ? 'Top weight, no change in ' + weeks + ' weeks' : 'Top weight, ' + (delta > 0 ? 'up ' : 'down ') + Math.abs(delta) + ' kg in ' + weeks + ' weeks'}</Text>
          <View style={{ paddingTop: 8, paddingHorizontal: 12, gap: 6 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
            <View style={{ minHeight: 26, alignItems: 'flex-end', justifyContent: 'center' }}>
              {tip !== null && series[tip] ? <View style={{ borderRadius: 13, paddingHorizontal: 10, height: 26, justifyContent: 'center', backgroundColor: c.ink }}><Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.bg }}>{series[tip].tag}</Text></View> : null}
            </View>
            <View accessible accessibilityRole="image" accessibilityLabel={L.n + ' top weight, ' + series.map((x) => x.tag).join(', ')} style={{ height: H }}>
              {w > 0 ? (
                <Svg width={cw} height={H} style={{ overflow: 'visible' }}>
                  <Path d={'M10 150H' + (cw - 10) + 'M10 105H' + (cw - 10) + 'M10 60H' + (cw - 10) + 'M10 15H' + (cw - 10)} stroke={c.line} strokeWidth={1} />
                  <Path d={d} fill="none" stroke={TINT} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
                  {pts.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={tip === i ? 7 : 4} fill={tip === i ? c.ink : TINT} />)}
                </Svg>
              ) : null}
              <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: cw }}>
                {series.map((x, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={x.tag} onPress={() => setTip(i)} style={{ position: 'absolute', left: x.slot * colW, width: colW, height: '100%' }} />)}
              </View>
            </View>
            {w > 0 ? (
              <View style={{ height: 18, width: cw }}>
                {labels.map((l) => <Text key={l.slot} numberOfLines={1} style={{ position: 'absolute', left: (l.slot + 0.5) * colW - 22, width: 44, textAlign: 'center', fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{l.text}</Text>)}
              </View>
            ) : null}
            <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted, paddingHorizontal: 6 }}>{oneDay ? 'Working sets, warm-ups excluded, tap a point' : daily ? (back ? win.label : 'This week') + ', warm-ups excluded, tap a point' : (back ? weeks + ' weeks up to ' + win.label : 'Last ' + weeks + ' weeks') + ', warm-ups excluded, tap a point'}</Text>
          </View>
          </>)}
          <CardEdge radius={28} />
        </View>

        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingVertical: 4, paddingHorizontal: 16, overflow: 'hidden' }}>
          {[{ l: 'Best, ' + best + ' kg for ' + L.reps, v: L.day + ' Nov' }, { l: 'Last PR', v: '+' + Math.max(2.5, best - bestPrev) + ' kg' }].map((r, i) => (
            <View key={r.l} style={{ minHeight: 60, paddingVertical: 10, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, lineHeight: 23, color: c.ink }}>{r.l}</Text>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.v}</Text>
            </View>
          ))}
          <CardEdge radius={28} />
        </View>
      </ScrollView>
      <PageHeader title="Lifts and PRs" sub={m.name} />
    </View>
  );
}
