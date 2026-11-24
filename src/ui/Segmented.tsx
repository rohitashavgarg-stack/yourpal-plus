import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

export function Segmented({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ height: 46, borderRadius: 23, padding: 3, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, flexDirection: 'row' }}>
      {items.map((i) => {
        const on = i === value;
        return (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(i)}
            style={{ flex: 1, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : 'transparent' }}
          >
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.muted }}>{i}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
