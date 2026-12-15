import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Beef, Egg, Leaf, Pencil, Plus, Sprout, Trash2 } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { DietType, FOOD_CATS, FOOD_UNITS, FoodCat, Ingredient, Micro, createFood, dietOf, foodLibrary, updateFood } from '@/mock/foods';
import { created } from '@/mock/created';
import { Button } from '@/ui/primitives';
import { Field, NoteField } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Label, NumberUnit, UnitDropdown } from '@/components/PlanFormParts';
import { useStore } from '@/state/store';

// Create or edit a food on a page of its own: photo, name, serving, diet type, calories and macros, micros and ingredients.
// A new food joins the food library and comes back picked. Editing opens one the trainer made.

const DIETS: { k: DietType; label: string; Icon: typeof Leaf; tone: string }[] = [
  { k: 'veg', label: 'Veg', Icon: Leaf, tone: c.good },
  { k: 'egg', label: 'Eggetarian', Icon: Egg, tone: c.amber },
  { k: 'non', label: 'Non-veg', Icon: Beef, tone: c.red },
  { k: 'vegan', label: 'Vegan', Icon: Sprout, tone: c.good },
];
const MICRO_UNITS = ['mg', 'µg', 'g'];
const rid = () => Math.random().toString(36).slice(2, 8);
const num = (v: string) => parseFloat(v) || 0;

// one macro as a tile: a coloured dot and its name over a field, two to a row
function MacroRow({ label, value, onChange, unit, dot }: { label: string; value: string; onChange: (v: string) => void; unit: string; dot: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{label}</Text>
      </View>
      <Field solid round style={{ minWidth: 0 }} value={value} onChangeText={(v) => onChange(v.replace(/[^0-9.]/g, '').slice(0, 6))} keyboardType="decimal-pad" placeholder="0" accessibilityLabel={label} trailing={<Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{unit}</Text>} />
    </View>
  );
}

// a section of the form: a heading and its fields on the page itself, no box around them
function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 21, lineHeight: 28, color: c.ink }}>{title}</Text>
        {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{hint}</Text> : null}
      </View>
      {children}
    </View>
  );
}

// where the calories come from, as the share of protein, carbs and fat
function Split({ p, cb, f }: { p: number; cb: number; f: number }) {
  const e = [p * 4, cb * 4, f * 9];
  const sum = e[0] + e[1] + e[2];
  if (sum <= 0) return null;
  const pc = e.map((x) => Math.round((x / sum) * 100));
  const cols = [c.good, c.accent, c.amber];
  const names = ['Protein', 'Carbs', 'Fat'];
  return (
    <View accessible accessibilityLabel={'Calories from ' + names.map((n, i) => n + ' ' + pc[i] + ' percent').join(', ')} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
        {e.map((x, i) => (x > 0 ? <View key={names[i]} style={{ flex: x, backgroundColor: cols[i] }} /> : null))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {names.map((n, i) => <Text key={n} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{n + ' ' + pc[i] + '%'}</Text>)}
      </View>
    </View>
  );
}

export default function FoodNew() {
  const ins = useSafeAreaInsets();
  const { id, name: nameParam, cat: catParam, plan, fill, kcal: kcalP, p: pP, c: cP, f: fP, serving: servP, mark: markP } = useLocalSearchParams<{ id?: string; name?: string; cat?: string; plan?: string; fill?: string; kcal?: string; p?: string; c?: string; f?: string; servingParam?: string; serving?: string; mark?: string }>();
  const { showToast } = useStore();
  // a food in a diet plan opens here too: its values fill the page, and saving changes that food in the plan
  const inPlan = !!plan || !!fill;
  const toPlan = !!plan;
  const editing = id ? foodLibrary.find((x) => x.id === id) : inPlan ? foodLibrary.find((x) => x.name === nameParam) : undefined;
  const sv = ((servP as string) ?? '').trim().match(/^([\d.]+)\s*(.*)$/);
  const planUnit = sv ? (FOOD_UNITS.find((u) => u.toLowerCase().replace(/s$/, '') === sv[2].toLowerCase().replace(/s$/, '') || (sv[2].toLowerCase() === 'g' && u === 'Grams')) ?? 'Pieces') : 'Pieces';
  const [name, setName] = useState(inPlan ? (nameParam as string) ?? '' : editing?.name ?? (nameParam as string) ?? '');
  const [qty, setQty] = useState(editing?.qty ?? (inPlan ? (sv ? sv[1] : '1') : '1'));
  const [unit, setUnit] = useState(editing?.unit ?? (inPlan ? planUnit : 'Pieces'));
  const [diet, setDiet] = useState<DietType>(editing ? dietOf(editing) : inPlan ? ((markP as DietType) ?? 'veg') : 'veg');
  const [kcal, setKcal] = useState(editing ? String(editing.kcal) : inPlan ? (kcalP as string) ?? '' : '');
  const [protein, setProtein] = useState(editing ? String(editing.protein) : inPlan ? (pP as string) ?? '' : '');
  const [fat, setFat] = useState(editing?.fat !== undefined ? String(editing.fat) : inPlan ? (fP as string) ?? '' : '');
  const [carbs, setCarbs] = useState(editing?.carbs !== undefined ? String(editing.carbs) : inPlan ? (cP as string) ?? '' : '');
  const [fiber, setFiber] = useState(editing?.fiber !== undefined ? String(editing.fiber) : '');
  const [micros, setMicros] = useState<Micro[]>(editing?.micros ?? []);
  const [ings, setIngs] = useState<Ingredient[]>(editing?.ingredients ?? []);
  const [description, setDescription] = useState(editing?.description ?? '');
  const photo = editing?.photo; // a photo already on the food stays; none is taken here
  const [ingOpen, setIngOpen] = useState<null | Ingredient>(null);
  const [micOpen, setMicOpen] = useState(false);
  const cat: FoodCat = editing?.cat ?? ((FOOD_CATS as string[]).includes(catParam as string) ? (catParam as FoodCat) : 'Mains');
  const ok = name.trim().length > 1 && num(qty) > 0 && num(kcal) > 0;
  // the weight of the ingredients that are measured in grams
  const netG = ings.filter((i) => i.unit === 'Grams').reduce((a, i) => a + num(i.qty), 0);
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;

  const save = () => {
    const v = { description: description.trim(), name: name.trim(), qty: qty.trim(), unit, diet, kcal: Math.round(num(kcal)), protein: num(protein), fat: num(fat), carbs: num(carbs), fiber: num(fiber), ingredients: ings, micros, photo, cat };
    if (toPlan) { created.planEdit = { name: v.name, kcal: v.kcal, p: v.protein, c: v.carbs, f: v.fat, serving: v.qty + ' ' + (v.qty.trim() === '1' ? v.unit.toLowerCase().replace(/s$/, '') : v.unit.toLowerCase()), mark: v.diet === 'vegan' ? 'veg' : v.diet }; goBack('/plans'); return; }
    if (editing) { updateFood(editing.id, v); showToast(v.name + ' updated'); }
    else { created.food = createFood(v).id; showToast(v.name + ' added to your library'); }
    goBack('/foods');
  };
  const leave = () => goBack(toPlan ? '/plans' : '/foods');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 220, gap: 36 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 36 }}>
          <View style={{ gap: 16 }}>
            <View>
              <Label>Food name</Label>
              <Field solid round value={name} onChangeText={setName} placeholder="Enter food name" accessibilityLabel="Food name" />
            </View>

            <View>
              <Label>Description</Label>
              <NoteField value={description} onChangeText={setDescription} placeholder="What it is, how it is made or when to eat it" accessibilityLabel="Description" maxLength={300} minHeight={100} />
            </View>

            <NumberUnit label="Serving quantity" value={qty} onChange={setQty} unit={unit} onUnit={setUnit} options={FOOD_UNITS} placeholder="1" z={40} />

            <View>
              <Label>Dietary type</Label>
              <View accessibilityLabel="Dietary type" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {DIETS.map((d) => {
                  const on = diet === d.k;
                  return (
                    <Pressable key={d.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={d.label} onPress={() => setDiet(d.k)} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                      <d.Icon size={16} color={on ? c.dark : d.tone} />
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{d.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <Section title="Nutrition" hint="For one serving">
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Calories</Text>
                {netG > 0 ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{'Net wt: ' + netG.toFixed(1) + ' g'}</Text> : null}
              </View>
              <Field solid round style={{ minWidth: 0 }} value={kcal} onChangeText={(v) => setKcal(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="0" accessibilityLabel="Calories" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Cal</Text>} />
            </View>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <MacroRow label="Protein" value={protein} onChange={setProtein} unit="g" dot={c.good} />
              <MacroRow label="Carbs" value={carbs} onChange={setCarbs} unit="g" dot={c.accent} />
            </View>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <MacroRow label="Fat" value={fat} onChange={setFat} unit="g" dot={c.amber} />
              <MacroRow label="Fiber" value={fiber} onChange={setFiber} unit="g" dot={c.muted} />
            </View>
            <Split p={num(protein)} cb={num(carbs)} f={num(fat)} />
            {micros.length ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.line }}>
                {micros.map((m) => (
                  <View key={m.id} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{m.name}</Text>
                    <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{m.amount + ' ' + m.unit}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + m.name} hitSlop={6} onPress={() => setMicros((x) => x.filter((y) => y.id !== m.id))} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={18} color={c.muted} /></Pressable>
                  </View>
                ))}
              </View>
            ) : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Add micros" onPress={() => setMicOpen(true)} style={{ height: 48, borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={18} color={c.accent} />
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.accent }}>Add micros</Text>
            </Pressable>
          </Section>

          <Section title="Ingredients" hint="Optional: what the food is made of">
            {ings.map((g, i) => (
              <View key={g.id} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: i === ings.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{g.name}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{g.qty + ' ' + g.unit.toLowerCase() + ', ' + g.kcal + ' cal'}</Text>
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + g.name} hitSlop={4} onPress={() => setIngOpen(g)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Pencil size={19} color={c.muted} /></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + g.name} hitSlop={4} onPress={() => setIngs((x) => x.filter((y) => y.id !== g.id))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Trash2 size={19} color={c.muted} /></Pressable>
              </View>
            ))}
            {!ings.length ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 21, color: c.muted }}>No ingredients yet. Add what the food is made of.</Text> : null}
            <Pressable accessibilityRole="button" accessibilityLabel="Add an ingredient" onPress={() => setIngOpen({ id: '', name: '', qty: '', unit: 'Grams', kcal: 0 })} style={{ height: 48, borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={18} color={c.accent} />
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.accent }}>Add ingredient</Text>
            </Pressable>
          </Section>
        </Animated.View>
      </ScrollView>

      <PageHeader title={editing ? 'Edit food' : 'Create food'} sub="Your food library" close onBack={leave} />
      <BottomAction>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {/* a solid backing under each button, so a dimmed Save does not show the page through it */}
          <View style={{ flex: 1, borderRadius: 28, backgroundColor: c.bg }}><Button label="Cancel" kind="dark" height={56} flex onPress={leave} /></View>
          <View style={{ flex: 1.5, borderRadius: 28, backgroundColor: c.bg }}><Button label={editing ? 'Update' : 'Save'} kind="white" height={56} flex disabled={!ok} onPress={save} /></View>
        </View>
      </BottomAction>

      <IngredientSheet value={ingOpen} onClose={() => setIngOpen(null)} onSave={(g) => { setIngs((x) => (g.id ? x.map((y) => (y.id === g.id ? g : y)) : [...x, { ...g, id: rid() }])); setIngOpen(null); }} />
      <MicroSheet visible={micOpen} onClose={() => setMicOpen(false)} onSave={(m) => { setMicros((x) => [...x, { ...m, id: rid() }]); setMicOpen(false); }} />
    </View>
  );
}

function IngredientSheet({ value, onClose, onSave }: { value: Ingredient | null; onClose: () => void; onSave: (g: Ingredient) => void }) {
  return (
    <Sheet visible={!!value} onClose={onClose}>
      {value ? <IngredientForm key={value.id || 'new'} value={value} onClose={onClose} onSave={onSave} /> : null}
    </Sheet>
  );
}
function IngredientForm({ value, onClose, onSave }: { value: Ingredient; onClose: () => void; onSave: (g: Ingredient) => void }) {
  const [g, setG] = useState(value);
  const ok = g.name.trim().length > 0 && num(g.qty) > 0;
  return (
    <>
      <SheetTitle title={value.id ? 'Edit ingredient' : 'Add ingredient'} onClose={onClose} />
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <View><Label>Name</Label><Field solid round value={g.name} onChangeText={(v) => setG((x) => ({ ...x, name: v }))} placeholder="For example, Flour" accessibilityLabel="Ingredient name" /></View>
        <NumberUnit label="Quantity" value={g.qty} onChange={(v) => setG((x) => ({ ...x, qty: v }))} unit={g.unit} onUnit={(u) => setG((x) => ({ ...x, unit: u }))} options={FOOD_UNITS} placeholder="1" z={40} />
        <View><Label>Calories</Label><Field solid round value={g.kcal ? String(g.kcal) : ''} onChangeText={(v) => setG((x) => ({ ...x, kcal: parseInt(v.replace(/\D/g, '') || '0', 10) }))} keyboardType="number-pad" placeholder="0" accessibilityLabel="Ingredient calories" trailing={<Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>cal</Text>} /></View>
        <Button label={value.id ? 'Save ingredient' : 'Add ingredient'} kind="white" height={56} disabled={!ok} onPress={() => onSave({ ...g, name: g.name.trim() })} />
      </View>
    </>
  );
}
function MicroSheet({ visible, onClose, onSave }: { visible: boolean; onClose: () => void; onSave: (m: Micro) => void }) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState('mg');
  const ok = name.trim().length > 0 && num(amount) > 0;
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle title="Add micro" sub="For example, Iron or Vitamin C." onClose={onClose} />
      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        <View><Label>Name</Label><Field solid round value={name} onChangeText={setName} placeholder="Micronutrient" accessibilityLabel="Micronutrient name" /></View>
        <View style={{ zIndex: 40 }}>
          <Label>Amount</Label>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Field solid round value={amount} onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, '').slice(0, 6))} keyboardType="decimal-pad" placeholder="0" accessibilityLabel="Amount" /></View>
            <UnitDropdown label="Unit" value={unit} options={MICRO_UNITS} onChange={setUnit} />
          </View>
        </View>
        <Button label="Add micro" kind="white" height={56} disabled={!ok} onPress={() => { onSave({ id: '', name: name.trim(), amount, unit }); setName(''); setAmount(''); }} />
      </View>
    </Sheet>
  );
}
