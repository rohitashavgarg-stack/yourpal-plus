import React from 'react';
import { Image, ImageSourcePropType, Pressable, Text, View } from 'react-native';
import { Info } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Heading, NumField } from './parts';

// Body fat: a text field in %, or pick the photo that looks most like the client. A photo is a range, so picking one fills the middle of it. "Not sure" leaves it for the body composition scan.

const MALE: { r: string; v: number; src: ImageSourcePropType }[] = [
  { r: '3 to 5%', v: 4, src: require('../../../assets/bodyfat/m1.png') },
  { r: '6 to 9%', v: 7, src: require('../../../assets/bodyfat/m2.png') },
  { r: '10 to 12%', v: 11, src: require('../../../assets/bodyfat/m3.png') },
  { r: '13 to 17%', v: 15, src: require('../../../assets/bodyfat/m4.png') },
  { r: '17 to 22%', v: 20, src: require('../../../assets/bodyfat/m5.png') },
  { r: '23 to 27%', v: 25, src: require('../../../assets/bodyfat/m6.png') },
  { r: '28 to 32%', v: 30, src: require('../../../assets/bodyfat/m7.png') },
  { r: '33 to 37%', v: 35, src: require('../../../assets/bodyfat/m8.png') },
];
const FEMALE: { r: string; v: number; src: ImageSourcePropType }[] = [
  { r: '5 to 8%', v: 12, src: require('../../../assets/bodyfat/f1.png') },
  { r: '9 to 12%', v: 15, src: require('../../../assets/bodyfat/f2.png') },
  { r: '13 to 15%', v: 20, src: require('../../../assets/bodyfat/f3.png') },
  { r: '16 to 20%', v: 25, src: require('../../../assets/bodyfat/f4.png') },
  { r: '21 to 24%', v: 30, src: require('../../../assets/bodyfat/f5.png') },
  { r: '25 to 28%', v: 35, src: require('../../../assets/bodyfat/f6.png') },
  { r: '29 to 32%', v: 40, src: require('../../../assets/bodyfat/f7.png') },
  { r: '33 to 37%', v: 45, src: require('../../../assets/bodyfat/f8.png') },
];

/** pct: the body fat in %, or null when it is not known yet. sure: false once "Not sure" is picked. */
export function BodyFatStep({ female, pct, notSure, onChange }: { female: boolean; pct: number | null; notSure: boolean; onChange: (pct: number | null, notSure: boolean) => void }) {
  const set = female ? FEMALE : MALE;
  const [boxW, setBoxW] = React.useState(0);
  const W = boxW ? Math.floor((boxW - 26) / 3) : 100; // three to a row, measured
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Body fat" sub="Enter it if you know it, or pick the photo that looks most like your client." />
      <NumField key={pct == null ? 'empty' : 'set'} label="Body fat" unit="%" value={pct} onChange={(n) => onChange(n, false)} lo={3} hi={60} decimal placeholder="Enter body fat" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Or select from below</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
      </View>
      <View accessibilityRole="radiogroup" onLayout={(e) => setBoxW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {set.map((o) => {
          const on = !notSure && pct === o.v;
          return (
            <Pressable key={o.r} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={'Body fat ' + o.r} onPress={() => onChange(o.v, false)} style={{ width: W, borderRadius: 16, overflow: 'hidden', borderWidth: on ? 2 : 1, borderColor: on ? c.btn : c.line, backgroundColor: on ? 'rgba(76,130,247,0.14)' : c.card }}>
              <Image accessibilityIgnoresInvertColors source={o.src} resizeMode="cover" style={{ width: '100%', aspectRatio: 0.84 }} />
              <Text style={{ textAlign: 'center', paddingVertical: 8, fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>{o.r}</Text>
            </Pressable>
          );
        })}
        <Pressable accessibilityRole="radio" accessibilityState={{ checked: notSure }} accessibilityLabel="Not sure" onPress={() => onChange(null, true)} style={{ width: W, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 130, borderWidth: notSure ? 2 : 1, borderColor: notSure ? c.btn : c.line, backgroundColor: notSure ? 'rgba(76,130,247,0.14)' : c.card }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 34, color: c.ink }}>?</Text>
          <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>Not sure</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, borderRadius: 16, padding: 14, backgroundColor: c.surface2 }}>
        <Info size={18} color={c.muted} />
        <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>These photos are a guide only. The body composition scan later gives the exact number.</Text>
      </View>
    </View>
  );
}
