import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { c, font } from '@/theme/tokens';
import { Field } from '@/ui/Field';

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

/** The title and one sentence at the top of every screen. */
export const Heading = ({ title, sub }: { title: string; sub?: string }) => (
  <View style={{ gap: 4 }}>
    <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{title}</Text>
    {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{sub}</Text> : null}
  </View>
);

/** A text field for a number with its unit on the right. Outside its limits it turns amber and the value is not taken; empty is allowed while typing. */
export function NumField({ label, value, onChange, unit, lo, hi, decimal, placeholder, hint }: { label: string; value: number | null; onChange: (n: number | null) => void; unit: string; lo: number; hi: number; decimal?: boolean; placeholder?: string; hint?: boolean }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const [bad, setBad] = useState(false);
  const take = (t: string) => {
    const clean = t.replace(',', '.').replace(decimal ? /[^\d.]/g : /\D/g, '');
    setText(clean);
    if (clean === '') { setBad(false); onChange(null); return; }
    const n = parseFloat(clean);
    if (!isFinite(n) || n < lo || n > hi) { setBad(true); return; }
    setBad(false); onChange(n);
  };
  return (
    <View style={{ gap: 6 }}>
      <Field solid error={bad} value={text} onChangeText={take} keyboardType={decimal ? 'decimal-pad' : 'number-pad'} placeholder={placeholder ?? label} accessibilityLabel={label + ' in ' + unit} trailing={<Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.muted }}>{unit}</Text>} />
      {bad || hint ? <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: bad ? c.amber : c.muted }}>{'Between ' + lo + ' and ' + hi + ' ' + unit}</Text> : null}
    </View>
  );
}

/** One of several choices as full-width cards with a title and a quiet line. */
export function Options<T extends string>({ value, onChange, options, label }: { value: T | null; onChange: (v: T) => void; options: { value: T; title: string; sub?: string }[]; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ gap: 10 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o.title} onPress={() => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } onChange(o.value); }} style={{ minHeight: 64, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, justifyContent: 'center', gap: 2, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{o.title}</Text>
            {o.sub ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{o.sub}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Any number of choices as pills (several can be on). */
export function Pills({ values, onChange, options, label }: { values: string[]; onChange: (v: string[]) => void; options: string[]; label: string }) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = values.includes(o);
        return (
          <Pressable key={o} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={o} onPress={() => onChange(on ? values.filter((v) => v !== o) : [...values, o])} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A small caps label above a group. */
export const Caps = ({ t }: { t: string }) => <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: c.muted }}>{t.toUpperCase()}</Text>;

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

/** The steps of a test, numbered, so the trainer can read them out. */
export function HowTo({ steps, title = 'How to perform' }: { steps: string[]; title?: string }) {
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 14 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{title}</Text>
      {steps.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, color: c.accent }}>{String(i + 1).padStart(2, '0')}</Text>
          </View>
          <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 14.5, lineHeight: 22, color: c.ink, paddingTop: 3 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
