import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';

// Repetition cycle: after how many days the workout starts over (1 to 7). Chips that wrap, one on at a time.
export function CycleChips({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {[1, 2, 3, 4, 5, 6, 7].map((n) => {
        const sel = n === value;
        return (
          <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={n + (n === 1 ? ' day' : ' days')} onPress={() => onChange(n)} style={{ height: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{n + (n === 1 ? ' Day' : ' Days')}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
