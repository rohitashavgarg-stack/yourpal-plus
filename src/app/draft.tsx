import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Apple, Droplets, Heart, Leaf, Salad, Scale, Accessibility, Activity, Bandage, Medal, Shield, CalendarDays, Check, ChevronDown, ChevronUp, Dumbbell, Ban, Gauge, Repeat, UserRound, Flame, HeartPulse, PersonStanding, Sparkles, Stethoscope, Target, TrendingUp, Trophy, Utensils, Zap } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberPlanKey, useRepo, useStore } from '@/state/store';
import { plans as libraryPlans, threads } from '@/mock/data';
import { genderOf } from '@/mock/activity';
import { Avatar, Button, Card } from '@/ui/primitives';
import { Field, NoteField } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { DoneCircle } from '@/features/assess/CompletedStep';
import { CardEdge } from '@/ui/Glass';
import { Sparkle3D } from '@/ui/Sparkle3D';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';
import { StopSlider } from '@/components/StopSlider';
import { ACTIVITY, ALLERGENS, CONDITIONS, Chips, DietHealth, FoodPreference, Head, Label, NumberUnit, Stepper, TrainingDays, UNIT_DAYS, WorkoutTimes, defaultTimes, toggle, type TimeRange } from '@/components/PlanFormParts';
import { GenderChips } from '@/components/GenderChips';
import { goBack } from '@/ui/nav';

// Draft a plan with AI in five short screens, one idea each, with controls that show the result instead of walls of chips:
//   1 Goal:     what the plan is for
//   2 About:    gender, age, height range, weight range (filled in when it is opened from a member)
//   3 workout:  Schedule: the week (tap the days), once or twice a day, session length, plan length
//     diet:     Calories: activity slider, calories (stepper) with a macro preset
//   4 workout:  Level: experience and activity sliders, focus, equipment
//     diet:     Food: meals, duration, food and cuisine
//   5 Health:   injuries or allergies, medical conditions and a note (can be skipped)
// Everything a member has told the app is filled in, so most of it is already right. Then the AI works, and the draft can be attached right there.

const AGES = ['18-25', '25-30', '30-45', '45-60', '60+'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const FOCUS = ['HIIT', 'Strength and conditioning', 'Flexibility', 'Agility', 'Upper body'];
const LIMITS = ['Knee', 'Lower back', 'Shoulder'];
const CUISINES = ['Indian', 'Italian', 'Asian', 'Middle Eastern', 'Mexican', 'Western', 'American'];
const MACROS: Record<string, { p: number; cb: number; f: number }> = { Balanced: { p: 28, cb: 44, f: 28 }, 'High protein': { p: 35, cb: 35, f: 30 }, 'Low carb': { p: 30, cb: 25, f: 45 } };
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PATTERN: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
// the goals a member picks in the member app (workout), and the diet goals of the diet plan
const WORKOUT_GOALS = [
  { k: 'Weight loss', Icon: Flame },
  { k: 'Muscle gain', Icon: Dumbbell },
  { k: 'Lean body', Icon: Target },
  { k: 'Strength', Icon: Trophy },
  { k: 'Flexibility', Icon: PersonStanding },
  { k: 'Agility', Icon: Zap },
  { k: 'Endurance', Icon: Activity },
  { k: 'Core strength', Icon: Shield },
  { k: 'Posture', Icon: Accessibility },
  { k: 'Sports performance', Icon: Medal },
  { k: 'Injury recovery', Icon: Bandage },
  { k: 'General fitness', Icon: HeartPulse },
];
const DIET_GOALS = [
  { k: 'Weight loss', Icon: Flame },
  { k: 'Muscle gain', Icon: Dumbbell },
  { k: 'Weight gain', Icon: TrendingUp },
  { k: 'Weight maintenance', Icon: Scale },
  { k: 'Disease management', Icon: Stethoscope },
  { k: 'Diabetes care', Icon: Droplets },
  { k: 'Heart health', Icon: Heart },
  { k: 'Gut health', Icon: Salad },
  { k: 'Hormonal balance', Icon: Leaf },
  { k: 'Sports nutrition', Icon: Medal },
  { k: 'Healthy eating', Icon: Apple },
  { k: 'General fitness', Icon: HeartPulse },
];
const goalOf = (g: string, diet: boolean) =>
  diet
    ? /gain.*kg|weight gain/i.test(g) && !/muscle/i.test(g) ? 'Weight gain' : /muscle|build/i.test(g) ? 'Muscle gain' : /lose|weight loss|fat/i.test(g) ? 'Weight loss' : /diabet|sugar/i.test(g) ? 'Diabetes care' : /disease|condition/i.test(g) ? 'Disease management' : /heart|cholest|blood pressure/i.test(g) ? 'Heart health' : /gut|digest/i.test(g) ? 'Gut health' : /hormon|pcos|thyroid/i.test(g) ? 'Hormonal balance' : /sport|athlet/i.test(g) ? 'Sports nutrition' : /maintain/i.test(g) ? 'Weight maintenance' : /healthy|clean/i.test(g) ? 'Healthy eating' : 'General fitness'
    : /lose|weight loss|fat/i.test(g) ? 'Weight loss' : /muscle|gain|build muscle/i.test(g) ? 'Muscle gain' : /lean|tone/i.test(g) ? 'Lean body' : /strength|strong/i.test(g) ? 'Strength' : /flex/i.test(g) ? 'Flexibility' : /agil/i.test(g) ? 'Agility' : /endur|stamina|cardio/i.test(g) ? 'Endurance' : /core|abs/i.test(g) ? 'Core strength' : /postur/i.test(g) ? 'Posture' : /sport|athlet/i.test(g) ? 'Sports performance' : /injur|rehab|recover/i.test(g) ? 'Injury recovery' : 'General fitness';
const ageRange = (a: number) => (a <= 25 ? '18-25' : a <= 30 ? '25-30' : a <= 45 ? '30-45' : a <= 60 ? '45-60' : '60+');
const sentence = (list: string[]) => list.join(', ').replace(/, ([^,]*)$/, ' and $1');

// ---------- small controls ----------

/** A bar that fills smoothly to `value` (0 to 1) with the percent beside it. */
function DraftProgress({ value }: { value: number }) {
  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(value, { duration: 850, easing: Easing.linear }); }, [value, w]);
  const fill = useAnimatedStyle(() => ({ width: (w.value * 100 + '%') as `${number}%` }));
  const pct = Math.round(value * 100);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel="Drafting" accessibilityValue={{ min: 0, max: 100, now: pct }} style={{ alignSelf: 'stretch', gap: 10, marginTop: 8 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: c.track, overflow: 'hidden' }}>
        <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: c.ai }, fill]} />
      </View>
      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted, textAlign: 'center' }}>{pct + '%'}</Text>
    </View>
  );
}

export default function Draft() {
  const { m: memberParam, kind: kindParam, edit: editParam, plan: planParam } = useLocalSearchParams<{ m?: string; kind?: string; edit?: string; plan?: string }>();
  const { members } = useRepo();
  const { memberPlans, saveMemberPlan, showToast, startDraftJob } = useStore();
  // Edit plan from a member's page: the same steps, filled in with what this plan was made with. Saving changes that member's copy only.
  const editing = editParam === '1' && !!memberParam;
  const ins = useSafeAreaInsets();
  const diet = kindParam === 'diet';
  const wk = !diet;
  // six short screens, one idea each, so no screen is a long form
  const steps = (wk ? ['goal', 'about', 'schedule', 'level', 'health'] : ['goal', 'about', 'food', 'health']) as readonly ('goal' | 'who' | 'about' | 'schedule' | 'level' | 'calories' | 'food' | 'health')[];
  const [stage, setStage] = useState<'steps' | 'working' | 'ready'>('steps');
  const [i, setI] = useState(0);
  const [memberId, setMemberId] = useState<string | null>((memberParam as string) ?? null);
  const member = useMemo(() => members.find((x) => x.id === memberId) ?? null, [members, memberId]);
  const first = member ? member.name.split(' ')[0] : null;

  // the answers
  const [goal, setGoal] = useState('');
  const [goalTouched, setGoalTouched] = useState(false);
  const [planName, setPlanName] = useState(''); // optional: the AI names the plan when this is left empty
  const [gender, setGender] = useState('Male');
  const [ageR, setAgeR] = useState('25-30');
  const [heightCm, setHeightCm] = useState('');
  const [heightMax, setHeightMax] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [weightMax, setWeightMax] = useState('');
  const [actIdx, setActIdx] = useState(1);
  // workout
  const [trainDays, setTrainDays] = useState<boolean[]>(DAYS.map((_, d) => PATTERN[4].includes(d)));
  const [mins, setMins] = useState(45);
  const [cycleN, setCycleN] = useState('7'); // after how many cycle units the workout starts over
  const [cycleUnit, setCycleUnit] = useState('Days');
  const [lenN, setLenN] = useState(diet ? '30' : '8'); // how long the whole plan is, and in what unit
  const [lenUnit, setLenUnit] = useState(diet ? 'Days' : 'Weeks');
  const [injuryText, setInjuryText] = useState(''); // an injury written in by hand
  const [conditionText, setConditionText] = useState(''); // a medical condition written in by hand
  const [twice, setTwice] = useState(false);
  const [times, setTimes] = useState<TimeRange[]>(defaultTimes(false)); // the AI plan has one workout a day, so one time
  // the days between repeats and the plan length in weeks, from what was typed
  const cycle = Math.max(1, Math.min(42, (parseInt(cycleN, 10) || 0) * (cycleUnit === 'Weeks' ? 7 : 1)));
  const weeksN = Math.max(1, Math.round(((parseInt(lenN, 10) || 0) * (UNIT_DAYS[lenUnit] ?? 7)) / 7));
  const tdMax = Math.min(cycle, 7); // training days run up to a full week; Daily means every day of it
  const cycles = Math.max(1, Math.min(52, Math.ceil((weeksN * 7) / cycle)));
  const [levelIdx, setLevelIdx] = useState(1);
  const [focus, setFocus] = useState<string[]>([]);
  const [equip, setEquip] = useState('Full gym');
  const [limits, setLimits] = useState<string[]>([]);
  // diet
  const [kcal, setKcal] = useState(1800);
  const [kcalTouched, setKcalTouched] = useState(false);
  const [macro, setMacro] = useState('Balanced');
  const [foodPref, setFoodPref] = useState<string[]>(['Veg']);
  const [cuisines, setCuisines] = useState<string[]>(['Indian']);
  const [meals, setMeals] = useState(4);
  const durDays = Math.max(1, Math.min(365, (parseInt(lenN, 10) || 0) * (UNIT_DAYS[lenUnit] ?? 1)));
  const [allergens, setAllergens] = useState<string[]>([]);
  // both
  const [conditions, setConditions] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [attachOpen, setAttachOpen] = useState(false);
  const [attached, setAttached] = useState<string[]>([]);

  // prefill from the member: goal, gender, age, height, weight and a limit they mentioned in chat
  useEffect(() => {
    if (!member) {
      setLimits([]);
      return;
    }
    if (!goalTouched) setGoal(goalOf(member.goal, diet));
    setGender(genderOf(member));
    setAgeR(ageRange(member.age));
    setHeightCm(String(member.heightCm - 5));
    setHeightMax(String(member.heightCm + 5));
    setWeightKg(String(Math.round(member.weightKg) - 3));
    setWeightMax(String(Math.round(member.weightKg) + 3));
    const said = threads.find((t) => t.memberId === member.id)?.last ?? '';
    setLimits(LIMITS.filter((l) => new RegExp(l.split(' ')[0], 'i').test(said)));
  }, [member?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // editing: fill the steps from the member's saved copy, or else from what the library plan itself holds (goal, level, days, weeks)
  useEffect(() => {
    if (!editing || !member) return;
    const saved = memberPlans[memberPlanKey(member.id, diet ? 'diet' : 'workout')]?.answers;
    setGoalTouched(true);
    if (saved) {
      setGoal(saved.goal); setGender(saved.gender); setAgeR(saved.ageR); setHeightCm(saved.heightCm); setWeightKg(saved.weightKg); setHeightMax(saved.heightMax ?? saved.heightCm); setWeightMax(saved.weightMax ?? saved.weightKg);
      setActIdx(saved.actIdx); setTrainDays(saved.trainDays); setMins(saved.mins); if (saved.cycle) { setCycleN(String(saved.cycle)); setCycleUnit('Days'); } setTwice(saved.twice); if (Array.isArray(saved.times) && typeof saved.times[0] === 'object') setTimes(saved.times); setLenN(String(saved.weeksN)); setLenUnit('Weeks');
      setLevelIdx(saved.levelIdx); setFocus(saved.focus); setEquip(saved.equip); setLimits(saved.limits); setInjuryText(saved.injuryText ?? ''); setConditionText(saved.conditionText ?? ''); setKcal(saved.kcal);
      setKcalTouched(true); setMacro(saved.macro); setFoodPref(saved.foodPref); setCuisines(saved.cuisines); setMeals(saved.meals);
      if (diet) { setLenN(String(saved.durDays)); setLenUnit('Days'); } setAllergens(saved.allergens); setConditions(saved.conditions); setNotes(saved.notes);
      return;
    }
    const lp = libraryPlans.find((p) => p.id === planParam);
    if (lp) {
      setGoal(goalOf(lp.goal ?? member.goal, diet));
      if (!diet) {
        const li = LEVELS.indexOf(lp.level ?? '');
        if (li >= 0) setLevelIdx(li);
        setTrainDays(DAYS.map((_, d) => (PATTERN[lp.days] ?? PATTERN[4]).includes(d)));
        setLenN(String(member.weeks)); setLenUnit('Weeks');
      } else { setLenN(String(member.weeks * 7)); setLenUnit('Days'); }
    }
  }, [editing, member?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // calories follow the weight, goal and activity until you change them yourself
  useEffect(() => {
    if (kcalTouched) return;
    const lo = parseFloat(weightKg);
    const hi = parseFloat(weightMax);
    const w = lo && hi ? (lo + hi) / 2 : lo || hi || 70;
    const per = goal === 'Weight loss' ? 24 : goal === 'Muscle gain' || goal === 'Weight gain' ? 34 : 30;
    const mult = [0.95, 1, 1.05, 1.1, 1.15][actIdx];
    setKcal(Math.round((w * per * mult) / 50) * 50);
  }, [weightKg, weightMax, goal, actIdx, kcalTouched]);

  const split = MACROS[macro];
  const grams = { p: Math.round((kcal * split.p) / 100 / 4), cb: Math.round((kcal * split.cb) / 100 / 4), f: Math.round((kcal * split.f) / 100 / 9) };
  const daysCount = trainDays.filter(Boolean).length;
  const level = LEVELS[levelIdx];
  const activity = ACTIVITY[actIdx];

  // choosing the number of days sets a sensible pattern; tapping a day then changes it
  const setCount = (n: number) => setTrainDays(DAYS.map((_, d) => (PATTERN[n] ?? PATTERN[4]).includes(d)));

  // ---- what the AI "decides", from the answers ----
  const plan = useMemo(() => {
    const n = Math.max(2, Math.min(6, daysCount));
    const focusByDays: Record<number, string[]> = {
      2: ['Full body A', 'Full body B'],
      3: level === 'Beginner' ? ['Full body A', 'Full body B', 'Full body C'] : ['Push', 'Pull', 'Legs'],
      4: ['Upper', 'Lower', 'Upper', 'Lower'],
      5: ['Push', 'Pull', 'Legs', 'Upper', 'Lower'],
      6: ['Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'],
    };
    const per = mins <= 30 ? 4 : mins <= 45 ? 5 : 6;
    const chosen = trainDays.map((t, d) => (t ? d : -1)).filter((d) => d >= 0);
    const reasons: string[] = [];
    if (twice) reasons.push('Two sessions a day: strength first, then a short cardio and mobility session.');
    if (focus.length) reasons.push('Leans toward ' + sentence(focus.map((x) => x.toLowerCase())) + '.');
    if (limits.includes('Knee')) reasons.push('Leg press and hamstring curls replace back squats because of the knee.');
    if (limits.includes('Lower back')) reasons.push('Hip hinges and rows stay light. No heavy deadlifts for the lower back.');
    if (limits.includes('Shoulder')) reasons.push('Neutral grip pressing replaces the overhead press for the shoulder.');
    if (conditions.length) reasons.push('Intensity is kept steady because of ' + sentence(conditions.map((x) => x.toLowerCase())) + '.');
    if (equip === 'Dumbbells only') reasons.push('Every exercise uses dumbbells or bodyweight.');
    if (equip === 'Bodyweight') reasons.push('Every exercise is bodyweight, with timed holds for the core.');
    reasons.push(level === 'Beginner' || actIdx === 0 ? 'Starts at 2 to 3 sets with an easier first week, and the weight goes up every 2 weeks.' : level === 'Advanced' ? 'Heavier main lifts at 4 sets, with weights going up every week.' : 'Starts at 3 sets, and the weight goes up every 2 weeks.');
    if (ageR === '45-60' || ageR === '60+') reasons.push('Longer warm-up and one more rest day suggested for the age range.');
    if (goal === 'Weight loss' || goal === 'Lean body') reasons.push('Two short finishers a week help with fat loss.');
    if (goal === 'Muscle gain') reasons.push('Main lifts stay in 6 to 10 reps for muscle.');
    if (goal === 'Strength') reasons.push('Main lifts stay in 3 to 6 reps with longer rests.');
    if (goal === 'Flexibility') reasons.push('Every session ends with a longer mobility block.');
    if (goal === 'Agility') reasons.push('Each session starts with short, fast footwork and jump drills.');
    if (notes.trim()) reasons.push('Your note is included: “' + notes.trim().slice(0, 80) + (notes.trim().length > 80 ? '…' : '') + '”.');
    reasons.push('Warm-up and cool-down are picked from your exercise library.');
    const dreasons = [
      'Calories are worked out from ' + (first ? first + '’s weight, ' : 'the weight, ') + 'the goal and the activity level.',
      sentence(foodPref.map((x) => x.toLowerCase())) + ' foods in ' + sentence(cuisines.map((x) => x.toLowerCase())) + ' style.',
      allergens.length ? 'Leaves out ' + sentence(allergens.map((x) => x.toLowerCase())) + '.' : 'No allergies to work around.',
      conditions.length ? 'Built around ' + sentence(conditions.map((x) => x.toLowerCase())) + '.' : 'Foods are picked from your food library.',
    ];
    return {
      name: planName.trim() || (goal || 'Custom plan') + (wk ? ', ' + daysCount + ' days' : ', ' + durDays + ' days') + (first ? ' for ' + first : ''),
      days: chosen.map((d, k) => ({ day: DAY_NAMES[d], f: (focusByDays[n] ?? focusByDays[4])[k % (focusByDays[n] ?? focusByDays[4]).length], count: per })),
      reasons: wk ? reasons : dreasons,
    };
  }, [trainDays, daysCount, mins, level, actIdx, equip, limits, conditions, goal, notes, first, wk, twice, ageR, foodPref, cuisines, allergens, durDays, focus]);

  // ---- the AI working: no made-up steps are shown, only that it is drafting ----
  const WORK_TICKS = 5;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (stage !== 'working') return;
    if (n >= WORK_TICKS) {
      const t = setTimeout(() => setStage('ready'), 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setN((x) => x + 1), 850);
    return () => clearTimeout(t);
  }, [stage, n]);

  const cur = steps[i];
  const last = i === steps.length - 1;
  const canNext = cur === 'goal' ? !!goal.trim() : cur === 'schedule' ? daysCount > 0 : true;
  const leave = () => goBack(editing && memberId ? '/member/' + memberId : '/plans');
  const next = () => {
    if (last && editing && member) {
      // the answers go to this member's copy of the plan; the exercises stay as they are
      saveMemberPlan(member.id, diet ? 'diet' : 'workout', {
        origin: 'ai',
        name: plan.name,
        answers: { goal, gender, ageR, heightCm, heightMax, weightKg, weightMax, actIdx, trainDays, mins, cycle, twice, times, weeksN, levelIdx, focus, equip, limits, injuryText, conditionText, kcal, macro, foodPref, cuisines, meals, durDays, allergens, conditions, notes },
      });
      showToast('Plan updated for ' + first);
      leave();
    } else if (last) {
      setN(0);
      setStage('working');
    } else setI(i + 1);
  };
  const back = () => {
    if (stage === 'ready') setStage('steps');
    else if (i > 0) setI(i - 1);
    else leave();
  };

  // leave the draft page and let it finish on its own: a bar over the app shows how far it has got and says when the plan is ready
  const runInBackground = () => {
    const route = wk ? '/plan/dr1' + (memberId ? '?m=' + memberId : '') : '/plan/bal18?kind=diet' + (memberId ? '&m=' + memberId : '');
    startDraftJob({ kind: wk ? 'workout' : 'diet', name: plan.name, route, progress: Math.min(0.9, n / (WORK_TICKS + 1)) });
    showToast('Drafting in the background');
    leave();
  };
  const openDraft = () => router.replace((wk ? '/plan/dr1' + (memberId ? '?m=' + memberId : '') : '/plan/bal18?kind=diet' + (memberId ? '&m=' + memberId : '')) as never);
  // the header and the progress bar sit over the page: the first content starts clear of both
  const top = Math.max(ins.top, 0) + 8 + 56 + 8;
  const stub = { id: 'new-draft', type: 'WORKOUT' as const, kind: (wk ? 'workout' : 'diet') as 'workout' | 'diet', days: daysCount || 4, dots: [] as boolean[], name: plan.name, meta: '', status: 'Not given yet', pinned: false, ai: true };
  const GOALS = diet ? DIET_GOALS : WORKOUT_GOALS;
  const rng = (a: string, b: string) => (a && b && a !== b ? a + ' to ' + b : a || b || '?');
  const profileLine = gender + ', ' + ageR + ' yrs, ' + rng(heightCm, heightMax) + ' cm, ' + rng(weightKg, weightMax) + ' kg';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="pink" rightOnly={stage === 'ready' || stage === 'working'} />

      {stage === 'steps' ? (
        <ScrollView key={cur} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 24, paddingHorizontal: 16, paddingBottom: 200, gap: 28 }}>
          <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28 }}>
            {/* 1 the goal, on its own so it is quick and feels like a real choice */}
            {cur === 'goal' ? (
              <>
                <Head tint={c.aiText} kickerIcon={<Sparkles size={15} color={c.aiText} />} kicker={wk ? 'Create your AI workout plan' : 'Create your AI diet plan'} title="Name it, set the goal" sub="You can change these any time." />
                <View style={{ gap: 10 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Plan name</Text>
                  <Field solid value={planName} onChangeText={setPlanName} placeholder={(goal || (wk ? 'Weight loss' : 'Weight loss')) + (wk ? ', ' + lenN + ' ' + lenUnit.toLowerCase() : ', ' + lenN + ' ' + lenUnit.toLowerCase())} accessibilityLabel="Plan name" maxLength={60} />
                </View>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted, marginBottom: -18 }}>Goal</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {GOALS.map((g) => {
                    const on = goal === g.k;
                    return (
                      <Pressable key={g.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={g.k} onPress={() => { setGoalTouched(true); setGoal(g.k); }} style={{ height: 48, borderRadius: 24, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                        <g.Icon size={18} color={on ? c.dark : c.muted} />
                        <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: on ? c.dark : c.ink }}>{g.k}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            {/* 3 about them: gender, age, height and weight */}
            {cur === 'about' ? (
              <>
                <Head title="Who is it for?" sub="Describe the people this plan suits. Skip what you do not know." />
                <View>
                  <Label>Gender</Label>
                  <GenderChips items={['Male', 'Female', 'Other']} value={gender} onChange={setGender} />
                </View>
                <View>
                  <Label>Age range</Label>
                  <Chips items={AGES.map((a) => a + ' yrs')} on={[ageR + ' yrs']} onPick={(v) => setAgeR(v.replace(' yrs', ''))} />
                </View>
                <View>
                  <Label tint={c.aiText} value={heightCm && heightMax ? heightCm + ' to ' + heightMax + ' cm' : undefined}>Height range</Label>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Field solid value={heightCm} onChangeText={(v) => setHeightCm(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="From 160" accessibilityLabel="Height from, in centimetres" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>cm</Text>} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Field solid value={heightMax} onChangeText={(v) => setHeightMax(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="To 180" accessibilityLabel="Height to, in centimetres" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>cm</Text>} />
                    </View>
                  </View>
                </View>
                <View>
                  <Label tint={c.aiText} value={weightKg && weightMax ? weightKg + ' to ' + weightMax + ' kg' : undefined}>Weight range</Label>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Field solid value={weightKg} onChangeText={(v) => setWeightKg(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="From 60" accessibilityLabel="Weight from, in kilograms" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>kg</Text>} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Field solid value={weightMax} onChangeText={(v) => setWeightMax(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="To 75" accessibilityLabel="Weight to, in kilograms" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>kg</Text>} />
                    </View>
                  </View>
                </View>
              </>
            ) : null}

            {/* 4 workout: the schedule (same fields, same order as Create by hand) */}
            {cur === 'schedule' ? (
              <>
                <Head title="Plan the schedule" sub="Everything has a sensible default." />
                <NumberUnit label="Repetition cycle" hint={'The workout repeats every ' + cycle + (cycle === 1 ? ' day' : ' days') + '.'} value={cycleN} onChange={setCycleN} unit={cycleUnit} onUnit={setCycleUnit} options={['Days', 'Weeks']} placeholder="7" z={40} />
                <TrainingDays value={Math.min(daysCount, tdMax)} options={Array.from(new Set([1, 2, 3, 4, 5, 6].filter((x) => x < tdMax).concat([tdMax])))} dailyAt={tdMax} onChange={setCount} valueText={daysCount >= tdMax ? 'Daily' : daysCount + (daysCount === 1 ? ' day' : ' days') + ' of ' + cycle} hint={'Out of the ' + cycle + (cycle === 1 ? ' day' : ' days') + ' of a cycle.'} />
                <WorkoutTimes twice={false} value={times} onChange={setTimes} />
                <NumberUnit label="Plan duration" hint={cycles + (cycles === 1 ? ' cycle' : ' cycles') + ' in all. Repeat and progression are set on the next page.'} value={lenN} onChange={setLenN} unit={lenUnit} onUnit={setLenUnit} options={['Weeks']} placeholder="8" z={30} />
              </>
            ) : null}

            {/* 5 workout: how hard, and what to train with */}
            {cur === 'level' ? (
              <>
                <Head title="How hard should it be?" sub="This sets how the plan starts and what it leans toward." />
                <View>
                  <Label tint={c.aiText} value={level}>Workout level</Label>
                  <StopSlider name="Workout level" stops={LEVELS} value={levelIdx} onChange={setLevelIdx} />
                </View>
                <View>
                  <Label hint="Optional. Pick any that fit.">Focus</Label>
                  <Chips items={FOCUS} on={focus} onPick={(v) => setFocus((x) => toggle(x, v))} />
                </View>
              </>
            ) : null}

            {/* 5 diet: meals, how long, and what they like to eat */}
            {cur === 'food' ? (
              <>
                <Head title="What do they like to eat?" sub="You can change these any time." />
                <View style={{ gap: 14 }}>
                  <View>
                    <Label hint={member ? 'From ' + first + '’s weight, goal and activity.' : undefined}>Calories a day</Label>
                    <Stepper label="Target" value={kcal.toLocaleString('en-IN')} unit="kcal" canMinus={kcal > 1000} canPlus={kcal < 4500} onMinus={() => { setKcalTouched(true); setKcal((x) => x - 50); }} onPlus={() => { setKcalTouched(true); setKcal((x) => x + 50); }} />
                  </View>
                </View>
                <View style={{ gap: 12 }}>
                  <View>
                    <Label>Meals a day</Label>
                    <Stepper label="Meals" value={String(meals)} canMinus={meals > 3} canPlus={meals < 6} onMinus={() => setMeals((x) => x - 1)} onPlus={() => setMeals((x) => x + 1)} />
                  </View>
                  <NumberUnit label="Plan duration" value={lenN} onChange={setLenN} unit={lenUnit} onUnit={setLenUnit} options={['Days', 'Weeks', 'Months', 'Years']} placeholder="30" z={30} />
                </View>
                <FoodPreference value={foodPref} onChange={setFoodPref} />
              </>
            ) : null}

            {/* 6 health: can be skipped */}
            {cur === 'health' ? (
              <>
                <Head title={wk ? 'Injuries and health' : 'Allergies and health'} sub="Optional. Skip what you do not know." />
                {wk ? (
                  <>
                    <View>
                      <Label>{wk ? 'Injuries and limits' : 'Allergic foods'}</Label>
                      <Chips items={wk ? LIMITS : ALLERGENS} on={wk ? limits : allergens} onPick={(v) => (wk ? setLimits((x) => toggle(x, v)) : setAllergens((x) => toggle(x, v)))} />
                      {wk ? <View style={{ marginTop: 12 }}><Field solid value={injuryText} onChangeText={(v) => setInjuryText(v.slice(0, 120))} placeholder="Other injury, for example Ankle sprain" accessibilityLabel="Other injury" maxLength={120} /></View> : null}
                    </View>
                    <View>
                      <Label>Medical conditions</Label>
                      <Chips items={CONDITIONS} on={conditions} onPick={(v) => setConditions((x) => toggle(x, v))} />
                      <View style={{ marginTop: 12 }}><Field solid value={conditionText} onChangeText={(v) => setConditionText(v.slice(0, 120))} placeholder="Other medical condition" accessibilityLabel="Other medical condition" maxLength={120} /></View>
                    </View>
                    <View>
                      <Label>Additional note</Label>
                      <NoteField value={notes} onChangeText={setNotes} placeholder={wk ? 'Optional. For example no running' : 'Optional. For example no onion or garlic'} accessibilityLabel="Additional note" maxLength={300} minHeight={96} />
                    </View>
                  </>
                ) : (
                  <DietHealth allergens={allergens} onAllergens={setAllergens} conditions={conditions} onConditions={setConditions} conditionText={conditionText} onConditionText={setConditionText} notes={notes} onNotes={setNotes} />
                )}
              </>
            ) : null}
          </Animated.View>
        </ScrollView>
      ) : null}

      {stage === 'working' ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1, paddingTop: top, paddingBottom: 80, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
          <Sparkle3D size={120} kind={wk ? 'workout' : 'diet'} />
          <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>{first ? 'Drafting ' + first + '’s plan' : 'Drafting your plan'}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted, textAlign: 'center' }}>This takes a few seconds. You can keep working while it runs.</Text>
          <DraftProgress value={Math.min(1, n / WORK_TICKS)} />
        </Animated.View>
      ) : null}

      {stage === 'ready' ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 16, paddingHorizontal: 16, paddingBottom: 220, gap: 16 }}>
            <View style={{ alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <View style={{ width: 116, height: 116, alignItems: 'center', justifyContent: 'center' }}><View style={{ transform: [{ scale: 0.6 }] }}><DoneCircle rgb="236,72,153" /></View></View>
              <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>AI plan created</Text>
              <Text style={{ marginTop: 6, fontFamily: font.geist500, fontSize: 17, lineHeight: 25, color: c.muted, textAlign: 'center' }}>{plan.name.replace(/, (\d+) days?$/, (_m, n) => ', ' + n + (n === '1' ? ' day' : ' days') + ' a week')}</Text>
            </View>

            {(() => {
              const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
              const aboutLine = [gender, ageR + ' yrs', heightCm || heightMax ? rng(heightCm, heightMax) + ' cm' : '', weightKg || weightMax ? rng(weightKg, weightMax) + ' kg' : ''].filter(Boolean).join(', ');
              const health = [...limits, ...conditions, injuryText.trim(), conditionText.trim()].filter(Boolean);
              const rows: { k: string; v: string; Icon: React.ComponentType<{ size?: number; color?: string }> }[] = wk ? [
                { k: 'Goal', v: goal, Icon: Target },
                { k: 'About', v: aboutLine, Icon: UserRound },
                { k: 'Training days', v: trainDays.map((on, d) => (on ? names[d] : '')).filter(Boolean).join(', ') + ', ' + mins + ' min' + (twice ? ', twice a day' : ''), Icon: CalendarDays },
                { k: 'Plan length', v: weeksN + ' weeks, repeats every ' + cycle + ' days', Icon: Repeat },
                { k: 'Level', v: level + (focus.length ? ', focus on ' + focus.join(', ').toLowerCase() : ''), Icon: Gauge },
                { k: 'Equipment', v: equip, Icon: Dumbbell },
                { k: 'Health notes', v: health.length ? health.join(', ') : 'None', Icon: HeartPulse },
              ] : [
                { k: 'Goal', v: goal, Icon: Target },
                { k: 'About', v: aboutLine, Icon: UserRound },
                { k: 'Calories', v: kcal.toLocaleString('en-IN') + ' kcal a day, ' + macro.toLowerCase(), Icon: Flame },
                { k: 'Plan length', v: durDays + ' days, ' + meals + ' meals a day', Icon: Repeat },
                { k: 'Food', v: [...foodPref, ...cuisines].join(', '), Icon: Utensils },
                { k: 'Avoid', v: allergens.length ? allergens.join(', ') : 'Nothing', Icon: Ban },
                { k: 'Health notes', v: health.length ? health.join(', ') : 'None', Icon: HeartPulse },
              ];
              return (
                <View style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {rows.map((r) => (
                      <View key={r.k} accessible accessibilityLabel={r.k + ', ' + r.v} style={{ flexBasis: '48%', flexGrow: 1, minHeight: 92, borderRadius: 20, backgroundColor: c.card, padding: 14, gap: 8, overflow: 'hidden' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <r.Icon size={16} color={c.muted} />
                          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.k}</Text>
                        </View>
                        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.ink }}>{r.v}</Text>
                        <CardEdge radius={20} />
                      </View>
                    ))}
                  </View>
                </View>
              );
            })()}
          </ScrollView>
        </Animated.View>
      ) : null}

      <PageHeader title={stage === 'steps' ? 'Step ' + (i + 1) + ' of ' + steps.length : stage === 'working' ? 'Drafting' : 'AI plan'} sub={first ? (editing ? 'Editing for ' : 'For ') + first : wk ? 'Workout plan' : 'Diet plan'} close onBack={leave} extra={stage === 'steps' ? 12 : 0} />

      {stage === 'steps' ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: Math.max(ins.top, 0) + 8 + 56 + 4, zIndex: 25, flexDirection: 'row', gap: 4 }}>
          {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.ai : c.track }} />)}
        </View>
      ) : null}

      <BottomAction>
        {stage === 'steps' ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {i > 0 ? <Button label="Back" kind="dark" height={56} flex onPress={back} /> : null}
            <Button label={last ? (editing ? 'Save changes' : 'Draft with AI') : 'Next'} kind="white" height={56} flex style={{ flex: i > 0 ? 1.5 : 1 }} icon={last && !editing ? <Sparkles size={18} color={c.dark} /> : undefined} disabled={!canNext} onPress={next} />
          </View>
        ) : stage === 'ready' ? (
          <View style={{ gap: 12 }}>
            <Button label="Open plan" kind="white" height={56} onPress={openDraft} />
          </View>
        ) : stage === 'working' ? (
          <Button label="Run in background" kind="dark" height={56} onPress={runInBackground} />
        ) : null}
      </BottomAction>

      {attachOpen ? <AttachPlanSheet plan={stub} visible onClose={() => setAttachOpen(false)} preselect={memberId ? [memberId] : []} onAttached={(ids) => setAttached(ids)} /> : null}
    </View>
  );
}
