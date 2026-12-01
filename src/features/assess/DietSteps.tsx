import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Carrot, CakeSlice, Check, Cigarette, CupSoda, Drumstick, Egg, Fish, Hamburger, Cookie, Salad, Sprout, Wine, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Caps, Heading, UnitPill } from './parts';

// The diet part of the assessment, from the Figma: an intro, then lifestyle habits, dietary preferences with meals a day, allergies and medical conditions, and the foods the client dislikes.
type X = Record<string, any>;
type P = { x: X; set: (k: string, v: any) => void; name: string };
type Icon = React.ComponentType<{ size?: number; color?: string }>;

const tap = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };
const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((i) => i !== v) : [...list, v]);

const IconTile = ({ Icon, on }: { Icon: Icon; on?: boolean }) => (
  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
    <Icon size={20} color={on ? c.white : c.muted} />
  </View>
);

/** The page that opens the diet part: what is coming as four numbered stops, and who uses the answers. (The plate illustration is saved as FoodPlateHero in src/ui.) */
export function DietIntroStep({ name }: { name: string }) {
  const stops: { t: string; s: string }[] = [
    { t: 'Lifestyle habits', s: 'Sweet tooth, snacks, smoking and more' },
    { t: 'Dietary preferences', s: 'Veg or not, and meals a day' },
    { t: 'Allergies and conditions', s: 'Food allergies, medical conditions' },
    { t: 'Foods ' + name + ' dislikes', s: 'So the plan leaves them out' },
  ];
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Diet assessment" sub={'A few questions about how ' + name + ' eats. Coach Vikram builds the diet plan from them.'} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {['4 short pages', 'About 2 minutes', 'Skip what you do not know'].map((t) => (
          <View key={t} style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: c.surface2 }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{t}</Text>
          </View>
        ))}
      </View>
      <View style={{ gap: 14 }}>
        <Caps t="What we will ask" />
        <View>
          {stops.map((r, i) => (
            <View key={r.t} style={{ flexDirection: 'row', gap: 14, minHeight: 64 }}>
              <View style={{ alignItems: 'center', width: 30 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 18, color: c.dark }}>{i + 1}</Text>
                </View>
                {i < stops.length - 1 ? <View style={{ flex: 1, width: 2, marginVertical: 4, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.22)' }} /> : null}
              </View>
              <View style={{ flex: 1, paddingBottom: 16 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{r.t}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{r.s}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const HABITS: { k: string; Icon: Icon }[] = [
  { k: 'Has a sweet tooth', Icon: CakeSlice },
  { k: 'Smokes', Icon: Cigarette },
  { k: 'Consumes alcohol', Icon: Wine },
  { k: 'Drinks too much soda', Icon: CupSoda },
  { k: 'Likes junk food', Icon: Hamburger },
  { k: 'Enjoys midnight snacks', Icon: Cookie },
  { k: 'Follows a healthy diet', Icon: Salad },
];

export function LifestyleStep({ x, set, name }: P) {
  const list: string[] = x.lifestyle ?? [];
  return (
    <View style={{ gap: 20 }}>
      <Heading title="Lifestyle habits" sub={'Pick all that fit ' + name + '. No right answers, this only helps the plan.'} />
      <View accessibilityLabel="Lifestyle habits" style={{ gap: 10 }}>
        {HABITS.map(({ k, Icon }) => {
          const on = list.includes(k);
          return (
            <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={k} onPress={() => { tap(); set('lifestyle', toggleIn(list, k)); }} style={{ minHeight: 64, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.white : c.line }}>
              <IconTile Icon={Icon} on={on} />
              <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15.5, lineHeight: 22, color: c.ink }}>{k}</Text>
              <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>{on ? <Check size={15} color={c.dark} strokeWidth={3} /> : null}</View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const TYPES: { k: string; Icon: Icon }[] = [
  { k: 'Vegetarian', Icon: Carrot },
  { k: 'Eggetarian', Icon: Egg },
  { k: 'Non-veg', Icon: Drumstick },
  { k: 'Vegan', Icon: Sprout },
  { k: 'Pescatarian', Icon: Fish },
];

export function DietPrefStep({ x, set, name }: P) {
  const meals: number | null = x.mealsDay ?? null;
  return (
    <View style={{ gap: 26 }}>
      <Heading title="Dietary preferences" sub={'What ' + name + ' eats. Coach Vikram builds the diet plan from this.'} />
      <View accessibilityRole="radiogroup" accessibilityLabel="Diet type" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {TYPES.map(({ k, Icon }) => {
          const on = x.dietType === k;
          return (
            <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={k} onPress={() => { tap(); set('dietType', k); }} style={{ width: '48.4%', minHeight: 72, borderRadius: 20, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.white : c.line }}>
              <IconTile Icon={Icon} on={on} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{k}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 12 }}>
        <View style={{ gap: 2 }}>
          <Caps t="Meals per day" />
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'How many meals ' + name + ' takes in a day.'}</Text>
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Meals per day" style={{ flexDirection: 'row', gap: 10 }}>
          {[1, 2, 3, 4, 5].map((n) => {
            const on = meals === n;
            return (
              <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={n + (n === 1 ? ' meal' : ' meals')} onPress={() => { tap(); set('mealsDay', n); }} style={{ flex: 1, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: on ? c.dark : c.ink }}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: meals === 6 }} accessibilityLabel="More than 5 meals" onPress={() => { tap(); set('mealsDay', 6); }} style={{ height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: meals === 6 ? c.white : c.surface2 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: meals === 6 ? c.dark : c.ink }}>More than 5</Text>
        </Pressable>
      </View>
    </View>
  );
}

const ALLERGIES = ['Dairy', 'Gluten', 'Nuts', 'Egg', 'Fish', 'Paprika', 'Milk', 'Soy', 'Wheat', 'Shellfish'];
const ALLERGIES_MORE = ['Sesame', 'Mustard', 'Corn', 'Chocolate', 'Strawberry', 'Tomato', 'Peas', 'Lentils'];
const CONDITIONS = ['Diabetes', 'Hypertension', 'Thyroid', 'PCOS', 'Cholesterol', 'Asthma', 'Heart condition', 'Kidney issues'];
const CONDITIONS_MORE = ['Fatty liver', 'Anaemia', 'Arthritis', 'IBS', 'Acid reflux'];

const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{label}</Text>
  </Pressable>
);

const OutlineBtn = ({ label, onPress, small }: { label: string; onPress: () => void; small?: boolean }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ height: small ? 40 : 52, paddingHorizontal: small ? 16 : 20, borderRadius: small ? 20 : 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.chipLine }}>
    <Text style={{ fontFamily: font.geist600, fontSize: small ? 13 : 15, lineHeight: 21, color: c.ink }}>{label}</Text>
  </Pressable>
);

export function AllergyStep({ x, set, name }: P) {
  const [tab, setTab] = useState<'allergy' | 'condition'>('allergy');
  const [all, setAll] = useState(false);
  const key = tab === 'allergy' ? 'allergies' : 'conditions';
  const none = tab === 'allergy' ? 'allergyNone' : 'condNone';
  const picked: string[] = x[key] ?? [];
  const base = tab === 'allergy' ? ALLERGIES : CONDITIONS;
  const more = tab === 'allergy' ? ALLERGIES_MORE : CONDITIONS_MORE;
  const options = all ? [...base, ...more] : base;
  const pick = (v: string) => { set(key, toggleIn(picked, v)); set(none, false); };
  return (
    <View style={{ gap: 20 }}>
      <Heading title="Allergies and diseases" sub={'Mention any food allergies or medical conditions ' + name + ' has.'} />
      <UnitPill label="Allergies or conditions" value={tab} onChange={(v) => { setTab(v); setAll(false); }} options={[{ value: 'allergy', label: 'Food allergies' }, { value: 'condition', label: 'Medical conditions' }]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Caps t={all ? 'All' : 'Most common'} />
        <OutlineBtn small label={all ? 'Show less' : 'See all'} onPress={() => setAll((v) => !v)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => <Chip key={o} label={o} on={picked.includes(o)} onPress={() => pick(o)} />)}
      </View>
      {picked.length ? (
        <View style={{ gap: 8 }}>
          <Caps t="Selected" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {picked.map((o) => (
              <Pressable key={o} accessibilityRole="button" accessibilityLabel={'Remove ' + o} onPress={() => pick(o)} style={{ height: 36, paddingLeft: 14, paddingRight: 10, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.accentFill }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: c.accent }}>{o}</Text>
                <X size={14} color={c.accent} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <OutlineBtn label={x[none] ? 'Marked as none' : tab === 'allergy' ? 'Has no food allergies' : 'Has no medical conditions'} onPress={() => { set(key, []); set(none, !x[none]); }} />
    </View>
  );
}

const SUGGEST = ['Avocado', 'Mushroom', 'Brinjal', 'Bitter gourd', 'Paneer', 'Fish'];

export function DislikesStep({ x, set, name }: P) {
  const list: string[] = x.dislikes ?? [];
  const [text, setText] = useState('');
  const add = (raw: string) => {
    const v = raw.trim().replace(/^./, (ch) => ch.toUpperCase());
    if (!v || list.some((i) => i.toLowerCase() === v.toLowerCase())) { setText(''); return; }
    set('dislikes', [...list, v]); set('dislikeNone', false); setText('');
  };
  return (
    <View style={{ gap: 20 }}>
      <Heading title="Disliked foods" sub={'The plan leaves out what ' + name + ' does not like. Type a food and press enter.'} />
      <View style={{ minHeight: 120, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, padding: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignContent: 'flex-start' }}>
        {list.map((o) => (
          <Pressable key={o} accessibilityRole="button" accessibilityLabel={'Remove ' + o} onPress={() => set('dislikes', list.filter((i) => i !== o))} style={{ height: 36, paddingLeft: 14, paddingRight: 10, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.accentFill }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: c.accent }}>{o}</Text>
            <X size={14} color={c.accent} />
          </Pressable>
        ))}
        <TextInput value={text} onChangeText={(t) => (t.endsWith(',') ? add(t.slice(0, -1)) : setText(t))} onSubmitEditing={() => add(text)} blurOnSubmit={false} returnKeyType="done" placeholder={list.length ? '' : 'Type a food'} placeholderTextColor={c.muted} accessibilityLabel="Add a disliked food" style={{ minWidth: 110, height: 36, color: c.ink, fontFamily: font.geist400, fontSize: 15, outlineStyle: 'none' } as never} />
      </View>
      <View style={{ gap: 8 }}>
        <Caps t="Common dislikes" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SUGGEST.filter((s) => !list.includes(s)).map((s) => <Chip key={s} label={s} on={false} onPress={() => add(s)} />)}
        </View>
      </View>
      <OutlineBtn label={x.dislikeNone ? 'Marked as likes everything' : 'Likes everything'} onPress={() => { set('dislikes', []); set('dislikeNone', !x.dislikeNone); }} />
    </View>
  );
}
