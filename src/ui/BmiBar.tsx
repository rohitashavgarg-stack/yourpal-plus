import React from 'react';
import { Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

export const bmiLabel = (bmi: number) => (bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Overweight' : 'Obese');

// The BMI scale from 10 to 60: three zones and a marker where the member is.
export function BmiBar({ bmi }: { bmi: number }) {
  const pos = Math.min(1, Math.max(0, (bmi - 10) / 50));
  const tone = bmi < 18.5 ? '#5AA8F5' : bmi < 25 ? c.good : c.amber;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>Body mass index</Text>
          <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: tone }}>{bmiLabel(bmi)}</Text>
        </View>
        <Text style={{ fontFamily: font.geist400, fontSize: 34, lineHeight: 40, letterSpacing: -1, color: c.ink }}>{bmi.toFixed(1)}</Text>
      </View>
      <View style={{ height: 22, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
          <View style={{ flex: 8.5, backgroundColor: '#5AA8F5' }} />
          <View style={{ flex: 6.5, backgroundColor: c.good }} />
          <View style={{ flex: 35, backgroundColor: c.amber }} />
        </View>
        <View style={{ position: 'absolute', left: pos * 100 + '%', marginLeft: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: c.white, borderWidth: 4, borderColor: c.btn }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['10', '18.5', '25', '60'].map((t) => (
          <Text key={t} style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}>{t}</Text>
        ))}
      </View>
    </View>
  );
}
