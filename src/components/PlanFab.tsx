import React, { useState } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Pencil, Plus, Sparkles } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge, GlassBackdrop } from '@/ui/Glass';
import { useNavHidden } from '@/ui/navHide';

// The small + above the nav bar. Tap it and it turns into a cross while two buttons pour out of it, one after the other: they start as a blob inside the + and
// stretch up and settle with a little give, like a gooey menu. Tap the cross, or anywhere else, and they pour back in.

const BTN = 48;
const GAP = 12;
const ROW_H = 56; // a pill in the menu: an icon and one line
const CARD_W = 280;
const OPEN = { duration: 150, easing: Easing.out(Easing.cubic) }; // a short straight rise, no spring and no overshoot

// The two ways to start a plan: two separate pills above the +, the AI one in pink. They fade up from the + one after the other.
function Pill({ base, p, n, row }: { base: number; // base: distance from the screen bottom to the top of the +
 p: { value: number }; n: number; row: { label: string; pink?: boolean; onPress: () => void; icon: React.ReactNode } }) {
  const lift = (ROW_H + 10) * n;
  const st = useAnimatedStyle(() => {
    const e = Math.max((p as { value: number }).value, 0);
    return { opacity: Math.min(e * 2, 1), transform: [{ translateY: (1 - e) * 16 }, { scale: 0.94 + 0.06 * e }] };
  });
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', bottom: base + 10 + lift, transformOrigin: 'center bottom' } as never, st]}>
      <Pressable accessibilityRole="button" accessibilityLabel={row.label} onPress={row.onPress} style={({ pressed }) => ({ width: CARD_W, height: ROW_H, borderRadius: ROW_H / 2, overflow: 'hidden', paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: row.pink ? 'rgba(96,42,74,0.92)' : 'rgba(26,30,38,0.92)', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <GlassBackdrop radius={ROW_H / 2} frost={80} tint={row.pink ? 'rgba(224,112,158,0.62)' : 'rgba(255,255,255,0.1)'} />
        <CardEdge radius={ROW_H / 2} fromOpacity={0.24} toOpacity={0.04} width={1} />
        <View style={{ zIndex: 2 }}>{row.icon}</View>
        <Text numberOfLines={1} style={{ zIndex: 2, fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: row.pink ? c.white : c.ink }}>{row.label}</Text>
      </Pressable>
    </Animated.View>
  );
}

// The heading above the two choices: which kind of plan they make.
function TitleRow({ base, p, text }: { base: number; p: { value: number }; text: string }) {
  const st = useAnimatedStyle(() => ({ opacity: Math.min(Math.max(p.value, 0) * 2, 1) }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', bottom: base + 10 + (ROW_H + 10) * 2 + 4 }, st]}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 25, color: c.ink }}>{text}</Text>
    </Animated.View>
  );
}

// the width of the + pill at rest: it says New workout or New diet
export const fabPillWidth = (kind?: 'workout' | 'diet') => (kind === 'diet' ? 118 : 144);

export function PlanFab({ baseBottom, kind, aiLabel, handLabel, onAi, onHand, inlineWith, barW }: { baseBottom: number; kind: 'workout' | 'diet'; aiLabel: string; handLabel: string; onAi: () => void; onHand: () => void; inlineWith?: number; barW?: [number, number] }) {
  const [open, setOpen] = useState(false);
  const [W, setW] = useState(Math.min(Dimensions.get('window').width, 430));
  const MAIN = inlineWith ?? BTN; // the + is as tall as the bar it sits beside
  // beside the new bar the + is a pill that says what it makes (New workout, New diet); it shrinks to the round + when the bar shrinks
  const word = kind === 'diet' ? 'New diet' : 'New workout';
  const PW = inlineWith ? fabPillWidth(kind) : MAIN;
  const FH = 44; // beside the new bar the + is a small glass pill floating above it, in the middle
  const LW = PW - 54; // the room for the word: the + (20), the gap (6) and the side room (28)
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
    turn.value = withTiming(on ? 1 : 0, { duration: 150, easing: Easing.linear }); // a straight turn, no wobble
    dim.value = withTiming(on ? 1 : 0, { duration: 140, easing: Easing.out(Easing.quad) });
    if (on) { p1.value = withTiming(1, OPEN); p2.value = withDelay(40, withTiming(1, OPEN)); }
    else { p2.value = withTiming(0, { duration: 110, easing: Easing.in(Easing.quad) }); p1.value = withDelay(30, withTiming(0, { duration: 110, easing: Easing.in(Easing.quad) })); }
  };
  const go = (fn: () => void) => () => { set(false); setTimeout(fn, 80); };
  // While the nav bar is shrunk (t = 1) it is 48 high and the + is the same 48, sitting in line right beside the pill and the capsule, 8 px from them.
  // At rest it floats above the nav bar at the right. An open menu always uses the resting place.
  const spot = useAnimatedStyle(() => {
    const k = t.value * (1 - dim.value);
    // the nav group at t = 1: pill (3 tabs of 44) + 8 gap + capsule (2 tabs of 44), each with 3 px padding, centred in the room it has
    const av = W - 32;
    const bar = 3 * 44 + 2 * 3 + 2 + 8 + 2 * 44 + 2 * 3; // the pill and the capsule
    const beside = 16 + Math.max(0, (av - (bar + 8 + BTN)) / 2) + bar + 8; // all three are centred as a group
    const rest = W - 16 - BTN;
    // inlineWith: the height of a bar at the bottom; the + sits at the right end of the same line, centred on the bar, and stays there
    // inlineWith: the + sits on the bar's line, and the bar and the + are centred together; barW is the bar's width at rest and when shrunk
    if (inlineWith) {
      // above the bar, in the middle; it drops with the bar as the bar shrinks, and turns into the round + (no word)
      const k2 = t.value * (1 - dim.value);
      const pw = PW + (FH - PW) * Math.max(k2, dim.value); // open: a round cross with no word
      return { width: pw, height: FH, left: (W - pw) / 2, bottom: baseBottom + MAIN + 12 - 20 * k2 };
    }
    return { left: rest + (Math.min(beside, W - 16 - BTN) - rest) * k, bottom: (baseBottom + 64 + 14) + ((baseBottom - 4) - (baseBottom + 64 + 14)) * k };
  });
  const word_ = useAnimatedStyle(() => { const k = Math.max(t.value * (1 - dim.value), dim.value); return { width: LW * (1 - k), opacity: 1 - k, marginLeft: 6 * (1 - k) }; });
  const rot = useAnimatedStyle(() => ({ transform: [{ rotate: turn.value * 45 + 'deg' }] }));
  const shade = useAnimatedStyle(() => ({ opacity: dim.value }));
  return (
    <>
      <View pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[StyleSheet.absoluteFill, { zIndex: -1 }]} />
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[StyleSheet.absoluteFill, { zIndex: 38, backgroundColor: 'rgba(8,10,14,0.72)' }, shade]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => set(false)} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 46 }]}>
        <TitleRow base={baseBottom + (inlineWith ? MAIN + 12 + FH : MAIN)} p={p2} text={kind === 'diet' ? 'New diet plan' : 'New workout plan'} />
        <Pill base={baseBottom + (inlineWith ? MAIN + 12 + FH : MAIN)} p={p2} n={1} row={{ label: handLabel, onPress: go(onHand), icon: <Pencil size={22} color={c.ink} /> }} />
        <Pill base={baseBottom + (inlineWith ? MAIN + 12 + FH : MAIN)} p={p1} n={0} row={{ label: aiLabel, pink: true, onPress: go(onAi), icon: <Sparkles size={22} color={c.white} /> }} />
      </View>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', width: MAIN, height: MAIN, zIndex: 46 }, spot]}>
        <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Close' : inlineWith ? word + ' plan' : 'New plan'} accessibilityState={{ expanded: open }} onPress={() => set(!open)}>
          {inlineWith ? (
            <Animated.View style={{ height: FH, borderRadius: FH / 2, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: 'rgba(44,50,60,0.8)' }}>
              <GlassBackdrop radius={FH / 2} frost={80} tint="rgba(255,255,255,0.22)" />
              <CardEdge radius={FH / 2} fromOpacity={0.28} toOpacity={0.05} width={1} />
              <Animated.View style={[{ zIndex: 2 }, rot]}><Plus size={20} color={c.white} /></Animated.View>
              <Animated.Text numberOfLines={1} style={[{ zIndex: 2, fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white, overflow: 'hidden' }, word_]}>{word}</Animated.Text>
            </Animated.View>
          ) : (
            <View style={{ width: MAIN, height: MAIN, borderRadius: MAIN / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
              <Animated.View style={rot}><Plus size={22} color={c.dark} /></Animated.View>
            </View>
          )}
        </Pressable>
      </Animated.View>
    </>
  );
}
