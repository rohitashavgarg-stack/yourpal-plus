import React from 'react';
import { Image, Text, View } from 'react-native';
import { Percent, PersonStanding, Ruler } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { SoftGlow } from '@/ui/Glass';

// The body composition picture: the body in the middle on a soft glow, and the numbers on solid pills that sit against it
// (height on the left, weight on the right, body fat lower left). The pills only touch the edges of the figure, never its middle.
function Pill({ Icon, label, value, unit, style }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value: string; unit: string; style: object }) {
  return (
    <View accessible accessibilityLabel={label + ', ' + value + ' ' + unit} style={[{ position: 'absolute', height: 58, borderRadius: 29, paddingLeft: 10, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.chipLine }, style]}>
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={c.accent} /></View>
      <View>
        <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 17, color: c.muted }}>{label}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 22, color: c.ink }}>{value}<Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{' ' + unit}</Text></Text>
      </View>
    </View>
  );
}

export function BodyHero({ heightCm, weightKg, fat }: { heightCm: number; weightKg: number; fat: number }) {
  return (
    <View style={{ height: 340, alignItems: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: -10, alignItems: 'center' }}>
        <SoftGlow color="#4C82F7" size={380} opacity={0.2} />
      </View>
      <Image accessibilityIgnoresInvertColors accessibilityLabel="" source={require('../../assets/body-front.png')} resizeMode="contain" style={{ width: 200, height: 330 }} />
      <Pill Icon={Ruler} label="Height" value={String(heightCm)} unit="cm" style={{ left: 0, top: 24 }} />
      <Pill Icon={PersonStanding} label="Weight" value={weightKg.toFixed(1)} unit="kg" style={{ right: 0, top: 120 }} />
      <Pill Icon={Percent} label="Body fat" value={String(fat)} unit="%" style={{ left: 0, top: 252 }} />
    </View>
  );
}
