import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';

// Small pieces shared by the assessment and reassessment pages.

export function Head({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{sub}</Text> : null}
    </View>
  );
}

export function Label({ children, value, hint }: { children: string; value?: string; hint?: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{children}</Text>
        {value ? <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>{value}</Text> : null}
      </View>
      {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{hint}</Text> : null}
    </View>
  );
}

// chips that wrap; one on at a time (single) or several
export function Pills({ items, value, onPick, single }: { items: string[]; value: string[]; onPick: (v: string) => void; single?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((x) => {
        const sel = value.includes(x);
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => onPick(x)} style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
          </Pressable>
        );
      })}
      {single ? null : null}
    </View>
  );
}

// minus, a number with its unit, plus
export function Num({ label, value, unit, onChange, step = 1, min = 0, max = 999, decimals = 0, hint }: { label?: string; value: number; unit?: string; onChange: (v: number) => void; step?: number; min?: number; max?: number; decimals?: number; hint?: string }) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  const Btn = ({ I, on, press, name }: { I: typeof Plus; on: boolean; press: () => void; name: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name + (label ? ' ' + label : '')} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} hitSlop={4} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.35 }}>
      <I size={20} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ minHeight: 68, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, paddingLeft: 16, paddingRight: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        {label ? <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text> : null}
        {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{hint}</Text> : null}
      </View>
      <Btn I={Minus} on={value > min} press={() => set(value - step)} name="Less" />
      <View style={{ minWidth: 70, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: c.ink }}>{decimals ? value.toFixed(decimals) : String(value)}</Text>
        {unit ? <Text style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 15, color: c.muted }}>{unit}</Text> : null}
      </View>
      <Btn I={Plus} on={value < max} press={() => set(value + step)} name="More" />
    </View>
  );
}

// a time of day in minutes, moved 10 minutes at a time
export const clock = (mins: number) => {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return String(h % 12 || 12).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'am' : 'pm');
};
export function Clock({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const move = (d: number) => onChange((value + d + 1440) % 1440);
  return (
    <View style={{ flex: 1, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, padding: 12, gap: 8, alignItems: 'center' }}>
      <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{label}</Text>
      <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 28, color: c.ink }}>{clock(value)}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[-10, 10].map((d) => (
          <Pressable key={d} accessibilityRole="button" accessibilityLabel={(d < 0 ? 'Earlier ' : 'Later ') + label} onPress={() => move(d)} style={{ width: 44, height: 40, borderRadius: 20, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            {d < 0 ? <Minus size={18} color={c.ink} /> : <Plus size={18} color={c.ink} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
