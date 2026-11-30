import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { Ruler } from '@/ui/Ruler';
import { BigNumber } from './parts';

// Body measurements: the body on the page with the part you are measuring lit up, a chip for every part with its value, and a ruler for the one picked.
// Pick a part (tap its chip or its place on the body), then drag the ruler or type the number.

export type MeasureKey = 'chest' | 'waist' | 'hips' | 'arm' | 'thigh' | 'calf';
export type Measures = Record<MeasureKey, number>;
export const DEFAULT_MEASURES: Measures = { chest: 98, waist: 84, hips: 96, arm: 32, thigh: 56, calf: 37 };

// Where each part is on the picture, as fractions of its width (x0 to x1) and of its height (y). `both` lights the left and the right side, for arms and legs.
const PARTS: { key: MeasureKey; label: string; y: number; x0: number; x1: number; both?: boolean; lo: number; hi: number }[] = [
  { key: 'chest', label: 'Chest', y: 0.255, x0: 0.355, x1: 0.645, lo: 60, hi: 160 },
  { key: 'waist', label: 'Waist', y: 0.37, x0: 0.385, x1: 0.615, lo: 50, hi: 160 },
  { key: 'hips', label: 'Hips', y: 0.445, x0: 0.355, x1: 0.645, lo: 60, hi: 170 },
  { key: 'arm', label: 'Upper arm', y: 0.3, x0: 0.225, x1: 0.325, both: true, lo: 15, hi: 60 },
  { key: 'thigh', label: 'Thigh', y: 0.57, x0: 0.37, x1: 0.475, both: true, lo: 30, hi: 90 },
  { key: 'calf', label: 'Calf', y: 0.77, x0: 0.39, x1: 0.465, both: true, lo: 20, hi: 60 },
];

const W = 210;
const H = Math.round((W * 988) / 600);

/** One lit band across (or beside) the body, with a dot at each end. */
function Band({ y, x0, x1, on }: { y: number; x0: number; x1: number; on: boolean }) {
  const left = x0 * W, width = (x1 - x0) * W, top = y * H - 8;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, width, height: 16, borderRadius: 8, backgroundColor: on ? 'rgba(76,130,247,0.55)' : 'rgba(76,130,247,0)', borderWidth: on ? 2 : 0, borderColor: '#8FB2FF' }} />
  );
}

export function MeasureStep({ values, onChange }: { values: Measures; onChange: (v: Measures) => void }) {
  const [sel, setSel] = useState<MeasureKey>('chest');
  const part = PARTS.find((p) => p.key === sel)!;
  const set = (v: number) => onChange({ ...values, [sel]: Math.round(v) });
  const commit = (t: string) => { const n = parseFloat(t); if (!isFinite(n) || n < part.lo || n > part.hi) return false; set(n); return true; };
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>Body measurements</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>Tap a part of the body, then set its size in centimetres.</Text>
      </View>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: W, height: H }}>
          <Image accessibilityIgnoresInvertColors accessibilityLabel="Human body, front view" source={require('../../../assets/body-front.png')} resizeMode="contain" style={{ width: W, height: H }} />
          {PARTS.map((p) => (
            <React.Fragment key={p.key}>
              <Band y={p.y} x0={p.x0} x1={p.x1} on={p.key === sel} />
              {p.both ? <Band y={p.y} x0={1 - p.x1} x1={1 - p.x0} on={p.key === sel} /> : null}
              {/* a tap target over the part, so the body itself can be tapped */}
              <Pressable accessibilityRole="button" accessibilityLabel={p.label} onPress={() => setSel(p.key)} style={{ position: 'absolute', left: p.x0 * W - 4, top: p.y * H - 16, width: (p.x1 - p.x0) * W + 8, height: 32 }} />
            </React.Fragment>
          ))}
        </View>
      </View>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {PARTS.map((p) => {
          const on = p.key === sel;
          return (
            <Pressable key={p.key} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p.label + ', ' + values[p.key] + ' centimetres'} onPress={() => setSel(p.key)} style={{ minHeight: 48, paddingHorizontal: 14, borderRadius: 24, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 16, color: on ? c.dark : c.muted }}>{p.label}</Text>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: on ? c.dark : c.ink }}>{values[p.key] + ' cm'}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <BigNumber title={part.label} big={String(values[sel])} unit="cm" hint={'Between ' + part.lo + ' and ' + part.hi + ' cm'} size={60} onCommit={commit} />
      </View>
      <Ruler key={sel} accessibilityLabel={part.label + ' in centimetres'} value={values[sel]} onChange={set} min={part.lo} max={part.hi} step={1} majorEvery={10} markEvery={5} label={(v) => String(Math.round(v))} />
    </View>
  );
}
