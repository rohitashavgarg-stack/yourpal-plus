import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Button, Txt } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { GOAL_ICON } from '@/ui/goalIcons';
const AGES = ['18-25', '25-30', '30-45', '45-60', '60+'];
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { plans as libraryPlans } from '@/mock/data';
import { memberById, memberPlanKey, useStore } from '@/state/store';

const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness'];
const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Disease management', 'General fitness'];
const FOODPREF = ['Veg', 'Eggetarian', 'Non-veg', 'Vegan'];
const PREFS = ['HIIT', 'Strength and conditioning', 'Flexibility', 'Agility', 'Upper body'];

function Label({ children, value, hint }: { children: string; value?: string; hint?: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{children}</Text>
        {value ? <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>{value}</Text> : null}
      </View>
      {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{hint}</Text> : null}
    </View>
  );
}

function Head({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{sub}</Text> : null}
    </View>
  );
}

// minus, the number, plus (as in the AI draft)
function Stepper({ label, value, unit, onMinus, onPlus, canMinus = true, canPlus = true }: { label: string; value: string; unit?: string; onMinus: () => void; onPlus: () => void; canMinus?: boolean; canPlus?: boolean }) {
  const Btn = ({ I, on, press, name }: { I: typeof Plus; on: boolean; press: () => void; name: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' ' + label} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} hitSlop={4} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.35 }}>
      <I size={20} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ minHeight: 68, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, paddingLeft: 16, paddingRight: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text>
      </View>
      <Btn I={Minus} on={canMinus} press={onMinus} name="Less" />
      <View style={{ minWidth: 64, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: c.ink }}>{value}</Text>
        {unit ? <Text style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 15, color: c.muted }}>{unit}</Text> : null}
      </View>
      <Btn I={Plus} on={canPlus} press={onPlus} name="More" />
    </View>
  );
}

// Making a plan by hand, in short steps like the AI draft (a workout: basics, level, schedule; a diet: basics, length).
// The cross cancels. The last step opens the builder with these details.
export default function NewPlan() {
  const { kind, m: memberParam, edit: editParam, plan: planParam } = useLocalSearchParams<{ kind?: string; m?: string; edit?: string; plan?: string }>();
  const diet = kind === 'diet';
  const { memberPlans, saveMemberPlan, showToast } = useStore();
  // Edit plan from a member's page: the same steps, filled in with what the plan was made with. Saving changes that member's copy only.
  const editing = editParam === '1' && !!memberParam;
  const who = editing ? memberById(memberParam as string) : null;
  const ins = useSafeAreaInsets();
  const GOALS = diet ? GOALS_DIET : GOALS_WORKOUT;
  const steps = (diet ? ['basics', 'about', 'length'] : ['basics', 'about', 'level', 'schedule']) as readonly ('basics' | 'about' | 'level' | 'schedule' | 'length')[];
  const [i, setI] = useState(0);
  const [goal, setGoal] = useState('Weight loss');
  const [weeksN, setWeeksN] = useState(8);
  const [level, setLevel] = useState('Intermediate');
  const [days, setDays] = useState(4);
  const [twice, setTwice] = useState(false);
  const [mins, setMins] = useState(45);
  const [prefs, setPrefs] = useState<string[]>([]);
  const [foodPref, setFoodPref] = useState<string[]>(['Veg']);
  const [gender, setGender] = useState('Any');
  const [ageR, setAgeR] = useState('25-30');
  const [hMin, setHMin] = useState('');
  const [hMax, setHMax] = useState('');
  const [wMin, setWMin] = useState('');
  const [wMax, setWMax] = useState('');
  const weeks = weeksN + ' weeks';
  const [name, setName] = useState('Weight loss, 8 weeks');
  const [touched, setTouched] = useState(false);
  const suggested = goal + ', ' + weeks;
  const setW = (n: number) => { setWeeksN(n); if (!touched) setName(goal + ', ' + n + ' weeks'); };
  // editing: fill the steps from the member's saved copy, or else from what the library plan itself holds
  useEffect(() => {
    if (!editing || !who) return;
    const saved = memberPlans[memberPlanKey(who.id, diet ? 'diet' : 'workout')]?.answers;
    if (saved) {
      setName(saved.name); setTouched(true); setGoal(saved.goal); setWeeksN(saved.weeksN); setLevel(saved.level);
      setDays(saved.days); setTwice(saved.twice); setMins(saved.mins); setPrefs(saved.prefs); if (saved.foodPref) setFoodPref(saved.foodPref);
      if (saved.gender) { setGender(saved.gender); setAgeR(saved.ageR); setHMin(saved.hMin ?? ''); setHMax(saved.hMax ?? ''); setWMin(saved.wMin ?? ''); setWMax(saved.wMax ?? ''); }
      return;
    }
    const lp = libraryPlans.find((p) => p.id === planParam);
    if (lp) {
      setName(lp.name); setTouched(true);
      setGoal((diet ? GOALS_DIET : GOALS_WORKOUT).includes(lp.goal ?? '') ? (lp.goal as string) : 'General fitness');
      setWeeksN(who.weeks);
      if (!diet) { setLevel(lp.level ?? 'Intermediate'); setDays(lp.days); }
      if (diet && lp.foodPref?.length) setFoodPref(lp.foodPref);
    }
  }, [editing, who?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const leave = () => goBack(editing && who ? '/member/' + who.id : '/plans');
  const cur = steps[i];
  const last = i === steps.length - 1;
  const canNext = cur === 'basics' ? !!name.trim() : true;
  const start = () => {
    const n = name.trim() || suggested;
    if (editing && who) {
      // the answers go to this member's copy of the plan; the exercises stay as they are
      saveMemberPlan(who.id, diet ? 'diet' : 'workout', { origin: 'hand', name: n, answers: { name: n, goal, weeksN, level, days, twice, mins, prefs, foodPref, gender, ageR, hMin, hMax, wMin, wMax } });
      showToast('Plan updated for ' + who.name.split(' ')[0]);
      leave();
      return;
    }
    router.replace(('/plan/new?kind=' + (diet ? 'diet' : 'workout') + '&name=' + encodeURIComponent(n) + '&goal=' + encodeURIComponent(goal) + '&level=' + encodeURIComponent(level) + '&weeks=' + encodeURIComponent(weeks) + '&for=' + encodeURIComponent([gender, ageR + ' yrs', hMin && hMax ? hMin + ' to ' + hMax + ' cm' : '', wMin && wMax ? wMin + ' to ' + wMax + ' kg' : ''].filter(Boolean).join(', ')) + (diet ? '&food=' + encodeURIComponent(foodPref.join(',')) : '&days=' + days + '&sessions=' + (twice ? 2 : 1) + '&mins=' + mins + '&prefs=' + encodeURIComponent(prefs.join(',')))) as never);
  };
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
              <Head title="Name it, set the goal" sub="You can change these any time." />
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
                        {(() => { const I = GOAL_ICON[g]; return I ? <I size={18} color={on ? c.dark : c.accent} /> : null; })()}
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
                <Segmented items={['Any', 'Male', 'Female']} value={gender} onChange={setGender} />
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
                <Segmented items={['Beginner', 'Intermediate', 'Advanced']} value={level} onChange={setLevel} />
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
            </>
          ) : null}

          {cur === 'schedule' ? (
            <>
              <Head title="Plan the week" sub="Everything has a sensible default." />
              <View>
                <Label value={days + ' days a week'}>Training days</Label>
                <Segmented items={['2', '3', '4', '5', '6']} value={String(days)} onChange={(v) => setDays(parseInt(v, 10))} />
              </View>
              <View>
                <Label>Sessions</Label>
                <Segmented items={['Once a day', 'Twice a day']} value={twice ? 'Twice a day' : 'Once a day'} onChange={(v) => setTwice(v === 'Twice a day')} />
              </View>
              <View style={{ gap: 12 }}>
                <Stepper label="Session length" value={String(mins)} unit="min" canMinus={mins > 30} canPlus={mins < 90} onMinus={() => setMins((x) => x - 15)} onPlus={() => setMins((x) => x + 15)} />
                <Stepper label="Plan length" value={String(weeksN)} unit="weeks" canMinus={weeksN > 2} canPlus={weeksN < 24} onMinus={() => setW(weeksN - 2)} onPlus={() => setW(weeksN + 2)} />
              </View>
            </>
          ) : null}

          {cur === 'length' ? (
            <>
              <Head title="Length and food" sub="You can change these any time." />
              <Stepper label="Plan length" value={String(weeksN)} unit="weeks" canMinus={weeksN > 2} canPlus={weeksN < 24} onMinus={() => setW(weeksN - 2)} onPlus={() => setW(weeksN + 2)} />
              <View>
                <Label>Food preference</Label>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {FOODPREF.map((x) => {
                    const sel = foodPref.includes(x);
                    return (
                      <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => setFoodPref((f) => (f.includes(x) ? (f.length === 1 ? f : f.filter((y) => y !== x)) : [...f, x]))} style={{ height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
                        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          ) : null}
        </Animated.View>
      </ScrollView>

      <PageHeader title={'Step ' + (i + 1) + ' of ' + steps.length} sub={who ? 'Editing for ' + who.name.split(' ')[0] : diet ? 'Diet plan' : 'Workout plan'} close onBack={leave} extra={12} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: Math.max(ins.top, 0) + 8 + 56 + 4, zIndex: 25, flexDirection: 'row', gap: 4 }}>
        {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.accent : c.track }} />)}
      </View>
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {i > 0 ? <Button label="Back" kind="dark" height={56} flex onPress={back} /> : null}
          <Button label={last ? (editing ? 'Save changes' : 'Start building') : 'Next'} kind="white" height={56} flex style={{ flex: i > 0 ? 1.5 : 1 }} disabled={!canNext} onPress={next} />
        </View>
      </BottomAction>
    </View>
  );
}
