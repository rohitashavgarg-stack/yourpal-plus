import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeftRight, ChevronDown, ClipboardCheck, ClipboardList, Flame, ListChecks, MessageCircle, Target, Users, Utensils } from 'lucide-react-native';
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
        <SoftGlow color="#2F6BEA" size={300} opacity={0.22} />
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

export type TodoRow = { id: string; title: string; sub: string; what: string; memberId: string; route: string; action: string; type: 'plan' | 'goal' | 'request' | 'assessment'; age?: number; late?: boolean; label?: string; detail?: string };
const TYPE_LABEL: Record<TodoRow['type'], string> = { assessment: 'Assessments', plan: 'Plans', goal: 'Goals', request: 'Plans' }; // a change request is plan work too: one chip, Plans, holds both
const CHIP_ICON = { all: ListChecks, assessment: ClipboardCheck, plan: ClipboardList, goal: Target, request: ArrowLeftRight } as const;

// The control under the To do list: a white pill with the number of jobs still hidden, centred in the card's last row. It is a button like the rest of the app, so it is easy to see.
// The arrow turns over as the list opens.
function MoreRow({ open, count, hidden, onPress }: { open: boolean; count: number; hidden: number; onPress: () => void }) {
  const turn = useSharedValue(open ? 1 : 0);
  React.useEffect(() => { turn.value = withTiming(open ? 1 : 0, { duration: 280, easing: Easing.out(Easing.cubic) }); }, [open, turn]);
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: turn.value * 180 + 'deg' }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={open ? 'Show fewer jobs' : 'Show all ' + count + ' jobs'} onPress={onPress} style={({ pressed }) => ({ height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.greyFill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', opacity: pressed ? 0.85 : 1 })}>
      <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.white }}>{open ? 'Show fewer' : hidden > 0 ? 'Show ' + hidden + ' more' : 'Show all ' + count}</Text>
      <Animated.View style={arrow}><ChevronDown size={20} color={c.white} strokeWidth={2.4} /></Animated.View>
    </Pressable>
  );
}

// The tabs above the list: one grey track as wide as the card, the white thumb slides to the tab you pick.
function TodoTabs({ tabs, value, onChange }: { tabs: { k: 'all' | TodoRow['type']; label: string; n: number }[]; value: 'all' | TodoRow['type']; onChange: (k: 'all' | TodoRow['type']) => void }) {
  // each tab is as wide as its word; the white thumb follows the chosen tab's own left edge and width
  const [box, setBox] = useState<Record<string, { x: number; w: number }>>({});
  const cur = box[value];
  const tx = useSharedValue(0);
  const tw = useSharedValue(0);
  React.useEffect(() => {
    if (!cur) return;
    if (tw.value === 0) { tx.value = cur.x; tw.value = cur.w; return; }
    tx.value = withTiming(cur.x, { duration: 200, easing: Easing.out(Easing.cubic) });
    tw.value = withTiming(cur.w, { duration: 200, easing: Easing.out(Easing.cubic) });
  }, [cur, tx, tw]);
  const thumb = useAnimatedStyle(() => ({ left: tx.value, width: tw.value }));
  return (
    <View accessibilityRole="tablist" style={{ height: 44, borderRadius: 22, padding: 4, flexDirection: 'row', backgroundColor: c.greyFill }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, height: 36, borderRadius: 18, backgroundColor: c.white }, thumb]} />
      {tabs.map((x) => {
        const on = value === x.k;
        return (
          <Pressable key={x.k} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={x.label + ', ' + x.n} onPress={() => onChange(x.k)} onLayout={(e) => { const { x: lx, width } = e.nativeEvent.layout; setBox((p) => (p[x.k]?.x === lx && p[x.k]?.w === width ? p : { ...p, [x.k]: { x: lx, w: width } })); }} style={{ flexGrow: 1, flexBasis: 'auto', height: 36, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' }}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: on ? c.dark : c.ink }}>{x.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The icon and colour that say what kind of job a row is (the first thing a trainer scans for).
function typeLook(r: TodoRow) {
  if (r.type === 'assessment') return { Icon: ClipboardCheck, color: c.amber };
  if (r.type === 'goal') return { Icon: Target, color: c.good };
  if (r.type === 'request') return { Icon: ArrowLeftRight, color: c.amber };
  return { Icon: r.title.toLowerCase().includes('diet') ? Utensils : ClipboardList, color: c.accent };
}

// Everything waiting on the trainer, filtered by kind. Each row has one plain action button that opens the place where the job is done.
// bare: no box of its own, for a list that already sits in a card; the rows are told apart by the lines between them
export function TodoList({ rows, bare }: { rows: TodoRow[]; bare?: boolean }) {
  const [f, setF] = useState<'all' | TodoRow['type']>('all');
  const types = (['assessment', 'plan'] as const).filter((t) => rows.some((r) => (t === 'plan' ? r.type === 'plan' || r.type === 'request' : r.type === t)));
  const inChip = (r: TodoRow, k: 'all' | TodoRow['type']) => k === 'all' || r.type === k || (k === 'plan' && r.type === 'request');
  let shown = rows.filter((r) => inChip(r, f));
  if (f === 'plan') shown = [...shown].sort((a, b) => (b.age ?? 0) - (a.age ?? 0)); // inside Plans the longest wait comes first
  // In the All view a member with several open jobs is one row (a new member's checklist); a filtered view keeps one row per job.
  const [all, setAll] = useState(false);
  // the height of the list animates between its short and full size: the content is measured, and the box around it follows
  const boxH = useSharedValue(-1);
  const shortH = React.useRef(0);
  const grow = useAnimatedStyle(() => (boxH.value < 0 ? {} : { height: boxH.value }));
  type Item = { kind: 'job'; row: TodoRow } | { kind: 'member'; memberId: string; rows: TodoRow[] } | { kind: 'requests'; rows: TodoRow[] };
  let items: Item[] = [];
  const seen: Record<string, boolean> = {};
  for (const r of shown) {
    if (r.type === 'assessment') { items.push({ kind: 'job', row: r }); continue; } // an assessment is always its own row, never folded into a member's other jobs
    const same = shown.filter((x) => x.memberId === r.memberId && x.type !== 'assessment');
    if (false && f === 'all' && !all && r.type === 'request' && shown.filter((x) => x.type === 'request').length > 2) { if (!seen.rq) { seen.rq = true; items.push({ kind: 'requests', rows: shown.filter((x) => x.type === 'request') }); } continue; }
    if (f === 'all' && same.length > 1) { if (!seen[r.memberId]) { seen[r.memberId] = true; items.push({ kind: 'member', memberId: r.memberId, rows: same }); } } else items.push({ kind: 'job', row: r });
  }
  // The All view is the short list: requests are one row and only the first few jobs show. View all opens the whole list in place.
  const short = !all;
  const Wrap: React.ElementType = bare ? View : Card;
  const wrapProps = bare ? {} : { pad: 0 };
  const canExpand = items.length > 5;
  if (short) items = items.slice(0, 5);
  return (
    <View style={{ gap: 12 }}>
      <TodoTabs tabs={[{ k: 'all' as const, label: 'All', n: rows.length }, ...types.map((t) => ({ k: t as 'all' | TodoRow['type'], label: TYPE_LABEL[t], n: rows.filter((r) => inChip(r, t)).length }))]} value={f} onChange={(k) => { setF(k); setAll(false); }} />
      <Animated.View style={[{ overflow: 'hidden', borderRadius: 24 }, grow]}>
      <View style={{ flexShrink: 0 }} onLayout={(e) => { const h = e.nativeEvent.layout.height; if (!all) shortH.current = h; boxH.value = boxH.value < 0 ? h : withTiming(h, { duration: 320, easing: Easing.out(Easing.cubic) }); }}>
      <Wrap {...wrapProps}>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          if (it.kind === 'requests') {
            const names = it.rows.map((r) => memberById(r.memberId).name.split(' ')[0]);
            return (
              <Animated.View entering={FadeIn.duration(180)} key="rq" style={{ minHeight: 68, paddingHorizontal: bare ? 0 : 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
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
              </Animated.View>
            );
          }
          if (it.kind === 'member') {
            const m = memberById(it.memberId);
            return (
              <Animated.View entering={FadeIn.duration(180)} key={'m' + it.memberId} style={{ minHeight: 68, paddingHorizontal: bare ? 0 : 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
                <Avatar name={m.name} size={44} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{m.name.split(' ')[0] + ' needs ' + it.rows.length + ' things'}</Text>
                  <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{(() => { const w = it.rows.map((r) => r.what).join(', '); return w.charAt(0).toUpperCase() + w.slice(1); })()}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + m.name + ', ' + it.rows.length + ' things to do'} onPress={() => router.push('/member/' + it.memberId as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>Open</Text>
                </Pressable>
              </Animated.View>
            );
          }
          const r = it.row;
          const T = typeLook(r);
          if (r.label) {
            const warn = r.late || (r.age ?? 0) >= 2;
            return (
              <Animated.View entering={FadeIn.duration(180)} key={r.id} style={{ paddingVertical: 14, paddingHorizontal: bare ? 0 : 16, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={memberById(r.memberId).name} size={44} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{memberById(r.memberId).name}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <T.Icon size={14} color={c.muted} />
                      <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.label}</Text>
                    </View>
                    {r.detail ? <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: warn ? c.amber : c.muted }}>{r.detail.replace(/^Overdue (.*)$/, '$1 late')}</Text> : null}
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={r.action + ', ' + r.label + ', ' + memberById(r.memberId).name} onPress={() => router.push(r.route as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>{r.action}</Text>
                  </Pressable>
                </View>
              </Animated.View>
            );
          }
          return (
            <Animated.View entering={FadeIn.duration(180)} key={r.id} style={{ minHeight: 68, paddingHorizontal: bare ? 0 : 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
              {r.label ? <Avatar name={memberById(r.memberId).name} size={44} /> : (
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  <T.Icon size={20} color={T.color} />
                </View>
              )}
              {r.label ? (
                <View style={{ flex: 1, gap: 1, paddingVertical: 10 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{memberById(r.memberId).name}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <T.Icon size={14} color={T.color} />
                    <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.ink }}>{r.label}</Text>
                  </View>
                  {r.detail ? <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: r.late || (r.age ?? 0) >= 2 ? c.amber : c.muted }}>{r.detail}</Text> : null}
                </View>
              ) : (
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.title}</Text>
                  <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: r.late || (r.age ?? 0) >= 2 ? c.amber : c.muted }}>{r.sub}</Text>
                </View>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={r.action + ', ' + r.title + ', ' + memberById(r.memberId).name} onPress={() => router.push(r.route as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>{r.action}</Text>
              </Pressable>
            </Animated.View>
          );
        })}
      </Wrap>
      </View>
      </Animated.View>
      {canExpand ? <MoreRow open={all} count={shown.length} hidden={Math.max(0, shown.length - items.reduce((n, it) => n + (it.kind === 'job' ? 1 : it.rows.length), 0))} onPress={() => { if (!all) setAll(true); else { boxH.value = withTiming(shortH.current, { duration: 280, easing: Easing.out(Easing.cubic) }); setTimeout(() => setAll(false), 290); } }} /> : null}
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
      <T label="Replied within a day" big={replied} line={streak + ' day streak'} from="#1B3358" glow="#2F6BEA" Icon={MessageCircle} tint="#8FB2FF" LineIcon={Flame} lineTint="#FF9A4D" />
    </View>
  );
}
