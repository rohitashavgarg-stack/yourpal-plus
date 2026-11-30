import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { Ruler } from '@/ui/Ruler';
import { BigNumber, UnitPill } from './parts';

// Height: the number and its unit on the left, a tall ruler on the right. Drag the ruler or tap the number to type.
export function HeightStep({ cm, onChange }: { cm: number; onChange: (cm: number) => void }) {
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const inches = Math.round(cm / 2.54);
  const ftin = unit === 'in';
  const big = ftin ? Math.floor(inches / 12) + '′ ' + (inches % 12) + '″' : String(Math.round(cm));
  const commit = (t: string) => { const n = parseFloat(t); if (!isFinite(n)) return false; const v = ftin ? n * 2.54 : n; if (v < 100 || v > 230) return false; onChange(Math.round(v)); return true; };
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>How tall is your client?</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>Drag the ruler, or tap the number to type it.</Text>
      </View>
      <View style={{ flexDirection: 'row', height: 420 }}>
        <View style={{ flex: 1, gap: 20, justifyContent: 'center', paddingBottom: 24 }}>
          <BigNumber title="Height" big={big} unit={ftin ? '' : 'cm'} hint={ftin ? 'Between 3′ 4″ and 7′ 7″' : 'Between 100 and 230 cm'} size={ftin ? 56 : 76} align="flex-start" onCommit={ftin ? (t) => { const n = parseFloat(t); if (!isFinite(n)) return false; return commit(String(n * 12)); } : commit} />
          <UnitPill<'cm' | 'in'> label="Height unit" value={unit} onChange={setUnit} options={[{ value: 'cm', label: 'cm' }, { value: 'in', label: 'ft + in' }]} />
          {ftin ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{Math.round(cm) + ' cm'}</Text> : null}
        </View>
        {ftin ? (
          <Ruler vertical key="in" accessibilityLabel="Height in feet and inches" value={inches} onChange={(v) => onChange(Math.round(v * 2.54))} min={40} max={90} step={1} majorEvery={12} markEvery={6} label={(v) => Math.floor(v / 12) + '′'} />
        ) : (
          <Ruler vertical key="cm" accessibilityLabel="Height in centimetres" value={Math.round(cm)} onChange={onChange} min={100} max={230} step={1} majorEvery={10} markEvery={5} label={(v) => String(Math.round(v))} />
        )}
      </View>
    </View>
  );
}
