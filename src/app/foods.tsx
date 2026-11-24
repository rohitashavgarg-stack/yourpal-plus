import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { FOOD_CATS, FoodCat, addCustomFood, foodLibrary } from '@/mock/foods';
import { useStore } from '@/state/store';
import { Button, Chip } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { SheetTitle } from '@/ui/Overlays';
import { goBack } from '@/ui/nav';

const MEAL_NAMES = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
const MARKS: { k: 'veg' | 'egg' | 'non'; label: string }[] = [
  { k: 'veg', label: 'Veg' },
  { k: 'egg', label: 'Egg' },
  { k: 'non', label: 'Non-veg' },
];

// The food library as a full page (a cross page: it comes up from the bottom and the cross closes it).
// A small plus beside the search adds a food of your own to the library.
export default function Foods() {
  const { meal } = useLocalSearchParams<{ meal?: string }>();
  const isNew = meal === 'new';
  const ins = useSafeAreaInsets();
  const { pickerCb, showToast } = useStore();
  const [mealName, setMealName] = useState('Breakfast');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<FoodCat | 'All'>('All');
  const [picked, setPicked] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [, bump] = useState(0);
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [mark, setMark] = useState<'veg' | 'egg' | 'non'>('veg');
  const [newCat, setNewCat] = useState<FoodCat>('Mains');

  const done = () => {
    goBack('/plans');
    if (pickerCb.current) pickerCb.current(picked, mealName);
  };

  if (creating)
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: Math.max(ins.top, 0) + 12 }}>
        <SheetTitle title="Add your own food" sub="It joins your food library and is picked for this plan." onClose={() => setCreating(false)} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 16, paddingBottom: Math.max(ins.bottom, 12) + 24 }}>
          <Field solid value={name} onChangeText={setName} placeholder="Food, for example Paneer bhurji" accessibilityLabel="Food name" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Field solid value={kcal} onChangeText={(v) => setKcal(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="Calories" accessibilityLabel="Calories" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>kcal</Text>} />
            </View>
            <View style={{ flex: 1 }}>
              <Field solid value={protein} onChangeText={(v) => setProtein(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="Protein" accessibilityLabel="Protein in grams" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 15, color: c.muted }}>g</Text>} />
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Type</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {MARKS.map((m) => {
                const on = mark === m.k;
                return (
                  <Pressable key={m.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={m.label} onPress={() => setMark(m.k)} style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: on ? c.white : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{m.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Group</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              {FOOD_CATS.map((k) => <Chip key={k} label={k} active={newCat === k} onPress={() => setNewCat(k)} />)}
            </ScrollView>
          </View>
          <Button
            label="Add and pick it"
            height={56}
            disabled={!name.trim() || !kcal}
            onPress={() => {
              const f = addCustomFood({ name: name.trim(), kcal: Math.min(parseInt(kcal, 10), 3000), protein: parseInt(protein || '0', 10), mark, cat: newCat });
              setPicked((p) => [...p, f.id]);
              setName('');
              setKcal('');
              setProtein('');
              setCreating(false);
              setCat('All');
              bump((n) => n + 1);
              showToast(f.name + ' added to your library');
            }}
          />
        </ScrollView>
      </View>
    );

  const list = foodLibrary.filter((x) => (cat === 'All' || x.cat === cat) && x.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: Math.max(ins.top, 0) + 12 }}>
      <SheetTitle title={isNew ? 'Add a meal' : 'Add food'} onClose={() => goBack('/plans')} />
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        {isNew ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {MEAL_NAMES.map((n) => <Chip key={n} label={n} active={mealName === n} onPress={() => setMealName(n)} />)}
          </ScrollView>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Field solid value={q} onChangeText={setQ} placeholder="Search foods" accessibilityLabel="Search foods" />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Add your own food" onPress={() => { setName(q.trim()); setCreating(true); }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={20} color={c.ink} />
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {(['All', ...FOOD_CATS] as const).map((k) => <Chip key={k} label={k} active={cat === k} onPress={() => setCat(k)} />)}
        </ScrollView>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 12 }}>
        {list.map((x) => {
          const on = picked.includes(x.id);
          return (
            <Pressable
              key={x.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={x.name + ', ' + x.kcal + ' kcal'}
              onPress={() => setPicked((p) => (on ? p.filter((y) => y !== x.id) : [...p, x.id]))}
              style={{ minHeight: 64, borderRadius: 18, backgroundColor: on ? c.accentFill : c.surface2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.mark === 'veg' ? c.good : x.mark === 'egg' ? c.amber : '#E5646B' }} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{x.name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{x.serving}, {x.protein} g protein</Text>
              </View>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>{x.kcal} kcal</Text>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 1.5, borderColor: c.chipLine, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Check size={14} color={c.dark} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
        {!list.length ? <Text style={{ textAlign: 'center', paddingVertical: 30, fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>No food matches. Tap the plus to add your own.</Text> : null}
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 12) + 12 }}>
        <Button label={picked.length ? 'Add ' + picked.length + (picked.length === 1 ? ' food' : ' foods') : 'Pick foods to add'} height={56} disabled={!picked.length} onPress={done} />
      </View>
    </View>
  );
}
