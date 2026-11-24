import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { usePathname, router } from 'expo-router';
import { Check, Search } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { library, programs, aiOptions } from '@/mock/data';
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
  const list = library.filter((l) => l.kind === pickerKind && l.name.toLowerCase().includes(q.toLowerCase()));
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
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Chip label="Equipment" />
          <Chip label="Muscle" />
          <Chip label="Strength" />
        </View>
        <Txt variant="caps" style={{ marginTop: 6 }}>{pickerKind === 'main' ? 'Recent' : 'Exercise library'}</Txt>
      </View>
      <SheetScroll>
        {list.map((l) => (
          <Pressable
            key={l.id}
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
