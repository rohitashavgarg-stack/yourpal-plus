import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGrad, Path, Stop, Text as SvgText } from 'react-native-svg';
import { Calendar, Droplet, Dumbbell, MapPin, Scale, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { Card } from '@/ui/primitives';
import { Segmented } from '@/ui/Segmented';
import { PageHeader } from '@/ui/Shell';
import { SoftGlow } from '@/ui/Glass';

import { TrendPage } from '@/features/member/TrendPage';
import { METRIC_KEYS } from '@/features/member/memberTrend';
// One trend of one member, opened from the Progress list on the member page. Same idea as the member app's metric page:
// a period switch, a big number with a chart, then the numbers behind it. (The trainer only reads it, there is nothing to log here.)
type Def = { title: string; unit: string; base: (kg: number) => number; dec: number; tint: string; Icon: React.ComponentType<{ size?: number; color?: string }>; source: string; extra: { l: string; v: string }[]; spread: number };
const DEFS: Record<string, Def> = {
  weight: { title: 'Weight', unit: 'kg', base: (kg) => kg, dec: 1, tint: '#5AA8F5', Icon: Scale, source: 'Member logged and assessments', extra: [{ l: 'Started', v: '74.5 kg, 2 Sep' }], spread: 1.6 },
  consistency: { title: 'Consistency', unit: 'workouts', base: () => 3, dec: 0, tint: '#3CCB9A', Icon: Calendar, source: 'From the plan', extra: [{ l: 'Planned a week', v: '4 workouts' }], spread: 1.5 },
  diet: { title: 'Diet', unit: 'kcal', base: () => 1766, dec: 0, tint: '#FFB072', Icon: Utensils, source: 'Member meal logs', extra: [{ l: 'Daily target', v: '1,800 kcal' }, { l: 'Set by', v: 'Coach Vikram' }], spread: 160 },
  lifts: { title: 'Lifts and PRs', unit: 'kg', base: () => 130, dec: 0, tint: '#8C7DFF', Icon: Dumbbell, source: 'Logged workouts', extra: [{ l: 'Lift', v: 'Leg press' }, { l: 'Latest PR', v: '24 Sep' }], spread: 14 },
  water: { title: 'Water', unit: 'L', base: () => 2.3, dec: 1, tint: '#5AA8F5', Icon: Droplet, source: 'Member logged', extra: [{ l: 'Daily target', v: '3 L' }], spread: 0.6 },
  attendance: { title: 'Attendance', unit: 'visits', base: () => 4, dec: 0, tint: '#3CCB9A', Icon: MapPin, source: 'Check-ins', extra: [{ l: 'This month', v: '18 visits' }, { l: 'Last visit', v: 'Tue 24' }], spread: 2 },
};

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Day, as in the member app: today's reading, with the 7 days that lead up to it (today is Tue 24 in the sample)
const LAST7 = ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'];

// a steady made-up series (sample data): the same member and the same metric always draw the same line
function series(seedText: string, base: number, spread: number, n: number, dec: number, trend: number) {
  let h = 0;
  for (const ch of seedText) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    h = (h * 1664525 + 1013904223) >>> 0;
    const noise = ((h % 1000) / 1000 - 0.5) * spread;
    const drift = (i - (n - 1)) * (trend / Math.max(1, n - 1));
    const v = base + drift * spread + noise * 0.6;
    out.push(Math.max(0, Math.round(v * 10 ** dec) / 10 ** dec));
  }
  out[n - 1] = base;
  return out;
}

function Chart({ values, labels, tint, dec, unit }: { values: number[]; labels: string[]; tint: string; dec: number; unit: string }) {
  const W = 340, H = 190, L = 40, R = 12, T = 14, B = 30;
  const lo = Math.min(...values), hi = Math.max(...values);
  const pad = (hi - lo || 1) * 0.25;
  const a = lo - pad, b = hi + pad;
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, values.length - 1);
  const y = (v: number) => T + ((b - v) / (b - a)) * (H - T - B);
  const line = values.map((v, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(v)).join(' ');
  const area = line + ' L' + x(values.length - 1) + ' ' + (H - B) + ' L' + x(0) + ' ' + (H - B) + ' Z';
  const iHi = values.indexOf(hi), iLo = values.indexOf(lo);
  const step = Math.ceil(values.length / 6);
  const fmt = (v: number) => (dec ? v.toFixed(dec) : String(Math.round(v)));
  return (
    <Svg width="100%" height={H} viewBox={'0 0 ' + W + ' ' + H}>
      <Defs>
        <SvgGrad id="tarea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={tint} stopOpacity="0.32" />
          <Stop offset="1" stopColor={tint} stopOpacity="0" />
        </SvgGrad>
      </Defs>
      {[a + (b - a) * 0.85, (a + b) / 2, a + (b - a) * 0.15].map((t, i) => (
        <React.Fragment key={i}>
          <Line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#FFFFFF" strokeOpacity={0.07} strokeWidth={1} />
          <SvgText x={0} y={y(t) + 4} fontSize={10.5} fill={c.muted}>{fmt(t)}</SvgText>
        </React.Fragment>
      ))}
      <Path d={area} fill="url(#tarea)" />
      <Path d={line} fill="none" stroke={tint} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {values.length <= 12 ? values.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={3.5} fill={c.bg} stroke={tint} strokeWidth={2} />) : null}
      <Circle cx={x(iHi)} cy={y(hi)} r={5} fill={tint} stroke="#fff" strokeWidth={1.5} />
      <Circle cx={x(iLo)} cy={y(lo)} r={5} fill={c.muted} stroke="#fff" strokeWidth={1.5} />
      {labels.map((t, i) => (i % step === 0 || i === labels.length - 1 ? <SvgText key={i} x={x(i)} y={H - 8} fontSize={10.5} fill={c.muted} textAnchor="middle">{t}</SvgText> : null))}
      <SvgText x={W - R} y={11} fontSize={10.5} fill={c.muted} textAnchor="end">{unit}</SvgText>
    </Svg>
  );
}

function TrendDetail() {
  const { k, m: mid } = useLocalSearchParams<{ k: string; m?: string }>();
  const def = DEFS[(k as string) ?? 'weight'] ?? DEFS.weight;
  const member = memberById((mid as string) ?? 'aarav');
  const ins = useSafeAreaInsets();
  const [range, setRange] = useState('Week');
  const d = useMemo(() => {
    const base = def.base(member.weightKg);
    const n = range === 'Day' || range === 'Week' ? 7 : range === 'Month' ? 30 : 12;
    const trendDir = k === 'weight' ? -1 : 0.4;
    const values = series(member.id + k + range, base, def.spread, n, def.dec, trendDir);
    const labels = range === 'Day' ? LAST7 : range === 'Week' ? WEEK : range === 'Month' ? Array.from({ length: n }, (_, i) => String(i + 1)) : MONTHS;
    const hi = Math.max(...values), lo = Math.min(...values);
    const avg = values.reduce((p, q) => p + q, 0) / values.length;
    const prev = series(member.id + k + range + 'prev', base, def.spread, n, def.dec, trendDir);
    const prevAvg = prev.reduce((p, q) => p + q, 0) / prev.length;
    return { values, labels, hi, lo, avg, change: range === 'Day' ? values[n - 1] - values[n - 2] : avg - prevAvg, iHi: values.indexOf(hi), iLo: values.indexOf(lo), n };
  }, [def, member, k, range]);

  const fmt = (v: number) => (def.dec ? v.toFixed(def.dec) : Math.round(v).toLocaleString('en-IN'));
  const when = (i: number) => (range === 'Day' ? LAST7[i] : range === 'Week' ? WEEK[i] : range === 'Month' ? (i + 1) + ' Nov' : MONTHS[i]);
  const delta = Math.round(d.change * 10 ** def.dec) / 10 ** def.dec;
  const rows = [
    { l: 'Average', v: fmt(d.avg) + ' ' + def.unit, sub: range === 'Day' ? 'Last 7 days' : range === 'Week' ? 'This week' : range === 'Month' ? 'This month' : 'This year' },
    { l: def.title === 'Weight' ? 'Heaviest' : 'Highest', v: fmt(d.hi) + ' ' + def.unit, sub: when(d.iHi) },
    { l: def.title === 'Weight' ? 'Lightest' : 'Lowest', v: fmt(d.lo) + ' ' + def.unit, sub: when(d.iLo) },
    { l: 'Change vs ' + (range === 'Day' ? 'yesterday' : 'last ' + range.toLowerCase()), v: (delta > 0 ? 'Up ' : delta < 0 ? 'Down ' : 'No change ') + (delta === 0 ? '' : fmt(Math.abs(delta)) + ' ' + def.unit), sub: undefined },
    ...def.extra.map((e) => ({ ...e, sub: undefined as string | undefined })),
    { l: 'Source', v: def.source, sub: undefined as string | undefined },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Segmented items={['Day', 'Week', 'Month', 'Year']} value={range} onChange={setRange} />
        <Card pad={16}>
          <View pointerEvents="none" style={{ position: 'absolute', right: -60, top: -60 }}>
            <SoftGlow color={def.tint} size={260} opacity={0.3} />
          </View>
          <View style={{ gap: 4 }}>
            <View style={{ position: 'absolute', right: 0, top: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: def.tint + '26', alignItems: 'center', justifyContent: 'center' }}>
              <def.Icon size={18} color={def.tint} />
            </View>
            <Text style={{ fontFamily: font.geist400, fontSize: 42, lineHeight: 52, letterSpacing: -1, color: c.ink }}>
              {fmt(range === 'Day' ? d.values[d.n - 1] : d.avg)}
              <Text style={{ fontFamily: font.geist500, fontSize: 17, color: c.muted }}> {def.unit}</Text>
            </Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>
              {(range === 'Day' ? 'Today, ' : 'Average, ') + (delta === 0 ? 'about the same' : (delta < 0 ? 'down ' : 'up ') + fmt(Math.abs(delta)) + ' ' + def.unit) + ' vs ' + (range === 'Day' ? 'yesterday' : 'last ' + range.toLowerCase())}
            </Text>
            <View style={{ marginTop: 8 }}>
              <Chart values={d.values} labels={d.labels} tint={def.tint} dec={def.dec} unit={def.unit} />
            </View>
          </View>
        </Card>
        <Card pad={0}>
          {rows.map((r, i) => (
            <View key={r.l} style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 15, lineHeight: 21, color: c.muted }}>{r.l}</Text>
              <View style={{ alignItems: 'flex-end', flexShrink: 1 }}>
                <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink, textAlign: 'right' }}>{r.v}</Text>
                {r.sub ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{r.sub}</Text> : null}
              </View>
            </View>
          ))}
        </Card>
        <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted, textAlign: 'center', paddingHorizontal: 12 }}>
          This is {member.name}’s own data. You can read it here; {member.name.split(' ')[0]} logs it in their app.
        </Text>
      </ScrollView>
      <PageHeader title={def.title} sub={member.name} />
    </View>
  );
}

// The seven metrics the member app has get its own page with this member's numbers; the older two (lifts, attendance) keep the page above.
export default function TrendRoute() {
  const { k, m } = useLocalSearchParams<{ k: string; m?: string }>();
  const key = METRIC_KEYS[(k as string) ?? ''];
  if (key) return <TrendPage k={key} mid={(m as string) ?? 'aarav'} />;
  return <TrendDetail />;
}
