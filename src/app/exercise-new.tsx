import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Bike, Cable, Cog, Dumbbell, Flame, PersonStanding, Plus, Spline, Weight, X } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { EQUIPMENT, MUSCLES, findExercise, SECONDARY, createExercise, updateExercise } from '@/mock/exercises';
import type { Exercise, SetRow } from '@/mock/data';
import { Stepped } from '@/components/SetEntry';
import { created } from '@/mock/created';
import { Button } from '@/ui/primitives';
import { Field, NoteField } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Label } from '@/components/PlanFormParts';
import { useStore } from '@/state/store';

// Create an exercise on a page of its own: name, the muscle it trains, the muscles it also works, calories, and the sets it starts with.
// The sets are rep based (reps and kg) or duration based (seconds). The exercise joins the library and comes back picked.

/** A wrapping group of chips: one on at a time, or any number. */
// Example wording in the empty steps, so the numbers are not said twice
const STEP_HINTS = ['For example, lie flat with your feet on the floor', 'For example, lower the bar slowly to your chest', 'For example, press it back up and breathe out'];

const EQUIP_ICON: Record<string, React.ComponentType<{ size?: number; color?: string }>> = { Barbell: Dumbbell, Dumbbell: Weight, Cable, Machine: Cog, Bodyweight: PersonStanding, Kettlebell: Weight, Band: Spline, 'Cardio machine': Bike };

function ChipGroup({ items, on, onPick, label, icons }: { items: string[]; on: string[]; onPick: (v: string) => void; label: string; icons?: boolean }) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((x) => {
        const sel = on.includes(x);
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => onPick(x)} style={{ height: 44, minWidth: 52, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
            {icons && EQUIP_ICON[x] ? React.createElement(EQUIP_ICON[x], { size: 18, color: sel ? c.dark : c.muted }) : null}
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ExerciseNew() {
  const ins = useSafeAreaInsets();
  const { name: nameParam, id: idParam, kind: kindParam } = useLocalSearchParams<{ name?: string; id?: string; kind?: string }>();
  const editing = findExercise(idParam); // set when this page opens from Edit on an exercise
  const { showToast } = useStore();
  const [name, setName] = useState(editing?.name ?? (nameParam as string) ?? '');
  // where it goes in a workout: a main exercise, a warm-up or a cool-down
  const [kind, setKind] = useState<'main' | 'warm' | 'cool'>(editing?.kind ?? (kindParam === 'warm' || kindParam === 'cool' ? kindParam : 'main'));
  const [group, setGroup] = useState(editing?.group ?? 'Chest');
  const [secondary, setSecondary] = useState<string[]>(editing ? (editing.secondary ?? editing.muscles.split(',').map((x) => x.trim()).filter((x) => x !== editing.group && SECONDARY.includes(x))) : []);
  const [equip, setEquip] = useState(editing?.equipment ?? '');
  const [tips, setTips] = useState(editing?.tips ?? '');
  const [steps, setSteps] = useState<string[]>(editing?.instructions ? editing.instructions.split('\n').filter((x) => x.trim()) : ['']);
  const how = steps.map((x) => x.trim()).filter(Boolean).join('\n');
  const [kcal, setKcal] = useState(editing?.calories ? String(editing.calories) : '');
  const [mode, setMode] = useState<'reps' | 'time'>(editing?.timed ? 'time' : 'reps');
  // every set has its own kg and reps (or seconds) with steppers, and one rest for all of them
  const [sets, setSets] = useState<SetRow[]>(editing?.sets?.length ? editing.sets.map((s) => ({ w: parseFloat(s.kg) || 0, r: parseInt(s.a, 10) || 0, rest: s.rest })) : [{ w: 0, r: 10, rest: 90 }, { w: 0, r: 10, rest: 90 }, { w: 0, r: 10, rest: 90 }]);
  const pickMode = (m: 'reps' | 'time') => { setMode(m); setSets((x) => x.map((s) => ({ ...s, w: 0, r: m === 'time' ? 30 : 10 }))); };
  const ok = name.trim().length > 1 && (!!editing || secondary.length > 0) && sets.length > 0;
  const table: Exercise = { id: 'new', name, muscles: group, type: mode === 'time' ? 'Timed' : 'Weighted', sets };
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;

  const save = () => {
    if (editing) {
      const v = { kind, equipment: equip, tips: tips.trim() || undefined, instructions: how.trim() || undefined, name: name.trim(), group, secondary, calories: parseInt(kcal, 10) || undefined, mode, sets: sets.map((s) => ({ a: String(s.r), kg: String(s.w), rest: s.rest })) };
      updateExercise(editing.id, v);
      showToast('Changes saved');
      goBack('/library');
      return;
    }
    const ex = createExercise({ kind, equipment: equip, tips: tips.trim() || undefined, instructions: how.trim() || undefined, name: name.trim(), group, secondary, calories: parseInt(kcal, 10) || undefined, mode, sets: sets.map((s) => ({ a: String(s.r), kg: String(s.w), rest: s.rest })) });
    created.exercise = ex.id;
    showToast(ex.name + ' added to your library');
    goBack('/library');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="white" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 220, gap: 28 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28 }}>
          <View>
            <Label hint="Where it goes in a workout.">Category</Label>
            <ChipGroup label="Category" items={['Main', 'Warm-up', 'Cool-down']} on={[kind === 'main' ? 'Main' : kind === 'warm' ? 'Warm-up' : 'Cool-down']} onPick={(v) => setKind(v === 'Main' ? 'main' : v === 'Warm-up' ? 'warm' : 'cool')} />
          </View>
          <View>
            <Label>Exercise name</Label>
            <Field solid autoFocus={!editing} value={name} onChangeText={setName} placeholder="For example, Squats with barbell" accessibilityLabel="Exercise name" />
          </View>
          <View>
            <Label hint="The main muscle it trains.">Primary muscle</Label>
            <ChipGroup label="Primary muscle" items={MUSCLES} on={[group]} onPick={(v) => { setGroup(v); setSecondary((s) => s.filter((x) => x !== v)); }} />
          </View>
          <View>
            <View>
              <Label hint="Pick at least one.">Secondary muscle</Label>
              <ChipGroup label="Secondary muscle" items={SECONDARY.filter((x) => x !== group)} on={secondary} onPick={(v) => setSecondary((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))} />
            </View>
          </View>
          <View>
            <Label hint="Optional. What it needs.">Equipment</Label>
            <ChipGroup icons label="Equipment" items={EQUIPMENT} on={equip ? [equip] : []} onPick={(v) => setEquip((e) => (e === v ? '' : v))} />
          </View>
          <View>
            <Label hint="Optional. For one round of the sets below.">Calories burned</Label>
            <Field solid value={kcal} onChangeText={(v) => setKcal(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="Enter calories" accessibilityLabel="Calories burned" leading={<Flame size={20} color="#FF9A4D" />} trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.muted }}>kcal</Text>} />
          </View>
          <View style={{ gap: 12 }}>
            <Label>Sets</Label>
            <Segmented items={['Rep based', 'Duration based']} value={mode === 'reps' ? 'Rep based' : 'Duration based'} onChange={(v) => pickMode(v === 'Rep based' ? 'reps' : 'time')} />
            <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 14 }}>
              <Stepped ex={table} onChange={setSets} km={mode === 'time'} />
            </View>
          </View>
          <View>
            <Label hint="Optional. One short action in each step.">Instructions</Label>
            <View style={{ gap: 10 }}>
              {steps.map((t, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, marginTop: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.muted }}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1, minHeight: 52, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, paddingVertical: 14, justifyContent: 'center' }}>
                    <TextInput value={t} onChangeText={(v) => setSteps((a) => a.map((x, k) => (k === i ? v : x)))} placeholder={STEP_HINTS[Math.min(i, STEP_HINTS.length - 1)]} placeholderTextColor={c.muted} accessibilityLabel={'Step ' + (i + 1)} multiline maxLength={200} style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.ink, padding: 0, minHeight: 24, outlineStyle: 'none' } as object} />
                  </View>
                  {steps.length > 1 ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={'Remove step ' + (i + 1)} onPress={() => setSteps((a) => a.filter((_, k) => k !== i))} hitSlop={8} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}>
                      <X size={18} color={c.muted} />
                    </Pressable>
                  ) : null}
                </View>
              ))}
              <Pressable accessibilityRole="button" accessibilityLabel="Add step" onPress={() => setSteps((a) => [...a, ''])} style={{ height: 48, borderRadius: 24, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}>
                <Plus size={18} color={c.ink} />
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>Add step</Text>
              </Pressable>
            </View>
          </View>
          <View>
            <Label hint="Optional. One short line the member sees as a tip.">Tip</Label>
            <NoteField value={tips} onChangeText={setTips} placeholder="For example, keep your back flat and breathe out as you push" accessibilityLabel="Tip" minHeight={96} />
          </View>
        </Animated.View>
      </ScrollView>

      <PageHeader title={editing ? 'Edit exercise' : 'Create exercise'} sub={editing ? editing.name : 'Joins your exercise library'} close onBack={() => goBack('/library')} />
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label="Cancel" kind="dark" height={56} flex onPress={() => goBack('/library')} />
          <Button label={editing ? 'Save changes' : 'Save'} kind="white" height={56} flex style={{ flex: 1.5 }} disabled={!ok} onPress={save} />
        </View>
      </BottomAction>
    </View>
  );
}
