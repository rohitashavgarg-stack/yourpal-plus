import React, { useState } from 'react';
import { PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGrad, Path, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeftRight, ChevronRight, ClipboardList, Flame, ListChecks, MessageCircle, Target, Users, Utensils } from 'lucide-react-native';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { Hero3D } from '@/components/SectionBanner';
import { Avatar, Button, Card } from '@/ui/primitives';
import type { PtCard } from '@/mock/data';

// The top of the dashboard: one card for the day. A glow and a solid dumbbell sit behind the big number, then who is next with the two things
// a trainer does about it, then the rest of today's sessions as short rows. It replaces a separate Sessions to mark section.
export function TodayCard({ cards }: { cards: PtCard[] }) {
  const first = cards[0];
  if (!first) return null;
  const m = memberById(first.memberId);
  const rest = cards.slice(1);
  return (
    <View style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: '#14171C' }}>
      <LinearGradient pointerEvents="none" colors={['#1D3556', '#172233', '#14171C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: -70, top: -90 }}>
        <SoftGlow color="#3CCB9A" size={320} opacity={0.32} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: -90, bottom: -120 }}>
        <SoftGlow color="#4C82F7" size={300} opacity={0.22} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 0 }}>
        <Hero3D kind="plans" hue="green" size={100} />
      </View>
      <View style={{ padding: 18, gap: 16 }}>
        <View style={{ minHeight: 84, justifyContent: 'center', paddingRight: 110 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.62)' }}>Today</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 34, lineHeight: 44, letterSpacing: -1.2, color: c.ink }}>{cards.length + (cards.length === 1 ? ' session' : ' sessions')}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.62)' }}>to mark today</Text>
        </View>
        <View style={{ borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', padding: 14, gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + m.name} onPress={() => router.push('/member/' + m.id as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={m.name} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.accent }}>Next up</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{m.name}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first.week + ', ' + (m.left ?? 0) + ' sessions left'}</Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Mark session" kind="white" height={46} flex onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)} />
            <Button label="Message" kind="grey" height={46} onPress={() => router.push('/thread/' + m.id as never)} />
          </View>
        </View>
        {rest.length ? (
          <View style={{ gap: 4 }}>
            {rest.map((p) => {
              const r = memberById(p.memberId);
              return (
                <View key={p.memberId} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={r.name} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{p.strip}</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={'Mark session for ' + r.name} onPress={() => router.push(('/sessions/' + r.id + '?mark=done') as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.ink }}>Mark</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
      <CardEdge radius={28} />
    </View>
  );
}

export type TodoRow = { id: string; title: string; sub: string; what: string; memberId: string; route: string; action: string; type: 'plan' | 'goal' | 'request' };
const TYPE_LABEL: Record<TodoRow['type'], string> = { plan: 'Plans', goal: 'Goals', request: 'Requests' };
const CHIP_ICON = { all: ListChecks, plan: ClipboardList, goal: Target, request: ArrowLeftRight } as const;

// The tab that hangs under the To do card: a curved rectangle with a gradient edge. Pull it down (or tap it) to open the whole list, pull it up to close it.
const PULL = 36;
function PullTab({ open, count, onChange }: { open: boolean; count: number; onChange: (v: boolean) => void }) {
  const [w, setW] = useState(240);
  const id = React.useId().replace(/:/g, '');
  const r = 20;
  const pan = React.useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderRelease: (_e, g) => {
      if (Math.abs(g.dy) < 8) onChangeRef.current(!openRef.current);
      else onChangeRef.current(g.dy > 0);
    },
  })).current;
  // the arrow nudges in the direction the tab moves, over and over, so it reads as something to pull
  const nudge = useSharedValue(0);
  React.useEffect(() => { nudge.value = withRepeat(withSequence(withTiming(4, { duration: 650 }), withTiming(0, { duration: 650 })), -1, false); }, [nudge]);
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateY: (open ? -1 : 1) * nudge.value }] }));
  const openRef = React.useRef(open); openRef.current = open;
  const onChangeRef = React.useRef(onChange); onChangeRef.current = onChange;
  return (
    <View style={{ alignItems: 'center', marginTop: -13 }}>
      <View {...pan.panHandlers} accessible accessibilityRole="button" accessibilityLabel={open ? 'Pull up to show fewer jobs' : 'Pull down to view all ' + count + ' jobs'} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ width: 250, height: PULL, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, paddingTop: 2 }}>
        <Svg width={w} height={PULL} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
          <Defs>
            <SvgGrad id={id} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#4C82F7" stopOpacity={0.05} />
              <Stop offset="0.5" stopColor="#4C82F7" stopOpacity={0.3} />
              <Stop offset="1" stopColor="#4C82F7" stopOpacity={0.05} />
            </SvgGrad>
            <SvgGrad id={id + 'f'} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.09} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.03} />
            </SvgGrad>
          </Defs>
          <Path d={'M0 0 C' + r * 0.6 + ' 0 ' + r * 0.4 + ' ' + (PULL - 1) + ' ' + r + ' ' + (PULL - 1) + ' L' + (w - r) + ' ' + (PULL - 1) + ' C' + (w - r * 0.4) + ' ' + (PULL - 1) + ' ' + (w - r * 0.6) + ' 0 ' + w + ' 0 Z'} fill={'url(#' + id + 'f)'} stroke={'url(#' + id + ')'} strokeWidth={1.6} />
        </Svg>
        <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.ink }}>{open ? 'Pull up to show fewer' : 'Pull to view all ' + count}</Text>
        <Animated.View style={arrow}><ChevronRight size={15} color={c.muted} style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }} /></Animated.View>
      </View>
    </View>
  );
}

// The icon and colour that say what kind of job a row is (the first thing a trainer scans for).
function typeLook(r: TodoRow) {
  if (r.type === 'goal') return { Icon: Target, color: c.good };
  if (r.type === 'request') return { Icon: ArrowLeftRight, color: c.amber };
  return { Icon: r.title.toLowerCase().includes('diet') ? Utensils : ClipboardList, color: c.accent };
}

// Everything waiting on the trainer, filtered by kind. Each row has one plain action button that opens the place where the job is done.
export function TodoList({ rows }: { rows: TodoRow[] }) {
  const [f, setF] = useState<'all' | TodoRow['type']>('all');
  const types = (['plan', 'goal', 'request'] as const).filter((t) => rows.some((r) => r.type === t));
  const shown = rows.filter((r) => f === 'all' || r.type === f);
  // In the All view a member with several open jobs is one row (a new member's checklist); a filtered view keeps one row per job.
  const [all, setAll] = useState(false);
  type Item = { kind: 'job'; row: TodoRow } | { kind: 'member'; memberId: string; rows: TodoRow[] } | { kind: 'requests'; rows: TodoRow[] };
  let items: Item[] = [];
  const seen: Record<string, boolean> = {};
  for (const r of shown) {
    const same = shown.filter((x) => x.memberId === r.memberId);
    if (f === 'all' && !all && r.type === 'request' && shown.filter((x) => x.type === 'request').length > 2) { if (!seen.rq) { seen.rq = true; items.push({ kind: 'requests', rows: shown.filter((x) => x.type === 'request') }); } continue; }
    if (f === 'all' && same.length > 1) { if (!seen[r.memberId]) { seen[r.memberId] = true; items.push({ kind: 'member', memberId: r.memberId, rows: same }); } } else items.push({ kind: 'job', row: r });
  }
  // The All view is the short list: requests are one row and only the first few jobs show. View all opens the whole list in place.
  const short = f === 'all' && !all;
  const canExpand = f === 'all' && (rows.filter((x) => x.type === 'request').length > 2 || items.length > 5);
  if (short) items = items.slice(0, 5);
  return (
    <View style={{ gap: 12 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
        {[{ k: 'all' as const, label: 'All ' + rows.length }, ...types.map((t) => ({ k: t, label: TYPE_LABEL[t] + ' ' + rows.filter((r) => r.type === t).length }))].map((x) => {
          const on = f === x.k;
          return (
            <Pressable key={x.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label} onPress={() => setF(x.k)} style={{ height: 36, paddingHorizontal: 11, borderRadius: 18, backgroundColor: on ? c.white : c.surface2, justifyContent: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                {x.k === 'all' ? null : React.createElement(CHIP_ICON[x.k], { size: 14, color: on ? c.dark : c.muted })}
                <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: on ? c.dark : c.ink }}>{x.label}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <Card pad={0}>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          if (it.kind === 'requests') {
            const names = it.rows.map((r) => memberById(r.memberId).name.split(' ')[0]);
            return (
              <View key="rq" style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  <ArrowLeftRight size={20} color={c.amber} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{it.rows.length + ' plan change requests'}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flexDirection: 'row' }}>{it.rows.slice(0, 3).map((r, k) => <View key={r.id} style={{ marginLeft: k ? -7 : 0, borderRadius: 11, borderWidth: 2, borderColor: c.card }}><Avatar name={memberById(r.memberId).name} size={20} /></View>)}</View>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{names.slice(0, 3).join(', ') + (names.length > 3 ? ' and ' + (names.length - 3) + ' more' : '')}</Text>
                  </View>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + it.rows.length + ' plan change requests'} onPress={() => setF('request')} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>Open</Text>
                </Pressable>
              </View>
            );
          }
          if (it.kind === 'member') {
            const m = memberById(it.memberId);
            return (
              <View key={'m' + it.memberId} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
                <Avatar name={m.name} size={44} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{m.name.split(' ')[0] + ' needs ' + it.rows.length + ' things'}</Text>
                  <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{(() => { const w = it.rows.map((r) => r.what).join(', '); return w.charAt(0).toUpperCase() + w.slice(1); })()}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + m.name + ', ' + it.rows.length + ' things to do'} onPress={() => router.push('/member/' + it.memberId as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>Open</Text>
                </Pressable>
              </View>
            );
          }
          const r = it.row;
          const T = typeLook(r);
          return (
            <View key={r.id} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <T.Icon size={20} color={T.color} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.title}</Text>
                <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.sub}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={r.action + ', ' + r.title + ', ' + memberById(r.memberId).name} onPress={() => router.push(r.route as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>{r.action}</Text>
              </Pressable>
            </View>
          );
        })}
      </Card>
      {canExpand ? <PullTab open={all} count={rows.length} onChange={setAll} /> : null}
    </View>
  );
}

// Members who have gone quiet, each with a one tap nudge.
export function SlippingList({ rows, onNudge }: { rows: { id: string; memberId: string; line: string }[]; onNudge: (memberId: string) => void }) {
  return (
    <Card pad={0}>
      {rows.map((r, i) => (
        <View key={r.id} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + memberById(r.memberId).name} onPress={() => router.push('/member/' + r.memberId as never)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={memberById(r.memberId).name} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{memberById(r.memberId).name}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.line}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={'Nudge ' + memberById(r.memberId).name} onPress={() => onNudge(r.memberId)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>Nudge</Text>
          </Pressable>
        </View>
      ))}
    </Card>
  );
}

// The progress of today's sessions, drawn under the hero card rather than inside it: one segment per session, lit when it is marked.
export function DayProgress({ cards, done }: { cards: PtCard[]; done: Record<string, boolean> }) {
  const marked = cards.filter((p) => done[p.memberId]).length;
  return (
    <View style={{ gap: 8, paddingHorizontal: 4 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {cards.map((p) => <View key={p.memberId} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: done[p.memberId] ? c.good : c.surface3 }} />)}
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{marked + ' of ' + cards.length + ' marked today'}</Text>
    </View>
  );
}

// The trainer's week in two numbers: how many members trained and how quickly replies went out. Each tile has its own colour, a glow and an icon.
export function WeekStrip({ trained, total, replied, streak }: { trained: number; total: number; replied: string; streak: number }) {
  const T = ({ label, big, line, from, glow, Icon, tint, bar, LineIcon, lineTint }: { label: string; big: string; line: string; from: string; glow: string; Icon: React.ComponentType<{ size?: number; color?: string }>; tint: string; bar?: number; LineIcon?: React.ComponentType<{ size?: number; color?: string }>; lineTint?: string }) => (
    <View style={{ flex: 1, minHeight: 138, borderRadius: 22, padding: 14, gap: 2, overflow: 'hidden', backgroundColor: '#14171C' }}>
      <LinearGradient pointerEvents="none" colors={[from, '#14171C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: -60, top: -70 }}>
        <SoftGlow color={glow} size={190} opacity={0.4} />
      </View>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
        <Icon size={19} color={tint} />
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.7)' }}>{label}</Text>
      <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 32, letterSpacing: -0.5, color: c.ink }}>{big}</Text>
      {bar !== undefined ? (
        <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 4 }}>
          <View style={{ width: Math.round(bar * 100) + '%', height: 4, borderRadius: 2, backgroundColor: tint }} />
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: bar !== undefined ? 4 : 2 }}>
        {LineIcon ? <LineIcon size={14} color={lineTint} /> : null}
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.7)' }}>{line}</Text>
      </View>
      <CardEdge radius={22} />
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <T label="Members who trained" big={trained + ' of ' + total} line="This week" from="#17463A" glow="#3CCB9A" Icon={Users} tint="#3CCB9A" bar={total ? trained / total : 0} />
      <T label="Replied within a day" big={replied} line={streak + ' day streak'} from="#1B3358" glow="#4C82F7" Icon={MessageCircle} tint="#8FB2FF" LineIcon={Flame} lineTint="#FF9A4D" />
    </View>
  );
}
