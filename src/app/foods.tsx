import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Info, Plus, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { FOOD_CATS, FoodCat, addCustomFood, foodLibrary } from '@/mock/foods';
import { MacroText, macrosOfLib } from '@/components/DietParts';
import { useStore } from '@/state/store';
import { Button, Chip } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { RangeSlider } from '@/ui/RangeSlider';
import { goBack } from '@/ui/nav';

const K_MAX = 800, P_MAX = 60; // the top of the calories and protein sliders
type FoodFilters = { mark: 'any' | 'veg' | 'egg' | 'non'; kcal: [number, number]; protein: [number, number] };
const NO_FOOD_FILTERS: FoodFilters = { mark: 'any', kcal: [0, K_MAX], protein: [0, P_MAX] };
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
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [ff, setFf] = useState<FoodFilters>(NO_FOOD_FILTERS);
  const markOn = ff.mark !== 'any';
  const kcalOn = ff.kcal[0] > 0 || ff.kcal[1] < K_MAX;
  const protOn = ff.protein[0] > 0 || ff.protein[1] < P_MAX;
  const nff = [markOn, kcalOn, protOn].filter(Boolean).length;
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

  const list = foodLibrary.filter((x) => (cat === 'All' || x.cat === cat) && x.name.toLowerCase().includes(q.trim().toLowerCase()) && (ff.mark === 'any' || x.mark === ff.mark) && x.kcal >= ff.kcal[0] && x.kcal <= ff.kcal[1] && x.protein >= ff.protein[0] && x.protein <= ff.protein[1]);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 12, paddingHorizontal: 16, paddingBottom: 160, gap: 12 }}>
      <View style={{ gap: 12 }}>
        {isNew ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {MEAL_NAMES.map((n) => <Chip key={n} label={n} active={mealName === n} onPress={() => setMealName(n)} />)}
          </ScrollView>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, height: 52, borderRadius: 26, backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}>
            <Search size={18} color={c.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search foods" placeholderTextColor={c.muted} accessibilityLabel="Search foods" style={{ flex: 1, color: c.ink, fontFamily: font.geist400, fontSize: 15 }} />
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={nff ? 'Filters, ' + nff + ' on' : 'Filters'} onPress={() => setFiltersOpen(true)} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: nff ? c.white : c.fill, borderWidth: 1, borderColor: nff ? c.white : c.line, alignItems: 'center', justifyContent: 'center' }}>
            <SlidersHorizontal size={20} color={nff ? c.dark : c.ink} />
            {nff ? <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, color: c.white }}>{nff}</Text></View> : null}
          </Pressable>
        </View>
        {nff ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {[
              markOn ? { k: 'm', label: ff.mark === 'veg' ? 'Veg' : ff.mark === 'egg' ? 'Egg' : 'Non-veg', off: () => setFf((x) => ({ ...x, mark: 'any' })) } : null,
              kcalOn ? { k: 'k', label: ff.kcal[0] + '-' + ff.kcal[1] + ' kcal', off: () => setFf((x) => ({ ...x, kcal: [0, K_MAX] })) } : null,
              protOn ? { k: 'p', label: ff.protein[0] + '-' + ff.protein[1] + ' g protein', off: () => setFf((x) => ({ ...x, protein: [0, P_MAX] })) } : null,
            ].filter(Boolean).map((x) => (
              <Pressable key={x!.k} accessibilityRole="button" accessibilityLabel={'Remove filter, ' + x!.label} onPress={x!.off} hitSlop={6} style={{ height: 34, borderRadius: 17, paddingLeft: 14, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink }}>{x!.label}</Text>
                <X size={14} color={c.muted} />
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" accessibilityLabel="Clear all filters" onPress={() => setFf(NO_FOOD_FILTERS)} hitSlop={6} style={{ height: 34, paddingHorizontal: 6, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.accent }}>Clear all</Text>
            </Pressable>
          </View>
        ) : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {(['All', ...FOOD_CATS] as const).map((k) => <Chip key={k} label={k} active={cat === k} onPress={() => setCat(k)} />)}
        </ScrollView>
      </View>
        {list.map((x) => {
          const on = picked.includes(x.id);
          return (
            <View key={x.id} style={{ borderRadius: 18, backgroundColor: on ? c.accentFill : c.surface2, flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={x.name + ', ' + x.kcal + ' kcal'}
              onPress={() => setPicked((p) => (on ? p.filter((y) => y !== x.id) : [...p, x.id]))}
              style={{ flex: 1, minHeight: 76, paddingVertical: 8, paddingLeft: 14, paddingRight: 4, flexDirection: 'row', alignItems: 'center', gap: 12 }}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.mark === 'veg' ? c.good : x.mark === 'egg' ? c.amber : '#E5646B' }} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{x.name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{x.serving}</Text>
                {(() => { const m = macrosOfLib(x); return <MacroText p={m.p} c={m.c} f={m.f} size={12} plain />; })()}
              </View>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>{x.kcal} kcal</Text>
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 1.5, borderColor: c.chipLine, backgroundColor: on ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Check size={14} color={c.dark} strokeWidth={3} /> : null}
              </View>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={'Details of ' + x.name} onPress={() => router.push(('/food-detail?name=' + encodeURIComponent(x.name)) as never)} style={{ width: 44, height: 44, marginRight: 4, alignItems: 'center', justifyContent: 'center' }}>
              <Info size={18} color={c.muted} />
            </Pressable>
            </View>
          );
        })}
        {!list.length ? <Text style={{ textAlign: 'center', paddingTop: 24, fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>No food matches.</Text> : null}
        {q.trim() ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Add ' + q.trim() + ' as your own food'} onPress={() => { setName(q.trim()); setCreating(true); }} style={{ minHeight: 64, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, marginTop: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={c.ink} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{'Add “' + q.trim() + '”'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Can’t find it? Add it as your own food.</Text>
            </View>
          </Pressable>
        ) : null}
      </ScrollView>
      <PageHeader title={isNew ? 'Add a meal' : 'Add food'} close onBack={() => goBack('/plans')} />
      <BottomAction>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* adding your own food is a small round button beside the main one */}
        <Pressable accessibilityRole="button" accessibilityLabel="Add your own food" onPress={() => { setName(q.trim()); setCreating(true); }} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#2A303B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Plus size={24} color={c.ink} />
        </Pressable>
        <View style={{ flex: 1, borderRadius: 28, backgroundColor: c.bg }}>
          <Button label={picked.length ? 'Add ' + picked.length + (picked.length === 1 ? ' food' : ' foods') : 'Pick foods to add'} height={56} disabled={!picked.length} onPress={done} />
        </View>
      </View>
      </BottomAction>
      <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)}>
        <SheetTitle title="Filter food" sub={list.length + (list.length === 1 ? ' food matches' : ' foods match')} onClose={() => setFiltersOpen(false)} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 22, paddingBottom: 12 }}>
          <View style={{ gap: 10 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([['any', 'Any'], ['veg', 'Veg'], ['egg', 'Egg'], ['non', 'Non-veg']] as const).map(([k, label]) => {
                const on = ff.mark === k;
                return (
                  <Pressable key={k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={() => setFf((x) => ({ ...x, mark: k }))} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                    <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <RangeSlider label="Calories" min={0} max={K_MAX} step={10} unit="kcal" value={ff.kcal} onChange={(v) => setFf((x) => ({ ...x, kcal: v }))} />
          <RangeSlider label="Protein" min={0} max={P_MAX} step={1} unit="g" value={ff.protein} onChange={(v) => setFf((x) => ({ ...x, protein: v }))} />
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 8 }}>
          <View style={{ flex: 1 }}><Button label="Clear" kind="dark" height={56} onPress={() => setFf(NO_FOOD_FILTERS)} /></View>
          <View style={{ flex: 1.6 }}><Button label={'Show ' + list.length + (list.length === 1 ? ' food' : ' foods')} kind="white" height={56} onPress={() => setFiltersOpen(false)} /></View>
        </View>
      </Sheet>
    </View>
  );
}
