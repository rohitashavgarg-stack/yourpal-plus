import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CalendarCheck, ChevronLeft, ChevronRight, ChevronsRight, Footprints, GlassWater, Heart, Moon, Scale, TrendingDown, TrendingUp, UtensilsCrossed } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { storyFor, KCAL_TARGET, onKcalTarget } from '@/mock/memberStory';
import { Segmented } from '@/ui/Segmented';
import { PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { METRIC_TITLES, RANGES, TODAY, ctxFor, fmtDay, shift, sod, START, trend, type MetricKey, type Range } from './memberTrend';

// One trend of one member, as the member app shows it (its Progress metric page), with the member's own numbers: a period switch, a date row,
// the big number with its change, the chart (tap a bar or point to read that day), then the numbers behind it. The trainer only reads it.
const LOOK: Record<MetricKey, { Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; tint: string }> = {
  weight: { Icon: Scale, tint: '#6FA0FF' }, cons: { Icon: CalendarCheck, tint: '#A5D75C' }, diet: { Icon: UtensilsCrossed, tint: '#5ED9AE' },
  steps: { Icon: Footprints, tint: '#8A9BFF' }, water: { Icon: GlassWater, tint: '#8CC4FF' }, hr: { Icon: Heart, tint: '#FF8A96' }, sleep: { Icon: Moon, tint: '#B3A8FF' },
};
const TIP_UNIT: Record<MetricKey, string> = { weight: ' kg', steps: ' steps', water: ' L', hr: ' bpm', sleep: '', diet: ' kcal', cons: ' workouts' };
const PAGE = 16; // the one side margin; cards sit 12 apart, a card pads 20 inside

function Glow({ color }: { color: string }) {
  const id = 'pg' + color.replace('#', '');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -160, right: -128, width: 320, height: 320 }}>
      <Svg width={320} height={320}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            {([[0, 0.26], [0.15, 0.22], [0.3, 0.15], [0.45, 0.09], [0.6, 0.045], [0.75, 0.016], [1, 0]] as [number, number][]).map(([o, a]) => <Stop key={o} offset={o} stopColor={color} stopOpacity={a * 0.85} />)}
          </RadialGradient>
        </Defs>
        <Rect width={320} height={320} fill={'url(#' + id + ')'} />
      </Svg>
    </View>
  );
}

export function RoundBtn({ label, disabled, onPress, children }: { label: string; disabled: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : pressed ? 0.8 : 1 })}>
      {children}
    </Pressable>
  );
}

// Bars: every column is the same width and the bar inside it is centred, so a week and a month both sit on an even grid. The dashed line is the target.
function Chart({ t, k, tint, sel, onSel }: { t: ReturnType<typeof trend>; k: MetricKey; tint: string; sel: number | null; onSel: (i: number | null) => void }) {
  const [w, setW] = useState(0);
  const H = 164;
  const n = t.buckets.length;
  const nums = t.vals.filter((v): v is number => v != null);
  const max = Math.max(t.goal ?? 0, ...nums, 1);
  const min = Math.min(...nums);
  const colW = w / Math.max(1, n);
  const barW = Math.max(3, Math.min(22, colW * 0.6));
  const pick = (i: number, v: number | null) => { if (v != null) onSel(sel === i ? null : i); };
  const hit = (i: number, v: number | null) => (
    <Pressable key={i} accessibilityRole="button" accessibilityLabel={v == null ? t.buckets[i].sub + ', no data' : t.buckets[i].sub + ', ' + t.fmt(v) + TIP_UNIT[k]} onPress={() => pick(i, v)} style={{ width: colW, height: H }} />
  );
  let body: React.ReactNode = null;
  if (w > 0 && t.hasData) {
    if (t.kind === 'bars') {
      body = (
        <View style={{ height: H, flexDirection: 'row', alignItems: 'flex-end' }}>
          {t.goal != null ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: (t.goal / max) * (H - 6), borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine }} /> : null}
          {t.vals.map((v, i) => (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={v == null ? t.buckets[i].sub + ', no data' : t.buckets[i].sub + ', ' + t.fmt(v) + TIP_UNIT[k]} onPress={() => pick(i, v)} style={{ width: colW, height: H, alignItems: 'center', justifyContent: 'flex-end' }}>
              {v == null
                ? <View style={{ width: barW, height: 3, borderRadius: 2, backgroundColor: c.surface2 }} />
                : <View style={{ width: barW, height: Math.max(4, (v / max) * (H - 6)), borderRadius: Math.min(6, barW / 2), backgroundColor: k === 'diet' ? (onKcalTarget(v) ? c.good : c.muted) : t.goal != null && v >= t.goal ? c.good : tint, opacity: sel != null && sel !== i ? 0.4 : 1 }} />}
            </Pressable>
          ))}
        </View>
      );
    } else {
      const span = max === min ? 1 : max - min;
      const pts = t.vals.map((v, i) => (v == null ? null : ([colW * i + colW / 2, 12 + ((max - v) / span) * (H - 28)] as const)));
      let d = '';
      pts.forEach((p, i) => { if (p) d += (pts[i - 1] ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' '; });
      const last = [...pts].reverse().find(Boolean);
      body = (
        <View style={{ height: H }}>
          <Svg width={w} height={H}>
            {[0.15, 0.5, 0.85].map((f) => <Line key={f} x1={0} x2={w} y1={f * H} y2={f * H} stroke={c.line} strokeWidth={1} />)}
            <Path d={d} fill="none" stroke={tint} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            {n <= 12 ? pts.map((p, i) => (p ? <Circle key={i} cx={p[0]} cy={p[1]} r={sel === i ? 6 : 3.5} fill={sel === i ? tint : c.card} stroke={tint} strokeWidth={2} /> : null)) : null}
            {n > 12 && last ? <Circle cx={last[0]} cy={last[1]} r={5} fill={c.card} stroke={tint} strokeWidth={2.5} /> : null}
            {sel != null && pts[sel] && n > 12 ? <Circle cx={pts[sel]![0]} cy={pts[sel]![1]} r={6} fill={tint} /> : null}
          </Svg>
          <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: H, flexDirection: 'row' }}>{t.vals.map((v, i) => hit(i, v))}</View>
        </View>
      );
    }
  }
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: 6 }}>
      {!t.hasData ? <View style={{ height: H, alignItems: 'center', justifyContent: 'center' }}><Text style={{ textAlign: 'center', fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{t.empty}</Text></View> : body}
      {w > 0 && t.hasData ? (
        <View style={{ height: 20, flexDirection: 'row' }}>
          {t.buckets.map((b, i) => (
            <View key={i} style={{ width: colW, height: 20 }}>
              {b.label ? <Text numberOfLines={1} style={{ position: 'absolute', top: 0, left: colW / 2 - 16, width: 32, textAlign: 'center', fontFamily: font.geist500, fontSize: 11, lineHeight: 15, color: sel === i ? c.ink : c.muted }}>{b.label}</Text> : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function TrendPage({ k, mid }: { k: MetricKey; mid: string }) {
  const ins = useSafeAreaInsets();
  const member = memberById(mid);
  const story = storyFor(member, null);
  const ctx = ctxFor(member, story);
  const [range, setRange] = useState<Range>('week');
  const [anchor, setAnchor] = useState(sod(TODAY));
  const [sel, setSel] = useState<number | null>(null);
  const look = LOOK[k];
  const first = member.name.split(' ')[0];
  const t = trend(k, range, anchor, ctx);
  const go = (n: number) => { setSel(null); setAnchor(shift(range, anchor, n)); };
  const lowerBetter = k === 'weight' || k === 'hr';
  const tone = (up: boolean) => (k === 'diet' ? c.ink : up !== lowerBetter ? c.good : c.amber);

  const picked = sel != null && t.vals[sel] != null ? (t.vals[sel] as number) : null;
  const nums = t.vals.filter((v): v is number => v != null);
  const mean = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  const gap = picked != null ? picked - mean : 0;
  const bigShown = picked != null ? t.fmt(picked) : t.big;
  const unitShown = picked != null ? t.unit.replace(' a day', '').replace(' a night', '') : t.unit;

  const change = (up: boolean, value: string, caption: string) => {
    const Ic = up ? TrendingUp : TrendingDown;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ic size={18} color={tone(up)} strokeWidth={2} />
        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: tone(up) }}>{value}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{caption}</Text>
      </View>
    );
  };

  const extra: { l: string; v: string; sub?: string }[] =
    k === 'steps' ? [{ l: 'Daily goal', v: '8,000' }]
    : k === 'water' ? [{ l: 'Daily target', v: '3 L' }]
    : k === 'diet' ? [{ l: 'Daily target', v: KCAL_TARGET.toLocaleString('en-IN') + ' kcal', sub: 'Set by Coach Vikram' }]
    : k === 'weight' ? [{ l: 'Started', v: story.weight.start.toFixed(1) + ' kg', sub: fmtDay(START) }, { l: 'Aim', v: story.weight.aim.toFixed(1) + ' kg' }]
    : [];
  const rows = [...t.stats, ...extra];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: PAGE, paddingBottom: 60, gap: 12 }}>
        <Segmented items={RANGES.map((r) => r.label)} value={RANGES.find((r) => r.value === range)!.label} onChange={(l) => { setRange(RANGES.find((r) => r.label === l)!.value); setSel(null); }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <RoundBtn label="Earlier" disabled={!t.win.canPrev} onPress={() => go(-1)}><ChevronLeft size={20} color={c.ink} /></RoundBtn>
          <View style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.ink }}>{t.win.label}</Text>
            {!t.win.current ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Back to today" onPress={() => { setSel(null); setAnchor(sod(TODAY)); }} style={{ height: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: c.chipLine }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.ink }}>Today</Text>
                <ChevronsRight size={14} color={c.ink} />
              </Pressable>
            ) : null}
          </View>
          <RoundBtn label="Later" disabled={!t.win.canNext} onPress={() => go(1)}><ChevronRight size={20} color={c.ink} /></RoundBtn>
        </View>

        <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 8, overflow: 'hidden' }}>
          <Glow color={look.tint} />
          <View style={{ gap: 8 }}>
            <View style={{ position: 'absolute', right: 0, top: 0, width: 36, height: 36, borderRadius: 18, backgroundColor: look.tint + '26', alignItems: 'center', justifyContent: 'center' }}>
              <look.Icon size={19} color={look.tint} strokeWidth={2} />
            </View>
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: font.outfit600, fontSize: 42, lineHeight: 52, letterSpacing: -1, color: c.ink }}>
              {bigShown}
              {unitShown && t.hasData ? <Text style={{ fontFamily: font.outfit600, fontSize: 17, letterSpacing: 0, color: c.muted }}>{unitShown}</Text> : null}
            </Text>
            {t.hasData ? (
              picked != null && sel != null ? (
                <View style={{ gap: 12 }}>
                  <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{t.buckets[sel].sub}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.big}</Text>
                      <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{t.label || 'Average'}</Text>
                    </View>
                    <View style={{ width: 1, height: 14, backgroundColor: c.chipLine }} />
                    {Math.abs(gap) < 1e-9
                      ? <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>Same as the average</Text>
                      : change(gap > 0, t.fmt(Math.abs(gap)), 'vs the average')}
                  </View>
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  {t.label ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{t.label}</Text> : null}
                  {t.change ? change(t.change.up, t.change.value, t.change.caption) : t.same ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{t.same}</Text> : null}
                </View>
              )
            ) : null}
          </View>
          <Chart t={t} k={k} tint={look.tint} sel={sel} onSel={setSel} />
          <CardEdge radius={28} />
        </View>

        {rows.length ? (
          <View style={{ borderRadius: 28, backgroundColor: c.card, paddingVertical: 4, paddingHorizontal: 16, overflow: 'hidden' }}>
            {rows.map((r, i) => (
              <View key={r.l} style={{ minHeight: 60, paddingVertical: 10, paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 23, color: c.ink }}>{r.l}</Text>
                  {r.sub ? <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{r.sub}</Text> : null}
                </View>
                <Text numberOfLines={2} style={{ flexShrink: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted, textAlign: 'right' }}>{r.v}</Text>
              </View>
            ))}
            <CardEdge radius={28} />
          </View>
        ) : null}
        <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted, textAlign: 'center', paddingHorizontal: 12 }}>
          {'This is ' + first + '’s own data. You can read it here; ' + first + ' logs it in their app.'}
        </Text>
      </ScrollView>
      <PageHeader title={METRIC_TITLES[k]} sub={member.name} />
    </View>
  );
}
