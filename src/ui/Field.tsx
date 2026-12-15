import React, { useEffect, useState } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { GlassBackdrop, hasLiquidGlass } from './Glass';

// iOS liquid glass draws its own rim. Drawing ours on top gives two strokes, so the resting line is left out there.
const EDGE = hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.12)';

// Same text fields as the member app (design-system Input): 56 px, radius 28, glass fill, Geist medium 16 for the text.
// The focus outline is drawn over the edge by its own layer (a 1.5 px blue line and a soft outer halo) that fades in, so the box never changes size
// and the line is even all the way round. Amber on error.
export function Field({ error, leading, trailing, style, solid, glass, round, ...rest }: TextInputProps & { error?: boolean; leading?: React.ReactNode; trailing?: React.ReactNode; solid?: boolean; glass?: boolean; round?: boolean }) {
  const [focus, setFocus] = useState(false);
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = withTiming(focus || error ? 1 : 0, { duration: 180 });
  }, [focus, error, f]);
  const show = useAnimatedStyle(() => ({ opacity: f.value }));
  const col = error ? c.amber : c.btn;
  // solid: the same box as the code boxes on the sign-in page (surface fill, a quiet line, radius 18, lit in blue when it has focus)
  const H = solid && !round ? 58 : 56;
  const RAD = solid && !round ? radii.md : radii.xl; // round: a solid field with the full radius, as in the member app
  return (
    <View style={{ height: H }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -4, left: -4, right: -4, bottom: -4, borderRadius: RAD + 4, borderWidth: 3, borderColor: col + '33' }, show]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', height: H, borderRadius: RAD, borderWidth: 1, borderColor: glass ? (hasLiquidGlass ? 'transparent' : focus ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.26)') : solid ? c.line : EDGE, backgroundColor: glass ? 'transparent' : solid ? (focus ? 'rgba(76,130,247,0.14)' : c.surface) : undefined, overflow: 'hidden', paddingHorizontal: 18, gap: 10 }}>
        {glass ? <GlassBackdrop radius={RAD} frost={90} tint={focus ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.14)'} /> : solid ? null : <GlassBackdrop radius={radii.xl} tint="rgba(26,31,40,0.62)" />}
        {leading ? <View style={{ zIndex: 1 }}>{leading}</View> : null}
        <TextInput
          placeholderTextColor={glass ? 'rgba(255,255,255,0.6)' : '#B4BBC8'}
          {...rest}
          onFocus={(e) => {
            setFocus(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            rest.onBlur?.(e);
          }}
          style={[{ flex: 1, fontFamily: font.geist500, fontSize: fontSizes.basePlus, color: c.ink, height: '100%', minWidth: 0, zIndex: 1, outlineStyle: 'none' } as never, style]}
        />
        {trailing ? <View style={{ zIndex: 1 }}>{trailing}</View> : null}
      </View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: RAD, borderWidth: 1.5, borderColor: col }, show]} />
    </View>
  );
}

// The box of a field without a text input (a button that looks like a field, like the country code).
export function FieldBox({ children, style, solid, glass }: { children: React.ReactNode; style?: object; solid?: boolean; glass?: boolean }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', height: solid ? 58 : 56, borderRadius: solid ? radii.md : radii.xl, borderWidth: 1, borderColor: glass ? (hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.26)') : solid ? c.line : EDGE, backgroundColor: glass ? 'transparent' : solid ? c.surface : undefined, overflow: glass && hasLiquidGlass ? 'visible' : 'hidden', paddingHorizontal: 14, gap: 8 }, style]}>
      {glass ? <GlassBackdrop radius={radii.md} frost={90} tint="rgba(255,255,255,0.14)" /> : solid ? null : <GlassBackdrop radius={radii.xl} tint="rgba(26,31,40,0.62)" />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, zIndex: 1 }}>{children}</View>
    </View>
  );
}

export function NoteField({ value, onChangeText, placeholder, accessibilityLabel, maxLength = 500, minHeight = 112 }: { value: string; onChangeText: (t: string) => void; placeholder?: string; accessibilityLabel?: string; maxLength?: number; minHeight?: number }) {
  const [focus, setFocus] = useState(false);
  return (
    <View>
      <View style={{ minHeight, borderRadius: radii.lg, borderWidth: focus ? 1.5 : 1, borderColor: focus ? c.accent : c.line, backgroundColor: c.surface, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          accessibilityLabel={accessibilityLabel}
          multiline
          maxLength={maxLength}
          textAlignVertical="top"
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{ minHeight: minHeight - 34, maxHeight: 220, fontFamily: font.geist500, fontSize: fontSizes.basePlus, lineHeight: 23, color: c.ink, padding: 0, outlineStyle: 'none' } as never}
        />
      </View>
      <Text style={{ alignSelf: 'flex-end', marginTop: 4, marginRight: 8, fontFamily: font.geist400, fontSize: fontSizes.xs, lineHeight: 17, color: c.muted }}>{value.length}/{maxLength}</Text>
    </View>
  );
}
