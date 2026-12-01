import React from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { c, font } from '@/theme/tokens';
import { LiquidSurface } from '@/ui/Glass';
import { haptic } from '@/ui/haptic';

export type MenuItem = { label: string; Icon: React.ComponentType<{ size?: number; color?: string }>; onPress: () => void; off?: boolean; danger?: boolean; dividerBefore?: boolean };

// The popup a three dots button opens: it floats right under the button, on liquid glass, with an icon and a label per row.
// A destructive row is red and set apart by a line. Position it with `style` (top or bottom, and right).
export function ContextMenu({ items, style, width = 264 }: { items: MenuItem[]; style?: StyleProp<ViewStyle>; width?: number }) {
  return (
    <View
      accessibilityViewIsModal
      style={[
        { position: 'absolute', zIndex: 30, width, borderRadius: 22, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 } as never,
        style,
      ]}
    >
      <LiquidSurface radius={22} dark={0.34} />
      <View style={{ padding: 6, zIndex: 2 }}>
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
      </View>
    </View>
  );
}
