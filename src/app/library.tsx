import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Plus, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { library } from '@/mock/data';
import { EQUIPMENT, EXERCISES, MUSCLES, TYPES, addCustomExercise } from '@/mock/exercises';
import { ExerciseForm } from '@/components/ExerciseForm';
import { useStore } from '@/state/store';
import { Button, Chip, Txt } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';

// The exercise library as a full page (a cross page: it comes up from the bottom and the cross closes it).
export default function Library() {
  const ins = useSafeAreaInsets();
  const { showToast, pickerCb, pickerKind } = useStore();
  const closeSheet = () => goBack('/plans');
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => setChosen((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const noun = pickerKind === 'warm' ? 'warm-up' : pickerKind === 'cool' ? 'cool-down' : 'exercise';
  const main = pickerKind === 'main';
  const [creating, setCreating] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [, bump] = useState(0);
  // filters: Equipment, Muscle and Type; one open group at a time shows its choices under the chips
  const [fl, setFl] = useState<{ Equipment?: string; Muscle?: string; Type?: string }>({});
  const [openGroup, setOpenGroup] = useState<null | 'Equipment' | 'Muscle' | 'Type'>(null);
  const groups: { key: 'Equipment' | 'Muscle' | 'Type'; options: string[] }[] = [
    { key: 'Muscle', options: MUSCLES },
    { key: 'Equipment', options: EQUIPMENT },
    { key: 'Type', options: TYPES },
  ];
  const nf = Object.values(fl).filter(Boolean).length;
  const needle = q.trim().toLowerCase();
  const pool = main ? EXERCISES : library.filter((l) => l.kind === pickerKind);
  const list = pool.filter((l) => {
    if (needle && !(l.name + ' ' + l.muscles + ' ' + l.equipment).toLowerCase().includes(needle)) return false;
    if (!main) return true;
    const e = l as (typeof EXERCISES)[number];
    if (fl.Muscle && e.group !== fl.Muscle) return false;
    if (fl.Equipment && e.equipment !== fl.Equipment) return false;
    if (fl.Type && e.type !== fl.Type) return false;
    return true;
  });
  const RECENT = ['Dumbbell Deadlift', 'Cable Seated Row', 'Dumbbell Incline Bench Press', 'Dumbbell Romanian Deadlift', 'Archer Push-up'];
  const showRecent = main && !needle && nf === 0;
  const recent = showRecent ? RECENT.map((n) => list.find((l) => l.name === n)).filter(Boolean) as typeof list : [];
  const rest = showRecent ? list.filter((l) => !RECENT.includes(l.name)) : list;
  if (creating)
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: Math.max(ins.top, 0) + 12 }}>
        <SheetTitle title="Create an exercise" sub="It joins your library and is added to this day." onClose={() => setCreating(false)} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 12) + 24 }} showsVerticalScrollIndicator={false}>
          <ExerciseForm
            initial={{ name: q.trim(), muscle: fl.Muscle ?? 'Chest', equipment: fl.Equipment ?? 'Dumbbell', kind: 'Weights' }}
            withEquipment
            cta="Create and pick it"
            onSave={(v) => {
              const ex = addCustomExercise(v);
              setChosen((s) => [...s, ex.id]);
              setCreating(false);
              setQ('');
              bump((n) => n + 1);
            }}
          />
        </ScrollView>
      </View>
    );
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 12, paddingHorizontal: 16, paddingBottom: 160, gap: 12 }}>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1, height: 52, borderRadius: 26, backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}>
            <Search size={18} color={c.muted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search exercises"
              placeholderTextColor={c.muted}
              accessibilityLabel="Search exercises"
              style={{ flex: 1, color: c.ink, fontFamily: font.geist400, fontSize: 15 }}
            />
          </View>
          {main ? (
            <Pressable accessibilityRole="button" accessibilityLabel={nf ? 'Filters, ' + nf + ' on' : 'Filters'} onPress={() => setFiltersOpen(true)} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: nf ? c.white : c.fill, borderWidth: 1, borderColor: nf ? c.white : c.line, alignItems: 'center', justifyContent: 'center' }}>
              <SlidersHorizontal size={20} color={nf ? c.dark : c.ink} />
              {nf ? <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, color: c.white }}>{nf}</Text></View> : null}
            </Pressable>
          ) : null}
        </View>
        {main && nf ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {groups.filter((g) => fl[g.key]).map((g) => (
              <Pressable key={g.key} accessibilityRole="button" accessibilityLabel={'Remove filter, ' + g.key + ' ' + fl[g.key]} onPress={() => setFl((x) => ({ ...x, [g.key]: undefined }))} hitSlop={6} style={{ height: 34, borderRadius: 17, paddingLeft: 14, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink }}>{fl[g.key]}</Text>
                <X size={14} color={c.muted} />
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" accessibilityLabel="Clear all filters" onPress={() => setFl({})} hitSlop={6} style={{ height: 34, paddingHorizontal: 6, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.accent }}>Clear all</Text>
            </Pressable>
          </View>
        ) : null}
        <Txt variant="caps" style={{ marginTop: 6 }}>{main ? (showRecent ? 'Recent' : list.length + (list.length === 1 ? ' exercise' : ' exercises')) : 'Exercise library'}</Txt>
      </View>
        {[...recent, ...(showRecent ? [null] : []), ...rest].map((l, idx) => l === null ? (
          <Txt key="all" variant="caps" style={{ marginTop: 20, marginBottom: 4 }}>{'All exercises, ' + rest.length}</Txt>
        ) : (
          <Pressable
            key={l.id + idx}
            onPress={() => toggle(l.id)}
            accessibilityRole="checkbox"
            accessibilityLabel={l.name}
            accessibilityState={{ checked: chosen.includes(l.id) }}
            style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: c.hair, paddingVertical: 8 }}
          >
            <View style={{ flex: 1 }}>
              <Txt variant="h2" style={{ fontSize: 16 }}>{l.name}</Txt>
              <Txt variant="sub" style={{ fontSize: 13 }}>{l.muscles}, {l.equipment}{l.detail ? ', ' + l.detail : ''}</Txt>
            </View>
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: chosen.includes(l.id) ? c.accent : c.muted, backgroundColor: chosen.includes(l.id) ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {chosen.includes(l.id) ? <Check size={14} color={c.dark} /> : null}
            </View>
          </Pressable>
        ))}
        {!list.length ? <Txt variant="sub" style={{ textAlign: 'center', paddingTop: 24 }}>No exercises match.</Txt> : null}
        {main && needle ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Create ' + q.trim() + ' as your own exercise'} onPress={() => setCreating(true)} style={{ minHeight: 60, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, marginTop: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={c.ink} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{'Create “' + q.trim() + '”'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Can’t find it? Add it as your own exercise.</Text>
            </View>
          </Pressable>
        ) : null}
      </ScrollView>
      <PageHeader title={pickerKind === 'main' ? 'Add an exercise' : 'Add a ' + noun} close onBack={closeSheet} />
      <BottomAction>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* creating your own exercise is a small round button beside the main one, as on the plan page */}
        {main ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Create an exercise" onPress={() => setCreating(true)} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#2A303B', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={24} color={c.ink} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1, borderRadius: 28, backgroundColor: c.bg }}>
        <Button
          label={chosen.length ? `Add ${chosen.length} ${noun}${chosen.length > 1 ? 's' : ''}` : 'Pick a ' + noun}
          disabled={!chosen.length}
          onPress={() => {
            closeSheet();
            if (pickerCb.current) pickerCb.current(chosen);
            else showToast(`Added ${chosen.length} exercise${chosen.length > 1 ? 's' : ''}`);
          }}
        />
        </View>
      </View>
      </BottomAction>
      <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)}>
        <SheetTitle title="Filter exercises" sub={list.length + (list.length === 1 ? ' exercise matches' : ' exercises match')} onClose={() => setFiltersOpen(false)} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 22, paddingBottom: 12 }}>
          {groups.map((g) => (
            <View key={g.key} style={{ gap: 10 }}>
              <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{g.key}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {['Any', ...g.options].map((o) => {
                  const on = (fl[g.key] ?? 'Any') === o;
                  return (
                    <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={g.key + ' ' + o} onPress={() => setFl((x) => ({ ...x, [g.key]: o === 'Any' ? undefined : o }))} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{o}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 8 }}>
          <View style={{ flex: 1 }}><Button label="Clear" kind="dark" height={56} onPress={() => setFl({})} /></View>
          <View style={{ flex: 1.6 }}><Button label={'Show ' + list.length + (list.length === 1 ? ' exercise' : ' exercises')} kind="white" height={56} onPress={() => setFiltersOpen(false)} /></View>
        </View>
      </Sheet>
    </View>
  );
}

