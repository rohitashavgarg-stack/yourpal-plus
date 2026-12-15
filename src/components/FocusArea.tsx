import React from 'react';
import { Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { MuscleBody, MuscleName } from '@/ui/MuscleBody';

// The body map names six areas. The library's muscle names (Glutes, Abs, Biceps and the rest) are folded into them.
const AREA: Record<string, MuscleName[]> = {
  Chest: ['Chest'], Back: ['Back'], Shoulders: ['Shoulders'], Arms: ['Arms'], Legs: ['Legs'], Core: ['Core'],
  Glutes: ['Legs'], Abs: ['Core'], Biceps: ['Arms'], Triceps: ['Arms'], Quads: ['Legs'], Hamstrings: ['Legs'], Calves: ['Legs'], Hips: ['Legs'],
  'Full body': ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'],
};
const areas = (names: string[]) => Array.from(new Set(names.flatMap((n) => AREA[n] ?? [])));

/** Focus area: the muscles an exercise trains, lit on the front and back of the body with their names. Used on the exercise page and live while an exercise is made or edited. */
export function FocusArea({ group, also = [], compact }: { group?: string; also?: string[]; compact?: boolean }) {
  const main = group ? areas([group]) : [];
  const more = areas(also).filter((m) => !main.includes(m));
  const all = [...main, ...more];
  const lit = Object.fromEntries(all.map((m) => [m, 1])) as Partial<Record<MuscleName, number>>;
  if (compact) {
    // while picking: the body on the left lights up as you tap, a short summary on the right
    return (
      <View accessible accessibilityLabel={all.length ? 'Muscles trained: ' + all.join(', ') : 'No muscles picked yet'} style={{ flexDirection: 'row', alignItems: 'center', gap: 18, borderRadius: 22, backgroundColor: c.card, padding: 14 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <MuscleBody side="front" width={72} lit={lit} tone="good" />
          <MuscleBody side="back" width={72} lit={lit} tone="good" />
        </View>
        <View style={{ flex: 1, gap: 10 }}>
          <View>
            <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.muted }}>Main</Text>
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: main.length ? c.good : c.muted }}>{main.length ? main.join(', ') : 'Not picked'}</Text>
          </View>
          <View>
            <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.muted }}>Also works</Text>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: more.length ? c.ink : c.muted }}>{more.length ? more.join(', ') : 'None yet'}</Text>
          </View>
        </View>
      </View>
    );
  }
  return (
    <View style={{ gap: 14 }}>
      <View>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Focus area</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.muted }}>Muscles trained</Text>
      </View>
      {all.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {all.map((m, i) => (
            <View key={m} style={{ height: 34, borderRadius: 17, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: i < main.length ? 'rgba(76,130,247,0.14)' : c.surface2 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: i < main.length ? c.accent : c.ink }}>{m}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View accessible accessibilityLabel={all.length ? 'Muscles trained: ' + all.join(', ') : 'No muscles picked yet'} style={{ flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
        <MuscleBody side="front" width={130} lit={lit} tone="good" />
        <MuscleBody side="back" width={130} lit={lit} tone="good" />
      </View>
    </View>
  );
}
