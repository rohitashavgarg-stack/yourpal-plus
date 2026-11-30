import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, Dumbbell, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Card } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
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

function Workout({ log, first }: { log: DayLog; first: string }) {
  const w = log.workout;
  if (w.state === 'done' || w.state === 'part') {
    return (
      <View style={{ gap: 20 }}>
        <WorkoutHeader log={log} first={first} />
        <WorkoutNumbers log={log} />
        <View style={{ gap: 8 }}>
          <Heading title="Exercises" sub="What was lifted in each" />
          {w.exercises.map((e, i) => <ExerciseRow key={e.name} e={e} n={i + 1} />)}
        </View>
        <Effort n={w.effort} />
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

// One meal: its name, when it was logged, each food with calories and protein, and the total.
function Meal({ ml }: { ml: LoggedMeal }) {
  const logged = ml.state === 'logged';
  const protein = ml.foods.reduce((a, f) => a + f.protein, 0);
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{ml.name}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: ml.state === 'missed' ? c.amber : c.muted }}>{logged ? 'Logged ' + ml.time : ml.state === 'missed' ? 'Not logged' : 'Later today'}</Text>
      </View>
      {logged ? (
        <>
          {ml.foods.map((f, i) => (
            <View key={f.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderBottomWidth: i === ml.foods.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
              <Mark type={f.mark} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{f.qty}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.kcal + ' kcal'}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{f.protein + ' g protein'}</Text>
              </View>
            </View>
          ))}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4 }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>Total</Text>
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{ml.kcal + ' kcal, ' + protein + ' g protein'}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

function DayDetail({ log, first }: { log: DayLog; first: string }) {
  return (
    <View style={{ padding: 16, gap: 24 }}>
      {log.hasPlan ? (
        <>
          <Workout log={log} first={first} />
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Utensils size={19} color={log.mealsDone >= 3 ? c.good : c.muted} /></View>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{'Meals, ' + log.mealsDone + ' of 4 logged'}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{log.kcal ? log.kcal.toLocaleString('en-IN') + ' of 1,800 kcal' : 'Nothing logged yet'}</Text>
              </View>
            </View>
            {log.meals.map((ml) => <Meal key={ml.name} ml={ml} />)}
          </View>
        </>
      ) : <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first + ' has no plan yet, so only water, steps and weight are tracked.'}</Text>}
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Water ' + log.water + ' of 3 L'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Steps ' + log.steps.toLocaleString('en-IN')}</Text>
      </View>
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
