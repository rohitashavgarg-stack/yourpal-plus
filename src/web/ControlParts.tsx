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

// Steps in order, drawn as a vertical timeline: a dot for each step on a line. The steps before the chosen one are done (filled), the chosen one is the ring, the rest are still ahead.
export function Timeline({ label, steps, value, onPick }: { label: string; steps: { k: string; sub: string }[]; value: string; onPick: (v: string) => void }) {
  const at = steps.findIndex((s) => s.k === value);
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <View>
        {steps.map((s, i) => {
          const done = i < at, now = i === at;
          return (
            <Pressable key={s.k} accessibilityRole="button" accessibilityState={{ selected: now }} accessibilityLabel={s.k + '. ' + s.sub} onPress={() => onPick(s.k)} style={{ flexDirection: 'row', gap: 12, minHeight: 46 }}>
              <View style={{ width: 18, alignItems: 'center' }}>
                <View style={{ width: 2, height: 8, backgroundColor: i === 0 ? 'transparent' : done || now ? P.ink : P.chip }} />
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: now ? P.ink : done ? P.ink : 'transparent', borderWidth: now ? 4 : 2, borderColor: now ? '#2F6BEA' : done ? P.ink : P.chip }} />
                <View style={{ width: 2, flex: 1, backgroundColor: i === steps.length - 1 ? 'transparent' : done ? P.ink : P.chip }} />
              </View>
              <View style={{ flex: 1, paddingTop: 4, paddingBottom: 6 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: now ? P.ink : done ? P.ink : P.muted }}>{s.k}</Text>
                <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 16, color: P.muted }}>{s.sub}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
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
