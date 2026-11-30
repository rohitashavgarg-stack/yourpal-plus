/* eslint-disable react-hooks/immutability -- reanimated shared values are written from animation callbacks */
import React, { useEffect } from 'react';
import { Dimensions, LayoutChangeEvent, Platform, Pressable, Text, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import Animated, { Easing, SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, LayoutGrid, MessageSquare, Pencil, Plus, Sparkles, Users, X, Dumbbell, Utensils } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { c, font, fontSizes } from '@/theme/tokens';
import { GlassBackdrop, hasLiquidGlass } from '@/ui/Glass';
import { NavHideProvider, useNavHidden } from '@/ui/navHide';
import { useRepo, useStore } from '@/state/store';
import { Sparkle3D } from '@/ui/Sparkle3D';

const ICONS: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>> = {
  dashboard: LayoutGrid,
  members: Users,
  chat: MessageSquare,
  plans: ClipboardList,
};
const LABELS: Record<string, string> = { dashboard: 'Dashboard', members: 'Members', chat: 'Chat', plans: 'Plans' };
const ORDER = ['dashboard', 'members', 'chat', 'plans'];

const BAR_H = 64; // the height of the bar at rest
const PAD = 5; // the small margin between the selected pill and the edge of the bar
const ACTIVE_W = 56; // width of the one tab that stays while the bar is shrunk
const PLUS_GAP = 8; // the space between the bar and the plus button, so they read as one group
const PLUS_ROOM = BAR_H + PLUS_GAP; // the room the plus button takes beside the bar on Plans

// One tab. While the bar is shrunk (t = 1) the selected tab stays, the other tabs close up and fade out.
function TabItem({ on, name, seg, hidden, onPress, badge = 0 }: { on: boolean; name: string; seg: SharedValue<number>; hidden: SharedValue<number> | undefined; onPress: () => void; badge?: number }) {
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
  return (
    <Animated.View style={{ flex: 1, overflow: 'hidden' }}>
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
            <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -14, minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: '#FF5A52', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 6, zIndex: 5 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 17, color: '#fff' }}>{badge > 9 ? '9+' : badge}</Text>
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
  const { openSheet, planKind } = useStore();
  const [menu, setMenu] = React.useState(false);
  const { threads: chatThreads } = useRepo();
  const unreadChats = chatThreads.reduce((a, t) => a + t.unread, 0); // messages waiting for a reply, shown on the Chat tab
  const compactW = count * ACTIVE_W + 2 * (PAD - 2) + 2; // while scrolling the bar is only as wide as its icons: a 56 px slot each, 4 px round them, and the 1 px border
  const baseBottom = Math.max(insets.bottom - 6, 14);
  // One value, 0 to 1, drives the Plans change: the bar narrows and shifts left while the plus button glides in, all together.
  const plusT = useSharedValue(onPlans ? 1 : 0);
  useEffect(() => {
    plusT.value = withTiming(onPlans ? 1 : 0, { duration: 340, easing: Easing.out(Easing.cubic) });
    if (!onPlans) setMenu(false);
  }, [onPlans, plusT]);
  const availW = useSharedValue(Math.min(Dimensions.get('window').width, 430) - 32); // the room the bar and the plus share
  const fullW = useDerivedValue(() => availW.value - PLUS_ROOM * plusT.value); // the bar's width at rest
  const seg = useDerivedValue(() => (fullW.value - 2 * PAD - 2) / count); // width of one tab at rest
  const wrap = useAnimatedStyle(() => ({ bottom: baseBottom - 4 * (hidden?.value ?? 0) }));
  const bar = useAnimatedStyle(() => {
    const t = hidden?.value ?? 0;
    const h = BAR_H - 16 * t;
    const w = fullW.value - t * (fullW.value - compactW);
    // the bar, and on Plans the bar and the plus button together, are centred as one group
    const group = w + plusT.value * (PLUS_GAP + h);
    const left = (availW.value - group) / 2;
    return { width: w, marginLeft: Math.max(0, left), height: h, borderRadius: h / 2 };
  });
  const hl = useAnimatedStyle(() => {
    const t = hidden?.value ?? 0;
    const pad = PAD - 2 * t;
    const hh = BAR_H - 16 * t - 2 * pad;
    const stretch = 1 + 0.22 * Math.min(Math.abs(tgt.value - idx.value), 1);
    const w = fullW.value - t * (fullW.value - compactW);
    const sg = Math.max(0, (w - 2 * pad - 2) / count); // one tab's width at this moment
    return { left: pad, width: sg, transform: [{ translateX: idx.value * sg }, { scaleX: stretch }], top: pad, height: hh, borderRadius: hh / 2 };
  });
  const pad = useAnimatedStyle(() => ({ padding: PAD - 2 * (hidden?.value ?? 0) }));
  // Same height and the same bottom edge as the bar, also while the bar shrinks.
  const plus = useAnimatedStyle(() => {
    const t = hidden?.value ?? 0;
    const h = BAR_H - 16 * t;
    const p = plusT.value;
    // right after the bar, with the same gap whether the bar is full or shrunk
    const w = fullW.value - t * (fullW.value - compactW);
    const group = w + p * (PLUS_GAP + h);
    const barLeft = Math.max(0, (availW.value - group) / 2);
    return { bottom: baseBottom - 4 * t, left: 16 + barLeft + w + PLUS_GAP, width: h, height: h, borderRadius: h / 2, opacity: p, transform: [{ translateX: (1 - p) * 20 }, { scale: 0.6 + 0.4 * p }] };
  });
  return (
    <>
      <LinearGradient pointerEvents="none" colors={['rgba(14,17,22,0)', c.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.max(insets.bottom, 0) + 120 }} />
      <Animated.View
        pointerEvents="box-none"
        onLayout={(e: LayoutChangeEvent) => {
          availW.value = e.nativeEvent.layout.width;
        }}
        style={[{ position: 'absolute', left: 16, right: 16, alignItems: 'flex-start' }, wrap]}
      >
        <Animated.View
          accessibilityRole="tablist"
          style={[
            { overflow: 'hidden', borderWidth: hasLiquidGlass ? 0 : 1, borderColor: c.navLine, shadowColor: c.shadow, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
            bar,
          ]}
        >
          <GlassBackdrop radius={32} frost={70} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,24,31,0.72)' }} />
          <Animated.View style={[{ position: 'absolute', backgroundColor: `${c.btn}D6`, shadowColor: c.btn, shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }, hl]} />
          <Animated.View style={[{ flex: 1, flexDirection: 'row' }, pad]}>
            {routes.map((r, i) => (
              <TabItem
                key={r.key}
                on={index === i}
                name={r.name}
                seg={seg}
                hidden={hidden}
                badge={r.name === 'chat' ? unreadChats : 0}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync();
                  // start moving the highlight and the plus button now, not after the new screen has loaded
                  tgt.value = i;
                  idx.value = withSpring(i, { damping: 15, stiffness: 150, mass: 0.9 });
                  plusT.value = withTiming(r.name === 'plans' ? 1 : 0, { duration: 340, easing: Easing.out(Easing.cubic) });
                  router.navigate(`/${r.name}` as never);
                  if (hidden) hidden.value = withTiming(0);
                }}
              />
            ))}
          </Animated.View>
        </Animated.View>
      </Animated.View>
      {onPlans ? (
        <>
          {menu ? <Pressable accessibilityLabel="Close menu" onPress={() => setMenu(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }} /> : null}
          {menu ? (
            <View style={{ position: 'absolute', right: 16, bottom: baseBottom + BAR_H + 10, zIndex: 41, width: 264, borderRadius: 20, backgroundColor: '#242A34', padding: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
              {[
                { k: 'workout', title: 'Workout plan', Icon: Dumbbell },
                { k: 'diet', title: 'Diet plan', Icon: Utensils },
              ].map((g, gi) => (
                <View key={g.k}>
                  {gi ? <View style={{ height: 1, backgroundColor: c.line, marginHorizontal: 12, marginVertical: 4 }} /> : null}
                  <View style={{ height: 32, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <g.Icon size={15} color={c.muted} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{g.title}</Text>
                  </View>
                  <Pressable onPress={() => { setMenu(false); router.push(('/draft?kind=' + g.k) as never); }} accessibilityRole="button" accessibilityLabel={g.title + ', draft with AI'} style={{ height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 }}>
                    <Sparkle3D size={26} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Draft with AI</Text>
                  </Pressable>
                  <Pressable onPress={() => { setMenu(false); router.push(('/plan/new?kind=' + g.k) as never); }} accessibilityRole="button" accessibilityLabel={g.title + ', create by hand'} style={{ height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 }}>
                    <Pencil size={20} color={c.ink} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Create by hand</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
      {/* the plus button is always there, so it can glide in and out with the bar instead of popping up */}
      <Animated.View pointerEvents={onPlans ? 'auto' : 'none'} style={[{ position: 'absolute', zIndex: 42 }, plus]}>
            <Pressable
              onPress={() => setMenu((m) => !m)}
              accessibilityRole="button"
              accessibilityLabel="New plan"
              accessibilityState={{ expanded: menu }}
              style={{ width: '100%', height: '100%', borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFFFFF', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}
            >
              <LinearGradient pointerEvents="none" colors={['#FFFFFF', '#F7F8FA']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              <View style={{ zIndex: 2 }}>{menu ? <X size={26} color={c.dark} strokeWidth={2.4} /> : <Plus size={26} color={c.dark} strokeWidth={2.4} />}</View>
            </Pressable>
      </Animated.View>
    </>
  );
}

export default function TabsLayout() {
  return (
    <NavHideProvider>
      {/* lazy: false loads all four tabs up front, so changing tab shows a screen that is already built */}
      <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, animation: 'fade', lazy: false }} tabBar={(p) => <PillBar state={p.state as never} />}>
        {ORDER.map((n) => (
          <Tabs.Screen key={n} name={n} options={{ title: LABELS[n] }} />
        ))}
      </Tabs>
    </NavHideProvider>
  );
}
