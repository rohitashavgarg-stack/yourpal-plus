import React, { useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Pencil, Plus, Sparkles } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import { useNavHidden } from '@/ui/navHide';

// The small + above the nav bar. Tap it and it turns into a cross while two buttons pour out of it, one after the other: they start as a blob inside the + and
// stretch up and settle with a little give, like a gooey menu. Tap the cross, or anywhere else, and they pour back in.

const BTN = 48;
const GAP = 12;
const SPRING = { damping: 11, stiffness: 190, mass: 0.8 };

function Item({ p, dim, n, pink, label, a11y, onPress, children }: { p: { value: number }; dim: { value: number }; n: number; pink?: boolean; label: string; a11y: string; onPress: () => void; children: React.ReactNode }) {
  const lift = (BTN + GAP) * n;
  const st = useAnimatedStyle(() => {
    const v = (p as { value: number }).value;
    const e = Math.max(v, 0);
    // starts squashed into the + (small and low), stretches tall as it rises, then settles at its own size
    const stretch = 1 + Math.sin(Math.min(e, 1) * Math.PI) * 0.22;
    return { opacity: Math.min(e * 3, 1) * Math.min((dim as { value: number }).value * 4, 1), transform: [{ translateY: (1 - e) * lift }, { scaleX: 0.3 + 0.7 * e }, { scaleY: (0.3 + 0.7 * e) * stretch }] };
  });
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', right: 0, width: 280, flexDirection: 'row', justifyContent: 'flex-end', bottom: lift + BTN + GAP, transformOrigin: 'right bottom' } as never, st]}>
      <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={{ height: BTN, borderRadius: BTN / 2, paddingLeft: 8, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden', backgroundColor: pink ? '#B4478E' : c.card }}>
        {pink ? <LinearGradient pointerEvents="none" colors={['#8E3A8A', '#E0709E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
        {children}
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: pink ? c.white : c.ink }}>{label}</Text>
        {pink ? null : <CardEdge radius={BTN / 2} />}
      </Pressable>
    </Animated.View>
  );
}

export function PlanFab({ baseBottom, aiLabel, handLabel, onAi, onHand }: { baseBottom: number; aiLabel: string; handLabel: string; onAi: () => void; onHand: () => void }) {
  const [open, setOpen] = useState(false);
  const [W, setW] = useState(Math.min(Dimensions.get('window').width, 430));
  const navHidden = useNavHidden();
  const none = useSharedValue(0);
  const t = navHidden ?? none; // how far the nav bar has shrunk (0 to 1): the + shrinks and drops with it
  const turn = useSharedValue(0);
  const dim = useSharedValue(0);
  const p1 = useSharedValue(0);
  const p2 = useSharedValue(0);
  const set = (on: boolean) => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ }
    setOpen(on);
    turn.value = withTiming(on ? 1 : 0, { duration: 200, easing: Easing.linear }); // a straight turn, no wobble
    dim.value = withTiming(on ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) });
    if (on) { p1.value = withSpring(1, SPRING); p2.value = withDelay(70, withSpring(1, SPRING)); }
    else { p2.value = withTiming(0, { duration: 160, easing: Easing.in(Easing.quad) }); p1.value = withDelay(50, withTiming(0, { duration: 160, easing: Easing.in(Easing.quad) })); }
  };
  const go = (fn: () => void) => () => { set(false); setTimeout(fn, 120); };
  // While the nav bar is shrunk (t = 1) it is 48 high and the + is the same 48, sitting in line right beside the pill and the capsule, 8 px from them.
  // At rest it floats above the nav bar at the right. An open menu always uses the resting place.
  const spot = useAnimatedStyle(() => {
    const k = t.value * (1 - dim.value);
    // the nav group at t = 1: pill (3 tabs of 44) + 8 gap + capsule (2 tabs of 44), each with 3 px padding, centred in the room it has
    const av = W - 32;
    const bar = 3 * 44 + 2 * 3 + 2 + 8 + 2 * 44 + 2 * 3; // the pill and the capsule
    const beside = 16 + Math.max(0, (av - (bar + 8 + BTN)) / 2) + bar + 8; // all three are centred as a group
    const rest = W - 16 - BTN;
    return { left: rest + (Math.min(beside, W - 16 - BTN) - rest) * k, bottom: (baseBottom + 64 + 14) + ((baseBottom - 4) - (baseBottom + 64 + 14)) * k };
  });
  const rot = useAnimatedStyle(() => ({ transform: [{ rotate: turn.value * 45 + 'deg' }] }));
  const shade = useAnimatedStyle(() => ({ opacity: dim.value }));
  return (
    <>
      <View pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[StyleSheet.absoluteFill, { zIndex: -1 }]} />
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { zIndex: 38, backgroundColor: 'rgba(8,10,14,0.72)' }, shade]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => set(false)} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', width: BTN, height: BTN, zIndex: 46 }, spot]}>
        <Item p={p2} dim={dim} n={1} label={handLabel} a11y={handLabel} onPress={go(onHand)}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Pencil size={16} color={c.ink} /></View>
        </Item>
        <Item p={p1} dim={dim} n={0} pink label={aiLabel} a11y={aiLabel} onPress={go(onAi)}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}><Sparkles size={16} color={c.white} /></View>
        </Item>
        <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Close' : 'New plan'} accessibilityState={{ expanded: open }} onPress={() => set(!open)}>
          <View style={{ width: BTN, height: BTN, borderRadius: BTN / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
            <Animated.View style={rot}><Plus size={22} color={c.dark} /></Animated.View>
          </View>
        </Pressable>
      </Animated.View>
    </>
  );
}
