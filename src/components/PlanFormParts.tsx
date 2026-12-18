import React, { useState } from 'react';
import { haptic } from '@/ui/haptic';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Field, NoteField } from '@/ui/Field';
import { StopSlider } from '@/components/StopSlider';
import { ContextMenu } from '@/ui/ContextMenu';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { Button } from '@/ui/primitives';

// The parts the two plan forms share: Draft with AI (app/draft.tsx) and Create by hand (app/new-plan.tsx).
// A field that both forms have is drawn by the same component, so it looks and behaves the same in both.

export function Label({ children, value, hint, tint }: { children: string; value?: string; hint?: string; tint?: string }) {
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{children}</Text>
        {value ? <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: tint ?? c.accent }}>{value}</Text> : null}
      </View>
      {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{hint}</Text> : null}
    </View>
  );
}

export function Head({ kicker, title, sub, tint, kickerIcon }: { kicker?: string; title: string; sub?: string; tint?: string; kickerIcon?: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      {kicker ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {kickerIcon}
          <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 19, color: tint ?? c.accent }}>{kicker}</Text>
        </View>
      ) : null}
      <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{title}</Text>
      {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{sub}</Text> : null}
    </View>
  );
}

const NoIcon = () => <View style={{ width: 20, height: 20 }} />;
// the unit beside a number: Days, Weeks, Months or Years. A field-sized button that opens a small glass menu under it.
export function UnitDropdown({ value, options, onChange, label }: { value: string; options: string[]; onChange: (v: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ width: 128, zIndex: open ? 60 : 0 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + value} accessibilityState={{ expanded: open }} onPress={() => setOpen((o) => !o)} style={{ height: 56, borderRadius: 28, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{value}</Text>
        <ChevronDown size={18} color={c.muted} />
      </Pressable>
      {open ? <Pressable accessibilityLabel="Close menu" onPress={() => setOpen(false)} style={{ position: 'absolute', top: -2000, bottom: -2000, left: -2000, right: -2000, zIndex: 50 }} /> : null}
      {open ? <ContextMenu width={152} style={{ right: 0, top: 64, zIndex: 70 }} items={options.map((o) => ({ label: o, Icon: o === value ? Check : NoIcon, onPress: () => { onChange(o); setOpen(false); } }))} /> : null}
    </View>
  );
}
export const UNIT_DAYS: Record<string, number> = { Days: 1, Weeks: 7, Months: 30, Years: 365 };

// minus, the number, plus
export function Stepper({ label, value, unit, onMinus, onPlus, canMinus = true, canPlus = true, hint }: { label: string; value: string; unit?: string; onMinus: () => void; onPlus: () => void; canMinus?: boolean; canPlus?: boolean; hint?: string }) {
  const Btn = ({ I, on, press, name }: { I: typeof Plus; on: boolean; press: () => void; name: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' ' + label} accessibilityState={{ disabled: !on }} disabled={!on} onPress={() => { haptic.pick(); press(); }} hitSlop={4} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.35 }}>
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

/** A number with its unit beside it (Days, Weeks...): the repetition cycle and the plan length. */
export function NumberUnit({ label, hint, value, onChange, unit, onUnit, options, placeholder, z = 0 }: { label: string; hint?: string; value: string; onChange: (v: string) => void; unit: string; onUnit: (v: string) => void; options: string[]; placeholder: string; z?: number }) {
  return (
    <View style={{ zIndex: z }}>
      <Label hint={hint}>{label}</Label>
      {options.length === 1 ? (
        <Field solid round value={value} onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder={placeholder} accessibilityLabel={label + ', in ' + options[0].toLowerCase()} trailing={<Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{options[0]}</Text>} />
      ) : (
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field solid round value={value} onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder={placeholder} accessibilityLabel={label} />
        </View>
        <UnitDropdown label={label + ' unit'} value={unit} options={options} onChange={onUnit} />
      </View>
      )}
    </View>
  );
}

/** Training days as chips, one on at a time. */
export function TrainingDays({ value, options, onChange, valueText, hint, dailyAt }: { value: number; options: number[]; onChange: (n: number) => void; valueText?: string; hint?: string; dailyAt?: number }) {
  return (
    <View>
      <Label value={valueText} hint={hint}>Training days</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((n) => {
          const sel = n === value;
          return (
            <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={n === dailyAt ? 'Daily' : n + (n === 1 ? ' training day' : ' training days')} onPress={() => onChange(n)} style={{ height: 44, minWidth: 52, borderRadius: 22, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{n === dailyAt ? 'Daily' : n + 'X'}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export const ACTIVITY = ['Sedentary', 'Lightly active', 'Moderate', 'Very active', 'Highly active'];

/** How active the person is day to day: a slider with five stops. In every plan form, workout or diet. */
export function ActivityLevel({ value, onChange }: { value: number; onChange: (i: number) => void }) {
  return (
    <View>
      <Label value={ACTIVITY[value]}>Activity level</Label>
      <StopSlider name="Activity level" stops={ACTIVITY} value={value} onChange={onChange} />
    </View>
  );
}

export const FOODPREF = ['Veg', 'Eggetarian', 'Non-veg', 'Vegan'];
export const ALLERGENS = ['Peanuts', 'Soya', 'Dairy', 'Gluten', 'Eggs', 'Shellfish'];
export const CONDITIONS = ['Diabetes', 'Hypertension', 'Thyroid', 'PCOS', 'Cholesterol'];
export const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

// a chip in a single scrolling row (more than one can be on)
export function Chips({ items, on, onPick, wrap }: { items: string[]; on: string[]; onPick: (v: string) => void; wrap?: boolean }) {
  const chip = (x: string) => {
    const sel = on.includes(x);
    return (
      <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => onPick(x)} style={{ height: 44, borderRadius: 22, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{x}</Text>
      </Pressable>
    );
  };
  // wrap: the chips run onto the next line instead of scrolling sideways
  if (wrap) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items.map(chip)}</View>;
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



/** Food preference: one or more, and at least one stays on. */
export function FoodPreference({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <View>
      <Label>Food preference</Label>
      <Chips items={FOODPREF} on={value} onPick={(v) => onChange(value.length === 1 && value[0] === v ? value : toggle(value, v))} />
    </View>
  );
}

/** The last diet step: allergic foods, medical conditions and a note. Every part can be left empty. */
export function DietHealth({ allergens, onAllergens, conditions, onConditions, conditionText, onConditionText, notes, onNotes, showNote = true }: { allergens: string[]; onAllergens: (v: string[]) => void; conditions: string[]; onConditions: (v: string[]) => void; conditionText: string; onConditionText: (v: string) => void; notes: string; onNotes: (v: string) => void; /** Create by hand has no note. */ showNote?: boolean }) {
  return (
    <>
      <View>
        <Label>Allergic foods</Label>
        <Chips items={ALLERGENS} on={allergens} onPick={(v) => onAllergens(toggle(allergens, v))} />
      </View>
      <View>
        <Label>Medical conditions</Label>
        <Chips items={CONDITIONS} on={conditions} onPick={(v) => onConditions(toggle(conditions, v))} />
        <View style={{ marginTop: 12 }}><Field solid value={conditionText} onChangeText={(v) => onConditionText(v.slice(0, 120))} placeholder="Other medical condition" accessibilityLabel="Other medical condition" maxLength={120} /></View>
      </View>
      {showNote ? <View>
        <Label>Additional note</Label>
        <NoteField value={notes} onChangeText={onNotes} placeholder="Optional. For example no onion or garlic" accessibilityLabel="Additional note" maxLength={300} minHeight={96} />
      </View> : null}
    </>
  );
}

// ---- when a workout starts and how long it takes ----
// A workout is a start time and a length, in minutes. The "Time" row of each workout opens a sheet with scroll wheels: hour, minute, AM or PM, and the length.
export type TimeRange = { from: number; to: number };
export const defaultTimes = (twice: boolean): TimeRange[] => (twice ? [{ from: 7 * 60, to: 8 * 60 }, { from: 18 * 60, to: 19 * 60 }] : [{ from: 18 * 60, to: 19 * 60 }]);
const clock = (m: number) => { const h = Math.floor(m / 60) % 24; return String(h % 12 || 12).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
export const rangeText = (t: TimeRange) => clock(t.from) + ' to ' + clock(t.to);
const lengthText = (m: number) => (m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr' + (m % 60 ? ' ' + (m % 60) + ' min' : ''));
const LENGTHS = [30, 45, 50, 60, 75, 90, 105, 120];
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const ROW = 44;
const ROWS = 7; // three rows above and three below the chosen one

// The same clock wheels as the quiet hours picker in Profile: the row in the middle is the chosen one, it settles on a row when the scrolling stops.
function Wheel({ items, index, onIndex, label, width }: { items: string[]; index: number; onIndex: (i: number) => void; label: string; width: number }) {
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => { const t = setTimeout(() => ref.current?.scrollTo({ y: index * ROW, animated: false }), 30); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const settle = (y: number) => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(y / ROW)));
    ref.current?.scrollTo({ y: i * ROW, animated: true });
    if (i !== index) { haptic.pick(); onIndex(i); }
  };
  return (
    <View accessibilityLabel={label} style={{ width, height: ROW * ROWS }}>
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={(e) => { const y = e.nativeEvent.contentOffset.y; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => settle(y), 110); }}
        contentContainerStyle={{ paddingVertical: ROW * 3 }}
      >
        {items.map((t, i) => (
          <Pressable key={t + i} accessibilityRole="button" accessibilityState={{ selected: i === index }} accessibilityLabel={label + ' ' + t} onPress={() => { ref.current?.scrollTo({ y: i * ROW, animated: true }); haptic.pick(); onIndex(i); }} style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: i === index ? font.geist600 : font.geist500, fontSize: 22, lineHeight: 30, color: i === index ? c.ink : c.muted, opacity: i === index ? 1 : 0.55 }}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function TimeRow({ title, value, onChange }: { title: string; value: TimeRange; onChange: (t: TimeRange) => void }) {
  const [open, setOpen] = useState(false);
  const len = value.to - value.from;
  const split = (m: number) => { const h24 = Math.floor(m / 60) % 24; return { h: (h24 % 12 || 12) - 1, mi: m % 60, pm: h24 >= 12 ? 1 : 0 }; };
  const [st, setSt] = useState(split(value.from));
  const [li, setLi] = useState(Math.max(0, LENGTHS.indexOf(len) >= 0 ? LENGTHS.indexOf(len) : LENGTHS.indexOf(60)));
  const openIt = () => { setSt(split(value.from)); setLi(LENGTHS.indexOf(len) >= 0 ? LENGTHS.indexOf(len) : LENGTHS.indexOf(60)); setOpen(true); };
  const done = () => {
    const from = (((st.h + 1) % 12) + (st.pm ? 12 : 0)) * 60 + st.mi;
    onChange({ from, to: from + LENGTHS[li] });
    setOpen(false);
  };
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + rangeText(value) + ', ' + lengthText(len) + ', change'} onPress={openIt} style={{ minHeight: 68, borderRadius: 28, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingLeft: 20, paddingRight: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{title}</Text>
          <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{rangeText(value)}</Text>
        </View>
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{lengthText(len)}</Text>
        <ChevronDown size={18} color={c.muted} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <SheetTitle title={title} sub="Choose the start time and how long" onClose={() => setOpen(false)} />
        <View style={{ alignItems: 'center', justifyContent: 'center', height: ROW * ROWS, marginBottom: 16 }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, top: ROW * 3, height: ROW, borderRadius: 14, backgroundColor: c.surface2 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Wheel label="Hour" items={HOURS} index={st.h} onIndex={(i) => setSt((x) => ({ ...x, h: i }))} width={80} />
            <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 30, color: c.ink }}>:</Text>
            <Wheel label="Minute" items={MINUTES} index={st.mi} onIndex={(i) => setSt((x) => ({ ...x, mi: i }))} width={80} />
            <Wheel label="am or pm" items={['am', 'pm']} index={st.pm} onIndex={(i) => setSt((x) => ({ ...x, pm: i }))} width={80} />
          </View>
          <LinearGradient pointerEvents="none" colors={['#14161A', 'rgba(20,22,26,0.85)', 'rgba(20,22,26,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ROW * 3 - 6 }} />
          <LinearGradient pointerEvents="none" colors={['rgba(20,22,26,0)', 'rgba(20,22,26,0.85)', '#14161A']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ROW * 3 - 6 }} />
        </View>
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <Label value={lengthText(LENGTHS[li])}>How long</Label>
          <Chips wrap items={LENGTHS.map(lengthText)} on={[lengthText(LENGTHS[li])]} onPick={(v) => setLi(LENGTHS.map(lengthText).indexOf(v))} />
        </View>
        <View style={{ padding: 16 }}>
          <Button label="Done" kind="white" height={56} onPress={done} />
        </View>
      </Sheet>
    </>
  );
}

/** Once a day: one workout. Twice a day: Workout one and Workout two. */
/** nested: the workouts sit inside a Sessions section, so they sit close together; on their own they are a section. The name of each workout is a caption inside its field. */
export function WorkoutTimes({ twice, value, onChange, nested }: { twice: boolean; value: TimeRange[]; onChange: (v: TimeRange[]) => void; nested?: boolean }) {
  const one = value[0] ?? defaultTimes(false)[0];
  const two = value[1] ?? defaultTimes(true)[1];
  return (
    <View style={{ gap: nested ? 16 : 28 }}>
      <TimeRow title={twice ? 'Workout 1' : 'Workout time'} value={one} onChange={(t) => onChange(twice ? [t, two] : [t])} />
      {twice ? <TimeRow title="Workout 2" value={two} onChange={(t) => onChange([one, t])} /> : null}
    </View>
  );
}
