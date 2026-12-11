import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, ChevronDown } from 'lucide-react-native';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';

// A field that picks one value from a list. The list opens as a sheet from the bottom, so it works the same on a phone and on the web.
// The box is the same as a solid text field (56 high, full radius, surface fill, a quiet line).
export function SelectField({ label, value, options, onChange, placeholder = 'Select...', disabled }: { label: string; value: string; options: string[]; onChange: (v: string) => void; placeholder?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label + ', ' + (value || 'not chosen')}
        accessibilityState={{ expanded: open, disabled: !!disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={{ height: 56, borderRadius: radii.xl, borderWidth: 1, borderColor: c.line, backgroundColor: disabled ? c.bg : c.surface, opacity: disabled ? 0.55 : 1, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10 }}
      >
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: fontSizes.basePlus, color: value ? c.ink : '#B4BBC8' }}>{value || placeholder}</Text>
        <ChevronDown size={18} color={c.muted} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <SheetTitle title={label} onClose={() => setOpen(false)} />
        <SheetScroll>
          {options.map((o) => {
            const on = o === value;
            return (
              <Pressable
                key={o}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={o}
                onPress={() => { onChange(o); setOpen(false); }}
                style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: fontSizes.basePlus, lineHeight: 22, color: on ? c.accent : c.ink }}>{o}</Text>
                {on ? <Check size={18} color={c.accent} /> : <View style={{ width: 18 }} />}
              </Pressable>
            );
          })}
        </SheetScroll>
      </Sheet>
    </>
  );
}

// The name of a field above it, with a red star when it must be filled.
export function FieldLabel({ children, required }: { children: string; required?: boolean }) {
  return (
    <Text style={{ marginBottom: 8, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>
      {children}
      {required ? <Text style={{ color: c.red }}>{' *'}</Text> : null}
    </Text>
  );
}
