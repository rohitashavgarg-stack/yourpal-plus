import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { font } from '@/theme/tokens';

// Building blocks of the demo-controls panel, the same language as the YourPal member app's panel: white cards with a hairline,
// a tinted track with a black thumb for two or three options, outline chips that turn black when chosen. The panel is dark, like the page it sits on.
export const P = { ink: '#F2F4F8', onInk: '#14171C', muted: '#9AA3B2', line: '#262C37', chip: '#3A4252', tint: '#212631', bg: '#12151B', card: '#1A1E26' };

type IconC = React.ComponentType<{ size?: number; color?: string }>;

export function PanelCard({ icon: Icon, title, children }: { icon: IconC; title: string; children: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: P.card, borderRadius: 18, borderWidth: 1, borderColor: P.line, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon size={15} color={P.ink} />
        <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: P.ink }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

const Label = ({ children }: { children: string }) => (
  <Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, letterSpacing: 0.6, color: P.muted, textTransform: 'uppercase' }}>{children}</Text>
);

// Two or three options: a tinted track with a black thumb under the chosen one. More options wrap into outline chips.
export function Choice({ label, options, value, onPick }: { label: string; options: string[]; value: string; onPick: (v: string) => void }) {
  const seg = options.length <= 3;
  return (
    <View style={{ gap: 4 }}>
      <Label>{label}</Label>
      {seg ? (
        <View style={{ flexDirection: 'row', padding: 2, borderRadius: 18, backgroundColor: P.tint }}>
          {options.map((o) => {
            const on = o === value;
            return (
              <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPick(o)} style={{ flex: 1, minHeight: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, backgroundColor: on ? P.ink : 'transparent' }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: on ? P.onInk : P.muted }}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          {options.map((o) => {
            const on = o === value;
            return (
              <Pressable key={o} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onPick(o)} style={{ height: 28, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: on ? P.ink : P.chip, backgroundColor: on ? P.ink : 'transparent', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: on ? P.onInk : P.ink }}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

// A screen to jump to: a small pill with an icon.
export function ScreenItem({ icon: Icon, label, onPress }: { icon: IconC; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + label} onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, borderColor: P.line, backgroundColor: P.tint }}>
      <Icon size={15} color={P.ink} />
      <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 12.5, lineHeight: 17, color: P.ink }}>{label}</Text>
    </Pressable>
  );
}

export function ActionChip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: P.ink, justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: P.onInk }}>{label}</Text>
    </Pressable>
  );
}
