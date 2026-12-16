import React, { useCallback, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronRight, Plus, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { library } from '@/mock/data';
import { EQUIPMENT, EXERCISES, MUSCLES, TYPES } from '@/mock/exercises';
import type { LibEx } from '@/mock/exercises';
import type { LibItem } from '@/mock/data';
import { created } from '@/mock/created';
import { useStore } from '@/state/store';
import { Button, Chip, Txt } from '@/ui/primitives';
import { ChoiceList, FilterSheet } from '@/components/FilterSheet';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { GlassBackdrop, GlassBox, LiquidSurface } from '@/ui/Glass';
import { dismissKeyboardOnOutsideTouch } from '@/ui/keyboard';
import { Sheet, SheetTitle } from '@/ui/Overlays';

// The exercise library as a full page (a cross page: it comes up from the bottom and the cross closes it).
// Warm-ups and cool-downs carry the same facts as any exercise (muscle, equipment, type, how it is counted), so they filter the same way.
const asEx = (l: LibItem): LibEx => {
  if ('group' in l) return l as LibEx;
  const first = l.muscles.split(',')[0].trim();
  const group = first === 'Hips' ? 'Legs' : MUSCLES.includes(first) ? first : 'Full body';
  const cardio = /treadmill|bike/i.test(l.equipment);
  return { ...l, group, type: cardio ? 'Cardio' : 'Mobility', equipment: cardio ? 'Cardio machine' : l.equipment, timed: /sec|min/.test(l.detail ?? '') };
};
const RECENTS = {
  main: ['Dumbbell Deadlift', 'Cable Seated Row', 'Dumbbell Incline Bench Press', 'Dumbbell Romanian Deadlift', 'Archer Push-up'],
  warm: ['Light cardio', 'Arm circles', 'Hip openers', 'Jumping jacks'],
  cool: ['Easy walk', 'Hamstring stretch', 'Child’s pose', 'Quad stretch'],
};

export default function Library() {
  const ins = useSafeAreaInsets();
  const { showToast, pickerCb, pickerKind, pickerSwitch } = useStore();
  // when adding to a workout day, one switch picks the part of the workout; the picks from every part come back together
  const [cat, setCat] = useState<'all' | 'main' | 'warm' | 'cool'>(pickerKind);
  const closeSheet = () => goBack('/plans');
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => setChosen((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const noun = pickerSwitch || cat === 'all' ? 'exercise' : cat === 'warm' ? 'warm-up' : cat === 'cool' ? 'cool-down' : 'exercise';
  const main = cat === 'main' || cat === 'all'; // All shows every kind; the filters and the rest of the page stay as they are
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [whereOpen, setWhereOpen] = useState(false);
  // exercises with no warm-up or cool-down tag: when they are picked from All, ask which part of the workout they belong to
  const untagged = chosen.filter((id) => !library.some((l) => l.id === id && (l.kind === 'warm' || l.kind === 'cool')));
  const commit = (to?: 'main' | 'warm' | 'cool') => {
    closeSheet();
    const dest = to ? Object.fromEntries(untagged.map((id) => [id, to])) as Record<string, 'main' | 'warm' | 'cool'> : undefined;
    if (pickerCb.current) pickerCb.current(chosen, undefined, undefined, dest);
    else showToast(`Added ${chosen.length} exercise${chosen.length > 1 ? 's' : ''}`);
  };
  const [, bump] = useState(0);
  // an exercise made on the Create exercise page comes back picked
  useFocusEffect(useCallback(() => {
    const id = created.exercise;
    if (!id) return;
    created.exercise = null;
    setChosen((x) => (x.includes(id) ? x : [...x, id]));
    setQ('');
    bump((n) => n + 1);
  }, []));
  const createOwn = () => router.push(('/exercise-new?name=' + encodeURIComponent(q.trim()) + '&kind=' + (cat === 'all' ? 'main' : cat)) as never);
  // filters: Equipment, Muscle and Type; one open group at a time shows its choices under the chips
  const [fl, setFl] = useState<Record<string, string | undefined>>({});
  const groups: { key: string; options: string[] }[] = [
    { key: 'Muscle', options: MUSCLES },
    { key: 'Equipment', options: EQUIPMENT },
    { key: 'Type', options: TYPES },
    { key: 'Counted in', options: ['Reps', 'Time'] },
    { key: 'Source', options: ['Created by you'] },
  ];
  const nf = Object.values(fl).filter(Boolean).length;
  const needle = q.trim().toLowerCase();
  const pool: LibEx[] = cat === 'all' ? [...EXERCISES, ...library.filter((l) => l.kind === 'warm' || l.kind === 'cool').map(asEx)] : cat === 'main' ? EXERCISES : library.filter((l) => l.kind === cat).map(asEx);
  const list = pool.filter((l) => {
    if (needle && !(l.name + ' ' + l.muscles + ' ' + l.equipment).toLowerCase().includes(needle)) return false;
    const e = l;
    if (fl.Muscle && e.group !== fl.Muscle) return false;
    if (fl.Equipment && e.equipment !== fl.Equipment) return false;
    if (fl.Type && e.type !== fl.Type) return false;
    if (fl['Counted in'] && (e.timed ? 'Time' : 'Reps') !== fl['Counted in']) return false;
    if (fl.Source === 'Created by you' && !e.custom) return false;
    return true;
  });
  const RECENT = cat === 'warm' ? RECENTS.warm : cat === 'cool' ? RECENTS.cool : RECENTS.main;
  const showRecent = !needle && nf === 0;
  const recent = showRecent ? RECENT.map((n) => list.find((l) => l.name === n)).filter(Boolean) as typeof list : [];
  const rest = showRecent ? list.filter((l) => !RECENT.includes(l.name)) : list;
  return (
    <View onStartShouldSetResponderCapture={dismissKeyboardOnOutsideTouch} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 28, paddingHorizontal: 16, paddingBottom: 160, gap: 12 }}>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <GlassBox radius={26} tint="rgba(255,255,255,0.1)" style={{ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}>
            <View style={{ zIndex: 2 }}><Search size={18} color={c.muted} /></View>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search exercises"
              placeholderTextColor={c.muted}
              accessibilityLabel="Search exercises"
              returnKeyType="search"
              onSubmitEditing={() => Keyboard.dismiss()}
              style={{ flex: 1, zIndex: 2, color: c.ink, fontFamily: font.geist400, fontSize: 15, lineHeight: 22 }}
            />
            {q ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={8} onPress={() => { setQ(''); }} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)', zIndex: 2 }}>
                <X size={15} color={c.ink} strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </GlassBox>
          {true ? (
            <Pressable accessibilityRole="button" accessibilityLabel={nf ? 'Filters, ' + nf + ' on' : 'Filters'} onPress={() => setFiltersOpen(true)} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: nf ? c.white : c.fill, borderWidth: 1, borderColor: nf ? c.white : c.line, alignItems: 'center', justifyContent: 'center' }}>
              <SlidersHorizontal size={20} color={nf ? c.dark : c.ink} />
              {nf ? <View style={{ position: 'absolute', top: -2, right: -2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, color: c.white }}>{nf}</Text></View> : null}
            </Pressable>
          ) : null}
        </View>
        {pickerSwitch ? (
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8 }}>
            {([['all', 'All'], ['main', 'Main'], ['warm', 'Warm-up'], ['cool', 'Cool-down']] as const).map(([k, l]) => {
              const on = cat === k;
              return (
                <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={l} onPress={() => setCat(k)} style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: on ? c.white : 'transparent' }}>
                  {on ? null : <GlassBackdrop radius={22} tint="rgba(255,255,255,0.1)" />}
                  <Text style={{ zIndex: 2, fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
        {nf ? (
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
        <Txt variant="caps" style={{ marginTop: 6 }}>{showRecent ? 'Recent' : list.length + (list.length === 1 ? ' exercise' : ' exercises')}</Txt>
      </View>
        {[...recent, ...(showRecent ? [null] : []), ...rest].map((l, idx) => l === null ? (
          <Txt key="all" variant="caps" style={{ marginTop: 20, marginBottom: 4 }}>{'All exercises, ' + rest.length}</Txt>
        ) : (
          <Pressable
            key={l.id + idx}
            onPress={() => toggle(l.id)}
            onLongPress={() => router.push(('/exercise-detail?id=' + l.id) as never)}
            delayLongPress={350}
            accessibilityHint="Press and hold to see the exercise"
            accessibilityRole="checkbox"
            accessibilityLabel={l.name}
            accessibilityState={{ checked: chosen.includes(l.id) }}
            style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: c.hair, paddingVertical: 8 }}
          >
            <View style={{ flex: 1 }}>
              <Txt variant="h2" style={{ fontSize: 16 }}>{l.name}</Txt>
              <Txt variant="sub" style={{ fontSize: 13 }}>{l.muscles}, {l.equipment}{l.detail ? ', ' + l.detail : ''}</Txt>
            </View>
            <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: chosen.includes(l.id) ? c.btn : c.muted, backgroundColor: chosen.includes(l.id) ? c.btn : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              {chosen.includes(l.id) ? <Check size={14} color={c.white} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        ))}
        {!list.length ? <Txt variant="sub" style={{ textAlign: 'center', paddingTop: 24 }}>No exercises match.</Txt> : null}
        {needle ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Create ' + q.trim() + ' as your own exercise'} onPress={() => createOwn()} style={{ minHeight: 60, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, marginTop: 4 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={c.ink} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{'Create “' + q.trim() + '”'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Can’t find it? Add it as your own exercise.</Text>
            </View>
          </Pressable>
        ) : null}
      </ScrollView>
      <PageHeader title={pickerSwitch ? 'Add exercises' : cat === 'main' ? 'Add an exercise' : 'Add a ' + noun} close onBack={closeSheet} />
      <BottomAction>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* creating your own exercise is a small round button beside the main one, as on the plan page */}
        {true ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Create an exercise" onPress={() => createOwn()} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'transparent', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <LiquidSurface radius={28} dark={0.25} />
            <View style={{ zIndex: 1 }}><Plus size={24} color={c.ink} /></View>
          </Pressable>
        ) : null}
        <View style={{ flex: 1, borderRadius: 28, backgroundColor: c.bg }}>
        <Button
          label={chosen.length ? `Add ${chosen.length} ${noun}${chosen.length > 1 ? 's' : ''}` : 'Pick a ' + noun}
          disabled={!chosen.length}
          onPress={() => { if (pickerSwitch && cat === 'all' && untagged.length) setWhereOpen(true); else commit(); }}
        />
        </View>
      </View>
      </BottomAction>
      <Sheet visible={whereOpen} onClose={() => setWhereOpen(false)}>
        <SheetTitle title="Where should they go?" sub={untagged.length + (untagged.length === 1 ? ' exercise has' : ' exercises have') + ' no warm-up or cool-down tag'} onClose={() => setWhereOpen(false)} />
        <View style={{ paddingHorizontal: 16, paddingBottom: 24 }}>
          {([['warm', 'Warm-up'], ['main', 'Main workout'], ['cool', 'Cool-down']] as const).map(([k, l]) => (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={'Add to ' + l} onPress={() => { setWhereOpen(false); commit(k); }} style={({ pressed }) => ({ minHeight: 60, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
              <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{l}</Text>
              <ChevronRight size={18} color={c.muted} />
            </Pressable>
          ))}
        </View>
      </Sheet>
      <FilterSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter exercises" sub={list.length + (list.length === 1 ? ' exercise matches' : ' exercises match')} onClear={() => setFl({})} applyLabel={'Show ' + list.length + (list.length === 1 ? ' exercise' : ' exercises')}
        groups={groups.map((g) => ({ key: g.key, title: g.key, active: fl[g.key] ? 1 : 0, node: <ChoiceList value={fl[g.key] ?? 'Any'} onPick={(o) => setFl((x) => ({ ...x, [g.key]: o === 'Any' ? undefined : o }))} options={['Any', ...g.options].map((o) => ({ k: o, label: o }))} /> }))} />
    </View>
  );
}

