import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { EQUIPMENT, MUSCLES } from '@/mock/exercises';
import { Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';

export type ExKind = 'Weights' | 'Bodyweight' | 'Timed';
export type ExFormValue = { name: string; muscle: string; equipment: string; kind: ExKind };

const KINDS: { k: ExKind; hint: string }[] = [
  { k: 'Weights', hint: 'Reps and kg' },
  { k: 'Bodyweight', hint: 'Reps only' },
  { k: 'Timed', hint: 'Seconds' },
];

function Label({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{children}</Text>;
}

function Chips({ options, value, onPick }: { options: string[]; value: string; onPick: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={o} onPress={() => onPick(o)} style={{ height: 40, minWidth: 44, paddingHorizontal: 16, borderRadius: 20, backgroundColor: on ? c.white : c.surface2, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{o}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// One exercise's details: name, muscle group, how it is done and, when making a new one, the equipment.
// Used to create an exercise in the library and to edit one already added to a day.
export function ExerciseForm({ initial, withEquipment, cta, onSave }: { initial: ExFormValue; withEquipment?: boolean; cta: string; onSave: (v: ExFormValue) => void }) {
  const [v, setV] = useState<ExFormValue>(initial);
  const ok = v.name.trim().length > 1;
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <Label>Name</Label>
        <Field solid value={v.name} onChangeText={(t) => setV((x) => ({ ...x, name: t }))} placeholder="For example, Landmine press" accessibilityLabel="Exercise name" />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Muscle group</Label>
        <Chips options={MUSCLES} value={v.muscle} onPick={(m) => setV((x) => ({ ...x, muscle: m }))} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>How it is done</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {KINDS.map((k) => {
            const on = v.kind === k.k;
            return (
              <Pressable key={k.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={k.k + ', ' + k.hint} onPress={() => setV((x) => ({ ...x, kind: k.k, equipment: k.k === 'Bodyweight' ? 'Bodyweight' : x.equipment === 'Bodyweight' && k.k === 'Weights' ? 'Dumbbell' : x.equipment }))} style={{ flex: 1, minHeight: 64, borderRadius: 18, padding: 12, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: on ? c.dark : c.ink }}>{k.k}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: on ? c.dark : c.muted }}>{k.hint}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {withEquipment ? (
        <View style={{ gap: 8 }}>
          <Label>Equipment</Label>
          <Chips options={EQUIPMENT} value={v.equipment} onPick={(e) => setV((x) => ({ ...x, equipment: e }))} />
        </View>
      ) : null}
      <Button label={cta} height={56} disabled={!ok} onPress={() => onSave({ ...v, name: v.name.trim() })} />
    </View>
  );
}
