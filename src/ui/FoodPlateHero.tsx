import React from 'react';
import { View } from 'react-native';
import { Carrot, Egg, Fish, Salad, Sprout } from 'lucide-react-native';
import { c } from '@/theme/tokens';
import { CardEdge, SoftGlow } from '@/ui/Glass';

type Icon = React.ComponentType<{ size?: number; color?: string }>;

// A saved illustration for later: a glowing green plate with four small food tiles hanging crooked around it, on a charcoal card.
// It was on the Diet assessment start screen and was taken off it. Use it as a hero on a diet screen (an empty state, a welcome page, a plan card).
export function FoodPlateHero({ height = 190 }: { height?: number }) {
  const Tile = ({ Icon, size, tilt, style }: { Icon: Icon; size: number; tilt: number; style?: object }) => (
    <View style={[{ position: 'absolute', width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', transform: [{ rotate: tilt + 'deg' }] }, style]}>
      <Icon size={size * 0.46} color={c.ink} />
    </View>
  );
  return (
    <View accessibilityElementsHidden importantForAccessibility="no" style={{ height, borderRadius: 28, backgroundColor: c.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: -40 }}><SoftGlow color="#2EE6A8" size={320} opacity={0.2} /></View>
      <Tile Icon={Carrot} size={52} tilt={-9} style={{ left: 38, top: 44 }} />
      <Tile Icon={Fish} size={48} tilt={8} style={{ right: 40, top: 56 }} />
      <Tile Icon={Egg} size={40} tilt={-5} style={{ right: 96, bottom: 26 }} />
      <Tile Icon={Sprout} size={40} tilt={7} style={{ left: 92, bottom: 24 }} />
      <View style={{ width: 92, height: 92, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(46,230,168,0.16)', borderWidth: 1, borderColor: 'rgba(46,230,168,0.45)' }}>
        <Salad size={44} color="#2EE6A8" />
      </View>
      <CardEdge radius={28} />
    </View>
  );
}
