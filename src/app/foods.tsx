import React, { useCallback, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Minus, Plus, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { haptic } from '@/ui/haptic';
import { FoodMark } from '@/ui/FoodMark';
import { c, font } from '@/theme/tokens';
import { FOOD_CATS, FoodCat, fmtQty, foodLibrary, qtyOf } from '@/mock/foods';
import { created } from '@/mock/created';
import { MacroText, macrosOfLib } from '@/components/DietParts';
import { useStore } from '@/state/store';
import { Button, Chip } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { ChoiceList, FilterSheet } from '@/components/FilterSheet';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { RangeSlider } from '@/ui/RangeSlider';
import { goBack } from '@/ui/nav';
import { GlassBox, LiquidSurface } from '@/ui/Glass';
import { dismissKeyboardOnOutsideTouch } from '@/ui/keyboard';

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
  const { meal, replace } = useLocalSearchParams<{ meal?: string; replace?: string }>();
  const isNew = meal === 'new';
  const ins = useSafeAreaInsets();
  const { pickerCb, showToast } = useStore();
  const [mealName, setMealName] = useState('Breakfast');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<FoodCat | 'All'>('All');
  const [picked, setPicked] = useState<string[]>([]);
  const [por, setPor] = useState<Record<string, number>>({}); // how much of the usual serving, by food: 1 is as listed
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [ff, setFf] = useState<FoodFilters>(NO_FOOD_FILTERS);
  const markOn = ff.mark !== 'any';
  const kcalOn = ff.kcal[0] > 0 || ff.kcal[1] < K_MAX;
  const protOn = ff.protein[0] > 0 || ff.protein[1] < P_MAX;
  const nff = [markOn, kcalOn, protOn].filter(Boolean).length;
  const [, bump] = useState(0);
  // a food made on the Create food page comes back picked
  useFocusEffect(useCallback(() => {
    const id = created.food;
    if (!id) return;
    created.food = null;
    setPicked((p) => (p.includes(id) ? p : [...p, id]));
    setCat('All');
    setQ('');
    bump((n) => n + 1);
  }, []));
  const createOwn = () => router.push(('/food-new?name=' + encodeURIComponent(q.trim()) + (cat !== 'All' ? '&cat=' + encodeURIComponent(cat) : '')) as never);

  const done = () => {
    goBack('/plans');
    if (pickerCb.current) pickerCb.current(picked, mealName, por);
  };

  const list = foodLibrary.filter((x) => (cat === 'All' || x.cat === cat) && x.name.toLowerCase().includes(q.trim().toLowerCase()) && (ff.mark === 'any' || x.mark === ff.mark) && x.kcal >= ff.kcal[0] && x.kcal <= ff.kcal[1] && x.protein >= ff.protein[0] && x.protein <= ff.protein[1]);
  return (
    <View onStartShouldSetResponderCapture={dismissKeyboardOnOutsideTouch} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 12, paddingHorizontal: 16, paddingBottom: 160, gap: 12 }}>
      <View style={{ gap: 12 }}>
        {isNew ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {MEAL_NAMES.map((n) => <Chip key={n} label={n} active={mealName === n} onPress={() => setMealName(n)} />)}
          </ScrollView>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <GlassBox radius={26} tint="rgba(255,255,255,0.1)" style={{ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}>
            <View style={{ zIndex: 2 }}><Search size={18} color={c.muted} /></View>
            <TextInput value={q} onChangeText={setQ} placeholder="Search foods" placeholderTextColor={c.muted} accessibilityLabel="Search foods" returnKeyType="search" onSubmitEditing={() => Keyboard.dismiss()} style={{ flex: 1, color: c.ink, fontFamily: font.geist400, fontSize: 15 }} />
            {q ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8} onPress={() => { setQ(''); }} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', zIndex: 2 }}>
                <X size={15} color={c.ink} strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </GlassBox>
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
          const q = qtyOf(x.serving);
          const m = por[x.id] ?? 1;
          const kcal = Math.round(x.kcal * m);
          const lib = macrosOfLib(x);
          const toggle = () => setPicked((p) => (on ? p.filter((y) => y !== x.id) : [...p, x.id]));
          // hold a card for the details of the food, where the pencil edits it
          const details = () => { haptic.open(); router.push(('/food-detail?name=' + encodeURIComponent(x.name)) as never); };
          const go = (n: number) => { if (!q) return; const v = Math.min(q.max, Math.max(q.step, Math.round(n * 100) / 100)); if (v !== q.n * m) setPor((o) => ({ ...o, [x.id]: v / q.n })); };
          const cur = q ? Math.round(q.n * m * 100) / 100 : 0;
          return (
            <Pressable
              key={x.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={x.name + ', ' + (q ? fmtQty(cur, q.word) : x.serving) + ', ' + kcal + ' kcal'}
              accessibilityHint="Hold for details"
              onPress={toggle}
              onLongPress={details}
              delayLongPress={350}
              style={{ borderRadius: 18, backgroundColor: c.surface2, paddingVertical: 12, paddingLeft: 14, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={{ flex: 1, gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <FoodMark type={x.mark} size={13} />
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{x.name}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  {q ? (
                    <View style={{ height: 40, borderRadius: 20, borderWidth: 1, borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, gap: 4 }}>
                      <Pressable accessibilityRole="button" accessibilityLabel={'Less ' + x.name} disabled={cur <= q.step} hitSlop={4} onPress={() => { haptic.pick(); go(cur - q.step); }} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center', opacity: cur <= q.step ? 0.4 : 1 }}><Minus size={16} color={c.ink} /></Pressable>
                      <Text accessibilityLabel={'Amount ' + fmtQty(cur, q.word)} style={{ minWidth: 56, textAlign: 'center', fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>{fmtQty(cur, q.word)}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel={'More ' + x.name} disabled={cur >= q.max} hitSlop={4} onPress={() => { haptic.pick(); go(cur + q.step); }} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', opacity: cur >= q.max ? 0.4 : 1 }}><Plus size={16} color={c.dark} /></Pressable>
                    </View>
                  ) : <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{x.serving}</Text>}
                  <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>{kcal + ' kcal'}</Text>
                </View>
                <MacroText p={Math.round(lib.p * m)} c={Math.round(lib.c * m)} f={Math.round(lib.f * m)} size={12} plain />
              </View>
              <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: on ? 0 : 1.5, borderColor: c.chipLine, backgroundColor: on ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Check size={16} color={c.white} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
        {!list.length ? <Text style={{ textAlign: 'center', paddingTop: 24, fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>No food matches.</Text> : null}
        {q.trim() ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Add ' + q.trim() + ' as your own food'} onPress={() => createOwn()} style={{ minHeight: 64, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, marginTop: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={c.ink} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{'Add “' + q.trim() + '”'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Can’t find it? Add it as your own food.</Text>
            </View>
          </Pressable>
        ) : null}
      </ScrollView>
      <PageHeader title={isNew ? 'Add a meal' : replace ? 'Replace food' : 'Add food'} close onBack={() => goBack('/plans')} />
      <BottomAction>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* adding your own food is a small round button beside the main one */}
        <Pressable accessibilityRole="button" accessibilityLabel="Add your own food" onPress={() => createOwn()} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'transparent', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <LiquidSurface radius={28} dark={0.25} />
            <View style={{ zIndex: 1 }}><Plus size={24} color={c.ink} /></View>
        </Pressable>
        <View style={{ flex: 1, borderRadius: 28, backgroundColor: c.bg }}>
          <Button label={picked.length ? 'Add ' + picked.length + (picked.length === 1 ? ' food' : ' foods') : 'Pick foods to add'} height={56} disabled={!picked.length} onPress={done} />
        </View>
      </View>
      </BottomAction>
      <FilterSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter food" sub={list.length + (list.length === 1 ? ' food matches' : ' foods match')} onClear={() => setFf(NO_FOOD_FILTERS)} applyLabel={'Show ' + list.length + (list.length === 1 ? ' food' : ' foods')}
        groups={[
          { key: 'type', title: 'Type', active: markOn ? 1 : 0, node: <ChoiceList value={ff.mark} onPick={(v) => setFf((x) => ({ ...x, mark: v }))} options={[{ k: 'any', label: 'Any' }, { k: 'veg', label: 'Veg' }, { k: 'egg', label: 'Egg' }, { k: 'non', label: 'Non-veg' }]} /> },
          { key: 'kcal', title: 'Calories', active: kcalOn ? 1 : 0, node: <RangeSlider label="Calories" min={0} max={K_MAX} step={10} unit="kcal" value={ff.kcal} onChange={(v) => setFf((x) => ({ ...x, kcal: v }))} /> },
          { key: 'protein', title: 'Protein', active: protOn ? 1 : 0, node: <RangeSlider label="Protein" min={0} max={P_MAX} step={1} unit="g" value={ff.protein} onChange={(v) => setFf((x) => ({ ...x, protein: v }))} /> },
        ]} />
    </View>
  );
}
