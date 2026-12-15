import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeOut, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { MoreHorizontal } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { LiquidSurface, hasLiquidGlass } from '@/ui/Glass';
import { haptic } from '@/ui/haptic';

export type MenuItem = { label: string; Icon: React.ComponentType<{ size?: number; color?: string }>; onPress: () => void; off?: boolean; danger?: boolean; dividerBefore?: boolean };

// The popup a three dots button opens: it floats right under the button, on liquid glass, with an icon and a label per row.
// A destructive row is red and set apart by a line. Position it with `style` (top or bottom, and right).
// morph: the box of the three dots button it comes from (its top and right in the same parent, and its size). The button itself stretches into the menu there:
// the glass starts as the button, grows to the menu and the dots fade out as the rows fade in. Without it the menu grows out of the nearest corner instead.
export type MenuMorph = { top?: number; right?: number; left?: number; size: number; radius?: number };
export function ContextMenu({ items, style, width = 264, morph, onClose }: { items: MenuItem[]; style?: StyleProp<ViewStyle>; width?: number; morph?: MenuMorph; onClose?: () => void }) {
  const fullH = items.length * 46 + items.filter((i) => i.dividerBefore).length * 9 + 12;
  // The popup grows out of the corner nearest its button (the button is at the top or bottom, left or right of it), so the three dots turn into the menu where they sit.
  const flat = (StyleSheet.flatten(style) ?? {}) as ViewStyle;
  const origin = (flat.bottom != null ? 'bottom ' : 'top ') + (flat.left != null && flat.right == null ? 'left' : 'right');
  const p = useSharedValue(0);
  React.useEffect(() => { haptic.open(); p.value = withSpring(1, { damping: 17, stiffness: 260, mass: 0.8 }); }, [p]); // the small bounce of the iPhone menus
  const grow = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2.5), transform: [{ scale: 0.3 + 0.7 * p.value }] }));
  const fade = useAnimatedStyle(() => ({ opacity: Math.max(0, (p.value - 0.55) * 2.2) }));
  const sz = morph?.size ?? 44;
  const box = useAnimatedStyle(() => ({ width: sz + (width - sz) * p.value, height: sz + (fullH - sz) * p.value, borderRadius: (morph?.radius ?? sz / 2) + (22 - (morph?.radius ?? sz / 2)) * p.value }));
  const dots = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - p.value * 3) }));
  return (
    <Animated.View
      exiting={FadeOut.duration(100)}
      accessibilityViewIsModal
      {...({ dataSet: { ctxmenu: '1' } } as object)}
      style={[
        { position: 'absolute', zIndex: 30, width, borderRadius: 22, overflow: hasLiquidGlass ? 'visible' : 'hidden', ...(hasLiquidGlass ? null : { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 }) } as never,
        style,
        morph ? ({ top: morph.top, right: morph.right, left: morph.left, bottom: undefined, width: undefined } as ViewStyle) : null,
        morph ? box : ({ transformOrigin: origin } as ViewStyle),
        morph ? null : grow,
      ]}
    >
      <LiquidSurface radius={22} dark={0.34} uikit />
      {morph ? (
        <Animated.View style={[{ position: 'absolute', top: 0, right: morph.right == null ? undefined : 0, left: morph.left == null ? undefined : 0, width: sz, height: sz, zIndex: 3 }, dots]} pointerEvents="box-none">
          <Pressable accessibilityRole="button" accessibilityLabel="Close menu" onPress={onClose} style={{ width: sz, height: sz, alignItems: 'center', justifyContent: 'center' }}>
            <MoreHorizontal size={18} color={c.ink} />
          </Pressable>
        </Animated.View>
      ) : null}
      <Animated.View style={[{ padding: 6, zIndex: 2, width, alignSelf: morph?.left != null ? 'flex-start' : 'flex-end' }, fade]}>
        {items.map((it) => (
          <View key={it.label}>
            {it.dividerBefore ? <View style={{ height: 1, marginVertical: 4, marginHorizontal: 8, backgroundColor: 'rgba(255,255,255,0.12)' }} /> : null}
            <Pressable
              disabled={it.off}
              accessibilityRole="button"
              accessibilityLabel={it.label}
              accessibilityState={{ disabled: !!it.off }}
              onPress={() => { it.danger ? haptic.warn() : haptic.pick(); it.onPress(); }}
              style={({ pressed }) => ({ height: 46, paddingHorizontal: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: it.off ? 0.35 : 1, backgroundColor: pressed ? 'rgba(255,255,255,0.1)' : 'transparent' })}
            >
              <it.Icon size={20} color={it.danger ? c.red : c.ink} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 15.5, lineHeight: 22, color: it.danger ? c.red : c.ink }}>{it.label}</Text>
            </Pressable>
          </View>
        ))}
      </Animated.View>
    </Animated.View>
  );
}
