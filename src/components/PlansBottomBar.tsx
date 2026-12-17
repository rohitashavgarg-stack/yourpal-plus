import React, { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dumbbell, Utensils } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { c, font, fontSizes } from '@/theme/tokens';
import { GlassBackdrop, hasLiquidGlass } from '@/ui/Glass';
import { useNavHidden } from '@/ui/navHide';
import { PlanFab } from '@/components/PlanFab';
import { usePlanFab } from '@/components/planFabStore';
import { useStore } from '@/state/store';

const BAR_H = 64;
const PAD = 5;
const TAB_W = 104; // each of the two tabs
const SHRINK = 16;
const EDGE = hasLiquidGlass ? 0 : 2; // the bar's border (1 px a side) only exists without liquid glass; the sizes below must not count it on iOS
const SMALL_TAB = 60; // each tab's width once the bar is shrunk by scrolling

const KINDS = [
  { k: 'Workout plans', label: 'Workout', Icon: Dumbbell },
  { k: 'Diet plans', label: 'Diet', Icon: Utensils },
];

// The new version of Plans: it is its own page, so the bar at the bottom holds only Workout and Diet, and the + for a new plan floats above it.
export function PlansBottomBar() {
  const insets = useSafeAreaInsets();
  const { planKind, setPlanKind } = useStore();
  const fab = usePlanFab();
  const idx = useSharedValue(planKind === 'Diet plans' ? 1 : 0);
  useEffect(() => { idx.value = withTiming(planKind === 'Diet plans' ? 1 : 0, { duration: 200, easing: Easing.out(Easing.cubic) }); }, [planKind, idx]); // a plain slide: no overshoot while the bar is small
  const hidden = useNavHidden();
  const none = useSharedValue(0);
  const t = hidden ?? none; // 0 at rest, 1 when the page is scrolled down
  const tabW = (k: number) => { 'worklet'; return TAB_W + (SMALL_TAB - TAB_W) * k; };
  const hl = useAnimatedStyle(() => { const h = BAR_H - SHRINK * t.value - 2 * PAD - EDGE; return { width: tabW(t.value), height: h, borderRadius: h / 2, transform: [{ translateX: idx.value * tabW(t.value) }] }; });
  const box = useAnimatedStyle(() => { const h = BAR_H - SHRINK * t.value; return { width: 2 * tabW(t.value) + 2 * PAD + EDGE, height: h, borderRadius: h / 2 }; });
  const cell = useAnimatedStyle(() => ({ width: tabW(t.value) }));
  const lab = useAnimatedStyle(() => ({ opacity: 1 - t.value, height: 14 * (1 - t.value), marginTop: -3 * t.value }));
  const lift = useAnimatedStyle(() => ({ bottom: Math.max(insets.bottom - 6, 14) - 4 * t.value, paddingRight: 0 }));
  const baseBottom = Math.max(insets.bottom - 6, 14);
  return (
    <>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 44 }, lift]}>
        <Animated.View
          accessibilityRole="tablist"
          style={[{ overflow: 'hidden', borderWidth: hasLiquidGlass ? 0 : 1, borderColor: c.navLine, ...(hasLiquidGlass ? null : { shadowColor: c.shadow, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } }) }, box]}
        >
          <GlassBackdrop radius={BAR_H / 2} frost={70} uikit />
          {hasLiquidGlass ? null : <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,24,31,0.72)' }} />}
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: PAD, top: PAD, backgroundColor: `${c.btn}D6` }, hl]} />
          <View style={{ flex: 1, flexDirection: 'row', padding: PAD }}>
            {KINDS.map((g) => {
              const on = planKind === g.k;
              const col = on ? c.white : 'rgba(243,244,246,0.95)';
              return (
                <Animated.View key={g.k} style={cell}>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={g.label + ' plans'}
                  onPress={() => { if (Platform.OS !== 'web') Haptics.selectionAsync(); if (hidden && hidden.value > 0) hidden.value = withTiming(0, { duration: 220 }); /* the list changes under the bar: bring the bar back to full size on purpose, not as a side effect of the list jumping */ setPlanKind(g.k); }}
                  style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? 0.7 : 1 })}
                >
                  <g.Icon size={22} strokeWidth={on ? 2.3 : 1.9} color={col} />
                  <Animated.Text numberOfLines={1} style={[{ fontFamily: font.geist600, fontSize: fontSizes.xs2, lineHeight: 14, color: col, overflow: 'hidden' }, lab]}>{g.label}</Animated.Text>
                </Pressable>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
      {fab ? <PlanFab baseBottom={baseBottom} inlineWith={BAR_H} barW={[2 * TAB_W + 2 * PAD + 2, 2 * SMALL_TAB + 2 * PAD + 2]} {...fab} /> : null}
    </>
  );
}
