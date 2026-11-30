import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { MUSCLES, SECONDARY, createExercise } from '@/mock/exercises';
import type { Exercise, SetRow } from '@/mock/data';
import { Stepped } from '@/components/SetEntry';
import { created } from '@/mock/created';
import { Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Label } from '@/components/PlanFormParts';
import { useStore } from '@/state/store';

// Create an exercise on a page of its own: name, the muscle it trains, the muscles it also works, calories, and the sets it starts with.
// The sets are rep based (reps and kg) or duration based (seconds). The exercise joins the library and comes back picked.

/** A wrapping group of chips: one on at a time, or any number. */
function ChipGroup({ items, on, onPick, label }: { items: string[]; on: string[]; onPick: (v: string) => void; label: string }) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((x) => {
        const sel = on.includes(x);
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => onPick(x)} style={{ height: 44, minWidth: 52, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ExerciseNew() {
  const ins = useSafeAreaInsets();
  const { name: nameParam } = useLocalSearchParams<{ name?: string }>();
  const { showToast } = useStore();
  const [name, setName] = useState((nameParam as string) ?? '');
  const [group, setGroup] = useState('Chest');
  const [secondary, setSecondary] = useState<string[]>([]);
  const [kcal, setKcal] = useState('');
  const [mode, setMode] = useState<'reps' | 'time'>('reps');
  // every set has its own kg and reps (or seconds) with steppers, and one rest for all of them
  const [sets, setSets] = useState<SetRow[]>([{ w: 0, r: 10, rest: 90 }, { w: 0, r: 10, rest: 90 }, { w: 0, r: 10, rest: 90 }]);
  const pickMode = (m: 'reps' | 'time') => { setMode(m); setSets((x) => x.map((s) => ({ ...s, w: 0, r: m === 'time' ? 30 : 10 }))); };
  const ok = name.trim().length > 1 && secondary.length > 0 && sets.length > 0;
  const table: Exercise = { id: 'new', name, muscles: group, type: mode === 'time' ? 'Timed' : 'Weighted', sets };
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;

  const save = () => {
    const ex = createExercise({ name: name.trim(), group, secondary, calories: parseInt(kcal, 10) || undefined, mode, sets: sets.map((s) => ({ a: String(s.r), kg: String(s.w), rest: s.rest })) });
    created.exercise = ex.id;
    showToast(ex.name + ' added to your library');
    goBack('/library');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 220, gap: 28 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28 }}>
          <View>
            <Label>Exercise name</Label>
            <Field solid value={name} onChangeText={setName} placeholder="For example, Squats with barbell" accessibilityLabel="Exercise name" />
          </View>
          <View>
            <Label hint="The main muscle it trains.">Muscle group</Label>
            <ChipGroup label="Muscle group" items={MUSCLES} on={[group]} onPick={setGroup} />
          </View>
          <View>
            <Label hint="Pick at least one.">Also works</Label>
            <ChipGroup label="Also works" items={SECONDARY} on={secondary} onPick={(v) => setSecondary((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))} />
          </View>
          <View>
            <Label hint="Optional.">Calories burned</Label>
            <Field solid value={kcal} onChangeText={(v) => setKcal(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="Enter calories" accessibilityLabel="Calories burned" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>kcal</Text>} />
          </View>
          <View style={{ gap: 12 }}>
            <Label>Sets</Label>
            <Segmented items={['Rep based', 'Duration based']} value={mode === 'reps' ? 'Rep based' : 'Duration based'} onChange={(v) => pickMode(v === 'Rep based' ? 'reps' : 'time')} />
            <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 14 }}>
              <Stepped ex={table} onChange={setSets} />
            </View>
          </View>
        </Animated.View>
      </ScrollView>

      <PageHeader title="Create exercise" sub="Joins your exercise library" close onBack={() => goBack('/library')} />
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label="Cancel" kind="dark" height={56} flex onPress={() => goBack('/library')} />
          <Button label="Save" kind="white" height={56} flex style={{ flex: 1.5 }} disabled={!ok} onPress={save} />
        </View>
      </BottomAction>
    </View>
  );
}
