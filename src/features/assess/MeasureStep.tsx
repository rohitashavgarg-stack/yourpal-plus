import React from 'react';
import { Image, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { Heading, NumField } from './parts';

// Body measurements as a list, as in the design: for every part a picture of that part of the body with the place to measure marked, its name, and a text field in cm.

export type MeasureKey = 'chest' | 'waist' | 'hips' | 'arm' | 'thigh' | 'calf';
export type Measures = Record<MeasureKey, number | null>;
export const DEFAULT_MEASURES: Measures = { chest: null, waist: null, hips: null, arm: null, thigh: null, calf: null };

// Where each part is on the figure, as fractions of its width and height (the centre of the part to show), and its limits.
export const PARTS: { key: MeasureKey; label: string; cx: number; cy: number; lo: number; hi: number; band: [number, number] }[] = [
  { key: 'chest', label: 'Chest', cx: 0.5, cy: 0.255, lo: 60, hi: 160, band: [0.355, 0.645] },
  { key: 'waist', label: 'Waist', cx: 0.5, cy: 0.37, lo: 50, hi: 160, band: [0.385, 0.615] },
  { key: 'hips', label: 'Hips', cx: 0.5, cy: 0.445, lo: 60, hi: 170, band: [0.355, 0.645] },
  { key: 'arm', label: 'Upper arm', cx: 0.275, cy: 0.3, lo: 15, hi: 60, band: [0.225, 0.325] },
  { key: 'thigh', label: 'Thigh', cx: 0.42, cy: 0.57, lo: 30, hi: 90, band: [0.37, 0.475] },
  { key: 'calf', label: 'Calf', cx: 0.425, cy: 0.77, lo: 20, hi: 60, band: [0.39, 0.465] },
];

const BOX = 52, FW = Math.round(BOX * 2.5), FH = Math.round((FW * 988) / 600);

/** A square crop of the body centred on the part, with a blue band where the tape goes. */
export function PartPicture({ p, plain }: { p: (typeof PARTS)[number]; plain?: boolean }) {
  const left = BOX / 2 - p.cx * FW, top = BOX / 2 - p.cy * FH;
  const bx = p.band[0] * FW + left, bw = (p.band[1] - p.band[0]) * FW;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: BOX, height: BOX, borderRadius: 14, overflow: 'hidden', backgroundColor: plain ? 'transparent' : c.surface2 }}>
      <Image source={require('../../../assets/body-front.png')} resizeMode="contain" style={{ position: 'absolute', left, top, width: FW, height: FH }} />
      <View style={{ position: 'absolute', left: bx, top: BOX / 2 - 5, width: bw, height: 10, borderRadius: 5, backgroundColor: 'rgba(47,107,234,0.55)', borderWidth: 2, borderColor: c.accent }} />
    </View>
  );
}

export function MeasureStep({ values, onChange, bare }: { values: Measures; onChange: (v: Measures) => void; bare?: boolean }) {
  return (
    <View style={{ gap: 14 }}>
      {bare ? null : <Heading title="Body measurements" sub="Use a tape, in cm. Skip any." />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {PARTS.map((p) => (
          <View key={p.key} style={{ width: '48%', flexGrow: 1, gap: 8, borderRadius: 22, padding: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <PartPicture p={p} />
              <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{p.label}</Text>
            </View>
            <NumField label={p.label} unit="cm" placeholder="Size" value={values[p.key]} onChange={(n) => onChange({ ...values, [p.key]: n })} lo={p.lo} hi={p.hi} />
          </View>
        ))}
      </View>
    </View>
  );
}
