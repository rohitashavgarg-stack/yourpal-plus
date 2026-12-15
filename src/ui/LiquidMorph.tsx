import React from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LiquidSurface, hasLiquidGlass } from '@/ui/Glass';
import { haptic } from '@/ui/haptic';

// A button and its popup as ONE piece of liquid glass, as in iOS: tap the button and the glass itself stretches out into the popup (the button fades as the content fades in),
// close it and it folds back into the button. Both sizes are anchored to the top right, so it opens down and to the left from where the button sits.
// `closed` is what the button shows, `children` is what the popup shows. Place it with `top` (and `right`); the page keeps an empty slot where the button would be.
export function LiquidMorph({ top, right = 16, open, onOpen, label, closedSize, openSize, closed, children, zIndex = 62, center }: {
  // center: the size of the screen. The button then grows into a popup in the middle of it instead of growing down from its corner
  center?: { w: number; h: number };
  top: number; right?: number; open: boolean; onOpen: () => void; label: string;
  closedSize: [number, number]; openSize: [number, number]; closed: React.ReactNode; children: React.ReactNode; zIndex?: number;
}) {
  const [cw, ch] = closedSize;
  const [ow, oh] = openSize;
  const p = useSharedValue(open ? 1 : 0);
  const was = React.useRef(open);
  React.useEffect(() => {
    // opens with the small overshoot of the iPhone menus, folds back without one
    p.value = open ? withSpring(1, { damping: 17, stiffness: 260, mass: 0.8 }) : withTiming(0, { duration: 240, easing: Easing.bezier(0.32, 0.72, 0, 1) });
    if (was.current !== open) { if (open) haptic.open(); else haptic.close(); was.current = open; }
  }, [open, p]);
  const rClosed = ch / 2;
  const box = useAnimatedStyle(() => ({ width: cw + (ow - cw) * p.value, height: ch + (oh - ch) * p.value, borderRadius: rClosed + (26 - rClosed) * p.value, shadowOpacity: hasLiquidGlass ? 0 : 0.3 + 0.2 * p.value }));
  const dark = useAnimatedStyle(() => ({ opacity: 0.34 * p.value }));
  const cx = center ? center.w - right - cw : 0;
  const ox = center ? (center.w - ow) / 2 : 0;
  const oy = center ? Math.max(24, (center.h - oh) / 2) : 0;
  const place = useAnimatedStyle(() => (center ? { left: cx + (ox - cx) * p.value, top: top + (oy - top) * p.value } : {}));
  // on a phone the glass is drawn outside the box (overflow visible), so the content gets its own rounded clip: nothing spills past the glass while it grows
  const clip = useAnimatedStyle(() => ({ borderRadius: rClosed + (26 - rClosed) * p.value }));
  const closedFade = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - p.value * 3) }));
  const openFade = useAnimatedStyle(() => ({ opacity: Math.max(0, (p.value - 0.45) * 1.8) }));
  return (
    <Animated.View style={[{ position: 'absolute', ...(center ? null : { top, right }), zIndex, overflow: hasLiquidGlass ? 'visible' : 'hidden', ...(hasLiquidGlass ? null : { shadowColor: '#000', shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 8 }) } as never, box, place]}>
      <LiquidSurface radius={26} dark={0} uikit />
      {hasLiquidGlass ? null : <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgb(18,22,30)' }, dark]} />}
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }, clip]}>
      <Animated.View pointerEvents={open ? 'none' : 'auto'} style={[{ position: 'absolute', top: 0, ...(center ? { left: 0 } : { right: 0 }), width: cw, height: ch }, closedFade]}>
        <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: open }} onPress={onOpen} style={{ width: cw, height: ch, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 3 }}>
          {closed}
        </Pressable>
      </Animated.View>
      <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[{ position: 'absolute', top: 0, ...(center ? { left: 0 } : { right: 0 }), width: ow }, openFade]}>
        {children}
      </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
