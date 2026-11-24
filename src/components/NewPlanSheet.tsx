import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { Sheet, SheetTitle } from '@/ui/Overlays';

export const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness'];
export const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Disease management', 'General fitness'];

export type NewPlanDetails = { name: string; goal: string; level: string; weeks: string };

// The first step of making a plan by hand: its name, goal, level (a workout) and length. It opens on the Plans list.
// Closing it cancels. Start building hands the details on, and the builder opens with them.
export function NewPlanSheet({ kind, onClose, onStart }: { kind: 'workout' | 'diet'; onClose: () => void; onStart: (d: NewPlanDetails) => void }) {
  const diet = kind === 'diet';
  const GOALS = diet ? GOALS_DIET : GOALS_WORKOUT;
  const [goal, setGoal] = useState('Weight loss');
  const [weeks, setWeeks] = useState('8 weeks');
  const [level, setLevel] = useState('Intermediate');
  const [name, setName] = useState('Weight loss, 8 weeks');
  const [touched, setTouched] = useState(false);
  const suggested = goal + ', ' + weeks;
  return (
    <Sheet visible onClose={onClose}>
      <SheetTitle title="Plan details" sub="Name it, set the goal and level. You can change these any time." onClose={onClose} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 16, paddingBottom: 28 }}>
        <Field solid value={name} onChangeText={(v) => { setTouched(true); setName(v); }} placeholder={suggested} accessibilityLabel="Plan name" />
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Goal</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GOALS.map((g) => {
              const on = goal === g;
              return (
                <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setGoal(g); if (!touched) setName(g + ', ' + weeks); }} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, color: on ? c.dark : c.ink }}>{g}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {!diet ? (
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Level</Text>
            <Segmented items={['Beginner', 'Intermediate', 'Advanced']} value={level} onChange={setLevel} />
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Plan length</Text>
          <Segmented items={['4 weeks', '8 weeks', '12 weeks']} value={weeks} onChange={(w) => { setWeeks(w); if (!touched) setName(goal + ', ' + w); }} />
        </View>
        <Button label="Start building" height={56} onPress={() => onStart({ name: name.trim() || suggested, goal, level, weeks })} />
      </ScrollView>
    </Sheet>
  );
}
