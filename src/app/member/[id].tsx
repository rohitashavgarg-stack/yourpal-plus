import React, { useEffect, useRef, useState } from 'react';
import { AttendanceCard } from '@/features/member/AttendanceCard';
import { Segmented } from '@/ui/Segmented';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, Stop } from 'react-native-svg';
import Animated, { Easing, SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, Cake, Calendar, ChevronDown, Camera, Check, ChevronRight, ClipboardList, Droplet, Dumbbell, Footprints, Moon, UtensilsCrossed, Lock, MapPin, Mars, MessageSquare, Phone, PersonStanding, Scale, Sparkles, Pencil, Library, UserPlus, Utensils, Venus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, memberPlanKey, useStore } from '@/state/store';
import { floorGroups, plans, reassessments, requests, sessions, threads, trends } from '@/mock/data';
import { improvedCount, isBetter, testsFor } from '@/mock/assessments';
import { activityFor, genderOf } from '@/mock/activity';
import { ActivityCards, dayLogFor } from '@/components/DailyLog';
import { AssessmentHistoryBody } from '@/components/AssessmentHistory';
import { packSessions } from '@/mock/packSessions';
import { Avatar, Button, Card, ChipRow, Pill, ProgressBar, Sparkline, Txt } from '@/ui/primitives';
import { BottomAction, GlassBtn, PageHeader } from '@/ui/Shell';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { CardEdge, GlassBackdrop, SoftGlow } from '@/ui/Glass';
import { AddPhotoSheet } from '@/components/AddPhotoSheet';
import { useMemberPhotos } from '@/state/memberPhotos';
import { haptic } from '@/ui/haptic';
import { ContextMenu } from '@/ui/ContextMenu';
import { BmiBar } from '@/ui/BmiBar';
import { BodyHero } from '@/components/BodyHero';
import { sharedPhotos } from '@/mock/photos';
import { MemberHeader, usePictureTint } from '@/features/member/MemberHeader';
import { BadgesCard } from '@/features/member/BadgesCard';
import { MoreRows } from '@/features/member/MoreRows';
import { OverviewGoal } from '@/features/member/OverviewGoal';
import { FitnessScore } from '@/features/member/FitnessScore';
import { CaloriesWeek, RecentDays } from '@/features/member/ActivityExtras';
import { type TrendKey, LiftsCard, MeasCard, MusclesCard, StreakCard, TrendCard as KeyTrendCard, keyTrendsFor, progressOrderFor, TrendRows, TrendList, otherTrendsFor } from '@/features/member/TrendCards';
import { STAGE_OF_PANEL, storyFor } from '@/mock/memberStory';

// The member page, kept lean: who they are, the goal, the assessments, the plans, the sessions and the progress.
const sections = [
  { key: 'overview', label: 'Overview' },
  { key: 'activity', label: 'Activity' },
  { key: 'progress', label: 'Progress' },
  { key: 'plans', label: 'Plans' },
];
const DAYS = ['1', '2', '3', '4', '5', '6', '7'];

// The pictures the member shared, newest first: the pose and the day. A set is one day's front, side and back, and hangs on its own thread.
const PICS = [['Front', '20 Nov'], ['Side', '20 Nov'], ['Back', '20 Nov'], ['Front', '20 Oct'], ['Side', '20 Oct'], ['Back', '20 Oct'], ['Front', '20 Sep'], ['Side', '20 Sep'], ['Back', '20 Sep']];
const PIC_SETS = PICS.reduce<{ date: string; idx: number[] }[]>((out, p, i) => { const g = out.find((x) => x.date === p[1]); if (g) g.idx.push(i); else out.push({ date: p[1], idx: [i] }); return out; }, []);
// The shared pictures hang from one thin wavy thread that runs the whole row, like a wall of prints: each card has a hole at the top where the thread passes behind it, and hangs a little crooked.
const TILT = [-1.4, 1, -0.7, 1.3, -1.1, 0.8, -0.9, 1.2, -0.6];
const threadY = (x: number) => { 'worklet'; return 22 + 9 * Math.sin(x / 38 + 0.6); };
function HangCard({ it, left, top, cardW, imgH, tilt, k, sway, scrollX }: { it: { pose: string; date: string; uri: string; onPress: () => void }; left: number; top: number; cardW: number; imgH: number; tilt: number; k: number; sway?: SharedValue<number>; scrollX?: SharedValue<number> }) {
  // hangs crooked by its own tilt, and swings a little against the scroll (each card a touch differently).
  // In the sliding row the thread stays still, so the card rides up and down the wave as it slides along it and its hole stays on the thread.
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: scrollX ? threadY(left + cardW / 2 - scrollX.value) - threadY(left + cardW / 2) : 0 }, { rotate: tilt + (sway ? sway.value * k : 0) + 'deg' }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: cardW, transformOrigin: '50% 9.5px' } as never, st]}>
      <Pressable accessibilityRole="button" accessibilityLabel={it.pose + ' picture, ' + it.date} onPress={it.onPress} style={{ width: cardW, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', padding: 12 }}>
        {scrollX ? <View style={{ position: 'absolute', top: 4, left: cardW / 2 - 5.5, width: 9, height: 9, borderRadius: 5, backgroundColor: c.bg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }} /> : null}
        <Image source={{ uri: it.uri }} resizeMode="cover" style={{ width: '100%', height: imgH, marginTop: 8, borderRadius: 12, backgroundColor: c.surface2 }} />
        <Text style={{ marginTop: 10, fontFamily: font.geist600, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: c.ink }}>{it.pose}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{it.date}</Text>
      </Pressable>
    </Animated.View>
  );
}
function HangingRow({ items, cardW, sway, scrollX }: { items: { pose: string; date: string; uri: string; onPress: () => void }[]; cardW: number; sway?: SharedValue<number>; scrollX?: SharedValue<number> }) {
  const gap = 14, pad = 16;
  const imgH = Math.round((cardW - 24) / 0.95);
  const total = pad * 2 + items.length * cardW + (items.length - 1) * gap;
  let d = 'M0 ' + threadY(0).toFixed(1);
  for (let x = 6; x <= total; x += 6) d += ' L' + x + ' ' + threadY(x).toFixed(1);
  return (
    <View style={{ width: total, height: 34 + imgH + 24 + 10 + 44 + 16 }}>
      {items.map((it, i) => {
        const left = pad + i * (cardW + gap);
        return <HangCard key={i} it={it} left={left} top={threadY(left + cardW / 2) - 9.5} cardW={cardW} imgH={imgH} tilt={TILT[i % TILT.length]} k={0.8 + (i % 3) * 0.25} sway={sway} scrollX={scrollX} />;
      })}
      {/* the thread runs in front of the cards, through each hole, so it is one unbroken line from end to end */}
      {scrollX ? null : (
        <Svg width={total} height={44} style={{ position: 'absolute', top: 0, left: 0, zIndex: 5 }} pointerEvents="none">
          {items.map((_, i) => { const cx = pad + i * (cardW + gap) + cardW / 2; return <Circle key={i} cx={cx} cy={threadY(cx)} r={5.5} fill={c.bg} stroke="rgba(255,255,255,0.18)" strokeWidth={1} />; })}
          <Path d={d} stroke="rgba(255,255,255,0.5)" strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </Svg>
      )}
    </View>
  );
}
function H({ children, action, onAction, big }: { children: string; action?: string; onAction?: () => void; big?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 28, marginBottom: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{children}</Text>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action + ' ' + children} onPress={onAction} hitSlop={8} style={{ height: big ? 44 : 32, borderRadius: big ? 22 : 16, paddingHorizontal: big ? 20 : 14, backgroundColor: c.surface2, justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: big ? 15 : 13, lineHeight: big ? 21 : 18, color: c.accent }}>{action}</Text>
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

// The four tabs of the page: they share the width, so none is cut off.
// One trend as its own card: what it is, the verdict, the number now, the change, and the five weekly points as a line with dots, a soft fill under it and the target as a dashed line.
// A dot inside the target band is green and one outside it is grey (never amber or red), like the member app.
const TREND_LOOK: Record<string, { good: string; warn: string; target?: number; band?: [number, number]; targetLabel?: string; fmt: (n: number) => string }> = {
  Weight: { good: 'Ahead', warn: 'Behind', fmt: (n) => n.toFixed(1) + ' kg' },
  Consistency: { good: 'On track', warn: 'Behind', target: 4, targetLabel: 'Plan 4', fmt: (n) => String(Math.round(n)) },
  Diet: { good: 'On target', warn: 'Off target', target: 1800, band: [1620, 1980], targetLabel: 'Target 1,800', fmt: (n) => Math.round(n).toLocaleString('en-IN') },
  'Lifts and PRs': { good: 'New PR', warn: 'Behind', fmt: (n) => Math.round(n) + ' kg' },
  Water: { good: 'On target', warn: 'Low', target: 3, targetLabel: 'Target 3 L', fmt: (n) => n.toFixed(1) + ' L' },
  Attendance: { good: 'Steady', warn: 'Dropping', target: 4, targetLabel: 'Aim 4', fmt: (n) => String(Math.round(n)) },
};
function TrendCard({ t, onPress }: { t: { k: string; value: string; delta: string; tone: 'good' | 'warn'; data: number[] }; onPress: () => void }) {
  const [w, setW] = useState(0);
  const look = TREND_LOOK[t.k] ?? { good: 'On track', warn: 'Behind', fmt: (n: number) => String(n) };
  const col = t.tone === 'good' ? c.good : c.amber;
  const H = 96, padX = 8, padT = 14, padB = 10;
  const vals = look.target != null ? [...t.data, look.target] : t.data;
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const x = (i: number) => padX + (i * (w - padX * 2)) / (t.data.length - 1);
  const y = (v: number) => padT + (1 - (v - lo) / span) * (H - padT - padB);
  const line = t.data.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const area = line + ' L' + x(t.data.length - 1).toFixed(1) + ' ' + H + ' L' + x(0).toFixed(1) + ' ' + H + ' Z';
  const inBand = (v: number) => (look.band ? v >= look.band[0] && v <= look.band[1] : t.tone === 'good');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.k + ', ' + t.value + ', ' + t.delta + ', open details'} onPress={onPress}>
      <Card pad={16}>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{t.k}</Text>
            <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: t.tone === 'good' ? c.goodFill : 'rgba(242,184,75,0.16)' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 16, color: col }}>{t.tone === 'good' ? look.good : look.warn}</Text>
            </View>
          </View>
          <Text style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 34, letterSpacing: -0.6, color: c.ink }}>{t.value}</Text>
          <Text numberOfLines={2} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{t.delta}</Text>
        </View>
        <View style={{ marginTop: 12 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
          {w ? (
            <Svg width={w} height={H}>
              <Defs><SvgGrad id={'tg' + t.k.replace(/[^a-zA-Z]/g, '')} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={col} stopOpacity={0.28} /><Stop offset="1" stopColor={col} stopOpacity={0} /></SvgGrad></Defs>
              {look.target != null ? <Path d={'M' + padX + ' ' + y(look.target).toFixed(1) + ' L' + (w - padX) + ' ' + y(look.target).toFixed(1)} stroke={c.chipLine} strokeWidth={1.2} strokeDasharray="4 4" /> : null}
              <Path d={area} fill={'url(#tg' + t.k.replace(/[^a-zA-Z]/g, '') + ')'} />
              <Path d={line} fill="none" stroke={col} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
              {t.data.map((v, i) => (
                <Circle key={i} cx={x(i)} cy={y(v)} r={i === t.data.length - 1 ? 5 : 3.5} fill={inBand(v) ? col : c.muted} stroke={i === t.data.length - 1 ? c.bg : 'none'} strokeWidth={2} />
              ))}
            </Svg>
          ) : <View style={{ height: H }} />}
          {look.targetLabel && w ? <Text style={{ position: 'absolute', left: padX, top: Math.max(0, y(look.target as number) - 17), fontFamily: font.geist500, fontSize: 11, lineHeight: 15, color: c.muted }}>{look.targetLabel}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 11, lineHeight: 15, color: c.muted }}>{'4 weeks ago, ' + look.fmt(t.data[0])}</Text>
          <Text style={{ fontFamily: font.geist500, fontSize: 11, lineHeight: 15, color: c.ink }}>{'This week, ' + look.fmt(t.data[t.data.length - 1])}</Text>
        </View>
        <CardEdge radius={24} />
      </Card>
    </Pressable>
  );
}

function TabPills({ items, active, onPick, dots }: { items: { key: string; label: string }[]; active: string; onPick: (k: string) => void; dots?: Record<string, boolean> }) {
  // the same switcher as Day, Week, Month and Year on the trend pages
  const label = items.find((x) => x.key === active)?.label ?? '';
  return <Segmented items={items.map((x) => x.label)} value={label} dots={dots ? Object.fromEntries(items.map((x) => [x.label, !!dots[x.key]])) : undefined} onChange={(l) => { const k = items.find((x) => x.label === l)?.key; if (k) onPick(k); }} />;
}

// The cards that need the trainer, all of one size, in a row you swipe through. One card fills the width; more show a little of the next and dots below.
function AlertCards({ cards }: { cards: { key: string; tint: string; edge: string; node: React.ReactNode }[] }) {
  const [w, setW] = useState(0);
  const [i, setI] = useState(0);
  if (!cards.length) return null;
  const many = cards.length > 1;
  const cw = many ? Math.max(0, w - 32) : w;
  return (
    <View style={{ marginTop: 16 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <ScrollView horizontal scrollEnabled={many} showsHorizontalScrollIndicator={false} snapToInterval={cw + 12} decelerationRate="fast" scrollEventThrottle={32} onScroll={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / (cw + 12)))} contentContainerStyle={{ gap: 12 }}>
          {cards.map((x) => (
            <View key={x.key} style={{ width: cw, height: 72, borderRadius: 22, backgroundColor: x.tint, overflow: 'hidden', paddingVertical: 12, paddingLeft: 14, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {x.node}
              <CardEdge radius={22} from={x.edge} to={x.edge} fromOpacity={0.38} toOpacity={0.06} width={1} />
            </View>
          ))}
        </ScrollView>
      ) : null}
      {many ? (
        <View accessibilityLabel={'Card ' + (i + 1) + ' of ' + cards.length} style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 }}>
          {cards.map((x, k) => <View key={x.key} style={{ width: k === i ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: k === i ? c.ink : c.chipLine }} />)}
        </View>
      ) : null}
    </View>
  );
}

function MemberPageCurrent() {
  const { id, pick: pickParam } = useLocalSearchParams<{ id: string; pick?: string }>();
  const m = memberById(id as string);
  const { showToast, done, outcome, memberStage, memberJourney, setMemberJourney, fitnessView, achievements } = useStore();
  const ins = useSafeAreaInsets();
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [tab, setTab] = useState(pickParam ? 'plans' : 'overview'); // Attach on the Members list lands here with the list of created plans open
  const [scrolled, setScrolled] = useState(false);
  // the tab row in the page, and whether it has scrolled under the header (then the pinned copy shows and the one in the page hides, so there is only ever one)
  const tabsY = useRef(400);
  const [stuck, setStuck] = useState(false);
  const [allPics, setAllPics] = useState(false);
  const [addPhoto, setAddPhoto] = useState(false);
  const added = useMemberPhotos(m.id);
  const [rowW, setRowW] = useState(390);
  // the rail's swing: the faster it scrolls, the further the cards lean back, then they settle with a small wobble
  const sway = useSharedValue(0);
  const lastX = useSharedValue(0);
  const scrollX = useSharedValue(0);
  const [railW, setRailW] = useState(390);
  const onRailScroll = useAnimatedScrollHandler({
    onScroll: (e) => { scrollX.value = e.contentOffset.x; const v = e.contentOffset.x - lastX.value; lastX.value = e.contentOffset.x; sway.value = withTiming(Math.max(-7, Math.min(7, -v * 0.5)), { duration: 80 }); },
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
  const firstTime = !!due && due.kind === 'Assessment'; // never assessed: it is the first assessment, not a reassessment
  // the plan changes this member has asked for (a workout one, a diet one, or both), and the plans the trainer can switch them to
  const reqs = requests.filter((x) => x.memberId === m.id);
  const reqFor = (tag: string) => reqs.find((x) => x.tag === tag);
  const [changeFor, setChangeFor] = useState<null | 'workout' | 'diet'>(pickParam === 'diet' ? 'diet' : pickParam ? 'workout' : null);
  const [addFor, setAddFor] = useState<null | 'workout' | 'diet'>(null); // the way to give a first plan: AI, by hand or from the library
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
  // the plans this member followed before the ones they have now (sample dates until the real history arrives)
  const pastPlans = [
    ...plans.filter((p) => p.kind === 'workout' && p.name !== workoutName && p.status.startsWith('Given')).slice(0, 2).map((p, i) => ({ id: p.id, kind: p.kind, name: p.name, kindLabel: 'Workout plan', ended: ['12 Oct 2026', '21 Sep 2026'][i] })),
    ...plans.filter((p) => p.kind === 'diet' && p.name !== dietName && p.status.startsWith('Given')).slice(0, 1).map((p) => ({ id: p.id, kind: p.kind, name: p.name, kindLabel: 'Diet plan', ended: '30 Sep 2026' })),
  ];
  const thread = threads.find((x) => x.memberId === m.id);
  const tests = testsFor(m.weightKg, m.age % 4);
  const bmi = m.weightKg / Math.pow(m.heightCm / 100, 2);
  const improved = improvedCount(tests);

  const headTint = usePictureTint(m.name, m.id);
  const JOURNEY = ['New member', 'Assessed', 'All done'];
  const jStep = JOURNEY.indexOf(memberJourney); // -1: the member's own data
  // opening a member sets the side panel to where they really are: a new member with no assessment shows as New member, anyone else on their own data
  const ownStory = storyFor(m, STAGE_OF_PANEL[memberStage] ?? null);
  const ownNew = ownStory.stage === 'start' && !ownStory.steps[0]?.done;
  useEffect(() => { setMemberJourney(ownNew ? 'New member' : 'As the member is'); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.id]);
  const baseStory = storyFor(m, jStep >= 0 ? (jStep < 2 ? 'start' : 'track') : STAGE_OF_PANEL[memberStage] ?? null);
  const headStory = jStep >= 0 ? { ...baseStory, steps: baseStory.steps.map((x, i) => ({ ...x, done: jStep === 2 || i < jStep })) } : baseStory;
  // a member who has not had the first assessment gets the journey: the assessment and nothing else. Plans can be given at any time after it, from the Overview
  const journey = headStory.stage === 'start' && !headStory.steps[0]?.done;
  const onScroll = (y: number) => { setScrolled(y > 280); setStuck(y > tabsY.current - (top + 8 + 56 + 12) + 4); };
  // the page stays where it is when the tab changes; it does not jump back to the top
  const pick = (k: string) => { setTab(k); };
  const show = (k: string) => (tab === k ? undefined : { display: 'none' as const });

  // the alert cards built for the Overview; Progress shows the reassessment one and Plans the change requests (filled in as the Overview part renders, which comes first)
  let alerts: { key: string; tint: string; edge: string; node: React.ReactNode }[] = [];
  // a member who has gone quiet shows how long ago they were last in, the same words as on Home (Members to watch)
  const quietRow = floorGroups.find((g) => g.title === 'Gone quiet')?.rows.find((r) => r.memberId === m.id);
  const goalCard = (compact: boolean) => {
            const frac = Math.min(1, m.week / m.weeks);
            const gap = Math.round((m.goalDone - frac) * 100);
            const st = headStory.stage;
            const kgGap = Math.max(0.1, Math.round(Math.abs(m.goalDone - frac) * headStory.goalKg * 10) / 10);
            const kgLeft = Math.max(0, Math.round((headStory.goalKg - headStory.goalDoneKg) * 10) / 10);
            const daysLeft = Math.max(0, (m.weeks - m.week) * 7);
            const state = st === 'goal' ? 'goal' : st === 'away' ? 'away' : st === 'start' ? 'start' : st === 'behind' || (memberStage === 'Auto' && gap <= -3) ? 'behind' : m.goalDone >= 0.85 ? 'almost' : memberStage === 'Auto' && gap >= 3 ? 'ahead' : 'track';
            const behind = state === 'behind' || state === 'away';
            const seg = behind ? '#E8A33D' : '#2EE6A8';
            const PILLS: Record<string, { label: string; bg: string; fg: string; line: [string, string] }> = {
              goal: { label: 'Reached', bg: 'rgba(46,230,168,0.2)', fg: '#2EE6A8', line: ['Goal reached.', ' Set the next goal with ' + first + '.'] },
              away: { label: 'Away', bg: 'rgba(232,163,61,0.2)', fg: '#E8A33D', line: [headStory.reason + '.', ' Send ' + first + ' an easy session to come back to.'] },
              start: { label: 'Getting started', bg: 'rgba(255,255,255,0.16)', fg: '#F3F4F6', line: ['No readings yet.', ' The first weigh-in sets the pace.'] },
              behind: { label: 'Behind', bg: 'rgba(232,163,61,0.2)', fg: '#E8A33D', line: [kgGap + ' kg', ' behind the pace. ' + (headStory.reason || 'Review the diet and the week with ' + first + '.')] },
              almost: { label: 'Almost', bg: 'rgba(47,107,234,0.22)', fg: '#7FA6FF', line: [kgLeft + ' kg', ' to go, ' + daysLeft + ' days left.'] },
              ahead: { label: 'Ahead', bg: 'rgba(46,230,168,0.2)', fg: '#2EE6A8', line: [kgGap + ' kg', ' ahead of the pace. Keep the plan as it is.'] },
              track: { label: 'On track', bg: '#FFFFFF', fg: '#0E1116', line: ['On the pace', ' to reach it by 30 Nov.'] },
            };
            const pill = PILLS[state];
            const filled = Math.max(1, Math.round(36 * frac));
            const km = m.goalLine.replace(m.goal + ', ', '').match(/^([0-9.]+) of (.+)$/);
            return (
              <View style={{ borderRadius: 24, backgroundColor: '#1A1D22', borderWidth: 1, borderColor: '#3A3D48', padding: compact ? 14 : 16, gap: compact ? 8 : 12, overflow: 'hidden' }}>
                <View pointerEvents="none" style={{ position: 'absolute', right: -140, top: -170 }}><SoftGlow color={behind ? '#E8A33D' : '#2F6BEA'} size={340} opacity={behind ? 0.3 : 0.4} /></View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', columnGap: 8 }}>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={{ fontFamily: font.display, fontSize: compact ? 19 : 24, lineHeight: compact ? 26 : 32, letterSpacing: -0.24, color: '#F3F4F6' }}>{m.goal}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: compact ? 13 : 15, lineHeight: compact ? 18 : 20, color: 'rgba(243,244,246,0.8)' }}>by 30 Nov</Text>
                  </View>
                  <View style={{ flexShrink: 0, paddingVertical: 6, paddingHorizontal: 13, borderRadius: 999, backgroundColor: pill.bg }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: pill.fg }}>{pill.label}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 2 }}>
                  {Array.from({ length: 36 }, (_, i) => <View key={i} style={{ flex: 1, height: compact ? 8 : 14, borderRadius: compact ? 3 : 4, backgroundColor: i < filled ? seg : 'rgba(255,255,255,0.2)' }} />)}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 8 }}>
                  <Text style={{ flexShrink: 1, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: '#C3C7D0' }}>
                    <Text style={{ fontFamily: font.geist600, color: '#F3F4F6' }}>{km ? km[1] + ' kg lost' : m.goalLine.replace(m.goal + ', ', '')}</Text>{km ? ' of ' + km[2] : ''}
                  </Text>
                  <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: '#C3C7D0' }}>{Math.round(frac * 100) + '% of time used'}</Text>
                </View>
                <View style={{ marginHorizontal: compact ? -14 : -16, marginBottom: compact ? -14 : -16, marginTop: compact ? 2 : 0, paddingHorizontal: compact ? 14 : 16, paddingVertical: compact ? 10 : 14, backgroundColor: behind ? 'rgba(232,163,61,0.12)' : 'rgba(255,255,255,0.07)' }}><Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: '#C3C7D0' }}><Text style={{ fontFamily: font.geist400, color: behind ? '#E8A33D' : pill.fg === '#0E1116' ? '#F3F4F6' : pill.fg }}>{pill.line[0]}</Text>{pill.line[1]}</Text></View>
              </View>
            );

  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 0, paddingHorizontal: 16, paddingBottom: 200 }}>
        <View style={{ marginHorizontal: -16 }}>
          <MemberHeader centered={journey} m={m} tint={headTint} top={top} status={quietRow ? { text: quietRow.status, tone: quietRow.tone } : { text: act.checkedIn && act.checkInTime && m.status.tone === 'good' ? 'Checked in ' + act.checkInTime : m.status.label, tone: m.status.tone }} stats={[
            { value: String(headStory.streak.weeks), label: 'Streak', onPress: () => router.push(('/streak/' + m.id) as never) },
            pt && m.total != null && m.left != null ? { value: (m.total - m.left) + '/' + m.total, label: 'PT sessions', onPress: () => router.push(('/sessions/' + m.id) as never) } : { value: String(act.visitsMonth), label: 'Visits' },
            { value: String(headStory.prCount), label: 'PRs', onPress: () => router.push(('/prs/' + m.id) as never) },
          ]} />
        </View>

        {/* Message and Call sit under the header, above the cards and tabs; the round ones at the top show once you scroll past them */}
        <View style={{ marginTop: 28, flexDirection: 'row', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Message ' + first + (thread?.unread ? ', ' + thread.unread + ' unread' : '')} onPress={() => router.push(('/thread/' + m.id) as never)} style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.card, opacity: pressed ? 0.85 : 1, overflow: 'hidden' })}>
            <MessageSquare size={18} color={c.ink} />
            <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Message</Text>
            {thread?.unread ? <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 16, color: '#FFFFFF' }}>{thread.unread}</Text></View> : null}
            <CardEdge radius={24} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={'Call ' + first} onPress={() => showToast('Calling ' + m.name)} style={({ pressed }) => ({ flex: 1, height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.card, opacity: pressed ? 0.85 : 1, overflow: 'hidden' })}>
            <Phone size={18} color={c.ink} />
            <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Call</Text>
            <CardEdge radius={24} />
          </Pressable>
        </View>

        {journey ? (() => {
          // one open layout for every step: a soft glow, the icon, what to do now, and the main action floating at the bottom
          const i = Math.max(0, headStory.steps.findIndex((x) => !x.done));
          const Ic = i === 0 ? ClipboardList : i === 1 ? Dumbbell : Utensils;
          const title = i === 0 ? 'Start with ' + first + '’s assessment' : i === 1 ? 'Give ' + first + ' a workout plan' : 'Give ' + first + ' a diet plan';
          const body = i === 0 ? 'About 30 min. You check weight, waist, body fat, strength and mobility, then set ' + first + '’s goal.' : i === 1 ? first + '’s goal is set. Build a workout plan from the assessment, or pick one of your templates.' : first + ' has a workout plan. Build a diet plan, or pick one of your templates.';
          return (
            <View style={{ marginTop: 20, borderRadius: 28, backgroundColor: c.card, padding: 20, alignItems: 'center', gap: 12, overflow: 'hidden' }}>
              <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}><Ic size={26} color={c.accent} /></View>
              <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 27, letterSpacing: -0.4, color: c.ink, textAlign: 'center' }}>{title}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, textAlign: 'center' }}>{body}</Text>
              </View>
              <View style={{ alignSelf: 'stretch', marginTop: 8 }}>
                <Button label="Start assessment" kind="white" height={52} onPress={() => router.push(('/assess?m=' + m.id + '&kind=workout') as never)} />
              </View>
              <CardEdge radius={28} />
            </View>
          );
        })() : (<>
        <View style={{ marginTop: 8 }}>
        {/* What needs the trainer, as cards of one size you swipe through: the reassessment, each plan change asked for, and an unread message. */}
        {(() => {
          const cards: { key: string; tint: string; edge: string; node: React.ReactNode }[] = [];
          if (due) cards.push({ key: 'due', tint: 'rgba(242,153,74,0.1)', edge: '#F2994A', node: (
            <>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(242,153,74,0.18)', alignItems: 'center', justifyContent: 'center' }}><ClipboardList size={19} color="#F2994A" /></View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{firstTime ? 'Assessment' : due?.kind ?? 'Reassessment'}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: due.tone === 'warn' ? c.amber : c.muted }}>{'Due ' + due.day + ' ' + due.month + ', ' + due.status.charAt(0).toLowerCase() + due.status.slice(1)}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={firstTime ? 'Start assessment' : 'Reassess'} onPress={() => router.push(('/assess?m=' + m.id + '&kind=workout') as never)} style={{ height: 38, borderRadius: 19, paddingHorizontal: 16, backgroundColor: '#F2994A', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: '#1A1208' }}>{firstTime ? 'Assess' : 'Reassess'}</Text>
              </Pressable>
            </>
          ) });
          reqs.forEach((req) => cards.push({ key: req.id, tint: 'rgba(47,107,234,0.1)', edge: '#2F6BEA', node: (
            <>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(47,107,234,0.2)', alignItems: 'center', justifyContent: 'center' }}>{req.tag === 'Diet plan' ? <Utensils size={19} color={c.accent} /> : <Dumbbell size={19} color={c.accent} />}</View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{req.tag === 'Diet plan' ? 'Diet plan change asked' : 'Workout plan change asked'}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{first + ' asked ' + req.time + ' ago'}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Review" onPress={() => setChangeFor(req.tag === 'Diet plan' ? 'diet' : 'workout')} style={{ height: 38, borderRadius: 19, paddingHorizontal: 16, backgroundColor: '#2F6BEA', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: '#FFFFFF' }}>Review</Text>
              </Pressable>
            </>
          ) }));
          if (thread?.unread) cards.push({ key: 'msg', tint: 'rgba(47,107,234,0.1)', edge: '#2F6BEA', node: (
            <>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(47,107,234,0.2)', alignItems: 'center', justifyContent: 'center' }}><MessageSquare size={19} color={c.accent} /></View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{thread.unread + (thread.unread === 1 ? ' new message' : ' new messages')}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{'From ' + first}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={'Open messages from ' + first} onPress={() => router.push(('/thread/' + m.id) as never)} style={{ height: 38, borderRadius: 19, paddingHorizontal: 16, backgroundColor: '#2F6BEA', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: '#FFFFFF' }}>Reply</Text>
              </Pressable>
            </>
          ) });
          alerts = cards;
          return <AlertCards cards={cards} />;
        })()}
        </View>
        <View onLayout={(e) => (tabsY.current = e.nativeEvent.layout.y)} style={{ opacity: stuck ? 0 : 1, marginTop: 20 }}>
          <TabPills items={sections} active={tab} onPick={pick} dots={{ plans: reqs.length > 0 }} />
        </View>


        {fitnessView === 'Fitness score' && ['track', 'behind', 'away', 'goal'].includes(headStory.stage) ? <View style={show('overview')}><FitnessScore m={m} story={headStory} /></View> : null}
        <View style={show('overview')}>
          <H>{'How ' + first + ' is doing'}</H>
          {pt || m.goalDone > 0 || headStory.stage === 'start' ? (<OverviewGoal auto={memberStage === 'Auto'} onAssign={(k) => setAddFor(k)} m={m} story={headStory} onSetGoal={() => showToast('Goal editor is next')} />
          ) : (
            <Empty title="No goal set" line={'Set a goal so ' + first + ' has a target to work towards.'} buttons={[{ label: 'Set a goal', kind: 'accent', onPress: () => showToast('Goal editor is next') }]} />
          )}
        <View style={show('overview')}>
          <H>Trends</H>
          <TrendRows m={m} story={headStory} keys={[...keyTrendsFor(m), ...otherTrendsFor(m).slice(0, 2)]} />
        </View>
        </View>
        <View style={show('progress')}>
          <H>Goal</H>
          {pt || m.goalDone > 0 ? goalCard(true) : null}
          <View style={{ height: 12 }} />
          <H>Trends</H>
          <TrendRows m={m} story={headStory} keys={[...progressOrderFor(m).filter((k) => k !== 'lifts' && k !== 'meas') as TrendKey[], ...otherTrendsFor(m)]} />
          <View style={{ height: 12 }} />
          <MoreRows m={m} story={headStory} />
          
        </View>
        <View style={show('overview')}>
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
            <AttendanceCard m={m} />
          )}
        </View>
        <View style={show('overview')}>
          <H>Streak</H>
          <StreakCard m={m} story={headStory} />
          {achievements ? <><H>Achievements</H><BadgesCard m={m} story={headStory} /></> : null}
          {headStory.lifts.length ? <><H>Best lifts</H><LiftsCard m={m} story={headStory} /></> : null}
        </View>
        <View style={show('activity')}>
          <H>Activity</H>
          {m.plan ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: -6, marginBottom: 12 }}>{'What ' + first + ' logged, open a card to go through it day by day'}</Text> : null}
          <ActivityCards m={m} first={first} week={{ done: headStory.streak.weekDone, planned: headStory.planned }} goal={m.goal} onOpen={(k) => router.push(('/activity/' + k + '?m=' + m.id) as never)} />
        </View>
        <View style={[{ marginTop: 24 }, show('activity')]}>
          <Card pad={16}>
            {(() => {
              const wk = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => ({ l, n: 23 + i }));
              const todayI = 1;
              const meals = [4, Math.min(4, dayLogFor(m, 0).mealsDone), 0, 0, 0, 0, 0];
              const wDone = headStory.streak.weekDone;
              const isDone = (i: number) => i <= todayI && i < wDone;
              const stOf = (i: number) => (i < todayI ? dayLogFor(m, todayI - i).workout.state : null); // a past day's workout as logged: done, part, missed or rest
              const mealsOn = meals.reduce((x, y) => x + y, 0);
              const Stat = ({ icon, label, value, of }: { icon: React.ReactNode; label: string; value: number; of: number }) => (
                <View style={{ flex: 1, minWidth: 0, borderRadius: 16, backgroundColor: c.surface2, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 9 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>{icon}<Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{label}</Text></View>
                  <Text style={{ marginTop: 4, fontFamily: font.geist600, fontSize: 24, lineHeight: 29, color: c.ink }}>{value}<Text style={{ fontFamily: font.geist400, fontSize: 16, lineHeight: 20, color: c.muted }}>{'/' + of}</Text></Text>
                </View>
              );
              return (
                <View style={{ gap: 16 }}>
                  <View accessible accessibilityLabel={'This week: ' + wDone + ' of ' + headStory.planned + ' workouts, ' + mealsOn + ' of ' + (todayI + 1) * 4 + ' meals on plan'} style={{ gap: 14 }}>
                    <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 39, letterSpacing: -1.3, color: c.ink }}>This week</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Stat icon={<Dumbbell size={15} color={c.muted} />} label="Workouts" value={wDone} of={headStory.planned} />
                      <Stat icon={<UtensilsCrossed size={15} color={c.muted} />} label="Meals on plan" value={mealsOn} of={(todayI + 1) * 4} />
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {wk.map((x, i) => {
                      const today = i === todayI; const future = i > todayI; const ps = stOf(i); const done = ps ? ps === 'done' : isDone(i); const part = ps === 'part'; const missed = ps === 'missed';
                      return (
                        <View key={i} accessible accessibilityLabel={x.l + ' ' + x.n + (today ? ', today' : '')} style={{ flex: 1, alignItems: 'center', gap: 10, paddingTop: 8, paddingBottom: 10, borderRadius: 18, backgroundColor: today ? c.surface2 : 'transparent' }}>
                          <View style={{ height: 34, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted, opacity: future ? 0.6 : 1 }}>{x.l}</Text>
                            <Text style={{ fontFamily: today ? font.geist600 : font.geist400, fontSize: 15, lineHeight: 19, color: c.ink, opacity: future ? 0.45 : 1 }}>{x.n}</Text>
                          </View>
                          {done ? (
                            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><Check size={14} strokeWidth={3} color={c.bg} /></View>
                          ) : part ? (
                            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#E8A33D', overflow: 'hidden', alignItems: 'flex-start' }}><View style={{ width: 10, height: 20, backgroundColor: '#E8A33D' }} /></View>
                          ) : missed ? (
                            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#E8A33D' }} />
                          ) : !future && !today ? (
                            <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}><Moon size={15} color={c.muted} /></View>
                          ) : today ? (
                            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: c.ink }} />
                          ) : (
                            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.chipLine }} />
                          )}
                          <View style={{ width: 24, height: 24, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: 3 }}>
                            {[0, 1, 2, 3].map((k) => <View key={k} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: future ? c.surface2 : k < meals[i] ? c.good : c.surface3 }} />)}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                  <View accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><Check size={9} strokeWidth={3.5} color={c.bg} /></View>
                      <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>Workout</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: '#E8A33D', overflow: 'hidden' }}><View style={{ width: 5, height: 11, backgroundColor: '#E8A33D' }} /></View>
                      <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>Partly</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <View style={{ width: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
                        {[0, 1, 2, 3].map((k) => <View key={k} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: k < 3 ? c.good : c.surface3 }} />)}
                      </View>
                      <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>Meals on plan</Text>
                    </View>
                  </View>
                </View>
              );
            })()}
            <CardEdge radius={24} />
          </Card>
        </View>
        <View style={show('activity')}>
          <H>Calories, last 7 days</H>
          <CaloriesWeek m={m} />
          <H>Earlier days</H>
          <RecentDays m={m} onOpen={(back) => router.push(('/activity/workout?m=' + m.id + '&day=' + back) as never)} />
        </View>

        {assessed ? (
          <View style={show('progress')}>
            <H>Body composition</H>
            <Pressable onPress={() => router.push(('/body/' + m.id) as never)} accessibilityRole="button" accessibilityLabel={'Body composition, BMI ' + bmi.toFixed(1) + ', open'}>
              <Card pad={16}>
                <View style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    {[{ l: 'Weight', v: m.weightKg + ' kg' }, { l: 'BMI', v: bmi.toFixed(1) }, { l: 'Body fat', v: (24.5 + (m.age % 4) / 2).toFixed(1) + '%' }].map((x) => (
                      <View key={x.l} style={{ flex: 1 }}>
                        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{x.l}</Text>
                        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{x.v}</Text>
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

        <View style={show('plans')}>
          <AlertCards cards={alerts.filter((x) => x.key !== 'due' && x.key !== 'msg')} />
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
                      <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{m.weeks - m.week} weeks left</Text>
                    </View>
                    <ProgressBar value={m.week / m.weeks} height={8} />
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
                  <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.muted }}>Target <Text style={{ color: c.ink, fontFamily: font.geist600 }}>1,800 kcal a day</Text>, set by Coach Vikram</Text>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Button label="Edit plan" kind="dark" height={44} flex onPress={() => editSteps('diet')} />
                    <Button label="Change plan" kind="dark" height={44} flex onPress={() => setChangeFor('diet')} />
                  </View>
                </View>
                <CardEdge radius={24} />
              </Card>

              <Card pad={0}>
                <Text accessibilityRole="header" style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 4, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Past plans</Text>
                {pastPlans.map((p, i) => (
                  <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name + ', ' + p.kindLabel + ', ended ' + p.ended + ', open'} onPress={() => router.push(('/plan/' + p.id + '?m=' + m.id) as never)} style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>{p.kind === 'diet' ? <Utensils size={18} color={c.muted} /> : <Dumbbell size={18} color={c.muted} />}</View>
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{p.name}</Text>
                      <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.kindLabel + ', ended ' + p.ended}</Text>
                    </View>
                    <ChevronRight size={18} color={c.muted} />
                  </Pressable>
                ))}
                <CardEdge radius={24} />
              </Card>
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 22, color: c.muted }}>{first + ' can have a workout plan, a diet plan, or both. A PT pack is not needed.'}</Text>
              {([{ k: 'workout' as const, title: 'Workout plan', Icon: Dumbbell }, { k: 'diet' as const, title: 'Diet plan', Icon: Utensils }]).map((slot) => {
                const given = assigned[slot.k] ? plans.find((p) => p.id === assigned[slot.k])?.name : undefined;
                return (
                  <Card key={slot.k} pad={16}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><slot.Icon size={22} color={given ? c.good : c.accent} /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{slot.title}</Text>
                        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: given ? c.good : c.muted }}>{given ? given + ' given' : 'Not given yet'}</Text>
                      </View>
                      <Button label={given ? 'Change' : 'Add'} kind={given ? 'dark' : 'white'} height={44} onPress={() => setAddFor(slot.k)} style={{ minWidth: 84 }} />
                    </View>
                    <CardEdge radius={24} />
                  </Card>
                );
              })}
            </View>
          )}
        </View>


        {/* Assessments: every test with the value before and now, how many improved, and when the next one is */}


        <View style={show('progress')}>
          {assessed ? (
            <View style={{ marginTop: 20 }}><AssessmentHistoryBody id={m.id} /></View>
          ) : (
            <>
              <H>Assessments</H>
              <Empty title="No assessment yet" line={'Record ' + first + '’s assessment to start tracking progress.'} buttons={[{ label: 'Start assessment', kind: 'accent', onPress: () => router.push(('/assess?m=' + m.id + '&kind=workout') as never) }]} />
            </>
          )}
        </View>

        {/* Shared pictures: grouped by the day they were shared, one thread for each set (front, side, back). The member's pictures stay in the member's own private view. */}
        {assessed ? (
          <View style={show('progress')}>
            <H big action="Add photo" onAction={() => setAddPhoto(true)}>Shared pictures</H>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: -16, marginBottom: 12 }}>{PIC_SETS.length + ' sets shared by ' + first}</Text>
            {allPics ? (
              <View style={{ marginHorizontal: -16, gap: 8 }} onLayout={(e) => setRowW(e.nativeEvent.layout.width)}>
                {PIC_SETS.map((g) => (
                  <View key={g.date}>
                    <Text accessibilityRole="header" style={{ marginLeft: 16, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{g.date}</Text>
                    <HangingRow cardW={Math.floor((rowW - 32 - 28) / 3)} items={g.idx.map((i) => ({ pose: PICS[i][0], date: PICS[i][1], uri: picUris[i], onPress: () => openPic(picUris[i]) }))} />
                  </View>
                ))}
              </View>
            ) : (
              <>
                <View style={{ marginHorizontal: -16 }} onLayout={(e) => setRailW(e.nativeEvent.layout.width)}>
                  <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onScroll={onRailScroll} style={{ flexGrow: 0 }}>
                    <HangingRow scrollX={scrollX} sway={sway} cardW={158} items={PIC_SETS[0].idx.map((i) => ({ pose: PICS[i][0], date: PICS[i][1], uri: picUris[i], onPress: () => openPic(picUris[i]) }))} />
                  </Animated.ScrollView>
                  {/* the thread stays where it is, tied at both edges of the screen, while the cards slide along it */}
                  <Svg pointerEvents="none" width={railW} height={44} style={{ position: 'absolute', top: 0, left: 0, zIndex: 6 }}>
                    <Path d={(() => { let d = 'M0 ' + threadY(0).toFixed(1); for (let x = 6; x <= railW; x += 6) d += ' L' + x + ' ' + threadY(x).toFixed(1); return d; })()} stroke="rgba(255,255,255,0.5)" strokeWidth={1.6} strokeLinecap="round" fill="none" />
                  </Svg>
                </View>
              </>
            )}
            <Pressable accessibilityRole="button" accessibilityLabel={allPics ? 'Show only the latest set' : 'View all ' + PICS.length + ' pictures'} onPress={() => setAllPics((v) => !v)} style={{ height: 46, borderRadius: 16, marginTop: 12, paddingHorizontal: 20, alignSelf: 'stretch', backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{allPics ? 'Show latest set' : 'View all ' + PICS.length}</Text>
              <ChevronRight size={16} color={c.muted} style={{ transform: [{ rotate: allPics ? '-90deg' : '0deg' }] }} />
            </Pressable>
            {added.length ? (
              <View style={{ marginTop: 18, gap: 10 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Added by you</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
                  {added.map((p) => (
                    <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.pose + ' photo added by you'} onPress={() => openPic(p.uri)} style={{ width: 92, height: 120, borderRadius: 16, overflow: 'hidden', backgroundColor: c.surface2 }}>
                      <Image source={{ uri: p.uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
                      <View style={{ position: 'absolute', left: 6, bottom: 6, height: 22, borderRadius: 11, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: 'rgba(14,17,22,0.7)' }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 16, color: c.ink }}>{p.pose}</Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}
          </View>
        ) : null}
        </>)}
      </ScrollView>


      <AddPhotoSheet visible={addPhoto} onClose={() => setAddPhoto(false)} memberId={m.id} name={first} />

      <Sheet visible={!!addFor} onClose={() => setAddFor(null)}>
        <SheetTitle title={addFor === 'diet' ? 'Add a diet plan' : 'Add a workout plan'} sub={'For ' + m.name + '. Choose how to make it.'} onClose={() => setAddFor(null)} />
        <View style={{ paddingHorizontal: 16, paddingBottom: 24, gap: 8 }}>
          {([
            { t: 'Draft with AI', sub: 'Answer a few questions and the plan is written for you.', Icon: Sparkles, go: (k: string) => router.push(('/draft?m=' + m.id + '&kind=' + k) as never) },
            { t: 'Create by hand', sub: 'Build it yourself, step by step.', Icon: Pencil, go: (k: string) => router.push(('/plan/new?m=' + m.id + '&kind=' + k) as never) },
            { t: 'Pick from your plans', sub: 'Use a plan you already made.', Icon: Library, go: (k: string) => setChangeFor(k as 'workout' | 'diet') },
          ]).map((o) => (
            <Pressable key={o.t} accessibilityRole="button" accessibilityLabel={o.t + '. ' + o.sub} onPress={() => { const k = addFor ?? 'workout'; setAddFor(null); o.go(k); }} style={({ pressed }) => ({ minHeight: 72, borderRadius: 20, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? c.surface3 : c.surface2 })}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}><o.Icon size={22} color={c.accent} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{o.t}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{o.sub}</Text>
              </View>
              <ChevronRight size={18} color={c.muted} />
            </Pressable>
          ))}
        </View>
      </Sheet>

      <Sheet visible={!!changeFor} onClose={() => setChangeFor(null)}>
        <SheetTitle title={(m.plan || assigned[changeFor ?? 'workout'] ? 'Change the ' : 'Pick a ') + (changeFor === 'diet' ? 'diet plan' : 'workout plan')} sub={'For ' + m.name} onClose={() => setChangeFor(null)} />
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
          {!m.plan && !assigned[changeFor ?? 'workout'] ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Draft with AI" onPress={() => { const k = changeFor === 'diet' ? 'diet' : 'workout'; setChangeFor(null); router.push(('/draft?m=' + m.id + '&kind=' + k) as never); }} style={({ pressed }) => ({ height: 52, borderRadius: 26, overflow: 'hidden', opacity: pressed ? 0.9 : 1 })}>
              <LinearGradient colors={['#FF8FB8', '#E0509F', '#B04FD8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Sparkles size={18} color="#FFFFFF" />
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: '#FFFFFF' }}>Draft with AI</Text>
              </LinearGradient>
            </Pressable>
          ) : null}
          <Button label="Create a new plan" kind="dark" height={52} onPress={() => { setChangeFor(null); router.push(('/plan/new?kind=' + (changeFor === 'diet' ? 'diet' : 'workout') + '&m=' + m.id) as never); }} />
        </ScrollView>
      </Sheet>

      {/* Message and Call live only up here, beside the back button, on every scroll position */}
      <PageHeader
        extra={stuck ? 60 : 0}
        title={scrolled ? m.name : undefined}
        right={!scrolled ? undefined : (
          <>
            <View>
              <GlassBtn label={'Message ' + first + (thread?.unread ? ', ' + thread.unread + ' unread' : '')} onPress={() => router.push(('/thread/' + m.id) as never)}><MessageSquare size={20} color={c.ink} /></GlassBtn>
              {thread?.unread ? <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 15, color: '#FFFFFF' }}>{thread.unread}</Text></View> : null}
            </View>
            <GlassBtn label={'Call ' + first} onPress={() => showToast('Calling ' + m.name)}><Phone size={20} color={c.ink} /></GlassBtn>
          </>
        )}
      />
      {stuck && !journey ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: top + 8 + 56, zIndex: 30 }}>
          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            <TabPills items={sections} active={tab} onPick={pick} dots={{ plans: reqs.length > 0 }} />
          </View>
        </View>
      ) : null}
      {<BottomAction>
        {journey ? null : pt ? (
          <View style={{ minHeight: 76, borderRadius: 38, paddingLeft: 24, paddingRight: 10, paddingVertical: 10, backgroundColor: 'rgba(20,24,30,0.92)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{'Session ' + ((m.total ?? 12) - (m.left ?? 0) + 1)}</Text>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{(m.left ?? 0) + ' of ' + (m.total ?? 12) + ' left'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={done[m.id] ? 'Session marked done' : 'Mark done'} disabled={done[m.id]} onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)} style={{ height: 56, minWidth: 150, paddingHorizontal: 24, borderRadius: 28, backgroundColor: '#E6E9F0', alignItems: 'center', justifyContent: 'center', opacity: done[m.id] ? 0.6 : 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.dark }}>{done[m.id] ? 'Marked done' : 'Mark done'}</Text>
            </Pressable>
          </View>
        ) : (
          <Button label="Invite to a PT pack" kind="glassPrimary" height={56} icon={<UserPlus size={18} color={c.dark} />} onPress={() => showToast('Invite sent to ' + m.name)} />
        )}
      </BottomAction>}
    </View>
  );
}

// The demo panel (Member page, Version) picks the new page or the current one.
export default function MemberPage() {
  const { id, pick } = useLocalSearchParams<{ id: string; pick?: string }>();
  return <MemberPageCurrent />;
}
