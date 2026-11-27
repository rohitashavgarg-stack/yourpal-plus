import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronDown, ChevronUp, Dumbbell, Flame, HeartPulse, Minus, PersonStanding, Plus, Sparkles, Stethoscope, Target, TrendingUp, Trophy, Utensils, Zap } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberPlanKey, useRepo, useStore } from '@/state/store';
import { plans as libraryPlans, threads } from '@/mock/data';
import { genderOf } from '@/mock/activity';
import { Avatar, Button, Card } from '@/ui/primitives';
import { Field, NoteField } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { Sparkle3D } from '@/ui/Sparkle3D';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';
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
const ACTIVITY = ['Sedentary', 'Lightly active', 'Moderate', 'Very active', 'Highly active'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const FOCUS = ['HIIT', 'Strength and conditioning', 'Flexibility', 'Agility', 'Upper body'];
const EQUIPMENT = ['Full gym', 'Dumbbells only', 'Bodyweight'];
const LIMITS = ['Knee', 'Lower back', 'Shoulder'];
const FOODPREF = ['Veg', 'Eggetarian', 'Non-veg', 'Vegan'];
const CUISINES = ['Indian', 'Italian', 'Asian', 'Middle Eastern', 'Mexican', 'Western', 'American'];
const ALLERGENS = ['Peanuts', 'Soya', 'Dairy', 'Gluten', 'Eggs', 'Shellfish'];
const CONDITIONS = ['Diabetes', 'Hypertension', 'Thyroid', 'PCOS', 'Cholesterol'];
const MACROS: Record<string, { p: number; cb: number; f: number }> = { Balanced: { p: 28, cb: 44, f: 28 }, 'High protein': { p: 35, cb: 35, f: 30 }, 'Low carb': { p: 30, cb: 25, f: 45 } };
const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PATTERN: Record<number, number[]> = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
// the goals a member picks in the member app (workout), and the diet goals of the diet plan
const WORKOUT_GOALS = [
  { k: 'Weight loss', Icon: Flame },
  { k: 'Muscle gain', Icon: Dumbbell },
  { k: 'Lean body', Icon: Target },
  { k: 'Strength', Icon: Trophy },
  { k: 'Flexibility', Icon: PersonStanding },
  { k: 'Agility', Icon: Zap },
  { k: 'General fitness', Icon: HeartPulse },
];
const DIET_GOALS = [
  { k: 'Weight loss', Icon: Flame },
  { k: 'Muscle gain', Icon: Dumbbell },
  { k: 'Weight gain', Icon: TrendingUp },
  { k: 'Disease management', Icon: Stethoscope },
  { k: 'General fitness', Icon: HeartPulse },
];
const goalOf = (g: string, diet: boolean) =>
  diet
    ? /gain.*kg|weight gain/i.test(g) && !/muscle/i.test(g) ? 'Weight gain' : /muscle|build/i.test(g) ? 'Muscle gain' : /lose|weight loss|fat/i.test(g) ? 'Weight loss' : /disease|diabet|condition/i.test(g) ? 'Disease management' : 'General fitness'
    : /lose|weight loss|fat/i.test(g) ? 'Weight loss' : /muscle|gain|build muscle/i.test(g) ? 'Muscle gain' : /lean|tone/i.test(g) ? 'Lean body' : /strength|strong/i.test(g) ? 'Strength' : /flex/i.test(g) ? 'Flexibility' : /agil/i.test(g) ? 'Agility' : 'General fitness';
const ageRange = (a: number) => (a <= 25 ? '18-25' : a <= 30 ? '25-30' : a <= 45 ? '30-45' : a <= 60 ? '45-60' : '60+');
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const sentence = (list: string[]) => list.join(', ').replace(/, ([^,]*)$/, ' and $1');

// ---------- small controls ----------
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

function Head({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {kicker ? <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.accent }}>{kicker}</Text> : null}
      <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{sub}</Text> : null}
    </View>
  );
}

// a chip in a single scrolling row (more than one can be on)
function Chips({ items, on, onPick }: { items: string[]; on: string[]; onPick: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      {items.map((x) => {
        const sel = on.includes(x);
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => onPick(x)} style={{ height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// minus, the number, plus
function Stepper({ label, value, unit, onMinus, onPlus, canMinus = true, canPlus = true, hint }: { label: string; value: string; unit?: string; onMinus: () => void; onPlus: () => void; canMinus?: boolean; canPlus?: boolean; hint?: string }) {
  const Btn = ({ I, on, press, name }: { I: typeof Plus; on: boolean; press: () => void; name: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' ' + label} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} hitSlop={4} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.35 }}>
      <I size={20} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ minHeight: 68, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, paddingLeft: 16, paddingRight: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text>
        {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{hint}</Text> : null}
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

// a track with a stop for each level: tap a stop. The picked level is named next to the title.
function StopSlider({ stops, value, onChange, name }: { stops: string[]; value: number; onChange: (i: number) => void; name: string }) {
  return (
    <View>
      <View style={{ height: 40, justifyContent: 'center' }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: c.track, marginHorizontal: 12 }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: c.btn, width: `${(value / (stops.length - 1)) * 100}%` }} />
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
          {stops.map((s, i) => (
            <Pressable key={s} accessibilityRole="button" accessibilityLabel={name + ', ' + s} accessibilityState={{ selected: i === value }} onPress={() => onChange(i)} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }} style={{ width: 24, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: i === value ? 24 : 12, height: i === value ? 24 : 12, borderRadius: 12, backgroundColor: i <= value ? c.btn : c.surface2, borderWidth: i === value ? 5 : 0, borderColor: 'rgba(76,130,247,0.35)' }} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{stops[0]}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{stops[stops.length - 1]}</Text>
      </View>
    </View>
  );
}

export default function Draft() {
  const { m: memberParam, kind: kindParam, edit: editParam, plan: planParam } = useLocalSearchParams<{ m?: string; kind?: string; edit?: string; plan?: string }>();
  const { members } = useRepo();
  const { memberPlans, saveMemberPlan, showToast } = useStore();
  // Edit plan from a member's page: the same steps, filled in with what this plan was made with. Saving changes that member's copy only.
  const editing = editParam === '1' && !!memberParam;
  const ins = useSafeAreaInsets();
  const diet = kindParam === 'diet';
  const wk = !diet;
  // six short screens, one idea each, so no screen is a long form
  const steps = (wk ? ['goal', 'about', 'schedule', 'level', 'health'] : ['goal', 'about', 'calories', 'food', 'health']) as readonly ('goal' | 'who' | 'about' | 'schedule' | 'level' | 'calories' | 'food' | 'health')[];
  const [stage, setStage] = useState<'steps' | 'working' | 'ready'>('steps');
  const [i, setI] = useState(0);
  const [memberId, setMemberId] = useState<string | null>((memberParam as string) ?? null);
  const member = useMemo(() => members.find((x) => x.id === memberId) ?? null, [members, memberId]);
  const first = member ? member.name.split(' ')[0] : null;

  // the answers
  const [goal, setGoal] = useState('');
  const [goalTouched, setGoalTouched] = useState(false);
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
  const [twice, setTwice] = useState(false);
  const [weeksN, setWeeksN] = useState(8);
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
  const [durDays, setDurDays] = useState(30);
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
      setActIdx(saved.actIdx); setTrainDays(saved.trainDays); setMins(saved.mins); setTwice(saved.twice); setWeeksN(saved.weeksN);
      setLevelIdx(saved.levelIdx); setFocus(saved.focus); setEquip(saved.equip); setLimits(saved.limits); setKcal(saved.kcal);
      setKcalTouched(true); setMacro(saved.macro); setFoodPref(saved.foodPref); setCuisines(saved.cuisines); setMeals(saved.meals);
      setDurDays(saved.durDays); setAllergens(saved.allergens); setConditions(saved.conditions); setNotes(saved.notes);
      return;
    }
    const lp = libraryPlans.find((p) => p.id === planParam);
    if (lp) {
      setGoal(goalOf(lp.goal ?? member.goal, diet));
      if (!diet) {
        const li = LEVELS.indexOf(lp.level ?? '');
        if (li >= 0) setLevelIdx(li);
        setTrainDays(DAYS.map((_, d) => (PATTERN[lp.days] ?? PATTERN[4]).includes(d)));
        setWeeksN(member.weeks);
      } else setDurDays(member.weeks * 7);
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
      name: (goal || 'Custom plan') + (wk ? ', ' + daysCount + ' days' : ', ' + durDays + ' days') + (first ? ' for ' + first : ''),
      days: chosen.map((d, k) => ({ day: DAY_NAMES[d], f: (focusByDays[n] ?? focusByDays[4])[k % (focusByDays[n] ?? focusByDays[4]).length], count: per })),
      reasons: wk ? reasons : dreasons,
    };
  }, [trainDays, daysCount, mins, level, actIdx, equip, limits, conditions, goal, notes, first, wk, twice, ageR, foodPref, cuisines, allergens, durDays, focus]);

  // ---- the AI working: visible steps ----
  const work = useMemo(
    () => [
      first ? 'Reading ' + first + '’s goal and profile' : 'Reading your answers',
      ...(wk ? ['Choosing exercises from your library', 'Setting sets, reps and rest', 'Balancing the week', 'Adding warm-up and cool-down'] : ['Setting calories and macros', 'Picking foods from your food library', 'Leaving out allergies']),
    ],
    [first, wk],
  );
  const [n, setN] = useState(0);
  useEffect(() => {
    if (stage !== 'working') return;
    if (n >= work.length) {
      const t = setTimeout(() => setStage('ready'), 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setN((x) => x + 1), 850);
    return () => clearTimeout(t);
  }, [stage, n, work.length]);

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
        answers: { goal, gender, ageR, heightCm, heightMax, weightKg, weightMax, actIdx, trainDays, mins, twice, weeksN, levelIdx, focus, equip, limits, kcal, macro, foodPref, cuisines, meals, durDays, allergens, conditions, notes },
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

  const openDraft = () => router.replace((wk ? '/plan/dr1' + (memberId ? '?m=' + memberId : '') : '/plan/bal18?kind=diet' + (memberId ? '&m=' + memberId : '')) as never);
  // the header and the progress bar sit over the page: the first content starts clear of both
  const top = Math.max(ins.top, 0) + 8 + 56 + 8;
  const stub = { id: 'new-draft', type: 'WORKOUT' as const, kind: (wk ? 'workout' : 'diet') as 'workout' | 'diet', days: daysCount || 4, dots: [] as boolean[], name: plan.name, meta: '', status: 'Not given yet', pinned: false, ai: true };
  const GOALS = diet ? DIET_GOALS : WORKOUT_GOALS;
  const rng = (a: string, b: string) => (a && b && a !== b ? a + ' to ' + b : a || b || '?');
  const profileLine = gender + ', ' + ageR + ' yrs, ' + rng(heightCm, heightMax) + ' cm, ' + rng(weightKg, weightMax) + ' kg';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />

      {stage === 'steps' ? (
        <ScrollView key={cur} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 24, paddingHorizontal: 16, paddingBottom: 200, gap: 28 }}>
          <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28 }}>
            {/* 1 the goal, on its own so it is quick and feels like a real choice */}
            {cur === 'goal' ? (
              <>
                <Head kicker={wk ? 'Draft a workout plan' : 'Draft a diet plan'} title="What is the goal?" sub="Pick the one that matters most. The AI builds everything else around it." />
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {GOALS.map((g) => {
                    const on = goal === g.k;
                    return (
                      <Pressable key={g.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={g.k} onPress={() => { setGoalTouched(true); setGoal(g.k); }} style={{ height: 48, borderRadius: 24, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                        <g.Icon size={18} color={on ? c.dark : c.accent} />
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
                <Head title={first ? 'About ' + first : 'A little about them'} sub={member ? 'Filled in from ' + first + '’s profile. Change anything that is off.' : 'Used to size the plan. Skip what you do not know.'} />
                <View>
                  <Label>Gender</Label>
                  <Segmented items={['Male', 'Female', 'Other']} value={gender} onChange={setGender} />
                </View>
                <View>
                  <Label>Age range</Label>
                  <Chips items={AGES.map((a) => a + ' yrs')} on={[ageR + ' yrs']} onPick={(v) => setAgeR(v.replace(' yrs', ''))} />
                </View>
                <View>
                  <Label value={heightCm && heightMax ? heightCm + ' to ' + heightMax + ' cm' : undefined}>Height range</Label>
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
                  <Label value={weightKg && weightMax ? weightKg + ' to ' + weightMax + ' kg' : undefined}>Weight range</Label>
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

            {/* 4 workout: the week and how long it runs */}
            {cur === 'schedule' ? (
              <>
                <Head title="Plan the week" sub={first ? 'Suggested for ' + first + '. Change what you like.' : 'Everything has a sensible default.'} />
                <View>
                  <Label value={daysCount + (daysCount === 1 ? ' day' : ' days') + ' a week'}>Training days</Label>
                  <Segmented items={['2', '3', '4', '5', '6']} value={PATTERN[daysCount] ? String(daysCount) : '4'} onChange={(v) => setCount(parseInt(v, 10))} />
                </View>
                <View>
                  <Label>Sessions</Label>
                  <Segmented items={['Once a day', 'Twice a day']} value={twice ? 'Twice a day' : 'Once a day'} onChange={(v) => setTwice(v === 'Twice a day')} />
                </View>
                <View style={{ gap: 12 }}>
                  <Stepper label="Session length" value={String(mins)} unit="min" canMinus={mins > 30} canPlus={mins < 90} onMinus={() => setMins((x) => x - 15)} onPlus={() => setMins((x) => x + 15)} />
                  <Stepper label="Plan length" value={String(weeksN)} unit="weeks" canMinus={weeksN > 2} canPlus={weeksN < 24} onMinus={() => setWeeksN((x) => x - 2)} onPlus={() => setWeeksN((x) => x + 2)} />
                </View>
              </>
            ) : null}

            {/* 5 workout: how hard, and what to train with */}
            {cur === 'level' ? (
              <>
                <Head title="How hard should it be?" sub="This sets the sets, the weights and how fast they go up." />
                <View>
                  <Label value={level} hint="How hard the plan should start.">Workout level</Label>
                  <StopSlider name="Workout level" stops={LEVELS} value={levelIdx} onChange={setLevelIdx} />
                </View>
                <View>
                  <Label value={activity}>Activity level</Label>
                  <StopSlider name="Activity level" stops={ACTIVITY} value={actIdx} onChange={setActIdx} />
                </View>
                <View>
                  <Label hint="Optional. Pick any that fit.">Focus</Label>
                  <Chips items={FOCUS} on={focus} onPick={(v) => setFocus((x) => toggle(x, v))} />
                </View>
                <View>
                  <Label>Equipment</Label>
                  <Segmented items={EQUIPMENT} value={equip} onChange={setEquip} />
                </View>
              </>
            ) : null}

            {/* 4 diet: how much to eat */}
            {cur === 'calories' ? (
              <>
                <Head title="Set the calories" sub={first ? 'Worked out for ' + first + '. Change what you like.' : 'Everything has a sensible default.'} />
                <View>
                  <Label value={activity}>Activity level</Label>
                  <StopSlider name="Activity level" stops={ACTIVITY} value={actIdx} onChange={setActIdx} />
                </View>
                <View style={{ gap: 14 }}>
                  <View>
                    <Label hint={member ? 'From ' + first + '’s weight, goal and activity.' : undefined}>Calories a day</Label>
                    <Stepper label="Target" value={kcal.toLocaleString('en-IN')} unit="kcal" canMinus={kcal > 1000} canPlus={kcal < 4500} onMinus={() => { setKcalTouched(true); setKcal((x) => x - 50); }} onPlus={() => { setKcalTouched(true); setKcal((x) => x + 50); }} />
                  </View>
                  <Segmented items={Object.keys(MACROS)} value={macro} onChange={setMacro} />
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <View style={{ flex: split.p, height: 8, borderRadius: 4, backgroundColor: c.good }} />
                    <View style={{ flex: split.cb, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
                    <View style={{ flex: split.f, height: 8, borderRadius: 4, backgroundColor: '#FFB072' }} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    {[{ l: 'Protein', g: grams.p, col: c.good }, { l: 'Carbs', g: grams.cb, col: c.accent }, { l: 'Fat', g: grams.f, col: '#FFB072' }].map((x) => (
                      <View key={x.l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.col }} />
                        <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: c.ink }}>{x.l + ' ' + x.g + ' g'}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </>
            ) : null}

            {/* 5 diet: meals, how long, and what they like to eat */}
            {cur === 'food' ? (
              <>
                <Head title="What do they like to eat?" sub="The AI picks foods from your food library that match." />
                <View style={{ gap: 12 }}>
                  <Stepper label="Meals a day" value={String(meals)} canMinus={meals > 3} canPlus={meals < 6} onMinus={() => setMeals((x) => x - 1)} onPlus={() => setMeals((x) => x + 1)} />
                  <Stepper label="Duration" value={String(durDays)} unit="days" canMinus={durDays > 7} canPlus={durDays < 90} onMinus={() => setDurDays((x) => x - 7)} onPlus={() => setDurDays((x) => x + 7)} />
                </View>
                <View>
                  <Label>Food preference</Label>
                  <Chips items={FOODPREF} on={foodPref} onPick={(v) => setFoodPref((x) => (x.length === 1 && x[0] === v ? x : toggle(x, v)))} />
                </View>
                <View>
                  <Label>Cuisine</Label>
                  <Chips items={CUISINES} on={cuisines} onPick={(v) => setCuisines((x) => (x.length === 1 && x[0] === v ? x : toggle(x, v)))} />
                </View>
              </>
            ) : null}

            {/* 6 health: can be skipped */}
            {cur === 'health' ? (
              <>
                <Head title={wk ? 'Injuries and health' : 'Allergies and health'} sub={wk && limits.length && member ? first + ' mentioned their ' + sentence(limits.map((l) => l.toLowerCase())) + ' in chat. The AI works around it. You can skip this.' : 'The AI works around these. You can skip this.'} />
                <View>
                  <Label>{wk ? 'Injuries and limits' : 'Allergic foods'}</Label>
                  <Chips items={wk ? LIMITS : ALLERGENS} on={wk ? limits : allergens} onPick={(v) => (wk ? setLimits((x) => toggle(x, v)) : setAllergens((x) => toggle(x, v)))} />
                </View>
                <View>
                  <Label>Medical conditions</Label>
                  <Chips items={CONDITIONS} on={conditions} onPick={(v) => setConditions((x) => toggle(x, v))} />
                </View>
                <View>
                  <Label>Additional note</Label>
                  <NoteField value={notes} onChangeText={setNotes} placeholder={wk ? 'Optional. For example no running' : 'Optional. For example no onion or garlic'} accessibilityLabel="Additional note" maxLength={300} minHeight={96} />
                </View>
              </>
            ) : null}
          </Animated.View>
        </ScrollView>
      ) : null}

      {stage === 'working' ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1, paddingTop: top + 24, paddingHorizontal: 16, alignItems: 'center', gap: 16 }}>
          <Sparkle3D size={88} />
          <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>{first ? 'Drafting ' + first + '’s plan' : 'Drafting your plan'}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>This takes a few seconds.</Text>
          <View style={{ alignSelf: 'stretch', gap: 6, flexDirection: 'row' }}>
            {work.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k < n ? c.accent : c.track }} />)}
          </View>
          <View style={{ alignSelf: 'stretch', gap: 14, marginTop: 8 }}>
            {work.map((s, k) => {
              const state = k < n ? 'done' : k === n ? 'now' : 'wait';
              return (
                <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: state === 'done' ? 0 : 2, borderColor: state === 'wait' ? c.line : c.accent, backgroundColor: state === 'done' ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {state === 'done' ? <Check size={14} color={c.dark} strokeWidth={3} /> : state === 'now' ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} /> : null}
                  </View>
                  <Text style={{ fontFamily: font.geist500, fontSize: 15.5, lineHeight: 22, color: state === 'wait' ? c.muted : c.ink }}>{s}</Text>
                </View>
              );
            })}
          </View>
        </Animated.View>
      ) : null}

      {stage === 'ready' ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 16, paddingHorizontal: 16, paddingBottom: 220, gap: 16 }}>
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
                  <Check size={15} color={c.good} />
                </View>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: c.good }}>{attached.length ? 'Draft ready, attached to ' + attached.length + (attached.length === 1 ? ' member' : ' members') : 'Draft ready'}</Text>
              </View>
              <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{plan.name}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>Attach it now, or open it to edit first. A member sees nothing until it is attached.</Text>
            </View>

            {wk ? (
              <Card pad={0}>
                <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Dumbbell size={18} color={c.accent} />
                  <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Workout plan</Text>
                  <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{weeksN + ' weeks, ' + mins + ' min' + (twice ? ', twice a day' : '')}</Text>
                </View>
                {plan.days.map((d, k) => (
                  <View key={k} style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                    <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 12.5, color: c.ink }}>{d.day.slice(0, 3)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{d.f}</Text>
                      {twice ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Then cardio and mobility, 3 exercises</Text> : null}
                    </View>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{d.count + ' exercises'}</Text>
                  </View>
                ))}
                <CardEdge radius={24} />
              </Card>
            ) : (
              <Card pad={16}>
                <View style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Utensils size={18} color={c.good} />
                    <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Diet plan</Text>
                    <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{durDays + ' days, ' + meals + ' meals'}</Text>
                  </View>
                  <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 31, letterSpacing: -0.5, color: c.ink }}>{kcal.toLocaleString('en-IN') + ' kcal a day'}</Text>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    <View style={{ flex: split.p, height: 8, borderRadius: 4, backgroundColor: c.good }} />
                    <View style={{ flex: split.cb, height: 8, borderRadius: 4, backgroundColor: c.accent }} />
                    <View style={{ flex: split.f, height: 8, borderRadius: 4, backgroundColor: '#FFB072' }} />
                  </View>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.muted }}>{'Protein ' + grams.p + ' g, carbs ' + grams.cb + ' g, fat ' + grams.f + ' g.'}</Text>
                </View>
                <CardEdge radius={24} />
              </Card>
            )}

            <Card pad={16}>
              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Sparkles size={18} color={c.accent} />
                  <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Why it chose this</Text>
                </View>
                {plan.reasons.map((r, k) => (
                  <View key={k} style={{ flexDirection: 'row', gap: 10 }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.accent, marginTop: 8 }} />
                    <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 14.5, lineHeight: 22, color: c.ink }}>{r}</Text>
                  </View>
                ))}
              </View>
              <CardEdge radius={24} />
            </Card>
          </ScrollView>
        </Animated.View>
      ) : null}

      <PageHeader title={stage === 'steps' ? 'Step ' + (i + 1) + ' of ' + steps.length : stage === 'working' ? 'Drafting' : 'Your draft'} sub={first ? (editing ? 'Editing for ' : 'For ') + first : wk ? 'Workout plan' : 'Diet plan'} close onBack={leave} extra={stage === 'steps' ? 12 : 0} right={stage === 'steps' && cur === 'health' ? <Pressable accessibilityRole="button" accessibilityLabel="Skip" onPress={next} style={{ height: 44, minWidth: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.accent }}>Skip</Text></Pressable> : undefined} />

      {stage === 'steps' ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: Math.max(ins.top, 0) + 8 + 56 + 4, zIndex: 25, flexDirection: 'row', gap: 4 }}>
          {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.accent : c.track }} />)}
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
            <Button label={attached.length ? 'Open and edit' : 'Attach to members'} kind="white" height={56} onPress={() => (attached.length ? openDraft() : setAttachOpen(true))} />
            {attached.length ? null : <Button label="Open and edit first" kind="dark" height={52} onPress={openDraft} />}
          </View>
        ) : null}
      </BottomAction>

      {attachOpen ? <AttachPlanSheet plan={stub} visible onClose={() => setAttachOpen(false)} preselect={memberId ? [memberId] : []} onAttached={(ids) => setAttached(ids)} /> : null}
    </View>
  );
}
