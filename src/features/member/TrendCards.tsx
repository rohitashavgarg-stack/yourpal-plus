import React from 'react';
import { healthFlag } from '@/state/healthFlag';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { router } from 'expo-router';
import { CalendarCheck, ChevronRight, Flame, Footprints, GlassWater, Dumbbell, Heart, Moon, Ruler, Scale, UtensilsCrossed } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import { musclesFor } from './muscles';
import { TODAY, ctxFor, sod, trend, type MetricKey } from './memberTrend';

// The member app's progress cards, for one member. Why they look like this: a card and its inside page read the same trend (this week, one reading a day), so the card is
// the page in small. The chart has one column per day across a fixed box; a day with nothing logged is a short dash, not a gap, so you can see the days that are missing.
// The headline is the number with what it measures beside it ("72.4 kg  Average"), and the change sits under it.
export type TrendKey = MetricKey;
export const MAIN_TRENDS: TrendKey[] = ['weight', 'diet', 'cons'];
export const OTHER_TRENDS: TrendKey[] = ['steps', 'water', 'sleep', 'hr'];
// The extra trends in the order that fits the member's goal: fat loss leads with movement and water, muscle with sleep and water, anything else with steps and heart rate.
const FROM_HEALTH: TrendKey[] = ['steps', 'sleep', 'hr'];
export function otherTrendsFor(m: Member): TrendKey[] {
  const all = otherTrendsAll(m);
  return healthFlag.show ? all : all.filter((k) => !FROM_HEALTH.includes(k));
}
function otherTrendsAll(m: Member): TrendKey[] {
  // the member app's ORDER for each goal type, without the three that always lead (weight, diet, consistency) and measurements, which follows consistency
  if (/Lose|fat/i.test(m.goal)) return ['steps', 'hr', 'sleep', 'water'];
  if (/Gain|Build|muscle/i.test(m.goal)) return ['sleep', 'hr', 'steps', 'water'];
  if (/Strength|Strong/i.test(m.goal)) return ['hr', 'sleep', 'steps', 'water'];
  if (/Flex|Agil/i.test(m.goal)) return ['sleep', 'hr', 'steps', 'water'];
  return ['steps', 'sleep', 'hr', 'water'];
}
const ROUTE: Partial<Record<TrendKey, string>> = { weight: 'weight', diet: 'diet', cons: 'consistency', steps: 'steps', water: 'water', sleep: 'sleep', hr: 'hr' };

const LOOK: Record<TrendKey, { title: string; Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; tint: string }> = {
  weight: { title: 'Weight', Icon: Scale, tint: '#6FA0FF' },
  cons: { title: 'Consistency', Icon: CalendarCheck, tint: '#A5D75C' },
  diet: { title: 'Diet', Icon: UtensilsCrossed, tint: '#5ED9AE' },
  steps: { title: 'Steps', Icon: Footprints, tint: '#8A9BFF' },
  water: { title: 'Water', Icon: GlassWater, tint: '#8CC4FF' },
  hr: { title: 'Resting heart rate', Icon: Heart, tint: '#FF8A96' },
  sleep: { title: 'Sleep', Icon: Moon, tint: '#B3A8FF' },
};

export function Glow({ color }: { color: string }) {
  const id = 'tg' + color.replace('#', '');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -140, right: -112, width: 280, height: 280 }}>
      <Svg width={280} height={280}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            {([[0, 0.26], [0.15, 0.22], [0.3, 0.15], [0.45, 0.09], [0.6, 0.045], [0.75, 0.016], [0.9, 0.004], [1, 0]] as [number, number][]).map(([o, a]) => <Stop key={o} offset={o} stopColor={color} stopOpacity={a * 0.85} />)}
          </RadialGradient>
        </Defs>
        <Rect width={280} height={280} fill={'url(#' + id + ')'} />
      </Svg>
    </View>
  );
}

// A line with a dot on every reading (up to 12) and a larger one on the latest.
function Spark({ vals, color, w = 112, h = 44 }: { vals: number[]; color: string; w?: number; h?: number }) {
  const v = vals.length > 1 ? vals : [vals[0] ?? 0, vals[0] ?? 0];
  let mn = Math.min(...v), mx = Math.max(...v);
  if (mx === mn) { mx += 1; mn -= 1; }
  const pts = v.map((q, i) => [4 + (i * (w - 8)) / Math.max(1, v.length - 1), 4 + ((mx - q) / (mx - mn)) * (h - 8)] as [number, number]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const last = pts[pts.length - 1];
  return (
    <Svg width={w} height={h} viewBox={'0 0 ' + w + ' ' + h} style={{ overflow: 'visible' }}>
      <Path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {pts.length <= 12 ? pts.map((p, i) => <Circle key={i} cx={p[0]} cy={p[1]} r={2.5} fill={color} />) : null}
      <Circle cx={last[0]} cy={last[1]} r={4} fill={color} />
    </Svg>
  );
}

// One column for each day, the box a fixed 112 wide: the bar is 62% of its column (never over 10) and a day without a value is a 2 px dash.
function MiniBars({ vals, color, w = 112, h = 44 }: { vals: (number | null)[]; color: string; w?: number; h?: number }) {
  const nums = vals.filter((v): v is number => v != null);
  const max = Math.max(...nums, 1);
  const cw = w / Math.max(1, vals.length);
  const bw = Math.max(2, Math.min(10, cw * 0.62));
  return (
    <View style={{ width: w, height: h, flexDirection: 'row', alignItems: 'flex-end' }}>
      {vals.map((v, i) => (
        <View key={i} style={{ width: cw, alignItems: 'center', justifyContent: 'flex-end', height: h }}>
          <View style={{ width: bw, height: v == null ? 2 : Math.max(3, (v / max) * (h - 2)), borderRadius: Math.min(3, bw / 2), backgroundColor: v == null ? c.surface2 : color }} />
        </View>
      ))}
    </View>
  );
}

// A card in the member app's style for the inside pages: a soft glow in the card's colour, a round icon and a quiet title, then whatever the page puts in it.
export function InfoCard({ tint, Icon, title, right, children }: { tint: string; Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; title: string; right?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 12, overflow: 'hidden' }}>
      <Glow color={tint} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}><Icon size={17} color={tint} strokeWidth={2} /></View>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{title}</Text>
        </View>
        {right}
      </View>
      {children}
      <CardEdge radius={28} />
    </View>
  );
}

export function TrendCard({ k, m, story }: { k: TrendKey; m: Member; story: Story }) {
  const look = LOOK[k];
  const { Icon, tint } = look;
  const t = trend(k, 'week', sod(TODAY), ctxFor(m, story));
  const nums = t.vals.filter((v): v is number => v != null);
  const route = ROUTE[k];
  const go = route ? () => router.push(('/trend/' + route + '?m=' + m.id) as never) : undefined;

  // the headline, as the member app words it: the number and what it measures, then the change underneath
  const changeText = t.change ? (t.change.up ? '↑' : '↓') + t.change.value + ' ' + t.change.caption : t.same ?? '';
  const lastW = nums.length ? nums[nums.length - 1] : 0;
  let big = k === 'weight' ? lastW.toFixed(1) : t.big, unit = t.unit.replace(' a day', '').replace(' a night', ''), first = k === 'weight' ? 'Latest' : t.label, detail = changeText;
  if (k === 'cons') { big = story.streak.weekDone + ' of ' + story.planned; unit = ' this week'; first = ''; detail = story.streak.weekDone >= story.planned ? 'Week complete' : story.planned - story.streak.weekDone + ' to go this week'; }
  if (k === 'diet') unit = ' kcal a day';
  if (k === 'steps') unit = ' steps a day';
  if (k === 'water') unit = ' L a day';
  if (k === 'sleep') unit = ' a night';
  const sub = detail || first;

  const body = (
    <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 10, overflow: 'hidden' }}>
      <Glow color={tint} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}><Icon size={17} color={tint} strokeWidth={2} /></View>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{look.title}</Text>
        </View>
        {go ? <ChevronRight size={16} color={c.muted} /> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexShrink: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8 }}>
            <Text style={{ fontFamily: font.outfit600, fontSize: 30, lineHeight: 40, letterSpacing: -0.6, color: c.ink }}>
              {big}
              <Text style={{ fontFamily: font.outfit600, fontSize: 17, letterSpacing: 0, color: c.muted }}>{unit.startsWith(' ') ? unit : ' ' + unit}</Text>
            </Text>
            {detail && first ? <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{first}</Text> : null}
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{sub}</Text>
        </View>
        {k === 'weight' || k === 'hr' ? <Spark vals={nums} color={tint} /> : <MiniBars vals={t.vals} color={tint} />}
      </View>
      <CardEdge radius={28} />
    </View>
  );
  const label = look.title + ', ' + big + unit + ', ' + sub;
  if (!go) return <View accessible accessibilityLabel={label}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label + ', open details'} onPress={go} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      {body}
    </Pressable>
  );
}

// Body measurements, as the member app's Measurements card: waist, chest and arm in three tiles with the change since the first assessment. This member's own numbers.
const MEAS_TINT = '#5CD0E0';
export function MeasCard({ m, story }: { m: Member; story: Story }) {
  const kg = story.weight.now, lost = story.weight.now - story.weight.start;
  const gain = /Gain|Build/i.test(m.goal);
  const dW = Math.round(lost * 1.3), dC = gain ? 1 : 0, dA = gain ? 0.5 : 0;
  const arrow = (d: number) => (d > 0 ? '↑' + d : d < 0 ? '↓' + Math.abs(d) : 'No change');
  const items = [
    { l: 'Waist', v: Math.round(78 + (kg - 70) * 0.95) + ' cm', d: arrow(dW) },
    { l: 'Chest', v: Math.round(94 + (kg - 70) * 0.55) + ' cm', d: arrow(dC) },
    { l: 'Arm', v: (30 + (kg - 70) * 0.12).toFixed(1) + ' cm', d: arrow(dA) },
  ];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Body measurements, ' + items.map((i) => i.l + ' ' + i.v + ' ' + i.d).join(', ') + ', open'} onPress={() => router.push(('/body/' + m.id) as never)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 10, overflow: 'hidden' }}>
        <Glow color={MEAS_TINT} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: MEAS_TINT + '26', alignItems: 'center', justifyContent: 'center' }}><Ruler size={17} color={MEAS_TINT} strokeWidth={2} /></View>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Measurements</Text>
          </View>
          <ChevronRight size={16} color={c.muted} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {items.map((i) => (
            <View key={i.l} style={{ flex: 1, borderRadius: 18, backgroundColor: c.surface2, paddingVertical: 12, paddingHorizontal: 12, gap: 2 }}>
              <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{i.l}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.outfit600, fontSize: 20, lineHeight: 26, color: c.ink }}>{i.v}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{i.d}</Text>
            </View>
          ))}
        </View>
        <CardEdge radius={28} />
      </View>
    </Pressable>
  );
}

// Muscles trained this week, as the member app's card: how many of six groups have been trained, then a ring for each (sets done against the plan's target). Sample numbers from this member's week.
const hash = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const MUSCLES = ['Chest', 'Arms', 'Shoulders', 'Core', 'Legs', 'Back'];
export const muscleGroups = (m: Member, story: Story) => musclesFor(m, story, 'week');

export function MusclesCard({ m, story }: { m: Member; story: Story }) {
  const tint = c.accent;
  const groups = muscleGroups(m, story);
  const trained = groups.filter((g) => g.done > 0).length;
  const open = groups.filter((g) => g.done === 0).map((g) => g.name);
  const line = open.length === 0 ? 'Every muscle group is trained this week' : open.join(' and ') + (open.length === 1 ? ' is' : ' are') + ' still open this week';
  const R = 18, C2 = 2 * Math.PI * R;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Muscles trained. ' + trained + ' of 6 muscle groups this week. ' + line + '. Open'} onPress={() => router.push(('/muscles/' + m.id) as never)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}><View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 10, overflow: 'hidden' }}>
      <Glow color={tint} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}><Dumbbell size={17} color={tint} strokeWidth={2} /></View>
        <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Muscles trained</Text>
        <ChevronRight size={16} color={c.muted} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: 8 }}>
        <Text style={{ fontFamily: font.outfit600, fontSize: 30, lineHeight: 40, letterSpacing: -0.6, color: c.ink }}>{trained + ' of 6'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>muscle groups</Text>
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{line}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
        {groups.map((g) => (
          <View key={g.name} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
            <Svg width={44} height={44} viewBox="0 0 44 44">
              <Circle cx={22} cy={22} r={R} stroke={c.track} strokeWidth={5} fill="none" />
              {g.done > 0 ? <Circle cx={22} cy={22} r={R} stroke={g.done >= g.target ? c.good : tint} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={Math.min(1, g.done / g.target) * C2 + ' ' + C2} transform="rotate(-90 22 22)" /> : null}
            </Svg>
            <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>{g.name}</Text>
          </View>
        ))}
      </View>
      <CardEdge radius={28} />
    </View>
    </Pressable>
  );
}

export function keyTrendsFor(m: Member): TrendKey[] {
  return /Lose|fat/i.test(m.goal) ? ['weight', 'diet', 'cons'] : ['cons', 'weight', 'diet'];
}

export function TrendList({ m, story, keys, meas = true }: { m: Member; story: Story; keys: TrendKey[]; meas?: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      {keys.map((k) => (
        <React.Fragment key={k}>
          <TrendCard k={k} m={m} story={story} />
          {k === 'cons' && meas ? <MeasCard m={m} story={story} /> : null}
        </React.Fragment>
      ))}
    </View>
  );
}


// The extra trends matter less than the three above, so they share one card: a row each with a hairline between, the icon and title and number on the left, a small chart on the right.
function TrendRow({ k, m, story, last }: { k: TrendKey; m: Member; story: Story; last: boolean }) {
  const look = LOOK[k];
  const { Icon, tint } = look;
  const t = trend(k, 'week', sod(TODAY), ctxFor(m, story));
  const nums = t.vals.filter((v): v is number => v != null);
  const route = ROUTE[k];
  const go = route ? () => router.push(('/trend/' + route + '?m=' + m.id) as never) : undefined;
  let sub = t.change ? (t.change.up ? '↑' : '↓') + t.change.value + ' ' + t.change.caption : t.same ?? t.label;
  let unit = k === 'steps' ? 'steps a day' : k === 'water' ? 'L a day' : k === 'sleep' ? 'a night' : k === 'diet' ? 'kcal a day' : t.unit.trim();
  let big = t.big;
  if (k === 'weight' && nums.length) { big = nums[nums.length - 1].toFixed(1); unit = 'kg'; }
  if (k === 'cons') { big = story.streak.weekDone + ' of ' + story.planned; unit = 'this week'; sub = story.streak.weekDone >= story.planned ? 'Week complete' : (story.planned - story.streak.weekDone) + ' to go this week'; }
  const label = look.title + ', ' + big + ' ' + unit + ', ' + sub;
  const row = (
    <View style={{ minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={tint} strokeWidth={2} /></View>
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{look.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.outfit600, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: c.ink }}>
          {big}
          {unit ? <Text style={{ fontFamily: font.outfit600, fontSize: 14, letterSpacing: 0, color: c.muted }}>{' ' + unit}</Text> : null}
        </Text>
        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{sub}</Text>
      </View>
      {k === 'hr' || k === 'weight' ? <Spark vals={nums} color={tint} w={72} h={30} /> : <MiniBars vals={t.vals} color={tint} w={72} h={30} />}
      {go ? <ChevronRight size={16} color={c.muted} /> : null}
    </View>
  );
  if (!go) return <View accessible accessibilityLabel={label}>{row}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={label + ', open details'} onPress={go} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>{row}</Pressable>;
}

export function TrendRows({ m, story, keys }: { m: Member; story: Story; keys: TrendKey[] }) {
  return (
    <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, overflow: 'hidden' }}>
      {keys.map((k, i) => <TrendRow key={k} k={k} m={m} story={story} last={i === keys.length - 1} />)}
      <CardEdge radius={28} />
    </View>
  );
}

// The member app's Streak card on Progress: the flame, the number of weeks, and this week's sessions as segments. Opens the Streaks and badges page.
const FLAME = '#FF8A3D';
export function StreakCard({ m, story }: { m: Member; story: Story }) {
  const s = story.streak;
  const first = m.name.split(' ')[0];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Streaks and badges. ' + s.weeks + ' week streak. Open'} onPress={() => router.push(('/streak/' + m.id) as never)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 18, overflow: 'hidden' }}>
        <Glow color={FLAME} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,138,61,0.16)', alignItems: 'center', justifyContent: 'center' }}>
            <Flame size={26} color={FLAME} fill={s.weeks > 0 ? FLAME : 'transparent'} strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Streaks and badges</Text>
            {s.weeks ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}><Text style={{ fontFamily: font.geist600, color: FLAME }}>{s.weeks}</Text>{'-week streak'}</Text> : <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>No streak yet</Text>}
          </View>
          <ChevronRight size={18} color={c.muted} />
        </View>
        <View style={{ borderRadius: 22, backgroundColor: c.surface2, padding: 14, gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: story.planned }, (_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < s.weekDone ? FLAME : c.surface3 }} />)}
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first + ' has completed '}<Text style={{ fontFamily: font.geist600, color: c.ink }}>{s.weekDone}</Text>{' of ' + story.planned + ' sessions this week'}</Text>
        </View>
        <CardEdge radius={28} />
      </View>
    </Pressable>
  );
}

// The member app's Lifts and PRs card: the top lift's weight, which lift it is and when the latest PR was, with the line of its weights beside it. Opens the Lifts and PRs page.
export function LiftsCard({ m, story }: { m: Member; story: Story }) {
  const L = story.lifts[0];
  if (!L) return null;
  const tint = '#F2B84B';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Lifts and PRs. ' + L.n + ', ' + L.kg + ' kg. Open'} onPress={() => router.push(('/prs/' + m.id) as never)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 10, overflow: 'hidden' }}>
        <Glow color={tint} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}><Dumbbell size={17} color={tint} strokeWidth={2} /></View>
            <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Lifts and PRs</Text>
          </View>
          <ChevronRight size={16} color={c.muted} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flexShrink: 1, gap: 2 }}>
            <Text style={{ fontFamily: font.outfit600, fontSize: 30, lineHeight: 40, letterSpacing: -0.6, color: c.ink }}>{L.kg}<Text style={{ fontFamily: font.outfit600, fontSize: 17, letterSpacing: 0, color: c.muted }}>{' kg'}</Text></Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{L.n}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{'Latest PR on ' + L.day + ' Nov'}</Text>
          </View>
          <Spark vals={L.pts} color={tint} />
        </View>
        <CardEdge radius={28} />
      </View>
    </Pressable>
  );
}

// The member app's Progress order for each goal: which cards come first. Weight loss leads with weight, Strength with lifts, Muscle gain with measurements.
export type ProgressKey = 'weight' | 'cons' | 'diet' | 'lifts' | 'meas';
export function progressOrderFor(m: Member): ProgressKey[] {
  if (/Gain|Build|muscle/i.test(m.goal)) return ['meas', 'lifts', 'weight', 'diet', 'cons'];
  if (/Strength|Strong/i.test(m.goal)) return ['lifts', 'cons', 'weight', 'diet', 'meas'];
  if (/Lose|fat/i.test(m.goal)) return ['weight', 'cons', 'diet', 'lifts', 'meas'];
  return ['cons', 'diet', 'weight', 'lifts', 'meas'];
}
