import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Mars, Venus, VenusAndMars } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';

const ICON: Record<string, React.ComponentType<{ size?: number; color?: string }>> = { Male: Mars, Female: Venus };

// Gender as chips, each with its own icon: Male, Female, and Other (or Any) with both signs.
export function GenderChips({ items, value, onChange }: { items: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {items.map((x) => {
        const on = x === value;
        const Icon = ICON[x] ?? VenusAndMars;
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x} onPress={() => onChange(x)} style={{ height: 48, borderRadius: 24, paddingLeft: 14, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
            <Icon size={18} color={on ? c.dark : c.accent} />
            <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: on ? c.dark : c.ink }}>{x}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
