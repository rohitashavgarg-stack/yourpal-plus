import React, { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Animated, { SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, Calendar, Camera, Check, ChevronRight, ClipboardList, Droplet, Dumbbell, Footprints, Lock, MapPin, MessageSquare, Phone, PersonStanding, Scale, UserPlus, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, memberPlanKey, useStore } from '@/state/store';
import { plans, reassessments, requests, sessions, threads, trends } from '@/mock/data';
import { improvedCount, isBetter, testsFor } from '@/mock/assessments';
import { activityFor, genderOf } from '@/mock/activity';
import { packSessions } from '@/mock/packSessions';
import { Avatar, Button, Card, ChipRow, Pill, ProgressBar, Sparkline, Txt } from '@/ui/primitives';
import { BottomAction, GlassBtn, PageHeader } from '@/ui/Shell';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { BmiBar } from '@/ui/BmiBar';
import { sharedPhotos } from '@/mock/photos';

// The member page, kept lean: who they are, the goal, the assessments, the plans, the sessions and the progress.
const sections = [
  { key: 'activity', label: 'Activity' },
  { key: 'goal', label: 'Goal' },
  { key: 'body', label: 'Body' },
  { key: 'plans', label: 'Plans' },
  { key: 'sessions', label: 'Sessions' },
  { key: 'progress', label: 'Progress' },
  { key: 'muscles', label: 'Muscles' },
  { key: 'assess', label: 'Assessments' },
  { key: 'pictures', label: 'Pictures' },
];
const DAYS = ['1', '2', '3', '4', '5', '6', '7'];
const MUSCLES = [
  { k: 'Chest', v: 9, t: 12 },
  { k: 'Arms', v: 4.5, t: 18 },
  { k: 'Shoulders', v: 4.5, t: 14 },
  { k: 'Core', v: 3, t: 12 },
  { k: 'Legs', v: 0, t: 16 },
  { k: 'Back', v: 0, t: 16 },
];

// A row of small blocks, lit up to the value, like the muscle bars in the member app.
function Blocks({ v, t }: { v: number; t: number }) {
  const n = Math.min(14, Math.ceil(t));
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: n }, (_, i) => {
        const lit = v >= i + 1 ? 1 : v > i ? 0.5 : 0;
        return <View key={i} style={{ flex: 1, height: 14, borderRadius: 5, backgroundColor: lit === 1 ? c.good : lit ? 'rgba(60,203,154,0.45)' : c.surface3 }} />;
      })}
    </View>
  );
}

// The pictures the member shared, newest first: the pose and the day.
const PICS = [['Front', '20 Nov'], ['Side', '20 Nov'], ['Back', '20 Nov'], ['Front', '20 Oct'], ['Side', '20 Oct'], ['Back', '20 Oct'], ['Front', '20 Sep'], ['Side', '20 Sep'], ['Back', '20 Sep']];
// What the member did against the plan, day by day: the last seven days as a strip, and the day you tap below it, planned next to logged.
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hashOf = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; };
function dayFacts(m: { id: string; plan?: string | null }, back: number) {
  const d = new Date(); d.setDate(d.getDate() - back);
  const wd = (d.getDay() + 6) % 7; // Monday is 0
  const trains = m.plan ? (m.plan.includes('3') ? [0, 2, 4] : m.plan.includes('4') ? [0, 1, 3, 4] : [0, 2, 4, 5]).includes(wd) : false;
  const h = hashOf(m.id + back);
  const total = 6;
  const workout = !m.plan ? 'none' : !trains ? 'rest' : back === 0 ? 'later' : h % 5 === 0 ? 'missed' : h % 4 === 0 ? 'part' : 'done';
  const done = workout === 'done' ? total : workout === 'part' ? 3 + (h % 2) : 0;
  const meals = !m.plan ? 0 : back === 0 ? Math.min(4, 1 + (h % 3)) : h % 6 === 0 ? 1 : 2 + (h % 3);
  return { d, label: DAY[d.getDay()], date: d.getDate(), mon: d.toLocaleString('en', { month: 'short' }), workout, done, total, meals, water: (1.4 + (h % 15) / 10).toFixed(1), steps: 3200 + (h % 6500) };
}
function ActivityWeek({ m, first }: { m: { id: string; plan?: string | null }; first: string }) {
  const [sel, setSel] = useState(0);
  const days = [6, 5, 4, 3, 2, 1, 0].map((b) => ({ b, ...dayFacts(m, b) }));
  const cur = days.find((x) => x.b === sel)!;
  const trained = days.filter((x) => x.workout === 'done' || x.workout === 'part').length;
  const planned = days.filter((x) => ['done', 'part', 'missed'].includes(x.workout)).length;
  const mealDays = days.filter((x) => x.meals >= 3).length;
  const tone = (w: string) => (w === 'done' ? c.good : w === 'part' ? c.accent : w === 'missed' ? c.amber : c.muted);
  return (
    <View>
      <H>Activity</H>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: -6, marginBottom: 12 }}>{m.plan ? 'Last 7 days: ' + trained + ' of ' + planned + ' workouts, meals logged on ' + mealDays + ' days' : first + ' has no plan yet, so only water, steps and weight are tracked.'}</Text>
      <Card pad={0}>
        <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingTop: 14, gap: 4 }}>
          {days.map((x) => {
            const on = x.b === sel;
            return (
              <Pressable key={x.b} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label + ' ' + x.date + ', workout ' + x.workout + ', meals ' + x.meals + ' of 4'} onPress={() => setSel(x.b)} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 16, backgroundColor: on ? c.surface2 : 'transparent' }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 11.5, lineHeight: 16, color: c.muted }}>{x.label.slice(0, 3)}</Text>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{x.date}</Text>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.workout === 'done' || x.workout === 'part' ? tone(x.workout) : 'transparent', borderWidth: x.workout === 'rest' || x.workout === 'none' || x.workout === 'later' ? 1 : x.workout === 'missed' ? 1.5 : 0, borderStyle: x.workout === 'missed' ? 'dashed' : 'solid', borderColor: x.workout === 'missed' ? c.amber : c.chipLine }} />
                <View style={{ flexDirection: 'row', gap: 2 }}>{[0, 1, 2, 3].map((k) => <View key={k} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: k < x.meals ? c.good : c.surface3 }} />)}</View>
              </Pressable>
            );
          })}
        </View>
        <View style={{ padding: 16, gap: 12 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{cur.label + ' ' + cur.date + ' ' + cur.mon}</Text>
          {m.plan ? (
            <>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Dumbbell size={18} color={tone(cur.workout)} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 21, color: c.ink }}>{cur.workout === 'rest' ? 'Rest day' : cur.workout === 'later' ? 'Workout planned for today' : cur.workout === 'missed' ? 'Workout not logged' : cur.workout === 'part' ? cur.done + ' of ' + cur.total + ' exercises logged' : 'All ' + cur.total + ' exercises logged'}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: cur.workout === 'missed' ? c.amber : c.muted }}>{cur.workout === 'rest' ? 'Nothing planned' : cur.workout === 'later' ? 'Not started yet' : cur.workout === 'missed' ? 'Planned, nothing logged' : 'Planned and logged'}</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Utensils size={18} color={cur.meals >= 3 ? c.good : c.muted} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 21, color: c.ink }}>{cur.meals + ' of 4 meals logged'}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{['Breakfast', 'Lunch', 'Snack', 'Dinner'].filter((_, k) => k < cur.meals).join(', ') || 'None yet'}</Text>
                </View>
              </View>
            </>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Water ' + cur.water + ' of 3 L'}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Steps ' + cur.steps.toLocaleString()}</Text>
          </View>
        </View>
        <CardEdge radius={24} />
      </Card>
    </View>
  );
}

// The shared pictures hang from a thin wavy thread, like a wall of prints: each card has a hole at the top where the thread passes, and hangs a little crooked.
const TILT = [-1.4, 1, -0.7, 1.3, -1.1, 0.8, -0.9, 1.2, -0.6];
const threadY = (x: number) => 22 + 9 * Math.sin(x / 38 + 0.6);
function HangCard({ it, left, top, cardW, imgH, tilt, k, sway }: { it: { pose: string; date: string; uri: string; onPress: () => void }; left: number; top: number; cardW: number; imgH: number; tilt: number; k: number; sway?: SharedValue<number> }) {
  // hangs crooked by its own tilt, and swings a little against the scroll (each card a touch differently)
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: tilt + (sway ? sway.value * k : 0) + 'deg' }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: cardW, transformOrigin: '50% 9.5px' } as never, st]}>
      <Pressable accessibilityRole="button" accessibilityLabel={it.pose + ' picture, ' + it.date} onPress={it.onPress} style={{ width: cardW, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', padding: 12 }}>
        <View style={{ position: 'absolute', top: 4, left: cardW / 2 - 6, width: 9, height: 9, borderRadius: 5, backgroundColor: c.bg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} />
        <Image source={{ uri: it.uri }} resizeMode="cover" style={{ width: '100%', height: imgH, marginTop: 8, borderRadius: 12, backgroundColor: c.surface2 }} />
        <Text style={{ marginTop: 10, fontFamily: font.geist600, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: c.ink }}>{it.pose}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{it.date}</Text>
      </Pressable>
      <ThreadIn left={left} top={top} cardW={cardW} />
    </Animated.View>
  );
}
// The thread comes out from behind the card before, runs over the top of this card and goes into its hole (the part behind the card is the long thread under the cards).
function ThreadIn({ left, top, cardW }: { left: number; top: number; cardW: number }) {
  const H = 48, Y0 = 30; // the little drawing starts 30 px above the card so the thread can come from above
  const cx = left + cardW / 2;
  let d = '';
  for (let x = left - 14; x <= cx; x += 4) d += (d ? ' L' : 'M') + (x - left + 14) + ' ' + (threadY(x) - top + Y0).toFixed(1);
  return (
    <Svg width={cardW + 28} height={H} pointerEvents="none" style={{ position: 'absolute', left: -14, top: -Y0, overflow: 'visible' } as never}>
      <Path d={d} stroke="rgba(255,255,255,0.5)" strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
function HangingRow({ items, cardW, sway }: { items: { pose: string; date: string; uri: string; onPress: () => void }[]; cardW: number; sway?: SharedValue<number> }) {
  const gap = 14, pad = 16;
  const imgH = Math.round((cardW - 24) / 0.95);
  const total = pad * 2 + items.length * cardW + (items.length - 1) * gap;
  let d = 'M0 ' + threadY(0).toFixed(1);
  for (let x = 6; x <= total; x += 6) d += ' L' + x + ' ' + threadY(x).toFixed(1);
  return (
    <View style={{ width: total, height: 34 + imgH + 24 + 10 + 44 + 16 }}>
      <Svg width={total} height={44} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
        <Path d={d} stroke="rgba(255,255,255,0.5)" strokeWidth={1.6} strokeLinecap="round" fill="none" />
      </Svg>
      {items.map((it, i) => {
        const left = pad + i * (cardW + gap);
        return <HangCard key={i} it={it} left={left} top={threadY(left + cardW / 2) - 9.5} cardW={cardW} imgH={imgH} tilt={TILT[i % TILT.length]} k={0.8 + (i % 3) * 0.25} sway={sway} />;
      })}
    </View>
  );
}
function H({ children, action, onAction }: { children: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{children}</Text>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action + ' ' + children} onPress={onAction} hitSlop={8} style={{ height: 32, borderRadius: 16, paddingHorizontal: 14, backgroundColor: c.surface2, justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.accent }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Empty({ title, line, buttons = [] }: { title: string; line: string; buttons?: { label: string; kind?: 'accent' | 'dark'; onPress?: () => void }[] }) {
  return (
    <Card pad={20}>
      <View style={{ gap: 12, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{title}</Text>
        <Txt variant="sub" style={{ textAlign: 'center' }}>{line}</Txt>
        <View style={{ alignSelf: 'stretch', gap: 8 }}>
          {buttons.map((b) => <Button key={b.label} label={b.label} kind={b.kind ?? 'dark'} height={52} onPress={b.onPress} />)}
        </View>
      </View>
    </Card>
  );
}

function Action({ Icon, label, onPress, count }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; onPress: () => void; count?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label + (count ? ', ' + count + ' unread' : '')} style={{ flex: 1, height: 72, borderRadius: 20, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' }}>
      <Icon size={20} color={c.accent} />
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.ink }}>{label}</Text>
      {count ? (
        <View style={{ position: 'absolute', top: 8, right: 10, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: c.white }}>{count}</Text>
        </View>
      ) : null}
      <CardEdge radius={20} />
    </Pressable>
  );
}

export default function MemberPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = memberById(id as string);
  const { showToast, done, outcome } = useStore();
  const ins = useSafeAreaInsets();
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const ys = useRef<Record<string, number>>({});
  const [active, setActive] = useState('goal');
  const [scrolled, setScrolled] = useState(false);
  const [allPics, setAllPics] = useState(false);
  const [rowW, setRowW] = useState(390);
  // the rail's swing: the faster it scrolls, the further the cards lean back, then they settle with a small wobble
  const sway = useSharedValue(0);
  const lastX = useSharedValue(0);
  const onRailScroll = useAnimatedScrollHandler({
    onScroll: (e) => { const v = e.contentOffset.x - lastX.value; lastX.value = e.contentOffset.x; sway.value = withTiming(Math.max(-7, Math.min(7, -v * 0.5)), { duration: 80 }); },
    onEndDrag: () => { sway.value = withSpring(0, { damping: 5, stiffness: 70, mass: 0.8 }); },
    onMomentumEnd: () => { sway.value = withSpring(0, { damping: 5, stiffness: 70, mass: 0.8 }); },
  });
  const openPic = (u: string) => router.push(('/photo?uris=' + encodeURIComponent(u)) as never);
  const picUris = sharedPhotos(m.name, PICS.length, genderOf(m) === 'Female');
  const pt = m.pt;
  const top = Math.max(ins.top, 0);
  const first = m.name.split(' ')[0];
  const days = m.plan ? (m.plan.includes('3') ? [0, 2, 4] : [0, 1, 3, 4]) : [];
  const act = activityFor(m);
  // the sessions of the PT pack (shared with the Sessions page)
  const ps = packSessions(m, !!done[m.id], outcome[m.id]);
  const { markedDone, packLeft, upcoming } = ps;
  const packTotal = ps.total;
  const markedList = ps.marked;
  const assessed = pt || !!m.plan; // members with a pack or a plan have been assessed
  const due = reassessments.find((x) => x.memberId === m.id);
  // the plan changes this member has asked for (a workout one, a diet one, or both), and the plans the trainer can switch them to
  const reqs = requests.filter((x) => x.memberId === m.id);
  const reqFor = (tag: string) => reqs.find((x) => x.tag === tag);
  const [changeFor, setChangeFor] = useState<null | 'workout' | 'diet'>(null);
  const [assigned, setAssigned] = useState<{ workout?: string; diet?: string }>({});
  // this member's own copy of a plan (saved from Edit plan) shows instead of the library plan's name
  const { memberPlans } = useStore();
  const workoutId = assigned.workout ?? 'fat4';
  const dietId = assigned.diet ?? 'bal18';
  const workoutName = memberPlans[memberPlanKey(m.id, 'workout')]?.name ?? (assigned.workout ? plans.find((p) => p.id === assigned.workout)?.name : undefined) ?? m.plan;
  const dietName = memberPlans[memberPlanKey(m.id, 'diet')]?.name ?? (assigned.diet ? plans.find((p) => p.id === assigned.diet)?.name : undefined) ?? '1,800 kcal a day';
  // Edit plan opens the steps the plan was made with (6 for AI, 3 by hand), filled in. Viewing the plan is the card above it.
  const editSteps = (kind: 'workout' | 'diet') => {
    const lp = plans.find((p) => p.id === (kind === 'diet' ? dietId : workoutId));
    const origin = memberPlans[memberPlanKey(m.id, kind)]?.origin ?? (lp?.ai ? 'ai' : 'hand');
    router.push(((origin === 'ai' ? '/draft' : '/new-plan') + '?edit=1&kind=' + kind + '&m=' + m.id + '&plan=' + (lp?.id ?? '')) as never);
  };
  const thread = threads.find((x) => x.memberId === m.id);
  const tests = testsFor(m.weightKg, m.age % 4);
  const bmi = m.weightKg / Math.pow(m.heightCm / 100, 2);
  const improved = improvedCount(tests);

  const onScroll = (y: number) => {
    setScrolled(y > 280);
    let cur = 'goal';
    for (const s of sections) if ((ys.current[s.key] ?? 0) - 170 <= y) cur = s.key;
    setActive(cur);
  };
  const jump = (k: string) => {
    setActive(k);
    scroll.current?.scrollTo({ y: (ys.current[k] ?? 0) - 130, animated: true });
  };
  const L = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.2} />
      </View>
      <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 88, paddingHorizontal: 16, paddingBottom: 200 }}>
        <View style={{ alignItems: 'center' }}>
          <View style={{ borderRadius: 56, borderWidth: 3, borderColor: '#4A5160' }}>
            <Avatar name={m.name} size={104} />
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, marginTop: 12 }}>{m.name}</Text>
          <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View accessibilityLabel={pt ? 'PT member' : 'Not a PT member'} style={{ height: 28, borderRadius: 14, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: pt ? c.accentFill : c.surface2 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 18, color: pt ? c.accent : c.muted }}>{pt ? 'PT member' : 'Not a PT member'}</Text>
            </View>
            <Pill label={act.checkedIn && act.checkInTime && m.status.tone === 'good' ? 'Checked in ' + act.checkInTime : m.status.label} tone={m.status.tone} />
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, marginTop: 8 }}>{genderOf(m) + ', ' + m.age + ' yr, ' + m.goal}</Text>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
          <Action Icon={MessageSquare} label="Message" count={thread?.unread} onPress={() => router.push('/thread/' + m.id)} />
          <Action Icon={Phone} label="Call" onPress={() => showToast('Calling ' + m.name)} />
          <Action Icon={ClipboardList} label="Plan" onPress={() => router.push(m.plan ? '/plan/fat4' : '/plan/new')} />
        </View>

        {due ? (
          <View style={{ marginTop: 16, borderRadius: 22, backgroundColor: 'rgba(242,153,74,0.1)', overflow: 'hidden', paddingVertical: 12, paddingLeft: 14, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(242,153,74,0.18)', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardList size={19} color="#F2994A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>Reassessment due {due.day} {due.month}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: due.tone === 'warn' ? c.amber : c.muted }}>{due.status}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Reassess" onPress={() => router.push(('/assess/' + m.id + '?mode=re') as never)} style={{ height: 38, borderRadius: 19, paddingHorizontal: 16, backgroundColor: '#F2994A', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: '#1A1208' }}>Reassess</Text>
            </Pressable>
            <CardEdge radius={22} from="#F2994A" to="#F2994A" fromOpacity={0.95} toOpacity={0.12} width={1.5} />
          </View>
        ) : null}

        {/* The plan changes the member has asked for, waiting for an answer: one card for each */}
        {reqs.map((req) => (
          <View key={req.id} style={{ marginTop: 16, borderRadius: 22, backgroundColor: 'rgba(76,130,247,0.1)', overflow: 'hidden', padding: 14, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(76,130,247,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                {req.tag === 'Diet plan' ? <Utensils size={19} color={c.accent} /> : <Dumbbell size={19} color={c.accent} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{req.tag === 'Diet plan' ? 'Diet plan change requested' : 'Workout plan change requested'}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{first + ' asked ' + req.time + ' ago'}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 21, color: c.ink }}>{'“' + req.quote + '”'}</Text>
            <View style={{ height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted, textDecorationLine: 'line-through' }}>{req.from}</Text>
              <ChevronRight size={16} color={c.accent} />
              <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: c.ink }}>{req.to}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button label="Change the plan" height={44} flex onPress={() => setChangeFor(req.tag === 'Diet plan' ? 'diet' : 'workout')} />
              <Button label="Reply" kind="dark" height={44} flex onPress={() => router.push('/thread/' + m.id)} />
            </View>
            <CardEdge radius={22} from="#4C82F7" to="#4C82F7" fromOpacity={0.9} toOpacity={0.12} width={1.5} />
          </View>
        ))}

        {/* What the member last wrote to you. Unread messages are shown first and loudly; a read one is a quiet line. */}
        {thread && thread.unread > 0 ? (
          <View style={{ marginTop: 16, borderRadius: 22, backgroundColor: 'rgba(76,130,247,0.1)', overflow: 'hidden', padding: 14, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(76,130,247,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                <MessageSquare size={19} color={c.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{first} messaged you</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{thread.time + ' ago, ' + thread.unread + (thread.unread === 1 ? ' unread message' : ' unread messages')}</Text>
              </View>
              <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 7, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 12.5, color: c.white }}>{thread.unread}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 21, color: c.ink }}>{'“' + thread.last + '”'}</Text>
            {thread.flag ? <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.amber }}>{thread.flag}</Text> : null}
            <Button label={'Reply to ' + first} height={44} onPress={() => router.push('/thread/' + m.id)} />
            <CardEdge radius={22} from="#4C82F7" to="#4C82F7" fromOpacity={0.9} toOpacity={0.12} width={1.5} />
          </View>
        ) : thread ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Last message from ' + first + ', open chat'} onPress={() => router.push('/thread/' + m.id)} style={{ marginTop: 16, minHeight: 56, borderRadius: 20, backgroundColor: c.card, overflow: 'hidden', paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <MessageSquare size={18} color={c.muted} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{'“' + thread.last + '”'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Last message, {thread.time + (thread.time.length > 3 ? '' : ' ago')}</Text>
            </View>
            <ChevronRight size={18} color={c.muted} />
            <CardEdge radius={20} />
          </Pressable>
        ) : null}

        <View {...L('activity')}>
          <ActivityWeek m={m} first={first} />
        </View>

        <View {...L('goal')}>
          <H>Goal</H>
          {pt || m.goalDone > 0 ? (
            <Card pad={16}>
              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink }}>{m.goal}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{m.goalLine.replace(m.goal + ', ', '')}, by 30 Nov</Text>
                  </View>
                  <Text style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: c.ink }}>{Math.round(m.goalDone * 100)}%</Text>
                </View>
                <ProgressBar value={m.goalDone} height={8} />
                {pt ? (
                  <View style={{ flexDirection: 'row', marginTop: 4 }}>
                    {[
                      { v: m.left + ' of ' + m.total, l: 'Sessions left' },
                      { v: '1 of 4', l: 'This week' },
                      { v: act.streakWeeks + (act.streakWeeks === 1 ? ' week' : ' weeks'), l: 'Streak' },
                    ].map((x, i) => (
                      <View key={x.l} style={{ flex: 1, alignItems: 'center', gap: 2, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{x.v}</Text>
                        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{x.l}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </Card>
          ) : (
            <Empty title="No goal set" line={'Set a goal so ' + first + ' has a target to work towards.'} buttons={[{ label: 'Set a goal', kind: 'accent', onPress: () => showToast('Goal editor is next') }]} />
          )}
        </View>

        {/* Assessments: every test with the value before and now, how many improved, and when the next one is */}
        {assessed ? (
          <View {...L('body')}>
            <H>Body composition</H>
            <Pressable onPress={() => router.push(('/body/' + m.id) as never)} accessibilityRole="button" accessibilityLabel={'Body composition, BMI ' + bmi.toFixed(1) + ', open'}>
              <Card pad={16}>
                <View style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {[{ k: 'Height', v: m.heightCm + ' cm' }, { k: 'Weight', v: m.weightKg.toFixed(1) + ' kg' }, { k: 'Body fat', v: 24.5 + (m.age % 4) / 2 + '%' }].map((x) => (
                      <View key={x.k} style={{ flex: 1, borderRadius: 16, backgroundColor: c.surface2, padding: 12, gap: 2 }}>
                        <Text style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}>{x.k}</Text>
                        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{x.v}</Text>
                      </View>
                    ))}
                  </View>
                  <BmiBar bmi={bmi} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.accent }}>See the full composition</Text>
                    <ChevronRight size={16} color={c.accent} />
                  </View>
                </View>
              </Card>
            </Pressable>
          </View>
        ) : null}

        <View {...L('plans')}>
          <H>Plans</H>
          {m.plan ? (
            <View style={{ gap: 12 }}>
              <Card pad={16}>
                <View style={{ gap: 12 }}>
                  {reqFor('Workout plan') ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Change requested on this plan, open" onPress={() => setChangeFor('workout')} style={{ minHeight: 40, borderRadius: 14, backgroundColor: c.warnFill, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ArrowLeftRight size={15} color={c.amber} />
                      <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 13, color: c.amber }}>{first} asked for a change</Text>
                      <ChevronRight size={16} color={c.amber} />
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => router.push(('/plan/fat4?m=' + m.id) as never)} accessibilityRole="button" accessibilityLabel={'Workout plan, ' + workoutName + ', week ' + m.week + ' of ' + m.weeks + ', open'} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                      <Dumbbell size={22} color={c.accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{workoutName}</Text>
                      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Workout plan</Text>
                    </View>
                    <ChevronRight size={20} color={c.muted} />
                  </Pressable>
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.ink }}>Week {m.week} of {m.weeks}</Text>
                      <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{Math.round((m.week / m.weeks) * 100)}% through</Text>
                    </View>
                    <ProgressBar value={m.week / m.weeks} height={8} />
                  </View>
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.ink }}>This week</Text>
                      <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>1 of {days.length} workouts</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {days.map((_, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < 1 ? c.good : c.track }} />)}
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Calendar size={15} color={c.accent} />
                    <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: c.muted }}>Next: <Text style={{ color: c.ink, fontFamily: font.geist600 }}>Thursday, Legs</Text></Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Button label="Edit plan" kind="dark" height={44} flex onPress={() => editSteps('workout')} />
                    <Button label="Change plan" kind="dark" height={44} flex onPress={() => setChangeFor('workout')} />
                  </View>
                </View>
                <CardEdge radius={24} />
              </Card>

              <Card pad={16}>
                <View style={{ gap: 12 }}>
                  {reqFor('Diet plan') ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Change requested on this plan, open" onPress={() => setChangeFor('diet')} style={{ minHeight: 40, borderRadius: 14, backgroundColor: c.warnFill, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ArrowLeftRight size={15} color={c.amber} />
                      <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 13, color: c.amber }}>{first} asked for a change</Text>
                      <ChevronRight size={16} color={c.amber} />
                    </Pressable>
                  ) : null}
                  <Pressable onPress={() => router.push(('/plan/bal18?m=' + m.id) as never)} accessibilityRole="button" accessibilityLabel={'Diet plan, ' + dietName + ', open'} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                      <Utensils size={22} color={c.good} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{dietName}</Text>
                      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Diet plan, 4 meals</Text>
                    </View>
                    <ChevronRight size={20} color={c.muted} />
                  </Pressable>
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.ink }}>Eaten today</Text>
                      <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{act.meals.kcal.toLocaleString('en-IN')} of 1,800 kcal</Text>
                    </View>
                    <ProgressBar value={Math.min(1, act.meals.kcal / 1800)} height={8} color={c.good} />
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Check size={15} color={c.good} />
                    <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: c.muted }}>Followed <Text style={{ color: c.ink, fontFamily: font.geist600 }}>6 of the last 7 days</Text></Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Button label="Edit plan" kind="dark" height={44} flex onPress={() => editSteps('diet')} />
                    <Button label="Change plan" kind="dark" height={44} flex onPress={() => setChangeFor('diet')} />
                  </View>
                </View>
                <CardEdge radius={24} />
              </Card>
            </View>
          ) : (
            <Empty title="No plan yet" line="Give a plan now. It does not need a PT pack." buttons={[{ label: 'Draft with AI', kind: 'accent', onPress: () => router.push(('/draft?m=' + m.id) as never) }, { label: 'Create by hand', onPress: () => router.push('/plan/new') }]} />
          )}
        </View>

        <View {...L('sessions')}>
          <H action={pt ? 'All sessions' : undefined} onAction={() => router.push(('/sessions/' + m.id) as never)}>{pt ? 'Sessions' : 'Visits'}</H>
          {pt ? (
            <View>
              <Card pad={0}>
                <Pressable accessibilityRole="button" accessibilityLabel={'Sessions, ' + markedDone + ' of ' + packTotal + ' done, open all sessions'} onPress={() => router.push(('/sessions/' + m.id) as never)} style={{ padding: 16, gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                    <View>
                      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>PT pack</Text>
                      <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 31, letterSpacing: -0.5, color: c.ink }}>{markedDone} of {packTotal} done</Text>
                    </View>
                    <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{packLeft} left</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {Array.from({ length: packTotal }, (_, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < markedDone - ps.pendingCount ? c.good : i < markedDone ? c.amber : c.track }} />)}
                  </View>
                  {ps.pendingCount ? <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.amber }}>{ps.pendingCount === 1 ? '1 session is waiting for ' + first + ' to accept' : ps.pendingCount + ' sessions are waiting for ' + first + ' to accept'}</Text> : null}
                </Pressable>
                {upcoming[0] ? (
                  <View style={{ minHeight: 72, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 20, color: c.accent }}>{upcoming[0].no}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Next session</Text>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{upcoming[0].focus}</Text>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{upcoming[0].when}</Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel={'Mark session ' + upcoming[0].no + ' done'} onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, backgroundColor: c.white, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Check size={15} color={c.dark} />
                      <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: c.dark }}>Mark done</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={{ paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: 1, borderTopColor: c.line }}>
                    <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>No more sessions in this pack. Talk to {first} about renewing.</Text>
                  </View>
                )}
                {markedList[0] ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Last marked session, open all sessions" onPress={() => router.push(('/sessions/' + m.id) as never)} style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: markedList[0].waiting ? c.warnFill : c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
                      <Check size={13} color={markedList[0].waiting ? c.amber : c.good} />
                    </View>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>Last marked: Session {markedList[0].no}{markedList[0].skipped ? ' skipped' : markedList[0].waiting ? ', waiting for ' + first : ''}, {markedList[0].when}</Text>
                    <ChevronRight size={18} color={c.muted} />
                  </Pressable>
                ) : null}
                <CardEdge radius={24} />
              </Card>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
              {[{ id: 'v1', title: 'Checked in', date: 'Today', ex: '6:12 PM' }, { id: 'v2', title: 'Checked in', date: 'Wed 24 Nov', ex: '7:40 AM' }, { id: 'v3', title: 'Checked in', date: 'Mon 22 Nov', ex: '7:05 AM' }].map((v) => (
                <View key={v.id} style={{ width: 188, borderRadius: 20, backgroundColor: c.card, padding: 16, gap: 12, overflow: 'hidden' }}>
                  <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
                    <Check size={16} color={c.good} />
                  </View>
                  <View style={{ gap: 2 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{v.title}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{v.date}</Text>
                    <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.accent }}>{v.ex}</Text>
                  </View>
                  <CardEdge radius={20} />
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        <View {...L('progress')}>
          <H>Progress</H>
          {pt ? (
            <Card pad={0}>
              {trends.map((t, i, arr) => (
                <Pressable
                  key={t.k}
                  onPress={() => router.push(('/trend/' + (t.k === 'Lifts and PRs' ? 'lifts' : t.k.toLowerCase()) + '?m=' + m.id) as never)}
                  accessibilityRole="button"
                  accessibilityLabel={t.k + ', ' + t.value + ', open details'}
                  style={{ minHeight: 72, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: c.line }}
                >
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{t.k}</Text>
                    <Text numberOfLines={2} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: t.tone === 'good' ? c.good : c.amber }}>{t.delta}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.value}</Text>
                    <Sparkline data={t.data} w={64} h={24} />
                  </View>
                  <ChevronRight size={18} color={c.muted} />
                </Pressable>
              ))}
              {/* steps are not a trend above, so they sit here */}
              <View style={{ minHeight: 72, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Steps</Text>
                  <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{'Today, of ' + act.steps.of.toLocaleString('en-IN')}</Text>
                </View>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{act.steps.v.toLocaleString('en-IN')}</Text>
              </View>
            </Card>
          ) : (
            <Card pad={0}>
              {[
                { k: 'Weight', value: act.weight.v, delta: act.weight.note, to: 'weight' },
                { k: 'Water', value: act.water.v + ' L', delta: 'Today, of ' + act.water.of + ' L', to: 'water' },
                { k: 'Steps', value: act.steps.v.toLocaleString('en-IN'), delta: 'Today, of ' + act.steps.of.toLocaleString('en-IN'), to: '' },
                { k: 'Diet', value: act.meals.of ? act.meals.done + ' of ' + act.meals.of + ' meals' : 'No plan', delta: act.meals.of ? act.meals.kcal.toLocaleString('en-IN') + ' kcal today' : 'Diet plan not given', to: 'diet' },
                { k: 'Attendance', value: act.visitsMonth + ' visits', delta: 'This month, last visit ' + act.lastVisit, to: 'attendance' },
              ].map((r, i, arr) => (
                <Pressable
                  key={r.k}
                  disabled={!r.to}
                  onPress={() => router.push(('/trend/' + r.to + '?m=' + m.id) as never)}
                  accessibilityRole="button"
                  accessibilityLabel={r.k + ', ' + r.value + ', ' + r.delta}
                  style={{ minHeight: 72, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: c.line }}
                >
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.k}</Text>
                    <Text numberOfLines={2} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{r.delta}</Text>
                  </View>
                  <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{r.value}</Text>
                  {r.to ? <ChevronRight size={18} color={c.muted} /> : <View style={{ width: 18 }} />}
                </Pressable>
              ))}
              <CardEdge radius={24} />
            </Card>
          )}
        </View>

        {assessed ? (
          <View {...L('muscles')}>
            <H>Muscles trained</H>
            <Card pad={16}>
              <View style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Hard sets this week against the weekly target</Text>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{MUSCLES.filter((x) => x.v > 0).length} of {MUSCLES.length}</Text>
                </View>
                {MUSCLES.map((x, i) => (
                  <View key={x.k} style={{ paddingVertical: 12, gap: 8, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{x.k}</Text>
                      {x.v > 0 ? (
                        <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.muted }}><Text style={{ color: c.good, fontFamily: font.geist600 }}>{x.v}</Text> / {x.t} sets</Text>
                      ) : (
                        <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: c.amber, justifyContent: 'center' }}>
                          <Text style={{ fontFamily: font.geist500, fontSize: 12, color: c.amber }}>Not trained</Text>
                        </View>
                      )}
                    </View>
                    <Blocks v={x.v} t={x.t} />
                  </View>
                ))}
              </View>
              <CardEdge radius={24} />
            </Card>
          </View>
        ) : null}

        <View {...L('assess')}>
          <H action={assessed ? 'History' : undefined} onAction={() => router.push(('/assessments/' + m.id) as never)}>Assessments</H>
          {assessed ? (
            <Card pad={0}>
              <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View>
                  <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>Assessment 2</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>30 Oct 2026, against Assessment 1</Text>
                </View>
                <View style={{ height: 30, borderRadius: 15, paddingHorizontal: 12, backgroundColor: c.goodFill, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, color: c.good }}>{improved} of {tests.length} improved</Text>
                </View>
              </View>
              {tests.map((t) => {
                const delta = Math.round((t.now - t.before) * 10) / 10;
                const good = t.better === 'down' ? delta < 0 : delta > 0;
                const same = delta === 0;
                return (
                  <View key={t.name} style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{t.name}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{t.before}</Text>
                    <ChevronRight size={14} color={c.muted} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{t.now} {t.unit}</Text>
                    <View style={{ minWidth: 64, height: 24, borderRadius: 12, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: same ? c.muteFill : good ? c.goodFill : c.warnFill }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 11.5, color: same ? c.muted : good ? c.good : c.amber }}>
                        {same ? 'Same' : (delta < 0 ? 'Down ' : 'Up ') + Math.abs(delta)}
                      </Text>
                    </View>
                  </View>
                );
              })}
              <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: due ? 'rgba(242,179,91,0.16)' : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                  <Calendar size={18} color={due ? c.amber : c.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Next assessment</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: due ? c.amber : c.muted }}>{due ? 'Due ' + due.day + ' ' + due.month + ', ' + due.status.toLowerCase() : '27 Nov 2026'}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel="Reassess" onPress={() => showToast('Assessment entry is next')} style={{ height: 40, borderRadius: 20, paddingHorizontal: 18, backgroundColor: c.btn, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.white }}>Reassess</Text>
                </Pressable>
              </View>
              <CardEdge radius={24} />
            </Card>
          ) : (
            <Empty title="No assessment yet" line={'Record ' + first + '’s first assessment to start tracking progress.'} buttons={[{ label: 'Start assessment', kind: 'accent', onPress: () => showToast('Assessment entry is next') }]} />
          )}
        </View>

        {/* Shared pictures: a before and after comparison first, then the rest as a strip. The member's pictures stay in the member's own private view, so a tile shows the pose, the date and a lock. */}
        {assessed ? (
          <View {...L('pictures')}>
            <H>Shared pictures</H>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: -6, marginBottom: 12 }}>{PICS.length + ' pictures, only what ' + first + ' chose to share'}</Text>
            {allPics ? (
              <View style={{ marginHorizontal: -16 }} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
                {Array.from({ length: Math.ceil(PICS.length / 2) }, (_, r) => (
                  <HangingRow key={r} cardW={Math.floor((rowW - 32 - 14) / 2)} items={PICS.slice(r * 2, r * 2 + 2).map((p, k) => ({ pose: p[0], date: p[1], uri: picUris[r * 2 + k], onPress: () => openPic(picUris[r * 2 + k]) }))} />
                ))}
              </View>
            ) : (
              <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onRailScroll} style={{ marginHorizontal: -16, flexGrow: 0 }}>
                <HangingRow sway={sway} cardW={158} items={PICS.slice(0, 5).map((p, k) => ({ pose: p[0], date: p[1], uri: picUris[k], onPress: () => openPic(picUris[k]) }))} />
              </Animated.ScrollView>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={allPics ? 'Show fewer pictures' : 'View all ' + PICS.length + ' pictures'} onPress={() => setAllPics((v) => !v)} style={{ height: 46, borderRadius: 16, marginTop: 12, paddingHorizontal: 20, alignSelf: 'stretch', backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{allPics ? 'Show fewer' : 'View all ' + PICS.length}</Text>
              <ChevronRight size={16} color={c.muted} style={{ transform: [{ rotate: allPics ? '-90deg' : '0deg' }] }} />
            </Pressable>
          </View>
        ) : null}
      </ScrollView>


      <Sheet visible={!!changeFor} onClose={() => setChangeFor(null)}>
        <SheetTitle title={changeFor === 'diet' ? 'Change the diet plan' : 'Change the workout plan'} sub={'For ' + m.name} onClose={() => setChangeFor(null)} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 8 }}>
          {changeFor && reqFor(changeFor === 'diet' ? 'Diet plan' : 'Workout plan') ? (
            <View style={{ borderRadius: 16, backgroundColor: c.warnFill, padding: 12, gap: 2 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, color: c.amber }}>{first + ' asked'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.ink }}>{'“' + reqFor(changeFor === 'diet' ? 'Diet plan' : 'Workout plan')!.quote + '”'}</Text>
            </View>
          ) : null}
          {plans.filter((p) => p.kind === (changeFor === 'diet' ? 'diet' : 'workout')).map((p) => {
            const current = (changeFor === 'diet' ? dietName : workoutName) === p.name;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                accessibilityLabel={p.name + ', ' + p.meta + (current ? ', current plan' : '')}
                onPress={() => {
                  setAssigned((x) => ({ ...x, [changeFor === 'diet' ? 'diet' : 'workout']: p.id }));
                  setChangeFor(null);
                  showToast((changeFor === 'diet' ? 'Diet plan' : 'Workout plan') + ' changed to ' + p.name + '. ' + first + ' sees it now');
                }}
                style={{ minHeight: 64, borderRadius: 18, backgroundColor: current ? c.accentFill : c.surface2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{p.name}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.meta + ', ' + p.status.toLowerCase()}</Text>
                </View>
                {current ? <Check size={18} color={c.accent} /> : null}
              </Pressable>
            );
          })}
          <Button label="Create a new plan" kind="dark" height={52} onPress={() => { setChangeFor(null); router.push(('/plan/new?kind=' + (changeFor === 'diet' ? 'diet' : 'workout') + '&m=' + m.id) as never); }} />
        </ScrollView>
      </Sheet>

      <PageHeader
        title={scrolled ? m.name : undefined}
        person={scrolled ? { name: m.name } : undefined}
        extra={scrolled ? 64 : 0}
        onMore={scrolled ? undefined : () => showToast('More options are next')}
        right={scrolled ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <GlassBtn label={'Message ' + first} onPress={() => router.push('/thread/' + m.id)}><MessageSquare size={20} color={c.ink} /></GlassBtn>
            <GlassBtn label={'Call ' + first} onPress={() => showToast('Calling ' + m.name)}><Phone size={20} color={c.ink} /></GlassBtn>
          </View>
        ) : undefined}
      />
      {scrolled ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: top + 8 + 56 + 12, zIndex: 30 }}>
          <View style={{ paddingHorizontal: 16 }}>
            <ChipRow items={sections} active={active} onPick={jump} />
          </View>
        </View>
      ) : null}
      <BottomAction>
        {pt ? (
          <Button label={done[m.id] ? 'Session marked done' : 'Mark session ' + ((m.total ?? 12) - (m.left ?? 0) + 1) + ' done'} height={56} icon={<Check size={18} color="#fff" />} disabled={done[m.id]} onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)} />
        ) : (
          <Button label="Invite to a PT pack" height={56} icon={<UserPlus size={18} color="#fff" />} onPress={() => showToast('Invite sent to ' + m.name)} />
        )}
      </BottomAction>
    </View>
  );
}
