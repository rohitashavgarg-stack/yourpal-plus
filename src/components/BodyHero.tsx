import React from 'react';
import { Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

// The body numbers of a member as three plain tiles: height, weight and body fat. No picture.
export function BodyHero({ heightCm, weightKg, fat }: { heightCm: number; weightKg: number; fat: number }) {
  const tiles = [{ k: 'Height', v: heightCm + ' cm' }, { k: 'Weight', v: weightKg.toFixed(1) + ' kg' }, { k: 'Body fat', v: fat + '%' }];
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {tiles.map((x) => (
        <View key={x.k} accessible accessibilityLabel={x.k + ', ' + x.v} style={{ flex: 1, borderRadius: 16, backgroundColor: c.surface2, padding: 12, gap: 2 }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}>{x.k}</Text>
          <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{x.v}</Text>
        </View>
      ))}
    </View>
  );
}
