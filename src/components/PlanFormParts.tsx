import React, { useState } from 'react';
import { haptic } from '@/ui/haptic';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Field, NoteField } from '@/ui/Field';
import { StopSlider } from '@/components/StopSlider';
import { ContextMenu } from '@/ui/ContextMenu';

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
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field solid round value={value} onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder={placeholder} accessibilityLabel={label} />
        </View>
        <UnitDropdown label={label + ' unit'} value={unit} options={options} onChange={onUnit} />
      </View>
    </View>
  );
}

/** Training days as chips, one on at a time. */
export function TrainingDays({ value, options, onChange, valueText, hint }: { value: number; options: number[]; onChange: (n: number) => void; valueText?: string; hint?: string }) {
  return (
    <View>
      <Label value={valueText} hint={hint}>Training days</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((n) => {
          const sel = n === value;
          return (
            <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={n + (n === 1 ? ' training day' : ' training days')} onPress={() => onChange(n)} style={{ height: 44, minWidth: 52, borderRadius: 22, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{String(n)}</Text>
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
export function Chips({ items, on, onPick }: { items: string[]; on: string[]; onPick: (v: string) => void }) {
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
