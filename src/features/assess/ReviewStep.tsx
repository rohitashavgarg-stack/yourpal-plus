import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Heading } from './parts';
import type { Answers, StepKey } from './flow';

// The review page: every answer in a group, with a check when it is there and an amber "Add" when it is not. Tap a row to go back to that screen and change it.

const hm = (m: number) => { const h = Math.floor(m / 60) % 24; return String(h % 12 === 0 ? 12 : h % 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
type Row = { step: StepKey; label: string; value: string | null };

/** The answers in groups, with the screens that are in this flow. A row with no value is still to add. */
export function reviewGroups(a: Answers, steps: StepKey[], isWeight: boolean) {
  const x = a.x;
  const skipped = (k: string) => !!x[k];
  const ms = Object.values(a.measures).filter((v) => v != null).length;
  const list = (v?: string[]) => (v && v.length ? v.join(', ') : null);
  const test = (skip: string, v: string | null) => (skipped(skip) ? 'Not done today' : v);
  const groups: { title: string; rows: Row[] }[] = ([
    { title: 'Goal', rows: [
      { step: 'goal', label: 'Goal', value: a.goal },
      ...(isWeight ? [{ step: 'target' as StepKey, label: 'Target weight', value: a.targetKg + ' kg' }] : []),
      { step: 'days', label: 'Duration', value: a.days + ' days' },
    ] },
    { title: 'Body', rows: [
      { step: 'weight', label: 'Weight', value: a.weightKg + ' kg' },
      { step: 'height', label: 'Height', value: a.heightCm + ' cm' },
      { step: 'measure', label: 'Measurements', value: ms ? ms + ' of 6 taken' : null },
      { step: 'bodyfat', label: 'Body fat', value: a.fatNotSure ? 'Not sure' : a.bodyFat == null ? null : a.bodyFat + '%' },
      { step: 'bca', label: 'Body scan', value: x.bca === 'done' ? 'Done' : x.bca === 'later' ? 'Later' : x.bca === 'none' ? 'No scanner' : null },
    ] },
    { title: 'Daily life', rows: [
      { step: 'sleep', label: 'Sleep', value: x.bed == null ? null : hm(x.bed) + ' to ' + hm(x.wake) + ', ' + x.sleep + ' h' },
      { step: 'water', label: 'Water', value: x.water == null ? null : x.water + ' L a day' },
      { step: 'activity', label: 'Activity', value: x.activity ? String(x.activity) : null },
      { step: 'frequency', label: 'Workouts a week', value: x.freq == null ? null : x.freq === 7 ? 'Daily' : x.freq + 'x' },
      { step: 'level', label: 'Training level', value: x.level ? String(x.level) : null },
      { step: 'lifestyle', label: 'Lifestyle', value: list(x.lifestyle) },
      { step: 'dietpref', label: 'Diet type', value: x.dietType ? x.dietType + (x.mealsDay ? ', ' + (x.mealsDay > 5 ? 'more than 5' : x.mealsDay) + ' meals a day' : '') : null },
    ] },
    { title: 'Tests', rows: [
      { step: 'cardio', label: 'Cardio', value: test('cardioSkip', x.cardio == null ? null : x.cardio + ' bpm') },
      { step: 'strength', label: 'Strength', value: test('strengthSkip', x.leg == null && x.bench == null ? null : 'Leg ' + (x.leg ?? '-') + ' kg, bench ' + (x.bench ?? '-') + ' kg') },
      { step: 'flex', label: 'Flexibility', value: test('flexSkip', x.flex == null ? null : x.flex + ' cm') },
      { step: 'breath', label: 'Breath-hold', value: test('breathSkip', x.breath == null ? null : x.breath + ' s') },
    ] },
    { title: 'Health', rows: [
      { step: 'injury', label: 'Injuries and diseases', value: list(x.injury) },
      { step: 'allergy', label: 'Allergies and conditions', value: [list(x.allergies), list(x.conditions)].filter(Boolean).join(', ') || (x.allergyNone || x.condNone ? 'None' : null) },
      { step: 'dislikes', label: 'Disliked foods', value: x.dislikeNone ? 'Likes everything' : list(x.dislikes) },
      { step: 'vitals', label: 'Vitals', value: x.sys != null || x.sugar != null || x.rhr != null ? [x.sys != null ? x.sys + '/' + (x.dia ?? '-') : null, x.sugar != null ? x.sugar + ' mg/dL' : null, x.rhr != null ? x.rhr + ' bpm' : null].filter(Boolean).join(', ') : null },
      { step: 'next', label: 'Next assessment', value: x.nextDays ? 'In ' + x.nextDays + (x.nextDays === 1 ? ' day' : ' days') + (x.nextNote ? ', with a note' : '') : null },
    ] },
  ] as { title: string; rows: Row[] }[]).map((g) => ({ ...g, rows: g.rows.filter((r) => steps.includes(r.step)) })).filter((g) => g.rows.length);
  return groups;
}

export function ReviewStep({ a, name, steps, onEdit, isWeight }: { a: Answers; name: string; steps: StepKey[]; onEdit: (s: StepKey) => void; isWeight: boolean }) {
  const groups = reviewGroups(a, steps, isWeight);
  const all = groups.flatMap((g) => g.rows);
  const missing = all.filter((r) => r.value == null).length;
  return (
    <View style={{ gap: 24 }}>
      <Heading title={'Review ' + name + '’s assessment'} sub={missing ? missing + (missing === 1 ? ' answer is' : ' answers are') + ' missing. Tap a row to add it, or finish and add it later.' : 'Everything is in. Tap a row to change it, then finish. Coach Vikram sees it straight away.'} />
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: all.length, now: all.length - missing }} style={{ gap: 8 }}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: c.surface3, overflow: 'hidden' }}><View style={{ width: ((all.length - missing) / all.length) * 100 + '%', height: 8, borderRadius: 4, backgroundColor: c.btn }} /></View>
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{all.length - missing + ' of ' + all.length + ' answered'}</Text>
      </View>
      {groups.map((g) => (
        <View key={g.title} style={{ gap: 10 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: c.muted }}>{g.title.toUpperCase()}</Text>
          <View style={{ borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
            {g.rows.map((r, i) => (
              <Pressable key={r.step} accessibilityRole="button" accessibilityLabel={r.label + ', ' + (r.value ?? 'not entered') + '. Change'} onPress={() => onEdit(r.step)} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                {r.value == null ? <AlertCircle size={18} color={c.amber} /> : <CheckCircle2 size={18} color={c.good} />}
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted, width: 118 }}>{r.label}</Text>
                <Text numberOfLines={2} style={{ flex: 1, textAlign: 'right', fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: r.value == null ? c.amber : c.ink }}>{r.value ?? 'Add'}</Text>
                <ChevronRight size={16} color={c.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
