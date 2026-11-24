import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Check, Plus, Search } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { library, programs, aiOptions } from '@/mock/data';
import { EQUIPMENT, EXERCISES, MUSCLES, TYPES, addCustomExercise } from '@/mock/exercises';
import { ExerciseForm } from '@/components/ExerciseForm';
import { useStore } from '@/state/store';
import { Button, Chip, Txt } from '@/ui/primitives';
import { NoteField } from '@/ui/Field';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';

function Badge({ label, size = 44 }: { label: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.outfit600, fontSize: size * 0.34, lineHeight: size * 0.44, color: '#fff' }}>{label}</Text>
    </View>
  );
}

function ProgramSheet() {
  const { programId, setProgram, closeSheet } = useStore();
  const path = usePathname();
  const allowAll = path.includes('dashboard') || path.includes('chat');
  const pick = (id: string) => {
    closeSheet();
    setProgram(id);
  };
  const toneColor = { accent: c.accent, warn: c.amber, mute: c.muted } as const;
  return (
    <>
      <SheetTitle title="Switch program" sub="Dashboard, Members, Chat and Plans show the program you pick." />
      <SheetScroll>
        {programs.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`${p.gym}, ${p.branch}`}
            onPress={() => pick(p.id)}
            style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}
          >
            <Badge label={p.badge} />
            <View style={{ flex: 1 }}>
              <Txt variant="h2">{p.gym}</Txt>
              <Txt variant="sub" style={{ fontSize: 13 }}>{p.branch}</Txt>
              <Txt variant="sub" style={{ fontSize: 12.5, lineHeight: 18 }}>{p.summary}</Txt>
            </View>
            <Txt variant="label" color={toneColor[p.noteTone]}>{p.note}</Txt>
            {programId === p.id ? <Check size={20} color={c.accent} /> : <View style={{ width: 20 }} />}
          </Pressable>
        ))}
        <View style={{ height: 1, backgroundColor: c.hair }} />
        <Pressable
          disabled={!allowAll}
          onPress={() => pick('all')}
          accessibilityRole="button"
          accessibilityLabel="All programs"
          accessibilityState={{ disabled: !allowAll }}
          style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, opacity: allowAll ? 1 : 0.4 }}
        >
          <Badge label="All" />
          <View style={{ flex: 1 }}>
            <Txt variant="h2">All programs</Txt>
            <Txt variant="sub" style={{ fontSize: 12.5, lineHeight: 18 }}>
              Dashboard and Chat only. Members and Plans stay per program.
            </Txt>
          </View>
          {programId === 'all' ? <Check size={20} color={c.accent} /> : null}
        </Pressable>
        <Txt variant="sub" style={{ textAlign: 'center', fontSize: 12.5, marginTop: 6 }}>
          Programs are set by your gym admin.
        </Txt>
      </SheetScroll>
    </>
  );
}

function PickerSheet() {
  const { closeSheet, showToast, pickerCb, pickerKind } = useStore();
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const toggle = (id: string) => setChosen((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const noun = pickerKind === 'warm' ? 'warm-up' : pickerKind === 'cool' ? 'cool-down' : 'exercise';
  const main = pickerKind === 'main';
  const [creating, setCreating] = useState(false);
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
      <>
        <SheetTitle title="Create an exercise" sub="It joins your library and is added to this day." onClose={() => setCreating(false)} />
        <SheetScroll>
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
        </SheetScroll>
      </>
    );
  return (
    <>
      <SheetTitle title={pickerKind === 'main' ? 'Add an exercise' : 'Add a ' + noun} onClose={closeSheet} />
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <View style={{ height: 52, borderRadius: 26, backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }}>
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
          <>
            <Pressable accessibilityRole="button" accessibilityLabel="Create an exercise" onPress={() => setCreating(true)} style={{ height: 52, borderRadius: 26, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Plus size={18} color={c.ink} />
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Create an exercise</Text>
            </Pressable>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
              {groups.map((g) => {
                const v = fl[g.key];
                return <Chip key={g.key} label={v ? g.key + ': ' + v : g.key} active={!!v || openGroup === g.key} onPress={() => setOpenGroup(openGroup === g.key ? null : g.key)} />;
              })}
              {nf ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Clear filters" onPress={() => { setFl({}); setOpenGroup(null); }} style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>Clear</Text>
                </Pressable>
              ) : null}
            </ScrollView>
            {openGroup ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
                {groups.find((g) => g.key === openGroup)!.options.map((o) => {
                  const on = fl[openGroup] === o;
                  return (
                    <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={openGroup + ' ' + o} onPress={() => setFl((x) => ({ ...x, [openGroup]: on ? undefined : o }))} style={{ height: 36, minWidth: 44, paddingHorizontal: 14, borderRadius: 18, backgroundColor: on ? c.white : c.surface2, justifyContent: 'center' }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{o}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </>
        ) : null}
        <Txt variant="caps" style={{ marginTop: 6 }}>{main ? (showRecent ? 'Recent' : list.length + (list.length === 1 ? ' exercise' : ' exercises')) : 'Exercise library'}</Txt>
      </View>
      <SheetScroll>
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
        {!list.length ? <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No exercises match. Clear a filter to see more.</Txt> : null}
      </SheetScroll>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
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
    </>
  );
}

export function Sheets() {
  const { sheet, closeSheet } = useStore();
  return (
    <Sheet visible={sheet !== null} onClose={closeSheet} full={sheet === 'draft' || sheet === 'picker'}>
      {sheet === 'program' ? <ProgramSheet /> : null}
            {sheet === 'picker' ? <PickerSheet /> : null}
    </Sheet>
  );
}
