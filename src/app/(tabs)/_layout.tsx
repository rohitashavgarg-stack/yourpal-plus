/* eslint-disable react-hooks/immutability -- reanimated shared values are written from animation callbacks */
import React, { useEffect } from 'react';
import { Dimensions, LayoutChangeEvent, Platform, Pressable, Text, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import Animated, { Easing, SharedValue, useAnimatedProps, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, House, MessageSquare, Users, Dumbbell, Utensils } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { c, font, fontSizes } from '@/theme/tokens';
import { GlassBackdrop, hasLiquidGlass } from '@/ui/Glass';
import { NavHideProvider, useNavHidden } from '@/ui/navHide';
import { PlanFab } from '@/components/PlanFab';
import { usePlanFab } from '@/components/planFabStore';
import { useRepo, useStore } from '@/state/store';
import { NewNavBar } from '@/components/NewNavBar';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  dashboard: House,
  members: Users,
  chat: MessageSquare,
  plans: ClipboardList,
};
const LABELS: Record<string, string> = { dashboard: 'Home', members: 'Members', chat: 'Chat', plans: 'Plans' };
const ORDER = ['dashboard', 'members', 'chat', 'plans'];

const BAR_H = 64; // the height of the bar at rest
const PAD = 5; // the small margin between the selected pill and the edge of the bar
const ACTIVE_W = 56; // width of the one tab that stays while the bar is shrunk
const GAP = 8; // on Plans: the space between the pill and the capsule
const CAP_K = 1.15; // on Plans: each capsule tab is this much wider than a pill tab, so Workout and Diet have room to breathe

// One tab. While the bar is shrunk (t = 1) the selected tab stays, the other tabs close up and fade out.
function TabItem({ on, name, seg, hidden, onPress, badge = 0, split }: { on: boolean; name: string; seg: SharedValue<number>; hidden: SharedValue<number> | undefined; onPress: () => void; badge?: number; split?: SharedValue<number> }) {
  const Icon = ICONS[name];
  const col = on ? c.white : 'rgba(243,244,246,0.95)';
  const lab = useAnimatedStyle(() => {
    const t = hidden?.value ?? 0;
    return { opacity: 1 - t, height: 14 * (1 - t), marginTop: -3 * t };
  });
  // the icon pops when its tab becomes the selected one
  const pop = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    pop.value = withSpring(on ? 1 : 0, { damping: 9, stiffness: 220, mass: 0.7 });
  }, [on, pop]);
  const iconAnim = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.16 * pop.value }, { translateY: -1.5 * pop.value }] }));
  // the Plans tab (split is given only to it) folds away as the nav splits into the pill and the Workout and Diet capsule
  const wide = useAnimatedStyle(() => ({ width: seg.value * (split ? 1 - split.value : 1), opacity: split ? 1 - Math.min(split.value * 1.8, 1) : 1 }));
  return (
    <Animated.View style={[{ overflow: 'hidden' }, wide]}>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        accessibilityLabel={LABELS[name] + (badge ? ', ' + badge + ' unread' : '')}
        onPress={onPress}
        style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? 0.7 : 1 })}
      >
        <View>
          <Animated.View style={iconAnim}><Icon size={22} strokeWidth={on ? 2.3 : 1.9} color={col} /></Animated.View>
          {badge > 0 ? (
            <View pointerEvents="none" style={{ position: 'absolute', top: -7, right: -9, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center', zIndex: 5 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 10.5, lineHeight: 13, color: '#fff' }}>{badge > 9 ? '9+' : badge}</Text>
            </View>
          ) : null}
        </View>
        <Animated.Text numberOfLines={1} style={[{ fontFamily: font.geist600, fontSize: fontSizes.xs2, lineHeight: 14, color: col, overflow: 'hidden' }, lab]}>
          {LABELS[name]}
        </Animated.Text>
      </Pressable>
    </Animated.View>
  );
}

// The floating pill tab bar, ported from the member app (FloatingTabBar, PillBar): glass pill, blue selected pill that slides,
// label under the icon. Scrolling down shrinks it to just the selected tab.
function PillBar({ state }: { state: { index: number; routes: { key: string; name: string }[] } }) {
  const insets = useSafeAreaInsets();
  const hidden = useNavHidden();
  const routes = ORDER.map((n) => state.routes.find((r) => r.name === n)!).filter(Boolean);
  const activeName = state.routes[state.index].name;
  const index = Math.max(0, routes.findIndex((r) => r.name === activeName));
  const count = routes.length;
  const idx = useSharedValue(index);
  const tgt = useSharedValue(index);
  useEffect(() => {
    tgt.value = index;
    idx.value = withSpring(index, { damping: 15, stiffness: 150, mass: 0.9 });
  }, [index, idx, tgt]);
  const onPlans = activeName === 'plans';
  const planFab = usePlanFab();
  const { planKind, setPlanKind } = useStore();
  const { threads: chatThreads } = useRepo();
  const unreadChats = chatThreads.reduce((a, t) => a + t.unread, 0); // messages waiting for a reply, shown on the Chat tab
  const BW = hasLiquidGlass ? 0 : 2; // the 1 px border of the blur look (none on real glass)
  const compactW = count * ACTIVE_W + 2 * (PAD - 2) + BW; // while scrolling the bar is only as wide as its icons: a 56 px slot each, 4 px round them, and the 1 px border
  const baseBottom = Math.max(insets.bottom - 6, 14);
  // On Plans the nav splits like a drop of liquid: the Plans tab folds away, and a capsule with Workout and Diet stretches out of the pill's right end on a thin neck that thins, snaps and lets it settle.
  // `split` (0 to 1) drives the pill; `emerge` (0 to 1, with a little overshoot so the neck really stretches before it snaps) drives the capsule and the neck.
  const split = useSharedValue(onPlans ? 1 : 0);
  const emerge = useSharedValue(onPlans ? 1 : 0);
  const kindIdx = useSharedValue(planKind === 'Diet plans' ? 1 : 0);
  useEffect(() => { kindIdx.value = withSpring(planKind === 'Diet plans' ? 1 : 0, { damping: 16, stiffness: 190, mass: 0.8 }); }, [planKind, kindIdx]);
  const go = (on: boolean) => {
    split.value = withTiming(on ? 1 : 0, { duration: 380, easing: Easing.out(Easing.cubic) });
    emerge.value = withTiming(on ? 1 : 0, { duration: on ? 620 : 300, easing: on ? Easing.bezier(0.34, 1.5, 0.64, 1) : Easing.out(Easing.cubic) });
  };
  useEffect(() => { go(onPlans); }, [onPlans]); // eslint-disable-line react-hooks/exhaustive-deps
  const availW = useSharedValue(Math.min(Dimensions.get('window').width, 430) - 32); // the room the pill and the capsule share
  // one place that works out where everything is, so the pill, the capsule and the neck always agree
  // t: how far the nav is shrunk by scrolling (0 to 1), sp: how far it is split (0 to 1), av: the room it has. Each animated style passes them in from its own reads, so it updates when any of them changes.
  const place = (t: number, sp: number, av: number) => {
    'worklet';
    const h = BAR_H - 16 * t;
    const pad = PAD - 2 * t;
    const normalW = av - t * (av - compactW);
    // on Plans the pill (Home, Members, Chat) takes three shares and the capsule (Workout, Diet) two, each a little wider
    const tabFull = (av - GAP - 4 * PAD - 2) / (3 + 2 * CAP_K);
    const tabW = tabFull - t * (tabFull - 44); // while scrolling each tab narrows to a 44 px icon slot, so the pill and the capsule pull in from their sides like the single bar does
    const splitW = 3 * tabW + 2 * pad + BW;
    const capTab = CAP_K * tabFull - t * (CAP_K * tabFull - 44);
    const capW = 2 * capTab + 2 * pad; // no border, so no extra 2
    const w = normalW + (splitW - normalW) * sp;
    // when the bar is shrunk on Plans the + sits in line beside the capsule, so all three are centred together
    const group = w + sp * (GAP + capW) + sp * t * (GAP + 48);
    const barLeft = Math.max(0, (av - group) / 2);
    return { t, h, pad, w, capW, barLeft };
  };
  const seg = useDerivedValue(() => { const p = place(hidden?.value ?? 0, split.value, availW.value); return Math.max(0, (p.w - 2 * p.pad - BW) / (3 + (1 - split.value))); });
  const wrap = useAnimatedStyle(() => ({ bottom: baseBottom - 4 * (hidden?.value ?? 0) }));
  const bar = useAnimatedStyle(() => { const p = place(hidden?.value ?? 0, split.value, availW.value); return { width: p.w, marginLeft: p.barLeft, height: p.h, borderRadius: p.h / 2 }; });
  // the selected pill is clipped by its own rounded frame, the same size as the glass, so it can never reach past the bar
  const clip = useAnimatedStyle(() => ({ borderRadius: place(hidden?.value ?? 0, split.value, availW.value).h / 2 }));
  const hl = useAnimatedStyle(() => {
    const p = place(hidden?.value ?? 0, split.value, availW.value);
    const sg = Math.max(0, (p.w - 2 * p.pad - BW) / (3 + (1 - split.value)));
    const stretch = 1 + 0.22 * Math.min(Math.abs(tgt.value - idx.value), 1);
    const hh = p.h - 2 * p.pad;
    return { left: p.pad, width: sg, transform: [{ translateX: idx.value * sg }, { scaleX: stretch }], top: p.pad, height: hh, borderRadius: hh / 2, opacity: 1 - Math.min(split.value * 2, 1) };
  });
  const pad = useAnimatedStyle(() => ({ padding: PAD - 2 * (hidden?.value ?? 0) }));
  // where the capsule is: tucked into the pill's right end at first, then moving out to its place
  const spot = (p: ReturnType<typeof place>, em: number) => {
    'worklet';
    const xp = p.barLeft + p.w;
    const startX = xp - p.capW * 0.55;
    const finalX = xp + GAP;
    const e = Math.max(em, 0); // lands exactly on 1, with the overshoot passing through on the way
    return { x: startX + (finalX - startX) * e, e, p };
  };
  const capsuleStyle = useAnimatedStyle(() => {
    const s0 = spot(place(hidden?.value ?? 0, split.value, availW.value), emerge.value);
    return { bottom: baseBottom - 4 * s0.p.t, left: 16 + s0.x, width: s0.p.capW, height: s0.p.h, borderRadius: s0.p.h / 2, opacity: Math.min(s0.e * 8, 1), transform: [{ scale: 0.8 + 0.2 * Math.min(s0.e, 1) }] };
  });
  const capHl = useAnimatedStyle(() => {
    const p = place(hidden?.value ?? 0, split.value, availW.value);
    const cp = p.pad;
    const sg = Math.max(0, (p.capW - 2 * cp) / 2);
    return { left: cp, width: sg, top: cp, height: p.h - 2 * cp, borderRadius: (p.h - 2 * cp) / 2, transform: [{ translateX: kindIdx.value * sg }] };
  });
  const capPad = useAnimatedStyle(() => ({ padding: PAD - 2 * (hidden?.value ?? 0) }));
  const lab = useAnimatedStyle(() => { const t = hidden?.value ?? 0; return { opacity: 1 - t, height: 14 * (1 - t), marginTop: -3 * t }; });
  // the liquid neck between the pill and the capsule: thick while they overlap, thinner as they pull apart, gone once the gap is GAP
  const neckAnim = useAnimatedProps(() => {
    const p = place(hidden?.value ?? 0, split.value, availW.value);
    const y = p.h / 2;
    const xp = p.barLeft + p.w;
    const a0 = spot(p, emerge.value).x;
    const g = a0 - xp;
    if (hasLiquidGlass || g >= GAP || (split.value === 0 && emerge.value === 0)) return { d: '' }; // real glass has its own join; the dark neck is for the blur look
    const th = g <= 0 ? 1 : 1 - g / GAP;
    const nh = (p.h / 2) * 0.92 * th;
    const m = (xp + a0) / 2;
    const xa = xp, xb = a0, ha = p.h / 2, hb = p.h / 2;
    return { d: 'M' + (xa - 6) + ' ' + (y - ha * 0.82) + ' Q' + m + ' ' + (y - nh) + ' ' + (xb + 6) + ' ' + (y - hb * 0.82) + ' L' + (xb + 6) + ' ' + (y + hb * 0.82) + ' Q' + m + ' ' + (y + nh) + ' ' + (xa - 6) + ' ' + (y + ha * 0.82) + ' Z' };
  });
  const neckBox = useAnimatedStyle(() => { const p = place(hidden?.value ?? 0, split.value, availW.value); return { bottom: baseBottom - 4 * p.t, height: p.h }; });
  const pickKind = (k: string) => { if (Platform.OS !== 'web') Haptics.selectionAsync(); setPlanKind(k); };
  const kinds = [
    { k: 'Workout plans', label: 'Workout', Icon: Dumbbell },
    { k: 'Diet plans', label: 'Diet', Icon: Utensils },
  ];
  return (
    <>
      <Animated.View
        pointerEvents="box-none"
        onLayout={(e: LayoutChangeEvent) => {
          availW.value = e.nativeEvent.layout.width;
        }}
        style={[{ position: 'absolute', left: 16, right: 16, alignItems: 'flex-start', zIndex: 44 }, wrap]}
      >
        <Animated.View
          accessibilityRole="tablist"
          style={[
            { overflow: 'hidden', borderWidth: hasLiquidGlass ? 0 : 1, borderColor: c.navLine, ...(hasLiquidGlass ? null : { shadowColor: c.shadow, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 }) },
            bar,
          ]}
        >
          <GlassBackdrop radius={32} frost={70} uikit />
          {/* the dark wash is for the blur look; real iOS liquid glass is left clean */}
          {hasLiquidGlass ? null : <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,24,31,0.72)' }} />}
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, clip]}>
            <Animated.View style={[{ position: 'absolute', backgroundColor: `${c.btn}D6` }, hl]} />
          </Animated.View>
          <Animated.View style={[{ flex: 1, flexDirection: 'row' }, pad]}>
            {routes.map((r, i) => (
              <TabItem
                key={r.key}
                on={index === i}
                name={r.name}
                seg={seg}
                hidden={hidden}
                split={r.name === 'plans' ? split : undefined}
                badge={r.name === 'chat' ? unreadChats : 0}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync();
                  // start moving the highlight and the split now, not after the new screen has loaded
                  tgt.value = i;
                  if (onPlans) idx.value = i; // the pill has no lit tab on Plans, so the highlight fades in where you tapped
                  else idx.value = withSpring(i, { damping: 15, stiffness: 150, mass: 0.9 });
                  go(r.name === 'plans');
                  router.navigate(`/${r.name}` as never);
                  if (hidden) hidden.value = withTiming(0);
                }}
              />
            ))}
          </Animated.View>
        </Animated.View>
      </Animated.View>
      {/* the liquid neck: a thin bridge in the colour of the pill, drawn between the pill and the capsule while they pull apart */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 16, right: 16, zIndex: 41 }, neckBox]}>
        <Svg width="100%" height="100%">
          <AnimatedPath animatedProps={neckAnim} fill="rgba(28,33,43,0.96)" stroke="rgba(255,255,255,0.1)" strokeWidth={1} />
        </Svg>
      </Animated.View>
      {/* one capsule for both kinds of plan: Workout and Diet side by side, the chosen one lit */}
      <Animated.View accessibilityRole="tablist" pointerEvents={onPlans ? 'auto' : 'none'} style={[{ position: 'absolute', zIndex: 40, overflow: 'hidden', ...(hasLiquidGlass ? null : { shadowColor: c.shadow, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 }) }, capsuleStyle]}>
        <GlassBackdrop radius={32} frost={70} uikit />
        {/* the dark wash is for the blur look; real iOS liquid glass is left clean */}
        {hasLiquidGlass ? null : <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,24,31,0.72)' }} />}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, clip]}>
          <Animated.View style={[{ position: 'absolute', backgroundColor: `${c.btn}D6` }, capHl]} />
        </Animated.View>
        <Animated.View style={[{ flex: 1, flexDirection: 'row' }, capPad]}>
          {kinds.map((g) => {
            const on = planKind === g.k;
            return (
              <Pressable key={g.k} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={g.label + ' plans'} onPress={() => pickKind(g.k)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                <g.Icon size={22} strokeWidth={on ? 2.3 : 1.9} color={on ? c.white : 'rgba(243,244,246,0.95)'} />
                <Animated.Text numberOfLines={1} style={[{ fontFamily: font.geist600, fontSize: fontSizes.xs2, lineHeight: 14, color: on ? c.white : 'rgba(243,244,246,0.95)', overflow: 'hidden' }, lab]}>{g.label}</Animated.Text>
              </Pressable>
            );
          })}
        </Animated.View>
      </Animated.View>
      {onPlans && planFab ? <PlanFab baseBottom={baseBottom} {...planFab} /> : null}
    </>
  );
}

function Bar({ state }: { state: { index: number; routes: { key: string; name: string }[] } }) {
  const { navVersion } = useStore();
  return navVersion === 'New' ? <NewNavBar active={state.routes[state.index].name} /> : <PillBar state={state} />;
}

export default function TabsLayout() {
  return (
    <NavHideProvider>
      {/* lazy: false loads all four tabs up front, so changing tab shows a screen that is already built */}
      <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, animation: 'fade', lazy: false }} tabBar={(p) => <Bar state={p.state as never} />}>
        {ORDER.map((n) => (
          <Tabs.Screen key={n} name={n} options={{ title: LABELS[n] }} />
        ))}
      </Tabs>
    </NavHideProvider>
  );
}
