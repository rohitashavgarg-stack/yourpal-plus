import React, { useState, useEffect, useId } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGrad, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { Easing, runOnJS, SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { ArrowRight, Cake, Check, Crown, ChevronRight, EllipsisVertical, Mars, MessageSquare, Phone, Pin, UserPlus, Venus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { ContextMenu } from '@/ui/ContextMenu';
import { NativeMenu, hasNativeMenu } from '@/ui/NativeMenu';
import type { Member } from '@/mock/data';
import { Avatar, Button, PinButton, Txt } from '@/ui/primitives';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { Icon3D, Icon3DKind } from '@/ui/Icon3D';
import { behindGap } from '@/mock/memberStory';
import { activityFor, genderOf } from '@/mock/activity';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const trainingDays = (m: Member) => (m.plan ? (m.plan.includes('3') ? [0, 2, 4] : m.plan.includes('4') ? [0, 1, 3, 4] : [0, 2, 4, 5]) : []);

const GOLD = '#F2C94C'; // personal training is the premium plan

// A member as a list card (the District "theatres nearby" card): a round mark, the name, a quiet meta line, a pin button,
// a hairline, then one line of what matters and a small overlapped stack with a chevron.
export function MemberListCard({ m }: { m: Member }) {
  const [menu, setMenu] = useState(false);
  const { showToast, pinned: pins, togglePin } = useStore();
  const pinned = pins.includes(m.id);
  const setPinned = (_: (p: boolean) => boolean) => togglePin(m.id);
  const menuItems = [
    { label: pinned ? 'Unpin member' : 'Pin member', Icon: Pin, onPress: () => { setPinned((p) => !p); setMenu(false); } },
    { label: 'Call', Icon: Phone, onPress: () => { setMenu(false); showToast('Calling ' + m.name); } },
    { label: 'Chat', Icon: MessageSquare, onPress: () => { setMenu(false); router.push('/thread/' + m.id); } },
  ];
  const act = activityFor(m);
  const behind = m.plan ? behindGap(m) : null;
  const ptLeft = m.pt && m.left != null;
  // "Lose 6 kg": the words stay grey and the amount (6 kg) is white
  const gm = m.goal.match(/^(.*?)(d[d.,]*s*[a-zA-Z%]+)$/);
  const goalParts = gm ? [gm[1], gm[2]] : [m.goal, ''];
  const line = ptLeft ? `${m.left} sessions left` : m.plan ? 'Floor member with a plan' : 'No plan yet';
  return (
    <View style={{ marginBottom: 12, zIndex: menu ? 20 : 0 }}>
      <View style={{ borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: c.card, overflow: 'hidden' }}>
      <Pressable
        onPress={() => router.push('/member/' + m.id)}
        accessibilityRole="button"
        accessibilityLabel={m.name + ', ' + m.goalLine + ', ' + line}
        style={{ paddingHorizontal: 16 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 16, paddingBottom: m.pt ? 20 : 16 }}>
          <View>
            <Avatar name={m.name} size={64} />
            {m.pt ? (
              <View accessible accessibilityLabel="PT member" style={{ position: 'absolute', alignSelf: 'center', bottom: -7, height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: GOLD, borderWidth: 2, borderColor: c.card, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 10.5, lineHeight: 14, color: c.dark }}>PT</Text>
              </View>
            ) : null}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 44 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink, flexShrink: 1 }}>{m.name}</Text>
              {pinned ? <Pin size={13} color={c.accent} fill={c.accent} /> : null}
              {act.checkedIn ? (
                <View accessible accessibilityLabel={'Checked in at ' + act.checkInTime} style={{ height: 22, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 11, paddingHorizontal: 8, backgroundColor: c.goodFill }}>
                  <Check size={12} color={c.good} strokeWidth={3} />
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 16, color: c.good }}>{act.checkInTime}</Text>
                </View>
              ) : null}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View accessible accessibilityLabel={genderOf(m) + ', ' + m.age + ' years old'} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {genderOf(m) === 'Female' ? <Venus size={13} color={c.muted} /> : <Mars size={13} color={c.muted} />}
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{genderOf(m)}</Text>
              <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: c.muted }} />
              <Cake size={13} color={c.muted} />
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{m.age} yr</Text>
            </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, flexShrink: 1 }}>{goalParts[0]}{goalParts[1] ? <Text style={{ fontFamily: font.geist500, color: c.ink }}>{goalParts[1]}</Text> : null}</Text>
              <View style={{ width: 1, height: 14, backgroundColor: c.line }} />
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.good }}>{Math.round(m.goalDone * 100)}%</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>done</Text>
              {ptLeft ? (
                <>
                  <View style={{ width: 1, height: 14, backgroundColor: c.line }} />
                  <View accessible accessibilityLabel={line} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                    <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{m.left}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>PT sessions</Text>
                  </View>
                </>
              ) : null}
            </View>
          </View>
        </View>
      </Pressable>
        {!m.plan ? (
          <View style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: c.accentFill }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.accent }}>No plan yet</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={'Attach a plan for ' + m.name} onPress={() => router.push(('/member/' + m.id + '?pick=workout') as never)} hitSlop={6} style={{ height: 32, paddingHorizontal: 14, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.dark }}>Attach</Text>
            </Pressable>
          </View>
        ) : m.status.tone === 'warn' || behind ? (
          <View style={{ minHeight: 44, paddingHorizontal: 16, paddingVertical: 8, justifyContent: 'center', gap: 2, backgroundColor: c.amberFill }}>
            {m.status.tone === 'warn' ? <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.amber }}>{m.packEnds ? 'Pack ends on ' + m.packEnds + (m.left != null ? ', ' + m.left + (m.left === 1 ? ' session' : ' sessions') + ' left' : '') : m.status.label}</Text> : null}
            {behind && m.status.tone !== 'warn' ? <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.amber }}>{'Behind on goal by ' + behind.gap}</Text> : null}
          </View>
        ) : null}
        <CardEdge radius={24} />
      </View>
      {hasNativeMenu ? (
        <View style={{ position: 'absolute', top: 6, right: 6, zIndex: 5 }}>
          <NativeMenu items={menuItems}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <EllipsisVertical size={18} color={c.ink} />
            </View>
          </NativeMenu>
        </View>
      ) : (
      <Pressable accessibilityRole="button" accessibilityLabel={'More for ' + m.name} onPress={() => setMenu((v) => !v)} style={{ position: 'absolute', top: 6, right: 6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', opacity: menu ? 0 : 1 }}>
          <EllipsisVertical size={18} color={c.ink} />
        </View>
      </Pressable>
      )}
      {menu ? (
        <>
          <Pressable accessibilityLabel="Close menu" onPress={() => setMenu(false)} style={{ position: 'absolute', top: -2000, left: -2000, right: -2000, bottom: -2000, zIndex: 10 }} />
          <ContextMenu
            morph={{ top: 10, right: 10, size: 36, radius: 12 }}
            onClose={() => setMenu(false)}
            items={menuItems}
          />
        </>
      ) : null}
    </View>
  );
}

// "New and trending" as a deck: one big card in front, the next ones stacked behind and peeking out on the right. Swipe the front card away
// (left or right) and the next one takes its place. Initials stand in for a photo, so the card carries the facts: name, body facts, what is missing.
export function NewMembersDeck({ ids }: { ids: string[] }) {
  const [top, setTop] = useState(0);
  const x = useSharedValue(0);
  // The card is only put back at rest after the next member has been drawn in front, so the old card never flashes back.
  const next = () => setTop((t) => (t + 1) % ids.length);
  useEffect(() => {
    x.value = 0;
  }, [top, x]);
  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onUpdate((e) => {
      x.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 90) {
        x.value = withTiming(Math.sign(e.translationX) * 420, { duration: 180 }, () => runOnJS(next)());
      } else {
        x.value = withSpring(0);
      }
    });
  // While the front card is dragged away, it fades out and the cards behind move up into its place and fill in with their own details.
  const front = useAnimatedStyle(() => {
    const p = Math.min(Math.abs(x.value) / 160, 1);
    return { opacity: 1 - p, transform: [{ translateX: x.value }, { rotate: x.value / 40 + 'deg' }] };
  });
  const order = ids.map((_, i) => ids[(top + i) % ids.length]).slice(0, 3);
  return (
    <View style={{ height: 372 }}>
      {[2, 1].map((depth) => (order[depth] ? <BackCard key={order[depth] + depth} id={order[depth]} depth={depth} x={x} /> : null))}
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 64, height: 340 }, front]}>
          <DeckCard key={order[0]} id={order[0]} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function BackCard({ id, depth, x }: { id: string; depth: number; x: SharedValue<number> }) {
  const box = useAnimatedStyle(() => {
    const p = Math.min(Math.abs(x.value) / 160, 1);
    return { top: depth * 12 - 12 * p, right: (depth === 1 ? 32 : 0) + 32 * p };
  });
  const shape = useAnimatedStyle(() => {
    const p = Math.min(Math.abs(x.value) / 160, 1);
    return { height: 310 - depth * 24 + 24 * p };
  });
  const content = useAnimatedStyle(() => {
    const p = Math.min(Math.abs(x.value) / 160, 1);
    return { opacity: depth === 1 ? p : 0 };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, height: 340 }, box]}>
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, borderRadius: 28, backgroundColor: c.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }, shape]} />
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: 340 }, content]}>
        <DeckCard id={id} bare />
      </Animated.View>
    </Animated.View>
  );
}

function DeckCard({ id, bare }: { id: string; bare?: boolean }) {
  const m = memberById(id);
  const { pinned: pins, togglePin } = useStore();
  const pinned = pins.includes(id);
  const setPinned = (_: (p: boolean) => boolean) => togglePin(id);
  const joined = m.footer.startsWith('Joined') ? m.footer : 'Joined this week';
  return (
    <View style={{ flex: 1 }}>
      <View style={[{ height: 310, borderRadius: 28, overflow: 'hidden' }, bare ? null : { backgroundColor: c.card, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }]}>
        <View style={{ position: 'absolute', top: 16, left: 16, height: 30, borderRadius: 15, paddingHorizontal: 12, backgroundColor: 'rgba(14,17,22,0.55)', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <UserPlus size={14} color={c.ink} />
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink }}>{joined}</Text>
        </View>
        <PinButton pinned={pinned} name={m.name} onPress={() => setPinned((p) => !p)} />
        <View style={{ alignItems: 'center', marginTop: 56 }}>
          <Avatar name={m.name} size={96} />
        </View>
        <View style={{ alignItems: 'center', marginTop: 14, gap: 2, paddingHorizontal: 16 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 31, letterSpacing: -0.5, color: c.ink }}>{m.name}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>{'Age ' + m.age + ', ' + m.heightCm + ' cm, ' + m.weightKg.toFixed(1) + ' kg'}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: m.plan ? c.good : c.amber }}>{m.plan ? m.plan : 'No plan yet'}</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' }}>
        <Pressable
          onPress={() => router.push('/member/' + m.id)}
          accessibilityRole="button"
          accessibilityLabel={'View ' + m.name}
          style={{ height: 44, borderRadius: 22, paddingHorizontal: 24, backgroundColor: '#3A4150', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.white }}>View member</Text>
        </Pressable>
      </View>
    </View>
  );
}

type TileIcon = React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
export type CategoryItem = { key: string; title: string; sub: string; kind: Icon3DKind; color: string; onPress: () => void };

type BentoItem = CategoryItem & { n?: number };

// A bento: one tall tile on the left (the thing the trainer does all day: sessions to mark), two tiles stacked on the right, one wide tile under them.
function GlowIcon({ it, size, glow }: { it: CategoryItem; size: number; glow: number }) {
  return (
    <View pointerEvents="none" style={{ width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute' }}>
        <SoftGlow color={it.color} size={glow} opacity={0.42} />
      </View>
      <Icon3D kind={it.kind} size={size} />
    </View>
  );
}

function BigTile({ it }: { it: BentoItem }) {
  return (
    <Pressable
      onPress={it.onPress}
      accessibilityRole="button"
      accessibilityLabel={it.title + ', ' + it.sub}
      style={{ flex: 1.1, height: 188, borderRadius: 28, backgroundColor: c.card, overflow: 'hidden', padding: 16, justifyContent: 'space-between' }}
    >
      <View style={{ position: 'absolute', right: -14, top: -14 }}>
        <GlowIcon it={it} size={72} glow={150} />
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 56, lineHeight: 62, letterSpacing: -2.4, color: c.ink }}>{it.n ?? 0}</Text>
      <View>
        <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{it.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>to mark today</Text>
      </View>
      <CardEdge radius={28} />
    </Pressable>
  );
}

function SmallTile({ it }: { it: BentoItem }) {
  return (
    <Pressable
      onPress={it.onPress}
      accessibilityRole="button"
      accessibilityLabel={it.title + ', ' + it.sub}
      style={{ flex: 1, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 14, justifyContent: 'flex-end' }}
    >
      <View style={{ position: 'absolute', right: -6, top: -8 }}>
        <GlowIcon it={it} size={38} glow={84} />
      </View>
      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{it.title}</Text>
      <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{it.sub}</Text>
      <CardEdge radius={24} />
    </Pressable>
  );
}

function WideTile({ it }: { it: BentoItem }) {
  return (
    <Pressable
      onPress={it.onPress}
      accessibilityRole="button"
      accessibilityLabel={it.title + ', ' + it.sub}
      style={{ height: 84, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}
    >
      <GlowIcon it={it} size={40} glow={72} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{it.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{it.sub}</Text>
      </View>
      <ChevronRight size={20} color={c.muted} />
      <CardEdge radius={24} />
    </Pressable>
  );
}

export function CategoryTiles({ items }: { items: BentoItem[] }) {
  const by = (k: string) => items.find((x) => x.key === k);
  const sessions = by('sessions');
  const replies = by('replies');
  const requests = by('requests');
  const reassess = by('reassess');
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {sessions ? <BigTile it={sessions} /> : null}
        <View style={{ flex: 1, gap: 12 }}>
          {replies ? <SmallTile it={replies} /> : null}
          {requests ? <SmallTile it={requests} /> : null}
        </View>
      </View>
      {reassess ? <WideTile it={reassess} /> : null}
    </View>
  );
}

// A banner in the style of the "Explore in map mode" strip: a quiet drawing of a floor plan behind a small tag, one line and an arrow.
// The gym floor seen from above, as a floor plan: the rubber floor with a tile grid, treadmills in a row, yoga mats, a lifting platform with a loaded barbell,
// a dumbbell rack and a few members as dots. The middle is left quiet (and softly darkened) so the text on top stays readable.
const W = '#FFFFFF';
const BLUE = '#4C82F7';
const line = { stroke: W, strokeOpacity: 0.3, strokeWidth: 1, strokeLinejoin: 'round' as const };

function floorScene(id: string) {
  const out: React.ReactNode[] = [];
  // the room, with a door gap in the bottom wall
  out.push(<Path key="room" d="M8 12 Q8 6 14 6 H386 Q392 6 392 12 V120 Q392 126 386 126 H226 M174 126 H14 Q8 126 8 120 Z" fill={W} fillOpacity={0.025} stroke={W} strokeOpacity={0.22} strokeWidth={1.4} strokeLinecap="round" />);
  // floor tiles
  for (let x = 28; x < 392; x += 20) out.push(<Path key={'tx' + x} d={'M' + x + ' 6 V126'} stroke={W} strokeOpacity={0.045} strokeWidth={1} />);
  for (let y = 26; y < 126; y += 20) out.push(<Path key={'ty' + y} d={'M8 ' + y + ' H392'} stroke={W} strokeOpacity={0.045} strokeWidth={1} />);

  // treadmills: a belt, a console at the front
  [0, 1, 2, 3].forEach((i) => {
    const x = 20 + i * 24;
    out.push(<Rect key={'tb' + i} x={x} y={16} width={17} height={40} rx={4} fill={W} fillOpacity={0.07} {...line} />);
    out.push(<Rect key={'tn' + i} x={x + 3} y={22} width={11} height={30} rx={2} fill="none" stroke={W} strokeOpacity={0.16} strokeWidth={1} />);
    out.push(<Rect key={'tc' + i} x={x + 2} y={12} width={13} height={7} rx={2.5} fill={i === 1 ? BLUE : W} fillOpacity={i === 1 ? 0.55 : 0.16} stroke={i === 1 ? BLUE : W} strokeOpacity={0.6} strokeWidth={1} />);
  });

  // yoga mats
  [0, 1, 2].forEach((i) => out.push(<Rect key={'ym' + i} x={22 + i * 30} y={78} width={22} height={42} rx={4} fill={BLUE} fillOpacity={0.12 + i * 0.04} stroke={BLUE} strokeOpacity={0.5} strokeWidth={1} />));

  // lifting platform with a barbell, two uprights and a bench
  out.push(<Rect key="pf" x={290} y={14} width={86} height={44} rx={6} fill={BLUE} fillOpacity={0.1} stroke={BLUE} strokeOpacity={0.45} strokeWidth={1} />);
  out.push(<Rect key="bn" x={322} y={30} width={22} height={13} rx={3} fill={W} fillOpacity={0.1} {...line} />);
  out.push(<Path key="bb" d="M294 36.5 H372" stroke={W} strokeOpacity={0.75} strokeWidth={2.2} strokeLinecap="round" />);
  [[298, 12], [305, 9], [362, 12], [369, 9]].forEach(([x, hh], i) => out.push(<Rect key={'bp' + i} x={x - 1.5} y={36.5 - hh} width={3.2} height={hh * 2} rx={1.4} fill={BLUE} fillOpacity={0.6} stroke={BLUE} strokeOpacity={0.95} strokeWidth={0.8} />));
  [315, 351].forEach((x, i) => out.push(<Rect key={'up' + i} x={x - 3} y={33.5} width={6} height={6} rx={1.5} fill={W} fillOpacity={0.45} />));

  // dumbbell rack: a frame with pairs of dumbbells
  out.push(<Rect key="dr" x={286} y={92} width={92} height={24} rx={5} fill="none" stroke={W} strokeOpacity={0.3} strokeWidth={1} />);
  [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
    const x = 294 + i * 12.4;
    [98, 108].forEach((y, j) => out.push(<Rect key={'d' + i + j} x={x} y={y} width={8} height={5.5} rx={2} fill={(i + j) % 2 ? BLUE : W} fillOpacity={(i + j) % 2 ? 0.55 : 0.2} stroke={(i + j) % 2 ? BLUE : W} strokeOpacity={0.6} strokeWidth={0.8} />));
  });

  // kettlebells
  [[274, 70], [286, 76], [274, 84]].forEach(([x, y], i) => {
    out.push(<Circle key={'kb' + i} cx={x} cy={y} r={5} fill={W} fillOpacity={0.1} {...line} />);
    out.push(<Circle key={'ki' + i} cx={x} cy={y} r={2} fill="none" stroke={W} strokeOpacity={0.3} strokeWidth={1} />);
  });

  // members on the floor
  [[128, 96, '#3CCB9A'], [150, 30, BLUE], [262, 100, '#3CCB9A'], [70, 66, '#3CCB9A']].forEach(([x, y, col], i) => {
    out.push(<Circle key={'pg' + i} cx={x as number} cy={y as number} r={10} fill={col as string} fillOpacity={0.14} />);
    out.push(<Circle key={'pd' + i} cx={x as number} cy={y as number} r={4.2} fill={col as string} />);
    out.push(<Circle key={'pr' + i} cx={x as number} cy={y as number} r={7.5} fill="none" stroke={col as string} strokeOpacity={0.5} strokeWidth={1} />);
  });

  return out;
}

// The same gym floor drawn taller, so the room carries on up behind the header: squat racks, bench stations, cross trainers, a cable machine, plyo boxes
// and more members in the part above the original floor plan. Drawn at its natural size (1 unit = width / 400), never stretched.
function TallFloor({ w, h, header }: { w: number; h: number; header: number }) {
  const id = 'tf' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const s = w / 400;
  const vh = h / s;
  const extra = Math.max(vh - 132, 0);
  const out: React.ReactNode[] = [];
  // the room: side walls and a tile grid over the whole height
  out.push(<Path key="walls" d={'M8 ' + vh + ' V0 M392 ' + vh + ' V0'} stroke={W} strokeOpacity={0.22} strokeWidth={1.4} />);
  for (let x = 28; x < 392; x += 20) out.push(<Path key={'gx' + x} d={'M' + x + ' 0 V' + vh} stroke={W} strokeOpacity={0.045} strokeWidth={1} />);
  for (let y = 6; y < vh; y += 20) out.push(<Path key={'gy' + y} d={'M8 ' + y + ' H392'} stroke={W} strokeOpacity={0.045} strokeWidth={1} />);

  // squat racks: a frame, two uprights, a loaded barbell
  [34, 112, 190].forEach((x, i) => {
    const y = 22;
    out.push(<Rect key={'sr' + i} x={x} y={y} width={58} height={44} rx={5} fill={W} fillOpacity={0.04} stroke={W} strokeOpacity={0.26} strokeWidth={1} />);
    [x + 8, x + 50].forEach((ux, j) => out.push(<Rect key={'su' + i + j} x={ux - 2} y={y + 6} width={4} height={32} rx={2} fill={BLUE} fillOpacity={0.5} stroke={BLUE} strokeOpacity={0.9} strokeWidth={0.8} />));
    out.push(<Path key={'sb' + i} d={'M' + (x + 2) + ' ' + (y + 22) + ' H' + (x + 56)} stroke={W} strokeOpacity={0.75} strokeWidth={2.2} strokeLinecap="round" />);
    [x + 5, x + 53].forEach((px, j) => out.push(<Rect key={'sp' + i + j} x={px - 1.5} y={y + 14} width={3} height={16} rx={1.4} fill={W} fillOpacity={0.35} />));
  });

  // bench press stations
  [276, 332].forEach((x, i) => {
    const y = 20;
    out.push(<Rect key={'bn' + i} x={x} y={y + 8} width={14} height={38} rx={3} fill={W} fillOpacity={0.1} {...line} />);
    out.push(<Path key={'bl' + i} d={'M' + (x - 14) + ' ' + (y + 14) + ' H' + (x + 28)} stroke={W} strokeOpacity={0.7} strokeWidth={2.2} strokeLinecap="round" />);
    [x - 13, x + 27].forEach((px, j) => out.push(<Rect key={'bw' + i + j} x={px - 1.5} y={y + 7} width={3} height={14} rx={1.4} fill={BLUE} fillOpacity={0.6} stroke={BLUE} strokeOpacity={0.9} strokeWidth={0.8} />));
  });

  // cross trainers in a row
  [0, 1, 2, 3, 4].forEach((i) => {
    const x = 26 + i * 30;
    const y = 96;
    out.push(<Rect key={'ct' + i} x={x} y={y} width={22} height={34} rx={5} fill={W} fillOpacity={0.06} {...line} />);
    out.push(<Rect key={'cc' + i} x={x + 4} y={y + 3} width={14} height={8} rx={2.5} fill={i === 2 ? BLUE : W} fillOpacity={i === 2 ? 0.55 : 0.16} stroke={i === 2 ? BLUE : W} strokeOpacity={0.6} strokeWidth={1} />);
    out.push(<Path key={'cl' + i} d={'M' + (x + 6) + ' ' + (y + 16) + ' L' + (x + 11) + ' ' + (y + 30) + ' L' + (x + 16) + ' ' + (y + 16)} fill="none" stroke={W} strokeOpacity={0.22} strokeWidth={1} />);
  });

  // a cable machine: a tall frame with two pulleys and a stack of plates
  out.push(<Rect key="cm" x={318} y={92} width={64} height={38} rx={5} fill="none" stroke={W} strokeOpacity={0.28} strokeWidth={1} />);
  [326, 366].forEach((px, i) => out.push(<Circle key={'cp' + i} cx={px} cy={100} r={4} fill={BLUE} fillOpacity={0.5} stroke={BLUE} strokeOpacity={0.9} strokeWidth={0.8} />));
  [0, 1, 2, 3, 4].forEach((i) => out.push(<Rect key={'cs' + i} x={338} y={104 + i * 5} width={24} height={3.6} rx={1.2} fill={W} fillOpacity={0.22} />));

  // plyo boxes and a rope line
  [0, 1, 2].forEach((i) => out.push(<Rect key={'pb' + i} x={190 + i * 26} y={100 + (i % 2) * 6} width={20 + i * 4} height={20 + i * 4} rx={3} fill={BLUE} fillOpacity={0.1 + i * 0.04} stroke={BLUE} strokeOpacity={0.5} strokeWidth={1} />));
  out.push(<Path key="rope" d="M180 150 q10 -10 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke={W} strokeOpacity={0.3} strokeWidth={2} strokeLinecap="round" />);

  // members in the part above
  [[70, 84, '#3CCB9A'], [168, 82, BLUE], [262, 84, '#3CCB9A'], [306, 76, '#3CCB9A'], [150, 152, '#3CCB9A']].forEach(([x, y, col], i) => {
    out.push(<Circle key={'mg' + i} cx={x as number} cy={y as number} r={10} fill={col as string} fillOpacity={0.14} />);
    out.push(<Circle key={'md' + i} cx={x as number} cy={y as number} r={4.2} fill={col as string} />);
    out.push(<Circle key={'mr' + i} cx={x as number} cy={y as number} r={7.5} fill="none" stroke={col as string} strokeOpacity={0.5} strokeWidth={1} />);
  });

  const lower = floorScene(id).filter((n) => !/^(room|tx|ty)/.test(String((n as React.ReactElement).key)));
  return (
    <Svg width={w} height={h} viewBox={'0 0 400 ' + vh}>
      <Defs>
        <SvgGrad id={id + 'f'} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={c.bg} stopOpacity="0.96" />
          <Stop offset={Math.min(0.6, (header * 0.85) / h)} stopColor={c.bg} stopOpacity="0.9" />
          <Stop offset={Math.min(0.85, (header + 34) / h)} stopColor={c.bg} stopOpacity="0" />
          <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
        </SvgGrad>
        <SvgGrad id={id + 's'} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={c.bg} stopOpacity="1" />
          <Stop offset="0.16" stopColor={c.bg} stopOpacity="0" />
          <Stop offset="0.84" stopColor={c.bg} stopOpacity="0" />
          <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
        </SvgGrad>
        <RadialGradient id={id + 'w'} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor={c.bg} stopOpacity="0.72" />
          <Stop offset="1" stopColor={c.bg} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {out}
      <G transform={'translate(0 ' + extra + ')'}>{lower}</G>
      <Rect x="0" y="0" width="400" height={vh} fill={'url(#' + id + 'f)'} />
      <Rect x="0" y="0" width="400" height={vh} fill={'url(#' + id + 's)'} />
      {/* a soft pool of the page colour right behind the words only */}
      <Rect x="70" y={vh - 118} width="260" height="84" fill={'url(#' + id + 'w)'} />
    </Svg>
  );
}

// The floor strip. Without bleed it is the flat strip. With bleed (the height of the header) it starts at the very top of the screen, behind the header, and the
// header sits on the drawing, so the two read as one picture.
export function FloorBanner({ tag = '', text = '', sub, onPress, bleed = 0, extra = 0 }: { tag?: string; text?: string; sub?: string; onPress?: () => void; bleed?: number; extra?: number }) {
  const id = 'fb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [w, setW] = React.useState(0);
  const big = bleed > 0;
  // with no tag and no text the banner is the picture alone, and `extra` makes it taller
  const label = !tag && !text ? null : (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 12, backgroundColor: 'rgba(76,130,247,0.9)', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.white }}>{tag}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink, textShadowColor: 'rgba(14,17,22,0.9)', textShadowRadius: 8 }}>{text}</Text>
        {onPress ? <ArrowRight size={20} color={c.ink} /> : null}
      </View>
      {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.ink, opacity: 0.8, textShadowColor: 'rgba(14,17,22,0.9)', textShadowRadius: 8 }}>{sub}</Text> : null}
    </View>
  );
  if (big)
    return (
      <Pressable disabled={!onPress} onPress={onPress} accessible={!!label} accessibilityRole={onPress ? 'button' : 'header'} accessibilityLabel={tag + ', ' + text + (sub ? ', ' + sub : '')} style={{ marginHorizontal: -16, marginTop: -bleed }}>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ width: '100%', height: bleed + 150 + extra, paddingTop: bleed, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {w > 0 ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0 }}><TallFloor w={w} h={bleed + 150 + extra} header={bleed} /></View> : null}
          {label}
        </View>
      </Pressable>
    );
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tag + ', ' + text} style={{ marginHorizontal: -16, alignItems: 'center' }}>
      <View style={{ width: '100%', height: 160, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width="100%" height="100%" viewBox="0 0 400 132" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          <Defs>
            <SvgGrad id={id + 'f'} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.bg} stopOpacity="1" />
              <Stop offset="0.24" stopColor={c.bg} stopOpacity="0" />
              <Stop offset="0.76" stopColor={c.bg} stopOpacity="0" />
              <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
            </SvgGrad>
            <SvgGrad id={id + 's'} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={c.bg} stopOpacity="1" />
              <Stop offset="0.22" stopColor={c.bg} stopOpacity="0" />
              <Stop offset="0.78" stopColor={c.bg} stopOpacity="0" />
              <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
            </SvgGrad>
            <RadialGradient id={id + 'w'} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
              <Stop offset="0" stopColor={c.bg} stopOpacity="0.72" />
              <Stop offset="1" stopColor={c.bg} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          {floorScene(id)}
          <Rect x="0" y="0" width="400" height="132" fill={'url(#' + id + 'f)'} />
          <Rect x="0" y="0" width="400" height="132" fill={'url(#' + id + 's)'} />
          <Rect x="90" y="34" width="220" height="64" fill={'url(#' + id + 'w)'} />
        </Svg>
        {label}
      </View>
    </Pressable>
  );
}

// The "Explore in map mode" strip: a small tag, one line of what to do next, an arrow.
export function FocusStrip({ tag, text, onPress }: { tag: string; text: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tag + ', ' + text} style={{ minHeight: 88, alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 }}>
      <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 12, backgroundColor: c.btn, justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.white }}>{tag}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 18, lineHeight: 25, color: c.ink }}>{text}</Text>
        <ArrowRight size={20} color={c.ink} />
      </View>
    </Pressable>
  );
}
