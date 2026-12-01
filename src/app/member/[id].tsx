import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import Animated, { Easing, SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, Cake, Calendar, ChevronDown, Camera, Check, ChevronRight, ClipboardList, Droplet, Dumbbell, Footprints, Lock, MapPin, Mars, MessageSquare, Phone, PersonStanding, Scale, UserPlus, Utensils, Venus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, memberPlanKey, useStore } from '@/state/store';
import { plans, reassessments, requests, sessions, threads, trends } from '@/mock/data';
import { improvedCount, isBetter, testsFor } from '@/mock/assessments';
import { activityFor, genderOf } from '@/mock/activity';
import { ActivityCards } from '@/components/DailyLog';
import { AssessmentHistoryBody } from '@/components/AssessmentHistory';
import { packSessions } from '@/mock/packSessions';
import { Avatar, Button, Card, ChipRow, Pill, ProgressBar, Sparkline, Txt } from '@/ui/primitives';
import { BottomAction, GlassBtn, PageHeader } from '@/ui/Shell';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { CardEdge, GlassBackdrop, SoftGlow } from '@/ui/Glass';
import { ContextMenu } from '@/ui/ContextMenu';
import { BmiBar } from '@/ui/BmiBar';
import { BodyHero } from '@/components/BodyHero';
import { sharedPhotos } from '@/mock/photos';

// The member page, kept lean: who they are, the goal, the assessments, the plans, the sessions and the progress.
const sections = [
  { key: 'overview', label: 'Overview' },
  { key: 'activity', label: 'Activity' },
  { key: 'assessments', label: 'Assessments' },
  { key: 'plans', label: 'Plans' },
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
    <View style={{ flex: 1 }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label + (count ? ', ' + count + ' unread' : '')} style={{ height: 72, borderRadius: 20, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' }}>
        <Icon size={20} color={c.accent} />
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.ink }}>{label}</Text>
        <CardEdge radius={20} />
      </Pressable>
      {count ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -11, right: -9, minWidth: 30, height: 30, borderRadius: 15, paddingHorizontal: 8, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: '#FFFFFF' }}>{count}</Text>
        </View>
      ) : null}
    </View>
  );
}

// The four tabs of the page: they share the width, so none is cut off.
function TabPills({ items, active, onPick }: { items: { key: string; label: string }[]; active: string; onPick: (k: string) => void }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8 }}>
      {items.map((x) => {
        const on = x.key === active;
        return (
          <Pressable key={x.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onPick(x.key)} style={({ pressed }) => ({ flexGrow: 1, flexShrink: 0, flexBasis: 'auto', height: 44, borderRadius: 22, overflow: 'hidden', paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
            <GlassBackdrop radius={22} tint={on ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.1)'} />
            <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: on ? c.dark : c.ink, zIndex: 2 }}>{x.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// The Call button and its menu are one piece of glass, as in iOS: tap it and the button itself stretches out into the menu (the phone icon fades as the rows fade in), tap away and it folds back into the button.
const MORPH_W = 220;
function ContactMorph({ top, open, onToggle, label, items }: { top: number; open: boolean; onToggle: () => void; label: string; items: { label: string; Icon: React.ComponentType<{ size?: number; color?: string }>; onPress: () => void }[] }) {
  const p = useSharedValue(open ? 1 : 0);
  React.useEffect(() => { p.value = withTiming(open ? 1 : 0, { duration: 300, easing: Easing.bezier(0.32, 0.72, 0, 1) }); }, [open, p]);
  const menuH = items.length * 46 + 12;
  const box = useAnimatedStyle(() => ({ width: 64 + (MORPH_W - 64) * p.value, height: 44 + (menuH - 44) * p.value, shadowOpacity: 0.3 + 0.2 * p.value }));
  const dark = useAnimatedStyle(() => ({ opacity: 0.62 * p.value }));
  const closed = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - p.value * 3) }));
  const rows = useAnimatedStyle(() => ({ opacity: Math.max(0, (p.value - 0.45) * 1.8) }));
  return (
    <Animated.View style={[{ position: 'absolute', top, right: 16, zIndex: 40, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', shadowColor: '#000', shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 8 } as never, box]}>
      <GlassBackdrop radius={22} frost={70} tint="rgba(255,255,255,0.1)" />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgb(22,27,36)' }, dark]} />
      <Animated.View pointerEvents={open ? 'none' : 'auto'} style={[{ position: 'absolute', top: 0, left: 0, width: 64, height: 44 }, closed]}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} onPress={onToggle} style={{ width: 64, height: 44, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 3 }}>
          <Phone size={19} color={c.ink} /><ChevronDown size={14} color={c.ink} strokeWidth={2.4} />
        </Pressable>
      </Animated.View>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[{ position: 'absolute', top: 6, left: 6, width: MORPH_W - 12 }, rows]}>
        {items.map((it) => (
          <Pressable key={it.label} accessibilityRole="button" accessibilityLabel={it.label} onPress={it.onPress} style={({ pressed }) => ({ height: 46, paddingHorizontal: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? 'rgba(255,255,255,0.1)' : 'transparent' })}>
            <it.Icon size={20} color={c.ink} />
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 15.5, lineHeight: 22, color: c.ink }}>{it.label}</Text>
          </Pressable>
        ))}
      </Animated.View>
    </Animated.View>
  );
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

export default function MemberPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = memberById(id as string);
  const { showToast, done, outcome } = useStore();
  const ins = useSafeAreaInsets();
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [tab, setTab] = useState('overview');
  const [scrolled, setScrolled] = useState(false);
  const [contact, setContact] = useState(false);
  useEffect(() => { if (!scrolled) setContact(false); }, [scrolled]);
  // the tab row in the page, and whether it has scrolled under the header (then the pinned copy shows and the one in the page hides, so there is only ever one)
  const tabsY = useRef(400);
  const [stuck, setStuck] = useState(false);
  const [allPics, setAllPics] = useState(false);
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
  // the plans this member followed before the ones they have now (sample dates until the real history arrives)
  const pastPlans = [
    ...plans.filter((p) => p.kind === 'workout' && p.name !== workoutName && p.status.startsWith('Given')).slice(0, 2).map((p, i) => ({ id: p.id, kind: p.kind, name: p.name, kindLabel: 'Workout plan', ended: ['12 Oct 2026', '21 Sep 2026'][i] })),
    ...plans.filter((p) => p.kind === 'diet' && p.name !== dietName && p.status.startsWith('Given')).slice(0, 1).map((p) => ({ id: p.id, kind: p.kind, name: p.name, kindLabel: 'Diet plan', ended: '30 Sep 2026' })),
  ];
  const thread = threads.find((x) => x.memberId === m.id);
  const tests = testsFor(m.weightKg, m.age % 4);
  const bmi = m.weightKg / Math.pow(m.heightCm / 100, 2);
  const improved = improvedCount(tests);

  const onScroll = (y: number) => { setScrolled(y > 280); setStuck(y > tabsY.current - (top + 8 + 56 + 12) + 4); };
  const pick = (k: string) => { setTab(k); scroll.current?.scrollTo({ y: 0, animated: false }); };
  const show = (k: string) => (tab === k ? undefined : { display: 'none' as const });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.2} />
      </View>
      <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 88, paddingHorizontal: 16, paddingBottom: 200 }}>
        <View style={{ alignItems: 'center' }}>
          <View>
            <View style={{ borderRadius: 56, borderWidth: 3, borderColor: '#4A5160' }}>
              <Avatar name={m.name} size={104} />
            </View>
            {pt ? (
              <View accessible accessibilityLabel="PT member" style={{ position: 'absolute', bottom: -10, alignSelf: 'center', height: 24, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.amber, borderWidth: 2, borderColor: c.bg }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: c.dark }}>PT member</Text>
              </View>
            ) : null}
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, marginTop: pt ? 20 : 12 }}>{m.name}</Text>
          <View accessible accessibilityLabel={genderOf(m) + ', ' + m.age + ' years old, ' + m.status.label} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {genderOf(m) === 'Female' ? <Venus size={16} color={c.muted} /> : <Mars size={16} color={c.muted} />}
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{genderOf(m)}</Text>
            </View>
            <View style={{ width: 1, height: 16, backgroundColor: c.chipLine }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Cake size={16} color={c.muted} />
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{m.age + ' yr'}</Text>
            </View>
            <View style={{ width: 1, height: 16, backgroundColor: c.chipLine }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: m.status.tone === 'good' ? c.good : m.status.tone === 'warn' ? c.amber : c.muted }} />
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: m.status.tone === 'good' ? c.good : m.status.tone === 'warn' ? c.amber : c.muted }}>{act.checkedIn && act.checkInTime && m.status.tone === 'good' ? 'Checked in ' + act.checkInTime : m.status.label}</Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
          <Action Icon={MessageSquare} label="Message" count={thread?.unread} onPress={() => router.push('/thread/' + m.id)} />
          <Action Icon={Phone} label="Call" onPress={() => showToast('Calling ' + m.name)} />
        </View>

        {/* What needs the trainer, as cards of one size you swipe through: the reassessment, each plan change asked for, and an unread message. */}
        {(() => {
          const cards: { key: string; tint: string; edge: string; node: React.ReactNode }[] = [];
          if (due) cards.push({ key: 'due', tint: 'rgba(242,153,74,0.1)', edge: '#F2994A', node: (
            <>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(242,153,74,0.18)', alignItems: 'center', justifyContent: 'center' }}><ClipboardList size={19} color="#F2994A" /></View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{'Reassessment due ' + due.day + ' ' + due.month}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: due.tone === 'warn' ? c.amber : c.muted }}>{due.status}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Reassess" onPress={() => router.push(('/assess?m=' + m.id + '&kind=workout') as never)} style={{ height: 38, borderRadius: 19, paddingHorizontal: 16, backgroundColor: '#F2994A', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: '#1A1208' }}>Reassess</Text>
              </Pressable>
            </>
          ) });
          reqs.forEach((req) => cards.push({ key: req.id, tint: 'rgba(76,130,247,0.1)', edge: '#4C82F7', node: (
            <>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(76,130,247,0.2)', alignItems: 'center', justifyContent: 'center' }}>{req.tag === 'Diet plan' ? <Utensils size={19} color={c.accent} /> : <Dumbbell size={19} color={c.accent} />}</View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{req.tag === 'Diet plan' ? 'Diet plan change asked' : 'Workout plan change asked'}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{first + ' asked ' + req.time + ' ago'}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Review" onPress={() => setChangeFor(req.tag === 'Diet plan' ? 'diet' : 'workout')} style={{ height: 38, borderRadius: 19, paddingHorizontal: 16, backgroundColor: '#4C82F7', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: '#FFFFFF' }}>Review</Text>
              </Pressable>
            </>
          ) }));
          return <AlertCards cards={cards} />;
        })()}

        <View onLayout={(e) => (tabsY.current = e.nativeEvent.layout.y)} style={{ opacity: stuck ? 0 : 1, marginTop: 20 }}>
          <TabPills items={sections} active={tab} onPick={pick} />
        </View>

        <View style={show('overview')}>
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

        {assessed ? (
          <View style={show('overview')}>
            <H>Body composition</H>
            <BodyHero heightCm={m.heightCm} weightKg={m.weightKg} fat={24.5 + (m.age % 4) / 2} />
            <Pressable onPress={() => router.push(('/body/' + m.id) as never)} accessibilityRole="button" accessibilityLabel={'Body composition, BMI ' + bmi.toFixed(1) + ', open'}>
              <Card pad={16}>
                <View style={{ gap: 12 }}>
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
        <View style={show('activity')}>
          <H>Activity</H>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: -6, marginBottom: 12 }}>{'What ' + first + ' logged, open a card to go through it day by day'}</Text>
          <ActivityCards m={m} first={first} onOpen={(k) => router.push(('/activity/' + k + '?m=' + m.id) as never)} />
        </View>

        <View style={show('overview')}>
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

        <View style={show('plans')}>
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
            <Empty title="No plan yet" line="Give a plan now. It does not need a PT pack." buttons={[{ label: 'Draft with AI', kind: 'accent', onPress: () => router.push(('/draft?m=' + m.id) as never) }, { label: 'Create by hand', onPress: () => router.push('/plan/new') }]} />
          )}
        </View>

        {assessed ? (
          <View style={show('overview')}>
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

        {/* Assessments: every test with the value before and now, how many improved, and when the next one is */}


        <View style={show('assessments')}>
          {assessed ? (
            <View style={{ marginTop: 20 }}><AssessmentHistoryBody id={m.id} /></View>
          ) : (
            <>
              <H>Assessments</H>
              <Empty title="No assessment yet" line={'Record ' + first + '’s first assessment to start tracking progress.'} buttons={[{ label: 'Start assessment', kind: 'accent', onPress: () => router.push(('/assess?m=' + m.id + '&kind=workout') as never) }]} />
            </>
          )}
        </View>

        {/* Shared pictures: grouped by the day they were shared, one thread for each set (front, side, back). The member's pictures stay in the member's own private view. */}
        {assessed ? (
          <View style={show('overview')}>
            <H>Shared pictures</H>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, marginTop: -6, marginBottom: 12 }}>{PICS.length + ' pictures in ' + PIC_SETS.length + ' sets, only what ' + first + ' chose to share'}</Text>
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
        extra={scrolled ? 64 : 0}
        right={scrolled ? (
          <View style={{ width: 64, height: 44 }} />
        ) : undefined}
      />
      {scrolled ? (
        <>
          {contact ? <Pressable accessibilityLabel="Close menu" onPress={() => setContact(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 25 }} /> : null}
          <ContactMorph top={top + 8} open={contact} onToggle={() => setContact(true)} label={'Contact ' + first} items={[
            { label: 'Audio call', Icon: Phone, onPress: () => { setContact(false); showToast('Calling ' + m.name); } },
            { label: 'Message', Icon: MessageSquare, onPress: () => { setContact(false); router.push('/thread/' + m.id); } },
          ]} />
        </>
      ) : null}
      {stuck ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: top + 8 + 56 + 12, zIndex: 30 }}>
          <View style={{ paddingHorizontal: 16 }}>
            <TabPills items={sections} active={tab} onPick={pick} />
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
