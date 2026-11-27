import React, { useRef, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

const THUMB = 28;

// A range with two handles: drag either one. The number between them is shown above, as "160 to 185 cm".
export function RangeSlider({ label, min, max, step = 1, value, onChange, unit }: { label: string; min: number; max: number; step?: number; value: [number, number]; onChange: (v: [number, number]) => void; unit: string }) {
  const [w, setW] = useState(0);
  const span = Math.max(1, max - min);
  const live = useRef({ value, onChange, w, min, max, step, span });
  live.current = { value, onChange, w, min, max, step, span };
  const start = useRef(0);

  const make = (which: 0 | 1) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        start.current = live.current.value[which];
      },
      onPanResponderMove: (_, g) => {
        const L = live.current;
        if (!L.w) return;
        const raw = start.current + (g.dx / L.w) * L.span;
        const snapped = Math.round(raw / L.step) * L.step;
        const [lo, hi] = L.value;
        const next: [number, number] = which === 0 ? [Math.max(L.min, Math.min(snapped, hi - L.step)), hi] : [lo, Math.min(L.max, Math.max(snapped, lo + L.step))];
        if (next[0] !== lo || next[1] !== hi) L.onChange(next);
      },
    });
  const lo = useRef(make(0)).current;
  const hi = useRef(make(1)).current;

  const x = (v: number) => ((v - min) / span) * w;
  const full = value[0] <= min && value[1] >= max;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: full ? c.muted : c.accent }}>{full ? 'Any' : value[0] + ' to ' + value[1] + ' ' + unit}</Text>
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 44, justifyContent: 'center', marginHorizontal: THUMB / 2 }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: c.surface3 }} />
        {w > 0 ? (
          <>
            <View style={{ position: 'absolute', left: x(value[0]), width: Math.max(0, x(value[1]) - x(value[0])), height: 4, borderRadius: 2, backgroundColor: c.accent }} />
            {([0, 1] as const).map((i) => (
              <View
                key={i}
                {...(i === 0 ? lo : hi).panHandlers}
                accessibilityRole="adjustable"
                accessibilityLabel={label + (i === 0 ? ', lowest' : ', highest')}
                accessibilityValue={{ min, max, now: value[i] }}
                style={{ position: 'absolute', left: x(value[i]) - THUMB / 2, top: 8, width: THUMB, height: 28, borderRadius: 14, backgroundColor: c.white, borderWidth: 4, borderColor: c.accent, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, cursor: 'grab' } as never}
              />
            ))}
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: THUMB / 2 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{min + ' ' + unit}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{max + ' ' + unit}</Text>
      </View>
    </View>
  );
}
