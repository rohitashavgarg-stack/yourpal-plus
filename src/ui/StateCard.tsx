import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';

// A day with nothing to show (a rest day, a cheat day, a day not logged): one card with a soft round icon, a title, a line, and at most one quiet action.
// The same card is used on the plan page and on the member's activity pages, as the member app draws it.
type Tone = 'blue' | 'amber' | 'muted';
const TONE: Record<Tone, { ring: string; fill: string; ink: string }> = {
  blue: { ring: 'rgba(47,107,234,0.10)', fill: c.accentFill, ink: c.accent },
  amber: { ring: 'rgba(242,179,91,0.10)', fill: c.amberFill, ink: c.amber },
  muted: { ring: 'rgba(255,255,255,0.04)', fill: c.surface2, ink: c.muted },
};
export function StateCard({ Icon, tone = 'blue', title, body, action, minHeight, bare }: { Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; tone?: Tone; title: string; body: string; action?: { label: string; onPress: () => void }; minHeight?: number; bare?: boolean }) {
  const t = TONE[tone];
  return (
    <View accessibilityRole="summary" style={{ minHeight, borderRadius: 28, backgroundColor: bare ? 'transparent' : c.card, paddingVertical: 32, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden' }}>
      <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: t.ring, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={32} color={t.ink} strokeWidth={1.8} />
        </View>
      </View>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 30, letterSpacing: -0.4, color: c.ink, textAlign: 'center' }}>{title}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted, textAlign: 'center', maxWidth: 290 }}>{body}</Text>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={{ marginTop: 12, height: 46, borderRadius: 23, paddingHorizontal: 22, backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{action.label}</Text>
        </Pressable>
      ) : null}
      {bare ? null : <CardEdge radius={28} />}
    </View>
  );
}
