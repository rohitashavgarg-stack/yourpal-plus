import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check, Clock, Dumbbell, Minus, PersonStanding, Plus, Search, Timer, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Button, Card } from '@/ui/primitives';
import { Stepped } from '@/components/SetEntry';
import { Field } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { haptic } from '@/ui/haptic';
import { foodLibrary } from '@/mock/foods';
import type { DayLog, LoggedEx, LoggedFood, LoggedMeal, LoggedSet } from '@/mock/dayLogs';

// The two editors the trainer uses on a member's day page: the workout (exact weight and reps for every set) and one meal (the foods, their quantity and calories).
// Both start from what the member logged, or from the plan when nothing was logged, so a normal day is one tap and a different day is a few changes.

const kgText = (n: number) => String(Math.round(n * 10) / 10);

function Round({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { haptic.pick(); onPress(); }} hitSlop={8} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}>{children}</Pressable>;
}

function Step({ label, value, unit, onChange, step, lo, hi, fmt }: { label: string; value: number; unit: string; onChange: (n: number) => void; step: number; lo: number; hi: number; fmt?: (n: number) => string }) {
  const set = (d: number) => onChange(Math.min(hi, Math.max(lo, Math.round((value + d) / step) * step)));
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
      <Round label={'Less ' + label} onPress={() => set(-step)}><Minus size={14} color={c.ink} /></Round>
      <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: font.geist600, fontSize: 14.5, lineHeight: 20, color: c.ink }}>{fmt ? fmt(value) : kgText(value) + unit}</Text>
      <Round label={'More ' + label} onPress={() => set(step)}><Plus size={14} color={c.ink} /></Round>
    </View>
  );
}

function Tick({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => { haptic.pick(); onPress(); }} hitSlop={10} style={{ width: 26, height: 26, borderRadius: 13, borderWidth: on ? 0 : 1.5, borderColor: c.chipLine, backgroundColor: on ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
      {on ? <Check size={15} color={c.dark} strokeWidth={3} /> : null}
    </Pressable>
  );
}

type Row = { ex: LoggedEx; on: boolean; sets: LoggedSet[]; custom?: boolean };
const defaultSet = (t: LoggedEx['type']): LoggedSet => (t === 'Weighted' ? { w: 20, r: 10 } : t === 'Timed' ? { w: 0, r: 30 } : { w: 0, r: 10 });

/** The workout of one day, every set editable. */
export function WorkoutEditor({ log, first, onCancel, onSave, setBar }: { log: DayLog; first: string; onCancel: () => void; onSave: (exercises: LoggedEx[], minutes: number) => void; setBar?: (bar: React.ReactNode) => void }) {
  const w = log.workout;
  const logged = w.state === 'done' || w.state === 'part';
  const [rows, setRows] = useState<Row[]>(() => w.exercises.map((ex) => {
    const had = ex.sets.length > 0;
    const plan = ex.plan?.length ? ex.plan : Array.from({ length: ex.planned }, () => defaultSet(ex.type));
    return { ex, on: had || !logged, sets: had ? ex.sets.map((s) => ({ ...s })) : plan.map((s) => ({ ...s })) };
  }));
  const [mins, setMins] = useState(w.minutes || 45);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<LoggedEx['type']>('Weighted');
  const patch = (i: number, f: (r: Row) => Row) => setRows((rs) => rs.map((r, k) => (k === i ? f(r) : r)));
  const setSet = (i: number, j: number, p: Partial<LoggedSet>) => patch(i, (r) => ({ ...r, sets: r.sets.map((s, k) => (k === j ? { ...s, ...p } : s)) }));
  const done = rows.filter((r) => r.on && r.sets.length).length;
  const addCustom = () => {
    const n = name.trim();
    if (!n) return;
    setRows((rs) => [...rs, { ex: { name: n, type, planned: 3, sets: [] }, on: true, sets: [defaultSet(type), defaultSet(type), defaultSet(type)], custom: true }]);
    setName(''); setAdding(false);
  };
  const save = () => onSave(rows.filter((r) => r.on || !r.custom).map((r) => ({ ...r.ex, planned: r.custom ? r.sets.length : r.ex.planned, sets: r.on ? r.sets : [] })), mins);
  const bar = (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <Button label="Cancel" kind="dark" height={54} flex style={{ backgroundColor: c.surface3, borderWidth: 1, borderColor: c.chipLine }} onPress={onCancel} />
      <Button label={logged ? 'Save changes' : 'Save workout'} kind="white" height={54} flex style={{ flex: 1.5 }} disabled={!done} onPress={save} />
    </View>
  );
  // the Cancel and Save buttons float at the bottom of the page, so they are always in reach
  useEffect(() => { setBar?.(bar); }, [rows, mins, done, logged]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => setBar?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{(logged ? 'Editing ' : 'Logging ') + w.title}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{'For ' + first + ', ' + log.label + ' ' + log.day + ' ' + log.mon + '. ' + (logged ? 'Change any weight, reps or set.' : 'The plan is filled in. Change what was different.')}</Text>
      </View>
      {rows.map((r, i) => {
        const Ic = r.ex.type === 'Bodyweight' ? PersonStanding : r.ex.type === 'Timed' ? Timer : Dumbbell;
        const asEx = { id: r.ex.name + i, name: r.ex.name, muscles: '', type: r.ex.type, sets: r.sets.map((x) => ({ ...x, rest: 60 })) };
        return (
          <Card key={r.ex.name + i} pad={0}>
            <View style={{ padding: 16, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
                  <Ic size={24} color={c.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: r.on ? c.ink : c.muted }}>{r.ex.name}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.on ? r.sets.length + ' sets, ' + r.ex.type.toLowerCase() : 'Not done'}</Text>
                </View>
                {r.custom ? <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + r.ex.name} onPress={() => setRows((rs) => rs.filter((_, k) => k !== i))} hitSlop={8} style={{ width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }}><X size={18} color={c.muted} /></Pressable> : null}
                <Tick on={r.on} label={r.ex.name + ', done'} onPress={() => patch(i, (x) => ({ ...x, on: !x.on }))} />
              </View>
              {r.on ? <Stepped hideRest ex={asEx} onChange={(sets) => patch(i, (x) => ({ ...x, sets: sets.map((q) => ({ w: q.w, r: q.r })) }))} /> : null}
            </View>
          </Card>
        );
      })}
      {adding ? (
        <Card pad={16} style={{ gap: 0 }}><View style={{ gap: 12 }}>
          <Field solid value={name} onChangeText={setName} placeholder="Exercise name" accessibilityLabel="Exercise name" />
          <View accessibilityRole="radiogroup" accessibilityLabel="Type" style={{ flexDirection: 'row', gap: 8 }}>
            {(['Weighted', 'Bodyweight', 'Timed'] as const).map((t) => (
              <Pressable key={t} accessibilityRole="radio" accessibilityState={{ checked: type === t }} onPress={() => setType(t)} style={{ flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: type === t ? c.white : c.surface3 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13, color: type === t ? c.dark : c.ink }}>{t}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Cancel" kind="dark" height={44} flex onPress={() => setAdding(false)} />
            <Button label="Add exercise" kind="white" height={44} flex disabled={!name.trim()} onPress={addCustom} />
          </View>
        </View></Card>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel="Add an exercise" onPress={() => setAdding(true)} style={{ minHeight: 56, borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Plus size={16} color={c.accent} /><Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.accent }}>Add an exercise</Text>
        </Pressable>
      )}
      <Card pad={0}>
        <View style={{ minHeight: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.ink }}>How long</Text>
          <View style={{ flex: 1 }}><Step label="minutes" value={mins} unit=" min" step={5} lo={5} hi={240} onChange={setMins} /></View>
        </View>
      </Card>
      {setBar ? <View style={{ height: 70 }} /> : bar}
    </View>
  );
}

const parseClock = (t: string) => { const m = /^(\d+):(\d+)\s*(am|pm)$/i.exec(t.trim()); if (!m) return 8 * 60; return ((parseInt(m[1], 10) % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60 + parseInt(m[2], 10); };
const fmtClock = (mins: number) => { const h = Math.floor(mins / 60) % 24; return (h % 12 || 12) + ':' + String(mins % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };

/** One meal of one day: its foods, their quantity and calories, the time. */
export function MealEditSheet({ visible, onClose, meal, who, onSave }: { visible: boolean; onClose: () => void; meal: LoggedMeal | null; who: string; onSave: (foods: LoggedFood[], time: string) => void }) {
  const [foods, setFoods] = useState<LoggedFood[]>([]);
  const [mins, setMins] = useState(8 * 60);
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!visible || !meal) return;
    setFoods((meal.foods.length ? meal.foods : meal.planned ?? []).map((f) => ({ ...f })));
    setMins(parseClock(meal.time || meal.plannedTime || '8:00 am'));
    setAdding(false); setQ('');
  }, [visible, meal]);
  const results = useMemo(() => { const n = q.trim().toLowerCase(); return foodLibrary.filter((f) => !n || f.name.toLowerCase().includes(n)).slice(0, 8); }, [q]);
  const kcal = foods.reduce((a, f) => a + f.kcal, 0);
  const setKcal = (i: number, to: number) => setFoods((fs) => fs.map((f, k) => {
    if (k !== i) return f;
    const next = Math.max(10, to), r = next / Math.max(1, f.kcal);
    return { ...f, kcal: next, protein: Math.round(f.protein * r), carbs: Math.round(f.carbs * r), fat: Math.round(f.fat * r) };
  }));
  const logged = !!meal && meal.state === 'logged';
  return (
    <Sheet visible={visible} onClose={onClose} full>
      <SheetTitle title={(logged ? 'Edit ' : 'Log ') + (meal?.name ?? 'meal').toLowerCase()} sub={'For ' + who + '. ' + (logged ? 'Change the foods, quantity or calories.' : 'The plan is filled in. Change what was different.')} onClose={onClose} />
      <View style={{ paddingHorizontal: 16, flex: 1, gap: 10 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
          <Card pad={14}>
          <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 19, lineHeight: 26, color: c.ink }}>{meal?.name ?? 'Meal'}</Text>
            <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{kcal.toLocaleString('en-IN') + ' kcal'}</Text>
          </View>
          {foods.map((f, i) => (
            <View key={f.name + i} style={{ borderRadius: 20, borderWidth: 1, borderStyle: 'dotted', borderColor: c.chipLine, padding: 14, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{f.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + f.name} onPress={() => setFoods((fs) => fs.filter((_, k) => k !== i))} hitSlop={8}><X size={18} color={c.muted} /></Pressable>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1 }}><Field solid value={f.qty} onChangeText={(t: string) => setFoods((fs) => fs.map((x, k) => (k === i ? { ...x, qty: t } : x)))} placeholder="Quantity" accessibilityLabel={'Quantity of ' + f.name} /></View>
                <View style={{ width: 150 }}><Step label={'calories of ' + f.name} value={f.kcal} unit=" kcal" step={10} lo={10} hi={2000} onChange={(n) => setKcal(i, n)} /></View>
              </View>
            </View>
          ))}
          </View>
          </Card>
          {adding ? (
            <View style={{ gap: 8 }}>
              <Field solid value={q} onChangeText={setQ} placeholder="Search foods" accessibilityLabel="Search foods" leading={<Search size={18} color={c.muted} />} />
              {results.map((f) => (
                <Pressable key={f.id} accessibilityRole="button" accessibilityLabel={'Add ' + f.name + ', ' + f.serving + ', ' + f.kcal + ' kcal'} onPress={() => { haptic.pick(); setFoods((fs) => [...fs, { name: f.name, qty: f.serving, kcal: f.kcal, protein: f.protein, carbs: f.carbs ?? Math.round(((f.kcal - f.protein * 4) * 0.75) / 4), fat: f.fat ?? Math.round(((f.kcal - f.protein * 4) * 0.25) / 9), mark: f.mark }]); setAdding(false); setQ(''); }} style={{ minHeight: 52, borderRadius: 16, backgroundColor: c.surface2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 14.5, color: c.ink }}>{f.name}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 12.5, color: c.muted }}>{f.serving + ', ' + f.kcal + ' kcal'}</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Add a food" onPress={() => setAdding(true)} style={{ minHeight: 48, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={16} color={c.accent} /><Text style={{ fontFamily: font.geist600, fontSize: 14.5, color: c.accent }}>Add a food</Text>
            </Pressable>
          )}
          <View style={{ minHeight: 58, borderRadius: 18, backgroundColor: c.surface2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Clock size={17} color={c.muted} />
            <Text style={{ fontFamily: font.geist600, fontSize: 14.5, color: c.ink }}>Eaten at</Text>
            <View style={{ flex: 1 }}><Step label="time" value={mins} unit="" step={15} lo={0} hi={1425} fmt={fmtClock} onChange={setMins} /></View>
          </View>
        </ScrollView>
        <View style={{ paddingBottom: 24, gap: 6 }}>
          <Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{kcal.toLocaleString('en-IN') + ' kcal'}</Text>
          <Button label={logged ? 'Save changes' : 'Save meal'} kind="white" height={54} disabled={!foods.length} onPress={() => onSave(foods, fmtClock(mins))} />
        </View>
      </View>
    </Sheet>
  );
}
