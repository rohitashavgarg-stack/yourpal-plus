import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronRight, Download, Dumbbell, LayoutTemplate, Sparkles, Utensils } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { Button } from '@/ui/primitives';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Answers, Kind, StepKey, TITLE, isWeightGoal, stepsFor } from '@/features/assess/flow';
import { DurationStep } from '@/features/assess/TargetStep';
import { BodyFatStep } from '@/features/assess/BodyFatStep';
import { WaterStep } from '@/features/assess/SleepWater';
import { SleepStep, sleepMinutes } from '@/features/assess/SleepClock';
import * as M from '@/features/assess/MoreSteps';
import * as T from '@/features/assess/TestSteps';
import * as D from '@/features/assess/DietSteps';
import { BodyCompStep } from '@/features/assess/BodyCompStep';
import { ReviewStep } from '@/features/assess/ReviewStep';
import { CompletedStep, planChoices } from '@/features/assess/CompletedStep';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { genderOf } from '@/mock/activity';
import { HeightStep } from '@/features/assess/HeightStep';
import { GoalStep, WeightStep } from '@/features/assess/GoalSteps';
import { DEFAULT_MEASURES, MeasureStep } from '@/features/assess/MeasureStep';

// The first assessment, one flow for diet and workout: the screens the trainer sees depend on the programme. Close on top, a progress bar, the screen, Back and Continue at the bottom.
// Screens we have not designed yet show a placeholder; each is replaced as its design is agreed.
export default function Assess() {
  const { m: mid, kind: kindParam, step: stepParam } = useLocalSearchParams<{ m: string; kind?: string; step?: string }>();
  const id = (mid as string) ?? 'aarav';
  const m = memberById(id);
  const kind: Kind = kindParam === 'diet' ? 'diet' : 'workout';
  const { showToast } = useStore();
  const ins = useSafeAreaInsets();
  // ?step=measure opens the flow on that screen, so a screen can be looked at on its own
  const [i, setI] = useState(() => Math.max(0, stepsFor(kind, 'Weight loss').indexOf(stepParam as StepKey)));
  // the goal starts from what the member already has on file, and the target from the kilos in it
  const [a, setA] = useState<Answers>(() => {
    const goal = /lose/i.test(m.goal) ? 'Weight loss' : /gain/i.test(m.goal) ? (/muscle/i.test(m.goal) ? 'Muscle gain' : 'Weight gain') : /strength/i.test(m.goal) ? 'Strength' : 'General fitness';
    const kg = parseFloat((/(d+(?:.d+)?)s*kg/.exec(m.goal) ?? [])[1] ?? '5');
    return { goal, targetKg: Math.round((m.weightKg + (goal === 'Weight gain' ? kg : -kg)) * 10) / 10, days: 90, heightCm: m.heightCm, weightKg: m.weightKg, measures: DEFAULT_MEASURES, bodyFat: null, fatNotSure: false, x: {} };
  });
  const steps = stepsFor(kind, a.goal);
  const step: StepKey = steps[i];
  const last = i === steps.length - 1;
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;
  const [done, setDone] = useState(false);
  const [ask, setAsk] = useState(false); // after Submit: build a plan or give one from the templates
  const next = () => (last ? setDone(true) : setI((v) => v + 1));
  const back = () => (i === 0 ? goBack('/member/' + id) : setI((v) => v - 1));

  const first = m.name.split(' ')[0];
  const px = { name: first, x: a.x, set: (k: string, v: any) => setA((o) => ({ ...o, x: { ...o.x, [k]: v } })) };
  const MORE: Partial<Record<StepKey, React.ReactNode>> = {
    sleep: <SleepStep name={first} bed={a.x.bed ?? 1380} wake={a.x.wake ?? 420} onChange={(b, w) => setA((o) => ({ ...o, x: { ...o.x, bed: b, wake: w, sleep: Math.round(sleepMinutes(b, w) / 6) / 10 } }))} />, water: <WaterStep name={first} litres={a.x.water ?? null} onChange={(v) => px.set('water', v)} />, activity: <M.ActivityStep {...px} />, frequency: <M.FrequencyStep {...px} />, level: <M.LevelStep {...px} />, dietintro: <D.DietIntroStep name={first} />, lifestyle: <D.LifestyleStep {...px} />, dietpref: <D.DietPrefStep {...px} />, allergy: <D.AllergyStep {...px} />, dislikes: <D.DislikesStep {...px} />,
    bca: <BodyCompStep {...px} />, cardio: <T.CardioStep {...px} />, strength: <T.StrengthStep {...px} />, flex: <T.FlexStep {...px} />, breath: <T.BreathStep {...px} />, injury: <M.InjuryStep {...px} />, vitals: <M.VitalsStep {...px} />, next: <M.NextStep {...px} />,
  };
  const more = MORE[step];

  const body = step === 'goal' ? (
    <GoalStep goal={a.goal} onChange={(g) => setA((x) => ({ ...x, goal: g }))} />
  ) : step === 'target' ? (
    <WeightStep title="Target weight" sub="The weight your client wants to reach." label="Target weight" kg={a.targetKg} onChange={(v) => setA((x) => ({ ...x, targetKg: v }))} chip={<Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{Math.abs(Math.round((a.targetKg - m.weightKg) * 10) / 10) + ' kg to ' + (a.targetKg < m.weightKg ? 'lose' : a.targetKg > m.weightKg ? 'gain' : 'change') + ', weight on file ' + m.weightKg + ' kg'}</Text>} />
  ) : step === 'days' ? (
    <DurationStep goal={a.goal} weighGoal={isWeightGoal(a.goal)} days={a.days} onDays={(d) => setA((x) => ({ ...x, days: d }))} targetKg={a.targetKg} fromKg={m.weightKg} />
  ) : step === 'bodyfat' ? (
    <BodyFatStep female={genderOf(m) === 'Female'} pct={a.bodyFat} notSure={a.fatNotSure} onChange={(p, n) => setA((x) => ({ ...x, bodyFat: p, fatNotSure: n }))} />
  ) : step === 'summary' ? (
    <ReviewStep a={a} name={first} steps={steps} isWeight={isWeightGoal(a.goal)} onEdit={(k) => { const j = steps.indexOf(k); if (j >= 0) setI(j); }} />
  ) : more ? (
    more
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

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Glow k="plans" />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 150 }}>
          <CompletedStep a={a} name={first} age={m.age} female={genderOf(m) === 'Female'} kind={kind} onAssign={(k) => router.push(('/plan/new?kind=' + k + '&m=' + id) as never)} onReview={() => setDone(false)} />
        </ScrollView>
        <PageHeader title="Assessment done" sub={m.name} close onBack={() => goBack('/member/' + id)} />
        <BottomAction>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Download the report" onPress={() => showToast('Report downloaded')} style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
              <Download size={22} color={c.ink} />
            </Pressable>
            <Button label="Submit" kind="white" height={56} flex onPress={() => { showToast('Assessment saved to ' + first + '’s profile'); setAsk(true); }} />
          </View>
        </BottomAction>
        <Sheet visible={ask} onClose={() => { setAsk(false); goBack('/member/' + id); }}>
          <SheetTitle title={'Give ' + first + ' a plan'} sub="Build a new one, or give one from your templates." onClose={() => { setAsk(false); goBack('/member/' + id); }} />
          <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
            {(['workout', 'diet'] as const).map((k) => {
              const built = planChoices(a, m.age, genderOf(m) === 'Female', kind).find((x) => x.k === k);
              const Icon = k === 'diet' ? Utensils : Dumbbell;
              const rows = [
                { key: 'build', Icon: Sparkles, title: 'Draft with AI', sub: built?.sub ?? '', go: () => { setAsk(false); router.replace(('/draft?kind=' + k + '&m=' + id) as never); } },
                { key: 'tpl', Icon: LayoutTemplate, title: 'Assign a plan', sub: 'Give one of your saved ' + (k === 'diet' ? 'diet' : 'workout') + ' plans.', go: () => { setAsk(false); router.replace(('/member/' + id + '?pick=' + k) as never); } },
              ];
              return (
                <View key={k} style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 }}>
                  <Icon size={16} color={c.muted} />
                  <Text accessibilityRole="header" style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{k === 'diet' ? 'Diet plan' : 'Workout plan'}</Text>
                </View>
                <View style={{ borderRadius: 20, backgroundColor: c.surface2, overflow: 'hidden' }}>
                  {rows.map((r, i) => (
                    <Pressable key={r.key} accessibilityRole="button" accessibilityLabel={r.title + '. ' + r.sub} onPress={r.go} style={({ pressed }) => ({ minHeight: 68, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line, opacity: pressed ? 0.7 : 1 })}>
                      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}><r.Icon size={20} color={c.ink} /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.title}</Text>
                        <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{r.sub}</Text>
                      </View>
                      <ChevronRight size={18} color={c.muted} />
                    </Pressable>
                  ))}
                </View>
                </View>
              );
            })}
            <Pressable accessibilityRole="button" accessibilityLabel="Not now" onPress={() => { setAsk(false); goBack('/member/' + id); }} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Not now</Text>
            </Pressable>
          </View>
        </Sheet>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={step === 'summary'} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 124 }}>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: i + 1 }} style={{ flexDirection: 'row', gap: 4, marginBottom: 18 }}>
          {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.white : c.surface3 }} />)}
        </View>
        <Animated.View key={step} entering={FadeIn.duration(180)}>{body}</Animated.View>
      </ScrollView>
      <PageHeader title={'Step ' + (i + 1) + ' of ' + steps.length} sub={m.name} close onBack={() => goBack('/member/' + id)} />
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {i > 0 ? <Button label="Back" kind="dark" height={56} flex onPress={back} /> : null}
          <Button label={last ? 'Finish assessment' : step === 'dietintro' ? 'Start diet questions' : 'Continue'} kind="white" height={56} flex style={{ flex: i > 0 ? 1.6 : 1 }} onPress={next} />
        </View>
      </BottomAction>
    </View>
  );
}
