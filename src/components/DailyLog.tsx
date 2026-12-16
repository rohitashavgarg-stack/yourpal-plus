import React, { useEffect, useRef, useState } from 'react';
import { healthFlag } from '@/state/healthFlag';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Cookie, Droplet, Dumbbell, Footprints, Moon, Pencil, Utensils } from 'lucide-react-native';
import { router } from 'expo-router';
import { c, font } from '@/theme/tokens';
import { Button, Card } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
import { StateCard } from '@/ui/StateCard';
import { MuscleBody, MuscleName } from '@/ui/MuscleBody';
import { DayLog, LoggedEx, LoggedMeal, dayLogFor as rawDayLog } from '@/mock/dayLogs';
import { applyEdits, saveMealEdit, saveWorkoutEdit, useDayEdits } from '@/state/dayEdits';
import { MealEditSheet, WorkoutEditor } from '@/components/DayEditors';
import { useStore } from '@/state/store';
import { PlanDateSheet } from '@/components/PlanDateSheet';

// a day as the page shows it: what the member logged, with the trainer's changes laid over it
export const dayLogFor = (m: { id: string; plan?: string | null }, back: number): DayLog => applyEdits(m.id, rawDayLog(m, back));

// Day by day, what the member logged, drawn the way the member sees it in their own app: a logged workout (a green check, the name,
// three big numbers, each exercise with its sets, how hard it felt) and the meals (each food with its calories and protein, the total).
// A week of days to pick from, then the day you pick. Nothing is editable here: the trainer only reads.

const effortWord = (n: number) => (n <= 2 ? 'Easy' : n <= 4 ? 'Moderate' : n <= 6 ? 'Hard' : n <= 8 ? 'Very hard' : 'Max');
const kg = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-IN');
const STATE_LINE: Record<string, { title: string; sub: string; warn?: boolean }> = {
  missed: { title: 'Workout not logged', sub: 'Planned, nothing logged', warn: true },
  rest: { title: 'Rest day', sub: 'Nothing planned' },
  later: { title: 'Workout planned for today', sub: 'Not started yet' },
  none: { title: 'No workout plan', sub: 'Nothing to log yet' },
};

function Chip({ label }: { label: string }) {
  return <View style={{ height: 34, borderRadius: 17, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line }}><Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.ink }}>{label}</Text></View>;
}

function Heading({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{sub}</Text> : null}
    </View>
  );
}

// The top of a logged workout: a big check in a soft circle, the name, who planned it, and the day and the time as two chips.
function WorkoutHeader({ log, first }: { log: DayLog; first: string }) {
  const w = log.workout;
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 37, letterSpacing: -0.8, color: c.ink, textAlign: 'center' }}>{w.title}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 21, color: w.state === 'part' ? c.amber : c.muted, textAlign: 'center' }}>{log.coach ? (log.coach === 'logged' ? 'Logged' : 'Edited') + ' by Coach Vikram' : w.state === 'part' ? first + ' logged part of this workout' : 'Planned by Coach Vikram'}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 6 }}>
        <Chip label={log.label + ' ' + log.day + ' ' + log.mon} />
        <Chip label={w.span} />
      </View>
    </View>
  );
}

// Volume, hard sets and kcal burned: three big numbers.
function WorkoutNumbers({ log }: { log: DayLog }) {
  const ex = log.workout.exercises;
  const vol = ex.reduce((a, e) => a + (e.type === 'Weighted' ? e.sets.reduce((b, s) => b + s.w * s.r, 0) : 0), 0);
  const sets = ex.reduce((a, e) => a + e.sets.length, 0);
  const big = vol >= 1000 ? { n: (vol / 1000).toFixed(1), u: ' t' } : { n: String(Math.round(vol)), u: ' kg' };
  const items = [{ n: big.n, u: big.u, l: 'Volume' }, { n: String(sets), u: '', l: 'Hard sets' }, { n: String(log.workout.burned), u: '', l: 'kcal' }];
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 4 }}>
      {items.map((t) => (
        <View key={t.l} accessible accessibilityLabel={t.l + ': ' + t.n + t.u} style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 32, lineHeight: 40, letterSpacing: -0.8, color: c.ink }}>{t.n}<Text style={{ fontSize: 17, color: c.muted }}>{t.u}</Text></Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{t.l}</Text>
        </View>
      ))}
    </View>
  );
}

function ExerciseRow({ e, n }: { e: LoggedEx; n: number }) {
  const none = e.sets.length === 0;
  const top = e.sets.reduce((a, s) => Math.max(a, e.type === 'Weighted' ? s.w : s.r), 0);
  const total = e.sets.reduce((a, s) => a + s.w * s.r, 0);
  const sub = none ? 'Not logged' : e.type === 'Weighted' ? e.sets.length + ' of ' + e.planned + ' sets, ' + kg(total) + ' kg total' : e.sets.length + ' of ' + e.planned + ' sets';
  const right = none ? '' : e.type === 'Weighted' ? kg(top) + ' kg' : e.type === 'Timed' ? top + ' sec' : top + ' reps';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 }}>
      <View accessibilityElementsHidden style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}>
        <Dumbbell size={24} color={c.accent} />
        <View style={{ position: 'absolute', left: 4, top: 4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, color: '#FFFFFF' }}>{n}</Text></View>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{e.name}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: none || e.sets.length < e.planned ? c.amber : c.muted }}>{sub}</Text>
      </View>
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: none ? c.amber : c.accent }}>{right}</Text>
    </View>
  );
}

// How it felt: the effort the member gave after the workout, as a word and a number.
function Effort({ n }: { n: number }) {
  return (
    <View style={{ gap: 8 }}>
      <Heading title="How hard was it?" sub="What the member said after the workout" />
      <View accessible accessibilityLabel={'Effort: ' + effortWord(n) + ', ' + n + ' out of 10'} style={{ backgroundColor: c.surface2, borderRadius: 28, padding: 22, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>Effort</Text>
          <Text style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 36, letterSpacing: -0.6, color: c.ink }}>{effortWord(n)}</Text>
        </View>
        <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}><Text style={{ fontFamily: font.geist600, color: c.ink }}>{n}</Text> / 10</Text>
      </View>
    </View>
  );
}

// Which muscle group an exercise works, from its name (the first match wins). Same rule as the member app.
const muscleOf = (name: string) => { const n = name.toLowerCase(); return /squat|leg|lunge|calf|glute|romanian|deadlift/.test(n) ? 'Legs' : /plank|crunch|core/.test(n) ? 'Core' : /bench|chest|push.?up|fly|crossover|dip/.test(n) ? 'Chest' : /row|pull|lat /.test(n) ? 'Back' : /shoulder|overhead|lateral|raise/.test(n) ? 'Shoulders' : /curl|tricep|bicep|arm/.test(n) ? 'Arms' : null; };
const WEEK_TARGET: Record<string, number> = { Chest: 12, Arms: 18, Shoulders: 14, Core: 12, Legs: 16, Back: 16 };

// The sets each muscle group got in this workout, against its weekly target: a row of blocks lit up to the number of sets.
function MuscleGroups({ ex }: { ex: LoggedEx[] }) {
  const sets: Record<string, number> = {};
  ex.forEach((e) => { const g = muscleOf(e.name); if (g && e.sets.length) sets[g] = (sets[g] ?? 0) + e.sets.length; });
  const names = Object.keys(sets);
  if (!names.length) return null;
  const lit = Object.fromEntries(names.map((g) => [g, 1])) as Partial<Record<MuscleName, number>>;
  return (
    <View style={{ gap: 14 }}>
      <Heading title="Muscle groups" sub="Hard sets per muscle against the weekly target" />
      <View accessible accessibilityLabel={'Muscles worked: ' + names.join(', ')} style={{ flexDirection: 'row', justifyContent: 'center', gap: 28, paddingVertical: 8 }}>
        <MuscleBody side="front" width={140} lit={lit} tone="good" />
        <MuscleBody side="back" width={140} lit={lit} tone="good" />
      </View>
      {names.map((g) => {
        const t = WEEK_TARGET[g] ?? sets[g];
        const n = Math.min(12, t);
        return (
          <View key={g} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{g}</Text>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}><Text style={{ color: c.good, fontFamily: font.geist600 }}>{sets[g]}</Text>{' / ' + t + ' sets'}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>{Array.from({ length: n }, (_, i) => <View key={i} style={{ flex: 1, height: 14, borderRadius: 5, backgroundColor: i < sets[g] ? c.good : c.surface3 }} />)}</View>
          </View>
        );
      })}
    </View>
  );
}

function Workout({ log, first, onLog, onSkip }: { log: DayLog; first: string; onLog?: () => void; onSkip?: () => void }) {
  const w = log.workout;
  if (w.state === 'done' || w.state === 'part') {
    return (
      <View style={{ gap: 20 }}>
        <WorkoutHeader log={log} first={first} />
        <Effort n={w.effort} />
        <WorkoutNumbers log={log} />
        <View style={{ gap: 8 }}>
          <Heading title="Exercises" sub="What was lifted in each" />
          {w.exercises.map((e, i) => <ExerciseRow key={e.name} e={e} n={i + 1} />)}
        </View>
        <MuscleGroups ex={w.exercises} />
      </View>
    );
  }
  // a day with exercises planned and nothing logged: the planned exercises, each marked as not logged, with the way to log them above
  const planned = w.exercises.length > 0 && (w.state === 'missed' || w.state === 'skipped' || (w.state === 'later' && log.back === 0));
  if (planned) {
    return (
      <View style={{ gap: 12 }}>
        <Heading title={w.state === 'skipped' ? 'Workout skipped' : 'Not logged'} sub={w.state === 'skipped' ? 'Coach Vikram marked this day as skipped' : w.state === 'later' ? 'Planned for today, nothing logged yet' : first + ' logged nothing for this day'} />
        {w.exercises.map((e, i) => <ExerciseRow key={e.name} e={e} n={i + 1} />)}
        {w.state !== 'skipped' && onSkip ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Mark as skipped" onPress={onSkip} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Mark as skipped</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  const note = {
    skipped: { Icon: Dumbbell, tone: 'muted' as const, title: 'Workout skipped', body: 'Coach Vikram marked this day as skipped.' },
    missed: { Icon: Dumbbell, tone: 'amber' as const, title: 'Workout not logged', body: 'It was planned for this day, but nothing was logged.' },
    rest: { Icon: Moon, tone: 'blue' as const, title: 'Rest day', body: 'Recovery is part of the plan. Nothing ' + (log.back < 0 ? 'is' : 'was') + ' planned for ' + first + ' on this day.' },
    later: { Icon: Dumbbell, tone: 'muted' as const, title: 'Workout planned', body: 'It has not started yet. It shows here once ' + first + ' logs it.' },
    none: { Icon: Dumbbell, tone: 'muted' as const, title: 'No workout plan', body: first + ' has no workout plan yet, so there is nothing to log.' },
  }[w.state as 'missed' | 'rest' | 'later' | 'none' | 'skipped'];
  return <StateCard bare minHeight={360} Icon={note.Icon} tone={note.tone} title={note.title} body={note.body} />;
}

// A veg, egg or non-veg mark: a small square with a dot.
function Mark({ type }: { type: 'veg' | 'egg' | 'non' }) {
  const col = type === 'veg' ? c.good : type === 'egg' ? c.amber : c.red;
  return <View accessibilityLabel={type === 'non' ? 'Non-veg' : type === 'egg' ? 'Egg' : 'Veg'} style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: col, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col }} /></View>;
}

// The day's food: calories as a ring against the target, and protein, carbs and fat against theirs.
const TARGET = { kcal: 1800, p: 90, c: 230, f: 60 };
const RING = '#FF9A4D'; // the orange of calories in the member app
function MealsSummary({ log }: { log: DayLog }) {
  const all = log.meals.flatMap((m) => m.foods);
  const sum = (k: 'protein' | 'carbs' | 'fat') => all.reduce((a, f) => a + f[k], 0);
  const R = 46, C = 2 * Math.PI * R, share = Math.min(1, log.kcal / TARGET.kcal);
  const macros = [{ l: 'Protein', v: sum('protein'), t: TARGET.p, col: c.btn }, { l: 'Carbs', v: sum('carbs'), t: TARGET.c, col: c.good }, { l: 'Fat', v: sum('fat'), t: TARGET.f, col: c.amber }];
  return (
    <View accessible accessibilityLabel={log.kcal + ' of ' + TARGET.kcal + ' kilocalories'} style={{ borderRadius: 24, backgroundColor: c.surface2, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
      <View style={{ width: 108, height: 108, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={108} height={108} viewBox="0 0 108 108" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={54} cy={54} r={R} stroke={c.surface3} strokeWidth={8} fill="none" />
          {share > 0 ? <Circle cx={54} cy={54} r={R} stroke={RING} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - share)} /> : null}
        </Svg>
        <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 28, color: c.ink }}>{log.kcal.toLocaleString('en-IN')}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 15, color: c.muted }}>of 1,800 kcal</Text>
      </View>
      <View style={{ flex: 1, gap: 10 }}>
        {macros.map((m) => (
          <View key={m.l} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink }}>{m.l}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{m.v + ' / ' + m.t + ' g'}</Text>
            </View>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: c.surface3, overflow: 'hidden' }}><View style={{ width: Math.min(100, (m.v / m.t) * 100) + '%', height: 5, backgroundColor: m.col }} /></View>
          </View>
        ))}
      </View>
    </View>
  );
}

// One meal as a card: its name and what it came to, the time it was logged, then each food as a small card with its quantity, calories and macros. Read only.
function Meal({ ml, onEdit }: { ml: LoggedMeal; onEdit?: () => void }) {
  const logged = ml.state === 'logged';
  const missed = ml.state === 'missed';
  const protein = ml.foods.reduce((a, f) => a + f.protein, 0);
  return (
    <View style={{ borderRadius: 26, backgroundColor: c.surface2, padding: 14, gap: 10, borderWidth: missed ? 1 : 0, borderStyle: 'dashed', borderColor: c.amber }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 2 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 19, lineHeight: 26, color: c.ink }}>{ml.name}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: missed ? c.amber : c.muted }}>{logged ? (ml.coach ? (ml.coach === 'logged' ? 'Logged' : 'Edited') + ' by Coach Vikram, ' : 'All eaten, ') + ml.kcal + ' kcal, P ' + protein + ' g' : missed ? 'Not logged' : 'Later today'}</Text>
        </View>
        {logged ? (
          <View style={{ height: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.chipLine }}>
            <Clock size={15} color={c.ink} />
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{ml.time}</Text>
          </View>
        ) : null}
        {onEdit ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + ml.name.toLowerCase()} onPress={onEdit} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface3 }}>
            <Pencil size={14} color={c.ink} />
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>Edit</Text>
          </Pressable>
        ) : null}
      </View>
      {logged ? ml.foods.map((f) => (
        <View key={f.name} style={{ borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
          <View style={{ padding: 14, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Mark type={f.mark} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{f.name}</Text>
              <View style={{ height: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.goodFill }}>
                <Check size={13} color={c.good} strokeWidth={2.6} />
                <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, color: c.good }}>Logged</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.qty}</Text>
              <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.kcal + ' kcal'}</Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: 14, paddingVertical: 12, backgroundColor: 'rgba(255,255,255,0.04)' }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{'P ' + f.protein + ', C ' + f.carbs + ', F ' + f.fat + ' g'}</Text>
          </View>
        </View>
      )) : null}
    </View>
  );
}

// The days of the plan so far as a strip that scrolls sideways, with "Week 3 of 8" and two arrows that move a week at a time. A day shows a green dot when its workout is
// logged, blue when it is part logged, and an amber ring when it was planned and not logged. A day still to come has no dot.
const PILL = 54, GAP = 6, MONTH = 44, MONTH_SPACE = 6; // the month pill has a little more room on both sides than the days
// a month starts where the day before is in another month (and at the first day): a narrow pill with the month written upwards
const startsMonth = (days: DayLog[], i: number) => i === 0 || days[i - 1].mon !== days[i].mon;
function WeekStrip({ kind, days, sel, onPick, title, onOpen, onPrev, onNext, canPrev, canNext }: { kind: 'workout' | 'meals'; days: DayLog[]; sel: number; onPick: (b: number) => void; title: string; onOpen?: () => void; onPrev: () => void; onNext: () => void; canPrev: boolean; canNext: boolean }) {
  const ref = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [w, setW] = useState(0);
  const idx = Math.max(0, days.findIndex((x) => x.back === sel));
  // where the day picked starts along the strip: the days before it, and the month pills before it
  const x0 = idx * (PILL + GAP) + days.slice(0, idx + 1).filter((_, i) => startsMonth(days, i)).length * (MONTH + GAP + 2 * MONTH_SPACE);
  // keep the day picked in the middle of the strip
  useEffect(() => { if (w) ref.current?.scrollTo({ x: Math.max(0, x0 - (w - PILL) / 2), animated: true }); }, [x0, w]);
  const arrow = (dir: 'prev' | 'next', on: boolean, press: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={dir === 'prev' ? 'Week before' : 'Next week'} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.4 }}>
      {dir === 'prev' ? <ChevronLeft size={20} color={c.ink} /> : <ChevronRight size={20} color={c.ink} />}
    </Pressable>
  );
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {onOpen ? (
          <Pressable accessibilityRole="button" accessibilityLabel={title + ', choose a date'} onPress={onOpen} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{title}</Text>
            <ChevronDown size={18} color={c.muted} />
          </Pressable>
        ) : <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{title}</Text>}
        <View style={{ flexDirection: 'row', gap: 8 }}>{arrow('prev', canPrev, onPrev)}{arrow('next', canNext, onNext)}</View>
      </View>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}>
        {days.map((x, i) => {
          const on = x.back === sel;
          const st = x.workout.state;
          const dot = st === 'done' ? c.good : st === 'part' ? c.accent : null;
          return (
            <React.Fragment key={x.back}>
            {startsMonth(days, i) ? (
              <View accessible accessibilityLabel={x.mon} style={{ width: MONTH, height: 72, marginHorizontal: MONTH_SPACE, borderRadius: 18, backgroundColor: c.surface3, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: (MONTH - 72) / 2, top: (72 - MONTH) / 2, width: 72, height: MONTH, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-90deg' }] }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, letterSpacing: 1.2, color: c.ink }}>{x.mon.toUpperCase()}</Text>
                </View>
              </View>
            ) : null}
            <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label + ' ' + x.day + ' ' + x.mon + ', workout ' + st + ', meals ' + x.mealsDone + ' of 4'} onPress={() => onPick(x.back)} style={{ width: PILL, height: 72, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: on ? c.white : c.surface2, borderWidth: 1, borderColor: on ? c.white : c.line }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 17, color: on ? c.dark : c.muted }}>{x.label.slice(0, 3)}</Text>
              <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: on ? c.dark : c.ink }}>{x.day}</Text>
              {x.coach ? <Pencil size={9} color={on ? c.dark : c.muted} /> : kind === 'workout' && st === 'rest' ? <Moon size={11} color={on ? c.dark : c.muted} /> : kind === 'meals' && x.cheat ? <Cookie size={11} color={on ? c.dark : c.amber} /> : <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: dot ?? 'transparent', borderWidth: st === 'missed' ? 1.5 : 0, borderColor: c.amber }} />}
            </Pressable>
            </React.Fragment>
          );
        })}
      </ScrollView>
    </View>
  );
}

// The meals of one day, as the member app shows them once they are logged. Read only.
function MealsDay({ log, first, onEdit }: { log: DayLog; first: string; onEdit: (name: string) => void }) {
  if (!log.hasPlan) return <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{first + ' has no diet plan yet, so there are no meals to log.'}</Text>;
  if (log.cheat && log.mealsDone === 0) return <StateCard bare minHeight={360} Icon={Cookie} tone="amber" title="Cheat day" body={'A break from the strict plan. ' + first + ' can eat what they like today, and the meals are only a guide.'} />;
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Utensils size={19} color={c.good} /></View>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{'Meals, ' + log.mealsDone + ' of 4 logged'}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{log.kcal ? log.kcal.toLocaleString('en-IN') + ' of 1,800 kcal' : 'Nothing logged yet'}</Text>
        </View>
      </View>
      <MealsSummary log={log} />
      <View style={{ flexDirection: 'row', gap: 14, paddingHorizontal: 4 }}>{(['veg', 'egg', 'non'] as const).map((k) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Mark type={k} /><Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{k === 'non' ? 'Non-veg' : k === 'egg' ? 'Egg' : 'Veg'}</Text></View>)}</View>
      {log.meals.map((ml) => <Meal key={ml.name} ml={ml} onEdit={log.back >= 0 && (ml.state !== 'later' || log.back === 0) ? () => onEdit(ml.name) : undefined} />)}
    </View>
  );
}

/** A full page of one kind of log (workout or meals): the day strip first, then that day's log as the member app shows it. Nothing can be edited. */
export function ActivityDayPage({ kind, m, first, week, weeks, setBar, startBack }: { startBack?: number; kind: 'workout' | 'meals'; m: { id: string; plan?: string | null }; first: string; week: number; weeks: number; setBar?: (bar: React.ReactNode) => void }) {
  useDayEdits(); // the trainer's changes re-draw the days
  const { showToast } = useStore();
  const [editing, setEditing] = useState(false);
  const [mealName, setMealName] = useState<string | null>(null);
  const wd = (new Date(2026, 10, 24).getDay() + 6) % 7; // Monday is 0, counted from the demo today
  // the workout page opens on the latest day with a workout logged; the meals page on today
  const first0 = (() => { if (kind !== 'workout') return 0; for (let b = 0; b < 21; b++) { const st = dayLogFor(m, b).workout.state; if (st === 'done' || st === 'part') return b; } return 0; })();
  const [sel, setSel] = useState(startBack ?? first0);
  // every day of the plan: from the Monday of its first week to the Sunday of its last, so the days still to come can be opened too
  const oldest = wd + 7 * Math.max(0, week - 1);
  const newest = wd - 6 - 7 * Math.max(0, weeks - week);
  const days = Array.from({ length: oldest - newest + 1 }, (_, i) => dayLogFor(m, oldest - i));
  const cur = days.find((x) => x.back === sel) ?? dayLogFor(m, sel);
  const wk = sel > wd ? Math.ceil((sel - wd) / 7) : sel >= wd - 6 ? 0 : -Math.ceil((wd - 6 - sel) / 7); // how many weeks back the day picked is (below 0 for weeks to come)
  const step = (d: number) => setSel((v) => Math.max(newest, Math.min(oldest, v + d)));
  const pick = (b: number) => { setEditing(false); setSel(b); };
  const dayText = cur.label + ' ' + cur.day + ' ' + cur.mon;
  const [dateOpen, setDateOpen] = useState(false);
  // the dates of the week the picked day is in (Monday to Sunday), and the picker that jumps to any day of the plan
  const mon0 = new Date(cur.date.getFullYear(), cur.date.getMonth(), cur.date.getDate() - ((cur.date.getDay() + 6) % 7));
  const sun0 = new Date(mon0.getFullYear(), mon0.getMonth(), mon0.getDate() + 6);
  const fmtD = (d: Date) => d.getDate() + ' ' + d.toLocaleString('en', { month: 'short' });
  const rangeText = fmtD(mon0) + ' to ' + fmtD(sun0);
  const meal = cur.meals.find((x) => x.name === mealName) ?? null;
  // Edit (a logged workout) or Log workout (one not logged yet) is one button pinned to the bottom of the page
  const st = cur.workout.state;
  const barKind = kind !== 'workout' || editing || !cur.hasPlan || !cur.workout.exercises.length || cur.back < 0 ? null : st === 'done' || st === 'part' ? 'edit' : st === 'missed' || st === 'skipped' || (st === 'later' && cur.back === 0) ? 'log' : null;
  useEffect(() => {
    if (!setBar || editing) return;
    setBar(barKind ? <Button label={barKind === 'edit' ? 'Edit ' + cur.workout.title.toLowerCase() : 'Log ' + cur.workout.title.toLowerCase()} kind="white" height={54} icon={<Pencil size={17} color={c.dark} />} onPress={() => setEditing(true)} /> : null);
  }, [barKind, editing, cur.workout.title]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => setBar?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ gap: 24 }}>
      <WeekStrip kind={kind} days={days} sel={cur.back} onPick={pick} title={rangeText} onOpen={() => setDateOpen(true)} onPrev={() => step(7)} onNext={() => step(-7)} canPrev={sel + 7 <= oldest} canNext={sel - 7 >= newest} />
      <PlanDateSheet visible={dateOpen} onClose={() => setDateOpen(false)} start={days[0].date} days={days.length} selected={Math.max(0, days.findIndex((x) => x.back === cur.back))} onPick={(n) => pick(days[n].back)} />
      {kind === 'workout' && editing ? (
        <WorkoutEditor key={cur.back} setBar={setBar} log={cur} first={first} onCancel={() => setEditing(false)} onSave={(exercises, minutes) => { const how = cur.workout.state === 'done' || cur.workout.state === 'part' ? 'edited' : 'logged'; saveWorkoutEdit(m.id, cur.back, { exercises, minutes, how }); setEditing(false); showToast((how === 'edited' ? cur.workout.title + ' changed for ' : cur.workout.title + ' logged for ') + first + '. ' + first + ' is told'); }} />
      ) : null}
      {kind === 'workout' && !editing ? (cur.hasPlan ? <Workout log={cur} first={first} onLog={() => setEditing(true)} onSkip={() => { saveWorkoutEdit(m.id, cur.back, { exercises: cur.workout.exercises, minutes: 0, skipped: true, how: 'logged' }); showToast(dayText + ' marked as skipped'); }} /> : <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{first + ' has no workout plan yet, so there is no workout to log.'}</Text>) : kind === 'meals' ? <MealsDay log={cur} first={first} onEdit={setMealName} /> : null}
      {kind === 'meals' ? <MealEditSheet visible={!!mealName} onClose={() => setMealName(null)} meal={meal} who={first} onSave={(foods, time) => { const how = meal?.state === 'logged' ? 'edited' : 'logged'; saveMealEdit(m.id, cur.back, mealName!, { foods, time, how }); showToast((meal?.name ?? 'Meal') + (how === 'edited' ? ' changed for ' : ' logged for ') + first + '. ' + first + ' is told'); setMealName(null); }} /> : null}
    </View>
  );
}

// A small row of the last seven days under a summary card: one mark each.
function Week({ logs, mark }: { logs: DayLog[]; mark: (l: DayLog) => { on: boolean; warn?: boolean } }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {logs.map((l) => { const k = mark(l); return (
        <View key={l.back} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
          <View style={{ width: '100%', height: 6, borderRadius: 3, backgroundColor: k.on ? c.good : k.warn ? c.amberFill : c.surface3 }} />
          <Text style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 16, color: c.muted }}>{l.label.slice(0, 1)}</Text>
        </View>
      ); })}
    </View>
  );
}

/** The Activity tab: a card for the workout and a card for the food, with the last seven days; each opens its page. */
export function ActivityCards({ m, first, onOpen, week, goal }: { m: { id: string; plan?: string | null }; first: string; onOpen: (kind: 'workout' | 'meals') => void; week?: { done: number; planned: number }; goal?: string }) {
  useDayEdits();
  const logs = Array.from({ length: 7 }, (_, i) => dayLogFor(m, 6 - i));
  const today = logs[6];
  const w = today.workout;
  const lastDone = [...logs].reverse().find((l) => l.workout.state === 'done' || l.workout.state === 'part');
  const wLine = !today.hasPlan ? 'No workout plan' : w.state === 'done' ? w.title + ' logged today' : w.state === 'part' ? w.title + ' partly logged today' : w.state === 'later' ? w.title + ' planned today' : w.state === 'rest' ? 'Rest day today' : 'Not logged today';
  const wSub = lastDone && lastDone.back !== 0 ? 'Last logged ' + lastDone.label + ' ' + lastDone.day + ', ' + lastDone.workout.title + ', ' + lastDone.workout.minutes + ' min' : lastDone ? w.minutes + ' min, ' + w.burned + ' kcal burned' : 'Nothing logged this week';
  const done = logs.filter((l) => l.workout.state === 'done' || l.workout.state === 'part').length;
  const planned = logs.filter((l) => ['done', 'part', 'missed'].includes(l.workout.state)).length;
  const days = logs.filter((l) => l.mealsDone >= 3).length;
  const card = (kind: 'workout' | 'meals', Icon: typeof Dumbbell, title: string, line: string, sub: string, foot: string, mark: (l: DayLog) => { on: boolean; warn?: boolean }) => (
    <Pressable key={kind} accessibilityRole="button" accessibilityLabel={title + ', ' + line + ', open'} onPress={() => onOpen(kind)} style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 14, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: kind === 'meals' ? c.goodFill : c.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon size={21} color={kind === 'meals' ? c.good : c.accent} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{title}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{line}</Text>
        </View>
        <ChevronRight size={20} color={c.muted} />
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{sub}</Text>
      <Week logs={logs} mark={mark} />
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{foot}</Text>
      <CardEdge radius={24} />
    </Pressable>
  );
  if (!m.plan) return <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{'No plan yet. Only water, steps and weight show.'}</Text>;
  return (
    <View style={{ gap: 12 }}>
      {card('workout', Dumbbell, 'Workout', wLine, wSub, (week ? week.done : done) + ' of ' + (week ? week.planned : planned) + ' workouts logged this week', (l) => ({ on: l.workout.state === 'done' || l.workout.state === 'part', warn: l.workout.state === 'missed' }))}
      {card('meals', Utensils, 'Meals', today.mealsDone + ' of 4 meals today', today.kcal.toLocaleString('en-IN') + ' of 1,800 kcal so far', 'Three or more meals logged on ' + days + ' of 7 days', (l) => ({ on: l.mealsDone >= 3, warn: l.mealsDone < 2 && l.back !== 0 }))}
      {/Gain|Build|Strength/i.test(goal ?? '') ? null : <DaySummaryWater log={today} mid={m.id} />}
    </View>
  );
}

function DaySummaryWater({ log, mid }: { log: DayLog; mid: string }) {
  const tiles = [
    { Icon: Droplet, l: 'Water today', v: log.water + ' of 3 L', f: Number(log.water) / 3, k: 'water' },
    { Icon: Footprints, l: 'Steps today', v: log.steps.toLocaleString('en-IN') + ' of 8,000', f: log.steps / 8000, k: 'steps' },
  ].filter((t) => healthFlag.show || t.k !== 'steps');
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {tiles.map((t) => (
        <Pressable key={t.l} accessibilityRole="button" accessibilityLabel={t.l + ', ' + t.v + ', open trend'} onPress={() => router.push(('/trend/' + t.k + '?m=' + mid) as never)} style={{ flex: 1, borderRadius: 20, backgroundColor: c.card, padding: 14, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><t.Icon size={14} color={c.muted} /><Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{t.l}</Text></View>
          <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.v}</Text>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.track }}><View style={{ width: Math.min(100, Math.round(t.f * 100)) + '%', height: 6, borderRadius: 3, backgroundColor: t.f >= 1 ? c.good : c.btn }} /></View>
        </Pressable>
      ))}
    </View>
  );
}
