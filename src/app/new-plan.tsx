import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { Button, Txt } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { StopSlider } from '@/components/StopSlider';
import { GenderChips } from '@/components/GenderChips';
import { GOAL_ICON } from '@/ui/goalIcons';
import { CONDITIONS, Chips, DietHealth, WorkoutTimes, defaultTimes, type TimeRange, FoodPreference, Head, Label, NumberUnit, TrainingDays, UNIT_DAYS, toggle } from '@/components/PlanFormParts';
const AGES = ['18-25', '25-30', '30-45', '45-60', '60+'];
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { plans as libraryPlans } from '@/mock/data';
import { memberById, memberPlanKey, useStore } from '@/state/store';

const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'Endurance', 'Core strength', 'Posture', 'Sports performance', 'Injury recovery', 'General fitness'];
const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Weight maintenance', 'Disease management', 'Diabetes care', 'Heart health', 'Gut health', 'Hormonal balance', 'Sports nutrition', 'Healthy eating', 'General fitness'];
const PREFS = ['HIIT', 'Strength and conditioning', 'Flexibility', 'Agility', 'Upper body'];

export default function NewPlan() {
  const { kind, m: memberParam, edit: editParam, plan: planParam } = useLocalSearchParams<{ kind?: string; m?: string; edit?: string; plan?: string }>();
  const diet = kind === 'diet';
  const { memberPlans, saveMemberPlan, showToast } = useStore();
  // Edit plan from a member's page: the same steps, filled in with what the plan was made with. Saving changes that member's copy only.
  const editing = editParam === '1' && !!memberParam;
  const who = editing ? memberById(memberParam as string) : null;
  const ins = useSafeAreaInsets();
  const GOALS = diet ? GOALS_DIET : GOALS_WORKOUT;
  const steps = (diet ? ['basics', 'about', 'food', 'health'] : ['basics', 'about', 'schedule', 'level']) as readonly ('basics' | 'about' | 'level' | 'schedule' | 'activity' | 'food' | 'health')[];
  const [i, setI] = useState(0);
  const [goal, setGoal] = useState('Weight loss');
  const [level, setLevel] = useState('Intermediate');
  const [actIdx, setActIdx] = useState(1); // activity level, the same five stops as the AI draft
  const [daysText, setDaysText] = useState('4'); // training days in a cycle
  const [cycleN, setCycleN] = useState('7'); // how long a cycle is, and in what unit
  const [cycleUnit, setCycleUnit] = useState('Days');
  const [lenN, setLenN] = useState(diet ? '30' : '8'); // how long the whole plan is, and in what unit
  const [lenUnit, setLenUnit] = useState(diet ? 'Days' : 'Weeks');
  const [twice, setTwice] = useState(false);
  const [times, setTimes] = useState<TimeRange[]>(defaultTimes(false)); // when each session of the day starts
  const [minsText, setMinsText] = useState('45'); // session length in minutes
  const [prefs, setPrefs] = useState<string[]>([]);
  const [foodPref, setFoodPref] = useState<string[]>(['Veg']);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [conditionText, setConditionText] = useState('');
  const [gender, setGender] = useState('Male');
  const [ageR, setAgeR] = useState('25-30');
  const [hMin, setHMin] = useState('');
  const [hMax, setHMax] = useState('');
  const [wMin, setWMin] = useState('');
  const [wMax, setWMax] = useState('');
  // A workout runs in cycles of any number of days; the plan is that many cycles long. A diet keeps its length in weeks.
  const cycleDays = Math.max(1, Math.min(42, (parseInt(cycleN, 10) || 0) * (cycleUnit === 'Weeks' ? 7 : 1)));
  const totalDays = (parseInt(lenN, 10) || 0) * (UNIT_DAYS[diet ? lenUnit : 'Weeks'] ?? 1);
  const cycles = Math.max(1, Math.min(52, Math.ceil(totalDays / cycleDays)));
  const days = Math.max(1, Math.min(cycleDays, parseInt(daysText, 10) || 4));
  const mins = Math.max(5, Math.min(240, parseInt(minsText, 10) || 45));
  const lenWord = lenUnit.toLowerCase().replace(/s$/, '');
  const weeksN = Math.max(1, Math.round(totalDays / 7));
  const weeks = (parseInt(lenN, 10) || 0) + ' ' + lenWord + ((parseInt(lenN, 10) || 0) === 1 ? '' : 's');
  const [name, setName] = useState('Weight loss, 8 weeks');
  const [touched, setTouched] = useState(false);
  const suggested = goal + ', ' + weeks;
  useEffect(() => { if (!touched) setName(goal + ', ' + weeks); }, [lenN, lenUnit]); // eslint-disable-line react-hooks/exhaustive-deps
  // editing: fill the steps from the member's saved copy, or else from what the library plan itself holds
  useEffect(() => {
    if (!editing || !who) return;
    const saved = memberPlans[memberPlanKey(who.id, diet ? 'diet' : 'workout')]?.answers;
    if (saved) {
      setName(saved.name); setTouched(true); setGoal(saved.goal); setLevel(saved.level);
      setDaysText(String(saved.days)); setTwice(saved.twice); setTimes(Array.isArray(saved.times) && typeof saved.times[0] === 'object' ? saved.times : defaultTimes(saved.twice)); setMinsText(String(saved.mins)); setPrefs(saved.prefs); setActIdx(saved.actIdx ?? 1);
      if (saved.cycleN) { setCycleN(saved.cycleN); setCycleUnit(saved.cycleUnit); setLenN(saved.lenN); setLenUnit(saved.lenUnit); } if (saved.lenN && !saved.cycleN) { setLenN(saved.lenN); setLenUnit(saved.lenUnit); } else if (diet && !saved.cycleN && saved.weeksN) { setLenN(String(saved.weeksN * 7)); setLenUnit('Days'); } if (saved.foodPref) setFoodPref(saved.foodPref);
      if (saved.allergens) setAllergens(saved.allergens); setConditions(saved.conditions ?? []); setConditionText(saved.conditionText ?? '');
      if (saved.gender) { setGender(saved.gender); setAgeR(saved.ageR); setHMin(saved.hMin ?? ''); setHMax(saved.hMax ?? ''); setWMin(saved.wMin ?? ''); setWMax(saved.wMax ?? ''); }
      return;
    }
    const lp = libraryPlans.find((p) => p.id === planParam);
    if (lp) {
      setName(lp.name); setTouched(true);
      setGoal((diet ? GOALS_DIET : GOALS_WORKOUT).includes(lp.goal ?? '') ? (lp.goal as string) : 'General fitness');
      if (diet) { setLenN(String(who.weeks * 7)); setLenUnit('Days'); }
      if (!diet) { setLevel(lp.level ?? 'Intermediate'); setDaysText(String(lp.days)); }
      if (diet && lp.foodPref?.length) setFoodPref(lp.foodPref);
    }
  }, [editing, who?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const leave = () => goBack(editing && who ? '/member/' + who.id : '/plans');
  const cur = steps[i];
  const last = i === steps.length - 1;
  const canNext = cur === 'basics' ? !!name.trim() : cur === 'schedule' ? (parseInt(cycleN, 10) || 0) > 0 && (parseInt(lenN, 10) || 0) > 0 : cur === 'food' ? (parseInt(lenN, 10) || 0) > 0 : true;
  const start = () => {
    const n = name.trim() || suggested;
    if (editing && who) {
      // the answers go to this member's copy of the plan; the exercises stay as they are
      saveMemberPlan(who.id, diet ? 'diet' : 'workout', { origin: 'hand', name: n, answers: { name: n, goal, weeksN, level, actIdx, allergens, conditions, conditionText, days, twice, times, mins, cycleN, cycleUnit, lenN, lenUnit, prefs, foodPref, gender, ageR, hMin, hMax, wMin, wMax } });
      showToast('Plan updated for ' + who.name.split(' ')[0]);
      leave();
      return;
    }
    router.replace(('/plan/new?kind=' + (diet ? 'diet' : 'workout') + '&name=' + encodeURIComponent(n) + '&goal=' + encodeURIComponent(goal) + '&level=' + encodeURIComponent(level) + '&weeks=' + encodeURIComponent(diet ? weeksN + ' weeks' : cycles + (cycleDays === 7 ? ' weeks' : ' cycles')) + (diet ? '' : '&cycle=' + cycleDays) + '&for=' + encodeURIComponent([gender, ageR + ' yrs', hMin && hMax ? hMin + ' to ' + hMax + ' cm' : '', wMin && wMax ? wMin + ' to ' + wMax + ' kg' : ''].filter(Boolean).join(', ')) + (diet ? '&food=' + encodeURIComponent(foodPref.join(',')) : '&days=' + days + '&sessions=' + (twice ? 2 : 1) + '&mins=' + mins + '&prefs=' + encodeURIComponent(prefs.join(',')))) as never);
  };
  const healthEmpty = cur === 'health' && !allergens.length && !conditions.length && !conditionText.trim();
  const next = () => (last ? start() : setI(i + 1));
  const back = () => (i > 0 ? setI(i - 1) : leave());
  const top = Math.max(ins.top, 0) + 8 + 56 + 8;
  const label = { fontFamily: font.geist500, fontSize: 13, color: c.muted } as const;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView key={cur} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 24, paddingHorizontal: 16, paddingBottom: 200, gap: 28 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28 }}>
          {cur === 'basics' ? (
            <>
              <Head kicker={diet ? 'Create a diet plan' : 'Create a workout plan'} title="Name it, set the goal" sub="You can change these any time." />
              <View style={{ gap: 10 }}>
                <Text style={label}>Plan name</Text>
                <Field solid value={name} onChangeText={(v) => { setTouched(true); setName(v); }} placeholder={suggested} accessibilityLabel="Plan name" />
              </View>
              <View style={{ gap: 10 }}>
                <Text style={label}>Goal</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {GOALS.map((g) => {
                    const on = goal === g;
                    return (
                      <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setGoal(g); if (!touched) setName(g + ', ' + weeks); }} style={{ height: 48, borderRadius: 24, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                        {(() => { const I = GOAL_ICON[g]; return I ? <I size={18} color={on ? c.dark : c.muted} /> : null; })()}
                        <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: on ? c.dark : c.ink }}>{g}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          ) : null}

          {cur === 'about' ? (
            <>
              <Head title="Who is it for?" sub="Describe the people this plan suits. Skip what you do not know." />
              <View>
                <Label>Gender</Label>
                <GenderChips items={['Male', 'Female', 'Other']} value={gender} onChange={setGender} />
              </View>
              <View>
                <Label>Age range</Label>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
                  {AGES.map((a) => {
                    const on = ageR === a;
                    return (
                      <Pressable key={a} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={a + ' years'} onPress={() => setAgeR(a)} style={{ height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{a + ' yrs'}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              <View>
                <Label value={hMin && hMax ? hMin + ' to ' + hMax + ' cm' : undefined}>Height range</Label>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}><Field solid value={hMin} onChangeText={(v) => setHMin(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="From 160" accessibilityLabel="Height from, in centimetres" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>cm</Text>} /></View>
                  <View style={{ flex: 1 }}><Field solid value={hMax} onChangeText={(v) => setHMax(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="To 180" accessibilityLabel="Height to, in centimetres" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>cm</Text>} /></View>
                </View>
              </View>
              <View>
                <Label value={wMin && wMax ? wMin + ' to ' + wMax + ' kg' : undefined}>Weight range</Label>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}><Field solid value={wMin} onChangeText={(v) => setWMin(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="From 60" accessibilityLabel="Weight from, in kilograms" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>kg</Text>} /></View>
                  <View style={{ flex: 1 }}><Field solid value={wMax} onChangeText={(v) => setWMax(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="To 75" accessibilityLabel="Weight to, in kilograms" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>kg</Text>} /></View>
                </View>
              </View>
            </>
          ) : null}

          {cur === 'level' ? (
            <>
              <Head title="How hard should it be?" sub="This sets how the plan starts and what it leans toward." />
              <View>
                <Label value={level}>Workout level</Label>
                <StopSlider name="Workout level" stops={['Beginner', 'Intermediate', 'Advanced']} value={['Beginner', 'Intermediate', 'Advanced'].indexOf(level)} onChange={(i) => setLevel(['Beginner', 'Intermediate', 'Advanced'][i])} />
              </View>
              <View>
                <Label hint="Optional. Pick any that fit.">Focus</Label>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
                  {PREFS.map((x) => {
                    const sel = prefs.includes(x);
                    return (
                      <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => setPrefs((p) => (p.includes(x) ? p.filter((y) => y !== x) : [...p, x]))} style={{ height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
                        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
              <View>
                <Label>Medical conditions</Label>
                <Chips wrap items={CONDITIONS} on={conditions} onPick={(v) => setConditions((x) => toggle(x, v))} />
                <View style={{ marginTop: 12 }}><Field solid value={conditionText} onChangeText={(v) => setConditionText(v.slice(0, 120))} placeholder="Other medical condition" accessibilityLabel="Other medical condition" maxLength={120} /></View>
              </View>
            </>
          ) : null}

          {cur === 'schedule' ? (
            <>
              <Head title="Plan the schedule" sub="Everything has a sensible default." />
              <NumberUnit label="Repetition cycle" hint={'The workout repeats every ' + cycleDays + (cycleDays === 1 ? ' day' : ' days') + '.'} value={cycleN} onChange={setCycleN} unit={cycleUnit} onUnit={setCycleUnit} options={['Days', 'Weeks']} placeholder="7" z={40} />
              <TrainingDays value={days} options={Array.from(new Set([1, 2, 3, 4, 5, 6].filter((x) => x < cycleDays).concat([cycleDays])))} dailyAt={cycleDays} onChange={(x) => setDaysText(String(x))} valueText={days === cycleDays ? 'Daily' : days + (days === 1 ? ' day' : ' days') + ' of ' + cycleDays} hint={'Out of the ' + cycleDays + (cycleDays === 1 ? ' day' : ' days') + ' of a cycle.'} />
              <View>
                <Label>Sessions</Label>
                <Segmented items={['Once a day', 'Twice a day']} value={twice ? 'Twice a day' : 'Once a day'} onChange={(v) => { const t = v === 'Twice a day'; setTwice(t); setTimes(defaultTimes(t)); }} />
                <View style={{ marginTop: 16 }}><WorkoutTimes nested twice={twice} value={times} onChange={setTimes} /></View>
              </View>
              <NumberUnit label="Plan duration" hint={cycles + (cycles === 1 ? ' cycle' : ' cycles') + ' in all. Repeat and progression are set on the next page.'} value={lenN} onChange={setLenN} unit={lenUnit} onUnit={setLenUnit} options={['Weeks']} placeholder="8" z={30} />
            </>
          ) : null}

          {cur === 'food' ? (
            <>
              <Head title="What do they like to eat?" sub="You can change these any time." />
              <NumberUnit label="Plan duration" value={lenN} onChange={setLenN} unit={lenUnit} onUnit={setLenUnit} options={['Days', 'Weeks', 'Months', 'Years']} placeholder="30" z={30} />
              <FoodPreference value={foodPref} onChange={setFoodPref} />
            </>
          ) : null}

          {cur === 'health' ? (
            <>
              <Head title="Allergies and health" sub="Optional. Skip what you do not know." />
              <DietHealth allergens={allergens} onAllergens={setAllergens} conditions={conditions} onConditions={setConditions} conditionText={conditionText} onConditionText={setConditionText} notes="" onNotes={() => {}} showNote={false} />
            </>
          ) : null}
        </Animated.View>
      </ScrollView>

      <PageHeader title={'Step ' + (i + 1) + ' of ' + steps.length} sub={who ? 'Editing for ' + who.name.split(' ')[0] : diet ? 'Diet plan' : 'Workout plan'} close onBack={leave} extra={12} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: Math.max(ins.top, 0) + 8 + 56 + 4, zIndex: 25, flexDirection: 'row', gap: 4 }}>
        {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.btn : c.track }} />)}
      </View>
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {i > 0 ? <Button label="Back" kind="dark" height={56} flex onPress={back} /> : null}
          <Button label={last ? (editing ? 'Save changes' : healthEmpty ? 'Skip and start building' : 'Start building') : 'Next'} kind="white" height={56} flex style={{ flex: i > 0 ? 1.5 : 1 }} disabled={!canNext} onPress={next} />
        </View>
      </BottomAction>
    </View>
  );
}
