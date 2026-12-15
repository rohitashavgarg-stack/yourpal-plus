import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { Button } from '@/ui/primitives';

// One filter sheet for every list that can be filtered: the groups of filters are a rail on the left, the choices of the group on show are on the right,
// and the footer clears everything or applies it. Filters work as they are changed: the Apply button says how many results they give.

export type FilterGroup = {
  key: string;
  title: string;
  /** How many filters of this group are on: shown as a small number on its rail item. */
  active?: number;
  /** The choices of the group, drawn on the right when the group is picked. */
  node: React.ReactNode;
};

const RAIL = 136;

/** One choice: a rounded square that fills with a tick when it is on. */
export function CheckRow({ label, on, onPress, hint }: { label: string; on: boolean; onPress: () => void; hint?: string }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: on ? 0 : 1.5, borderColor: c.chipLine, backgroundColor: on ? c.white : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Check size={17} color={c.dark} strokeWidth={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: c.ink }}>{label}</Text>
        {hint ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
}

/** A list of choices where one is on at a time. */
export function ChoiceList<T extends string>({ value, options, onPick }: { value: T; options: { k: T; label: string }[]; onPick: (v: T) => void }) {
  return (
    <View accessibilityRole="radiogroup">
      {options.map((o) => <CheckRow key={o.k} label={o.label} on={value === o.k} onPress={() => onPick(o.k)} />)}
    </View>
  );
}

export function FilterSheet({ visible, onClose, title, sub, groups, onClear, applyLabel }: { visible: boolean; onClose: () => void; title: string; sub?: string; groups: FilterGroup[]; onClear: () => void; applyLabel: string }) {
  const [sel, setSel] = useState(groups[0]?.key);
  const cur = groups.find((g) => g.key === sel) ?? groups[0];
  const total = groups.reduce((a, g) => a + (g.active ?? 0), 0);
  return (
    <Sheet visible={visible} onClose={onClose} full>
      <SheetTitle title={title} sub={sub} onClose={onClose} />
      <View style={{ flex: 1, flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line }}>
        <ScrollView accessibilityRole="tablist" showsVerticalScrollIndicator={false} style={{ width: RAIL, flexGrow: 0, borderRightWidth: 1, borderRightColor: c.line }}>
          {groups.map((g) => {
            const on = g.key === cur?.key;
            return (
              <Pressable key={g.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={g.title + (g.active ? ', ' + g.active + ' on' : '')} onPress={() => setSel(g.key)} style={{ minHeight: 60, paddingLeft: 16, paddingRight: 10, paddingVertical: 10, justifyContent: 'center', backgroundColor: on ? c.surface2 : 'transparent' }}>
                {on ? <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: c.btn }} /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ flexShrink: 1, fontFamily: on ? font.geist600 : font.geist500, fontSize: 14.5, lineHeight: 20, color: on ? c.ink : c.muted }}>{g.title}</Text>
                  {g.active ? <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 15, color: c.white }}>{String(g.active)}</Text></View> : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 18, paddingVertical: 12, paddingBottom: 24 }}>
          {cur?.node}
        </ScrollView>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Clear all filters" accessibilityState={{ disabled: !total }} disabled={!total} onPress={onClear} style={{ minHeight: 56, paddingHorizontal: 12, justifyContent: 'center', opacity: total ? 1 : 0.4 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink, textDecorationLine: 'underline' }}>Clear all</Text>
        </Pressable>
        <View style={{ flex: 1 }}><Button label={applyLabel} kind="white" height={56} onPress={onClose} /></View>
      </View>
    </Sheet>
  );
}
