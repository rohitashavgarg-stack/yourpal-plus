import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, Dumbbell, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Card } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
import { DayLog, LoggedEx, LoggedMeal, dayLogFor } from '@/mock/dayLogs';

// Day by day, what the member logged: the workout (each exercise with its sets) and every meal (the foods eaten).
// A week of days to pick from, then the day you pick. Nothing is editable here: the trainer only reads.

const WORKOUT_LINE: Record<string, { title: string; sub: string; warn?: boolean }> = {
  done: { title: 'Workout logged', sub: 'Every exercise done' },
  part: { title: 'Workout partly logged', sub: 'Some exercises are missing', warn: true },
  missed: { title: 'Workout not logged', sub: 'Planned, nothing logged', warn: true },
  rest: { title: 'Rest day', sub: 'Nothing planned' },
  later: { title: 'Workout planned for today', sub: 'Not started yet' },
  none: { title: 'No workout plan', sub: 'Nothing to log yet' },
};

const setText = (e: LoggedEx, s: { w: number; r: number }) => (e.type === 'Timed' ? s.r + ' sec' : e.type === 'Bodyweight' ? s.r + ' reps' : s.w + ' kg × ' + s.r);

function ExerciseRow({ e, last }: { e: LoggedEx; last: boolean }) {
  const none = e.sets.length === 0;
  const short = !none && e.sets.length < e.planned;
  return (
    <View style={{ paddingVertical: 12, gap: 6, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: none ? 'transparent' : c.goodFill, borderWidth: none ? 1.5 : 0, borderStyle: 'dashed', borderColor: c.amber }}>
          {none ? null : <Check size={13} color={c.good} />}
        </View>
        <Text numberOfLines={2} style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{e.name}</Text>
        <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: none || short ? c.amber : c.muted }}>{none ? 'Not logged' : e.sets.length + ' of ' + e.planned + ' sets'}</Text>
      </View>
      {none ? null : (
        <View style={{ marginLeft: 32, flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 2 }}>
          {e.sets.map((s, i) => <Text key={i} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{setText(e, s)}</Text>)}
        </View>
      )}
    </View>
  );
}

function MealRow({ ml, last }: { ml: LoggedMeal; last: boolean }) {
  const missed = ml.state === 'missed';
  const logged = ml.state === 'logged';
  return (
    <View style={{ paddingVertical: 12, gap: 6, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: logged ? c.goodFill : 'transparent', borderWidth: logged ? 0 : 1.5, borderStyle: missed ? 'dashed' : 'solid', borderColor: missed ? c.amber : c.chipLine }}>
          {logged ? <Check size={13} color={c.good} /> : null}
        </View>
        <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{ml.name}</Text>
        <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: missed ? c.amber : c.muted }}>{logged ? ml.time + ', ' + ml.kcal + ' kcal' : missed ? 'Not logged' : 'Later today'}</Text>
      </View>
      {logged ? (
        <View style={{ marginLeft: 32, gap: 2 }}>
          {ml.foods.map((f) => (
            <View key={f.name} style={{ flexDirection: 'row', gap: 8 }}>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.ink }}>{f.name}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{f.qty + ', ' + f.kcal + ' kcal'}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function DayDetail({ log, first }: { log: DayLog; first: string }) {
  const w = log.workout;
  const line = WORKOUT_LINE[w.state];
  return (
    <View style={{ padding: 16, gap: 16 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{(log.back === 0 ? 'Today, ' : '') + log.label + ' ' + log.day + ' ' + log.mon}</Text>
      {log.hasPlan ? (
        <>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Dumbbell size={18} color={line.warn ? c.amber : w.state === 'done' ? c.good : c.muted} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{line.title}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: line.warn ? c.amber : c.muted }}>{w.exercises.length ? w.title + (w.minutes ? ', ' + w.minutes + ' min' : '') : line.sub}</Text>
              </View>
            </View>
            {w.exercises.length ? <View style={{ marginTop: 8 }}>{w.exercises.map((e, i) => <ExerciseRow key={e.name} e={e} last={i === w.exercises.length - 1} />)}</View> : null}
          </View>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Utensils size={18} color={log.mealsDone >= 3 ? c.good : c.muted} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{log.mealsDone + ' of 4 meals logged'}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{log.kcal ? log.kcal.toLocaleString('en-IN') + ' of 1,800 kcal' : 'Nothing logged yet'}</Text>
              </View>
            </View>
            <View style={{ marginTop: 8 }}>{log.meals.map((ml, i) => <MealRow key={ml.name} ml={ml} last={i === log.meals.length - 1} />)}</View>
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
