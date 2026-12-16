import React, { useEffect, useRef } from 'react';
import { Pressable, Text, TextInput, View, type TextInputInstance } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { GlassBackdrop, hasLiquidGlass } from './Glass';

function Caret() {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(0, { duration: 500 }), withTiming(1, { duration: 500 })), -1);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: 2, height: 26, borderRadius: 1, backgroundColor: c.white }, st]} />;
}

// Six boxes over one hidden input, as in the member app: it works with paste, SMS autofill and every keyboard.
export function OtpInput({ value, onChange, autoFocus, glass }: { value: string; onChange: (v: string) => void; autoFocus?: boolean; glass?: boolean }) {
  const ref = useRef<TextInputInstance>(null);
  return (
    <Pressable accessibilityLabel="Verification code" onPress={() => ref.current?.focus()}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const d = value[i] ?? '';
          const cur = i === value.length;
          return (
            <View
              key={i}
              style={{
                flex: 1,
                height: 58,
                borderRadius: radii.md,
                borderWidth: 1,
                borderColor: glass ? (cur ? 'rgba(255,255,255,0.6)' : hasLiquidGlass ? 'transparent' : d ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.26)') : cur ? c.btn : d ? 'rgba(255,255,255,0.5)' : c.line,
                backgroundColor: glass ? 'transparent' : cur ? 'rgba(47,107,234,0.14)' : c.surface,
                alignItems: 'center',
                justifyContent: 'center',
                overflow: glass && hasLiquidGlass ? 'visible' : 'hidden',
              }}
            >
              {glass ? <GlassBackdrop radius={radii.md} frost={90} tint={cur ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.14)'} /> : null}
              <View style={{ zIndex: 1 }}>{cur ? <Caret /> : <Text style={{ fontFamily: font.geist600, fontSize: fontSizes.xl3Plus - 2, lineHeight: 34, color: c.ink }}>{d}</Text>}</View>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        autoFocus={autoFocus}
        maxLength={6}
        accessibilityLabel="Enter the 6 digit code"
        caretHidden
        style={{ position: 'absolute', opacity: 0.01, width: '100%', height: '100%', color: 'transparent' } as never}
      />
    </Pressable>
  );
}
