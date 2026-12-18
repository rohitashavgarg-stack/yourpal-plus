import React, { useState } from 'react';
import { View } from 'react-native';
import { Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';

// Rename a plan: one field and Save. Used from the plan's details page and from the three dots of a plan in the list.
export function RenameSheet({ name, visible, onClose, onSave }: { name: string; visible: boolean; onClose: () => void; onSave: (name: string) => void }) {
  const [text, setText] = useState(name);
  const next = text.trim();
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle title="Rename plan" sub={name} onClose={onClose} />
      <View style={{ paddingHorizontal: 16, gap: 14, paddingBottom: 12 }}>
        <Field solid autoFocus value={text} onChangeText={setText} maxLength={60} placeholder="Plan name" accessibilityLabel="Plan name" returnKeyType="done" onSubmitEditing={() => { if (next && next !== name) onSave(next); }} />
        <Button label="Save" kind="white" height={52} disabled={!next || next === name} onPress={() => onSave(next)} />
      </View>
    </Sheet>
  );
}
