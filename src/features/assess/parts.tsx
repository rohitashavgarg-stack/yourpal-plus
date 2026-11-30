import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { c, font } from '@/theme/tokens';

// Small pieces the assessment screens share.

/** A big number you can also tap to type an exact value. A value outside its limits warns in amber and is not taken. */
export function BigNumber({ title, big, unit, hint, size = 76, align = 'center', keyboard = 'number-pad', onCommit }: { title: string; big: string; unit: string; hint: string; size?: number; align?: 'center' | 'flex-start'; keyboard?: 'number-pad' | 'decimal-pad'; onCommit: (text: string) => boolean }) {
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const commit = () => {
    if (onCommit(text)) { setTyping(false); setBad(false); } else { setBad(true); try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); } catch { /* no haptics */ } }
  };
  const num = { fontFamily: font.geist400, fontSize: size, lineHeight: Math.round(size * 1.15), letterSpacing: -2.4, color: bad ? c.amber : c.ink } as const;
  return (
    <View style={{ alignItems: align, gap: 4 }}>
      {typing ? (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <TextInput autoFocus value={text} onChangeText={(t) => { setText(t); setBad(false); }} keyboardType={keyboard} onSubmitEditing={commit} onBlur={() => { if (!bad) commit(); }} returnKeyType="done" accessibilityLabel={'Type ' + title.toLowerCase()} style={[num, { minWidth: 120, textAlign: align === 'center' ? 'center' : 'left', outlineStyle: 'none' } as never]} />
          {unit ? <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, letterSpacing: 1.2, color: c.muted }}>{unit.toUpperCase()}</Text> : null}
        </View>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={big + ' ' + unit + '. Tap to type a number'} onPress={() => { setText(big.replace(/[^\d.]/g, '')); setTyping(true); setBad(false); }} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, minHeight: Math.round(size * 1.15) }}>
          <Text style={num}>{big}</Text>
          {unit ? <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, letterSpacing: 1.2, color: c.muted }}>{unit.toUpperCase()}</Text> : null}
        </Pressable>
      )}
      <Text style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 16, letterSpacing: 1.4, color: bad ? c.amber : c.muted }}>{(bad ? hint : 'Tap to edit').toUpperCase()}</Text>
    </View>
  );
}

/** A compact switch between two units, such as cm and ft + in. */
export function UnitPill<T extends string>({ options, value, onChange, label, center }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; center?: boolean }) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', alignSelf: center ? 'center' : 'flex-start', padding: 4, borderRadius: 26, backgroundColor: c.surface2 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={{ minWidth: 72, height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : 'transparent' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 17, letterSpacing: 0.8, color: on ? c.dark : c.muted }}>{o.label.toUpperCase()}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
