import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, ChevronRight, Pencil, RefreshCw } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { reassessments } from '@/mock/data';
import { entriesFor } from '@/mock/assessments';
import { Button } from '@/ui/primitives';
import { Field, NoteField } from '@/ui/Field';
import { Ruler } from '@/ui/Ruler';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { goBack } from '@/ui/nav';
import { BigNumber, NumField, Pills } from '@/features/assess/parts';
import { DEFAULT_MEASURES, PARTS, PartPicture, type Measures } from '@/features/assess/MeasureStep';
import { SleepClock, fmt, durationText, sleepMinutes } from '@/features/assess/SleepClock';

// The reassessment of a member who has been assessed before, in three steps: what has changed since last time (each card shows the last recorded value under it),
// the details on file (tap the pencil on a card to change it), and when to assess again. "Full reassessment" at the top opens the whole assessment instead.

const SHOWN = PARTS.filter((p) => p.key === 'chest' || p.key === 'waist' || p.key === 'hips');
const KG_LB = 2.20462;
const r1 = (n: number) => Math.round(n * 10) / 10;
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const WATER = ['More than 4 L', '3-4 L', '1-2 L', 'Less than 1 L'];
const ACTIVITY = ['Sedentary', 'Lightly active', 'Moderate', 'Very active', 'Extremely active'];
const FREQ = ['1 day', '2 days', '3 days', '4 days', '5 days', 'Never'];
const FLEX = ['Poor', 'Moderate', 'Good', 'Very good', 'Excellent'];
const DIETS = ['Vegetarian', 'Eggetarian', 'Non-vegetarian', 'Vegan'];
const MEALS = ['2 meals', '3 meals', '4 meals', '5 meals', '6 meals'];
const HABITS = ['Have a sweet tooth', 'Eat late at night', 'Skip breakfast', 'Eat out often', 'Drink alcohol', 'Smoke'];
const INJURIES = ['None', 'Back pain', 'Knee', 'Shoulder', 'Neck', 'Hip', 'Ankle', 'Wrist'];
const NEXT_DAYS = [20, 30, 40];
const FLAME = '#F2994A';

/** One choice from a short list, as pills. */
function Choice({ items, value, onChange, label }: { items: string[]; value: string | null; onChange: (v: string) => void; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o} onPress={() => onChange(o)} style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2, borderWidth: 1, borderColor: on ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A card for one thing to update: its title and what to enter, the control, and a tinted strip with what was recorded last time. */
function Block({ title, sub, label, value, children }: { title: string; sub: string; label: string; value: string; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden' }}>
      <View style={{ padding: 16, gap: 14 }}>
        <View style={{ gap: 2 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{title}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{sub}</Text>
        </View>
        {children}
      </View>
      <View style={{ minHeight: 46, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: 'rgba(76,130,247,0.12)' }}>
        <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{label}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: c.ink }}>{value}</Text>
      </View>
      <CardEdge radius={24} />
    </View>
  );
}

/** A box with the unit and a small arrow: tap it to open the two choices. */
function UnitMenu({ unit, onChange }: { unit: 'kg' | 'lb'; onChange: (u: 'kg' | 'lb') => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ zIndex: 5 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Weight unit, ' + unit} accessibilityState={{ expanded: open }} onPress={() => setOpen((v) => !v)} style={{ height: 58, minWidth: 84, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{unit}</Text>
        <ChevronDown size={16} color={c.muted} />
      </Pressable>
      {open ? (
        <View style={{ position: 'absolute', top: 62, right: 0, minWidth: 84, borderRadius: 16, backgroundColor: c.surface3, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
          {(['kg', 'lb'] as const).map((u) => (
            <Pressable key={u} accessibilityRole="button" accessibilityLabel={u} onPress={() => { onChange(u); setOpen(false); }} style={{ height: 44, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: u === unit ? 'rgba(255,255,255,0.08)' : 'transparent' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.ink }}>{u}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}


/** The round pencil button that opens the editor of a card or a row. */
function EditBtn({ label, onPress, size = 36 }: { label: string; onPress: () => void; size?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
      <Pencil size={size > 32 ? 16 : 14} color={c.ink} />
    </Pressable>
  );
}

/** A card of details from the last assessment: an icon and the title on top, the round pencil in the corner, then what is on file. */
function Detail({ title, onEdit, children, gap = 14 }: { title: string; onEdit?: () => void; children: React.ReactNode; gap?: number }) {
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={{ flex: 1, fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{title}</Text>
        {onEdit ? <EditBtn label={'Edit ' + title} onPress={onEdit} /> : null}
      </View>
      {children}
      <CardEdge radius={24} />
    </View>
  );
}

/** A number or a word on a quiet tile with its label above. Nothing on file reads "Not recorded", softly. */
function Stat({ k, v, unit, big }: { k: string; v: string | null; unit?: string; big?: boolean }) {
  return (
    <View style={{ flex: 1, minHeight: 72, borderRadius: 18, backgroundColor: c.surface2, paddingHorizontal: 14, paddingVertical: 12, gap: 4, justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 17, color: c.muted }}>{k}</Text>
      {v == null ? (
        <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.muted }}>Not recorded</Text>
      ) : (
        <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: big ? 22 : 17, lineHeight: big ? 28 : 23, letterSpacing: big ? -0.4 : 0, color: c.ink }}>{v}{unit ? <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{' ' + unit}</Text> : null}</Text>
      )}
    </View>
  );
}

/** Values as small pills. */
function Chips({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.muted }}>{empty}</Text>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map((t) => (
        <View key={t} style={{ minHeight: 30, borderRadius: 15, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: c.surface2 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.ink }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/** One line inside a card: an icon tile, what it is and its value, and the pencil of its own. */
function Line({ k, children, onEdit, first }: { k: string; children: React.ReactNode; onEdit: () => void; first?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingTop: first ? 0 : 14, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{k}</Text>
        {children}
      </View>
      <EditBtn label={'Edit ' + k} size={32} onPress={onEdit} />
    </View>
  );
}

const valueText = { fontFamily: font.geist600, fontSize: 15.5, lineHeight: 22, color: c.ink } as const;

const time = (m: number) => { const t = fmt(m) as { t: string; ap?: string }; return t.t + (t.ap ? ' ' + t.ap : ''); };

export default function Reassess() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const id = (mid as string) ?? 'aarav';
  const m = memberById(id);
  const first = m.name.split(' ')[0];
  const ins = useSafeAreaInsets();
  const { showToast, markReassessed } = useStore();
  const [i, setI] = useState(0);
  const STEPS = 3;
  const due = reassessments.find((x) => x.memberId === id);
  const over = due?.tone === 'warn';
  const since = entriesFor(m.weightKg, 0)[0].at.replace(/ \d{4}$/, '');

  // step 1: what has changed
  const [kg, setKg] = useState(m.weightKg);
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const [wText, setWText] = useState(String(m.weightKg));
  const [wBad, setWBad] = useState(false);
  const [fat, setFat] = useState<number | null>(null);
  const [fatNotSure, setFatNotSure] = useState(false);
  const [level, setLevel] = useState<string | null>(null);
  const [water, setWater] = useState<string | null>(null);
  const [act, setAct] = useState<string | null>(null);
  const [freq, setFreq] = useState<string | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [flex, setFlex] = useState<string | null>(null);
  // step 2: the details on file
  const [cm, setCm] = useState(m.heightCm);
  const [meas, setMeas] = useState<Measures>({ ...DEFAULT_MEASURES, chest: 94, waist: 84, hips: 96 });
  const [targetKg, setTargetKg] = useState(Math.round(m.weightKg - 6));
  const [days, setDays] = useState(60);
  const [diet, setDiet] = useState('Vegetarian');
  const [meals, setMeals] = useState('3 meals');
  const [dislikes, setDislikes] = useState('I like everything');
  const [habits, setHabits] = useState<string[]>(['Have a sweet tooth']);
  const [bed, setBed] = useState(22 * 60 + 50);
  const [wake, setWake] = useState(7 * 60 + 50);
  const [injuries, setInjuries] = useState<string[]>(['None']);
  const [medical, setMedical] = useState('');
  const [bench, setBench] = useState<number | null>(null);
  const [leg, setLeg] = useState<number | null>(null);
  // step 3
  const [nextDays, setNextDays] = useState<number | null>(20);
  const [note, setNote] = useState('');
  const [edit, setEdit] = useState<string | null>(null);

  const lo = unit === 'kg' ? 30 : 66, hi = unit === 'kg' ? 250 : 551;
  const toKg = (v: number) => (unit === 'kg' ? v : v / KG_LB);
  const last = i === STEPS - 1;
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;
  const leave = () => goBack('/member/' + id);
  const fullAssessment = () => router.replace(('/assess?m=' + id + '&kind=workout') as never);
  const next = () => {
    if (!last) return setI(i + 1);
    markReassessed(id);
    showToast('Reassessment saved for ' + first);
    leave();
  };
  const back = () => (i === 0 ? leave() : setI(i - 1));

  const injuryList = injuries.filter((v) => v !== 'None');
  const meal = (v: number | null, u: string) => (v == null ? '-' : v + ' ' + u);
  const editBody = () => {
    switch (edit) {
      case 'height': return (
        <View style={{ gap: 14 }}>
          <View style={{ alignItems: 'center' }}><BigNumber title="Height" big={String(cm)} unit="cm" hint="Between 100 and 230 cm" onCommit={(t) => { const n = parseFloat(t); if (!isFinite(n) || n < 100 || n > 230) return false; setCm(Math.round(n)); return true; }} /></View>
          <Ruler accessibilityLabel="Height in centimetres" value={cm} onChange={(v) => setCm(Math.round(v))} min={100} max={230} step={1} majorEvery={10} markEvery={5} label={(v) => String(Math.round(v))} />
        </View>
      );
      case 'measure': return (
        <View style={{ gap: 18 }}>
          {SHOWN.map((p) => (
            <View key={p.key} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <PartPicture p={p} plain />
              <View style={{ width: 200, gap: 6 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{p.label}</Text>
                <NumField label={p.label} unit="cm" placeholder="Size" value={meas[p.key]} onChange={(n) => setMeas({ ...meas, [p.key]: n })} lo={p.lo} hi={p.hi} />
              </View>
            </View>
          ))}
        </View>
      );
      case 'goal': return (
        <View style={{ gap: 12 }}>
          <NumField label="Target weight" unit="kg" value={targetKg} onChange={(n) => n != null && setTargetKg(n)} lo={30} hi={250} decimal hint />
          <NumField label="Days to reach the goal" unit="days" value={days} onChange={(n) => n != null && setDays(n)} lo={7} hi={730} hint />
        </View>
      );
      case 'days': return <NumField label="Days to reach the goal" unit="days" value={days} onChange={(n) => n != null && setDays(n)} lo={7} hi={730} hint />;
      case 'diet': return (
        <View style={{ gap: 14 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: c.muted }}>Diet preference</Text>
          <Choice label="Diet preference" items={DIETS} value={diet} onChange={setDiet} />
          <Text style={{ fontFamily: font.geist500, fontSize: 13.5, color: c.muted }}>Meals per day</Text>
          <Choice label="Meals per day" items={MEALS} value={meals} onChange={setMeals} />
        </View>
      );
      case 'dislikes': return <NoteField value={dislikes} onChangeText={setDislikes} placeholder="For example mushrooms, bitter gourd" accessibilityLabel="Disliked foods" />;
      case 'habits': return <Pills label="Lifestyle habits" values={habits} onChange={setHabits} options={HABITS} />;
      case 'sleep': return <SleepClock bed={bed} wake={wake} onChange={(b, w) => { setBed(b); setWake(w); }} />;
      case 'injuries': return (
        <View style={{ gap: 14 }}>
          <Pills label="Injuries" values={injuries} onChange={(v) => setInjuries(v.includes('None') && !injuries.includes('None') ? ['None'] : v.filter((k) => k !== 'None' || v.length === 1))} options={INJURIES} />
          <NoteField value={medical} onChangeText={setMedical} placeholder="Medical conditions, for example high blood pressure" accessibilityLabel="Medical conditions" />
        </View>
      );
      case 'strength': return (
        <View style={{ gap: 12 }}>
          <NumField label="Bench press, 5 reps" unit="kg" value={bench} onChange={setBench} lo={5} hi={300} decimal />
          <NumField label="Leg press, 5 reps" unit="kg" value={leg} onChange={setLeg} lo={5} hi={600} decimal />
        </View>
      );
      default: return null;
    }
  };
  const editTitle: Record<string, string> = { height: 'Height', measure: 'Body measurements', Chest: 'Chest', Waist: 'Waist', Hip: 'Hip', goal: 'Goal details', days: 'Add days', diet: 'Dietary habits', dislikes: 'Disliked foods', habits: 'Lifestyle habits', sleep: 'Sleep duration', injuries: 'Injuries and diseases', strength: 'Strength test' };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 140 }}>
        <View style={{ gap: 8, marginBottom: 18 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>{'Step ' + (i + 1)}<Text style={{ color: c.muted, fontFamily: font.geist400 }}>{' / ' + STEPS}</Text></Text>
          <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: STEPS, now: i + 1 }} style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: STEPS }, (_, k) => <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: k <= i ? c.white : c.surface3 }} />)}
          </View>
        </View>
        <Animated.View key={i} entering={FadeIn.duration(180)} style={{ gap: 14 }}>
          {i === 0 ? (
            <>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 21, color: c.muted, textAlign: 'center', paddingHorizontal: 8 }}>{'Update anything that has changed since ' + since + '. The last recorded value is shown under each field.'}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Full reassessment. Change the goal or update every detail" onPress={fullAssessment} style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden' }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(76,130,247,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                  <RefreshCw size={22} color={c.accent} />
                </View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Full reassessment</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>Change the goal or update every detail</Text>
                </View>
                <ChevronRight size={20} color={c.muted} />
                <CardEdge radius={24} />
              </Pressable>
              <Block title="Weight" sub="Enter updated weight here" label="Previous recorded weight" value={m.weightKg + ' kg'}>
                <View style={{ flexDirection: 'row', gap: 10, zIndex: 5 }}>
                  <View style={{ flex: 1 }}>
                    <Field
                      solid
                      error={wBad}
                      value={wText}
                      onChangeText={(t) => {
                        const clean = t.replace(',', '.').replace(/[^\d.]/g, '');
                        setWText(clean);
                        const n = parseFloat(clean);
                        if (clean === '' || !isFinite(n) || n < lo || n > hi) { setWBad(clean !== ''); return; }
                        setWBad(false);
                        setKg(r1(toKg(n)));
                      }}
                      keyboardType="decimal-pad"
                      placeholder="Weight"
                      accessibilityLabel={'Updated weight in ' + unit}
                    />
                    {wBad ? <Text style={{ marginTop: 6, fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.amber }}>{'Between ' + lo + ' and ' + hi + ' ' + unit}</Text> : null}
                  </View>
                  <UnitMenu unit={unit} onChange={(u) => { setUnit(u); setWText(String(u === 'kg' ? kg : r1(kg * KG_LB))); setWBad(false); }} />
                </View>
              </Block>
              <Block title="Body fat %" sub="Enter updated body fat %" label="Previous recorded body fat" value="Not sure">
                <View style={{ gap: 10 }}>
                  <NumField key={fatNotSure ? 'ns' : 'in'} label="Body fat" unit="%" value={fatNotSure ? null : fat} onChange={(n) => { setFat(n); if (n != null) setFatNotSure(false); }} lo={3} hi={60} decimal placeholder="Enter body fat" />
                  <Choice label="Body fat not known" items={['Not sure']} value={fatNotSure ? 'Not sure' : null} onChange={() => { setFatNotSure(!fatNotSure); setFat(null); }} />
                </View>
              </Block>
              <Block title="Training level" sub="Choose one" label="Previous training level" value="-">
                <Choice label="Training level" items={LEVELS} value={level} onChange={setLevel} />
              </Block>
              <Block title="Water intake per day" sub="Select water intake per day" label="Previous recorded water intake" value="3-4 L">
                <Choice label="Water intake" items={WATER} value={water} onChange={setWater} />
              </Block>
              <Block title="Activity level" sub="Choose one" label="Previous activity level" value="Sedentary">
                <Choice label="Activity level" items={ACTIVITY} value={act} onChange={setAct} />
              </Block>
              <Block title="Workout frequency per week" sub="Choose one" label="Previous frequency" value="Never">
                <Choice label="Workout frequency" items={FREQ} value={freq} onChange={setFreq} />
              </Block>
              <Block title="Cardiovascular endurance" sub="Treadmill test" label="Previous speed" value="-">
                <NumField label="Treadmill speed" unit="km/h" value={speed} onChange={setSpeed} lo={1} hi={25} decimal placeholder="Speed" />
              </Block>
              <Block title="Flexibility test" sub="Choose one" label="Previous flexibility test" value="-">
                <Choice label="Flexibility test" items={FLEX} value={flex} onChange={setFlex} />
              </Block>
            </>
          ) : i === 1 ? (
            <>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 21, color: c.muted, textAlign: 'center', paddingHorizontal: 8 }}>These are from the last assessment. Tap the pencil on a card to change it.</Text>
              <Detail title="Height" onEdit={() => setEdit('height')}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Stat k="Feet and inches" v={Math.floor(cm / 2.54 / 12) + "' " + Math.round((cm / 2.54) % 12) + '"'} big />
                  <Stat k="Centimetres" v={String(cm)} unit="cm" big />
                </View>
              </Detail>
              <Detail title="Body measurements" onEdit={() => setEdit('measure')}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {SHOWN.map((p) => <View key={p.key} style={{ width: '31%', flexGrow: 1, flexDirection: 'row' }}><Stat k={p.label} v={meas[p.key] == null ? '-' : String(meas[p.key])} unit={meas[p.key] == null ? undefined : 'cm'} /></View>)}
                </View>
              </Detail>
              <Detail title="Goal details" onEdit={() => setEdit('goal')}>
                <View style={{ gap: 2 }}>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>Client’s goal</Text>
                  <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink }}>{m.goal}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Stat k="Target weight" v={String(targetKg)} unit="kg" />
                  <Stat k="Target days" v={String(days)} unit="days" />
                </View>
                <View style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: over ? c.red : c.muted }}>{over ? 'Goal period over' : 'Need more time?'}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Add days" onPress={() => setEdit('days')} hitSlop={4} style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: over ? c.white : c.surface3 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: over ? c.dark : c.ink }}>+ Add days</Text>
                  </Pressable>
                </View>
                <Pressable accessibilityRole="link" accessibilityLabel="Change the goal with a full reassessment" onPress={fullAssessment} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: c.line, marginTop: 2, paddingTop: 12 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 14.5, lineHeight: 20, color: c.accent }}>Change it with a full reassessment</Text>
                  <ChevronRight size={18} color={c.accent} />
                </Pressable>
              </Detail>
              <Detail title="Dietary habits" onEdit={() => setEdit('diet')}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Stat k="Diet preference" v={diet} />
                  <Stat k="Meals per day" v={meals} />
                </View>
              </Detail>
              <Detail title="Food and lifestyle" gap={14}>
                <View style={{ gap: 14 }}>
                  <Line first k="Disliked foods" onEdit={() => setEdit('dislikes')}>
                    <Chips items={dislikes.split(',').map((t) => t.trim()).filter((t) => t && !/^i like everything$/i.test(t))} empty="Likes everything" />
                  </Line>
                  <Line k="Lifestyle habits" onEdit={() => setEdit('habits')}>
                    <Chips items={habits} empty="None" />
                  </Line>
                  <Line k="Sleep duration" onEdit={() => setEdit('sleep')}>
                    <Text style={valueText}>{time(bed) + ' to ' + time(wake)}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{durationText(sleepMinutes(bed, wake))}</Text>
                  </Line>
                </View>
              </Detail>
              <Detail title="Injuries & diseases" onEdit={() => setEdit('injuries')}>
                <View style={{ gap: 14 }}>
                  <View style={{ gap: 6 }}>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>Injuries</Text>
                    <Chips items={injuryList} empty="None recorded" />
                  </View>
                  <View style={{ gap: 6, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 14 }}>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>Medical conditions</Text>
                    {medical.trim() ? <Text style={valueText}>{medical.trim()}</Text> : <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.muted }}>None recorded</Text>}
                  </View>
                </View>
              </Detail>
              <Detail title="Strength test" onEdit={() => setEdit('strength')}>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Stat k="Bench press, 5 reps" v={bench == null ? null : String(bench)} unit="kg" big />
                  <Stat k="Leg press, 5 reps" v={leg == null ? null : String(leg)} unit="kg" big />
                </View>
              </Detail>
            </>
          ) : (
            <View style={{ gap: 22 }}>
              <View style={{ alignItems: 'center', gap: 4, paddingTop: 4 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 32, letterSpacing: -0.6, color: c.ink }}>Next assessment</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 21, color: c.muted, textAlign: 'center' }}>{'When should ' + first + ' be assessed again?'}</Text>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10 }}>
                {NEXT_DAYS.map((d) => {
                  const on = nextDays === d;
                  return (
                    <Pressable key={d} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={d + ' days'} onPress={() => setNextDays(d)} style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{d + ' days'}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={{ gap: 8 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>Days from today</Text>
                <NumField key={nextDays ?? 'none'} label="Days from today" unit="Days" value={nextDays} onChange={setNextDays} lo={1} hi={365} placeholder="20" />
                {nextDays ? <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{'That is ' + new Date(Date.now() + nextDays * 86400000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + '.'}</Text> : null}
              </View>
              <View style={{ gap: 8 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>Add a note below for better understanding</Text>
                <NoteField value={note} onChangeText={setNote} placeholder="Write here..." accessibilityLabel="Note" />
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
      <PageHeader title="Reassessment" sub={m.name} close onBack={leave} />
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label={i === 0 ? 'Cancel' : 'Back'} kind="dark" height={56} flex onPress={back} />
          <Button label={last ? 'Save reassessment' : 'Next'} kind="white" height={56} flex style={{ flex: 1.6 }} onPress={next} />
        </View>
      </BottomAction>
      <Sheet visible={edit !== null} onClose={() => setEdit(null)}>
        <SheetTitle title={edit ? editTitle[edit] ?? 'Update' : 'Update'} onClose={() => setEdit(null)} />
        <View style={{ paddingHorizontal: 16, gap: 14, paddingBottom: 12 }}>
          {editBody()}
          <Button label="Save" kind="white" height={52} onPress={() => { setEdit(null); showToast('Updated'); }} />
        </View>
      </Sheet>
    </View>
  );
}
