import React from 'react';
import { Image, Text, View } from 'react-native';
import { Percent, PersonStanding, Ruler } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { GlassBackdrop } from '@/ui/Glass';

// The body composition picture: the body in the middle, and the numbers on pills that overlap it (height on the left, weight on the right, body fat lower left).
function Pill({ Icon, label, value, unit, style }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value: string; unit: string; style: object }) {
  return (
    <View accessible accessibilityLabel={label + ', ' + value + ' ' + unit} style={[{ position: 'absolute', height: 64, borderRadius: 32, overflow: 'hidden', paddingLeft: 12, paddingRight: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>
      <GlassBackdrop radius={32} tint="rgba(255,255,255,0.1)" />
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}><Icon size={20} color={c.accent} /></View>
      <View style={{ zIndex: 2 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{label}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: c.ink }}>{value}<Text style={{ fontFamily: font.geist400, fontSize: 14, color: c.muted }}>{' ' + unit}</Text></Text>
      </View>
    </View>
  );
}

export function BodyHero({ heightCm, weightKg, fat }: { heightCm: number; weightKg: number; fat: number }) {
  return (
    <View style={{ height: 330, alignItems: 'center' }}>
      <Image accessibilityIgnoresInvertColors accessibilityLabel="" source={require('../../assets/body-front.png')} resizeMode="contain" style={{ width: 200, height: 330 }} />
      <Pill Icon={Ruler} label="Height" value={String(heightCm)} unit="cm" style={{ left: 0, top: 36 }} />
      <Pill Icon={PersonStanding} label="Weight" value={weightKg.toFixed(1)} unit="kg" style={{ right: 0, top: 138 }} />
      <Pill Icon={Percent} label="Body fat" value={String(fat)} unit="%" style={{ left: 0, top: 240 }} />
    </View>
  );
}
