import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

// dots: items that have something waiting get a small amber dot
export function Segmented({ items, value, onChange, dots }: { items: string[]; value: string; onChange: (v: string) => void; dots?: Record<string, boolean> }) {
  return (
    <View style={{ height: 46, borderRadius: 23, padding: 3, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, flexDirection: 'row' }}>
      {items.map((i) => {
        const on = i === value;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={dots?.[i] ? i + ', something is waiting' : i}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(i)}
            style={{ flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : 'transparent' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.muted }}>{i}</Text>
              {dots?.[i] ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.amber }} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
