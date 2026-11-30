import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { MUSCLES, SECONDARY, SetRow, createExercise } from '@/mock/exercises';
import { created } from '@/mock/created';
import { Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Label } from '@/components/PlanFormParts';
import { useStore } from '@/state/store';

// Create an exercise on a page of its own: name, the muscle it trains, the muscles it also works, calories, and the sets it starts with.
// The sets are rep based (reps and kg) or duration based (seconds). The exercise joins the library and comes back picked.

const fmtRest = (s: number) => (s >= 60 ? Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' sec' : '') : s + ' sec');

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
  const [sets, setSets] = useState<SetRow[]>([{ a: '', kg: '', rest: 140 }, { a: '', kg: '', rest: 140 }, { a: '', kg: '', rest: 140 }]);
  const [restFor, setRestFor] = useState<number | null>(null);
  const patch = (i: number, p: Partial<SetRow>) => setSets((s) => s.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const ok = name.trim().length > 1 && secondary.length > 0 && sets.length > 0 && sets.every((s) => (parseInt(s.a, 10) || 0) > 0);
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;

  const save = () => {
    const ex = createExercise({ name: name.trim(), group, secondary, calories: parseInt(kcal, 10) || undefined, mode, sets });
    created.exercise = ex.id;
    showToast(ex.name + ' added to your library');
    goBack('/library');
  };
  const rest = restFor !== null ? sets[restFor]?.rest ?? 140 : 140;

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
            <Segmented items={['Rep based', 'Duration based']} value={mode === 'reps' ? 'Rep based' : 'Duration based'} onChange={(v) => setMode(v === 'Rep based' ? 'reps' : 'time')} />
            <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 14, gap: 4 }}>
              {sets.map((s, i) => (
                <View key={i}>
                  {i > 0 ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={'Rest time before set ' + (i + 1) + ', ' + fmtRest(sets[i - 1].rest) + '. Change'} onPress={() => setRestFor(i - 1)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Rest time</Text>
                      <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
                      <View style={{ height: 30, borderRadius: 15, paddingHorizontal: 12, backgroundColor: c.amberFill, justifyContent: 'center' }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.amber }}>{fmtRest(sets[i - 1].rest)}</Text>
                      </View>
                    </Pressable>
                  ) : null}
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, minHeight: 84, paddingTop: 6 }}>
                    <Text style={{ width: 44, paddingTop: 20, fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.muted }}>{'SET ' + (i + 1)}</Text>
                    <View style={{ flex: 1 }}>
                      <Field solid value={s.a} onChangeText={(v) => patch(i, { a: v.replace(/\D/g, '').slice(0, 3) })} keyboardType="number-pad" placeholder="0" accessibilityLabel={'Set ' + (i + 1) + (mode === 'reps' ? ' reps' : ' seconds')} />
                      <Text style={{ textAlign: 'center', fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{mode === 'reps' ? 'Reps' : 'Seconds'}</Text>
                    </View>
                    {mode === 'reps' ? (
                      <>
                        <Text style={{ paddingTop: 16, fontFamily: font.geist500, fontSize: 18, lineHeight: 26, color: c.muted }}>×</Text>
                        <View style={{ flex: 1 }}>
                          <Field solid value={s.kg} onChangeText={(v) => patch(i, { kg: v.replace(/[^0-9.]/g, '').slice(0, 5) })} keyboardType="decimal-pad" placeholder="0" accessibilityLabel={'Set ' + (i + 1) + ' kilograms'} />
                          <Text style={{ textAlign: 'center', fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>KG</Text>
                        </View>
                      </>
                    ) : null}
                    {i > 0 ? (
                      <Pressable accessibilityRole="button" accessibilityLabel={'Delete set ' + (i + 1)} hitSlop={6} onPress={() => setSets((x) => x.filter((_, k) => k !== i))} style={{ width: 40, height: 44, marginTop: 8, alignItems: 'center', justifyContent: 'center' }}>
                        <Trash2 size={20} color={c.muted} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))}
              <Pressable accessibilityRole="button" accessibilityLabel="Add a set" onPress={() => setSets((x) => [...x, { a: x[x.length - 1]?.a ?? '', kg: x[x.length - 1]?.kg ?? '', rest: x[x.length - 1]?.rest ?? 140 }])} style={{ marginTop: 8, height: 48, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Plus size={18} color={c.accent} />
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.accent }}>Add set</Text>
              </Pressable>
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

      <Sheet visible={restFor !== null} onClose={() => setRestFor(null)}>
        <SheetTitle title="Rest time" sub={restFor !== null ? 'Between set ' + (restFor + 1) + ' and set ' + (restFor + 2) : undefined} onClose={() => setRestFor(null)} />
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          {[{ l: 'Minutes', v: Math.floor(rest / 60), step: 60, max: 600 }, { l: 'Seconds', v: rest % 60, step: 5, max: 55 }].map((r) => (
            <View key={r.l} style={{ minHeight: 68, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, paddingLeft: 16, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.l}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={'Less ' + r.l.toLowerCase()} onPress={() => restFor !== null && patch(restFor, { rest: Math.max(0, rest - r.step) })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Minus size={20} color={c.ink} /></Pressable>
              <Text style={{ minWidth: 48, textAlign: 'center', fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: c.ink }}>{String(r.l === 'Minutes' ? Math.floor(rest / 60) : rest % 60)}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={'More ' + r.l.toLowerCase()} onPress={() => restFor !== null && patch(restFor, { rest: Math.min(600, rest + r.step) })} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Plus size={20} color={c.ink} /></Pressable>
            </View>
          ))}
          <Button label="Done" kind="white" height={56} onPress={() => setRestFor(null)} />
        </View>
      </Sheet>
    </View>
  );
}
