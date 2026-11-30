import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check, Droplet, Dumbbell, Footprints, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Card } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
import { MuscleBody, MuscleName } from '@/ui/MuscleBody';
import { DayLog, LoggedEx, LoggedMeal, dayLogFor } from '@/mock/dayLogs';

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
      {w.state === 'done' ? (
        <View accessible accessibilityLabel="Completed" style={{ width: 88, height: 88, borderRadius: 44, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.good, alignItems: 'center', justifyContent: 'center' }}><Check size={28} strokeWidth={3} color={c.bg} /></View>
        </View>
      ) : null}
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 37, letterSpacing: -0.8, color: c.ink, textAlign: 'center' }}>{w.title}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 21, color: w.state === 'part' ? c.amber : c.muted, textAlign: 'center' }}>{w.state === 'part' ? first + ' logged part of this workout' : 'Planned by you'}</Text>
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
  const right = none ? 'Skipped' : e.type === 'Weighted' ? kg(top) + ' kg' : e.type === 'Timed' ? top + ' sec' : top + ' reps';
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
      <View accessible accessibilityLabel={'Effort: ' + effortWord(n) + ', ' + n + ' out of 10'} style={{ backgroundColor: c.surface2, borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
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

function Workout({ log, first }: { log: DayLog; first: string }) {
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
  const line = STATE_LINE[w.state];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Dumbbell size={19} color={line.warn ? c.amber : c.muted} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{line.title}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: line.warn ? c.amber : c.muted }}>{line.sub}</Text>
      </View>
    </View>
  );
}

// A veg, egg or non-veg mark: a small square with a dot.
function Mark({ type }: { type: 'veg' | 'egg' | 'non' }) {
  const col = type === 'veg' ? c.good : type === 'egg' ? c.amber : c.red;
  return <View accessibilityLabel={type === 'non' ? 'Non-veg' : type === 'egg' ? 'Egg' : 'Veg'} style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: col, alignItems: 'center', justifyContent: 'center' }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col }} /></View>;
}

// The day's food: calories as a ring against the target, and protein, carbs and fat against theirs.
const TARGET = { kcal: 1800, p: 90, c: 230, f: 60 };
function MealsSummary({ log }: { log: DayLog }) {
  const all = log.meals.flatMap((m) => m.foods);
  const sum = (k: 'protein' | 'carbs' | 'fat') => all.reduce((a, f) => a + f[k], 0);
  const R = 38, C = 2 * Math.PI * R, share = Math.min(1, log.kcal / TARGET.kcal);
  const macros = [{ l: 'Protein', v: sum('protein'), t: TARGET.p }, { l: 'Carbs', v: sum('carbs'), t: TARGET.c }, { l: 'Fat', v: sum('fat'), t: TARGET.f }];
  return (
    <View accessible accessibilityLabel={log.kcal + ' of ' + TARGET.kcal + ' kilocalories'} style={{ borderRadius: 24, backgroundColor: c.surface2, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
      <View style={{ width: 92, height: 92, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={92} height={92} viewBox="0 0 92 92" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={46} cy={46} r={R} stroke={c.surface3} strokeWidth={7} fill="none" />
          <Circle cx={46} cy={46} r={R} stroke={c.good} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - share)} />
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
            <View style={{ height: 5, borderRadius: 3, backgroundColor: c.surface3, overflow: 'hidden' }}><View style={{ width: Math.min(100, (m.v / m.t) * 100) + '%', height: 5, backgroundColor: c.accent }} /></View>
          </View>
        ))}
      </View>
    </View>
  );
}

// One meal as a card: its name and what it came to, when it was logged, then each food with its quantity, calories and macros.
function Meal({ ml }: { ml: LoggedMeal }) {
  const logged = ml.state === 'logged';
  const missed = ml.state === 'missed';
  const protein = ml.foods.reduce((a, f) => a + f.protein, 0);
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.surface2, padding: 16, gap: 6, borderWidth: missed ? 1 : 0, borderStyle: 'dashed', borderColor: c.amber }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{ml.name}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: missed ? c.amber : c.muted }}>{logged ? ml.foods.length + (ml.foods.length === 1 ? ' item, ' : ' items, ') + ml.kcal + ' kcal, ' + protein + ' g protein' : missed ? 'Not logged' : 'Later today'}</Text>
        </View>
        {logged ? <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Logged ' + ml.time}</Text> : null}
      </View>
      {logged ? ml.foods.map((f, i) => (
        <View key={f.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, borderTopWidth: 1, borderTopColor: c.line, marginTop: i === 0 ? 6 : 0 }}>
          <Mark type={f.mark} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.name}</Text>
            <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{f.qty + ', P ' + f.protein + ', C ' + f.carbs + ', F ' + f.fat + ' g'}</Text>
          </View>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.kcal + ' kcal'}</Text>
        </View>
      )) : null}
    </View>
  );
}

// The day at a glance, as the Figma Activity screen has it: food against the target, the workout, water and steps. Amber only when it needs a look.
function DaySummary({ log }: { log: DayLog }) {
  const w = log.workout;
  const diff = log.kcal - TARGET.kcal;
  const logged = log.mealsDone > 0;
  const diet = !logged ? { v: 'Nothing yet', sub: log.back === 0 ? 'Meals are still to come' : 'No meals logged', warn: log.back !== 0 } : diff > TARGET.kcal * 0.1 ? { v: log.kcal.toLocaleString('en-IN') + ' kcal', sub: 'Over the target by ' + diff + ' kcal', warn: true } : log.back === 0 || Math.abs(diff) <= TARGET.kcal * 0.1 ? { v: log.kcal.toLocaleString('en-IN') + ' kcal', sub: log.back === 0 ? 'So far today' : 'On target', warn: false } : { v: log.kcal.toLocaleString('en-IN') + ' kcal', sub: 'Under the target by ' + -diff + ' kcal', warn: true };
  const wk = w.minutes ? { v: w.minutes + ' of 60 min', sub: w.burned + ' kcal burned', warn: w.state === 'part' } : w.state === 'missed' ? { v: 'Not logged', sub: 'Planned, nothing logged', warn: true } : { v: w.state === 'rest' ? 'Rest day' : w.state === 'later' ? 'Planned' : 'No plan', sub: w.state === 'later' ? 'Not started yet' : 'Nothing planned', warn: false };
  const tiles = [{ Icon: Utensils, l: 'Food', ...diet }, { Icon: Dumbbell, l: 'Workout', ...wk }, { Icon: Droplet, l: 'Water', v: log.water + ' of 3 L', sub: Number(log.water) >= 3 ? 'Target reached' : 'Of the daily target', warn: false }, { Icon: Footprints, l: 'Steps', v: log.steps.toLocaleString('en-IN'), sub: 'Of 8,000', warn: false }];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {tiles.map((t) => (
        <View key={t.l} accessible accessibilityLabel={t.l + ', ' + t.v + ', ' + t.sub} style={{ width: '48%', flexGrow: 1, borderRadius: 18, backgroundColor: c.surface2, padding: 12, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><t.Icon size={14} color={t.warn ? c.amber : c.muted} /><Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{t.l}</Text></View>
          <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.v}</Text>
          <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: t.warn ? c.amber : c.muted }}>{t.sub}</Text>
        </View>
      ))}
    </View>
  );
}

function DayDetail({ log, first }: { log: DayLog; first: string }) {
  return (
    <View style={{ padding: 16, gap: 24 }}>
      {log.hasPlan ? (
        <>
          <DaySummary log={log} />
          <Workout log={log} first={first} />
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Utensils size={19} color={log.mealsDone >= 3 ? c.good : c.muted} /></View>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{'Meals, ' + log.mealsDone + ' of 4 logged'}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{log.kcal ? log.kcal.toLocaleString('en-IN') + ' of 1,800 kcal' : 'Nothing logged yet'}</Text>
              </View>
            </View>
            <MealsSummary log={log} />
            <View style={{ flexDirection: 'row', gap: 14, paddingHorizontal: 4 }}>{(['veg', 'egg', 'non'] as const).map((k) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Mark type={k} /><Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{k === 'non' ? 'Non-veg' : k === 'egg' ? 'Egg' : 'Veg'}</Text></View>)}</View>
            {log.meals.map((ml) => <Meal key={ml.name} ml={ml} />)}
          </View>
        </>
      ) : <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first + ' has no plan yet, so only water, steps and weight are tracked.'}</Text>}
      {log.hasPlan ? null : (
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Water ' + log.water + ' of 3 L'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Steps ' + log.steps.toLocaleString('en-IN')}</Text>
      </View>
      )}
    </View>
  );
}

/** The daily log of a member: a week of days (this week or the one before), and the workout and meals of the day picked. */
export function DailyLog({ m, first }: { m: { id: string; plan?: string | null }; first: string }) {
  const [sel, setSel] = useState(0);
  const [prev, setPrev] = useState(false);
  const start = prev ? 13 : 6;
  const logs = Array.from({ length: 7 }, (_, i) => dayLogFor(m, start - i));
  const cur = logs.find((x) => x.back === sel) ?? dayLogFor(m, sel);
  const tone = (s: string) => (s === 'done' ? c.good : s === 'part' ? c.accent : c.muted);
  const flip = (p: boolean) => { setPrev(p); setSel(p ? 7 : 0); };
  return (
    <Card pad={0}>
      <View style={{ flexDirection: 'row', paddingHorizontal: 10, paddingTop: 14, gap: 4 }}>
        {logs.map((x) => {
          const on = x.back === sel;
          const s = x.workout.state;
          return (
            <Pressable key={x.back} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label + ' ' + x.day + ', workout ' + s + ', meals ' + x.mealsDone + ' of 4'} onPress={() => setSel(x.back)} style={{ flex: 1, minHeight: 44, alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 16, backgroundColor: on ? c.surface2 : 'transparent' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 11.5, lineHeight: 16, color: c.muted }}>{x.label.slice(0, 3)}</Text>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{x.day}</Text>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: s === 'done' || s === 'part' ? tone(s) : 'transparent', borderWidth: s === 'missed' ? 1.5 : s === 'done' || s === 'part' ? 0 : 1, borderStyle: s === 'missed' ? 'dashed' : 'solid', borderColor: s === 'missed' ? c.amber : c.chipLine }} />
              <View style={{ flexDirection: 'row', gap: 2 }}>{[0, 1, 2, 3].map((k) => <View key={k} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: k < x.mealsDone ? c.good : c.surface3 }} />)}</View>
            </Pressable>
          );
        })}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={prev ? 'Show this week' : 'Show the week before'} onPress={() => flip(!prev)} style={{ alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.accent }}>{prev ? 'Back to this week' : 'Week before'}</Text>
      </Pressable>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <DayDetail log={cur} first={first} />
      <CardEdge radius={24} />
    </Card>
  );
}
