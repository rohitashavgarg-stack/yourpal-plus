import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Armchair, Bike, Check, ClipboardCheck, Dumbbell, Flame, Footprints, Frown, Laugh, Meh, Pencil, Smile, Trophy, Wind } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { genderOf } from '@/mock/activity';
import { Button, Card } from '@/ui/primitives';
import { NoteField } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { goBack } from '@/ui/nav';
import { GenderChips } from '@/components/GenderChips';
import { StopSlider } from '@/components/StopSlider';
import { Clock, Head, Label, Num, Pills, clock } from '@/components/AssessUI';
import { BodyFigure, FatFigure, Ruler, SleepDial, WaterGlass } from '@/components/AssessVisuals';

// One assessment for everyone, in short steps with a picture or a control that suits each: rulers to drag for height and weight, a body to tap for the
// measurements, body outlines for body fat, a ring for sleep, a glass for water, faces for flexibility. A member who has been assessed before gets
// a reassessment of three steps: what changed, the details to revisit, and the next date. The reassessment opens straight on its first step.

type Mode = 'new' | 're';

const ACTIVITY = ['Sedentary', 'Lightly active', 'Somewhat athletic', 'Very active', 'Extremely active'];
const ACT_ICON = [Armchair, Footprints, Bike, Dumbbell, Flame];
const FACTOR = [1.2, 1.375, 1.55, 1.725, 1.9];
const WATER = [
  { k: 'Less than 1 l', f: 0.25 },
  { k: '1-2 l', f: 0.5 },
  { k: '3-4 l', f: 0.75 },
  { k: 'More than 4 l', f: 1 },
];
const HABITS = ['Have a sweet tooth', 'Smokes', 'Consume alcohol', 'Too much soda', 'Like junk food', 'Midnight snacks', 'Follow healthy diet'];
const FOODPREF = ['Vegetarian', 'Eggetarian', 'Non-veg', 'Vegan', 'Pescatarian'];
const DISLIKES = ['Tomato', 'Mushroom', 'Lady finger', 'Brinjal', 'Bitter gourd', 'Onion', 'Paneer', 'Fish', 'Curd', 'Spinach'];
const CONDITIONS = ['Diabetes', 'Hypertension', 'Thyroid', 'PCOS', 'Cholesterol'];
const INJURIES = ['Knee', 'Lower back', 'Shoulder', 'Neck', 'Ankle', 'Wrist'];
const LEVELS = [
  { k: 'Beginner', d: 'New to fitness training', bars: 1 },
  { k: 'Intermediate', d: 'Works out regularly', bars: 2 },
  { k: 'Advanced', d: 'Seasoned athlete looking for new challenges', bars: 3 },
];
const FLEX = [
  { k: 'Poor', Icon: Frown },
  { k: 'Moderate', Icon: Meh },
  { k: 'Good', Icon: Smile },
  { k: 'Very good', Icon: Laugh },
  { k: 'Excellent', Icon: Trophy },
];
const FAT_M = ['3-5', '6-9', '10-12', '13-17', '17-22', '23-27', '28-32', '33-37'];
const FAT_F = ['5-8', '9-12', '13-15', '16-20', '21-24', '25-28', '29-32', '33-37'];
const MEASURES = ['Chest', 'Waist', 'Hip', 'Arms', 'Thighs'];
const WORKOUT_FREQ = ['1-2 days', '3-4 days', '4-5 days', 'More than 5 days'];

type Step =
  | 'details' | 'body' | 'measure' | 'bodyfat' | 'sleep' | 'activity' | 'water' | 'level' | 'food' | 'habits' | 'conditions'
  | 'strength' | 'flex' | 'breath' | 'vitals' | 'note' | 'update' | 'revisit' | 'rnote';

const NEW_STEPS: Step[] = ['details', 'body', 'measure', 'bodyfat', 'sleep', 'activity', 'water', 'level', 'food', 'habits', 'conditions', 'strength', 'flex', 'breath', 'vitals', 'note'];
const RE_STEPS: Step[] = ['update', 'revisit', 'rnote'];

export default function Assess() {
  const { m: mid, mode: modeParam } = useLocalSearchParams<{ m: string; mode?: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const first = m.name.split(' ')[0];
  const ins = useSafeAreaInsets();
  const { showToast } = useStore();

  const [mode, setMode] = useState<Mode>(modeParam === 're' ? 're' : 'new');
  const [done, setDone] = useState(false);
  const [i, setI] = useState(0);

  // the answers
  const [gender, setGender] = useState<string>(genderOf(m));
  const [cm, setCm] = useState(m.heightCm);
  const [unitW, setUnitW] = useState('kg');
  const [kg, setKg] = useState(Math.round(m.weightKg));
  const [fat, setFat] = useState(25);
  const [meas, setMeas] = useState<Record<string, number>>({ Chest: 94, Waist: 84, Hip: 96, Arms: 32, Thighs: 54 });
  const [picked, setPicked] = useState('Chest');
  const [bed, setBed] = useState(22 * 60 + 50);
  const [wake, setWake] = useState(7 * 60 + 50);
  const [act, setAct] = useState(2);
  const [noWorkout, setNoWorkout] = useState(false);
  const [water, setWater] = useState(1);
  const [habits, setHabits] = useState<string[]>([]);
  const [food, setFood] = useState<string[]>(['Vegetarian']);
  const [meals, setMeals] = useState(4);
  const [conds, setConds] = useState<string[]>([]);
  const [dislikes, setDislikes] = useState<string[]>([]);
  const [level, setLevel] = useState(1);
  const [test, setTest] = useState('Bench press');
  const [bench, setBench] = useState(40);
  const [leg, setLeg] = useState(100);
  const [flex, setFlex] = useState(2);
  const [breath, setBreath] = useState(45);
  const [injuries, setInjuries] = useState<string[]>([]);
  const [sys, setSys] = useState(120);
  const [dia, setDia] = useState(80);
  const [pulse, setPulse] = useState(77);
  const [sugar, setSugar] = useState(95);
  const [note, setNote] = useState('');
  const [nextDays, setNextDays] = useState(45);
  const [freq, setFreq] = useState<string[]>(['3-4 days']);
  const [edit, setEdit] = useState<null | string>(null);
  const [targetKg, setTargetKg] = useState(Math.round(m.weightKg - 6));
  const [targetDays, setTargetDays] = useState(30);

  const steps = mode === 're' ? RE_STEPS : NEW_STEPS;
  const cur = steps[i];
  const last = i === steps.length - 1;
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const none = (arr: string[]) => arr.length === 0;

  // the numbers the summary shows
  const bmi = kg / Math.pow(cm / 100, 2);
  const bmr = Math.round(10 * kg + 6.25 * cm - 5 * m.age + (gender === 'Female' ? -161 : 5));
  const tdee = Math.round(bmr * (noWorkout ? 1.2 : FACTOR[act]));
  const band = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
  const advice = bmi < 18.5 ? 'A calorie surplus is recommended to gain weight.' : bmi < 25 ? 'Weight is in the healthy range. Keep calories near the daily need.' : 'A calorie deficit is recommended to lose weight.';
  const ftIn = (() => { const t = Math.round(cm / 2.54); return Math.floor(t / 12) + '’ ' + (t % 12) + '”'; })();

  const leave = () => goBack('/member/' + m.id);
  const back = () => (i > 0 ? setI(i - 1) : leave());
  const next = () => {
    if (!last) return setI(i + 1);
    if (mode === 're') {
      showToast('Reassessment saved for ' + first);
      return leave();
    }
    setDone(true);
  };
  const top = Math.max(ins.top, 0) + 8 + 56 + 8;
  const pad = { paddingTop: top + 28, paddingHorizontal: 16, paddingBottom: 200, gap: 22 } as const;

  // ---- the result
  if (done) {
    const rows: [string, string][] = [
      ['Body weight', kg + ' kg'],
      ['Height', ftIn],
      ['Body fat', fat + ' %'],
      ['Activity level', noWorkout ? 'Does not work out' : ACTIVITY[act]],
      ['Sleep', Math.floor(((wake - bed + 1440) % 1440) / 60) + ' hours'],
    ];
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <Glow k="plans" />
        <Animated.View entering={FadeIn.duration(250)} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false}>
            <View style={{ gap: 10 }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardCheck size={28} color={c.good} />
              </View>
              <Head title="Assessment complete" sub={first + ', ' + m.age + ' years, ' + gender + '. Saved today.'} />
            </View>
            <Card pad={16}>
              <View style={{ gap: 4 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Body mass index</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                  <Text style={{ fontFamily: font.geist400, fontSize: 38, lineHeight: 46, letterSpacing: -1.2, color: c.ink }}>{bmi.toFixed(1)}</Text>
                  <View style={{ height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: band === 'Normal' ? c.goodFill : 'rgba(242,153,74,0.16)' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 12.5, color: band === 'Normal' ? c.good : c.amber }}>{band}</Text>
                  </View>
                </View>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.muted }}>{advice}</Text>
              </View>
            </Card>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[{ t: 'Basal metabolic rate', v: bmr, d: 'Calories the body needs at rest in a day.' }, { t: 'Daily energy need', v: tdee, d: 'Calories burned in a day, with activity.' }].map((x) => (
                <View key={x.t} style={{ flex: 1, borderRadius: 24, backgroundColor: c.card, padding: 14, gap: 4, overflow: 'hidden' }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 12.5, color: c.muted }}>{x.t}</Text>
                  <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 28, color: c.ink }}>{x.v.toLocaleString('en-IN')}<Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}> kcal</Text></Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{x.d}</Text>
                  <CardEdge radius={24} />
                </View>
              ))}
            </View>
            <Card pad={0}>
              {rows.map(([k, v], n) => (
                <View key={k} style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: n ? 1 : 0, borderTopColor: c.line }}>
                  <Text style={{ fontFamily: font.geist400, fontSize: 14.5, color: c.muted }}>{k}</Text>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{v}</Text>
                </View>
              ))}
              <CardEdge radius={24} />
            </Card>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, textAlign: 'center' }}>{'The next assessment is in ' + nextDays + ' days.'}</Text>
          </ScrollView>
        </Animated.View>
        <PageHeader title="Assessment complete" sub={m.name} close onBack={leave} />
        <BottomAction>
          <View style={{ gap: 10 }}>
            <Button label="Generate workout plan with AI" kind="white" height={56} onPress={() => router.replace(('/draft?m=' + m.id + '&kind=workout') as never)} />
            <Button label="Generate diet plan with AI" kind="dark" height={52} onPress={() => router.replace(('/draft?m=' + m.id + '&kind=diet') as never)} />
          </View>
        </BottomAction>
      </View>
    );
  }

  const weightRuler = (
    <View style={{ gap: 10 }}>
      <Segmented items={['kg', 'lb']} value={unitW} onChange={setUnitW} />
      <Ruler value={unitW === 'kg' ? kg : Math.round(kg * 2.20462)} unit={unitW} min={unitW === 'kg' ? 25 : 55} max={unitW === 'kg' ? 200 : 440} onChange={(v) => setKg(unitW === 'kg' ? v : Math.round(v / 2.20462))} />
    </View>
  );

  // ---- the steps
  const renderStep = () => {
    switch (cur) {
      case 'details':
        return (
          <>
            <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 19, color: c.white }}>{m.name.split(' ').map((x) => x[0]).join('')}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{m.name}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, color: c.muted }}>{m.age + ' years old, ' + m.goal}</Text>
              </View>
              <CardEdge radius={24} />
            </View>
            <View>
              <Label hint="Please select the gender of your client.">Gender</Label>
              <GenderChips items={['Male', 'Female', 'Other']} value={gender} onChange={setGender} />
            </View>
          </>
        );
      case 'body':
        return (
          <>
            <Head title="Height and weight" sub="Drag the ruler to set them." />
            <View style={{ gap: 10 }}>
              <Label value={ftIn}>Height</Label>
              <Ruler value={cm} unit="cm" min={100} max={220} onChange={setCm} />
            </View>
            <View style={{ gap: 10 }}>
              <Label>Weight</Label>
              {weightRuler}
            </View>
          </>
        );
      case 'measure':
        return (
          <>
            <Head title="Body measurements" sub="Tap a point on the body, then drag the ruler." />
            <BodyFigure picked={picked} values={meas} onPick={setPicked} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {MEASURES.map((k) => {
                const on = k === picked;
                return (
                  <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setPicked(k)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                    <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: on ? c.dark : c.ink }}>{k + ' ' + meas[k]}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Ruler value={meas[picked]} unit="cm" min={15} max={160} onChange={(v) => setMeas((x) => ({ ...x, [picked]: v }))} />
          </>
        );
      case 'bodyfat': {
        const ranges = gender === 'Female' ? FAT_F : FAT_M;
        const mid = (r: string) => { const [a, b] = r.split('-').map((x) => parseInt(x, 10)); return Math.round((a + b) / 2); };
        return (
          <>
            <Head title="Body fat %" sub="Pick the body that looks closest, or drag the ruler for an exact number." />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {ranges.map((r) => {
                const on = Math.abs(fat - mid(r)) <= 1;
                return (
                  <Pressable key={r} accessibilityRole="button" accessibilityLabel={r + ' percent'} accessibilityState={{ selected: on }} onPress={() => setFat(mid(r))} style={{ width: '23%', flexGrow: 1, borderRadius: 18, paddingVertical: 10, alignItems: 'center', gap: 4, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                    <FatFigure fat={mid(r)} on={on} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 12.5, color: on ? c.dark : c.ink }}>{r + ' %'}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Ruler value={fat} unit="%" min={3} max={60} onChange={setFat} />
            <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted, textAlign: 'center' }}>The pictures are a guide. Real bodies vary.</Text>
          </>
        );
      }
      case 'sleep':
        return (
          <>
            <Head title="Sleep cycle" sub="When do they go to bed, and when do they wake up?" />
            <SleepDial bed={bed} wake={wake} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Clock label="Bedtime" value={bed} onChange={setBed} />
              <Clock label="Wake up" value={wake} onChange={setWake} />
            </View>
          </>
        );
      case 'activity': {
        const Icon = ACT_ICON[noWorkout ? 0 : act];
        return (
          <>
            <Head title="Activity level" sub="How active are they in a normal week?" />
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 8 }}>
              <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(76,130,247,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={44} color={c.accent} />
              </View>
              <Text style={{ fontFamily: font.geist600, fontSize: 22, color: c.ink }}>{noWorkout ? 'Does not work out' : ACTIVITY[act]}</Text>
            </View>
            <View style={{ opacity: noWorkout ? 0.35 : 1 }}>
              <StopSlider name="Activity level" stops={ACTIVITY.map((x) => x.split(' ')[0])} value={act} onChange={(v) => { setAct(v); setNoWorkout(false); }} />
            </View>
            <Pills items={['I don’t workout']} value={noWorkout ? ['I don’t workout'] : []} onPick={() => setNoWorkout((v) => !v)} />
          </>
        );
      }
      case 'water':
        return (
          <>
            <Head title="Water intake" sub="How much water do they drink in a day?" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
              <WaterGlass level={WATER[water].f} />
              <View style={{ flex: 1, gap: 10 }}>
                {WATER.map((w, k) => {
                  const on = k === water;
                  return (
                    <Pressable key={w.k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setWater(k)} style={{ height: 52, borderRadius: 18, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 15, color: on ? c.dark : c.ink }}>{w.k}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </>
        );
      case 'level':
        return (
          <>
            <Head title="Training level" sub="How experienced are they?" />
            <View style={{ gap: 10 }}>
              {LEVELS.map((l, k) => {
                const on = level === k;
                return (
                  <Pressable key={l.k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setLevel(k)} style={{ borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 36 }}>
                      {[1, 2, 3].map((b) => <View key={b} style={{ width: 8, height: 8 + b * 8, borderRadius: 3, backgroundColor: b <= l.bars ? (on ? '#0B0B4A' : c.accent) : on ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.14)' }} />)}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 16, color: on ? c.dark : c.ink }}>{l.k}</Text>
                      <Text style={{ fontFamily: font.geist400, fontSize: 13.5, color: on ? 'rgba(0,0,0,0.6)' : c.muted }}>{l.d}</Text>
                    </View>
                    {on ? <Check size={20} color="#0B0B4A" /> : null}
                  </Pressable>
                );
              })}
            </View>
          </>
        );
      case 'food':
        return (
          <>
            <Head title="Food preference" sub="What do they eat, and how many meals a day?" />
            <Pills items={FOODPREF} value={food} onPick={(v) => setFood((x) => (x.length === 1 && x[0] === v ? x : toggle(x, v)))} />
            <View>
              <Label value={meals + ' meals'}>Meals in a day</Label>
              <StopSlider name="Meals in a day" stops={['2', '3', '4', '5', '6', '7']} value={meals - 2} onChange={(v) => setMeals(v + 2)} />
            </View>
          </>
        );
      case 'habits':
        return (
          <>
            <Head title="Habits and dislikes" sub="This helps us shape the plans." />
            <View>
              <Label>Lifestyle habits</Label>
              <Pills items={HABITS} value={habits} onPick={(v) => setHabits((x) => toggle(x, v))} />
            </View>
            <View>
              <Label>Disliked foods</Label>
              <Pills items={['I like everything', ...DISLIKES]} value={none(dislikes) ? ['I like everything'] : dislikes} onPick={(v) => (v === 'I like everything' ? setDislikes([]) : setDislikes((x) => toggle(x, v)))} />
            </View>
          </>
        );
      case 'conditions':
        return (
          <>
            <Head title="Injuries and conditions" sub="The plans work around these." />
            <View>
              <Label>Injuries</Label>
              <Pills items={['Don’t have any', ...INJURIES]} value={none(injuries) ? ['Don’t have any'] : injuries} onPick={(v) => (v === 'Don’t have any' ? setInjuries([]) : setInjuries((x) => toggle(x, v)))} />
            </View>
            <View>
              <Label>Medical conditions</Label>
              <Pills items={['Don’t have any', ...CONDITIONS]} value={none(conds) ? ['Don’t have any'] : conds} onPick={(v) => (v === 'Don’t have any' ? setConds([]) : setConds((x) => toggle(x, v)))} />
            </View>
          </>
        );
      case 'strength':
        return (
          <>
            <Head title="Strength test" sub="The most they can lift for 5 reps." />
            <Segmented items={['Bench press', 'Leg press']} value={test} onChange={setTest} />
            <Ruler value={test === 'Bench press' ? bench : leg} unit="kg" min={0} max={test === 'Bench press' ? 200 : 400} step={2.5} decimals={1} onChange={test === 'Bench press' ? setBench : setLeg} />
            <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted, textAlign: 'center' }}>{test === 'Bench press' ? 'Upper body strength' : 'Lower body strength'}</Text>
          </>
        );
      case 'flex':
        return (
          <>
            <Head title="Flexibility test" sub="Sit and reach: how far could they reach forward?" />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              {FLEX.map((f, k) => {
                const on = k === flex;
                return (
                  <Pressable key={f.k} accessibilityRole="button" accessibilityLabel={f.k} accessibilityState={{ selected: on }} onPress={() => setFlex(k)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                      <f.Icon size={28} color={on ? '#0B0B4A' : c.muted} />
                    </View>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 11.5, color: on ? c.ink : c.muted }}>{f.k}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        );
      case 'breath':
        return (
          <>
            <Head title="Breath-hold test" sub="How long could they hold their breath?" />
            <View style={{ alignItems: 'center', paddingVertical: 4 }}>
              <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(76,130,247,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                <Wind size={38} color={c.accent} />
              </View>
            </View>
            <Ruler value={breath} unit="seconds" min={0} max={240} step={1} onChange={setBreath} />
          </>
        );
      case 'vitals':
        return (
          <>
            <Head title="Health readings" sub="Enter them if you have them. You can skip this." />
            <View style={{ gap: 10 }}>
              <Num label="Systolic" value={sys} unit="mm/hg" min={60} max={250} onChange={setSys} />
              <Num label="Diastolic" value={dia} unit="mm/hg" min={40} max={150} onChange={setDia} />
              <Num label="Pulse rate" value={pulse} unit="bpm" min={30} max={200} onChange={setPulse} />
              <Num label="Blood sugar" value={sugar} unit="mg/dl" min={40} max={500} onChange={setSugar} />
            </View>
          </>
        );
      case 'note':
      case 'rnote':
        return (
          <>
            <Head title="Almost done" sub="Add a note, and pick when to assess next." />
            <View>
              <Label>Note</Label>
              <NoteField value={note} onChangeText={setNote} placeholder="Optional, for better understanding" accessibilityLabel="Note" maxLength={300} minHeight={110} />
            </View>
            <View style={{ gap: 8 }}>
              <Label hint="When would you like to take the next assessment?">Next assessment</Label>
              <Ruler value={nextDays} unit="days" min={7} max={180} step={1} onChange={setNextDays} />
              <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted, textAlign: 'center' }}>{'Scheduled for ' + new Date(Date.now() + nextDays * 86400000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
            </View>
          </>
        );
      case 'update':
        return (
          <>
            <Head title="What has changed?" sub={'Provide the updated details for ' + first + '.'} />
            <View style={{ gap: 10 }}>
              <Label hint={'Previously ' + Math.round(m.weightKg) + ' kg'}>Weight</Label>
              {weightRuler}
            </View>
            <View style={{ gap: 10 }}>
              <Label hint="Previously 20 %">Body fat</Label>
              <Ruler value={fat} unit="%" min={3} max={60} onChange={setFat} />
            </View>
            <View style={{ gap: 10 }}>
              <Label hint="Previously 1-2 l">Water intake per day</Label>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <WaterGlass level={WATER[water].f} />
                <View style={{ flex: 1 }}>
                  <Pills items={WATER.map((w) => w.k)} value={[WATER[water].k]} onPick={(v) => setWater(WATER.findIndex((w) => w.k === v))} />
                </View>
              </View>
            </View>
            <View>
              <Label value={ACTIVITY[act]} hint="Previously lightly active">Activity level</Label>
              <StopSlider name="Activity level" stops={ACTIVITY.map((x) => x.split(' ')[0])} value={act} onChange={setAct} />
            </View>
            <View>
              <Label hint="Previously 2-3 days a week">Workout frequency per week</Label>
              <Pills items={WORKOUT_FREQ} value={freq} onPick={(v) => setFreq([v])} />
            </View>
            <View>
              <Label hint="Previously Intermediate">Training level</Label>
              <Pills items={LEVELS.map((l) => l.k)} value={[LEVELS[level].k]} onPick={(v) => setLevel(LEVELS.findIndex((l) => l.k === v))} />
            </View>
            <Card pad={16}>
              <View style={{ gap: 10 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>Full reassessment</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>Do the full assessment instead of adding a few details.</Text>
                <Button label="Start full assessment" kind="dark" height={44} onPress={() => { setMode('new'); setI(0); }} />
              </View>
            </Card>
          </>
        );
      case 'revisit': {
        const groups: { t: string; rows: [string, string, string][] }[] = [
          { t: 'Body', rows: [['Height', cm + ' cm', 'height'], ['Chest', meas.Chest + ' cm', 'Chest'], ['Waist', meas.Waist + ' cm', 'Waist'], ['Hip', meas.Hip + ' cm', 'Hip']] },
          { t: 'Goal', rows: [['Goal', m.goal, 'goal'], ['Target weight', targetKg + ' kg', 'tw'], ['Target days', targetDays + ' days', 'td']] },
          { t: 'Food and lifestyle', rows: [['Diet preference', food.join(', '), 'food'], ['Meals per day', meals + ' meals', 'meals'], ['Disliked food', dislikes.length ? dislikes.join(', ') : 'I like everything', 'dislikes'], ['Habits', habits.length ? habits.join(', ') : 'None picked', 'habits'], ['Sleep', clock(bed) + ' - ' + clock(wake), 'sleep']] },
          { t: 'Injuries and conditions', rows: [['Injuries', injuries.length ? injuries.join(', ') : 'None', 'injuries'], ['Medical condition', conds.length ? conds.join(', ') : 'None', 'conds']] },
        ];
        return (
          <>
            <Head title="Details to revisit" sub="If anything has changed, update it here." />
            {groups.map((g) => (
              <View key={g.t} style={{ gap: 8 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.6, color: c.muted, paddingHorizontal: 4 }}>{g.t.toUpperCase()}</Text>
                <Card pad={0}>
                  {g.rows.map(([k, v, f], n) => (
                    <Pressable key={f} accessibilityRole="button" accessibilityLabel={'Edit ' + k} disabled={f === 'goal'} onPress={() => setEdit(f)} style={{ minHeight: 60, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: n ? 1 : 0, borderTopColor: c.line }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{k}</Text>
                        <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{v}</Text>
                        {f === 'goal' ? <Text style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}>To change the goal, do the full assessment.</Text> : null}
                      </View>
                      {f === 'goal' ? null : <Pencil size={16} color={c.muted} />}
                    </Pressable>
                  ))}
                  <CardEdge radius={24} />
                </Card>
              </View>
            ))}
          </>
        );
      }
      default:
        return null;
    }
  };

  // what a row's pencil opens
  const editBody = () => {
    if (edit && MEASURES.includes(edit)) return <Ruler value={meas[edit]} unit="cm" min={15} max={160} onChange={(v) => setMeas((x) => ({ ...x, [edit]: v }))} />;
    switch (edit) {
      case 'height': return <Ruler value={cm} unit="cm" min={100} max={220} onChange={setCm} />;
      case 'tw': return <Ruler value={targetKg} unit="kg" min={30} max={200} onChange={setTargetKg} />;
      case 'td': return <Ruler value={targetDays} unit="days" min={7} max={365} onChange={setTargetDays} />;
      case 'food': return <Pills items={FOODPREF} value={food} onPick={(v) => setFood((x) => (x.length === 1 && x[0] === v ? x : toggle(x, v)))} />;
      case 'meals': return <StopSlider name="Meals in a day" stops={['2', '3', '4', '5', '6', '7']} value={meals - 2} onChange={(v) => setMeals(v + 2)} />;
      case 'dislikes': return <Pills items={DISLIKES} value={dislikes} onPick={(v) => setDislikes((x) => toggle(x, v))} />;
      case 'habits': return <Pills items={HABITS} value={habits} onPick={(v) => setHabits((x) => toggle(x, v))} />;
      case 'sleep': return <View style={{ gap: 14 }}><SleepDial bed={bed} wake={wake} /><View style={{ flexDirection: 'row', gap: 12 }}><Clock label="Bedtime" value={bed} onChange={setBed} /><Clock label="Wake up" value={wake} onChange={setWake} /></View></View>;
      case 'injuries': return <Pills items={INJURIES} value={injuries} onPick={(v) => setInjuries((x) => toggle(x, v))} />;
      case 'conds': return <Pills items={CONDITIONS} value={conds} onPick={(v) => setConds((x) => toggle(x, v))} />;
      default: return null;
    }
  };

  const label = last ? (mode === 're' ? 'Submit' : 'Finish') : 'Continue';
  const skippable = cur === 'vitals';
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView key={cur} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={pad}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 22 }}>{renderStep()}</Animated.View>
      </ScrollView>
      <PageHeader title={'Step ' + (i + 1) + ' of ' + steps.length} sub={(mode === 're' ? 'Reassessment, ' : '') + m.name} close onBack={back} extra={12} right={skippable ? <Pressable accessibilityRole="button" accessibilityLabel="Skip" onPress={next} style={{ height: 44, minWidth: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.accent }}>Skip</Text></Pressable> : undefined} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: Math.max(ins.top, 0) + 8 + 56 + 4, zIndex: 25, flexDirection: 'row', gap: 3 }}>
        {steps.map((_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.accent : c.track }} />)}
      </View>
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {i > 0 ? <Button label="Back" kind="dark" height={56} flex onPress={back} /> : null}
          <Button label={label} kind="white" height={56} flex style={{ flex: i > 0 ? 1.5 : 1 }} onPress={next} />
        </View>
      </BottomAction>
      <Sheet visible={edit !== null} onClose={() => setEdit(null)}>
        <SheetTitle title="Update" onClose={() => setEdit(null)} />
        <View style={{ paddingHorizontal: 16, gap: 14, paddingBottom: 12 }}>
          {editBody()}
          <Button label="Save" kind="white" height={52} onPress={() => { setEdit(null); showToast('Updated'); }} />
        </View>
      </Sheet>
    </View>
  );
}
