import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { Button } from '@/ui/primitives';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Answers, Kind, StepKey, TITLE, stepsFor } from '@/features/assess/flow';
import { HeightStep } from '@/features/assess/HeightStep';
import { DaysStep, GoalStep, WeightStep } from '@/features/assess/GoalSteps';
import { DEFAULT_MEASURES, MeasureStep } from '@/features/assess/MeasureStep';

// The first assessment, one flow for diet and workout: the screens the trainer sees depend on the programme. Close on top, a progress bar, the screen, Back and Continue at the bottom.
// Screens we have not designed yet show a placeholder; each is replaced as its design is agreed.
export default function Assess() {
  const { m: mid, kind: kindParam, step: stepParam } = useLocalSearchParams<{ m: string; kind?: string; step?: string }>();
  const id = (mid as string) ?? 'aarav';
  const m = memberById(id);
  const kind: Kind = kindParam === 'diet' ? 'diet' : 'workout';
  const ins = useSafeAreaInsets();
  // ?step=measure opens the flow on that screen, so a screen can be looked at on its own
  const [i, setI] = useState(() => Math.max(0, stepsFor(kind, 'Weight loss').indexOf(stepParam as StepKey)));
  // the goal starts from what the member already has on file, and the target from the kilos in it
  const [a, setA] = useState<Answers>(() => {
    const goal = /lose/i.test(m.goal) ? 'Weight loss' : /gain/i.test(m.goal) ? (/muscle/i.test(m.goal) ? 'Muscle gain' : 'Weight gain') : /strength/i.test(m.goal) ? 'Strength' : 'General fitness';
    const kg = parseFloat((/(d+(?:.d+)?)s*kg/.exec(m.goal) ?? [])[1] ?? '5');
    return { goal, targetKg: Math.round((m.weightKg + (goal === 'Weight gain' ? kg : -kg)) * 10) / 10, days: 90, heightCm: m.heightCm, weightKg: m.weightKg, measures: DEFAULT_MEASURES };
  });
  const steps = stepsFor(kind, a.goal);
  const step: StepKey = steps[i];
  const last = i === steps.length - 1;
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;
  const next = () => (last ? goBack('/member/' + id) : setI((v) => v + 1));
  const back = () => (i === 0 ? goBack('/member/' + id) : setI((v) => v - 1));

  const diff = Math.round((a.targetKg - m.weightKg) * 10) / 10;
  const body = step === 'goal' ? (
    <GoalStep goal={a.goal} onChange={(g) => setA((x) => ({ ...x, goal: g }))} />
  ) : step === 'target' ? (
    <WeightStep title="What is the target weight?" sub="The weight your client wants to reach." label="Target weight" kg={a.targetKg} onChange={(v) => setA((x) => ({ ...x, targetKg: v }))}
      chip={<Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: (a.goal === 'Weight loss' && diff > 0) || (a.goal === 'Weight gain' && diff < 0) ? c.amber : c.muted }}>{diff === 0 ? 'Same as the weight on file, ' + m.weightKg + ' kg' : Math.abs(diff) + ' kg to ' + (diff < 0 ? 'lose' : 'gain') + ' from ' + m.weightKg + ' kg on file'}</Text>} />
  ) : step === 'days' ? (
    <DaysStep days={a.days} onChange={(v) => setA((x) => ({ ...x, days: v }))} />
  ) : step === 'weight' ? (
    <WeightStep title="What is the weight today?" sub="Step on the scale and enter it." label="Weight" kg={a.weightKg} onChange={(v) => setA((x) => ({ ...x, weightKg: v }))} />
  ) : step === 'measure' ? (
    <MeasureStep values={a.measures} onChange={(v) => setA((x) => ({ ...x, measures: v }))} />
  ) : step === 'height' ? (
    <HeightStep cm={a.heightCm} onChange={(v) => setA((x) => ({ ...x, heightCm: v }))} />
  ) : (
    <View style={{ gap: 8, paddingTop: 40, alignItems: 'center' }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>{TITLE[step]}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted, textAlign: 'center' }}>This screen is designed next.</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 140 }}>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: i + 1 }} style={{ flexDirection: 'row', gap: 4, marginBottom: 24 }}>
          {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.white : c.surface3 }} />)}
        </View>
        <Animated.View key={step} entering={FadeIn.duration(180)}>{body}</Animated.View>
      </ScrollView>
      <PageHeader title={'Step ' + (i + 1) + ' of ' + steps.length} sub={m.name} close onBack={back} />
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {i > 0 ? <Button label="Back" kind="dark" height={56} flex onPress={back} /> : null}
          <Button label={last ? 'Finish' : 'Continue'} kind="white" height={56} flex style={{ flex: i > 0 ? 1.6 : 1 }} onPress={next} />
        </View>
      </BottomAction>
    </View>
  );
}
