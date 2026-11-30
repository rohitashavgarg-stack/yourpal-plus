import React, { useRef } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Droplet, Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Heading } from './parts';

const tick = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };
const RoundBtn = ({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}>{children}</Pressable>
);

const SIZE = 260, R = 108, SW = 20, MAXH = 12;
const pt = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return { x: SIZE / 2 + R * Math.cos(a), y: SIZE / 2 + R * Math.sin(a) }; };

/** Sleep: a dial. Drag the handle round the ring (0 to 12 hours, half hours), or use minus and plus. */
export function SleepStep({ hours, onChange }: { hours: number | null; onChange: (h: number) => void }) {
  const h = hours ?? 7;
  const last = useRef(h);
  const move = (x: number, y: number) => {
    const deg = ((Math.atan2(y - SIZE / 2, x - SIZE / 2) * 180) / Math.PI + 90 + 360) % 360;
    const v = Math.round((deg / 360) * MAXH * 2) / 2;
    if (v !== last.current && v >= 0.5) { last.current = v; tick(); onChange(v); }
  };
  const pan = useRef(PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderGrant: (e) => move(e.nativeEvent.locationX, e.nativeEvent.locationY), onPanResponderMove: (e) => move(e.nativeEvent.locationX, e.nativeEvent.locationY) })).current;
  const deg = Math.min(359.9, (h / MAXH) * 360);
  const end = pt(deg), start = pt(0);
  const arc = 'M' + start.x + ' ' + start.y + ' A' + R + ' ' + R + ' 0 ' + (deg > 180 ? 1 : 0) + ' 1 ' + end.x + ' ' + end.y;
  const set = (v: number) => { tick(); const n = Math.max(0.5, Math.min(MAXH, v)); last.current = n; onChange(n); };
  const note = h < 6 ? 'Under the 7 to 9 hours most adults need' : h <= 9 ? 'In the 7 to 9 hour range most adults need' : 'More than most adults need';
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Sleep" sub="How long does your client sleep on a usual night?" />
      <View style={{ alignItems: 'center' }}>
        <View accessibilityRole="adjustable" accessibilityLabel="Hours of sleep" accessibilityValue={{ min: 0, max: MAXH, now: h }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => set(h + (e.nativeEvent.actionName === 'increment' ? 0.5 : -0.5))} {...pan.panHandlers} style={{ width: SIZE, height: SIZE }}>
          <Svg width={SIZE} height={SIZE} pointerEvents="none">
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={c.surface3} strokeWidth={SW} fill="none" />
            <Path d={arc} stroke={c.btn} strokeWidth={SW} strokeLinecap="round" fill="none" />
            <Circle cx={end.x} cy={end.y} r={SW / 2 + 4} fill={c.white} stroke={c.btn} strokeWidth={4} />
          </Svg>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 56, lineHeight: 64, letterSpacing: -2, color: c.ink }}>{h}</Text>
            <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, letterSpacing: 1.2, color: c.muted }}>HOURS</Text>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
        <RoundBtn label="Less sleep" onPress={() => set(h - 0.5)}><Minus size={22} color={c.ink} /></RoundBtn>
        <RoundBtn label="More sleep" onPress={() => set(h + 0.5)}><Plus size={22} color={c.ink} /></RoundBtn>
      </View>
      <Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{note}</Text>
    </View>
  );
}

/** Water: a row of glasses, 250 ml each. Tap a glass to fill up to it; tap the last full one to take it back. */
export function WaterStep({ litres, onChange, name }: { litres: number | null; onChange: (l: number) => void; name: string }) {
  const glasses = Math.round(((litres ?? 2) * 1000) / 250);
  const set = (g: number) => { tick(); onChange(Math.max(1, Math.min(16, g)) * 0.25); };
  const L = glasses * 0.25;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Water" sub={'How much water does ' + name + ' drink on a usual day? Tap the glasses, one is 250 ml.'} />
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 56, lineHeight: 64, letterSpacing: -2, color: c.ink }}>{L.toFixed(2).replace(/\.?0+$/, '')}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, letterSpacing: 1.2, color: c.muted }}>{'LITRES, ' + glasses + (glasses === 1 ? ' GLASS' : ' GLASSES')}</Text>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Glasses of water" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {Array.from({ length: 12 }, (_, i) => {
          const on = i < glasses;
          return (
            <Pressable key={i} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={i + 1 + (i === 0 ? ' glass' : ' glasses')} onPress={() => set(i + 1 === glasses ? i : i + 1)} style={{ width: 68, height: 76, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? 'rgba(76,130,247,0.22)' : c.surface2, borderWidth: 1, borderColor: on ? c.btn : c.line }}>
              <Droplet size={26} color={on ? c.accent : c.muted} fill={on ? c.accent : 'transparent'} />
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 24 }}>
        <RoundBtn label="One glass less" onPress={() => set(glasses - 1)}><Minus size={22} color={c.ink} /></RoundBtn>
        <RoundBtn label="One glass more" onPress={() => set(glasses + 1)}><Plus size={22} color={c.ink} /></RoundBtn>
      </View>
    </View>
  );
}
