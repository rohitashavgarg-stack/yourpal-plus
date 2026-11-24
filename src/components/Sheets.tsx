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

export function Sheets() {
  const { sheet, closeSheet } = useStore();
  return (
    <Sheet visible={sheet !== null} onClose={closeSheet} full={sheet === 'draft'}>
      {sheet === 'program' ? <ProgramSheet /> : null}
    </Sheet>
  );
}
